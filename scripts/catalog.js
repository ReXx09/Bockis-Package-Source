"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { createHash } = require("node:crypto");
const { crc32, inflateSync } = require("node:zlib");

const directory = path.resolve(__dirname, "../packages");
const originalJet = "b995269af8be798083a28b90151c9fc3f8b0d847bfe46ccd9dc80a800bd67bfd";
const digest = bytes => createHash("sha256").update(bytes).digest("hex");

// The catalog uses non-interlaced, 8-bit PNGs. Check actual scanlines as
// well as dimensions, so truncated data cannot pass by supplying a header.
function checkPng(bytes, width, height) {
  assert.equal(bytes.subarray(0, 8).toString("hex"), "89504e470d0a1a0a", "PNG signature");
  let offset = 8, channels, ended = false, palette = false;
  const data = [];
  while (offset + 12 <= bytes.length) {
    const length = bytes.readUInt32BE(offset);
    const end = offset + 8 + length;
    assert.ok(end + 4 <= bytes.length, "truncated PNG");
    const type = bytes.toString("latin1", offset + 4, offset + 8);
    const chunk = bytes.subarray(offset + 8, end);
    assert.equal(crc32(bytes.subarray(offset + 4, end)), bytes.readUInt32BE(end), "PNG CRC " + type);
    if (offset === 8) {
      assert.equal(type, "IHDR");
      assert.equal(length, 13);
      assert.equal(chunk.readUInt32BE(0), width, "PNG width");
      assert.equal(chunk.readUInt32BE(4), height, "PNG height");
      assert.equal(chunk[8], 8);
      channels = { 0: 1, 2: 3, 3: 1, 4: 2, 6: 4 }[chunk[9]];
      assert.ok(channels && chunk[10] === 0 && chunk[11] === 0 && chunk[12] === 0, "PNG format");
    } else if (type === "PLTE") {
      assert.ok(!data.length && length > 0 && length <= 768 && length % 3 === 0);
      palette = true;
    } else if (type === "IDAT") {
      assert.ok(bytes[25] !== 3 || palette, "missing PNG palette");
      data.push(chunk);
    } else if (type === "IEND") {
      assert.equal(length, 0);
      assert.equal(end + 4, bytes.length, "trailing PNG data");
      ended = true;
      break;
    } else {
      assert.ok(type.charCodeAt(0) & 32, "unexpected critical PNG chunk " + type);
    }
    offset = end + 4;
  }
  assert.ok(ended && data.length, "incomplete PNG");
  const stride = 1 + width * channels;
  const raw = inflateSync(Buffer.concat(data), { maxOutputLength: height * stride });
  assert.equal(raw.length, height * stride);
  for (let i = 0; i < raw.length; i += stride) assert.ok(raw[i] <= 4, "PNG scanline filter");
}

function checkLayout(boxes) {
  assert.ok(boxes && Object.hasOwn(boxes, "desktop"), "missing desktop area");
  const checked = [];
  for (const [id, box] of Object.entries(boxes)) {
    assert.ok(id !== "dock" && Array.isArray(box) && box.length === 4, "invalid panel " + id);
    assert.ok(box.every(n => Number.isFinite(n) && n >= 0 && n <= 1), "invalid coordinates " + id);
    const [left, top, right, bottom] = box;
    assert.ok(left < right && top < bottom, "empty rectangle " + id);
    for (const [other, [x, y, r, b]] of checked) {
      assert.ok(left >= r || top >= b || right <= x || bottom <= y, id + " overlaps " + other);
    }
    checked.push([id, box]);
  }
}

function validate(pack, id) {
  assert.equal(pack.format, 1);
  assert.match(id, /^[a-z0-9][a-z0-9-]*$/);
  assert.equal(pack.id, id);
  assert.ok(typeof pack.name === "string" && pack.name.trim());
  assert.match(pack.version, /^\d+\.\d+\.\d+$/);
  assert.ok(Array.isArray(pack.items) && pack.items.length, "empty pack");
  const keys = new Set();
  for (const item of pack.items) {
    assert.match(item.key, /^[a-z0-9_-]+$/);
    assert.ok(!keys.has(item.key), "duplicate key " + item.key);
    keys.add(item.key);
    assert.ok(typeof item.label === "string" && item.label.trim());
    switch (pack.type) {
      case "panels":
        checkLayout(item.boxes);
        break;
      case "wallpapers":
        checkPng(Buffer.from(item.image, "base64"), 1672, 941);
        break;
      case "icons":
        assert.ok(Object.keys(item.icons).length > 0);
        for (const png of Object.values(item.icons)) checkPng(Buffer.from(png, "base64"), 128, 128);
        break;
      case "themes":
        for (const key of ["accent", "background", "surface", "border", "text"]) {
          assert.match(item.palette[key], /^#[a-f0-9]{6}$/i);
        }
        assert.ok(["brackets", "chamfer", "rounded"].includes(item.palette.style));
        break;
      default: throw new Error("unknown pack type " + pack.type);
    }
  }
  if (id === "jet-duo") {
    assert.equal(pack.type, "wallpapers");
    assert.equal(pack.items.length, 2);
    assert.notEqual(pack.items[0].image, pack.items[1].image, "duplicate wallpaper");
    assert.deepEqual(pack.items.map(i => i.motion).sort(), ["jet-fire", "jet-ice"]);
    assert.notEqual(pack.version, "1.0.1", "withdrawn version");
  }
}

function generate(root, jet) {
  const files = fs.readdirSync(root).filter(name => name.endsWith(".bockis-pack"));
  if (jet) files.push("jet-duo.bockis-pack");
  assert.ok(files.length, "empty catalog");
  const packs = files.sort().map(file => {
    const id = path.basename(file, ".bockis-pack");
    try {
      const bytes = id === "jet-duo" && jet ? jet : fs.readFileSync(path.join(root, file));
      const pack = JSON.parse(bytes.toString("utf8"));
      validate(pack, id);
      const cover = fs.readFileSync(path.join(root, id + ".cover.png"));
      checkPng(cover, 352, 198);
      return {
        id, name: pack.name, type: pack.type, version: pack.version,
        size: bytes.length, sha256: digest(bytes), labels: pack.items.map(i => i.label),
        cover: cover.toString("base64")
      };
    } catch (error) {
      throw new Error(file + ": " + error.message, { cause: error });
    }
  });
  return { format: 1, release: "v1.0.0", packs };
}

function prepareJet(bytes) {
  assert.ok(bytes.length === 6533068 && digest(bytes) === originalJet, "Expected the original jet-duo 1.0.0 starter pack");
  const pack = JSON.parse(bytes.toString("utf8"));
  assert.equal(pack.version, "1.0.0");
  validate(pack, "jet-duo");
  pack.version = "1.0.2";
  return Buffer.from(JSON.stringify(pack));
}

function run(root, args) {
  const target = path.join(root, "catalog.json");
  const restoring = args.length === 2 && args[0] === "--restore-jet-duo";
  const write = args.length === 1 && args[0] === "--write";
  assert.ok(restoring || write || !args.length, "Usage: node scripts/catalog.js [--write | --restore-jet-duo FILE]");
  const jetFile = path.join(root, "jet-duo.bockis-pack");
  if (restoring) assert.ok(!fs.existsSync(jetFile), "jet-duo already exists");
  const jet = restoring ? prepareJet(fs.readFileSync(args[1])) : null;
  const next = generate(root, jet);
  if (write || restoring) {
    const tmp = target + "." + process.pid + ".tmp";
    fs.writeFileSync(tmp, JSON.stringify(next, null, 2) + "\n", { flag: "wx" });
    let added = false;
    try {
      if (jet) {
        fs.writeFileSync(jetFile, jet, { flag: "wx" });
        added = true;
      }
      fs.renameSync(tmp, target);
    } catch (error) {
      if (added) fs.unlinkSync(jetFile);
      throw error;
    } finally { fs.rmSync(tmp, { force: true }); }
  } else {
    const current = JSON.parse(fs.readFileSync(target, "utf8"));
    assert.equal(current.format, next.format);
    assert.equal(current.release, next.release);
    assert.equal(current.packs.length, next.packs.length, "catalog count");
    for (const [i, pack] of next.packs.entries()) {
      assert.deepEqual(current.packs[i], pack, "catalog mismatch for " + pack.id + " (size, SHA-256, metadata or cover)");
    }
  }
  return next;
}

if (require.main === module) {
  try {
    const catalog = run(directory, process.argv.slice(2));
    for (const p of catalog.packs) console.log(p.id, p.version, p.size, p.sha256);
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
module.exports = { checkLayout, validate, prepareJet, run };
