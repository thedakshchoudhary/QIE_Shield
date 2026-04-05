import { NextRequest, NextResponse } from "next/server";
import { ethers } from "ethers";
import { CONTRACT_ADDRESSES, CHAIN_CONFIG } from "@/lib/constants";
import QIEShieldABI from "@/lib/abis/QIEShield.json";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const address = searchParams.get("address");

    if (!address || !ethers.isAddress(address)) {
      return NextResponse.json(
        { error: "Valid address is required" },
        { status: 400 }
      );
    }

    // Connect to QIE network
    const provider = new ethers.JsonRpcProvider(CHAIN_CONFIG.rpcUrl);
    
    // Create contract instance
    const qieShield = new ethers.Contract(
      CONTRACT_ADDRESSES.QIEShield,
      QIEShieldABI,
      provider
    );

    // Get trust score
    const trustScore = await qieShield.getTrustScore(address);
    
    // Get score breakdown
    const breakdown = await qieShield.getScoreBreakdown(address);
    
    // Check if blacklisted
    const isBlacklisted = await qieShield.isBlacklisted(address);

    return NextResponse.json({
      address,
      trustScore: Number(trustScore),
      breakdown: {
        base: Number(breakdown.base),
        github: Number(breakdown.github),
        twitter: Number(breakdown.twitter),
        discord: Number(breakdown.discord),
        walletAge: Number(breakdown.walletAge),
        defi: Number(breakdown.defi),
        total: Number(breakdown.total),
      },
      isBlacklisted,
    });
  } catch (error: any) {
    console.error("Score fetch error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to fetch score" },
      { status: 500 }
    );
  }
}
