"use client";

import { useState, useEffect, useCallback, useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  BookOpen,
  Plus,
  Edit,
  Trash2,
  ExternalLink,
  RefreshCw,
  CheckCircle2,
  AlertCircle,
  X,
  Check,
  Copy,
  Search,
  Eye,
  EyeOff,
  Coins,
  Clock,
  Camera,
  UploadCloud,
  Home,
} from "lucide-react";
import { supabase } from "@/lib/supabase";
import { convertImageToWebp } from "@/lib/imageWebp";

export interface CourseDbItem {
  id: string;
  slug: string;
  title: string;
  short_description?: string;
  long_description?: string;
  thumbnail?: string | null;
  price: number;
  duration?: string;
  published: boolean;
  featured_on_home?: boolean;
  created_at?: string;
}

export function AdminCoursesManager() {
  const [courses, setCourses] = useState<CourseDbItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(null);

  // Add / Edit Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingCourse, setEditingCourse] = useState<CourseDbItem | null>(null);
  const [isSaving, setIsSaving] = useState(false);

  // Delete State
  const [deletingCourse, setDeletingCourse] = useState<CourseDbItem | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  // RLS SQL Helper Banner
  const [showRlsHelper, setShowRlsHelper] = useState(false);
  const [copiedSql, setCopiedSql] = useState(false);

  // Form inputs
  const [form, setForm] = useState({
    title: "",
    slug: "",
    short_description: "",
    long_description: "",
    price: "",
    duration: "30 ساعة تدريبية",
    thumbnail: "",
    published: true,
    featured_on_home: false,
  });

  const fetchCourses = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/courses", { cache: "no-store" });
      const data = await res.json();
      if (res.ok && data.success) {
        setCourses(data.courses || []);
      } else {
        setFeedback({ type: "error", text: data.error || "فشل تحميل الكورسات" });
      }
    } catch {
      setFeedback({ type: "error", text: "تعذر الاتصال بالخادم لجلب الكورسات" });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/admin/courses", { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data.success) {
          setCourses(data.courses || []);
        } else {
          setFeedback({ type: "error", text: data.error || "فشل تحميل الكورسات" });
        }
        setLoading(false);
      })
      .catch(() => {
        if (!active) return;
        setFeedback({ type: "error", text: "تعذر الاتصال بالخادم لجلب الكورسات" });
        setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Image Upload State
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [imageUploading, setImageUploading] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [showManualUrl, setShowManualUrl] = useState(false);

  const uploadFile = async (file: File) => {
    if (file.size > 5 * 1024 * 1024) {
      setUploadError("حجم الصورة كبير جداً، يرجى اختيار صورة أقل من 5 ميجابايت");
      return;
    }

    setImageUploading(true);
    setUploadError(null);

    const safeSlug = (form.slug || "course").replace(/[^a-zA-Z0-9-_]/g, "");
    const fileName = `courses/${safeSlug}-${Date.now()}.webp`;

    try {
      const webpFile = await convertImageToWebp(file, { maxWidth: 1200, quality: 0.84 });
      const { error } = await supabase.storage
        .from("certificates")
        .upload(fileName, webpFile, {
          upsert: true,
          contentType: "image/webp",
          cacheControl: "3600",
        });

      if (error) {
        console.error("Storage upload error:", error);
        setUploadError("فشل رفع الصورة إلى الخادم: " + error.message);
      } else {
        const { data } = supabase.storage.from("certificates").getPublicUrl(fileName);
        if (data?.publicUrl) {
          setForm((prev) => ({ ...prev, thumbnail: data.publicUrl }));
        }
      }
    } catch (err) {
      console.error(err);
      setUploadError("حدث خطأ غير متوقع أثناء رفع الصورة");
    } finally {
      setImageUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleImageFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await uploadFile(file);
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith("image/")) {
      await uploadFile(file);
    }
  };

  const handleOpenAdd = () => {
    setEditingCourse(null);
    setUploadError(null);
    setShowManualUrl(false);
    setForm({
      title: "",
      slug: "",
      short_description: "",
      long_description: "",
      price: "5000",
      duration: "32 ساعة تدريبية",
      thumbnail: "",
      published: true,
      featured_on_home: false,
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (c: CourseDbItem) => {
    setEditingCourse(c);
    setUploadError(null);
    setShowManualUrl(false);
    setForm({
      title: c.title || "",
      slug: c.slug || "",
      short_description: c.short_description || "",
      long_description: c.long_description || "",
      price: String(c.price || 0),
      duration: c.duration || "30 ساعة تدريبية",
      thumbnail: c.thumbnail || "",
      published: c.published !== false,
      featured_on_home: Boolean(c.featured_on_home),
    });
    setIsModalOpen(true);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.title.trim() || !form.slug.trim()) {
      alert("اسم الكورس والرابط (Slug) حقول إجبارية");
      return;
    }

    const otherFeaturedCount = courses.filter(
      (c) =>
        Boolean(c.featured_on_home) &&
        c.id !== editingCourse?.id &&
        c.slug !== editingCourse?.slug
    ).length;

    if (form.featured_on_home && otherFeaturedCount >= 3) {
      alert("الحد الأقصى 3 كورسات فقط في الصفحة الرئيسية! ألغِ ظهور أحد الكورسات الأخرى أولاً.");
      return;
    }

    setIsSaving(true);
    setFeedback(null);

    const payload = {
      id: editingCourse?.id,
      title: form.title.trim(),
      slug: form.slug.trim().toLowerCase().replace(/\s+/g, "-"),
      short_description: form.short_description.trim(),
      long_description: form.long_description.trim(),
      price: Number(form.price) || 0,
      duration: form.duration.trim(),
      thumbnail: form.thumbnail.trim() || null,
      published: form.published,
      featured_on_home: form.featured_on_home,
    };

    try {
      const isEdit = Boolean(editingCourse);
      const res = await fetch("/api/admin/courses", {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setIsModalOpen(false);
        if (data.course) {
          setCourses((prev) => {
            if (isEdit) {
              return prev.map((c) =>
                c.id === data.course.id || c.slug === data.course.slug ? data.course : c
              );
            }
            return [...prev, data.course];
          });
        }
        setFeedback({
          type: "success",
          text: isEdit ? "تم تحديث بيانات الكورس بنجاح!" : "تمت إضافة الكورس الجديد بنجاح!",
        });
        fetchCourses();
      } else {
        if (data.code === "42501" || (data.error && data.error.includes("row-level security"))) {
          setShowRlsHelper(true);
        }
        setFeedback({ type: "error", text: data.error || "حدث خطأ أثناء الحفظ" });
      }
    } catch {
      setFeedback({ type: "error", text: "فشل إرسال البيانات إلى الخادم" });
    } finally {
      setIsSaving(false);
    }
  };

  // Quick Toggle Published
  const handleTogglePublish = async (course: CourseDbItem) => {
    try {
      const newStatus = !course.published;
      const res = await fetch("/api/admin/courses", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: course.id, published: newStatus }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCourses((prev) =>
          prev.map((c) => (c.id === course.id ? { ...c, published: newStatus } : c))
        );
        setFeedback({
          type: "success",
          text: newStatus
            ? `تم تفعيل عرض كورس (${course.title}) في الموقع`
            : `تم إخفاء كورس (${course.title}) مؤقتاً من الموقع`,
        });
        setTimeout(() => setFeedback(null), 3000);
      } else {
        if (data.code === "42501" || (data.error && data.error.includes("row-level security"))) {
          setShowRlsHelper(true);
        }
        setFeedback({ type: "error", text: data.error || "فشل تغيير حالة الكورس" });
      }
    } catch {
      setFeedback({ type: "error", text: "تعذر الاتصال بالخادم" });
    }
  };

  // Quick Toggle Featured on Homepage (Max 3)
  const handleToggleFeaturedOnHome = async (course: CourseDbItem) => {
    const nextValue = !course.featured_on_home;
    const currentFeaturedCount = courses.filter((c) => Boolean(c.featured_on_home)).length;

    if (nextValue && currentFeaturedCount >= 3) {
      setFeedback({
        type: "error",
        text: "الحد الأقصى 3 كورسات فقط في الصفحة الرئيسية! ألغِ ظهور أحد الكورسات الأخرى من الرئيسية أولاً.",
      });
      return;
    }

    try {
      const res = await fetch("/api/admin/courses", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: course.id,
          slug: course.slug,
          featured_on_home: nextValue,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCourses((prev) =>
          prev.map((c) =>
            c.id === course.id || c.slug === course.slug
              ? { ...c, featured_on_home: nextValue }
              : c
          )
        );
        setFeedback({
          type: "success",
          text: nextValue
            ? `تم تثبيت كورس (${course.title}) للظهور في الصفحة الرئيسية`
            : `تمت إزالة كورس (${course.title}) من الصفحة الرئيسية (سيظل متاحاً في صفحة الكورسات)`,
        });
        setTimeout(() => setFeedback(null), 3500);
      } else {
        setFeedback({ type: "error", text: data.error || "فشل تحديث حالة الظهور في الرئيسية" });
      }
    } catch {
      setFeedback({ type: "error", text: "تعذر الاتصال بالخادم" });
    }
  };

  // Delete Course
  const handleConfirmDelete = async () => {
    if (!deletingCourse) return;
    setIsDeleting(true);

    try {
      const res = await fetch(`/api/admin/courses?id=${deletingCourse.id}`, {
        method: "DELETE",
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCourses((prev) => prev.filter((c) => c.id !== deletingCourse.id));
        setDeletingCourse(null);
        setFeedback({ type: "success", text: `تم حذف كورس (${deletingCourse.title}) بنجاح` });
        setTimeout(() => setFeedback(null), 3500);
      } else {
        if (data.code === "42501" || (data.error && data.error.includes("row-level security"))) {
          setShowRlsHelper(true);
        }
        setFeedback({ type: "error", text: data.error || "فشل حذف الكورس" });
      }
    } catch {
      setFeedback({ type: "error", text: "تعذر الاتصال بالخادم لحذف الكورس" });
    } finally {
      setIsDeleting(false);
    }
  };

  const copyRlsSql = () => {
    const sql = `ALTER TABLE courses DISABLE ROW LEVEL SECURITY;\nALTER TABLE leads DISABLE ROW LEVEL SECURITY;`;
    navigator.clipboard.writeText(sql);
    setCopiedSql(true);
    setTimeout(() => setCopiedSql(false), 3000);
  };

  const featuredCount = courses.filter((c) => Boolean(c.featured_on_home)).length;

  const filteredCourses = courses.filter((c) => {
    if (!searchQuery.trim()) return true;
    const q = searchQuery.toLowerCase().trim();
    return (
      c.title.toLowerCase().includes(q) ||
      c.slug.toLowerCase().includes(q) ||
      (c.short_description && c.short_description.toLowerCase().includes(q))
    );
  });

  return (
    <div className="space-y-6 animate-fadeIn" dir="rtl">
      {/* Top Banner / Actions */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-4 bg-gradient-to-r from-blue-50/70 to-indigo-50/50 p-5 rounded-2xl border border-blue-100">
        <div>
          <h2 className="text-xl font-black text-[var(--gsm-navy)] flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-[var(--gsm-blue)]" />
            <span>إدارة وتعديل الكورسات التدريبية</span>
          </h2>
          <p className="text-xs text-gray-500 mt-1">
            عدّل الأسعار، الخصومات، مدد التدريب، أو حدد حتى 3 كورسات للظهور في الصفحة الرئيسية
          </p>
          <div className="mt-2 inline-flex flex-wrap items-center gap-2">
            <span
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold border ${
                featuredCount > 0
                  ? "bg-white text-[var(--gsm-navy)] border-blue-200"
                  : "bg-amber-50 text-amber-800 border-amber-200"
              }`}
            >
              <Home className="h-3.5 w-3.5 text-[var(--gsm-blue)]" />
              <span>
                الظهور في الرئيسية: {featuredCount} / 3
              </span>
            </span>
            {featuredCount === 0 && (
              <span className="text-[11px] font-medium text-gray-500">
                (تلقائياً يتم عرض أول 3 كورسات منشورة حتى تحدد اختياراتك)
              </span>
            )}
          </div>
        </div>

        <button
          type="button"
          onClick={handleOpenAdd}
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-[var(--gsm-blue)] px-5 py-3 text-sm font-bold text-white shadow-md hover:opacity-90 transition cursor-pointer shrink-0"
        >
          <Plus className="h-4 w-4" />
          <span>إضافة كورس جديد</span>
        </button>
      </div>

      {/* RLS Helper Banner (Shown if Supabase policy prevents direct edits) */}
      {showRlsHelper && (
        <div className="rounded-2xl border border-amber-200 bg-amber-50 p-5 text-amber-900 animate-fadeIn">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 font-bold text-sm text-amber-800">
              <AlertCircle className="h-5 w-5 text-amber-600 shrink-0" />
              <span>تفعيل صلاحية التعديل في سوبابيز (مرة واحدة فقط)</span>
            </div>
            <button
              type="button"
              onClick={() => setShowRlsHelper(false)}
              className="text-amber-500 hover:text-amber-800 p-1"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
          <p className="text-xs text-amber-800 mt-2 leading-relaxed">
            لحفظ تعديلات الكورسات بنجاح، افتح **SQL Editor** في لوحة تحكم سوبابيز الخاصة بك، وشغّل هذا السطر لمرة واحدة فقط لتمكين الإضافة والتعديل:
          </p>
          <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-amber-100/80 p-3 font-mono text-xs text-amber-950">
            <code>ALTER TABLE courses DISABLE ROW LEVEL SECURITY;</code>
            <button
              type="button"
              onClick={copyRlsSql}
              className="inline-flex items-center gap-1 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-bold text-white hover:bg-amber-700 transition cursor-pointer shrink-0"
            >
              {copiedSql ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>تم النسخ!</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>نسخ SQL</span>
                </>
              )}
            </button>
          </div>
        </div>
      )}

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

      {/* Search and Refresh bar */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        <div className="relative flex-1">
          <Search className="absolute right-4 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="ابحث باسم الكورس، أو الرابط (slug)..."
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

        <button
          type="button"
          onClick={fetchCourses}
          disabled={loading}
          title="تحديث قائمة الكورسات"
          className="inline-flex items-center justify-center gap-2 rounded-2xl border border-gray-300 bg-white px-4 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 transition cursor-pointer shrink-0 disabled:opacity-50"
        >
          <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin text-[var(--gsm-blue)]" : ""}`} />
          <span>تحديث</span>
        </button>
      </div>

      {/* Courses Cards / Table */}
      {loading && courses.length === 0 ? (
        <div className="rounded-2xl border border-gray-100 bg-gray-50 p-12 text-center">
          <RefreshCw className="mx-auto h-8 w-8 animate-spin text-[var(--gsm-blue)] mb-3" />
          <p className="text-sm font-bold text-gray-600">جارٍ جلب الكورسات من قاعدة البيانات...</p>
        </div>
      ) : filteredCourses.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-gray-200 bg-gray-50/50 p-12 text-center">
          <BookOpen className="mx-auto h-10 w-10 text-gray-300 mb-3" />
          <p className="text-base font-bold text-gray-700">لم يتم العثور على كورسات</p>
          <p className="text-xs text-gray-400 mt-1">
            {searchQuery
              ? "جرّب البحث بكلمة أو رابط مختلف"
              : "لا توجد كورسات مسجلة، اضغط على زر 'إضافة كورس جديد' بالأعلى"}
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {filteredCourses.map((c) => {
            return (
              <div
                key={c.id || c.slug}
                className="flex flex-col md:flex-row items-stretch md:items-center justify-between gap-4 p-5 rounded-2xl border border-gray-200 bg-white hover:border-blue-200 transition-all shadow-xs hover:shadow-md"
              >
                {/* Right: Info */}
                <div className="flex items-start gap-4">
                  <div className="relative h-20 w-28 shrink-0 overflow-hidden rounded-xl border border-gray-200 bg-gray-100 hidden sm:block">
                    {c.thumbnail ? (
                      <Image
                        src={c.thumbnail}
                        alt={c.title}
                        fill
                        className="object-cover"
                        unoptimized
                      />
                    ) : (
                      <div className="flex h-full w-full items-center justify-center text-gray-400">
                        <BookOpen className="h-6 w-6" />
                      </div>
                    )}
                  </div>

                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-extrabold text-gray-900 text-lg">{c.title}</h3>
                      <button
                        type="button"
                        onClick={() => handleTogglePublish(c)}
                        title={c.published ? "انقر لإخفاء الكورس من الموقع" : "انقر لنشر الكورس"}
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold cursor-pointer transition ${
                          c.published
                            ? "bg-emerald-50 text-emerald-700 border border-emerald-200 hover:bg-emerald-100"
                            : "bg-gray-100 text-gray-500 border border-gray-200 hover:bg-gray-200"
                        }`}
                      >
                        {c.published ? (
                          <>
                            <Eye className="h-3 w-3 text-emerald-600" />
                            <span>معروض في الموقع</span>
                          </>
                        ) : (
                          <>
                            <EyeOff className="h-3 w-3 text-gray-400" />
                            <span>مسودة / مخفي</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleToggleFeaturedOnHome(c)}
                        title={
                          c.featured_on_home
                            ? "انقر لإزالة الكورس من الصفحة الرئيسية"
                            : "انقر لتثبيت الكورس في الصفحة الرئيسية (حد أقصى 3)"
                        }
                        className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-bold cursor-pointer transition border ${
                          c.featured_on_home
                            ? "bg-blue-50 text-[var(--gsm-blue)] border-blue-200 hover:bg-blue-100"
                            : "bg-gray-50 text-gray-500 border-gray-200 hover:bg-gray-100"
                        }`}
                      >
                        <Home
                          className={`h-3 w-3 ${
                            c.featured_on_home ? "text-[var(--gsm-blue)]" : "text-gray-400"
                          }`}
                        />
                        <span>
                          {c.featured_on_home ? "ظاهر في الرئيسية" : "إظهار في الرئيسية"}
                        </span>
                      </button>
                    </div>

                    <p className="text-xs text-gray-500 font-mono">
                      الرابط: <span className="text-[var(--gsm-blue)]">/courses/{c.slug}</span>
                    </p>

                    <div className="flex flex-wrap items-center gap-3 pt-1 text-xs text-gray-600">
                      <span className="flex items-center gap-1 font-bold text-gray-900 bg-blue-50 px-2.5 py-0.5 rounded-lg border border-blue-100 text-sm">
                        <Coins className="h-3.5 w-3.5 text-[var(--gsm-blue)]" />
                        <span>{c.price.toLocaleString()} ج.م</span>
                      </span>

                      {c.duration && (
                        <span className="flex items-center gap-1 text-gray-500">
                          <Clock className="h-3.5 w-3.5" />
                          <span>{c.duration}</span>
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* Left: Actions */}
                <div className="flex items-center justify-end gap-2 shrink-0 pt-3 md:pt-0 border-t md:border-t-0 border-gray-100">
                  <Link
                    href={`/courses/${c.slug}`}
                    target="_blank"
                    className="inline-flex items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-3.5 py-2 text-xs font-bold text-gray-700 hover:bg-gray-50 hover:text-[var(--gsm-blue)] transition"
                    title="معاينة صفحة الكورس على الموقع"
                  >
                    <ExternalLink className="h-3.5 w-3.5" />
                    <span>معاينة</span>
                  </Link>

                  <button
                    type="button"
                    onClick={() => handleOpenEdit(c)}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-amber-50 border border-amber-200 px-4 py-2 text-xs font-bold text-amber-800 hover:bg-amber-100 transition cursor-pointer"
                  >
                    <Edit className="h-3.5 w-3.5" />
                    <span>تعديل السعر والبيانات</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeletingCourse(c)}
                    className="p-2 rounded-xl text-red-500 hover:text-red-700 hover:bg-red-50 transition cursor-pointer"
                    title="حذف الكورس"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* ADD / EDIT MODAL */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div
            className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-3xl bg-white p-6 sm:p-8 shadow-2xl border border-gray-200"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 border-b border-gray-100 mb-6">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-blue-50 text-[var(--gsm-blue)]">
                  <BookOpen className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="font-black text-lg text-gray-900">
                    {editingCourse ? "تعديل بيانات الكورس" : "إضافة كورس تدريبي جديد"}
                  </h3>
                  <p className="text-xs text-gray-500">
                    {editingCourse ? editingCourse.title : "أدخل تفاصيل الدورة والأسعار"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="p-2 rounded-xl text-gray-400 hover:text-gray-700 hover:bg-gray-100 transition cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleFormSubmit} className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  اسم الكورس بالعربية *
                </label>
                <input
                  type="text"
                  required
                  value={form.title}
                  onChange={(e) => {
                    const newTitle = e.target.value;
                    setForm((prev) => ({
                      ...prev,
                      title: newTitle,
                      // Auto slug if creating
                      slug: !editingCourse && !prev.slug ? newTitle.toLowerCase().replace(/\s+/g, "-") : prev.slug,
                    }));
                  }}
                  placeholder="مثال: كورس صيانة شاشات وباغات المحمول"
                  className="w-full rounded-xl border border-gray-300 p-3 text-sm font-bold outline-none focus:border-[var(--gsm-blue)] focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  رابط الكورس (Slug) بالإنجليزية *
                </label>
                <input
                  type="text"
                  required
                  dir="ltr"
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  placeholder="screen-repair-course"
                  className="w-full rounded-xl border border-gray-300 p-3 text-sm font-mono font-bold outline-none focus:border-[var(--gsm-blue)] focus:ring-2 focus:ring-blue-100"
                />
                <p className="text-[11px] text-gray-400 mt-1">
                  سيكون رابط الكورس: https://gsm-eg.com/courses/{form.slug || "example-course"}
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  السعر الرسمي للكورس (بالجنيه المصري) *
                </label>
                <input
                  type="number"
                  required
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  placeholder="5000"
                  className="w-full rounded-xl border border-gray-300 p-3 text-sm font-bold outline-none focus:border-[var(--gsm-blue)] focus:ring-2 focus:ring-blue-100"
                />
                <p className="text-[11px] text-gray-400 mt-1">
                  تُدار الخصومات المؤقتة والعروض من تبويب «العروض والخصومات».
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  مدة التدريب (Duration)
                </label>
                <input
                  type="text"
                  value={form.duration}
                  onChange={(e) => setForm({ ...form, duration: e.target.value })}
                  placeholder="مثال: 32 ساعة تدريبية"
                  className="w-full rounded-xl border border-gray-300 p-3 text-sm outline-none focus:border-[var(--gsm-blue)] focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  الوصف المختصر (يظهر في كارت الكورس بالصفحة الرئيسية)
                </label>
                <textarea
                  rows={2}
                  value={form.short_description}
                  onChange={(e) => setForm({ ...form, short_description: e.target.value })}
                  placeholder="وصف مختصر ومحفز للزائر..."
                  className="w-full rounded-xl border border-gray-300 p-3 text-sm outline-none focus:border-[var(--gsm-blue)] focus:ring-2 focus:ring-blue-100"
                />
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  التفاصيل والمحتوى الكامل للدورة (يظهر بصفحة الكورس)
                </label>
                <textarea
                  rows={4}
                  value={form.long_description}
                  onChange={(e) => setForm({ ...form, long_description: e.target.value })}
                  placeholder="محاور الدورة، ما سيتعلمه المتدرب، المميزات، شروط الالتحاق..."
                  className="w-full rounded-xl border border-gray-300 p-3 text-sm outline-none focus:border-[var(--gsm-blue)] focus:ring-2 focus:ring-blue-100"
                />
              </div>

              {/* Course Image Upload with Drag & Drop and Preview */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="block text-xs font-bold text-gray-700">
                    صورة غلاف الكورس (Thumbnail)
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowManualUrl(!showManualUrl)}
                    className="text-xs text-[var(--gsm-blue)] hover:underline cursor-pointer"
                  >
                    {showManualUrl ? "إخفاء إدخال الرابط" : "إدخال رابط صورة يدوياً"}
                  </button>
                </div>

                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/png,image/jpeg,image/webp,image/jpg"
                  className="hidden"
                  onChange={handleImageFileChange}
                />

                {uploadError && (
                  <div className="p-3 bg-red-50 text-red-700 border border-red-200 rounded-xl text-xs flex items-center justify-between">
                    <span className="flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      {uploadError}
                    </span>
                    <button
                      type="button"
                      onClick={() => setUploadError(null)}
                      className="text-red-500 hover:text-red-700 cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                )}

                {/* If image exists: preview with controls */}
                {form.thumbnail ? (
                  <div className="relative rounded-2xl border border-gray-200 bg-gray-50 p-3 overflow-hidden">
                    <div className="relative aspect-video w-full rounded-xl overflow-hidden bg-gray-900 border border-gray-200 shadow-inner group">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={form.thumbnail}
                        alt="Course Thumbnail"
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                      />
                      <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-3">
                        <button
                          type="button"
                          onClick={() => fileInputRef.current?.click()}
                          disabled={imageUploading}
                          className="px-4 py-2 bg-white text-gray-800 rounded-xl text-xs font-bold shadow-md hover:bg-gray-100 transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <Camera className="w-4 h-4 text-[var(--gsm-blue)]" />
                          <span>تغيير الصورة</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setForm((prev) => ({ ...prev, thumbnail: "" }))}
                          className="px-4 py-2 bg-red-600 text-white rounded-xl text-xs font-bold shadow-md hover:bg-red-700 transition flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                          <span>حذف الصورة</span>
                        </button>
                      </div>
                    </div>

                    <div className="mt-2.5 flex items-center justify-between text-xs text-gray-500">
                      <span className="flex items-center gap-1 text-emerald-600 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        تم تعيين صورة الكورس بنجاح
                      </span>
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        disabled={imageUploading}
                        className="text-[var(--gsm-blue)] font-bold hover:underline cursor-pointer"
                      >
                        {imageUploading ? "جارٍ الرفع..." : "استبدال بصورة أخرى"}
                      </button>
                    </div>
                  </div>
                ) : (
                  /* No image: Drag & Drop / Click to Upload Box */
                  <div
                    onClick={() => !imageUploading && fileInputRef.current?.click()}
                    onDragOver={(e) => {
                      e.preventDefault();
                      setIsDragging(true);
                    }}
                    onDragLeave={() => setIsDragging(false)}
                    onDrop={handleDrop}
                    className={`relative border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer select-none ${
                      isDragging
                        ? "border-[var(--gsm-blue)] bg-blue-50/60 scale-[0.99]"
                        : "border-gray-300 hover:border-[var(--gsm-blue)] bg-gray-50/50 hover:bg-blue-50/30"
                    }`}
                  >
                    {imageUploading ? (
                      <div className="py-4 flex flex-col items-center justify-center gap-2">
                        <RefreshCw className="w-8 h-8 text-[var(--gsm-blue)] animate-spin" />
                        <p className="text-sm font-bold text-gray-700">جارٍ رفع الصورة إلى الخادم السحابي...</p>
                        <p className="text-xs text-gray-400">يرجى الانتظار ثوانٍ معدودة</p>
                      </div>
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-2 py-2">
                        <div className="w-12 h-12 rounded-full bg-blue-100/80 text-[var(--gsm-blue)] flex items-center justify-center shadow-sm">
                          <UploadCloud className="w-6 h-6" />
                        </div>
                        <div>
                          <p className="text-sm font-bold text-gray-800">
                            اضغط هنا لاختيار صورة الكورس من جهازك
                          </p>
                          <p className="text-xs text-gray-500 mt-1">
                            أو اسحب الصورة وأفلتها هنا مباشرة (PNG, JPG, WEBP حتى 5MB)
                          </p>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Collapsible Manual URL input */}
                {showManualUrl && (
                  <div className="pt-1">
                    <input
                      type="url"
                      dir="ltr"
                      value={form.thumbnail}
                      onChange={(e) => setForm({ ...form, thumbnail: e.target.value })}
                      placeholder="https://... رابط صورة خارجي مباشر"
                      className="w-full rounded-xl border border-gray-300 p-2.5 text-xs outline-none focus:border-[var(--gsm-blue)] focus:ring-2 focus:ring-blue-100"
                    />
                  </div>
                )}
              </div>

              <div className="pt-2 space-y-2.5">
                <label className="flex items-center gap-2 text-sm font-bold text-gray-700 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.published}
                    onChange={(e) => setForm({ ...form, published: e.target.checked })}
                    className="h-4 w-4 rounded border-gray-300 text-[var(--gsm-blue)] focus:ring-[var(--gsm-blue)] cursor-pointer"
                  />
                  <span>نشر الكورس وتفعيله في الموقع فوراً</span>
                </label>

                <label className="flex items-center gap-2 text-sm font-bold text-[var(--gsm-navy)] cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={form.featured_on_home}
                    onChange={(e) =>
                      setForm({ ...form, featured_on_home: e.target.checked })
                    }
                    className="h-4 w-4 rounded border-gray-300 text-[var(--gsm-blue)] focus:ring-[var(--gsm-blue)] cursor-pointer"
                  />
                  <span>
                    إظهار في الصفحة الرئيسية (حد أقصى 3 كورسات — المحدد حالياً:{" "}
                    {featuredCount}/3)
                  </span>
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-5 border-t border-gray-100 mt-6">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="rounded-xl border border-gray-300 px-5 py-2.5 text-sm font-bold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
                >
                  إلغاء
                </button>

                <button
                  type="submit"
                  disabled={isSaving}
                  className="inline-flex items-center gap-2 rounded-xl bg-[var(--gsm-blue)] px-6 py-2.5 text-sm font-bold text-white hover:opacity-90 transition disabled:opacity-50 cursor-pointer shadow-sm"
                >
                  {isSaving ? (
                    <span>جارٍ الحفظ...</span>
                  ) : (
                    <>
                      <Check className="h-4 w-4" />
                      <span>{editingCourse ? "حفظ التعديلات" : "إضافة الكورس"}</span>
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DELETE CONFIRMATION MODAL */}
      {deletingCourse && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-fadeIn">
          <div
            className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl border border-gray-200 text-center"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mx-auto mb-4 inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-red-100 text-red-600">
              <Trash2 className="h-7 w-7" />
            </div>

            <h3 className="text-xl font-black text-gray-900 mb-2">
              تأكيد حذف الكورس
            </h3>

            <p className="text-sm text-gray-600 leading-relaxed mb-6">
              هل أنت متأكد من رغبتك في حذف دورة{" "}
              <strong className="text-gray-900">({deletingCourse.title})</strong> نهائياً من الموقع؟
            </p>

            <div className="flex items-center justify-center gap-3">
              <button
                type="button"
                onClick={() => setDeletingCourse(null)}
                className="flex-1 rounded-xl border border-gray-300 py-3 text-sm font-bold text-gray-700 hover:bg-gray-50 transition cursor-pointer"
              >
                إلغاء
              </button>

              <button
                type="button"
                disabled={isDeleting}
                onClick={handleConfirmDelete}
                className="flex-1 rounded-xl bg-red-600 py-3 text-sm font-bold text-white hover:bg-red-700 transition disabled:opacity-50 cursor-pointer shadow-sm"
              >
                {isDeleting ? "جارٍ الحذف..." : "نعم، احذف الكورس"}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
