import { test } from "node:test";
import assert from "node:assert/strict";

import { assignedEmployeeIds, isVisibleTo, type Visit } from "./visit.js";

const base: Visit = { id: "v-1", clientId: "c-1", employeeId: "e-1", status: "assigned" };

test("assignedEmployeeIds falls back to the responsible employee for visits without a team", () => {
  assert.deepEqual(assignedEmployeeIds(base), ["e-1"]);
});

test("assignedEmployeeIds lists the responsible employee first and removes duplicates", () => {
  assert.deepEqual(assignedEmployeeIds({ ...base, employeeIds: ["e-2", "e-1", "e-2"] }), ["e-1", "e-2"]);
});

test("every assigned technician sees the visit, others do not, supervisors always do", () => {
  const team: Visit = { ...base, employeeIds: ["e-1", "e-2"] };
  assert.equal(isVisibleTo(team, { sub: "e-2", role: "employee" }), true);
  assert.equal(isVisibleTo(team, { sub: "e-3", role: "employee" }), false);
  assert.equal(isVisibleTo(team, { sub: "boss", role: "supervisor" }), true);
});
