"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowUpDown,
  Award,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Flame,
  RotateCcw,
  Search,
  ShieldCheck,
  Tag,
  Wrench,
  X,
} from "lucide-react";
import type { Course } from "@/data/courses";
import type { OffersSettings } from "@/lib/offersStore";
import { hasLiveOffers, resolveCourseOffer } from "@/lib/offerResolver";
import { CourseCard } from "@/components/CourseCard";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { t as pick } from "@/lib/i18n/types";

type SortMode = "default" | "price_asc" | "price_desc";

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
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [onlyOffers, setOnlyOffers] = useState(false);
  const [sortMode, setSortMode] = useState<SortMode>("default");

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNowMs(Date.now());
  }, []);

  const liveOffersActive = Boolean(
    offersSettings?.showAnnouncementBar && hasLiveOffers(courses, offersSettings, nowMs)
  );

  // Extract unique localized categories from actual published courses
  const categories = useMemo(() => {
    const counts = new Map<string, { label: string; count: number }>();
    for (const c of courses) {
      const key = c.category.ar || c.category.en;
      const label = pick(locale, c.category);
      const prev = counts.get(key);
      if (prev) {
        prev.count += 1;
      } else {
        counts.set(key, { label, count: 1 });
      }
    }
    return Array.from(counts.entries()).map(([key, val]) => ({
      key,
      label: val.label,
      count: val.count,
    }));
  }, [courses, locale]);

  // Pre-compute effective offer data per course for accurate filtering and price sorting
  const resolvedBySlug = useMemo(() => {
    const map = new Map<string, ReturnType<typeof resolveCourseOffer>>();
    for (const c of courses) {
      map.set(c.slug, resolveCourseOffer(c, offersSettings, nowMs));
    }
    return map;
  }, [courses, offersSettings, nowMs]);

  const discountedCount = useMemo(() => {
    let count = 0;
    for (const c of courses) {
      if (resolvedBySlug.get(c.slug)?.hasDiscountOffer) count += 1;
    }
    return count;
  }, [courses, resolvedBySlug]);

  const filteredCourses = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    const matched = courses.filter((c) => {
      if (selectedCategory !== "all") {
        const catKey = c.category.ar || c.category.en;
        if (catKey !== selectedCategory) return false;
      }

      if (onlyOffers && !resolvedBySlug.get(c.slug)?.hasDiscountOffer) {
        return false;
      }

      if (q) {
        const haystacks = [
          c.title.ar,
          c.title.en,
          c.description.ar,
          c.description.en,
          c.category.ar,
          c.category.en,
          c.slug,
        ]
          .filter(Boolean)
          .join(" ")
          .toLowerCase();
        if (!haystacks.includes(q)) return false;
      }

      return true;
    });

    if (sortMode === "default") return matched;

    return [...matched].sort((a, b) => {
      const priceA = resolvedBySlug.get(a.slug)?.effectivePrice ?? a.priceNumber;
      const priceB = resolvedBySlug.get(b.slug)?.effectivePrice ?? b.priceNumber;
      return sortMode === "price_asc" ? priceA - priceB : priceB - priceA;
    });
  }, [courses, searchQuery, selectedCategory, onlyOffers, sortMode, resolvedBySlug]);

  const hasActiveFilters =
    Boolean(searchQuery.trim()) ||
    selectedCategory !== "all" ||
    onlyOffers ||
    sortMode !== "default";

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("all");
    setOnlyOffers(false);
    setSortMode("default");
  };

  const BreadcrumbSep = isAr ? ChevronLeft : ChevronRight;

  return (
    <main className="min-h-screen bg-slate-50/40" dir={isAr ? "rtl" : "ltr"}>
      {/* Styled Compact Hero Header */}
      <section className="relative overflow-hidden border-b border-gray-200/70 bg-gradient-to-b from-blue-50/80 via-white to-white pt-28 pb-10 sm:pt-32 sm:pb-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 start-1/2 h-64 w-[42rem] -translate-x-1/2 rounded-full bg-[var(--gsm-blue)]/8 blur-3xl"
        />

        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 text-center">
          {/* Breadcrumb + Count Pill */}
          <div className="mb-5 flex flex-wrap items-center justify-center gap-2.5 text-xs font-bold">
            <nav
              aria-label="Breadcrumb"
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-gray-500 shadow-2xs"
            >
              <Link href="/" className="hover:text-[var(--gsm-blue)] transition">
                {isAr ? "الرئيسية" : "Home"}
              </Link>
              <BreadcrumbSep className="h-3.5 w-3.5 text-gray-400" />
              <span className="text-[var(--gsm-navy)]">
                {isAr ? "جميع الكورسات" : "All Courses"}
              </span>
            </nav>

            <span className="inline-flex items-center gap-1.5 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-[var(--gsm-blue)]">
              <BookOpen className="h-3.5 w-3.5" />
              <span>
                {isAr
                  ? `${courses.length} برامج تدريبية متاحة`
                  : `${courses.length} Available Programs`}
              </span>
            </span>
          </div>

          {/* Optional Offers Announcement Pill */}
          {offersSettings?.showAnnouncementBar && (
            <div className="mb-4">
              {liveOffersActive ? (
                <Link
                  href="/offers"
                  className="inline-flex items-center gap-2 rounded-full border border-red-200 bg-red-50 px-4 py-1.5 text-xs font-bold text-red-700 shadow-xs hover:bg-red-100 transition"
                >
                  <Flame className="h-4 w-4 text-red-600" />
                  <span>
                    {offersSettings.announcementText?.trim() ||
                      (isAr
                        ? "عروض وخصومات نشطة الآن — اضغط لمشاهدة التفاصيل!"
                        : "Active discounts live now — Click to view offers!")}
                  </span>
                </Link>
              ) : (
                <Link
                  href="/offers"
                  className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-4 py-1.5 text-xs font-bold text-[var(--gsm-blue)] shadow-xs hover:bg-blue-100 transition"
                >
                  <Tag className="h-4 w-4" />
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

          <h1 className="mx-auto max-w-4xl text-3xl font-black tracking-tight text-[var(--gsm-navy)] sm:text-4xl lg:text-5xl">
            {isAr
              ? "كورسات صيانة الموبايل والإلكترونيات وبرمجة الأطفال"
              : "Mobile Repair, Electronics & Kids Coding Courses"}
          </h1>

          <p className="mx-auto mt-3.5 max-w-2xl text-sm leading-relaxed text-gray-600 sm:text-base">
            {isAr
              ? "استكشف جميع البرامج التدريبية المعتمدة في أكاديمية GSM مصر — تدريب عملي 100% ومناهج تطبيقية متكاملة من الصفر للاحتراف."
              : "Explore all certified practical training programs at GSM Egypt Academy — 100% hands-on workshops from beginner to professional."}
          </p>

          {/* Compact Trust Highlights */}
          <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5 sm:gap-3">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-bold text-gray-700 shadow-2xs">
              <Wrench className="h-3.5 w-3.5 text-[var(--gsm-blue)]" />
              <span>{isAr ? "تدريب عملي 100%" : "100% Practical Training"}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-bold text-gray-700 shadow-2xs">
              <Award className="h-3.5 w-3.5 text-[var(--gsm-red)]" />
              <span>{isAr ? "شهادات معتمدة بـ QR" : "QR-Verified Certificates"}</span>
            </span>
            <span className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 bg-white px-3.5 py-1.5 text-xs font-bold text-gray-700 shadow-2xs">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-600" />
              <span>{isAr ? "متابعة مستمرة بعد الكورس" : "Post-Course Support"}</span>
            </span>
          </div>
        </div>
      </section>

      {/* Filters + Organized Courses Catalog Grid */}
      <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 lg:pb-20">
        {/* Filter & Search Toolbar */}
        <div className="mb-8 rounded-2xl border border-gray-200/90 bg-white p-3.5 sm:p-4 shadow-xs space-y-3.5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            {/* Search Box */}
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute start-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  isAr
                    ? "ابحث باسم الكورس أو التخصص..."
                    : "Search by course name or topic..."
                }
                aria-label={isAr ? "بحث في الكورسات" : "Search courses"}
                className="w-full rounded-xl border border-gray-200 bg-slate-50/70 py-2.5 ps-10 pe-9 text-sm font-medium text-gray-800 outline-none transition focus:border-[var(--gsm-blue)] focus:bg-white focus:ring-2 focus:ring-blue-100"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  aria-label={isAr ? "مسح البحث" : "Clear search"}
                  className="absolute end-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-gray-400 hover:bg-gray-100 hover:text-gray-700 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </div>

            {/* Sort Select */}
            <div className="relative flex items-center shrink-0">
              <ArrowUpDown className="pointer-events-none absolute start-3 h-4 w-4 text-gray-400" />
              <select
                value={sortMode}
                onChange={(e) => setSortMode(e.target.value as SortMode)}
                aria-label={isAr ? "ترتيب الكورسات" : "Sort courses"}
                className="w-full sm:w-48 appearance-none rounded-xl border border-gray-200 bg-slate-50/70 py-2.5 ps-9 pe-4 text-sm font-bold text-gray-700 outline-none transition focus:border-[var(--gsm-blue)] focus:bg-white focus:ring-2 focus:ring-blue-100 cursor-pointer"
              >
                <option value="default">
                  {isAr ? "الترتيب الافتراضي" : "Default Order"}
                </option>
                <option value="price_asc">
                  {isAr ? "الأقل سعراً أولاً" : "Price: Low to High"}
                </option>
                <option value="price_desc">
                  {isAr ? "الأعلى سعراً أولاً" : "Price: High to Low"}
                </option>
              </select>
            </div>
          </div>

          {/* Category Filter Pills + Live Discount Filter + Count */}
          <div className="flex flex-wrap items-center justify-between gap-2.5 border-t border-gray-100 pt-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => setSelectedCategory("all")}
                className={`rounded-full px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer border ${
                  selectedCategory === "all"
                    ? "border-[var(--gsm-blue)] bg-[var(--gsm-blue)] text-white shadow-xs"
                    : "border-gray-200 bg-gray-50 text-gray-700 hover:border-blue-200 hover:bg-blue-50/60"
                }`}
              >
                {isAr ? `الكل (${courses.length})` : `All (${courses.length})`}
              </button>

              {categories.map((cat) => {
                const active = selectedCategory === cat.key;
                return (
                  <button
                    key={cat.key}
                    type="button"
                    onClick={() => setSelectedCategory(cat.key)}
                    className={`rounded-full px-3.5 py-1.5 text-xs font-bold transition cursor-pointer border ${
                      active
                        ? "border-[var(--gsm-blue)] bg-[var(--gsm-blue)] text-white shadow-xs"
                        : "border-gray-200 bg-gray-50 text-gray-700 hover:border-blue-200 hover:bg-blue-50/60"
                    }`}
                  >
                    {cat.label} ({cat.count})
                  </button>
                );
              })}

              {discountedCount > 0 && (
                <button
                  type="button"
                  onClick={() => setOnlyOffers((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-full px-3.5 py-1.5 text-xs font-extrabold transition cursor-pointer border ${
                    onlyOffers
                      ? "border-red-600 bg-red-600 text-white shadow-xs"
                      : "border-red-200 bg-red-50 text-red-700 hover:bg-red-100"
                  }`}
                >
                  <Flame className="h-3.5 w-3.5" />
                  <span>
                    {isAr
                      ? `عليها خصم الآن (${discountedCount})`
                      : `On Discount (${discountedCount})`}
                  </span>
                </button>
              )}
            </div>

            <div className="flex items-center gap-2 text-xs font-bold text-gray-500">
              <span>
                {isAr
                  ? `المعروض: ${filteredCourses.length} من ${courses.length}`
                  : `Showing ${filteredCourses.length} of ${courses.length}`}
              </span>
              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={resetFilters}
                  className="inline-flex items-center gap-1 rounded-lg bg-gray-100 px-2.5 py-1 text-gray-700 hover:bg-gray-200 transition cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{isAr ? "إعادة ضبط" : "Reset"}</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Courses Grid or Empty State */}
        {filteredCourses.length > 0 ? (
          <div className="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
            {filteredCourses.map((course) => (
              <CourseCard
                key={course.id}
                course={course}
                offersSettings={offersSettings}
                serverNow={nowMs}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-3xl border border-dashed border-gray-300 bg-white px-6 py-16 text-center shadow-2xs">
            <Search className="mx-auto mb-3 h-10 w-10 text-gray-300" />
            <h2 className="text-lg font-extrabold text-[var(--gsm-navy)]">
              {isAr
                ? "لم يتم العثور على كورسات مطابقة لبحثك"
                : "No courses matched your search"}
            </h2>
            <p className="mt-1.5 text-sm text-gray-500">
              {isAr
                ? "جرّب البحث بكلمة أخرى أو أعد ضبط الفلاتر لعرض جميع الكورسات."
                : "Try another keyword or reset the filters to view all courses."}
            </p>
            <button
              type="button"
              onClick={resetFilters}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-[var(--gsm-blue)] px-5 py-2.5 text-xs font-extrabold text-white shadow-sm hover:opacity-90 transition cursor-pointer"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>{isAr ? "عرض جميع الكورسات" : "Show All Courses"}</span>
            </button>
          </div>
        )}
      </section>
    </main>
  );
}
