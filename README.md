# 🛡️ QIE-Shield

**The Dynamic Trust Layer for the QIE Ecosystem**

> 🏆 **QIE Blockchain Hackathon 2026 - Identity & Security Track**

QIE-Shield prevents bots, fake identities, and fraud in Web3 by assigning every wallet a decentralized identity (DID), oracle-verified soulbound badges, and a dynamic trust score (0-100) that dApps can query in real-time.

![QIE-Shield Banner](./public/banner.png)

---

## 🎯 Hackathon Evaluation Alignment

| Criteria | How QIE-Shield Addresses It |
|----------|----------------------------|
| **Innovation (25%)** | Privacy-preserving ZK verification, Cross-chain identity bridge, Sybil detection algorithm |
| **Impact (25%)** | Trust-gated QIEDEX integration, SDK for any dApp, Fraud prevention saves millions |
| **Technical (25%)** | EIP-712 multi-sig attestations, Soulbound tokens, Graph-based cluster detection |
| **Presentation (15%)** | Live demo, Interactive dashboard, Complete documentation |
| **Bonus (10%)** | QIEDEX token creator integration, QIE oracle-ready architecture |

---

## 🌟 Features

| Feature | Description | QIE Advantage |
|---------|-------------|---------------|
| 🆔 **QIE-ID (Soulbound)** | Non-transferable identity NFT | Near-zero mint fees |
| 📊 **Dynamic Q-Score** | 0-100 trust score, updates live | 3-sec finality |
| 🔮 **Oracle Verification** | GitHub + Discord + Twitter via multi-signer attestations | QIE's validator ecosystem |
| 🏅 **Achievement Badges** | Soulbound badges for milestones | Gamified reputation |
| 🔌 **Integration SDK** | `getTrustScore(address)` API | 25,000 TPS for queries |
| 🔒 **Privacy Layer** | ZK proofs for threshold verification | Score hidden, trust proven |
| 🌉 **Cross-Chain Bridge** | Export identity to Ethereum, Polygon, etc. | Universal Web3 identity |
| 🚨 **Fraud Registry** | Community-driven fraud reporting | Decentralized moderation |
| 🕵️ **Sybil Detection** | Graph-based attack prevention | Automated bot filtering |

---

## 🏗️ Architecture

```
┌─────────────────────────────────────────────────────────────────────────┐
│                      QIE-SHIELD ARCHITECTURE                            │
├─────────────────────────────────────────────────────────────────────────┤
│                                                                         │
│   ┌──────────────┐     ┌──────────────┐     ┌──────────────┐          │
│   │   GitHub     │     │   Discord    │     │   Twitter    │          │
│   │   OAuth      │     │   OAuth      │     │   OAuth      │          │
│   └──────┬───────┘     └──────┬───────┘     └──────┬───────┘          │
│          │                    │                    │                   │
│          └────────────────────┼────────────────────┘                   │
│                               ▼                                         │
│   ┌─────────────────────────────────────────────────────────────┐     │
│   │              ORACLE LAYER (Node.js + Validator Attestors)    │     │
│   │   • EIP-712 Typed Data Signing                               │     │
│   │   • Multi-sig threshold verification                         │     │
│   │   • Rate limiting & Sybil detection                          │     │
│   └─────────────────────────────┬───────────────────────────────┘     │
│                                 ▼                                       │
│   ┌─────────────────────────────────────────────────────────────┐     │
│   │                  SMART CONTRACT LAYER                        │     │
│   │                                                              │     │
│   │   ┌──────────┐   ┌──────────┐   ┌──────────┐               │     │
│   │   │  QIEID   │◄─►│QIEShield │◄─►│ QIEBadge │               │     │
│   │   │Soulbound │   │Trust Core│   │Soulbound │               │     │
│   │   └──────────┘   └──────────┘   └──────────┘               │     │
│   │                        │                                     │     │
│   │   ┌──────────┐   ┌─────┴─────┐   ┌──────────┐               │     │
│   │   │ Privacy  │   │  Fraud    │   │ Identity │               │     │
│   │   │  Layer   │   │ Registry  │   │  Bridge  │               │     │
│   │   │  (ZK)    │   │(Community)│   │(X-Chain) │               │     │
│   │   └──────────┘   └───────────┘   └──────────┘               │     │
│   └─────────────────────────────┬───────────────────────────────┘     │
│                                 ▼                                       │
│   ┌─────────────────────────────────────────────────────────────┐     │
│   │                     SDK / API LAYER                          │     │
│   │   • getTrustScore(address)     • isTrusted(address, min)    │     │
│   │   • gateAccess(address, score) • batchCheckEligibility()    │     │
│   │   • exportIdentity(chainId)    • getFraudRisk(address)      │     │
│   └─────────────────────────────┬───────────────────────────────┘     │
│                                 ▼                                       │
│   ┌─────────────────────────────────────────────────────────────┐     │
│   │                      DAPP INTEGRATIONS                       │     │
│   │                                                              │     │
│   │   🏦 DeFi Lending    🎨 NFT Markets    🗳️ DAO Governance     │     │
│   │   🎁 Airdrops        🎮 GameFi         🪙 QIEDEX Tokens      │     │
│   └─────────────────────────────────────────────────────────────┘     │
│                                                                         │
└─────────────────────────────────────────────────────────────────────────┘
```

---

## 🚀 Quick Start

### Prerequisites

- Node.js 18+
- npm or yarn
- Git

### Installation

```bash
# Clone the repository
git clone https://github.com/your-org/qie-shield.git
cd qie-shield

# Install dependencies
npm install

# Copy environment file
cp .env.example .env
```

Configure your .env file with your keys.

### Database (local Postgres via Docker)

```bash
# Create persistent volume (once)
docker volume create qie_pgdata

# Run Postgres locally (user/pass: postgres / postgres, db: qieshield)
docker run --name qie-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=qieshield \
  -p 5432:5432 \
  -v qie_pgdata:/var/lib/postgresql/data \
  -d postgres:16

# Set in .env
# DATABASE_URL=postgresql://postgres:postgres@localhost:5432/qieshield?schema=public

# Push Prisma schema and generate client
npm run db:push
npm run db:generate
```

### Database (Neon Postgres)

If you prefer hosted Postgres (recommended for deployment / shareable demos), you can use Neon:

1) Create a Neon project and database at https://neon.tech/
2) Neon dashboard → **Connect** / **Connection Details**
3) Copy BOTH URLs:
  - **Direct (non-pooled)** URL (used for Prisma CLI)
  - **Pooled** URL (host typically contains `-pooler`, recommended for deployed/serverless apps)

Set these in your local `.env`:

```bash
# App/runtime connection (use pooled for deployments)
DATABASE_URL=postgresql://<user>:<password>@<host>-pooler/<db>?sslmode=require

# Prisma CLI connection (direct/non-pooled)
DIRECT_URL=postgresql://<user>:<password>@<host>/<db>?sslmode=require
```

If you're only running locally and want simplest setup, you can set both to the direct URL.

Then apply the schema and generate Prisma client (this repo uses `db:push`):

```bash
npm run db:push
npm run db:generate
```

### Development

```bash
# Run the development server
npm run dev

# Compile smart contracts
npm run compile

# Run tests
npm run test
```

### Deployment

```bash
# Deploy to QIE Testnet
npm run deploy:testnet

# Deploy to QIE Mainnet
npm run deploy:mainnet
```

---

## 🔐 Security Features (Hackathon Focus)

### 1. Sybil Attack Prevention
```typescript
// Graph-based detection of batch-funded wallets
const result = await detectSybilBehavior(address, provider);
if (result.recommendation === "block") {
  // Reject suspicious address
}
```

### 2. Privacy-Preserving Verification
```solidity
// Prove trust threshold WITHOUT revealing actual score
function verifyPrivateThreshold(
    address user,
    uint8 minThreshold,
    bytes calldata proof,  // ZK proof
    bytes32 nullifier
) external returns (bool valid);
```

### 3. Cross-Chain Identity Export
```typescript
// Export QIE trust score to other chains
const attestation = await qieShield.exportIdentity(137); // Polygon
// Present attestation on destination chain
```

### 4. Community Fraud Registry
```solidity
// Reputation-weighted fraud reporting
function reportFraud(
    address suspect,
    string calldata reason,
    uint8 severity,        // 1-10
    string calldata category
) external;
// Auto-blacklist when weighted threshold reached
```

---

## ✅ Hackathon Checklist (Identity & Security)

This repo includes the following end-to-end integrations.

### 1) QIEDEX Token Creator Integration

Implemented as a server-side, trust-gated endpoint:

- `POST /api/qiedex/create-token`
- Requires caller wallet score ≥ `QIEDEX_MIN_TRUST_SCORE` (default: 75)

Env vars:

- `QIEDEX_TOKEN_CREATOR_ADDRESS=0x...` (your QIEDEX token creator contract)
- `QIEDEX_OPERATOR_PRIVATE_KEY=...` (operator key that submits the create tx)
- `QIEDEX_MIN_TRUST_SCORE=75`

Example request:

```bash
curl -X POST http://localhost:3000/api/qiedex/create-token \
  -H "Content-Type: application/json" \
  -d '{
    "address": "0xYourWallet",
    "name": "My Token",
    "symbol": "MYT",
    "decimals": 18,
    "initialSupply": "1000000000000000000000"
  }'
```

### 2) Deployment Evidence on QIE Testnet

The deploy script writes a machine-readable evidence file after deployment:

- `deployments/qie-<chainId>.json`

It includes:

- contract addresses + deployment tx hashes
- chainId + block number
- deployer address
- validator committee config (if set)

Run:

```bash
npm run deploy:testnet
```

### 3) Centralized Oracle Signing (End-to-End)

Social verification flow:

1. User starts OAuth (`/api/verify/<platform>?address=...`)
2. Callback fetches Web2 profile data
3. Server signs an EIP-712 attestation using a validator/attestor committee
4. Client consumes the signed payload (`/api/verify/consume`) and submits it on-chain via `QIEShield.submitVerification(...)`

Env vars:

- `ATTESTOR_PRIVATE_KEYS=pk1,pk2,...` (comma-separated; used to sign EIP-712 attestations)
- `VALIDATOR_THRESHOLD=2` (must match `QIEShield.validatorThreshold`)

### 4) Wallet Age + DeFi Activity Scoring

Implemented as oracle-updated, on-chain score updates:

- `POST /api/verify/wallet-age` → calculates wallet age and submits `updateWalletAgeScore(address, ageDays)`
- `POST /api/verify/defi-activity` → assigns DeFi activity score and submits `updateDefiScore(address, score)`

Env vars:

- `ORACLE_PRIVATE_KEY=...` (key that sends score-update transactions)
- `ORACLE_ADDRESS=0x...` (optional: auto-authorize during deploy)

Note: the Dashboard triggers a best-effort refresh once the user has a QIE-ID.

### 5) Twitter Integration

Twitter verification uses OAuth2 + PKCE and then signs an on-chain attestation.

Env vars:

- `TWITTER_CLIENT_ID=...`
- `TWITTER_CLIENT_SECRET=...` (optional depending on your app type)

Callback route:

- `/api/verify/twitter/callback`

### 6) Validator Integration

QIEShield supports a validator/attestor committee for signature-based verifications:

- `QIEShield.setValidatorAttestors(attestors, threshold)`

Deployment wiring:

- If `VALIDATOR_ATTESTORS` is set, the deploy script uses it.
- Else, if `ATTESTOR_PRIVATE_KEYS` is set, the deploy script derives attestor addresses from the private keys.

Env vars:

- `VALIDATOR_ATTESTORS=0xAttestor1,0xAttestor2,...` (optional)
- `VALIDATOR_THRESHOLD=...`

## 🧱 Database Notes

OAuth sessions are stored in Postgres via Prisma (including PKCE verifier for Twitter).

After updating env vars, run:

```bash
npm run db:push
```

## 📜 Smart Contracts

### QIEID.sol
Soulbound identity NFT - one per address, non-transferable.

### QIEShield.sol
Core contract managing trust scores, oracle verifications, and blacklisting.

### QIEBadge.sol
Achievement badge NFTs - soulbound rewards for milestones.

## 📊 Trust Score Formula

```
Q-Score = Base + GitHub + Discord + (optional: WalletAge, DeFi)

Where:
- Base Identity:     10 points (for creating QIE-ID)
- GitHub:            0-25 points (account age + repos)
- Discord:           0-15 points (account age)
 
Optional categories are present in the contract but not wired in the demo build.

Maximum: 100 points
```

## 🔌 SDK Integration

### Installation

```bash
npm install @qie-shield/sdk ethers
```

### Basic Usage

```typescript
import { QIEShield } from '@qie-shield/sdk';
  chainId: 1983,
  contracts: {
    qieId: '0x...',
    qieShield: '0x...',
    qieBadge: '0x...',
  },
});

// Get trust score
const score = await qieShield.getTrustScore(address);

// Check if trusted
const isTrusted = await qieShield.isTrusted(address, 50);

// Check if blacklisted
const isBlacklisted = await qieShield.isBlacklisted(address);

### Database (local Postgres via Docker)

```bash
# Create persistent volume (once)
docker volume create qie_pgdata

# Run Postgres locally (user/pass: postgres / postgres, db: qieshield)
docker run --name qie-postgres \
  -e POSTGRES_USER=postgres \
  -e POSTGRES_PASSWORD=postgres \
  -e POSTGRES_DB=qieshield \
  -p 5432:5432 \
  -v qie_pgdata:/var/lib/postgresql/data \
  -d postgres:16

# Set in .env
# DATABASE_URL=postgresql://postgres:postgres@localhost:5432/qieshield?schema=public

# Push Prisma schema and generate client
npm run db:push
npm run db:generate
```
// Get score breakdown
const breakdown = await qieShield.getScoreBreakdown(address);
```

### React Hook

```tsx
import { useQIEShield } from '@/hooks/useQIEShield';

function MyComponent() {
  const { trustScore, hasQIEID, mintQIEID } = useQIEShield();

  return (
    <div>
      <p>Trust Score: {trustScore}</p>
      {!hasQIEID && (
        <button onClick={mintQIEID}>Create QIE-ID</button>
      )}
    </div>
  );
}
```

## 🏅 Badge Types

| ID | Badge | Description | Required Score |
|----|-------|-------------|----------------|
| 1 | Early Adopter | First users to create QIE-ID | 10 |
| 2 | Verified Human | Completed social verification | 25 |
| 3 | Trust Builder | Trust score of 50+ | 50 |
| 4 | Reputation Master | Trust score of 75+ | 75 |
| 5 | QIE Guardian | Trust score of 90+ | 90 |
| 6 | GitHub Verified | Linked GitHub account | 0 |
| 7 | Twitter Verified | Reserved (not used in this build) | 0 |
| 8 | Discord Verified | Linked Discord account | 0 |

## 🛠️ Tech Stack

| Layer | Technology |
|-------|------------|
| Blockchain | QIE Network (EVM) |
| Smart Contracts | Solidity ^0.8.19 |
| Framework | Hardhat |
| Frontend | Next.js 14 (App Router) |
| Styling | Tailwind CSS |
| Animations | Framer Motion |
| Web3 | ethers.js v6, wagmi, viem |
| Wallet | RainbowKit |
| Database | PostgreSQL + Prisma |
| Oracle Backend | Next.js API Routes |

## 📁 Project Structure

```
qie-shield/
├── app/                    # Next.js App Router pages
│   ├── api/               # API routes (oracle endpoints)
│   ├── dashboard/         # Dashboard page
│   ├── verify/            # Verification page
│   ├── badges/            # Badges page
│   └── docs/              # Documentation page
├── components/            # React components
├── contracts/             # Solidity smart contracts
├── hooks/                 # React hooks
├── lib/                   # Utilities and constants
│   └── abis/             # Contract ABIs
├── prisma/                # Database schema
├── scripts/               # Deployment scripts
├── sdk/                   # QIE-Shield SDK
├── test/                  # Contract tests
└── public/                # Static assets
```

## 🔐 Environment Variables

```env
# Blockchain
DEPLOYER_PRIVATE_KEY=your_private_key
QIE_TESTNET_RPC=https://rpc1testnet.qie.digital/
QIE_MAINNET_RPC=https://rpc1mainnet.qie.digital/

# Oracle
# Validator / attestor committee (comma-separated)
ATTESTOR_PRIVATE_KEYS=0xabc...,0xdef...

# Web2 APIs
GITHUB_CLIENT_ID=...
GITHUB_CLIENT_SECRET=...
DISCORD_CLIENT_ID=...
DISCORD_CLIENT_SECRET=...

# Contracts (after deployment)
NEXT_PUBLIC_QIEID_ADDRESS=0x...
NEXT_PUBLIC_QIESHIELD_ADDRESS=0x...
NEXT_PUBLIC_QIEBADGE_ADDRESS=0x...

# Database
DATABASE_URL=postgresql://...
```

### Verification session hardening (recommended)

- `VERIFY_CHALLENGE_SECRET` (or `NEXTAUTH_SECRET`): server-side secret used to issue/verify the wallet-signature challenge when starting OAuth verification. This prevents creating OAuth sessions for someone else’s wallet address.

## 🧪 Testing

```bash
# Run all tests
npm test

# Run with coverage
npm run test:coverage

# Run specific test file
npx hardhat test test/QIEShield.test.ts
```

---

## 🏆 Hackathon - Judge Mode

### Quick Start for Judges

```bash
# 1. Clone and install
git clone https://github.com/your-org/qie-shield.git
cd qie-shield
npm install

# 2. Copy and configure environment
cp .env.example .env
# Edit .env with your private key for deployment

# 3. Deploy to QIE Testnet
npm run deploy:testnet

# 4. Update .env with deployed contract addresses (printed after deploy)

# 5. Start the app
npm run dev
# Open http://localhost:3000
```

### Demo Flow (3-5 minutes)

1. **Connect Wallet** → Click "Connect Wallet" (use QIE testnet with test tokens from [faucet](https://www.qie.digital/faucet))
2. **Mint QIE-ID** → Dashboard → "Create QIE-ID" (soulbound identity NFT)
3. **Verify Social** → Verify → Connect GitHub/Discord (validator committee signs attestation → on-chain update)
4. **Check Trust Score** → Watch score update in real-time (0-100)
5. **Protected Claim** → `/claim` page → See gating in action (requires score ≥ 50)

### Deployed Contracts (QIE Testnet)

> ⚠️ Replace these with your actual deployed addresses after running `npm run deploy:testnet`

| Contract | Address | Explorer |
|----------|---------|----------|
| QIEID | `0x...` | [View](https://testnet.qie.digital/address/0x...) |
| QIEShield | `0x...` | [View](https://testnet.qie.digital/address/0x...) |
| QIEBadge | `0x...` | [View](https://testnet.qie.digital/address/0x...) |

### Key Features Demonstrated

| Feature | How it Uses QIE | File |
|---------|-----------------|------|
| Soulbound Identity | Near-zero mint fees | `contracts/QIEID.sol` |
| Oracle Verification | 3-sec finality for attestations | `contracts/QIEShield.sol` |
| Trust Score Query | 25,000 TPS for dApp integrations | `sdk/index.ts` |
| Protected Claims | On-chain gating via `isTrusted()` | `app/claim/page.tsx` |
| Auto Badges | Soulbound achievements | `contracts/QIEBadge.sol` |

### Security Features

- ✅ Soulbound tokens (non-transferable)
- ✅ Oracle signature verification (ECDSA)
- ✅ Replay protection (chainId + contract address + nonce)
- ✅ Blacklist system
- ✅ Profile creation restricted to QIEID contract
- ✅ Requires QIE-ID before verification

### Hackathon Theme: Identity & Security

**Problem:** Web3 is plagued by bots, sybil attacks, and fake identities that abuse airdrops, manipulate votes, and drain DeFi protocols.

**Solution:** QIE-Shield provides a decentralized identity layer where:
- Every wallet gets a soulbound QIE-ID (one per address)
- Trust scores (0-100) are built from oracle-verified credentials
- dApps can gate access with a single function call: `isTrusted(address, minScore)`

**Why QIE:**
- Near-zero fees make identity minting accessible to everyone
- 3-second finality means instant verification feedback
- 25,000 TPS supports high-volume trust score queries

---

## 📄 License

MIT License - see [LICENSE](LICENSE) for details.

## 🤝 Contributing

Contributions are welcome! Please read our [Contributing Guide](CONTRIBUTING.md) first.

## 🔗 Official QIE Links

- [QIE Network](https://qie.digital)
- [Developer Docs](https://docs.qie.digital/developer-docs)
- [QIEDEX](https://qiedex.qie.digital) - Token Creator & DEX
- [Testnet](https://testnet.qie.digital)
- [Mainnet Explorer](https://mainnet.qie.digital)
- [Faucet (Free Test Tokens)](https://www.qie.digital/faucet)
- [QIE Wallet](https://www.qiewallet.me)
- [Discord](https://discord.com/invite/9HCNTyqkwa)
- [Telegram](https://t.me/HovRonQiblockchain)

---

Built with ❤️ on QIE Network for QIE Blockchain Hackathon 2026
