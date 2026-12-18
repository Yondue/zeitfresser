import Link from "next/link";
import { readDb } from "@/lib/db";
import { offerTotals } from "@/lib/pricing";
import { dateDe, eur } from "@/lib/format";
import StatusBadge from "@/components/StatusBadge";

export const dynamic = "force-dynamic";

export default async function Dashboard() {
  const db = await readDb();
  const totals = db.offers.map((o) => offerTotals(o));
  const acceptedSum = db.offers
    .map((o, i) => (o.status === "accepted" ? totals[i].gross : 0))
    .reduce((a, b) => a + b, 0);
  const openCount = db.offers.filter((o) => o.status === "sent" || o.status === "draft").length;
  const recent = [...db.offers].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);

  return (
    <>
      <h1>Dashboard</h1>

      <div className="stats">
        <div className="stat">
          <div className="stat-value">{db.offers.length}</div>
          <div className="stat-label">Angebote gesamt</div>
        </div>
        <div className="stat">
          <div className="stat-value">{openCount}</div>
          <div className="stat-label">Offen (Entwurf/versendet)</div>
        </div>
        <div className="stat">
          <div className="stat-value">{eur(acceptedSum)}</div>
          <div className="stat-label">Angenommenes Volumen</div>
        </div>
        <div className="stat">
          <div className="stat-value">{db.customers.length}</div>
          <div className="stat-label">Kunden</div>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <h2>Neueste Angebote</h2>
          <Link className="btn" href="/offers/new">
            + Neues Angebot
          </Link>
        </div>
        {recent.length === 0 ? (
          <p className="muted">
            Noch keine Angebote.{" "}
            <Link href="/offers/new">Erstelle dein erstes</Link> – einfach reinsprechen oder tippen, was zu tun ist.
          </p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Nr.</th>
                <th>Titel</th>
                <th>Kunde</th>
                <th className="right">Brutto</th>
                <th>Status</th>
                <th>Datum</th>
              </tr>
            </thead>
            <tbody>
              {recent.map((o) => (
                <tr key={o.id}>
                  <td>
                    <Link href={`/offers/${o.id}`}>{o.number}</Link>
                  </td>
                  <td>{o.title}</td>
                  <td>{o.customerName}</td>
                  <td className="right">{eur(offerTotals(o).gross)}</td>
                  <td>
                    <StatusBadge status={o.status} />
                  </td>
                  <td className="muted">{dateDe(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
