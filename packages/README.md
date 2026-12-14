# Bockis-eDEX-Pakete

Der Katalog liegt unter `https://raw.githubusercontent.com/ReXx09/Bockis-Package-Source/main/packages/catalog.json`. Die Versionsnummer jedes Pakets steht in dessen Manifest. Die Katalogstruktur bleibt bei Format 1.

- `spectra` enthält die Designs Polarlicht, Magma und Iris.
- `neon-icons` enthält die Icon-Sets Prisma und Frost.
- `workspaces` enthält Systemleitstand, Netzwerkzentrale und Fokus. Ab 1.0.1 haben alle drei Vorlagen eine eigene Fläche für den Systemdesktop.

## Katalog aktualisieren

Für jedes Paket gehören `<id>.bockis-pack` (JSON) und `<id>.cover.png` (352 × 198 Pixel) zusammen. Bei einer Änderung die Paketversion erhöhen. Im Repository-Hauptordner ausführen und Paket und Katalog gemeinsam einchecken.

```sh
node scripts/catalog.js --write
node --test
node scripts/catalog.js
```

Der Generator berechnet Größe und SHA-256 aus den unveränderten Dateibytes. Er prüft die aktuell verwendeten PNG-Formate, Paletten und Vorlagen. Der letzte Befehl vergleicht alle Einträge mit den Dateien auf der Festplatte.

## Glut und Eis wiederherstellen

Das fehlerhafte Paket `jet-duo` 1.0.1 enthält zwei 1×1-Platzhalter und bleibt bis zur Wiederherstellung aus dem Katalog ausgeschlossen. Sein Vorschaubild bleibt erhalten. Für die Wiederherstellung das unveränderte Starterpaket 1.0.0 außerhalb von `packages/` verwenden.

```sh
node scripts/catalog.js --restore-jet-duo "/Pfad/zum/Starterpaket/jet-duo.bockis-pack"
node --test
node scripts/catalog.js
```

Der Import verlangt 6.533.068 Bytes und die ursprüngliche SHA-256-Prüfsumme `b995269af8be798083a28b90151c9fc3f8b0d847bfe46ccd9dc80a800bd67bfd`. Erst wenn beide Bilder mit 1672 × 941 Pixeln die Prüfung bestehen, erzeugt er Version 1.0.2 und den aktualisierten Katalog. Die Quelldatei bleibt unverändert.
