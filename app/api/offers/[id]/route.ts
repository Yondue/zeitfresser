import { NextResponse } from "next/server";
import { readDb, writeDb } from "@/lib/db";
import type { OfferStatus } from "@/lib/types";

const STATUSES: OfferStatus[] = ["draft", "sent", "accepted", "rejected"];

async function findOffer(id: string) {
  const db = await readDb();
  const offer = db.offers.find((o) => o.id === id);
  return { db, offer };
}

export async function GET(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const { offer } = await findOffer(id);
  if (!offer) return NextResponse.json({ error: "Angebot nicht gefunden." }, { status: 404 });
  return NextResponse.json(offer);
}

export async function PATCH(req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const body = (await req.json().catch(() => null)) as Record<string, unknown> | null;
  const { db, offer } = await findOffer(id);
  if (!offer) return NextResponse.json({ error: "Angebot nicht gefunden." }, { status: 404 });
  if (!body) return NextResponse.json({ error: "Ungültige Anfrage." }, { status: 400 });

  if (typeof body.status === "string") {
    if (!STATUSES.includes(body.status as OfferStatus)) {
      return NextResponse.json({ error: "Ungültiger Status." }, { status: 400 });
    }
    offer.status = body.status as OfferStatus;
  }
  if (typeof body.title === "string" && body.title.trim()) offer.title = body.title.trim().slice(0, 200);
  if (typeof body.notes === "string") offer.notes = body.notes.trim().slice(0, 1000);

  await writeDb(db);
  return NextResponse.json(offer);
}

export async function DELETE(_req: Request, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const { db, offer } = await findOffer(id);
  if (!offer) return NextResponse.json({ error: "Angebot nicht gefunden." }, { status: 404 });
  db.offers = db.offers.filter((o) => o.id !== id);
  await writeDb(db);
  return NextResponse.json({ ok: true });
}
