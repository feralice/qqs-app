import { z } from "zod";

import { deactivateEmployee } from "../../../application/auth/commands/deactivate-employee.js";
import { updateEmployee } from "../../../application/auth/commands/update-employee.js";
import { createEmployee } from "../../../application/auth/commands/register.js";
import type { EmployeeAdminRepository, PasswordHasher } from "../../../application/auth/ports.js";
import { listEmployees } from "../../../application/auth/queries/list-employees.js";
import type { ApiRouter } from "../../http/api-router.js";
import { EmployeeSummarySchema, errorResponses } from "../../http/schemas.js";
import { RegisterBody } from "../auth/auth-schemas.js";

export function registerEmployeeRoutes(api: ApiRouter, deps: { users: EmployeeAdminRepository; hasher: PasswordHasher }): void {
  api.route(
    {
      method: "get",
      path: "/admin/employees",
      tag: "Administração",
      access: "supervisor",
      summary: "Lista técnicos ativos.",
      responses: { 200: { description: "Técnicos ativos.", schema: z.object({ items: z.array(EmployeeSummarySchema) }) } },
    },
    async (_input, response) => {
      const employees = await listEmployees(deps.users);
      response.json({ items: employees.filter(({ role }) => role === "employee") });
    },
  );

  api.route(
    {
      method: "post",
      path: "/admin/employees",
      tag: "Administração",
      access: "supervisor",
      summary: "Cria uma conta de técnico.",
      body: RegisterBody,
      responses: {
        201: { description: "Técnico cadastrado.", schema: EmployeeSummarySchema },
        400: errorResponses.validation,
        409: errorResponses.conflict,
      },
    },
    async ({ body }, response) => {
      response.status(201).json(await createEmployee(deps, body));
    },
  );

  api.route(
    {
      method: "patch",
      path: "/admin/employees/:id",
      tag: "Administração",
      access: "supervisor",
      summary: "Atualiza o nome e o e-mail de um técnico ativo.",
      body: RegisterBody.pick({ name: true, email: true }),
      responses: {
        200: { description: "Técnico atualizado.", schema: EmployeeSummarySchema },
        400: errorResponses.validation,
        404: errorResponses.notFound,
        409: errorResponses.conflict,
      },
    },
    async ({ params, body }, response) => {
      response.json(await updateEmployee(deps.users, params.id, body));
    },
  );

  api.route(
    {
      method: "delete",
      path: "/admin/employees/:id",
      tag: "Administração",
      access: "supervisor",
      summary: "Desativa a conta do técnico e preserva o histórico.",
      responses: { 204: { description: "Conta desativada." }, 404: errorResponses.notFound },
    },
    async ({ params }, response) => {
      await deactivateEmployee(deps.users, params.id);
      response.status(204).send();
    },
  );
}
