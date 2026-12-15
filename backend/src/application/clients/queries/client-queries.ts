import type { ClientId, ClientSummary } from "@qqs/contracts";

import type { Actor } from "../../../domain/common/actor.js";
import { ClientNotFoundError } from "../../../domain/clients/client.js";
import { requireClient } from "../commands/require-client.js";
import type { ClientRepository } from "../ports.js";

export function listClients(
  repository: Pick<ClientRepository, "list">,
  actor: Actor,
  filter: { q?: string; includeInactive?: boolean },
): Promise<ClientSummary[]> {
  return repository.list({ q: filter.q, includeInactive: actor.role === "supervisor" && Boolean(filter.includeInactive) });
}

export async function getClient(
  repository: Pick<ClientRepository, "findById">,
  id: ClientId,
  actor: Actor,
): Promise<ClientSummary> {
  const client = await requireClient(repository, id);
  if (!client.active && actor.role !== "supervisor") throw new ClientNotFoundError();
  return client;
}
