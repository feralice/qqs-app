import { test } from "node:test";
import assert from "node:assert/strict";

import { toVisitDetails } from "./visit-presenter.js";

const visit = { id: "v-1", clientId: "c-1", employeeId: "e-1", status: "completed", arrivedAt: "2026-09-20T12:00:00.000Z" } as const;

test("toVisitDetails exposes lateSync and hides the receipt timestamps", () => {
  const late = toVisitDetails({ ...visit, arrivalReceivedAt: "2026-09-22T12:00:00.000Z" });
  assert.equal(late.lateSync, true);
  assert.equal("arrivalReceivedAt" in late, false);
  assert.equal("finishReceivedAt" in late, false);
  assert.equal(toVisitDetails({ ...visit, arrivalReceivedAt: "2026-09-20T12:01:00.000Z" }).lateSync, false);
  assert.equal(toVisitDetails(visit).lateSync, false);
});
