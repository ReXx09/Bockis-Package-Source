"use strict";

// Migrate the unpacked package manager without replacing its downloader,
// redirect handling, path restrictions or digest verification.
const fs = require("node:fs");
const path = require("node:path");
const { TextDecoder } = require("node:util");

const previous = "Bockis-eDEX-Packs";
const current = "Bockis-Package-Source";

function migrate(source) {
  const plain = source.replaceAll("\\", "").toLowerCase();
  if (!plain.includes("raw.githubusercontent.com") || !plain.includes("rexx09")) {
    throw new Error("Unbekannte Paketquelle. Keine Änderung.");
  }
  if (!plain.includes(previous.toLowerCase())) {
    if (plain.includes(current.toLowerCase())) return source;
    throw new Error("Kein bekanntes eDEX-Repository gefunden.");
  }
  // Match a repository segment in URLs, escaped path regexes, lower-case
  // allowlists and shared constants. Never replace part of a longer name.
  const next = source.replace(/(?<![\w.-])Bockis-eDEX-Packs(?![\w.-])/gi, match =>
    match === match.toLowerCase() ? current.toLowerCase() : current);
  if (next === source || next.replaceAll("\\", "").toLowerCase().includes(previous.toLowerCase())) {
    throw new Error("Nicht alle Verweise konnten eindeutig zugeordnet werden.");
  }
  return next;
}

function patch(file, write = false) {
  if (path.basename(file) !== "pack-download.js" || !fs.lstatSync(file).isFile()) {
    throw new Error("Bitte eine reguläre Datei namens pack-download.js angeben.");
  }
  const bytes = fs.readFileSync(file);
  const source = new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
  const next = migrate(source);
  if (source === next) return "Paketquelle bereits aktuell.";
  if (!write) return "Änderung möglich. Für eine Sicherung und Umstellung --write anhängen.";
  const temp = file + "." + process.pid + ".tmp";
  fs.writeFileSync(temp, next, { flag: "wx", mode: fs.statSync(file).mode });
  try {
    if (!bytes.equals(fs.readFileSync(file))) throw new Error("Die Datei wurde zwischenzeitlich geändert.");
    fs.writeFileSync(file + ".bak", bytes, { flag: "wx" });
    fs.renameSync(temp, file);
  } finally { fs.rmSync(temp, { force: true }); }
  return "Quelle umgestellt. Sicherung in pack-download.js.bak. Bitte Pakettests ausführen.";
}

if (require.main === module) {
  try {
    const [file, option, ...extra] = process.argv.slice(2);
    if (!file || (option && option !== "--write") || extra.length) {
      throw new Error("node scripts/migrate-pack-download.js PFAD/pack-download.js [--write]");
    }
    console.log(patch(file, option === "--write"));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { migrate, patch };
