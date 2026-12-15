import jwt from "jsonwebtoken";

import type { AccessTokenPayload, TokenService } from "../../application/auth/ports.js";

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const JWT_ISSUER = "qqs-api";
export const JWT_AUDIENCE = "qqs-app";

export class JwtTokenService implements TokenService {
  constructor(private readonly secret: string) {}

  signAccessToken(payload: AccessTokenPayload): string {
    return jwt.sign(payload, this.secret, {
      algorithm: "HS256",
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
  }

  verifyAccessToken(token: string): AccessTokenPayload | undefined {
    try {
      const decoded = jwt.verify(token, this.secret, {
        algorithms: ["HS256"],
        issuer: JWT_ISSUER,
        audience: JWT_AUDIENCE,
      });
      if (typeof decoded !== "object" || !decoded.sub || !decoded.role) {
        return undefined;
      }
      return { sub: decoded.sub as string, role: decoded.role as AccessTokenPayload["role"] };
    } catch {
      return undefined;
    }
  }
}
