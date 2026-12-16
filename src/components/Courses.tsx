"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { ArrowLeft, ArrowRight, BookOpen } from "lucide-react";

import { CourseCard } from "@/components/CourseCard";
import { FadeIn } from "@/components/FadeIn";
import { SectionTitle } from "@/components/SectionTitle";
import { Container } from "@/components/ui/Container";
import { courses as defaultCourses, type Course } from "@/data/courses";
import type { OffersSettings } from "@/lib/offersStore";
import { hasLiveOffers } from "@/lib/offerResolver";
import { useLocale } from "@/lib/i18n/LocaleProvider";

type CoursesProps = {
  initialCourses?: Course[];
  offersSettings?: OffersSettings | null;
  serverNow?: number;
};

export function Courses({
  initialCourses,
  offersSettings,
  serverNow,
}: CoursesProps) {
  const { t, locale } = useLocale();
  const displayCourses = initialCourses && initialCourses.length > 0 ? initialCourses : defaultCourses;
  const explicitFeatured = displayCourses.filter((c) => c.featuredOnHome === true);
  const homeCourses = explicitFeatured.length > 0 ? explicitFeatured : displayCourses.slice(0, 3);
  const [nowMs, setNowMs] = useState<number | undefined>(serverNow);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNowMs(Date.now());
  }, []);

  const showBannerPill = Boolean(offersSettings?.showAnnouncementBar);
  const hasActiveOffers = Boolean(
    showBannerPill && hasLiveOffers(displayCourses, offersSettings, nowMs)
  );
  const customPillText = offersSettings?.announcementText?.trim();

  return (
    <section
      id="courses"
      className="py-20 sm:py-24"
      aria-labelledby="courses-heading"
    >
      <Container>
        <FadeIn>
          <SectionTitle
            eyebrow={t("coursesEyebrow")}
            eyebrowEn="Programs"
            title={t("coursesTitle")}
            description={t("coursesDesc")}
          />
        </FadeIn>

        {/* Controlled Urgency / Offers Announcement Bar */}
        {showBannerPill && (
          <FadeIn delay={60}>
            <div className="mt-8 flex items-center justify-center">
              <Link
                href="/offers"
                className="inline-flex items-center gap-2 rounded-2xl border border-red-200 bg-gradient-to-r from-red-50 via-orange-50 to-amber-50 px-5 py-2.5 text-xs sm:text-sm font-bold text-red-800 shadow-xs transition hover:scale-[1.01] hover:shadow-sm"
              >
                <span className="flex h-2 w-2 relative">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75" />
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-red-600" />
                </span>
                <span>
                  {customPillText
                    ? customPillText
                    : hasActiveOffers
                      ? locale === "ar"
                        ? "🔥 عروض فلاش متاحة الآن لفترة محدودة — اضغط لمشاهدة العروض والخصومات!"
                        : "🔥 Limited-time flash offers live now — Click to view Offers & Discounts!"
                      : locale === "ar"
                        ? "🔔 تابع أحدث الأسعار وسجّل بياناتك ليصلك تنبيه عند نزول خصم كبير!"
                        : "🔔 Check current pricing & sign up for big discount alerts!"}
                </span>
              </Link>
            </div>
          </FadeIn>
        )}

        {/* Desktop Grid (Max 3 featured courses) */}
        <div className="mt-10 hidden gap-8 sm:grid sm:grid-cols-2 xl:grid-cols-3">
          {homeCourses.map((course, i) => (
            <FadeIn key={course.id} delay={i * 80}>
              <CourseCard course={course} offersSettings={offersSettings} serverNow={nowMs} />
            </FadeIn>
          ))}
        </div>

        {/* Mobile CSS Scroll Snap Slider (Max 3 featured courses) */}
        <div className="mt-10 sm:hidden">
          <div className="flex gap-4 overflow-x-auto pb-3 snap-x snap-mandatory scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {homeCourses.map((course) => (
              <div key={course.id} className="w-[86vw] max-w-[360px] shrink-0 snap-start">
                <CourseCard course={course} offersSettings={offersSettings} serverNow={nowMs} />
              </div>
            ))}
          </div>
        </div>

        {/* View All Courses CTA */}
        <FadeIn delay={160}>
          <div className="mt-10 flex justify-center">
            <Link
              href="/courses"
              className="group inline-flex items-center gap-2.5 rounded-full border-2 border-[var(--gsm-blue)]/20 bg-white px-7 py-3.5 text-sm font-extrabold text-[var(--gsm-navy)] shadow-sm transition-all duration-300 hover:-translate-y-0.5 hover:border-[var(--gsm-blue)] hover:bg-[var(--gsm-blue)] hover:text-white hover:shadow-lg"
            >
              <BookOpen className="h-4 w-4 text-[var(--gsm-blue)] transition-colors group-hover:text-white" />
              <span>
                {locale === "ar"
                  ? `عرض جميع الكورسات (${displayCourses.length})`
                  : `View All Courses (${displayCourses.length})`}
              </span>
              {locale === "ar" ? (
                <ArrowLeft className="h-4 w-4 transition-transform group-hover:-translate-x-1" />
              ) : (
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-1" />
              )}
            </Link>
          </div>
        </FadeIn>
      </Container>
    </section>
  );
}
