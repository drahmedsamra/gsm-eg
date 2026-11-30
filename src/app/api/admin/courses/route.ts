import { NextResponse } from "next/server";
import { supabase } from "@/lib/supabase";

export async function GET() {
  try {
    const { data, error } = await supabase
      .from("courses")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 400 });
    }

    return NextResponse.json({ success: true, courses: data || [] });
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
      slug: slug.trim().toLowerCase().replace(/\s+/g, "-"),
      title: title.trim(),
      short_description: short_description?.trim() || "",
      long_description: long_description?.trim() || "",
      price: Number(price) || 0,
      old_price: old_price ? Number(old_price) : null,
      duration: duration?.trim() || "30 ساعة تدريبية",
      thumbnail: thumbnail?.trim() || null,
      published: published !== undefined ? published : true,
    };

    const { data, error } = await supabase.from("courses").insert([payload]).select();

    if (error) {
      return NextResponse.json({ success: false, error: error.message, code: error.code }, { status: 400 });
    }

    return NextResponse.json({ success: true, course: data?.[0] });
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
    if (title !== undefined) payload.title = title.trim();
    if (short_description !== undefined) payload.short_description = short_description.trim();
    if (long_description !== undefined) payload.long_description = long_description.trim();
    if (price !== undefined) payload.price = Number(price);
    if (old_price !== undefined) payload.old_price = old_price ? Number(old_price) : null;
    if (duration !== undefined) payload.duration = duration.trim();
    if (thumbnail !== undefined) payload.thumbnail = thumbnail ? thumbnail.trim() : null;
    if (published !== undefined) payload.published = Boolean(published);

    let query = supabase.from("courses").update(payload);
    if (id) {
      query = query.eq("id", id);
    } else {
      query = query.eq("slug", slug);
    }

    const { data, error } = await query.select();

    if (error) {
      return NextResponse.json({ success: false, error: error.message, code: error.code }, { status: 400 });
    }

    return NextResponse.json({ success: true, course: data?.[0] });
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

    if (error) {
      return NextResponse.json({ success: false, error: error.message, code: error.code }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE course error:", err);
    return NextResponse.json({ success: false, error: "فشل حذف الكورس" }, { status: 500 });
  }
}
