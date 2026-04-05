import { NextRequest, NextResponse } from "next/server";
import { ethers } from "ethers";
import { prisma } from "@/lib/prisma";
import {
  createVerificationChallenge,
  verifyChallenge,
  verifyChallengeSignature,
  type VerificationChallenge,
} from "@/lib/verificationChallenge";
import { getClientIpIdentifier, rateLimitOrThrow } from "@/lib/rateLimit";

export const runtime = "nodejs";

// Discord OAuth config
const DISCORD_CLIENT_ID = process.env.DISCORD_CLIENT_ID || "";
const NEXTAUTH_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";

export async function GET(request: NextRequest) {
  // Start OAuth: create a DB-backed state (prevents leaking access tokens in URL)
  const { searchParams } = new URL(request.url);
  const address = (searchParams.get("address") || "").toLowerCase();

  if (!address || !ethers.isAddress(address)) {
    return NextResponse.json(
      { error: "Valid address is required" },
      { status: 400 }
    );
  }

  const { challenge, message } = createVerificationChallenge({
    address,
    platform: "discord",
  });

  return NextResponse.json({ challenge, message });
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const address = String(body.address || "").toLowerCase();
    const signature = String(body.signature || "");
    const challenge = body.challenge as VerificationChallenge | undefined;

    if (!address || !ethers.isAddress(address)) {
      return NextResponse.json({ error: "Valid address is required" }, { status: 400 });
    }
    if (!DISCORD_CLIENT_ID) {
      return NextResponse.json({ error: "DISCORD_CLIENT_ID is not set" }, { status: 500 });
    }
    if (!challenge) {
      return NextResponse.json({ error: "challenge is required" }, { status: 400 });
    }

    await rateLimitOrThrow({ identifier: address, endpoint: "verify_discord_start", maxPerHour: 10 });
    await rateLimitOrThrow({
      identifier: getClientIpIdentifier(request.headers),
      endpoint: "verify_discord_start_ip",
      maxPerHour: 30,
    });

    verifyChallenge({ challenge, address, platform: "discord" });
    const recovered = verifyChallengeSignature({ challenge, signature });
    if (recovered !== address.toLowerCase()) {
      return NextResponse.json({ error: "invalid_wallet_signature" }, { status: 403 });
    }

    const redirectUri = encodeURIComponent(`${NEXTAUTH_URL}/api/verify/discord/callback`);
    const scope = encodeURIComponent("identify");
    const state = ethers.hexlify(ethers.randomBytes(16));

    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);
    await prisma.verificationSession.create({
      data: {
        state,
        address: address.toLowerCase(),
        platform: "discord",
        expiresAt,
      },
    });

    const authUrl = `https://discord.com/api/oauth2/authorize?client_id=${DISCORD_CLIENT_ID}&redirect_uri=${redirectUri}&response_type=code&scope=${scope}&state=${state}`;

    return NextResponse.json({ authUrl, state });
  } catch (error: any) {
    const message = error?.message || "start_failed";
    const status = message === "rate_limited" ? 429 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
