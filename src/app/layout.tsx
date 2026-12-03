import type { Metadata, Viewport } from "next";
import PwaRegister from "@/components/pwa-register";
import GlobalLanguage from "@/components/global-language";
import "./globals.css";

export const metadata: Metadata = {
  title: "Haat Bazaar | Apne Bazaar Se, Apne Ghar Tak",
  description: "Apne local bazaar se rozmarra ki zarooratein ghar tak.",
  applicationName: "Haat Bazaar",
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/icon.svg", type: "image/svg+xml" }] },
};

export const viewport: Viewport = {
  themeColor: "#174c38",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<GlobalLanguage /><PwaRegister /></body></html>;
}
