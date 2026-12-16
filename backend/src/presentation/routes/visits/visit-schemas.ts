import { z } from "zod";
import type { CreateVisitRequest, VisitDetails, VisitPhoto } from "@qqs/contracts";

import { ArrivalLocationSchema, EmployeeSummarySchema, isoDateTime, LIMITS, operationId } from "../../http/schemas.js";

// blob: is what the web image picker returns; the web build is only used in development.
const PHOTO_URI_PREFIXES = ["file:", "content:", "ph:", "https:", "blob:", "data:image/jpeg;base64,"];

const VisitPhotoSchema = z
  .object({
    id: z.string().max(LIMITS.id),
    uri: z
      .string()
      .max(LIMITS.photoUri)
      .refine((uri) => PHOTO_URI_PREFIXES.some((prefix) => uri.toLowerCase().startsWith(prefix)), "esquema de URI não permitido"),
    caption: z.string().max(LIMITS.shortText).optional(),
    takenAt: z.string().max(LIMITS.timestamp),
  })
  .meta({ id: "VisitPhoto" }) satisfies z.ZodType<VisitPhoto>;

const visitStatus = z.enum(["assigned", "draft", "in_progress", "completed", "synced", "pending_sync", "sync_failed"]);

export const RescheduleVisitBody = z.object({
  operationId,
  scheduledFor: isoDateTime,
  reason: z.string().trim().min(1).max(LIMITS.shortText),
});

export const VisitDetailsSchema = z
  .object({
    id: z.string(),
    clientId: z.string(),
    employeeId: z.string().optional(),
    employeeIds: z.array(z.string()).optional(),
    clientName: z.string(),
    scheduledFor: z.string(),
    status: visitStatus,
    systemsCount: z.number().int(),
    clientAddress: z.string().optional(),
    clientLocation: z
      .object({ latitude: z.number(), longitude: z.number(), radiusMeters: z.number().int() })
      .optional(),
    systems: z.array(z.object({ id: z.string(), name: z.string(), type: z.string() })),
    arrival: z
      .object({
        arrivedAt: z.string(),
        location: ArrivalLocationSchema.optional(),
        distanceMeters: z.number().optional(),
        outsideRadius: z.boolean().optional(),
        justification: z.string().max(LIMITS.longText).optional(),
      })
      .optional(),
    departure: z.object({ leftAt: z.string(), location: ArrivalLocationSchema.optional() }).optional(),
    durationMinutes: z.number().int().optional(),
    description: z.string().optional(),
    attendants: z.array(EmployeeSummarySchema).optional(),
    photos: z.array(VisitPhotoSchema).optional(),
    reschedules: z
      .array(z.object({ from: z.string().optional(), to: z.string(), reason: z.string(), byUserId: z.string(), at: z.string() }))
      .optional(),
    finishedAt: z.string().optional(),
    lateSync: z
      .boolean()
      .describe("Check-in ou check-out recebido pelo servidor mais de 24 horas depois do horário do aparelho."),
    syncStatus: z.enum(["pending", "syncing", "synced", "failed"]),
  })
  .meta({ id: "VisitDetails" }) satisfies z.ZodType<VisitDetails>;

export const VisitListSchema = z.object({ items: z.array(VisitDetailsSchema) });
export const EmployeeListSchema = z.object({ items: z.array(EmployeeSummarySchema) });

export const CreateVisitBody = z.object({
  id: z.uuid().optional().describe("UUID gerado no aparelho; reenviar o mesmo id não duplica."),
  clientId: z.string().min(1).max(LIMITS.id),
  employeeId: z.string().min(1).max(LIMITS.id).optional().describe("Só vale para supervisor; técnico agenda para si."),
  employeeIds: z.array(z.string().min(1).max(LIMITS.id)).min(1).max(LIMITS.teamMembers).optional()
    .describe("Equipe da visita (só supervisor). O primeiro é o responsável e tem prioridade sobre `employeeId`."),
  scheduledFor: isoDateTime.optional(),
}) satisfies z.ZodType<Partial<CreateVisitRequest>>;

export const StartVisitBody = z.object({
  operationId,
  arrivedAt: isoDateTime,
  location: ArrivalLocationSchema.optional().describe("Ausente quando o GPS não respondeu; conta como fora do raio."),
  justification: z.string().max(LIMITS.longText).optional().describe("Obrigatória quando o check-in fica fora do raio (RF-016)."),
});

export const FinishVisitBody = z.object({
  operationId: operationId.optional(),
  finishedAt: isoDateTime.optional(),
  location: ArrivalLocationSchema.optional(),
  description: z.string().max(LIMITS.longText).optional(),
  attendants: z.array(EmployeeSummarySchema.extend({ id: z.string().max(LIMITS.id), name: z.string().max(LIMITS.name), email: z.string().max(LIMITS.email) })).max(LIMITS.listItems).optional(),
  photos: z.array(VisitPhotoSchema).max(LIMITS.listItems).optional(),
});
