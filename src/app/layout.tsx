import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

export const metadata: Metadata = {
  title: {
    default: "EvoVis — The Evolution of Life",
    template: "%s · EvoVis",
  },
  description:
    "An interactive atlas of 4.6 billion years of evolution: geological timeline, phylogenetic tree and 3D organisms.",
  applicationName: "EvoVis",
  keywords: [
    "evolution",
    "phylogenetic tree",
    "geological timeline",
    "3D",
    "biology",
    "education",
  ],
};

export const viewport: Viewport = {
  themeColor: "#04060b",
  colorScheme: "dark",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="ru"
      className={`${geistSans.variable} ${geistMono.variable} h-full`}
    >
      <body className="min-h-full bg-[#04060b] text-slate-100 antialiased">
        <div className="site-shell relative z-10 flex min-h-screen flex-col">
          {children}
        </div>
      </body>
    </html>
  );
}
