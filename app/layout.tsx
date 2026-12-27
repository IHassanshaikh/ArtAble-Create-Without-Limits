import type { Metadata } from "next";
import { Atkinson_Hyperlegible } from "next/font/google";
import "./globals.css";

const atkinson = Atkinson_Hyperlegible({
  subsets: ["latin"],
  weight: ["400", "700"],
  variable: "--font-atkinson",
  display: "swap",
});

export const metadata: Metadata = {
  title: "ArtAble — Create Without Limits",
  description:
    "An accessibility-first creative studio where artists create by voice, hear their scene described, and export tactile 3D-printable STL reliefs.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={atkinson.variable}>
      <body className="font-[family-name:var(--font-atkinson),system-ui,sans-serif] antialiased bg-[#FFF9F0] text-[#1F2937]">
        <a href="#main-content" className="skip-link">
          Skip to main content
        </a>
        {children}
      </body>
    </html>
  );
}
