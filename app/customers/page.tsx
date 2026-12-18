"use client";

import { useCallback, useEffect, useState } from "react";

interface Customer {
  id: string;
  name: string;
  email?: string;
  phone?: string;
  address?: string;
}

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");

  const load = useCallback(async () => {
    const res = await fetch("/api/customers");
    setCustomers(await res.json());
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function add() {
    setError("");
    if (!name.trim()) return setError("Bitte einen Namen eingeben.");
    const res = await fetch("/api/customers", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name, email, phone, address }),
    });
    if (!res.ok) {
      const data = await res.json();
      return setError(data.error || "Speichern fehlgeschlagen.");
    }
    setName("");
    setEmail("");
    setPhone("");
    setAddress("");
    load();
  }

  async function remove(id: string) {
    await fetch(`/api/customers?id=${id}`, { method: "DELETE" });
    load();
  }

  return (
    <>
      <h1>Kunden</h1>

      <div className="card">
        <h2>Kunde hinzufügen</h2>
        {error && <div className="error">{error}</div>}
        <div className="form-grid">
          <div className="form-row">
            <label>Name *</label>
            <input value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Müller Bau GmbH" />
          </div>
          <div className="form-row">
            <label>E-Mail</label>
            <input value={email} onChange={(e) => setEmail(e.target.value)} />
          </div>
          <div className="form-row">
            <label>Telefon</label>
            <input value={phone} onChange={(e) => setPhone(e.target.value)} />
          </div>
          <div className="form-row">
            <label>Adresse</label>
            <input value={address} onChange={(e) => setAddress(e.target.value)} />
          </div>
        </div>
        <button className="btn" onClick={add} type="button">
          + Hinzufügen
        </button>
      </div>

      <div className="card">
        <h2>Alle Kunden</h2>
        {loading ? (
          <p className="muted">Lade …</p>
        ) : customers.length === 0 ? (
          <p className="muted">Noch keine Kunden angelegt.</p>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>E-Mail</th>
                <th>Telefon</th>
                <th>Adresse</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {customers.map((c) => (
                <tr key={c.id}>
                  <td>{c.name}</td>
                  <td>{c.email || <span className="muted">–</span>}</td>
                  <td>{c.phone || <span className="muted">–</span>}</td>
                  <td>{c.address || <span className="muted">–</span>}</td>
                  <td>
                    <button className="btn-danger" onClick={() => remove(c.id)} type="button">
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
