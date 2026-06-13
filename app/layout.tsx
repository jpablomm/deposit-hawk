import type { Metadata } from "next";
import { Hanken_Grotesk, Newsreader, Spline_Sans_Mono } from "next/font/google";
import "./globals.css";

const hanken = Hanken_Grotesk({
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-hanken",
  display: "swap",
});

const newsreader = Newsreader({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  style: ["normal", "italic"],
  variable: "--font-newsreader",
  display: "swap",
});

const splineMono = Spline_Sans_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  variable: "--font-spline-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "Deposit Hawk — get your security deposit back",
  description:
    "Self-help document preparation for renters whose security deposit was wrongfully withheld. Not legal advice.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html
      lang="es"
      className={`${hanken.variable} ${newsreader.variable} ${splineMono.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
