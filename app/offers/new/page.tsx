"use client";

import { useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { eur, num } from "@/lib/format";

interface DraftItem {
  id: string;
  description: string;
  quantity: number;
  unit: string;
  pricePerUnit: number;
}

let itemSeq = 0;
function blankItem(): DraftItem {
  itemSeq += 1;
  return { id: `tmp-${itemSeq}`, description: "", quantity: 1, unit: "Stk.", pricePerUnit: 0 };
}

export default function NewOfferPage() {
  const router = useRouter();
  const [text, setText] = useState("");
  const [listening, setListening] = useState(false);
  const [speechError, setSpeechError] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [llmHint, setLlmHint] = useState("");

  const [title, setTitle] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [customerAddress, setCustomerAddress] = useState("");
  const [vatRate, setVatRate] = useState(19);
  const [notes, setNotes] = useState("");
  const [items, setItems] = useState<DraftItem[]>([]);

  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const totals = useMemo(() => {
    const net = items.reduce((s, i) => s + i.quantity * i.pricePerUnit, 0);
    const vat = (net * vatRate) / 100;
    return { net, vat, gross: net + vat };
  }, [items, vatRate]);

  function toggleMic() {
    if (listening) {
      recognitionRef.current?.stop();
      return;
    }
    const w = window as unknown as {
      webkitSpeechRecognition?: new () => unknown;
      SpeechRecognition?: new () => unknown;
    };
    const SR = w.webkitSpeechRecognition ?? w.SpeechRecognition;
    if (!SR) {
      setSpeechError("Spracherkennung wird von diesem Browser nicht unterstützt (funktioniert in Chrome/Edge). Tippe einfach stattdessen.");
      return;
    }
    setSpeechError("");
    const rec = new SR() as {
      lang: string;
      continuous: boolean;
      interimResults: boolean;
      onresult: ((e: { resultIndex: number; results: { isFinal: boolean; 0: { transcript: string } }[] }) => void) | null;
      onend: (() => void) | null;
      onerror: (() => void) | null;
      start: () => void;
      stop: () => void;
    };
    rec.lang = "de-DE";
    rec.continuous = true;
    rec.interimResults = false;
    rec.onresult = (e) => {
      let chunk = "";
      for (let i = e.resultIndex; i < e.results.length; i++) {
        if (e.results[i].isFinal) chunk += e.results[i][0].transcript + " ";
      }
      if (chunk) setText((prev) => (prev ? prev + " " : "") + chunk.trim());
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      setListening(false);
    }
  }

  async function extract() {
    if (!text.trim()) {
      setError("Bitte erst sprechen oder tippen, was gemacht werden soll.");
      return;
    }
    setError("");
    setLlmHint("");
    setExtracting(true);
    try {
      const res = await fetch("/api/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Extraktion fehlgeschlagen.");
      setTitle(data.title || "");
      setCustomerName(data.customerName || "");
      setVatRate(typeof data.vatRate === "number" ? data.vatRate : 19);
      setNotes(data.notes || "");
      setItems(
        (data.items as DraftItem[]).map((it, i) => ({ ...it, id: `ext-${Date.now()}-${i}` }))
      );
      setLlmHint(
        data.usedLlm
          ? "Mit KI extrahiert – bitte alle Positionen prüfen."
          : "Regelbasiert extrahiert – prüfe Preise und Positionen. (Tipp: MISTRAL_API_KEY setzen für KI-Extraktion.)"
      );
      if (!data.items || data.items.length === 0) {
        setError("Keine Positionen erkannt. Ergänze sie unten manuell.");
      }
    } catch (e) {
      setError(e instanceof Error ? e.message : "Extraktion fehlgeschlagen.");
    } finally {
      setExtracting(false);
    }
  }

  async function save() {
    setError("");
    if (!title.trim()) return setError("Titel fehlt.");
    if (!customerName.trim()) return setError("Kundenname fehlt.");
    if (items.length === 0) return setError("Mindestens eine Position erforderlich.");
    setSaving(true);
    try {
      const res = await fetch("/api/offers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, customerName, customerAddress, vatRate, notes, items }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Speichern fehlgeschlagen.");
      router.push(`/offers/${data.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Speichern fehlgeschlagen.");
      setSaving(false);
    }
  }

  function updateItem(id: string, patch: Partial<DraftItem>) {
    setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it)));
  }

  return (
    <>
      <h1>Neues Angebot</h1>

      <div className="card">
        <h2>1. Sag oder tippe, was zu tun ist</h2>
        <p className="hint">
          Beispiel: „Angebot für Herrn Müller, Bad Sanierung. 5 Stunden Arbeit, 3x Steckdose je 45 Euro,
          1x Heizung wartung 120 Euro. 19 Prozent MwSt."
        </p>
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value)}
          placeholder="Was soll ins Angebot? Einfach frei drauflos …"
        />
        <div className="actions" style={{ marginTop: 12 }}>
          <button className={`btn-mic${listening ? " listening" : ""}`} onClick={toggleMic} type="button">
            {listening ? "● Aufnahme läuft – klicken zum Stoppen" : "🎙 Spracheingabe starten"}
          </button>
          <button className="btn" onClick={extract} disabled={extracting} type="button">
            {extracting ? "Analysiere …" : "✨ Angebot extrahieren"}
          </button>
        </div>
        {speechError && (
          <p className="error" style={{ marginTop: 12 }}>
            {speechError}
          </p>
        )}
      </div>

      <div className="card">
        <h2>2. Prüfen &amp; anpassen</h2>
        {error && <div className="error">{error}</div>}
        {llmHint && <div className="success">{llmHint}</div>}

        <div className="form-grid">
          <div className="form-row">
            <label>Titel</label>
            <input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="z. B. Bad Sanierung" />
          </div>
          <div className="form-row">
            <label>Kunde</label>
            <input value={customerName} onChange={(e) => setCustomerName(e.target.value)} placeholder="z. B. Herr Müller" />
          </div>
        </div>
        <div className="form-row">
          <label>Adresse (optional)</label>
          <input value={customerAddress} onChange={(e) => setCustomerAddress(e.target.value)} />
        </div>

        <table>
          <thead>
            <tr>
              <th>Beschreibung</th>
              <th style={{ width: 90 }}>Menge</th>
              <th style={{ width: 80 }}>Einheit</th>
              <th style={{ width: 120 }}>Einzelpreis</th>
              <th className="right" style={{ width: 110 }}>Summe</th>
              <th style={{ width: 40 }}></th>
            </tr>
          </thead>
          <tbody>
            {items.map((it) => (
              <tr key={it.id}>
                <td>
                  <input value={it.description} onChange={(e) => updateItem(it.id, { description: e.target.value })} />
                </td>
                <td>
                  <input
                    type="number"
                    min="0"
                    step="0.5"
                    value={it.quantity}
                    onChange={(e) => updateItem(it.id, { quantity: Number(e.target.value) })}
                  />
                </td>
                <td>
                  <input value={it.unit} onChange={(e) => updateItem(it.id, { unit: e.target.value })} />
                </td>
                <td>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    value={it.pricePerUnit}
                    onChange={(e) => updateItem(it.id, { pricePerUnit: Number(e.target.value) })}
                  />
                </td>
                <td className="right">{eur(it.quantity * it.pricePerUnit)}</td>
                <td>
                  <button
                    className="btn-danger"
                    type="button"
                    onClick={() => setItems((prev) => prev.filter((x) => x.id !== it.id))}
                  >
                    ✕
                  </button>
                </td>
              </tr>
            ))}
            {items.length === 0 && (
              <tr>
                <td colSpan={6} className="muted">
                  Noch keine Positionen – oben extrahieren oder manuell hinzufügen.
                </td>
              </tr>
            )}
          </tbody>
        </table>

        <div className="actions" style={{ marginTop: 12 }}>
          <button className="btn-secondary btn" type="button" onClick={() => setItems((prev) => [...prev, blankItem()])}>
            + Position hinzufügen
          </button>
        </div>

        <div className="form-grid" style={{ marginTop: 18 }}>
          <div className="form-row">
            <label>MwSt-Satz (%)</label>
            <input
              type="number"
              min="0"
              max="25"
              step="0.5"
              value={vatRate}
              onChange={(e) => setVatRate(Number(e.target.value))}
            />
          </div>
          <div className="form-row">
            <label>Notizen (optional)</label>
            <input value={notes} onChange={(e) => setNotes(e.target.value)} />
          </div>
        </div>

        <div className="totals">
          <div>
            <span>Netto</span>
            <span>{eur(totals.net)}</span>
          </div>
          <div>
            <span>MwSt {num(vatRate)}%</span>
            <span>{eur(totals.vat)}</span>
          </div>
          <div className="grand">
            <span>Brutto</span>
            <span>{eur(totals.gross)}</span>
          </div>
        </div>

        <div className="actions" style={{ marginTop: 18 }}>
          <button className="btn" onClick={save} disabled={saving} type="button">
            {saving ? "Speichere …" : "💾 Angebot speichern"}
          </button>
        </div>
      </div>
    </>
  );
}
