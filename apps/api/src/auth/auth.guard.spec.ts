import type { ExecutionContext } from '@nestjs/common';
import { AppException } from '../common/exceptions/app.exception';
import type { SupabaseUserService } from '../supabase/supabase-user.service';
import type { AuthenticatedRequest } from './auth-user.interface';
import { AuthGuard, extractBearerToken } from './auth.guard';

type GetClaimsResult = Awaited<
  ReturnType<
    ReturnType<SupabaseUserService['createClientForToken']>['auth']['getClaims']
  >
>;

function createContext(authorization?: string): {
  context: ExecutionContext;
  request: AuthenticatedRequest;
} {
  const request = {
    headers: authorization === undefined ? {} : { authorization },
  } as AuthenticatedRequest;

  const context = {
    switchToHttp: () => ({ getRequest: () => request }),
  } as unknown as ExecutionContext;

  return { context, request };
}

function createGuard(getClaimsResult: GetClaimsResult): {
  guard: AuthGuard;
  getClaims: jest.Mock;
  createClientForToken: jest.Mock;
} {
  const getClaims = jest.fn().mockResolvedValue(getClaimsResult);
  const createClientForToken = jest
    .fn()
    .mockReturnValue({ auth: { getClaims } });

  const supabaseUserService = {
    createClientForToken,
  } as unknown as SupabaseUserService;

  return {
    guard: new AuthGuard(supabaseUserService),
    getClaims,
    createClientForToken,
  };
}

/** getClaims が成功したときの最小のクレーム。 */
function successResult(
  overrides: Record<string, unknown> = {},
): GetClaimsResult {
  return {
    data: {
      claims: {
        iss: 'http://127.0.0.1:54321/auth/v1',
        sub: '00000000-0000-0000-0000-000000000001',
        aud: 'authenticated',
        exp: 9999999999,
        iat: 1,
        role: 'authenticated',
        aal: 'aal1',
        session_id: 'session-1',
        email: 'user@example.com',
        ...overrides,
      },
      header: { alg: 'HS256', typ: 'JWT' },
      signature: new Uint8Array(),
    },
    error: null,
  } as unknown as GetClaimsResult;
}

describe('extractBearerToken', () => {
  it('returns the token for a well-formed Bearer header', () => {
    expect(extractBearerToken('Bearer abc.def.ghi')).toBe('abc.def.ghi');
  });

  it('returns null when the header is absent', () => {
    expect(extractBearerToken(undefined)).toBeNull();
  });

  it('returns null for a non-Bearer scheme', () => {
    expect(extractBearerToken('Basic abc')).toBeNull();
  });

  it('returns null when the scheme casing does not match', () => {
    expect(extractBearerToken('bearer abc')).toBeNull();
  });

  it('returns null when the token is empty', () => {
    expect(extractBearerToken('Bearer    ')).toBeNull();
  });
});

describe('AuthGuard', () => {
  it('rejects a request with no Authorization header', async () => {
    const { guard, createClientForToken } = createGuard(successResult());
    const { context } = createContext();

    await expect(guard.canActivate(context)).rejects.toBeInstanceOf(
      AppException,
    );
    // トークンが無い時点でSupabaseへ問い合わせない。
    expect(createClientForToken).not.toHaveBeenCalled();
  });

  it('rejects a request whose Authorization scheme is not Bearer', async () => {
    const { guard } = createGuard(successResult());
    const { context } = createContext('Basic dXNlcjpwYXNz');

    await expect(guard.canActivate(context)).rejects.toMatchObject({
      code: 'AUTH_REQUIRED',
    });
  });

  it('rejects a token that Supabase refuses to verify', async () => {
    const { guard } = createGuard({
      data: null,
      error: { message: 'invalid JWT' },
    } as unknown as GetClaimsResult);
    const { context } = createContext('Bearer tampered.token.value');

    await expect(guard.canActivate(context)).rejects.toMatchObject({
      code: 'AUTH_REQUIRED',
    });
  });

  it('accepts a verified token and puts the JWT subject on the request', async () => {
    const { guard, getClaims } = createGuard(successResult());
    const { context, request } = createContext('Bearer valid.token.value');

    await expect(guard.canActivate(context)).resolves.toBe(true);

    // 仕様 §7: ユーザーIDはJWTのsubからのみ取る。
    expect(request.user).toEqual({
      id: '00000000-0000-0000-0000-000000000001',
      email: 'user@example.com',
    });
    expect(getClaims).toHaveBeenCalledWith('valid.token.value');
  });

  it('falls back to null when the token carries no email claim', async () => {
    const { guard } = createGuard(successResult({ email: undefined }));
    const { context, request } = createContext('Bearer valid.token.value');

    await guard.canActivate(context);

    expect(request.user?.email).toBeNull();
  });

  it('never trusts a userId supplied in the request body', async () => {
    const { guard } = createGuard(successResult());
    const { context, request } = createContext('Bearer valid.token.value');
    (request as unknown as { body: unknown }).body = {
      userId: 'attacker-supplied-id',
    };

    await guard.canActivate(context);

    expect(request.user?.id).toBe('00000000-0000-0000-0000-000000000001');
  });
});
