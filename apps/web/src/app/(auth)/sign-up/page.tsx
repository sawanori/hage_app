"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SignUpPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [needsEmailConfirmation, setNeedsEmailConfirmation] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setErrorMessage(null);
    setIsSubmitting(true);

    const supabase = createClient();
    const { data, error } = await supabase.auth.signUp({ email, password });

    if (error) {
      setErrorMessage(error.message);
      setIsSubmitting(false);
      return;
    }

    // メール確認が有効な環境ではsessionがnullで返る。
    // ローカル開発では config.toml の enable_confirmations = false のため即セッションが張られる。
    if (data.session === null) {
      setNeedsEmailConfirmation(true);
      setIsSubmitting(false);
      return;
    }

    router.refresh();
    router.replace("/dashboard");
  }

  if (needsEmailConfirmation) {
    return (
      <main style={{ maxWidth: "24rem", margin: "4rem auto", padding: "0 1rem" }}>
        <h1>確認メールを送信しました</h1>
        <p>メール内のリンクを開いて登録を完了してください。</p>
        <p style={{ marginTop: "1.5rem" }}>
          <Link href="/login">ログインへ戻る</Link>
        </p>
      </main>
    );
  }

  return (
    <main style={{ maxWidth: "24rem", margin: "4rem auto", padding: "0 1rem" }}>
      <h1>新規登録</h1>

      <form
        onSubmit={handleSubmit}
        style={{
          display: "flex",
          flexDirection: "column",
          gap: "0.75rem",
          marginTop: "1.5rem",
        }}
      >
        <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
          メールアドレス
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            autoComplete="email"
            required
          />
        </label>

        <label style={{ display: "flex", flexDirection: "column", gap: "0.25rem" }}>
          パスワード
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            autoComplete="new-password"
            minLength={6}
            required
          />
        </label>

        {errorMessage !== null && (
          <p role="alert" style={{ color: "#b00020" }}>
            {errorMessage}
          </p>
        )}

        <button type="submit" disabled={isSubmitting}>
          {isSubmitting ? "送信中..." : "登録"}
        </button>
      </form>

      <p style={{ marginTop: "1.5rem" }}>
        すでにアカウントがある場合は <Link href="/login">ログイン</Link>
      </p>
    </main>
  );
}
