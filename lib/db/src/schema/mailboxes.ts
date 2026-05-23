import { pgTable, text, serial, timestamp, integer } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod/v4";

export const mailboxesTable = pgTable("mailboxes", {
  id: serial("id").primaryKey(),
  local: text("local").notNull(),
  domain: text("domain").notNull(),
  address: text("address").notNull().unique(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const insertMailboxSchema = createInsertSchema(mailboxesTable).omit({
  id: true,
  createdAt: true,
});
export type InsertMailbox = z.infer<typeof insertMailboxSchema>;
export type Mailbox = typeof mailboxesTable.$inferSelect;
