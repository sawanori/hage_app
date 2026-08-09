import { ValidationPipe, type INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Test, type TestingModule } from '@nestjs/testing';
import request from 'supertest';
import type { App } from 'supertest/types';
import { AppModule } from './../src/app.module';
import { HttpExceptionFilter } from './../src/common/filters/http-exception.filter';

/**
 * 仕様 §70 の完了条件を実測する。
 *
 * ローカルSupabaseの起動が前提。停止している場合は原因が分かる形で失敗させる。
 */

const TEST_EMAIL = 'phase1-e2e@example.com';
const TEST_PASSWORD = 'phase1-e2e-password';

/** 仕様 §53 のエラー形式。 */
interface ErrorResponseBody {
  error: { code: string; message: string };
}

/** `GET /v1/me` の成功レスポンス。 */
interface MeResponseBody {
  id: string;
  email: string | null;
}

describe('GET /v1/me (e2e)', () => {
  let app: INestApplication<App>;
  let accessToken: string;

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();

    // main.ts と同じグローバル設定を適用し、本番と同じ形で検証する。
    app.setGlobalPrefix('v1', { exclude: ['health'] });
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    );
    app.useGlobalFilters(new HttpExceptionFilter());

    await app.init();

    const configService = app.get(ConfigService);
    const supabaseUrl = requireConfig(configService, 'SUPABASE_URL');
    const publishableKey = requireConfig(
      configService,
      'SUPABASE_PUBLISHABLE_KEY',
    );

    await assertSupabaseReachable(supabaseUrl);
    accessToken = await obtainAccessToken(supabaseUrl, publishableKey);
  }, 60_000);

  afterAll(async () => {
    await app.close();
  });

  it('returns 401 with the spec §53 error envelope when unauthenticated', async () => {
    const response = await request(app.getHttpServer()).get('/v1/me');

    expect(response.status).toBe(401);

    const body = response.body as ErrorResponseBody;
    expect(Object.keys(body)).toEqual(['error']);
    expect(body.error.code).toBe('AUTH_REQUIRED');
    expect(typeof body.error.message).toBe('string');
    expect(body.error.message.length).toBeGreaterThan(0);
  });

  it('returns 401 for a tampered token', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/me')
      .set('Authorization', 'Bearer tampered.token.value');

    expect(response.status).toBe(401);
    expect((response.body as ErrorResponseBody).error.code).toBe(
      'AUTH_REQUIRED',
    );
  });

  it('returns 401 when the Authorization scheme is not Bearer', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/me')
      .set('Authorization', `Basic ${accessToken}`);

    expect(response.status).toBe(401);
    expect((response.body as ErrorResponseBody).error.code).toBe(
      'AUTH_REQUIRED',
    );
  });

  it('returns 200 with the JWT subject when authenticated', async () => {
    const response = await request(app.getHttpServer())
      .get('/v1/me')
      .set('Authorization', `Bearer ${accessToken}`);

    expect(response.status).toBe(200);

    const body = response.body as MeResponseBody;
    expect(body.email).toBe(TEST_EMAIL);
    expect(typeof body.id).toBe('string');
    expect(body.id.length).toBeGreaterThan(0);
  });

  it('keeps /health outside the /v1 prefix', async () => {
    await request(app.getHttpServer())
      .get('/health')
      .expect(200)
      .expect({ status: 'ok' });
  });
});

function requireConfig(configService: ConfigService, key: string): string {
  const value = configService.get<string>(key);

  if (value === undefined || value === '') {
    throw new Error(
      `${key} is not set. Copy .env.example to .env at the repository root and fill it from \`pnpm supabase status -o env\`.`,
    );
  }

  return value;
}

async function assertSupabaseReachable(supabaseUrl: string): Promise<void> {
  try {
    await fetch(`${supabaseUrl}/auth/v1/health`);
  } catch (cause) {
    throw new Error(
      `Local Supabase is not reachable at ${supabaseUrl}. Run \`pnpm supabase start\` before this e2e suite.`,
      { cause },
    );
  }
}

/**
 * テスト用ユーザーのAccess Tokenを得る。
 * 既に存在すればサインイン、無ければサインアップする（実行のたびにユーザーを増やさない）。
 */
async function obtainAccessToken(
  supabaseUrl: string,
  publishableKey: string,
): Promise<string> {
  const signInToken = await postForAccessToken(
    `${supabaseUrl}/auth/v1/token?grant_type=password`,
    publishableKey,
  );

  if (signInToken !== null) {
    return signInToken;
  }

  const signUpToken = await postForAccessToken(
    `${supabaseUrl}/auth/v1/signup`,
    publishableKey,
  );

  if (signUpToken === null) {
    throw new Error(
      'Could not obtain an access token from local Supabase (sign-in and sign-up both failed).',
    );
  }

  return signUpToken;
}

async function postForAccessToken(
  url: string,
  publishableKey: string,
): Promise<string | null> {
  const response = await fetch(url, {
    method: 'POST',
    headers: {
      apikey: publishableKey,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({ email: TEST_EMAIL, password: TEST_PASSWORD }),
  });

  if (!response.ok) {
    return null;
  }

  const body = (await response.json()) as { access_token?: string };
  return body.access_token ?? null;
}
