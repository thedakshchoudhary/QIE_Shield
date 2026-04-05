"use client";

import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { FiPlus, FiArrowRight, FiExternalLink } from "react-icons/fi";
import {
  Header,
  Footer,
  TrustGauge,
  ScoreBreakdownCard,
  BadgeCard,
  Button,
} from "@/components";
import { useQIEShield } from "@/hooks/useQIEShield";
import { BADGE_TYPES } from "@/lib/constants";
import { BadgeDisplay } from "@/lib/types";

export default function Dashboard() {
  const router = useRouter();
  const { address, isConnected } = useAccount();
  const {
    hasQIEID,
    trustScore,
    scoreBreakdown,
    badges,
    isLoading,
    mintQIEID,
    isMinting,
    refreshWalletSignals,
  } = useQIEShield();

  // Best-effort: refresh wallet age + DeFi signals after identity exists
  useEffect(() => {
    if (!isConnected || !hasQIEID) return;
    refreshWalletSignals().catch(() => {
      // Ignore: endpoints may be disabled if oracle key isn't configured
    });
  }, [hasQIEID, isConnected, refreshWalletSignals]);

  // Redirect if not connected
  useEffect(() => {
    if (!isConnected) {
      router.push("/");
    }
  }, [isConnected, router]);

  if (!isConnected) {
    return null;
  }

  // All available badges for display
  const allBadges: BadgeDisplay[] = Object.entries(BADGE_TYPES).map(([id, badge]) => ({
    id: Number(id),
    name: badge.name,
    description: badge.description,
    imageUrl: "",
    earnedAt: new Date(),
    color: badge.color,
  }));

  // Check which badges user has earned
  const earnedBadgeIds = badges.map((b) => b.id);

  return (
    <main className="min-h-screen">
      <Header />

      <div className="pt-24 pb-12 px-4">
        <div className="max-w-7xl mx-auto">
          {/* Page header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-8"
          >
            <h1 className="text-3xl font-bold mb-2">Dashboard</h1>
            <p className="text-gray-400">
              Manage your QIE-ID and trust score
            </p>
          </motion.div>

          {/* No QIE-ID state */}
          {!hasQIEID && (
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="glass p-12 rounded-3xl text-center mb-8"
            >
              <div className="w-20 h-20 mx-auto bg-gradient-to-br from-qie-primary to-qie-secondary rounded-2xl flex items-center justify-center mb-6">
                <FiPlus className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-2xl font-bold mb-4">Create Your QIE-ID</h2>
              <p className="text-gray-400 mb-8 max-w-md mx-auto">
                Mint your soulbound identity NFT to start building your trust score.
                This is free and only takes a few seconds.
              </p>
              <Button
                onClick={() => mintQIEID()}
                isLoading={isMinting}
                size="lg"
              >
                {isMinting ? "Minting..." : "Mint QIE-ID"}
              </Button>
            </motion.div>
          )}

          {/* Has QIE-ID - Show dashboard */}
          {hasQIEID && (
            <div className="grid lg:grid-cols-3 gap-8">
              {/* Left column - Trust Score */}
              <div className="lg:col-span-1 space-y-8">
                {/* Trust Score Card */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="card text-center"
                >
                  <h3 className="text-lg font-semibold mb-6">Your Trust Score</h3>
                  <TrustGauge score={trustScore} size="lg" />
                  <div className="mt-6 pt-6 border-t border-white/10">
                    <Link href="/verify">
                      <Button variant="secondary" className="w-full">
                        <span>Improve Score</span>
                        <FiArrowRight className="ml-2" />
                      </Button>
                    </Link>
                  </div>
                </motion.div>

                {/* QIE-ID Info */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.1 }}
                  className="card"
                >
                  <h3 className="text-lg font-semibold mb-4">Your QIE-ID</h3>
                  <div className="space-y-3">
                    <div className="flex justify-between">
                      <span className="text-gray-400">Address</span>
                      <span className="text-white font-mono text-sm">
                        {address?.slice(0, 6)}...{address?.slice(-4)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Status</span>
                      <span className="text-qie-success">Active</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-gray-400">Badges Earned</span>
                      <span className="text-white">{badges.length}</span>
                    </div>
                  </div>
                  <div className="mt-4 pt-4 border-t border-white/10">
                    <a
                      href={`https://testnet.qie.digital/address/${address}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-center text-qie-primary hover:text-qie-secondary transition-colors"
                    >
                      <span className="text-sm">View on Explorer</span>
                      <FiExternalLink className="ml-2 w-4 h-4" />
                    </a>
                  </div>
                </motion.div>
              </div>

              {/* Right column - Breakdown & Badges */}
              <div className="lg:col-span-2 space-y-8">
                {/* Score Breakdown */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.2 }}
                >
                  {scoreBreakdown && (
                    <ScoreBreakdownCard breakdown={scoreBreakdown} />
                  )}
                </motion.div>

                {/* Quick Actions */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.3 }}
                  className="card"
                >
                  <h3 className="text-lg font-semibold mb-4">Quick Actions</h3>
                  <div className="grid sm:grid-cols-3 gap-4">
                    <Link href="/verify">
                      <div className="glass p-4 rounded-xl hover:border-qie-primary/50 transition-all cursor-pointer">
                        <h4 className="font-medium mb-1">Verify Socials</h4>
                        <p className="text-sm text-gray-400">Connect accounts</p>
                      </div>
                    </Link>
                    <Link href="/badges">
                      <div className="glass p-4 rounded-xl hover:border-qie-primary/50 transition-all cursor-pointer">
                        <h4 className="font-medium mb-1">View Badges</h4>
                        <p className="text-sm text-gray-400">See achievements</p>
                      </div>
                    </Link>
                    <Link href="/docs">
                      <div className="glass p-4 rounded-xl hover:border-qie-primary/50 transition-all cursor-pointer">
                        <h4 className="font-medium mb-1">Integration SDK</h4>
                        <p className="text-sm text-gray-400">For developers</p>
                      </div>
                    </Link>
                  </div>
                </motion.div>

                {/* Recent Badges */}
                <motion.div
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: 0.4 }}
                  className="card"
                >
                  <div className="flex justify-between items-center mb-6">
                    <h3 className="text-lg font-semibold">Your Badges</h3>
                    <Link href="/badges">
                      <span className="text-qie-primary text-sm hover:text-qie-secondary transition-colors">
                        View All →
                      </span>
                    </Link>
                  </div>
                  <div className="grid sm:grid-cols-2 md:grid-cols-3 gap-4">
                    {allBadges.slice(0, 3).map((badge) => (
                      <BadgeCard
                        key={badge.id}
                        badge={badge}
                        locked={!earnedBadgeIds.includes(badge.id)}
                      />
                    ))}
                  </div>
                </motion.div>
              </div>
            </div>
          )}
        </div>
      </div>

      <Footer />
    </main>
  );
}
