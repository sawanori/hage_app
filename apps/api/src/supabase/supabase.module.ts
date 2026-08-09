import { Module } from '@nestjs/common';
import { SupabaseUserService } from './supabase-user.service';

/**
 * 仕様 §8。
 * MVPのPHASE 1ではUser Clientのみを提供する。
 * Admin Client（Service Role）はStorage存在確認・Job管理が必要になるPHASE 3以降で追加する。
 */
@Module({
  providers: [SupabaseUserService],
  exports: [SupabaseUserService],
})
export class SupabaseModule {}
