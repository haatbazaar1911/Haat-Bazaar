import type { Metadata, Viewport } from "next";
import PwaRegister from "@/components/pwa-register";
import GlobalLanguage from "@/components/global-language";
import "./globals.css";

export const metadata: Metadata = {
  title: "Haat Bazaar | Apne Bazaar Se, Apne Ghar Tak",
  description: "Apne local bazaar se rozmarra ki zarooratein ghar tak.",
  applicationName: "Haat Bazaar",
  appleWebApp: { capable: true, title: "Haat Bazaar", statusBarStyle: "default" },
  manifest: "/manifest.webmanifest",
  icons: { icon: [{ url: "/icon.svg?v=2", type: "image/svg+xml" }] },
  openGraph: { title: "Haat Bazaar | Apne Bazaar Se, Apne Ghar Tak", description: "Invite a friend to Haat Bazaar. You both get ₹100 Haat Bazaar Coins after their first order.", siteName: "Haat Bazaar", type: "website" },
};

export const viewport: Viewport = {
  themeColor: "#174c38",
  width: "device-width",
  initialScale: 1,
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}<GlobalLanguage /><PwaRegister /></body></html>;
}
