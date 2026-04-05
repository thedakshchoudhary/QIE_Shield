import { NextRequest, NextResponse } from "next/server";
import { ethers } from "ethers";
import { prisma } from "@/lib/prisma";
import QIEShieldABI from "@/lib/abis/QIEShield.json";

export const runtime = "nodejs";

const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || "https://rpc1testnet.qie.digital/";
const QIESHIELD_ADDRESS = process.env.NEXT_PUBLIC_QIESHIELD_ADDRESS || "";
const ORACLE_PRIVATE_KEY = process.env.ORACLE_PRIVATE_KEY || "";

function scoreFromTxCount(txCount: number): number {
  if (txCount >= 100) return 15;
  if (txCount >= 50) return 12;
  if (txCount >= 20) return 8;
  if (txCount >= 5) return 5;
  if (txCount >= 1) return 2;
  return 0;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const address = String(body.address || "").toLowerCase();

    if (!address || !ethers.isAddress(address)) {
      return NextResponse.json({ error: "Valid address is required" }, { status: 400 });
    }

    if (!ethers.isAddress(QIESHIELD_ADDRESS)) {
      return NextResponse.json({ error: "NEXT_PUBLIC_QIESHIELD_ADDRESS is not set" }, { status: 500 });
    }

    if (!ORACLE_PRIVATE_KEY) {
      return NextResponse.json(
        { error: "ORACLE_PRIVATE_KEY is not set (required to submit on-chain DeFi score update)" },
        { status: 501 }
      );
    }

    const provider = new ethers.JsonRpcProvider(RPC_URL);

    const txCount = await provider.getTransactionCount(address, "latest");
    const score = scoreFromTxCount(txCount);

    const wallet = new ethers.Wallet(ORACLE_PRIVATE_KEY, provider);
    const qieShield = new ethers.Contract(QIESHIELD_ADDRESS, QIEShieldABI, wallet);

    const tx = await qieShield.updateDefiScore(address, score);
    const receipt = await tx.wait();

    await prisma.oracleLog.create({
      data: {
        userAddress: address,
        platform: "defi_activity",
        action: "score_update",
        requestData: { txCount },
        responseData: { score, txHash: receipt?.hash || tx.hash },
        signature: null,
        success: true,
      },
    });

    return NextResponse.json({ success: true, address, txCount, defiScore: score, txHash: receipt?.hash || tx.hash });
  } catch (error: any) {
    const message = error?.message || "defi_score_failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: "Use POST { address }" }, { status: 405 });
}
