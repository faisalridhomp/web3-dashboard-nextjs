import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Web3 Dashboard — BSC & Solana stats",
  description:
    "Wallet-free on-chain statistics for BNB Smart Chain and Solana, read server-side from public JSON-RPC endpoints. No wallet connect, no API key.",
};

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
