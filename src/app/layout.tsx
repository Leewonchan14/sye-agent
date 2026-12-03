import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";

import { Providers } from "@/components/providers";
import { TooltipProvider } from "@/components/ui/tooltip";

import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

const SITE_URL = "https://xn--oj4bo2g00a.wonchan.kr";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: "하치와레 메이트",
  description: "작고 귀여운 하치와레가 메이트로 도와줄게요♪",
  icons: {
    icon: [{ url: "/munjackgui.png", sizes: "384x384", type: "image/png" }],
    apple: {
      url: "/apple-touch-icon.png",
      sizes: "180x180",
      type: "image/png",
    },
  },
  openGraph: {
    url: SITE_URL,
    siteName: "하치와레 메이트",
    title: "하치와레 메이트",
    description: "하치와레 메이트가 도와줄게요♪",
    images: [
      {
        url: "/og.png",
        width: 1200,
        height: 630,
        alt: "하치와레 메이트",
      },
    ],
    type: "website",
    locale: "ko_KR",
  },
  twitter: {
    card: "summary_large_image",
    title: "하치와레 메이트",
    description: "하치와레 메이트가 도와줄게요♪",
    images: ["/og.png"],
  },
};

const RootLayout = ({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) => (
  <html
    lang="ko"
    className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
  >
    <body className="flex h-full flex-col overflow-hidden">
      <Providers>
        <TooltipProvider>{children}</TooltipProvider>
      </Providers>
    </body>
  </html>
);

export default RootLayout;
