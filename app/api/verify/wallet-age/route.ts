import { NextRequest, NextResponse } from "next/server";
import { ethers } from "ethers";
import { prisma } from "@/lib/prisma";
import QIEShieldABI from "@/lib/abis/QIEShield.json";

export const runtime = "nodejs";

const RPC_URL = process.env.NEXT_PUBLIC_RPC_URL || "https://rpc1testnet.qie.digital/";
const QIESHIELD_ADDRESS = process.env.NEXT_PUBLIC_QIESHIELD_ADDRESS || "";
const ORACLE_PRIVATE_KEY = process.env.ORACLE_PRIVATE_KEY || "";

async function getTxCountAtBlock(provider: ethers.JsonRpcProvider, address: string, blockNumber: number) {
  const blockTag = ethers.toBeHex(blockNumber);
  const hex = (await provider.send("eth_getTransactionCount", [address, blockTag])) as string;
  return Number(BigInt(hex));
}

async function findFirstTxBlock(provider: ethers.JsonRpcProvider, address: string, latestBlock: number) {
  const latestCount = await getTxCountAtBlock(provider, address, latestBlock);
  if (latestCount === 0) return null;

  let low = 0;
  let high = latestBlock;
  while (low < high) {
    const mid = Math.floor((low + high) / 2);
    const c = await getTxCountAtBlock(provider, address, mid);
    if (c > 0) {
      high = mid;
    } else {
      low = mid + 1;
    }
  }
  return low;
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
        { error: "ORACLE_PRIVATE_KEY is not set (required to submit on-chain wallet age update)" },
        { status: 501 }
      );
    }

    const provider = new ethers.JsonRpcProvider(RPC_URL);
    const latestBlock = await provider.getBlockNumber();
    const firstBlock = await findFirstTxBlock(provider, address, latestBlock);

    let ageDays = 0;
    if (firstBlock !== null) {
      const block = await provider.getBlock(firstBlock);
      const firstTsMs = Number(block?.timestamp || 0) * 1000;
      if (firstTsMs > 0) {
        ageDays = Math.max(0, Math.floor((Date.now() - firstTsMs) / (1000 * 60 * 60 * 24)));
      }
    }

    const wallet = new ethers.Wallet(ORACLE_PRIVATE_KEY, provider);
    const qieShield = new ethers.Contract(QIESHIELD_ADDRESS, QIEShieldABI, wallet);
    const tx = await qieShield.updateWalletAgeScore(address, ageDays);
    const receipt = await tx.wait();

    await prisma.oracleLog.create({
      data: {
        userAddress: address,
        platform: "wallet_age",
        action: "score_update",
        requestData: { latestBlock, firstTxBlock: firstBlock },
        responseData: { ageDays, txHash: receipt?.hash || tx.hash },
        signature: null,
        success: true,
      },
    });

    return NextResponse.json({
      success: true,
      address,
      ageDays,
      firstTxBlock: firstBlock,
      txHash: receipt?.hash || tx.hash,
    });
  } catch (error: any) {
    const message = error?.message || "wallet_age_failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function GET() {
  return NextResponse.json({ error: "Use POST { address }" }, { status: 405 });
}
