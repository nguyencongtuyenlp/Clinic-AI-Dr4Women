// Pure role definitions — NO server imports, so this module is safe to
// import from anywhere (proxy.ts / edge, client components, server
// components). The server-only helpers (cookie + DB lookups) live in
// ``role.ts`` and build on top of this.
//
// "Single root account" model (Phase 1 demo): one Supabase Auth account
// logs in, then the operator PICKS which role to view as. The choice is
// stored in the ``cai_role`` cookie and drives every role gate in the
// dashboard. The older per-staff login still works — when no cookie is
// set we fall back to the linked staff row's ``primary_department``.

export type RoleKey =
  | "RECEPTION"
  | "CSKH"
  | "DOCTOR"
  | "ULTRASOUND_DOCTOR"
  | "NURSE_ULTRASOUND"
  | "MANAGEMENT";

/** Cookie holding the actively-selected role (see role.ts / api/role). */
export const ROLE_COOKIE = "cai_role";
/** Cookie holding the staff.id a DOCTOR-role session is "acting as". */
export const ACTING_STAFF_COOKIE = "cai_acting_staff";

export interface RoleDef {
  key: RoleKey;
  /** Full Vietnamese label. */
  label: string;
  /** One-line description shown on the role-picker card. */
  description: string;
  /** Lucide icon name (resolved in the picker / sidebar). */
  icon: string;
  /** Where this role lands after being selected. */
  landing: string;
  /** Doctor-type roles can scope appointments to "of mine" + need a staff.id. */
  isDoctor: boolean;
  /** MANAGEMENT — sees Reports + Settings, full nav. */
  isAdmin: boolean;
  /** Front-desk roles allowed to confirm / cancel appointments. */
  canManageAppointments: boolean;
}

// Order = display order on the picker.
export const ROLES: RoleDef[] = [
  {
    key: "RECEPTION",
    label: "Lễ tân",
    description: "Đón khách, xác nhận lịch hẹn, ghi nhận khách đến khám.",
    icon: "ConciergeBell",
    landing: "/appointments",
    isDoctor: false,
    isAdmin: false,
    canManageAppointments: true,
  },
  {
    key: "CSKH",
    label: "CSKH",
    description: "Chăm sóc khách hàng: đặt lịch, nhắc tái khám, theo dõi công việc.",
    icon: "Headset",
    landing: "/tasks",
    isDoctor: false,
    isAdmin: false,
    canManageAppointments: true,
  },
  {
    key: "DOCTOR",
    label: "Bác sĩ",
    description: "Xem lịch khám của mình, hồ sơ và lịch sử khám của bệnh nhân.",
    icon: "Stethoscope",
    landing: "/appointments?scope=me",
    isDoctor: true,
    isAdmin: false,
    canManageAppointments: false,
  },
  {
    key: "ULTRASOUND_DOCTOR",
    label: "Bác sĩ Siêu âm",
    description: "Lịch siêu âm của mình, kết quả và lịch sử bệnh nhân.",
    icon: "Activity",
    landing: "/appointments?scope=me",
    isDoctor: true,
    isAdmin: false,
    canManageAppointments: false,
  },
  {
    key: "NURSE_ULTRASOUND",
    label: "Điều dưỡng",
    description: "Hỗ trợ khám, tra cứu danh sách bệnh nhân và lịch hẹn.",
    icon: "HeartPulse",
    landing: "/patients",
    isDoctor: false,
    isAdmin: false,
    canManageAppointments: true,
  },
  {
    key: "MANAGEMENT",
    label: "Quản lý",
    description: "Toàn quyền: tổng quan, báo cáo, cài đặt và quản lý tài khoản.",
    icon: "ShieldCheck",
    landing: "/home",
    isDoctor: false,
    isAdmin: true,
    canManageAppointments: true,
  },
];

const ROLE_BY_KEY = new Map<string, RoleDef>(ROLES.map((r) => [r.key, r]));

export function isValidRole(key: string | null | undefined): key is RoleKey {
  return !!key && ROLE_BY_KEY.has(key);
}

export function roleDef(key: string | null | undefined): RoleDef | null {
  return key ? ROLE_BY_KEY.get(key) ?? null : null;
}

export function isDoctorRole(key: string | null | undefined): boolean {
  return roleDef(key)?.isDoctor ?? false;
}

export function isAdminRole(key: string | null | undefined): boolean {
  return roleDef(key)?.isAdmin ?? false;
}

export function canManageAppointments(key: string | null | undefined): boolean {
  return roleDef(key)?.canManageAppointments ?? false;
}

/** Landing path for a role; the role picker when the role is unknown. */
export function roleLanding(key: string | null | undefined): string {
  return roleDef(key)?.landing ?? "/select-role";
}
