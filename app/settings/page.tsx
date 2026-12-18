"use client";

import { useEffect, useState } from "react";

interface SettingsForm {
  companyName: string;
  owner: string;
  address: string;
  email: string;
  phone: string;
  vatId: string;
  bankDetails: string;
  hourlyRate: number;
  vatRate: number;
}

export default function SettingsPage() {
  const [form, setForm] = useState<SettingsForm | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then(setForm);
  }, []);

  if (!form) return <p className="muted">Lade …</p>;

  function set<K extends keyof SettingsForm>(key: K, value: SettingsForm[K]) {
    setForm((prev) => (prev ? { ...prev, [key]: value } : prev));
  }

  async function save() {
    setMessage("");
    setError("");
    const res = await fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (res.ok) {
      setForm(await res.json());
      setMessage("Einstellungen gespeichert.");
    } else {
      const data = await res.json();
      setError(data.error || "Speichern fehlgeschlagen.");
    }
  }

  return (
    <>
      <h1>Einstellungen</h1>
      {message && <div className="success">{message}</div>}
      {error && <div className="error">{error}</div>}

      <div className="card">
        <h2>Firmendaten (erscheinen auf Angeboten)</h2>
        <div className="form-grid">
          <div className="form-row">
            <label>Firmenname</label>
            <input value={form.companyName} onChange={(e) => set("companyName", e.target.value)} />
          </div>
          <div className="form-row">
            <label>Inhaber/in</label>
            <input value={form.owner} onChange={(e) => set("owner", e.target.value)} />
          </div>
          <div className="form-row">
            <label>Adresse</label>
            <input value={form.address} onChange={(e) => set("address", e.target.value)} />
          </div>
          <div className="form-row">
            <label>E-Mail</label>
            <input value={form.email} onChange={(e) => set("email", e.target.value)} />
          </div>
          <div className="form-row">
            <label>Telefon</label>
            <input value={form.phone} onChange={(e) => set("phone", e.target.value)} />
          </div>
          <div className="form-row">
            <label>USt-IdNr.</label>
            <input value={form.vatId} onChange={(e) => set("vatId", e.target.value)} />
          </div>
          <div className="form-row">
            <label>Zahlungsbedingungen / Bank</label>
            <input value={form.bankDetails} onChange={(e) => set("bankDetails", e.target.value)} />
          </div>
        </div>
      </div>

      <div className="card">
        <h2>Kalkulation</h2>
        <div className="form-grid">
          <div className="form-row">
            <label>Stundensatz (€)</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={form.hourlyRate}
              onChange={(e) => set("hourlyRate", Number(e.target.value))}
            />
            <p className="hint">Wird für erkannte Arbeitszeit („5 Stunden") verwendet.</p>
          </div>
          <div className="form-row">
            <label>Standard-MwSt-Satz (%)</label>
            <input
              type="number"
              min="0"
              max="25"
              step="0.5"
              value={form.vatRate}
              onChange={(e) => set("vatRate", Number(e.target.value))}
            />
          </div>
        </div>
      </div>

      <button className="btn" onClick={save} type="button">
        💾 Speichern
      </button>
    </>
  );
}
