// Server component: queries one day's appointments for one tab.
// appointment JOIN patient + staff (doctor, LEFT) + service_type.
// SECURITY: national_id_number (CCCD) is NOT selected — D-identity gate.
// PER-DOCTOR SCOPE: scope === "me" narrows to doctor_id = acting staff.id.
// FRONT-DESK: when canManage, a "Thao tác" column renders confirm / cancel.

import Link from "next/link";
import StatusBadge from "../StatusBadge";
import AppointmentActions from "./AppointmentActions";
import { getSupabaseServer } from "../../../lib/supabase-server";
import { getActiveContext } from "../../../lib/role";
import { isDoctorRole } from "../../../lib/role-defs";

type Tab = "pending" | "confirmed";
type Scope = "all" | "me";

// Status sets per tab (see appointment.status CHECK constraint).
const STATUS_BY_TAB: Record<Tab, string[]> = {
  pending: ["SCHEDULED"],
  confirmed: ["CONFIRMED", "CHECKED_IN"],
};

interface AppointmentRow {
  id: string;
  queue_number: string | null;
  booking_channel: string | null;
  slot_start: string;
  slot_end: string;
  assigned_station: string | null;
  status: string;
  patient: {
    clinic_patient_id: string;
    full_name: string;
    phone_primary: string | null;
    patient_code: string;
  } | null;
  doctor: { full_name: string } | null;
  service: { name: string } | null;
}

// Embedded resources aliased; doctor is a LEFT JOIN (doctor_id is nullable).
const SELECT_COLUMNS = `
  id, queue_number, booking_channel, slot_start, slot_end, assigned_station, status,
  patient:patient!clinic_patient_id ( clinic_patient_id, full_name, phone_primary, patient_code ),
  doctor:staff!doctor_id ( full_name ),
  service:service_type!service_type_id ( name )
`;

function fmtTime(ts: string): string {
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return "—";
  return d.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" });
}

function dayWindow(dateKey: string): { start: string; end: string } {
  const [y, m, d] = dateKey.split("-").map(Number);
  const start = new Date(y, m - 1, d);
  const end = new Date(start);
  end.setDate(end.getDate() + 1);
  return { start: start.toISOString(), end: end.toISOString() };
}

const TH = "px-4 py-2.5 font-medium";
const TD = "px-4 py-2.5";

export default async function AppointmentsList({
  tab,
  scope = "all",
  dateKey,
  canManage = false,
}: {
  tab: Tab;
  scope?: Scope;
  dateKey: string;
  canManage?: boolean;
}) {
  const supabase = await getSupabaseServer();
  const { role, staff } = await getActiveContext();

  const { start, end } = dayWindow(dateKey);

  // "me" scope only applies to a doctor role with an acting staff row.
  const meFilter = scope === "me" && isDoctorRole(role);

  let query = supabase
    .from("appointment")
    .select(SELECT_COLUMNS)
    .in("status", STATUS_BY_TAB[tab])
    .gte("slot_start", start)
    .lt("slot_start", end)
    .order("slot_start", { ascending: true })
    .limit(100);

  if (meFilter && staff) {
    query = query.eq("doctor_id", staff.id);
  }

  const { data, error } = await query;

  const rows = (data as AppointmentRow[] | null) ?? [];
  const isPending = tab === "pending";
  const colCount = canManage ? 8 : 7;

  return (
    <div className="space-y-3">
      {error && (
        <div className="rounded-md bg-[#fee2e2] px-3 py-2 text-sm text-[#dc2626]">
          {error.message}
        </div>
      )}

      <div className="overflow-x-auto rounded-lg border border-[#e4e4e7] bg-white shadow-[0_1px_3px_rgba(0,0,0,0.08)]">
        <table className="min-w-full divide-y divide-[#e4e4e7] text-sm">
          <thead className="bg-[#fafafa] text-left text-[11px] uppercase tracking-wide text-[#71717a]">
            <tr>
              <th className={TH}>STT</th>
              <th className={TH}>Bệnh nhân</th>
              {isPending ? (
                <>
                  <th className={TH}>SĐT</th>
                  <th className={TH}>Dịch vụ</th>
                  <th className={TH}>Giờ hẹn</th>
                  <th className={TH}>Kênh đặt</th>
                </>
              ) : (
                <>
                  <th className={TH}>Bác sĩ</th>
                  <th className={TH}>Bắt đầu</th>
                  <th className={TH}>Kết thúc</th>
                  <th className={TH}>Phòng</th>
                </>
              )}
              <th className={TH}>Trạng thái</th>
              {canManage && <th className={TH}>Thao tác</th>}
            </tr>
          </thead>
          <tbody className="divide-y divide-[#f4f4f5]">
            {rows.map((a) => (
              <tr
                key={a.id}
                className="transition-colors duration-150 hover:bg-[#f9fafb]"
              >
                <td className={`${TD} font-mono text-xs text-[#4d4d4d]`}>
                  {a.queue_number ?? "—"}
                </td>
                <td className={`${TD} text-[#171717]`}>
                  {a.patient ? (
                    <Link
                      href={`/patients/${a.patient.clinic_patient_id}`}
                      className="text-[#171717] hover:text-[#ec4899] hover:underline"
                    >
                      {a.patient.full_name}
                    </Link>
                  ) : (
                    "—"
                  )}
                  {a.patient?.patient_code && (
                    <span className="ml-2 font-mono text-xs text-[#888888]">
                      {a.patient.patient_code}
                    </span>
                  )}
                </td>
                {isPending ? (
                  <>
                    <td className={`${TD} font-mono text-xs text-[#4d4d4d]`}>
                      {a.patient?.phone_primary ?? "—"}
                    </td>
                    <td className={`${TD} text-[#4d4d4d]`}>
                      {a.service?.name ?? "—"}
                    </td>
                    <td className={`${TD} font-mono text-xs text-[#4d4d4d]`}>
                      {fmtTime(a.slot_start)}
                    </td>
                    <td className={`${TD} text-[#4d4d4d]`}>
                      {a.booking_channel ?? "—"}
                    </td>
                  </>
                ) : (
                  <>
                    <td className={`${TD} text-[#4d4d4d]`}>
                      {a.doctor?.full_name ?? "—"}
                    </td>
                    <td className={`${TD} font-mono text-xs text-[#4d4d4d]`}>
                      {fmtTime(a.slot_start)}
                    </td>
                    <td className={`${TD} font-mono text-xs text-[#4d4d4d]`}>
                      {fmtTime(a.slot_end)}
                    </td>
                    <td className={`${TD} text-[#4d4d4d]`}>
                      {a.assigned_station ?? "—"}
                    </td>
                  </>
                )}
                <td className={TD}>
                  <StatusBadge status={a.status} />
                </td>
                {canManage && (
                  <td className={TD}>
                    <AppointmentActions id={a.id} status={a.status} />
                  </td>
                )}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td
                  colSpan={colCount}
                  className="px-4 py-6 text-center text-[#888888]"
                >
                  Không có lịch hẹn cho ngày này.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
