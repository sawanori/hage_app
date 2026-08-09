# Hair Progress Tracker

実装仕様は以下を唯一の基本仕様とする。

@docs/implementation-handoff.md

---

# チーム編成（ハーネス運用）

本プロジェクトはマルチエージェント体制で開発する。役割は固定。

| 役割 | 担当 | 呼び出し方 |
|---|---|---|
| オーケストレーター / 最終レビュー | Fable 5（メインループ） | — |
| 重実装（DB/RLS・API境界・AIパイプライン・比較ロジック） | Opus | Agent tool `model: opus` |
| 定型実装（scaffold・UI・テスト・広域探索） | Sonnet | Agent tool `model: sonnet` / Explore |
| 第2レビュー（diffレビュー・仕様準拠クロスチェック） | Codex | `mcp__codex__codex`（sandbox read-only） |
| 第3レビュー（仕様全文との突き合わせ・セカンドオピニオン） | Gemini | `mcp__gemini-cli__ask-gemini` |

## 1 Phase の運用フロー

1. Fable: Plan提示（§67の5項目）→ ユーザー承認
2. Worker（Opus/Sonnet）: 実装。タスク指示末尾に `~/.claude/skills/fable-protocol/references/subagent-snippet.md` を貼付する
3. Fable: 成果物を自分で実行して検証（起動・テスト・ツール結果と突合）
4. Codex + Gemini: 並列レビュー
5. Fable: 指摘の採否判定 → 修正は Worker へ差し戻し
6. §67 形式で報告 → 停止 → commit はユーザー確認後

## 順守事項

- Worker への指示には、対象 Phase の仕様セクション番号を明記する（Worker は `docs/implementation-handoff.md` の該当箇所を読むこと）
- §67「実行前に確認を取る操作」（db reset / 適用済みMigration書き換え / git commit・push / Storage Object削除 / .env上書き）は Worker にも禁止。必ずメインループへ戻す
- §68 の禁止事項はレビューゲートの必須チェック項目とする
