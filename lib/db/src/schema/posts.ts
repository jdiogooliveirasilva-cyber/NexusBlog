import {
  pgTable,
  serial,
  integer,
  text,
  timestamp,
  boolean,
  json,
} from "drizzle-orm/pg-core";
import { usersTable } from "./users";

export const postsTable = pgTable("posts", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  content: text("content"),
  imageUrls: json("image_urls").$type<string[]>().notNull().default([]),
  videoUrl: text("video_url"),
  linkUrl: text("link_url"),
  isPinned: boolean("is_pinned").notNull().default(false),
  isHighlighted: boolean("is_highlighted").notNull().default(false),
  authorId: integer("author_id")
    .notNull()
    .references(() => usersTable.id, { onDelete: "cascade" }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Post = typeof postsTable.$inferSelect;
