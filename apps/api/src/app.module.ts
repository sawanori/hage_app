import { join } from 'node:path';
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { AuthModule } from './auth/auth.module';
import { HealthModule } from './health/health.module';
import { SupabaseModule } from './supabase/supabase.module';
import { UsersModule } from './users/users.module';

/**
 * 環境変数はMonorepo rootの `.env` を唯一の出所とする（仕様 §9）。
 * `__dirname` は `apps/api/src`（ts-jest）でも `apps/api/dist`（nest build）でも
 * root から3階層下なので、同じ相対パスで解決できる。
 */
const ROOT_ENV_PATH = join(__dirname, '..', '..', '..', '.env');

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      envFilePath: ROOT_ENV_PATH,
    }),
    SupabaseModule,
    AuthModule,
    UsersModule,
    HealthModule,
  ],
})
export class AppModule {}
