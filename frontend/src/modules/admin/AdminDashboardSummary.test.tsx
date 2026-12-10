import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { create, act } from "react-test-renderer";

import type { AdminDashboardSummary as DashboardSummary } from "@qqs/contracts";
import { AdminDashboardSummary } from "./AdminDashboardSummary";

const summary: DashboardSummary = {
  date: "2026-09-27",
  counts: { scheduled: 2, inProgress: 1, completed: 3, overdue: 1 },
  alerts: [
    { id: "a-1", visitId: "v-1", type: "overdue", message: "Visita atrasada: Cliente 1", createdAt: "2026-09-27T11:00:00.000Z" },
  ],
  employees: [],
  lastUpdatedAt: "2026-09-27T11:00:00.000Z",
  isLoaded: true,
};

test("AdminDashboardSummary renders counts and critical alerts", () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(React.createElement(AdminDashboardSummary, { summary }));
  });

  const output = JSON.stringify(tree!.toJSON());
  assert.match(output, /Resumo do dia/);
  assert.match(output, /2/);
  assert.match(output, /Visita atrasada: Cliente 1/);
  assert.match(output, /Atualizado às/);
});

test("AdminDashboardSummary distinguishes loading from an empty loaded summary", () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(React.createElement(AdminDashboardSummary, { isLoading: true }));
  });
  assert.match(JSON.stringify(tree!.toJSON()), /Carregando resumo/);

  act(() => {
    tree = create(
      React.createElement(AdminDashboardSummary, {
        summary: { ...summary, counts: { scheduled: 0, inProgress: 0, completed: 0, overdue: 0 }, alerts: [] },
      }),
    );
  });
  assert.match(JSON.stringify(tree!.toJSON()), /Nenhuma visita para este dia/);
});

function render(props: React.ComponentProps<typeof AdminDashboardSummary>) {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(React.createElement(AdminDashboardSummary, props));
  });
  return tree!;
}

const team = [
  { id: "e-1", name: "Ana", email: "a@q.app", role: "employee" as const, status: "offline" as const, activeVisits: 0 },
  { id: "e-2", name: "Bruno", email: "b@q.app", role: "employee" as const, status: "available" as const, activeVisits: 0 },
  { id: "e-3", name: "Carla", email: "c@q.app", role: "employee" as const, status: "busy" as const, activeVisits: 2 },
];

test("AdminDashboardSummary colors Atrasadas red only when there are overdue visits", () => {
  const withOverdue = JSON.stringify(render({ summary }).toJSON());
  assert.match(withOverdue, /#D14343/);
  const clean = JSON.stringify(render({ summary: { ...summary, counts: { ...summary.counts, overdue: 0 }, alerts: [] } }).toJSON());
  assert.doesNotMatch(clean, /#D14343/);
});

test("AdminDashboardSummary flags stale data with a warning badge", () => {
  const output = JSON.stringify(render({ summary, isStale: true }).toJSON());
  assert.match(output, /cloud-offline-outline/);
});

test("AdminDashboardSummary picks an icon per alert type and opens the visit", () => {
  const opened: string[] = [];
  const tree = render({
    summary: {
      ...summary,
      alerts: [
        { id: "a-1", visitId: "v-1", type: "overdue", message: "Atrasada", createdAt: summary.lastUpdatedAt },
        { id: "a-2", visitId: "v-2", type: "problem", message: "Problema na torre", createdAt: summary.lastUpdatedAt },
        { id: "a-3", visitId: "v-3", type: "outside_radius", message: "Fora do raio", createdAt: summary.lastUpdatedAt },
      ],
    },
    onOpenVisit: (id) => opened.push(id),
  });
  const output = JSON.stringify(tree.toJSON());
  assert.match(output, /time-outline/);
  assert.match(output, /warning-outline/);
  assert.match(output, /location-outline/);
  act(() => tree.root.findByProps({ accessibilityLabel: "Problema na torre" }).props.onPress());
  assert.deepEqual(opened, ["v-2"]);
});

test("AdminDashboardSummary lists the team busy first, then available, then offline", () => {
  const output = JSON.stringify(render({ summary: { ...summary, employees: team } }).toJSON());
  assert.match(output, /Equipe em campo · 3 técnicos/);
  assert.ok(output.indexOf("Carla") < output.indexOf("Bruno"));
  assert.ok(output.indexOf("Bruno") < output.indexOf("Ana"));
  assert.match(output, /Em visita/);
  assert.match(output, /2 visitas ativas/);
});

test("AdminDashboardSummary shows five technicians and expands with Ver todos", () => {
  const many = Array.from({ length: 7 }, (_, index) => ({
    id: `e-${index}`, name: `Tecnico ${index}`, email: `t${index}@q.app`, role: "employee" as const, status: "available" as const, activeVisits: 0,
  }));
  const tree = render({ summary: { ...summary, employees: many } });
  assert.doesNotMatch(JSON.stringify(tree.toJSON()), /Tecnico 6/);
  act(() => tree.root.findByProps({ accessibilityLabel: "Ver todos (7)" }).props.onPress());
  assert.match(JSON.stringify(tree.toJSON()), /Tecnico 6/);
});
