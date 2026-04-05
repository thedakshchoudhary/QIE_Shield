import { ethers } from "ethers";

export type VerificationPlatform = "github" | "discord" | "twitter";

export interface VerificationAttestation {
  user: string;
  platform: VerificationPlatform;
  accountId: string;
  accountAge: number;
  followers: number;
  timestamp: number;
  nonce: `0x${string}`;
}

const VERIFICATION_TYPES = {
  Verification: [
    { name: "user", type: "address" },
    { name: "platform", type: "string" },
    { name: "accountId", type: "string" },
    { name: "accountAge", type: "uint64" },
    { name: "followers", type: "uint32" },
    { name: "timestamp", type: "uint64" },
    { name: "nonce", type: "bytes32" },
  ],
} as const;

export function getAttestorWallets(): ethers.Wallet[] {
  const raw = process.env.ATTESTOR_PRIVATE_KEYS || "";
  const keys = raw
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);

  if (keys.length === 0) {
    throw new Error(
      "ATTESTOR_PRIVATE_KEYS is not set (comma-separated private keys for the validator committee)"
    );
  }

  return keys.map((pk) => new ethers.Wallet(pk));
}

export async function signVerificationAttestation(params: {
  attestation: VerificationAttestation;
  chainId: number;
  verifyingContract: string;
}): Promise<{ signatures: string[]; attestors: string[] }> {
  const { attestation, chainId, verifyingContract } = params;

  if (!ethers.isAddress(attestation.user)) {
    throw new Error("Invalid attestation.user address");
  }
  if (!ethers.isAddress(verifyingContract)) {
    throw new Error("Invalid verifyingContract address");
  }

  if (!Number.isFinite(chainId) || chainId <= 0) {
    throw new Error("Invalid chainId");
  }
  if (!ethers.isHexString(attestation.nonce, 32)) {
    throw new Error("Invalid attestation.nonce (expected bytes32 hex string)");
  }
  if (!Number.isSafeInteger(attestation.timestamp) || attestation.timestamp <= 0) {
    throw new Error("Invalid attestation.timestamp");
  }
  if (!Number.isSafeInteger(attestation.accountAge) || attestation.accountAge < 0) {
    throw new Error("Invalid attestation.accountAge");
  }
  if (!Number.isSafeInteger(attestation.followers) || attestation.followers < 0) {
    throw new Error("Invalid attestation.followers");
  }
  // Typed-data uint64/uint32 constraints
  if (attestation.accountAge > Number(2n ** 64n - 1n)) {
    throw new Error("attestation.accountAge out of uint64 range");
  }
  if (attestation.followers > Number(2n ** 32n - 1n)) {
    throw new Error("attestation.followers out of uint32 range");
  }

  const domain = {
    name: "QIEShield",
    version: "1",
    chainId,
    verifyingContract,
  } as const;

  const wallets = getAttestorWallets();
  const signatures: string[] = [];
  const attestors: string[] = [];

  for (const wallet of wallets) {
    const sig = await wallet.signTypedData(domain, VERIFICATION_TYPES, attestation);
    signatures.push(sig);
    attestors.push(await wallet.getAddress());
  }

  return { signatures, attestors };
}

export function newNonce(): `0x${string}` {
  return ethers.hexlify(ethers.randomBytes(32)) as `0x${string}`;
}
