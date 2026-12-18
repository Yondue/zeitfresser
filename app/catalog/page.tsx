"use client";

import { useCallback, useEffect, useState } from "react";
import { eur } from "@/lib/format";

interface CatalogItem {
  id: string;
  name: string;
  unit: string;
  pricePerUnit: number;
  description?: string;
}

export default function CatalogPage() {
  const [items, setItems] = useState<CatalogItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [unit, setUnit] = useState("Stk.");
  const [price, setPrice] = useState("");
  const [description, setDescription] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/catalog");
    setItems(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function add() {
    setError("");
    if (!name.trim()) return setError("Bitte eine Bezeichnung eingeben.");
    const res = await fetch("/api/catalog", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, unit, pricePerUnit: Number(price.replace(",", ".")) || 0, description }),
    });
    if (!res.ok) {
      const data = await res.json();
      return setError(data.error || "Speichern fehlgeschlagen.");
    }
    setName("");
    setUnit("Stk.");
    setPrice("");
    setDescription("");
    load();
  }

  async function remove(id: string) {
    await fetch(`/api/catalog?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <>
      <h1>Katalog</h1>
      <p className="hint">Wiederkehrende Leistungen und Materialien mit Preisen – Basis für schnelle Kalkulation.</p>

      <div className="card">
        <h2>Position hinzufügen</h2>
        {error && <div className="error">{error}</div>}
        <div className="form-grid">
          <div className="form-row">
            <label>Bezeichnung *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Steckdose installieren" />
          </div>
          <div className="form-row">
            <label>Einheit</label>
            <input value={unit} onChange={(e) => setUnit(e.target.value)} placeholder="Stk. / Std. / m" />
          </div>
          <div className="form-row">
            <label>Preis pro Einheit (€)</label>
            <input value={price} onChange={(e) => setPrice(e.target.value)} placeholder="45,00" />
          </div>
          <div className="form-row">
            <label>Beschreibung (optional)</label>
            <input value={description} onChange={(e) => setDescription(e.target.value)} />
          </div>
        </div>
        <button className="btn" onClick={add} type="button">
          + Hinzufügen
        </button>
      </div>

      <div className="card">
        <h2>Alle Positionen</h2>
        {loading ? (
          <p className="muted">Lade …</p>
        ) : items.length === 0 ? (
          <p className="muted">Noch keine Positionen im Katalog.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Bezeichnung</th>
                <th>Einheit</th>
                <th className="right">Preis</th>
                <th>Beschreibung</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((it) => (
                <tr key={it.id}>
                  <td>{it.name}</td>
                  <td>{it.unit}</td>
                  <td className="right">{eur(it.pricePerUnit)}</td>
                  <td className="muted">{it.description || "–"}</td>
                  <td>
                    <button className="btn-danger" onClick={() => remove(it.id)} type="button">
                      Löschen
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
