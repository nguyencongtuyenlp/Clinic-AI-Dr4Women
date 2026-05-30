// Sidebar role indicator + "switch role" link. Shows which role the
// single-root-account session is currently viewing as, and links back to
// the role picker so the operator can flip between Lễ tân / Bác sĩ / etc.

import Link from "next/link";
import { Repeat } from "lucide-react";

export default function RoleSwitch({
  roleLabel,
  staffName,
}: {
  roleLabel: string;
  staffName: string | null;
}) {
  return (
    <div className="mb-4 rounded-md border border-[#1f1f1f] bg-[#141414] px-3 py-2.5">
      <p className="text-[10px] uppercase tracking-wide text-[#71717a]">
        Đang xem với vai trò
      </p>
      <p className="mt-0.5 text-sm font-medium text-white">{roleLabel}</p>
      {staffName && (
        <p className="truncate text-xs text-[#a1a1aa]" title={staffName}>
          {staffName}
        </p>
      )}
      <Link
        href="/select-role"
        className="mt-2 inline-flex items-center gap-1.5 text-xs text-[#ec4899] hover:underline"
      >
        <Repeat size={12} strokeWidth={2} />
        Đổi vai trò
      </Link>
    </div>
  );
}
