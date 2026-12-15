import { test } from "node:test";
import assert from "node:assert/strict";
import jwt from "jsonwebtoken";

import { JWT_AUDIENCE, JWT_ISSUER, JwtTokenService } from "./jwt-token-service.js";

const secret = "k3Jx9Qm2Vb7Lp4Zr8Tn1Wc6Yd5Hs0FgX";
const payload = { sub: "user-1", role: "employee" as const };

test("a token signed by the service round-trips", () => {
  const service = new JwtTokenService(secret);
  assert.deepEqual(service.verifyAccessToken(service.signAccessToken(payload)), payload);
});

test("tokens without the expected issuer and audience are refused", () => {
  const service = new JwtTokenService(secret);
  assert.equal(service.verifyAccessToken(jwt.sign(payload, secret, { expiresIn: 60 })), undefined);
  assert.equal(
    service.verifyAccessToken(jwt.sign(payload, secret, { expiresIn: 60, issuer: "other", audience: JWT_AUDIENCE })),
    undefined,
  );
});

test("tokens signed with another algorithm are refused", () => {
  const service = new JwtTokenService(secret);
  const token = jwt.sign(payload, secret, { algorithm: "HS512", expiresIn: 60, issuer: JWT_ISSUER, audience: JWT_AUDIENCE });
  assert.equal(service.verifyAccessToken(token), undefined);
});
