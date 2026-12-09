import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

const PUBLIC_PATHS = new Set(["/login", "/setup", "/forbidden"]);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/images") ||
    pathname === "/favicon.ico" ||
    pathname === "/icon.svg"
  ) {
    return NextResponse.next();
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? "";
  const configured =
    Boolean(url && anonKey) &&
    !url.includes("your-project-ref") &&
    !anonKey.includes("your-supabase-anon-key");

  if (!configured) {
    if (pathname !== "/setup") {
      return NextResponse.redirect(new URL("/setup", request.url));
    }
    return NextResponse.next();
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
        response = NextResponse.next({ request });
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options)
        );
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (pathname.startsWith("/api/")) {
    return response;
  }

  if (!user) {
    if (!PUBLIC_PATHS.has(pathname)) {
      return NextResponse.redirect(new URL("/login", request.url));
    }
    return response;
  }

  // Ambil role & status aktif dari public.users
  const { data: profile } = await supabase
    .from("users")
    .select("role, is_active")
    .eq("id", user.id)
    .maybeSingle<{ role: "admin" | "kasir" | "gudang"; is_active: boolean }>();

  if (!profile || !profile.is_active) {
    await supabase.auth.signOut();
    const redirectRes = NextResponse.redirect(new URL("/login?error=inactive", request.url));
    return redirectRes;
  }

  const role = profile.role;

  if (pathname === "/" || pathname === "/login") {
    const dest = role === "kasir" ? "/pos" : "/dashboard";
    return NextResponse.redirect(new URL(dest, request.url));
  }

  // RBAC Route Guards sesuai matriks PRD
  const deny = () => NextResponse.rewrite(new URL("/forbidden", request.url), { status: 403 });

  if (pathname.startsWith("/users") && role !== "admin") {
    return deny();
  }

  if (pathname.startsWith("/reports/sales") && role !== "admin") {
    return deny();
  }

  if (
    (pathname.startsWith("/suppliers") ||
      pathname.startsWith("/purchases") ||
      pathname.startsWith("/reports/purchases") ||
      pathname.startsWith("/reports/inventory")) &&
    role === "kasir"
  ) {
    return deny();
  }

  if (
    (pathname === "/products/create" || /^\/products\/[^/]+\/edit$/.test(pathname)) &&
    role === "kasir"
  ) {
    return deny();
  }

  if ((pathname.startsWith("/pos") || pathname.startsWith("/sales")) && role === "gudang") {
    return deny();
  }

  return response;
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico|icon.svg|images/).*)"],
};
