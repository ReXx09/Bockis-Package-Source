# Bockis-eDEX-Pakete

Dieses Repository enthält die Pakete für Bockis-eDEX Desktop UI. Die Anwendung lädt den Katalog online aus diesem Ordner:

`https://raw.githubusercontent.com/ReXx09/Bockis-Package-Source/main/packages/catalog.json`

## Paketstruktur

- `catalog.json` – Katalog mit Version, Dateigröße, SHA-256-Prüfsumme, Labels und Vorschaubildern
- `*.bockis-pack` – signaturfreie, lokal validierbare JSON-Pakete
- `*.cover.png` – Katalog-Vorschaubilder

Enthalten sind aktuell:

- `jet-duo` – Glut und Eis 1.1.0 (10 Hintergründe, 1672 × 941 Pixel)
- `spectra` – Farb- und Theme-Paket
- `neon-icons` – Icon-Paket
- `workspaces` – Panel- und Layout-Presets

Die Paketverwaltung prüft vor der Installation Dateigröße und SHA-256 gegen den Katalog. Für eigene Erweiterungen bitte eine neue Paket-ID verwenden und den Eintrag in `catalog.json` ergänzen.
