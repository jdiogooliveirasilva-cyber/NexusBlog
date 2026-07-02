import { pgTable, serial, integer, text, timestamp } from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const logsTable = pgTable("logs", {
  id: serial("id").primaryKey(),
  action: text("action").notNull(),
  details: text("details"),
  userId: integer("user_id").references(() => usersTable.id, {
    onDelete: "set null",
  }),
  targetUserId: integer("target_user_id").references(() => usersTable.id, {
    onDelete: "set null",
  }),
  ipAddress: text("ip_address"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export type Log = typeof logsTable.$inferSelect;
