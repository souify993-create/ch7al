import type { Metadata, Viewport } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "CH7AL — شحال",
  description: "شحال كاين؟ اكتشف أثمنة الحياة اليومية فالمغرب.",
  applicationName: "CH7AL",
  manifest: "/manifest.webmanifest",
  appleWebApp: { capable: true, title: "CH7AL", statusBarStyle: "black-translucent" }
};
export const viewport: Viewport = {
  themeColor: "#174a9b",
  width: "device-width",
  initialScale: 1
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="fr"><body>{children}</body></html>;
}