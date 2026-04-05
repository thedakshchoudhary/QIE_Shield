import { defineChain } from "viem";

export const qieTestnet = defineChain({
  id: 1983,
  name: "QIE testnet",
  nativeCurrency: {
    name: "QIE",
    symbol: "QIE",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: ["https://rpc1testnet.qie.digital/", "https://rpc2testnet.qie.digital/"],
    },
    public: {
      http: ["https://rpc1testnet.qie.digital/", "https://rpc2testnet.qie.digital/"],
    },
  },
  blockExplorers: {
    default: {
      name: "QIE Explorer",
      url: "https://testnet.qie.digital/",
    },
  },
  testnet: true,
});

export const qieMainnet = defineChain({
  id: 1990,
  name: "QIEMainnet",
  nativeCurrency: {
    name: "QIEV3",
    symbol: "QIEV3",
    decimals: 18,
  },
  rpcUrls: {
    default: {
      http: [
        "https://rpc1mainnet.qie.digital/",
        "https://rpc2mainnet.qie.digital/",
        "https://rpc5mainnet.qie.digital/",
      ],
    },
    public: {
      http: [
        "https://rpc1mainnet.qie.digital/",
        "https://rpc2mainnet.qie.digital/",
        "https://rpc5mainnet.qie.digital/",
      ],
    },
  },
  blockExplorers: {
    default: {
      name: "QIE Explorer",
      url: "https://mainnet.qie.digital/",
    },
  },
  testnet: false,
});
