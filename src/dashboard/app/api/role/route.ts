// Set the active role for the single-root-account session.
//
//   POST { role, actingStaffId? }
//     → writes the ``cai_role`` cookie (and ``cai_acting_staff`` for
//       doctor roles), returns { ok, landing }.
//
// Any authenticated user may choose a role — this is the demo model the
// clinic asked for (one root login, pick which role to view as). The
// cookies are httpOnly so client JS can't tamper; the server + proxy read
// them to gate every page.

import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getSupabaseServer } from "../../../lib/supabase-server";
import {
  ACTING_STAFF_COOKIE,
  ROLE_COOKIE,
  isValidRole,
  roleDef,
  roleLanding,
} from "../../../lib/role-defs";

const ONE_MONTH = 60 * 60 * 24 * 30;

interface Body {
  role?: string;
  actingStaffId?: string;
}

export async function POST(request: Request) {
  const supabase = await getSupabaseServer();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const role = body.role;
  if (!isValidRole(role)) {
    return NextResponse.json({ error: "Vai trò không hợp lệ." }, { status: 400 });
  }

  const def = roleDef(role);
  const store = await cookies();
  const cookieOpts = {
    httpOnly: true,
    sameSite: "lax" as const,
    path: "/",
    maxAge: ONE_MONTH,
    secure: process.env.NODE_ENV === "production",
  };

  // Doctor roles may impersonate a specific doctor so "Lịch của tôi"
  // resolves to a real staff.id. Validate the target is actually a doctor.
  if (def?.isDoctor) {
    const actingStaffId = (body.actingStaffId ?? "").trim();
    if (actingStaffId) {
      const { data: doc } = await supabase
        .from("staff")
        .select("id, primary_department")
        .eq("id", actingStaffId)
        .maybeSingle();
      if (
        !doc ||
        !["DOCTOR", "ULTRASOUND_DOCTOR"].includes(
          doc.primary_department as string,
        )
      ) {
        return NextResponse.json(
          { error: "Bác sĩ được chọn không hợp lệ." },
          { status: 400 },
        );
      }
      store.set(ACTING_STAFF_COOKIE, actingStaffId, cookieOpts);
    } else {
      store.set(ACTING_STAFF_COOKIE, "", { ...cookieOpts, maxAge: 0 });
    }
  } else {
    // Non-doctor role: clear any acting-doctor selection.
    store.set(ACTING_STAFF_COOKIE, "", { ...cookieOpts, maxAge: 0 });
  }

  store.set(ROLE_COOKIE, role, cookieOpts);

  return NextResponse.json({ ok: true, role, landing: roleLanding(role) });
}
