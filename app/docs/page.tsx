"use client";

import { motion } from "framer-motion";
import { Header, Footer } from "@/components";
import { FiBook, FiCode, FiTerminal, FiBox } from "react-icons/fi";

export default function DocsPage() {
  return (
    <main className="min-h-screen">
      <Header />

      <div className="pt-24 pb-12 px-4">
        <div className="max-w-4xl mx-auto">
          {/* Page header */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center mb-12"
          >
            <h1 className="text-3xl font-bold mb-4">Documentation</h1>
            <p className="text-gray-400 max-w-xl mx-auto">
              Everything you need to integrate QIE-Shield into your dApp
            </p>
          </motion.div>

          {/* Quick links */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
            className="grid sm:grid-cols-2 gap-4 mb-12"
          >
            {[
              { icon: FiBook, title: "Getting Started", desc: "Introduction and setup" },
              { icon: FiCode, title: "SDK Reference", desc: "API documentation" },
              { icon: FiTerminal, title: "Smart Contracts", desc: "Contract addresses and ABIs" },
              { icon: FiBox, title: "Examples", desc: "Integration examples" },
            ].map((item, index) => (
              <div key={item.title} className="glass p-6 rounded-xl cursor-pointer hover:border-qie-primary/50 transition-all">
                <item.icon className="w-8 h-8 text-qie-primary mb-3" />
                <h3 className="font-semibold mb-1">{item.title}</h3>
                <p className="text-gray-400 text-sm">{item.desc}</p>
              </div>
            ))}
          </motion.div>

          {/* SDK Usage */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="card mb-8"
          >
            <h2 className="text-xl font-semibold mb-6">SDK Integration</h2>
            
            <div className="space-y-6">
              <div>
                <h3 className="font-medium text-qie-primary mb-3">Installation</h3>
                <pre className="bg-qie-darker p-4 rounded-xl overflow-x-auto">
                  <code className="text-gray-300">npm install @qie-shield/sdk ethers</code>
                </pre>
              </div>

              <div>
                <h3 className="font-medium text-qie-primary mb-3">Basic Usage</h3>
                <pre className="bg-qie-darker p-4 rounded-xl overflow-x-auto text-sm">
                  <code className="text-gray-300">{`import { QIEShield } from '@qie-shield/sdk';

// Initialize
const qieShield = new QIEShield({
  rpcUrl: 'https://rpc1testnet.qie.digital',
  chainId: 1983,
});

// Get trust score
const score = await qieShield.getTrustScore(address);
console.log('Trust Score:', score);

// Check if trusted
const isTrusted = await qieShield.isTrusted(address, 50);

// Check if blacklisted
const isBlacklisted = await qieShield.isBlacklisted(address);`}</code>
                </pre>
              </div>

              <div>
                <h3 className="font-medium text-qie-primary mb-3">React Hook</h3>
                <pre className="bg-qie-darker p-4 rounded-xl overflow-x-auto text-sm">
                  <code className="text-gray-300">{`import { useQIEShield } from '@qie-shield/sdk/react';

function MyComponent() {
  const { trustScore, hasQIEID, isLoading } = useQIEShield();

  if (isLoading) return <div>Loading...</div>;

  return (
    <div>
      {hasQIEID ? (
        <p>Your trust score: {trustScore}</p>
      ) : (
        <p>Please create a QIE-ID first</p>
      )}
    </div>
  );
}`}</code>
                </pre>
              </div>
            </div>
          </motion.div>

          {/* Contract Addresses */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="card mb-8"
          >
            <h2 className="text-xl font-semibold mb-6">Contract Addresses</h2>
            
            <div className="space-y-4">
              <div className="flex justify-between items-center p-4 bg-qie-darker rounded-xl">
                <div>
                  <p className="font-medium">QIEID</p>
                  <p className="text-gray-400 text-sm">Soulbound Identity Token</p>
                </div>
                <code className="text-qie-primary text-sm font-mono">
                  0x...deploy
                </code>
              </div>
              <div className="flex justify-between items-center p-4 bg-qie-darker rounded-xl">
                <div>
                  <p className="font-medium">QIEShield</p>
                  <p className="text-gray-400 text-sm">Core Trust Score Contract</p>
                </div>
                <code className="text-qie-primary text-sm font-mono">
                  0x...deploy
                </code>
              </div>
              <div className="flex justify-between items-center p-4 bg-qie-darker rounded-xl">
                <div>
                  <p className="font-medium">QIEBadge</p>
                  <p className="text-gray-400 text-sm">Achievement Badges</p>
                </div>
                <code className="text-qie-primary text-sm font-mono">
                  0x...deploy
                </code>
              </div>
            </div>
          </motion.div>

          {/* API Reference */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="card mb-8"
          >
            <h2 className="text-xl font-semibold mb-6">API Reference</h2>
            
            <div className="space-y-6">
              <div className="border-b border-white/10 pb-4">
                <code className="text-qie-primary font-mono">getTrustScore(address)</code>
                <p className="text-gray-400 text-sm mt-2">
                  Returns the trust score (0-100) for the given address.
                </p>
              </div>

              <div className="border-b border-white/10 pb-4">
                <code className="text-qie-primary font-mono">isTrusted(address, minScore)</code>
                <p className="text-gray-400 text-sm mt-2">
                  Returns true if the address has a trust score &gt;= minScore.
                </p>
              </div>

              <div className="border-b border-white/10 pb-4">
                <code className="text-qie-primary font-mono">isBlacklisted(address)</code>
                <p className="text-gray-400 text-sm mt-2">
                  Returns true if the address is blacklisted.
                </p>
              </div>

              <div className="border-b border-white/10 pb-4">
                <code className="text-qie-primary font-mono">getScoreBreakdown(address)</code>
                <p className="text-gray-400 text-sm mt-2">
                  Returns detailed breakdown of all score components.
                </p>
              </div>

              <div>
                <code className="text-qie-primary font-mono">hasQIEID(address)</code>
                <p className="text-gray-400 text-sm mt-2">
                  Returns true if the address has minted a QIE-ID.
                </p>
              </div>
            </div>
          </motion.div>

          {/* Score Formula */}
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="card"
          >
            <h2 className="text-xl font-semibold mb-6">Trust Score Formula</h2>
            
            <div className="bg-qie-darker p-6 rounded-xl mb-6">
              <p className="text-center font-mono text-lg">
                <span className="text-qie-primary">Q-Score</span> = Base + GitHub + Discord + (optional: WalletAge, DeFi)
              </p>
            </div>

            <div className="grid sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Base Identity</span>
                  <span className="text-white">10 points</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">GitHub Verification</span>
                  <span className="text-white">0-25 points</span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span className="text-gray-400">Discord Verification</span>
                  <span className="text-white">0-15 points</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-400">Optional signals (future)</span>
                  <span className="text-white">WalletAge + DeFi</span>
                </div>
              </div>
            </div>

            <p className="text-gray-400 text-sm mt-6">
              Maximum possible score: <span className="text-white font-semibold">100</span>
            </p>
          </motion.div>
        </div>
      </div>

      <Footer />
    </main>
  );
}
