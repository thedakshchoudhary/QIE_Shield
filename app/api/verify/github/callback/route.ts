import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { newNonce, signVerificationAttestation } from "@/lib/verificationAttestation";
import { ethers } from "ethers";

export const runtime = "nodejs";

const GITHUB_CLIENT_ID = process.env.GITHUB_CLIENT_ID || "";
const GITHUB_CLIENT_SECRET = process.env.GITHUB_CLIENT_SECRET || "";
const NEXTAUTH_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";

const CHAIN_ID = Number(process.env.NEXT_PUBLIC_CHAIN_ID) || 1983;
const QIESHIELD_ADDRESS = process.env.NEXT_PUBLIC_QIESHIELD_ADDRESS || "";

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");

  // Handle OAuth errors
  if (error) {
    const errorUrl = new URL("/verify", NEXTAUTH_URL);
    errorUrl.searchParams.set("error", error);
    errorUrl.searchParams.set("platform", "github");
    return NextResponse.redirect(errorUrl);
  }

  if (!code || !state) {
    const errorUrl = new URL("/verify", NEXTAUTH_URL);
    errorUrl.searchParams.set("error", !state ? "no_state" : "no_code");
    errorUrl.searchParams.set("platform", "github");
    return NextResponse.redirect(errorUrl);
  }

  try {
    const session = await prisma.verificationSession.findUnique({ where: { state } });
    if (!session || session.platform !== "github") {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", "invalid_state");
      errorUrl.searchParams.set("platform", "github");
      return NextResponse.redirect(errorUrl);
    }
    if (session.consumedAt) {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", "state_consumed");
      errorUrl.searchParams.set("platform", "github");
      return NextResponse.redirect(errorUrl);
    }
    if (session.expiresAt.getTime() < Date.now()) {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", "state_expired");
      errorUrl.searchParams.set("platform", "github");
      return NextResponse.redirect(errorUrl);
    }

    // Exchange code for access token
    const tokenResponse = await fetch(
      "https://github.com/login/oauth/access_token",
      {
        method: "POST",
        headers: {
          Accept: "application/json",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          client_id: GITHUB_CLIENT_ID,
          client_secret: GITHUB_CLIENT_SECRET,
          code,
        }),
      }
    );

    const tokenData = await tokenResponse.json();

    if (tokenData.error || !tokenData.access_token) {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", tokenData.error || "token_exchange_failed");
      errorUrl.searchParams.set("platform", "github");
      return NextResponse.redirect(errorUrl);
    }

    // Fetch user
    const userResponse = await fetch("https://api.github.com/user", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
        Accept: "application/vnd.github.v3+json",
      },
    });

    if (!userResponse.ok) {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", "github_user_fetch_failed");
      errorUrl.searchParams.set("platform", "github");
      return NextResponse.redirect(errorUrl);
    }

    const userData = (await userResponse.json()) as {
      id: number;
      login: string;
      created_at: string;
      followers?: number;
      public_repos?: number;
    };

    const createdDate = new Date(userData.created_at);
    const now = new Date();
    const accountAge = Math.floor(
      (now.getTime() - createdDate.getTime()) / (1000 * 60 * 60 * 24)
    );

    const followers = Number(userData.followers ?? 0);

    const attestation = {
      user: session.address,
      platform: "github" as const,
      // Use stable numeric id (login can change)
      accountId: String(userData.id),
      accountAge,
      followers,
      timestamp: Math.floor(Date.now() / 1000),
      nonce: newNonce(),
    };

    if (!ethers.isAddress(QIESHIELD_ADDRESS)) {
      throw new Error("NEXT_PUBLIC_QIESHIELD_ADDRESS is not set");
    }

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
        platform: "github",
        action: "verify",
        requestData: { state },
        responseData: { githubUserId: userData.id, accountAge, followers, attestors },
        signature: signatures[0] || null,
        success: true,
      },
    });

    const successUrl = new URL("/verify", NEXTAUTH_URL);
    successUrl.searchParams.set("platform", "github");
    successUrl.searchParams.set("state", state);
    successUrl.searchParams.set("status", "ready");
    return NextResponse.redirect(successUrl);
  } catch (error: any) {
    console.error("GitHub OAuth callback error:", error);
    if (state) {
      try {
        await prisma.oracleLog.create({
          data: {
            userAddress: "unknown",
            platform: "github",
            action: "verify",
            requestData: { state },
            responseData: null,
            signature: null,
            success: false,
            errorMessage: error.message || "callback_failed",
          },
        });
      } catch {
        // ignore logging failures
      }
    }
    const errorUrl = new URL("/verify", NEXTAUTH_URL);
    errorUrl.searchParams.set("error", "callback_failed");
    errorUrl.searchParams.set("platform", "github");
    return NextResponse.redirect(errorUrl);
  }
}
