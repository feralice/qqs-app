import type {
  ArrivalLocation,
  ClientId,
  ClientLocation,
  OperationId,
  UserId,
  VisitId,
} from "@qqs/contracts";

import { OperationIdReusedError } from "../../../domain/common/errors.js";
import {
  InvalidArrivalDataError,
  JustificationRequiredError,
  VisitAlreadyFinishedError,
  VisitAlreadyStartedError,
  type Visit,
} from "../../../domain/visits/visit.js";
import { evaluateRadius, isValidArrivalData, resolveDeviceTime } from "../../../domain/visits/arrival.js";
import type { VisitRepository } from "../ports.js";
import { retryOnVisitConflict } from "../retry-on-visit-conflict.js";

export type StartVisitInput = {
  visitId: VisitId;
  clientId: ClientId;
  employeeId: UserId;
  operationId: OperationId;
  arrivedAt: string;
  location?: ArrivalLocation;
  clientLocation: ClientLocation;
  justification?: string;
  now: Date;
};

export function startVisit(repository: VisitRepository, input: StartVisitInput): Promise<Visit> {
  return retryOnVisitConflict(() => startVisitOnce(repository, input));
}

async function startVisitOnce(repository: VisitRepository, input: StartVisitInput): Promise<Visit> {
  const appliedOperation = await repository.findByStartOperationId(
    input.operationId,
  );
  if (appliedOperation) {
    if (appliedOperation.id !== input.visitId) throw new OperationIdReusedError();
    return appliedOperation;
  }

  const arrivedAt = resolveDeviceTime(input.arrivedAt, input.now);
  if (!arrivedAt || !isValidArrivalData(input.arrivedAt, input.location)) {
    throw new InvalidArrivalDataError();
  }

  const radius = evaluateRadius(input.clientLocation, input.location);
  const justification = input.justification?.trim() || undefined;
  if (radius.requiresJustification && !justification) {
    throw new JustificationRequiredError();
  }

  const existingVisit = await repository.findById(input.visitId);
  if (existingVisit?.status === "in_progress") {
    throw new VisitAlreadyStartedError();
  }
  if (existingVisit?.status === "completed") {
    throw new VisitAlreadyFinishedError();
  }

  return repository.save({
    ...existingVisit,
    id: input.visitId,
    clientId: input.clientId,
    employeeId: input.employeeId,
    status: "in_progress",
    arrivedAt,
    arrivalLocation: input.location,
    arrivalDistanceMeters: radius.distanceMeters,
    outsideRadius: radius.outsideRadius,
    arrivalJustification: justification,
    arrivalReceivedAt: input.now.toISOString(),
    lastStartOperationId: input.operationId,
  });
}
