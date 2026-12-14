ALTER TABLE "progress_logs" ALTER COLUMN "cumulative_total" SET DATA TYPE integer;--> statement-breakpoint
ALTER TABLE "progress_logs" DROP COLUMN "metric_value";