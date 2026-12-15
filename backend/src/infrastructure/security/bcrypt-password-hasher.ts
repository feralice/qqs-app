import bcrypt from "bcryptjs";

import type { PasswordHasher } from "../../application/auth/ports.js";

export const BCRYPT_COST = 12;
const dummyHash = bcrypt.hashSync("dummy-password-for-timing", BCRYPT_COST);

export class BcryptPasswordHasher implements PasswordHasher {
  async hash(plainText: string): Promise<string> {
    return bcrypt.hash(plainText, BCRYPT_COST);
  }

  async compare(plainText: string, hash: string): Promise<boolean> {
    return bcrypt.compare(plainText, hash);
  }

  needsRehash(hash: string): boolean {
    try {
      const rounds = bcrypt.getRounds(hash);
      return !Number.isInteger(rounds) || rounds < BCRYPT_COST;
    } catch {
      return true;
    }
  }

  // Equalizes response time for unknown or inactive users so emails cannot be enumerated.
  async dummyCompare(plainText: string): Promise<void> {
    await bcrypt.compare(plainText, dummyHash);
  }
}
