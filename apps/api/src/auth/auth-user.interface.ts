import type { Request } from 'express';

/**
 * 検証済みJWTから確定したユーザー。
 * 仕様 §7 に従い、この値の出所はJWTのみとする。
 * Request BodyのuserIdを信用してはいけない。
 */
export interface AuthUser {
  id: string;
  email: string | null;
}

/** AuthGuard通過後のRequest。 */
export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}
