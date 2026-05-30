"use client";

// Inline confirm / check-in / cancel buttons for one appointment row.
// Only rendered for front-desk roles (Lễ tân / CSKH / Quản lý) — see
// AppointmentsList ``canManage``. POSTs to /api/appointments, which
// re-checks the caller's role server-side before mutating. Realtime on
// the ``appointment`` table refreshes the list after a change.

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, LogIn, X } from "lucide-react";

type Action = "confirm" | "checkin" | "cancel";

export default function AppointmentActions({
  id,
  status,
}: {
  id: string;
  status: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<Action | null>(null);
  const [confirmingCancel, setConfirmingCancel] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function run(action: Action) {
    setBusy(action);
    setErr(null);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ id, action }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setErr(data.error ?? `Lỗi (${res.status})`);
        return;
      }
      router.refresh();
    } catch {
      setErr("Lỗi mạng.");
    } finally {
      setBusy(null);
      setConfirmingCancel(false);
    }
  }

  const pill =
    "inline-flex items-center gap-1 rounded border px-2 py-1 text-xs transition-colors disabled:opacity-50";

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {status === "SCHEDULED" && (
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => run("confirm")}
          className={`${pill} border-[#bbf7d0] bg-[#f0fdf4] text-[#15803d] hover:bg-[#dcfce7]`}
        >
          <Check size={13} />
          {busy === "confirm" ? "..." : "Xác nhận"}
        </button>
      )}

      {status === "CONFIRMED" && (
        <button
          type="button"
          disabled={busy !== null}
          onClick={() => run("checkin")}
          className={`${pill} border-[#fde68a] bg-[#fffbeb] text-[#a16207] hover:bg-[#fef9c3]`}
        >
          <LogIn size={13} />
          {busy === "checkin" ? "..." : "Check-in"}
        </button>
      )}

      {(status === "SCHEDULED" || status === "CONFIRMED") &&
        (confirmingCancel ? (
          <span className="inline-flex items-center gap-1">
            <button
              type="button"
              disabled={busy !== null}
              onClick={() => run("cancel")}
              className={`${pill} border-[#fecaca] bg-[#fef2f2] text-[#dc2626] hover:bg-[#fee2e2]`}
            >
              {busy === "cancel" ? "..." : "Xác nhận huỷ"}
            </button>
            <button
              type="button"
              onClick={() => setConfirmingCancel(false)}
              className="text-xs text-[#71717a] hover:text-[#171717]"
            >
              Không
            </button>
          </span>
        ) : (
          <button
            type="button"
            disabled={busy !== null}
            onClick={() => setConfirmingCancel(true)}
            className={`${pill} border-[#e4e4e7] text-[#71717a] hover:border-[#dc2626] hover:text-[#dc2626]`}
          >
            <X size={13} />
            Huỷ
          </button>
        ))}

      {status === "CHECKED_IN" && (
        <span className="text-xs text-[#888888]">Đã đến</span>
      )}

      {err && <span className="text-xs text-[#dc2626]">{err}</span>}
    </div>
  );
}
