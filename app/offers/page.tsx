import Link from "next/link";
import { readDb } from "@/lib/db";
import { offerTotals } from "@/lib/pricing";
import { dateDe, eur } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";

export const dynamic = "force-dynamic";

export default async function OffersPage() {
  const db = await readDb();
  const offers = [...db.offers].sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return (
    <>
      <div className="toolbar">
        <h1>Angebote</h1>
        <Link className="btn" href="/offers/new">
          + Neues Angebot
        </Link>
      </div>

      <div className="card">
        {offers.length === 0 ? (
          <p className="muted">Noch keine Angebote vorhanden.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nr.</th>
                <th>Titel</th>
                <th>Kunde</th>
                <th className="right">Netto</th>
                <th className="right">Brutto</th>
                <th>Status</th>
                <th>Datum</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {offers.map((o) => {
                const t = offerTotals(o);
                return (
                  <tr key={o.id}>
                    <td>
                      <Link href={`/offers/${o.id}`}>{o.number}</Link>
                    </td>
                    <td>{o.title}</td>
                    <td>{o.customerName}</td>
                    <td className="right">{eur(t.net)}</td>
                    <td className="right">{eur(t.gross)}</td>
                    <td>
                      <StatusBadge status={o.status} />
                    </td>
                    <td className="muted">{dateDe(o.createdAt)}</td>
                    <td>
                      <Link href={`/offers/${o.id}/print`}>PDF</Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
