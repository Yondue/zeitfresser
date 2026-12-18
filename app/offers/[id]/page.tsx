import Link from "next/link";
import { notFound } from "next/navigation";
import { readDb } from "@/lib/db";
import { itemNet, offerTotals } from "@/lib/pricing";
import { dateDe, eur, num } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";
import StatusSelect from "@/components/StatusSelect";

export const dynamic = "force-dynamic";

export default async function OfferDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await readDb();
  const offer = db.offers.find((o) => o.id === id);
  if (!offer) notFound();

  const t = offerTotals(offer);

  return (
    <>
      <div className="toolbar">
        <h1>
          {offer.number} – {offer.title}
        </h1>
        <div className="actions">
          <StatusSelect id={offer.id} status={offer.status} />
          <Link className="btn" href={`/offers/${offer.id}/print`}>
            📄 Druckansicht / PDF
          </Link>
        </div>
      </div>

      <div className="card">
        <p>
          <strong>Kunde:</strong> {offer.customerName}
          {offer.customerAddress ? <span className="muted"> · {offer.customerAddress}</span> : null}
        </p>
        <p className="muted">
          Erstellt am {dateDe(offer.createdAt)} · <StatusBadge status={offer.status} />
        </p>

        <table>
          <thead>
            <tr>
              <th>Beschreibung</th>
              <th className="right">Menge</th>
              <th>Einheit</th>
              <th className="right">Einzelpreis</th>
              <th className="right">Summe</th>
            </tr>
          </thead>
          <tbody>
            {offer.items.map((it) => (
              <tr key={it.id}>
                <td>{it.description}</td>
                <td className="right">{num(it.quantity)}</td>
                <td>{it.unit}</td>
                <td className="right">{eur(it.pricePerUnit)}</td>
                <td className="right">{eur(itemNet(it))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="totals">
          <div>
            <span>Netto</span>
            <span>{eur(t.net)}</span>
          </div>
          <div>
            <span>MwSt {num(offer.vatRate)}%</span>
            <span>{eur(t.vat)}</span>
          </div>
          <div className="grand">
            <span>Brutto</span>
            <span>{eur(t.gross)}</span>
          </div>
        </div>

        {offer.notes ? <p className="muted" style={{ marginTop: 16 }}>Notiz: {offer.notes}</p> : null}
      </div>

      <p>
        <Link href="/offers">← Alle Angebote</Link>
      </p>
    </>
  );
}
