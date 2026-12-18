import { NextResponse } from "next/server";
import { newId, readDb, writeDb } from "@/lib/db";

export async function GET() {
  const db = await readDb();
  const customers = [...db.customers].sort((a, b) => a.name.localeCompare(b.name, "de"));
  return NextResponse.json(customers);
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const name = typeof body?.name === "string" ? body.name.trim() : "";
  if (!name) return NextResponse.json({ error: "Name fehlt." }, { status: 400 });

  const db = await readDb();
  const customer = {
    id: newId(),
    name: name.slice(0, 200),
    email: typeof body?.email === "string" ? body.email.trim().slice(0, 200) : "",
    phone: typeof body?.phone === "string" ? body.phone.trim().slice(0, 100) : "",
    address: typeof body?.address === "string" ? body.address.trim().slice(0, 500) : "",
    createdAt: new Date().toISOString(),
  };
  db.customers.push(customer);
  await writeDb(db);
  return NextResponse.json(customer, { status: 201 });
}

export async function DELETE(req: Request) {
  const id = new URL(req.url).searchParams.get("id");
  if (!id) return NextResponse.json({ error: "id fehlt." }, { status: 400 });
  const db = await readDb();
  db.customers = db.customers.filter((c) => c.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
