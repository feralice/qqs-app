import { z } from "zod";
import { LIMITS } from "../../http/schemas.js";
import type { AddClientSystemRequest, ClientSummary, CreateClientRequest, UpdateClientRequest } from "@qqs/contracts";

export const ClientSystemBody = z.object({
  name: z.string().max(LIMITS.name).describe('Identificador da unidade, ex.: "Torre 1".'),
  type: z.string().max(LIMITS.name).describe('Tipo do sistema, ex.: "torre", "caldeira".'),
}) satisfies z.ZodType<AddClientSystemRequest>;

const ProductStockSchema = z.object({ name: z.string().max(LIMITS.name), liters: z.number().min(0).max(1_000_000_000) });
const ClientPhotoSchema = z.string().max(LIMITS.clientPhotoUri).nullable();

export const CreateClientBody = z.object({
  name: z.string().max(LIMITS.name).describe("Razão social."),
  cnpj: z.string().max(LIMITS.cnpj).describe("CNPJ com ou sem máscara; aceita o formato alfanumérico."),
  address: z.string().max(LIMITS.shortText),
  latitude: z.number().min(-90).max(90),
  longitude: z.number().min(-180).max(180),
  radiusMeters: z.number().max(LIMITS.radiusMeters).describe("Raio permitido para o check-in, em metros."),
  systems: z.array(ClientSystemBody).max(LIMITS.listItems).optional(),
  products: z.array(ProductStockSchema).max(LIMITS.listItems).optional(),
  photo: ClientPhotoSchema.optional(),
}) satisfies z.ZodType<CreateClientRequest>;

export const UpdateClientBody = CreateClientBody.omit({ systems: true })
  .partial()
  .extend({ active: z.boolean().optional() }) satisfies z.ZodType<UpdateClientRequest>;

export const ListClientsQuery = z.object({
  q: z.string().max(LIMITS.name).optional().describe("Busca por nome ou parte do CNPJ."),
  includeInactive: z
    .enum(["true", "false"])
    .optional()
    .transform((value) => value === "true")
    .describe("Só tem efeito para supervisor."),
});

export const ClientSummarySchema = z
  .object({
    id: z.string(),
    name: z.string(),
    cnpj: z.string(),
    address: z.string(),
    latitude: z.number(),
    longitude: z.number(),
    radiusMeters: z.number().int(),
    active: z.boolean(),
    products: z.array(ProductStockSchema).optional(),
    photo: ClientPhotoSchema.optional(),
    systems: z.array(z.object({ id: z.string(), clientId: z.string(), name: z.string(), type: z.string() })),
  })
  .meta({ id: "ClientSummary" }) satisfies z.ZodType<ClientSummary>;

export const ClientListSchema = z.object({ items: z.array(ClientSummarySchema) });
