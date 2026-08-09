import { createBrowserClient } from "@supabase/ssr";

/**
 * Client Component用のSupabaseクライアント（仕様 §5）。
 *
 * `NEXT_PUBLIC_*` はビルド時に静的置換されるため、
 * 環境変数は必ず直接プロパティアクセスで読む（動的キーだと置換されない）。
 */
export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const publishableKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!supabaseUrl || !publishableKey) {
    throw new Error(
      "NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY must be set in apps/web/.env.local",
    );
  }

  return createBrowserClient(supabaseUrl, publishableKey);
}
