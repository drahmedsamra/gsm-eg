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
      old_price,
      duration,
      thumbnail,
      published,
    } = body;

    if (!title || !slug) {
      return NextResponse.json(
        { success: false, error: "اسم الكورس ورابط الكورس (Slug) حقول إجبارية" },
        { status: 400 }
      );
    }

    const payload = {
      slug: String(slug).trim().toLowerCase().replace(/\s+/g, "-"),
      title: String(title).trim(),
      short_description: short_description?.trim() || "",
      long_description: long_description?.trim() || "",
      price: Number(price) || 0,
      old_price: old_price ? Number(old_price) : null,
      duration: duration?.trim() || "30 ساعة تدريبية",
      thumbnail: thumbnail?.trim() || null,
      published: published !== undefined ? Boolean(published) : true,
    };

    const { data, error } = await supabase.from("courses").insert([payload]).select();

    if (!error && data && data.length > 0) {
      revalidateSiteCourses();
      return NextResponse.json({ success: true, course: data[0] });
    }

    // Fallback cleanly to Cloud Overrides Store when SQL RLS blocks INSERT
    const fallback = await saveNewCourseFallback(payload);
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
      old_price,
      duration,
      thumbnail,
      published,
    } = body;

    if (!id && !slug) {
      return NextResponse.json({ success: false, error: "معرف الكورس غير محدد" }, { status: 400 });
    }

    const payload: Record<string, unknown> = {};
    if (title !== undefined) payload.title = String(title).trim();
    if (short_description !== undefined) payload.short_description = String(short_description).trim();
    if (long_description !== undefined) payload.long_description = String(long_description).trim();
    if (price !== undefined) payload.price = Number(price);
    if (old_price !== undefined) payload.old_price = old_price ? Number(old_price) : null;
    if (duration !== undefined) payload.duration = String(duration).trim();
    if (thumbnail !== undefined) payload.thumbnail = thumbnail ? String(thumbnail).trim() : null;
    if (published !== undefined) payload.published = Boolean(published);

    let query = supabase.from("courses").update(payload);
    if (id) {
      query = query.eq("id", id);
    } else {
      query = query.eq("slug", slug);
    }

    const { data, error } = await query.select();

    // Only treat SQL update as successful if at least 1 row was actually returned!
    if (!error && data && data.length > 0) {
      // Also clear/sync override so stale overrides don't mask DB values
      await saveCourseUpdateFallback(String(slug || id), payload);
      revalidateSiteCourses();
      return NextResponse.json({ success: true, course: data[0] });
    }

    // Fallback seamlessly to Cloud Storage Overrides when SQL RLS prevents updating rows
    const fallback = await saveCourseUpdateFallback(String(slug || id), payload);
    if (!fallback.ok) {
      return NextResponse.json(
        { success: false, error: fallback.error || error?.message || "فشل تحديث بيانات الكورس" },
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
