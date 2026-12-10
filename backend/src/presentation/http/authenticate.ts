import type { NextFunction, Response } from "express";
import type { UserRole } from "@qqs/contracts";

import { ForbiddenError, UnauthorizedError } from "../../domain/common/errors.js";
import type { AuthenticatedRequest } from "./api-router.js";
import type { TokenService, UserRepository } from "../../application/auth/ports.js";

export function authenticate(tokens: TokenService, users: Pick<UserRepository, "findById">) {
  return async (request: AuthenticatedRequest, _response: Response, next: NextFunction): Promise<void> => {
    const header = request.headers.authorization;
    const token = header?.startsWith("Bearer ") ? header.slice("Bearer ".length) : undefined;
    if (!token) {
      next(new UnauthorizedError("missing access token"));
      return;
    }

    const payload = tokens.verifyAccessToken(token);
    if (!payload) {
      next(new UnauthorizedError("invalid or expired access token"));
      return;
    }

    const user = await users.findById(payload.sub);
    if (!user?.active) {
      next(new UnauthorizedError("user is inactive or unavailable"));
      return;
    }

    request.auth = { sub: user.id, role: user.role };
    next();
  };
}

export function authorize(...roles: UserRole[]) {
  return (request: AuthenticatedRequest, _response: Response, next: NextFunction): void => {
    next(request.auth && roles.includes(request.auth.role) ? undefined : new ForbiddenError("forbidden"));
  };
}
