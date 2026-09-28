import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Dharaneesh Kesavan — Backend & AI Developer",
  description: "Portfolio of Dharaneesh Kesavan, a backend and AI developer building secure APIs, autonomous systems, and intelligent software.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
