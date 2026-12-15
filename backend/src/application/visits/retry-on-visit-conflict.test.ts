import { test } from "node:test";
import assert from "node:assert/strict";

import { VisitChangedConcurrentlyError, VisitNotInProgressError } from "../../domain/visits/visit.js";
import { retryOnVisitConflict } from "./retry-on-visit-conflict.js";

test("a conflicting attempt is re-run and its result returned", async () => {
  let attempts = 0;
  const result = await retryOnVisitConflict(async () => {
    attempts += 1;
    if (attempts === 1) throw new VisitChangedConcurrentlyError();
    return "applied";
  });

  assert.equal(result, "applied");
  assert.equal(attempts, 2);
});

test("a persistent conflict is rethrown after three attempts", async () => {
  let attempts = 0;
  await assert.rejects(
    retryOnVisitConflict(async () => {
      attempts += 1;
      throw new VisitChangedConcurrentlyError();
    }),
    VisitChangedConcurrentlyError,
  );
  assert.equal(attempts, 3);
});

test("other errors are not retried", async () => {
  let attempts = 0;
  await assert.rejects(
    retryOnVisitConflict(async () => {
      attempts += 1;
      throw new VisitNotInProgressError();
    }),
    VisitNotInProgressError,
  );
  assert.equal(attempts, 1);
});
