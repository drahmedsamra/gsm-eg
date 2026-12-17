import { NextResponse } from "next/server";
import { revalidatePath, revalidateTag } from "next/cache";
import {
  getOffersSettings,
  saveOffersSettings,
  getOfferPriceLeads,
  type OffersSettings,
} from "@/lib/offersStore";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const [settings, leads] = await Promise.all([
      getOffersSettings(),
      getOfferPriceLeads(),
    ]);

    return NextResponse.json({
      success: true,
      settings,
      leads,
    });
  } catch (err) {
    console.error("GET /api/admin/offers error:", err);
    return NextResponse.json(
      { success: false, error: "فشل تحميل بيانات العروض" },
      { status: 500 }
    );
  }
}

export async function PUT(req: Request) {
  try {
    const body = (await req.json().catch(() => ({}))) as Partial<OffersSettings>;
    const result = await saveOffersSettings(body);

    if (!result.ok) {
      return NextResponse.json(
        { success: false, error: result.error || "فشل حفظ إعدادات العروض" },
        { status: 400 }
      );
    }

    try {
      revalidateTag("offers", { expire: 0 });
      revalidatePath("/offers", "page");
      revalidatePath("/courses", "page");
      revalidatePath("/courses/[slug]", "page");
      revalidatePath("/", "page");
    } catch {
      // Ignore revalidate errors in non-standard runtimes
    }

    return NextResponse.json({
      success: true,
      settings: result.settings,
    });
  } catch (err) {
    console.error("PUT /api/admin/offers error:", err);
    return NextResponse.json(
      { success: false, error: "حدث خطأ أثناء حفظ إعدادات العروض" },
      { status: 500 }
    );
  }
}
