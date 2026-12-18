import { notFound } from "next/navigation";
import { readDb } from "@/lib/db";
import { itemNet, offerTotals } from "@/lib/pricing";
import { dateDe, eur, num } from "@/lib/format";
import PrintButton from "@/components/PrintButton";
import { STATUS_LABELS } from "@/components/StatusBadge";

export const dynamic = "force-dynamic";

export default async function OfferPrintPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const db = await readDb();
  const offer = db.offers.find((o) => o.id === id);
  if (!offer) notFound();
  const s = db.settings;
  const t = offerTotals(offer);
  const validUntil = new Date(new Date(offer.createdAt).getTime() + 30 * 24 * 3600 * 1000);

  return (
    <>
      <div className="no-print" style={{ marginBottom: 20 }}>
        <PrintButton />
      </div>

      <div className="card">
        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 24 }}>
          <div>
            <h2 style={{ marginBottom: 4 }}>{s.companyName}</h2>
            <p className="muted" style={{ whiteSpace: "pre-line", margin: 0 }}>
              {[s.owner, s.address, s.phone, s.email].filter(Boolean).join("\n")}
            </p>
          </div>
          <div style={{ textAlign: "right" }}>
            <h1 style={{ marginBottom: 4 }}>ANGEBOT</h1>
            <p className="muted" style={{ margin: 0 }}>
              Nr. {offer.number}
              <br />
              Datum: {dateDe(offer.createdAt)}
              <br />
              Gültig bis: {dateDe(validUntil.toISOString())}
            </p>
          </div>
        </div>

        <div style={{ marginTop: 32 }}>
          <strong>{offer.customerName}</strong>
          {offer.customerAddress ? <p style={{ whiteSpace: "pre-line", margin: "4px 0 0" }}>{offer.customerAddress}</p> : null}
        </div>

        <h2 style={{ marginTop: 32 }}>{offer.title}</h2>

        <table>
          <thead>
            <tr>
              <th>Pos.</th>
              <th>Beschreibung</th>
              <th className="right">Menge</th>
              <th>Einheit</th>
              <th className="right">Einzelpreis</th>
              <th className="right">Summe</th>
            </tr>
          </thead>
          <tbody>
            {offer.items.map((it, i) => (
              <tr key={it.id}>
                <td>{i + 1}</td>
                <td>{it.description}</td>
                <td className="right">{num(it.quantity)}</td>
                <td>{it.unit}</td>
                <td className="right">{eur(it.pricePerUnit)}</td>
                <td className="right">{eur(itemNet(it))}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <div className="totals" style={{ marginTop: 12 }}>
          <div>
            <span>Netto</span>
            <span>{eur(t.net)}</span>
          </div>
          <div>
            <span>zzgl. {num(offer.vatRate)}% MwSt</span>
            <span>{eur(t.vat)}</span>
          </div>
          <div className="grand">
            <span>Gesamt brutto</span>
            <span>{eur(t.gross)}</span>
          </div>
        </div>

        {offer.notes ? <p style={{ marginTop: 24 }}>{offer.notes}</p> : null}

        <p className="muted" style={{ marginTop: 32, fontSize: 13, whiteSpace: "pre-line" }}>
          {[
            "Wir freuen uns über Ihre Rückmeldung. Das Angebot ist 30 Tage gültig.",
            s.bankDetails ? `Zahlungsbedingungen: ${s.bankDetails}` : "",
            s.vatId ? `USt-IdNr.: ${s.vatId}` : "",
            `Status: ${STATUS_LABELS[offer.status]}`,
          ]
            .filter(Boolean)
            .join("\n")}
        </p>
      </div>
    </>
  );
}
