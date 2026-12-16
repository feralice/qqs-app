import { randomUUID } from "node:crypto";

import type { AuthUser } from "@qqs/contracts";

import { EmailAlreadyRegisteredError, InvalidRegistrationError, type User } from "../../../domain/auth/user.js";
import type { PasswordHasher, UserRepository } from "../ports.js";

const PASSWORD_MIN_CHARACTERS = 8;
const PASSWORD_MAX_BYTES = 72;
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export type RegisterInput = {
  name: string;
  email: string;
  password: string;
};

export function validateEmployeeProfile(input: Pick<RegisterInput, "name" | "email">) {
  const name = input.name.trim();
  const email = input.email.trim().toLowerCase();
  if (!name) throw new InvalidRegistrationError("name is required");
  if (!EMAIL_PATTERN.test(email)) throw new InvalidRegistrationError("a valid email is required");
  return { name, email };
}

type AccountDeps = { users: UserRepository; hasher: PasswordHasher };

export function createEmployee(deps: AccountDeps, input: RegisterInput): Promise<AuthUser> {
  return createAccount(deps, input, "employee");
}

export function createSupervisor(deps: AccountDeps, input: RegisterInput): Promise<AuthUser> {
  return createAccount(deps, input, "supervisor");
}

async function createAccount(deps: AccountDeps, input: RegisterInput, role: User["role"]): Promise<AuthUser> {
  const { name, email } = validateEmployeeProfile(input);
  if (input.password.length < PASSWORD_MIN_CHARACTERS) {
    throw new InvalidRegistrationError(`password must have at least ${PASSWORD_MIN_CHARACTERS} characters`);
  }
  // bcrypt ignores everything past 72 bytes, so longer passwords would be silently truncated.
  if (Buffer.byteLength(input.password, "utf8") > PASSWORD_MAX_BYTES) {
    throw new InvalidRegistrationError(`password must have at most ${PASSWORD_MAX_BYTES} bytes`);
  }

  if (await deps.users.findByEmail(email)) {
    throw new EmailAlreadyRegisteredError();
  }

  const user: User = {
    id: randomUUID(),
    name,
    email,
    passwordHash: await deps.hasher.hash(input.password),
    role,
    active: true,
  };
  await deps.users.save(user);

  return { id: user.id, name: user.name, email: user.email, role: user.role };
}
