import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "ArqAI Governance Sandbox",
  description: "Enterprise-grade Agentic AI with Real-time Governance Visualization",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="font-sans antialiased">{children}</body>
    </html>
  );
}
