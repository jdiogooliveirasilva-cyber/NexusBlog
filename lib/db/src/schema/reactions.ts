import {
  pgTable,
  serial,
  integer,
  varchar,
  timestamp,
  unique,
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const reactionsTable = pgTable(
  "reactions",
  {
    id: serial("id").primaryKey(),
    emoji: varchar("emoji", { length: 10 }).notNull(),
    userId: integer("user_id")
      .notNull()
      .references(() => usersTable.id, { onDelete: "cascade" }),
    postId: integer("post_id"),
    commentId: integer("comment_id"),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [
    unique("unique_user_post_reaction").on(t.userId, t.postId),
    unique("unique_user_comment_reaction").on(t.userId, t.commentId),
  ],
);

export type Reaction = typeof reactionsTable.$inferSelect;
