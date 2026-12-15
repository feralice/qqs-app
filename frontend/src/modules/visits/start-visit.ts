import type { OperationId, StartVisitRequest } from "@qqs/contracts";

import type { SyncQueue } from "../sync/sync-queue";
import { createLocalId } from "../sync/local-id";
import { syncPending, type SyncApi } from "../sync/sync-runner";
import type { ArrivalEvaluation } from "./arrival";
import type { VisitStore } from "./visit-store";

export type StartVisitInput = {
  visitId: string;
  now: string;
  arrival: ArrivalEvaluation;
  justification?: string;
  queue: SyncQueue;
  store: VisitStore;
  api: SyncApi;
};

function operationIdFor(visitId: string): OperationId {
  return `visit-start:${visitId}:${createLocalId()}`;
}

export async function startVisit(input: StartVisitInput): Promise<{ syncStatus: "synced" | "pending" }> {
  const justification = input.justification?.trim() || undefined;
  if (input.arrival.outsideRadius && !justification) {
    throw new Error("justification required");
  }

  const operationId = operationIdFor(input.visitId);
  const request: StartVisitRequest = {
    operationId,
    arrivedAt: input.now,
    location: input.arrival.location,
    justification,
  };

  const current = input.store.get(input.visitId);
  if (current) {
    await input.store.set({
      ...current,
      status: "in_progress",
      arrival: {
        arrivedAt: input.now,
        location: input.arrival.location,
        distanceMeters: input.arrival.distanceMeters,
        outsideRadius: input.arrival.outsideRadius,
        justification,
      },
      syncStatus: "pending",
    });
  }

  await input.queue.enqueue({ operationId, entityId: input.visitId, type: "visit.start", payload: request });

  await syncPending(input.queue, input.api).catch(() => undefined);
  if (input.queue.get(operationId)?.status !== "synced") {
    return { syncStatus: "pending" };
  }
  const updated = input.store.get(input.visitId);
  if (updated) {
    await input.store.set({ ...updated, syncStatus: "synced" });
  }
  return { syncStatus: "synced" };
}
