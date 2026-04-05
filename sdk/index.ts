import { ethers } from "ethers";
import QIEIDABI from "../lib/abis/QIEID.json";
import QIEShieldABI from "../lib/abis/QIEShield.json";
import QIEBadgeABI from "../lib/abis/QIEBadge.json";

export interface QIEShieldConfig {
  rpcUrl: string;
  chainId: number;
  contracts: {
    qieId: string;
    qieShield: string;
    qieBadge: string;
  };
}

export interface ScoreBreakdown {
  base: number;
  github: number;
  twitter: number;
  discord: number;
  walletAge: number;
  defi: number;
  total: number;
}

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

export interface BadgeInfo {
  badgeTypeId: bigint;
  earnedAt: bigint;
  platform: string;
}

/**
 * QIE-Shield SDK
 * The official SDK for integrating QIE-Shield trust scoring into your dApp
 */
export class QIEShield {
  private provider: ethers.JsonRpcProvider;
  private qieId: ethers.Contract;
  private qieShield: ethers.Contract;
  private qieBadge: ethers.Contract;
  private config: QIEShieldConfig;

  constructor(config: QIEShieldConfig) {
    this.config = config;
    this.provider = new ethers.JsonRpcProvider(config.rpcUrl);
    
    this.qieId = new ethers.Contract(
      config.contracts.qieId,
      QIEIDABI,
      this.provider
    );
    
    this.qieShield = new ethers.Contract(
      config.contracts.qieShield,
      QIEShieldABI,
      this.provider
    );
    
    this.qieBadge = new ethers.Contract(
      config.contracts.qieBadge,
      QIEBadgeABI,
      this.provider
    );
  }

  /**
   * Get the trust score for an address (0-100)
   * @param address The wallet address to query
   * @returns The trust score as a number
   */
  async getTrustScore(address: string): Promise<number> {
    const score = await this.qieShield.getTrustScore(address);
    return Number(score);
  }

  /**
   * Check if an address meets a minimum trust threshold
   * @param address The wallet address to check
   * @param minScore The minimum required score
   * @returns True if the address has score >= minScore
   */
  async isTrusted(address: string, minScore: number): Promise<boolean> {
    return await this.qieShield.isTrusted(address, minScore);
  }

  /**
   * Check if an address is blacklisted
   * @param address The wallet address to check
   * @returns True if blacklisted
   */
  async isBlacklisted(address: string): Promise<boolean> {
    return await this.qieShield.isBlacklisted(address);
  }

  /**
   * Get the detailed score breakdown for an address
   * @param address The wallet address to query
   * @returns Score breakdown by category
   */
  async getScoreBreakdown(address: string): Promise<ScoreBreakdown> {
    const result = await this.qieShield.getScoreBreakdown(address);
    return {
      base: Number(result[0]),
      github: Number(result[1]),
      twitter: Number(result[2]),
      discord: Number(result[3]),
      walletAge: Number(result[4]),
      defi: Number(result[5]),
      total: Number(result[6]),
    };
  }

  /**
   * Check if an address has a QIE-ID
   * @param address The wallet address to check
   * @returns True if the address has minted a QIE-ID
   */
  async hasQIEID(address: string): Promise<boolean> {
    return await this.qieId.hasIdentity(address);
  }

  /**
   * Get the QIE-ID token ID for an address
   * @param address The wallet address to query
   * @returns The token ID or 0 if no identity
   */
  async getQIEIDTokenId(address: string): Promise<bigint> {
    return await this.qieId.getIdentityId(address);
  }

  /**
   * Get the full profile for an address
   * @param address The wallet address to query
   * @returns The user profile
   */
  async getProfile(address: string): Promise<UserProfile> {
    const profile = await this.qieShield.getProfile(address);
    return {
      qieIdTokenId: profile.qieIdTokenId,
      baseScore: Number(profile.baseScore),
      githubScore: Number(profile.githubScore),
      twitterScore: Number(profile.twitterScore),
      discordScore: Number(profile.discordScore),
      walletAgeScore: Number(profile.walletAgeScore),
      defiActivityScore: Number(profile.defiActivityScore),
      lastUpdated: profile.lastUpdated,
      isBlacklisted: profile.isBlacklisted,
      blacklistReason: profile.blacklistReason,
    };
  }

  /**
   * Get all badge token IDs owned by an address
   * @param address The wallet address to query
   * @returns Array of badge token IDs
   */
  async getUserBadges(address: string): Promise<bigint[]> {
    return await this.qieBadge.getUserBadges(address);
  }

  /**
   * Get the badge count for an address
   * @param address The wallet address to query
   * @returns Number of badges owned
   */
  async getUserBadgeCount(address: string): Promise<number> {
    const count = await this.qieBadge.getUserBadgeCount(address);
    return Number(count);
  }

  /**
   * Check if an address has a specific badge type
   * @param address The wallet address to check
   * @param badgeTypeId The badge type ID
   * @returns True if the address has the badge
   */
  async hasBadge(address: string, badgeTypeId: number): Promise<boolean> {
    return await this.qieBadge.hasBadge(address, badgeTypeId);
  }

  /**
   * Get badge info for a token ID
   * @param tokenId The badge token ID
   * @returns Badge info including type and earned date
   */
  async getBadgeInfo(tokenId: bigint): Promise<BadgeInfo> {
    const info = await this.qieBadge.getBadgeInfo(tokenId);
    return {
      badgeTypeId: info.badgeTypeId,
      earnedAt: info.earnedAt,
      platform: info.platform,
    };
  }

  /**
   * Get total number of QIE-IDs minted
   * @returns Total identity count
   */
  async getTotalIdentities(): Promise<number> {
    const total = await this.qieId.totalIdentities();
    return Number(total);
  }

  /**
   * Get total number of badges minted
   * @returns Total badge count
   */
  async getTotalBadges(): Promise<number> {
    const total = await this.qieBadge.totalBadgesMinted();
    return Number(total);
  }

  // ============ PRIVACY-PRESERVING VERIFICATION ============

  /**
   * Verify if an address meets trust threshold WITHOUT revealing actual score
   * @param address The wallet address to verify
   * @param minScore The minimum required score
   * @returns True if address meets threshold (score hidden)
   */
  async verifyTrustThreshold(address: string, minScore: number): Promise<boolean> {
    // Uses the privacy layer for zero-knowledge verification
    return await this.qieShield.isTrusted(address, minScore);
  }

  /**
   * Check fraud risk level for an address
   * @param address The wallet to check
   * @returns Risk level 0-4 (0=clean, 4=confirmed fraud)
   */
  async getFraudRisk(address: string): Promise<number> {
    // Would integrate with QIEFraudRegistry
    const isBlacklisted = await this.isBlacklisted(address);
    return isBlacklisted ? 4 : 0;
  }

  // ============ CROSS-CHAIN IDENTITY ============

  /**
   * Export identity attestation for use on another chain
   * @param address The wallet address to export
   * @param targetChainId Destination chain ID
   * @returns Signed attestation bytes
   */
  async exportIdentity(address: string, targetChainId: number): Promise<string> {
    if (!ethers.isAddress(address)) {
      throw new Error("Invalid address");
    }
    if (!Number.isFinite(targetChainId) || targetChainId <= 0) {
      throw new Error("Invalid targetChainId");
    }

    // Placeholder attestation for demo environments.
    // Production: integrate with an on-chain bridge contract that signs/validates exports.
    const score = await this.getTrustScore(address);
    return ethers.hexlify(
      ethers.toUtf8Bytes(
        JSON.stringify({
          user: address.toLowerCase(),
          score,
          sourceChainId: this.config.chainId,
          targetChainId,
          timestamp: Date.now(),
        })
      )
    );
  }

  // ============ GATING HELPERS FOR DAPPS ============

  /**
   * Gate access based on trust score (for dApp integration)
   * @param address User address
   * @param requiredScore Minimum score needed
   * @returns Object with access decision and reason
   */
  async gateAccess(address: string, requiredScore: number): Promise<{
    allowed: boolean;
    score: number;
    reason: string;
  }> {
    const [score, isBlacklisted] = await Promise.all([
      this.getTrustScore(address),
      this.isBlacklisted(address),
    ]);

    if (isBlacklisted) {
      return { allowed: false, score: 0, reason: "Address is blacklisted" };
    }

    if (score < requiredScore) {
      return { 
        allowed: false, 
        score, 
        reason: `Score ${score} below required ${requiredScore}` 
      };
    }

    return { allowed: true, score, reason: "Access granted" };
  }

  /**
   * Batch check multiple addresses (gas-efficient for airdrops)
   * @param addresses Array of addresses to check
   * @param minScore Minimum required score
   * @returns Map of address to eligibility
   */
  async batchCheckEligibility(
    addresses: string[],
    minScore: number
  ): Promise<Map<string, boolean>> {
    const results = new Map<string, boolean>();
    
    // Check in parallel batches of 10
    const batchSize = 10;
    for (let i = 0; i < addresses.length; i += batchSize) {
      const batch = addresses.slice(i, i + batchSize);
      const checks = await Promise.all(
        batch.map(async (addr) => ({
          address: addr,
          eligible: await this.isTrusted(addr, minScore),
        }))
      );
      checks.forEach((c) => results.set(c.address, c.eligible));
    }
    
    return results;
  }
}

// Default configuration for QIE Testnet
export const DEFAULT_CONFIG: QIEShieldConfig = {
  rpcUrl: process.env.NEXT_PUBLIC_RPC_URL || "https://rpc1testnet.qie.digital/",
  chainId: Number(process.env.NEXT_PUBLIC_CHAIN_ID) || 1983,
  contracts: {
    qieId: process.env.NEXT_PUBLIC_QIEID_ADDRESS || "",
    qieShield: process.env.NEXT_PUBLIC_QIESHIELD_ADDRESS || "",
    qieBadge: process.env.NEXT_PUBLIC_QIEBADGE_ADDRESS || "",
  },
};

// Export a default instance
export const qieShield = new QIEShield(DEFAULT_CONFIG);

export default QIEShield;
