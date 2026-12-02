import type { Metadata, Viewport } from "next";
import { SiteFooter } from "@/components/site-footer";
import { SiteHeader } from "@/components/site-header";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000"),
  title: {
    default: "ParkBySlot: pre-book parking at metro, malls, theatres & events",
    template: "%s · ParkBySlot",
  },
  description:
    "Book your parking slot before you leave home. Guaranteed spots at metro stations, malls, theatres and events. Pay with UPI and show your code at the gate.",
  applicationName: "ParkBySlot",
  openGraph: {
    type: "website",
    siteName: "ParkBySlot",
    locale: "en_IN",
  },
};

export const viewport: Viewport = {
  themeColor: "#ffffff",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en-IN" className="h-full antialiased">
      <body className="flex min-h-full flex-col font-sans">
        <SiteHeader />
        <main className="flex flex-1 flex-col">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
