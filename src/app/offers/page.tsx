import type { Metadata } from "next";
import { getCourses } from "@/data/courses";
import { getOffersSettings } from "@/lib/offersStore";
import { OffersPageClient } from "@/components/OffersPageClient";
import { Footer } from "@/components/Footer";
import { FloatingActions } from "@/components/FloatingActions";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "العروض والخصومات وأسعار الكورسات | أكاديمية جي اس ام مصر",
  description:
    "تعرّف على أحدث أسعار كورسات صيانة الموبايل وهندسة الإلكترونيات وبرمجة الأطفال في أكاديمية جي اس ام مصر، وتابع العروض السريعة المؤقتة أو سجّل السعر المناسب لميزانيتك لنبلغك فور توفر خصم قريب.",
  keywords: [
    "عروض كورسات صيانة الموبايل",
    "خصومات كورسات الالكترونيات",
    "اسعار كورسات جي اس ام مصر",
    "عروض كورس برمجة الاطفال",
    "خصومات اكاديمية GSM مصر",
  ],
  alternates: {
    canonical: "/offers",
  },
  openGraph: {
    title: "العروض والخصومات وأسعار الكورسات | أكاديمية جي اس ام مصر",
    description:
      "احجز بأقوى العروض السريعة على كورسات صيانة الموبايل والإلكترونيات وبرمجة الأطفال، أو سجّل السعر المتوقع الذي يناسبك ليصلك التنبيه فوراً.",
    url: "https://gsm-eg.com/offers",
  },
};

export default async function OffersPage() {
  const [settings, courses] = await Promise.all([
    getOffersSettings(),
    getCourses(),
  ]);

  const offersSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "العروض والخصومات — أكاديمية جي اس ام مصر",
    url: "https://gsm-eg.com/offers",
    description:
      "أسعار الكورسات الحالية والعروض السريعة المحدودة مع نظام تنبيه السعر المتوقع للمتدربين.",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(offersSchema) }}
      />
      <OffersPageClient initialSettings={settings} courses={courses} />
      <Footer />
      <FloatingActions />
    </>
  );
}
