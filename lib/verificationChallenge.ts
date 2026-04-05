import { ethers } from "ethers";
import { createHmac, timingSafeEqual } from "node:crypto";
import type { VerificationPlatform } from "@/lib/verificationAttestation";

export type VerificationChallengePayload = {
  address: string;
  platform: VerificationPlatform;
  nonce: string;
  issuedAt: string;
  expiresAt: string;
};

export type VerificationChallenge = {
  payload: VerificationChallengePayload;
  hmac: string;
};

function getChallengeSecret(): string {
  const secret = process.env.VERIFY_CHALLENGE_SECRET || process.env.NEXTAUTH_SECRET || "";
  if (!secret) {
    throw new Error(
      "VERIFY_CHALLENGE_SECRET is not set (or NEXTAUTH_SECRET). Set one to enable wallet-bound OAuth sessions."
    );
  }
  return secret;
}

function stableStringify(payload: VerificationChallengePayload): string {
  // Ensure deterministic order for the HMAC input
  return JSON.stringify({
    address: payload.address,
    platform: payload.platform,
    nonce: payload.nonce,
    issuedAt: payload.issuedAt,
    expiresAt: payload.expiresAt,
  });
}

function computeHmac(payload: VerificationChallengePayload): string {
  const secret = getChallengeSecret();
  return createHmac("sha256", secret)
    .update(stableStringify(payload))
    .digest("hex");
}

export function buildChallengeMessage(challenge: VerificationChallenge): string {
  const { payload } = challenge;
  return (
    "QIEShield Verification\n" +
    `Address: ${payload.address}\n` +
    `Platform: ${payload.platform}\n` +
    `Nonce: ${payload.nonce}\n` +
    `Issued At: ${payload.issuedAt}\n` +
    `Expires At: ${payload.expiresAt}`
  );
}

export function createVerificationChallenge(params: {
  address: string;
  platform: VerificationPlatform;
  ttlMs?: number;
}): { challenge: VerificationChallenge; message: string } {
  const { address, platform } = params;
  const ttlMs = params.ttlMs ?? 5 * 60 * 1000;

  if (!ethers.isAddress(address)) {
    throw new Error("Invalid address");
  }

  const now = Date.now();
  const payload: VerificationChallengePayload = {
    address: address.toLowerCase(),
    platform,
    nonce: ethers.hexlify(ethers.randomBytes(16)),
    issuedAt: new Date(now).toISOString(),
    expiresAt: new Date(now + ttlMs).toISOString(),
  };

  const challenge: VerificationChallenge = {
    payload,
    hmac: computeHmac(payload),
  };

  return { challenge, message: buildChallengeMessage(challenge) };
}

export function verifyChallenge(params: {
  challenge: VerificationChallenge;
  address: string;
  platform: VerificationPlatform;
}): void {
  const { challenge, address, platform } = params;

  if (!challenge?.payload || typeof challenge.hmac !== "string") {
    throw new Error("invalid_challenge");
  }

  if (!ethers.isAddress(address)) {
    throw new Error("invalid_address");
  }

  const payload = challenge.payload;
  if (payload.address !== address.toLowerCase()) {
    throw new Error("address_mismatch");
  }
  if (payload.platform !== platform) {
    throw new Error("platform_mismatch");
  }

  const expected = computeHmac(payload);
  const a = ethers.toUtf8Bytes(expected);
  const b = ethers.toUtf8Bytes(challenge.hmac);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    throw new Error("invalid_challenge_hmac");
  }

  const expiresAt = Date.parse(payload.expiresAt);
  if (!Number.isFinite(expiresAt) || expiresAt < Date.now()) {
    throw new Error("challenge_expired");
  }
}

export function verifyChallengeSignature(params: {
  challenge: VerificationChallenge;
  signature: string;
}): string {
  const { challenge, signature } = params;

  if (typeof signature !== "string" || !signature.startsWith("0x")) {
    throw new Error("invalid_signature");
  }

  const message = buildChallengeMessage(challenge);
  return ethers.verifyMessage(message, signature).toLowerCase();
}
