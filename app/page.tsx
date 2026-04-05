"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { ConnectButton } from "@rainbow-me/rainbowkit";
import { useAccount } from "wagmi";
import { FiShield, FiUsers, FiZap, FiCheck, FiArrowRight } from "react-icons/fi";
import { Header, Footer, TrustGauge } from "@/components";

export default function Home() {
  const { isConnected } = useAccount();

  const features = [
    {
      icon: FiShield,
      title: "QIE-ID (Soulbound)",
      description: "Non-transferable identity NFT that proves you're a unique human on the QIE network.",
      color: "#6366f1",
    },
    {
      icon: FiUsers,
      title: "Dynamic Q-Score",
      description: "Your trust score (0-100) that updates in real-time based on verified credentials.",
      color: "#8b5cf6",
    },
    {
      icon: FiZap,
      title: "Oracle Verification",
      description: "Connect GitHub, Twitter, and Discord for instant oracle-verified trust points.",
      color: "#22d3ee",
    },
  ];

  const useCases = [
    { title: "DeFi Lending", description: "Higher trust scores unlock better rates" },
    { title: "NFT Marketplaces", description: "Verified identities reduce scam risk" },
    { title: "DAO Governance", description: "Sybil-resistant voting mechanisms" },
    { title: "Airdrops", description: "Fair distribution to real users" },
  ];

  return (
    <main className="min-h-screen">
      <Header />
      
      {/* Hero Section */}
      <section className="relative pt-32 pb-20 px-4 overflow-hidden">
        {/* Background effects */}
        <div className="absolute inset-0 bg-gradient-radial from-qie-primary/20 via-transparent to-transparent" />
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-qie-primary/30 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-qie-secondary/30 rounded-full blur-3xl" />

        <div className="max-w-7xl mx-auto relative z-10">
          <div className="text-center">
            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6 }}
            >
              <span className="inline-block px-4 py-2 bg-qie-primary/20 rounded-full text-qie-primary text-sm font-medium mb-6">
                🛡️ Built on QIE Network
              </span>
            </motion.div>

            <motion.h1
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.1 }}
              className="text-5xl md:text-7xl font-bold mb-6"
            >
              <span className="gradient-text">QIE-Shield</span>
            </motion.h1>

            <motion.p
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.2 }}
              className="text-xl md:text-2xl text-gray-400 max-w-3xl mx-auto mb-8"
            >
              The Dynamic Trust Layer for the QIE Ecosystem.
              <br />
              Decentralized identity, oracle-verified credentials, and real-time trust scoring.
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.6, delay: 0.3 }}
              className="flex flex-col sm:flex-row items-center justify-center gap-4"
            >
              {isConnected ? (
                <Link href="/dashboard">
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    className="btn-primary flex items-center space-x-2"
                  >
                    <span>Go to Dashboard</span>
                    <FiArrowRight />
                  </motion.button>
                </Link>
              ) : (
                <ConnectButton />
              )}
              <Link href="/docs">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="btn-secondary"
                >
                  Read Documentation
                </motion.button>
              </Link>
            </motion.div>
          </div>

          {/* Demo gauge */}
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="mt-16 flex justify-center"
          >
            <div className="glass p-8 rounded-3xl">
              <TrustGauge score={75} size="lg" />
              <p className="text-center text-gray-400 mt-4">Example Trust Score</p>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Features Section */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Core <span className="gradient-text">Features</span>
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              Everything you need for decentralized identity and trust verification
            </p>
          </motion.div>

          <div className="grid md:grid-cols-3 gap-8">
            {features.map((feature, index) => (
              <motion.div
                key={feature.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="card"
              >
                <div
                  className="w-14 h-14 rounded-xl flex items-center justify-center mb-6"
                  style={{ backgroundColor: `${feature.color}20` }}
                >
                  <feature.icon className="w-7 h-7" style={{ color: feature.color }} />
                </div>
                <h3 className="text-xl font-semibold mb-3">{feature.title}</h3>
                <p className="text-gray-400">{feature.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works */}
      <section className="py-20 px-4 bg-qie-darker/50">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              How It <span className="gradient-text">Works</span>
            </h2>
          </motion.div>

          <div className="grid md:grid-cols-4 gap-8">
            {[
              { step: 1, title: "Connect Wallet", desc: "Use RainbowKit to connect your wallet" },
              { step: 2, title: "Mint QIE-ID", desc: "Create your soulbound identity NFT" },
              { step: 3, title: "Verify Socials", desc: "Connect GitHub, Twitter, Discord" },
              { step: 4, title: "Use Your Score", desc: "Access trusted dApps with your Q-Score" },
            ].map((item, index) => (
              <motion.div
                key={item.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="text-center"
              >
                <div className="w-16 h-16 mx-auto rounded-full bg-gradient-to-br from-qie-primary to-qie-secondary flex items-center justify-center text-2xl font-bold mb-4">
                  {item.step}
                </div>
                <h3 className="text-lg font-semibold mb-2">{item.title}</h3>
                <p className="text-gray-400 text-sm">{item.desc}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Use Cases */}
      <section className="py-20 px-4">
        <div className="max-w-7xl mx-auto">
          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Use <span className="gradient-text">Cases</span>
            </h2>
            <p className="text-gray-400 max-w-2xl mx-auto">
              QIE-Shield enables trust-based features across the ecosystem
            </p>
          </motion.div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {useCases.map((useCase, index) => (
              <motion.div
                key={useCase.title}
                initial={{ opacity: 0, scale: 0.9 }}
                whileInView={{ opacity: 1, scale: 1 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="glass p-6 rounded-xl hover:border-qie-primary/50 transition-all duration-300"
              >
                <FiCheck className="w-6 h-6 text-qie-success mb-3" />
                <h3 className="font-semibold mb-2">{useCase.title}</h3>
                <p className="text-gray-400 text-sm">{useCase.description}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="glass p-12 rounded-3xl"
          >
            <h2 className="text-3xl md:text-4xl font-bold mb-4">
              Ready to Build Your <span className="gradient-text">Trust Score</span>?
            </h2>
            <p className="text-gray-400 mb-8">
              Join the QIE-Shield ecosystem and prove your identity on-chain.
            </p>
            {isConnected ? (
              <Link href="/dashboard">
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  className="btn-primary"
                >
                  Go to Dashboard
                </motion.button>
              </Link>
            ) : (
              <ConnectButton />
            )}
          </motion.div>
        </div>
      </section>

      <Footer />
    </main>
  );
}
