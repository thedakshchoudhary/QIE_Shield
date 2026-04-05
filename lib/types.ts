// User profile from contract
export interface UserProfile {
  qieIdTokenId: bigint;
  baseScore: number;
  githubScore: number;
  twitterScore: number;
  discordScore: number;
  walletAgeScore: number;
  defiActivityScore: number;
  lastUpdated: bigint;
  isBlacklisted: boolean;
  blacklistReason: string;
}

// Verification data from contract
export interface VerificationData {
  platform: string;
  accountId: string;
  accountAge: bigint;
  followers: number;
  timestamp: bigint;
  verified: boolean;
}

// Score breakdown
export interface ScoreBreakdown {
  base: number;
  github: number;
  twitter: number;
  discord: number;
  walletAge: number;
  defi: number;
  total: number;
}

// Badge type info
export interface BadgeType {
  name: string;
  description: string;
  imageURI: string;
  requiredScore: bigint;
  active: boolean;
}

// User badge info
export interface UserBadge {
  badgeTypeId: bigint;
  earnedAt: bigint;
  platform: string;
  tokenId: bigint;
}

// Frontend badge display
export interface BadgeDisplay {
  id: number;
  name: string;
  description: string;
  imageUrl: string;
  earnedAt: Date;
  platform?: string;
  color: string;
}

// Verification request
export interface VerificationRequest {
  platform: "github" | "twitter" | "discord";
  code?: string;
  accessToken?: string;
}

// Verification response from oracle
export interface VerificationResponse {
  success: boolean;
  platform: string;
  accountId: string;
  accountAge: number;
  followers: number;
  timestamp: number;
  nonce: string;
  signature: string;
  error?: string;
}

// Trust score info for display
export interface TrustScoreInfo {
  score: number;
  level: "low" | "medium" | "high" | "excellent";
  label: string;
  color: string;
  breakdown: ScoreBreakdown;
}

// Platform config
export interface PlatformConfig {
  name: string;
  icon: string;
  maxScore: number;
  color: string;
  verified: boolean;
  score: number;
}

// Transaction state
export interface TxState {
  status: "idle" | "pending" | "success" | "error";
  hash?: string;
  error?: string;
}

// API error response
export interface ApiError {
  error: string;
  message: string;
  code?: number;
}

// Store state
export interface AppState {
  address: string | null;
  hasQIEID: boolean;
  qieIdTokenId: bigint | null;
  trustScore: number;
  scoreBreakdown: ScoreBreakdown | null;
  badges: BadgeDisplay[];
  verifications: Record<string, VerificationData>;
  isLoading: boolean;
  error: string | null;
}

// Store actions
export interface AppActions {
  setAddress: (address: string | null) => void;
  setHasQIEID: (hasQIEID: boolean) => void;
  setQIEIDTokenId: (tokenId: bigint | null) => void;
  setTrustScore: (score: number) => void;
  setScoreBreakdown: (breakdown: ScoreBreakdown | null) => void;
  setBadges: (badges: BadgeDisplay[]) => void;
  setVerification: (platform: string, data: VerificationData) => void;
  setLoading: (isLoading: boolean) => void;
  setError: (error: string | null) => void;
  reset: () => void;
}

// Combined store type
export type AppStore = AppState & AppActions;
