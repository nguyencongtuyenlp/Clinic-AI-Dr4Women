"use client";

// Date filter for the appointments view. The clinic data is a historical
// snapshot, so "today" is usually empty — this lets any day be browsed.
// Preserves the active tab + doctor scope in the URL.

import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, CalendarDays } from "lucide-react";

function shiftDay(key: string, delta: number): string {
  const [y, m, d] = key.split("-").map(Number);
  const date = new Date(y, m - 1, d + delta);
  const yy = date.getFullYear();
  const mm = String(date.getMonth() + 1).padStart(2, "0");
  const dd = String(date.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

function todayKey(): string {
  const n = new Date();
  return `${n.getFullYear()}-${String(n.getMonth() + 1).padStart(2, "0")}-${String(
    n.getDate(),
  ).padStart(2, "0")}`;
}

export default function AppointmentDateNav({
  dateKey,
  tab,
  scope,
}: {
  dateKey: string;
  tab: string;
  scope: "all" | "me";
}) {
  const router = useRouter();

  function go(nextDate: string) {
    const params = new URLSearchParams();
    params.set("tab", tab);
    params.set("date", nextDate);
    if (scope === "me") params.set("scope", "me");
    router.push(`/appointments?${params.toString()}`);
  }

  const btn =
    "inline-flex h-9 items-center justify-center rounded-md border border-[#e4e4e7] bg-white px-2.5 text-[#4d4d4d] transition-colors hover:bg-[#f4f4f5]";

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-label="Ngày trước"
        onClick={() => go(shiftDay(dateKey, -1))}
        className={btn}
      >
        <ChevronLeft size={16} />
      </button>

      <div className="relative inline-flex items-center">
        <CalendarDays
          size={15}
          className="pointer-events-none absolute left-2.5 text-[#888888]"
        />
        <input
          type="date"
          value={dateKey}
          onChange={(e) => e.target.value && go(e.target.value)}
          className="h-9 rounded-md border border-[#e4e4e7] bg-white pl-8 pr-3 text-sm text-[#171717] outline-none focus:border-[#ec4899] focus:ring-2 focus:ring-[#ec4899]/20"
        />
      </div>

      <button
        type="button"
        aria-label="Ngày sau"
        onClick={() => go(shiftDay(dateKey, 1))}
        className={btn}
      >
        <ChevronRight size={16} />
      </button>

      <button
        type="button"
        onClick={() => go(todayKey())}
        className="inline-flex h-9 items-center rounded-md border border-[#e4e4e7] bg-white px-3 text-sm text-[#4d4d4d] transition-colors hover:bg-[#f4f4f5]"
      >
        Hôm nay
      </button>
    </div>
  );
}
