"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  Flame,
  Clock,
  Users,
  BellRing,
  Sparkles,
  CheckCircle2,
  AlertCircle,
  MessageCircle,
  Phone,
  ArrowDown,
  Tag,
  ShieldCheck,
  Zap,
  ExternalLink,
} from "lucide-react";
import type { Course } from "@/data/courses";
import type { OffersSettings, CourseOfferItem } from "@/lib/offersStore";
import { siteConfig } from "@/data/site";
import { useLocale } from "@/lib/i18n/LocaleProvider";
import { t as pick } from "@/lib/i18n/types";
import { MediaImage } from "@/components/ui/MediaImage";

interface OffersPageClientProps {
  initialSettings: OffersSettings;
  courses: Course[];
}

function CountdownBox({ endsAt, isAr }: { endsAt: string; isAr: boolean }) {
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    expired: boolean;
  } | null>(null);

  useEffect(() => {
    const calc = () => {
      const target = new Date(endsAt).getTime();
      const diff = target - Date.now();
      if (Number.isNaN(target) || diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: true });
        return;
      }
      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / (1000 * 60)) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeLeft({ days, hours, minutes, seconds, expired: false });
    };

    calc();
    const timer = setInterval(calc, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  if (!timeLeft) {
    return (
      <div className="inline-flex items-center gap-2 rounded-2xl bg-white/15 px-4 py-2 text-xs font-bold text-white backdrop-blur-sm">
        <Clock className="h-4 w-4 animate-pulse" />
        <span>{isAr ? "جارٍ حساب الوقت المتبقي..." : "Calculating time left..."}</span>
      </div>
    );
  }

  if (timeLeft.expired) {
    return (
      <div className="inline-flex items-center gap-2 rounded-2xl bg-red-500/20 border border-red-300/30 px-4 py-2 text-xs font-bold text-amber-100">
        <Clock className="h-4 w-4" />
        <span>
          {isAr
            ? "⏰ اللحظات الأخيرة من العرض — تواصل الآن للتأكد من التوافر"
            : "Final moments — Contact us now to check availability"}
        </span>
      </div>
    );
  }

  const pad = (n: number) => String(n).padStart(2, "0");

  return (
    <div className="inline-flex flex-wrap items-center justify-center gap-2.5 sm:gap-3" dir="ltr">
      {timeLeft.days > 0 && (
        <div className="flex flex-col items-center rounded-2xl bg-white/15 border border-white/20 px-3.5 py-2 backdrop-blur-md min-w-[62px]">
          <span className="font-mono text-2xl font-black text-white">{pad(timeLeft.days)}</span>
          <span className="text-[11px] font-bold text-blue-100">{isAr ? "يوم" : "Days"}</span>
        </div>
      )}
      <div className="flex flex-col items-center rounded-2xl bg-white/15 border border-white/20 px-3.5 py-2 backdrop-blur-md min-w-[62px]">
        <span className="font-mono text-2xl font-black text-white">{pad(timeLeft.hours)}</span>
        <span className="text-[11px] font-bold text-blue-100">{isAr ? "ساعة" : "Hours"}</span>
      </div>
      <div className="flex flex-col items-center rounded-2xl bg-white/15 border border-white/20 px-3.5 py-2 backdrop-blur-md min-w-[62px]">
        <span className="font-mono text-2xl font-black text-white">{pad(timeLeft.minutes)}</span>
        <span className="text-[11px] font-bold text-blue-100">{isAr ? "دقيقة" : "Mins"}</span>
      </div>
      <div className="flex flex-col items-center rounded-2xl bg-red-500/90 border border-red-300/40 px-3.5 py-2 shadow-lg min-w-[62px]">
        <span className="font-mono text-2xl font-black text-white">{pad(timeLeft.seconds)}</span>
        <span className="text-[11px] font-bold text-red-50">{isAr ? "ثانية" : "Secs"}</span>
      </div>
    </div>
  );
}

export function OffersPageClient({ initialSettings, courses }: OffersPageClientProps) {
  const { locale } = useLocale();
  const isAr = locale === "ar";
  const settings = initialSettings;
  const formSectionRef = useRef<HTMLDivElement>(null);

  const courseOfferMap = useMemo(() => {
    const map = new Map<string, CourseOfferItem>();
    for (const item of settings.courseOffers || []) {
      map.set(item.courseSlug, item);
    }
    return map;
  }, [settings.courseOffers]);

  const firstCourse = courses[0];
  const [selectedSlug, setSelectedSlug] = useState(firstCourse?.slug || "");

  const selectedCourse = useMemo(
    () => courses.find((c) => c.slug === selectedSlug) || firstCourse,
    [courses, selectedSlug, firstCourse]
  );

  const defaultExpectedPrice = selectedCourse
    ? Math.max(500, Math.round((selectedCourse.priceNumber * 0.8) / 50) * 50)
    : 3500;

  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [expectedPrice, setExpectedPrice] = useState<number>(defaultExpectedPrice);
  const [preferredContact, setPreferredContact] = useState<"whatsapp" | "call" | "both">("whatsapp");
  const [notes, setNotes] = useState("");

  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [submitSuccess, setSubmitSuccess] = useState<{
    matched: boolean;
    offerPrice?: number;
    courseTitle: string;
    expectedPrice: number;
  } | null>(null);

  const handleSelectCourseForAlert = (course: Course) => {
    setSelectedSlug(course.slug);
    const suggested = Math.max(500, Math.round((course.priceNumber * 0.8) / 50) * 50);
    setExpectedPrice(suggested);
    setSubmitSuccess(null);
    formSectionRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleCourseDropdownChange = (slug: string) => {
    setSelectedSlug(slug);
    const c = courses.find((item) => item.slug === slug);
    if (c) {
      setExpectedPrice(Math.max(500, Math.round((c.priceNumber * 0.8) / 50) * 50));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;

    setSubmitError(null);

    if (!fullName.trim() || !phone.trim()) {
      setSubmitError(isAr ? "يرجى كتابة الاسم ورقم الهاتف للتواصل" : "Please enter your name and phone number");
      return;
    }

    if (!expectedPrice || expectedPrice <= 0) {
      setSubmitError(isAr ? "يرجى تحديد السعر المتوقع المناسب لك" : "Please enter your expected budget price");
      return;
    }

    setSubmitting(true);
    try {
      const courseTitle = pick(locale, selectedCourse.title);
      const res = await fetch("/api/offer-leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          full_name: fullName.trim(),
          phone: phone.trim(),
          course_slug: selectedCourse.slug,
          course_title: courseTitle,
          official_price: selectedCourse.priceNumber,
          expected_price: Number(expectedPrice),
          preferred_contact: preferredContact,
          notes: notes.trim(),
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        setSubmitError(data.error || (isAr ? "تعذر تسجيل الطلب" : "Failed to submit"));
      } else {
        setSubmitSuccess({
          matched: Boolean(data.matchedOffer?.matched),
          offerPrice: data.matchedOffer?.offerPrice,
          courseTitle,
          expectedPrice: Number(expectedPrice),
        });
        setFullName("");
        setPhone("");
        setNotes("");
      }
    } catch {
      setSubmitError(isAr ? "تعذر الاتصال بالخادم، حاول مرة أخرى" : "Network error, please try again");
    } finally {
      setSubmitting(false);
    }
  };

  const officialSelectedPrice = selectedCourse?.priceNumber || 5000;
  const activeOfferForSelected = selectedCourse
    ? courseOfferMap.get(selectedCourse.slug)
    : undefined;
  const hasSelectedActiveOffer =
    settings.hasActiveOffers &&
    activeOfferForSelected?.enabled &&
    activeOfferForSelected.offerPrice > 0;

  const minSliderPrice = Math.max(500, Math.round((officialSelectedPrice * 0.4) / 50) * 50);
  const maxSliderPrice = officialSelectedPrice;
  const savingsAmount = Math.max(0, officialSelectedPrice - expectedPrice);

  const seatsPercent =
    settings.globalSeatsTotal > 0
      ? Math.max(
          8,
          Math.min(
            100,
            Math.round((settings.globalSeatsRemaining / settings.globalSeatsTotal) * 100)
          )
        )
      : 35;

  return (
    <main className="min-h-screen bg-[#f5f7fb] pb-24 pt-24 sm:pt-28" dir={isAr ? "rtl" : "ltr"}>
      {/* 1. HERO SECTION */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div
          className={`relative overflow-hidden rounded-[2rem] p-6 sm:p-10 lg:p-12 text-white shadow-2xl ${
            settings.hasActiveOffers
              ? "bg-gradient-to-br from-[#06004f] via-[#130b7a] to-[#b91c1c]"
              : "bg-gradient-to-br from-[#06004f] via-[#0d1273] to-[#1a1aff]"
          }`}
        >
          {/* Decorative glow */}
          <div
            aria-hidden
            className="pointer-events-none absolute -top-24 -end-24 h-72 w-72 rounded-full bg-white/10 blur-3xl"
          />
          <div
            aria-hidden
            className="pointer-events-none absolute -bottom-24 -start-24 h-72 w-72 rounded-full bg-red-500/20 blur-3xl"
          />

          <div className="relative z-10 grid items-center gap-8 lg:grid-cols-12">
            <div className={settings.bannerWebp ? "lg:col-span-7" : "lg:col-span-12 text-center"}>
              {/* Status Pill */}
              <div className="inline-flex items-center gap-2 rounded-full bg-white/15 border border-white/20 px-4 py-1.5 text-xs sm:text-sm font-bold backdrop-blur-md mb-5">
                {settings.hasActiveOffers ? (
                  <>
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-80" />
                      <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-red-500" />
                    </span>
                    <Flame className="h-4 w-4 text-amber-300" />
                    <span>{isAr ? "عروض فلاش متاحة الآن — لفترة أو عدد محدود!" : "Flash Deals Live Now!"}</span>
                  </>
                ) : (
                  <>
                    <BellRing className="h-4 w-4 text-amber-300" />
                    <span>
                      {isAr
                        ? "قائمة التنبيهات السريعة — لا توجد عروض فلاش نشطة حالياً"
                        : "Flash Deals Alert Club — No Active Flash Deals Right Now"}
                    </span>
                  </>
                )}
              </div>

              <h1 className="text-3xl font-black leading-tight sm:text-5xl lg:text-5xl">
                {settings.headline}
              </h1>

              <p
                className={`mt-4 text-base sm:text-lg text-blue-100/95 leading-relaxed ${
                  settings.bannerWebp ? "max-w-2xl" : "max-w-3xl mx-auto"
                }`}
              >
                {settings.subheadline}
              </p>

              {/* Active Offer Dynamic Countdown & Seats Bar */}
              {settings.hasActiveOffers && (
                <div
                  className={`mt-7 flex flex-col gap-4 ${
                    settings.bannerWebp ? "items-start" : "items-center"
                  }`}
                >
                  {(settings.offerMode === "timed" || settings.offerMode === "both") &&
                    settings.endsAt && (
                      <div className="flex flex-col gap-2">
                        <span className="text-xs font-bold text-amber-200">
                          {isAr ? "⏳ ينتهي هذا العرض السريع خلال:" : "⏳ This flash offer ends in:"}
                        </span>
                        <CountdownBox endsAt={settings.endsAt} isAr={isAr} />
                      </div>
                    )}

                  {(settings.offerMode === "limited_seats" || settings.offerMode === "both") && (
                    <div className="w-full max-w-md rounded-2xl bg-black/25 border border-white/15 p-3.5 backdrop-blur-md">
                      <div className="flex items-center justify-between text-xs font-bold mb-2">
                        <span className="flex items-center gap-1.5 text-amber-200">
                          <Users className="h-4 w-4" />
                          {isAr ? "عرض لعدد محدود جداً" : "Limited Seats Offer"}
                        </span>
                        <span className="text-white">
                          {isAr
                            ? `متبقي ${settings.globalSeatsRemaining} مقاعد من أصل ${settings.globalSeatsTotal}`
                            : `${settings.globalSeatsRemaining} of ${settings.globalSeatsTotal} seats left`}
                        </span>
                      </div>
                      <div className="h-2.5 w-full overflow-hidden rounded-full bg-white/15">
                        <div
                          className="h-full rounded-full bg-gradient-to-r from-amber-400 to-red-500 transition-all duration-500"
                          style={{ width: `${seatsPercent}%` }}
                        />
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* Hero CTAs */}
              <div
                className={`mt-7 flex flex-wrap gap-3 ${
                  settings.bannerWebp ? "justify-start" : "justify-center"
                }`}
              >
                <a
                  href="#price-alert-form"
                  className="inline-flex items-center gap-2 rounded-2xl bg-white px-6 py-3.5 text-sm sm:text-base font-black text-[var(--gsm-navy)] shadow-lg transition hover:-translate-y-0.5 hover:bg-amber-50"
                >
                  <Sparkles className="h-5 w-5 text-[var(--gsm-red)]" />
                  <span>
                    {isAr
                      ? "سجّل السعر المناسب لك (تنبيه فوري)"
                      : "Set Your Expected Price Alert"}
                  </span>
                </a>

                <a
                  href="#courses-pricing"
                  className="inline-flex items-center gap-2 rounded-2xl border border-white/30 bg-white/10 px-6 py-3.5 text-sm sm:text-base font-bold text-white backdrop-blur-md transition hover:bg-white/20"
                >
                  <span>{isAr ? "تصفح الأسعار والعروض" : "Browse Prices & Offers"}</span>
                  <ArrowDown className="h-4 w-4" />
                </a>
              </div>
            </div>

            {/* Optional WEBP Offer Banner Image */}
            {settings.bannerWebp && (
              <div className="lg:col-span-5">
                <div className="relative aspect-[16/10] w-full overflow-hidden rounded-3xl border border-white/20 bg-white/10 shadow-2xl">
                  <Image
                    src={settings.bannerWebp}
                    alt={settings.headline}
                    fill
                    priority
                    sizes="(max-width: 1024px) 100vw, 40vw"
                    className="object-cover"
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      </section>

      {/* 2. HOW OUR FLASH OFFERS WORK (EXPLANATION BANNER) */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-8">
        <div className="rounded-3xl border border-blue-100 bg-white p-6 sm:p-8 shadow-sm">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-gray-100 pb-5 mb-6">
            <div>
              <h2 className="text-xl sm:text-2xl font-black text-[var(--gsm-navy)] flex items-center gap-2">
                <Zap className="h-6 w-6 text-amber-500 shrink-0" />
                <span>
                  {isAr
                    ? "كيف تعمل العروض والخصومات في أكاديمية جي إس إم مصر؟"
                    : "How Flash Offers Work at GSM Egypt Academy"}
                </span>
              </h2>
              <p className="mt-1.5 text-sm text-gray-600 leading-relaxed max-w-3xl">
                {settings.flashExplanation}
              </p>
            </div>

            {!settings.hasActiveOffers && (
              <div className="shrink-0 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-xs font-bold text-amber-900 max-w-xs">
                {isAr
                  ? "💡 حالياً لا يوجد عرض فلاش مفعّل — الأسعار المعروضة هي الأسعار الرسمية، وسجّل سعرك المتوقع لتكون أول من نبلغه فور فتح الخصم!"
                  : "No flash offer is currently live — register your expected price below to get notified first!"}
              </div>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100">
              <div className="flex items-center gap-2.5 text-sm font-black text-[var(--gsm-navy)]">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-red-100 text-[var(--gsm-red)]">
                  <Clock className="h-5 w-5" />
                </span>
                <span>{isAr ? "عروض ساعة أو يوم واحد" : "1-Hour or 1-Day Drops"}</span>
              </div>
              <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                {isAr
                  ? "أحياناً نطلق خصماً استثنائياً لمدة ساعة واحدة أو 24 ساعة فقط بمناسبة افتتاح دفعة جديدة أو عرض مفاجئ."
                  : "Occasionally we launch limited 1-hour or 24-hour flash discounts when new batches open."}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100">
              <div className="flex items-center gap-2.5 text-sm font-black text-[var(--gsm-navy)]">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-100 text-[var(--gsm-blue)]">
                  <Users className="h-5 w-5" />
                </span>
                <span>{isAr ? "لعدد محدود فقط" : "Limited Seat Quotas"}</span>
              </div>
              <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                {isAr
                  ? "بعض العروض تكون متاحة لأول 3 إلى 10 مشتركين فقط، ويُغلق الخصم فور اكتمال العدد المطلوب مباشرة."
                  : "Some promotions apply only to the first 3–10 trainees and close automatically once filled."}
              </p>
            </div>

            <div className="rounded-2xl bg-slate-50 p-4 border border-slate-100">
              <div className="flex items-center gap-2.5 text-sm font-black text-[var(--gsm-navy)]">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                  <BellRing className="h-5 w-5" />
                </span>
                <span>{isAr ? "أولوية السعر المتوقع" : "Expected Price Priority"}</span>
              </div>
              <p className="mt-2 text-xs text-gray-600 leading-relaxed">
                {isAr
                  ? "سجّل السعر اللي يناسب ميزانيتك بالأسفل؛ وإذا نزل عرض قريب من رقمك، هنتواصل معاك شخصياً قبل انتهاء العرض."
                  : "Submit your target budget below; when an offer gets close to your price, our team reaches out immediately."}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 3. COURSES PRICES & ACTIVE OFFERS GRID */}
      <section id="courses-pricing" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 mt-12">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-7">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-extrabold uppercase tracking-wider text-[var(--gsm-blue)]">
              <Tag className="h-3.5 w-3.5" />
              {isAr ? "أسعار الكورسات والخصومات" : "Courses Pricing & Discounts"}
            </span>
            <h2 className="mt-1 text-2xl sm:text-3xl font-black text-[var(--gsm-navy)]">
              {settings.hasActiveOffers
                ? isAr
                  ? "الأسعار الحالية والعروض المفعّلة الآن"
                  : "Current Prices & Active Flash Offers"
                : isAr
                  ? "الأسعار الرسمية للكورسات الحالية"
                  : "Official Course Pricing"}
            </h2>
          </div>

          <a
            href="#price-alert-form"
            className="text-sm font-bold text-[var(--gsm-blue)] hover:underline inline-flex items-center gap-1"
          >
            <span>{isAr ? "الميزانية مختلفة؟ سجّل السعر المناسب لك" : "Different budget? Set price alert"}</span>
            <ArrowDown className="h-4 w-4" />
          </a>
        </div>

        <div className="grid gap-6 md:grid-cols-2 xl:grid-cols-3">
          {courses.map((course) => {
            const title = pick(locale, course.title);
            const desc = pick(locale, course.description);
            const duration = pick(locale, course.duration);
            const courseOffer = courseOfferMap.get(course.slug);
            const isOfferActive =
              settings.hasActiveOffers &&
              courseOffer?.enabled &&
              courseOffer.offerPrice > 0 &&
              courseOffer.offerPrice < course.priceNumber;

            const displayPrice = isOfferActive ? courseOffer.offerPrice : course.priceNumber;
            const referenceOldPrice = isOfferActive
              ? course.priceNumber
              : course.oldPriceNumber && course.oldPriceNumber > course.priceNumber
                ? course.oldPriceNumber
                : null;

            const discountPercent =
              referenceOldPrice && referenceOldPrice > displayPrice
                ? Math.round(((referenceOldPrice - displayPrice) / referenceOldPrice) * 100)
                : null;

            const savings =
              referenceOldPrice && referenceOldPrice > displayPrice
                ? referenceOldPrice - displayPrice
                : null;

            const waMessage = isOfferActive
              ? `أهلاً أكاديمية GSM مصر، أريد حجز "${title}" بالعرض الحالي (${displayPrice} جنيه بدلاً من ${course.priceNumber} جنيه)`
              : `أهلاً أكاديمية GSM مصر، أريد الاستفسار عن حجز "${title}" (السعر ${displayPrice} جنيه)`;
            const waHref = `https://wa.me/${siteConfig.whatsapp.number}?text=${encodeURIComponent(waMessage)}`;

            return (
              <article
                key={course.id}
                className={`group flex flex-col overflow-hidden rounded-3xl bg-white shadow-md transition-all duration-300 hover:-translate-y-1 hover:shadow-xl border ${
                  isOfferActive
                    ? "border-red-200 ring-2 ring-red-500/15"
                    : "border-gray-200/80"
                }`}
              >
                {/* WEBP Thumbnail */}
                <div className="relative aspect-[16/10] w-full overflow-hidden bg-gray-100">
                  {course.thumbnail ? (
                    <Image
                      src={course.thumbnail}
                      alt={title}
                      fill
                      sizes="(max-width: 768px) 100vw, (max-width: 1280px) 50vw, 33vw"
                      className="object-cover transition-transform duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <MediaImage
                      id={course.imagePlaceholder}
                      alt={title}
                      category="courses"
                      variant="course"
                      className="h-full w-full transition-transform duration-500 group-hover:scale-105"
                    />
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent" />

                  {/* Top Badges */}
                  <div className="absolute top-3 start-3 end-3 flex items-center justify-between gap-2">
                    {isOfferActive ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[var(--gsm-red)] px-3 py-1 text-xs font-black text-white shadow-md">
                        <Flame className="h-3.5 w-3.5" />
                        <span>{courseOffer.badgeText || (isAr ? "عرض فلاش نشط" : "Flash Offer")}</span>
                      </span>
                    ) : (
                      <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-[var(--gsm-navy)] shadow-xs">
                        {pick(locale, course.category)}
                      </span>
                    )}

                    {discountPercent && (
                      <span className="rounded-full bg-amber-400 px-3 py-1 text-xs font-black text-gray-950 shadow-md">
                        {isAr ? `خصم ${discountPercent}%` : `${discountPercent}% OFF`}
                      </span>
                    )}
                  </div>

                  <div className="absolute bottom-3 start-3 rounded-lg bg-black/55 px-2.5 py-1 text-[11px] font-bold text-white backdrop-blur-sm">
                    ⏱️ {duration}
                  </div>
                </div>

                {/* Body */}
                <div className="flex flex-1 flex-col p-6">
                  <h3 className="text-xl font-black text-[var(--gsm-navy)] leading-snug">
                    {title}
                  </h3>
                  <p className="mt-2 text-sm text-gray-600 line-clamp-2 leading-relaxed">
                    {desc}
                  </p>

                  {/* Pricing Box */}
                  <div
                    className={`mt-5 rounded-2xl p-4 border ${
                      isOfferActive
                        ? "bg-gradient-to-br from-red-50 to-amber-50/70 border-red-200"
                        : "bg-slate-50 border-slate-200/80"
                    }`}
                  >
                    <div className="flex items-baseline justify-between gap-2">
                      <div>
                        <span className="block text-[11px] font-bold text-gray-500">
                          {isOfferActive
                            ? isAr
                              ? "سعر العرض المؤقت الآن"
                              : "Current Flash Offer Price"
                            : isAr
                              ? "سعر الكورس الحالي"
                              : "Current Course Price"}
                        </span>
                        <div className="flex items-baseline gap-2 mt-0.5">
                          <span
                            className={`text-2xl font-black ${
                              isOfferActive ? "text-[var(--gsm-red)]" : "text-[var(--gsm-navy)]"
                            }`}
                          >
                            {displayPrice.toLocaleString("en-US")} {isAr ? "ج.م" : "EGP"}
                          </span>
                          {referenceOldPrice && (
                            <span className="text-sm font-bold text-gray-400 line-through">
                              {referenceOldPrice.toLocaleString("en-US")}
                            </span>
                          )}
                        </div>
                      </div>

                      {savings && (
                        <span className="rounded-xl bg-emerald-100 px-2.5 py-1 text-xs font-black text-emerald-800">
                          {isAr ? `وفّر ${savings} ج.م` : `Save ${savings} EGP`}
                        </span>
                      )}
                    </div>

                    {isOfferActive && courseOffer.seatsRemaining && (
                      <div className="mt-3 pt-2.5 border-t border-red-200/60 flex items-center justify-between text-xs font-bold text-red-700">
                        <span className="flex items-center gap-1">
                          <Users className="h-3.5 w-3.5" />
                          {isAr
                            ? `متبقي ${courseOffer.seatsRemaining} مقاعد فقط بهذا السعر`
                            : `Only ${courseOffer.seatsRemaining} seats left`}
                        </span>
                      </div>
                    )}

                    {isOfferActive && courseOffer.note && (
                      <p className="mt-2 text-xs font-semibold text-gray-700">
                        📌 {courseOffer.note}
                      </p>
                    )}
                  </div>

                  {/* Card Actions */}
                  <div className="mt-5 flex flex-col gap-2.5 pt-1 mt-auto">
                    <a
                      href={waHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`inline-flex items-center justify-center gap-2 rounded-xl px-4 py-3 text-sm font-black text-white shadow-sm transition hover:opacity-95 ${
                        isOfferActive
                          ? "bg-[var(--gsm-red)]"
                          : "bg-[var(--gsm-blue)]"
                      }`}
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>
                        {isOfferActive
                          ? isAr
                            ? "احجز العرض فوراً عبر واتساب"
                            : "Claim Offer on WhatsApp"
                          : isAr
                            ? "استفسر أو احجز عبر واتساب"
                            : "Inquire on WhatsApp"}
                      </span>
                    </a>

                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleSelectCourseForAlert(course)}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-2.5 text-xs font-black text-amber-900 hover:bg-amber-100 transition cursor-pointer"
                      >
                        <BellRing className="h-3.5 w-3.5 text-amber-600" />
                        <span>{isAr ? "اقترح سعرك" : "Set Target Price"}</span>
                      </button>

                      <Link
                        href={`/courses/${course.slug}`}
                        className="inline-flex items-center justify-center gap-1.5 rounded-xl border border-gray-200 bg-gray-50 px-3 py-2.5 text-xs font-bold text-gray-700 hover:bg-gray-100 transition"
                      >
                        <ExternalLink className="h-3.5 w-3.5" />
                        <span>{isAr ? "تفاصيل الكورس" : "Details"}</span>
                      </Link>
                    </div>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* 4. EXPECTED PRICE ALERT FORM */}
      <section
        id="price-alert-form"
        ref={formSectionRef}
        className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 mt-16 scroll-mt-24"
      >
        <div className="overflow-hidden rounded-[2rem] border border-blue-200/70 bg-white shadow-xl">
          <div className="bg-gradient-to-r from-[var(--gsm-navy)] to-[var(--gsm-blue)] p-6 sm:p-8 text-white">
            <div className="inline-flex items-center gap-2 rounded-full bg-white/15 px-3.5 py-1 text-xs font-bold mb-3">
              <Sparkles className="h-4 w-4 text-amber-300" />
              <span>{isAr ? "خدمة السعر المتوقع من GSM مصر" : "GSM Expected Price Matcher"}</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-black">
              {isAr
                ? "سجّل بياناتك والسعر المتوقع الذي يناسبك"
                : "Register Your Name & Expected Course Budget"}
            </h2>
            <p className="mt-2 text-sm sm:text-base text-blue-100 max-w-2xl leading-relaxed">
              {isAr
                ? "اختر الكورس وحدد أقصى سعر تقدر تدفعه، وإذا نزل عرض لمدة ساعة أو يوم أو عدد محدود قريب من السعر اللي اخترته، هنتواصل معاك فوراً قبل انتهاء العرض."
                : "Pick your course and tell us the maximum price you can pay. Whenever a flash discount approaches your budget, we will contact you first!"}
            </p>
          </div>

          <div className="p-6 sm:p-8">
            {submitSuccess ? (
              <div className="rounded-3xl border border-emerald-200 bg-emerald-50/70 p-6 sm:p-8 text-center animate-fadeIn">
                <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-emerald-100 text-emerald-600">
                  <CheckCircle2 className="h-9 w-9" />
                </div>
                <h3 className="text-2xl font-black text-emerald-950">
                  {isAr ? "تم تسجيل طلبك بنجاح! 🎉" : "Your Request Is Registered! 🎉"}
                </h3>
                <p className="mt-2 text-sm sm:text-base text-emerald-800 max-w-xl mx-auto leading-relaxed">
                  {isAr
                    ? `تم تسجيل اهتمامك بكورس "${submitSuccess.courseTitle}" بسعر متوقع ${submitSuccess.expectedPrice.toLocaleString("en-US")} ج.م. بمجرد توفر عرض قريب من هذا السعر سنتواصل معك فوراً.`
                    : `Registered for "${submitSuccess.courseTitle}" with target price ${submitSuccess.expectedPrice} EGP.`}
                </p>

                {submitSuccess.matched && submitSuccess.offerPrice && (
                  <div className="mt-5 rounded-2xl border border-amber-300 bg-amber-50 p-4 text-amber-950 max-w-xl mx-auto">
                    <p className="text-sm font-black">
                      🔥 خبر سار! لدينا عرض فلاش مفعّل الآن بسعر{" "}
                      {submitSuccess.offerPrice.toLocaleString("en-US")} ج.م (قريب جداً أو مطابق لسعرك)!
                    </p>
                    <a
                      href={`https://wa.me/${siteConfig.whatsapp.number}?text=${encodeURIComponent(
                        `أهلاً، لقد سجلت في صفحة العروض على "${submitSuccess.courseTitle}" وظهر لي أن العرض الحالي (${submitSuccess.offerPrice} جنيه) مناسب لسعري، أريد الحجز الآن.`
                      )}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="mt-3 inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white shadow-sm hover:bg-emerald-700 transition"
                    >
                      <MessageCircle className="h-4 w-4" />
                      <span>احجز العرض الآن على واتساب</span>
                    </a>
                  </div>
                )}

                <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => setSubmitSuccess(null)}
                    className="rounded-xl border border-emerald-300 bg-white px-5 py-2.5 text-sm font-bold text-emerald-800 hover:bg-emerald-100 transition cursor-pointer"
                  >
                    {isAr ? "تسجيل طلب لكورس آخر" : "Register Another Course"}
                  </button>
                  <Link
                    href="/"
                    className="rounded-xl bg-[var(--gsm-navy)] px-5 py-2.5 text-sm font-bold text-white hover:opacity-90 transition"
                  >
                    {isAr ? "العودة للصفحة الرئيسية" : "Back to Home"}
                  </Link>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-6">
                {submitError && (
                  <div className="flex items-center gap-2 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm font-bold text-red-700">
                    <AlertCircle className="h-5 w-5 shrink-0" />
                    <span>{submitError}</span>
                  </div>
                )}

                {/* Course Picker */}
                <div>
                  <label className="block text-sm font-black text-[var(--gsm-navy)] mb-2">
                    {isAr ? "1. اختر الكورس المهتم به *" : "1. Select Course *"}
                  </label>
                  <select
                    value={selectedSlug}
                    onChange={(e) => handleCourseDropdownChange(e.target.value)}
                    className="w-full rounded-2xl border border-gray-300 bg-white p-4 text-sm sm:text-base font-bold text-gray-900 outline-none focus:border-[var(--gsm-blue)] focus:ring-2 focus:ring-blue-100"
                  >
                    {courses.map((c) => (
                      <option key={c.slug} value={c.slug}>
                        {pick(locale, c.title)} — (السعر الرسمي:{" "}
                        {c.priceNumber.toLocaleString("en-US")} ج.م)
                      </option>
                    ))}
                  </select>

                  {selectedCourse && (
                    <div className="mt-2.5 flex flex-wrap items-center gap-3 text-xs font-bold">
                      <span className="rounded-lg bg-slate-100 px-3 py-1.5 text-slate-700">
                        السعر الرسمي الحالي: {officialSelectedPrice.toLocaleString("en-US")} ج.م
                      </span>
                      {hasSelectedActiveOffer && activeOfferForSelected && (
                        <span className="rounded-lg bg-red-50 border border-red-200 px-3 py-1.5 text-red-700">
                          🔥 سعر العرض الحالي: {activeOfferForSelected.offerPrice.toLocaleString("en-US")} ج.م
                        </span>
                      )}
                    </div>
                  )}
                </div>

                {/* Expected Price Interactive Box */}
                <div className="rounded-3xl border border-blue-100 bg-blue-50/40 p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-3">
                    <label className="text-sm font-black text-[var(--gsm-navy)]">
                      {isAr
                        ? "2. ما هو السعر المتوقع أو أقصى سعر يمكنك دفعه؟ (بالجنيه المصري) *"
                        : "2. What is your expected / maximum budget (EGP)? *"}
                    </label>
                    <span className="text-xl font-black text-[var(--gsm-blue)]">
                      {Number(expectedPrice || 0).toLocaleString("en-US")} ج.م
                    </span>
                  </div>

                  {/* Quick Discount Percentage Buttons */}
                  <div className="flex flex-wrap gap-2 mb-4">
                    {[10, 20, 30, 40].map((pct) => {
                      const target = Math.max(
                        500,
                        Math.round((officialSelectedPrice * (1 - pct / 100)) / 50) * 50
                      );
                      const isSelected = expectedPrice === target;
                      return (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => setExpectedPrice(target)}
                          className={`rounded-xl px-3 py-1.5 text-xs font-bold transition cursor-pointer border ${
                            isSelected
                              ? "bg-[var(--gsm-blue)] text-white border-[var(--gsm-blue)] shadow-xs"
                              : "bg-white text-gray-700 border-gray-200 hover:border-[var(--gsm-blue)]"
                          }`}
                        >
                          خصم {pct}% ({target.toLocaleString("en-US")} ج.م)
                        </button>
                      );
                    })}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-12 gap-4 items-center">
                    <div className="sm:col-span-8">
                      <input
                        type="range"
                        min={minSliderPrice}
                        max={maxSliderPrice}
                        step={50}
                        value={Math.min(maxSliderPrice, Math.max(minSliderPrice, expectedPrice || minSliderPrice))}
                        onChange={(e) => setExpectedPrice(Number(e.target.value))}
                        className="w-full accent-[var(--gsm-blue)] cursor-pointer"
                      />
                      <div className="flex justify-between text-[11px] font-bold text-gray-400 mt-1">
                        <span>{minSliderPrice.toLocaleString("en-US")} ج.م</span>
                        <span>{maxSliderPrice.toLocaleString("en-US")} ج.م</span>
                      </div>
                    </div>

                    <div className="sm:col-span-4">
                      <div className="relative">
                        <input
                          type="number"
                          required
                          min={100}
                          max={officialSelectedPrice * 2}
                          value={expectedPrice || ""}
                          onChange={(e) => setExpectedPrice(Number(e.target.value))}
                          className="w-full rounded-xl border border-gray-300 bg-white p-3 text-base font-black text-[var(--gsm-navy)] outline-none focus:border-[var(--gsm-blue)]"
                          dir="ltr"
                        />
                        <span className="absolute end-3 top-1/2 -translate-y-1/2 text-xs font-bold text-gray-400">
                          EGP
                        </span>
                      </div>
                    </div>
                  </div>

                  {savingsAmount > 0 && (
                    <p className="mt-3 text-xs font-bold text-emerald-700">
                      ✅ بتسجيلك عند {expectedPrice.toLocaleString("en-US")} ج.م، سنبلغك إذا توفر عرض يوفر لك حوالي{" "}
                      {savingsAmount.toLocaleString("en-US")} ج.م عن السعر الرسمي.
                    </p>
                  )}
                </div>

                {/* Personal Info */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-black text-[var(--gsm-navy)] mb-1.5">
                      {isAr ? "3. الاسم الكامل *" : "3. Full Name *"}
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder={isAr ? "مثال: محمد أحمد علي" : "Your full name"}
                      className="w-full rounded-2xl border border-gray-300 p-3.5 text-sm sm:text-base outline-none focus:border-[var(--gsm-blue)] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-black text-[var(--gsm-navy)] mb-1.5">
                      {isAr ? "4. رقم الهاتف / الواتساب *" : "4. Phone / WhatsApp Number *"}
                    </label>
                    <input
                      type="tel"
                      required
                      dir="ltr"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="01012345678"
                      className="w-full rounded-2xl border border-gray-300 p-3.5 text-sm sm:text-base outline-none focus:border-[var(--gsm-blue)] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                </div>

                {/* Contact Method & Notes */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-black text-[var(--gsm-navy)] mb-1.5">
                      {isAr ? "كيف نبلغك عند نزول العرض؟" : "Preferred Alert Method"}
                    </label>
                    <div className="grid grid-cols-3 gap-2">
                      {[
                        { id: "whatsapp" as const, label: isAr ? "واتساب" : "WhatsApp", icon: MessageCircle },
                        { id: "call" as const, label: isAr ? "مكالمة" : "Call", icon: Phone },
                        { id: "both" as const, label: isAr ? "الاثنين" : "Both", icon: BellRing },
                      ].map((opt) => {
                        const Icon = opt.icon;
                        const active = preferredContact === opt.id;
                        return (
                          <button
                            key={opt.id}
                            type="button"
                            onClick={() => setPreferredContact(opt.id)}
                            className={`flex items-center justify-center gap-1.5 rounded-xl border py-2.5 px-2 text-xs font-bold transition cursor-pointer ${
                              active
                                ? "border-[var(--gsm-blue)] bg-blue-50 text-[var(--gsm-blue)]"
                                : "border-gray-200 bg-white text-gray-600 hover:bg-gray-50"
                            }`}
                          >
                            <Icon className="h-3.5 w-3.5" />
                            <span>{opt.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-black text-[var(--gsm-navy)] mb-1.5">
                      {isAr ? "ملاحظة اختيارية (أونلاين / بالفرع / الموعد المناسب)" : "Optional Notes"}
                    </label>
                    <input
                      type="text"
                      value={notes}
                      onChange={(e) => setNotes(e.target.value)}
                      placeholder={isAr ? "مثال: أفضّل الحضور أونلاين أو في المنصورة" : "Online / Branch / Timing"}
                      className="w-full rounded-2xl border border-gray-300 p-3 text-sm outline-none focus:border-[var(--gsm-blue)]"
                    />
                  </div>
                </div>

                {/* Submit Button */}
                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full rounded-2xl bg-gradient-to-r from-[var(--gsm-navy)] to-[var(--gsm-blue)] py-4 px-6 text-base font-black text-white shadow-lg transition hover:opacity-95 disabled:opacity-60 cursor-pointer flex items-center justify-center gap-2"
                  >
                    {submitting ? (
                      <span>{isAr ? "جارٍ تسجيل بياناتك..." : "Submitting..."}</span>
                    ) : (
                      <>
                        <BellRing className="h-5 w-5" />
                        <span>
                          {isAr
                            ? "سجّل طلبي وأبلغني عند نزول عرض مناسب"
                            : "Notify Me When a Matching Offer Drops"}
                        </span>
                      </>
                    )}
                  </button>
                  <p className="mt-3 flex items-center justify-center gap-1.5 text-xs text-gray-500">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>
                      {isAr
                        ? "بياناتك سرية تماماً وتُستخدم فقط لإرسال تنبيهات الخصومات التي تناسب ميزانيتك."
                        : "Your data is private and only used to alert you on matching discounts."}
                    </span>
                  </p>
                </div>
              </form>
            )}
          </div>
        </div>
      </section>
    </main>
  );
}
