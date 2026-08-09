import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import { AppException } from '../common/exceptions/app.exception';
import { SupabaseUserService } from '../supabase/supabase-user.service';
import type { AuthenticatedRequest, AuthUser } from './auth-user.interface';

const BEARER_PREFIX = 'Bearer ';

/**
 * 仕様 §7。
 *
 * `Authorization: Bearer <token>` を検証し、`request.user` を確定させる。
 * ユーザーIDはJWTのsubクレームからのみ取得し、Request Bodyからは受け取らない。
 */
@Injectable()
export class AuthGuard implements CanActivate {
  constructor(private readonly supabaseUserService: SupabaseUserService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const token = extractBearerToken(request.headers.authorization);

    if (token === null) {
      throw new AppException(
        'AUTH_REQUIRED',
        'Authentication required.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    request.user = await this.verifyToken(token);
    return true;
  }

  private async verifyToken(token: string): Promise<AuthUser> {
    const client = this.supabaseUserService.createClientForToken(token);
    const { data, error } = await client.auth.getClaims(token);

    if (error !== null || data === null) {
      // 失効・改竄・別プロジェクト発行のいずれもここで落ちる。
      // トークン本体はログにも例外メッセージにも含めない（仕様 §54）。
      throw new AppException(
        'AUTH_REQUIRED',
        'Invalid or expired access token.',
        HttpStatus.UNAUTHORIZED,
      );
    }

    return {
      id: data.claims.sub,
      email: data.claims.email ?? null,
    };
  }
}

/** `Authorization` ヘッダからBearerトークンを取り出す。取れなければnull。 */
export function extractBearerToken(
  authorizationHeader: string | undefined,
): string | null {
  if (authorizationHeader === undefined) {
    return null;
  }

  if (!authorizationHeader.startsWith(BEARER_PREFIX)) {
    return null;
  }

  const token = authorizationHeader.slice(BEARER_PREFIX.length).trim();
  return token === '' ? null : token;
}
