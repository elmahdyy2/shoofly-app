import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { Toaster } from "@/components/ui/toaster";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Shoofly - منصة شوفلي للتسوق الذكي",
  description: "منصة وساطة ذكية تربط العملاء بالتجار المحليين في مصر. اطلب أي منتج واحصل على عروض تنافسية من تجار موثقين.",
  keywords: ["شوفلي", "Shoofly", "تسوق", "مصر", "تجار", "أسعار", "عروض", "توصيل"],
  authors: [{ name: "Shoofly Team" }],
  icons: {
    icon: "/logo.svg",
  },
  openGraph: {
    title: "Shoofly - منصة شوفلي للتسوق الذكي",
    description: "منصة وساطة ذكية تربط العملاء بالتجار المحليين في مصر",
    type: "website",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="ar" dir="rtl" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link 
          href="https://fonts.googleapis.com/css2?family=Cairo:wght@300;400;500;600;700;800&display=swap" 
          rel="stylesheet" 
        />
      </head>
      <body
        suppressHydrationWarning
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-background text-foreground font-['Cairo',sans-serif]`}
      >
        {children}
        <Toaster />
      </body>
    </html>
  );
}
