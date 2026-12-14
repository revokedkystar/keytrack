CREATE TABLE "college_files" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"item_id" uuid NOT NULL,
	"file_name" varchar(255) NOT NULL,
	"file_size_bytes" bigint NOT NULL,
	"mime_type" varchar(128) NOT NULL,
	"storage_key" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "college_files_storage_key_unique" UNIQUE("storage_key")
);
--> statement-breakpoint
CREATE TABLE "college_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"module" varchar(120) NOT NULL,
	"title" varchar(160) NOT NULL,
	"kind" varchar(24) NOT NULL,
	"item_date" date NOT NULL,
	"status" varchar(24) NOT NULL,
	"grade" varchar(32),
	"notes_md" text DEFAULT '' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "progress_logs" ADD COLUMN "skills" text[] DEFAULT '{}'::text[] NOT NULL;--> statement-breakpoint
ALTER TABLE "college_files" ADD CONSTRAINT "college_files_item_id_college_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."college_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "college_files_item_id_idx" ON "college_files" USING btree ("item_id");--> statement-breakpoint
CREATE INDEX "college_items_item_date_idx" ON "college_items" USING btree ("item_date");--> statement-breakpoint
CREATE INDEX "college_items_module_idx" ON "college_items" USING btree ("module");