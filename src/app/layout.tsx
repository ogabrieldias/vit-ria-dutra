import type { Metadata, Viewport } from "next";
import { Geist, Instrument_Serif, JetBrains_Mono } from "next/font/google";
import { ScratchProgressProvider } from "@/context/ScratchProgressContext";
import { SITE_CONFIG } from "@/config/proposal";
import { PALETTE } from "@/config/palette";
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
  title: SITE_CONFIG.pageTitle,
  description: SITE_CONFIG.pageDescription,
  openGraph: {
    title: SITE_CONFIG.pageTitle,
    description: SITE_CONFIG.pageDescription,
    locale: "pt_BR",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: PALETTE.night,
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="pt-BR" className={`${geist.variable} ${instrumentSerif.variable} ${jetBrainsMono.variable} h-full antialiased`}>
      <body className="min-h-full">
        <ScratchProgressProvider>{children}</ScratchProgressProvider>
      </body>
    </html>
  );
}
