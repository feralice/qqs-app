import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { act, create } from "react-test-renderer";
import type { VisitDetails } from "@qqs/contracts";

import { AdminAgendaScreen } from "./AdminAgendaScreen";

const visits: VisitDetails[] = [
  {
    id: "v-1", clientId: "c-1", clientName: "Gases da Amazônia", clientAddress: "Av. Buriti, 1850, Manaus - AM",
    scheduledFor: "2026-09-22T12:00:00.000Z", status: "in_progress", systemsCount: 2, systems: [], syncStatus: "synced",
  },
];

test("AdminAgendaScreen lists the visits of the selected day and opens one", () => {
  const opened: string[] = [];
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(React.createElement(AdminAgendaScreen, { initialDate: "2026-09-22", visits, onOpenVisit: (id: string) => opened.push(id) }));
  });
  const output = JSON.stringify(tree!.toJSON());
  assert.match(output, /Agenda/);
  assert.match(output, /1 visita/);
  assert.match(output, /Em andamento/);
  assert.match(output, /Av\. Buriti/);
  act(() => tree!.root.findByProps({ accessibilityLabel: "Abrir visita de Gases da Amazônia" }).props.onPress());
  assert.deepEqual(opened, ["v-1"]);
});

test("AdminAgendaScreen shows visits that arrive after the first render", () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(React.createElement(AdminAgendaScreen, { initialDate: "2026-09-22", visits: [] }));
  });
  assert.match(JSON.stringify(tree!.toJSON()), /Nenhuma visita neste dia/);
  act(() => {
    tree!.update(React.createElement(AdminAgendaScreen, { initialDate: "2026-09-22", visits }));
  });
  assert.match(JSON.stringify(tree!.toJSON()), /Abrir visita de Gases da Amazônia/);
});
