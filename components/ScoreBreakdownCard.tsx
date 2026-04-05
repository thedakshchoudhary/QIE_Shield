"use client";

import { motion } from "framer-motion";
import { ScoreBreakdown } from "@/lib/types";

interface ScoreBreakdownCardProps {
  breakdown: ScoreBreakdown;
}

const scoreCategories = [
  { key: "base", label: "Base Identity", max: 10, color: "#6366f1" },
  { key: "github", label: "GitHub", max: 25, color: "#333" },
  { key: "twitter", label: "Twitter", max: 20, color: "#1DA1F2" },
  { key: "discord", label: "Discord", max: 15, color: "#5865F2" },
  { key: "walletAge", label: "Wallet Age", max: 15, color: "#10b981" },
  { key: "defi", label: "DeFi Activity", max: 15, color: "#f59e0b" },
];

export default function ScoreBreakdownCard({ breakdown }: ScoreBreakdownCardProps) {
  return (
    <div className="card">
      <h3 className="text-lg font-semibold text-white mb-6">Score Breakdown</h3>

      <div className="space-y-4">
        {scoreCategories.map((category, index) => {
          const score = breakdown[category.key as keyof ScoreBreakdown] || 0;
          const percentage = (score / category.max) * 100;

          return (
            <motion.div
              key={category.key}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.1 }}
            >
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-400">{category.label}</span>
                <span className="text-sm font-medium text-white">
                  {score} / {category.max}
                </span>
              </div>
              <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
                <motion.div
                  className="h-full rounded-full"
                  style={{ backgroundColor: category.color }}
                  initial={{ width: 0 }}
                  animate={{ width: `${percentage}%` }}
                  transition={{ duration: 0.8, delay: index * 0.1, ease: "easeOut" }}
                />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Total */}
      <div className="mt-6 pt-4 border-t border-white/10">
        <div className="flex justify-between items-center">
          <span className="text-white font-semibold">Total Score</span>
          <span className="text-2xl font-bold gradient-text">
            {breakdown.total} / 100
          </span>
        </div>
      </div>
    </div>
  );
}
