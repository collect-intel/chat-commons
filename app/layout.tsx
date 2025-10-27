import type { Metadata } from "next";
import { GeistSans } from "geist/font/sans";
import { GeistMono } from "geist/font/mono";
import "./globals.css";
import ThemeToggle from "./components/ThemeToggle";
import Script from "next/script";

export const metadata: Metadata = {
  title: "Chat Commons",
  description: "An open archive for AI conversations.",
};

const themeScript = `
  (function() {
    try {
      var theme = localStorage.getItem('theme');
      if (theme) {
        document.documentElement.setAttribute('data-theme', theme);
      }
    } catch (e) {
      console.error('Failed to set theme from localStorage', e);
    }
  })();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${GeistSans.variable} ${GeistMono.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body>
        <div className="fixed top-6 right-6 z-40">
          <ThemeToggle />
        </div>
        <main>{children}</main>
      </body>
    </html>
  );
}
