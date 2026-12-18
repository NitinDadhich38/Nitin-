import { siteOrigin } from "@/lib/site-url";
import { NextResponse, type NextRequest } from "next/server";
import { updateSession } from "@/lib/supabase/middleware";
import { checkRateLimit } from "@/lib/rate-limit";

// Rate limit configurations from env or defaults
const RATE_LIMIT_AUTH_RPM = parseInt(process.env.RATE_LIMIT_AUTH_RPM || "10", 10);
const RATE_LIMIT_API_RPM = parseInt(process.env.RATE_LIMIT_API_RPM || "30", 10);

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Membership/admin browser calls are same-origin. Do not reflect arbitrary
  // Origin headers with credentialed CORS, which would expose signed-in APIs.
  if (pathname.startsWith("/api/") && !["GET", "HEAD", "OPTIONS"].includes(request.method)) {
    const origin = request.headers.get("origin");
    if (origin && origin !== (process.env.NODE_ENV === "production" || process.env.PRAN_REVIEW === "1" ? siteOrigin : request.nextUrl.origin)) {
      return NextResponse.json({ error: "Cross-origin requests are not allowed." }, { status: 403 });
    }
  }

  // 1. Client IP detection for rate-limiting
  const forwardedFor = request.headers.get("x-forwarded-for");
  const ip = forwardedFor ? forwardedFor.split(",")[0].trim() : "127.0.0.1";

  // 2. Rate-limiting for API endpoints
  if (pathname.startsWith("/api/")) {
    const isAuthEndpoint =
      pathname.startsWith("/api/auth/") ||
      pathname === "/api/membership/sign-in" ||
      pathname.startsWith("/api/login") ||
      pathname.startsWith("/api/register");
    const limit = isAuthEndpoint ? RATE_LIMIT_AUTH_RPM : RATE_LIMIT_API_RPM;
    const key = `${isAuthEndpoint ? "auth" : "api"}:${ip}`;

    const rateResult = checkRateLimit(key, limit, 60);

    if (!rateResult.success) {
      return new NextResponse(
        JSON.stringify({
          error: "Too many requests. Please slow down and try again later.",
          retryAfter: rateResult.resetInSeconds,
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": rateResult.resetInSeconds.toString(),
            "X-RateLimit-Limit": rateResult.limit.toString(),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": rateResult.resetInSeconds.toString(),
          },
        }
      );
    }
  }

  // 3. Update Supabase session
  const { supabaseResponse, user, supabase } = await updateSession(request);

  // A PRAN personal member must stay inside the private membership area. The
  // same authenticated session must not open the separate buyer/seller KYC
  // flows or their data APIs by navigating directly to those URLs.
  const commercialOnlyPath =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/api/kyc/") ||
    pathname.startsWith("/api/buyer/") ||
    pathname.startsWith("/api/seller/") ||
    pathname.startsWith("/api/projects/");
  if (commercialOnlyPath && user && supabase) {
    const { data: memberRow } = await supabase
      .from("member")
      .select("id")
      .eq("user_id", user.id)
      .maybeSingle();
    if (memberRow) {
      if (pathname.startsWith("/api/")) {
        return NextResponse.json({ error: "This area is not available to membership accounts." }, { status: 403 });
      }
      return NextResponse.redirect(new URL("/membership/account", request.url));
    }
  }

  // 4. Every admin URL (including APIs and unlisted future routes) is protected
  // centrally. The sign-in screen is public; no admin data or actions are.
  const isAdminPath = pathname === "/admin" || pathname.startsWith("/admin/");
  const isAdminApi = pathname === "/api/admin" || pathname.startsWith("/api/admin/");
  const isPublicAdminSignIn = pathname === "/admin/sign-in";
  if ((isAdminPath && !isPublicAdminSignIn) || isAdminApi) {
    const deny = (status: 401 | 403) => isAdminApi
      ? NextResponse.json({ error: status === 401 ? "Authentication required." : "Access denied." }, { status })
      : NextResponse.redirect(new URL("/admin/sign-in", request.url));
    // Isolated loopback preview uses the signed local session. Each console
    // page/API verifies its signature and staff row in getStaffContext/staffCaller.
    if (process.env.NODE_ENV === "development" && process.env.PRAN_MEMBERSHIP_BACKEND === "local" &&
        !process.env.NEXT_PUBLIC_SUPABASE_URL && !pathname.includes("/kyc") &&
        request.cookies.has("pran_ms_session")) return supabaseResponse;
    if (!user || !supabase) return deny(401);

    const { data: staff } = await supabase.from("staff").select("id").eq("user_id", user.id).eq("active", true).maybeSingle();
    if (!staff) return deny(403);

    // The marketplace KYC console has an additional, independent role gate.
    if (pathname.startsWith("/admin/kyc") || pathname.startsWith("/api/admin/kyc")) {
      const { data: profile } = await supabase.from("user_profiles").select("role").eq("id", user.id).maybeSingle();
      if (profile?.role !== "ADMIN") return deny(403);
    }
  } else if (
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/onboarding")
  ) {
    if (!user) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("next", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  // 5. Auth pages redirect if already logged in
  const isAuthPage =
    pathname === "/login" ||
    pathname === "/register" ||
    pathname === "/forgot-password";

  if (isAuthPage && user) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  if (pathname.startsWith("/api/") && request.method === "OPTIONS") {
    return new NextResponse(null, { status: 204 });
  }

  return supabaseResponse;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except for:
     * - _next/static (static files)
     * - _next/image (image optimization files)
     * - favicon.ico (favicon file)
     * - images, icons, and static assets in public/
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|avif|woff|woff2|ico)$).*)",
  ],
};
