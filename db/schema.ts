import { boolean, index, pgTable, text, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
export const activationTable = pgTable("Activation", {
    id: text().primaryKey(),
    orderId: varchar().notNull(),
    activationCode: varchar(),
    status: varchar().default('pending'),
    paymentUrl: varchar().notNull(),
    checkoutId: varchar().notNull(),
    isRedeemed: boolean().default(false),
    createdAt: timestamp().defaultNow()
});

export const downloadEventsTable = pgTable("DownloadEvent", {
    id: uuid().defaultRandom().primaryKey(),
    installer: varchar({ length: 8 }).notNull(),
    fileName: varchar({ length: 255 }).notNull(),
    version: varchar({ length: 32 }).notNull(),
    country: varchar({ length: 2 }),
    countryRegion: varchar({ length: 32 }),
    city: text(),
    ipHash: varchar({ length: 64 }),
    referrerOrigin: text(),
    referrerPath: text(),
    acceptLanguage: varchar({ length: 255 }),
    userAgent: varchar({ length: 1024 }),
    browser: varchar({ length: 64 }),
    operatingSystem: varchar({ length: 64 }),
    deviceType: varchar({ length: 24 }),
    requestId: varchar({ length: 128 }),
    downloadedAt: timestamp({ withTimezone: true }).defaultNow().notNull(),
}, (table) => [
    index("DownloadEvent_downloadedAt_idx").on(table.downloadedAt),
    index("DownloadEvent_country_idx").on(table.country),
    index("DownloadEvent_installer_idx").on(table.installer),
]);
