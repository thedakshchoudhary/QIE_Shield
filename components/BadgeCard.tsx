"use client";

import { motion } from "framer-motion";
import { BadgeDisplay } from "@/lib/types";
import { FiAward, FiCheck } from "react-icons/fi";

interface BadgeCardProps {
  badge: BadgeDisplay;
  locked?: boolean;
  onClick?: () => void;
}

export default function BadgeCard({ badge, locked = false, onClick }: BadgeCardProps) {
  return (
    <motion.div
      whileHover={{ scale: locked ? 1 : 1.05 }}
      whileTap={{ scale: locked ? 1 : 0.98 }}
      onClick={onClick}
      className={`
        relative overflow-hidden rounded-2xl p-6 cursor-pointer
        ${locked 
          ? "bg-gray-800/30 border border-gray-700/50 opacity-60" 
          : "glass border border-white/10 hover:border-qie-primary/50"
        }
        transition-all duration-300
      `}
    >
      {/* Background gradient effect */}
      {!locked && (
        <div
          className="absolute inset-0 opacity-20"
          style={{
            background: `radial-gradient(circle at top right, ${badge.color}, transparent 70%)`,
          }}
        />
      )}

      {/* Content */}
      <div className="relative z-10">
        {/* Badge icon */}
        <div
          className={`
            w-16 h-16 rounded-xl flex items-center justify-center mb-4
            ${locked ? "bg-gray-700" : ""}
          `}
          style={{
            backgroundColor: locked ? undefined : `${badge.color}20`,
            border: locked ? "none" : `2px solid ${badge.color}40`,
          }}
        >
          <FiAward
            className="w-8 h-8"
            style={{ color: locked ? "#6b7280" : badge.color }}
          />
        </div>

        {/* Badge name */}
        <h3
          className={`text-lg font-semibold mb-2 ${
            locked ? "text-gray-500" : "text-white"
          }`}
        >
          {badge.name}
        </h3>

        {/* Badge description */}
        <p className={`text-sm ${locked ? "text-gray-600" : "text-gray-400"}`}>
          {badge.description}
        </p>

        {/* Earned date or locked status */}
        <div className="mt-4 flex items-center">
          {locked ? (
            <span className="text-xs text-gray-600">🔒 Locked</span>
          ) : (
            <div className="flex items-center text-qie-success">
              <FiCheck className="w-4 h-4 mr-1" />
              <span className="text-xs">
                Earned {badge.earnedAt.toLocaleDateString()}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Shine effect on hover */}
      {!locked && (
        <motion.div
          className="absolute inset-0 opacity-0 hover:opacity-100 transition-opacity duration-300"
          style={{
            background:
              "linear-gradient(45deg, transparent 40%, rgba(255,255,255,0.1) 50%, transparent 60%)",
            backgroundSize: "200% 200%",
          }}
          animate={{
            backgroundPosition: ["0% 0%", "200% 200%"],
          }}
          transition={{
            duration: 1.5,
            repeat: Infinity,
            repeatDelay: 1,
          }}
        />
      )}
    </motion.div>
  );
}
