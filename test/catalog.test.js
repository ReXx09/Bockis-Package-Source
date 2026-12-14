"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const os = require("node:os");
const { run, validate, checkLayout, prepareJet } = require("../scripts/catalog");

const root = path.resolve(__dirname, "../packages");
const broken = fs.readFileSync(path.join(__dirname, "fixtures/jet-duo-1.0.1.json"));
const layouts = JSON.parse(fs.readFileSync(path.join(root, "workspaces.bockis-pack"))).items;

test("published metadata, hashes, covers and contents match every package", () => {
  const ids = run(root, []).packs.map(p => p.id);
  for (const id of ["neon-icons", "spectra", "workspaces"]) assert.ok(ids.includes(id));
});

test("rejects 1x1 wallpaper even when renamed and does not restore a placeholder", () => {
  assert.throws(() => validate({ ...JSON.parse(broken), version: "1.0.2" }, "jet-duo"), /PNG width/);
  assert.throws(() => prepareJet(broken), /original jet-duo/);
});

test("a stale digest or cover cannot silently replace the catalog", t => {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "bockis-catalog-"));
  t.after(() => fs.rmSync(tmp, { recursive: true, force: true }));
  fs.cpSync(root, tmp, { recursive: true });
  const catalog = path.join(tmp, "catalog.json");
  const original = fs.readFileSync(catalog);
  fs.appendFileSync(path.join(tmp, "spectra.bockis-pack"), " ");
  assert.throws(() => run(tmp, []), /catalog mismatch for spectra/);
  const cover = path.join(tmp, "spectra.cover.png");
  const bytes = fs.readFileSync(cover);
  bytes[bytes.length - 5] ^= 1;
  fs.writeFileSync(cover, bytes);
  assert.throws(() => run(tmp, ["--write"]), /PNG CRC/);
  assert.deepEqual(fs.readFileSync(catalog), original);
});

test("a missing or overlapping desktop is rejected", () => {
  const { desktop, ...panels } = layouts.find(i => i.key === "atlas").boxes;
  assert.ok(desktop);
  assert.deepEqual(Object.keys(panels).sort(), ["clock", "conninfo", "drives", "filesearch", "globe"]);
  assert.throws(() => checkLayout(panels), /missing desktop/);
  assert.throws(() => checkLayout({ ...panels, desktop: [0, 0, 1, 1] }), /overlaps/);
});

for (const [width, height] of [[1366, 768], [1920, 1080], [3440, 1440]]) {
  test("all three package templates fit a rounded grid at " + width + "x" + height + ", with top/bottom dock space or none", () => {
    assert.equal(layouts.length, 3);
    for (const dock of ["top", "bottom", "none"]) {
      const grid = 32;
      const top = dock === "top" ? Math.ceil(72 / grid) : 0;
      const bottom = Math.floor((height - (dock === "bottom" ? 72 : 0)) / grid);
      const columns = Math.floor(width / grid);
      for (const { boxes } of layouts) {
        const rounded = {};
        for (const [id, [x, y, r, b]] of Object.entries(boxes)) {
          const left = Math.round(x * columns), right = Math.round(r * columns);
          const start = top + Math.round(y * (bottom - top)), end = top + Math.round(b * (bottom - top));
          assert.ok(right - left >= 2 && end - start >= 2);
          assert.ok(start >= top && end <= bottom);
          rounded[id] = [left / columns, start * grid / height, right / columns, end * grid / height];
        }
        checkLayout(JSON.parse(JSON.stringify(rounded)));
      }
    }
  });
}
