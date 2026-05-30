// Front-desk appointment actions: confirm / check-in / cancel.
//
//   POST { id, action: "confirm" | "checkin" | "cancel" }
//
// Gate:
//   1. Caller must be authenticated.
//   2. The ACTIVE ROLE (cai_role cookie, else linked staff dept) must be a
//      front-desk role allowed to manage appointments (Lễ tân / CSKH /
//      Quản lý). Doctors are read-only here.
//   3. The status transition is validated against the row's current status
//      so a stale dashboard cannot clobber an already-advanced appointment.
//
// The mutation uses the service-role client because appointment RLS only
// grants SELECT to ``authenticated`` (migration 024) — writes are
// server-mediated. SUPABASE_SERVICE_ROLE_KEY is read from the server env
// only and never reaches the client. Unset → fail closed (503).

import { NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getSupabaseServer } from "../../../lib/supabase-server";
import { getActiveRole } from "../../../lib/role";
import { canManageAppointments } from "../../../lib/role-defs";

type Action = "confirm" | "checkin" | "cancel";

// allowed FROM-status per action → the resulting status.
const TRANSITIONS: Record<Action, { from: string[]; to: string }> = {
  confirm: { from: ["SCHEDULED"], to: "CONFIRMED" },
  checkin: { from: ["CONFIRMED", "SCHEDULED"], to: "CHECKED_IN" },
  cancel: { from: ["SCHEDULED", "CONFIRMED", "CHECKED_IN"], to: "CANCELLED" },
};

interface Body {
  id?: string;
  action?: Action;
}

export async function POST(request: Request) {
  // 1. Authenticated?
  const caller = await getSupabaseServer();
  const {
    data: { user },
  } = await caller.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Chưa đăng nhập." }, { status: 401 });
  }

  // 2. Active role allowed to manage appointments?
  const role = await getActiveRole();
  if (!canManageAppointments(role)) {
    return NextResponse.json(
      { error: "Vai trò hiện tại không có quyền xác nhận / huỷ lịch." },
      { status: 403 },
    );
  }

  let body: Body;
  try {
    body = (await request.json()) as Body;
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }
  const id = (body.id ?? "").trim();
  const action = body.action;
  if (!id) {
    return NextResponse.json({ error: "Thiếu id lịch hẹn." }, { status: 400 });
  }
  if (!action || !(action in TRANSITIONS)) {
    return NextResponse.json(
      { error: "action không hợp lệ (confirm | checkin | cancel)." },
      { status: 400 },
    );
  }

  const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const SERVICE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!SUPABASE_URL || !SERVICE_KEY) {
    return NextResponse.json(
      {
        error:
          "SUPABASE_SERVICE_ROLE_KEY chưa cấu hình trên server. Thêm vào " +
          "src/dashboard/.env.local rồi khởi động lại dashboard.",
      },
      { status: 503 },
    );
  }
  const admin = createClient(SUPABASE_URL, SERVICE_KEY, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // Read current status to validate the transition.
  const { data: appt, error: readErr } = await admin
    .from("appointment")
    .select("id, status")
    .eq("id", id)
    .maybeSingle();
  if (readErr) {
    return NextResponse.json({ error: readErr.message }, { status: 500 });
  }
  if (!appt) {
    return NextResponse.json(
      { error: "Lịch hẹn không tồn tại." },
      { status: 404 },
    );
  }

  const rule = TRANSITIONS[action];
  if (!rule.from.includes(appt.status as string)) {
    return NextResponse.json(
      {
        error: `Không thể ${action} lịch đang ở trạng thái ${appt.status}.`,
      },
      { status: 409 },
    );
  }

  const patch: Record<string, unknown> = {
    status: rule.to,
    updated_at: new Date().toISOString(),
  };
  if (action === "confirm") patch.confirmed_at = new Date().toISOString();
  if (action === "cancel") {
    patch.cancelled_at = new Date().toISOString();
    patch.cancellation_reason = "Huỷ bởi lễ tân (dashboard)";
  }

  const { error: updErr } = await admin
    .from("appointment")
    .update(patch)
    .eq("id", id);
  if (updErr) {
    return NextResponse.json({ error: updErr.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, id, status: rule.to });
}
