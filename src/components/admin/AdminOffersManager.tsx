"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
  Flame,
  BellRing,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  ExternalLink,
  Clock,
  Users,
  UploadCloud,
  Trash2,
  Save,
  MessageCircle,
  Phone,
  Search,
  Sparkles,
  Tag,
  X,
  Camera,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { convertImageToWebp } from "@/lib/imageWebp";
import {
  defaultOffersSettings,
  type OffersSettings,
  type OfferPriceLead,
  type CourseOfferItem,
} from "@/lib/offersStore";
import type { CourseDbItem } from "@/components/admin/AdminCoursesManager";

function toDatePart(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function toTimePart(iso?: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function DateTimeControl({
  value,
  onChange,
  compact = false,
}: {
  value?: string | null;
  onChange: (nextIso: string | null) => void;
  compact?: boolean;
}) {
  const [nowMs, setNowMs] = useState<number | null>(null);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setNowMs(Date.now());
  }, [value]);

  const datePart = toDatePart(value);
  const timePart = toTimePart(value);
  const parsedTime = value ? new Date(value).getTime() : NaN;
  const hasValidValue = Boolean(value && !Number.isNaN(parsedTime));
  const isExpired = Boolean(hasValidValue && nowMs !== null && parsedTime <= nowMs);

  const handleDateChange = (nextDate: string) => {
    if (!nextDate) {
      onChange(null);
      return;
    }
    const time = timePart || "23:59";
    const combined = new Date(`${nextDate}T${time}:00`);
    if (!Number.isNaN(combined.getTime())) {
      onChange(combined.toISOString());
    }
  };

  const handleTimeChange = (nextTime: string) => {
    if (!datePart) {
      // If user picks time first, default date to today
      const today = toDatePart(new Date().toISOString());
      const combined = new Date(`${today}T${nextTime || "23:59"}:00`);
      if (!Number.isNaN(combined.getTime())) {
        onChange(combined.toISOString());
      }
      return;
    }
    const combined = new Date(`${datePart}T${nextTime || "23:59"}:00`);
    if (!Number.isNaN(combined.getTime())) {
      onChange(combined.toISOString());
    }
  };

  return (
    <div className="space-y-1">
      <div className={`grid grid-cols-2 gap-1.5`} dir="ltr">
        <input
          type="date"
          value={datePart}
          onChange={(e) => handleDateChange(e.target.value)}
          className={`w-full rounded-xl border border-gray-300 bg-white outline-none focus:border-[var(--gsm-blue)] ${
            compact ? "p-1.5 text-xs" : "p-2.5 text-sm"
          }`}
        />
        <input
          type="time"
          value={timePart}
          onChange={(e) => handleTimeChange(e.target.value)}
          className={`w-full rounded-xl border border-gray-300 bg-white outline-none focus:border-[var(--gsm-blue)] ${
            compact ? "p-1.5 text-xs" : "p-2.5 text-sm"
          }`}
        />
      </div>

      {hasValidValue ? (
        isExpired ? (
          <p className="text-[10px] font-bold text-red-600">
            ⚠️ هذا التوقيت قد انتهى — العرض مخفي تلقائياً من الموقع حتى تمدّد الوقت أو تمسحه
          </p>
        ) : (
          <p className="text-[10px] font-bold text-emerald-700">
            ✓ المؤقت مفعّل حتى{" "}
            {new Date(parsedTime).toLocaleString("ar-EG", {
              dateStyle: "medium",
              timeStyle: "short",
            })}
          </p>
        )
      ) : (
        <p className="text-[10px] text-gray-400">اختر التاريخ والوقت لتشغيل المؤقت</p>
      )}
    </div>
  );
}

export function AdminOffersManager() {
  const [subTab, setSubTab] = useState<"settings" | "leads">("settings");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const [settings, setSettings] = useState<OffersSettings>(defaultOffersSettings);
  const [courses, setCourses] = useState<CourseDbItem[]>([]);
  const [leads, setLeads] = useState<OfferPriceLead[]>([]);

  // Banner WEBP Upload
  const bannerInputRef = useRef<HTMLInputElement>(null);
  const [bannerUploading, setBannerUploading] = useState(false);

  // Leads filters
  const [leadSearch, setLeadSearch] = useState("");
  const [leadFilter, setLeadFilter] = useState<"all" | "new" | "contacted" | "converted">("all");
  const [deletingLeadId, setDeletingLeadId] = useState<string | null>(null);

  const loadData = async () => {
    setLoading(true);
    try {
      const [offersRes, coursesRes] = await Promise.all([
        fetch("/api/admin/offers", { cache: "no-store" }),
        fetch("/api/admin/courses", { cache: "no-store" }),
      ]);
      const offersData = await offersRes.json();
      const coursesData = await coursesRes.json();

      if (offersData.success) {
        setSettings(offersData.settings || defaultOffersSettings);
        setLeads(offersData.leads || []);
      }
      if (coursesData.success) {
        setCourses(coursesData.courses || []);
      }
    } catch {
      setFeedback({ type: "error", text: "تعذر تحميل بيانات العروض والخصومات" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    Promise.all([
      fetch("/api/admin/offers", { cache: "no-store" }).then((r) => r.json()),
      fetch("/api/admin/courses", { cache: "no-store" }).then((r) => r.json()),
    ])
      .then(([offersData, coursesData]) => {
        if (!active) return;
        if (offersData.success) {
          setSettings(offersData.settings || defaultOffersSettings);
          setLeads(offersData.leads || []);
        }
        if (coursesData.success) {
          setCourses(coursesData.courses || []);
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setFeedback({ type: "error", text: "تعذر الاتصال بالخادم لجلب العروض" });
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const courseOfferMap = useMemo(() => {
    const map = new Map<string, CourseOfferItem>();
    for (const item of settings.courseOffers || []) {
      map.set(item.courseSlug, item);
    }
    return map;
  }, [settings.courseOffers]);

  const updateCourseOffer = (slug: string, patch: Partial<CourseOfferItem>, defaultPrice: number) => {
    setSettings((prev) => {
      const currentList = [...(prev.courseOffers || [])];
      const idx = currentList.findIndex((c) => c.courseSlug === slug);
      if (idx >= 0) {
        currentList[idx] = { ...currentList[idx], ...patch };
      } else {
        currentList.push({
          courseSlug: slug,
          enabled: false,
          offerPrice: Math.round((defaultPrice * 0.85) / 50) * 50,
          badgeText: "🔥 خصم خاص",
          showSeatsBadge: false,
          seatsRemaining: null,
          ...patch,
        });
      }
      // Automatically activate global offers switch when admin enables any course discount
      const shouldActivateGlobal = patch.enabled === true;
      return {
        ...prev,
        hasActiveOffers: shouldActivateGlobal ? true : prev.hasActiveOffers,
        showAnnouncementBar: shouldActivateGlobal ? true : prev.showAnnouncementBar,
        courseOffers: currentList,
      };
    });
  };

  const applyDurationPreset = (hours: number) => {
    const end = new Date(Date.now() + hours * 60 * 60 * 1000);
    setSettings((prev) => ({
      ...prev,
      hasActiveOffers: true,
      endsAt: end.toISOString(),
    }));
  };

  const handleBannerUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const rawFile = e.target.files?.[0];
    if (!rawFile) return;

    setBannerUploading(true);
    setFeedback(null);

    try {
      const webpFile = await convertImageToWebp(rawFile, { maxWidth: 1400, quality: 0.84 });
      const fileName = `offers/banner-${Date.now()}.webp`;

      const { error } = await supabase.storage
        .from("certificates")
        .upload(fileName, webpFile, {
          upsert: true,
          contentType: "image/webp",
          cacheControl: "3600",
        });

      if (error) {
        setFeedback({ type: "error", text: "فشل رفع صورة البانر: " + error.message });
      } else {
        const { data } = supabase.storage.from("certificates").getPublicUrl(fileName);
        if (data?.publicUrl) {
          setSettings((prev) => ({ ...prev, bannerWebp: data.publicUrl }));
          setFeedback({
            type: "success",
            text: "تم تحويل الصورة تلقائياً إلى WEBP ورفعها بنجاح — اضغط حفظ لتطبيقها",
          });
        }
      }
    } catch {
      setFeedback({ type: "error", text: "حدث خطأ أثناء معالجة ورفع الصورة" });
    } finally {
      setBannerUploading(false);
      if (bannerInputRef.current) bannerInputRef.current.value = "";
    }
  };

  const handleSaveSettings = async (override?: Partial<OffersSettings>) => {
    setSaving(true);
    setFeedback(null);
    const payload = override ? { ...settings, ...override } : settings;

    try {
      const res = await fetch("/api/admin/offers", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setSettings(data.settings);
        setFeedback({
          type: "success",
          text: data.settings.hasActiveOffers
            ? "✅ تم حفظ وتفعيل العروض على صفحة /offers فوراً!"
            : "✅ تم حفظ الإعدادات وإيقاف العروض الحالية (الموقع يعرض الأسعار الرسمية ونادي التنبيهات)",
        });
      } else {
        setFeedback({ type: "error", text: data.error || "فشل حفظ إعدادات العروض" });
      }
    } catch {
      setFeedback({ type: "error", text: "تعذر الاتصال بالخادم أثناء الحفظ" });
    } finally {
      setSaving(false);
    }
  };

  const handleLeadStatusChange = async (id: string, status: OfferPriceLead["status"]) => {
    try {
      const res = await fetch("/api/admin/offer-leads", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status }),
      });
      if (res.ok) {
        setLeads((prev) => prev.map((l) => (l.id === id ? { ...l, status } : l)));
      }
    } catch {
      // ignore
    }
  };

  const handleDeleteLead = async (id: string) => {
    if (!confirm("هل تريد حذف هذا الطلب من قائمة تنبيهات العروض؟")) return;
    setDeletingLeadId(id);
    try {
      const res = await fetch(`/api/admin/offer-leads?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLeads((prev) => prev.filter((l) => l.id !== id));
      }
    } finally {
      setDeletingLeadId(null);
    }
  };

  const filteredLeads = useMemo(() => {
    return leads.filter((l) => {
      if (leadSearch.trim()) {
        const q = leadSearch.trim().toLowerCase();
        const hit =
          l.full_name.toLowerCase().includes(q) ||
          l.phone.includes(q) ||
          l.course_title.toLowerCase().includes(q);
        if (!hit) return false;
      }

      if (leadFilter !== "all" && l.status !== leadFilter) {
        return false;
      }
      return true;
    });
  }, [leads, leadSearch, leadFilter]);

  const cleanWaPhone = (phone: string) => {
    const digits = phone.replace(/[^0-9]/g, "");
    return digits.startsWith("01") ? `2${digits}` : digits;
  };

  return (
    <div className="space-y-6 animate-fadeIn" dir="rtl">
      {/* Header Banner */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-gradient-to-r from-red-50/80 via-amber-50/70 to-white p-5 rounded-2xl border border-red-100">
        <div>
          <h2 className="text-xl font-black text-[var(--gsm-navy)] flex items-center gap-2">
            <Flame className="h-5 w-5 text-[var(--gsm-red)]" />
            <span>إدارة صفحة العروض والخصومات وقائمة تنبيهات العروض</span>
          </h2>
          <p className="text-xs text-gray-600 mt-1">
            تحكم في تفعيل أو إيقاف العروض السريعة، عدّل الأسعار والمقاعد، وتابع المسجلين ليصلهم إشعار عند نزول خصم كبير.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link
            href="/offers"
            target="_blank"
            className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-bold text-gray-800 hover:bg-gray-50 transition"
          >
            <ExternalLink className="h-4 w-4 text-[var(--gsm-blue)]" />
            <span>فتح صفحة /offers</span>
          </Link>

          <button
            type="button"
            onClick={loadData}
            className="inline-flex items-center justify-center rounded-xl border border-gray-200 bg-white p-2.5 text-gray-600 hover:bg-gray-50 transition cursor-pointer"
            title="تحديث البيانات"
          >
            <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
          </button>
        </div>
      </div>

      {/* Sub-Tabs */}
      <div className="grid grid-cols-2 gap-2 rounded-2xl bg-gray-100 p-1.5 text-xs sm:text-sm font-bold">
        <button
          type="button"
          onClick={() => setSubTab("settings")}
          className={`flex items-center justify-center gap-2 rounded-xl py-3 px-3 transition cursor-pointer ${
            subTab === "settings"
              ? "bg-white text-[var(--gsm-navy)] shadow-sm font-black"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <Tag className="h-4 w-4 text-[var(--gsm-red)]" />
          <span>إعدادات العروض والخصومات</span>
        </button>

        <button
          type="button"
          onClick={() => setSubTab("leads")}
          className={`flex items-center justify-center gap-2 rounded-xl py-3 px-3 transition cursor-pointer ${
            subTab === "leads"
              ? "bg-white text-[var(--gsm-navy)] shadow-sm font-black"
              : "text-gray-600 hover:text-gray-900"
          }`}
        >
          <BellRing className="h-4 w-4 text-amber-600" />
          <span>قائمة تنبيهات العروض</span>
          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-black text-amber-900">
            {leads.length}
          </span>
        </button>
      </div>

      {/* Global Feedback */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl p-4 text-xs sm:text-sm font-bold ${
            feedback.type === "success"
              ? "border border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border border-red-200 bg-red-50 text-red-700"
          }`}
        >
          <div className="flex items-center gap-2">
            {feedback.type === "success" ? (
              <CheckCircle2 className="h-5 w-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="h-5 w-5 text-red-600 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </div>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-gray-400 hover:text-gray-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="py-16 text-center text-gray-500">
          <RefreshCw className="h-8 w-8 animate-spin mx-auto text-[var(--gsm-blue)] mb-2" />
          <p className="text-sm font-bold">جارٍ تحميل لوحة العروض...</p>
        </div>
      ) : subTab === "settings" ? (
        <div className="space-y-6">
          {/* Master Active Offers Switch Card */}
          <div
            className={`rounded-2xl border p-5 transition-all ${
              settings.hasActiveOffers
                ? "border-red-300 bg-gradient-to-r from-red-50 to-amber-50/70"
                : "border-gray-200 bg-gray-50"
            }`}
          >
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex h-3 w-3 rounded-full ${
                      settings.hasActiveOffers ? "bg-red-600 animate-pulse" : "bg-gray-400"
                    }`}
                  />
                  <h3 className="text-base sm:text-lg font-black text-[var(--gsm-navy)]">
                    حالة العروض الحالية في الموقع:
                    <span
                      className={`ms-2 ${
                        settings.hasActiveOffers ? "text-[var(--gsm-red)]" : "text-gray-600"
                      }`}
                    >
                      {settings.hasActiveOffers ? "🔥 توجد عروض مفعّلة الآن" : "⏳ لا توجد عروض حالياً"}
                    </span>
                  </h3>
                </div>
                <p className="text-xs text-gray-600 mt-1">
                  {settings.hasActiveOffers
                    ? "الزوار يرون العروض النشطة والعدّاد التنازلي وأسعار الخصم على صفحة /offers."
                    : "الزوار يرون الأسعار الحالية للكورسات ونموذج التنبيه عند نزول خصم كبير."}
                </p>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => {
                    const nextVal = !settings.hasActiveOffers;
                    const patch = {
                      hasActiveOffers: nextVal,
                      showAnnouncementBar: nextVal,
                    };
                    setSettings((prev) => ({
                      ...prev,
                      ...patch,
                    }));
                    handleSaveSettings(patch);
                  }}
                  className={`rounded-xl px-5 py-2.5 text-sm font-black text-white shadow-sm transition cursor-pointer disabled:opacity-50 ${
                    settings.hasActiveOffers
                      ? "bg-gray-800 hover:bg-gray-900"
                      : "bg-[var(--gsm-red)] hover:opacity-90"
                  }`}
                >
                  {settings.hasActiveOffers ? "إيقاف العروض (مؤقتاً)" : "🔥 تشغيل العروض الآن"}
                </button>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-black/5 space-y-3">
              <div className="flex flex-wrap items-center gap-6">
                <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.showAnnouncementBar}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, showAnnouncementBar: e.target.checked }))
                    }
                    className="h-4 w-4 rounded accent-[var(--gsm-red)] cursor-pointer"
                  />
                  <span>إظهار شريط التنبيه فوق الكورسات (في الرئيسية وصفحة الدورات)</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={Boolean(settings.showGlobalSeatsBar)}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, showGlobalSeatsBar: e.target.checked }))
                    }
                    className="h-4 w-4 rounded accent-[var(--gsm-blue)] cursor-pointer"
                  />
                  <span>إظهار شريط المقاعد العام في هيرو صفحة /offers</span>
                </label>

                <label className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-gray-800 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.allowAlertSignup !== false}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, allowAlertSignup: e.target.checked }))
                    }
                    className="h-4 w-4 rounded accent-emerald-600 cursor-pointer"
                  />
                  <span>إظهار نموذج &quot;نبّهني عند نزول خصم كبير&quot; في صفحة /offers</span>
                </label>
              </div>

              {settings.showAnnouncementBar && (
                <div className="pt-1 max-w-2xl">
                  <label className="block text-xs font-bold text-gray-700 mb-1">
                    نص شريط التنبيه فوق الكورسات (اتركه فارغاً للنص التلقائي)
                  </label>
                  <input
                    type="text"
                    value={settings.announcementText ?? ""}
                    onChange={(e) =>
                      setSettings((prev) => ({ ...prev, announcementText: e.target.value }))
                    }
                    placeholder="🔔 تابع أحدث الأسعار وسجّل بياناتك ليصلك تنبيه عند نزول خصم كبير!"
                    className="w-full rounded-xl border border-gray-300 bg-white p-2.5 text-xs sm:text-sm outline-none focus:border-[var(--gsm-blue)]"
                  />
                </div>
              )}
            </div>
          </div>

          {/* Timing & Limited Seats Controls */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-5">
            <h3 className="text-base font-black text-[var(--gsm-navy)] flex items-center gap-2">
              <Clock className="h-4 w-4 text-[var(--gsm-blue)]" />
              <span>ضبط توقيت العرض وعدد المقاعد المحدودة</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">نظام العرض الحالي</label>
                <select
                  value={settings.offerMode}
                  onChange={(e) =>
                    setSettings((prev) => ({
                      ...prev,
                      offerMode: e.target.value as OffersSettings["offerMode"],
                    }))
                  }
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm font-bold bg-white outline-none focus:border-[var(--gsm-blue)]"
                >
                  <option value="both">عدّاد زمني + مقاعد محدودة</option>
                  <option value="timed">عدّاد زمني فقط (ساعة / يوم)</option>
                  <option value="limited_seats">عدد مقاعد محدودة فقط</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  تاريخ وساعة انتهاء العرض
                </label>
                <DateTimeControl
                  value={settings.endsAt}
                  onChange={(nextIso) =>
                    setSettings((prev) => ({
                      ...prev,
                      endsAt: nextIso,
                    }))
                  }
                />
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">المقاعد المتبقية</label>
                  <input
                    type="number"
                    min={1}
                    value={settings.globalSeatsRemaining}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        globalSeatsRemaining: Number(e.target.value) || 1,
                      }))
                    }
                    className="w-full rounded-xl border border-gray-300 p-2.5 text-sm font-bold outline-none focus:border-[var(--gsm-blue)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1">إجمالي مقاعد العرض</label>
                  <input
                    type="number"
                    min={1}
                    value={settings.globalSeatsTotal}
                    onChange={(e) =>
                      setSettings((prev) => ({
                        ...prev,
                        globalSeatsTotal: Number(e.target.value) || 10,
                      }))
                    }
                    className="w-full rounded-xl border border-gray-300 p-2.5 text-sm font-bold outline-none focus:border-[var(--gsm-blue)]"
                  />
                </div>
              </div>
            </div>

            {/* Quick Timer Presets */}
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <span className="text-xs font-bold text-gray-500">ضبط سريع لوقت العرض:</span>
              <button
                type="button"
                onClick={() => applyDurationPreset(1)}
                className="rounded-lg border border-red-200 bg-red-50 px-3 py-1.5 text-xs font-bold text-red-700 hover:bg-red-100 cursor-pointer"
              >
                ⏱️ عرض ساعة واحدة
              </button>
              <button
                type="button"
                onClick={() => applyDurationPreset(6)}
                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-xs font-bold text-amber-800 hover:bg-amber-100 cursor-pointer"
              >
                🔥 عرض 6 ساعات
              </button>
              <button
                type="button"
                onClick={() => applyDurationPreset(24)}
                className="rounded-lg border border-blue-200 bg-blue-50 px-3 py-1.5 text-xs font-bold text-blue-800 hover:bg-blue-100 cursor-pointer"
              >
                📅 عرض يوم واحد (24 ساعة)
              </button>
              <button
                type="button"
                onClick={() => applyDurationPreset(72)}
                className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-100 cursor-pointer"
              >
                عرض 3 أيام
              </button>
              <button
                type="button"
                onClick={() => setSettings((prev) => ({ ...prev, endsAt: null }))}
                className="rounded-lg border border-gray-300 bg-white px-3 py-1.5 text-xs font-bold text-gray-600 hover:bg-gray-100 cursor-pointer"
              >
                ✕ بدون عدّاد زمني
              </button>
            </div>
          </div>

          {/* Texts & WEBP Banner Image */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <h3 className="text-base font-black text-[var(--gsm-navy)] flex items-center gap-2">
              <Sparkles className="h-4 w-4 text-amber-500" />
              <span>نصوص الصفحة وبانر العرض (WEBP تلقائياً)</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">العنوان الرئيسي</label>
                <input
                  type="text"
                  value={settings.headline}
                  onChange={(e) => setSettings((prev) => ({ ...prev, headline: e.target.value }))}
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm font-bold outline-none focus:border-[var(--gsm-blue)]"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">الوصف الترحيبي</label>
                <input
                  type="text"
                  value={settings.subheadline}
                  onChange={(e) => setSettings((prev) => ({ ...prev, subheadline: e.target.value }))}
                  className="w-full rounded-xl border border-gray-300 p-2.5 text-sm outline-none focus:border-[var(--gsm-blue)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1">
                شرح نظام العروض القصيرة (ساعة / يوم / عدد محدود)
              </label>
              <textarea
                rows={2}
                value={settings.flashExplanation}
                onChange={(e) =>
                  setSettings((prev) => ({ ...prev, flashExplanation: e.target.value }))
                }
                className="w-full rounded-xl border border-gray-300 p-2.5 text-sm outline-none focus:border-[var(--gsm-blue)]"
              />
            </div>

            {/* WEBP Banner Uploader */}
            <div>
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                صورة بانر العرض (اختياري — يتم تحويل أي صورة تلقائياً لصيغة WEBP للسرعة)
              </label>
              <input
                ref={bannerInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={handleBannerUpload}
              />

              {settings.bannerWebp ? (
                <div className="relative rounded-2xl border border-gray-200 bg-gray-50 p-3">
                  <div className="relative aspect-[16/7] max-h-56 w-full overflow-hidden rounded-xl bg-gray-900">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img
                      src={settings.bannerWebp}
                      alt="Offer Banner WEBP"
                      className="h-full w-full object-cover"
                    />
                  </div>
                  <div className="mt-2.5 flex items-center justify-between text-xs">
                    <span className="font-bold text-emerald-700">✓ صورة WEBP سريعة جاهزة</span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => bannerInputRef.current?.click()}
                        disabled={bannerUploading}
                        className="inline-flex items-center gap-1 rounded-lg bg-white border border-gray-300 px-3 py-1.5 font-bold text-gray-700 hover:bg-gray-100 cursor-pointer"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        <span>تغيير</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setSettings((prev) => ({ ...prev, bannerWebp: null }))}
                        className="inline-flex items-center gap-1 rounded-lg bg-red-50 border border-red-200 px-3 py-1.5 font-bold text-red-700 hover:bg-red-100 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        <span>إزالة</span>
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => bannerInputRef.current?.click()}
                  disabled={bannerUploading}
                  className="w-full rounded-2xl border-2 border-dashed border-gray-300 bg-gray-50/70 p-5 text-center hover:border-[var(--gsm-blue)] hover:bg-blue-50/30 transition cursor-pointer"
                >
                  {bannerUploading ? (
                    <span className="inline-flex items-center gap-2 text-sm font-bold text-[var(--gsm-blue)]">
                      <RefreshCw className="h-4 w-4 animate-spin" />
                      جارٍ التحويل إلى WEBP والرفع...
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-2 text-xs sm:text-sm font-bold text-gray-700">
                      <UploadCloud className="h-5 w-5 text-[var(--gsm-blue)]" />
                      اضغط هنا لرفع صورة بانر للعرض (تتحول تلقائياً إلى WEBP)
                    </span>
                  )}
                </button>
              )}
            </div>
          </div>

          {/* Per-Course Flash Offer Prices & Remaining Student Seats */}
          <div className="rounded-2xl border border-gray-200 bg-white p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-[var(--gsm-navy)] flex items-center gap-2">
                  <Users className="h-4 w-4 text-[var(--gsm-blue)]" />
                  <span>التحكم في العروض وعدد الطلاب المتبقين لكل كورس</span>
                </h3>
                <p className="text-xs text-gray-500 mt-0.5">
                  تتحكم هنا في كل ما يظهر على كروت الكورسات في الصفحة الرئيسية و/courses و/offers — لا تظهر أي أرقام عشوائية إلا ما تحدده بنفسك.
                </p>
              </div>
            </div>

            {courses.length === 0 ? (
              <p className="text-xs text-gray-500 py-4">لا توجد كورسات محملة حالياً.</p>
            ) : (
              <div className="space-y-3">
                {courses.map((course) => {
                  const existing = courseOfferMap.get(course.slug);
                  const enabled = existing?.enabled || false;
                  const showSeatsBadge = Boolean(existing?.showSeatsBadge);
                  const seatsRemaining = existing?.seatsRemaining ?? "";
                  const offerPrice =
                    existing?.offerPrice ?? Math.round((course.price * 0.85) / 50) * 50;
                  const pct =
                    course.price > 0 && offerPrice < course.price
                      ? Math.round(((course.price - offerPrice) / course.price) * 100)
                      : 0;

                  return (
                    <div
                      key={course.id}
                      className={`rounded-2xl border p-4 transition space-y-3 ${
                        enabled || showSeatsBadge
                          ? "border-blue-200 bg-blue-50/25"
                          : "border-gray-200 bg-gray-50/50"
                      }`}
                    >
                      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
                        <div>
                          <span className="font-black text-sm text-[var(--gsm-navy)]">
                            {course.title}
                          </span>
                          <span className="ms-2 text-xs font-bold text-gray-500">
                            (السعر الرسمي: {course.price} ج.م)
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-4">
                          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-gray-800">
                            <input
                              type="checkbox"
                              checked={enabled}
                              onChange={(e) =>
                                updateCourseOffer(
                                  course.slug,
                                  { enabled: e.target.checked, offerPrice },
                                  course.price
                                )
                              }
                              className="h-4 w-4 rounded accent-[var(--gsm-red)] cursor-pointer"
                            />
                            <span>🔥 تفعيل عرض خصم</span>
                          </label>

                          <label className="inline-flex items-center gap-2 cursor-pointer text-xs font-bold text-gray-800">
                            <input
                              type="checkbox"
                              checked={showSeatsBadge}
                              onChange={(e) =>
                                updateCourseOffer(
                                  course.slug,
                                  {
                                    showSeatsBadge: e.target.checked,
                                    seatsRemaining:
                                      e.target.checked && !existing?.seatsRemaining
                                        ? 3
                                        : existing?.seatsRemaining ?? null,
                                  },
                                  course.price
                                )
                              }
                              className="h-4 w-4 rounded accent-[var(--gsm-blue)] cursor-pointer"
                            />
                            <span>👥 إظهار عدد الطلاب المتبقين</span>
                          </label>

                          {enabled && pct > 0 && (
                            <span className="rounded-lg bg-red-100 px-2.5 py-1 text-xs font-black text-red-700">
                              خصم {pct}% (توفير {course.price - offerPrice} ج.م)
                            </span>
                          )}
                        </div>
                      </div>

                      {showSeatsBadge && (
                        <div className="rounded-xl border border-blue-100 bg-white p-3 flex flex-wrap items-center gap-3">
                          <label className="text-xs font-bold text-[var(--gsm-navy)]">
                            عدد الطلاب / المقاعد المتبقية الفعلي الآن:
                          </label>
                          <input
                            type="number"
                            min={1}
                            value={seatsRemaining}
                            onChange={(e) =>
                              updateCourseOffer(
                                course.slug,
                                {
                                  seatsRemaining: e.target.value ? Number(e.target.value) : null,
                                },
                                course.price
                              )
                            }
                            placeholder="مثال: 3"
                            className="w-28 rounded-lg border border-gray-300 bg-white p-1.5 text-sm font-black text-[var(--gsm-blue)] text-center"
                          />
                          <span className="text-[11px] text-gray-500">
                            سيظهر على كارت الكورس: &quot;متبقي {seatsRemaining || "..."} طلاب فقط في هذه الدفعة!&quot;
                          </span>
                        </div>
                      )}

                      {enabled && (
                        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 pt-3 border-t border-gray-200/70">
                          <div>
                            <label className="block text-[11px] font-bold text-gray-600 mb-1">
                              سعر العرض المؤقت (ج.م)
                            </label>
                            <input
                              type="number"
                              value={offerPrice}
                              onChange={(e) =>
                                updateCourseOffer(
                                  course.slug,
                                  { offerPrice: Number(e.target.value) || 0 },
                                  course.price
                                )
                              }
                              className="w-full rounded-xl border border-gray-300 bg-white p-2 text-sm font-black text-[var(--gsm-red)]"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-gray-600 mb-1">
                              نص الشارة (مثال: 🔥 خصم خاص)
                            </label>
                            <input
                              type="text"
                              value={existing?.badgeText ?? "🔥 خصم خاص"}
                              onChange={(e) =>
                                updateCourseOffer(
                                  course.slug,
                                  { badgeText: e.target.value },
                                  course.price
                                )
                              }
                              className="w-full rounded-xl border border-gray-300 bg-white p-2 text-xs font-bold"
                            />
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-gray-600 mb-1">
                              وقت انتهاء مخصص للكورس (اختياري)
                            </label>
                            <DateTimeControl
                              compact
                              value={existing?.endsAt}
                              onChange={(nextIso) =>
                                updateCourseOffer(
                                  course.slug,
                                  { endsAt: nextIso },
                                  course.price
                                )
                              }
                            />
                            <div className="mt-1 flex flex-wrap gap-1">
                              <button
                                type="button"
                                onClick={() =>
                                  updateCourseOffer(
                                    course.slug,
                                    { endsAt: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString() },
                                    course.price
                                  )
                                }
                                className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
                              >
                                +24 ساعة
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  updateCourseOffer(
                                    course.slug,
                                    { endsAt: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString() },
                                    course.price
                                  )
                                }
                                className="rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-bold text-blue-700 hover:bg-blue-100 cursor-pointer"
                              >
                                +3 أيام
                              </button>
                              {existing?.endsAt && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    updateCourseOffer(course.slug, { endsAt: null }, course.price)
                                  }
                                  className="rounded bg-gray-100 px-1.5 py-0.5 text-[10px] font-bold text-gray-600 hover:bg-gray-200 cursor-pointer"
                                >
                                  مسح
                                </button>
                              )}
                            </div>
                          </div>

                          <div>
                            <label className="block text-[11px] font-bold text-gray-600 mb-1">
                              ملاحظة العرض (اختياري)
                            </label>
                            <input
                              type="text"
                              value={existing?.note ?? ""}
                              onChange={(e) =>
                                updateCourseOffer(
                                  course.slug,
                                  { note: e.target.value },
                                  course.price
                                )
                              }
                              placeholder="مثال: يشمل شهادة معتمدة"
                              className="w-full rounded-xl border border-gray-300 bg-white p-2 text-xs"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Sticky Save Footer */}
          <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
            <button
              type="button"
              disabled={saving}
              onClick={() => handleSaveSettings()}
              className="inline-flex items-center gap-2 rounded-2xl bg-[var(--gsm-blue)] px-7 py-3.5 text-sm font-black text-white shadow-lg hover:opacity-95 transition disabled:opacity-50 cursor-pointer"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? "جارٍ الحفظ والتحديث..." : "حفظ ونشر إعدادات العروض الآن"}</span>
            </button>
          </div>
        </div>
      ) : (
        /* SUB-TAB B: DISCOUNT ALERT LEADS CRM */
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="rounded-2xl border border-gray-200 bg-white p-4">
              <span className="text-xs font-bold text-gray-500">إجمالي المسجلين للتنبيهات</span>
              <p className="mt-1 text-2xl font-black text-[var(--gsm-navy)]">{leads.length}</p>
            </div>
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-4">
              <span className="text-xs font-bold text-amber-800">🆕 طلبات جديدة بانتظار التنبيه</span>
              <p className="mt-1 text-2xl font-black text-amber-900">
                {leads.filter((l) => l.status === "new").length}
              </p>
            </div>
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
              <span className="text-xs font-bold text-emerald-700">✅ تم الحجز / التواصل</span>
              <p className="mt-1 text-2xl font-black text-emerald-800">
                {leads.filter((l) => l.status !== "new").length}
              </p>
            </div>
          </div>

          {/* Search & Filter Bar */}
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="h-4 w-4 text-gray-400 absolute start-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={leadSearch}
                onChange={(e) => setLeadSearch(e.target.value)}
                placeholder="ابحث بالاسم، رقم الهاتف، أو اسم الكورس..."
                className="w-full rounded-xl border border-gray-300 bg-white py-2.5 ps-10 pe-3 text-sm outline-none focus:border-[var(--gsm-blue)]"
              />
            </div>

            <select
              value={leadFilter}
              onChange={(e) => setLeadFilter(e.target.value as typeof leadFilter)}
              className="rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-bold text-gray-700 outline-none"
            >
              <option value="all">عرض الكل ({leads.length})</option>
              <option value="new">🆕 جديد</option>
              <option value="contacted">📞 تم التواصل</option>
              <option value="converted">✅ تم الحجز</option>
            </select>
          </div>

          {filteredLeads.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-gray-300 bg-gray-50 p-12 text-center text-gray-500">
              <BellRing className="h-10 w-10 mx-auto text-gray-300 mb-3" />
              <p className="text-sm font-bold">لا توجد طلبات مسجلة في هذا التصنيف حتى الآن</p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredLeads.map((lead) => {
                const activeOffer = courseOfferMap.get(lead.course_slug);
                const currentOfferPrice =
                  settings.hasActiveOffers && activeOffer?.enabled && activeOffer.offerPrice > 0
                    ? activeOffer.offerPrice
                    : null;

                const waText = currentOfferPrice
                  ? `أهلاً ${lead.full_name} 👋، معك أكاديمية GSM مصر — كنت قد سجلت معنا ليصلك إشعار عند نزول خصم كبير على "${lead.course_title}"، ويسعدنا إبلاغك أن الكورس عليه الآن عرض خاص بسعر ${currentOfferPrice} جنيه بدلاً من ${lead.official_price} جنيه لفترة محدودة! هل تحب حجز مقعدك؟`
                  : `أهلاً ${lead.full_name} 👋، معك أكاديمية GSM مصر بخصوص تسجيلك في تنبيهات العروض على "${lead.course_title}".`;

                return (
                  <div
                    key={lead.id}
                    className="rounded-2xl border border-gray-200 bg-white p-4 shadow-xs transition"
                  >
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="space-y-1.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <h4 className="font-black text-base text-[var(--gsm-navy)]">
                            {lead.full_name}
                          </h4>
                          {currentOfferPrice && (
                            <span className="rounded-full bg-red-50 border border-red-200 px-2.5 py-0.5 text-[11px] font-black text-red-700">
                              🔥 يوجد عرض حالي: {currentOfferPrice} ج.م
                            </span>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-600">
                          <span className="font-bold text-[var(--gsm-blue)]">
                            📚 {lead.course_title}
                          </span>
                          <span>
                            • السعر وقت التسجيل: <b>{lead.official_price} ج.م</b>
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-3 text-xs text-gray-500">
                          <span dir="ltr" className="font-mono font-bold text-gray-800">
                            {lead.phone}
                          </span>
                          <span>
                            • يفضّل:{" "}
                            {lead.preferred_contact === "whatsapp"
                              ? "واتساب"
                              : lead.preferred_contact === "call"
                                ? "اتصال"
                                : "واتساب أو اتصال"}
                          </span>
                          <span>
                            • {new Date(lead.created_at).toLocaleDateString("ar-EG")}
                          </span>
                        </div>

                        {lead.notes && (
                          <p className="text-xs text-gray-600 bg-gray-50 rounded-lg px-2.5 py-1.5">
                            📝 {lead.notes}
                          </p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2">
                        <select
                          value={lead.status}
                          onChange={(e) =>
                            handleLeadStatusChange(
                              lead.id,
                              e.target.value as OfferPriceLead["status"]
                            )
                          }
                          className="rounded-xl border border-gray-200 bg-gray-50 px-3 py-2 text-xs font-bold text-gray-800 outline-none cursor-pointer"
                        >
                          <option value="new">🆕 جديد</option>
                          <option value="contacted">📞 تم التواصل</option>
                          <option value="converted">✅ تم الحجز</option>
                        </select>

                        <a
                          href={`https://wa.me/${cleanWaPhone(lead.phone)}?text=${encodeURIComponent(
                            waText
                          )}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1.5 rounded-xl bg-emerald-600 px-3.5 py-2 text-xs font-bold text-white hover:bg-emerald-700 transition"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>إبلاغه بالعرض واتساب</span>
                        </a>

                        <a
                          href={`tel:${lead.phone}`}
                          className="inline-flex items-center gap-1 rounded-xl bg-blue-50 px-3 py-2 text-xs font-bold text-blue-700 hover:bg-blue-100 transition"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>اتصال</span>
                        </a>

                        <button
                          type="button"
                          disabled={deletingLeadId === lead.id}
                          onClick={() => handleDeleteLead(lead.id)}
                          className="rounded-xl bg-red-50 p-2 text-red-600 hover:bg-red-100 transition cursor-pointer"
                          title="حذف"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
