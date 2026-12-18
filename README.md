# Zeitfresser

KI-Assistent für Handwerker und kleine Dienstleister: Aus gesprochener oder getippter
Sprache werden fertige Angebote – ohne Abends-Bürokratie am Küchentisch.

## Features

- **Sprache rein, Angebot raus:** Freitext oder Mikrofon (Browser-Spracherkennung, Deutsch),
  die Extraktions-Engine erkennt Kunde, Positionen, Stunden und MwSt-Satz.
- **Extraktion zweistufig:** Nutzt optional die Mistral API (`MISTRAL_API_KEY`), fällt ansonsten
  automatisch auf eine regelbasierte Analyse zurück – die App funktioniert also immer.
- **Angebote verwalten:** Entwürfe, versendet, angenommen, abgelehnt – mit Summen netto/ust/brutto.
- **Druckansicht:** Jedes Angebot als A4-Dokument, per Browser als PDF exportierbar.
- **Kunden & Katalog:** Stammkunden und wiederkehrende Positionen (Material, Leistungen) mit Preisen.
- **Einstellungen:** Firmendaten, Stundensatz und Standard-MwSt-Satz.

## Setup

```bash
npm install
npm run dev
```

Die App läuft unter http://localhost:3000. Daten werden lokal in `data/db.json` gespeichert.

### Optionale KI-Extraktion

Ohne Konfiguration nutzt die App die regelbasierte Extraktion. Für deutlich bessere Ergebnisse
bei freiem Sprachinput einen Mistral-API-Key setzen:

```bash
MISTRAL_API_KEY=... npm run dev
```

## Tech-Stack

Next.js 15 (App Router, TypeScript), React 19, keine Datenbank – dateibasierte Speicherung,
keine externen UI-Abhängigkeiten.
