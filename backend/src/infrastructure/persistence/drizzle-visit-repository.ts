import { and, asc, eq, inArray, or, sql, type SQL } from "drizzle-orm";
import type { OperationId, UserId, VisitId } from "@qqs/contracts";

import type { Database } from "../db/database.js";
import { clientSystems, clients, visitEmployees, visits } from "../db/schema.js";
import type { VisitRepository } from "../../application/visits/ports.js";
import { assignedEmployeeIds, VisitChangedConcurrentlyError, type Visit } from "../../domain/visits/visit.js";

const toIso = (value: Date | null) => value?.toISOString();
const toDate = (value: string | undefined) => (value ? new Date(value) : null);

export class DrizzleVisitRepository implements VisitRepository {
  constructor(private readonly db: Database) {}

  async findById(id: VisitId): Promise<Visit | undefined> {
    return (await this.select(eq(visits.id, id)))[0];
  }

  async findByStartOperationId(operationId: OperationId): Promise<Visit | undefined> {
    return (await this.select(eq(visits.lastStartOperationId, operationId)))[0];
  }

  async findByFinishOperationId(operationId: OperationId): Promise<Visit | undefined> {
    return (await this.select(eq(visits.lastFinishOperationId, operationId)))[0];
  }

  async list(filter?: { employeeId?: UserId }): Promise<Visit[]> {
    if (!filter?.employeeId) return this.select(undefined);
    const onTeam = this.db.select({ id: visitEmployees.visitId }).from(visitEmployees).where(eq(visitEmployees.employeeId, filter.employeeId));
    return this.select(or(eq(visits.employeeId, filter.employeeId), inArray(visits.id, onTeam)));
  }

  async save(visit: Visit): Promise<Visit> {
    const row = {
      id: visit.id,
      clientId: visit.clientId,
      employeeId: visit.employeeId,
      status: visit.status,
      scheduledFor: toDate(visit.scheduledFor),
      arrivedAt: toDate(visit.arrivedAt),
      arrivalLocation: visit.arrivalLocation ?? null,
      arrivalDistanceMeters: visit.arrivalDistanceMeters ?? null,
      outsideRadius: visit.outsideRadius ?? false,
      arrivalJustification: visit.arrivalJustification ?? null,
      arrivalReceivedAt: toDate(visit.arrivalReceivedAt),
      lastStartOperationId: visit.lastStartOperationId ?? null,
      leftAt: toDate(visit.leftAt),
      departureLocation: visit.departureLocation ?? null,
      durationMinutes: visit.durationMinutes ?? null,
      description: visit.description ?? null,
      attendants: visit.attendants ?? null,
      photos: visit.photos ?? null,
      reschedules: visit.reschedules ?? null,
      finishedAt: toDate(visit.finishedAt),
      finishReceivedAt: toDate(visit.finishReceivedAt),
      lastFinishOperationId: visit.lastFinishOperationId ?? null,
    };
    const { id: _id, ...fields } = row;
    const team = assignedEmployeeIds(visit).map((employeeId, position) => ({ visitId: visit.id, employeeId, position }));
    await this.db.transaction(async (tx) => {
      // A visit without version was never read from storage, so it may only create the row:
      // saving one onto an existing id is a conflict, never an overwrite.
      const written = visit.version === undefined
        ? await tx.insert(visits).values({ ...row, version: 1 }).onConflictDoNothing({ target: visits.id }).returning({ id: visits.id })
        : await tx
            .update(visits)
            .set({ ...fields, version: sql`${visits.version} + 1`, updatedAt: new Date() })
            .where(and(eq(visits.id, visit.id), eq(visits.version, visit.version)))
            .returning({ id: visits.id });
      if (written.length === 0) throw new VisitChangedConcurrentlyError();
      await tx.delete(visitEmployees).where(eq(visitEmployees.visitId, visit.id));
      await tx.insert(visitEmployees).values(team);
    });
    return (await this.findById(visit.id))!;
  }

  private async select(where: SQL | undefined): Promise<Visit[]> {
    const rows = await this.db
      .select({ visit: visits, client: clients })
      .from(visits)
      .innerJoin(clients, eq(visits.clientId, clients.id))
      .where(where)
      .orderBy(asc(visits.scheduledFor));
    if (rows.length === 0) return [];

    const systems = await this.db
      .select()
      .from(clientSystems)
      .where(inArray(clientSystems.clientId, [...new Set(rows.map((row) => row.client.id))]))
      .orderBy(asc(clientSystems.name));

    const team = await this.db
      .select()
      .from(visitEmployees)
      .where(inArray(visitEmployees.visitId, rows.map((row) => row.visit.id)))
      .orderBy(asc(visitEmployees.position));

    return rows.map(({ visit, client }) => ({
      id: visit.id,
      clientId: visit.clientId,
      employeeId: visit.employeeId,
      employeeIds: assignedEmployeeIds({
        employeeId: visit.employeeId,
        employeeIds: team.filter((member) => member.visitId === visit.id).map((member) => member.employeeId),
      }),
      status: visit.status,
      clientName: client.name,
      clientAddress: client.address,
      clientLocation: { latitude: client.latitude, longitude: client.longitude, radiusMeters: client.radiusMeters },
      systems: systems
        .filter((system) => system.clientId === client.id)
        .map(({ id, name, type }) => ({ id, name, type })),
      scheduledFor: toIso(visit.scheduledFor),
      arrivedAt: toIso(visit.arrivedAt),
      arrivalLocation: visit.arrivalLocation ?? undefined,
      arrivalDistanceMeters: visit.arrivalDistanceMeters ?? undefined,
      outsideRadius: visit.outsideRadius,
      arrivalJustification: visit.arrivalJustification ?? undefined,
      arrivalReceivedAt: toIso(visit.arrivalReceivedAt),
      lastStartOperationId: visit.lastStartOperationId ?? undefined,
      leftAt: toIso(visit.leftAt),
      departureLocation: visit.departureLocation ?? undefined,
      durationMinutes: visit.durationMinutes ?? undefined,
      description: visit.description ?? undefined,
      attendants: visit.attendants ?? undefined,
      photos: visit.photos ?? undefined,
      reschedules: visit.reschedules ?? undefined,
      finishedAt: toIso(visit.finishedAt),
      finishReceivedAt: toIso(visit.finishReceivedAt),
      lastFinishOperationId: visit.lastFinishOperationId ?? undefined,
      version: visit.version,
    }));
  }
}
