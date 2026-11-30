ALTER TABLE "app"."leads" ADD COLUMN "submitted_ip" "inet";--> statement-breakpoint
ALTER TABLE "app"."leads" ADD COLUMN "submitted_country" text;--> statement-breakpoint
ALTER TABLE "app"."leads" ADD CONSTRAINT "leads_submitted_country_check" CHECK ("app"."leads"."submitted_country" is null or "app"."leads"."submitted_country" ~ '^[A-Z]{2}$');