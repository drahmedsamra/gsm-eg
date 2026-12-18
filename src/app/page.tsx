import HomeSchema from "@/components/HomeSchema";
import { ContactForm } from "@/components/ContactForm";
import { Courses } from "@/components/Courses";
import { FAQ } from "@/components/FAQ";
import { Footer } from "@/components/Footer";
import { Gallery } from "@/components/Gallery";
import { Hero } from "@/components/Hero";
import { Stats } from "@/components/Stats";
import { Testimonials } from "@/components/Testimonials";
import { VideoCarousel } from "@/components/VideoCarousel";
import { WhatsAppCTA } from "@/components/WhatsAppCTA";
import { WhyGSM } from "@/components/WhyGSM";
import { FloatingActions } from "@/components/FloatingActions";
import { getCourses } from "@/data/courses";
import { getOffersSettingsCached } from "@/lib/offersStore";
import { sanitizeOffersForPublic } from "@/lib/offerResolver";

export const revalidate = 300;

export default async function Home() {
  const [courses, offersSettings] = await Promise.all([
    getCourses(),
    getOffersSettingsCached(),
  ]);
  const publicOffers = sanitizeOffersForPublic(offersSettings, courses);

  return (
    <>
      <main>
        <Hero />
        <Courses
          initialCourses={courses}
          offersSettings={publicOffers}
        />
        <WhyGSM />
        <Stats />
        <Testimonials />
        <VideoCarousel />
        <Gallery />
        <FAQ />
        <ContactForm initialCourses={courses} />
        <WhatsAppCTA />
      </main>

      <Footer />
      <FloatingActions />
      <HomeSchema courses={courses} offersSettings={publicOffers} />
    </>
  );
}
