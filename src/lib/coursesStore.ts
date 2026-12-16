import { unstable_cache } from "next/cache";
import { supabase } from "@/lib/supabase";

const STORAGE_BUCKET = "certificates";
const COURSES_OVERRIDE_PATH = "config/courses-overrides.json";

export interface StoredCourseRecord {
  id: string;
  slug: string;
  title: string;
  short_description?: string;
  long_description?: string;
  thumbnail?: string | null;
  price: number;
  old_price?: number | null;
  duration?: string;
  published?: boolean;
  featured_on_home?: boolean;
  created_at?: string;
}

interface CoursesOverrideData {
  /** Partial or full overrides keyed by course slug (and/or id) */
  overridesBySlug: Record<string, Partial<StoredCourseRecord>>;
  /** Newly added courses that could not be inserted into SQL due to RLS */
  customCourses: StoredCourseRecord[];
  /** Slugs of courses deleted via admin when SQL delete is blocked by RLS */
  deletedSlugs: string[];
  updatedAt: string;
}

const emptyOverrideData: CoursesOverrideData = {
  overridesBySlug: {},
  customCourses: [],
  deletedSlugs: [],
  updatedAt: new Date(0).toISOString(),
};

async function readOverrides(bypassCache = true): Promise<CoursesOverrideData> {
  try {
    const { data: urlData } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(COURSES_OVERRIDE_PATH);

    if (urlData?.publicUrl) {
      const res = await fetch(
        bypassCache ? `${urlData.publicUrl}?v=${Date.now()}` : urlData.publicUrl,
        bypassCache ? { cache: "no-store" } : undefined
      );
      if (res.ok) {
        const parsed = (await res.json()) as Partial<CoursesOverrideData>;
        return {
          overridesBySlug: parsed.overridesBySlug || {},
          customCourses: Array.isArray(parsed.customCourses) ? parsed.customCourses : [],
          deletedSlugs: Array.isArray(parsed.deletedSlugs) ? parsed.deletedSlugs : [],
          updatedAt: parsed.updatedAt || new Date().toISOString(),
        };
      }
    }

    const { data, error } = await supabase.storage
      .from(STORAGE_BUCKET)
      .download(COURSES_OVERRIDE_PATH);

    if (!error && data) {
      const parsed = JSON.parse(await data.text()) as Partial<CoursesOverrideData>;
      return {
        overridesBySlug: parsed.overridesBySlug || {},
        customCourses: Array.isArray(parsed.customCourses) ? parsed.customCourses : [],
        deletedSlugs: Array.isArray(parsed.deletedSlugs) ? parsed.deletedSlugs : [],
        updatedAt: parsed.updatedAt || new Date().toISOString(),
      };
    }
  } catch {
    // Fallback to empty
  }

  return {
    overridesBySlug: {},
    customCourses: [],
    deletedSlugs: [],
    updatedAt: emptyOverrideData.updatedAt,
  };
}

async function writeOverrides(data: CoursesOverrideData): Promise<{ ok: boolean; error?: string }> {
  try {
    const payload: CoursesOverrideData = {
      ...data,
      updatedAt: new Date().toISOString(),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" });
    const { error } = await supabase.storage.from(STORAGE_BUCKET).upload(COURSES_OVERRIDE_PATH, blob, {
      upsert: true,
      contentType: "application/json",
      cacheControl: "0",
    });

    if (error) {
      return { ok: false, error: error.message };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Failed to write course overrides" };
  }
}

/**
 * Fetches all courses from Supabase SQL table and merges any cloud overrides,
 * custom courses, and soft-deletes cleanly.
 */
export async function getMergedCoursesRaw(
  onlyPublished = false,
  bypassCache = true
): Promise<StoredCourseRecord[]> {
  const [dbRes, overrides] = await Promise.all([
    supabase.from("courses").select("*").order("created_at", { ascending: true }),
    readOverrides(bypassCache),
  ]);

  const dbRows: StoredCourseRecord[] = Array.isArray(dbRes.data)
    ? (dbRes.data as StoredCourseRecord[])
    : [];

  const deletedSet = new Set(overrides.deletedSlugs || []);
  const bySlug = new Map<string, StoredCourseRecord>();

  for (const row of dbRows) {
    const slug = row.slug || row.id;
    if (deletedSet.has(slug)) continue;
    const patch = overrides.overridesBySlug[slug] || overrides.overridesBySlug[row.id] || {};
    bySlug.set(slug, {
      ...row,
      ...patch,
      price: Number(patch.price !== undefined ? patch.price : row.price) || 0,
      old_price:
        patch.old_price !== undefined
          ? patch.old_price
          : row.old_price !== undefined
            ? row.old_price
            : null,
    });
  }

  for (const custom of overrides.customCourses || []) {
    const slug = custom.slug || custom.id;
    if (deletedSet.has(slug)) continue;
    const existing = bySlug.get(slug);
    const patch = overrides.overridesBySlug[slug] || {};
    bySlug.set(slug, {
      ...(existing || {}),
      ...custom,
      ...patch,
    });
  }

  let result = Array.from(bySlug.values());
  if (onlyPublished) {
    result = result.filter((c) => c.published !== false);
  }
  return result;
}

export const getMergedCoursesCached = unstable_cache(
  async (onlyPublished = true) => getMergedCoursesRaw(onlyPublished, false),
  ["merged-courses-public"],
  { tags: ["courses"], revalidate: 300 }
);

export async function saveCourseUpdateFallback(
  targetSlugOrId: string,
  patch: Partial<StoredCourseRecord>
): Promise<{ ok: boolean; course?: StoredCourseRecord; error?: string }> {
  const [overrides, currentList] = await Promise.all([
    readOverrides(),
    getMergedCoursesRaw(false),
  ]);

  const existing = currentList.find(
    (c) => c.id === targetSlugOrId || c.slug === targetSlugOrId
  );

  const keySlug = existing?.slug || patch.slug || targetSlugOrId;

  // If custom course exists, update it directly as well
  const customIdx = overrides.customCourses.findIndex(
    (c) => c.id === targetSlugOrId || c.slug === keySlug
  );
  if (customIdx >= 0) {
    overrides.customCourses[customIdx] = {
      ...overrides.customCourses[customIdx],
      ...patch,
    };
  }

  overrides.overridesBySlug[keySlug] = {
    ...(overrides.overridesBySlug[keySlug] || {}),
    ...patch,
  };

  const saved = await writeOverrides(overrides);
  if (!saved.ok) {
    return { ok: false, error: saved.error };
  }

  const mergedCourse: StoredCourseRecord = {
    ...(existing || {
      id: keySlug,
      slug: keySlug,
      title: patch.title || keySlug,
      price: Number(patch.price) || 0,
      published: true,
    }),
    ...patch,
  };

  return { ok: true, course: mergedCourse };
}

export async function saveNewCourseFallback(
  course: Omit<StoredCourseRecord, "id" | "created_at">
): Promise<{ ok: boolean; course?: StoredCourseRecord; error?: string }> {
  const overrides = await readOverrides();
  const existingIdx = overrides.customCourses.findIndex((c) => c.slug === course.slug);

  const record: StoredCourseRecord = {
    ...course,
    id:
      existingIdx >= 0
        ? overrides.customCourses[existingIdx].id
        : typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `course-${Date.now()}`,
    created_at:
      existingIdx >= 0
        ? overrides.customCourses[existingIdx].created_at
        : new Date().toISOString(),
  };

  if (existingIdx >= 0) {
    overrides.customCourses[existingIdx] = record;
  } else {
    overrides.customCourses.push(record);
  }

  overrides.deletedSlugs = overrides.deletedSlugs.filter((s) => s !== record.slug);

  const saved = await writeOverrides(overrides);
  if (!saved.ok) {
    return { ok: false, error: saved.error };
  }

  return { ok: true, course: record };
}

export async function deleteCourseFallback(
  targetSlugOrId: string
): Promise<{ ok: boolean; error?: string }> {
  const [overrides, currentList] = await Promise.all([
    readOverrides(),
    getMergedCoursesRaw(false),
  ]);

  const target = currentList.find((c) => c.id === targetSlugOrId || c.slug === targetSlugOrId);
  const slug = target?.slug || targetSlugOrId;

  overrides.customCourses = overrides.customCourses.filter(
    (c) => c.id !== targetSlugOrId && c.slug !== slug
  );
  delete overrides.overridesBySlug[slug];
  if (!overrides.deletedSlugs.includes(slug)) {
    overrides.deletedSlugs.push(slug);
  }

  return writeOverrides(overrides);
}
