import type { ExtractedOffer, OfferItem, Settings } from "./types";
import { newId } from "./db";

function parseNum(s: string): number {
  return parseFloat(s.replace(",", "."));
}

function clean(s: string): string {
  return s.replace(/\s+/g, " ").trim().replace(/[.,;:]+$/, "");
}

export async function extractOffer(text: string, settings: Settings): Promise<ExtractedOffer> {
  const apiKey = process.env.MISTRAL_API_KEY;
  if (apiKey) {
    try {
      return await llmExtract(text, settings, apiKey);
    } catch {
      return ruleExtract(text, settings);
    }
  }
  return ruleExtract(text, settings);
}

export function ruleExtract(text: string, settings: Settings): ExtractedOffer {
  let work = text;
  const lines = text.split(/\n+/).map((l) => clean(l)).filter(Boolean);

  let title = lines[0] ?? "Neues Angebot";
  if (title.includes(":")) title = title.split(":").slice(1).join(":").trim();
  title = title.split(/[.!?]/)[0].trim() || lines[0] || "Neues Angebot";
  title = title.slice(0, 80);

  const kundeMatch = text.match(/(?:kunde|kundin)\s*[:\-]?\s*([^\n,;.]+)/i);
  const anredeMatch = text.match(
    /\bfür\s+(?:den\s+|die\s+)?(?:herrn?|frauen?|firma)\s+([A-ZÄÖÜ][\wäöüß.\-]*(?:\s+[A-ZÄÖÜ][\wäöüß.\-]*){0,3})/i
  );
  const customerName = kundeMatch ? clean(kundeMatch[1]) : anredeMatch ? clean(anredeMatch[1]) : "";

  const vatMatch = text.match(/(\d{1,2})\s*%\s*(?:mwst|mehrwertsteuer)/i);
  const vatRate = vatMatch ? Math.min(25, Math.max(0, parseNum(vatMatch[1]))) : settings.vatRate;

  const noteMatch = text.match(/(?:notiz|hinweis|wichtig|achtung|anmerkung)\s*:\s*([^.\n]+)/i);
  const notes = noteMatch ? clean(noteMatch[1]).slice(0, 500) : "";

  const items: OfferItem[] = [];

  const hourRe = /(\d+(?:[.,]\d+)?)\s*(?:stunden?|std\.?|h)\b/gi;
  let m: RegExpExecArray | null;
  while ((m = hourRe.exec(work)) !== null) {
    const qty = parseNum(m[1]);
    if (qty > 0 && qty <= 500) {
      items.push({
        id: newId(),
        description: "Arbeitszeit",
        quantity: qty,
        unit: "Std.",
        pricePerUnit: settings.hourlyRate,
      });
    }
  }
  work = work.replace(hourRe, " ");

  const itemRe = /(\d+(?:[.,]\d+)?)\s*[x×*]\s*([a-zäöüß\d][^\n,;]{2,60}?)(?:\s+(?:à|je|a|für|@\s*)\s*(\d+(?:[.,]\d+)?)\s*(?:€|eur(?:o)?)?)?(?=[.,;\n]|$|\sà\s|\sje\s)/gi;
  while ((m = itemRe.exec(work)) !== null) {
    const qty = parseNum(m[1]);
    const description = clean(m[2]);
    const price = m[3] !== undefined ? parseNum(m[3]) : 0;
    if (qty > 0 && qty <= 10000 && description.length >= 3 && !/^\d+$/.test(description)) {
      items.push({ id: newId(), description, quantity: qty, unit: "Stk.", pricePerUnit: price });
    }
  }
  work = work.replace(itemRe, " ");

  const priceLineRe = /^([a-zäöüß][^\n,;:]{2,60}?)\s+(?:à|je|a|\+)\s*(\d+(?:[.,]\d+)?)\s*(?:€|eur(?:o)?)?\s*$/gim;
  while ((m = priceLineRe.exec(work)) !== null) {
    const description = clean(m[1]);
    const price = parseNum(m[2]);
    if (description.length >= 3 && !/^\d+$/.test(description)) {
      items.push({ id: newId(), description, quantity: 1, unit: "Stk.", pricePerUnit: price });
    }
  }

  const seen = new Set<string>();
  const unique = items.filter((i) => {
    const key = `${i.description.toLowerCase()}|${i.quantity}|${i.pricePerUnit}`;
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  return {
    title,
    customerName,
    customerAddress: "",
    items: unique.slice(0, 50),
    vatRate,
    notes,
    usedLlm: false,
  };
}

async function llmExtract(text: string, settings: Settings, apiKey: string): Promise<ExtractedOffer> {
  const system =
    "Du extrahierst aus Freitext eines Handwerkers strukturierte Angebote. " +
    "Antworte AUSSCHLIESSLICH mit gültigem JSON, ohne Markdown oder Erklärungen. " +
    'Schema: {"title":string,"customerName":string,"items":[{"description":string,"quantity":number,"unit":string,"pricePerUnit":number}],"vatRate":number,"notes":string}. ' +
    `Wenn keine Preise genannt werden, setze pricePerUnit auf 0. Arbeitszeit bekommt die Einheit "Std." und den Stundensatz ${settings.hourlyRate}. ` +
    "vatRate ist die Mehrwertsteuer in Prozent (Standard " + settings.vatRate + "). Unbekannte Werte sind leere Strings bzw. 0.";

  const res = await fetch("https://api.mistral.ai/v1/chat/completions", {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${apiKey}` },
    body: JSON.stringify({
      model: "mistral-small-latest",
      temperature: 0,
      messages: [
        { role: "system", content: system },
        { role: "user", content: text },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Mistral API ${res.status}`);
  const data = (await res.json()) as { choices?: { message?: { content?: string } }[] };
  const content = data.choices?.[0]?.message?.content ?? "";
  const jsonText = content.replace(/```(?:json)?/g, "").trim();
  const raw = JSON.parse(jsonText) as Record<string, unknown>;
  return sanitizeLlm(raw, settings);
}

function sanitizeLlm(raw: Record<string, unknown>, settings: Settings): ExtractedOffer {
  const str = (v: unknown): string => (typeof v === "string" ? v.trim().slice(0, 300) : "");
  const num = (v: unknown, fallback = 0): number => {
    const n = typeof v === "number" ? v : parseFloat(String(v).replace(",", "."));
    return Number.isFinite(n) ? n : fallback;
  };
  const rawItems = Array.isArray(raw.items) ? raw.items : [];
  const items: OfferItem[] = rawItems
    .slice(0, 50)
    .map((it) => {
      const o = (it ?? {}) as Record<string, unknown>;
      const description = str(o.description);
      return {
        id: newId(),
        description,
        quantity: Math.max(0, num(o.quantity, 1)),
        unit: str(o.unit) || "Stk.",
        pricePerUnit: Math.max(0, num(o.pricePerUnit)),
      };
    })
    .filter((it) => it.description.length >= 2);

  if (items.length === 0) throw new Error("LLM lieferte keine Positionen");

  const vatRate = Math.min(25, Math.max(0, num(raw.vatRate, settings.vatRate)));
  return {
    title: str(raw.title) || "Neues Angebot",
    customerName: str(raw.customerName),
    customerAddress: "",
    items,
    vatRate,
    notes: str(raw.notes),
    usedLlm: true,
  };
}
