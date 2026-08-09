/**
 * NestJS APIの基底URL（仕様 §14 のとおりパスは `/v1` 始まり）。
 */
export function apiBaseUrl(): string {
  const baseUrl = process.env.NEXT_PUBLIC_API_URL;

  if (!baseUrl) {
    throw new Error(
      "NEXT_PUBLIC_API_URL must be set in apps/web/.env.local",
    );
  }

  return baseUrl.replace(/\/$/, "");
}

/** 仕様 §53 のエラー形式。 */
export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
  };
}

export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

/** レスポンスを仕様 §53 の形式で解釈し、失敗なら ApiError を投げる。 */
export async function parseApiResponse<T>(response: Response): Promise<T> {
  if (response.ok) {
    return (await response.json()) as T;
  }

  let code = "HTTP_ERROR";
  let message = `Request failed with status ${response.status}`;

  try {
    const body = (await response.json()) as Partial<ApiErrorBody>;
    if (body.error) {
      code = body.error.code;
      message = body.error.message;
    }
  } catch {
    // JSONでないエラーレスポンスはそのまま既定のメッセージを使う。
  }

  throw new ApiError(response.status, code, message);
}
