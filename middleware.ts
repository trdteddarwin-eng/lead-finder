/**
 * Auth middleware.
 *
 * Refreshes the Supabase session every request, then gates routes:
 *   - /dashboard/**        → must be authenticated, else redirect to /sign-in
 *   - /sign-in, /sign-up   → if already authenticated, bounce to /dashboard
 *
 * The session-refresh dance follows the @supabase/ssr docs for Next.js
 * middleware: build a NextResponse, attach a Supabase client that mirrors
 * cookies onto both the request and response, call getUser() to refresh,
 * then return the response. Skipping this step would let access tokens
 * expire silently mid-session.
 */
import { NextResponse, type NextRequest } from "next/server";
import { createServerClient } from "@supabase/ssr";

const PROTECTED_PREFIX = "/dashboard";
const AUTH_PAGES = new Set(["/sign-in", "/sign-up"]);

export async function middleware(req: NextRequest): Promise<NextResponse> {
  let response = NextResponse.next({ request: req });

  const supabaseUrl = process.env["NEXT_PUBLIC_SUPABASE_URL"];
  const supabaseAnon = process.env["NEXT_PUBLIC_SUPABASE_ANON_KEY"];

  // If env isn't configured yet, never block requests — let pages render.
  if (!supabaseUrl || !supabaseAnon) {
    return response;
  }

  const supabase = createServerClient(supabaseUrl, supabaseAnon, {
    cookies: {
      getAll() {
        return req.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value, options } of cookiesToSet) {
          req.cookies.set(name, value);
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  // IMPORTANT: must call getUser() (not getSession()) to refresh the JWT.
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { pathname, search } = req.nextUrl;

  if (pathname.startsWith(PROTECTED_PREFIX) && !user) {
    const redirectUrl = req.nextUrl.clone();
    redirectUrl.pathname = "/sign-in";
    redirectUrl.search = `?next=${encodeURIComponent(pathname + search)}`;
    return NextResponse.redirect(redirectUrl);
  }

  if (AUTH_PAGES.has(pathname) && user) {
    const redirectUrl = req.nextUrl.clone();
    redirectUrl.pathname = "/dashboard";
    redirectUrl.search = "";
    return NextResponse.redirect(redirectUrl);
  }

  return response;
}

export const config = {
  // Skip Next internals + common static asset extensions.
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|css|js|map|txt|xml)$).*)",
  ],
};
