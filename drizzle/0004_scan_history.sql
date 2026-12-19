CREATE TABLE "qrgen_qr_scans" (
	"id" serial PRIMARY KEY NOT NULL,
	"qr_code_id" integer NOT NULL,
	"scanned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"country" varchar(2),
	"device" varchar(16)
);
--> statement-breakpoint
ALTER TABLE "qrgen_qr_scans" ADD CONSTRAINT "qrgen_qr_scans_qr_code_id_qrgen_qr_codes_id_fk" FOREIGN KEY ("qr_code_id") REFERENCES "public"."qrgen_qr_codes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "qrgen_qr_scans_code_time_idx" ON "qrgen_qr_scans" USING btree ("qr_code_id","scanned_at");