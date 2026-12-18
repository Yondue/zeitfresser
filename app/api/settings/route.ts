import { NextResponse } from "next/server";
import { DEFAULT_SETTINGS, readDb, writeDb } from "@/lib/db";
import type { Settings } from "@/lib/types";

export async function GET() {
  const db = await readDb();
  return NextResponse.json(db.settings);
}

export async function PUT(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });

  const db = await readDb();
  const str = (v: unknown, max: number): string => (typeof v === "string" ? v.trim().slice(0, max) : "");
  const next: Settings = {
    companyName: str(body.companyName, 200) || db.settings.companyName,
    owner: str(body.owner, 200),
    address: str(body.address, 500),
    email: str(body.email, 200),
    phone: str(body.phone, 100),
    vatId: str(body.vatId, 50),
    bankDetails: str(body.bankDetails, 300),
    hourlyRate: Math.max(0, Number(body.hourlyRate) || 0) || db.settings.hourlyRate,
    vatRate: Math.min(25, Math.max(0, Number(body.vatRate) || 0)),
  };
  db.settings = { ...DEFAULT_SETTINGS, ...next };
  await writeDb(db);
  return NextResponse.json(db.settings);
}
