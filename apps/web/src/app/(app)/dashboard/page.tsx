import { fetchMe } from "@/lib/api/auth-fetch";

/**
 * PHASE 1の疎通確認用ダッシュボード。
 *
 * ここで表示される値は Web → NestJS → Supabase を通って返ってきたものであり、
 * 「NestJSが検証済みJWTからユーザーを確定できている」ことの証拠になる。
 * 撮影・解析のUIはPHASE 3以降で作る。
 */
export default async function DashboardPage() {
  const me = await fetchMe();

  return (
    <main style={{ maxWidth: "40rem", margin: "2rem auto", padding: "0 1.5rem" }}>
      <h1>ダッシュボード</h1>

      <p style={{ marginTop: "1rem", opacity: 0.8 }}>
        NestJS の <code>GET /v1/me</code> から取得した、検証済みトークン由来の情報です。
      </p>

      <dl
        style={{
          display: "grid",
          gridTemplateColumns: "auto 1fr",
          gap: "0.5rem 1.5rem",
          marginTop: "1.5rem",
        }}
      >
        <dt>
          <strong>User ID</strong>
        </dt>
        <dd style={{ margin: 0 }}>
          <code>{me.id}</code>
        </dd>

        <dt>
          <strong>Email</strong>
        </dt>
        <dd style={{ margin: 0 }}>{me.email ?? "(未設定)"}</dd>
      </dl>
    </main>
  );
}
