/**
 * GSM Egypt Academy unified media library.
 * Local WebP photography + course/gallery/avatar mappings.
 */
export const defaultImages = {
  courses: {
    mobile: "/assets/images/courses-images/mobile.webp",
    electronics: "/assets/images/courses-images/electronics.webp",
    kids: "/assets/images/courses-images/kids.webp",
    robotics: "/assets/images/courses-images/robot.webp",
    ai: "/assets/images/mobile-repair/mobile-course-cover.webp",
    programming: "/assets/images/kids-inventor/kids-inventor-course-cover.webp",
  },

  gallery: {
    "graduation-1": "/assets/images/gallery/graduation1.webp",
    "graduation-2": "/assets/images/gallery/graduation2.webp",
    "graduation-3": "/assets/images/gallery/graduation3.webp",
    "graduation-4": "/assets/images/gallery/graduation4.webp",
    "graduation-5": "/assets/images/gallery/graduation5.webp",
    "graduation-6": "/assets/images/gallery/graduation6.webp",
    "graduation-7": "/assets/images/gallery/graduation7.webp",
    "graduation-8": "/assets/images/gallery/graduation8.webp",
    "graduation-9": "/assets/images/gallery/graduation9.webp",
    "graduation-10": "/assets/images/gallery/graduation10.webp",
    "graduation-11": "/assets/images/gallery/graduation11.webp",
    "graduation-12": "/assets/images/gallery/graduation12.webp",
    "graduation-13": "/assets/images/gallery/graduation13.webp",
    "lab-1": "/assets/images/gallery/lab1.webp",
    "lab-2": "/assets/images/gallery/lab2.webp",







  },

  avatars: {
    ahmed: "/assets/images/avatar/ahmed.webp",
    yousef: "/assets/images/avatar/yousef.webp",
    mostafa: "/assets/images/avatar/mostafa.webp",
    nasr: "/assets/images/avatar/nasr.webp",
    mohsen: "/assets/images/avatar/mohsen.webp",
    karim: "/assets/images/avatar/karim.webp",
    magdy: "/assets/images/avatar/magdy.webp",
    saad: "/assets/images/avatar/saad.webp",
    osama: "/assets/images/avatar/osama.webp",
    mamdouh: "/assets/images/avatar/mamdouh.webp",
    sayed: "/assets/images/avatar/sayed.webp",
    islam: "/assets/images/avatar/islam.webp",
  },
} as const;

export type ImageCategory = keyof typeof defaultImages;

export function getDefaultImageSrc(
  category: ImageCategory,
  id: string,
): string |undefined {
  const group = defaultImages[category] as Record<string, string>;
  return group[id];
}

/** Monogram for fallback tiles — subtle, on-brand */
export const mediaFallbackGlyphs: Partial<Record<string, string>> = {
  programming: "dev",
  electronics: "hw",
  ai: "AI",
  robotics: "bot",
  mobile: "mob",
  kids: "edu",
};