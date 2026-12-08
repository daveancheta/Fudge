CREATE TABLE "DownloadEvent" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"installer" varchar(8) NOT NULL,
	"fileName" varchar(255) NOT NULL,
	"version" varchar(32) NOT NULL,
	"country" varchar(2),
	"countryRegion" varchar(32),
	"city" text,
	"referrerOrigin" text,
	"referrerPath" text,
	"acceptLanguage" varchar(255),
	"userAgent" varchar(1024),
	"browser" varchar(64),
	"operatingSystem" varchar(64),
	"deviceType" varchar(24),
	"requestId" varchar(128),
	"downloadedAt" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "DownloadEvent_downloadedAt_idx" ON "DownloadEvent" ("downloadedAt");--> statement-breakpoint
CREATE INDEX "DownloadEvent_country_idx" ON "DownloadEvent" ("country");--> statement-breakpoint
CREATE INDEX "DownloadEvent_installer_idx" ON "DownloadEvent" ("installer");
