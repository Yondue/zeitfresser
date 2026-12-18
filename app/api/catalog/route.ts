import { NextResponse } from "next/server";
import { newId, readDb, writeDb } from "@/lib/db";

export async function GET() {
  const db = await readDb();
  const catalog = [...db.catalog].sort((a, b) => a.name.localeCompare(b.name, "de"));
  return NextResponse.json(catalog);
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) return NextResponse.json({ error: "Name fehlt." }, { status: 400 });

  const db = await readDb();
  const item = {
    id: newId(),
    name: name.slice(0, 200),
    unit: typeof body?.unit === "string" && body.unit.trim() ? body.unit.trim().slice(0, 20) : "Stk.",
    pricePerUnit: Math.max(0, Number(body?.pricePerUnit) || 0),
    description: typeof body?.description === "string" ? body.description.trim().slice(0, 500) : "",
    createdAt: new Date().toISOString(),
  };
  db.catalog.push(item);
  await writeDb(db);
  return NextResponse.json(item, { status: 201 });
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id fehlt." }, { status: 400 });
  const db = await readDb();
  db.catalog = db.catalog.filter((c) => c.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
