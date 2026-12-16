import "dotenv/config";

import { createSupervisor } from "./application/auth/commands/register.js";
import { loadServerConfig } from "./config.js";
import { openDatabase } from "./infrastructure/db/database.js";
import { DrizzleUserRepository } from "./infrastructure/persistence/drizzle-user-repository.js";
import { BcryptPasswordHasher } from "./infrastructure/security/bcrypt-password-hasher.js";

const { SUPERVISOR_NAME: name, SUPERVISOR_EMAIL: email, SUPERVISOR_PASSWORD: password } = process.env;
if (!name || !email || !password) {
  console.error("Defina SUPERVISOR_NAME, SUPERVISOR_EMAIL e SUPERVISOR_PASSWORD.");
  process.exit(1);
}

const config = loadServerConfig(process.env);
const { db, close } = await openDatabase({ url: config.databaseUrl, dataDir: config.pgliteDataDir });
try {
  const user = await createSupervisor({ users: new DrizzleUserRepository(db), hasher: new BcryptPasswordHasher() }, { name, email, password });
  process.stdout.write(`Supervisor criado: ${user.email}\n`);
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exitCode = 1;
} finally {
  await close();
}
