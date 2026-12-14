"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const vm = require("node:vm");
const { migrate, patch } = require("../scripts/migrate-pack-download");

// Test fixtures only. Do not run code read from an external checkout.
const sample = String.raw`
const catalog = "https://raw.githubusercontent.com/ReXx09/Bockis-eDEX-Packs/main/packages/catalog.json";
function allowed(address) {
  const url = new URL(address);
  return url.origin === "https://raw.githubusercontent.com"
    && /^\/ReXx09\/Bockis-eDEX-Packs\/main\/packages\/[a-z0-9-]+\.bockis-pack$/.test(url.pathname);
}
({ catalog, allowed })
`;

test("migrates the URL and the escaped path rule while keeping scope narrow", () => {
  const { catalog, allowed } = vm.runInNewContext(migrate(sample), { URL });
  const base = "https://raw.githubusercontent.com/ReXx09/Bockis-Package-Source/main/packages/";
  assert.equal(catalog, base + "catalog.json");
  assert.ok(allowed(base + "workspaces.bockis-pack"));
  for (const wrong of [base.replace("https:", "http:"), base.replace("ReXx09", "Someone"),
    base.replace("main", "test"), base.replace("Bockis-Package-Source", "Bockis-eDEX-Packs"),
    base.replace("packages/", "other/"), base.replace(".com/", ".com.example/")]) {
    assert.equal(allowed(wrong + "workspaces.bockis-pack"), false);
  }
  assert.equal(migrate(migrate(sample)), migrate(sample));
  assert.ok(migrate(sample + '\nconst prefix = "/rexx09/bockis-edex-packs/main/";')
    .includes('"/rexx09/bockis-package-source/main/"'));
});

test("preview, byte-for-byte backup, repeat run and refusal on unknown source", t => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), "edex-source-"));
  t.after(() => fs.rmSync(root, { force: true, recursive: true }));
  const file = path.join(root, "pack-download.js");
  const original = "\uFEFF" + sample.replaceAll("\n", "\r\n");
  fs.writeFileSync(file, original);
  patch(file);
  assert.equal(fs.readFileSync(file, "utf8"), original);
  assert.ok(!fs.existsSync(file + ".bak"));
  patch(file, true);
  patch(file, true);
  assert.equal(fs.readFileSync(file + ".bak", "utf8"), original);
  assert.equal(fs.readFileSync(file, "utf8"), migrate(original));
  fs.writeFileSync(file, original);
  assert.throws(() => patch(file, true), /EEXIST/);
  assert.equal(fs.readFileSync(file, "utf8"), original);
  assert.throws(() => migrate("unrelated"), /Unbekannte/);
  assert.throws(() => migrate(sample.replaceAll("Bockis-eDEX-Packs", "Bockis-eDEX-Packs-extra")), /eindeutig/);
});
