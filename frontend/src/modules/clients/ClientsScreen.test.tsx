import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";
import type { ClientSummary } from "@qqs/contracts";

import { sampleClients } from "./client-fixtures";
import type { ClientApi } from "./client-api";
import { ClientsScreen } from "./ClientsScreen";

const clients: ClientSummary[] = [
  { ...sampleClients[0]!, products: [{ name: "Oxigênio", liters: 1200 }, { name: "Nitrogênio", liters: 350.5 }] },
  { ...sampleClients[1]! },
  { ...sampleClients[1]!, id: "client-003", name: "Cervejaria Antiga", cnpj: "11444777000161", active: false },
];

function fakeApi(overrides: Partial<ClientApi> = {}): ClientApi {
  return {
    listClients: async () => clients,
    createClient: async () => clients[0]!,
    updateClient: async (id, request) => ({ ...clients.find((client) => client.id === id)!, ...request }) as ClientSummary,
    addSystem: async () => clients[0]!,
    ...overrides,
  };
}

async function render(props: Partial<React.ComponentProps<typeof ClientsScreen>> = {}) {
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(React.createElement(ClientsScreen, { api: fakeApi(), ...props }));
  });
  const text = () => JSON.stringify(tree!.toJSON());
  return { tree: tree!, text };
}

test("ClientsScreen lists active companies by default and hides their check-in radius", async () => {
  const { text } = await render();
  assert.match(text(), /Gases da Amazônia/);
  assert.match(text(), /Ambev Manaus/);
  assert.doesNotMatch(text(), /Cervejaria Antiga/);
  assert.doesNotMatch(text(), /Raio de/);
});

test("ClientsScreen shows each company stock right on its card", async () => {
  const { text } = await render();
  assert.match(text(), /Estoque/);
  assert.match(text(), /Oxigênio/);
  assert.match(text(), /1\.200 L/);
  assert.match(text(), /350,5 L/);
  assert.match(text(), /Sem estoque cadastrado/);
});

test("ClientsScreen filters by status and searches by name or CNPJ", async () => {
  const { tree, text } = await render();
  await act(async () => tree.root.findByProps({ accessibilityLabel: "Inativas" }).props.onPress());
  assert.match(text(), /Cervejaria Antiga/);
  assert.doesNotMatch(text(), /Gases da Amazônia/);

  await act(async () => tree.root.findByProps({ accessibilityLabel: "Todas" }).props.onPress());
  assert.match(text(), /Cervejaria Antiga/);
  assert.match(text(), /Gases da Amazônia/);

  await act(async () => tree.root.findByProps({ accessibilityLabel: "Buscar empresa" }).props.onChangeText("00.000.000/0001-91"));
  assert.match(text(), /Ambev Manaus/);
  assert.doesNotMatch(text(), /Gases da Amazônia/);

  await act(async () => tree.root.findByProps({ accessibilityLabel: "Buscar empresa" }).props.onChangeText("zzz"));
  assert.match(text(), /Nenhuma empresa encontrada/);
});

test("ClientsScreen opens a company and its stock editor, and starts a new company", async () => {
  const calls: string[] = [];
  const { tree } = await render({
    onOpenClient: (id, section) => calls.push(`${id}:${section ?? "form"}`),
    onNewClient: () => calls.push("new"),
  });
  await act(async () => tree.root.findByProps({ accessibilityLabel: "Editar Gases da Amazônia" }).props.onPress());
  await act(async () => tree.root.findByProps({ accessibilityLabel: "Editar estoque de Gases da Amazônia" }).props.onPress());
  await act(async () => tree.root.findByProps({ accessibilityLabel: "Nova empresa" }).props.onPress());
  assert.deepEqual(calls, ["client-001:form", "client-001:stock", "new"]);
});

test("ClientsScreen shows an error when the list cannot be loaded and retries", async () => {
  let attempts = 0;
  const { tree, text } = await render({
    api: fakeApi({ listClients: async () => { attempts++; if (attempts === 1) throw new Error("offline"); return clients; } }),
  });
  assert.match(text(), /Não foi possível carregar as empresas/);
  await act(async () => tree.root.findByProps({ accessibilityLabel: "Tentar novamente" }).props.onPress());
  assert.match(text(), /Gases da Amazônia/);
});
