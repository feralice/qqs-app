import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";

import { SegmentedControl } from "./SegmentedControl";
import { Banner } from "./Feedback";
import { initials } from "./Avatar";
import { DateField } from "./DateField";

test("SegmentedControl reports the chosen option", async () => {
  const chosen: string[] = [];
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(
      <SegmentedControl
        options={[{ value: "day", label: "Dia" }, { value: "all", label: "Todas" }]}
        value="day"
        onChange={(value) => chosen.push(value)}
      />,
    );
  });
  const all = tree!.root.findByProps({ accessibilityLabel: "Todas" });
  await act(async () => all.props.onPress());
  assert.deepEqual(chosen, ["all"]);
  assert.equal(tree!.root.findByProps({ accessibilityLabel: "Dia" }).props.accessibilityState.selected, true);
});

test("Banner shows its action", async () => {
  let pressed = 0;
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(<Banner message="2 registros aguardando envio" actionLabel="Sincronizar" onAction={() => pressed++} />);
  });
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Sincronizar" }).props.onPress());
  assert.equal(pressed, 1);
});

test("initials uses first and last names", () => {
  assert.equal(initials("Maria da Silva"), "MS");
  assert.equal(initials("Ana"), "A");
  assert.equal(initials("  "), "?");
});

test("DateField opens a calendar, navigates months and returns the chosen day", () => {
  let value = "2026-12-09";
  let tree: ReturnType<typeof create>;
  const render = () => React.createElement(DateField, { label: "Data", buttonLabel: "Data X", value, onChange: (next: string) => { value = next; } });
  act(() => { tree = create(render()); });
  assert.match(JSON.stringify(tree!.toJSON()), /09\/12\/2026/);
  assert.doesNotMatch(JSON.stringify(tree!.toJSON()), /Dezembro 2026/);

  act(() => tree!.root.findByProps({ accessibilityLabel: "Data X" }).props.onPress());
  assert.match(JSON.stringify(tree!.toJSON()), /Dezembro 2026/);
  act(() => tree!.root.findByProps({ accessibilityLabel: "Próximo mês" }).props.onPress());
  assert.match(JSON.stringify(tree!.toJSON()), /Janeiro 2027/);
  act(() => tree!.root.findByProps({ accessibilityLabel: "Escolher dia 31" }).props.onPress());
  assert.equal(value, "2027-01-31");
  assert.doesNotMatch(JSON.stringify(tree!.toJSON()), /Janeiro 2027/);
});
