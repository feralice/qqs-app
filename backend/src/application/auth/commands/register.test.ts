import { test } from "node:test";
import assert from "node:assert/strict";

import { InvalidRegistrationError, type User } from "../../../domain/auth/user.js";
import { createEmployee, createSupervisor } from "./register.js";
import type { PasswordHasher, UserRepository } from "../ports.js";

function fakeUsers(...seed: User[]): UserRepository {
  const users = new Map(seed.map((user) => [user.email, user]));
  return {
    list: async () => [...users.values()],
    findByEmail: async (email) => users.get(email),
    findById: async (id) => [...users.values()].find((user) => user.id === id),
    save: async (user) => {
      users.set(user.email, user);
    },
  };
}

const fakeHasher: PasswordHasher = {
  needsRehash: () => false,
  dummyCompare: async () => undefined,
  hash: async (plainText) => `hashed:${plainText}`,
  compare: async (plainText, hash) => hash === `hashed:${plainText}`,
};

test("createEmployee creates an employee account", async () => {
  const users = fakeUsers();
  const result = await createEmployee(
    { users, hasher: fakeHasher },
    { name: "Novo Técnico", email: "Novo@QQS.app", password: "senha1234" },
  );

  assert.equal(result.role, "employee");
  assert.equal(result.email, "novo@qqs.app");
  assert.ok(await users.findByEmail("novo@qqs.app"));
});

test("createEmployee rejects an email already in use", async () => {
  const existing: User = {
    id: "user-1",
    name: "Já existe",
    email: "existe@qqs.app",
    passwordHash: "hashed:x",
    role: "employee",
    active: true,
  };

  await assert.rejects(
    () =>
      createEmployee(
        { users: fakeUsers(existing), hasher: fakeHasher },
        { name: "Outro", email: "existe@qqs.app", password: "senha1234" },
      ),
    /email already registered/,
  );
});

test("createEmployee rejects a short password", async () => {
  await assert.rejects(
    () =>
      createEmployee(
        { users: fakeUsers(), hasher: fakeHasher },
        { name: "Alguém", email: "alguem@qqs.app", password: "123" },
      ),
    /password must have at least 8 characters/,
  );
});

test("createEmployee rejects an invalid email", async () => {
  await assert.rejects(
    () =>
      createEmployee(
        { users: fakeUsers(), hasher: fakeHasher },
        { name: "Alguém", email: "não-é-email", password: "senha1234" },
      ),
    /valid email/,
  );
});

test("createEmployee rejects a 7 character password", async () => {
  await assert.rejects(
    () =>
      createEmployee(
        { users: fakeUsers(), hasher: fakeHasher },
        { name: "Alguém", email: "alguem@qqs.app", password: "1234567" },
      ),
    InvalidRegistrationError,
  );
});

test("createEmployee rejects passwords above 72 bytes", async () => {
  const deps = { users: fakeUsers(), hasher: fakeHasher };
  const base = { name: "Alguém", email: "alguem@qqs.app" };
  await assert.rejects(() => createEmployee(deps, { ...base, password: "a".repeat(73) }), InvalidRegistrationError);
  await assert.rejects(() => createEmployee(deps, { ...base, password: "é".repeat(37) }), InvalidRegistrationError);
  assert.ok(await createEmployee(deps, { ...base, password: "a".repeat(72) }));
});

test("createSupervisor creates a supervisor account with the same validation", async () => {
  const users = fakeUsers();
  const result = await createSupervisor(
    { users, hasher: fakeHasher },
    { name: " Fernanda ", email: "Dona@Empresa.com", password: "senha-forte-1" },
  );

  assert.equal(result.role, "supervisor");
  assert.equal(result.email, "dona@empresa.com");
  const stored = await users.findByEmail("dona@empresa.com");
  assert.equal(stored?.role, "supervisor");
  assert.equal(stored?.passwordHash, "hashed:senha-forte-1");
  await assert.rejects(
    createSupervisor({ users, hasher: fakeHasher }, { name: "X", email: "x@y.com", password: "curta" }),
    InvalidRegistrationError,
  );
});
