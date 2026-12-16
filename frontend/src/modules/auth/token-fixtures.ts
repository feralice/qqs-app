export function fakeJwt(expiresAtSeconds: number, label = "token"): string {
  const encode = (value: unknown) =>
    Buffer.from(JSON.stringify(value)).toString("base64url");
  return `${encode({ alg: "HS256", typ: "JWT" })}.${encode({ sub: label, exp: expiresAtSeconds })}.signature`;
}
