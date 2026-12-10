CREATE TABLE "visit_employees" (
	"visit_id" text NOT NULL,
	"employee_id" text NOT NULL,
	"position" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "visit_employees_visit_id_employee_id_pk" PRIMARY KEY("visit_id","employee_id")
);
--> statement-breakpoint
ALTER TABLE "visit_employees" ADD CONSTRAINT "visit_employees_visit_id_visits_id_fk" FOREIGN KEY ("visit_id") REFERENCES "public"."visits"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "visit_employees" ADD CONSTRAINT "visit_employees_employee_id_users_id_fk" FOREIGN KEY ("employee_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
INSERT INTO "visit_employees" ("visit_id", "employee_id", "position") SELECT "id", "employee_id", 0 FROM "visits";
