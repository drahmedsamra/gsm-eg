import { unstable_cache } from "next/cache";
import { supabase } from "@/lib/supabase";

const STORAGE_BUCKET = "certificates";
const SETTINGS_PATH = "config/offers-settings.json";
const LEADS_PATH = "config/offer-leads.json";

export interface CourseOfferItem {
  courseSlug: string;
  enabled: boolean;
  offerPrice: number;
  badgeText?: string;
  showSeatsBadge?: boolean;
  seatsRemaining?: number | null;
  seatsTotal?: number | null;
  endsAt?: string | null;
  note?: string;
}

export interface OffersSettings {
  hasActiveOffers: boolean;
  showAnnouncementBar: boolean;
  announcementText?: string;
  showGlobalSeatsBar?: boolean;
  allowAlertSignup?: boolean;
  headline: string;
  subheadline: string;
  flashExplanation: string;
  offerMode: "timed" | "limited_seats" | "both";
  endsAt: string | null;
  globalSeatsTotal: number;
  globalSeatsRemaining: number;
  bannerWebp: string | null;
  courseOffers: CourseOfferItem[];
  updatedAt: string;
}

export interface OfferPriceLead {
  id: string;
  full_name: string;
  phone: string;
  course_slug: string;
  course_title: string;
  official_price: number;
  expected_price?: number;
  preferred_contact: "whatsapp" | "call" | "both";
  notes?: string;
  status: "new" | "contacted" | "converted";
  created_at: string;
}

export const defaultOffersSettings: OffersSettings = {
  hasActiveOffers: false,
  showAnnouncementBar: false,
  announcementText: "",
  showGlobalSeatsBar: false,
  allowAlertSignup: true,
  headline: "عروض وخصومات أكاديمية جي إس إم مصر",
  subheadline:
    "تابع أحدث أسعار الكورسات والعروض المؤقتة، وسجّل بياناتك ليصلك تنبيه فوري عند إطلاق خصم كبير.",
  flashExplanation:
    "تطلق الأكاديمية من وقت لآخر عروضاً وخصومات كبيرة لفترات قصيرة جداً (ساعة واحدة، يوم واحد، أو عند إتاحة عدد محدود من المقاعد)، ويتم إرسال إشعار فوري للمسجلين في قائمة تنبيهات العروض.",
  offerMode: "both",
  endsAt: null,
  globalSeatsTotal: 10,
  globalSeatsRemaining: 4,
  bannerWebp: null,
  courseOffers: [],
  updatedAt: new Date(0).toISOString(),
};

async function readJsonFromStorage<T>(
  path: string,
  fallback: T,
  bypassCache = true
): Promise<T> {
  try {
    // Prefer direct public URL with cache busting when uncached, or .download() when cached
    if (bypassCache) {
      const { data: urlData } = supabase.storage.from(STORAGE_BUCKET).getPublicUrl(path);
      if (urlData?.publicUrl) {
        const res = await fetch(`${urlData.publicUrl}?v=${Date.now()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          return (await res.json()) as T;
        }
      }
    }

    const { data, error } = await supabase.storage.from(STORAGE_BUCKET).download(path);
    if (error || !data) {
      return fallback;
    }
    const text = await data.text();
    return JSON.parse(text) as T;
  } catch {
    return fallback;
  }
}

async function writeJsonToStorage<T>(path: string, payload: T): Promise<{ ok: boolean; error?: string }> {
  try {
    const jsonString = JSON.stringify(payload, null, 2);
    const blob = new Blob([jsonString], { type: "application/json" });

    const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(path, blob, {
      upsert: true,
      contentType: "application/json",
      cacheControl: "0",
    });

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Storage write failed" };
  }
}

export async function getOffersSettings(bypassCache = true): Promise<OffersSettings> {
  const stored = await readJsonFromStorage<Partial<OffersSettings>>(
    SETTINGS_PATH,
    {},
    bypassCache
  );
  return {
    ...defaultOffersSettings,
    ...stored,
    courseOffers: Array.isArray(stored.courseOffers) ? stored.courseOffers : [],
  };
}

export const getOffersSettingsCached = unstable_cache(
  async () => getOffersSettings(false),
  ["offers-settings-public"],
  { tags: ["offers"], revalidate: 300 }
);

export async function saveOffersSettings(
  next: Partial<OffersSettings>
): Promise<{ ok: boolean; settings?: OffersSettings; error?: string }> {
  const current = await getOffersSettings();
  const merged: OffersSettings = {
    ...current,
    ...next,
    courseOffers: Array.isArray(next.courseOffers) ? next.courseOffers : current.courseOffers,
    updatedAt: new Date().toISOString(),
  };

  const result = await writeJsonToStorage(SETTINGS_PATH, merged);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  return { ok: true, settings: merged };
}

export async function getOfferPriceLeads(): Promise<OfferPriceLead[]> {
  const leads = await readJsonFromStorage<OfferPriceLead[]>(LEADS_PATH, []);
  return Array.isArray(leads) ? leads : [];
}

export async function addOfferPriceLead(
  lead: Omit<OfferPriceLead, "id" | "status" | "created_at">
): Promise<{ ok: boolean; lead?: OfferPriceLead; error?: string }> {
  const existing = await getOfferPriceLeads();
  const newLead: OfferPriceLead = {
    ...lead,
    id:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    status: "new",
    created_at: new Date().toISOString(),
  };

  const updated = [newLead, ...existing].slice(0, 500);
  const result = await writeJsonToStorage(LEADS_PATH, updated);
  if (!result.ok) {
    return { ok: false, error: result.error };
  }
  return { ok: true, lead: newLead };
}

export async function updateOfferPriceLeadStatus(
  id: string,
  status: OfferPriceLead["status"]
): Promise<{ ok: boolean; error?: string }> {
  const existing = await getOfferPriceLeads();
  const updated = existing.map((item) => (item.id === id ? { ...item, status } : item));
  return writeJsonToStorage(LEADS_PATH, updated);
}

export async function deleteOfferPriceLead(id: string): Promise<{ ok: boolean; error?: string }> {
  const existing = await getOfferPriceLeads();
  const updated = existing.filter((item) => item.id !== id);
  return writeJsonToStorage(LEADS_PATH, updated);
}
