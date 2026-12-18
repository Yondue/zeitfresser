import type { Offer, OfferItem } from "./types";

export function itemNet(item: OfferItem): number {
  return round2(item.quantity * item.pricePerUnit);
}

export function offerTotals(offer: Pick<Offer, "items" | "vatRate">): {
  net: number;
  vat: number;
  gross: number;
} {
  const net = round2(offer.items.reduce((sum, item) => sum + itemNet(item), 0));
  const vat = round2((net * offer.vatRate) / 100);
  return { net, vat, gross: round2(net + vat) };
}

export function round2(n: number): number {
  return Math.round(n * 100) / 100;
}
