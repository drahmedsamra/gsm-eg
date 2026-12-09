"use client";

import { useState, useEffect, useCallback } from "react";
import {
  Users,
  RefreshCw,
  Phone,
  MessageCircle,
  Trash2,
  AlertCircle,
  Search,
  CheckCircle2,
  X,
} from "lucide-react";

export interface LeadItem {
  id: string;
  full_name: string;
  phone: string;
  created_at?: string;
  course?: string;
  branch?: string;
  message?: string;
  source?: "contact_form" | "offers_alert" | "db";
}

export function AdminLeadsManager() {
  const [leads, setLeads] = useState<LeadItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const fetchLeads = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/leads", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) {
        setLeads(data.leads || []);
      } else {
        setFeedback({ type: "error", text: data.error || "فشل تحميل طلبات الحجز" });
      }
    } catch {
      setFeedback({ type: "error", text: "تعذر الاتصال بالخادم لجلب الطلبات" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/leads", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data.success) {
          setLeads(data.leads || []);
        } else {
          setFeedback({ type: "error", text: data.error || "فشل تحميل طلبات الحجز" });
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setFeedback({ type: "error", text: "تعذر الاتصال بالخادم لجلب الطلبات" });
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const handleDelete = async (id: string) => {
    if (!confirm("هل أنت متأكد من حذف هذا الطلب؟")) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/leads?id=${encodeURIComponent(id)}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setLeads((prev) => prev.filter((l) => l.id !== id));
        setFeedback({ type: "success", text: "تم حذف الطلب بنجاح" });
        setTimeout(() => setFeedback(null), 3000);
      } else {
        setFeedback({ type: "error", text: data.error || "فشل حذف الطلب" });
      }
    } catch {
      setFeedback({ type: "error", text: "تعذر الاتصال بالخادم" });
    } finally {
      setDeletingId(null);
    }
  };

  const getCleanPhone = (phone: string) => {
    let clean = phone.replace(/[^0-9+]/g, "");
    if (clean.startsWith("01")) {
      clean = "2" + clean;
    }
    return clean;
  };

  const filteredLeads = leads.filter((l) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      (l.full_name && l.full_name.toLowerCase().includes(q)) ||
      (l.phone && l.phone.includes(q)) ||
      (l.course && l.course.toLowerCase().includes(q)) ||
      (l.branch && l.branch.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6 animate-fadeIn" dir="rtl">
      {/* Top Banner */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-gradient-to-r from-emerald-50/70 to-teal-50/50 p-5 rounded-2xl border border-emerald-100">
        <div>
          <h2 className="text-xl font-black text-[var(--gsm-navy)] flex items-center gap-2">
            <Users className="h-5 w-5 text-emerald-600" />
            <span>طلبات الحجز واستفسارات العملاء (Leads)</span>
            <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-black text-emerald-800">
              {leads.length}
            </span>
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            سجل الطلاب والعملاء من جميع نماذج التواصل والعروض في الموقع مع إمكانية الاتصال أو مراسلتهم واتساب فورياً
          </p>
        </div>

        <button
          type="button"
          onClick={fetchLeads}
          disabled={loading}
          className="inline-flex items-center justify-center gap-2 rounded-xl border border-gray-300 bg-white px-4 py-2.5 text-xs font-bold text-gray-700 hover:bg-gray-50 transition cursor-pointer shrink-0 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-emerald-600" : ""}`} />
          <span>تحديث السجل</span>
        </button>
      </div>

      {/* Feedback Notification */}
      {feedback && (
        <div
          className={`flex items-center justify-between gap-3 rounded-2xl p-4 text-sm font-bold animate-fadeIn ${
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

      {/* Search Bar */}
      <div className="relative">
        <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
        <input
          type="text"
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          placeholder="ابحث بالاسم، رقم الهاتف، الكورس، أو الفرع..."
          className="w-full rounded-2xl border border-gray-300 py-3 pr-12 pl-10 text-sm font-medium outline-none transition focus:border-[var(--gsm-blue)] focus:ring-2 focus:ring-blue-100"
        />
        {searchQuery && (
          <button
            type="button"
            onClick={() => setSearchQuery("")}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 p-1"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Leads List */}
      {loading && leads.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-gray-50 p-12 text-center">
          <RefreshCw className="mx-auto h-8 w-8 animate-spin text-emerald-600 mb-3" />
          <p className="text-sm font-bold text-gray-600">جارٍ جلب طلبات الحجز من قاعدة البيانات...</p>
        </div>
      ) : filteredLeads.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-12 text-center">
          <Users className="mx-auto h-10 w-10 text-gray-300 mb-3" />
          <p className="text-base font-bold text-gray-700">لا توجد طلبات حجز حالياً</p>
          <p className="text-xs text-gray-400 mt-1">
            عندما يقوم أي زائر بملء فورم التواصل في الموقع، ستظهر بياناته هنا فورياً
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white shadow-sm">
          <table className="w-full text-right text-sm">
            <thead className="bg-gray-50 text-xs font-bold text-gray-600 border-b border-gray-200">
              <tr>
                <th className="py-3.5 px-4">العميل والتفاصيل</th>
                <th className="py-3.5 px-4">رقم الهاتف</th>
                <th className="py-3.5 px-4">التاريخ</th>
                <th className="py-3.5 px-4 text-center">تواصل سريع</th>
                <th className="py-3.5 px-4 text-center">حذف</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100 font-medium">
              {filteredLeads.map((lead) => {
                const cleanPhone = getCleanPhone(lead.phone);
                const coursePart = lead.course ? ` (${lead.course})` : "";
                const waUrl = `https://wa.me/${cleanPhone}?text=${encodeURIComponent(
                  `مرحباً ${lead.full_name}، نتواصل معك من أكاديمية جي اس ام مصر بخصوص استفسارك${coursePart}.`
                )}`;

                return (
                  <tr key={lead.id} className="hover:bg-emerald-50/20 transition-colors">
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-gray-900">{lead.full_name}</span>
                        {lead.source === "offers_alert" ? (
                          <span className="rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-bold text-amber-800">
                            صفحة العروض
                          </span>
                        ) : (
                          <span className="rounded-full bg-blue-50 px-2 py-0.5 text-[10px] font-bold text-[var(--gsm-blue)]">
                            نموذج الحجز
                          </span>
                        )}
                      </div>

                      {(lead.course || lead.branch) && (
                        <div className="mt-1 flex flex-wrap gap-2 text-xs text-gray-600">
                          {lead.course && <span className="font-bold text-[var(--gsm-navy)]">📚 {lead.course}</span>}
                          {lead.branch && <span className="text-gray-500">📍 {lead.branch}</span>}
                        </div>
                      )}

                      {lead.message && (
                        <p className="mt-1 text-xs text-gray-500 bg-gray-50 rounded-lg px-2 py-1 max-w-md">
                          💬 {lead.message}
                        </p>
                      )}
                    </td>

                    <td className="py-3.5 px-4 font-mono font-bold text-xs text-gray-700" dir="ltr">
                      {lead.phone}
                    </td>

                    <td className="py-3.5 px-4 text-xs text-gray-500 font-mono whitespace-nowrap">
                      {lead.created_at
                        ? new Date(lead.created_at).toLocaleDateString("ar-EG")
                        : "-"}
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <div className="flex items-center justify-center gap-2">
                        <a
                          href={waUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 rounded-lg bg-emerald-500 px-3 py-1.5 text-xs font-bold text-white hover:bg-emerald-600 transition shadow-2xs"
                          title="محادثة واتساب"
                        >
                          <MessageCircle className="h-3.5 w-3.5" />
                          <span>واتساب</span>
                        </a>

                        <a
                          href={`tel:${lead.phone}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-gray-200 bg-white px-2.5 py-1.5 text-xs font-bold text-gray-700 hover:bg-gray-100 transition shadow-2xs"
                          title="اتصال هاتفي"
                        >
                          <Phone className="h-3.5 w-3.5" />
                          <span>اتصال</span>
                        </a>
                      </div>
                    </td>

                    <td className="py-3.5 px-4 text-center">
                      <button
                        type="button"
                        disabled={deletingId === lead.id}
                        onClick={() => handleDelete(lead.id)}
                        className="p-1.5 text-gray-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer disabled:opacity-50"
                        title="حذف الطلب"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
