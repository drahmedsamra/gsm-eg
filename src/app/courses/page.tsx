import type { Metadata } from "next";
import Link from "next/link";
import { CourseCard } from "@/components/CourseCard";
import { getCourses } from "@/data/courses";
import { getOffersSettingsCached } from "@/lib/offersStore";
import { hasLiveOffers } from "@/lib/offerResolver";
import { Footer } from "@/components/Footer";
import { FloatingActions } from "@/components/FloatingActions";
import { Flame, Tag } from "lucide-react";

export const revalidate = 300;

export const metadata: Metadata = {
  title: "كورسات صيانة الموبايل والإلكترونيات وبرمجة الأطفال | جي اس ام مصر",
  description:
    "استكشف أفضل كورسات صيانة الموبايل (هاردوير وسوفت وير)، دورات هندسة الإلكترونيات وتحليل الدوائر، وكورسات البرمجة والروبوتات للأطفال في أكاديمية جي اس ام مصر مع تدريب عملي 100% وشهادات معتمدة.",
  keywords: [
    "كورسات صيانة الموبايل",
    "كورس صيانة موبايل",
    "كورسات الالكترونيات",
    "كورس الكترونيات عملية",
    "كورسات البرمجه للاطفال",
    "برنامج المخترع الصغير للأطفال",
    "دبلومة صيانة الهواتف الذكية",
  ],
  alternates: {
    canonical: "/courses",
  },
  openGraph: {
    title: "كورسات صيانة الموبايل، هندسة الإلكترونيات، وبرمجة الأطفال | جي اس ام مصر",
    description:
      "دورات تدريبية معتمدة وعملية في صيانة الهواتف، الإلكترونيات، وبرمجة الأطفال مع خبراء متخصصين.",
    url: "https://gsm-eg.com/courses",
  },
};

export default async function CoursesPage() {
  const [courses, offersSettings] = await Promise.all([
    getCourses(),
    getOffersSettingsCached(),
  ]);
  const liveOffersActive = hasLiveOffers(courses, offersSettings);

  const coursesSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "كورسات أكاديمية جي اس ام مصر",
    description: "قائمة الدورات التدريبية المعتمدة في صيانة الموبايل والإلكترونيات والبرمجة للأطفال",
    itemListElement: courses.map((course, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: typeof course.title === "string" ? course.title : course.title.ar,
      url: `https://gsm-eg.com/courses/${course.slug}`,
    })),
  };

  return (
    <>
      <main className="mx-auto max-w-7xl px-4 pb-20 pt-32">
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(coursesSchema) }}
        />

        <div className="mb-12 text-center" dir="rtl">
          {offersSettings.showAnnouncementBar && (
            liveOffersActive ? (
              <Link
                href="/offers"
                className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-1.5 text-xs font-bold text-red-700 shadow-xs mb-4 hover:bg-red-100 transition"
              >
                <Flame className="h-4 w-4 text-red-600" />
                <span>
                  {offersSettings.announcementText?.trim() ||
                    "عروض وخصومات نشطة الآن — اضغط لمشاهدة التفاصيل!"}
                </span>
              </Link>
            ) : (
              <Link
                href="/offers"
                className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-xs font-bold text-[var(--gsm-blue)] shadow-xs mb-4 hover:bg-blue-100 transition"
              >
                <Tag className="h-4 w-4" />
                <span>
                  {offersSettings.announcementText?.trim() ||
                    "تابع العروض وسجّل ليصلك تنبيه عند نزول خصم كبير"}
                </span>
              </Link>
            )
          )}

          <h1 className="text-4xl font-black text-[var(--gsm-navy)] sm:text-5xl lg:text-6xl">
            كورسات صيانة الموبايل والإلكترونيات وبرمجة الأطفال
          </h1>

          <p className="mt-4 text-lg text-gray-600 sm:text-xl max-w-3xl mx-auto leading-relaxed">
            اختر مسارك التدريبي الاحترافي في أكاديمية GSM مصر: دبلومة صيانة المحمول هاردوير وسوفت وير، هندسة الإلكترونيات العملية، أو كورس المخترع الصغير لبرمجة وروبوتات الأطفال.
          </p>
        </div>

        <div className="grid gap-8 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => (
            <CourseCard key={course.id} course={course} offersSettings={offersSettings} />
          ))}
        </div>
      </main>
      <Footer />
      <FloatingActions />
    </>
  );
}
