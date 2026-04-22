import type { Metadata } from "next";
import { JetBrains_Mono, Space_Grotesk } from "next/font/google";
import "./globals.css";

const spaceGrotesk = Space_Grotesk({
  variable: "--font-space-grotesk",
  subsets: ["latin"],
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://gmail-account-recovery.example.com"),
  title: {
    default: "Gmail Account Recovery Automation",
    template: "%s | Gmail Account Recovery Automation",
  },
  description:
    "Automate Gmail account recovery for locked employees with Google Workspace API workflows, webhook status tracking, and IT ticketing escalations.",
  keywords: [
    "gmail account recovery",
    "google workspace lockout",
    "it automation",
    "help desk workflow",
    "ticket escalation",
  ],
  openGraph: {
    title: "Automated Gmail Account Recovery for Locked Users",
    description:
      "Recover locked employee Gmail accounts in minutes, not hours. Submit once, monitor progress, and escalate automatically.",
    url: "https://gmail-account-recovery.example.com",
    siteName: "Gmail Account Recovery Automation",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Automated Gmail Account Recovery for Locked Users",
    description:
      "Automate lockout handling, recovery tracking, and ITSM escalation for Google Workspace teams.",
  },
  robots: {
    index: true,
    follow: true,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${spaceGrotesk.variable} ${jetBrainsMono.variable} dark`}
    >
      <body className="min-h-screen bg-[#0d1117] text-[#c9d1d9] antialiased">
        {children}
      </body>
    </html>
  );
}
