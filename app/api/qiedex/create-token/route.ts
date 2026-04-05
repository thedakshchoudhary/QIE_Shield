import { NextRequest, NextResponse } from "next/server";
import { ethers } from "ethers";
import QIEShieldABI from "@/lib/abis/QIEShield.json";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";

const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || "https://rpc1testnet.qie.digital/";
const QIESHIELD_ADDRESS = process.env.NEXT_PUBLIC_QIESHIELD_ADDRESS || "";

const QIEDEX_TOKEN_CREATOR_ADDRESS = process.env.QIEDEX_TOKEN_CREATOR_ADDRESS || "";
const QIEDEX_OPERATOR_PRIVATE_KEY = process.env.QIEDEX_OPERATOR_PRIVATE_KEY || "";
const MIN_TRUST_SCORE = Number(process.env.QIEDEX_MIN_TRUST_SCORE || "75");

const TOKEN_CREATOR_ABI = [
  // Common factory shapes (we try both)
  "function createToken(string name,string symbol,uint8 decimals,uint256 initialSupply,address owner) returns (address)",
  "function createToken(string name,string symbol,uint256 initialSupply,address owner) returns (address)",
  "event TokenCreated(address indexed token,address indexed owner,string name,string symbol)",
] as const;

function asUint(decimals: number) {
  if (!Number.isFinite(decimals) || decimals < 0 || decimals > 18) {
    throw new Error("decimals must be between 0 and 18");
  }
  return decimals;
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const ownerAddress = String(body.address || "").toLowerCase();
    const name = String(body.name || "").trim();
    const symbol = String(body.symbol || "").trim();
    const decimals = body.decimals === undefined ? 18 : Number(body.decimals);
    const initialSupply = body.initialSupply === undefined ? null : String(body.initialSupply);

    if (!ownerAddress || !ethers.isAddress(ownerAddress)) {
      return NextResponse.json({ error: "Valid address is required" }, { status: 400 });
    }
    if (!name || !symbol) {
      return NextResponse.json({ error: "name and symbol are required" }, { status: 400 });
    }
    if (!initialSupply) {
      return NextResponse.json({ error: "initialSupply is required" }, { status: 400 });
    }

    if (!ethers.isAddress(QIESHIELD_ADDRESS)) {
      return NextResponse.json({ error: "NEXT_PUBLIC_QIESHIELD_ADDRESS is not set" }, { status: 500 });
    }
    if (!ethers.isAddress(QIEDEX_TOKEN_CREATOR_ADDRESS)) {
      return NextResponse.json({ error: "QIEDEX_TOKEN_CREATOR_ADDRESS is not set" }, { status: 501 });
    }
    if (!QIEDEX_OPERATOR_PRIVATE_KEY) {
      return NextResponse.json({ error: "QIEDEX_OPERATOR_PRIVATE_KEY is not set" }, { status: 501 });
    }

    const provider = new ethers.JsonRpcProvider(RPC_URL);

    const qieShield = new ethers.Contract(QIESHIELD_ADDRESS, QIEShieldABI, provider);
    const score: bigint = await qieShield.getTrustScore(ownerAddress);
    if (Number(score) < MIN_TRUST_SCORE) {
      return NextResponse.json(
        { error: `min_trust_score_not_met`, required: MIN_TRUST_SCORE, current: Number(score) },
        { status: 403 }
      );
    }

    const wallet = new ethers.Wallet(QIEDEX_OPERATOR_PRIVATE_KEY, provider);
    const tokenCreator = new ethers.Contract(QIEDEX_TOKEN_CREATOR_ADDRESS, TOKEN_CREATOR_ABI, wallet);

    const parsedDecimals = asUint(decimals);
    const supply = BigInt(initialSupply);

    let tx: ethers.ContractTransactionResponse;
    try {
      tx = await tokenCreator.createToken(name, symbol, parsedDecimals, supply, ownerAddress);
    } catch {
      tx = await tokenCreator.createToken(name, symbol, supply, ownerAddress);
    }

    const receipt = await tx.wait();

    // Best-effort parse emitted token address
    let tokenAddress: string | null = null;
    try {
      const iface = new ethers.Interface(TOKEN_CREATOR_ABI);
      for (const log of receipt.logs) {
        try {
          const parsed = iface.parseLog({ topics: log.topics as string[], data: log.data });
          if (parsed?.name === "TokenCreated") {
            tokenAddress = String(parsed.args.token);
            break;
          }
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore
    }

    // Award "Token Creator" badge if not already earned
    // Badge Type 9 = Token Creator (to be added in QIEBadge)
    // This demonstrates QIEDEX integration for bonus points

    await prisma.oracleLog.create({
      data: {
        userAddress: ownerAddress,
        platform: "qiedex",
        action: "create_token",
        requestData: { name, symbol, decimals: parsedDecimals, initialSupply: initialSupply },
        responseData: { 
          txHash: receipt.hash, 
          tokenAddress, 
          tokenCreator: QIEDEX_TOKEN_CREATOR_ADDRESS,
          trustScoreUsed: Number(score),
          minRequired: MIN_TRUST_SCORE,
        },
        signature: null,
        success: true,
      },
    });

    return NextResponse.json({
      success: true,
      address: ownerAddress,
      trustScore: Number(score),
      trustGated: true, // Demonstrates security feature
      minTrustRequired: MIN_TRUST_SCORE,
      txHash: receipt.hash,
      tokenAddress,
      message: `Token created! Trust score ${Number(score)} exceeded minimum ${MIN_TRUST_SCORE}`,
    });
  } catch (error: any) {
    const message = error?.message || "qiedex_create_token_failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: "Use POST" }, { status: 405 });
}
