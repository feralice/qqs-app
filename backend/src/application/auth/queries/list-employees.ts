import type { EmployeeSummary } from "@qqs/contracts";

import type { Actor } from "../../../domain/common/actor.js";
import type { UserRepository } from "../ports.js";

export async function listEmployees(users: Pick<UserRepository, "list">, actor?: Actor): Promise<EmployeeSummary[]> {
  const active = (await users.list()).filter((user) => user.active);
  const visible = actor && actor.role !== "supervisor" ? active.filter((user) => user.role === "employee") : active;
  return visible.map(({ id, name, email, role }) => ({ id, name, email, role }));
}
