import "dotenv/config";

import { createApp } from "./presentation/app.js";
import { loadServerConfig } from "./config.js";
import { openDatabase } from "./infrastructure/db/database.js";
import { seedDevelopmentData } from "./infrastructure/db/seed.js";
import { createLogger } from "./infrastructure/logging/logger.js";

const config = loadServerConfig(process.env);
const { db, close } = await openDatabase({ url: config.databaseUrl, dataDir: config.pgliteDataDir });
if (config.seedDevelopmentData) {
  await seedDevelopmentData(db);
}

const logger = createLogger();
if (config.jwtSecretGenerated) {
  logger.warn("JWT_SECRET ausente: segredo aleatório gerado, os tokens deixam de valer ao reiniciar");
}
if (config.seedDevelopmentData) {
  logger.warn("Contas de desenvolvimento criadas pelo seed: não use este banco em produção");
}
const server = createApp({
  db,
  jwtSecret: config.jwtSecret,
  logger,
  corsOrigins: config.corsOrigins,
  exposeApiDocs: config.exposeApiDocs,
  trustProxy: config.trustProxy,
  production: config.production,
}).listen(config.port, config.host, () => {
  const host = config.host === "0.0.0.0" ? "localhost" : config.host;
  logger.info(`QQS backend listening on ${config.host}:${config.port} · docs em http://${host}:${config.port}/docs/`);
});

function shutdown(): void {
  server.close(() => {
    void close().catch((error: unknown) => {
      logger.error({ err: error }, "Falha ao encerrar a conexão com o banco");
      process.exitCode = 1;
    });
  });
}

process.once("SIGINT", shutdown);
process.once("SIGTERM", shutdown);
