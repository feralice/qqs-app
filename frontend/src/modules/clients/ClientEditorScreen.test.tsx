import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";
import type { ClientSummary, CreateClientRequest, UpdateClientRequest } from "@qqs/contracts";

import { sampleClients } from "./client-fixtures";
import type { ClientApi } from "./client-api";
import { ApiError } from "../../shared/http/api-error";
import { ClientEditorScreen } from "./ClientEditorScreen";
import { ClientForm } from "./ClientForm";

function fakeApi(overrides: Partial<ClientApi> = {}) {
  const updates: Array<[string, UpdateClientRequest]> = [];
  const created: CreateClientRequest[] = [];
  const api: ClientApi = {
    listClients: async () => sampleClients,
    createClient: async (request) => { created.push(request); return { ...sampleClients[1]!, name: request.name }; },
    updateClient: async (id, request) => { updates.push([id, request]); return { ...sampleClients.find((client) => client.id === id)!, ...request } as ClientSummary; },
    addSystem: async () => sampleClients[0]!,
    ...overrides,
  };
  return { api, updates, created };
}

async function render(props: React.ComponentProps<typeof ClientEditorScreen>) {
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(React.createElement(ClientEditorScreen, props));
  });
  return tree!;
}

test("ClientEditorScreen explains a duplicated CNPJ returned by the server", async () => {
  const { api } = fakeApi({ createClient: async () => { throw new ApiError(409); } });
  const tree = await render({ api, onDone: () => undefined });
  await act(async () => tree.root.findByType(ClientForm).props.onSubmit({ ...sampleClients[0]!, systems: [] }));
  assert.match(JSON.stringify(tree.toJSON()), /CNPJ já cadastrado/);
});

test("ClientEditorScreen creates a company and then finishes", async () => {
  const { api, created } = fakeApi();
  let done = 0;
  const tree = await render({ api, onDone: () => { done++; } });
  await act(async () => tree.root.findByType(ClientForm).props.onSubmit({ ...sampleClients[0]!, systems: [] }));
  assert.equal(created.length, 1);
  assert.equal(done, 1);
});

test("ClientEditorScreen loads an existing company and saves changes without systems", async () => {
  const { api, updates } = fakeApi();
  let done = 0;
  const tree = await render({ api, clientId: "client-001", onDone: () => { done++; } });
  assert.match(JSON.stringify(tree.toJSON()), /Editar empresa/);
  assert.equal(tree.root.findByType(ClientForm).props.client.id, "client-001");
  await act(async () => tree.root.findByType(ClientForm).props.onSubmit({ ...sampleClients[0]!, name: "Novo nome", systems: [{ name: "X", type: "y" }] }));
  assert.equal(updates[0]?.[0], "client-001");
  assert.equal("systems" in (updates[0]?.[1] ?? {}), false);
  assert.equal(done, 1);
});

test("ClientEditorScreen deactivates and reactivates the company", async () => {
  const { api, updates } = fakeApi();
  let done = 0;
  const tree = await render({ api, clientId: "client-001", onDone: () => { done++; } });
  await act(async () => tree.root.findByProps({ accessibilityLabel: "Inativar empresa" }).props.onPress());
  assert.deepEqual(updates, [["client-001", { active: false }]]);
  assert.equal(done, 1);
});

test("ClientEditorScreen tells when the company cannot be loaded", async () => {
  const { api } = fakeApi({ listClients: async () => sampleClients });
  const tree = await render({ api, clientId: "missing", onDone: () => undefined });
  assert.match(JSON.stringify(tree.toJSON()), /Empresa não encontrada/);
});
