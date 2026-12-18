import { NextResponse } from "next/server";
import { newId, nextOfferNumber, readDb, writeDb } from "@/lib/db";
import type { Offer, OfferItem } from "@/lib/types";

export async function GET() {
  const db = await readDb();
  const offers = [...db.offers].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  return NextResponse.json(offers);
}

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });

  const title = typeof body.title === "string" ? body.title.trim() : "";
  const customerName = typeof body.customerName === "string" ? body.customerName.trim() : "";
  const rawItems = Array.isArray(body.items) ? body.items : [];

  const items: OfferItem[] = rawItems
    .slice(0, 100)
    .map((it) => {
      const o = (it ?? {}) as Record<string, unknown>;
      return {
        id: typeof o.id === "string" ? o.id : newId(),
        description: typeof o.description === "string" ? o.description.trim().slice(0, 300) : "",
        quantity: Math.max(0, Number(o.quantity) || 0),
        unit: typeof o.unit === "string" && o.unit.trim() ? o.unit.trim().slice(0, 20) : "Stk.",
        pricePerUnit: Math.max(0, Number(o.pricePerUnit) || 0),
      };
    })
    .filter((it) => it.description.length > 0 && it.quantity > 0);

  if (!title) return NextResponse.json({ error: "Titel fehlt." }, { status: 400 });
  if (!customerName) return NextResponse.json({ error: "Kundenname fehlt." }, { status: 400 });
  if (items.length === 0) return NextResponse.json({ error: "Mindestens eine Position erforderlich." }, { status: 400 });

  const db = await readDb();
  const vatRate = Math.min(25, Math.max(0, Number(body.vatRate) || 0)) || db.settings.vatRate;
  const offer: Offer = {
    id: newId(),
    number: nextOfferNumber(db),
    title,
    customerName,
    customerAddress: typeof body.customerAddress === "string" ? body.customerAddress.trim().slice(0, 500) : "",
    items,
    vatRate,
    notes: typeof body.notes === "string" ? body.notes.trim().slice(0, 1000) : "",
    status: "draft",
    createdAt: new Date().toISOString(),
  };
  db.offers.push(offer);
  await writeDb(db);
  return NextResponse.json(offer, { status: 201 });
}
