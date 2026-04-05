import hre from "hardhat";
import { createRequire } from "module";
const require = createRequire(import.meta.url);
const { ethers } = hre;
// Avoid requiring Node typings in the Next TS environment
const fs = require("fs") as any;
const path = require("path") as any;

async function main() {
  console.log("🚀 Deploying QIE-Shield Contracts...\n");

  const [deployer] = await ethers.getSigners();
  console.log("📍 Deploying with account:", deployer.address);
  console.log("💰 Account balance:", ethers.formatEther(await ethers.provider.getBalance(deployer.address)), "QIE\n");

  // ============ Deploy QIEID ============
  console.log("1️⃣  Deploying QIEID (Soulbound Identity)...");
  const QIEID = await ethers.getContractFactory("QIEID");
  const qieId = await QIEID.deploy();
  await qieId.waitForDeployment();
  const qieIdAddress = await qieId.getAddress();
  console.log("   ✅ QIEID deployed to:", qieIdAddress);

  // ============ Deploy QIEShield ============
  console.log("\n2️⃣  Deploying QIEShield (Core + Scoring)...");
  const QIEShield = await ethers.getContractFactory("QIEShield");
  const qieShield = await QIEShield.deploy();
  await qieShield.waitForDeployment();
  const qieShieldAddress = await qieShield.getAddress();
  console.log("   ✅ QIEShield deployed to:", qieShieldAddress);

  // ============ Deploy QIEBadge ============
  console.log("\n3️⃣  Deploying QIEBadge (Achievement Badges)...");
  const QIEBadge = await ethers.getContractFactory("QIEBadge");
  const qieBadge = await QIEBadge.deploy();
  await qieBadge.waitForDeployment();
  const qieBadgeAddress = await qieBadge.getAddress();
  console.log("   ✅ QIEBadge deployed to:", qieBadgeAddress);

  // ============ Configure Contracts ============
  console.log("\n4️⃣  Configuring contracts...");

  // Set QIEShield in QIEID
  console.log("   • Setting QIEShield address in QIEID...");
  await qieId.setQIEShieldContract(qieShieldAddress);

  // Set QIEID and QIEBadge in QIEShield
  console.log("   • Setting QIEID address in QIEShield...");
  await qieShield.setQIEIDContract(qieIdAddress);
  
  console.log("   • Setting QIEBadge address in QIEShield...");
  await qieShield.setQIEBadgeContract(qieBadgeAddress);

  // Authorize QIEShield as badge minter
  console.log("   • Authorizing QIEShield as badge minter...");
  await qieBadge.authorizeMinter(qieShieldAddress);

  // Optional: authorize a dedicated oracle EOA for wallet-age / defi score updates
  const oracleAddress = (process.env.ORACLE_ADDRESS || "").trim();
  if (oracleAddress) {
    console.log(`   • Authorizing oracle address in QIEShield: ${oracleAddress} ...`);
    await qieShield.authorizeOracle(oracleAddress);
  }

  // Optional: configure validator/attestor committee for multi-signer attestations
  // Priority: VALIDATOR_ATTESTORS (explicit) -> ATTESTOR_PRIVATE_KEYS (derived)
  let attestors: string[] = [];
  const rawAttestors = (process.env.VALIDATOR_ATTESTORS || "").trim();
  if (rawAttestors) {
    attestors = rawAttestors
      .split(",")
      .map((a) => a.trim())
      .filter(Boolean);
  } else {
    const rawKeys = (process.env.ATTESTOR_PRIVATE_KEYS || "").trim();
    if (rawKeys) {
      const keys = rawKeys
        .split(",")
        .map((k) => k.trim())
        .filter(Boolean);
      attestors = keys.map((pk) => new ethers.Wallet(pk).address);
    }
  }

  if (attestors.length) {
    const threshold = Number(process.env.VALIDATOR_THRESHOLD) || attestors.length;
    console.log(`   • Setting validator attestors (threshold ${threshold})...`);
    await qieShield.setValidatorAttestors(attestors, threshold);
  }

  console.log("   ✅ Configuration complete!");

  // ============ Summary ============
  console.log("\n" + "=".repeat(60));
  console.log("🎉 DEPLOYMENT COMPLETE!");
  console.log("=".repeat(60));
  console.log("\n📋 Contract Addresses:");
  console.log("   QIEID:     ", qieIdAddress);
  console.log("   QIEShield: ", qieShieldAddress);
  console.log("   QIEBadge:  ", qieBadgeAddress);
  
  console.log("\n📝 Add to your .env file:");
  console.log(`   NEXT_PUBLIC_QIEID_ADDRESS=${qieIdAddress}`);
  console.log(`   NEXT_PUBLIC_QIESHIELD_ADDRESS=${qieShieldAddress}`);
  console.log(`   NEXT_PUBLIC_QIEBADGE_ADDRESS=${qieBadgeAddress}`);

  if (process.env.VALIDATOR_ATTESTORS) {
    console.log(`   VALIDATOR_ATTESTORS=${process.env.VALIDATOR_ATTESTORS}`);
    console.log(`   VALIDATOR_THRESHOLD=${process.env.VALIDATOR_THRESHOLD || ""}`);
  }

  console.log("\n🔗 Verify contracts on explorer:");
  console.log(`   npx hardhat verify --network qieTestnet ${qieIdAddress}`);
  console.log(`   npx hardhat verify --network qieTestnet ${qieShieldAddress}`);
  console.log(`   npx hardhat verify --network qieTestnet ${qieBadgeAddress}`);
  console.log("\n");

  // ============ Deployment Evidence File ============
  try {
    const network = await ethers.provider.getNetwork();
    const blockNumber = await ethers.provider.getBlockNumber();
    const nowIso = new Date().toISOString();

    const evidence = {
      deployedAt: nowIso,
      chainId: Number(network.chainId),
      blockNumber,
      deployer: deployer.address,
      contracts: {
        QIEID: { address: qieIdAddress, txHash: qieId.deploymentTransaction()?.hash || null },
        QIEShield: { address: qieShieldAddress, txHash: qieShield.deploymentTransaction()?.hash || null },
        QIEBadge: { address: qieBadgeAddress, txHash: qieBadge.deploymentTransaction()?.hash || null },
      },
      config: {
        oracleAddress: oracleAddress || null,
        validatorAttestors: attestors.length ? attestors : null,
        validatorThreshold: attestors.length ? (Number(process.env.VALIDATOR_THRESHOLD) || attestors.length) : null,
      },
    };

    const outDir = path.join(path.resolve("."), "deployments");
    fs.mkdirSync(outDir, { recursive: true });

    const outPath = path.join(outDir, `qie-${Number(network.chainId)}.json`);
    fs.writeFileSync(outPath, JSON.stringify(evidence, null, 2), "utf8");
    console.log(`📦 Wrote deployment evidence: ${outPath}`);
  } catch (e) {
    console.warn("⚠️  Failed to write deployment evidence file:", e);
  }

  // Return addresses for testing
  return {
    qieId: qieIdAddress,
    qieShield: qieShieldAddress,
    qieBadge: qieBadgeAddress,
  };
}

main().catch((error) => {
  console.error("❌ Deployment failed:", error);
});
