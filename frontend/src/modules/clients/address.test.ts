import { test } from "node:test";
import assert from "node:assert/strict";

import { composeAddress, emptyAddress, lookupCep } from "./address";

test("composeAddress joins the filled parts in the Brazilian order", () => {
  assert.equal(
    composeAddress({ cep: "69075-000", street: "Av. Buriti", number: "1850", complement: "Galpão 2", district: "Distrito Industrial I", city: "Manaus", uf: "AM" }),
    "Av. Buriti, 1850, Galpão 2, Distrito Industrial I, Manaus - AM, 69075-000",
  );
});

test("composeAddress skips empty parts", () => {
  assert.equal(composeAddress({ ...emptyAddress, street: "Rua A", city: "Manaus" }), "Rua A, Manaus");
  assert.equal(composeAddress({ ...emptyAddress, city: "Manaus", uf: "am" }), "Manaus - AM");
  assert.equal(composeAddress(emptyAddress), "");
});

function fakeFetch(response: unknown, ok = true): typeof fetch {
  return (async () => ({ ok, json: async () => response })) as unknown as typeof fetch;
}

test("lookupCep maps the ViaCEP answer", async () => {
  const calls: string[] = [];
  const fetcher = (async (url: string) => {
    calls.push(url);
    return { ok: true, json: async () => ({ logradouro: "Avenida Buriti", bairro: "Distrito Industrial I", localidade: "Manaus", uf: "AM" }) };
  }) as unknown as typeof fetch;
  assert.deepEqual(await lookupCep("69075-000", fetcher), {
    street: "Avenida Buriti",
    district: "Distrito Industrial I",
    city: "Manaus",
    uf: "AM",
  });
  assert.deepEqual(calls, ["https://viacep.com.br/ws/69075000/json/"]);
});

test("lookupCep returns undefined for unknown, short or unreachable CEPs", async () => {
  assert.equal(await lookupCep("00000-000", fakeFetch({ erro: true })), undefined);
  assert.equal(await lookupCep("6907", fakeFetch({ localidade: "X" })), undefined);
  assert.equal(await lookupCep("69075-000", fakeFetch({}, false)), undefined);
  const offline = (async () => { throw new Error("offline"); }) as unknown as typeof fetch;
  assert.equal(await lookupCep("69075-000", offline), undefined);
});
