#!/usr/bin/env node
// Compile every formats/**/format.ksy with the reference Kaitai compiler.
// This catches syntax and type errors that a YAML parser alone cannot see.
const fs = require("fs");
const path = require("path");
const YAML = require("yaml");
const compiler = require("kaitai-struct-compiler");

const root = path.resolve(__dirname, "..");

function walk(dir) {
  const out = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === "node_modules" || entry.name === ".git") continue;
      out.push(...walk(full));
    } else if (entry.name.endsWith(".ksy")) {
      out.push(full);
    }
  }
  return out;
}

(async () => {
  let bad = 0;
  for (const file of walk(path.join(root, "formats"))) {
    try {
      const ksy = YAML.parse(fs.readFileSync(file, "utf8"));
      await compiler.compile("javascript", ksy, null, false);
      console.log("OK " + path.relative(root, file));
    } catch (err) {
      bad += 1;
      console.log("BAD " + path.relative(root, file) + ": " + (err.message || err));
    }
  }
  process.exit(bad ? 1 : 0);
})();
