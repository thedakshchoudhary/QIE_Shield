"use client";

import { useState, useEffect, useCallback } from "react";
import { useAccount, useWriteContract, useReadContract, usePublicClient, useSignMessage } from "wagmi";
import { CONTRACT_ADDRESSES } from "@/lib/constants";
import { ScoreBreakdown, VerificationData, BadgeDisplay } from "@/lib/types";
import QIEIDABI from "@/lib/abis/QIEID.json";
import QIEShieldABI from "@/lib/abis/QIEShield.json";
import QIEBadgeABI from "@/lib/abis/QIEBadge.json";

export function useQIEShield() {
  const { address, isConnected } = useAccount();
  const publicClient = usePublicClient();
  const { signMessageAsync } = useSignMessage();
  const [isLoading, setIsLoading] = useState(true);
  const [isMinting, setIsMinting] = useState(false);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyingPlatform, setVerifyingPlatform] = useState<string | null>(null);
  const [pendingTxHash, setPendingTxHash] = useState<`0x${string}` | null>(null);

  // State
  const [hasQIEID, setHasQIEID] = useState(false);
  const [qieIdTokenId, setQieIdTokenId] = useState<bigint | null>(null);
  const [trustScore, setTrustScore] = useState(0);
  const [scoreBreakdown, setScoreBreakdown] = useState<ScoreBreakdown | null>(null);
  const [badges, setBadges] = useState<BadgeDisplay[]>([]);
  const [verifications, setVerifications] = useState<Record<string, VerificationData>>({});

  // Contract writes
  const { writeContractAsync } = useWriteContract();

  // Check if user has QIE-ID
  const { data: hasMinted } = useReadContract({
    address: CONTRACT_ADDRESSES.QIEID as `0x${string}`,
    abi: QIEIDABI,
    functionName: "hasMinted",
    args: address ? [address] : undefined,
    query: {
      enabled: !!address && !!CONTRACT_ADDRESSES.QIEID,
    },
  });

  // Get trust score
  const { data: score } = useReadContract({
    address: CONTRACT_ADDRESSES.QIEShield as `0x${string}`,
    abi: QIEShieldABI,
    functionName: "getTrustScore",
    args: address ? [address] : undefined,
    query: {
      enabled: !!address && !!CONTRACT_ADDRESSES.QIEShield,
    },
  });

  // Get score breakdown
  const { data: breakdown } = useReadContract({
    address: CONTRACT_ADDRESSES.QIEShield as `0x${string}`,
    abi: QIEShieldABI,
    functionName: "getScoreBreakdown",
    args: address ? [address] : undefined,
    query: {
      enabled: !!address && !!CONTRACT_ADDRESSES.QIEShield,
    },
  });

  // Update state when data changes
  useEffect(() => {
    if (hasMinted !== undefined) {
      setHasQIEID(hasMinted as boolean);
    }
  }, [hasMinted]);

  useEffect(() => {
    if (score !== undefined) {
      setTrustScore(Number(score));
    }
  }, [score]);

  useEffect(() => {
    if (breakdown) {
      const [base, github, twitter, discord, walletAge, defi, total] = breakdown as bigint[];
      setScoreBreakdown({
        base: Number(base),
        github: Number(github),
        twitter: Number(twitter),
        discord: Number(discord),
        walletAge: Number(walletAge),
        defi: Number(defi),
        total: Number(total),
      });
    }
  }, [breakdown]);

  useEffect(() => {
    setIsLoading(false);
  }, [isConnected]);

  // Mint QIE-ID
  const mintQIEID = useCallback(async () => {
    if (!address) throw new Error("Wallet not connected");
    if (hasQIEID) throw new Error("Already has QIE-ID");

    setIsMinting(true);
    try {
      const metadataUri = `ipfs://QmDefaultQIEID/${address}`;
      
      const hash = await writeContractAsync({
        address: CONTRACT_ADDRESSES.QIEID as `0x${string}`,
        abi: QIEIDABI,
        functionName: "mintIdentity",
        args: [metadataUri],
      });

      // Wait for transaction and update state
      setHasQIEID(true);
      setTrustScore(10); // Base score
      
      return hash;
    } finally {
      setIsMinting(false);
    }
  }, [address, hasQIEID, writeContractAsync]);

  const beginPlatformVerification = useCallback(
    async (platform: "github" | "discord" | "twitter") => {
      if (!address) throw new Error("Wallet not connected");
      if (!hasQIEID) throw new Error("Need QIE-ID first");

      // 1) Get a wallet-signature challenge
      const challengeResp = await fetch(`/api/verify/${platform}?address=${address}`);
      const challengeData = await challengeResp.json();
      if (!challengeResp.ok) {
        throw new Error(challengeData.error || "Failed to start verification");
      }

      const message = String(challengeData.message || "");
      const challenge = challengeData.challenge;
      if (!message || !challenge) {
        throw new Error("Invalid challenge response");
      }

      // 2) Prove wallet ownership
      const signature = await signMessageAsync({ message });

      // 3) Create OAuth session
      const startResp = await fetch(`/api/verify/${platform}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address, signature, challenge }),
      });
      const startData = await startResp.json();
      if (!startResp.ok) {
        throw new Error(startData.error || "Failed to start verification");
      }
      if (!startData.authUrl || !startData.state) {
        throw new Error("Invalid OAuth response");
      }

      return startData as { authUrl: string; state: string };
    },
    [address, hasQIEID, signMessageAsync]
  );

  const consumeAndSubmitVerification = useCallback(
    async (state: string) => {
      if (!address) throw new Error("Wallet not connected");
      if (!hasQIEID) throw new Error("Need QIE-ID first");
      if (!CONTRACT_ADDRESSES.QIEShield) throw new Error("QIEShield address not configured");

      setIsVerifying(true);
      setVerifyingPlatform("oauth");

      try {
        const response = await fetch("/api/verify/consume", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ state, address }),
        });

        const data = await response.json();
        if (!response.ok || !data.success) {
          throw new Error(data.error || "Failed to finalize verification");
        }

        const att = data.attestation as {
          user: string;
          platform: "github" | "discord" | "twitter";
          accountId: string;
          accountAge: number;
          followers: number;
          timestamp: number;
          nonce: `0x${string}`;
        };

        const sigs = (data.signatures as { signatures: string[] }).signatures;
        if (!Array.isArray(sigs) || sigs.length === 0) {
          throw new Error("No attestor signatures returned");
        }

        const hash = await writeContractAsync({
          address: CONTRACT_ADDRESSES.QIEShield as `0x${string}`,
          abi: QIEShieldABI,
          functionName: "submitVerification",
          args: [
            att.platform,
            att.accountId,
            BigInt(att.accountAge),
            att.followers,
            BigInt(att.timestamp),
            att.nonce,
            sigs as `0x${string}`[],
          ],
        });

        setPendingTxHash(hash);
        if (publicClient) {
          await publicClient.waitForTransactionReceipt({ hash });
        }

        setVerifications((prev: Record<string, VerificationData>) => ({
          ...prev,
          [att.platform]: {
            platform: att.platform,
            accountId: att.accountId,
            accountAge: BigInt(att.accountAge),
            followers: att.followers,
            timestamp: BigInt(att.timestamp),
            verified: true,
          },
        }));

        return { attestation: att, txHash: hash };
      } finally {
        setIsVerifying(false);
        setVerifyingPlatform(null);
        setPendingTxHash(null);
      }
    },
    [address, hasQIEID, publicClient, writeContractAsync]
  );

  // Refetch score data
  const refetchScore = useCallback(async () => {
    // Force re-render by toggling loading state
    setIsLoading(true);
    setTimeout(() => setIsLoading(false), 100);
  }, []);

  const refreshWalletSignals = useCallback(async () => {
    if (!address) throw new Error("Wallet not connected");
    if (!hasQIEID) throw new Error("Need QIE-ID first");

    // Best-effort updates: wallet age + defi activity are oracle-updated on-chain.
    // These endpoints require server env ORACLE_PRIVATE_KEY + oracle authorization.
    await Promise.allSettled([
      fetch("/api/verify/wallet-age", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address }),
      }),
      fetch("/api/verify/defi-activity", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ address }),
      }),
    ]);

    await refetchScore();
  }, [address, hasQIEID, refetchScore]);

  return {
    // State
    isConnected,
    address,
    hasQIEID,
    qieIdTokenId,
    trustScore,
    scoreBreakdown,
    badges,
    verifications,
    isLoading,
    isMinting,
    isVerifying,
    verifyingPlatform,
    pendingTxHash,

    // Actions
    mintQIEID,
    beginPlatformVerification,
    consumeAndSubmitVerification,
    refreshWalletSignals,
    refetchScore,
  };
}
