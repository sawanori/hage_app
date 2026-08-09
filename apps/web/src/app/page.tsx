import { redirect } from "next/navigation";

/**
 * ルートは常にダッシュボードへ送る。
 * 未認証の場合は proxy.ts と (app)/layout.tsx が `/login` へ戻す。
 */
export default function RootPage() {
  redirect("/dashboard");
}
