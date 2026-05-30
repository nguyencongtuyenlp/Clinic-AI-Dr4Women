import { redirect } from "next/navigation";
import LogoutButton from "./LogoutButton";
import Nav from "./Nav";
import RoleSwitch from "./RoleSwitch";
import { getSupabaseServer } from "../../lib/supabase-server";
import { getActiveContext } from "../../lib/role";
import { isAdminRole, roleDef } from "../../lib/role-defs";

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  // Single-root-account model: the ROLE comes from the picker (cookie),
  // falling back to the linked staff row. No role chosen yet → make them
  // pick one first.
  const { role, staff } = await getActiveContext();
  if (!role) redirect("/select-role");

  const isAdmin = isAdminRole(role);
  const def = roleDef(role);

  return (
    <div className="flex min-h-screen bg-[#fafafa] font-sans">
      <aside className="flex w-[220px] flex-col bg-[#0a0a0a] px-3 py-5">
        <div className="mb-5 px-3">
          <h1 className="flex items-center gap-2 text-base font-medium text-white">
            <span className="h-2 w-2 rounded-full bg-[#ec4899]" />
            Dr4Women
          </h1>
        </div>

        <RoleSwitch
          roleLabel={def?.label ?? "—"}
          staffName={staff?.short_name ?? staff?.full_name ?? null}
        />

        <Nav isAdmin={isAdmin} />

        <div className="mt-auto border-t border-[#1f1f1f] px-3 pt-4">
          <p
            className="mb-2 truncate text-xs text-[#71717a]"
            title={user.email ?? ""}
          >
            {user.email}
          </p>
          <LogoutButton />
        </div>
      </aside>
      <main className="flex-1 p-8">{children}</main>
    </div>
  );
}
