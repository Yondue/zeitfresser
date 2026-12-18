import fs from "node:fs";
import path from "node:path";
import { randomUUID } from "node:crypto";
import type { CatalogItem, Customer, DbData, Offer, Settings } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");
const DB_FILE = path.join(DATA_DIR, "db.json");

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

export function readDb(): DbData {
  let data = defaults();
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, "utf8")) as Partial<DbData>;
      data = {
        customers: parsed.customers ?? [],
        catalog: parsed.catalog?.length ? parsed.catalog : data.catalog,
        offers: parsed.offers ?? [],
        settings: { ...DEFAULT_SETTINGS, ...(parsed.settings ?? {}) },
      };
    }
  } catch {
    data = defaults();
  }
  return data;
}

export function writeDb(data: DbData): void {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmp = DB_FILE + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data, null, 2), "utf8");
  fs.renameSync(tmp, DB_FILE);
}

export function nextOfferNumber(data: DbData): string {
  const year = new Date().getFullYear();
  const count = data.offers.filter((o) => o.number.includes(`-${year}`)).length;
  return `A-${year}-${String(count + 1).padStart(3, "0")}`;
}

export function newId(): string {
  return randomUUID();
}
