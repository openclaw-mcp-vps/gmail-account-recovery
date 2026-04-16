import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Gmail Account Recovery — Automated Recovery for Locked Users",
  description: "Automate Gmail account recovery with step-by-step guidance, form pre-filling, and progress tracking. Regain access to locked Gmail accounts fast."
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="bg-[#0d1117] text-[#c9d1d9] antialiased">{children}</body>
    </html>
  );
}
