import { promises as fs } from "node:fs";
import path from "node:path";
import type { SessionRecord, StoredResult } from "./schema";

type SessionFile = {
  sessions: SessionRecord[];
};

type ResultFile = {
  results: StoredResult[];
};

const sessionPath = path.join(process.cwd(), "data", "sessions.json");
const resultPath = path.join(process.cwd(), "data", "results-log.json");

const emptySessions: SessionFile = { sessions: [] };
const emptyResults: ResultFile = { results: [] };

async function readJson<T>(file: string, fallback: T): Promise<T> {
  try {
    const raw = await fs.readFile(file, "utf-8");
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

async function writeJson<T>(file: string, data: T): Promise<void> {
  await fs.writeFile(file, JSON.stringify(data, null, 2), "utf-8");
}

export async function readSessions(): Promise<SessionRecord[]> {
  const db = await readJson(sessionPath, emptySessions);
  return db.sessions;
}

export async function saveSession(record: SessionRecord): Promise<void> {
  const db = await readJson(sessionPath, emptySessions);
  const without = db.sessions.filter((item) => item.sessionId !== record.sessionId);
  db.sessions = [record, ...without];
  await writeJson(sessionPath, db);
}

export async function getSession(sessionId: string): Promise<SessionRecord | undefined> {
  const sessions = await readSessions();
  return sessions.find((s) => s.sessionId === sessionId);
}

export async function getAllResults(): Promise<StoredResult[]> {
  const db = await readJson(resultPath, emptyResults);
  return db.results;
}

export async function saveResult(result: StoredResult): Promise<void> {
  const db = await readJson(resultPath, emptyResults);
  db.results = [result, ...db.results.filter((item) => item.shareCode !== result.shareCode)];
  await writeJson(resultPath, db);
}

export async function getResultByCode(shareCode: string): Promise<StoredResult | undefined> {
  const results = await getAllResults();
  return results.find((result) => result.shareCode === shareCode);
}

export async function getResultByFingerprint(fingerprint: string): Promise<StoredResult | undefined> {
  const results = await getAllResults();
  return results.find((result) => result.response.fingerprint === fingerprint);
}

export async function deleteResultByCode(shareCode: string): Promise<boolean> {
  const db = await readJson(resultPath, emptyResults);
  const nextResults = db.results.filter((item) => item.shareCode !== shareCode);
  const changed = nextResults.length !== db.results.length;
  if (!changed) {
    return false;
  }

  db.results = nextResults;
  await writeJson(resultPath, db);
  return true;
}
