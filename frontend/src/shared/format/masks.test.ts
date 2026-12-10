import { test } from "node:test";
import assert from "node:assert/strict";

import { formatCep, formatCnpj, onlyDigits } from "./masks";

test("formatCnpj masks progressively and drops extra digits", () => {
  assert.equal(formatCnpj("11222333000181"), "11.222.333/0001-81");
  assert.equal(formatCnpj("11.222.333/0001-81999"), "11.222.333/0001-81");
  assert.equal(formatCnpj("11222"), "11.222");
  assert.equal(formatCnpj(""), "");
});

test("formatCep masks after the fifth digit", () => {
  assert.equal(formatCep("69075000"), "69075-000");
  assert.equal(formatCep("690750001"), "69075-000");
  assert.equal(formatCep("6907"), "6907");
});

test("onlyDigits strips punctuation", () => {
  assert.equal(onlyDigits("69075-000"), "69075000");
});
