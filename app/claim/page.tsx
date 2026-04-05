"use client";

import { useState } from "react";
import { motion } from "framer-motion";
import { useAccount, useReadContract } from "wagmi";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { FaShieldAlt, FaLock, FaUnlock, FaGift, FaExclamationTriangle } from "react-icons/fa";
import { Header, Footer, TrustGauge, Button } from "@/components";
import { CONTRACT_ADDRESSES, CHAIN_CONFIG } from "@/lib/constants";
import QIEShieldABI from "@/lib/abis/QIEShield.json";

// Minimum trust score required to claim
const MIN_CLAIM_SCORE = 50;

export default function ProtectedClaimPage() {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const [isClaiming, setIsClaiming] = useState(false);
  const [hasClaimed, setHasClaimed] = useState(false);

  // Get trust score from contract
  const { data: trustScore, isLoading: scoreLoading } = useReadContract({
    address: CONTRACT_ADDRESSES.QIEShield as `0x${string}`,
    abi: QIEShieldABI,
    functionName: "getTrustScore",
    args: address ? [address] : undefined,
    query: {
      enabled: !!address && !!CONTRACT_ADDRESSES.QIEShield,
    },
  });

  // Check if user is blacklisted
  const { data: isBlacklisted } = useReadContract({
    address: CONTRACT_ADDRESSES.QIEShield as `0x${string}`,
    abi: QIEShieldABI,
    functionName: "isBlacklisted",
    args: address ? [address] : undefined,
    query: {
      enabled: !!address && !!CONTRACT_ADDRESSES.QIEShield,
    },
  });

  // Check if user meets threshold
  const { data: isTrusted } = useReadContract({
    address: CONTRACT_ADDRESSES.QIEShield as `0x${string}`,
    abi: QIEShieldABI,
    functionName: "isTrusted",
    args: address ? [address, MIN_CLAIM_SCORE] : undefined,
    query: {
      enabled: !!address && !!CONTRACT_ADDRESSES.QIEShield,
    },
  });

  const score = Number(trustScore || 0);
  const canClaim = isTrusted && !isBlacklisted && !hasClaimed;

  const handleClaim = async () => {
    if (!canClaim) return;
    
    setIsClaiming(true);
    try {
      // Simulate claim process (in real implementation, this would interact with a claim contract)
      await new Promise((resolve) => setTimeout(resolve, 2000));
      
      setHasClaimed(true);
      toast.success("🎉 Reward claimed successfully!");
    } catch (error: any) {
      toast.error(error.message || "Claim failed");
    } finally {
      setIsClaiming(false);
    }
  };

  if (!isConnected) {
    return (
      <main className="min-h-screen">
        <Header />
        <div className="pt-24 pb-12 px-4">
          <div className="max-w-2xl mx-auto text-center">
            <FaLock className="mx-auto text-6xl text-gray-500 mb-6" />
            <h1 className="text-3xl font-bold mb-4">Protected Claim</h1>
            <p className="text-gray-400 mb-8">
              Connect your wallet to check eligibility for the protected airdrop.
            </p>
          </div>
        </div>
        <Footer />
      </main>
    );
  }

  return (
    <main className="min-h-screen">
      <Header />

      <div className="pt-24 pb-12 px-4">
        <div className="max-w-2xl mx-auto">
          {/* Page Header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gradient-to-r from-qie-primary to-qie-secondary mb-6">
              <FaGift className="text-4xl text-white" />
            </div>
            <h1 className="text-3xl font-bold mb-4">Protected Airdrop Claim</h1>
            <p className="text-gray-400 max-w-xl mx-auto">
              This airdrop is protected by QIE-Shield. Only verified users with a 
              trust score of {MIN_CLAIM_SCORE}+ can claim rewards.
            </p>
          </motion.div>

          {/* Trust Score Check */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass p-8 rounded-2xl mb-8"
          >
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-semibold mb-2">Trust Score Check</h2>
                <p className="text-gray-400 text-sm">
                  Minimum required: {MIN_CLAIM_SCORE} points
                </p>
              </div>
              <TrustGauge score={score} size="sm" />
            </div>

            {/* Status Indicators */}
            <div className="space-y-4">
              {/* Score Check */}
              <div className={`flex items-center justify-between p-4 rounded-xl ${
                score >= MIN_CLAIM_SCORE ? "bg-green-500/10 border border-green-500/30" : "bg-red-500/10 border border-red-500/30"
              }`}>
                <div className="flex items-center gap-3">
                  {score >= MIN_CLAIM_SCORE ? (
                    <FaUnlock className="text-green-500" />
                  ) : (
                    <FaLock className="text-red-500" />
                  )}
                  <span>Trust Score ≥ {MIN_CLAIM_SCORE}</span>
                </div>
                <span className={score >= MIN_CLAIM_SCORE ? "text-green-500" : "text-red-500"}>
                  {score} / {MIN_CLAIM_SCORE}
                </span>
              </div>

              {/* Blacklist Check */}
              <div className={`flex items-center justify-between p-4 rounded-xl ${
                !isBlacklisted ? "bg-green-500/10 border border-green-500/30" : "bg-red-500/10 border border-red-500/30"
              }`}>
                <div className="flex items-center gap-3">
                  {!isBlacklisted ? (
                    <FaShieldAlt className="text-green-500" />
                  ) : (
                    <FaExclamationTriangle className="text-red-500" />
                  )}
                  <span>Not Blacklisted</span>
                </div>
                <span className={!isBlacklisted ? "text-green-500" : "text-red-500"}>
                  {!isBlacklisted ? "✓ Passed" : "✗ Failed"}
                </span>
              </div>

              {/* Claim Status */}
              <div className={`flex items-center justify-between p-4 rounded-xl ${
                !hasClaimed ? "bg-green-500/10 border border-green-500/30" : "bg-yellow-500/10 border border-yellow-500/30"
              }`}>
                <div className="flex items-center gap-3">
                  <FaGift className={!hasClaimed ? "text-green-500" : "text-yellow-500"} />
                  <span>Reward Available</span>
                </div>
                <span className={!hasClaimed ? "text-green-500" : "text-yellow-500"}>
                  {!hasClaimed ? "✓ Available" : "Already Claimed"}
                </span>
              </div>
            </div>
          </motion.div>

          {/* Action Section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="glass p-8 rounded-2xl text-center"
          >
            {hasClaimed ? (
              <div>
                <div className="text-6xl mb-4">🎉</div>
                <h3 className="text-xl font-semibold mb-2 text-green-500">
                  Reward Claimed!
                </h3>
                <p className="text-gray-400">
                  Your airdrop reward has been sent to your wallet.
                </p>
              </div>
            ) : canClaim ? (
              <div>
                <h3 className="text-xl font-semibold mb-4 text-green-500">
                  ✓ You are eligible!
                </h3>
                <p className="text-gray-400 mb-6">
                  Your trust score of {score} meets the minimum requirement.
                  Click below to claim your reward.
                </p>
                <Button
                  onClick={handleClaim}
                  isLoading={isClaiming}
                  size="lg"
                >
                  {isClaiming ? "Claiming..." : "Claim Reward"}
                </Button>
              </div>
            ) : (
              <div>
                <FaLock className="mx-auto text-4xl text-red-500 mb-4" />
                <h3 className="text-xl font-semibold mb-4 text-red-500">
                  Not Eligible
                </h3>
                <p className="text-gray-400 mb-6">
                  {isBlacklisted 
                    ? "Your wallet is blacklisted. Please contact support."
                    : `Your trust score (${score}) is below the required ${MIN_CLAIM_SCORE} points.`}
                </p>
                {!isBlacklisted && (
                  <Button
                    onClick={() => router.push("/verify")}
                    variant="secondary"
                  >
                    Increase Trust Score →
                  </Button>
                )}
              </div>
            )}
          </motion.div>

          {/* How it Works */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="mt-12 card"
          >
            <h3 className="text-lg font-semibold mb-4">How QIE-Shield Protects This Airdrop</h3>
            <div className="space-y-4 text-gray-400">
              <p>
                <strong className="text-white">1. Sybil Resistance:</strong> Each wallet needs a unique QIE-ID (soulbound NFT) to build trust score.
              </p>
              <p>
                <strong className="text-white">2. Oracle Verification:</strong> Trust scores are based on verified social accounts (GitHub, Twitter, Discord) and on-chain activity.
              </p>
              <p>
                <strong className="text-white">3. On-Chain Checks:</strong> The claim contract calls <code className="bg-gray-800 px-2 py-1 rounded">QIEShield.isTrusted(address, {MIN_CLAIM_SCORE})</code> before allowing claims.
              </p>
              <p>
                <strong className="text-white">4. Blacklist Protection:</strong> Known bad actors are blocked from participating.
              </p>
            </div>
          </motion.div>

          {/* Integration Code Example */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-8 card"
          >
            <h3 className="text-lg font-semibold mb-4">Integration Example (Solidity)</h3>
            <pre className="bg-gray-900 p-4 rounded-xl overflow-x-auto text-sm">
              <code className="text-green-400">{`// Your airdrop contract
contract ProtectedAirdrop {
    IQIEShield public qieShield;
    uint8 public minScore = 50;
    
    function claim() external {
        // On-chain trust check
        require(
            qieShield.isTrusted(msg.sender, minScore),
            "Insufficient trust score"
        );
        require(
            !qieShield.isBlacklisted(msg.sender),
            "Address is blacklisted"
        );
        
        // Process claim...
    }
}`}</code>
            </pre>
          </motion.div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
