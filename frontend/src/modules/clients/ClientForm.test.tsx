import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";
import { LIMITS, type ClientSummary, type CreateClientRequest } from "@qqs/contracts";

import { ClientForm, parseDecimal } from "./ClientForm";

const manausCep = { street: "Avenida Buriti", district: "Distrito Industrial I", city: "Manaus", uf: "AM" };

async function render(props: Partial<React.ComponentProps<typeof ClientForm>> = {}) {
  const submitted: CreateClientRequest[] = [];
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(React.createElement(ClientForm, {
      onSubmit: (request) => { submitted.push(request); },
      getLocation: async () => ({ status: "granted" as const, location: { latitude: -3.1019, longitude: -60.025 } }),
      lookupCep: async (cep: string) => (cep.replace(/\D/g, "") === "69075000" ? manausCep : undefined),
      geocode: async () => ({ latitude: -3.12, longitude: -59.98 }),
      ...props,
    }));
  });
  const input = (label: string) => tree!.root.find((node) => node.props.accessibilityLabel === label && typeof node.props.onChangeText === "function");
  const type = async (label: string, value: string) => act(async () => input(label).props.onChangeText(value));
  const press = async (label: string) =>
    act(async () => tree!.root.find((node) => node.props.accessibilityLabel === label && typeof node.props.onPress === "function").props.onPress());
  const text = () => JSON.stringify(tree!.toJSON());
  return { tree: tree!, submitted, type, press, input, text };
}

async function fillValid(type: (label: string, value: string) => Promise<void>) {
  await type("Razão social", "Gases da Amazônia");
  await type("CNPJ", "11222333000181");
  await type("CEP", "69075000");
  await type("Número", "1850");
}

test("parseDecimal accepts comma or dot and rejects garbage", () => {
  assert.equal(parseDecimal("-3,1019"), -3.1019);
  assert.equal(parseDecimal(" -60.025 "), -60.025);
  assert.equal(parseDecimal(""), undefined);
  assert.equal(parseDecimal("abc"), undefined);
  assert.equal(parseDecimal("1,2,3"), undefined);
});

test("ClientForm fills the address from the CEP and masks CNPJ", async () => {
  const { type, input } = await render();
  await fillValid(type);
  assert.equal(input("CNPJ").props.value, "11.222.333/0001-81");
  assert.equal(input("CEP").props.value, "69075-000");
  assert.equal(input("Rua").props.value, "Avenida Buriti");
  assert.equal(input("Bairro").props.value, "Distrito Industrial I");
  assert.equal(input("Cidade").props.value, "Manaus");
  assert.equal(input("UF").props.value, "AM");
});

test("ClientForm keeps the address editable when the CEP is unknown", async () => {
  const { type, input, text } = await render();
  await type("CEP", "00000000");
  assert.match(text(), /CEP não encontrado/);
  await type("Rua", "Rua Sem CEP");
  assert.equal(input("Rua").props.value, "Rua Sem CEP");
});

test("ClientForm submits a company with two towers and a boiler", async () => {
  const { submitted, type, press } = await render();
  await fillValid(type);
  await press("Estou no local: usar GPS");
  await press("Foto e sistemas");
  for (const name of ["Torre 1", "Torre 2", "Caldeira 1"]) {
    await type("Nome do sistema", name);
    await type("Tipo do sistema", name.startsWith("Torre") ? "tower" : "boiler");
    await press("Adicionar sistema");
  }
  await press("Salvar empresa");

  assert.deepEqual(submitted, [
    {
      name: "Gases da Amazônia",
      cnpj: "11.222.333/0001-81",
      address: "Avenida Buriti, 1850, Distrito Industrial I, Manaus - AM, 69075-000",
      latitude: -3.1019,
      longitude: -60.025,
      radiusMeters: 200,
      systems: [
        { name: "Torre 1", type: "tower" },
        { name: "Torre 2", type: "tower" },
        { name: "Caldeira 1", type: "boiler" },
      ],
    },
  ]);
});

test("ClientForm locates the composed address on the map", async () => {
  const asked: string[] = [];
  const { submitted, type, press } = await render({ canGeocode: true, geocode: async (address) => { asked.push(address); return { latitude: -3.12, longitude: -59.98 }; } });
  await fillValid(type);
  await press("Localizar no mapa");
  await press("Salvar empresa");
  assert.deepEqual(asked, ["Avenida Buriti, 1850, Distrito Industrial I, Manaus - AM, 69075-000"]);
  assert.equal(submitted[0]?.latitude, -3.12);
});

test("ClientForm clears the check-in point when the address changes", async () => {
  const { submitted, type, press, text } = await render();
  await fillValid(type);
  await press("Estou no local: usar GPS");
  assert.match(text(), /Ponto definido/);
  await type("Número", "1900");
  assert.doesNotMatch(text(), /Ponto definido/);
  await press("Salvar empresa");
  assert.equal(submitted.length, 0);
});

test("ClientForm blocks an invalid CNPJ and says why", async () => {
  const { tree, submitted, type, press } = await render();
  await fillValid(type);
  await type("CNPJ", "11.222.333/0001-82");
  await press("Estou no local: usar GPS");
  await press("Salvar empresa");

  assert.equal(submitted.length, 0);
  assert.match(JSON.stringify(tree.toJSON()), /CNPJ inválido/);
});

test("ClientForm requires a check-in location without displaying a radius field", async () => {
  const { submitted, type, press, text } = await render();
  await fillValid(type);
  await press("Salvar empresa");

  assert.equal(submitted.length, 0);
  assert.match(text(), /capture a localização no local da empresa/);
  assert.doesNotMatch(text(), /Raio permitido em metros/);
});

test("ClientForm does not add the same system twice", async () => {
  const { tree, type, press } = await render();
  await press("Foto e sistemas");
  for (let i = 0; i < 2; i++) {
    await type("Nome do sistema", "Torre 1");
    await type("Tipo do sistema", "tower");
    await press("Adicionar sistema");
  }
  assert.equal(JSON.stringify(tree.toJSON()).match(/Remover Torre 1/g)?.length, 1);
});

const savedClient: ClientSummary = {
  id: "c1",
  name: "Gases da Amazônia",
  cnpj: "11222333000181",
  address: "Distrito Industrial, Manaus",
  latitude: -3.1,
  longitude: -60,
  radiusMeters: 150,
  active: true,
  systems: [],
} as unknown as ClientSummary;

test("ClientForm keeps a saved address and point when switching to CEP and back", async () => {
  const { submitted, press, text } = await render({ client: savedClient });
  await press("Preencher pelo CEP");
  assert.match(text(), /Ponto definido/);
  await press("Usar endereço salvo");
  await press("Salvar empresa");
  assert.equal(submitted[0]?.address, "Distrito Industrial, Manaus");
  assert.equal(submitted[0]?.latitude, -3.1);
  assert.equal(submitted[0]?.radiusMeters, 150);
});

test("ClientForm limits the fields to the server caps and refuses an address too long", async () => {
  const { input, type, press, submitted, text } = await render();
  assert.equal(input("Razão social").props.maxLength, LIMITS.name);
  assert.equal(input("CNPJ").props.maxLength, LIMITS.cnpj);
  await fillValid(type);
  await type("Complemento", "x".repeat(LIMITS.shortText));
  await press("Estou no local: usar GPS");
  await press("Salvar empresa");
  assert.equal(submitted.length, 0);
  assert.match(text(), /Endereço muito longo/);
});
