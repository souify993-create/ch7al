import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CH7AL — Pay what locals pay",
  description: "CH7AL helps you discover local prices across Morocco, backed by dated and verified data.",
  applicationName: "CH7AL",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "CH7AL", statusBarStyle: "black-translucent" }
};
export const viewport: Viewport = {
  themeColor: "#173c32",
  width: "device-width",
  initialScale: 1
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}