import { pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
export const usersTable = pgTable("Activation", {
    id: text().primaryKey(),
    activationCode: varchar().notNull(),
    paymentUrl: varchar().notNull(),
    createdAt: timestamp().defaultNow()
});
