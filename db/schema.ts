import { integer, pgTable, text } from "drizzle-orm/pg-core";

export const raffleResult = pgTable("raffle_result", {
  id: integer().primaryKey(),
  number: integer().notNull(),
  name: text().notNull().default(""),
});
