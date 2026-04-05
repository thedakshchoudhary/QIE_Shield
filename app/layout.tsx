import "./globals.css";
import type { Metadata } from "next";
import { Inter } from "next/font/google";
import { Providers } from "./providers";
import { Toaster } from "react-hot-toast";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "QIE-Shield | The Dynamic Trust Layer",
  description: "Decentralized identity and trust scoring for the QIE ecosystem",
  keywords: ["QIE", "blockchain", "identity", "trust score", "Web3", "DID"],
  authors: [{ name: "QIE-Shield Team" }],
  openGraph: {
    title: "QIE-Shield | The Dynamic Trust Layer",
    description: "Decentralized identity and trust scoring for the QIE ecosystem",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className={inter.className}>
        <Providers>
          {children}
          <Toaster
            position="bottom-right"
            toastOptions={{
              className: "toast-custom",
              duration: 4000,
              style: {
                background: "#060a14",
                color: "#fff",
                border: "1px solid rgba(255, 255, 255, 0.1)",
              },
              success: {
                iconTheme: {
                  primary: "#10b981",
                  secondary: "#fff",
                },
              },
              error: {
                iconTheme: {
                  primary: "#ef4444",
                  secondary: "#fff",
                },
              },
            }}
          />
        </Providers>
      </body>
    </html>
  );
}
