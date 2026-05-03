import type { Metadata } from "next";
import "./globals.css";
import { publicAssetPath } from "../lib/publicAssetPath";

const shareTitle = "REVERENT | Eastern Mystic Life Companion";
const shareDescription =
  "REVERENT — daily oracle, Wu Zhu decisions, camera readings, calendar timing, and ritual reset.";

const siteUrlRaw =
  process.env.NEXT_PUBLIC_SITE_URL?.trim() || "https://yewen-mystic-life.pages.dev";
const siteUrl = siteUrlRaw.endsWith("/") ? siteUrlRaw : `${siteUrlRaw}/`;

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  applicationName: "REVERENT",
  title: shareTitle,
  description: shareDescription,
  icons: {
    icon: publicAssetPath("/reverent-share.svg"),
    apple: publicAssetPath("/reverent-share.svg"),
  },
  openGraph: {
    title: shareTitle,
    description: shareDescription,
    url: siteUrl.replace(/\/$/, "") || siteUrl,
    siteName: "REVERENT",
    images: [
      {
        url: publicAssetPath("/reverent-share.svg"),
        width: 512,
        height: 512,
        alt: "REVERENT — 太极祥云 · 东方灵性生活",
      },
    ],
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: shareTitle,
    description: shareDescription,
    images: [publicAssetPath("/reverent-share.svg")],
  },
};

const publicCssVars = `:root {
  --pub-hero: url(${JSON.stringify(publicAssetPath("/ref-home-hero-clean.webp"))});
  --pub-avatar: url(${JSON.stringify(publicAssetPath("/master-avatar.webp"))});
  --pub-daoist: url(${JSON.stringify(publicAssetPath("/daoist-master.svg"))});
}`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <head>
        <style dangerouslySetInnerHTML={{ __html: publicCssVars }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
