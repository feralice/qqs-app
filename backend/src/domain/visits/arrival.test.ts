import { test } from "node:test";
import assert from "node:assert/strict";

import { evaluateRadius, resolveDeviceTime } from "./arrival.js";

const now = new Date("2026-09-20T12:00:00.000Z");
const minutes = (count: number) => count * 60_000;
const shifted = (offsetMs: number) => new Date(now.getTime() + offsetMs).toISOString();

test("resolveDeviceTime keeps a queued action of any age as recorded", () => {
  assert.equal(resolveDeviceTime(shifted(-minutes(7 * 24 * 60)), now), shifted(-minutes(7 * 24 * 60)));
  assert.equal(resolveDeviceTime(shifted(-minutes(8 * 24 * 60)), now), shifted(-minutes(8 * 24 * 60)));
  assert.equal(resolveDeviceTime(shifted(-minutes(365 * 24 * 60)), now), shifted(-minutes(365 * 24 * 60)));
});

test("resolveDeviceTime clamps a device clock running ahead to the server clock", () => {
  assert.equal(resolveDeviceTime(shifted(minutes(5)), now), now.toISOString());
  assert.equal(resolveDeviceTime(shifted(minutes(120)), now), now.toISOString());
  assert.equal(resolveDeviceTime(now.toISOString(), now), now.toISOString());
});

test("resolveDeviceTime rejects unparseable timestamps", () => {
  assert.equal(resolveDeviceTime("not-a-date", now), undefined);
});

test("evaluateRadius counts a fix less precise than the radius as outside", () => {
  const client = { latitude: -3.1019, longitude: -60.025, radiusMeters: 100 };
  const result = evaluateRadius(client, { latitude: -3.1019, longitude: -60.025, accuracy: 5000 });
  assert.deepEqual(result, { distanceMeters: 0, outsideRadius: true, requiresJustification: false });
});

test("evaluateRadius demands a justification only when the distance is beyond the radius or GPS is missing", () => {
  const client = { latitude: -3.1, longitude: -60.0, radiusMeters: 99 };
  assert.deepEqual(evaluateRadius(client, { latitude: -3.1009, longitude: -60.0 }), {
    distanceMeters: 100, outsideRadius: true, requiresJustification: true,
  });
  assert.deepEqual(evaluateRadius({ ...client, radiusMeters: 100 }, { latitude: -3.1009, longitude: -60.0 }), {
    distanceMeters: 100, outsideRadius: false, requiresJustification: false,
  });
  assert.deepEqual(evaluateRadius(client, undefined), {
    distanceMeters: undefined, outsideRadius: true, requiresJustification: true,
  });
});
