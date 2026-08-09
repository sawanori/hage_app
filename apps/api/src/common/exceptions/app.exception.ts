import { HttpException, HttpStatus } from '@nestjs/common';

/**
 * 仕様 §52 のエラーコード。
 * APIが返すエラーはこの語彙に寄せ、UI側の分岐をコードで行えるようにする。
 */
export type AppErrorCode =
  | 'AUTH_REQUIRED'
  | 'SESSION_NOT_FOUND'
  | 'SESSION_NOT_READY'
  | 'PHOTO_NOT_FOUND'
  | 'PHOTO_UPLOAD_MISSING'
  | 'REQUIRED_VIEW_MISSING'
  | 'ANALYSIS_ALREADY_RUNNING'
  | 'ANALYSIS_FAILED'
  | 'IMAGE_DECODE_FAILED'
  | 'IMAGE_TOO_BLURRY'
  | 'IMAGE_EXPOSURE_INVALID'
  | 'ALIGNMENT_FAILED'
  | 'SEGMENTATION_FAILED'
  | 'LOW_CONFIDENCE';

export interface AppErrorPayload {
  code: AppErrorCode;
  message: string;
}

/**
 * 仕様 §53 の形式で返すためのアプリケーション例外。
 * `HttpExceptionFilter` がこの `code` をそのままレスポンスへ載せる。
 */
export class AppException extends HttpException {
  readonly code: AppErrorCode;

  constructor(code: AppErrorCode, message: string, status: HttpStatus) {
    const payload: AppErrorPayload = { code, message };
    super(payload, status);
    this.code = code;
  }
}
