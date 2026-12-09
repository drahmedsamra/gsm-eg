import { supabase } from "@/lib/supabase";
import { getOfferPriceLeads, deleteOfferPriceLead } from "@/lib/offersStore";

const STORAGE_BUCKET = "certificates";
const CONTACT_LEADS_PATH = "config/contact-leads.json";

export interface ContactLeadRecord {
  id: string;
  full_name: string;
  phone: string;
  course?: string;
  branch?: string;
  message?: string;
  source?: "contact_form" | "offers_alert" | "db";
  created_at: string;
}

async function readContactLeadsFile(): Promise<ContactLeadRecord[]> {
  try {
    const { data: urlData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(CONTACT_LEADS_PATH);

    if (urlData?.publicUrl) {
      const res = await fetch(`${urlData.publicUrl}?v=${Date.now()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const parsed = await res.json();
        return Array.isArray(parsed) ? (parsed as ContactLeadRecord[]) : [];
      }
    }

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(CONTACT_LEADS_PATH);

    if (!error && data) {
      const parsed = JSON.parse(await data.text());
      return Array.isArray(parsed) ? (parsed as ContactLeadRecord[]) : [];
    }
  } catch {
    // Fallback to empty
  }
  return [];
}

async function writeContactLeadsFile(
  leads: ContactLeadRecord[]
): Promise<{ ok: boolean; error?: string }> {
  try {
    const blob = new Blob([JSON.stringify(leads, null, 2)], {
      type: "application/json",
    });
    const { error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(CONTACT_LEADS_PATH, blob, {
        upsert: true,
        contentType: "application/json",
        cacheControl: "0",
      });
    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Failed to save contact lead",
    };
  }
}

export async function addContactLead(
  input: Omit<ContactLeadRecord, "id" | "created_at" | "source">
): Promise<{ ok: boolean; lead?: ContactLeadRecord; error?: string }> {
  const existing = await readContactLeadsFile();
  const record: ContactLeadRecord = {
    id:
      typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
        ? crypto.randomUUID()
        : `lead-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    full_name: input.full_name,
    phone: input.phone,
    course: input.course || undefined,
    branch: input.branch || undefined,
    message: input.message || undefined,
    source: "contact_form",
    created_at: new Date().toISOString(),
  };

  const updated = [record, ...existing].slice(0, 1000);
  const res = await writeContactLeadsFile(updated);
  if (!res.ok) {
    return { ok: false, error: res.error };
  }
  return { ok: true, lead: record };
}

export async function getAllMergedLeads(): Promise<ContactLeadRecord[]> {
  const [contactLeads, offerLeads, dbRes] = await Promise.all([
    readContactLeadsFile(),
    getOfferPriceLeads(),
    supabase.from("leads").select("*").order("created_at", { ascending: false }),
  ]);

  const merged: ContactLeadRecord[] = [...contactLeads];

  // Include offer alert leads as well so every form submission across the entire site shows up
  for (const ol of offerLeads) {
    merged.push({
      id: ol.id,
      full_name: ol.full_name,
      phone: ol.phone,
      course: ol.course_title,
      message: ol.notes
        ? `تنبيه عروض (${ol.preferred_contact === "whatsapp" ? "واتساب" : ol.preferred_contact === "call" ? "اتصال" : "واتساب/اتصال"}) — ${ol.notes}`
        : `تنبيه عروض (${ol.preferred_contact === "whatsapp" ? "واتساب" : ol.preferred_contact === "call" ? "اتصال" : "واتساب/اتصال"})`,
      source: "offers_alert",
      created_at: ol.created_at,
    });
  }

  // Include any legacy DB rows if present and not duplicated by id
  const seenIds = new Set(merged.map((m) => m.id));
  if (Array.isArray(dbRes.data)) {
    for (const row of dbRes.data as Array<{
      id: string;
      full_name: string;
      phone: string;
      created_at?: string;
    }>) {
      if (!seenIds.has(row.id)) {
        merged.push({
          id: row.id,
          full_name: row.full_name,
          phone: row.phone,
          source: "db",
          created_at: row.created_at || new Date(0).toISOString(),
        });
      }
    }
  }

  // Sort newest first
  merged.sort(
    (a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
  );

  return merged;
}

export async function deleteAnyLead(id: string): Promise<{ ok: boolean; error?: string }> {
  const existing = await readContactLeadsFile();
  const filtered = existing.filter((l) => l.id !== id);
  if (filtered.length !== existing.length) {
    const res = await writeContactLeadsFile(filtered);
    if (!res.ok) return res;
  }

  // Also remove from offer-leads & SQL leads if present
  await Promise.all([
    deleteOfferPriceLead(id),
    supabase.from("leads").delete().eq("id", id),
  ]);

  return { ok: true };
}
