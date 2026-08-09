import { createClient } from "@/lib/supabase/server";
import { apiBaseUrl, parseApiResponse } from "./client";

/**
 * サーバ側からNestJS APIを叩く。
 *
 * 仕様 §7 のとおり、Supabase Access Tokenを `Authorization: Bearer` で送る。
 * ここで `getSession()` を使うのはトークンを取り出すためだけであり、
 * 「このユーザーは本人か」の判定はNestJS側のAuthGuardが行う。
 */
export async function authFetch<T>(
  path: string,
  init?: RequestInit,
): Promise<T> {
  const supabase = await createClient();
  const { data } = await supabase.auth.getSession();
  const accessToken = data.session?.access_token;

  if (!accessToken) {
    throw new Error("No active Supabase session.");
  }

  const response = await fetch(`${apiBaseUrl()}${path}`, {
    ...init,
    headers: {
      ...init?.headers,
      Authorization: `Bearer ${accessToken}`,
    },
    // 認証済みレスポンスをキャッシュさせない。
    cache: "no-store",
  });

  return parseApiResponse<T>(response);
}

/** `GET /v1/me` のレスポンス。 */
export interface MeResponse {
  id: string;
  email: string | null;
}

export function fetchMe(): Promise<MeResponse> {
  return authFetch<MeResponse>("/v1/me");
}
