import { test } from "node:test";
import assert from "node:assert/strict";

import { assignedEmployeeIds, isLateSync, isVisibleTo, type Visit } from "./visit.js";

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

test("isLateSync is false for a visit never synced or synced within 24 hours", () => {
  assert.equal(isLateSync(base), false);
  assert.equal(isLateSync({ ...base, arrivedAt: "2026-09-20T12:00:00.000Z", arrivalReceivedAt: "2026-09-21T12:00:00.000Z" }), false);
  assert.equal(isLateSync({ ...base, finishedAt: "2026-09-20T12:00:00.000Z", finishReceivedAt: "2026-09-20T12:00:00.000Z" }), false);
});

test("isLateSync flags an arrival or a finish received more than 24 hours after the device time", () => {
  assert.equal(isLateSync({ ...base, arrivedAt: "2026-09-20T12:00:00.000Z", arrivalReceivedAt: "2026-09-21T12:00:00.001Z" }), true);
  assert.equal(isLateSync({
    ...base,
    arrivedAt: "2026-09-20T12:00:00.000Z",
    arrivalReceivedAt: "2026-09-20T12:01:00.000Z",
    finishedAt: "2026-09-20T13:00:00.000Z",
    finishReceivedAt: "2026-09-21T19:00:00.000Z",
  }), true);
});
