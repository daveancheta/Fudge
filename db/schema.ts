import { integer, pgTable, timestamp, varchar } from "drizzle-orm/pg-core";
export const usersTable = pgTable("Activation", {
    id: integer().primaryKey().generatedAlwaysAsIdentity(),
    activationCode: integer().notNull(),
    createdAt: timestamp().defaultNow()
});
