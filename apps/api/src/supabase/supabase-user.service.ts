import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createClient } from '@supabase/supabase-js';

/**
 * 仕様 §8 の User Client。
 *
 * ユーザーのAccess Tokenを載せたSupabaseクライアントを生成する。
 * このクライアント経由のDB操作にはRLSが効く。
 *
 * Service Role Keyはここでは扱わない（Admin Clientの責務）。
 */
@Injectable()
export class SupabaseUserService {
  private readonly logger = new Logger(SupabaseUserService.name);
  private readonly supabaseUrl: string;
  private readonly publishableKey: string;

  constructor(configService: ConfigService) {
    this.supabaseUrl = this.requireConfig(configService, 'SUPABASE_URL');
    this.publishableKey = this.requireConfig(
      configService,
      'SUPABASE_PUBLISHABLE_KEY',
    );
  }

  /**
   * 指定されたAccess Tokenに紐づくクライアントを返す。
   *
   * リクエストごとに新しいインスタンスを作る。
   * クライアントを使い回すとトークンがリクエスト間で混線する。
   */
  createClientForToken(accessToken: string) {
    return createClient(this.supabaseUrl, this.publishableKey, {
      global: {
        headers: { Authorization: `Bearer ${accessToken}` },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });
  }

  private requireConfig(configService: ConfigService, key: string): string {
    const value = configService.get<string>(key);

    if (value === undefined || value === '') {
      // 値そのものはログに出さない（仕様 §54）。
      this.logger.error(`Missing required environment variable: ${key}`);
      throw new Error(`Missing required environment variable: ${key}`);
    }

    return value;
  }
}
