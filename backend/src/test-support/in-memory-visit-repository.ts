import type { OperationId, UserId, VisitId } from "@qqs/contracts";

import { assignedEmployeeIds, VisitChangedConcurrentlyError, type Visit } from "../domain/visits/visit.js";
import type { VisitRepository } from "../application/visits/ports.js";

export class InMemoryVisitRepository implements VisitRepository {
  private readonly visits = new Map<string, Visit>();

  async findById(id: VisitId): Promise<Visit | undefined> {
    const visit = this.visits.get(id);
    return visit && structuredClone(visit);
  }

  async findByStartOperationId(operationId: OperationId): Promise<Visit | undefined> {
    const visit = [...this.visits.values()].find((candidate) => candidate.lastStartOperationId === operationId);
    return visit && structuredClone(visit);
  }

  async findByFinishOperationId(operationId: OperationId): Promise<Visit | undefined> {
    const visit = [...this.visits.values()].find((candidate) => candidate.lastFinishOperationId === operationId);
    return visit && structuredClone(visit);
  }

  async save(visit: Visit): Promise<Visit> {
    const stored = this.visits.get(visit.id);
    if (stored ? stored.version !== visit.version : visit.version !== undefined) {
      throw new VisitChangedConcurrentlyError();
    }
    const saved = structuredClone({ ...visit, version: (stored?.version ?? 0) + 1 });
    this.visits.set(visit.id, saved);
    return structuredClone(saved);
  }

  async list(filter?: { employeeId?: UserId }): Promise<Visit[]> {
    return [...this.visits.values()]
      .filter((visit) => !filter?.employeeId || assignedEmployeeIds(visit).includes(filter.employeeId))
      .map((visit) => structuredClone(visit));
  }
}
