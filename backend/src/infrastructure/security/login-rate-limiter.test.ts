import { test } from "node:test";
import assert from "node:assert/strict";

import { LoginRateLimiter } from "./login-rate-limiter.js";

const MINUTE = 60 * 1000;

test("5 failures from one IP for one email block only that pair", () => {
  const limiter = new LoginRateLimiter();
  const a = { ip: "1.1.1.1", email: "x@y" };
  for (let i = 0; i < 5; i++) limiter.registerFailure(a, 1000);

  const blocked = limiter.check(a, 2000);
  assert.equal(blocked.allowed, false);
  assert.ok((blocked.retryAfterSeconds ?? 0) > 0);
  assert.equal(limiter.check({ ip: "2.2.2.2", email: "x@y" }, 2000).allowed, true);
});

test("30 failures from one IP across emails block the IP", () => {
  const limiter = new LoginRateLimiter();
  for (let i = 0; i < 30; i++) limiter.registerFailure({ ip: "1.1.1.1", email: `u${i}@y` }, 1000);

  assert.equal(limiter.check({ ip: "1.1.1.1", email: "fresh@y" }, 2000).allowed, false);
  assert.equal(limiter.check({ ip: "2.2.2.2", email: "fresh@y" }, 2000).allowed, true);
});

test("blocks are released after 15 minutes", () => {
  const limiter = new LoginRateLimiter();
  const a = { ip: "1.1.1.1", email: "x@y" };
  for (let i = 0; i < 5; i++) limiter.registerFailure(a, 0);
  assert.equal(limiter.check(a, 14 * MINUTE).allowed, false);
  assert.equal(limiter.check(a, 15 * MINUTE + 1).allowed, true);

  for (let i = 0; i < 30; i++) limiter.registerFailure({ ip: "3.3.3.3", email: `u${i}@y` }, 0);
  assert.equal(limiter.check({ ip: "3.3.3.3", email: "z@y" }, 15 * MINUTE + 1).allowed, true);
});

test("success clears the pair failures", () => {
  const limiter = new LoginRateLimiter();
  const a = { ip: "1.1.1.1", email: "x@y" };
  for (let i = 0; i < 4; i++) limiter.registerFailure(a, 0);
  limiter.registerSuccess(a);
  limiter.registerFailure(a, 0);
  assert.equal(limiter.check(a, 1).allowed, true);
});

test("email failures summed over IPs back off exponentially up to 60s without locking", () => {
  const limiter = new LoginRateLimiter();
  for (let i = 0; i < 10; i++) limiter.registerFailure({ ip: `10.0.0.${i}`, email: "x@y" }, 0);
  const fresh = { ip: "9.9.9.9", email: "x@y" };

  const first = limiter.check(fresh, 0);
  assert.equal(first.allowed, false);
  assert.equal(first.retryAfterSeconds, 1);
  assert.equal(limiter.check(fresh, 1000).allowed, true);

  for (let i = 10; i < 13; i++) limiter.registerFailure({ ip: `10.0.1.${i}`, email: "x@y" }, 0);
  assert.equal(limiter.check(fresh, 0).retryAfterSeconds, 8);

  for (let i = 13; i < 40; i++) limiter.registerFailure({ ip: `10.0.2.${i}`, email: "x@y" }, 0);
  assert.equal(limiter.check(fresh, 0).retryAfterSeconds, 60);
  assert.equal(limiter.check(fresh, 61 * 1000).allowed, true);
});

test("maps are capped at 10000 keys", () => {
  const limiter = new LoginRateLimiter();
  for (let i = 0; i < 10001; i++) limiter.registerFailure({ ip: "1.1.1.1", email: `u${i}@y` }, i);
  assert.ok(limiter.size <= 10000);
});

test("IP counter restarts per window: 40 failures over 25 minutes do not block the IP", () => {
  const limiter = new LoginRateLimiter();
  const step = (25 * MINUTE) / 40;
  for (let i = 0; i < 40; i++) limiter.registerFailure({ ip: "1.1.1.1", email: `u${i}@y` }, i * step);
  assert.equal(limiter.check({ ip: "1.1.1.1", email: "z@y" }, 40 * step).allowed, true);
});

test("pair counter restarts per window: 5 failures spaced 8 minutes apart do not block", () => {
  const limiter = new LoginRateLimiter();
  const pair = { ip: "1.1.1.1", email: "x@y" };
  for (let i = 0; i < 5; i++) limiter.registerFailure(pair, i * 8 * MINUTE);
  assert.equal(limiter.check(pair, 4 * 8 * MINUTE).allowed, true);
});

test("email counter restarts per window: 12 failures spaced 8 minutes apart cause no backoff", () => {
  const limiter = new LoginRateLimiter();
  for (let i = 0; i < 12; i++) limiter.registerFailure({ ip: `10.0.0.${i}`, email: "x@y" }, i * 8 * MINUTE);
  assert.equal(limiter.check({ ip: "9.9.9.9", email: "x@y" }, 11 * 8 * MINUTE).allowed, true);
});

test("success clears the pair and email counters but keeps the IP counter", () => {
  const limiter = new LoginRateLimiter();
  for (let i = 0; i < 10; i++) limiter.registerFailure({ ip: `10.0.0.${i}`, email: "x@y" }, 0);
  const victim = { ip: "9.9.9.9", email: "x@y" };
  assert.equal(limiter.check(victim, 0).allowed, false);
  assert.equal(limiter.check(victim, 1000).allowed, true);
  limiter.registerSuccess(victim);
  assert.equal(limiter.check(victim, 1000).allowed, true);
  limiter.registerFailure(victim, 1000);
  assert.equal(limiter.check(victim, 1000).allowed, true);

  for (let i = 0; i < 30; i++) limiter.registerFailure({ ip: "5.5.5.5", email: `u${i}@y` }, 0);
  limiter.registerSuccess({ ip: "5.5.5.5", email: "u1@y" });
  assert.equal(limiter.check({ ip: "5.5.5.5", email: "other@y" }, 1).allowed, false);
});

test("IP map is capped at 10000 keys", () => {
  const limiter = new LoginRateLimiter();
  for (let i = 0; i < 10001; i++) limiter.registerFailure({ ip: `ip-${i}`, email: "x@y" }, i);
  assert.ok(limiter.size <= 10000);
});
