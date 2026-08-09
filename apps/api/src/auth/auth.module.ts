import { Module } from '@nestjs/common';
import { SupabaseModule } from '../supabase/supabase.module';
import { AuthGuard } from './auth.guard';

/**
 * `@UseGuards(AuthGuard)` を書いたモジュール側のインジェクタでガードが生成されるため、
 * AuthGuardの依存（SupabaseUserService）もそこから解決できる必要がある。
 * そのため SupabaseModule を再exportする。
 */
@Module({
  imports: [SupabaseModule],
  providers: [AuthGuard],
  exports: [AuthGuard, SupabaseModule],
})
export class AuthModule {}
