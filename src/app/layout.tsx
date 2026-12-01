import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { SITE_CONFIG } from "@/config/proposal";
import "./globals.css";

const geist = Geist({
  variable: "--font-geist",
  subsets: ["latin"],
});

const instrumentSerif = Instrument_Serif({
  variable: "--font-instrument-serif",
  subsets: ["latin"],
  weight: "400",
});

const jetBrainsMono = JetBrains_Mono({
  variable: "--font-jetbrains-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://vitoriadutra.vercel.app"),
  title: SITE_CONFIG.browserTitle,
  description: SITE_CONFIG.shareDescription,
  openGraph: {
    title: SITE_CONFIG.browserTitle,
    description: SITE_CONFIG.shareDescription,
    locale: "pt_BR",
    type: "website",
  },
  twitter: {
    card: "summary",
    title: SITE_CONFIG.browserTitle,
    description: SITE_CONFIG.shareDescription,
  },
};

export const viewport: Viewport = {
  themeColor: "#0A0A0D",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geist.variable} ${instrumentSerif.variable} ${jetBrainsMono.variable} h-full antialiased`}>
      <body className="min-h-full">{children}</body>
    </html>
  );
}
