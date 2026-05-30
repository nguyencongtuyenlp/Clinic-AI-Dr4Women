"use client";

// The role cards. Non-doctor roles navigate on click. Doctor roles expand
// an inline "act as which doctor" picker first (so "Lịch của tôi" maps to
// a real staff.id), then navigate.

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ConciergeBell,
  Headset,
  Stethoscope,
  Activity,
  HeartPulse,
  ShieldCheck,
  Check,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  ConciergeBell,
  Headset,
  Stethoscope,
  Activity,
  HeartPulse,
  ShieldCheck,
};

interface RoleCard {
  key: string;
  label: string;
  description: string;
  icon: string;
  isDoctor: boolean;
}

interface Doctor {
  id: string;
  name: string;
}

export default function RolePicker({
  roles,
  doctors,
  currentRole,
}: {
  roles: RoleCard[];
  doctors: Doctor[];
  currentRole: string | null;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<string | null>(null);
  const [doctorId, setDoctorId] = useState<string>(doctors[0]?.id ?? "");
  const [err, setErr] = useState<string | null>(null);

  async function choose(role: string, actingStaffId?: string) {
    setBusy(role);
    setErr(null);
    try {
      const res = await fetch("/api/role", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ role, actingStaffId }),
      });
      const data = (await res.json()) as {
        ok?: boolean;
        landing?: string;
        error?: string;
      };
      if (!res.ok || !data.ok) {
        setErr(data.error ?? `Lỗi (${res.status})`);
        setBusy(null);
        return;
      }
      router.push(data.landing ?? "/home");
      router.refresh();
    } catch {
      setErr("Lỗi mạng.");
      setBusy(null);
    }
  }

  function onCardClick(role: RoleCard) {
    if (role.isDoctor && doctors.length > 0) {
      setExpanded((cur) => (cur === role.key ? null : role.key));
      return;
    }
    void choose(role.key);
  }

  return (
    <div className="space-y-3">
      {err && (
        <div className="rounded-md bg-[#fee2e2] px-3 py-2 text-center text-sm text-[#dc2626]">
          {err}
        </div>
      )}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {roles.map((role) => {
          const Icon = ICONS[role.icon] ?? ShieldCheck;
          const isCurrent = role.key === currentRole;
          const isOpen = expanded === role.key;
          return (
            <div
              key={role.key}
              className={
                "rounded-lg border bg-white p-4 shadow-[0_1px_3px_rgba(0,0,0,0.06)] transition-colors " +
                (isOpen ? "border-[#ec4899]" : "border-[#e4e4e7]")
              }
            >
              <button
                type="button"
                disabled={busy !== null}
                onClick={() => onCardClick(role)}
                className="flex w-full items-start gap-3 text-left disabled:opacity-60"
              >
                <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#fdf2f8] text-[#db2777]">
                  <Icon size={18} strokeWidth={2} />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-[#171717]">
                      {role.label}
                    </span>
                    {isCurrent && (
                      <span className="inline-flex items-center gap-0.5 rounded-full bg-[#fdf2f8] px-1.5 py-0.5 text-[10px] font-medium text-[#db2777]">
                        <Check size={10} /> đang chọn
                      </span>
                    )}
                  </span>
                  <span className="mt-0.5 block text-xs leading-relaxed text-[#71717a]">
                    {role.description}
                  </span>
                </span>
              </button>

              {isOpen && (
                <div className="mt-3 space-y-2 border-t border-[#f4f4f5] pt-3">
                  <label className="block text-xs font-medium text-[#4d4d4d]">
                    Vào với tư cách bác sĩ
                  </label>
                  <div className="flex gap-2">
                    <select
                      value={doctorId}
                      onChange={(e) => setDoctorId(e.target.value)}
                      className="h-9 flex-1 rounded-md border border-[#e4e4e7] px-2 text-sm text-[#171717] outline-none focus:border-[#ec4899] focus:ring-2 focus:ring-[#ec4899]/20"
                    >
                      {doctors.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <button
                      type="button"
                      disabled={busy !== null}
                      onClick={() => choose(role.key, doctorId)}
                      className="h-9 rounded-md bg-[#ec4899] px-3.5 text-sm font-medium text-white transition-colors hover:bg-[#db2777] disabled:opacity-50"
                    >
                      {busy === role.key ? "..." : "Vào"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
