import type { Metadata } from "next";
import { getCourses } from "@/data/courses";
import { getOffersSettingsCached } from "@/lib/offersStore";
import { sanitizeOffersForPublic } from "@/lib/offerResolver";
import { OffersPageClient } from "@/components/OffersPageClient";
import { Footer } from "@/components/Footer";
import { FloatingActions } from "@/components/FloatingActions";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "العروض والخصومات وأسعار الكورسات | أكاديمية جي اس ام مصر",
  description:
    "تعرّف على أحدث أسعار كورسات صيانة الموبايل وهندسة الإلكترونيات وبرمجة الأطفال في أكاديمية جي اس ام مصر، وتابع العروض السريعة المؤقتة أو سجّل ليصلك إشعار عند نزول خصم كبير.",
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
      "احجز بأقوى العروض السريعة على كورسات صيانة الموبايل والإلكترونيات وبرمجة الأطفال، أو سجّل ليصلك تنبيه فوري عند نزول خصم كبير.",
    url: "https://gsm-eg.com/offers",
  },
};

export default async function OffersPage() {
  const [settings, courses] = await Promise.all([
    getOffersSettingsCached(),
    getCourses(),
  ]);
  const publicSettings = sanitizeOffersForPublic(settings, courses);

  const offersSchema = {
    "@context": "https://schema.org",
    "@type": "WebPage",
    name: "العروض والخصومات — أكاديمية جي اس ام مصر",
    url: "https://gsm-eg.com/offers",
    description:
      "أسعار الكورسات الحالية والعروض السريعة المحدودة مع نظام التنبيه الفوري عند نزول خصم كبير.",
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(offersSchema) }}
      />
      <OffersPageClient initialSettings={publicSettings} courses={courses} />
      <Footer />
      <FloatingActions />
    </>
  );
}
