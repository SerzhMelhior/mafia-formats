#!/usr/bin/env node
// Check relative links and images in README/docs Markdown files.
// External http(s) links are not fetched (CI stays offline-safe).
const fs = require("fs");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const IGNORE_DIRS = new Set([".git", "node_modules", "site", "index", "bt"]);
const LINK_RE = /!?\[[^\]]*\]\(\s*(<[^>]+>|[^)\s]+)(?:\s+["'][^"']*["'])?\s*\)/g;
const REF_RE = /^\s*\[[^\]]+\]:\s*(<[^>]+>|\S+)/gm;
const HTML_RE = /(?:src|href)\s*=\s*["']([^"']+)["']/gi;

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) {
      if (IGNORE_DIRS.has(entry.name)) continue;
      walk(path.join(dir, entry.name), out);
    } else if (entry.name.toLowerCase().endsWith(".md")) {
      out.push(path.join(dir, entry.name));
    }
  }
  return out;
}

function stripCode(text) {
  const lines = text.split(/\r?\n/);
  const kept = [];
  let fence = null;
  let inComment = false;
  for (const line of lines) {
    const m = /^\s*(```+|~~~+)/.exec(line);
    if (m) {
      if (!fence) fence = m[1][0];
      else if (m[1][0] === fence) fence = null;
      kept.push("");
      continue;
    }
    if (fence) {
      kept.push("");
      continue;
    }
    let clean = line;
    clean = clean.replace(/<!--[\s\S]*?-->/g, "");
    if (inComment) {
      const end = clean.indexOf("-->");
      if (end === -1) { kept.push(""); continue; }
      inComment = false;
      clean = clean.slice(end + 3);
    }
    const start = clean.indexOf("<!--");
    if (start !== -1) {
      clean = clean.slice(0, start);
      inComment = true;
    }
    clean = clean.replace(/`+[^`]*`+/g, " ");
    kept.push(clean);
  }
  return kept.join("\n");
}

function isExternal(target) {
  return /^(?:https?:|mailto:|tel:|data:|javascript:|ftp:)/i.test(target) ||
    target.startsWith("//");
}

function checkFile(file, errors) {
  const text = fs.readFileSync(file, "utf8");
  const clean = stripCode(text);
  const targets = new Set();
  let m;
  LINK_RE.lastIndex = 0;
  while ((m = LINK_RE.exec(clean))) targets.add(m[1]);
  REF_RE.lastIndex = 0;
  while ((m = REF_RE.exec(clean))) targets.add(m[1]);
  HTML_RE.lastIndex = 0;
  while ((m = HTML_RE.exec(clean))) targets.add(m[1]);

  for (let target of targets) {
    target = String(target).trim();
    if (target.startsWith("<") && target.endsWith(">")) target = target.slice(1, -1).trim();
    if (!target || target.startsWith("#") || isExternal(target)) continue;
    target = target.split("#")[0].split("?")[0];
    if (!target) continue;
    try {
      target = decodeURIComponent(target);
    } catch (err) { /* keep raw */ }
    const resolved = path.resolve(path.dirname(file), target);
    if (!fs.existsSync(resolved)) {
      errors.push(path.relative(ROOT, file).replace(/\\/g, "/") + ": missing link target: " + target);
    }
  }
}

function main() {
  const files = walk(ROOT).sort();
  const errors = [];
  let count = 0;
  for (const file of files) {
    const before = errors.length;
    checkFile(file, errors);
    if (errors.length !== before) count += errors.length - before;
  }
  if (errors.length) {
    console.error("link check failed:");
    for (const err of errors) console.error("  " + err);
    process.exit(1);
  }
  console.log("ok: " + files.length + " markdown files checked");
}

main();
