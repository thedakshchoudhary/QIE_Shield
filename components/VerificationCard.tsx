"use client";

import { motion } from "framer-motion";
import { FaGithub, FaTwitter, FaDiscord } from "react-icons/fa";
import { FiCheck, FiArrowRight, FiLoader } from "react-icons/fi";
import { PLATFORMS } from "@/lib/constants";

interface VerificationCardProps {
  platform: "github" | "twitter" | "discord";
  verified: boolean;
  score: number;
  isLoading?: boolean;
  onVerify: () => void;
}

const icons = {
  github: FaGithub,
  twitter: FaTwitter,
  discord: FaDiscord,
};

export default function VerificationCard({
  platform,
  verified,
  score,
  isLoading = false,
  onVerify,
}: VerificationCardProps) {
  const config = PLATFORMS[platform];
  const Icon = icons[platform];
  const maxScore = config.maxScore;
  const percentage = (score / maxScore) * 100;

  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      className={`
        card relative overflow-hidden
        ${verified ? "border-qie-success/50" : "border-white/10"}
      `}
    >
      {/* Background accent */}
      <div
        className="absolute top-0 right-0 w-32 h-32 opacity-10 transform translate-x-8 -translate-y-8"
        style={{ backgroundColor: config.color }}
      />

      <div className="relative z-10">
        {/* Header */}
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center space-x-3">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ backgroundColor: `${config.color}20` }}
            >
              <Icon className="w-6 h-6" style={{ color: config.color }} />
            </div>
            <div>
              <h3 className="font-semibold text-white">{config.name}</h3>
              <p className="text-sm text-gray-400">
                +{maxScore} max points
              </p>
            </div>
          </div>

          {/* Status badge */}
          {verified ? (
            <div className="flex items-center space-x-1 bg-qie-success/20 text-qie-success px-3 py-1 rounded-full">
              <FiCheck className="w-4 h-4" />
              <span className="text-sm font-medium">Verified</span>
            </div>
          ) : (
            <div className="flex items-center space-x-1 bg-gray-700/50 text-gray-400 px-3 py-1 rounded-full">
              <span className="text-sm">Not verified</span>
            </div>
          )}
        </div>

        {/* Score progress */}
        {verified && (
          <div className="mb-4">
            <div className="flex justify-between text-sm mb-2">
              <span className="text-gray-400">Score contribution</span>
              <span className="text-white font-medium">
                +{score} / {maxScore}
              </span>
            </div>
            <div className="h-2 bg-gray-700 rounded-full overflow-hidden">
              <motion.div
                className="h-full rounded-full"
                style={{ backgroundColor: config.color }}
                initial={{ width: 0 }}
                animate={{ width: `${percentage}%` }}
                transition={{ duration: 0.8, ease: "easeOut" }}
              />
            </div>
          </div>
        )}

        {/* Action button */}
        {!verified && (
          <motion.button
            whileHover={{ scale: 1.02 }}
            whileTap={{ scale: 0.98 }}
            onClick={onVerify}
            disabled={isLoading}
            className={`
              w-full py-3 rounded-xl font-medium flex items-center justify-center space-x-2
              transition-all duration-300
              ${isLoading
                ? "bg-gray-700 text-gray-400 cursor-not-allowed"
                : "bg-gradient-to-r from-qie-primary to-qie-secondary text-white hover:shadow-qie"
              }
            `}
          >
            {isLoading ? (
              <>
                <FiLoader className="w-5 h-5 animate-spin" />
                <span>Verifying...</span>
              </>
            ) : (
              <>
                <span>Connect {config.name}</span>
                <FiArrowRight className="w-5 h-5" />
              </>
            )}
          </motion.button>
        )}

        {/* Verified info */}
        {verified && (
          <div className="text-center py-2">
            <p className="text-sm text-gray-400">
              Account verified and score applied
            </p>
          </div>
        )}
      </div>
    </motion.div>
  );
}
