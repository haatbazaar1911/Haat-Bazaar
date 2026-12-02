import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Haat Bazaar | Apne Bazaar Se, Apne Ghar Tak",
  description: "Apne local bazaar se rozmarra ki zarooratein ghar tak.",
  applicationName: "Haat Bazaar",
  manifest: "/manifest.webmanifest",
};

export const viewport: Viewport = {
  themeColor: "#174c38",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="hi"><body>{children}</body></html>;
}