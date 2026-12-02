import { db, isDatabaseConfigured } from "@/lib/db";
import { getFirestoreDb } from "@/lib/firebase-admin";
import { average } from "@/lib/metrics";
import type { CharacterInput } from "@/lib/validation";

const CHARACTERS_COLLECTION = "characters";
const HUNT_SESSIONS_COLLECTION = "huntSessions";

export class CharacterStoreError extends Error {
  code: "duplicate_name" | "not_found" | "has_sessions" | "unavailable";
  constructor(code: CharacterStoreError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

export interface CharacterRecordData {
  id: string;
  name: string;
  vocation: string;
  level: number;
  melee: number;
  distance: number;
  magicLevel: number;
  shielding: number;
  promoted: boolean;
  accountType: string;
  world: string | null;
  sessionCount: number;
  avgXpPerHour: number;
  totalHours: number;
  lastSessionAt: string | null;
}

export interface BasicCharacter {
  id: string;
  name: string;
  vocation: string;
  level: number;
  accountType: string;
}

function toBasicCharacter(id: string, data: Record<string, unknown>): BasicCharacter {
  return {
    id,
    name: String(data.name ?? ""),
    vocation: String(data.vocation ?? "KNIGHT"),
    level: Number(data.level ?? 0),
    accountType: String(data.accountType ?? "PREMIUM"),
  };
}

export async function getCharactersWithStats(userId: string): Promise<CharacterRecordData[]> {
  if (isDatabaseConfigured) {
    const records = await db.character.findMany({
      where: { userId },
      orderBy: { level: "desc" },
      include: { huntSessions: { select: { xpPerHour: true, durationMinutes: true, startedAt: true }, orderBy: { startedAt: "desc" } } },
    });
    return records.map((character) => ({
      id: character.id,
      name: character.name,
      vocation: character.vocation,
      level: character.level,
      melee: character.melee,
      distance: character.distance,
      magicLevel: character.magicLevel,
      shielding: character.shielding,
      promoted: character.promoted,
      accountType: character.accountType,
      world: character.world,
      sessionCount: character.huntSessions.length,
      avgXpPerHour: average(character.huntSessions.map((session) => session.xpPerHour)),
      totalHours: character.huntSessions.reduce((total, session) => total + session.durationMinutes, 0) / 60,
      lastSessionAt: character.huntSessions[0]?.startedAt.toISOString() ?? null,
    }));
  }

  const firestore = await getFirestoreDb();
  if (!firestore) return [];
  const [characterDocs, sessionDocs] = await Promise.all([
    firestore.collection(CHARACTERS_COLLECTION).where("ownerId", "==", userId).get(),
    firestore.collection(HUNT_SESSIONS_COLLECTION).where("ownerId", "==", userId).get(),
  ]);

  const statsByCharacter = new Map<string, Array<{ xpPerHour: number; durationMinutes: number; startedAt: string }>>();
  for (const doc of sessionDocs.docs) {
    const data = doc.data() as Record<string, unknown>;
    const raw = data?.view;
    if (typeof raw !== "string") continue;
    try {
      const parsed = JSON.parse(raw) as { characterName?: string; xpPerHour?: number; durationMinutes?: number; startedAt?: string };
      if (!parsed.characterName) continue;
      const list = statsByCharacter.get(parsed.characterName) ?? [];
      list.push({
        xpPerHour: Number(parsed.xpPerHour ?? 0),
        durationMinutes: Number(parsed.durationMinutes ?? 0),
        startedAt: String(parsed.startedAt ?? ""),
      });
      statsByCharacter.set(parsed.characterName, list);
    } catch {
      // ignora payloads inválidos
    }
  }

  const characters: CharacterRecordData[] = [];
  for (const doc of characterDocs.docs) {
    const data = doc.data();
    const characterName = String(data.name ?? "");
    const sessions = statsByCharacter.get(characterName) ?? [];
    const lastSessionAt = sessions.reduce((latest, session) => (session.startedAt > latest ? session.startedAt : latest), "");
    characters.push({
      id: String(doc.id),
      name: characterName,
      vocation: String(data.vocation ?? "KNIGHT"),
      level: Number(data.level ?? 0),
      melee: Number(data.melee ?? 0),
      distance: Number(data.distance ?? 0),
      magicLevel: Number(data.magicLevel ?? 0),
      shielding: Number(data.shielding ?? 0),
      promoted: Boolean(data.promoted),
      accountType: String(data.accountType ?? "PREMIUM"),
      world: (data.world as string | null) ?? null,
      sessionCount: sessions.length,
      avgXpPerHour: average(sessions.map((session) => session.xpPerHour)),
      totalHours: sessions.reduce((total, session) => total + session.durationMinutes, 0) / 60,
      lastSessionAt: lastSessionAt || null,
    });
  }
  return characters.sort((a, b) => b.level - a.level);
}

export async function getCharactersBasic(userId: string): Promise<BasicCharacter[]> {
  if (isDatabaseConfigured) {
    const characters = await db.character.findMany({
      where: { userId },
      orderBy: { level: "desc" },
      select: { id: true, name: true, vocation: true, level: true, accountType: true },
    });
    return characters.map((character) => ({
      id: character.id,
      name: character.name,
      vocation: character.vocation,
      level: character.level,
      accountType: character.accountType,
    }));
  }
  const firestore = await getFirestoreDb();
  if (!firestore) return [];
  const snapshot = await firestore.collection(CHARACTERS_COLLECTION).where("ownerId", "==", userId).get();
  const characters = snapshot.docs
    .map((doc) => toBasicCharacter(doc.id, doc.data() as Record<string, unknown>))
    .filter((character) => Boolean(character.id));
  return characters.sort((a, b) => b.level - a.level);
}

export async function createCharacter(userId: string, data: CharacterInput): Promise<{ id: string; name: string }> {
  if (isDatabaseConfigured) {
    const existing = await db.character.findFirst({ where: { userId, name: data.name }, select: { id: true } });
    if (existing) throw new CharacterStoreError("duplicate_name", "Você já tem um personagem com esse nome.");
    const character = await db.character.create({
      data: {
        userId,
        name: data.name,
        vocation: data.vocation,
        level: data.level,
        melee: data.melee,
        distance: data.distance,
        magicLevel: data.magicLevel,
        shielding: data.shielding,
        promoted: data.promoted,
        accountType: data.accountType,
        world: data.world.trim(),
      },
      select: { id: true, name: true },
    });
    return { id: character.id, name: character.name };
  }

  const firestore = await getFirestoreDb();
  if (!firestore) throw new CharacterStoreError("unavailable", "Persistência indisponível.");
  const snapshot = await firestore.collection(CHARACTERS_COLLECTION).where("ownerId", "==", userId).get();
  const duplicate = snapshot.docs.find(
    (doc) => String(doc.data().name ?? "") === data.name,
  );
  if (duplicate) throw new CharacterStoreError("duplicate_name", "Você já tem um personagem com esse nome.");
  const ref = await firestore.collection(CHARACTERS_COLLECTION).add({
    ownerId: userId,
    name: data.name,
    vocation: data.vocation,
    level: data.level,
    melee: data.melee,
    distance: data.distance,
    magicLevel: data.magicLevel,
    shielding: data.shielding,
    promoted: data.promoted,
    accountType: data.accountType,
    world: data.world.trim() || null,
    createdAt: new Date(),
    updatedAt: new Date(),
  });
  return { id: ref.id, name: data.name };
}

export async function updateCharacter(userId: string, id: string, data: CharacterInput): Promise<void> {
  if (isDatabaseConfigured) {
    const existing = await db.character.findFirst({ where: { id, userId }, select: { id: true } });
    if (!existing) throw new CharacterStoreError("not_found", "Personagem não encontrado.");
    const duplicate = await db.character.findFirst({
      where: { userId, name: data.name, id: { not: id } },
      select: { id: true },
    });
    if (duplicate) throw new CharacterStoreError("duplicate_name", "Já existe outro personagem com esse nome.");
    await db.character.update({
      where: { id },
      data: {
        name: data.name,
        vocation: data.vocation,
        level: data.level,
        melee: data.melee,
        distance: data.distance,
        magicLevel: data.magicLevel,
        shielding: data.shielding,
        promoted: data.promoted,
        accountType: data.accountType,
        world: data.world.trim(),
      },
    });
    return;
  }

  const firestore = await getFirestoreDb();
  if (!firestore) throw new CharacterStoreError("unavailable", "Persistência indisponível.");
  const snapshot = await firestore.collection(CHARACTERS_COLLECTION).where("ownerId", "==", userId).get();
  const doc = snapshot.docs.find((candidate) => candidate.id === id);
  if (!doc) throw new CharacterStoreError("not_found", "Personagem não encontrado.");
  const duplicate = snapshot.docs.find(
    (candidate) => candidate.id !== id && String(candidate.data().name ?? "") === data.name,
  );
  if (duplicate) throw new CharacterStoreError("duplicate_name", "Já existe outro personagem com esse nome.");
  await doc.ref.update({
    name: data.name,
    vocation: data.vocation,
    level: data.level,
    melee: data.melee,
    distance: data.distance,
    magicLevel: data.magicLevel,
    shielding: data.shielding,
    promoted: data.promoted,
    accountType: data.accountType,
    world: data.world.trim() || null,
    updatedAt: new Date(),
  });
}

export async function deleteCharacter(userId: string, id: string): Promise<void> {
  if (isDatabaseConfigured) {
    const existing = await db.character.findFirst({
      where: { id, userId },
      include: { _count: { select: { huntSessions: true } } },
    });
    if (!existing) throw new CharacterStoreError("not_found", "Personagem não encontrado.");
    if (existing._count.huntSessions > 0) throw new CharacterStoreError("has_sessions", "Este personagem tem sessões registradas. Apague as sessões antes de removê-lo.");
    await db.character.delete({ where: { id } });
    return;
  }

  const firestore = await getFirestoreDb();
  if (!firestore) throw new CharacterStoreError("unavailable", "Persistência indisponível.");
  const snapshot = await firestore.collection(CHARACTERS_COLLECTION).where("ownerId", "==", userId).get();
  const doc = snapshot.docs.find((candidate) => candidate.id === id);
  if (!doc) throw new CharacterStoreError("not_found", "Personagem não encontrado.");
  const sessionsSnapshot = await firestore.collection(HUNT_SESSIONS_COLLECTION).where("ownerId", "==", userId).get();
  const characterName = String(doc.data().name ?? "");
  let sessionCount = 0;
  for (const sessionDoc of sessionsSnapshot.docs) {
    const data = sessionDoc.data() as Record<string, unknown>;
    const raw = data?.view;
    if (typeof raw !== "string") continue;
    try {
      const parsed = JSON.parse(raw) as { characterName?: string };
      if (parsed.characterName === characterName) sessionCount += 1;
    } catch {
      // ignora payloads inválidos
    }
  }
  if (sessionCount > 0) throw new CharacterStoreError("has_sessions", "Este personagem tem sessões registradas. Apague as sessões antes de removê-lo.");
  await doc.ref.delete();
}

export async function getCharacterById(userId: string, id: string) {
  if (isDatabaseConfigured) {
    return db.character.findFirst({ where: { id, userId } });
  }
  const firestore = await getFirestoreDb();
  if (!firestore) return null;
  const snapshot = await firestore.collection(CHARACTERS_COLLECTION).where("ownerId", "==", userId).get();
  const doc = snapshot.docs.find((candidate) => candidate.id === id);
  if (!doc) return null;
  const data = doc.data() as Record<string, unknown>;
  return {
    id: doc.id,
    userId,
    name: String(data.name ?? ""),
    vocation: String(data.vocation ?? "KNIGHT"),
    level: Number(data.level ?? 0),
    melee: Number(data.melee ?? 0),
    distance: Number(data.distance ?? 0),
    magicLevel: Number(data.magicLevel ?? 0),
    shielding: Number(data.shielding ?? 0),
    promoted: Boolean(data.promoted),
    accountType: String(data.accountType ?? "PREMIUM"),
    world: (data.world as string | null) ?? null,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}
