import "./globals.css";
import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Redis UI",
  description: "A lightweight web UI for Redis — inspired by RedisInsight",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
