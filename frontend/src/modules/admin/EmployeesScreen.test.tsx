import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";
import type { EmployeeSummary } from "@qqs/contracts";

import { ApiError } from "../../shared/http/api-error";
import { EmployeesScreen } from "./EmployeesScreen";

const ana: EmployeeSummary = { id: "e-1", name: "Ana Souza", email: "ana@qqs.app", role: "employee" };
const bruno: EmployeeSummary = { id: "e-2", name: "Bruno Lima", email: "bruno@qqs.app", role: "employee" };

function fakeApi(overrides: Record<string, unknown> = {}) {
  const calls: string[] = [];
  const api = {
    list: async () => [ana, bruno],
    create: async (body: { name: string; email: string }) => { calls.push(`create:${body.name}`); return { id: "e-3", role: "employee" as const, name: body.name, email: body.email }; },
    update: async (id: string, body: { name: string; email: string }) => { calls.push(`update:${id}:${body.name}`); return { id, role: "employee" as const, ...body }; },
    deactivate: async (id: string) => { calls.push(`deactivate:${id}`); },
    ...overrides,
  };
  return { api: api as unknown as React.ComponentProps<typeof EmployeesScreen>["api"], calls };
}

async function render(api: React.ComponentProps<typeof EmployeesScreen>["api"]) {
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(React.createElement(EmployeesScreen, { api }));
  });
  const text = () => JSON.stringify(tree!.toJSON());
  const press = (label: string) => act(async () => tree!.root.findByProps({ accessibilityLabel: label }).props.onPress());
  const type = (label: string, value: string) => act(async () => tree!.root.find((node) => node.props.accessibilityLabel === label && typeof node.props.onChangeText === "function").props.onChangeText(value));
  return { tree: tree!, text, press, type };
}

test("EmployeesScreen lists technicians and filters them by name or e-mail", async () => {
  const { api } = fakeApi();
  const { text, type } = await render(api);
  assert.match(text(), /Ana Souza/);
  assert.match(text(), /bruno@qqs\.app/);
  await type("Buscar técnico", "bruno");
  assert.doesNotMatch(text(), /Ana Souza/);
  assert.match(text(), /Bruno Lima/);
  await type("Buscar técnico", "zzz");
  assert.match(text(), /Nenhum técnico encontrado/);
});

test("EmployeesScreen creates a technician after validating the form", async () => {
  const { api, calls } = fakeApi();
  const { text, press, type } = await render(api);
  await press("Adicionar técnico");
  await press("Salvar técnico");
  assert.match(text(), /Informe nome, e-mail válido/);
  assert.deepEqual(calls, []);

  await type("Nome", "Carla Dias");
  await type("E-mail", "carla@qqs.app");
  await type("Senha inicial", "segredo1");
  await press("Salvar técnico");
  assert.deepEqual(calls, ["create:Carla Dias"]);
  assert.match(text(), /Carla Dias/);
});

test("EmployeesScreen explains a duplicated e-mail", async () => {
  const { api } = fakeApi({ create: async () => { throw new ApiError(409); } });
  const { text, press, type } = await render(api);
  await press("Adicionar técnico");
  await type("Nome", "Carla Dias");
  await type("E-mail", "ana@qqs.app");
  await type("Senha inicial", "segredo1");
  await press("Salvar técnico");
  assert.match(text(), /Este e-mail já tem uma conta/);
});

test("EmployeesScreen edits a technician from the options sheet", async () => {
  const { api, calls } = fakeApi();
  const { text, press, type } = await render(api);
  await press("Opções de Ana Souza");
  await press("Editar Ana Souza");
  await type("Nome", "Ana Souza Lima");
  await press("Salvar técnico");
  assert.deepEqual(calls, ["update:e-1:Ana Souza Lima"]);
  assert.match(text(), /Ana Souza Lima/);
});

test("EmployeesScreen asks for confirmation before deactivating", async () => {
  const { api, calls } = fakeApi();
  const { text, press } = await render(api);
  await press("Opções de Bruno Lima");
  await press("Desativar Bruno Lima");
  assert.match(text(), /Desativar Bruno Lima\?/);
  assert.deepEqual(calls, []);
  await press("Confirmar desativação");
  assert.deepEqual(calls, ["deactivate:e-2"]);
  assert.doesNotMatch(text(), /bruno@qqs\.app/);
});

test("EmployeesScreen offers a retry when the list cannot be loaded", async () => {
  let attempts = 0;
  const { api } = fakeApi({ list: async () => { attempts++; if (attempts === 1) throw new Error("offline"); return [ana]; } });
  const { text, press } = await render(api);
  assert.match(text(), /Não foi possível carregar os técnicos/);
  await press("Tentar novamente");
  assert.match(text(), /Ana Souza/);
});
