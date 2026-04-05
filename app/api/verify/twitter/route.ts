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

const NEXTAUTH_URL = process.env.NEXTAUTH_URL || "http://localhost:3000";
const TWITTER_CLIENT_ID = process.env.TWITTER_CLIENT_ID || process.env.TWITTER_API_KEY || "";

function base64UrlFromBytes(bytes: Uint8Array): string {
  return ethers
    .encodeBase64(bytes)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

function createPkce() {
  const verifier = base64UrlFromBytes(ethers.randomBytes(32));
  const challengeBytes = ethers.getBytes(ethers.sha256(ethers.toUtf8Bytes(verifier)));
  const challenge = base64UrlFromBytes(challengeBytes);
  return { verifier, challenge };
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const address = (searchParams.get("address") || "").toLowerCase();

  if (!address || !ethers.isAddress(address)) {
    return NextResponse.json({ error: "Valid address is required" }, { status: 400 });
  }

  if (!TWITTER_CLIENT_ID) {
    return NextResponse.json(
      { error: "TWITTER_CLIENT_ID is not set" },
      { status: 500 }
    );
  }

  const { challenge, message } = createVerificationChallenge({
    address,
    platform: "twitter",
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
    if (!TWITTER_CLIENT_ID) {
      return NextResponse.json({ error: "TWITTER_CLIENT_ID is not set" }, { status: 500 });
    }
    if (!challenge) {
      return NextResponse.json({ error: "challenge is required" }, { status: 400 });
    }

    await rateLimitOrThrow({ identifier: address, endpoint: "verify_twitter_start", maxPerHour: 10 });
    await rateLimitOrThrow({
      identifier: getClientIpIdentifier(request.headers),
      endpoint: "verify_twitter_start_ip",
      maxPerHour: 30,
    });

    verifyChallenge({ challenge, address, platform: "twitter" });
    const recovered = verifyChallengeSignature({ challenge, signature });
    if (recovered !== address.toLowerCase()) {
      return NextResponse.json({ error: "invalid_wallet_signature" }, { status: 403 });
    }

    const state = ethers.hexlify(ethers.randomBytes(16));
    const { verifier, challenge: pkceChallenge } = createPkce();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000);

    await prisma.verificationSession.create({
      data: {
        state,
        address,
        platform: "twitter",
        expiresAt,
        pkceVerifier: verifier,
      },
    });

    const redirectUri = encodeURIComponent(`${NEXTAUTH_URL}/api/verify/twitter/callback`);
    const scope = encodeURIComponent("users.read");

    const authUrl =
      `https://twitter.com/i/oauth2/authorize?response_type=code` +
      `&client_id=${encodeURIComponent(TWITTER_CLIENT_ID)}` +
      `&redirect_uri=${redirectUri}` +
      `&scope=${scope}` +
      `&state=${encodeURIComponent(state)}` +
      `&code_challenge=${encodeURIComponent(pkceChallenge)}` +
      `&code_challenge_method=S256`;

    return NextResponse.json({ authUrl, state });
  } catch (error: any) {
    const message = error?.message || "start_failed";
    const status = message === "rate_limited" ? 429 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}

// POST implemented above
