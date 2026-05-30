"use client";

// Slide-over patient detail. Opens beside the list when a row is clicked;
// fetches /api/patients/:id and shows tabbed history (visits, appointments,
// labs, prescriptions, services, CSKH) + a medical-profile / pregnancy
// overview. CCCD is never returned by the API (D-identity gate).

import { useEffect, useState } from "react";
import Link from "next/link";
import { X, ExternalLink, Loader2 } from "lucide-react";
import StatusBadge from "../StatusBadge";

// ---- shapes returned by /api/patients/:id ---------------------------------

interface Named {
  full_name: string;
}
interface NamedRef {
  name: string;
}
interface PatientInfo {
  clinic_patient_id: string;
  patient_code: string;
  full_name: string;
  date_of_birth: string | null;
  phone_primary: string | null;
  phone_secondary: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  location: NamedRef | null;
}
interface MedicalProfile {
  blood_type: string | null;
  allergies: string[] | null;
  chronic_diseases: string[] | null;
  current_medications: string[] | null;
  surgical_history: string[] | null;
  notes: string | null;
}
interface Pregnancy {
  id: string;
  lmp_date: string | null;
  edd_date: string | null;
  gestational_age_at_registration: number | null;
  outcome: string | null;
  outcome_date: string | null;
  is_high_risk: boolean | null;
  high_risk_reason: string | null;
  doctor: Named | null;
}
interface Appointment {
  id: string;
  slot_start: string;
  status: string;
  booking_channel: string | null;
  doctor: Named | null;
  service: NamedRef | null;
}
interface Visit {
  visit_id: string;
  status: string;
  created_at: string;
  checked_in_at: string | null;
  finalized_at: string | null;
  service: NamedRef | null;
  doctor: Named | null;
  clinical: { chief_complaint_at_visit: string | null } | null;
}
interface Lab {
  lab_result_id: string;
  test_code: string;
  test_name: string;
  result_value: string | null;
  result_unit: string | null;
  flag: string | null;
  triage_group: string;
  result_received_at: string;
}
interface Prescription {
  id: string;
  drug_name_raw: string | null;
  dosage_instructions: string | null;
  quantity: string | null;
  standardized_form: string | null;
  created_at: string;
}
interface Service {
  id: string;
  service_name_raw: string | null;
  status: string | null;
  performer_text: string | null;
  ordered_at: string | null;
  finished_at: string | null;
}
interface Cskh {
  id: string;
  category: string | null;
  status: string | null;
  description: string | null;
  action_data: string | null;
  source_created_at: string | null;
}
interface Detail {
  patient: PatientInfo;
  medicalProfile: MedicalProfile | null;
  pregnancies: Pregnancy[];
  appointments: Appointment[];
  visits: Visit[];
  labs: Lab[];
  prescriptions: Prescription[];
  services: Service[];
  cskh: Cskh[];
  warnings: string[];
}

// ---- formatting -----------------------------------------------------------

function fmtDate(ts: string | null): string {
  if (!ts) return "—";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  return d.toLocaleDateString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}
function fmtDateTime(ts: string | null): string {
  if (!ts) return "—";
  const d = new Date(ts);
  if (Number.isNaN(d.getTime())) return ts;
  return d.toLocaleString("vi-VN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}
function ageFromDob(dob: string | null): string {
  if (!dob) return "—";
  const birth = new Date(dob);
  if (Number.isNaN(birth.getTime())) return "—";
  const now = new Date();
  let age = now.getFullYear() - birth.getFullYear();
  const m = now.getMonth() - birth.getMonth();
  if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) age -= 1;
  return `${age} tuổi`;
}

const TABS = [
  { key: "overview", label: "Tổng quan" },
  { key: "visits", label: "Khám" },
  { key: "appointments", label: "Lịch hẹn" },
  { key: "labs", label: "Xét nghiệm" },
  { key: "prescriptions", label: "Đơn thuốc" },
  { key: "services", label: "Dịch vụ" },
  { key: "cskh", label: "CSKH" },
] as const;
type TabKey = (typeof TABS)[number]["key"];

export default function PatientDrawer({
  patientId,
  onClose,
}: {
  patientId: string | null;
  onClose: () => void;
}) {
  // The parent keys this component by patient id, so every selection is a
  // fresh mount — initial state below is the correct per-patient reset.
  const [open, setOpen] = useState(false);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>("overview");

  // Slide in on mount. rAF so the initial translated-out frame paints
  // first (setState lives in the rAF callback, not the effect body).
  useEffect(() => {
    const raf = requestAnimationFrame(() => setOpen(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  // Fetch detail on mount. Results land in async callbacks (not the
  // synchronous effect body) so there's no cascading-render warning.
  useEffect(() => {
    if (!patientId) return;
    let cancelled = false;
    fetch(`/api/patients/${patientId}`)
      .then(async (res) => {
        const data = (await res.json()) as Detail & { error?: string };
        if (cancelled) return;
        if (!res.ok) {
          setError(data.error ?? `Lỗi (${res.status})`);
          return;
        }
        setDetail(data);
      })
      .catch(() => !cancelled && setError("Lỗi mạng."))
      .finally(() => !cancelled && setLoading(false));
    return () => {
      cancelled = true;
    };
  }, [patientId]);

  // Close on Escape — the handler runs setState in an event callback,
  // which is fine.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        window.setTimeout(onClose, 200);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  function requestClose() {
    setOpen(false);
    window.setTimeout(onClose, 200);
  }

  if (!patientId) return null;

  const p = detail?.patient;

  return (
    <div className="fixed inset-0 z-40">
      {/* backdrop */}
      <div
        onClick={requestClose}
        className={
          "absolute inset-0 bg-black/30 transition-opacity duration-200 " +
          (open ? "opacity-100" : "opacity-0")
        }
      />
      {/* panel */}
      <aside
        className={
          "absolute right-0 top-0 flex h-full w-full max-w-xl flex-col bg-white shadow-2xl transition-transform duration-200 ease-out " +
          (open ? "translate-x-0" : "translate-x-full")
        }
      >
        <header className="flex items-start justify-between gap-3 border-b border-[#e4e4e7] px-5 py-4">
          <div className="min-w-0">
            <h2 className="truncate text-lg font-semibold text-[#171717]">
              {p?.full_name ?? "Đang tải…"}
            </h2>
            {p && (
              <p className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-xs text-[#71717a]">
                <span className="font-mono">{p.patient_code}</span>
                <span>{ageFromDob(p.date_of_birth)}</span>
                {p.phone_primary && (
                  <span className="font-mono">{p.phone_primary}</span>
                )}
                {!p.is_active && (
                  <span className="text-[#dc2626]">Ngừng hoạt động</span>
                )}
              </p>
            )}
          </div>
          <div className="flex shrink-0 items-center gap-2">
            {p && (
              <Link
                href={`/patients/${p.clinic_patient_id}`}
                className="inline-flex items-center gap-1 rounded-md border border-[#e4e4e7] px-2 py-1 text-xs text-[#4d4d4d] hover:bg-[#f4f4f5]"
              >
                <ExternalLink size={12} /> Trang đầy đủ
              </Link>
            )}
            <button
              type="button"
              onClick={requestClose}
              aria-label="Đóng"
              className="rounded-md p-1.5 text-[#71717a] hover:bg-[#f4f4f5] hover:text-[#171717]"
            >
              <X size={18} />
            </button>
          </div>
        </header>

        {/* tabs */}
        <nav className="flex gap-1 overflow-x-auto border-b border-[#e4e4e7] px-3 py-2">
          {TABS.map((t) => {
            const active = t.key === tab;
            const count = detail ? tabCount(detail, t.key) : null;
            return (
              <button
                key={t.key}
                type="button"
                onClick={() => setTab(t.key)}
                className={
                  "whitespace-nowrap rounded-md px-2.5 py-1 text-xs font-medium transition-colors " +
                  (active
                    ? "bg-[#171717] text-white"
                    : "text-[#71717a] hover:bg-[#f4f4f5] hover:text-[#171717]")
                }
              >
                {t.label}
                {count != null && count > 0 && (
                  <span
                    className={
                      "ml-1.5 rounded-full px-1.5 py-0.5 text-[10px] " +
                      (active
                        ? "bg-white/20 text-white"
                        : "bg-[#f4f4f5] text-[#71717a]")
                    }
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {loading && (
            <div className="flex items-center gap-2 py-10 text-sm text-[#888888]">
              <Loader2 size={16} className="animate-spin" /> Đang tải hồ sơ…
            </div>
          )}
          {error && (
            <div className="rounded-md bg-[#fee2e2] px-3 py-2 text-sm text-[#dc2626]">
              {error}
            </div>
          )}
          {detail && !loading && (
            <DrawerBody detail={detail} tab={tab} />
          )}
        </div>
      </aside>
    </div>
  );
}

function tabCount(d: Detail, key: TabKey): number | null {
  switch (key) {
    case "visits":
      return d.visits.length;
    case "appointments":
      return d.appointments.length;
    case "labs":
      return d.labs.length;
    case "prescriptions":
      return d.prescriptions.length;
    case "services":
      return d.services.length;
    case "cskh":
      return d.cskh.length;
    default:
      return null;
  }
}

// ---- per-tab bodies -------------------------------------------------------

function DrawerBody({ detail, tab }: { detail: Detail; tab: TabKey }) {
  if (tab === "overview") return <Overview detail={detail} />;
  if (tab === "visits") return <Visits rows={detail.visits} />;
  if (tab === "appointments") return <Appointments rows={detail.appointments} />;
  if (tab === "labs") return <Labs rows={detail.labs} />;
  if (tab === "prescriptions") return <Prescriptions rows={detail.prescriptions} />;
  if (tab === "services") return <Services rows={detail.services} />;
  return <CskhList rows={detail.cskh} />;
}

function Empty({ text }: { text: string }) {
  return (
    <div className="rounded-md border border-dashed border-[#e4e4e7] px-3 py-6 text-center text-sm text-[#888888]">
      {text}
    </div>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section className="space-y-2">
      <h3 className="text-xs font-semibold uppercase tracking-wide text-[#71717a]">
        {title}
      </h3>
      {children}
    </section>
  );
}

function Tag({ items }: { items: string[] | null }) {
  if (!items || items.length === 0) return <span className="text-[#888888]">—</span>;
  return (
    <div className="flex flex-wrap gap-1">
      {items.map((it, i) => (
        <span
          key={i}
          className="rounded-full bg-[#f4f4f5] px-2 py-0.5 text-xs text-[#4d4d4d]"
        >
          {it}
        </span>
      ))}
    </div>
  );
}

function Overview({ detail }: { detail: Detail }) {
  const { patient: p, medicalProfile: mp, pregnancies } = detail;
  return (
    <div className="space-y-5">
      <Section title="Hành chính">
        <dl className="grid grid-cols-2 gap-x-4 gap-y-3">
          <Field label="Mã BN" value={p.patient_code} mono />
          <Field label="Ngày sinh" value={fmtDate(p.date_of_birth)} />
          <Field label="SĐT chính" value={p.phone_primary ?? "—"} mono />
          <Field label="SĐT phụ" value={p.phone_secondary ?? "—"} mono />
          <Field label="Cơ sở" value={p.location?.name ?? "—"} />
          <Field label="Tạo lúc" value={fmtDate(p.created_at)} />
        </dl>
      </Section>

      <Section title="Hồ sơ y tế">
        {mp ? (
          <dl className="grid grid-cols-1 gap-y-3">
            <Field label="Nhóm máu" value={mp.blood_type ?? "—"} />
            <div>
              <dt className="text-[12px] text-[#888888]">Dị ứng</dt>
              <dd className="mt-1">
                <Tag items={mp.allergies} />
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#888888]">Bệnh mạn tính</dt>
              <dd className="mt-1">
                <Tag items={mp.chronic_diseases} />
              </dd>
            </div>
            <div>
              <dt className="text-[12px] text-[#888888]">Thuốc đang dùng</dt>
              <dd className="mt-1">
                <Tag items={mp.current_medications} />
              </dd>
            </div>
            {mp.notes && <Field label="Ghi chú" value={mp.notes} />}
          </dl>
        ) : (
          <Empty text="Chưa có hồ sơ y tế." />
        )}
      </Section>

      <Section title="Thai sản">
        {pregnancies.length > 0 ? (
          <div className="space-y-2">
            {pregnancies.map((pg) => (
              <div
                key={pg.id}
                className="rounded-md border border-[#e4e4e7] px-3 py-2 text-sm"
              >
                <div className="flex items-center justify-between">
                  <span className="font-medium text-[#171717]">
                    {pg.outcome ?? "ONGOING"}
                  </span>
                  {pg.is_high_risk && (
                    <span className="rounded-full bg-[#fee2e2] px-2 py-0.5 text-xs text-[#dc2626]">
                      Nguy cơ cao
                    </span>
                  )}
                </div>
                <div className="mt-1 grid grid-cols-2 gap-x-4 gap-y-1 text-xs text-[#71717a]">
                  <span>LMP: {fmtDate(pg.lmp_date)}</span>
                  <span>Dự sinh: {fmtDate(pg.edd_date)}</span>
                  {pg.doctor && <span>BS: {pg.doctor.full_name}</span>}
                  {pg.high_risk_reason && (
                    <span className="col-span-2">{pg.high_risk_reason}</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <Empty text="Chưa có hồ sơ thai sản." />
        )}
      </Section>
    </div>
  );
}

function Field({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: React.ReactNode;
  mono?: boolean;
}) {
  return (
    <div>
      <dt className="text-[12px] text-[#888888]">{label}</dt>
      <dd
        className={
          "mt-0.5 text-[14px] text-[#171717]" + (mono ? " font-mono text-xs" : "")
        }
      >
        {value}
      </dd>
    </div>
  );
}

function Row({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-md border border-[#e4e4e7] px-3 py-2.5 text-sm">
      {children}
    </div>
  );
}

function Visits({ rows }: { rows: Visit[] }) {
  if (rows.length === 0) return <Empty text="Chưa có lượt khám." />;
  return (
    <div className="space-y-2">
      {rows.map((v) => (
        <Row key={v.visit_id}>
          <div className="flex items-center justify-between">
            <span className="font-medium text-[#171717]">
              {v.service?.name ?? "Khám"}
            </span>
            <span className="text-xs text-[#888888]">
              {fmtDate(v.checked_in_at ?? v.created_at)}
            </span>
          </div>
          {v.clinical?.chief_complaint_at_visit && (
            <p className="mt-1 text-xs text-[#4d4d4d]">
              {v.clinical.chief_complaint_at_visit}
            </p>
          )}
          <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-[#71717a]">
            <span>Trạng thái: {v.status}</span>
            {v.doctor && <span>BS: {v.doctor.full_name}</span>}
          </div>
        </Row>
      ))}
    </div>
  );
}

function Appointments({ rows }: { rows: Appointment[] }) {
  if (rows.length === 0) return <Empty text="Chưa có lịch hẹn." />;
  return (
    <div className="space-y-2">
      {rows.map((a) => (
        <Row key={a.id}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-mono text-xs text-[#4d4d4d]">
              {fmtDateTime(a.slot_start)}
            </span>
            <StatusBadge status={a.status} />
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-[#71717a]">
            <span>{a.service?.name ?? "—"}</span>
            {a.doctor && <span>BS: {a.doctor.full_name}</span>}
            {a.booking_channel && <span>Kênh: {a.booking_channel}</span>}
          </div>
        </Row>
      ))}
    </div>
  );
}

const LAB_FLAG_STYLE: Record<string, string> = {
  CRITICAL_HIGH: "text-[#dc2626]",
  CRITICAL_LOW: "text-[#dc2626]",
  HIGH: "text-[#a16207]",
  LOW: "text-[#a16207]",
  ABNORMAL: "text-[#a16207]",
  NORMAL: "text-[#15803d]",
};

function Labs({ rows }: { rows: Lab[] }) {
  if (rows.length === 0) return <Empty text="Chưa có kết quả xét nghiệm." />;
  return (
    <div className="space-y-2">
      {rows.map((l) => (
        <Row key={l.lab_result_id}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[#171717]">{l.test_name}</span>
            <span className="text-xs text-[#888888]">
              {fmtDate(l.result_received_at)}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap items-center gap-x-3 text-xs text-[#71717a]">
            {l.result_value && (
              <span
                className={
                  "font-medium " + (l.flag ? LAB_FLAG_STYLE[l.flag] ?? "" : "")
                }
              >
                {l.result_value}
                {l.result_unit ? ` ${l.result_unit}` : ""}
                {l.flag ? ` (${l.flag})` : ""}
              </span>
            )}
            {l.triage_group && l.triage_group !== "PENDING" && (
              <span>Phân nhóm: {l.triage_group}</span>
            )}
            {l.test_code && <span className="font-mono">{l.test_code}</span>}
          </div>
        </Row>
      ))}
    </div>
  );
}

function Prescriptions({ rows }: { rows: Prescription[] }) {
  if (rows.length === 0) return <Empty text="Chưa có đơn thuốc." />;
  return (
    <div className="space-y-2">
      {rows.map((rx) => (
        <Row key={rx.id}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[#171717]">
              {rx.drug_name_raw ?? "—"}
            </span>
            <span className="text-xs text-[#888888]">
              {fmtDate(rx.created_at)}
            </span>
          </div>
          {rx.dosage_instructions && (
            <p className="mt-1 text-xs text-[#4d4d4d]">
              Cách dùng: {rx.dosage_instructions}
            </p>
          )}
          {rx.quantity && (
            <p className="text-xs text-[#71717a]">SL: {rx.quantity}</p>
          )}
        </Row>
      ))}
    </div>
  );
}

function Services({ rows }: { rows: Service[] }) {
  if (rows.length === 0) return <Empty text="Chưa có dịch vụ." />;
  return (
    <div className="space-y-2">
      {rows.map((s) => (
        <Row key={s.id}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[#171717]">
              {s.service_name_raw ?? "—"}
            </span>
            <span className="text-xs text-[#888888]">
              {fmtDate(s.ordered_at ?? s.finished_at)}
            </span>
          </div>
          <div className="mt-1 flex flex-wrap gap-x-3 text-xs text-[#71717a]">
            {s.status && <span>{s.status}</span>}
            {s.performer_text && <span>NV: {s.performer_text}</span>}
          </div>
        </Row>
      ))}
    </div>
  );
}

function CskhList({ rows }: { rows: Cskh[] }) {
  if (rows.length === 0) return <Empty text="Chưa có hoạt động CSKH." />;
  return (
    <div className="space-y-2">
      {rows.map((c) => (
        <Row key={c.id}>
          <div className="flex items-center justify-between gap-2">
            <span className="font-medium text-[#171717]">
              {c.category ?? "CSKH"}
            </span>
            <span className="text-xs text-[#888888]">
              {fmtDate(c.source_created_at)}
            </span>
          </div>
          {(c.description || c.action_data) && (
            <p className="mt-1 text-xs text-[#4d4d4d]">
              {c.description || c.action_data}
            </p>
          )}
          {c.status && (
            <p className="mt-0.5 text-xs text-[#71717a]">{c.status}</p>
          )}
        </Row>
      ))}
    </div>
  );
}
