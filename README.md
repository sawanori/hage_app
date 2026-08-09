# Hair Progress Tracker

同一人物の過去写真と現在写真を比較し、一定の再現性で毛髪量の変化を測定するプロダクトのMVP実装。

仕様の詳細は [`docs/implementation-handoff.md`](./docs/implementation-handoff.md) を唯一の基本仕様とする（`CLAUDE.md` からimportされる）。

現在のフェーズ: **PHASE 0（Repository Bootstrap）**。Auth・DB Schema・画像解析・AI機能は未実装。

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

`.env.example` を `.env` にコピーして値を設定する（`.env` はGit管理しない）。

```bash
cp .env.example .env
```

## Root package.json スクリプト

```bash
pnpm dev:web    # Web dev server
pnpm dev:api    # API dev server
pnpm test:web   # Web test
pnpm test:api   # API test
pnpm lint       # 全workspace lint
```
