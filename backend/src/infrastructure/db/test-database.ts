import { sql } from "drizzle-orm";

import { openDatabase, type Database } from "./database.js";

let shared: Promise<Database> | undefined;

export async function createTestDatabase(): Promise<Database> {
  shared ??= openDatabase({}).then((opened) => opened.db);
  const db = await shared;
  await db.execute(
    sql`TRUNCATE processed_operations, visits, client_systems, clients, refresh_tokens, users RESTART IDENTITY CASCADE`,
  );
  return db;
}
