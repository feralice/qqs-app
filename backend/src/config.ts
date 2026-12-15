import { randomBytes } from "node:crypto";

export type ServerConfig = {
  port: number;
  host: string;
  databaseUrl?: string;
  pgliteDataDir: string;
  jwtSecret: string;
  jwtSecretGenerated: boolean;
  seedDevelopmentData: boolean;
  corsOrigins: string[];
  exposeApiDocs: boolean;
  trustProxy: boolean;
  production: boolean;
};

const EXAMPLE_JWT_SECRET = "troque_este_segredo_antes_de_ir_pra_producao";
const MIN_JWT_SECRET_LENGTH = 32;
const DEFAULT_DEV_ORIGINS = ["http://localhost:8081", "http://localhost:19006"];

function resolveJwtSecret(
  secret: string | undefined,
  production: boolean,
): { secret: string; generated: boolean } {
  if (!secret) {
    if (production) throw new Error("JWT_SECRET must be set in production");
    return { secret: randomBytes(48).toString("base64url"), generated: true };
  }
  if (secret.length < MIN_JWT_SECRET_LENGTH || secret === EXAMPLE_JWT_SECRET) {
    throw new Error(`JWT_SECRET must have at least ${MIN_JWT_SECRET_LENGTH} characters and differ from the example value`);
  }
  return { secret, generated: false };
}

export function loadServerConfig(env: Record<string, string | undefined>): ServerConfig {
  const production = env.NODE_ENV === "production";
  const databaseUrl = env.DATABASE_URL || undefined;
  if (databaseUrl && !env.JWT_SECRET) {
    throw new Error("JWT_SECRET must be set when DATABASE_URL is used");
  }
  if (production && !databaseUrl && env.ALLOW_PGLITE_IN_PRODUCTION !== "true") {
    throw new Error("DATABASE_URL must be set in production (set ALLOW_PGLITE_IN_PRODUCTION=true to use PGlite)");
  }
  const jwt = resolveJwtSecret(env.JWT_SECRET, production);
  const corsOrigins = env.CORS_ORIGINS
    ? env.CORS_ORIGINS.split(",").map((origin) => origin.trim()).filter(Boolean)
    : production
      ? []
      : DEFAULT_DEV_ORIGINS;
  return {
    port: Number(env.PORT ?? 3333),
    host: env.HOST || (production ? "0.0.0.0" : "127.0.0.1"),
    databaseUrl,
    pgliteDataDir: env.PGLITE_DATA_DIR ?? ".data/pglite",
    jwtSecret: jwt.secret,
    jwtSecretGenerated: jwt.generated,
    seedDevelopmentData: !production && (!databaseUrl || env.SEED_DEV_DATA === "true"),
    corsOrigins,
    exposeApiDocs: !production || env.EXPOSE_API_DOCS === "true",
    trustProxy: env.TRUST_PROXY === "true",
    production,
  };
}
