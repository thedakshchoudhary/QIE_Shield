import { NextRequest, NextResponse } from "next/server";
import { ethers } from "ethers";
import { prisma } from "@/lib/prisma";
import { getClientIpIdentifier, rateLimitOrThrow } from "@/lib/rateLimit";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const state = String(body.state || "");
    const address = String(body.address || "").toLowerCase();

    if (!state) {
      return NextResponse.json({ error: "state is required" }, { status: 400 });
    }
    if (!address || !ethers.isAddress(address)) {
      return NextResponse.json({ error: "Valid address is required" }, { status: 400 });
    }

    await rateLimitOrThrow({ identifier: address, endpoint: "verify_consume", maxPerHour: 20 });
    await rateLimitOrThrow({
      identifier: getClientIpIdentifier(request.headers),
      endpoint: "verify_consume_ip",
      maxPerHour: 60,
    });

    const session = await prisma.verificationSession.findUnique({ where: { state } });
    if (!session) {
      return NextResponse.json({ error: "invalid_state" }, { status: 400 });
    }

    if (session.address !== address) {
      return NextResponse.json({ error: "address_mismatch" }, { status: 403 });
    }

    if (session.consumedAt) {
      return NextResponse.json({ error: "state_consumed" }, { status: 400 });
    }

    if (session.expiresAt.getTime() < Date.now()) {
      return NextResponse.json({ error: "state_expired" }, { status: 400 });
    }

    if (!session.attestation || !session.signatures) {
      return NextResponse.json({ error: "attestation_not_ready" }, { status: 400 });
    }

    // Defensive checks: ensure stored attestation matches session
    const att = session.attestation as any;
    if (att?.user?.toLowerCase?.() !== session.address.toLowerCase()) {
      return NextResponse.json({ error: "attestation_user_mismatch" }, { status: 400 });
    }
    if (att?.platform !== session.platform) {
      return NextResponse.json({ error: "attestation_platform_mismatch" }, { status: 400 });
    }

    await prisma.verificationSession.update({
      where: { state },
      data: { consumedAt: new Date() },
    });

    return NextResponse.json({
      success: true,
      platform: session.platform,
      attestation: session.attestation,
      signatures: session.signatures,
    });
  } catch (error: any) {
    const message = error?.message || "consume_failed";
    const status = message === "rate_limited" ? 429 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
