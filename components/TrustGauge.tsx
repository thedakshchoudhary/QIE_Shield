"use client";

import { motion } from "framer-motion";
import { useMemo } from "react";
import { SCORE_THRESHOLDS } from "@/lib/constants";

interface TrustGaugeProps {
  score: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  animated?: boolean;
}

export default function TrustGauge({
  score,
  size = "md",
  showLabel = true,
  animated = true,
}: TrustGaugeProps) {
  const sizeConfig = {
    sm: { width: 120, stroke: 8, fontSize: "text-2xl" },
    md: { width: 200, stroke: 12, fontSize: "text-4xl" },
    lg: { width: 280, stroke: 16, fontSize: "text-6xl" },
  };

  const config = sizeConfig[size];
  const radius = (config.width - config.stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  
  // Calculate progress (0-100 maps to 0-270 degrees, leaving gap at bottom)
  const progress = Math.min(Math.max(score, 0), 100);
  const progressOffset = circumference - (progress / 100) * circumference * 0.75;

  // Determine color based on score
  const scoreColor = useMemo(() => {
    if (score >= SCORE_THRESHOLDS.HIGH) return "#10b981"; // green
    if (score >= SCORE_THRESHOLDS.MEDIUM) return "#f59e0b"; // yellow
    return "#ef4444"; // red
  }, [score]);

  // Get score label
  const scoreLabel = useMemo(() => {
    if (score >= 90) return "Excellent";
    if (score >= 75) return "Trusted";
    if (score >= 50) return "Verified";
    if (score >= 25) return "Basic";
    if (score > 0) return "New";
    return "No Score";
  }, [score]);

  return (
    <div className="relative inline-flex flex-col items-center">
      <svg
        width={config.width}
        height={config.width}
        viewBox={`0 0 ${config.width} ${config.width}`}
        className="transform -rotate-[135deg]"
      >
        {/* Background circle */}
        <circle
          cx={config.width / 2}
          cy={config.width / 2}
          r={radius}
          fill="none"
          stroke="rgba(255, 255, 255, 0.1)"
          strokeWidth={config.stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * 0.25}
        />

        {/* Progress circle */}
        <motion.circle
          cx={config.width / 2}
          cy={config.width / 2}
          r={radius}
          fill="none"
          stroke={scoreColor}
          strokeWidth={config.stroke}
          strokeLinecap="round"
          strokeDasharray={circumference}
          initial={animated ? { strokeDashoffset: circumference } : { strokeDashoffset: progressOffset }}
          animate={{ strokeDashoffset: progressOffset }}
          transition={{ duration: 1.5, ease: "easeOut" }}
          style={{
            filter: `drop-shadow(0 0 10px ${scoreColor})`,
          }}
        />

        {/* Gradient definition */}
        <defs>
          <linearGradient id="scoreGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#ef4444" />
            <stop offset="50%" stopColor="#f59e0b" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
      </svg>

      {/* Score text in center */}
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <motion.span
          className={`${config.fontSize} font-bold`}
          style={{ color: scoreColor }}
          initial={animated ? { opacity: 0, scale: 0.5 } : { opacity: 1, scale: 1 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5, duration: 0.5 }}
        >
          {score}
        </motion.span>
        {showLabel && (
          <motion.span
            className="text-gray-400 text-sm mt-1"
            initial={animated ? { opacity: 0 } : { opacity: 1 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.8 }}
          >
            {scoreLabel}
          </motion.span>
        )}
      </div>
    </div>
  );
}
