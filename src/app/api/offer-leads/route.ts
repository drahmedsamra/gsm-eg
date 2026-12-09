import { NextResponse } from "next/server";
import { Resend } from "resend";
import { supabase } from "@/lib/supabase";
import {
  addOfferPriceLead,
  getOffersSettings,
} from "@/lib/offersStore";

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60 * 1000 });
    return true;
  }

  if (record.count >= 6) {
    return false;
  }

  record.count += 1;
  return true;
}

export async function POST(req: Request) {
  try {
    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";

    if (!checkRateLimit(ip)) {
      return NextResponse.json(
        { success: false, error: "تم إرسال عدة طلبات في وقت قصير، يرجى الانتظار دقيقة واحدة." },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const fullName = String(body.full_name || "").trim();
    const phone = String(body.phone || "").trim();
    const courseSlug = String(body.course_slug || "").trim();
    const courseTitle = String(body.course_title || "").trim();
    const officialPrice = Number(body.official_price) || 0;
    const expectedPrice = Number(body.expected_price) || 0;
    const preferredContactRaw = String(body.preferred_contact || "whatsapp");
    const preferredContact: "whatsapp" | "call" | "both" =
      preferredContactRaw === "call" || preferredContactRaw === "both"
        ? preferredContactRaw
        : "whatsapp";
    const notes = String(body.notes || "").trim().slice(0, 400);

    if (!fullName || !phone || !courseSlug) {
      return NextResponse.json(
        { success: false, error: "الاسم ورقم الهاتف واختيار الكورس حقول مطلوبة." },
        { status: 400 }
      );
    }

    if (expectedPrice <= 0) {
      return NextResponse.json(
        { success: false, error: "يرجى تحديد السعر المتوقع أو الأقصى المناسب لك." },
        { status: 400 }
      );
    }

    // 1. Save into offer price leads store
    const saved = await addOfferPriceLead({
      full_name: fullName,
      phone,
      course_slug: courseSlug,
      course_title: courseTitle || courseSlug,
      official_price: officialPrice,
      expected_price: expectedPrice,
      preferred_contact: preferredContact,
      notes: notes || undefined,
    });

    if (!saved.ok) {
      return NextResponse.json(
        { success: false, error: saved.error || "تعذر حفظ بيانات الطلب" },
        { status: 500 }
      );
    }

    // 2. Save backup lead into Supabase leads table (best-effort)
    try {
      await supabase.from("leads").insert([
        {
          full_name: `${fullName} (سعر مقترح: ${expectedPrice} ج.م - ${courseTitle || courseSlug})`,
          phone,
        },
      ]);
    } catch (dbErr) {
      console.error("OFFER LEAD BACKUP ERROR:", dbErr);
    }

    // 3. Check if an active offer currently matches or is within 10% of expected price
    let matchedOffer: { matched: boolean; offerPrice?: number } = { matched: false };
    try {
      const settings = await getOffersSettings();
      if (settings.hasActiveOffers) {
        const activeCourseOffer = settings.courseOffers.find(
          (o) => o.courseSlug === courseSlug && o.enabled && o.offerPrice > 0
        );
        if (activeCourseOffer && activeCourseOffer.offerPrice <= expectedPrice * 1.1) {
          matchedOffer = {
            matched: true,
            offerPrice: activeCourseOffer.offerPrice,
          };
        }
      }
    } catch {
      // Ignore match check failure
    }

    // 4. Send email notification via Resend (best-effort)
    if (process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const cleanPhone = phone.replace(/[^0-9]/g, "");
        const waPhone = cleanPhone.startsWith("01") ? `2${cleanPhone}` : cleanPhone;
        const contactLabel =
          preferredContact === "whatsapp"
            ? "واتساب"
            : preferredContact === "call"
              ? "مكالمة هاتفية"
              : "واتساب أو اتصال";

        await resend.emails.send({
          from: "GSM Academy <send@gsm-eg.com>",
          to: ["drahmedsamra@gmail.com", "nabilamostafa112@gmail.com"],
          subject: `طلب عرض وسعر متوقع جديد - ${fullName} (${expectedPrice} ج.م)`,
          html: `
            <div style="font-family: Arial, sans-serif; direction: rtl; padding: 24px; background: #f8fafc;">
              <div style="max-width: 600px; margin: auto; background: #ffffff; border-radius: 20px; padding: 28px; border: 1px solid #e5e7eb;">
                <h2 style="margin-top: 0; color: #06004f;">🎯 تسجيل جديد في صفحة العروض والخصومات</h2>
                <p style="color: #475569;">سجّل متدرب مهتم السعر الأقصى المناسب له للتواصل معه عند توفر عرض قريب:</p>
                <table style="width: 100%; border-collapse: collapse; margin: 16px 0; font-size: 14px;">
                  <tr><td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">الاسم:</td><td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${fullName}</td></tr>
                  <tr><td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">رقم الهاتف:</td><td style="padding: 8px; border-bottom: 1px solid #f1f5f9;" dir="ltr">${phone}</td></tr>
                  <tr><td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">الكورس المطلوب:</td><td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${courseTitle || courseSlug}</td></tr>
                  <tr><td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">السعر الرسمي الحالي:</td><td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${officialPrice} جنيه</td></tr>
                  <tr><td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold; color: #d50000;">السعر المتوقع / الأقصى للعميل:</td><td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold; color: #d50000;">${expectedPrice} جنيه</td></tr>
                  <tr><td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">طريقة التواصل:</td><td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${contactLabel}</td></tr>
                  ${notes ? `<tr><td style="padding: 8px; border-bottom: 1px solid #f1f5f9; font-weight: bold;">ملاحظات:</td><td style="padding: 8px; border-bottom: 1px solid #f1f5f9;">${notes}</td></tr>` : ""}
                </table>
                <a href="https://wa.me/${waPhone}" style="display: inline-block; background: #16a34a; color: #ffffff; padding: 12px 20px; border-radius: 12px; text-decoration: none; font-weight: bold;">تواصل مع العميل على واتساب</a>
              </div>
            </div>
          `,
        });
      } catch (mailErr) {
        console.error("OFFER LEAD EMAIL ERROR:", mailErr);
      }
    }

    return NextResponse.json({
      success: true,
      lead: saved.lead,
      matchedOffer,
    });
  } catch (err) {
    console.error("POST /api/offer-leads error:", err);
    return NextResponse.json(
      { success: false, error: "حدث خطأ غير متوقع أثناء إرسال الطلب" },
      { status: 500 }
    );
  }
}
