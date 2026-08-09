import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js 16 では `middleware.ts` が `proxy.ts` へ改名された。
 *
 * ここでの責務は2つ。
 *
 * 1. Supabaseセッションのリフレッシュ。
 *    レスポンス確定前に `getClaims()` を呼ばないと、更新されたトークンを
 *    Cookieへ書き戻せず毎リクエストでリフレッシュが走る。
 *
 * 2. 未認証ユーザーの先回りリダイレクト（最適化）。
 *
 * 認可の本体はここではない。Next.jsの公式ガイドが
 * 「proxyをセッション管理・認可の解決策にするな」と明記しているため、
 * 実際の保護は `(app)/layout.tsx` のServer Component側で行う。
 */

/** 未認証でもアクセスできるパス。 */
const PUBLIC_PATHS = ["/login", "/sign-up"];

export async function proxy(request: NextRequest): Promise<NextResponse> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set in apps/web/.env.local",
    );
  }

  const response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet, headers) {
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
        // 認証Cookieを載せたレスポンスがCDNにキャッシュされると
        // 他人のセッションが配られる。ライブラリが渡すno-store系ヘッダを必ず反映する。
        for (const [key, value] of Object.entries(headers)) {
          response.headers.set(key, value);
        }
      },
    },
  });

  const { data } = await supabase.auth.getClaims();
  const isAuthenticated = data !== null;

  const { pathname } = request.nextUrl;
  const isPublicPath = PUBLIC_PATHS.includes(pathname);

  if (!isAuthenticated && !isPublicPath) {
    return redirectPreservingCookies(request, response, "/login");
  }

  if (isAuthenticated && isPublicPath) {
    return redirectPreservingCookies(request, response, "/dashboard");
  }

  return response;
}

/**
 * リダイレクトしても、リフレッシュ済みセッションCookieを失わないようにする。
 */
function redirectPreservingCookies(
  request: NextRequest,
  source: NextResponse,
  pathname: string,
): NextResponse {
  const url = request.nextUrl.clone();
  url.pathname = pathname;
  url.search = "";

  const redirectResponse = NextResponse.redirect(url);

  for (const cookie of source.cookies.getAll()) {
    redirectResponse.cookies.set(cookie);
  }

  return redirectResponse;
}

export const config = {
  matcher: [
    // 静的アセットと画像最適化のリクエストでは動かさない。
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
