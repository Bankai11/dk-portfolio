import type { Metadata, Viewport } from "next";
import { Anton, Manrope } from "next/font/google";
import "./globals.css";

const display = Anton({ weight: "400", subsets: ["latin"], variable: "--font-display", display: "swap" });
const sans = Manrope({ subsets: ["latin"], variable: "--font-sans", display: "swap" });

export const metadata: Metadata = {
  title: "Dharaneesh Kesavan — AI Engineer · Backend Systems & LLM Applications",
  description:
    "Kick the ball and follow it down the pitch: the education, projects, patent, internships, certifications and skills of Dharaneesh Kesavan, an AI engineer building backend systems and LLM applications.",
};

export const viewport: Viewport = {
  themeColor: "#060b10",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${display.variable} ${sans.variable}`}>
      <body>
        {children}
        <noscript>
          <style>{`.card,.goal-shout{opacity:1!important;transform:none!important}`}</style>
        </noscript>
      </body>
    </html>
  );
}
