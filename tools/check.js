#!/usr/bin/env node
// Single Node-only repository check.  No Python or game installation needed.
const cp = require("child_process");
const path = require("path");

const ROOT = path.resolve(__dirname, "..");
const STEPS = [
  ["validate schemas and cards", "tools/validate.js", []],
  ["check markdown links", "tools/check_links.js", []],
  ["check synthetic fixtures", "tools/make_synthetic.js", ["--check"]],
  ["compile Kaitai specs", "tools/compile_kaitai.js", []],
  ["check browser bundle", "tools/build_web.js", ["--check"]],
  ["run synthetic and verify tests", "tools/test_synthetic.js", []],
  ["run MCP server smoke test", "tools/test_mcp.js", []],
];

let failed = 0;
for (const [label, script, args] of STEPS) {
  console.log("\n== " + label + " ==");
  const result = cp.spawnSync(process.execPath, [path.join(ROOT, script), ...args], {
    cwd: ROOT,
    stdio: "inherit",
  });
  if (result.status !== 0) {
    console.error("step failed: " + label);
    failed = 1;
    break;
  }
}
if (failed) process.exit(1);
console.log("\nAll checks passed.");
