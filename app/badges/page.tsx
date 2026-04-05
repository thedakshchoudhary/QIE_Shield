"use client";

import { useEffect } from "react";
import { motion } from "framer-motion";
import { useAccount } from "wagmi";
import { useRouter } from "next/navigation";
import { Header, Footer, BadgeCard } from "@/components";
import { useQIEShield } from "@/hooks/useQIEShield";
import { BADGE_TYPES } from "@/lib/constants";
import { BadgeDisplay } from "@/lib/types";

export default function BadgesPage() {
  const router = useRouter();
  const { isConnected } = useAccount();
  const { badges, trustScore } = useQIEShield();

  // Redirect if not connected
  useEffect(() => {
    if (!isConnected) {
      router.push("/");
    }
  }, [isConnected, router]);

  if (!isConnected) {
    return null;
  }

  // Convert BADGE_TYPES to display format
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

  // Separate earned and locked badges
  const earnedBadges = allBadges.filter((b) => earnedBadgeIds.includes(b.id));
  const lockedBadges = allBadges.filter((b) => !earnedBadgeIds.includes(b.id));

  return (
    <main className="min-h-screen">
      <Header />

      <div className="pt-24 pb-12 px-4">
        <div className="max-w-7xl mx-auto">
          {/* Page header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-3xl font-bold mb-4">Achievement Badges</h1>
            <p className="text-gray-400 max-w-xl mx-auto">
              Earn soulbound badges as you build your trust score. Each badge is
              a non-transferable NFT that proves your achievements.
            </p>
          </motion.div>

          {/* Stats */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid grid-cols-3 gap-4 mb-12"
          >
            <div className="glass p-6 rounded-xl text-center">
              <p className="text-3xl font-bold gradient-text">{earnedBadges.length}</p>
              <p className="text-gray-400 text-sm">Badges Earned</p>
            </div>
            <div className="glass p-6 rounded-xl text-center">
              <p className="text-3xl font-bold gradient-text">{lockedBadges.length}</p>
              <p className="text-gray-400 text-sm">Badges Locked</p>
            </div>
            <div className="glass p-6 rounded-xl text-center">
              <p className="text-3xl font-bold gradient-text">{trustScore}</p>
              <p className="text-gray-400 text-sm">Trust Score</p>
            </div>
          </motion.div>

          {/* Earned Badges */}
          {earnedBadges.length > 0 && (
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: 0.2 }}
              className="mb-12"
            >
              <h2 className="text-xl font-semibold mb-6">
                🏆 Earned Badges ({earnedBadges.length})
              </h2>
              <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
                {earnedBadges.map((badge, index) => (
                  <motion.div
                    key={badge.id}
                    initial={{ opacity: 0, scale: 0.9 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: 0.1 * index }}
                  >
                    <BadgeCard badge={badge} />
                  </motion.div>
                ))}
              </div>
            </motion.div>
          )}

          {/* Locked Badges */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
          >
            <h2 className="text-xl font-semibold mb-6">
              🔒 Locked Badges ({lockedBadges.length})
            </h2>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-6">
              {lockedBadges.map((badge, index) => (
                <motion.div
                  key={badge.id}
                  initial={{ opacity: 0, scale: 0.9 }}
                  animate={{ opacity: 1, scale: 1 }}
                  transition={{ delay: 0.1 * index }}
                >
                  <BadgeCard badge={badge} locked />
                </motion.div>
              ))}
            </div>
          </motion.div>

          {/* Badge requirements info */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="mt-12 card"
          >
            <h3 className="text-lg font-semibold mb-4">How to Earn Badges</h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="space-y-3">
                <h4 className="font-medium text-qie-primary">Score-Based Badges</h4>
                <ul className="text-gray-400 space-y-2 text-sm">
                  <li>• Early Adopter: Create a QIE-ID (10+ score)</li>
                  <li>• Verified Human: Complete one verification (25+ score)</li>
                  <li>• Trust Builder: Reach 50 trust score</li>
                  <li>• Reputation Master: Reach 75 trust score</li>
                  <li>• QIE Guardian: Reach 90+ trust score</li>
                </ul>
              </div>
              <div className="space-y-3">
                <h4 className="font-medium text-qie-primary">Platform Badges</h4>
                <ul className="text-gray-400 space-y-2 text-sm">
                  <li>• GitHub Verified: Connect and verify GitHub</li>
                  <li>• Twitter Verified: Connect and verify Twitter</li>
                  <li>• Discord Verified: Connect and verify Discord</li>
                </ul>
              </div>
            </div>
          </motion.div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
