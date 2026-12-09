import { NextResponse } from "next/server";
import { getAllMergedLeads, deleteAnyLead } from "@/lib/leadsStore";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const leads = await getAllMergedLeads();
    return NextResponse.json({ success: true, leads });
  } catch (err) {
    console.error("GET leads error:", err);
    return NextResponse.json({ success: false, error: "فشل جلب طلبات الحجز" }, { status: 500 });
  }
}

export async function DELETE(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ success: false, error: "معرف الطلب غير محدد" }, { status: 400 });
    }

    const res = await deleteAnyLead(id);
    if (!res.ok) {
      return NextResponse.json({ success: false, error: res.error || "فشل حذف الطلب" }, { status: 400 });
    }

    return NextResponse.json({ success: true });
  } catch (err) {
    console.error("DELETE lead error:", err);
    return NextResponse.json({ success: false, error: "فشل حذف الطلب" }, { status: 500 });
  }
}
