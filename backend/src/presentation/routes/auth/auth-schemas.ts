import { z } from "zod";
import { LIMITS } from "../../http/schemas.js";
import type { LoginRequest, LoginResponse, RefreshRequest, RefreshResponse, RegisterRequest } from "@qqs/contracts";

export const LoginBody = z.object({
  email: z.string().trim().toLowerCase().min(1).max(LIMITS.email),
  password: z.string().min(1).max(LIMITS.loginPassword),
}) satisfies z.ZodType<LoginRequest>;

export const RegisterBody = z.object({
  name: z.string().max(LIMITS.name),
  email: z.string().max(LIMITS.email),
  password: z.string().min(LIMITS.password.min).max(LIMITS.password.max).describe("Entre 8 e 72 caracteres; o limite em bytes é validado no caso de uso."),
}) satisfies z.ZodType<RegisterRequest>;

export const RefreshBody = z.object({ refreshToken: z.string().min(1).max(LIMITS.refreshToken) }) satisfies z.ZodType<RefreshRequest>;
export const LogoutBody = RefreshBody.partial();

export const TokensSchema = z
  .object({ accessToken: z.string(), refreshToken: z.string() })
  .meta({ id: "Tokens" }) satisfies z.ZodType<RefreshResponse>;

export const SessionSchema = TokensSchema.extend({
  user: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    role: z.enum(["employee", "supervisor"]),
  }),
}).meta({ id: "Session" }) satisfies z.ZodType<LoginResponse>;
