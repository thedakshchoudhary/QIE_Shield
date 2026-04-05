import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { newNonce, signVerificationAttestation } from "@/lib/verificationAttestation";
import { ethers } from "ethers";

export const runtime = "nodejs";

const NEXTAUTH_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";

const TWITTER_CLIENT_ID = process.env.TWITTER_CLIENT_ID || process.env.TWITTER_API_KEY || "";
const TWITTER_CLIENT_SECRET = process.env.TWITTER_CLIENT_SECRET || process.env.TWITTER_API_SECRET || "";

const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID) || 1983;
const QIESHIELD_ADDRESS = process.env.NEXT_PUBLIC_QIESHIELD_ADDRESS || "";

type TwitterMeResponse = {
  data: {
    id: string;
    username: string;
    created_at?: string;
    public_metrics?: {
      followers_count?: number;
      following_count?: number;
      tweet_count?: number;
      listed_count?: number;
    };
  };
};

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  if (error) {
    const errorUrl = new URL("/verify", NEXTAUTH_URL);
    errorUrl.searchParams.set("error", error);
    errorUrl.searchParams.set("platform", "twitter");
    return NextResponse.redirect(errorUrl);
  }

  if (!code || !state) {
    const errorUrl = new URL("/verify", NEXTAUTH_URL);
    errorUrl.searchParams.set("error", !state ? "no_state" : "no_code");
    errorUrl.searchParams.set("platform", "twitter");
    return NextResponse.redirect(errorUrl);
  }

  try {
    const session = await prisma.verificationSession.findUnique({ where: { state } });
    if (!session || session.platform !== "twitter") {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", "invalid_state");
      errorUrl.searchParams.set("platform", "twitter");
      return NextResponse.redirect(errorUrl);
    }
    if (session.consumedAt) {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", "state_consumed");
      errorUrl.searchParams.set("platform", "twitter");
      return NextResponse.redirect(errorUrl);
    }
    if (session.expiresAt.getTime() < Date.now()) {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", "state_expired");
      errorUrl.searchParams.set("platform", "twitter");
      return NextResponse.redirect(errorUrl);
    }

    const verifier = (session as any).pkceVerifier as string | null;
    if (!verifier) {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", "missing_pkce_verifier");
      errorUrl.searchParams.set("platform", "twitter");
      return NextResponse.redirect(errorUrl);
    }

    const redirectUri = `${NEXTAUTH_URL}/api/verify/twitter/callback`;

    // Exchange code for access token (OAuth2 + PKCE)
    const tokenHeaders: Record<string, string> = {
      "Content-Type": "application/x-www-form-urlencoded",
    };

    // If a secret is configured, use Basic auth (confidential client)
    if (TWITTER_CLIENT_SECRET) {
      const basic = ethers.encodeBase64(
        ethers.toUtf8Bytes(`${TWITTER_CLIENT_ID}:${TWITTER_CLIENT_SECRET}`)
      );
      tokenHeaders.Authorization = `Basic ${basic}`;
    }

    const tokenBody = new URLSearchParams({
      grant_type: "authorization_code",
      code,
      redirect_uri: redirectUri,
      client_id: TWITTER_CLIENT_ID,
      code_verifier: verifier,
    });

    const tokenResp = await fetch("https://api.twitter.com/2/oauth2/token", {
      method: "POST",
      headers: tokenHeaders,
      body: tokenBody,
    });

    const tokenData = (await tokenResp.json()) as any;
    if (!tokenResp.ok || !tokenData?.access_token) {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", tokenData?.error_description || tokenData?.error || "token_exchange_failed");
      errorUrl.searchParams.set("platform", "twitter");
      return NextResponse.redirect(errorUrl);
    }

    // Fetch user
    const meResp = await fetch(
      "https://api.twitter.com/2/users/me?user.fields=created_at,public_metrics",
      {
        headers: {
          Authorization: `Bearer ${tokenData.access_token}`,
        },
      }
    );

    if (!meResp.ok) {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", "twitter_user_fetch_failed");
      errorUrl.searchParams.set("platform", "twitter");
      return NextResponse.redirect(errorUrl);
    }

    const me = (await meResp.json()) as TwitterMeResponse;
    const createdAt = me.data.created_at ? new Date(me.data.created_at) : null;
    const accountAge = createdAt
      ? Math.floor((Date.now() - createdAt.getTime()) / (1000 * 60 * 60 * 24))
      : 0;

    const followers = Number(me.data.public_metrics?.followers_count || 0);
    if (!Number.isFinite(followers) || followers < 0) {
      throw new Error("invalid_followers_count");
    }

    if (!ethers.isAddress(QIESHIELD_ADDRESS)) {
      throw new Error("NEXT_PUBLIC_QIESHIELD_ADDRESS is not set");
    }

    const attestation = {
      user: session.address,
      platform: "twitter" as const,
      accountId: me.data.id,
      accountAge,
      followers,
      timestamp: Math.floor(Date.now() / 1000),
      nonce: newNonce(),
    };

    const { signatures, attestors } = await signVerificationAttestation({
      attestation,
      chainId: CHAIN_ID,
      verifyingContract: QIESHIELD_ADDRESS,
    });

    await prisma.verificationSession.update({
      where: { state },
      data: {
        attestation,
        signatures: { signatures, attestors },
      },
    });

    await prisma.oracleLog.create({
      data: {
        userAddress: session.address,
        platform: "twitter",
        action: "verify",
        requestData: { state },
        responseData: { twitterUserId: me.data.id, accountAge, followers, attestors },
        signature: signatures[0] || null,
        success: true,
      },
    });

    const successUrl = new URL("/verify", NEXTAUTH_URL);
    successUrl.searchParams.set("platform", "twitter");
    successUrl.searchParams.set("state", state);
    successUrl.searchParams.set("status", "ready");
    return NextResponse.redirect(successUrl);
  } catch (error: any) {
    console.error("Twitter OAuth callback error:", error);
    try {
      await prisma.oracleLog.create({
        data: {
          userAddress: "unknown",
          platform: "twitter",
          action: "verify",
          requestData: { state },
          responseData: null,
          signature: null,
          success: false,
          errorMessage: error?.message || "callback_failed",
        },
      });
    } catch {
      // ignore
    }

    const errorUrl = new URL("/verify", NEXTAUTH_URL);
    errorUrl.searchParams.set("error", "callback_failed");
    errorUrl.searchParams.set("platform", "twitter");
    return NextResponse.redirect(errorUrl);
  }
}
