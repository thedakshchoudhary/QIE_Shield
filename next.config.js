/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  images: {
    domains: ['ipfs.io', 'gateway.pinata.cloud', 'avatars.githubusercontent.com'],
  },
  webpack: (config, { isServer }) => {
    config.resolve.fallback = { fs: false, net: false, tls: false };
    // Suppress warnings from wagmi/rainbowkit optional dependencies
    config.externals.push('pino-pretty', 'encoding');
    return config;
  },
  // Speed up dev mode
  experimental: {
    optimizePackageImports: ['framer-motion', '@rainbow-me/rainbowkit', 'wagmi', 'viem'],
  },
};

module.exports = nextConfig;
