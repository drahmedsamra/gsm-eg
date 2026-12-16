"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Flame, Tag } from "lucide-react";
import type { Course } from "@/data/courses";
import type { OffersSettings } from "@/lib/offersStore";
import { hasLiveOffers } from "@/lib/offerResolver";
import { CourseCard } from "@/components/CourseCard";
import { useLocale } from "@/lib/i18n/LocaleProvider";

type CoursesCatalogClientProps = {
  courses: Course[];
  offersSettings?: OffersSettings | null;
};

export function CoursesCatalogClient({
  courses,
  offersSettings,
}: CoursesCatalogClientProps) {
  const { locale } = useLocale();
  const isAr = locale === "ar";
  const [nowMs, setNowMs] = useState<number | undefined>(undefined);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNowMs(Date.now());
  }, []);

  const liveOffersActive = Boolean(
    offersSettings?.showAnnouncementBar && hasLiveOffers(courses, offersSettings, nowMs)
  );

  return (
    <main className="min-h-screen bg-slate-50/40" dir={isAr ? "rtl" : "ltr"}>
      {/* Compact Header Focused Directly on Courses */}
      <section className="mx-auto max-w-7xl px-4 pt-24 pb-16 sm:px-6 sm:pt-28 sm:pb-20 lg:px-8">
        <div className="mb-8 text-center sm:mb-10">
          {offersSettings?.showAnnouncementBar && (
            <div className="mb-3">
              {liveOffersActive ? (
                <Link
                  href="/offers"
                  className="inline-flex items-center gap-1.5 rounded-full border border-red-200 bg-red-50 px-3.5 py-1 text-xs font-bold text-red-700 shadow-2xs hover:bg-red-100 transition"
                >
                  <Flame className="h-3.5 w-3.5 text-red-600" />
                  <span>
                    {offersSettings.announcementText?.trim() ||
                      (isAr
                        ? "عروض وخصومات نشطة الآن — اضغط لمشاهدة التفاصيل"
                        : "Active offers live now — View details")}
                  </span>
                </Link>
              ) : (
                <Link
                  href="/offers"
                  className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1 text-xs font-bold text-[var(--gsm-blue)] shadow-2xs hover:bg-blue-100 transition"
                >
                  <Tag className="h-3.5 w-3.5" />
                  <span>
                    {offersSettings.announcementText?.trim() ||
                      (isAr
                        ? "تابع العروض وسجّل ليصلك تنبيه عند نزول خصم كبير"
                        : "Follow offers & get notified on big discounts")}
                  </span>
                </Link>
              )}
            </div>
          )}

          <h1 className="mx-auto max-w-3xl text-2xl font-black tracking-tight text-[var(--gsm-navy)] sm:text-4xl">
            {isAr
              ? "كورسات صيانة الموبايل والإلكترونيات وبرمجة الأطفال"
              : "Mobile Repair, Electronics & Kids Coding Courses"}
          </h1>

          <p className="mx-auto mt-2.5 max-w-2xl text-sm text-gray-600 sm:text-base">
            {isAr
              ? "اختر الكورس المناسب لك واستعرض التفاصيل والأسعار الرسمية مباشرة."
              : "Browse all training courses with full details and current official pricing."}
          </p>
        </div>

        {/* Courses Grid */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 sm:gap-7">
          {courses.map((course) => (
            <CourseCard
              key={course.id}
              course={course}
              offersSettings={offersSettings}
              serverNow={nowMs}
            />
          ))}
        </div>
      </section>
    </main>
  );
}
