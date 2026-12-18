import { faqItems } from "@/data/faq";
import { selectHomeCourses, staticCourses, type Course } from "@/data/courses";
import type { OffersSettings } from "@/lib/offersStore";
import { resolveCourseOffer } from "@/lib/offerResolver";

type HomeSchemaProps = {
  courses?: Course[];
  offersSettings?: OffersSettings | null;
};

export default function HomeSchema({
  courses = staticCourses,
  offersSettings,
}: HomeSchemaProps) {
  const displayCourses = courses.length > 0 ? courses : staticCourses;
  const homeCourses = selectHomeCourses(displayCourses);

  const dynamicCourseSchemas = homeCourses.map((course, idx) => {
    const titleAr = typeof course.title === "string" ? course.title : course.title.ar;
    const descAr =
      typeof course.description === "string" ? course.description : course.description.ar;
    const resolved = resolveCourseOffer(course, offersSettings);

    return {
      "@type": "Course",
      "@id": `https://gsm-eg.com/courses/${course.slug}#course`,
      name: titleAr,
      description: descAr,
      provider: {
        "@id": "https://gsm-eg.com/#organization",
      },
      courseCode: `GSM-${String(idx + 1).padStart(3, "0")}`,
      url: `https://gsm-eg.com/courses/${course.slug}`,
      inLanguage: "ar",
      educationalCredentialAwarded:
        "شهادة معتمدة من أكاديمية جي اس ام مصر الدولية",
      hasCourseInstance: [
        {
          "@type": "CourseInstance",
          courseMode: "blended",
          description: "تدريب عملي داخل المعامل المجهزة أو بنظام الأونلاين المباشر",
        },
      ],
      offers: {
        "@type": "Offer",
        category: "Paid",
        price: String(resolved.effectivePrice || course.priceNumber),
        priceCurrency: "EGP",
        availability: "https://schema.org/InStock",
        url: `https://gsm-eg.com/courses/${course.slug}`,
        ...(resolved.endsAt ? { priceValidUntil: resolved.endsAt.split("T")[0] } : {}),
      },
    };
  });

  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": ["EducationalOrganization", "LocalBusiness"],
        "@id": "https://gsm-eg.com/#organization",
        name: "أكاديمية جي اس ام مصر الدولية",
        alternateName: [
          "GSM Egypt Academy",
          "أكاديمية GSM مصر",
          "جي اس ام مصر لهندسة الإلكترونيات والصيانة والبرمجة",
        ],
        url: "https://gsm-eg.com",
        logo: {
          "@type": "ImageObject",
          url: "https://gsm-eg.com/gsmlogo.webp",
          caption: "شعار أكاديمية جي اس ام مصر",
        },
        image: "https://gsm-eg.com/gsm-meta.webp",
        description:
          "أكاديمية جي اس ام مصر الدولية رائدة في تدريب صيانة الموبايل هاردوير وسوفت وير، هندسة الإلكترونيات، وبرمجة وروبوتات الأطفال (برنامج المخترع الصغير) مع تدريب عملي 100% وشهادات معتمدة.",
        telephone: "+201011822931",
        email: "info@gsm-eg.com",
        priceRange: "$$",
        currenciesAccepted: "EGP",
        paymentAccepted: "Cash, Credit Card, Vodafone Cash, Bank Transfer",
        founder: {
          "@type": "Person",
          name: "أحمد سمرة",
          alternateName: "Ahmed Samra",
          jobTitle: "مؤسس أكاديمية جي اس ام مصر",
        },
        areaServed: [
          { "@type": "Country", name: "Egypt" },
          { "@type": "City", name: "القاهرة" },
          { "@type": "City", name: "الجيزة" },
          { "@type": "City", name: "المنصورة" },
          { "@type": "City", name: "مدينة نصر" },
          { "@type": "City", name: "الدقي" },
          { "@type": "City", name: "أكتوبر" },
        ],
        address: {
          "@type": "PostalAddress",
          addressLocality: "القاهرة",
          addressRegion: "القاهرة",
          addressCountry: "EG",
        },
        contactPoint: [
          {
            "@type": "ContactPoint",
            telephone: "+201011822931",
            contactType: "customer service",
            areaServed: "EG",
            availableLanguage: ["Arabic", "English"],
          },
          {
            "@type": "ContactPoint",
            telephone: "+201155999333",
            contactType: "sales",
            areaServed: "EG",
            availableLanguage: ["Arabic", "English"],
          },
        ],
        sameAs: [
          "https://www.facebook.com/gsmacademy/",
          "https://www.youtube.com/@gsmacademy3495",
          "https://instagram.com/gsmacademy",
        ],
      },

      {
        "@type": "WebSite",
        "@id": "https://gsm-eg.com/#website",
        url: "https://gsm-eg.com",
        name: "جي اس ام مصر | كورسات صيانة الموبايل والإلكترونيات وبرمجة الأطفال",
        alternateName: "GSM Egypt Academy",
        description:
          "الموقع الرسمي لأكاديمية GSM مصر — كورسات صيانة الموبايل، هندسة الإلكترونيات، وبرمجة الأطفال.",
        inLanguage: "ar-EG",
        publisher: {
          "@id": "https://gsm-eg.com/#organization",
        },
      },

      {
        "@type": "WebPage",
        "@id": "https://gsm-eg.com/#homepage",
        url: "https://gsm-eg.com",
        name: "جي اس ام مصر | كورسات صيانة الموبايل، هندسة الإلكترونيات، وبرمجة الأطفال",
        description:
          "تعلم صيانة الموبايل والإلكترونيات وبرمجة الأطفال والروبوتات وبرنامج المخترع الصغير مع أكاديمية GSM الدولية.",
        isPartOf: {
          "@id": "https://gsm-eg.com/#website",
        },
        about: {
          "@id": "https://gsm-eg.com/#organization",
        },
        primaryImageOfPage: {
          "@type": "ImageObject",
          url: "https://gsm-eg.com/gsm-meta.webp",
        },
      },

      ...dynamicCourseSchemas,

      // ItemList for Homepage Courses
      {
        "@type": "ItemList",
        name: "أفضل الدورات التدريبية في أكاديمية جي اس ام مصر",
        itemListOrder: "https://schema.org/ItemListOrderAscending",
        numberOfItems: homeCourses.length,
        itemListElement: homeCourses.map((course, index) => ({
          "@type": "ListItem",
          position: index + 1,
          name: typeof course.title === "string" ? course.title : course.title.ar,
          url: `https://gsm-eg.com/courses/${course.slug}`,
        })),
      },

      // FAQPage Schema for Google Rich Snippets
      {
        "@type": "FAQPage",
        "@id": "https://gsm-eg.com/#faq",
        mainEntity: faqItems.map((item) => ({
          "@type": "Question",
          name: typeof item.question === "string" ? item.question : item.question.ar,
          acceptedAnswer: {
            "@type": "Answer",
            text: typeof item.answer === "string" ? item.answer : item.answer.ar,
          },
        })),
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(schema),
      }}
    />
  );
}
