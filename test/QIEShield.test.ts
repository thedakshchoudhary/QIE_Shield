import { expect } from "chai";
import hre from "hardhat";
import { QIEID, QIEShield, QIEBadge } from "../typechain-types";

const { ethers } = hre;

describe("QIE-Shield", function () {
  let qieId: QIEID;
  let qieShield: QIEShield;
  let qieBadge: QIEBadge;
  let owner: any;
  let user1: any;
  let user2: any;
  let oracle: any;

  beforeEach(async function () {
    [owner, user1, user2, oracle] = await ethers.getSigners();

    // Deploy QIEID
    const QIEIDFactory = await ethers.getContractFactory("QIEID");
    qieId = await QIEIDFactory.deploy();
    await qieId.waitForDeployment();

    // Deploy QIEShield
    const QIEShieldFactory = await ethers.getContractFactory("QIEShield");
    qieShield = await QIEShieldFactory.deploy();
    await qieShield.waitForDeployment();

    // Deploy QIEBadge
    const QIEBadgeFactory = await ethers.getContractFactory("QIEBadge");
    qieBadge = await QIEBadgeFactory.deploy();
    await qieBadge.waitForDeployment();

    // Configure contracts (order matters!)
    await qieShield.setQIEIDContract(await qieId.getAddress());
    await qieShield.setQIEBadgeContract(await qieBadge.getAddress());
    await qieId.setQIEShieldContract(await qieShield.getAddress());
    await qieBadge.authorizeMinter(await qieShield.getAddress());
    
    // Authorize oracle
    await qieShield.authorizeOracle(oracle.address);
  });

  describe("QIEID", function () {
    it("Should mint a soulbound identity and auto-create profile", async function () {
      await qieId.connect(user1).mintIdentity("ipfs://test");
      expect(await qieId.hasIdentity(user1.address)).to.be.true;
      expect(await qieId.balanceOf(user1.address)).to.equal(1);
      
      // Profile should be auto-created with base score
      const score = await qieShield.getTrustScore(user1.address);
      expect(score).to.equal(10); // BASE_IDENTITY_SCORE
    });

    it("Should not allow minting twice", async function () {
      await qieId.connect(user1).mintIdentity("ipfs://test");
      await expect(
        qieId.connect(user1).mintIdentity("ipfs://test2")
      ).to.be.revertedWithCustomError(qieId, "AlreadyMinted");
    });

    it("Should not allow transfers (soulbound)", async function () {
      await qieId.connect(user1).mintIdentity("ipfs://test");
      const tokenId = await qieId.getIdentityId(user1.address);
      
      await expect(
        qieId.connect(user1).transferFrom(user1.address, user2.address, tokenId)
      ).to.be.revertedWithCustomError(qieId, "SoulboundToken");
    });
    
    it("Should auto-award Early Adopter badge on mint", async function () {
      await qieId.connect(user1).mintIdentity("ipfs://test");
      
      // Early Adopter badge (ID 1) should be auto-awarded
      expect(await qieBadge.hasBadge(user1.address, 1)).to.be.true;
    });
  });

  describe("QIEShield", function () {
    beforeEach(async function () {
      // Mint identity for user1 (auto-creates profile)
      await qieId.connect(user1).mintIdentity("ipfs://test");
    });

    it("Should create a profile with base score on mint", async function () {
      const score = await qieShield.getTrustScore(user1.address);
      expect(score).to.equal(10); // BASE_IDENTITY_SCORE
    });
    
    it("Should not allow direct profile creation (only QIEID contract)", async function () {
      await expect(
        qieShield.createProfile(user2.address, 999)
      ).to.be.revertedWithCustomError(qieShield, "NotQIEIDContract");
    });

    it("Should allow oracle to update scores", async function () {
      await qieShield.connect(oracle).oracleUpdateScore(user1.address, "github", 20);
      const score = await qieShield.getTrustScore(user1.address);
      expect(score).to.equal(30); // 10 base + 20 github
    });

    it("Should return correct score breakdown", async function () {
      await qieShield.connect(oracle).oracleUpdateScore(user1.address, "github", 25);
      await qieShield.connect(oracle).oracleUpdateScore(user1.address, "twitter", 15);
      
      const breakdown = await qieShield.getScoreBreakdown(user1.address);
      expect(breakdown.base).to.equal(10);
      expect(breakdown.github).to.equal(25);
      expect(breakdown.twitter).to.equal(15);
      expect(breakdown.total).to.equal(50);
    });

    it("Should check trust threshold correctly", async function () {
      await qieShield.connect(oracle).oracleUpdateScore(user1.address, "github", 25);
      
      expect(await qieShield.isTrusted(user1.address, 30)).to.be.true;
      expect(await qieShield.isTrusted(user1.address, 50)).to.be.false;
    });

    it("Should blacklist users", async function () {
      await qieShield.blacklistUser(user1.address, "suspicious activity");
      
      expect(await qieShield.isBlacklisted(user1.address)).to.be.true;
      expect(await qieShield.getTrustScore(user1.address)).to.equal(0);
    });

    it("Should cap score at 100", async function () {
      await qieShield.connect(oracle).oracleUpdateScore(user1.address, "github", 25);
      await qieShield.connect(oracle).oracleUpdateScore(user1.address, "twitter", 20);
      await qieShield.connect(oracle).oracleUpdateScore(user1.address, "discord", 15);
      await qieShield.connect(oracle).updateWalletAgeScore(user1.address, 400);
      await qieShield.connect(oracle).updateDefiScore(user1.address, 15);
      
      const score = await qieShield.getTrustScore(user1.address);
      expect(score).to.equal(100);
    });
    
    it("Should require QIE-ID before verification", async function () {
      // user2 has no QIE-ID, should fail to verify
      const nonce = ethers.hexlify(ethers.randomBytes(32));
      const timestamp = Math.floor(Date.now() / 1000);
      
      // Create mock signature (will fail on QIE-ID check before signature check)
      await expect(
        qieShield.connect(user2).submitVerification(
          "github",
          "testuser",
          365,
          100,
          timestamp,
          nonce,
          []
        )
      ).to.be.revertedWithCustomError(qieShield, "NoQIEID");
    });

    it("Should accept multi-signer validator attestations", async function () {
      // Set a 2-of-2 attestor committee
      await qieShield.setValidatorAttestors([owner.address, oracle.address], 2);

      const chainId = (await ethers.provider.getNetwork()).chainId;
      const verifyingContract = await qieShield.getAddress();

      const domain = {
        name: "QIEShield",
        version: "1",
        chainId,
        verifyingContract,
      };

      const types = {
        Verification: [
          { name: "user", type: "address" },
          { name: "platform", type: "string" },
          { name: "accountId", type: "string" },
          { name: "accountAge", type: "uint64" },
          { name: "followers", type: "uint32" },
          { name: "timestamp", type: "uint64" },
          { name: "nonce", type: "bytes32" },
        ],
      };

      const value = {
        user: user1.address,
        platform: "github",
        accountId: "alice",
        accountAge: 365,
        followers: 10,
        timestamp: Math.floor(Date.now() / 1000),
        nonce: ethers.hexlify(ethers.randomBytes(32)),
      };

      const sigOwner = await owner.signTypedData(domain as any, types as any, value as any);
      const sigOracle = await oracle.signTypedData(domain as any, types as any, value as any);

      await qieShield.connect(user1).submitVerification(
        value.platform,
        value.accountId,
        value.accountAge,
        value.followers,
        value.timestamp,
        value.nonce,
        [sigOwner, sigOracle]
      );

      const score = await qieShield.getTrustScore(user1.address);
      expect(score).to.be.greaterThan(10);
      expect(await qieShield.accountOwner(ethers.keccak256(ethers.solidityPacked(["string", "string"], [value.platform, value.accountId])))).to.equal(user1.address);
    });
  });

  describe("QIEBadge", function () {
    it("Should have default badge types", async function () {
      const totalTypes = await qieBadge.totalBadgeTypes();
      expect(totalTypes).to.be.gte(8);
      
      const earlyAdopter = await qieBadge.getBadgeType(1);
      expect(earlyAdopter.name).to.equal("Early Adopter");
    });

    it("Should award badges", async function () {
      await qieBadge.awardBadge(user1.address, 2, "test");
      
      expect(await qieBadge.hasBadge(user1.address, 2)).to.be.true;
      expect(await qieBadge.getUserBadgeCount(user1.address)).to.equal(1);
    });

    it("Should not allow duplicate badges", async function () {
      await qieBadge.awardBadge(user1.address, 2, "test");
      
      await expect(
        qieBadge.awardBadge(user1.address, 2, "test")
      ).to.be.revertedWithCustomError(qieBadge, "AlreadyHasBadge");
    });

    it("Should not allow badge transfers (soulbound)", async function () {
      await qieBadge.awardBadge(user1.address, 2, "test");
      const badges = await qieBadge.getUserBadges(user1.address);
      
      await expect(
        qieBadge.connect(user1).transferFrom(user1.address, user2.address, badges[0])
      ).to.be.revertedWithCustomError(qieBadge, "SoulboundToken");
    });
  });
  
  describe("Integrated Flow", function () {
    it("Should complete full identity + verification + badge flow", async function () {
      // 1. Mint QIE-ID (auto-creates profile + awards Early Adopter badge)
      await qieId.connect(user1).mintIdentity("ipfs://user1");
      
      expect(await qieId.hasIdentity(user1.address)).to.be.true;
      expect(await qieShield.getTrustScore(user1.address)).to.equal(10);
      expect(await qieBadge.hasBadge(user1.address, 1)).to.be.true; // Early Adopter
      
      // 2. Oracle updates verification scores
      await qieShield.connect(oracle).oracleUpdateScore(user1.address, "github", 25);
      await qieShield.connect(oracle).oracleUpdateScore(user1.address, "twitter", 20);
      
      // 3. Check score
      expect(await qieShield.getTrustScore(user1.address)).to.equal(55);
      expect(await qieShield.isTrusted(user1.address, 50)).to.be.true;
      
      // 4. Score breakdown should be correct
      const breakdown = await qieShield.getScoreBreakdown(user1.address);
      expect(breakdown.base).to.equal(10);
      expect(breakdown.github).to.equal(25);
      expect(breakdown.twitter).to.equal(20);
      expect(breakdown.total).to.equal(55);
    });
  });

  describe("Security Features", function () {
    beforeEach(async function () {
      await qieId.connect(user1).mintIdentity("ipfs://test");
    });

    it("Should prevent same social account linking to multiple wallets", async function () {
      // First, set up attestor
      await qieShield.setValidatorAttestors([owner.address], 1);
      
      const chainId = (await ethers.provider.getNetwork()).chainId;
      const verifyingContract = await qieShield.getAddress();
      
      const domain = { name: "QIEShield", version: "1", chainId, verifyingContract };
      const types = {
        Verification: [
          { name: "user", type: "address" },
          { name: "platform", type: "string" },
          { name: "accountId", type: "string" },
          { name: "accountAge", type: "uint64" },
          { name: "followers", type: "uint32" },
          { name: "timestamp", type: "uint64" },
          { name: "nonce", type: "bytes32" },
        ],
      };
      
      // User1 links GitHub account "alice"
      const value1 = {
        user: user1.address,
        platform: "github",
        accountId: "alice", // Same account ID
        accountAge: 365,
        followers: 10,
        timestamp: Math.floor(Date.now() / 1000),
        nonce: ethers.hexlify(ethers.randomBytes(32)),
      };
      
      const sig1 = await owner.signTypedData(domain as any, types as any, value1 as any);
      await qieShield.connect(user1).submitVerification(
        value1.platform, value1.accountId, value1.accountAge, 
        value1.followers, value1.timestamp, value1.nonce, [sig1]
      );
      
      // User2 tries to link same GitHub account "alice" - should fail
      await qieId.connect(user2).mintIdentity("ipfs://test2");
      
      const value2 = {
        user: user2.address,
        platform: "github",
        accountId: "alice", // SAME account ID as user1!
        accountAge: 365,
        followers: 10,
        timestamp: Math.floor(Date.now() / 1000),
        nonce: ethers.hexlify(ethers.randomBytes(32)),
      };
      
      const sig2 = await owner.signTypedData(domain as any, types as any, value2 as any);
      
      await expect(
        qieShield.connect(user2).submitVerification(
          value2.platform, value2.accountId, value2.accountAge,
          value2.followers, value2.timestamp, value2.nonce, [sig2]
        )
      ).to.be.revertedWithCustomError(qieShield, "AccountAlreadyLinked");
    });

    it("Should prevent nonce reuse (replay attacks)", async function () {
      await qieShield.setValidatorAttestors([owner.address], 1);
      
      const chainId = (await ethers.provider.getNetwork()).chainId;
      const verifyingContract = await qieShield.getAddress();
      
      const domain = { name: "QIEShield", version: "1", chainId, verifyingContract };
      const types = {
        Verification: [
          { name: "user", type: "address" },
          { name: "platform", type: "string" },
          { name: "accountId", type: "string" },
          { name: "accountAge", type: "uint64" },
          { name: "followers", type: "uint32" },
          { name: "timestamp", type: "uint64" },
          { name: "nonce", type: "bytes32" },
        ],
      };
      
      const sharedNonce = ethers.hexlify(ethers.randomBytes(32));
      
      const value = {
        user: user1.address,
        platform: "github",
        accountId: "testuser",
        accountAge: 365,
        followers: 10,
        timestamp: Math.floor(Date.now() / 1000),
        nonce: sharedNonce,
      };
      
      const sig = await owner.signTypedData(domain as any, types as any, value as any);
      
      // First submission succeeds
      await qieShield.connect(user1).submitVerification(
        value.platform, value.accountId, value.accountAge,
        value.followers, value.timestamp, value.nonce, [sig]
      );
      
      // Replay with same nonce should fail
      const value2 = { ...value, platform: "twitter", accountId: "different" };
      const sig2 = await owner.signTypedData(domain as any, types as any, value2 as any);
      
      await expect(
        qieShield.connect(user1).submitVerification(
          value2.platform, value2.accountId, value2.accountAge,
          value2.followers, value2.timestamp, sharedNonce, [sig2]
        )
      ).to.be.revertedWithCustomError(qieShield, "NonceAlreadyUsed");
    });

    it("Should blacklist user and set score to 0", async function () {
      await qieShield.connect(oracle).oracleUpdateScore(user1.address, "github", 25);
      expect(await qieShield.getTrustScore(user1.address)).to.equal(35);
      
      // Blacklist
      await qieShield.blacklistUser(user1.address, "Sybil attack detected");
      
      expect(await qieShield.isBlacklisted(user1.address)).to.be.true;
      expect(await qieShield.getTrustScore(user1.address)).to.equal(0);
      expect(await qieShield.isTrusted(user1.address, 1)).to.be.false;
    });
  });

  describe("QIEDEX Integration", function () {
    it("Should demonstrate trust-gated token creation flow", async function () {
      // This test demonstrates the flow where high trust score
      // unlocks QIEDEX token creation privileges
      
      await qieId.connect(user1).mintIdentity("ipfs://creator");
      
      // Build up trust score to meet threshold (75+)
      await qieShield.connect(oracle).oracleUpdateScore(user1.address, "github", 25);
      await qieShield.connect(oracle).oracleUpdateScore(user1.address, "twitter", 20);
      await qieShield.connect(oracle).oracleUpdateScore(user1.address, "discord", 15);
      await qieShield.connect(oracle).updateWalletAgeScore(user1.address, 365);
      
      const score = await qieShield.getTrustScore(user1.address);
      expect(score).to.be.gte(75);
      
      // User would now be eligible for QIEDEX token creation
      // In production, the API checks this score before allowing creation
    });
  });
});
