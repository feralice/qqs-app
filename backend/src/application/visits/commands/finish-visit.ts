import type {
  ArrivalLocation,
  ClientId,
  EmployeeSummary,
  OperationId,
  UserId,
  VisitId,
  VisitPhoto,
} from "@qqs/contracts";

import type { User } from "../../../domain/auth/user.js";
import { OperationIdReusedError } from "../../../domain/common/errors.js";
import { isValidArrivalData, resolveDeviceTime } from "../../../domain/visits/arrival.js";
import {
  InvalidDepartureDataError,
  VisitNotInProgressError,
  type Visit,
} from "../../../domain/visits/visit.js";
import { retryOnVisitConflict } from "../retry-on-visit-conflict.js";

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
  now: Date;
};

export type FinishVisitRepository = {
  findById(id: VisitId): Promise<Visit | undefined>;
  findByFinishOperationId(operationId: OperationId): Promise<Visit | undefined>;
  save(visit: Visit): Promise<Visit>;
};

export type FinishVisitDeps = {
  visits: FinishVisitRepository;
  users: { findById(id: UserId): Promise<User | undefined> };
};

export function finishVisit(deps: FinishVisitDeps, input: FinishVisitInput): Promise<Visit> {
  return retryOnVisitConflict(() => finishVisitOnce(deps, input));
}

async function finishVisitOnce({ visits: repository, users }: FinishVisitDeps, input: FinishVisitInput): Promise<Visit> {
  const appliedOperation = await repository.findByFinishOperationId(input.operationId);
  if (appliedOperation) {
    if (appliedOperation.id !== input.visitId) throw new OperationIdReusedError();
    return appliedOperation;
  }

  const finishedAt = resolveDeviceTime(input.finishedAt, input.now);
  if (!finishedAt || !isValidArrivalData(input.finishedAt, input.location)) {
    throw new InvalidDepartureDataError();
  }

  const existingVisit = await repository.findById(input.visitId);
  if (existingVisit?.status !== "in_progress") {
    throw new VisitNotInProgressError();
  }

  const finishedTime = new Date(finishedAt).getTime();
  const arrivedTime = existingVisit.arrivedAt ? new Date(existingVisit.arrivedAt).getTime() : finishedTime;

  const attendants = input.attendants && await resolveAttendants(users, input.attendants);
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
    arrivedAt: existingVisit?.arrivedAt ?? finishedAt,
    finishedAt,
    leftAt: finishedAt,
    departureLocation: input.location,
    durationMinutes,
    description: input.description ?? existingVisit?.description,
    attendants: attendants ?? existingVisit?.attendants,
    photos: input.photos ?? existingVisit?.photos,
    finishReceivedAt: input.now.toISOString(),
    lastFinishOperationId: input.operationId,
  });
}

async function resolveAttendants(
  users: FinishVisitDeps["users"],
  attendants: EmployeeSummary[],
): Promise<EmployeeSummary[]> {
  // Unknown or deactivated ids are dropped instead of rejected: a queued check-out must not be lost.
  const ids = [...new Set(attendants.map((attendant) => attendant.id))];
  const found = await Promise.all(ids.map((id) => users.findById(id)));
  return found
    .filter((user): user is User => user?.active === true)
    .map(({ id, name, email, role }) => ({ id, name, email, role }));
}
