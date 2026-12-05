import { boolean, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
export const usersTable = pgTable("Activation", {
    id: text().primaryKey(),
    activationCode: varchar().notNull(),
    paymentUrl: varchar().notNull(),
    isRedeemed: boolean().default(false),
    createdAt: timestamp().defaultNow()
});
