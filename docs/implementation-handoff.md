# Hair Progress Tracker
## Claude Code Implementation Handoff

Version: 0.1  
Status: MVP Implementation Ready  
Implementation Agent: Claude Code

---

# 0. Claude Codeへの最重要指示

あなた（Claude Code）は本プロジェクトの実装担当エンジニアである。

本ドキュメントが唯一の基本仕様である。

リポジトリ直下の`CLAUDE.md`から本ファイルをimportし、全セッションで自動的に読み込まれる状態にすること。

`CLAUDE.md`：

```md
# Hair Progress Tracker

実装仕様は以下を唯一の基本仕様とする。

@docs/implementation-handoff.md
```

本ファイルは`docs/implementation-handoff.md`として配置する。

ファイル名に空白を含めない（`@`importが解決できないため）。

このドキュメントに書かれているアーキテクチャ、責務分離、データ構造、API境界を維持したまま実装すること。

独自判断で以下を変更しないこと。

- Next.jsから直接AI処理を呼ぶ
- Next.jsにビジネスロジックを集約する
- Supabase StorageをPublic Bucketにする
- LLMへ直接頭皮写真を渡して毛髪量を判定する
- AGA診断機能を追加する
- 薬の推奨機能を追加する
- React NativeアプリをMVP段階で作る
- 課金機能を追加する
- モデルVersion管理を省略する
- Confidence判定を省略する

MVPでは、

> 「同一人物の過去写真と現在写真を比較し、一定の再現性で変化量を測定できるか」

の検証を最優先する。

UIの完成度よりも、

1. データの正しさ
2. 画像管理
3. 再現可能性
4. AI解析パイプライン
5. Version管理

を優先する。

---

# 1. プロジェクト概要

ユーザーが定期的に頭髪・頭皮写真を記録し、

- FRONT
- LEFT_TEMPLE
- RIGHT_TEMPLE
- TOP
- CROWN

の5方向について時系列比較を行う。

写真をComputer Visionによって解析し、

- Scalp Visibility Ratio
- Hair Coverage Ratio
- Hairline Metric
- Crown Metric
- Temple Metric

等を数値として保存する。

薬・育毛剤等の使用開始日も記録し、画像解析結果と同じTimeline上で表示する。

---

# 2. MVPで実現するユーザーフロー

```text
Sign Up
   ↓
Login
   ↓
初回Baseline Session作成
   ↓
5方向撮影
   ↓
画像Upload
   ↓
Quality Check
   ↓
AI Analysis
   ↓
Baseline保存
   ↓

数日〜数週間後

   ↓
新しいCapture Session
   ↓
5方向撮影
   ↓
Quality Check
   ↓
AI Analysis
   ↓
Baselineとの比較
   ↓
変化量表示
   ↓
Timeline表示
   ↓
Treatment履歴と重ねる
```

---

# 3. Architecture

```text
┌─────────────────────────────┐
│          Browser            │
└──────────────┬──────────────┘
               │
               ▼
┌─────────────────────────────┐
│       Next.js Web App       │
│                             │
│ UI                          │
│ Auth Session                │
│ Upload                      │
│ Dashboard                   │
│ Timeline                    │
└──────────────┬──────────────┘
               │
        Authorization JWT
               │
               ▼
┌─────────────────────────────┐
│         NestJS API          │
│                             │
│ Authorization               │
│ Capture Sessions            │
│ Photos                      │
│ Treatments                  │
│ Analysis Jobs               │
│ Timeline                    │
└────────────┬────────────────┘
             │
             ▼
┌─────────────────────────────┐
│          Supabase           │
│                             │
│ Auth                        │
│ PostgreSQL                  │
│ Private Storage             │
└────────────┬────────────────┘
             │
             │ analysis_jobs
             ▼
┌─────────────────────────────┐
│      Python AI Worker       │
│                             │
│ FastAPI                     │
│ OpenCV                      │
│ PyTorch                     │
│ MediaPipe                   │
│ Pillow                      │
└────────────┬────────────────┘
             │
             ▼
      analysis_results
```

Next.js App RouterはUIを担当する。

NestJSをWeb版・将来のReact Native版で共通利用するBackend APIとする。

Next.js Route Handlerを主要Backendとして使用しない。

---

# 4. Repository Structure

以下のMonorepo構造を使用する。

```text
hair-progress/
│
├── apps/
│   │
│   ├── web/
│   │   ├── src/
│   │   │   ├── app/
│   │   │   ├── components/
│   │   │   ├── features/
│   │   │   ├── lib/
│   │   │   └── types/
│   │   ├── public/
│   │   ├── package.json
│   │   └── tsconfig.json
│   │
│   └── api/
│       ├── src/
│       │   ├── auth/
│       │   ├── users/
│       │   ├── capture-sessions/
│       │   ├── photos/
│       │   ├── treatments/
│       │   ├── analysis/
│       │   ├── comparisons/
│       │   ├── timeline/
│       │   ├── supabase/
│       │   ├── common/
│       │   ├── app.module.ts
│       │   └── main.ts
│       ├── test/
│       └── package.json
│
├── services/
│   └── vision/
│       ├── src/
│       │   ├── api/
│       │   ├── worker/
│       │   ├── pipeline/
│       │   ├── quality/
│       │   ├── alignment/
│       │   ├── segmentation/
│       │   ├── metrics/
│       │   ├── storage/
│       │   └── db/
│       ├── tests/
│       ├── models/
│       ├── pyproject.toml
│       └── README.md
│
├── packages/
│   └── api-client/
│
├── supabase/
│   ├── migrations/
│   ├── seed.sql
│   └── config.toml
│
├── docs/
│   ├── implementation-handoff.md
│   ├── architecture.md
│   ├── ai-pipeline.md
│   ├── capture-protocol.md
│   └── api.md
│
├── CLAUDE.md
├── pnpm-workspace.yaml
├── package.json
├── .env.example
├── .gitignore
└── README.md
```

TypeScript Monorepoはpnpm workspaceを使用する。

MVPではTurborepoは必須としない。

`CLAUDE.md`は`docs/implementation-handoff.md`をimportする薄いファイルとする。

仕様本体を`CLAUDE.md`へ二重に書かない。

---

# 5. Web Application Files

```text
apps/web/src/

app/
├── page.tsx
│
├── (auth)/
│   ├── login/
│   │   └── page.tsx
│   │
│   └── sign-up/
│       └── page.tsx
│
├── (app)/
│   ├── layout.tsx
│   │
│   ├── dashboard/
│   │   └── page.tsx
│   │
│   ├── capture/
│   │   ├── new/
│   │   │   └── page.tsx
│   │   └── [sessionId]/
│   │       └── page.tsx
│   │
│   ├── results/
│   │   └── [sessionId]/
│   │       └── page.tsx
│   │
│   ├── timeline/
│   │   └── page.tsx
│   │
│   ├── treatments/
│   │   └── page.tsx
│   │
│   └── settings/
│       └── page.tsx
│
components/
├── ui/
├── layout/
│   ├── app-header.tsx
│   └── bottom-navigation.tsx
│
features/
├── auth/
├── capture/
├── analysis/
├── timeline/
└── treatments/
│
lib/
├── api/
│   ├── client.ts
│   └── auth-fetch.ts
│
├── supabase/
│   ├── client.ts
│   └── server.ts
│
└── constants/
    └── capture.ts
```

Supabaseの現在のSSR構成では`@supabase/ssr`を使ってBrowser ClientとServer Clientを分ける方式を使用する。

---

# 6. NestJS Files

```text
apps/api/src/

auth/
├── auth.module.ts
├── auth.guard.ts
├── current-user.decorator.ts
└── auth-user.interface.ts

supabase/
├── supabase.module.ts
├── supabase-user.service.ts
└── supabase-admin.service.ts

capture-sessions/
├── capture-sessions.module.ts
├── capture-sessions.controller.ts
├── capture-sessions.service.ts
└── dto/
    ├── create-capture-session.dto.ts
    └── capture-session-response.dto.ts

photos/
├── photos.module.ts
├── photos.controller.ts
├── photos.service.ts
└── dto/
    ├── create-photo.dto.ts
    └── complete-photo-upload.dto.ts

analysis/
├── analysis.module.ts
├── analysis.controller.ts
├── analysis.service.ts
└── dto/
    └── create-analysis-job.dto.ts

treatments/
├── treatments.module.ts
├── treatments.controller.ts
├── treatments.service.ts
└── dto/
    ├── create-treatment.dto.ts
    └── update-treatment.dto.ts

comparisons/
├── comparisons.module.ts
├── comparisons.controller.ts
└── comparisons.service.ts

timeline/
├── timeline.module.ts
├── timeline.controller.ts
└── timeline.service.ts

common/
├── filters/
├── interceptors/
└── exceptions/
```

NestJSではGlobal ValidationPipeを有効にする。

```ts
app.useGlobalPipes(
  new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
  }),
);
```

API仕様は`@nestjs/swagger`からOpenAPI JSONを生成する。

---

# 7. Authentication Architecture

Web：

```text
Supabase Auth
     ↓
Access Token
     ↓
Authorization: Bearer TOKEN
     ↓
NestJS
```

NestJSのAuthGuardでJWTを検証する。

原則としてSupabaseの検証済みユーザーIDを、

```ts
request.user.id
```

へ格納する。

ユーザーIDをRequest Bodyから受け取ってはいけない。

悪い例：

```json
{
  "userId": "xxxx"
}
```

禁止。

必ずJWTから取得する。

---

# 8. Supabase Clientを2種類用意する

## User Client

ユーザーJWTを利用。

通常のユーザーデータ操作に使用。

RLSが有効。

## Admin Client

Service Roleを利用。

用途は限定する。

- AI Worker
- Storage存在確認
- System処理
- Job管理

Service Role KeyをBrowserへ絶対に送信しない。

---

# 9. Environment Variables

root `.env.example`

```env
# WEB

NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
NEXT_PUBLIC_API_URL=http://localhost:3001


# API

SUPABASE_URL=
SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=

API_PORT=3001
WEB_ORIGIN=http://localhost:3000


# VISION

VISION_SUPABASE_URL=
VISION_SUPABASE_SERVICE_ROLE_KEY=

VISION_WORKER_ID=worker-local-01

MODEL_VERSION=hair-segmentation-v0
ALGORITHM_VERSION=metrics-v0
CAPTURE_PROTOCOL_VERSION=CAPTURE_PROTOCOL_V1
```

`.env`をGitへCommitしない。

---

# 10. Database Migration

最初のMigration：

```text
supabase/migrations/
202608100001_initial_schema.sql
```

内容：

```sql
create extension if not exists pgcrypto;


-- ==========================================================
-- ENUMS
-- ==========================================================

create type public.capture_view_type as enum (
  'FRONT',
  'LEFT_TEMPLE',
  'RIGHT_TEMPLE',
  'TOP',
  'CROWN'
);

create type public.capture_session_status as enum (
  'DRAFT',
  'READY',
  'ANALYZING',
  'COMPLETED',
  'FAILED'
);

create type public.photo_status as enum (
  'PENDING_UPLOAD',
  'UPLOADED',
  'READY',
  'FAILED'
);

create type public.analysis_job_status as enum (
  'QUEUED',
  'RUNNING',
  'SUCCEEDED',
  'FAILED'
);

create type public.treatment_category as enum (
  'MEDICATION',
  'TOPICAL',
  'SHAMPOO',
  'SUPPLEMENT',
  'OTHER'
);

create type public.change_classification as enum (
  'IMPROVED',
  'UNCHANGED',
  'WORSENED',
  'INCONCLUSIVE'
);


-- ==========================================================
-- PROFILES
-- ==========================================================

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,

  display_name text,

  timezone text not null default 'Asia/Tokyo',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);


-- ==========================================================
-- CAPTURE SESSIONS
-- ==========================================================

create table public.capture_sessions (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  captured_at timestamptz not null default now(),

  protocol_version text not null,

  is_baseline boolean not null default false,

  status public.capture_session_status
    not null default 'DRAFT',

  notes text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index capture_sessions_user_date_idx
  on public.capture_sessions(user_id, captured_at desc);


-- ==========================================================
-- PHOTOS
-- ==========================================================

create table public.photos (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  session_id uuid not null
    references public.capture_sessions(id)
    on delete cascade,

  view_type public.capture_view_type not null,

  storage_path text not null unique,

  mime_type text not null,

  file_size_bytes bigint,

  width integer,
  height integer,

  quality_score numeric(5,2),

  blur_score numeric(5,2),
  exposure_score numeric(5,2),
  framing_score numeric(5,2),
  pose_score numeric(5,2),

  status public.photo_status
    not null default 'PENDING_UPLOAD',

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique(session_id, view_type)
);

create index photos_session_idx
  on public.photos(session_id);

create index photos_user_idx
  on public.photos(user_id);


-- ==========================================================
-- ANALYSIS JOBS
-- ==========================================================

create table public.analysis_jobs (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  session_id uuid not null
    references public.capture_sessions(id)
    on delete cascade,

  status public.analysis_job_status
    not null default 'QUEUED',

  model_version text not null,

  algorithm_version text not null,

  attempts integer not null default 0,

  locked_by text,
  locked_at timestamptz,

  error_code text,
  error_message text,

  created_at timestamptz not null default now(),

  started_at timestamptz,
  finished_at timestamptz
);

create index analysis_jobs_queue_idx
  on public.analysis_jobs(status, created_at);

create unique index analysis_jobs_active_session_idx
  on public.analysis_jobs(session_id)
  where status in ('QUEUED', 'RUNNING');


-- ==========================================================
-- ANALYSIS RESULTS
-- ==========================================================

create table public.analysis_results (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  photo_id uuid not null
    references public.photos(id)
    on delete cascade,

  model_version text not null,
  algorithm_version text not null,

  scalp_visibility_ratio numeric(8,6),

  hair_coverage_ratio numeric(8,6),

  hairline_metric numeric(12,6),
  crown_metric numeric(12,6),
  temple_metric numeric(12,6),

  segmentation_confidence numeric(8,6),
  alignment_confidence numeric(8,6),
  overall_confidence numeric(8,6),

  normalized_storage_path text,
  mask_storage_path text,

  metrics jsonb not null default '{}'::jsonb,

  created_at timestamptz not null default now(),

  unique(
    photo_id,
    model_version,
    algorithm_version
  )
);

create index analysis_results_user_idx
  on public.analysis_results(user_id);

create index analysis_results_photo_idx
  on public.analysis_results(photo_id);


-- ==========================================================
-- MEASUREMENT NOISE
-- ==========================================================

create table public.measurement_noise (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  protocol_version text not null,

  view_type public.capture_view_type not null,

  metric text not null,

  sample_count integer not null,

  median_value numeric(12,6),

  mad numeric(12,6),

  noise_threshold numeric(12,6) not null,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique(
    user_id,
    protocol_version,
    view_type,
    metric
  )
);


-- ==========================================================
-- TREATMENTS
-- ==========================================================

create table public.treatments (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  category public.treatment_category not null,

  name text not null,

  start_date date not null,

  end_date date,

  frequency_text text,

  dose_text text,

  notes text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  check(
    end_date is null
    or end_date >= start_date
  )
);

create index treatments_user_idx
  on public.treatments(user_id, start_date);


-- ==========================================================
-- COMPARISON RESULTS
-- ==========================================================

create table public.comparison_results (
  id uuid primary key default gen_random_uuid(),

  user_id uuid not null
    references auth.users(id)
    on delete cascade,

  baseline_session_id uuid not null
    references public.capture_sessions(id)
    on delete cascade,

  target_session_id uuid not null
    references public.capture_sessions(id)
    on delete cascade,

  view_type public.capture_view_type not null,

  metric text not null,

  baseline_value numeric(12,6),
  target_value numeric(12,6),

  delta numeric(12,6),

  noise_threshold numeric(12,6),

  confidence numeric(8,6),

  classification public.change_classification
    not null default 'INCONCLUSIVE',

  model_version text not null,
  algorithm_version text not null,

  created_at timestamptz not null default now(),

  unique(
    baseline_session_id,
    target_session_id,
    view_type,
    metric,
    model_version,
    algorithm_version
  )
);


-- ==========================================================
-- UPDATED_AT
-- ==========================================================

create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger capture_sessions_updated_at
before update on public.capture_sessions
for each row execute function public.set_updated_at();

create trigger photos_updated_at
before update on public.photos
for each row execute function public.set_updated_at();

create trigger measurement_noise_updated_at
before update on public.measurement_noise
for each row execute function public.set_updated_at();

create trigger treatments_updated_at
before update on public.treatments
for each row execute function public.set_updated_at();


-- ==========================================================
-- CREATE PROFILE AFTER SIGNUP
-- ==========================================================

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles(id)
  values(new.id)
  on conflict(id) do nothing;

  return new;
end;
$$;

create trigger on_auth_user_created
after insert on auth.users
for each row execute procedure public.handle_new_user();
```

---

# 11. RLS

SupabaseではRLSを全ユーザーテーブルで有効にする。

```sql
alter table public.profiles enable row level security;
alter table public.capture_sessions enable row level security;
alter table public.photos enable row level security;
alter table public.analysis_jobs enable row level security;
alter table public.analysis_results enable row level security;
alter table public.measurement_noise enable row level security;
alter table public.treatments enable row level security;
alter table public.comparison_results enable row level security;
```

Profiles：

```sql
create policy "profiles_select_own"
on public.profiles
for select
to authenticated
using (
  id = (select auth.uid())
);

create policy "profiles_update_own"
on public.profiles
for update
to authenticated
using (
  id = (select auth.uid())
)
with check (
  id = (select auth.uid())
);
```

残りのUser Owned Tableは同様に、

```sql
user_id = auth.uid()
```

を条件とする。

例：

```sql
create policy "capture_sessions_select_own"
on public.capture_sessions
for select
to authenticated
using (
  user_id = (select auth.uid())
);

create policy "capture_sessions_insert_own"
on public.capture_sessions
for insert
to authenticated
with check (
  user_id = (select auth.uid())
);

create policy "capture_sessions_update_own"
on public.capture_sessions
for update
to authenticated
using (
  user_id = (select auth.uid())
)
with check (
  user_id = (select auth.uid())
);

create policy "capture_sessions_delete_own"
on public.capture_sessions
for delete
to authenticated
using (
  user_id = (select auth.uid())
);
```

同じPolicyを、

- photos
- analysis_jobs
- analysis_results
- measurement_noise
- treatments
- comparison_results

へ作成する。

---

# 12. Storage Bucket

Private Bucket：

```text
hair-private
```

を作成する。

Storage path：

```text
{user_id}/
    sessions/
        {session_id}/
            original/
                {photo_id}.jpg

            normalized/
                {photo_id}.jpg

            masks/
                {photo_id}.png
```

Storageアクセス制御はSupabase StorageのRLSを使用する。StorageはPostgres RLSと統合されており、フォルダ名をユーザーIDにして`storage.foldername()`で所有者を制限できる。公式ドキュメントにも同方式の例がある。 

SQL：

```sql
insert into storage.buckets (
  id,
  name,
  public,
  file_size_limit,
  allowed_mime_types
)
values (
  'hair-private',
  'hair-private',
  false,
  15728640,
  array[
    'image/jpeg',
    'image/png',
    'image/heic',
    'image/heif'
  ]
)
on conflict(id) do nothing;
```

Upload：

```sql
create policy "hair_upload_own"
on storage.objects
for insert
to authenticated
with check (
  bucket_id = 'hair-private'
  and
  (storage.foldername(name))[1]
    = (select auth.uid())::text
);
```

Read：

```sql
create policy "hair_read_own"
on storage.objects
for select
to authenticated
using (
  bucket_id = 'hair-private'
  and
  (storage.foldername(name))[1]
    = (select auth.uid())::text
);
```

Delete：

```sql
create policy "hair_delete_own"
on storage.objects
for delete
to authenticated
using (
  bucket_id = 'hair-private'
  and
  (storage.foldername(name))[1]
    = (select auth.uid())::text
);
```

---

# 13. Upload Architecture

画像そのものをNestJS経由でUploadしない。

理由：

```text
Browser
  ↓
NestJS
  ↓
Storage
```

とするとAPI Serverの通信量が増える。

代わりに、

```text
Browser
   ↓
NestJS
   ↓
Photo Record作成
   ↓
Storage Path取得

Browser
   ↓
Supabase Storage
   ↓
Direct Upload

Browser
   ↓
NestJS
   ↓
Upload Complete
```

とする。

---

# 14. API Base

```text
/v1
```

API Responseは原則JSON。

日時はISO 8601。

RatioはDB内部では、

```text
0.0 - 1.0
```

として保存する。

UIだけで、

```text
0.128
↓
12.8%
```

へ変換する。

---

# 15. API: Capture Session

## POST /v1/capture-sessions

Request：

```json
{
  "capturedAt": "2026-08-10T05:00:00+09:00",
  "protocolVersion": "CAPTURE_PROTOCOL_V1",
  "isBaseline": true
}
```

Response：

```json
{
  "id": "uuid",
  "capturedAt": "2026-08-10T05:00:00+09:00",
  "protocolVersion": "CAPTURE_PROTOCOL_V1",
  "isBaseline": true,
  "status": "DRAFT"
}
```

`user_id`はJWTから設定する。

---

# 16. API: Photo Allocation

## POST /v1/capture-sessions/:sessionId/photos

Request：

```json
{
  "viewType": "FRONT",
  "mimeType": "image/jpeg"
}
```

Server：

```text
photo_id生成
↓
storage_path生成
↓
photos INSERT
```

Response：

```json
{
  "photoId": "uuid",
  "storagePath": "USER_ID/sessions/SESSION_ID/original/PHOTO_ID.jpg"
}
```

---

# 17. Direct Upload

Webは返されたStorage Pathへ直接Uploadする。

```ts
await supabase.storage
  .from("hair-private")
  .upload(storagePath, file, {
    upsert: false,
    contentType: file.type,
  });
```

Original画像は`upsert:true`にしない。

---

# 18. Upload Complete

## POST /v1/photos/:photoId/complete

Request：

```json
{
  "width": 3024,
  "height": 4032,
  "fileSizeBytes": 4839201
}
```

NestJSはStorage Objectが実在することを確認する。

存在すれば：

```text
PENDING_UPLOAD
↓
UPLOADED
```

へ変更。

5方向すべてUPLOADEDなら、

Capture Session：

```text
DRAFT
↓
READY
```

へ変更する。

---

# 19. Required Views

以下5つが必須。

```ts
const REQUIRED_VIEWS = [
  "FRONT",
  "LEFT_TEMPLE",
  "RIGHT_TEMPLE",
  "TOP",
  "CROWN",
] as const;
```

---

# 20. Analysis Start

## POST /v1/capture-sessions/:sessionId/analyze

前提：

```text
Session status == READY
```

確認する。

5枚すべて存在することを確認。

analysis_jobsに、

```text
QUEUED
```

を作成。

Capture Session：

```text
READY
↓
ANALYZING
```

Response：

```json
{
  "jobId": "uuid",
  "status": "QUEUED"
}
```

HTTP status：

```text
202 Accepted
```

---

# 21. Analysis Status

## GET /v1/analysis-jobs/:jobId

Response：

```json
{
  "id": "uuid",
  "sessionId": "uuid",
  "status": "RUNNING",
  "createdAt": "...",
  "startedAt": "..."
}
```

Web MVPでは2〜3秒間隔程度でPollingしてよい。

WebSocketは使用しない。

---

# 22. Result

## GET /v1/capture-sessions/:sessionId/results

Response：

```json
{
  "sessionId": "uuid",

  "status": "COMPLETED",

  "photos": [
    {
      "viewType": "CROWN",

      "quality": {
        "overall": 91.2,
        "blur": 94.0,
        "exposure": 89.2,
        "framing": 92.8,
        "pose": 88.9
      },

      "metrics": {
        "scalpVisibilityRatio": 0.128,
        "hairCoverageRatio": 0.872,
        "crownMetric": 0.128
      },

      "confidence": {
        "segmentation": 0.91,
        "alignment": 0.89,
        "overall": 0.90
      }
    }
  ]
}
```

---

# 23. Treatment API

## POST /v1/treatments

```json
{
  "category": "TOPICAL",
  "name": "Minoxidil",
  "startDate": "2026-08-01",
  "frequencyText": "1日2回",
  "doseText": null,
  "notes": null
}
```

---

## GET /v1/treatments

---

## PATCH /v1/treatments/:id

---

## DELETE /v1/treatments/:id

---

# 24. Timeline API

## GET /v1/timeline

Query：

```text
?metric=scalp_visibility_ratio
&viewType=CROWN
&from=2026-01-01
&to=2026-12-31
```

Response：

```json
{
  "metric": "scalp_visibility_ratio",
  "viewType": "CROWN",

  "points": [
    {
      "date": "2026-08-01",
      "value": 0.142,
      "confidence": 0.91
    },
    {
      "date": "2026-09-01",
      "value": 0.136,
      "confidence": 0.92
    }
  ],

  "treatments": [
    {
      "id": "uuid",
      "name": "Minoxidil",
      "startDate": "2026-08-05"
    }
  ]
}
```

---

# 25. AI Worker

Directory：

```text
services/vision/src/
```

Main files：

```text
worker/
├── main.py
└── job_runner.py

pipeline/
├── analyze_session.py
└── analyze_photo.py

quality/
├── blur.py
├── exposure.py
├── framing.py
└── pose.py

alignment/
├── landmarks.py
├── register.py
└── confidence.py

segmentation/
├── model.py
├── preprocess.py
└── inference.py

metrics/
├── scalp_visibility.py
├── hair_coverage.py
├── hairline.py
├── crown.py
└── temple.py

storage/
└── supabase_storage.py

db/
├── jobs.py
└── results.py
```

---

# 26. AI Pipeline

`analyze_photo.py`

```text
download original
        ↓
decode
        ↓
EXIF orientation correction
        ↓
normalize image
        ↓
quality analysis
        ↓
ROI extraction
        ↓
landmark detection
        ↓
alignment
        ↓
segmentation
        ↓
metrics
        ↓
confidence
        ↓
save normalized image
        ↓
save mask
        ↓
analysis_results INSERT
```

---

# 27. Quality V0

まずAI Modelなしでも実装できる項目から作る。

## Blur

OpenCV Laplacian variance等を使用。

ただしThresholdは固定的な医療基準ではない。

最初は開発用Thresholdとして扱う。

---

## Exposure

画像輝度ヒストグラムから、

```text
underexposed
normal
overexposed
```

を評価。

---

## Framing

顔または頭部が必要領域に存在するか評価。

---

## Pose

FRONT / TEMPLE：

Face Landmarkから、

```text
Yaw
Pitch
Roll
```

を推定。

---

# 28. Quality Pipelineを最初に独立完成させる

最初のAI milestoneではSegmentationを作らない。

まず、

```text
画像Upload
↓
Quality Score
↓
DB保存
↓
UI表示
```

だけを完成させる。

これがMilestone 3。

---

# 29. Segmentation V0

初期段階では、

```text
HAIR
VISIBLE_SCALP
OTHER
```

の3クラスを最低ラインとする。

将来的には、

```text
HAIR
SCALP
FACE
EAR
BACKGROUND
```

へ拡張可能。

---

# 30. Segmentation Result

Mask例：

```text
0 = BACKGROUND
1 = HAIR
2 = SCALP
```

PNGとして保存可能。

ただし解析ではClass Arrayとして扱う。

---

# 31. Hair Coverage

ROI内：

```python
hair_coverage_ratio = (
    hair_pixels
    /
    (hair_pixels + scalp_pixels)
)
```

---

# 32. Scalp Visibility

```python
scalp_visibility_ratio = (
    scalp_pixels
    /
    (hair_pixels + scalp_pixels)
)
```

したがって単純な3クラス構成なら、

```text
Hair Coverage + Scalp Visibility ≒ 1.0
```

となる。

---

# 33. Alignment

Current画像をBaselineへ合わせる。

最低限：

```text
Landmark Detection
↓
Affine / Perspective Transform
↓
ROI Crop
```

Alignment前後をDebug画像として保存できるようにする。

Production UIでは表示不要。

---

# 34. Confidence

以下を別々に保存する。

```text
quality_confidence
alignment_confidence
segmentation_confidence
```

overall：

MVPでは単純平均を使用しない。

最低値を強く反映させる。

例えば、

```python
overall = min(
    quality_confidence,
    alignment_confidence,
    segmentation_confidence,
)
```

から開始してよい。

後からCalibrationする。

---

# 35. Comparison Rule

重要。

以下は禁止。

```python
if current < baseline:
    improved = True
```

代わりに、

```text
Delta
+
Measurement Noise
+
Confidence
```

を使用。

例：

```text
Baseline 14.2%
Current  13.9%

Delta -0.3pt

Noise threshold ±0.7pt
```

結果：

```text
UNCHANGED
```

---

# 36. Classification

例えばScalp Visibilityなら、

```python
if confidence < MIN_CONFIDENCE:
    classification = "INCONCLUSIVE"

elif abs(delta) <= noise_threshold:
    classification = "UNCHANGED"

elif delta < -noise_threshold:
    classification = "IMPROVED"

else:
    classification = "WORSENED"
```

ただしこれはAGA診断ではなく、

**その画像指標の変化分類**

である。

---

# 37. Baseline Noise

Baseline撮影を可能なら3Session行う。

例えばCROWN：

```text
12.1%
12.8%
12.4%
```

を取得。

単純Standard Deviationだけでなく、

Median Absolute Deviation（MAD）等を保存可能にする。

MVPでは、

```text
noise_threshold
```

として1つの値を確定してDBへ保存する。

---

# 38. Job Queue

MVPではRedis/Celeryを必須としない。

PostgreSQL Job Queueで開始する。

FastAPIの通常BackgroundTasksは小規模な処理には使えるが、公式ドキュメントでも重いバックグラウンド計算は別ワーカーなどの仕組みを検討するよう案内されている。そのため画像解析はWeb Requestとは分離する。

---

# 39. Job Claim RPC

Migration：

```text
202608100002_analysis_job_queue.sql
```

```sql
create or replace function public.claim_analysis_job(
  p_worker_id text
)
returns setof public.analysis_jobs
language plpgsql
security definer
set search_path = public
as $$
begin

  return query

  with candidate as (

    select id
    from public.analysis_jobs

    where status = 'QUEUED'

    order by created_at asc

    for update skip locked

    limit 1
  )

  update public.analysis_jobs j

  set
    status = 'RUNNING',
    locked_by = p_worker_id,
    locked_at = now(),
    started_at = coalesce(
      j.started_at,
      now()
    ),
    attempts = j.attempts + 1

  from candidate c

  where j.id = c.id

  returning j.*;

end;
$$;

revoke all
on function public.claim_analysis_job(text)
from public;

revoke all
on function public.claim_analysis_job(text)
from anon;

revoke all
on function public.claim_analysis_job(text)
from authenticated;

grant execute
on function public.claim_analysis_job(text)
to service_role;
```

---

# 40. Worker Loop

Concept：

```python
while True:

    job = claim_job()

    if job is None:
        sleep(2)
        continue

    try:

        analyze_session(job.session_id)

        mark_job_success(job.id)

    except Exception as exc:

        mark_job_failed(
            job.id,
            error=str(exc)
        )
```

本番ではGraceful Shutdownを実装する。

---

# 41. Session Analysis

`analyze_session.py`

Pseudo：

```python
def analyze_session(session_id):

    session = get_session(session_id)

    photos = get_session_photos(session_id)

    validate_required_views(photos)

    for photo in photos:

        analyze_photo(
            session=session,
            photo=photo
        )

    calculate_measurement_noise_if_needed(
        session.user_id
    )

    calculate_comparisons(
        session
    )

    mark_session_completed(
        session_id
    )
```

---

# 42. Model Version

絶対にコード内だけで管理しない。

Environment：

```env
MODEL_VERSION=hair-segmentation-v0
ALGORITHM_VERSION=metrics-v0
```

すべてのResultに保存。

---

# 43. 再解析

将来的にモデルを、

```text
hair-segmentation-v0
↓
hair-segmentation-v1
```

へ変更した場合、

Original画像を再解析できる必要がある。

Originalは削除・上書きしない。

---

# 44. Web Capture Screen

Web MVP：

```text
撮影セッション

FRONT
[ 未撮影 ]

LEFT TEMPLE
[ 未撮影 ]

RIGHT TEMPLE
[ 未撮影 ]

TOP
[ 未撮影 ]

CROWN
[ 未撮影 ]
```

撮影後：

```text
FRONT
✓

LEFT TEMPLE
✓

RIGHT TEMPLE
✓

TOP
✓

CROWN
✓

[ 解析開始 ]
```

---

# 45. Photo Input

Webでは：

```html
<input
  type="file"
  accept="image/*"
  capture="environment"
/>
```

を利用可能。

ただしWeb MVPで高度なCamera Controlをしない。

---

# 46. Capture Guide

各Viewについてサンプル画像またはシルエットを表示する。

説明：

```text
・髪を乾かしてください
・整髪料を避けてください
・明るい場所で撮影してください
・フラッシュはOFF
・デジタルズームを使用しない
```

---

# 47. Result UI

例：

```text
CROWN

Scalp Visibility

現在
12.8%

Baseline
14.2%

Difference
-1.4pt

Confidence
91%

判定
変化を検出
```

---

# 48. 表示表現

禁止：

```text
毛が増えました
発毛しました
AGAが改善しています
```

MVPでは：

```text
頭皮露出率が変化しました
```

と表示。

理由：

画像指標の変化と、医学的な発毛・改善を分けるため。

---

# 49. Dashboard V0

表示：

```text
Hair Progress

Latest Capture
2026/08/10

Crown
Scalp Visibility
12.8%

Previous
13.1%

Difference
-0.3pt

[ New Capture ]

Recent Sessions
```

---

# 50. Timeline V0

最低限、

```text
X axis
Date

Y axis
Metric
```

Treatment Eventを縦線またはMarker表示。

---

# 51. LLMは最後

MVP初期段階ではLLMを実装しない。

Milestone 8以降。

LLMへ画像そのものを送らない。

入力：

```json
{
  "periodDays": 90,

  "metrics": {
    "crownScalpVisibility": {
      "baseline": 0.142,
      "current": 0.128,
      "delta": -0.014,
      "noiseThreshold": 0.006,
      "confidence": 0.91
    }
  }
}
```

出力：

自然言語による説明。

---

# 52. Error Codes

最低限：

```text
AUTH_REQUIRED

SESSION_NOT_FOUND

SESSION_NOT_READY

PHOTO_NOT_FOUND

PHOTO_UPLOAD_MISSING

REQUIRED_VIEW_MISSING

ANALYSIS_ALREADY_RUNNING

ANALYSIS_FAILED

IMAGE_DECODE_FAILED

IMAGE_TOO_BLURRY

IMAGE_EXPOSURE_INVALID

ALIGNMENT_FAILED

SEGMENTATION_FAILED

LOW_CONFIDENCE
```

---

# 53. API Error Format

```json
{
  "error": {
    "code": "SESSION_NOT_READY",
    "message": "Capture session is not ready for analysis."
  }
}
```

---

# 54. Logging

ログへ以下を出さない。

```text
画像本体
Service Role Key
JWT
ユーザーのTreatment notes全文
```

ログ可能：

```text
request_id
user_id
session_id
photo_id
job_id
duration
model_version
error_code
```

---

# 55. Tests

最低限以下を実装する。

## API

```text
AuthGuard
Capture Session creation
Other user's session inaccessible
Photo allocation
Duplicate view prevention
Analysis start validation
Treatment CRUD
```

---

## Database

```text
RLS user A cannot read user B
RLS user A cannot modify user B
Storage user A cannot read user B path
```

これは最重要テスト。

---

## Vision

Fixture画像を用意。

```text
tests/fixtures/
```

同一入力について、

```text
同じmetrics
同じmask shape
同じquality output
```

になることを確認。

---

# 56. Seed Data

`supabase/seed.sql`

では実ユーザー頭皮写真を使用しない。

Dummy dataのみ。

---

# 57. Development Commands

Root：

```bash
pnpm install
```

Supabase：

```bash
supabase start
```

Migration：

```bash
supabase db reset
```

Web：

```bash
pnpm --filter web dev
```

API：

```bash
pnpm --filter api start:dev
```

Vision：

```bash
cd services/vision

uv sync

uv run python -m src.worker.main
```

---

# 58. Root package.json Scripts

例：

```json
{
  "scripts": {
    "dev:web": "pnpm --filter web dev",
    "dev:api": "pnpm --filter api start:dev",
    "test:web": "pnpm --filter web test",
    "test:api": "pnpm --filter api test",
    "lint": "pnpm -r lint"
  }
}
```

---

# 59. 実装フェーズ

絶対に一気に全機能を実装しない。

---

## PHASE 0
### Repository Bootstrap

作る：

```text
Monorepo
Next.js
NestJS
Supabase local
Python project
.env.example
README
CLAUDE.md
docs/implementation-handoff.md
```

確認：

```text
Web起動
API起動
Supabase起動
Worker起動
```

ここで止めて確認する。

---

# PHASE 1
## Authentication

実装：

```text
Sign up
Login
Logout
Protected layout
NestJS AuthGuard
```

テスト：

```text
未ログインでAPI → 401
ログイン後 → 200
```

---

# PHASE 2
## Database / Storage

実装：

```text
Migration
RLS
Private Storage
Profiles
```

テスト：

```text
User A
↓
User A images OK

User A
↓
User B images NG
```

ここが通るまで次へ進まない。

---

# PHASE 3
## Capture Session

実装：

```text
Create Session
5 Views
Direct Upload
Complete Upload
Ready state
```

この段階で、

```text
撮影
↓
DB
↓
Storage
```

まで完成させる。

AIはまだ作らない。

---

# PHASE 4
## Analysis Job

実装：

```text
POST analyze
analysis_jobs
Worker claim
RUNNING
SUCCEEDED
FAILED
Polling
```

AI処理はDummyでよい。

例えば：

```python
sleep(2)
```

後、

```text
SUCCEEDED
```

にする。

Job Architectureを先に完成させる。

---

# PHASE 5
## Image Quality

実装：

```text
Blur
Exposure
Framing
Pose
Quality Score
```

DB保存。

Result UI表示。

ここが最初のComputer Vision Milestone。

---

# PHASE 6
## Alignment

Baseline画像とのAlignmentを実装。

Debug imageを保存可能にする。

Alignment Confidenceを保存。

---

# PHASE 7
## Segmentation

実装：

```text
Hair
Scalp
Other
```

Mask生成。

分析結果保存。

---

# PHASE 8
## Metrics

実装：

```text
Scalp Visibility
Hair Coverage
Crown
Hairline
Temple
```

この段階で、

```text
写真
↓
数値
```

が成立する。

---

# PHASE 9
## Baseline / Noise

Baseline複数Sessionから、

```text
measurement_noise
```

を計算。

---

# PHASE 10
## Comparison

```text
Baseline
Current
Delta
Noise
Confidence
Classification
```

を実装。

---

# PHASE 11
## Treatments

CRUD。

Timelineへ統合。

---

# PHASE 12
## Product Validation

ここで新機能追加を停止する。

実際のユーザーテストを行う。

---

# 60. MVP Go / No-Go

React Native版へ進む前に確認する。

## GO条件

同じ日に複数回撮影した場合、

主要Metricの変動が一定範囲に収まる。

---

位置合わせ失敗を検出できる。

---

暗い写真やブレ写真をRejectできる。

---

Segmentation結果が目視と大きく乖離しない。

---

Confidenceが低い画像を、

```text
改善
悪化
```

と誤って断定しない。

---

Baselineと数か月後写真で、

視覚的な変化とMetric変化が概ね一致する。

---

# 61. React Native移行

GO判定後：

```text
apps/
├── web
├── api
└── mobile
```

を追加。

Mobile：

```text
React Native
```

---

Web MVPからそのまま残す：

```text
NestJS
Supabase Auth
PostgreSQL
Storage
AI Worker
Analysis Pipeline
Treatment
Comparison
Timeline API
```

---

React Nativeで追加：

```text
Native Camera

前回画像Overlay

Realtime Pose

距離ガイド

撮影角度ガイド

Push Notification

Offline Cache

On-device Quality Check
```

---

# 62. 将来のNative撮影

最終的には、

```text
前回撮影時の輪郭
        ↓
Camera PreviewへOverlay
        ↓

「少し右へ」

「カメラを下げてください」

「距離を合わせてください」

        ↓

条件一致

        ↓

Auto Capture
```

を目指す。

---

# 63. 非機能要件

MVPでも以下を守る。

## Privacy

頭皮画像はPrivate。

---

## Data deletion

ユーザーが削除した場合、

```text
DB
Original image
Normalized image
Mask
Analysis Results
```

を削除できる構造にする。

---

## Idempotency

Analyze APIを連打しても、

同じSessionで複数RUNNING Jobを生成しない。

---

## Reproducibility

解析Resultには必ず、

```text
model_version
algorithm_version
protocol_version
```

を紐付ける。

---

# 64. MVPで絶対に作らない機能

以下はBacklogへ入れるだけ。

```text
AGA診断

Norwood Scale自動診断

薬の処方提案

薬の増減判断

クリニック予約

医師Dashboard

サブスクリプション

Apple In-App Purchase

Google Play Billing

Social Login

SNS共有

Family Account

Chatbot

独自LLM

Head Scalp Microscope

Hair Count

Hair Diameter

Push Notification

Native Camera

On-device Segmentation
```

---

# 65. Coding Rules

TypeScript：

```text
strict=true
```

anyを原則禁止。

---

Python：

Type Hintを付ける。

---

API DTO：

入力Validation必須。

---

Database：

Migration経由。

Dashboardから手動変更したSchemaを正としない。

---

Secrets：

Source Codeへ書かない。

---

# 66. Git Strategy

最初：

```text
main
```

開発：

```text
feature/bootstrap
feature/auth
feature/database
feature/capture
feature/jobs
feature/quality
feature/alignment
feature/segmentation
feature/metrics
feature/comparison
```

程度に分ける。

1フェーズ1PRを基本とする。

---

# 67. Claude Codeへの作業ルール

## Phase開始前

Plan modeで以下を提示し、承認を得てから実装へ入る。

```text
1. 今から変更する内容
2. 作成するファイル
3. 変更するファイル
4. DB変更の有無
5. 完了判定
```

承認前にファイルを書き換えない。

---

## Phase実行中

TODOリスト機能でPhase内のタスクを管理し、進捗を可視化する。

コードベースの広域探索が必要な場合はサブエージェントへ委譲し、

メインコンテキストは実装状態のために温存する。

---

## Phase完了後

```text
1. 実装した内容
2. 実行したテスト
3. 成功したテスト
4. 未解決事項
5. 次のPhase
```

を報告する。

報告は実際に実行したツール結果に基づくこと。

```text
テストを実行していないなら「テスト成功」と書かない

失敗したテストは出力ごと報告する

スキップした手順はスキップしたと明示する
```

報告後、次のPhaseへ勝手に進まず停止する。

---

## 実行前に確認を取る操作

```text
supabase db reset

適用済みMigrationの書き換え

git commit / git push

Storage Objectの削除

.env の上書き
```

`supabase db reset`はLocal DBを破棄する。

Migrationは追記で修正し、適用済みファイルを書き換えない。

---

# 68. Claude Codeに禁止する行動

勝手に、

```text
Firebaseへ変更

Supabaseを削除

NestJSを削除

Next.js API Routeだけに統合

Python AIをNode.jsへ変更

DB Schemaを大幅簡略化

RLS削除

StorageをPublic化
```

しない。

「簡単だから」という理由でアーキテクチャを変更しない。

仕様変更が必要と判断した場合は、実装せずに根拠を添えて報告し、承認を待つ。

---

# 69. 最初にClaude Codeへ渡すPrompt

以下から作業を開始する。

---

あなたは「Hair Progress Tracker」の実装担当です。

`docs/implementation-handoff.md`（本Implementation Handoff）を唯一の基本仕様として扱ってください。

まずPHASE 0のRepository Bootstrapのみ実装してください。

まだAuth、Database Schema、画像解析、AI機能は実装しないでください。

今回行うこと：

1. pnpm workspaceを作成
2. apps/web にNext.jsアプリを作成
3. apps/api にNestJSアプリを作成
4. services/vision にPythonプロジェクトを作成
5. Supabase local development構成を作成
6. root .env.exampleを作成
7. README.mdを作成
8. 本Handoffを docs/implementation-handoff.md へ配置し、CLAUDE.md からimportする
9. 各サービスのhealth checkを作成

期待する確認項目：

Web:
http://localhost:3000

API:
GET /health

Vision:
GET /health

Supabase local:
起動確認

このPhaseでは機能実装を開始しないでください。

実装後、

- 作成したファイル
- 使用したコマンド
- 起動方法
- Test結果
- 問題点

を報告し、PHASE 1へ勝手に進まず停止してください。

---

# 70. PHASE 1 Prompt

PHASE 0確認後：

---

Implementation HandoffのPHASE 1 Authenticationを実装してください。

対象：

Supabase Auth
Next.js Login
Sign Up
Logout
Protected Layout
NestJS AuthGuard

要件：

Next.jsは現在推奨されているSupabase SSR構成を使用してください。

Browser ClientとServer Clientを分離してください。

NestJS APIへのRequestではSupabase Access TokenをAuthorization Bearerとして送信してください。

NestJS側ではTokenを検証してrequest.user.idを確定してください。

Request BodyのuserIdを信用してはいけません。

完了テスト：

未認証

GET /v1/me
→ 401

認証済み

GET /v1/me
→ 200

他のPhaseへ進まず停止してください。

---

# 71. PHASE 2 Prompt

---

Implementation HandoffのPHASE 2を実装してください。

対象：

Database Migration
RLS
Private Storage
Profiles

指定されたSQL SchemaをベースにMigrationを作成してください。

最重要テスト：

User AがUser Bの、

capture_sessions
photos
analysis_results
treatments
Storage Object

を参照できないこと。

RLSテストに成功するまでPHASE 3へ進まないでください。

---

# 72. PHASE 3 Prompt

---

Capture SessionとPhoto Uploadを実装してください。

実装：

POST /v1/capture-sessions

POST /v1/capture-sessions/:sessionId/photos

POST /v1/photos/:photoId/complete

Web Capture Page

Supabase Storage Direct Upload

5方向：

FRONT
LEFT_TEMPLE
RIGHT_TEMPLE
TOP
CROWN

5方向すべてUpload済みになった場合のみ、

Capture SessionをREADYにしてください。

画像をNestJS Server経由でStorageへ転送しないでください。

Original画像は上書き禁止。

---

# 73. PHASE 4 Prompt

---

Analysis Job Architectureのみ作ってください。

Computer Visionはまだ実装しないでください。

POST /v1/capture-sessions/:id/analyze

analysis_jobs

claim_analysis_job RPC

Python Worker

Job status polling

を実装してください。

Python WorkerではDummy解析として2秒待った後SUCCEEDEDにしてください。

目的はAIではなく、

Web
→ API
→ DB Job
→ Python Worker
→ DB
→ Web

の一連の非同期処理を完成させることです。

---

# 74. AI開発開始条件

PHASE 4まで完全に動いた後に初めて、

```text
Image Quality
Alignment
Segmentation
Metrics
```

の実装を開始する。

---

# 75. このプロジェクトで最も重要な原則

本アプリの価値は、

「AIが薄毛だと言うこと」

ではない。

価値は、

```text
同じ人
+
同じ部位
+
同じ撮影条件
+
時系列
+
測定誤差
```

から、

**本人が肉眼では判断しにくい小さな変化を、できる限り再現可能な形で観察すること**

にある。

したがって、

Generative AIより、

```text
Capture Standardization
Computer Vision
Image Registration
Segmentation
Measurement
Time-series Comparison
```

を優先する。

---

# 76. 最初の完成地点

最初の大きな完成地点は、

```text
Signup
↓
5枚撮影
↓
Upload
↓
Analysis Job
↓
Quality Analysis
↓
Alignment
↓
Segmentation
↓
Metric
↓
DB
↓
Result
↓
数週間後再撮影
↓
Comparison
```

が1本につながること。

ここまで完成した段階で、

「ネイティブアプリを作る」

のではない。

まず実際の撮影データを使用して、

**測定値の再現性を検証する。**

その結果が成立した場合のみReact Native版へ進む。

以上。