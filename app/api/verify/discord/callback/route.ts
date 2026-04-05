import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { newNonce, signVerificationAttestation } from "@/lib/verificationAttestation";
import { ethers } from "ethers";

export const runtime = "nodejs";

const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID || "";
const DISCORD_CLIENT_SECRET = process.env.DISCORD_CLIENT_SECRET || "";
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
    errorUrl.searchParams.set("platform", "discord");
    return NextResponse.redirect(errorUrl);
  }

  if (!code || !state) {
    const errorUrl = new URL("/verify", NEXTAUTH_URL);
    errorUrl.searchParams.set("error", !state ? "no_state" : "no_code");
    errorUrl.searchParams.set("platform", "discord");
    return NextResponse.redirect(errorUrl);
  }

  try {
    const session = await prisma.verificationSession.findUnique({ where: { state } });
    if (!session || session.platform !== "discord") {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", "invalid_state");
      errorUrl.searchParams.set("platform", "discord");
      return NextResponse.redirect(errorUrl);
    }
    if (session.consumedAt) {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", "state_consumed");
      errorUrl.searchParams.set("platform", "discord");
      return NextResponse.redirect(errorUrl);
    }
    if (session.expiresAt.getTime() < Date.now()) {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", "state_expired");
      errorUrl.searchParams.set("platform", "discord");
      return NextResponse.redirect(errorUrl);
    }

    // Exchange code for access token
    const tokenResponse = await fetch(
      "https://discord.com/api/oauth2/token",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/x-www-form-urlencoded",
        },
        body: new URLSearchParams({
          client_id: DISCORD_CLIENT_ID,
          client_secret: DISCORD_CLIENT_SECRET,
          code,
          grant_type: "authorization_code",
          redirect_uri: `${NEXTAUTH_URL}/api/verify/discord/callback`,
        }),
      }
    );

    const tokenData = await tokenResponse.json();

    if (tokenData.error || !tokenData.access_token) {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", tokenData.error || "token_exchange_failed");
      errorUrl.searchParams.set("platform", "discord");
      return NextResponse.redirect(errorUrl);
    }

    // Fetch user from Discord
    const userResponse = await fetch("https://discord.com/api/users/@me", {
      headers: {
        Authorization: `Bearer ${tokenData.access_token}`,
      },
    });

    if (!userResponse.ok) {
      const errorUrl = new URL("/verify", NEXTAUTH_URL);
      errorUrl.searchParams.set("error", "discord_user_fetch_failed");
      errorUrl.searchParams.set("platform", "discord");
      return NextResponse.redirect(errorUrl);
    }

    const userData = (await userResponse.json()) as {
      id: string;
      username: string;
    };

    // Account age from Discord snowflake
    const discordEpoch = 1420070400000;
    const idBigInt = BigInt(userData.id);
    const createdMs = Number(idBigInt >> BigInt(22)) + discordEpoch;
    const accountAge = Math.floor((Date.now() - createdMs) / (1000 * 60 * 60 * 24));

    const attestation = {
      user: session.address,
      platform: "discord" as const,
      // Use stable Discord user id for uniqueness / anti-sybil
      accountId: userData.id,
      accountAge,
      followers: 0,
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
        platform: "discord",
        action: "verify",
        requestData: { state },
        responseData: { discordUsername: userData.username, accountAge, attestors },
        signature: signatures[0] || null,
        success: true,
      },
    });

    const successUrl = new URL("/verify", NEXTAUTH_URL);
    successUrl.searchParams.set("platform", "discord");
    successUrl.searchParams.set("state", state);
    successUrl.searchParams.set("status", "ready");
    return NextResponse.redirect(successUrl);
  } catch (error: any) {
    console.error("Discord OAuth callback error:", error);
    if (state) {
      try {
        await prisma.oracleLog.create({
          data: {
            userAddress: "unknown",
            platform: "discord",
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
    errorUrl.searchParams.set("platform", "discord");
    return NextResponse.redirect(errorUrl);
  }
}
