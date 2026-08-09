import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { AppHeader } from "@/components/layout/app-header";
import { createClient } from "@/lib/supabase/server";

/**
 * 保護レイアウト（仕様 §5）。
 *
 * proxy.ts の先回りリダイレクトはあくまで最適化なので、
 * 認可の実体はここで判定する。
 * `getClaims()` はJWTを検証したうえでクレームを返すため、Cookieの値をそのまま信用しない。
 */
export default async function AppLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();

  if (data === null) {
    redirect("/login");
  }

  return (
    <>
      <AppHeader email={data.claims.email ?? null} />
      {children}
    </>
  );
}
