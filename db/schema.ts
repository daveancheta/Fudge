import { boolean, pgTable, text, timestamp, varchar } from "drizzle-orm/pg-core";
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
