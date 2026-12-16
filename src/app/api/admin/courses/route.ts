import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import { supabase } from "@/lib/supabase";
import {
  getMergedCoursesRaw,
  saveCourseUpdateFallback,
  saveNewCourseFallback,
  deleteCourseFallback,
} from "@/lib/coursesStore";

export const dynamic = "force-dynamic";

function revalidateSiteCourses() {
  try {
    revalidateTag("courses", "max");
    revalidatePath("/");
    revalidatePath("/courses");
    revalidatePath("/courses/[slug]", "page");
    revalidatePath("/offers");
    revalidatePath("/sitemap.xml");
  } catch {
    // Ignore revalidate errors outside request context
  }
}

export async function GET() {
  try {
    const courses = await getMergedCoursesRaw(false);
    return NextResponse.json({ success: true, courses });
  } catch (err) {
    console.error("GET courses error:", err);
    return NextResponse.json({ success: false, error: "فشل جلب الكورسات" }, { status: 500 });
  }
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const {
      slug,
      title,
      short_description,
      long_description,
      price,
      duration,
      thumbnail,
      published,
      featured_on_home,
    } = body;

    if (!title || !slug) {
      return NextResponse.json(
        { success: false, error: "اسم الكورس ورابط الكورس (Slug) حقول إجبارية" },
        { status: 400 }
      );
    }

    const normalizedSlug = String(slug).trim().toLowerCase().replace(/\s+/g, "-");
    const wantFeatured = featured_on_home === true;

    if (wantFeatured) {
      const currentCourses = await getMergedCoursesRaw(false);
      const otherFeaturedCount = currentCourses.filter(
        (c) => c.featured_on_home === true && c.slug !== normalizedSlug
      ).length;
      if (otherFeaturedCount >= 3) {
        return NextResponse.json(
          {
            success: false,
            error: "الحد الأقصى 3 كورسات في الصفحة الرئيسية — قم بإلغاء تحديد كورس آخر أولاً",
          },
          { status: 400 }
        );
      }
    }

    const sqlPayload = {
      slug: normalizedSlug,
      title: String(title).trim(),
      short_description: short_description?.trim() || "",
      long_description: long_description?.trim() || "",
      price: Number(price) || 0,
      old_price: null,
      duration: duration?.trim() || "30 ساعة تدريبية",
      thumbnail: thumbnail?.trim() || null,
      published: published !== undefined ? Boolean(published) : true,
    };

    const overridePayload = {
      ...sqlPayload,
      ...(featured_on_home !== undefined ? { featured_on_home: Boolean(featured_on_home) } : {}),
    };

    const { data, error } = await supabase.from("courses").insert([sqlPayload]).select();

    if (!error && data && data.length > 0) {
      if (featured_on_home !== undefined) {
        await saveCourseUpdateFallback(data[0].slug || normalizedSlug, {
          featured_on_home: Boolean(featured_on_home),
        });
      }
      revalidateSiteCourses();
      return NextResponse.json({
        success: true,
        course: {
          ...data[0],
          ...(featured_on_home !== undefined
            ? { featured_on_home: Boolean(featured_on_home) }
            : {}),
        },
      });
    }

    // Fallback cleanly to Cloud Overrides Store when SQL RLS blocks INSERT
    const fallback = await saveNewCourseFallback(overridePayload);
    if (!fallback.ok) {
      return NextResponse.json(
        { success: false, error: fallback.error || error?.message || "فشل حفظ الكورس الجديد" },
        { status: 400 }
      );
    }

    revalidateSiteCourses();
    return NextResponse.json({ success: true, course: fallback.course });
  } catch (err) {
    console.error("POST course error:", err);
    return NextResponse.json({ success: false, error: "فشل حفظ الكورس الجديد" }, { status: 500 });
  }
}

export async function PUT(req: Request) {
  try {
    const body = await req.json();
    const {
      id,
      slug,
      title,
      short_description,
      long_description,
      price,
      duration,
      thumbnail,
      published,
      featured_on_home,
    } = body;

    if (!id && !slug) {
      return NextResponse.json({ success: false, error: "معرف الكورس غير محدد" }, { status: 400 });
    }

    if (featured_on_home === true) {
      const currentCourses = await getMergedCoursesRaw(false);
      const otherFeaturedCount = currentCourses.filter(
        (c) =>
          c.featured_on_home === true &&
          c.id !== id &&
          (!slug || c.slug !== slug)
      ).length;
      if (otherFeaturedCount >= 3) {
        return NextResponse.json(
          {
            success: false,
            error: "الحد الأقصى 3 كورسات في الصفحة الرئيسية — قم بإلغاء تحديد كورس آخر أولاً",
          },
          { status: 400 }
        );
      }
    }

    const sqlPayload: Record<string, unknown> = {};
    if (title !== undefined) sqlPayload.title = String(title).trim();
    if (short_description !== undefined) sqlPayload.short_description = String(short_description).trim();
    if (long_description !== undefined) sqlPayload.long_description = String(long_description).trim();
    if (price !== undefined) sqlPayload.price = Number(price);
    if (duration !== undefined) sqlPayload.duration = String(duration).trim();
    if (thumbnail !== undefined) sqlPayload.thumbnail = thumbnail ? String(thumbnail).trim() : null;
    if (published !== undefined) sqlPayload.published = Boolean(published);

    const overridePatch: Record<string, unknown> = { ...sqlPayload };
    if (featured_on_home !== undefined) {
      overridePatch.featured_on_home = Boolean(featured_on_home);
    }

    if (Object.keys(sqlPayload).length > 0) {
      let query = supabase.from("courses").update(sqlPayload);
      if (id) {
        query = query.eq("id", id);
      } else {
        query = query.eq("slug", slug);
      }

      const { data, error } = await query.select();

      // Only treat SQL update as successful if at least 1 row was actually returned!
      if (!error && data && data.length > 0) {
        await saveCourseUpdateFallback(String(slug || id), overridePatch);
        revalidateSiteCourses();
        return NextResponse.json({
          success: true,
          course: { ...data[0], ...overridePatch },
        });
      }
    }

    // Fallback seamlessly to Cloud Storage Overrides when SQL RLS prevents updating rows
    const fallback = await saveCourseUpdateFallback(String(slug || id), overridePatch);
    if (!fallback.ok) {
      return NextResponse.json(
        { success: false, error: fallback.error || "فشل تحديث بيانات الكورس" },
        { status: 400 }
      );
    }

    revalidateSiteCourses();
    return NextResponse.json({ success: true, course: fallback.course });
  } catch (err) {
    console.error("PUT course error:", err);
    return NextResponse.json({ success: false, error: "فشل تحديث بيانات الكورس" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");
    const slug = searchParams.get("slug");

    if (!id && !slug) {
      return NextResponse.json({ success: false, error: "معرف الكورس غير محدد" }, { status: 400 });
    }

    let query = supabase.from("courses").delete();
    if (id) {
      query = query.eq("id", id);
    } else if (slug) {
      query = query.eq("slug", slug);
    }

    const { error } = await query;

    // Also record deletion in overrides store if RLS silently filtered 0 rows
    const fallback = await deleteCourseFallback(String(slug || id));
    if (error && !fallback.ok) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    revalidateSiteCourses();
    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE course error:", err);
    return NextResponse.json({ success: false, error: "فشل حذف الكورس" }, { status: 500 });
  }
}
