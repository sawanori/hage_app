# Hair Progress Tracker

同一人物の過去写真と現在写真を比較し、一定の再現性で毛髪量の変化を測定するプロダクトのMVP実装。

仕様の詳細は [`docs/implementation-handoff.md`](./docs/implementation-handoff.md) を唯一の基本仕様とする（`CLAUDE.md` からimportされる）。

現在のフェーズ: **PHASE 1（Authentication）完了**。DB Schema（profiles・RLS）・撮影・画像解析・AI機能は未実装。

## 構成

```text
apps/
├── web/        Next.js（App Router, TypeScript）
└── api/        NestJS（TypeScript）

services/
└── vision/     Python（FastAPI + uvicorn）

supabase/       Supabase local development構成（config.toml）
```

## 前提ツール

| ツール | 用途 |
|---|---|
| Node.js >= 20 | apps/web, apps/api |
| pnpm | Monorepo管理（`corepack enable` で有効化可） |
| Docker（起動している必要あり） | Supabase local stack |
| Python 3.11 | services/vision |
| uv | services/vision の依存管理・実行 |

Supabase CLIはグローバルインストールせず、root `package.json` の devDependency として導入し `pnpm supabase <command>` で使用する。

## セットアップ

```bash
pnpm install
```

## 起動方法

### Web（http://localhost:3000）

```bash
pnpm --filter web dev
# または
pnpm dev:web
```

### API（http://localhost:3001）

```bash
pnpm --filter api start:dev
# または
pnpm dev:api
```

`GET /health` でヘルスチェックできる。

### Vision（http://localhost:8001）

```bash
cd services/vision
uv sync
uv run uvicorn src.api.main:app --reload --port 8001
```

`GET /health` でヘルスチェックできる。

### Supabase local

Dockerを起動した状態で実行する。

```bash
pnpm supabase start
```

停止：

```bash
pnpm supabase stop
```

## ポート一覧

| サービス | ポート |
|---|---|
| Web (Next.js) | 3000 |
| API (NestJS) | 3001（`API_PORT`） |
| Vision (FastAPI) | 8001（PHASE 0時点の開発用デフォルト。仕様書に固定値の定義なし） |
| Supabase API | 54321 |
| Supabase DB (Postgres) | 54322 |
| Supabase Studio | 54323 |
| Supabase Inbucket (メールテスト) | 54324 |

## 環境変数

環境変数ファイルは2つに分ける。どちらもGit管理しない。

| ファイル | 用途 | 中身 |
|---|---|---|
| `.env`（リポジトリ直下） | API / Vision | `SUPABASE_*`、`API_PORT`、`WEB_ORIGIN`、`VISION_*` |
| `apps/web/.env.local` | Web | `NEXT_PUBLIC_*` の3つのみ |

Webへ Service Role Key を渡さないために分離している。`NEXT_PUBLIC_` 接頭辞の変数はブラウザへ配信されるため、
秘密鍵を `apps/web/.env.local` に書いてはいけない（仕様 §8）。

ローカル開発の値は Supabase CLI から取得できる。

```bash
# Supabaseを起動してから
pnpm supabase start

# 仕様 §9 の変数名で出力する
pnpm supabase status -o env \
  --override-name api.url=SUPABASE_URL \
  --override-name auth.publishable_key=SUPABASE_PUBLISHABLE_KEY \
  --override-name auth.secret_key=SUPABASE_SERVICE_ROLE_KEY
```

雛形は `.env.example` にある。

```bash
cp .env.example .env
```

`apps/web/.env.local` には次の3つを設定する。

```env
NEXT_PUBLIC_SUPABASE_URL=http://127.0.0.1:54321
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=<publishable key>
NEXT_PUBLIC_API_URL=http://localhost:3001
```

NestJSはリポジトリ直下の `.env` を読む（`apps/api/src/app.module.ts` の `ConfigModule`）。

## Root package.json スクリプト

```bash
pnpm dev:web    # Web dev server
pnpm dev:api    # API dev server
pnpm test:web   # Web test
pnpm test:api   # API test
pnpm lint       # 全workspace lint
```

## 認証（PHASE 1）

### 構成

```text
Browser
  │  email + password
  ▼
Supabase Auth ──► Access Token（Cookieでサーバ側とも共有）
  │
  ├─► Next.js Server Component が getClaims() で検証 → 未認証なら /login へ
  │
  └─► Authorization: Bearer <access_token>
        ▼
      NestJS AuthGuard が検証 → request.user.id を確定
        ▼
      GET /v1/me → 200 { id, email }
```

ユーザーIDは必ず検証済みJWTの `sub` クレームから取る。Request Bodyの `userId` は信用しない（仕様 §7）。

### 画面

| パス | 内容 |
|---|---|
| `/login` | ログイン |
| `/sign-up` | 新規登録 |
| `/dashboard` | 保護ページ。`GET /v1/me` の結果を表示 |

`apps/web/src/proxy.ts` はNext.js 16で `middleware.ts` から改名されたファイル。
セッションのリフレッシュと先回りリダイレクトのみを担当し、認可の実体は `(app)/layout.tsx` にある。

### 動作確認

Supabase・API・Webをすべて起動した状態で実行する。

```bash
# 未認証 → 401
curl -i http://localhost:3001/v1/me

# アクセストークンを取得（ローカルSupabase）
curl -s -X POST "http://127.0.0.1:54321/auth/v1/signup" \
  -H "apikey: <publishable key>" \
  -H "Content-Type: application/json" \
  -d '{"email":"you@example.com","password":"your-password"}'

# 認証済み → 200
curl -i -H "Authorization: Bearer <access_token>" http://localhost:3001/v1/me
```

自動テスト：

```bash
pnpm --filter api test       # AuthGuard ユニットテスト
pnpm --filter api test:e2e   # /v1/me の401・200をローカルSupabaseに対して実測
```

`test:e2e` はローカルSupabaseが起動していることを前提とする。停止している場合は
その旨のメッセージを出して失敗する。
