import type {
  ArrivalLocation,
  ClientId,
  ClientLocation,
  EmployeeSummary,
  OperationId,
  UserId,
  VisitId,
  VisitPhoto,
  VisitStatus,
} from "@qqs/contracts";

import type { Actor } from "../common/actor.js";
import { ConflictError, NotFoundError, UnprocessableError, ValidationError } from "../common/errors.js";

export type VisitReschedule = {
  from?: string;
  to: string;
  reason: string;
  byUserId: UserId;
  at: string;
};

export type Visit = {
  id: VisitId;
  clientId: ClientId;
  employeeId: UserId;
  employeeIds?: UserId[];
  status: Extract<VisitStatus, "assigned" | "in_progress" | "completed">;
  clientName?: string;
  clientAddress?: string;
  clientLocation?: ClientLocation;
  scheduledFor?: string;
  reschedules?: VisitReschedule[];
  systems?: Array<{ id: string; name: string; type: string }>;
  arrivedAt?: string;
  arrivalLocation?: ArrivalLocation;
  arrivalDistanceMeters?: number;
  outsideRadius?: boolean;
  arrivalJustification?: string;
  lastStartOperationId?: OperationId;
  leftAt?: string;
  departureLocation?: ArrivalLocation;
  durationMinutes?: number;
  description?: string;
  attendants?: EmployeeSummary[];
  photos?: VisitPhoto[];
  finishedAt?: string;
  lastFinishOperationId?: OperationId;
  version?: number;
};

export class VisitNotFoundError extends NotFoundError {
  constructor() {
    super("visit not found");
  }
}

export class InvalidArrivalDataError extends ValidationError {
  constructor() {
    super("invalid arrival data");
  }
}

export class InvalidDepartureDataError extends ValidationError {
  constructor() {
    super("invalid departure data");
  }
}

export class VisitAlreadyStartedError extends ConflictError {
  constructor() {
    super("visit already exists");
  }
}

export class VisitAlreadyFinishedError extends ConflictError {
  constructor() {
    super("visit already finished");
  }
}

export class VisitNotInProgressError extends ConflictError {
  constructor() {
    super("visit not in progress");
  }
}

export class JustificationRequiredError extends UnprocessableError {
  constructor() {
    super("justification required");
  }
}

export class VisitChangedConcurrentlyError extends ConflictError {
  constructor() {
    super("visit was changed concurrently");
  }
}

export class VisitNotReschedulableError extends ConflictError {
  constructor() {
    super("visit already started");
  }
}

export class RescheduleReasonRequiredError extends ValidationError {
  constructor() {
    super("reschedule reason required");
  }
}

export class InvalidScheduleDateError extends ValidationError {
  constructor() {
    super("invalid schedule date");
  }
}

export class EmployeeNotFoundError extends ValidationError {
  constructor() {
    super("employee not found");
  }
}

export function assignedEmployeeIds(visit: Pick<Visit, "employeeId" | "employeeIds">): UserId[] {
  return [...new Set([visit.employeeId, ...(visit.employeeIds ?? [])])];
}

export function isVisibleTo(visit: Visit, actor: Actor): boolean {
  return actor.role === "supervisor" || assignedEmployeeIds(visit).includes(actor.sub);
}
