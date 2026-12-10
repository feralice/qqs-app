import type {
  ArrivalLocation,
  ClientId,
  EmployeeSummary,
  OperationId,
  UserId,
  VisitId,
  VisitPhoto,
} from "@qqs/contracts";

import { OperationIdReusedError, VisitNotInProgressError, type Visit } from "../../../domain/visits/visit.js";

export type FinishVisitInput = {
  visitId: VisitId;
  clientId: ClientId;
  employeeId: UserId;
  operationId: OperationId;
  finishedAt: string;
  location?: ArrivalLocation;
  description?: string;
  attendants?: EmployeeSummary[];
  photos?: VisitPhoto[];
};

export type FinishVisitRepository = {
  findById(id: VisitId): Promise<Visit | undefined>;
  findByFinishOperationId(operationId: OperationId): Promise<Visit | undefined>;
  save(visit: Visit): Promise<Visit>;
};

export async function finishVisit(
  repository: FinishVisitRepository,
  input: FinishVisitInput,
): Promise<Visit> {
  const appliedOperation = await repository.findByFinishOperationId(input.operationId);
  if (appliedOperation) {
    if (appliedOperation.id !== input.visitId) throw new OperationIdReusedError();
    return appliedOperation;
  }

  const existingVisit = await repository.findById(input.visitId);
  if (existingVisit?.status !== "in_progress") {
    throw new VisitNotInProgressError();
  }

  const arrivedTime = existingVisit?.arrivedAt
    ? new Date(existingVisit.arrivedAt).getTime()
    : new Date(input.finishedAt).getTime();
  const finishedTime = new Date(input.finishedAt).getTime();
  const durationMinutes = Math.max(
    0,
    Math.round((finishedTime - arrivedTime) / (1000 * 60)),
  );

  return repository.save({
    ...existingVisit,
    id: input.visitId,
    clientId: input.clientId,
    employeeId: input.employeeId,
    status: "completed",
    arrivedAt: existingVisit?.arrivedAt ?? input.finishedAt,
    finishedAt: input.finishedAt,
    leftAt: input.finishedAt,
    departureLocation: input.location,
    durationMinutes,
    description: input.description ?? existingVisit?.description,
    attendants: input.attendants ?? existingVisit?.attendants,
    photos: input.photos ?? existingVisit?.photos,
    lastFinishOperationId: input.operationId,
  });
}
