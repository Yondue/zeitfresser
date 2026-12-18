import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import postgres from "postgres";
import type { CatalogItem, DbData, Settings } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");
const KV_KEY = "db";

export const DEFAULT_SETTINGS: Settings = {
  companyName: "Meine Firma",
  owner: "",
  address: "",
  email: "",
  phone: "",
  vatId: "",
  bankDetails: "",
  hourlyRate: 80,
  vatRate: 19,
};

const SEED_CATALOG: Omit<CatalogItem, "id" | "createdAt">[] = [
  { name: "Steckdose installieren", unit: "Stk.", pricePerUnit: 45, description: "Aufputz/Unterputz inkl. Material" },
  { name: "Schalter austauschen", unit: "Stk.", pricePerUnit: 35, description: "" },
  { name: "Elektriker-Stunde", unit: "Std.", pricePerUnit: 80, description: "Arbeitszeit inkl. Anfahrt" },
  { name: "Wartung Heizung", unit: "Stk.", pricePerUnit: 120, description: "Jahreswartung" },
];

function defaults(): DbData {
  const now = new Date().toISOString();
  return {
    customers: [],
    catalog: SEED_CATALOG.map((c) => ({ ...c, id: randomUUID(), createdAt: now })),
    offers: [],
    settings: { ...DEFAULT_SETTINGS },
  };
}

function merge(parsed: Partial<DbData>): DbData {
  return {
    customers: parsed.customers ?? [],
    catalog: parsed.catalog?.length ? parsed.catalog : defaults().catalog,
    offers: parsed.offers ?? [],
    settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
  };
}

let sql: ReturnType<typeof postgres> | null = null;

function getSql(): ReturnType<typeof postgres> | null {
  if (!process.env.DATABASE_URL) return null;
  if (!sql) {
    sql = postgres(process.env.DATABASE_URL, { prepare: false, max: 1 });
  }
  return sql;
}

async function ensureTable(client: ReturnType<typeof postgres>): Promise<void> {
  await client`CREATE TABLE IF NOT EXISTS kv (key text PRIMARY KEY, value text NOT NULL)`;
}

async function readDbFile(): Promise<DbData> {
  try {
    if (fs.existsSync(DB_FILE)) {
      return merge(JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as Partial<DbData>);
    }
  } catch {
    return defaults();
  }
  return defaults();
}

async function writeDbFile(data: DbData): Promise<void> {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmp, DB_FILE);
}

export async function readDb(): Promise<DbData> {
  const client = getSql();
  if (!client) return readDbFile();
  try {
    await ensureTable(client);
    const rows = await client`SELECT value FROM kv WHERE key = ${KV_KEY}`;
    if (rows.length === 0) return defaults();
    return merge(JSON.parse(rows[0].value as string) as Partial<DbData>);
  } catch {
    return defaults();
  }
}

export async function writeDb(data: DbData): Promise<void> {
  const client = getSql();
  if (!client) return writeDbFile(data);
  await ensureTable(client);
  await client`
    INSERT INTO kv (key, value) VALUES (${KV_KEY}, ${JSON.stringify(data)})
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value
  `;
}

export function nextOfferNumber(data: DbData): string {
  const year = new Date().getFullYear();
  const count = data.offers.filter((o) => o.number.includes(`-${year}`)).length;
  return `A-${year}-${String(count + 1).padStart(3, "0")}`;
}

export function newId(): string {
  return randomUUID();
}
