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
