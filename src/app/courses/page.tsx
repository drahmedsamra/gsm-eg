import type { Metadata } from "next";
import { CoursesCatalogClient } from "@/components/CoursesCatalogClient";
import { getCourses } from "@/data/courses";
import { getOffersSettingsCached } from "@/lib/offersStore";
import { resolveCourseOffer, sanitizeOffersForPublic } from "@/lib/offerResolver";
import { Footer } from "@/components/Footer";
import { FloatingActions } from "@/components/FloatingActions";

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
  const publicOffers = sanitizeOffersForPublic(offersSettings, courses);

  const coursesSchema = {
    "@context": "https://schema.org",
    "@type": "ItemList",
    name: "كورسات أكاديمية جي اس ام مصر",
    description: "قائمة الدورات التدريبية المعتمدة في صيانة الموبايل والإلكترونيات والبرمجة للأطفال",
    itemListElement: courses.map((course, index) => {
      const resolved = resolveCourseOffer(course, publicOffers);
      const courseUrl = `https://gsm-eg.com/courses/${course.slug}`;
      return {
        "@type": "ListItem",
        position: index + 1,
        item: {
          "@type": "Course",
          name: typeof course.title === "string" ? course.title : course.title.ar,
          description:
            typeof course.description === "string"
              ? course.description
              : course.description.ar,
          url: courseUrl,
          provider: {
            "@type": "EducationalOrganization",
            name: "أكاديمية جي اس ام مصر الدولية",
            url: "https://gsm-eg.com",
          },
          offers: {
            "@type": "Offer",
            category: "Paid",
            price: String(resolved.effectivePrice || course.priceNumber),
            priceCurrency: "EGP",
            availability: "https://schema.org/InStock",
            url: courseUrl,
            ...(resolved.endsAt ? { priceValidUntil: resolved.endsAt.split("T")[0] } : {}),
          },
        },
      };
    }),
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(coursesSchema) }}
      />
      <CoursesCatalogClient courses={courses} offersSettings={publicOffers} />
      <Footer />
      <FloatingActions />
    </>
  );
}
