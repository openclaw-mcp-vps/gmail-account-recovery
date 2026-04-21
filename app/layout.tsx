import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";

import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
  display: "swap",
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
  display: "swap",
});

const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? "https://gmail-account-recovery.com";

export const metadata: Metadata = {
  metadataBase: new URL(appUrl),
  title: {
    default: "LockRescue | Automated Gmail Account Recovery",
    template: "%s | LockRescue",
  },
  description:
    "Automate Gmail account recovery for locked employees. Detect lockouts, submit recovery workflows, track status, and escalate to human IT support when needed.",
  keywords: [
    "gmail account recovery",
    "google workspace automation",
    "it operations",
    "helpdesk automation",
    "account lockout",
  ],
  openGraph: {
    title: "LockRescue | Automated Gmail Account Recovery",
    description:
      "Stop losing hours to manual Gmail unlock workflows. LockRescue handles detection, recovery submission, status tracking, and support escalation.",
    url: appUrl,
    siteName: "LockRescue",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "LockRescue | Automated Gmail Account Recovery",
    description:
      "Automated Gmail account recovery for IT teams managing Google Workspace lockouts.",
  },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className="dark" suppressHydrationWarning>
      <body className={`${spaceGrotesk.variable} ${jetBrainsMono.variable} antialiased`}>
        {children}
      </body>
    </html>
  );
}
