// Contract addresses - Update after deployment
export const CONTRACT_ADDRESSES = {
  QIEID: process.env.NEXT_PUBLIC_QIEID_ADDRESS || "",
  QIEShield: process.env.NEXT_PUBLIC_QIESHIELD_ADDRESS || "",
  QIEBadge: process.env.NEXT_PUBLIC_QIEBADGE_ADDRESS || "",
} as const;

// Chain configuration
export const CHAIN_CONFIG = {
  chainId: Number(process.env.NEXT_PUBLIC_CHAIN_ID) || 1983,
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL || "https://rpc1testnet.qie.digital/",
  explorerUrl: process.env.NEXT_PUBLIC_EXPLORER_URL || "https://testnet.qie.digital/",
} as const;

// Score thresholds and labels
export const SCORE_THRESHOLDS = {
  LOW: 25,
  MEDIUM: 50,
  HIGH: 75,
  EXCELLENT: 90,
} as const;

export const SCORE_LABELS = {
  0: "No Identity",
  10: "New Identity",
  25: "Basic Trust",
  50: "Verified",
  75: "Trusted",
  90: "Highly Trusted",
  100: "Maximum Trust",
} as const;

// Score colors
export const SCORE_COLORS = {
  low: "#ef4444",      // red
  medium: "#f59e0b",   // yellow
  high: "#10b981",     // green
} as const;

// Platform verification config
export const PLATFORMS = {
  github: {
    name: "GitHub",
    icon: "FaGithub",
    maxScore: 25,
    color: "#333",
  },
  twitter: {
    name: "Twitter",
    icon: "FaTwitter",
    maxScore: 20,
    color: "#1DA1F2",
  },
  discord: {
    name: "Discord",
    icon: "FaDiscord",
    maxScore: 15,
    color: "#5865F2",
  },
} as const;

// Badge types
export const BADGE_TYPES = {
  1: {
    name: "Early Adopter",
    description: "One of the first users to create a QIE-ID",
    requiredScore: 10,
    color: "#6366f1",
  },
  2: {
    name: "Verified Human",
    description: "Completed at least one social verification",
    requiredScore: 25,
    color: "#8b5cf6",
  },
  3: {
    name: "Trust Builder",
    description: "Achieved a trust score of 50 or higher",
    requiredScore: 50,
    color: "#22d3ee",
  },
  4: {
    name: "Reputation Master",
    description: "Achieved a trust score of 75 or higher",
    requiredScore: 75,
    color: "#10b981",
  },
  5: {
    name: "QIE Guardian",
    description: "Achieved maximum trust score of 90+",
    requiredScore: 90,
    color: "#f59e0b",
  },
  6: {
    name: "GitHub Verified",
    description: "Successfully linked and verified GitHub account",
    requiredScore: 0,
    color: "#333",
  },
  7: {
    name: "Twitter Verified",
    description: "Successfully linked and verified Twitter account",
    requiredScore: 0,
    color: "#1DA1F2",
  },
  8: {
    name: "Discord Verified",
    description: "Successfully linked and verified Discord account",
    requiredScore: 0,
    color: "#5865F2",
  },
} as const;

// API endpoints
export const API_ENDPOINTS = {
  VERIFY_GITHUB: "/api/verify/github",
  VERIFY_TWITTER: "/api/verify/twitter",
  VERIFY_DISCORD: "/api/verify/discord",
  GET_SCORE: "/api/score",
  GET_PROFILE: "/api/profile",
} as const;

// Animation durations (ms)
export const ANIMATIONS = {
  GAUGE_FILL: 1000,
  CARD_HOVER: 300,
  PAGE_TRANSITION: 500,
} as const;

// Default metadata URIs
export const DEFAULT_METADATA = {
  QIEID: "ipfs://QmDefaultQIEIDMetadata",
  BADGE: "ipfs://QmDefaultBadgeMetadata",
} as const;
