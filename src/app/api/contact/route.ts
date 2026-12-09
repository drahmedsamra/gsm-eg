import { NextResponse } from "next/server";
import { Resend } from "resend";
import { supabase } from "@/lib/supabase";
import { addContactLead } from "@/lib/leadsStore";

const rateLimitMap = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const record = rateLimitMap.get(ip);

  if (!record || now > record.resetAt) {
    rateLimitMap.set(ip, { count: 1, resetAt: now + 60 * 1000 });
    return true;
  }

  if (record.count >= 5) {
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
        { success: false, error: "Too many requests. Please try again later." },
        { status: 429 }
      );
    }

    const body = await req.json();

    const {
      name,
      phone,
      course,
      branch,
      message,
      locale,
    } = body;

    if (!name?.trim() || !phone?.trim()) {
      return NextResponse.json(
        { success: false, error: "Name and phone are required" },
        { status: 400 }
      );
    }

    const courseName =
      course ||
      (locale === "ar"
        ? "غير محدد"
        : "Not selected");

    const branchName =
      branch ||
      (locale === "ar"
        ? "غير محدد"
        : "Not selected");

    // 1. Save full lead into Cloud Storage Leads Store (guaranteed persistence for /ziad CRM)
    const stored = await addContactLead({
      full_name: String(name).trim(),
      phone: String(phone).trim(),
      course: String(courseName),
      branch: String(branchName),
      message: message ? String(message).trim() : undefined,
    });

    // 2. Also attempt SQL backup into Supabase leads table (best-effort)
    try {
      await supabase.from("leads").insert([
        {
          full_name: String(name).trim(),
          phone: String(phone).trim(),
        },
      ]);
    } catch (dbErr) {
      console.error("LEADS DB BACKUP ERROR:", dbErr);
    }

    // 3. Send email notification via Resend (best-effort so email issues never drop a saved lead)
    let emailResult: unknown = null;
    if (process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        emailResult = await resend.emails.send({
          from: "GSM Academy <send@gsm-eg.com>",
          to: [
            "drahmedsamra@gmail.com",
            "nabilamostafa112@gmail.com",
          ],
          subject:
            locale === "ar"
              ? `طلب جديد من الموقع - ${name}`
              : `New inquiry from website - ${name}`,
          html: `
            <div style="font-family: Arial, sans-serif; direction: rtl; padding: 24px; background: #f8fafc;">
              <div style="max-width: 600px; margin: auto; background: white; border-radius: 20px; padding: 32px; border: 1px solid #e5e7eb;">
                <h2 style="margin-top: 0; color: #0f172a; font-size: 28px;">حجز جديد gsm-eg.com</h2>
                <p style="font-size: 18px;"><strong>الاسم:</strong> ${name}</p>
                <p style="font-size: 18px;"><strong>رقم الهاتف:</strong> ${phone}</p>
                <p style="font-size: 18px;"><strong>الكورس:</strong> ${courseName}</p>
                <p style="font-size: 18px;"><strong>الفرع:</strong> ${branchName}</p>
                <div style="margin-top: 24px;">
                  <p style="font-size: 18px; font-weight: bold; margin-bottom: 10px;">الرسالة:</p>
                  <div style="background: #f1f5f9; padding: 16px; border-radius: 14px; line-height: 1.8; color: #334155;">
                    ${message?.trim() ? message : "لا توجد رسالة"}
                  </div>
                </div>
              </div>
            </div>
          `,
        });
      } catch (emailErr) {
        console.error("EMAIL ERROR:", emailErr);
      }
    }

    return NextResponse.json({
      success: true,
      lead: stored.lead,
      result: emailResult,
    });
  } catch (error) {
    console.error("CONTACT API ERROR:", error);
    return NextResponse.json(
      {
        success: false,
        error: String(error),
      },
      {
        status: 500,
      }
    );
  }
}
