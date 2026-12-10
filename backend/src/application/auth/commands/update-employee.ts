import type { AuthUser } from "@qqs/contracts";

import { NotFoundError } from "../../../domain/common/errors.js";
import type { EmployeeAdminRepository } from "../ports.js";
import { validateEmployeeProfile, type RegisterInput } from "./register.js";

export async function updateEmployee(
  users: EmployeeAdminRepository,
  id: string,
  input: Pick<RegisterInput, "name" | "email">,
): Promise<AuthUser> {
  const profile = validateEmployeeProfile(input);
  const user = await users.updateActiveEmployee(id, profile);
  if (!user) throw new NotFoundError("employee not found");
  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
