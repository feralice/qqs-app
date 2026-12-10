import type { UserId, UserRole } from "@qqs/contracts";

export type Actor = {
  sub: UserId;
  role: UserRole;
};
