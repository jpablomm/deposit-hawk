import type { Metadata } from "next";
import "./globals.css";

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
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
