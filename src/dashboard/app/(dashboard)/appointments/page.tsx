// Appointments dashboard: two tabs (pending/confirmed) + a DATE filter so
// any day can be browsed (the clinic data is a historical snapshot, so
// "today" is often empty). Lễ tân / CSKH / Quản lý get inline confirm +
// cancel buttons; doctors can scope to "Lịch của tôi".
// SECURITY: national_id_number (CCCD) is never selected (D-identity).

import Link from "next/link";
import AppointmentsList from "./AppointmentsList";
import AppointmentsRealtime from "./AppointmentsRealtime";
import AppointmentDateNav from "./AppointmentDateNav";
import StatCard from "../StatCard";
import { getSupabaseServer } from "../../../lib/supabase-server";
import { getActiveContext } from "../../../lib/role";
import { isDoctorRole, canManageAppointments } from "../../../lib/role-defs";

export const dynamic = "force-dynamic";

const TABS = [
  { key: "pending", label: "Chờ xác nhận" },
  { key: "confirmed", label: "Đã xác nhận" },
] as const;

const ACTIVE_STATUSES = ["SCHEDULED", "CONFIRMED", "CHECKED_IN"];
const CONFIRMED_STATUSES = ["CONFIRMED", "CHECKED_IN"];

// ``YYYY-MM-DD`` for a Date in LOCAL time (matches the day boundaries below).
function toDateKey(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

// Parse a ``YYYY-MM-DD`` filter into a local-midnight Date; fall back to today.
function parseDateKey(raw: string | undefined): Date {
  if (raw) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(raw);
    if (m) {
      const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
      if (!Number.isNaN(d.getTime())) return d;
    }
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

export default async function AppointmentsPage({
  searchParams,
}: {
  searchParams: Promise<{ tab?: string; scope?: string; date?: string }>;
}) {
  const { tab: rawTab, scope: rawScope, date: rawDate } = await searchParams;
  const tab = rawTab === "confirmed" ? "confirmed" : "pending";

  const { role, staff } = await getActiveContext();
  const canSwitchScope = isDoctorRole(role);
  const scope = canSwitchScope && rawScope === "me" ? "me" : "all";
  const canManage = canManageAppointments(role);

  const selectedDate = parseDateKey(rawDate);
  const dateKey = toDateKey(selectedDate);
  const startOfDay = selectedDate;
  const endOfDay = new Date(startOfDay);
  endOfDay.setDate(endOfDay.getDate() + 1);
  const dayStart = startOfDay.toISOString();
  const dayEnd = endOfDay.toISOString();
  const isToday = dateKey === toDateKey(new Date());

  const supabase = await getSupabaseServer();

  // Count-only queries (head: true), scoped to the selected day.
  const applyScope = <T extends { eq: (col: string, val: string) => T }>(
    q: T,
  ): T => (scope === "me" && staff ? q.eq("doctor_id", staff.id) : q);

  const [todayRes, pendingRes, confirmedRes] = await Promise.all([
    applyScope(
      supabase
        .from("appointment")
        .select("*", { count: "exact", head: true })
        .in("status", ACTIVE_STATUSES)
        .gte("slot_start", dayStart)
        .lt("slot_start", dayEnd),
    ),
    applyScope(
      supabase
        .from("appointment")
        .select("*", { count: "exact", head: true })
        .eq("status", "SCHEDULED")
        .gte("slot_start", dayStart)
        .lt("slot_start", dayEnd),
    ),
    applyScope(
      supabase
        .from("appointment")
        .select("*", { count: "exact", head: true })
        .in("status", CONFIRMED_STATUSES)
        .gte("slot_start", dayStart)
        .lt("slot_start", dayEnd),
    ),
  ]);

  const qs = (over: {
    tab?: string;
    date?: string;
    scope?: "all" | "me";
  }): string => {
    const params = new URLSearchParams();
    params.set("tab", over.tab ?? tab);
    params.set("date", over.date ?? dateKey);
    const s = over.scope ?? scope;
    if (s === "me") params.set("scope", "me");
    return `/appointments?${params.toString()}`;
  };

  return (
    <div className="space-y-4">
      <header className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold text-[#171717]">
            Lịch hẹn
            {scope === "me" && staff
              ? ` của ${staff.short_name ?? staff.full_name}`
              : ""}
          </h1>
          <div className="flex items-center gap-3">
            <p className="text-sm text-[#888888]">
              {isToday ? "Hôm nay" : `Ngày ${dateKey}`}
              {canManage ? " · xác nhận / huỷ lịch trực tiếp" : " · chỉ xem"}
            </p>
            <AppointmentsRealtime />
          </div>
        </div>
        {canSwitchScope && (
          <div className="flex gap-1" role="group" aria-label="Phạm vi lịch">
            <Link
              href={qs({ scope: "all" })}
              className={
                scope === "all"
                  ? "rounded-md bg-[#171717] px-3.5 py-1.5 text-xs font-medium text-white"
                  : "rounded-md border border-[#e4e4e7] px-3.5 py-1.5 text-xs text-[#71717a] hover:bg-[#f4f4f5] hover:text-[#171717]"
              }
            >
              Tất cả
            </Link>
            <Link
              href={qs({ scope: "me" })}
              className={
                scope === "me"
                  ? "rounded-md bg-[#171717] px-3.5 py-1.5 text-xs font-medium text-white"
                  : "rounded-md border border-[#e4e4e7] px-3.5 py-1.5 text-xs text-[#71717a] hover:bg-[#f4f4f5] hover:text-[#171717]"
              }
            >
              Của tôi
            </Link>
          </div>
        )}
      </header>

      <AppointmentDateNav dateKey={dateKey} tab={tab} scope={scope} />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Lịch trong ngày" value={todayRes.count ?? 0} />
        <StatCard label="Đang chờ" value={pendingRes.count ?? 0} />
        <StatCard label="Đã xác nhận" value={confirmedRes.count ?? 0} />
      </div>

      <nav className="flex gap-1">
        {TABS.map((t) => {
          const active = t.key === tab;
          return (
            <Link
              key={t.key}
              href={qs({ tab: t.key })}
              className={
                active
                  ? "rounded-md bg-[#171717] px-3.5 py-1.5 text-sm font-medium text-white"
                  : "rounded-md border border-[#e4e4e7] px-3.5 py-1.5 text-sm text-[#71717a] transition-colors duration-150 hover:bg-[#f4f4f5] hover:text-[#171717]"
              }
            >
              {t.label}
            </Link>
          );
        })}
      </nav>

      <AppointmentsList
        tab={tab}
        scope={scope}
        dateKey={dateKey}
        canManage={canManage}
      />
    </div>
  );
}
