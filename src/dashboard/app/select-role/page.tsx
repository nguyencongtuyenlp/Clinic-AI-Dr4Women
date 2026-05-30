// Role picker — the landing after login in the single-root-account model.
// Outside the (dashboard) route group so it renders full-screen without
// the sidebar. Auth is enforced by proxy.ts (this path is not public).

import { redirect } from "next/navigation";
import { getSupabaseServer } from "../../lib/supabase-server";
import { getActiveRole, getLinkedStaff } from "../../lib/role";
import { ROLES } from "../../lib/role-defs";
import RolePicker from "./RolePicker";

export const dynamic = "force-dynamic";

interface DoctorOption {
  id: string;
  name: string;
}

export default async function SelectRolePage() {
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const [staff, currentRole, doctorsRes] = await Promise.all([
    getLinkedStaff(),
    getActiveRole(),
    supabase
      .from("staff")
      .select("id, full_name, short_name, primary_department")
      .in("primary_department", ["DOCTOR", "ULTRASOUND_DOCTOR"])
      .eq("is_active", true)
      .order("full_name", { ascending: true }),
  ]);

  const doctors: DoctorOption[] = (
    (doctorsRes.data as
      | {
          id: string;
          full_name: string;
          short_name: string | null;
          primary_department: string;
        }[]
      | null) ?? []
  ).map((d) => ({ id: d.id, name: d.short_name ?? d.full_name }));

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[#fafafa] px-4 py-10">
      <div className="w-full max-w-3xl space-y-6">
        <header className="text-center">
          <h1 className="flex items-center justify-center gap-2 text-2xl font-semibold text-[#171717]">
            <span className="h-2.5 w-2.5 rounded-full bg-[#ec4899]" />
            Dr4Women
          </h1>
          <p className="mt-1 text-sm text-[#888888]">
            Chọn vai trò bạn muốn xem. Có thể đổi bất cứ lúc nào ở thanh bên.
          </p>
          <p className="mt-0.5 truncate text-xs text-[#a1a1aa]">
            {user.email}
            {staff ? ` · ${staff.short_name ?? staff.full_name}` : ""}
          </p>
        </header>

        <RolePicker
          roles={ROLES.map((r) => ({
            key: r.key,
            label: r.label,
            description: r.description,
            icon: r.icon,
            isDoctor: r.isDoctor,
          }))}
          doctors={doctors}
          currentRole={currentRole}
        />
      </div>
    </div>
  );
}
