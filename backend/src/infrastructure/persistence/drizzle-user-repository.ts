import { and, asc, eq } from "drizzle-orm";

import type { Database } from "../db/database.js";
import { users } from "../db/schema.js";
import type { EmployeeAdminRepository } from "../../application/auth/ports.js";
import { EmailAlreadyRegisteredError, type User } from "../../domain/auth/user.js";

function toUser(row: typeof users.$inferSelect): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    passwordHash: row.passwordHash,
    role: row.role,
    active: row.active,
  };
}

export class DrizzleUserRepository implements EmployeeAdminRepository {
  constructor(private readonly db: Database) {}

  async findByEmail(email: string): Promise<User | undefined> {
    const [row] = await this.db.select().from(users).where(eq(users.email, email));
    return row && toUser(row);
  }

  async findById(id: string): Promise<User | undefined> {
    const [row] = await this.db.select().from(users).where(eq(users.id, id));
    return row && toUser(row);
  }

  async list(): Promise<User[]> {
    const rows = await this.db.select().from(users).orderBy(asc(users.name));
    return rows.map(toUser);
  }

  async save(user: User): Promise<void> {
    const { id: _id, ...fields } = user;
    await this.mapDuplicateEmail(() => this.db.insert(users).values(user).onConflictDoUpdate({ target: users.id, set: fields }));
  }

  async updateActiveEmployee(id: string, profile: Pick<User, "name" | "email">): Promise<User | undefined> {
    const [row] = await this.mapDuplicateEmail(() => this.db.update(users).set(profile)
      .where(and(eq(users.id, id), eq(users.role, "employee"), eq(users.active, true))).returning());
    return row && toUser(row);
  }

  async deactivateEmployee(id: string): Promise<boolean> {
    const [row] = await this.db.update(users).set({ active: false })
      .where(and(eq(users.id, id), eq(users.role, "employee"))).returning({ id: users.id });
    return Boolean(row);
  }

  private async mapDuplicateEmail<T>(operation: () => PromiseLike<T>): Promise<T> {
    try {
      return await operation();
    } catch (error) {
      const cause = error instanceof Error && error.cause ? error.cause : error;
      if (typeof cause === "object" && cause && "code" in cause && cause.code === "23505") {
        throw new EmailAlreadyRegisteredError();
      }
      throw error;
    }
  }
}
