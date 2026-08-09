import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import type { AuthenticatedRequest, AuthUser } from './auth-user.interface';

/**
 * 検証済みユーザーをハンドラ引数へ注入する。
 * `AuthGuard` を通っていないルートで使うとエラーになる（誤用の早期検出）。
 */
export const CurrentUser = createParamDecorator(
  (_data: unknown, context: ExecutionContext): AuthUser => {
    const request = context.switchToHttp().getRequest<AuthenticatedRequest>();

    if (request.user === undefined) {
      throw new Error(
        'CurrentUser was used on a route that is not protected by AuthGuard.',
      );
    }

    return request.user;
  },
);
