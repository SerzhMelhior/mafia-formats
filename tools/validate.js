#!/usr/bin/env node
// Validate formats, binary cards and their schemas without Python.
// This mirrors the JSON Schema subset used in schema/*.json and adds a few
// repository consistency checks (referenced files, coverage rows).
const fs = require("fs");
const path = require("path");
const YAML = require("yaml");

const ROOT = path.resolve(__dirname, "..");
const SCHEMA = path.join(ROOT, "schema");

function walk(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) walk(full, out);
    else out.push(full);
  }
  return out;
}

function loadYaml(file, errors) {
  try {
    return YAML.parse(fs.readFileSync(file, "utf8"));
  } catch (err) {
    errors.push(path.relative(ROOT, file) + ": YAML parse error: " + (err.message || err));
    return undefined;
  }
}

function loadSchema(name) {
  return JSON.parse(fs.readFileSync(path.join(SCHEMA, name), "utf8"));
}

function resolveRef(ref, root) {
  if (!ref.startsWith("#/")) return null;
  let node = root;
  for (const part of ref.slice(2).split("/")) {
    node = node[part.replace(/~1/g, "/").replace(/~0/g, "~")];
    if (!node) return null;
  }
  return node;
}

function typeMatches(value, type) {
  if (type === "null") return value === null;
  if (type === "array") return Array.isArray(value);
  if (type === "object") return value !== null && typeof value === "object" && !Array.isArray(value);
  if (type === "string") return typeof value === "string";
  if (type === "boolean") return typeof value === "boolean";
  if (type === "integer") return typeof value === "number" && Number.isInteger(value);
  if (type === "number") return typeof value === "number" && Number.isFinite(value);
  return true;
}

function validate(schema, value, root, at, errors) {
  if (!schema || typeof schema !== "object") return;
  if (schema.$ref) {
    const target = resolveRef(schema.$ref, root);
    if (!target) {
      errors.push(at + ": unresolved $ref " + schema.$ref);
      return;
    }
    validate(target, value, root, at, errors);
    return;
  }
  if (schema.type !== undefined) {
    const types = Array.isArray(schema.type) ? schema.type : [schema.type];
    if (!types.some((t) => typeMatches(value, t))) {
      errors.push(at + ": expected " + types.join(" | ") + ", got " + describe(value));
      return;
    }
  }
  if (schema.enum) {
    if (!schema.enum.some((item) => item === value)) {
      errors.push(at + ": value " + JSON.stringify(value) + " is not one of " + JSON.stringify(schema.enum));
    }
  }
  if (typeof value === "string") {
    if (schema.pattern && !new RegExp(schema.pattern).test(value)) {
      errors.push(at + ": " + JSON.stringify(value) + " does not match " + schema.pattern);
    }
    if (schema.minLength !== undefined && value.length < schema.minLength) {
      errors.push(at + ": shorter than minLength " + schema.minLength);
    }
    if (schema.maxLength !== undefined && value.length > schema.maxLength) {
      errors.push(at + ": longer than maxLength " + schema.maxLength);
    }
  }
  if (typeof value === "number") {
    if (schema.minimum !== undefined && value < schema.minimum) {
      errors.push(at + ": below minimum " + schema.minimum);
    }
    if (schema.maximum !== undefined && value > schema.maximum) {
      errors.push(at + ": above maximum " + schema.maximum);
    }
  }
  if (Array.isArray(value)) {
    if (schema.items) {
      for (let i = 0; i < value.length; i++) {
        validate(schema.items, value[i], root, at + "[" + i + "]", errors);
      }
    }
    if (schema.minItems !== undefined && value.length < schema.minItems) {
      errors.push(at + ": fewer than minItems " + schema.minItems);
    }
    if (schema.maxItems !== undefined && value.length > schema.maxItems) {
      errors.push(at + ": more than maxItems " + schema.maxItems);
    }
  }
  if (value !== null && typeof value === "object" && !Array.isArray(value)) {
    if (schema.required) {
      for (const key of schema.required) {
        if (!Object.prototype.hasOwnProperty.call(value, key)) {
          errors.push(at + ": missing required property " + key);
        }
      }
    }
    const props = schema.properties || {};
    for (const [key, sub] of Object.entries(props)) {
      if (Object.prototype.hasOwnProperty.call(value, key)) {
        validate(sub, value[key], root, at + "." + key, errors);
      }
    }
    if (schema.additionalProperties !== undefined && schema.additionalProperties !== true) {
      for (const key of Object.keys(value)) {
        if (Object.prototype.hasOwnProperty.call(props, key)) continue;
        if (schema.additionalProperties === false) {
          errors.push(at + ": unexpected property " + key);
        } else if (typeof schema.additionalProperties === "object") {
          validate(schema.additionalProperties, value[key], root, at + "." + key, errors);
        }
      }
    }
  }
}

function describe(value) {
  if (value === null) return "null";
  if (Array.isArray(value)) return "array";
  return typeof value;
}

function loadCoverageIds() {
  const ids = new Set();
  const file = path.join(ROOT, "docs", "coverage.md");
  if (!fs.existsSync(file)) return ids;
  for (const line of fs.readFileSync(file, "utf8").split(/\r?\n/)) {
    const m = /^\|\s*`([^`]+)`\s*\|/.exec(line);
    if (m) ids.add(m[1]);
  }
  return ids;
}

function main() {
  const errors = [];
  const ids = new Map();
  const formatSchema = loadSchema("format.schema.json");
  const classSchema = loadSchema("class.schema.json");
  const functionSchema = loadSchema("function.schema.json");
  const coverageIds = loadCoverageIds();

  function checkCard(file, schema) {
    const data = loadYaml(file, errors);
    if (data === undefined) return;
    const rel = path.relative(ROOT, file).replace(/\\/g, "/");
    validate(schema, data, schema, rel, errors);
    if (data && typeof data === "object" && typeof data.id === "string") {
      if (ids.has(data.id)) {
        errors.push(rel + ": duplicate id " + data.id + " (also " + ids.get(data.id) + ")");
      }
      ids.set(data.id, rel);
    }
  }

  for (const dir of fs.readdirSync(path.join(ROOT, "formats"), { withFileTypes: true })) {
    if (!dir.isDirectory()) continue;
    const formatPath = path.join(ROOT, "formats", dir.name, "format.yaml");
    if (!fs.existsSync(formatPath)) continue;
    const before = errors.length;
    checkCard(formatPath, formatSchema);
    const data = loadYaml(formatPath, errors);
    if (data && typeof data === "object") {
      if (data.spec) {
        const specFile = path.join(ROOT, "formats", dir.name, data.spec);
        if (!fs.existsSync(specFile)) {
          errors.push(path.relative(ROOT, formatPath) + ": spec file not found: " + data.spec);
        }
      }
      if (data.bt) {
        const btFile = path.resolve(path.join(ROOT, "formats", dir.name), data.bt);
        if (!fs.existsSync(btFile)) {
          errors.push(path.relative(ROOT, formatPath) + ": bt file not found: " + data.bt);
        }
      }
      if (coverageIds.size && data.id && !coverageIds.has(data.id)) {
        errors.push(path.relative(ROOT, formatPath) + ": id " + data.id + " is missing from docs/coverage.md");
      }
    }
    if (errors.length > before) {
      // keep going to report all errors
    }
  }

  for (const dir of ["classes", "functions"]) {
    const base = path.join(ROOT, "binary");
    if (!fs.existsSync(base)) continue;
    const files = walk(base).filter((f) => {
      const norm = f.replace(/\\/g, "/");
      return norm.includes("/" + dir + "/") && f.endsWith(".yaml");
    });
    for (const file of files) {
      checkCard(file, dir === "classes" ? classSchema : functionSchema);
    }
  }

  if (errors.length) {
    console.error("validation failed:");
    for (const err of errors) console.error("  " + err);
    process.exit(1);
  }
  console.log("ok: " + ids.size + " ids validated");
}

main();
