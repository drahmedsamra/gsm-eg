import type { Course } from "@/data/courses";
import type { CourseOfferItem, OffersSettings } from "@/lib/offersStore";

export interface ResolvedCourseOffer {
  hasDiscountOffer: boolean;
  isExpired: boolean;
  effectivePrice: number;
  crossedOutPrice: number | null;
  savings: number | null;
  discountPercent: number | null;
  badgeText: string | null;
  seatsRemaining: number | null;
  endsAt: string | null;
  note: string | null;
}

/**
 * Resolves the exact price, discount offer status, remaining student seats,
 * and countdown deadline for a course strictly from admin-controlled settings.
 * Automatically disables expired discounts once their deadline passes.
 */
export function resolveCourseOffer(
  course: Course,
  settings?: OffersSettings | null,
  nowMs?: number
): ResolvedCourseOffer {
  const effectiveNow = typeof nowMs === "number" ? nowMs : Date.now();

  const courseOffer: CourseOfferItem | undefined = settings?.courseOffers?.find(
    (c) => c.courseSlug === course.slug
  );

  // Check expiration (per-course deadline overrides global deadline if set)
  const courseEndsMs = courseOffer?.endsAt ? new Date(courseOffer.endsAt).getTime() : NaN;
  const globalEndsMs = settings?.endsAt ? new Date(settings.endsAt).getTime() : NaN;
  const hasCourseExpiry = Boolean(courseOffer?.endsAt) && !Number.isNaN(courseEndsMs);
  const timerAllowed =
    settings?.offerMode === "timed" || settings?.offerMode === "both";
  const hasGlobalExpiry =
    timerAllowed && Boolean(settings?.endsAt) && !Number.isNaN(globalEndsMs);

  const isExpired =
    (hasCourseExpiry && courseEndsMs <= effectiveNow) ||
    (!hasCourseExpiry && hasGlobalExpiry && globalEndsMs <= effectiveNow);

  // Student seats badge hides automatically once the offer deadline has expired
  const seatsRemaining =
    !isExpired &&
    courseOffer?.showSeatsBadge &&
    courseOffer.seatsRemaining &&
    courseOffer.seatsRemaining > 0
      ? Number(courseOffer.seatsRemaining)
      : null;

  // Discount offer only displays when master switch is ON, course offer is enabled, and NOT expired
  const isOfferEnabled =
    Boolean(settings?.hasActiveOffers) &&
    Boolean(courseOffer?.enabled) &&
    !isExpired &&
    Number(courseOffer?.offerPrice) > 0 &&
    Number(courseOffer?.offerPrice) < course.priceNumber;

  const effectivePrice = isOfferEnabled
    ? Number(courseOffer!.offerPrice)
    : course.priceNumber;

  const crossedOutPrice = isOfferEnabled ? course.priceNumber : null;

  const savings =
    crossedOutPrice && crossedOutPrice > effectivePrice
      ? crossedOutPrice - effectivePrice
      : null;

  const discountPercent =
    crossedOutPrice && crossedOutPrice > effectivePrice
      ? Math.round(((crossedOutPrice - effectivePrice) / crossedOutPrice) * 100)
      : null;

  const rawEndsAt = courseOffer?.endsAt || (timerAllowed ? settings?.endsAt : null) || null;
  const endsAt = isOfferEnabled && rawEndsAt ? rawEndsAt : null;

  return {
    hasDiscountOffer: isOfferEnabled,
    isExpired: Boolean(courseOffer?.enabled && isExpired),
    effectivePrice,
    crossedOutPrice,
    savings,
    discountPercent,
    badgeText: isOfferEnabled ? courseOffer?.badgeText?.trim() || "🔥 خصم خاص" : null,
    seatsRemaining,
    endsAt,
    note: isOfferEnabled && courseOffer?.note?.trim() ? courseOffer.note.trim() : null,
  };
}

/**
 * Returns true only if global offers are enabled AND at least one offer is still active (not expired).
 */
export function hasLiveOffers(
  courses: Course[],
  settings?: OffersSettings | null,
  nowMs?: number
): boolean {
  if (!settings?.hasActiveOffers) return false;
  const effectiveNow = typeof nowMs === "number" ? nowMs : Date.now();

  const anyCourseLive = courses.some(
    (c) => resolveCourseOffer(c, settings, effectiveNow).hasDiscountOffer
  );
  if (anyCourseLive) return true;

  // If no per-course offer is enabled at all, allow banner only if global timed offer hasn't expired
  const anyConfiguredCourse = (settings.courseOffers || []).some((c) => c.enabled);
  if (anyConfiguredCourse) {
    // All configured course offers have expired
    return false;
  }

  if (
    (settings.offerMode === "timed" || settings.offerMode === "both") &&
    settings.endsAt
  ) {
    const t = new Date(settings.endsAt).getTime();
    if (!Number.isNaN(t) && t <= effectiveNow) return false;
  }

  return true;
}

/**
 * Strips expired or disabled discount offer prices/deadlines before sending settings
 * to public pages or RSC payloads so obsolete offer numbers never appear in HTML source.
 */
export function sanitizeOffersForPublic(
  settings: OffersSettings,
  courses?: Course[],
  nowMs?: number
): OffersSettings {
  const effectiveNow = typeof nowMs === "number" ? nowMs : Date.now();
  const timerAllowed =
    settings.offerMode === "timed" || settings.offerMode === "both";
  const globalEndsMs = settings.endsAt ? new Date(settings.endsAt).getTime() : NaN;
  const isGlobalExpired =
    timerAllowed &&
    Boolean(settings.endsAt) &&
    !Number.isNaN(globalEndsMs) &&
    globalEndsMs <= effectiveNow;

  const cleanCourseOffers: CourseOfferItem[] = [];

  for (const item of settings.courseOffers || []) {
    const course = courses?.find((c) => c.slug === item.courseSlug);
    const courseEndsMs = item.endsAt ? new Date(item.endsAt).getTime() : NaN;
    const hasCourseExpiry = Boolean(item.endsAt) && !Number.isNaN(courseEndsMs);
    const itemExpired =
      (hasCourseExpiry && courseEndsMs <= effectiveNow) ||
      (!hasCourseExpiry && isGlobalExpired);

    const hasValidDiscount =
      Boolean(settings.hasActiveOffers) &&
      Boolean(item.enabled) &&
      !itemExpired &&
      Number(item.offerPrice) > 0 &&
      (!course || Number(item.offerPrice) < course.priceNumber);

    const hasSeatsBadge =
      !itemExpired &&
      Boolean(item.showSeatsBadge) &&
      Number(item.seatsRemaining) > 0;

    if (!hasValidDiscount && !hasSeatsBadge) {
      continue;
    }

    if (hasValidDiscount) {
      cleanCourseOffers.push(item);
    } else {
      cleanCourseOffers.push({
        courseSlug: item.courseSlug,
        enabled: false,
        offerPrice: 0,
        showSeatsBadge: item.showSeatsBadge,
        seatsRemaining: item.seatsRemaining,
        endsAt: null,
      });
    }
  }

  return {
    ...settings,
    endsAt: isGlobalExpired ? null : settings.endsAt,
    courseOffers: cleanCourseOffers,
  };
}
