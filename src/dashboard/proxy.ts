// Next 16 proxy file (renamed from `middleware` per the deprecation notice).
// Session refresh + auth gate: any request below the (dashboard) route group
// requires an authenticated user.

import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { ROLE_COOKIE, isValidRole, roleLanding } from "./lib/role-defs";

const PUBLIC_PATHS = [
  "/login",
  "/auth",
  "/forgot-password",
  "/reset-password",
];

export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value),
          );
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options),
          );
        },
      },
    },
  );

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((p) => pathname.startsWith(p));

  if (!user && !isPublic) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("redirect", pathname);
    return NextResponse.redirect(url);
  }

  if (user && pathname === "/login") {
    // Single-root-account model: the chosen role (cai_role cookie) wins.
    // No cookie yet → fall back to the linked staff row's department.
    // Neither → send to the role picker so the operator can choose.
    const cookieRole = request.cookies.get(ROLE_COOKIE)?.value;
    let landing = "/select-role";
    if (isValidRole(cookieRole)) {
      landing = roleLanding(cookieRole);
    } else {
      const { data: staff } = await supabase
        .from("staff")
        .select("primary_department")
        .eq("auth_user_id", user.id)
        .maybeSingle();
      const dept = staff?.primary_department;
      if (isValidRole(dept)) landing = roleLanding(dept);
    }

    const url = request.nextUrl.clone();
    const [path, search] = landing.split("?");
    url.pathname = path;
    url.search = search ? `?${search}` : "";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  // Skip Next internals + static assets. Everything else passes through the gate.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
