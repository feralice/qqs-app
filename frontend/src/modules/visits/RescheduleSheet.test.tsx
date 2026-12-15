import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";

import { LIMITS } from "@qqs/contracts";

import { RescheduleSheet } from "./RescheduleSheet";

async function render(onConfirm: (input: { scheduledFor: string; reason: string }) => Promise<void> | void) {
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(React.createElement(RescheduleSheet, { visible: true, currentDate: "2026-10-05T13:00:00.000Z", onClose: () => undefined, onConfirm }));
  });
  const press = (label: string) => act(async () => tree!.root.findByProps({ accessibilityLabel: label }).props.onPress());
  return { tree: tree!, press };
}

test("RescheduleSheet keeps the confirm button disabled until there is a reason", async () => {
  const { tree, press } = await render(() => undefined);
  const confirm = () => tree.root.findByProps({ accessibilityLabel: "Confirmar novo horário" });
  assert.equal(confirm().props.disabled, true);
  await press("Motivo: Cliente em reunião");
  assert.equal(confirm().props.disabled, false);
});

test("RescheduleSheet sends the chosen date, time and reason", async () => {
  let sent: { scheduledFor: string; reason: string } | undefined;
  const { tree, press } = await render((input) => { sent = input; });
  await press("Motivo: Não consegui ir");
  await press("Nova data");
  await press("Escolher dia 20");
  await act(async () => tree.root.findByProps({ accessibilityLabel: "Novo horário" }).props.onChangeText("08:30"));
  await press("Confirmar novo horário");

  const now = new Date(2026, 9, 5);
  assert.equal(sent?.reason, "Não consegui ir");
  assert.equal(sent?.scheduledFor, new Date(now.getFullYear(), now.getMonth(), 20, 8, 30).toISOString());
});

test("RescheduleSheet explains a failure in plain words", async () => {
  const { tree, press } = await render(() => { throw new Error("offline"); });
  await press("Motivo: Cliente em reunião");
  await press("Confirmar novo horário");
  assert.match(JSON.stringify(tree.toJSON()), /Não foi possível reagendar/);
});

test("RescheduleSheet limits the reason to the server cap", async () => {
  const { tree } = await render(() => undefined);
  assert.equal(tree.root.findByProps({ label: "Ou escreva o motivo" }).props.maxLength, LIMITS.shortText);
});
