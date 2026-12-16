import { test } from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { create, act } from "react-test-renderer";

import { AdminHistoryScreen } from "./AdminHistoryScreen";

test("AdminHistoryScreen renders filters and visit results", () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(React.createElement(AdminHistoryScreen, {
      items: [{ id: "v-1", clientName: "Cliente A", status: "completed", scheduledFor: "2026-09-27T09:00:00.000Z" }],
    }));
  });
  const output = JSON.stringify(tree!.toJSON());
  assert.match(output, /Histórico de visitas/);
  assert.match(output, /Data inicial/);
  assert.match(output, /Cliente A/);
});

test("AdminHistoryScreen flags visits synced late for the supervisor", () => {
  let tree: ReturnType<typeof create>;
  act(() => {
    tree = create(React.createElement(AdminHistoryScreen, {
      items: [
        { id: "v-1", clientName: "Cliente A", status: "completed", scheduledFor: "2026-09-27T09:00:00.000Z", lateSync: true },
        { id: "v-2", clientName: "Cliente B", status: "completed", scheduledFor: "2026-09-28T09:00:00.000Z", lateSync: false },
        { id: "v-3", clientName: "Cliente C", status: "assigned", scheduledFor: "2026-09-29T09:00:00.000Z" },
      ],
    }));
  });
  const output = JSON.stringify(tree!.toJSON());
  assert.equal(output.match(/Sincronizada com atraso/g)?.length, 1);
});
