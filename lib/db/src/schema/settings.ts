import {
  pgTable,
  serial,
  text,
  boolean,
  integer,
  json,
  timestamp,
} from "drizzle-orm/pg-core";

export const settingsTable = pgTable("settings", {
  id: serial("id").primaryKey(),
  siteName: text("site_name").notNull().default("CommunityHub"),
  siteDescription: text("site_description"),
  logoUrl: text("logo_url"),
  bannerUrl: text("banner_url"),
  primaryColor: text("primary_color").notNull().default("#6366f1"),
  accentColor: text("accent_color").notNull().default("#f43f5e"),
  backgroundColor: text("background_color").notNull().default("#0f0f13"),
  textColor: text("text_color").notNull().default("#e4e4e7"),
  fontFamily: text("font_family").notNull().default("Inter"),
  darkMode: boolean("dark_mode").notNull().default(true),
  decorations: json("decorations").notNull().default([]),
  customCss: text("custom_css"),
  allowRegistration: boolean("allow_registration").notNull().default(true),
  maxUploadSize: integer("max_upload_size").notNull().default(10485760),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
});

export type Settings = typeof settingsTable.$inferSelect;
