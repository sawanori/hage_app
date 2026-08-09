import { Controller, Get, UseGuards } from '@nestjs/common';
import type { AuthUser } from '../auth/auth-user.interface';
import { AuthGuard } from '../auth/auth.guard';
import { CurrentUser } from '../auth/current-user.decorator';

interface MeResponse {
  id: string;
  email: string | null;
}

/**
 * `GET /v1/me`（globalPrefix `v1` により `/v1` 配下になる）。
 *
 * 仕様 §70 の完了条件:
 * - 未認証 → 401
 * - 認証済み → 200
 *
 * PHASE 1時点ではprofilesテーブルが存在しないため、検証済みJWTの情報のみを返す。
 */
@Controller('me')
@UseGuards(AuthGuard)
export class UsersController {
  @Get()
  getMe(@CurrentUser() user: AuthUser): MeResponse {
    return { id: user.id, email: user.email };
  }
}
