import type { Metadata, Viewport } from "next";

import { Cairo, Inter } from "next/font/google";

import { Providers } from "@/components/Providers";
import { Navbar } from "@/components/Navbar";

import Tracking from "@/components/analytics/Tracking";

import "./globals.css";
import { siteConfig } from "@/data/site";

/* ==========================================================================
   Fonts
   ========================================================================== */

const cairo = Cairo({
  variable: "--font-cairo",
  subsets: ["arabic"],
  weight: ["400", "600", "700"],
  display: "swap",
  preload: true,
});

const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "600", "700"],
  display: "swap",
  preload: false,
});

/* ==========================================================================
   SEO Metadata
   ========================================================================== */

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.url),

  icons: {
    icon: "/favicon.webp",
    shortcut: "/favicon.webp",
    apple: "/favicon.webp",
  },

  title: {
    default: "جي اس ام مصر | كورسات صيانة الموبايل، هندسة الإلكترونيات، وبرمجة الأطفال",
    template: "%s | جي اس ام مصر",
  },

  description:
    "أكاديمية جي اس ام مصر الدولية — كورسات عملية معتمدة في صيانة الموبايل هاردوير وسوفت وير، دورات هندسة الإلكترونيات العملية وتحليل البوردات، وكورسات البرمجة والروبوتات للأطفال (برنامج المخترع الصغير). تدريب عملي 100% وحضور بالقاهرة والمحافظات وأونلاين.",

  keywords: [
    // 1. كورس صيانة الموبايل
    "كورسات صيانة الموبايل",
    "كورس صيانة موبايل",
    "تعليم صيانة الموبايل من الصفر للاحتراف",
    "دبلومة صيانة المحمول",
    "كورس صيانة هواتف هاردوير وسوفت وير",
    "صيانة ايفون واندرويد",
    "كورس مخططات صيانة الموبايل",
    "كورس صيانة شاشات وباغات",
    "أفضل أماكن كورسات صيانة الموبايل في مصر",

    // 2. كورسات الإلكترونيات
    "كورسات الالكترونيات",
    "كورس الكترونيات عملية",
    "كورس هندسة الالكترونيات",
    "تعليم الالكترونيات من الصفر",
    "فحص وقياس المكونات الالكترونية",
    "قراءة المخططات الالكترونية",
    "اصلاح كروت ودوائر الكترونية",

    // 3. كورسات البرمجة للأطفال
    "كورسات البرمجه للاطفال",
    "كورس برمجة للاطفال",
    "تعليم البرمجة للاطفال",
    "برنامج المخترع الصغير",
    "كورس روبوتكس للاطفال",
    "سكراتش للاطفال",
    "بايثون للاطفال",
    "الذكاء الاصطناعي للاطفال",

    // البراند والمناطق
    "جي اس ام مصر",
    "اكاديمية جي اس ام مصر",
    "GSM Egypt",
    "GSM International Academy",
    "كورسات صيانة موبايل في القاهرة",
    "كورسات الكترونيات المنصورة",
    "كورسات اونلاين صيانة والكترونيات",
  ],

  openGraph: {
    title: "جي اس ام مصر | كورسات صيانة الموبايل، هندسة الإلكترونيات، وبرمجة الأطفال",

    description:
      "أكاديمية جي اس ام مصر — كورسات عملية معتمدة تؤهلك لسوق العمل في صيانة الموبايل، الإلكترونيات، وبرمجة الأطفال والمخترع الصغير مع نخبة من الخبراء.",

    locale: "ar_EG",

    type: "website",

    siteName: "أكاديمية جي اس ام مصر",

    images: [
      {
        url: "/og-image.webp",
        width: 1200,
        height: 630,
        alt: "GSM Egypt Academy - كورس صيانة الموبايل والإلكترونيات وبرمجة الأطفال",
      },
    ],
  },

  twitter: {
    card: "summary_large_image",

    title: "جي اس ام مصر | كورسات صيانة الموبايل، الإلكترونيات، وبرمجة الأطفال",

    description:
      "كورسات عملية معتمدة في صيانة الهواتف الذكية، هندسة الإلكترونيات، وبرمجة وروبوتات الأطفال.",

    images: ["/og-image.webp"],
  },

  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },

  alternates: {
    canonical: "/",
  },
};

/* ==========================================================================
   Viewport
   ========================================================================== */

export const viewport: Viewport = {
  themeColor: "#06004f",
  width: "device-width",
  initialScale: 1,
};

/* ==========================================================================
   Root Layout
   ========================================================================== */

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="ar"
      dir="rtl"
      suppressHydrationWarning
      className={`${cairo.variable} ${inter.variable} scroll-smooth antialiased`}
    >
      <body className="overflow-x-hidden bg-gsm-light text-gsm-navy">
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{var m=document.cookie.match(/(?:^|; )gsm-locale=([^;]*)/);if(m&&m[1]==="en"){var h=document.documentElement;h.lang="en";h.dir="ltr";}}catch(e){}})();`,
          }}
        />
        <Tracking />

        <Providers>
          <Navbar />
          {children}
        </Providers>
      </body>
    </html>
  );
}