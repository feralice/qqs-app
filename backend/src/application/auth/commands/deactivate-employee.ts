import { NotFoundError } from "../../../domain/common/errors.js";
import type { EmployeeAdminRepository } from "../ports.js";

export async function deactivateEmployee(users: EmployeeAdminRepository, id: string): Promise<void> {
  if (!await users.deactivateEmployee(id)) throw new NotFoundError("employee not found");
}
