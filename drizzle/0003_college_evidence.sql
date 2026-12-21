CREATE TABLE "college_evidence" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar(160) NOT NULL,
	"evidence_date" date NOT NULL,
	"module" varchar(120),
	"source" varchar(16) DEFAULT 'manual' NOT NULL,
	"external_ref" varchar(120),
	"criteria" text[] DEFAULT '{}'::text[] NOT NULL,
	"off_the_job_minutes" integer,
	"description_md" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "college_evidence_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"evidence_id" uuid NOT NULL,
	"file_name" varchar(255) NOT NULL,
	"file_size_bytes" bigint NOT NULL,
	"mime_type" varchar(128) NOT NULL,
	"storage_key" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "college_evidence_files_storage_key_unique" UNIQUE("storage_key")
);
--> statement-breakpoint
ALTER TABLE "college_evidence_files" ADD CONSTRAINT "college_evidence_files_evidence_id_college_evidence_id_fk" FOREIGN KEY ("evidence_id") REFERENCES "public"."college_evidence"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "college_evidence_date_idx" ON "college_evidence" USING btree ("evidence_date");--> statement-breakpoint
CREATE UNIQUE INDEX "college_evidence_source_ref_idx" ON "college_evidence" USING btree ("source","external_ref");--> statement-breakpoint
CREATE INDEX "college_evidence_files_evidence_id_idx" ON "college_evidence_files" USING btree ("evidence_id");