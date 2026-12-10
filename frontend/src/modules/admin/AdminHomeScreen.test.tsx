import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { create, act } from "react-test-renderer";

import type { EmployeeSummary, VisitDetails } from "@qqs/contracts";

import { AdminHomeScreen } from "./AdminHomeScreen";
import { AdminScheduleModal, type AdminScheduleDraft } from "./AdminScheduleModal";
import { sampleClients } from "../clients/client-fixtures";

const testEmployees: EmployeeSummary[] = [
  { id: "emp-1", name: "Carlos Silva", email: "carlos@qqs.com", role: "employee" },
  { id: "emp-2", name: "Marcos Lima", email: "marcos@qqs.com", role: "employee" },
];

const testVisits: VisitDetails[] = [
  {
    id: "v-1",
    clientId: "c-1",
    clientName: "Gases da Amazônia",
    scheduledFor: "2026-09-22T09:00:00.000Z",
    status: "in_progress",
    systemsCount: 2,
    systems: [{ id: "s-1", name: "Torre 1", type: "tower" }],
    syncStatus: "synced",
  },
];

test("AdminHomeScreen greets the supervisor and shows the day summary without fake metrics", () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(
      React.createElement(AdminHomeScreen, {
        userName: "Maria Souza",
        initialDate: "2026-09-22",
        visits: testVisits,
        employees: testEmployees,
      }),
    );
  });

  const output = JSON.stringify(tree!.toJSON());
  assert.match(output, /Olá, Maria/);
  assert.match(output, /Resumo do dia/);
  assert.match(output, /Agendar nova visita/);
  assert.match(output, /Equipe em campo/);
  assert.doesNotMatch(output, /Métricas da Operação/);
  assert.doesNotMatch(output, /Módulos do Sistema/);
  assert.doesNotMatch(output, /Tempo Médio|Precisão GPS/);
});

test("AdminScheduleModal schedules a registered company for the chosen technician", async () => {
  let savedData: AdminScheduleDraft | undefined;
  let closed = false;

  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(
      React.createElement(AdminScheduleModal, {
        visible: true,
        employees: testEmployees,
        clients: sampleClients,
        onClose: () => {
          closed = true;
        },
        onSave: (data) => {
          savedData = data;
        },
      }),
    );
  });

  const output = JSON.stringify(tree!.toJSON());
  assert.match(output, /Agendar visita/);
  assert.match(output, /Carlos Silva/);
  assert.match(output, /Marcos Lima/);

  const confirmButton = () => tree!.root.findByProps({ accessibilityLabel: "Salvar agendamento" });
  assert.equal(confirmButton().props.disabled, true);

  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Escolher Ambev Manaus" }).props.onPress());
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Selecionar técnico Marcos Lima" }).props.onPress());
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Data do agendamento" }).props.onPress());
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Escolher dia 15" }).props.onPress());
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Horário do agendamento" }).props.onChangeText("14:30"));
  await act(async () => confirmButton().props.onPress());

  assert.equal(savedData?.client.id, "client-002");
  assert.deepEqual(savedData?.employeeIds, ["emp-2"]);
  assert.equal(savedData?.scheduledFor, new Date(new Date().getFullYear(), new Date().getMonth(), 15, 14, 30).toISOString());
  assert.equal(closed, true);
});

test("AdminScheduleModal rejects an invalid time", async () => {
  let saved = false;
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(
      React.createElement(AdminScheduleModal, {
        visible: true,
        employees: testEmployees,
        clients: sampleClients,
        onClose: () => undefined,
        onSave: () => {
          saved = true;
        },
      }),
    );
  });
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Escolher Ambev Manaus" }).props.onPress());
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Horário do agendamento" }).props.onChangeText("99:99"));
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Salvar agendamento" }).props.onPress());

  assert.equal(saved, false);
  assert.match(JSON.stringify(tree!.toJSON()), /Data ou horário inválidos/);
});

test("AdminHomeScreen opens the companies screen", () => {
  let opened = 0;
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(
      React.createElement(AdminHomeScreen, {
        initialDate: "2026-09-22",
        visits: testVisits,
        employees: testEmployees,
        onOpenClients: () => {
          opened++;
        },
      }),
    );
  });

  act(() => tree!.root.findByProps({ accessibilityLabel: "Empresas" }).props.onPress());
  assert.equal(opened, 1);
});

test("AdminScheduleModal schedules a team and the first technician chosen is the responsible", async () => {
  let savedData: AdminScheduleDraft | undefined;
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(
      React.createElement(AdminScheduleModal, {
        visible: true,
        employees: testEmployees,
        clients: sampleClients,
        onClose: () => undefined,
        onSave: (data: AdminScheduleDraft) => {
          savedData = data;
        },
      }),
    );
  });

  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Escolher Ambev Manaus" }).props.onPress());
  assert.equal(tree!.root.findByProps({ accessibilityLabel: "Salvar agendamento" }).props.disabled, true);

  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Selecionar técnico Marcos Lima" }).props.onPress());
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Selecionar técnico Carlos Silva" }).props.onPress());
  assert.match(JSON.stringify(tree!.toJSON()), /Responsável/);
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Salvar agendamento" }).props.onPress());

  assert.deepEqual(savedData?.employeeIds, ["emp-2", "emp-1"]);
});

test("AdminScheduleModal lets a technician be unselected and needs at least one", async () => {
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(
      React.createElement(AdminScheduleModal, {
        visible: true, employees: testEmployees, clients: sampleClients, onClose: () => undefined, onSave: () => undefined,
      }),
    );
  });
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Escolher Ambev Manaus" }).props.onPress());
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Selecionar técnico Carlos Silva" }).props.onPress());
  assert.equal(tree!.root.findByProps({ accessibilityLabel: "Salvar agendamento" }).props.disabled, false);
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Selecionar técnico Carlos Silva" }).props.onPress());
  assert.equal(tree!.root.findByProps({ accessibilityLabel: "Salvar agendamento" }).props.disabled, true);
});

test("AdminScheduleModal forgets technicians that disappear from the list", async () => {
  let savedData: AdminScheduleDraft | undefined;
  const props = {
    visible: true,
    clients: sampleClients,
    onClose: () => undefined,
    onSave: (data: AdminScheduleDraft) => {
      savedData = data;
    },
  };
  let tree: ReturnType<typeof create>;
  await act(async () => {
    tree = create(React.createElement(AdminScheduleModal, { ...props, employees: testEmployees }));
  });
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Escolher Ambev Manaus" }).props.onPress());
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Selecionar técnico Carlos Silva" }).props.onPress());
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Selecionar técnico Marcos Lima" }).props.onPress());
  await act(async () => {
    tree!.update(React.createElement(AdminScheduleModal, { ...props, employees: [testEmployees[1]!] }));
  });
  await act(async () => tree!.root.findByProps({ accessibilityLabel: "Salvar agendamento" }).props.onPress());

  assert.deepEqual(savedData?.employeeIds, ["emp-2"]);
});
