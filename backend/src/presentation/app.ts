import cors from "cors";
import express, { type Express } from "express";
import helmet from "helmet";
import swaggerUi from "swagger-ui-express";

import { registerEmployeeRoutes } from "./routes/admin/employee-routes.js";
import { registerAdminRoutes } from "./routes/admin/admin-routes.js";
import { BcryptPasswordHasher } from "../infrastructure/security/bcrypt-password-hasher.js";
import { DrizzleRefreshTokenRepository } from "../infrastructure/persistence/drizzle-refresh-token-repository.js";
import { DrizzleUserRepository } from "../infrastructure/persistence/drizzle-user-repository.js";
import { JwtTokenService } from "../infrastructure/security/jwt-token-service.js";
import { LoginRateLimiter } from "../infrastructure/security/login-rate-limiter.js";
import { registerAuthRoutes } from "./routes/auth/auth-routes.js";
import { authenticate, authorize } from "./http/authenticate.js";
import { DrizzleClientRepository } from "../infrastructure/persistence/drizzle-client-repository.js";
import { registerClientRoutes } from "./routes/clients/client-routes.js";
import { DrizzleVisitRepository } from "../infrastructure/persistence/drizzle-visit-repository.js";
import { registerVisitRoutes } from "./routes/visits/visit-routes.js";
import type { Database } from "../infrastructure/db/database.js";
import { ApiRouter } from "./http/api-router.js";
import { errorHandler, notFoundHandler } from "./http/error-handler.js";
import { registerHealthRoute } from "./routes/health/health-route.js";
import { requestLogger } from "./http/request-logger.js";
import { buildOpenApiDocument } from "./http/openapi.js";
import { listEmployees } from "../application/auth/queries/list-employees.js";
import { systemClock } from "../infrastructure/clock/system-clock.js";
import type { Clock } from "../application/common/clock.js";
import { CsvExporter } from "../infrastructure/csv/csv.js";
import { DrizzleIdempotencyStore } from "../infrastructure/idempotency/drizzle-idempotency-store.js";
import { createLogger, type Logger } from "../infrastructure/logging/logger.js";

export type AppDependencies = {
  db: Database;
  jwtSecret: string;
  logger?: Logger;
  corsOrigins?: string[];
  exposeApiDocs?: boolean;
  trustProxy?: boolean;
  production?: boolean;
  clock?: Clock;
};

export function createApp({
  db,
  jwtSecret,
  logger = createLogger(),
  corsOrigins = [],
  exposeApiDocs = true,
  trustProxy = false,
  production = false,
  clock = systemClock,
}: AppDependencies): Express {
  const users = new DrizzleUserRepository(db);
  const clients = new DrizzleClientRepository(db);
  const visits = new DrizzleVisitRepository(db);
  const tokens = new JwtTokenService(jwtSecret);

  const hasher = new BcryptPasswordHasher();
  const requireLogin = authenticate(tokens, users);
  const api = new ApiRouter({
    authenticated: [requireLogin],
    supervisor: [requireLogin, authorize("supervisor")],
  });

  registerHealthRoute(api);
  registerAuthRoutes(api, {
    users,
    hasher,
    tokens,
    refreshTokens: new DrizzleRefreshTokenRepository(db),
    rateLimiter: new LoginRateLimiter(),
  });
  registerEmployeeRoutes(api, { users, hasher });
  registerClientRoutes(api, clients);
  const idempotency = new DrizzleIdempotencyStore(db);
  registerVisitRoutes(api, { visits, users, clients, clock, idempotency });
  registerAdminRoutes(api, {
    visits,
    idempotency,
    users,
    exporter: new CsvExporter(),
    employees: { list: () => listEmployees(users) },
    clock,
  });

  const openApi = buildOpenApiDocument(api.routes, {
    title: "QQS App API",
    version: "0.1.0",
    description: "API do aplicativo de visitas técnicas: autenticação, empresas, visitas com check-in por raio e administração.",
  });

  const app = express();
  if (trustProxy) app.set("trust proxy", 1);
  app.use(requestLogger(logger));
  // Outside production the docs are opened over plain HTTP on a LAN IP, where this directive breaks Swagger UI.
  app.use(helmet({ contentSecurityPolicy: { directives: { upgradeInsecureRequests: production ? [] : null } } }));
  app.use(cors({ origin: corsOrigins, credentials: true }));
  app.use(express.json({ limit: "512kb" }));
  if (exposeApiDocs) {
    app.get("/openapi.json", (_request, response) => {
      response.json(openApi);
    });
    app.use("/docs", swaggerUi.serve, swaggerUi.setup(openApi, { customSiteTitle: "QQS App API" }));
  }
  app.use(api.router);
  app.use(notFoundHandler);
  app.use(errorHandler(logger));

  return app;
}
