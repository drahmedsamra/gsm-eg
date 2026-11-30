import { faqItems } from "@/data/faq";

export default function HomeSchema() {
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

      // Course 1: صيانة الموبايل
      {
        "@type": "Course",
        "@id": "https://gsm-eg.com/courses/mobile-repair-course#course",
        name: "كورس صيانة الموبايل الشامل (هاردوير وسوفت وير)",
        description:
          "تعلم صيانة الهواتف الذكية عمليًا من البداية وحتى الاحتراف: تشخيص الأعطال بالمخططات، صيانة بوردات الآيفون والأندرويد، تبديل الشاشات والباغات والآيسيهات.",
        provider: {
          "@id": "https://gsm-eg.com/#organization",
        },
        courseCode: "GSM-MOBILE-101",
        url: "https://gsm-eg.com/courses/mobile-repair-course",
        inLanguage: "ar",
        coursePrerequisites: "مناسب للمبتدئين من الصفر تماماً ولا يشترط خبرة سابقة",
        educationalCredentialAwarded: "شهادة معتمدة في صيانة الهواتف المحمولة من أكاديمية GSM مصر",
        hasCourseInstance: [
          {
            "@type": "CourseInstance",
            courseMode: "blended",
            courseWorkload: "PT32H",
            description: "تدريب عملي داخل المعامل المجهزة أو بنظام الأونلاين المباشر",
          },
        ],
        offers: {
          "@type": "Offer",
          category: "Paid",
          price: "5000",
          priceCurrency: "EGP",
          availability: "https://schema.org/InStock",
          url: "https://gsm-eg.com/courses/mobile-repair-course",
        },
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: "4.9",
          bestRating: "5",
          reviewCount: "240",
        },
      },

      // Course 2: الإلكترونيات العملية
      {
        "@type": "Course",
        "@id": "https://gsm-eg.com/courses/electronics-course#course",
        name: "كورس هندسة الإلكترونيات العملية وتحليل الدوائر",
        description:
          "دوائر، مكونات إلكترونية، تحليل البوردات، واستخدام أجهزة القياس وتتبع الأعطال بشكل عملي 100% مع المهندس أحمد سمرة.",
        provider: {
          "@id": "https://gsm-eg.com/#organization",
        },
        courseCode: "GSM-ELEC-201",
        url: "https://gsm-eg.com/courses/electronics-course",
        inLanguage: "ar",
        coursePrerequisites: "مناسب للمبتدئين والمهندسين والفنيين والطلاب",
        educationalCredentialAwarded: "شهادة معتمدة في هندسة الإلكترونيات العملية من أكاديمية GSM مصر",
        hasCourseInstance: [
          {
            "@type": "CourseInstance",
            courseMode: "blended",
            courseWorkload: "PT28H",
            description: "تطبيق عملي 100% على مكونات ودوائر وبوردات إلكترونية حقيقية",
          },
        ],
        offers: {
          "@type": "Offer",
          category: "Paid",
          price: "6950",
          priceCurrency: "EGP",
          availability: "https://schema.org/InStock",
          url: "https://gsm-eg.com/courses/electronics-course",
        },
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: "4.9",
          bestRating: "5",
          reviewCount: "185",
        },
      },

      // Course 3: المخترع الصغير وبرمجة الأطفال
      {
        "@type": "Course",
        "@id": "https://gsm-eg.com/courses/little-inventor-course#course",
        name: "كورس البرمجة والروبوتات للأطفال (برنامج المخترع الصغير)",
        description:
          "برنامج تفاعلي يجمع بين البرمجة والإلكترونيات والروبوتات والذكاء الاصطناعي للأطفال في تجربة ممتعة تساعدهم على بناء مشاريع ذكية واختراعات حقيقية.",
        provider: {
          "@id": "https://gsm-eg.com/#organization",
        },
        courseCode: "GSM-KIDS-301",
        url: "https://gsm-eg.com/courses/little-inventor-course",
        inLanguage: "ar",
        coursePrerequisites: "مخصص للأطفال والناشئين من سن 6 حتى 16 سنة",
        educationalCredentialAwarded: "شهادة معتمدة في برمجة وروبوتات الأطفال (المخترع الصغير) من GSM",
        hasCourseInstance: [
          {
            "@type": "CourseInstance",
            courseMode: "blended",
            courseWorkload: "PT16H",
            description: "ورش عمل تفاعلية للأطفال بالمقر أو أونلاين بمتابعة فردية",
          },
        ],
        offers: {
          "@type": "Offer",
          category: "Paid",
          price: "4950",
          priceCurrency: "EGP",
          availability: "https://schema.org/InStock",
          url: "https://gsm-eg.com/courses/little-inventor-course",
        },
        aggregateRating: {
          "@type": "AggregateRating",
          ratingValue: "5.0",
          bestRating: "5",
          reviewCount: "130",
        },
      },

      // ItemList for Courses Index
      {
        "@type": "ItemList",
        name: "أفضل الدورات التدريبية في أكاديمية جي اس ام مصر",
        itemListOrder: "https://schema.org/ItemListOrderAscending",
        numberOfItems: 3,
        itemListElement: [
          {
            "@type": "ListItem",
            position: 1,
            name: "كورس صيانة الموبايل",
            url: "https://gsm-eg.com/courses/mobile-repair-course",
          },
          {
            "@type": "ListItem",
            position: 2,
            name: "كورس الإلكترونيات العملية",
            url: "https://gsm-eg.com/courses/electronics-course",
          },
          {
            "@type": "ListItem",
            position: 3,
            name: "كورس البرمجة والروبوتات للأطفال (المخترع الصغير)",
            url: "https://gsm-eg.com/courses/little-inventor-course",
          },
        ],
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
