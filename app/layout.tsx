import type { Metadata, Viewport } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import Nav from "./Nav";
import ThemeSwitch, { THEME_SCRIPT } from "./ThemeSwitch";
import "./globals.css";

export const metadata: Metadata = { title: "3DQR", description: "Color QR code experiment" };

// "cover" lets the bottom bar and the scanner keep clear of rounded corners and gesture areas.
export const viewport: Viewport = { width: "device-width", initialScale: 1, viewportFit: "cover" };

export default function RootLayout({ children }: { children: ReactNode }) {
  return (
    // The script below may set data-theme before React starts.
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
      </head>
      <body>
        <header>
          <Link href="/" className="brand">
            {/* Both are there; the stylesheet shows the one for the theme in use. */}
            <img className="logo logo-light" src="/icon-light.svg" alt="" width="24" height="24" />
            <img className="logo logo-dark" src="/icon-dark.svg" alt="" width="24" height="24" />
            3DQR
          </Link>
          <Nav />
          <ThemeSwitch />
        </header>
        {children}
        <footer>
          <p>8-color QR codes. Everything is processed in your browser.</p>
          <p>
            <Link href="/photo-test">Color photo test</Link>: which colors survive a camera?
          </p>
        </footer>
      </body>
    </html>
  );
}
