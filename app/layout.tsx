import type { Metadata } from "next";
import { Mulish } from "next/font/google";
import { SiteHeader } from "@/components/SiteHeader";
import "./globals.css";

// Mulish is the typeface Explore Learning uses on its own site.
const mulish = Mulish({
  variable: "--font-mulish",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Explore Learning Ad Review",
  description: "Explore Learning and competitor paid ads on Google, Meta and TikTok",
  // Private tool: ask search engines not to list it.
  robots: { index: false, follow: false },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${mulish.variable} font-sans antialiased`}>
        <SiteHeader />
        {children}
      </body>
    </html>
  );
}
