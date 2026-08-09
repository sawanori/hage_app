import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
  Logger,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AppException } from '../exceptions/app.exception';

/** AppException以外のHTTPエラーに割り当てる汎用コード。 */
const STATUS_FALLBACK_CODE: Readonly<Record<number, string>> = {
  [HttpStatus.BAD_REQUEST]: 'VALIDATION_FAILED',
  [HttpStatus.UNAUTHORIZED]: 'AUTH_REQUIRED',
  [HttpStatus.FORBIDDEN]: 'FORBIDDEN',
  [HttpStatus.NOT_FOUND]: 'NOT_FOUND',
  [HttpStatus.CONFLICT]: 'CONFLICT',
};

/** これ以上のステータスはサーバ側の不具合としてstackも記録する。 */
const SERVER_ERROR_MIN_STATUS = 500;

interface ErrorResponseBody {
  error: {
    code: string;
    message: string;
  };
}

/**
 * すべての例外を仕様 §53 の形式へ整形する。
 *
 * ```json
 * { "error": { "code": "SESSION_NOT_READY", "message": "..." } }
 * ```
 *
 * 仕様 §54 に従い、ログにはJWT・鍵・リクエストボディを出さない。
 */
@Catch()
export class HttpExceptionFilter implements ExceptionFilter {
  private readonly logger = new Logger(HttpExceptionFilter.name);

  catch(exception: unknown, host: ArgumentsHost): void {
    const http = host.switchToHttp();
    const request = http.getRequest<Request>();
    const response = http.getResponse<Response>();

    const status = this.resolveStatus(exception);
    const body = this.resolveBody(exception, status);

    this.logger.warn(
      `${request.method} ${request.url} -> ${status} ${body.error.code}`,
    );

    if (status >= SERVER_ERROR_MIN_STATUS) {
      this.logger.error(
        exception instanceof Error ? exception.stack : String(exception),
      );
    }

    response.status(status).json(body);
  }

  private resolveStatus(exception: unknown): number {
    return exception instanceof HttpException
      ? exception.getStatus()
      : HttpStatus.INTERNAL_SERVER_ERROR;
  }

  private resolveBody(exception: unknown, status: number): ErrorResponseBody {
    if (exception instanceof AppException) {
      return {
        error: { code: exception.code, message: exception.message },
      };
    }

    if (exception instanceof HttpException) {
      return {
        error: {
          code: STATUS_FALLBACK_CODE[status] ?? 'HTTP_ERROR',
          message: this.extractMessage(exception),
        },
      };
    }

    // 想定外の例外は内部情報を漏らさない。
    return {
      error: {
        code: 'INTERNAL_ERROR',
        message: 'Internal server error.',
      },
    };
  }

  private extractMessage(exception: HttpException): string {
    const payload: unknown = exception.getResponse();

    if (typeof payload === 'string') {
      return payload;
    }

    if (payload !== null && typeof payload === 'object') {
      const { message } = payload as { message?: unknown };

      if (typeof message === 'string') {
        return message;
      }

      // ValidationPipe は message を string[] で返す。
      if (Array.isArray(message)) {
        return message.join(', ');
      }
    }

    return exception.message;
  }
}
