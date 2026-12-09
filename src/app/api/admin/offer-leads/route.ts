import { NextResponse } from "next/server";
import {
  updateOfferPriceLeadStatus,
  deleteOfferPriceLead,
  type OfferPriceLead,
} from "@/lib/offersStore";

export async function PATCH(req: Request) {
  try {
    const body = await req.json().catch(() => ({}));
    const id = String(body.id || "").trim();
    const status = String(body.status || "") as OfferPriceLead["status"];

    if (!id || !["new", "contacted", "converted"].includes(status)) {
      return NextResponse.json(
        { success: false, error: "بيانات تحديث الحالة غير صالحة" },
        { status: 400 }
      );
    }

    const res = await updateOfferPriceLeadStatus(id, status);
    if (!res.ok) {
      return NextResponse.json(
        { success: false, error: res.error || "فشل تحديث الحالة" },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("PATCH /api/admin/offer-leads error:", err);
    return NextResponse.json(
      { success: false, error: "فشل تحديث حالة الطلب" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { success: false, error: "معرف الطلب غير محدد" },
        { status: 400 }
      );
    }

    const res = await deleteOfferPriceLead(id);
    if (!res.ok) {
      return NextResponse.json(
        { success: false, error: res.error || "فشل حذف الطلب" },
        { status: 400 }
      );
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE /api/admin/offer-leads error:", err);
    return NextResponse.json(
      { success: false, error: "فشل حذف الطلب" },
      { status: 500 }
    );
  }
}
