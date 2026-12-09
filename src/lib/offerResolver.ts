import type { Course } from "@/data/courses";
import type { CourseOfferItem, OffersSettings } from "@/lib/offersStore";

export interface ResolvedCourseOffer {
  hasDiscountOffer: boolean;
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
 * Zero random or hardcoded numbers.
 */
export function resolveCourseOffer(
  course: Course,
  settings?: OffersSettings | null
): ResolvedCourseOffer {
  const courseOffer: CourseOfferItem | undefined = settings?.courseOffers?.find(
    (c) => c.courseSlug === course.slug
  );

  // Student seats badge only displays when explicitly enabled and given a positive count by the admin
  const seatsRemaining =
    courseOffer?.showSeatsBadge &&
    courseOffer.seatsRemaining &&
    courseOffer.seatsRemaining > 0
      ? Number(courseOffer.seatsRemaining)
      : null;

  // Discount offer only displays when master switch is ON and course offer is enabled
  const isOfferEnabled =
    Boolean(settings?.hasActiveOffers) &&
    Boolean(courseOffer?.enabled) &&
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

  const timerAllowed =
    settings?.offerMode === "timed" || settings?.offerMode === "both";
  const rawEndsAt = courseOffer?.endsAt || settings?.endsAt || null;
  const endsAt = isOfferEnabled && timerAllowed && rawEndsAt ? rawEndsAt : null;

  return {
    hasDiscountOffer: isOfferEnabled,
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
