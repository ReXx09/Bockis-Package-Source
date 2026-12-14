# Bockis-eDEX Paketquelle

Der [Online-Katalog](packages/catalog.json) enthält Größen, SHA-256-Prüfsummen und Vorschaubilder für die Paketverwaltung von Bockis-eDEX Desktop UI.

Die Anwendung bezieht den Katalog von [ReXx09/Bockis-Package-Source](https://raw.githubusercontent.com/ReXx09/Bockis-Package-Source/main/packages/catalog.json). Paketdateien liegen im selben Verzeichnis wie der Katalog.

## Pakete prüfen

Mit Node.js ab 22.12 im Hauptordner ausführen. Die Prüfung benötigt keine zusätzlichen Abhängigkeiten.

```sh
node --test
node scripts/catalog.js
```

Der [Leitfaden](packages/README.md) beschreibt das Aktualisieren des Katalogs und die Wiederherstellung von „Glut und Eis“.

## Alte Paketverwaltung auf die neue Quelle umstellen

Für eine entpackte `pack-download.js` mit der bisherigen Quelle `ReXx09/Bockis-eDEX-Packs` gibt es eine Migrationshilfe. Der erste Aufruf prüft die Datei, der zweite sichert sie als `pack-download.js.bak` und stellt den Repositorynamen in der Adresse und in den Pfadprüfungen um. Eine vorhandene Sicherung wird nie überschrieben.

```sh
node scripts/migrate-pack-download.js "/Pfad/zur/pack-download.js"
node scripts/migrate-pack-download.js "/Pfad/zur/pack-download.js" --write
```

Der Test der Migrationshilfe nutzt Beispieldateien. Vor der Freigabe müssen die tatsächliche Downloadprüfung und die Pakettests der Anwendung mit dem umgestellten Quellcode laufen.
