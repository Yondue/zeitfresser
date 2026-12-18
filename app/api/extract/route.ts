import { NextResponse } from "next/server";
import { readDb } from "@/lib/db";
import { extractOffer } from "@/lib/extract";

export async function POST(req: Request) {
  const body = (await req.json().catch(() => null)) as { text?: unknown } | null;
  const text = typeof body?.text === "string" ? body.text.trim() : "";
  if (!text) {
    return NextResponse.json({ error: "Bitte Text eingeben." }, { status: 400 });
  }
  const { settings } = await readDb();
  const result = await extractOffer(text.slice(0, 5000), settings);
  return NextResponse.json(result);
}
