"use client";

// Client table for the patient list. Search stays a plain GET form (the
// server component re-runs the query). Clicking a row opens the
// slide-over drawer beside the list without navigating away.

import { useCallback, useState } from "react";
import Link from "next/link";
import { Inbox } from "lucide-react";
import PatientDrawer from "./PatientDrawer";

export interface PatientRow {
  clinic_patient_id: string;
  patient_code: string;
  full_name: string;
  date_of_birth: string | null;
  phone_primary: string | null;
  created_at: string;
}

function ageFromDob(dob: string | null): string {
  if (!dob) return "—";
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return "—";
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age -= 1;
  return String(age);
}

const TH =
  "sticky top-0 z-10 border-b border-[#e4e4e7] bg-white px-4 py-2.5 font-medium";

export default function PatientsTable({
  rows,
  q,
  error,
}: {
  rows: PatientRow[];
  q: string;
  error: string | null;
}) {
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const term = q.trim();
  const closeDrawer = useCallback(() => setSelectedId(null), []);

  return (
    <div className="space-y-3">
      <form className="flex gap-2" action="/patients" method="GET">
        <input
          name="q"
          defaultValue={q}
          placeholder="Tìm theo mã BN, tên, hoặc số điện thoại..."
          className="h-9 flex-1 rounded-md border border-[#e4e4e7] px-3 text-sm text-[#171717] outline-none focus:border-[#ec4899] focus:ring-2 focus:ring-[#ec4899]/20"
        />
        <button
          type="submit"
          className="h-9 rounded-md bg-[#ec4899] px-3.5 text-sm font-medium text-white transition-colors duration-150 hover:bg-[#db2777]"
        >
          Tìm
        </button>
        {term && (
          <Link
            href="/patients"
            className="flex h-9 items-center rounded-md border border-[#e4e4e7] px-3.5 text-sm text-[#4d4d4d] transition-colors duration-150 hover:bg-[#f4f4f5]"
          >
            Xoá
          </Link>
        )}
      </form>

      {error && (
        <div className="rounded-md bg-[#fee2e2] px-3 py-2 text-sm text-[#dc2626]">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-[#e4e4e7] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
        <table className="min-w-full divide-y divide-[#e4e4e7] text-sm">
          <thead className="text-left text-[11px] uppercase tracking-wide text-[#71717a]">
            <tr>
              <th className={TH}>Code</th>
              <th className={TH}>Họ tên</th>
              <th className={TH}>DOB</th>
              <th className={TH}>Tuổi</th>
              <th className={TH}>SĐT</th>
              <th className={TH}>Tạo lúc</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f4f4f5]">
            {rows.map((p) => {
              const active = p.clinic_patient_id === selectedId;
              return (
                <tr
                  key={p.clinic_patient_id}
                  onClick={() => setSelectedId(p.clinic_patient_id)}
                  className={
                    "cursor-pointer transition-colors duration-150 " +
                    (active ? "bg-[#fdf2f8]" : "hover:bg-[#f9fafb]")
                  }
                >
                  <td className="px-4 py-2.5 font-mono text-xs text-[#ec4899]">
                    {p.patient_code}
                  </td>
                  <td className="px-4 py-2.5 font-medium text-[#171717]">
                    {p.full_name}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-[#4d4d4d]">
                    {p.date_of_birth ?? "—"}
                  </td>
                  <td className="px-4 py-2.5 text-[#4d4d4d]">
                    {ageFromDob(p.date_of_birth)}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-[#4d4d4d]">
                    {p.phone_primary ?? "—"}
                  </td>
                  <td className="px-4 py-2.5 font-mono text-xs text-[#888888]">
                    {p.created_at.slice(0, 10)}
                  </td>
                </tr>
              );
            })}
            {rows.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-10 text-center">
                  <div className="flex flex-col items-center gap-2 text-[#888888]">
                    <Inbox size={28} strokeWidth={1.5} />
                    <span className="text-sm">
                      {term
                        ? `Không tìm thấy BN khớp "${term}".`
                        : "Chưa có BN."}
                    </span>
                  </div>
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <p className="text-xs text-[#a1a1aa]">
        Bấm vào một dòng để mở hồ sơ chi tiết bên cạnh.
      </p>

      <PatientDrawer
        key={selectedId ?? "none"}
        patientId={selectedId}
        onClose={closeDrawer}
      />
    </div>
  );
}
