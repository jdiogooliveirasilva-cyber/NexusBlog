import { db } from "@workspace/db";
import { settingsTable } from "@workspace/db";
import { eq } from "drizzle-orm";

export async function getSettings() {
  let [settings] = await db.select().from(settingsTable).limit(1);

  if (!settings) {
    [settings] = await db.insert(settingsTable).values({}).returning();
  }

  return {
    ...settings,
    updatedAt: settings.updatedAt?.toISOString() || null,
  };
}

export async function updateSettings(data: Partial<typeof settingsTable.$inferInsert>) {
  let [settings] = await db.select().from(settingsTable).limit(1);

  if (!settings) {
    [settings] = await db.insert(settingsTable).values({ ...data }).returning();
  } else {
    [settings] = await db
      .update(settingsTable)
      .set({ ...data, updatedAt: new Date() })
      .where(eq(settingsTable.id, settings.id))
      .returning();
  }

  return {
    ...settings,
    updatedAt: settings.updatedAt?.toISOString() || null,
  };
}
