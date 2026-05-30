// Server-only role resolution. Reads the ``cai_role`` cookie (the
// operator's chosen role in the single-root-account model) and the
// linked ``staff`` row, exposing a single "active context" the pages
// gate on.
//
// Resolution order for the ACTIVE ROLE:
//   1. ``cai_role`` cookie (set by the role picker).
//   2. The linked staff row's ``primary_department`` (real per-staff login).
//   3. null → caller should be sent to /select-role.
//
// ACTING STAFF (for the doctor "Lịch của tôi" scope + greeting):
//   - Doctor roles: the ``cai_acting_staff`` cookie (a staff.id the root
//     account is impersonating), else the linked staff row.
//   - Other roles: the linked staff row (may be null for the root account).

import { cache } from "react";
import { cookies } from "next/headers";
import { getSupabaseServer } from "./supabase-server";
import {
  ACTING_STAFF_COOKIE,
  ROLE_COOKIE,
  type RoleKey,
  isValidRole,
  roleDef,
} from "./role-defs";

export interface StaffLite {
  id: string;
  full_name: string;
  short_name: string | null;
  primary_department: string;
  primary_location_id: string | null;
}

const STAFF_COLUMNS =
  "id, full_name, short_name, primary_department, primary_location_id";

/** Staff row linked to the logged-in auth user. Null for the root account. */
export const getLinkedStaff = cache(async (): Promise<StaffLite | null> => {
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data, error } = await supabase
    .from("staff")
    .select(STAFF_COLUMNS)
    .eq("auth_user_id", user.id)
    .maybeSingle();
  if (error || !data) return null;
  return data as StaffLite;
});

/** The actively-selected role (cookie wins, else linked staff dept, else null). */
export const getActiveRole = cache(async (): Promise<RoleKey | null> => {
  const store = await cookies();
  const cookieRole = store.get(ROLE_COOKIE)?.value;
  if (isValidRole(cookieRole)) return cookieRole;

  const staff = await getLinkedStaff();
  const dept = staff?.primary_department;
  if (isValidRole(dept)) return dept;
  return null;
});

/** The staff the current session acts as — drives "Lịch của tôi" + greeting. */
export const getActingStaff = cache(async (): Promise<StaffLite | null> => {
  const role = await getActiveRole();
  const def = roleDef(role);

  if (def?.isDoctor) {
    const store = await cookies();
    const actingId = store.get(ACTING_STAFF_COOKIE)?.value;
    if (actingId) {
      const supabase = await getSupabaseServer();
      const { data } = await supabase
        .from("staff")
        .select(STAFF_COLUMNS)
        .eq("id", actingId)
        .maybeSingle();
      if (data) return data as StaffLite;
    }
  }
  return getLinkedStaff();
});

/** Convenience bundle for pages that need both at once. */
export interface ActiveContext {
  role: RoleKey | null;
  staff: StaffLite | null;
}

export const getActiveContext = cache(async (): Promise<ActiveContext> => {
  const [role, staff] = await Promise.all([getActiveRole(), getActingStaff()]);
  return { role, staff };
});

// Re-export the pure helpers so callers can do a single import from "role".
export {
  isAdminRole,
  isDoctorRole,
  canManageAppointments,
  roleLanding,
  roleDef,
  ROLES,
  type RoleKey,
} from "./role-defs";
