import { NextResponse } from "next/server";
import { getOffersSettings } from "@/lib/offersStore";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const settings = await getOffersSettings();
    return NextResponse.json({ success: true, settings });
  } catch (err) {
    console.error("GET /api/offers error:", err);
    return NextResponse.json(
      { success: false, error: "تعذر جلب إعدادات العروض" },
      { status: 500 }
    );
  }
}
