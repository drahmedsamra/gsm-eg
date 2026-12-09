"use client";

import { useState, useEffect } from "react";
import { Clock } from "lucide-react";
import { useLocale } from "@/lib/i18n/LocaleProvider";

type OfferCountdownProps = {
  endsAt?: string | null;
  compact?: boolean;
  className?: string;
};

export function OfferCountdown({
  endsAt,
  compact = false,
  className = "",
}: OfferCountdownProps) {
  const { locale } = useLocale();
  const [timeLeft, setTimeLeft] = useState<{
    days: number;
    hours: number;
    minutes: number;
    seconds: number;
    expired: boolean;
  } | null>(null);

  useEffect(() => {
    if (!endsAt) {
      return;
    }

    const target = new Date(endsAt).getTime();
    if (Number.isNaN(target)) {
      return;
    }

    const calculateTime = () => {
      const diff = target - Date.now();
      if (diff <= 0) {
        setTimeLeft({ days: 0, hours: 0, minutes: 0, seconds: 0, expired: true });
        return;
      }

      const days = Math.floor(diff / (1000 * 60 * 60 * 24));
      const hours = Math.floor((diff / (1000 * 60 * 60)) % 24);
      const minutes = Math.floor((diff / 1000 / 60) % 60);
      const seconds = Math.floor((diff / 1000) % 60);
      setTimeLeft({ days, hours, minutes, seconds, expired: false });
    };

    calculateTime();
    const timer = setInterval(calculateTime, 1000);
    return () => clearInterval(timer);
  }, [endsAt]);

  if (!endsAt || !timeLeft || timeLeft.expired) {
    return null;
  }

  const pad = (n: number) => n.toString().padStart(2, "0");

  if (compact) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 rounded-lg bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-900 border border-amber-200/80 ${className}`}
        dir="ltr"
      >
        <Clock className="h-3.5 w-3.5 text-amber-600 shrink-0" />
        <span className="font-mono text-amber-800">
          {timeLeft.days > 0 ? `${timeLeft.days}d ` : ""}
          {pad(timeLeft.hours)}:{pad(timeLeft.minutes)}:{pad(timeLeft.seconds)}
        </span>
        <span className="text-[11px] text-amber-700" dir={locale === "ar" ? "rtl" : "ltr"}>
          {locale === "ar" ? "متبقي على العرض" : "left"}
        </span>
      </div>
    );
  }

  return (
    <div
      className={`rounded-2xl border border-red-200 bg-gradient-to-br from-red-50/80 via-orange-50/40 to-white p-4 text-center shadow-xs ${className}`}
      dir={locale === "ar" ? "rtl" : "ltr"}
    >
      <div className="flex items-center justify-center gap-2 text-xs font-bold text-red-700 mb-2.5">
        <Clock className="h-4 w-4 text-red-600" />
        <span>{locale === "ar" ? "ينتهي العرض الخاص خلال:" : "Special offer ends in:"}</span>
      </div>

      <div className="flex items-center justify-center gap-2 font-mono text-lg font-black text-gray-900" dir="ltr">
        {timeLeft.days > 0 && (
          <>
            <div className="flex flex-col items-center">
              <span className="rounded-xl bg-white px-3 py-1.5 shadow-xs border border-gray-200 text-[var(--gsm-navy)]">
                {pad(timeLeft.days)}
              </span>
              <span className="text-[10px] font-sans font-semibold text-gray-400 mt-1">
                {locale === "ar" ? "يوم" : "Days"}
              </span>
            </div>
            <span className="text-red-500 font-bold mb-4">:</span>
          </>
        )}

        <div className="flex flex-col items-center">
          <span className="rounded-xl bg-white px-3 py-1.5 shadow-xs border border-gray-200 text-[var(--gsm-navy)]">
            {pad(timeLeft.hours)}
          </span>
          <span className="text-[10px] font-sans font-semibold text-gray-400 mt-1">
            {locale === "ar" ? "ساعة" : "Hours"}
          </span>
        </div>

        <span className="text-red-500 font-bold mb-4">:</span>

        <div className="flex flex-col items-center">
          <span className="rounded-xl bg-white px-3 py-1.5 shadow-xs border border-gray-200 text-[var(--gsm-navy)]">
            {pad(timeLeft.minutes)}
          </span>
          <span className="text-[10px] font-sans font-semibold text-gray-400 mt-1">
            {locale === "ar" ? "دقيقة" : "Mins"}
          </span>
        </div>

        <span className="text-red-500 font-bold mb-4">:</span>

        <div className="flex flex-col items-center">
          <span className="rounded-xl bg-white px-3 py-1.5 shadow-xs border border-gray-200 text-red-600 animate-pulse">
            {pad(timeLeft.seconds)}
          </span>
          <span className="text-[10px] font-sans font-semibold text-gray-400 mt-1">
            {locale === "ar" ? "ثانية" : "Secs"}
          </span>
        </div>
      </div>
    </div>
  );
}
