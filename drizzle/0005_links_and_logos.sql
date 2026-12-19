ALTER TABLE "qrgen_multi_page_items" ADD COLUMN "click_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "qrgen_multi_page_sets" ADD COLUMN "slug" varchar(40);--> statement-breakpoint
ALTER TABLE "qrgen_multi_page_sets" ADD COLUMN "bio" varchar(160);--> statement-breakpoint
ALTER TABLE "qrgen_multi_page_sets" ADD COLUMN "avatar" text;--> statement-breakpoint
ALTER TABLE "qrgen_qr_codes" ADD COLUMN "logo" text;--> statement-breakpoint
ALTER TABLE "qrgen_qr_codes" ADD COLUMN "paused" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "qrgen_qr_codes" ADD COLUMN "expires_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "qrgen_multi_page_sets" ADD CONSTRAINT "qrgen_multi_page_sets_slug_unique" UNIQUE("slug");