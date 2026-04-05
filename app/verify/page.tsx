"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAccount } from "wagmi";
import { useRouter, useSearchParams } from "next/navigation";
import toast from "react-hot-toast";
import { Header, Footer, VerificationCard, TrustGauge } from "@/components";
import { useQIEShield } from "@/hooks/useQIEShield";

export default function VerifyPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { isConnected } = useAccount();
  const {
    hasQIEID,
    trustScore,
    scoreBreakdown,
    verifications,
    beginPlatformVerification,
    consumeAndSubmitVerification,
  } = useQIEShield();

  const [loadingPlatform, setLoadingPlatform] = useState<string | null>(null);

  // Finalize OAuth callback when redirected back
  useEffect(() => {
    const state = searchParams.get("state");
    const platform = searchParams.get("platform");
    const error = searchParams.get("error");

    if (error) {
      toast.error(`${platform || "verification"} failed: ${error}`);
      router.replace("/verify");
      return;
    }

    if (!state || !platform) return;
    if (platform !== "github" && platform !== "discord" && platform !== "twitter") return;

    (async () => {
      setLoadingPlatform(platform);
      try {
        await consumeAndSubmitVerification(state);
        toast.success(`${platform} verified successfully!`);
      } catch (e: any) {
        toast.error(e?.message || "Verification failed");
      } finally {
        setLoadingPlatform(null);
        router.replace("/verify");
      }
    })();
  }, [consumeAndSubmitVerification, router, searchParams]);

  // Redirect if not connected
  useEffect(() => {
    if (!isConnected) {
      router.push("/");
    }
  }, [isConnected, router]);

  if (!isConnected) {
    return null;
  }

  // Handle verification
  const handleVerify = async (platform: "github" | "discord" | "twitter") => {
    if (!hasQIEID) {
      toast.error("Please create your QIE-ID first");
      router.push("/dashboard");
      return;
    }

    setLoadingPlatform(platform);
    
    try {
      const { authUrl } = await beginPlatformVerification(platform);
      window.location.href = authUrl;
    } catch (error: any) {
      toast.error(error.message || "Verification failed");
    } finally {
      setLoadingPlatform(null);
    }
  };

  return (
    <main className="min-h-screen">
      <Header />

      <div className="pt-24 pb-12 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Page header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-3xl font-bold mb-4">Verify Your Identity</h1>
            <p className="text-gray-400 max-w-xl mx-auto">
              Connect your social accounts to increase your trust score.
              Each verification is processed by QIE oracles and adds to your Q-Score.
            </p>
          </motion.div>

          {/* Current Score */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="glass p-8 rounded-2xl text-center mb-12"
          >
            <p className="text-gray-400 mb-4">Your Current Trust Score</p>
            <TrustGauge score={trustScore} size="md" />
          </motion.div>

          {/* No QIE-ID warning */}
          {!hasQIEID && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              className="bg-qie-warning/20 border border-qie-warning/50 rounded-xl p-6 mb-8 text-center"
            >
              <p className="text-qie-warning font-medium">
                You need to create a QIE-ID before verifying your social accounts.
              </p>
              <button
                onClick={() => router.push("/dashboard")}
                className="mt-4 text-qie-primary hover:text-qie-secondary transition-colors"
              >
                Go to Dashboard →
              </button>
            </motion.div>
          )}

          {/* Verification Cards */}
          <div className="space-y-6">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
            >
              <VerificationCard
                platform="github"
                verified={!!scoreBreakdown && scoreBreakdown.github > 0}
                score={scoreBreakdown?.github ?? 0}
                isLoading={loadingPlatform === "github"}
                onVerify={() => handleVerify("github")}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.3 }}
            >
              <VerificationCard
                platform="discord"
                verified={!!scoreBreakdown && scoreBreakdown.discord > 0}
                score={scoreBreakdown?.discord ?? 0}
                isLoading={loadingPlatform === "discord"}
                onVerify={() => handleVerify("discord")}
              />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.4 }}
            >
              <VerificationCard
                platform="twitter"
                verified={!!scoreBreakdown && scoreBreakdown.twitter > 0}
                score={scoreBreakdown?.twitter ?? 0}
                isLoading={loadingPlatform === "twitter"}
                onVerify={() => handleVerify("twitter")}
              />
            </motion.div>
          </div>

          {/* Info section */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="mt-12 card"
          >
            <h3 className="text-lg font-semibold mb-4">How Verification Works</h3>
            <div className="space-y-4 text-gray-400">
              <p>
                1. Click &quot;Connect&quot; to initiate OAuth authentication with the platform.
              </p>
              <p>
                2. Our oracle verifies your account age, activity, and followers.
              </p>
              <p>
                3. The oracle signs an attestation that&apos;s submitted to the blockchain.
              </p>
              <p>
                4. Your Q-Score updates automatically based on verified credentials.
              </p>
            </div>
          </motion.div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
