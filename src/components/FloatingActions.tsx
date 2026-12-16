"use client";

import { PhoneCall, MessageCircle } from "lucide-react";

import { cn } from "@/lib/utils";

const phone = "+201011822931";
const whatsapp = "+201011822931";

export function FloatingActions() {
  return (
    <div className="fixed bottom-4 end-4 z-[70] pointer-events-none sm:inset-x-0 sm:bottom-6 sm:end-auto">
      <div className="flex flex-col gap-2 sm:mx-auto sm:w-full sm:max-w-6xl sm:flex-row sm:items-end sm:justify-between sm:px-6 lg:px-8">
        <Action
          href={`tel:${phone}`}
          label="Call"
          className="pointer-events-auto"
          tone="blue"
          icon={<PhoneCall className="h-4 w-4 sm:h-5 sm:w-5" />}
        />

        <Action
          href={`https://wa.me/${whatsapp.replace("+", "")}`}
          label="WhatsApp"
          className="pointer-events-auto"
          tone="red"
          icon={<MessageCircle className="h-4 w-4 sm:h-5 sm:w-5" />}
        />
      </div>
    </div>
  );
}

function Action({
  href,
  label,
  icon,
  tone,
  className,
}: {
  href: string;
  label: string;
  icon: React.ReactNode;
  tone: "blue" | "red";
  className?: string;
}) {
  return (
    <a
      href={href}
      target={href.startsWith("http") ? "_blank" : undefined}
      rel={href.startsWith("http") ? "noopener noreferrer" : undefined}
      className={cn(
        "group inline-flex items-center gap-2 rounded-2xl p-2 sm:px-3 sm:py-2.5 text-white shadow-xl backdrop-blur-md transition hover:-translate-y-0.5 focus-visible:outline-none",

        tone === "blue" &&
          "bg-blue-700 hover:bg-blue-800 shadow-blue-500/30",

        tone === "red" &&
          "bg-[linear-gradient(135deg,#ff1a1a_0%,#b30000_100%)] hover:opacity-90 shadow-red-500/30",

        className
      )}
      aria-label={label}
    >
      <span className="grid h-8 w-8 place-items-center rounded-xl bg-white/15 ring-1 ring-white/20 transition group-hover:bg-white/20">
        {icon}
      </span>

      <span className="hidden text-sm font-medium sm:inline">
        {label}
      </span>
    </a>
  );
}
