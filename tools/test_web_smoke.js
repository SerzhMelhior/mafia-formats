#!/usr/bin/env node
// Browser smoke test for the static inspector.
// Uses playwright-core with a locally installed Chrome/Chromium/Edge; no
// browser download and no game installation are required.
//
//   npm run test-web-smoke
const fs = require("fs");
const os = require("os");
const path = require("path");
const http = require("http");
const YAML = require("yaml");
const { chromium } = require("playwright-core");

const ROOT = path.resolve(__dirname, "..");
const WEB = path.join(ROOT, "web");
const SYNTHETIC = path.join(ROOT, "fixtures", "synthetic");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".png": "image/png",
  ".svg": "image/svg+xml",
};

function findBrowser() {
  const candidates = [
    process.env.MAFIA_BROWSER,
    process.env.BROWSER_PATH,
    process.env.CHROME_PATH,
    "C:/Program Files/Google/Chrome/Application/chrome.exe",
    "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
    "C:/Program Files/Microsoft/Edge/Application/msedge.exe",
    "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
    "/usr/bin/google-chrome",
    "/usr/bin/google-chrome-stable",
    "/usr/bin/chromium",
    "/usr/bin/chromium-browser",
    "/snap/bin/chromium",
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/Applications/Chromium.app/Contents/MacOS/Chromium",
  ];
  return candidates.find((p) => p && fs.existsSync(p)) || null;
}

function startServer() {
  const server = http.createServer((req, res) => {
    const raw = decodeURIComponent(String(req.url || "/").split("?")[0]);
    if (raw === "/favicon.ico") {
      res.statusCode = 204;
      res.end();
      return;
    }
    let file;
    if (raw.startsWith("/__fx/")) {
      const rel = raw.slice("/__fx/".length);
      file = path.join(SYNTHETIC, rel);
      if (!file.startsWith(SYNTHETIC)) {
        res.statusCode = 403;
        res.end("forbidden");
        return;
      }
    } else {
      const rel = raw === "/" ? "index.html" : raw.replace(/^\/+/, "");
      file = path.join(WEB, rel);
      if (!file.startsWith(WEB)) {
        res.statusCode = 403;
        res.end("forbidden");
        return;
      }
    }
    fs.readFile(file, (err, data) => {
      if (err) {
        res.statusCode = 404;
        res.end("not found");
        return;
      }
      res.setHeader("Content-Type", MIME[path.extname(file).toLowerCase()] || "application/octet-stream");
      res.end(data);
    });
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      const addr = server.address();
      resolve({ server, base: "http://127.0.0.1:" + addr.port });
    });
  });
}

function assert(condition, message) {
  if (!condition) throw new Error(message);
}

async function main() {
  const executablePath = findBrowser();
  if (!executablePath) {
    throw new Error(
      "No Chrome/Chromium/Edge found. Set MAFIA_BROWSER to a Chromium executable."
    );
  }
  const { server, base } = await startServer();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "mafia-smoke-"));
  const browser = await chromium.launch({
    executablePath,
    headless: true,
    args: ["--no-sandbox", "--disable-dev-shm-usage"],
  });

  try {
    const context = await browser.newContext({
      acceptDownloads: true,
      viewport: { width: 1120, height: 760 },
    });
    const page = await context.newPage();
    const errors = [];
    page.on("pageerror", (err) => errors.push("pageerror: " + (err.message || err)));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push("console: " + msg.text());
    });

    // 1. Load a file, select a field, open the Code tab.
    await page.goto(base + "/index.html");
    await page.waitForSelector("#modeTabs");
    const tyresPath = path.join(SYNTHETIC, "tyres_bin", "tyres.bin");
    await page.setInputFiles("#fileInput", tyresPath);
    await page.waitForFunction(() => document.querySelector("#summary").innerText.includes("Tyre table"));
    await page.locator("#tree .row").filter({ hasText: "numTyres" }).first().click();
    await page.locator(".details-tab", { hasText: "Code" }).click();
    await page.waitForSelector(".code-card");
    const detailsText = await page.locator("#details").innerText();
    assert(detailsText.includes("KAITAI DEFINITION"), "Code tab lacks Kaitai definition");
    assert(detailsText.includes("C_car"), "Code tab lacks matching C_car card");
    assert(detailsText.includes("marvis-re"), "Code tab lacks marvis-re reader sources");
    const codeLinks = await page.locator("#details a").evaluateAll((nodes) => nodes.map((a) => a.href));
    assert(
      codeLinks.some((href) => href.includes("/blob/319d5ef/game/vehicles/C_car.cpp")),
      "Code tab lacks pinned marvis-re source link"
    );
    console.log("ok   load file, select field, Code tab");

    // 2. Deep link reveals the field and opens the Code tab after a drop.
    await page.goto("about:blank");
    await page.goto(base + "/index.html#format=4ds&field=nodes%5B0%5D.name&tab=code");
    await page.waitForSelector("#modeTabs");
    const hint = await page.locator("#summary").innerText();
    assert(hint.includes("nodes[0].name"), "deep link hint missing field path");
    const sample4ds = path.join(SYNTHETIC, "4ds", "sample.4ds");
    await page.setInputFiles("#fileInput", sample4ds);
    await page.waitForFunction(() => {
      const p = document.querySelector("#details .path");
      return p && p.textContent === "nodes[0].name";
    });
    const activeTab = await page.locator(".details-tab.active").innerText();
    assert(activeTab === "Code", "deep link did not open Code tab");
    const hash = await page.evaluate(() => location.hash);
    assert(hash.includes("format=4ds"), "deep link hash lost format");
    assert(hash.includes("field=nodes%5B0%5D.name"), "deep link hash lost field");
    console.log("ok   deep link selects field and Code tab");

    // 3. Semantic diff + Markdown/JSON export.
    const bytes = fs.readFileSync(sample4ds);
    const mod = Buffer.from(bytes);
    mod[63] = 0x74; // root -> toot
    mod[mod.length - 1] = 1; // animationFlag 0 -> 1
    const fileA = path.join(tmp, "original.4ds");
    const fileB = path.join(tmp, "modified.4ds");
    fs.writeFileSync(fileA, bytes);
    fs.writeFileSync(fileB, mod);

    await page.locator('.mode-tab[data-mode="diff"]').click();
    await page.setInputFiles("#diffInputA", fileA);
    await page.setInputFiles("#diffInputB", fileB);
    await page.waitForFunction(() => document.querySelector("#diffList").innerText.includes("nodes[0].name"));
    const diffRows = await page.locator("#diffList .diff-row").allInnerTexts();
    assert(diffRows.length === 2, "semantic diff should report 2 changed fields");
    assert(diffRows.some((r) => r.includes("animationFlag")), "semantic diff lacks animationFlag");
    const summaryText = await page.locator("#diffSummary").innerText();
    assert(summaryText.includes("bytes changed: 2"), "semantic diff byte count is wrong");

    await page.evaluate(() => {
      window.__smokeCopied = null;
      Object.defineProperty(navigator, "clipboard", {
        configurable: true,
        value: { writeText: (text) => { window.__smokeCopied = text; return Promise.resolve(); } },
      });
    });
    await page.click("#diffCopyMd");
    const copied = await page.evaluate(() => window.__smokeCopied);
    assert(copied && copied.includes("# Semantic diff:") && copied.includes("nodes[0].name"), "Copy MD failed");

    const [downloadMd] = await Promise.all([
      page.waitForEvent("download"),
      page.click("#diffDownloadMd"),
    ]);
    const mdPath = await downloadMd.path();
    const md = fs.readFileSync(mdPath, "utf8");
    assert(md.includes("| ~ | `nodes[0].name` |") && md.includes("animationFlag"), "downloaded Markdown diff is incomplete");
    assert(downloadMd.suggestedFilename().endsWith(".md"), "Markdown download has wrong filename");

    const [downloadJson] = await Promise.all([
      page.waitForEvent("download"),
      page.click("#diffDownloadJson"),
    ]);
    const json = JSON.parse(fs.readFileSync(await downloadJson.path(), "utf8"));
    assert(json.format.id === "mafia.pc.4ds", "diff JSON has wrong format");
    assert(json.counts.total === 2 && json.changes.length === 2, "diff JSON has wrong counts");
    assert(downloadJson.suggestedFilename().endsWith(".json"), "JSON download has wrong filename");
    console.log("ok   semantic diff, copy Markdown, download Markdown/JSON");

    // 4. Folder scan across all synthetic fixtures.
    const manifest = YAML.parse(fs.readFileSync(path.join(ROOT, "fixtures", "synthetic.yaml"), "utf8"));
    const fixturePaths = manifest.fixtures.map((f) => f.path.replace(/^fixtures\/synthetic\//, ""));
    await page.locator('.mode-tab[data-mode="scan"]').click();
    await page.evaluate(async (items) => {
      const dt = new DataTransfer();
      for (const rel of items) {
        const buf = await (await fetch("/__fx/" + encodeURIComponent(rel).replace(/%2F/g, "/"))).arrayBuffer();
        const file = new File([buf], rel.split("/").pop(), { lastModified: 1 });
        Object.defineProperty(file, "webkitRelativePath", { value: "Mafia/" + rel });
        dt.items.add(file);
      }
      const input = document.getElementById("folderInput");
      input.files = dt.files;
      input.dispatchEvent(new Event("change", { bubbles: true }));
    }, fixturePaths);
    await page.waitForFunction(
      (count) => document.querySelector("#scanProgress").innerText.includes("Scanned " + count + " file(s)"),
      fixturePaths.length,
      { timeout: 30000 }
    );
    const scanSummary = await page.locator("#scanSummary").innerText();
    assert(scanSummary.includes(fixturePaths.length + " files"), "folder scan file count is wrong");
    assert(scanSummary.includes(fixturePaths.length + " ok"), "folder scan did not parse every fixture");
    assert(scanSummary.includes("Folder scan: Mafia"), "folder scan root path is wrong");
    const scanRows = await page.locator("#scanList .scan-row").count();
    assert(scanRows === fixturePaths.length, "folder scan row count is wrong");

    await page.fill("#scanFilter", "tyres.bin");
    await page.waitForFunction(() => document.querySelectorAll("#scanList .scan-row").length === 1);
    assert((await page.locator("#scanList .scan-row").innerText()).includes("100.0%"), "folder scan filter failed");
    await page.fill("#scanFilter", "");

    const [downloadScan] = await Promise.all([
      page.waitForEvent("download"),
      page.click("#scanExport"),
    ]);
    const scanJson = JSON.parse(fs.readFileSync(await downloadScan.path(), "utf8"));
    assert(scanJson.summary.files === fixturePaths.length, "scan JSON file count is wrong");
    assert(scanJson.summary.ok === fixturePaths.length, "scan JSON ok count is wrong");
    assert(scanJson.files.length === fixturePaths.length, "scan JSON list is incomplete");
    console.log("ok   folder scan, filter and JSON export");

    assert(errors.length === 0, "browser errors: " + errors.join("; "));
    console.log("ok   no browser console/page errors");
    console.log("All browser smoke tests passed (" + fixturePaths.length + " synthetic fixtures).");
  } finally {
    await browser.close();
    server.close();
    fs.rmSync(tmp, { recursive: true, force: true });
  }
}

main().catch((err) => {
  console.error("FAIL " + (err.message || err));
  process.exit(1);
});
