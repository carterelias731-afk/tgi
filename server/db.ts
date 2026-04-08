import { eq, desc } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { InsertUser, users, generations, InsertGeneration, Generation, edits, InsertEdit, Edit } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

export async function saveGeneration(data: InsertGeneration): Promise<Generation | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot save generation: database not available");
    return null;
  }

  try {
    const result = await db.insert(generations).values(data);
    const id = result[0].insertId;
    const saved = await db.select().from(generations).where(eq(generations.id, id)).limit(1);
    return saved.length > 0 ? saved[0] : null;
  } catch (error) {
    console.error("[Database] Failed to save generation:", error);
    throw error;
  }
}

export async function getUserGenerations(userId: number): Promise<Generation[]> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get generations: database not available");
    return [];
  }

  try {
    const results = await db
      .select()
      .from(generations)
      .where(eq(generations.userId, userId))
      .orderBy(desc(generations.createdAt));
    return results;
  } catch (error) {
    console.error("[Database] Failed to get user generations:", error);
    throw error;
  }
}

export async function getGenerationById(id: number, userId: number): Promise<Generation | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get generation: database not available");
    return null;
  }

  try {
    const result = await db
      .select()
      .from(generations)
      .where(eq(generations.id, id))
      .limit(1);
    
    if (result.length === 0) return null;
    if (result[0].userId !== userId) return null; // Ensure user owns this generation
    return result[0];
  } catch (error) {
    console.error("[Database] Failed to get generation:", error);
    throw error;
  }
}

export async function deleteGeneration(id: number, userId: number): Promise<boolean> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot delete generation: database not available");
    return false;
  }

  try {
    // Verify ownership before deleting
    const gen = await getGenerationById(id, userId);
    if (!gen) return false;
    
    await db.delete(generations).where(eq(generations.id, id));
    return true;
  } catch (error) {
    console.error("[Database] Failed to delete generation:", error);
    throw error;
  }
}

export async function saveEdit(data: InsertEdit): Promise<Edit | null> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot save edit: database not available");
    return null;
  }

  try {
    const result = await db.insert(edits).values(data);
    const id = result[0].insertId;
    const saved = await db.select().from(edits).where(eq(edits.id, id)).limit(1);
    return saved.length > 0 ? saved[0] : null;
  } catch (error) {
    console.error("[Database] Failed to save edit:", error);
    throw error;
  }
}

export async function getEditsByGenerationId(generationId: number, userId: number): Promise<Edit[]> {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get edits: database not available");
    return [];
  }

  try {
    // First verify the generation belongs to the user
    const gen = await getGenerationById(generationId, userId);
    if (!gen) return [];

    const results = await db
      .select()
      .from(edits)
      .where(eq(edits.generationId, generationId))
      .orderBy(desc(edits.createdAt));
    return results;
  } catch (error) {
    console.error("[Database] Failed to get edits:", error);
    throw error;
  }
}
