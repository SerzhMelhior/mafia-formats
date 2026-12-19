/* Mafia file inspector: parses a dropped file with the generated Kaitai
   parsers and shows every field with its byte range, type, enum name and
   documentation.  Runs entirely in the page. */
(function () {
  "use strict";

  var FORMATS = (globalThis.MAFIA_FORMATS || []).slice();
  var PARSERS = globalThis.MafiaParsers;
  var KS = globalThis.KaitaiStream;
  var DIFF = globalThis.MafiaDiff;
  var CODE_CARDS = (globalThis.MAFIA_CODE_CARDS || []).slice();
  var META = globalThis.MAFIA_META || {};

  var state = {
    fileName: "",
    bytes: null,
    format: null,
    root: null,
    stream: null,
    consumed: 0,
    typeIndex: null,
    rows: 0,
    selected: null,
    search: [],
    detailsTab: "field",
    mode: "inspect",
    pendingField: null,
    pendingTab: null,
  };

  var diffState = {
    a: null,
    b: null,
    forcedFormat: "",
    diff: null,
    byteDiff: null,
    shown: 300,
    filter: "",
    error: null,
  };

  var scanState = {
    scanning: false,
    cancel: false,
    rootName: "",
    entries: [],
    files: [],
    summary: null,
    filter: "",
    status: "all",
    shown: 500,
    progress: "",
  };

  var $ = function (sel) { return document.querySelector(sel); };
  var el = function (tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text !== undefined) node.textContent = text;
    return node;
  };

  function escapeHtml(text) {
    return String(text).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function humanSize(n) {
    if (n < 1024) return n + " B";
    if (n < 1024 * 1024) return (n / 1024).toFixed(1) + " KiB";
    return (n / (1024 * 1024)).toFixed(2) + " MiB";
  }

  function hex(n, width) {
    var s = n.toString(16);
    while (s.length < (width || 2)) s = "0" + s;
    return s;
  }

  function offsetText(start, end) {
    if (start === undefined || start === null) return "";
    if (end === undefined || end === null) return "0x" + hex(start, 8);
    return "0x" + hex(start, 8);
  }

  function toast(message) {
    var node = $("#toast");
    node.textContent = message;
    node.classList.add("show");
    clearTimeout(toast.timer);
    toast.timer = setTimeout(function () { node.classList.remove("show"); }, 2200);
  }

  // ------------------------------------------------------------ deep links

  function readHashParams() {
    var raw = String(location.hash || "").replace(/^#/, "");
    var out = {};
    if (!raw) return out;
    try {
      var params = new URLSearchParams(raw);
      ["format", "field", "tab", "mode"].forEach(function (key) {
        var value = params.get(key);
        if (value) out[key] = value;
      });
    } catch (err) { /* ignore malformed hash */ }
    return out;
  }

  function updateHash() {
    if (!state.initialized) return;
    var params = new URLSearchParams();
    if (state.mode === "diff" || state.mode === "scan") {
      params.set("mode", state.mode);
    } else {
      var fmt = state.format || (state.linkedFormat ? formatByDir[state.linkedFormat] : null);
      if (fmt) params.set("format", fmt.dir);
      if (state.selected && state.selected.path) params.set("field", state.selected.path);
      else if (!state.format && state.pendingField) params.set("field", state.pendingField);
      if (state.detailsTab === "code" && (state.selected && state.selected.path || !state.format && state.pendingField)) {
        params.set("tab", "code");
      }
    }
    var hash = params.toString();
    var next = hash ? "#" + hash : "";
    if (location.hash === next) return;
    try {
      history.replaceState(null, "", location.pathname + location.search + next);
    } catch (err) {
      location.hash = hash;
    }
  }

  function copyText(text, message) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { toast(message || "copied"); },
        function () { fallbackCopy(text, message); }
      );
    } else {
      fallbackCopy(text, message);
    }
  }

  function downloadText(filename, text, mime) {
    var blob = new Blob([text], { type: mime || "text/plain" });
    var link = el("a");
    link.href = URL.createObjectURL(blob);
    link.download = filename;
    link.click();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
  }

  function selectByPath(path) {
    var segments = String(path || "").replace(/\[(\d+)\]/g, ".$1").split(".").filter(Boolean);
    if (!segments.length) return false;
    var scope = $("#tree");
    var row = null;
    for (var i = 0; i < segments.length; i++) {
      if (row) {
        if (!row.classList.contains("open") && row._expand) row._expand(true);
        scope = row.nextElementSibling;
        if (!scope) return false;
      }
      var label = /^\d+$/.test(segments[i]) ? "[" + segments[i] + "]" : segments[i];
      var rows = Array.prototype.slice.call(scope.children).filter(function (node) {
        return node.classList && node.classList.contains("row");
      });
      row = null;
      for (var j = 0; j < rows.length; j++) {
        var nm = rows[j].querySelector(".nm");
        if (nm && nm.textContent === label) { row = rows[j]; break; }
      }
      if (!row) return false;
    }
    if (!row) return false;
    row.click();
    if (row.scrollIntoView) row.scrollIntoView({ block: "center" });
    return true;
  }

  // ---------------------------------------------------------------- formats

  var formatByDir = {};
  FORMATS.forEach(function (f) { formatByDir[f.dir] = f; });

  function detectByName(name) {
    var lower = String(name).toLowerCase();
    return FORMATS.filter(function (f) {
      return (f.patterns || []).some(function (p) {
        try { return new RegExp(p, "i").test(lower); } catch (e) { return false; }
      });
    });
  }

  // An exact file-name pattern (e.g. rw_data.dll) beats a wildcard
  // (*.dll), which matters for PE32 wrappers with the same extension.
  function namedSpecificity(format, name) {
    var lower = String(name).toLowerCase();
    var best = 0;
    (format.patterns || []).forEach(function (p) {
      try {
        if (new RegExp(p, "i").test(lower)) {
          var score = p.indexOf(".*") === -1 ? 2 : 1;
          if (score > best) best = score;
        }
      } catch (e) { /* ignore invalid pattern */ }
    });
    return best;
  }

  function parserCount() {
    return FORMATS.filter(function (f) { return f.parser; }).length;
  }

  // ---------------------------------------------------------------- parsing

  function guardedStream(bytes, limit) {
    var stream = new KS(bytes);
    var reads = 0;
    return new Proxy(stream, {
      get: function (target, prop) {
        var value = target[prop];
        if (typeof value === "function") {
          return function () {
            reads += 1;
            if (reads > limit) throw new Error("read budget exceeded");
            return value.apply(target, arguments);
          };
        }
        return value;
      },
    });
  }

  function instantiate(format, stream) {
    var mod = PARSERS.get(format.parser);
    var Type = mod[format.parser];
    if (typeof Type !== "function") {
      throw new Error("parser class " + format.parser + " is missing");
    }
    var root = new Type(stream);
    root._read();
    return root;
  }

  function parseWith(format, bytes, guard) {
    var stream = guard ? guardedStream(bytes, 3000000) : new KS(bytes);
    var root = instantiate(format, stream);
    return { root: root, stream: stream, consumed: stream.pos };
  }

  function tryParse(format, bytes) {
    try {
      var result = parseWith(format, bytes, true);
      return {
        ok: true,
        format: format,
        consumed: result.consumed,
        root: result.root,
        stream: result.stream,
      };
    } catch (err) {
      return { ok: false, format: format, error: String((err && err.message) || err) };
    }
  }

  function identify(bytes, name) {
    var named = detectByName(name);
    var namedDirs = {};
    var namedScore = {};
    named.forEach(function (f) {
      namedDirs[f.dir] = true;
      namedScore[f.dir] = namedSpecificity(f, name);
    });
    var order = named.concat(
      FORMATS.filter(function (f) { return !namedDirs[f.dir]; })
    );
    var started = performance.now();
    var results = [];
    var tried = 0;
    for (var i = 0; i < order.length; i++) {
      var format = order[i];
      if (!format.parser) continue;
      if (performance.now() - started > 3500) break;
      tried += 1;
      var result = tryParse(format, bytes);
      if (!result.ok) continue;
      var full = result.consumed === bytes.length;
      result.full = full;
      result.ratio = bytes.length ? result.consumed / bytes.length : 1;
      result.score =
        (full ? 1000 : 0) +
        (namedDirs[format.dir] ? (namedScore[format.dir] === 2 ? 600 : 500) : 0) +
        (full ? 100 : result.ratio * 100);
      results.push(result);
    }
    results.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return a.format.dir.localeCompare(b.format.dir);
    });
    return { named: named, results: results, tried: tried };
  }

  // ------------------------------------------------------------ spec / docs

  function buildTypeIndex(format) {
    var spec = format.spec || {};
    var byName = {};
    var enums = {};
    function walk(type, prefix) {
      if (!type) return;
      if (type.enums) {
        Object.keys(type.enums).forEach(function (name) { enums[name] = type.enums[name]; });
      }
      if (type.types) {
        Object.keys(type.types).forEach(function (name) {
          var sub = type.types[name];
          byName[name] = sub;
          byName[prefix + name] = sub;
          walk(sub, prefix + name + ".");
        });
      }
    }
    walk(spec, "");
    return { byName: byName, enums: enums, root: spec };
  }

  function fieldDef(ctx, name) {
    if (!ctx) return null;
    if (ctx.seq) {
      var snake = toSnake(name);
      for (var i = 0; i < ctx.seq.length; i++) {
        var id = ctx.seq[i].id;
        if (id === name || id === snake) return ctx.seq[i];
      }
    }
    if (ctx.instances) {
      if (ctx.instances[name]) return ctx.instances[name];
      var inst = ctx.instances[toSnake(name)];
      if (inst) return inst;
    }
    return null;
  }

  // Spec ids are snake_case; Kaitai's JavaScript properties are camelCase.
  function toSnake(name) {
    return String(name).replace(/([a-z0-9])([A-Z])/g, "$1_$2").toLowerCase();
  }

  function toCamel(name) {
    return String(name).replace(/_([a-z0-9])/g, function (_, c) {
      return c.toUpperCase();
    });
  }

  function enumName(def, value) {
    if (!def || !def.enum || !state.typeIndex) return null;
    var map = state.typeIndex.enums[def.enum];
    if (!map) return null;
    return map[String(value)] || null;
  }

  function resolveChildType(ctx, def, parentObj) {
    if (!ctx || !def) return null;
    var type = def.type;
    if (type && typeof type === "object") {
      var on = type["switch-on"];
      var key;
      if (typeof on === "string" && parentObj) {
        key = parentObj[on];
        if (key === undefined) key = parentObj[toCamel(on)];
      }
      var cases = type.cases || {};
      if (key !== undefined && cases[String(key)] !== undefined) type = cases[String(key)];
      else if (cases._ !== undefined) type = cases._;
      else type = null;
    }
    if (typeof type !== "string") return null;
    return state.typeIndex.byName[type] || null;
  }

  function typeLabel(def) {
    if (!def || def.type === undefined || def.type === null) return "";
    if (typeof def.type === "string") return def.type;
    return "switch";
  }

  // --------------------------------------------------------------- rendering

  function isParsed(value) {
    return value && typeof value === "object" && value._io && value._debug;
  }

  function isBytes(value) {
    return value instanceof Uint8Array;
  }

  function bytesPreview(value) {
    var parts = [];
    for (var i = 0; i < Math.min(value.length, 12); i++) parts.push(hex(value[i]));
    return parts.join(" ") + (value.length > 12 ? " \u2026 (" + value.length + " bytes)" : "");
  }

  function asciiText(value) {
    var text = "";
    for (var i = 0; i < value.length; i++) {
      text += value[i] >= 0x20 && value[i] < 0x7f ? String.fromCharCode(value[i]) : ".";
    }
    return text;
  }

  function valueText(value, def) {
    if (value === null || value === undefined) return { text: "\u2014", cls: "err" };
    if (typeof value === "bigint") {
      return { text: value.toString() + " (0x" + value.toString(16) + ")", cls: "num" };
    }
    if (typeof value === "number") {
      if (!Number.isInteger(value)) return { text: String(value), cls: "num" };
      var text = String(value);
      if (value >= 0 && value <= 0xffffffff) text += " (0x" + value.toString(16) + ")";
      var name = enumName(def, value);
      if (name) text += " \u00b7 " + name;
      if (def && def.id === "tail_first" && value >= 0x20 && value < 0x7f) {
        text += " \u00b7 \"" + String.fromCharCode(value) + "\"";
      }
      return { text: text, cls: "num" };
    }
    if (typeof value === "boolean") return { text: value ? "true" : "false", cls: "bool" };
    if (typeof value === "string") return { text: JSON.stringify(value), cls: "str" };
    if (isBytes(value)) {
      var shown = bytesPreview(value);
      // The 4ds tail fields hold the "4EXT" magic; show them as text too.
      if (def && value.length &&
          (def.id === "tail_magic_rest" || def.id === "tail_after_pad")) {
        shown += ' \u00b7 "' + asciiText(value) + '"';
      }
      return { text: shown, cls: "" };
    }
    return { text: "", cls: "" };
  }

  function range(obj, key, index) {
    var debug = obj && obj._debug;
    if (!debug) return null;
    var entry = debug[key];
    if (!entry) return null;
    if (index !== undefined && entry.arr && entry.arr[index]) return entry.arr[index];
    return entry;
  }

  function addRow(container, depth, info) {
    state.rows += 1;
    var row = el("div", "row");
    row.style.paddingLeft = 8 + depth * 14 + "px";

    var toggle = el("span", "tw" + (info.expandable ? " has" : ""));
    row.appendChild(toggle);

    row.appendChild(el("span", "off", offsetText(info.start, info.end)));
    row.appendChild(
      el("span", "sz", info.start !== undefined && info.end !== undefined ? info.end - info.start + " B" : "")
    );
    row.appendChild(el("span", "nm", info.name));

    if (info.type) row.appendChild(el("span", "ty", info.type));
    var valueNode = el("span", "vl " + (info.valueCls || ""), info.value);
    row.appendChild(valueNode);

    row._info = info;
    row._depth = depth;

    container.appendChild(row);

    if (info.expandable) {
      var children = null;
      row._expand = function (force) {
        var open = row.classList.contains("open");
        if (!open && (force !== false)) {
          if (state.rows > 80000) {
            toast("row limit reached; expand branches one by one");
            return;
          }
          if (!children) {
            children = el("div", "children");
            row.parentNode.insertBefore(children, row.nextSibling);
            info.build(children, depth + 1);
          }
          children.style.display = "";
          row.classList.add("open");
        } else if (open && force !== true) {
          if (children) children.style.display = "none";
          row.classList.remove("open");
        }
      };
      toggle.addEventListener("click", function (event) {
        event.stopPropagation();
        row._expand();
      });
      row.addEventListener("dblclick", function (event) {
        event.preventDefault();
        row._expand();
      });
      if (info.auto) row._expand(true);
    }

    row.addEventListener("click", function () {
      selectRow(row);
    });
    return row;
  }

  function selectRow(row) {
    var previous = document.querySelector(".row.sel");
    if (previous) previous.classList.remove("sel");
    row.classList.add("sel");
    var info = row._info;
    state.selected = info;
    showDetails(info);
    if (info.start !== undefined) renderHex(info.start, info.end);
  }

  function showDetails(info) {
    state.selected = info;
    var box = $("#details");
    box.classList.remove("hidden");
    box.innerHTML = "";

    var head = el("div", "details-head");
    head.appendChild(el("div", "path", info.path || info.name));
    var linkBtn = el("button", "btn", "Copy link");
    linkBtn.title = "Copy a deep link to this field";
    linkBtn.addEventListener("click", function (event) {
      event.stopPropagation();
      updateHash();
      copyText(location.href, "Field link copied");
    });
    head.appendChild(linkBtn);
    box.appendChild(head);

    var tabs = el("div", "details-tabs");
    var fieldTab = el("button", "details-tab" + (state.detailsTab === "field" ? " active" : ""), "Field");
    var codeTab = el("button", "details-tab" + (state.detailsTab === "code" ? " active" : ""), "Code");
    fieldTab.addEventListener("click", function (event) {
      event.stopPropagation();
      state.detailsTab = "field";
      showDetails(info);
    });
    codeTab.addEventListener("click", function (event) {
      event.stopPropagation();
      state.detailsTab = "code";
      showDetails(info);
    });
    tabs.appendChild(fieldTab);
    tabs.appendChild(codeTab);
    box.appendChild(tabs);

    var body = el("div", "details-body");
    box.appendChild(body);
    if (state.detailsTab === "code") renderCodeDetails(body, info);
    else renderFieldDetails(body, info);
    updateHash();
  }

  function renderFieldDetails(box, info) {
    var grid = el("dl", "grid");
    function pair(label, value) {
      grid.appendChild(el("dt", "", label));
      grid.appendChild(el("dd", "", value));
    }
    pair("offset", info.start !== undefined ? "0x" + hex(info.start, 8) : "\u2014");
    pair(
      "size",
      info.start !== undefined && info.end !== undefined ? info.end - info.start + " bytes" : "\u2014"
    );
    if (info.type) pair("type", info.type);
    if (info.value) pair("value", info.value);
    if (info.def && info.def.enum) pair("enum", info.def.enum);
    box.appendChild(grid);

    if (info.def && info.def.doc) {
      box.appendChild(el("div", "doc", String(info.def.doc).trim()));
    }
  }

  // ------------------------------------------------------------ code tab

  function encodePath(filePath) {
    return String(filePath).split("/").map(encodeURIComponent).join("/");
  }

  function marvisHref(sourcePath, commit) {
    var file = String(sourcePath).replace(/^marvis-re:\s*/, "").trim();
    var kind = /\.[A-Za-z0-9]+$/.test(file) ? "blob" : "tree";
    var rev = commit || META.marvisCommit || "master";
    var base = String(META.marvisRepo || "https://github.com/Marvisak/mafia-re").replace(/\/$/, "");
    return base + "/" + kind + "/" + encodeURIComponent(rev) + "/" + encodePath(file);
  }

  function repoHref(filePath) {
    var base = String(META.repo || "https://github.com/SerzhMelhior/mafia-formats").replace(/\/$/, "");
    var branch = META.branch || "main";
    return base + "/blob/" + encodeURIComponent(branch) + "/" + encodePath(filePath);
  }

  function parseSourceRef(source) {
    var text = String(source);
    var marvis = /^marvis-re:\s*(.+)$/.exec(text);
    if (marvis) {
      var body = marvis[1].trim();
      var symbols = [];
      var paren = /^(.*?)\s*\(([^)]*)\)\s*$/.exec(body);
      var pathPart = paren ? paren[1].trim() : body;
      if (paren) {
        symbols = paren[2].split(",").map(function (s) { return s.trim(); }).filter(Boolean);
      }
      var paths = [];
      pathPart.replace(/\s+\/\s+/g, ",").split(";").forEach(function (group) {
        group.split(",").forEach(function (p) {
          p = p.trim();
          if (!p) return;
          if (p.indexOf("/") === -1 && p.indexOf("\\") === -1 && paths.length) {
            var prev = paths[paths.length - 1];
            var slash = Math.max(prev.lastIndexOf("/"), prev.lastIndexOf("\\"));
            if (slash >= 0) p = prev.slice(0, slash + 1) + p;
          }
          paths.push(p);
        });
      });
      return { kind: "marvis-re", text: text, paths: paths, symbols: symbols };
    }
    var bt = /^010:\s*(.+)$/.exec(text);
    if (bt) return { kind: "010", text: text, paths: [bt[1].trim()], symbols: [] };
    return { kind: "other", text: text, paths: [], symbols: [] };
  }

  function sourceHtml(source) {
    var ref = parseSourceRef(source);
    if (ref.kind === "marvis-re" && ref.paths.length) {
      var links = ref.paths.map(function (p) {
        return '<a href="' + escapeHtml(marvisHref(p)) + '" target="_blank" rel="noreferrer">' +
          escapeHtml(p) + "</a>";
      }).join(", ");
      var tail = "";
      if (ref.symbols.length) tail = " (" + escapeHtml(ref.symbols.join(", ")) + ")";
      return "marvis-re: " + links + tail;
    }
    if (ref.kind === "010" && ref.paths.length) {
      return '010: <a href="' + escapeHtml(repoHref(ref.paths[0])) +
        '" target="_blank" rel="noreferrer">' + escapeHtml(ref.paths[0]) + "</a>";
    }
    return escapeHtml(ref.text);
  }

  function fieldSnippet(def) {
    if (!def) return "# no Kaitai field definition for this value";
    var lines = [];
    var keys = [
      "id", "type", "size", "size-eos", "if", "repeat", "repeat-expr",
      "encoding", "terminator", "consume", "enum", "valid", "contents", "doc",
    ];
    keys.forEach(function (key) {
      var value = def[key];
      if (value === undefined) return;
      if (value && typeof value === "object") {
        lines.push(key + ": " + JSON.stringify(value, null, 2).replace(/\n/g, "\n  "));
      } else if (key === "doc") {
        lines.push(key + ": " + JSON.stringify(String(value)));
      } else {
        lines.push(key + ": " + String(value));
      }
    });
    return lines.join("\n");
  }

  function normalizeName(name) {
    return String(name || "").toLowerCase().replace(/[^a-z0-9]/g, "");
  }

  var GENERIC_FIELDS = {
    name: 1, type: 1, flags: 1, size: 1, id: 1, index: 1, count: 1,
    value: 1, data: 1, pos: 1, x: 1, y: 1, z: 1, version: 1, offset: 1,
    state: 1, on: 1, len: 1, length: 1, pad: 1, padding: 1, reserved: 1,
    extra: 1, unknown: 1, num: 1, time: 1, color: 1, matrix: 1,
  };

  function sourceFileStem(p) {
    var text = String(p || "").replace(/\\/g, "/");
    var slash = text.lastIndexOf("/");
    var dir = slash >= 0 ? text.slice(0, slash) : "";
    var base = slash >= 0 ? text.slice(slash + 1) : text;
    var dot = base.lastIndexOf(".");
    var stem = dot > 0 ? base.slice(0, dot) : base;
    return (dir ? dir + "/" : "") + stem;
  }

  function formatSourceIndex(format) {
    var key = format ? format.dir : "";
    state.sourceIndex = state.sourceIndex || {};
    if (key && state.sourceIndex[key]) return state.sourceIndex[key];
    var paths = [];
    var symbols = [];
    var files = [];
    ((format && format.sources) || []).forEach(function (source) {
      var ref = parseSourceRef(source);
      if (ref.kind === "marvis-re") {
        ref.paths.forEach(function (p) { paths.push(p); });
        ref.symbols.forEach(function (s) { symbols.push(s); });
      }
      files.push(ref);
    });
    var index = { paths: paths, symbols: symbols, files: files };
    if (key) state.sourceIndex[key] = index;
    return index;
  }

  function matchCodeCards(format, info) {
    var src = formatSourceIndex(format);
    var fieldName = info && info.def && info.def.id ? info.def.id : (info && info.name) || "";
    var fieldNorm = normalizeName(fieldName);
    var doc = info && info.def && info.def.doc ? String(info.def.doc) : "";
    var matches = [];
    for (var i = 0; i < CODE_CARDS.length; i++) {
      var card = CODE_CARDS[i];
      var reasons = [];
      var score = 0;
      var cardSource = card.source ? String(card.source).replace(/^marvis-re:\s*/, "").trim() : "";
      if (cardSource) {
        var cardStem = sourceFileStem(cardSource);
        var sourceMatch = src.paths.some(function (p) {
          var clean = String(p).replace(/\\/g, "/");
          return clean === cardSource || clean.indexOf(cardSource) !== -1 ||
            cardSource.indexOf(clean) !== -1 || sourceFileStem(clean) === cardStem;
        });
        if (sourceMatch) {
          reasons.push("format source");
          score += 100;
        }
      }
      var symbolMatch = src.symbols.some(function (sym) {
        var cls = String(sym).split("::")[0].trim();
        return cls && (cls === card.name || cls === card.symbol ||
          (card.name && cls === card.name) ||
          (card.symbol && cls === card.symbol));
      });
      if (symbolMatch) {
        reasons.push("source symbol");
        score += 90;
      }
      if (doc && card.name) {
        var nameRe = new RegExp("(^|[^A-Za-z0-9_])" + card.name.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "([^A-Za-z0-9_]|$)");
        if (nameRe.test(doc)) {
          reasons.push("doc");
          score += 80;
        }
      }
      var matchedFields = [];
      if (card.fields && fieldNorm && !GENERIC_FIELDS[fieldNorm] && fieldNorm.length >= 3) {
        for (var j = 0; j < card.fields.length; j++) {
          var f = card.fields[j];
          if (normalizeName(f.name) === fieldNorm) matchedFields.push(f);
        }
        if (matchedFields.length) {
          reasons.push("field name");
          score += 30;
        }
      }
      if (reasons.length) {
        matches.push({ card: card, reasons: reasons, score: score, matchedFields: matchedFields });
      }
    }
    matches.sort(function (a, b) {
      if (b.score !== a.score) return b.score - a.score;
      return String(a.card.name).localeCompare(String(b.card.name));
    });
    return { cards: matches.slice(0, 12), total: matches.length };
  }

  function renderCodeDetails(box, info) {
    var format = state.format;

    var defSection = el("div", "code-section");
    defSection.appendChild(el("h4", "", "Kaitai definition"));
    defSection.appendChild(el("pre", "codeblock", fieldSnippet(info.def)));
    box.appendChild(defSection);

    var cardSection = el("div", "code-section");
    cardSection.appendChild(el("h4", "", "Game code cards"));
    var found = matchCodeCards(format, info);
    if (!found.cards.length) {
      cardSection.appendChild(el("div", "code-line", "No Game.exe card matches this field directly; reader sources are below."));
    } else {
      found.cards.forEach(function (entry) {
        var card = entry.card;
        var node = el("div", "code-card");
        var head = el("div", "code-card-head");
        head.appendChild(el("strong", "", card.name || card.id || "card"));
        if (card.kind) head.appendChild(el("span", "badge", card.kind));
        if (card.address) head.appendChild(el("code", "", card.address));
        entry.reasons.forEach(function (reason) {
          head.appendChild(el("span", "badge reason", reason));
        });
        node.appendChild(head);

        if (card.source) {
          var sourceLine = el("div", "code-line");
          var srcRef = parseSourceRef(card.source);
          var srcText = srcRef.kind === "other" ? srcRef.text : card.source;
          if (srcRef.kind === "marvis-re" && srcRef.paths.length) {
            sourceLine.innerHTML = "<b>source:</b> " +
              '<a href="' + escapeHtml(marvisHref(srcRef.paths[0])) + '" target="_blank" rel="noreferrer">' +
              escapeHtml(card.source) + "</a>" +
              (card.symbol ? " \u00b7 <b>symbol:</b> " + escapeHtml(card.symbol) : "");
          } else {
            sourceLine.innerHTML = "<b>source:</b> " + escapeHtml(srcText);
          }
          node.appendChild(sourceLine);
        }
        if (entry.matchedFields.length) {
          entry.matchedFields.forEach(function (f) {
            var line = el("div", "code-line");
            line.innerHTML = "<b>field:</b> <code>" + escapeHtml(f.name) + "</code>" +
              (f.offset ? " @ " + escapeHtml(String(f.offset)) : "") +
              (f.type ? " \u00b7 " + escapeHtml(String(f.type)) : "") +
              (f.description ? " \u2014 " + escapeHtml(String(f.description)) : "");
            node.appendChild(line);
          });
        } else if (card.fields && card.fields.length) {
          var sample = card.fields.slice(0, 4).map(function (f) { return f.name; }).join(", ");
          node.appendChild(el("div", "code-line", "fields: " + sample + (card.fields.length > 4 ? ", \u2026" : "")));
        }
        if (card.methods && card.methods.length) {
          var methods = card.methods.slice(0, 10).join(", ");
          node.appendChild(el("div", "code-line", "methods: " + methods + (card.methods.length > 10 ? ", \u2026" : "")));
        }
        if (card.notes) {
          var note = String(card.notes).trim();
          if (note.length > 260) note = note.slice(0, 257) + "\u2026";
          node.appendChild(el("div", "code-note", note));
        }
        cardSection.appendChild(node);
      });
      if (found.total > found.cards.length) {
        cardSection.appendChild(el("div", "code-line", "+" + (found.total - found.cards.length) + " more matching cards"));
      }
    }
    box.appendChild(cardSection);

    var sourceSection = el("div", "code-section");
    sourceSection.appendChild(el("h4", "", "Reader sources"));
    if (!format || !format.sources || !format.sources.length) {
      sourceSection.appendChild(el("div", "code-line", "No reader source references recorded for this format."));
    } else {
      var list = el("ul", "sources");
      format.sources.forEach(function (source) {
        var item = el("li");
        item.innerHTML = sourceHtml(source);
        list.appendChild(item);
      });
      sourceSection.appendChild(list);
    }
    box.appendChild(sourceSection);
  }

  function renderObject(obj, ctx, depth, container, parentPath) {
    if (depth > 64) return;
    var keys;
    try { keys = Object.keys(obj); } catch (err) { return; }
    keys.forEach(function (key) {
      if (key === "_io" || key === "_parent" || key === "_root" || key === "_debug") return;
      var value;
      try {
        value = obj[key];
      } catch (err) {
        addRow(container, depth, {
          name: key,
          type: "",
          value: "error: " + ((err && err.message) || err),
          valueCls: "err",
          path: parentPath + "." + key,
          expandable: false,
        });
        return;
      }
      if (typeof value === "function") return;
      var def = fieldDef(ctx, key);
      var label = typeLabel(def);
      var path = parentPath ? parentPath + "." + key : key;
      var debug = range(obj, key);

      if (isParsed(value)) {
        var childCtx = resolveChildType(ctx, def, obj);
        addRow(container, depth, {
          name: key,
          type: label || "struct",
          value: "{ \u2026 }",
          valueCls: "",
          start: debug ? debug.start : undefined,
          end: debug ? debug.end : undefined,
          def: def,
          path: path,
          expandable: true,
          auto: depth < 2,
          build: function (target, childDepth) {
            renderObject(value, childCtx, childDepth, target, path);
          },
        });
        return;
      }

      if (Array.isArray(value)) {
        var count = value.length;
        addRow(container, depth, {
          name: key,
          type: label,
          value: "[" + count + "]",
          valueCls: "",
          start: debug ? debug.start : undefined,
          end: debug ? debug.end : undefined,
          def: def,
          path: path,
          expandable: count > 0,
          auto: depth < 2 && count > 0 && (count <= 24 || (depth === 0 && count <= 200)),
          build: function (target, childDepth) {
            renderArray(value, ctx, def, obj, childDepth, target, path, debug);
          },
        });
        return;
      }

      var shown = valueText(value, def);
      addRow(container, depth, {
        name: key,
        type: label,
        value: shown.text,
        valueCls: shown.cls,
        start: debug ? debug.start : undefined,
        end: debug ? debug.end : undefined,
        def: def,
        path: path,
        expandable: false,
      });
    });
  }

  function renderArray(items, ctx, def, parentObj, depth, container, parentPath, debug) {
    var childCtx = resolveChildType(ctx, def, parentObj);
    var shown = 0;

    function elementAt(index) {
      var value = items[index];
      var elemDebug = debug && debug.arr ? debug.arr[index] : null;
      var path = parentPath + "[" + index + "]";
      var elemType = def && typeof def.type === "string" ? def.type : "";
      var row;
      if (isParsed(value)) {
        row = addRow(container, depth, {
          name: "[" + index + "]",
          type: elemType || "struct",
          value: "{ \u2026 }",
          start: elemDebug ? elemDebug.start : undefined,
          end: elemDebug ? elemDebug.end : undefined,
          def: def,
          path: path,
          expandable: true,
          build: function (target, childDepth) {
            renderObject(value, childCtx, childDepth, target, path);
          },
        });
      } else {
        var shownValue = valueText(value, def);
        row = addRow(container, depth, {
          name: "[" + index + "]",
          type: elemType,
          value: shownValue.text,
          valueCls: shownValue.cls,
          start: elemDebug ? elemDebug.start : undefined,
          end: elemDebug ? elemDebug.end : undefined,
          def: def,
          path: path,
          expandable: false,
        });
      }
      return row;
    }

    function extend(before) {
      var end = Math.min(items.length, shown + 250);
      while (shown < end) {
        elementAt(shown++);
      }
      if (shown >= items.length) {
        before.remove();
        return;
      }
      before.querySelector(".nm").textContent = "\u2026 " + (items.length - shown) + " more";
    }

    var batch = Math.min(items.length, 250);
    while (shown < batch) elementAt(shown++);

    if (items.length > shown) {
      var more = addRow(container, depth, {
        name: "\u2026 " + (items.length - shown) + " more",
        type: "",
        value: "show next 250",
        path: parentPath,
        expandable: false,
      });
      more.style.color = "var(--accent)";
      more.style.cursor = "pointer";
      more.addEventListener("click", function (event) {
        event.stopPropagation();
        extend(more);
      });
    }
  }

  // -------------------------------------------------------------------- hex

  function renderHex(selStart, selEnd) {
    var bytes = state.bytes;
    if (!bytes) return;
    var pane = $("#hex");
    var size = bytes.length;
    if (!size) {
      pane.innerHTML = '<div class="hex-empty">empty file</div>';
      $("#hexTitle").textContent = "Hex view";
      return;
    }
    var windowSize = 768;
    var center = selStart === undefined ? 0 : selStart;
    var start = Math.max(0, Math.floor((center - windowSize / 2) / 16) * 16);
    if (start + windowSize > size) start = Math.max(0, size - windowSize);
    start -= start % 16;
    var end = Math.min(size, start + windowSize);

    $("#hexTitle").textContent =
      "0x" + hex(start, 8) + " \u2013 0x" + hex(end, 8) + " / 0x" + hex(size, 8);

    var html = [];
    for (var offset = start; offset < end; offset += 16) {
      var row = [];
      var ascii = [];
      for (var i = 0; i < 16; i++) {
        var at = offset + i;
        if (at >= end) {
          row.push('<span class="b z">  </span>');
          ascii.push(" ");
          continue;
        }
        var value = bytes[at];
        var hot = selStart !== undefined && at >= selStart && at < (selEnd === undefined ? selStart + 1 : selEnd);
        var cls = "b" + (value === 0 ? " z" : "") + (hot ? " hl" : "");
        row.push('<span class="' + cls + '">' + hex(value) + "</span>");
        ascii.push(
          '<span class="' + cls + '">' +
            escapeHtml(value >= 32 && value < 127 ? String.fromCharCode(value) : ".") +
          "</span>"
        );
      }
      html.push(
        '<div class="hex-row"><span class="addr">' + hex(offset, 8) + "</span>" +
        '<span class="by">' + row.join(" ") + "</span>" +
        '<span class="asc">' + ascii.join("") + "</span></div>"
      );
    }
    pane.innerHTML = html.join("");

    if (state.selected && state.selected.start !== undefined) {
      var rowHeight = 18;
      var offsetInView = Math.floor((selStart - start) / 16) * rowHeight;
      pane.scrollTop = Math.max(0, offsetInView - pane.clientHeight / 3);
    } else {
      pane.scrollTop = 0;
    }
  }

  // --------------------------------------------------------------- summary

  // Format-specific facts that are easier to read than the raw tree.  Kept
  // small and data-driven so a missing optional block never breaks the page.
  function summaryLines(format, result) {
    var lines = [];
    var root = result.root;
    if (!root) return lines;
    if (format.dir !== "4ds") return lines;

    var ext = root.extendedSkin;
    if (ext) {
      var lods = 0;
      var rows = 0;
      var extras = 0;
      var withExtras = 0;
      (ext.frames || []).forEach(function (frame) {
        (frame.lods || []).forEach(function (lod) {
          lods += 1;
          (lod.vertices || []).forEach(function (vertex) {
            var n = vertex.numInfluences || 0;
            if (n > 0) {
              withExtras += 1;
              if (n > extras) extras = n;
            }
            rows += 1;
          });
        });
      });
      lines.push(
        "<b>4DSExtender:</b> " + ext.numFrames + " frame(s) &middot; " +
        lods + " LOD(s) &middot; " + withExtras + "/" + rows +
        " vertex row(s) with extras &middot; up to " + extras +
        " extra influence(s)"
      );
      lines.push(
        "Read by <code>four_weights.asi</code>; the retail 1.2 engine stops " +
        "before this block."
      );
      return lines;
    }

    var marked = false;
    (root.nodes || []).forEach(function (node) {
      if (node.frameType === 1 && node.visualFlags && (node.visualFlags[0] & 1)) {
        marked = true;
      }
    });
    if (marked) {
      lines.push(
        "<b>4DSExtender marker</b> is set, but no <code>4EXT</code> block follows."
      );
    }
    return lines;
  }

  function showSummary(format, result) {
    var box = $("#summary");
    box.innerHTML = "";
    var titleRow = el("div", "title-row");
    titleRow.appendChild(el("h2", "", format.name));
    titleRow.appendChild(el("span", "badge", format.id));
    if (format.status) titleRow.appendChild(el("span", "badge green", format.status));
    if (format.coverage && typeof format.coverage.percent === "number") {
      titleRow.appendChild(el(
        "span",
        "badge " + (format.coverage.percent === 100 ? "green" : "orange"),
        "format " + format.coverage.percent + "%"
      ));
    }
    if (format.dir === "4ds" && result.root && result.root.extendedSkin) {
      titleRow.appendChild(el("span", "badge orange", "4DSExtender"));
    }
    box.appendChild(titleRow);

    var sub = el("div", "sub");
    var parts = [];
    parts.push("<b>" + humanSize(state.bytes.length) + "</b>");
    if (result.consumed === state.bytes.length) {
      parts.push("<b>100%</b> of the file parsed");
    } else {
      parts.push(
        "<b>" + ((result.consumed / state.bytes.length) * 100).toFixed(1) + "%</b> parsed, " +
        humanSize(Math.max(0, state.bytes.length - result.consumed)) + " left"
      );
    }
    if (format.title) parts.push(escapeHtml(format.title));
    sub.innerHTML = parts.join(" &middot; ");
    box.appendChild(sub);

    summaryLines(format, result).forEach(function (line) {
      var extra = el("div", "sub");
      extra.innerHTML = line;
      box.appendChild(extra);
    });

    var toolbar = el("div", "toolbar");
    var expand = el("button", "btn", "Expand all");
    expand.addEventListener("click", expandAll);
    var collapse = el("button", "btn", "Collapse");
    collapse.addEventListener("click", function () {
      renderTree();
      toast("tree reset");
    });
    var copy = el("button", "btn", "Copy JSON");
    copy.addEventListener("click", function () { copyJson(); });
    var download = el("button", "btn", "Download JSON");
    download.addEventListener("click", function () { downloadJson(format); });
    toolbar.appendChild(expand);
    toolbar.appendChild(collapse);
    toolbar.appendChild(copy);
    toolbar.appendChild(download);
    box.appendChild(toolbar);
  }

  function renderTree() {
    var tree = $("#tree");
    tree.innerHTML = "";
    state.rows = 0;
    tree.classList.remove("hidden");
    if (!state.root) return;
    renderObject(state.root, state.typeIndex.root, 0, tree, "");
  }

  function expandAll() {
    var tree = $("#tree");
    var queue = Array.prototype.slice.call(tree.querySelectorAll(".row"));
    var expanded = 0;
    while (queue.length) {
      var row = queue.shift();
      if (row._expand && !row.classList.contains("open")) {
        row._expand(true);
        if (row.classList.contains("open")) {
          var box = row.nextElementSibling;
          if (box && box.classList.contains("children")) {
            queue = queue.concat(
              Array.prototype.slice.call(box.querySelectorAll(":scope > .row"))
            );
          }
        }
        expanded += 1;
        if (state.rows > 6000 || expanded > 4000) {
          toast("stopped at " + state.rows + " rows");
          return;
        }
      }
    }
  }

  function plainValue(value, depth) {
    if (value === null || value === undefined) return value;
    if (typeof value === "bigint") return value.toString();
    if (typeof value !== "object") return value;
    if (depth > 16) return "\u2026";
    if (value instanceof Uint8Array) {
      return Array.prototype.slice.call(value, 0, 64);
    }
    if (Array.isArray(value)) {
      return value.slice(0, 2000).map(function (item) { return plainValue(item, depth + 1); });
    }
    var out = {};
    Object.keys(value).forEach(function (key) {
      if (key.charAt(0) === "_") return;
      var item = value[key];
      if (typeof item === "function") return;
      try { out[key] = plainValue(item, depth + 1); } catch (err) { out[key] = null; }
    });
    return out;
  }

  function jsonText() {
    return JSON.stringify(plainValue(state.root, 0), null, 2);
  }

  function copyJson() {
    copyText(jsonText(), "JSON copied");
  }

  function fallbackCopy(text, message) {
    var area = el("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); toast(message || "copied"); }
    catch (err) { toast("copy failed"); }
    area.remove();
  }

  function downloadJson(format) {
    downloadText((state.fileName || format.dir) + ".json", jsonText(), "application/json");
  }

  // ---------------------------------------------------------- format info

  function showFormatInfo(format) {
    var box = $("#formatInfo");
    box.classList.remove("hidden");
    box.innerHTML = "";
    box.appendChild(el("div", "card-head", ""));
    box.firstChild.appendChild(el("span", "", format.name));

    if (format.coverage && typeof format.coverage.percent === "number") {
      var coverage = el("div", "format-notes");
      var coverageText = "<strong>Format coverage:</strong> " + format.coverage.percent + "%";
      if (format.coverage.gap) coverageText += " \u2014 " + escapeHtml(format.coverage.gap);
      coverage.innerHTML = coverageText;
      box.appendChild(coverage);
    }
    if (format.notes) {
      var notes = el("div", "format-notes");
      notes.textContent = String(format.notes).trim();
      box.appendChild(notes);
    }
    if (format.files && format.files.length) {
      var files = el("div", "format-notes");
      files.innerHTML = "<strong>Files:</strong> " + format.files.map(escapeHtml).join(", ");
      box.appendChild(files);
    }
    if (format.sources && format.sources.length) {
      var list = el("ul", "sources");
      format.sources.forEach(function (source) {
        var item = el("li");
        item.innerHTML = sourceHtml(source);
        list.appendChild(item);
      });
      box.appendChild(list);
    }
  }

  // -------------------------------------------------------------- matches

  function showMatches(info) {
    var box = $("#matches");
    box.innerHTML = "";
    if (!info.results.length) {
      box.appendChild(el("div", "sub", "No parser accepted this file."));
      return;
    }

    var namedDirs = {};
    info.named.forEach(function (f) { namedDirs[f.dir] = true; });
    var namedResults = info.results.filter(function (r) { return namedDirs[r.format.dir]; });
    var others = info.results.filter(function (r) { return !namedDirs[r.format.dir]; });
    var shown = namedResults.length ? namedResults : info.results.slice(0, 8);

    shown.forEach(function (result) {
      var button = el("button", "match" + (state.format && result.format.dir === state.format.dir ? " active" : ""));
      button.appendChild(el("span", "", result.format.dir));
      var detail = result.full
        ? "full"
        : (result.ratio * 100).toFixed(0) + "%";
      button.appendChild(el("span", "pct" + (result.full ? " full" : ""), detail));
      button.title = result.format.name + " \u2014 " + result.format.id;
      button.addEventListener("click", function () {
        loadFormat(result.format);
      });
      box.appendChild(button);
    });

    var extra = namedResults.length ? others.length : info.results.length - shown.length;
    if (extra > 0) {
      box.appendChild(el("div", "sub", "+" + extra + " other format" + (extra === 1 ? "" : "s") + " accept this file"));
    }
  }

  // --------------------------------------------------------------- actions

  function showParseError(format, message) {
    state.root = null;
    $("#tree").classList.add("hidden");
    $("#summary").innerHTML = "";
    $("#details").classList.add("hidden");
    $("#searchBox").classList.add("hidden");
    var box = el("div", "empty");
    box.appendChild(el("p", "", "This file does not parse as " + format.name + "."));
    box.appendChild(el("p", "muted", message));
    $("#summary").appendChild(box);
    if (state.bytes) renderHex(0, 1);
  }

  function loadFormat(format) {
    state.format = format;
    state.selected = null;
    state.typeIndex = buildTypeIndex(format);
    $("#formatSelect").value = format.dir;
    showFormatInfo(format);

    if (!format.parser) {
      showParseError(
        format,
        "This format has no Kaitai spec: it is a shared type library used by the other formats."
      );
      updateHash();
      return;
    }

    var result;
    try {
      result = parseWith(format, state.bytes, false);
    } catch (err) {
      showParseError(format, String((err && err.message) || err));
      updateHash();
      return;
    }

    state.root = result.root;
    state.stream = result.stream;
    state.consumed = result.consumed;

    showSummary(format, result);
    renderTree();
    $("#searchBox").classList.remove("hidden");
    $("#searchInput").value = "";
    $("#searchResults").innerHTML = "";
    $("#details").classList.add("hidden");
    renderHex(0, 1);
    Array.prototype.forEach.call(document.querySelectorAll(".match"), function (node) {
      node.classList.remove("active");
      if (node.firstChild && node.firstChild.textContent === format.dir) node.classList.add("active");
    });
    if (state.pendingTab === "code") state.detailsTab = "code";
    state.pendingTab = null;
    if (state.pendingField) {
      var path = state.pendingField;
      state.pendingField = null;
      selectByPath(path);
    }
    updateHash();
  }

  function clearFile() {
    state.fileName = "";
    state.bytes = null;
    state.format = null;
    state.root = null;
    state.typeIndex = null;
    state.consumed = 0;
    state.selected = null;
    state.pendingField = null;
    state.pendingTab = null;
    $("#fileCard").classList.add("hidden");
    $("#formatInfo").classList.add("hidden");
    $("#searchBox").classList.add("hidden");
    $("#matches").innerHTML = "";
    $("#tree").classList.add("hidden");
    $("#tree").innerHTML = "";
    $("#details").classList.add("hidden");
    $("#hex").innerHTML = "";
    $("#hexTitle").textContent = "Hex view";
    $("#summary").innerHTML =
      '<div class="empty"><p>Drop a file from your Mafia installation.</p>' +
      '<p class="muted">Models (<code>.4ds</code>, <code>.5ds</code>, <code>.6ds</code>), missions ' +
      '(<code>.chg</code>, <code>scene2.bin</code>), archives (<code>.dta</code>), tables and the rest. ' +
      "Nothing is uploaded: the parsers run in this tab.</p></div>";
    $("#formatSelect").value = "";
    state.detailsTab = "field";
    updateHash();
  }

  function loadFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      state.bytes = new Uint8Array(reader.result);
      state.fileName = file.name;
      state.root = null;
      state.format = null;
      state.selected = null;
      $("#fileName").textContent = file.name;
      $("#fileName").title = file.name;
      $("#fileSize").textContent = humanSize(state.bytes.length);
      $("#fileCard").classList.remove("hidden");
      $("#summary").innerHTML = '<div class="empty"><p>Identifying\u2026</p></div>';
      $("#tree").classList.add("hidden");
      $("#details").classList.add("hidden");

      setTimeout(function () {
        var info = identify(state.bytes, file.name);
        var best = info.results[0];
        if (state.linkedFormat) {
          var linked = formatByDir[state.linkedFormat];
          if (linked) {
            var linkedResult = info.results.find(function (r) { return r.format.dir === linked.dir; });
            if (linkedResult) best = linkedResult;
          }
          state.linkedFormat = null;
        }
        $("#fileGuess").textContent = best
          ? best.format.dir + (best.full ? " (full)" : " (" + Math.round(best.ratio * 100) + "%)")
          : detectByName(file.name).length
            ? "no parser"
            : "unknown";
        showMatches(info);
        if (best) {
          loadFormat(best.format);
        } else {
          $("#summary").innerHTML = "";
          var box = el("div", "empty");
          box.appendChild(el("p", "", "No parser accepted this file."));
          box.appendChild(el("p", "muted",
            "Pick a format on the left to force a parse, or check the hex view."));
          $("#summary").appendChild(box);
          $("#formatSelect").value = "";
          renderHex(0, 1);
        }
      }, 20);
    };
    reader.readAsArrayBuffer(file);
  }

  // ---------------------------------------------------------------- search

  function runSearch(query) {
    var results = $("#searchResults");
    results.innerHTML = "";
    var needle = String(query || "").trim().toLowerCase();
    if (!needle || !state.root) return;

    var hits = [];
    var visited = 0;
    var stack = [{ value: state.root, ctx: state.typeIndex.root, path: "" }];
    while (stack.length && hits.length < 80 && visited < 120000) {
      var item = stack.pop();
      visited += 1;
      var keys;
      try { keys = Object.keys(item.value); } catch (err) { continue; }
      for (var i = 0; i < keys.length && hits.length < 80; i++) {
        var key = keys[i];
        if (key.charAt(0) === "_") continue;
        var child;
        try { child = item.value[key]; } catch (err) { continue; }
        if (typeof child === "function") continue;

        var childPath = item.path ? item.path + "." + key : key;
        var def = fieldDef(item.ctx, key);
        if (key.toLowerCase().indexOf(needle) !== -1) {
          if (isParsed(child)) {
            hits.push({ path: childPath, def: def, kind: "object" });
          } else if (Array.isArray(child)) {
            hits.push({ path: childPath, def: def, kind: "array", count: child.length });
          } else {
            hits.push({ path: childPath, def: def, kind: "scalar", value: valueText(child, def).text });
          }
        }

        if (isParsed(child)) {
          stack.push({
            value: child,
            ctx: resolveChildType(item.ctx, def, item.value) || item.ctx,
            path: childPath,
          });
        } else if (Array.isArray(child) && child.length) {
          var elemCtx = resolveChildType(item.ctx, def, item.value) || item.ctx;
          for (var j = 0; j < child.length && j < 5000; j++) {
            if (isParsed(child[j])) {
              stack.push({ value: child[j], ctx: elemCtx, path: childPath + "[" + j + "]" });
            }
          }
        }
      }
    }

    hits.forEach(function (hit) {
      var suffix = "";
      if (hit.kind === "array") suffix = "[" + hit.count + "]";
      else if (hit.kind === "object") suffix = "{ \u2026 }";
      else if (hit.kind === "scalar") suffix = hit.value;
      var button = el("button", "result");
      button.innerHTML = escapeHtml(hit.path) +
        (suffix ? ' <span class="o">' + escapeHtml(suffix) + "</span>" : "");
      button.title = hit.path;
      button.addEventListener("click", function () { selectSearchHit(hit); });
      results.appendChild(button);
    });
    if (!hits.length) results.appendChild(el("div", "sub", "no match"));
    else if (hits.length >= 80) results.appendChild(el("div", "sub", "first 80 matches"));
  }

  function selectSearchHit(hit) {
    var found = findInTree(state.root, hit.path);
    if (!found) return;
    showDetails({
      name: found.name,
      path: hit.path,
      start: found.start,
      end: found.end,
      def: found.def,
      type: found.def ? typeLabel(found.def) : "",
      value: hit.kind === "scalar" ? hit.value : hit.kind === "array" ? "[" + hit.count + "]" : "{ \u2026 }",
    });
    if (found.start !== undefined) renderHex(found.start, found.end);
    var previous = document.querySelector(".row.sel");
    if (previous) previous.classList.remove("sel");
  }

  function findInTree(root, path) {
    var segments = path.replace(/\[(\d+)\]/g, ".$1").split(".").filter(Boolean);
    var current = root;
    var ctx = state.typeIndex.root;
    var parent = null;
    var parentKey = null;
    var index = null;
    var lastDef = null;
    for (var i = 0; i < segments.length; i++) {
      var segment = segments[i];
      if (/^\d+$/.test(segment)) {
        index = Number(segment);
        current = current[index];
      } else {
        parent = current;
        parentKey = segment;
        index = null;
        lastDef = fieldDef(ctx, segment);
        ctx = resolveChildType(ctx, lastDef, current) || ctx;
        current = current[segment];
      }
      if (current === undefined || current === null) return null;
    }
    var debug = parent && parent._debug ? parent._debug[parentKey] : null;
    var entry = null;
    if (debug) entry = index === null ? debug : debug.arr && debug.arr[index];
    return {
      name: parentKey,
      start: entry ? entry.start : undefined,
      end: entry ? entry.end : undefined,
      def: lastDef,
    };
  }

  // ---------------------------------------------------------- semantic diff

  function hasParser(format) {
    return !!(format && format.parser);
  }

  function identifyFast(bytes, name) {
    var named = detectByName(name).filter(hasParser);
    function rank(candidates) {
      var full = candidates.filter(function (r) { return r.ok && r.consumed === bytes.length; });
      if (full.length) {
        full.sort(function (a, b) {
          if (b.consumed !== a.consumed) return b.consumed - a.consumed;
          var spec = (b.specificity || 0) - (a.specificity || 0);
          if (spec) return spec;
          return a.format.dir.localeCompare(b.format.dir);
        });
        return full[0];
      }
      var ok = candidates.filter(function (r) { return r.ok; });
      if (ok.length) {
        ok.sort(function (a, b) {
          if (b.consumed !== a.consumed) return b.consumed - a.consumed;
          return (b.specificity || 0) - (a.specificity || 0);
        });
        return ok[0];
      }
      return candidates[0] || { ok: false, error: "no parser accepted this file" };
    }
    if (named.length) {
      var namedResults = named.map(function (format) {
        var r = tryParse(format, bytes);
        r.method = "extension";
        r.specificity = namedSpecificity(format, name);
        return r;
      });
      return rank(namedResults);
    }
    var all = [];
    for (var i = 0; i < FORMATS.length; i++) {
      var format = FORMATS[i];
      if (!hasParser(format)) continue;
      var r = tryParse(format, bytes);
      r.method = "trial parse";
      if (r.ok && r.consumed === bytes.length) return r;
      all.push(r);
    }
    return rank(all);
  }

  function formatSideMeta(side) {
    var item = diffState[side];
    if (!item || !item.bytes) return "No file loaded";
    var parts = [humanSize(item.bytes.length)];
    if (item.error) {
      parts.push("parse error");
    } else if (item.format) {
      var pct = item.bytes.length ? (item.consumed / item.bytes.length) * 100 : 100;
      parts.push(item.format.dir + " \u00b7 " + pct.toFixed(1) + "% parsed");
      if (item.detection === "forced") parts.push("forced");
    }
    return parts.join(" \u00b7 ");
  }

  function updateDiffSideCards() {
    ["a", "b"].forEach(function (side) {
      var item = diffState[side];
      var suffix = side.toUpperCase();
      var nameNode = $("#diffName" + suffix);
      var metaNode = $("#diffMeta" + suffix);
      if (!item || !item.bytes) {
        nameNode.textContent = "Drop or choose a file";
        nameNode.title = "";
        metaNode.textContent = "No file loaded";
        metaNode.title = "";
        return;
      }
      nameNode.textContent = item.name || "(unnamed)";
      nameNode.title = item.name || "";
      metaNode.textContent = formatSideMeta(side);
      metaNode.title = item.error || metaNode.textContent;
    });
  }

  function analyzeDiffSide(side, name, bytes) {
    var item = {
      name: name,
      bytes: bytes,
      format: null,
      root: null,
      consumed: 0,
      error: null,
      detection: null,
    };
    if (!bytes || !bytes.length) {
      item.error = "empty file";
      diffState[side] = item;
      updateDiffSideCards();
      updateDiff();
      return;
    }
    if (diffState.forcedFormat) {
      var forced = formatByDir[diffState.forcedFormat];
      if (!forced || !forced.parser) {
        item.error = "selected format has no Kaitai parser";
      } else {
        item.format = forced;
        item.detection = "forced";
        try {
          var parsed = parseWith(forced, bytes, false);
          item.root = parsed.root;
          item.consumed = parsed.consumed;
        } catch (err) {
          item.error = String((err && err.message) || err);
        }
      }
    } else {
      var found = identifyFast(bytes, name);
      item.detection = found && found.method ? found.method : null;
      if (found && found.ok) {
        item.format = found.format;
        item.root = found.root;
        item.consumed = found.consumed;
      } else {
        item.format = found && found.format ? found.format : null;
        item.error = found && found.error ? found.error : "no parser accepted this file";
      }
    }
    diffState[side] = item;
    updateDiffSideCards();
    updateDiff();
  }

  function computeDiff() {
    diffState.error = null;
    diffState.diff = null;
    diffState.byteDiff = null;
    var a = diffState.a;
    var b = diffState.b;
    if (!a || !b || !a.root || !b.root) return;
    if (a.format.dir !== b.format.dir) {
      diffState.error = "Different formats: A is " + a.format.id + ", B is " + b.format.id +
        ". Choose \u201cCompare as\u201d to force one format.";
      return;
    }
    if (!DIFF) {
      diffState.error = "Semantic diff module is not loaded.";
      return;
    }
    diffState.byteDiff = DIFF.byteDiff(a.bytes, b.bytes);
    diffState.diff = DIFF.diffRoots(a.root, b.root);
  }

  function updateDiff() {
    computeDiff();
    renderDiffSummary();
    renderDiffList();
  }

  function renderDiffSummary() {
    var box = $("#diffSummary");
    var list = $("#diffList");
    box.innerHTML = "";
    var a = diffState.a;
    var b = diffState.b;

    if (!a && !b) {
      box.innerHTML =
        '<div class="empty"><p>Drop two builds of the same file type to compare their fields.</p>' +
        '<p class="muted">Files stay in this tab.  Semantic diff compares parsed fields and also reports raw byte changes.</p></div>';
      list.classList.add("hidden");
      list.innerHTML = "";
      return;
    }
    if (!a || !b) {
      var which = !a ? "A" : "B";
      var loaded = a || b;
      var text = "Load File " + which + " to compare.";
      if (loaded.error) text = "File " + (a ? "A" : "B") + " failed to parse: " + loaded.error;
      else if (loaded.format) text += "  (" + (a ? "A" : "B") + ": " + loaded.format.dir + ")";
      box.innerHTML = '<div class="empty"><p>' + escapeHtml(text) + "</p></div>";
      list.classList.add("hidden");
      list.innerHTML = "";
      return;
    }
    if (a.error || b.error) {
      var msgs = [];
      if (a.error) msgs.push("A: " + a.error);
      if (b.error) msgs.push("B: " + b.error);
      box.innerHTML = '<div class="diff-err">' + msgs.map(escapeHtml).join("<br>") + "</div>";
      list.classList.add("hidden");
      list.innerHTML = "";
      return;
    }
    if (diffState.error) {
      box.innerHTML = '<div class="diff-err">' + escapeHtml(diffState.error) + "</div>";
      list.classList.add("hidden");
      list.innerHTML = "";
      return;
    }
    if (!diffState.diff) {
      box.innerHTML = '<div class="empty"><p>Parsing\u2026</p></div>';
      return;
    }

    var format = a.format;
    var header = el("div", "diff-header");
    header.appendChild(el("h3", "", format.name));
    header.appendChild(el("span", "badge", format.id));
    if (format.coverage && typeof format.coverage.percent === "number") {
      header.appendChild(el(
        "span",
        "badge " + (format.coverage.percent === 100 ? "green" : "orange"),
        "format " + format.coverage.percent + "%"
      ));
    }
    box.appendChild(header);

    var bd = diffState.byteDiff;
    var counts = diffState.diff.counts;
    var sub = el("div", "diff-sub");
    var delta = b.bytes.length - a.bytes.length;
    sub.innerHTML =
      "<b>" + a.name + "</b> (" + humanSize(a.bytes.length) + ") \u2192 " +
      "<b>" + b.name + "</b> (" + humanSize(b.bytes.length) + ", " +
      (delta === 0 ? "same size" : (delta > 0 ? "+" : "") + delta + " B") + ")";
    box.appendChild(sub);

    var grid = el("div", "diff-grid");
    grid.innerHTML =
      "<span>bytes changed: <b>" + bd.changes + "</b></span>" +
      "<span>fields changed: <b>" + counts.changed + "</b></span>" +
      "<span>added: <b>" + counts.added + "</b></span>" +
      "<span>removed: <b>" + counts.removed + "</b></span>" +
      "<span>parsed fields: <b>" + diffState.diff.entriesA + " / " + diffState.diff.entriesB + "</b></span>";
    box.appendChild(grid);

    if (a.consumed !== a.bytes.length || b.consumed !== b.bytes.length) {
      var warn = el("div", "diff-warn");
      var parts = [];
      if (a.consumed !== a.bytes.length) parts.push("A parsed " + a.consumed + "/" + a.bytes.length + " bytes");
      if (b.consumed !== b.bytes.length) parts.push("B parsed " + b.consumed + "/" + b.bytes.length + " bytes");
      warn.textContent = "Partial parse: " + parts.join("; ") + ".";
      box.appendChild(warn);
    }
    if (diffState.diff.truncated) {
      box.appendChild(el("div", "diff-warn", "Entry limit reached; only the first parsed fields were compared."));
    }
    if (counts.total === 0) {
      var note = bd.identical
        ? "Files are byte-for-byte identical."
        : "Parsed fields are identical; " + bd.changes + " raw byte(s) differ" +
          (bd.first >= 0 ? " (first at 0x" + hex(bd.first, 8) + ")" : "") + ".";
      box.appendChild(el("div", "diff-sub", note));
    } else if (bd.changes === 0) {
      box.appendChild(el("div", "diff-sub", "Raw bytes are identical (semantic comparison also sees no changes)."));
    }
  }

  function renderDiffList() {
    var list = $("#diffList");
    if (!diffState.diff || diffState.error || !diffState.a || !diffState.b ||
        diffState.a.error || diffState.b.error) {
      list.classList.add("hidden");
      list.innerHTML = "";
      return;
    }
    var changes = diffState.diff.changes;
    var needle = String(diffState.filter || "").trim().toLowerCase();
    var filtered = changes.filter(function (ch) {
      if (!needle) return true;
      if (ch.path.toLowerCase().indexOf(needle) !== -1) return true;
      var oldText = ch.a ? DIFF.formatValue(ch.a).toLowerCase() : "";
      var newText = ch.b ? DIFF.formatValue(ch.b).toLowerCase() : "";
      return oldText.indexOf(needle) !== -1 || newText.indexOf(needle) !== -1;
    });
    list.classList.remove("hidden");
    list.innerHTML = "";
    if (!filtered.length) {
      list.appendChild(el(
        "div",
        "diff-empty",
        changes.length ? "No changes match the filter." : "No semantic field differences."
      ));
      return;
    }
    var visible = Math.min(filtered.length, diffState.shown);
    for (var i = 0; i < visible; i++) {
      var ch = filtered[i];
      var row = el("div", "diff-row");
      var mark = ch.change === "changed" ? "~" : ch.change === "added" ? "+" : "-";
      row.appendChild(el("span", "diff-kind " + ch.change, mark));
      var pathNode = el("span", "diff-path", ch.path);
      pathNode.title = ch.path;
      row.appendChild(pathNode);
      var oldText = ch.a ? DIFF.formatValue(ch.a) : "\u2014";
      var newText = ch.b ? DIFF.formatValue(ch.b) : "\u2014";
      var oldNode = el("span", "diff-old", oldText);
      oldNode.title = oldText;
      row.appendChild(oldNode);
      var newNode = el("span", "diff-new", newText);
      newNode.title = newText;
      row.appendChild(newNode);
      var offs = [];
      if (ch.a && ch.a.start !== undefined) offs.push("A 0x" + hex(ch.a.start, 8));
      if (ch.b && ch.b.start !== undefined) offs.push("B 0x" + hex(ch.b.start, 8));
      row.appendChild(el("span", "diff-off", offs.join(" \u00b7 ")));
      list.appendChild(row);
    }
    if (filtered.length > visible) {
      var more = el("div", "diff-more", "\u2026 " + (filtered.length - visible) + " more \u2014 show next 300");
      more.addEventListener("click", function () {
        diffState.shown += 300;
        renderDiffList();
      });
      list.appendChild(more);
    }
  }

  function diffExportData() {
    if (!diffState.diff || !diffState.a || !diffState.b || diffState.a.error || diffState.b.error || diffState.error) {
      return null;
    }
    var a = diffState.a;
    var b = diffState.b;
    var fd = diffState.diff;
    var bd = diffState.byteDiff;
    var format = a.format;
    var maxChanges = 20000;
    var changes = fd.changes.slice(0, maxChanges).map(function (ch) {
      return {
        path: ch.path,
        change: ch.change,
        before: DIFF.entryJSON(ch.a),
        after: DIFF.entryJSON(ch.b),
      };
    });
    return {
      format: {
        id: format.id,
        dir: format.dir,
        name: format.name,
        coverage: format.coverage || null,
      },
      a: {
        name: a.name,
        size: a.bytes.length,
        parsedBytes: a.consumed,
        parsedPercent: a.bytes.length ? (a.consumed / a.bytes.length) * 100 : 100,
      },
      b: {
        name: b.name,
        size: b.bytes.length,
        parsedBytes: b.consumed,
        parsedPercent: b.bytes.length ? (b.consumed / b.bytes.length) * 100 : 100,
      },
      byteDiff: bd,
      counts: fd.counts,
      entriesA: fd.entriesA,
      entriesB: fd.entriesB,
      truncated: fd.truncated,
      changesTotal: fd.changes.length,
      changesTruncated: fd.changes.length > maxChanges,
      changes: changes,
    };
  }

  function diffJsonText() {
    var data = diffExportData();
    return data ? JSON.stringify(data, null, 2) : "";
  }

  function mdCell(value) {
    return String(value)
      .replace(/\|/g, "\\|")
      .replace(/\r?\n/g, " ")
      .replace(/`/g, "\\`");
  }

  function diffMarkdown() {
    var data = diffExportData();
    if (!data) return "";
    var lines = [];
    lines.push("# Semantic diff: " + data.a.name + " \u2192 " + data.b.name);
    lines.push("");
    lines.push("- **Format:** `" + data.format.id + "` (" + data.format.name + ")" +
      (data.format.coverage ? " \u00b7 coverage " + data.format.coverage.percent + "%" : ""));
    var delta = data.byteDiff.delta;
    lines.push("- **Sizes:** A " + data.a.size + " B, B " + data.b.size + " B (" +
      (delta === 0 ? "same size" : (delta > 0 ? "+" : "") + delta + " B") + ")");
    lines.push("- **Raw bytes changed:** " + data.byteDiff.changes);
    lines.push("- **Semantic fields:** " + data.counts.changed + " changed, " +
      data.counts.added + " added, " + data.counts.removed + " removed (parsed " +
      data.entriesA + " / " + data.entriesB + ")");
    if (data.truncated) {
      lines.push("- **Warning:** entry limit reached; comparison was truncated.");
    }
    if (data.a.parsedBytes !== data.a.size || data.b.parsedBytes !== data.b.size) {
      lines.push("- **Warning:** partial parse: A " + data.a.parsedBytes + "/" + data.a.size +
        " bytes, B " + data.b.parsedBytes + "/" + data.b.size + " bytes");
    }
    lines.push("");
    if (!data.changes.length) {
      lines.push("No semantic field differences.");
    } else {
      lines.push("| | Path | Before | After | Offsets |");
      lines.push("| --- | --- | --- | --- | --- |");
      data.changes.slice(0, 2000).forEach(function (ch) {
        var mark = ch.change === "changed" ? "~" : ch.change === "added" ? "+" : "-";
        var before = ch.before ? ch.before.value : "\u2014";
        var after = ch.after ? ch.after.value : "\u2014";
        var offsets = [];
        if (ch.before && ch.before.start !== undefined) offsets.push("A 0x" + hex(ch.before.start, 8));
        if (ch.after && ch.after.start !== undefined) offsets.push("B 0x" + hex(ch.after.start, 8));
        lines.push("| " + mark + " | `" + mdCell(ch.path) + "` | `" + mdCell(before) +
          "` | `" + mdCell(after) + "` | " + (offsets.length ? offsets.join(" \u00b7 ") : "\u2014") + " |");
      });
      if (data.changes.length > 2000) {
        lines.push("");
        lines.push("_\u2026 " + (data.changes.length - 2000) + " more change(s) not shown; download JSON for up to 20000._");
      } else if (data.changesTruncated) {
        lines.push("");
        lines.push("_\u2026 " + (data.changesTotal - data.changes.length) + " more change(s) omitted from the JSON export._");
      }
    }
    lines.push("");
    lines.push("---");
    lines.push("_Generated locally by the Mafia file inspector \u2014 no files were uploaded._");
    lines.push("");
    return lines.join("\n");
  }

  function diffExportName() {
    function clean(name) {
      return String(name || "file").replace(/[\\/:*?"<>|\s]+/g, "_").slice(0, 80);
    }
    var a = diffState.a ? clean(diffState.a.name) : "A";
    var b = diffState.b ? clean(diffState.b.name) : "B";
    return a + ".vs." + b + ".diff";
  }

  function requireDiffExport() {
    if (!diffExportData()) {
      toast("Load two parsed files with the same format to export a diff");
      return false;
    }
    return true;
  }

  function loadDiffFile(side, file) {
    if (!file) return;
    var reader = new FileReader();
    reader.onload = function () {
      var bytes = new Uint8Array(reader.result);
      var suffix = side.toUpperCase();
      $("#diffName" + suffix).textContent = file.name;
      $("#diffName" + suffix).title = file.name;
      $("#diffMeta" + suffix).textContent = humanSize(bytes.length) + " \u00b7 identifying\u2026";
      setTimeout(function () {
        analyzeDiffSide(side, file.name, bytes);
      }, 20);
    };
    reader.readAsArrayBuffer(file);
  }

  function clearDiff() {
    diffState.a = null;
    diffState.b = null;
    diffState.forcedFormat = "";
    diffState.diff = null;
    diffState.byteDiff = null;
    diffState.error = null;
    diffState.shown = 300;
    diffState.filter = "";
    $("#diffFormat").value = "";
    $("#diffInputA").value = "";
    $("#diffInputB").value = "";
    $("#diffFilter").value = "";
    $("#diffNameA").textContent = "Drop or choose a file";
    $("#diffNameB").textContent = "Drop or choose a file";
    $("#diffMetaA").textContent = "No file loaded";
    $("#diffMetaB").textContent = "No file loaded";
    updateDiff();
  }

  function reparseDiff() {
    if (diffState.a && diffState.a.bytes) {
      analyzeDiffSide("a", diffState.a.name, diffState.a.bytes);
    }
    if (diffState.b && diffState.b.bytes) {
      analyzeDiffSide("b", diffState.b.name, diffState.b.bytes);
    }
    if (!diffState.a && !diffState.b) updateDiff();
  }

  // ---------------------------------------------------------- folder scan

  var MAX_SCAN_BYTES = 128 * 1024 * 1024;

  function yieldToUI() {
    return new Promise(function (resolve) { setTimeout(resolve, 0); });
  }

  function scanEntryBase(item) {
    var file = item.file;
    var base = file && file.name ? file.name : String(item.path || "").split(/[\\/]/).pop();
    return {
      path: item.path || base,
      file: file,
      name: base,
      size: file ? file.size : 0,
      status: "unknown",
      format: null,
      consumed: 0,
      parsedPercent: 0,
      coverage: null,
      note: "",
    };
  }

  async function scanFileItem(item) {
    var entry = scanEntryBase(item);
    var file = item.file;
    if (!file) {
      entry.status = "error";
      entry.note = "missing File object";
      return entry;
    }
    var named = detectByName(entry.name).filter(hasParser);
    if (!named.length) {
      entry.note = detectByName(entry.name).length
        ? "format has no parser"
        : "no format pattern matches";
      return entry;
    }
    if (file.size > MAX_SCAN_BYTES) {
      entry.status = "skipped";
      entry.note = "larger than 128 MiB";
      return entry;
    }
    var bytes;
    try {
      var buffer = await file.arrayBuffer();
      bytes = new Uint8Array(buffer);
      entry.size = bytes.length;
    } catch (err) {
      entry.status = "error";
      entry.note = "read error: " + String((err && err.message) || err);
      return entry;
    }
    var found = identifyFast(bytes, entry.name);
    if (found && found.ok) {
      entry.format = found.format;
      entry.consumed = found.consumed;
      entry.parsedPercent = bytes.length ? (found.consumed / bytes.length) * 100 : 100;
      entry.coverage = found.format.coverage || null;
      if (found.consumed === bytes.length) {
        entry.status = "ok";
      } else {
        entry.status = "partial";
        entry.note = "unparsed bytes: " + (bytes.length - found.consumed);
      }
    } else {
      entry.format = found && found.format ? found.format : null;
      if (entry.format) entry.coverage = entry.format.coverage || null;
      entry.status = "error";
      entry.note = found && found.error ? found.error : "parse failed";
    }
    return entry;
  }

  function scanProgressText(done, total, currentPath) {
    if (scanState.cancel) return "Stopping\u2026";
    return "Scanning " + done + " / " + total + (currentPath ? " \u00b7 " + currentPath : "") + "\u2026";
  }

  function summarizeScan(entries) {
    var counts = { total: entries.length, ok: 0, partial: 0, error: 0, unknown: 0, skipped: 0 };
    var bytes = 0;
    var parsedBytes = 0;
    var byFormat = {};
    entries.forEach(function (entry) {
      counts[entry.status] = (counts[entry.status] || 0) + 1;
      bytes += entry.size || 0;
      parsedBytes += entry.consumed || 0;
      if (entry.format) {
        var key = entry.format.dir;
        var g = byFormat[key];
        if (!g) {
          g = byFormat[key] = {
            dir: key,
            id: entry.format.id,
            name: entry.format.name,
            coverage: entry.coverage || entry.format.coverage || null,
            total: 0, ok: 0, partial: 0, error: 0,
          };
        }
        g.total += 1;
        if (entry.status === "ok") g.ok += 1;
        else if (entry.status === "partial") g.partial += 1;
        else g.error += 1;
      }
    });
    return { counts: counts, bytes: bytes, parsedBytes: parsedBytes, byFormat: byFormat };
  }

  function updateScanControls() {
    $("#scanCancel").disabled = !scanState.scanning;
    $("#scanExport").disabled = scanState.scanning || !scanState.entries.length;
    $("#scanClear").disabled = scanState.scanning || !scanState.entries.length;
  }

  function renderScanDropCard() {
    var title = $("#scanDropTitle");
    var meta = $("#scanDropMeta");
    if (!scanState.files.length) {
      title.textContent = "Choose or drop a game folder";
      meta.textContent = "Files are matched by name and parsed locally; nothing is uploaded.";
      return;
    }
    title.textContent = (scanState.rootName || "folder") + " \u00b7 " + scanState.files.length + " file(s)";
    if (scanState.scanning) {
      meta.textContent = scanState.progress || "Scanning\u2026";
    } else if (scanState.summary) {
      var c = scanState.summary.counts;
      meta.textContent = humanSize(scanState.summary.bytes) + " \u00b7 " +
        c.ok + " ok, " + c.partial + " partial, " + c.error + " error, " +
        (c.unknown + c.skipped) + " skipped/unknown";
    } else {
      meta.textContent = "Ready to scan " + scanState.files.length + " file(s).";
    }
  }

  function renderScanSummary() {
    var box = $("#scanSummary");
    var list = $("#scanList");
    renderScanDropCard();
    $("#scanProgress").textContent = scanState.progress || "";
    box.innerHTML = "";
    if (!scanState.entries.length && !scanState.scanning) {
      box.innerHTML =
        '<div class="empty"><p>Scan a folder from your Mafia installation.</p>' +
        '<p class="muted">The inspector reports each file\'s format, parse status and documented coverage. Click a row to open it in Inspect.</p></div>';
      list.classList.add("hidden");
      list.innerHTML = "";
      return;
    }
    if (scanState.scanning && !scanState.entries.length) {
      box.innerHTML = '<div class="empty"><p>' + escapeHtml(scanState.progress || "Scanning\u2026") + "</p></div>";
      list.classList.add("hidden");
      list.innerHTML = "";
      return;
    }
    var summary = scanState.summary || summarizeScan(scanState.entries);
    var c = summary.counts;
    var header = el("div", "diff-header");
    header.appendChild(el("h3", "", "Folder scan" + (scanState.rootName ? ": " + scanState.rootName : "")));
    header.appendChild(el("span", "badge", c.total + " files"));
    if (c.ok) header.appendChild(el("span", "badge green", c.ok + " ok"));
    if (c.partial) header.appendChild(el("span", "badge orange", c.partial + " partial"));
    if (c.error) header.appendChild(el("span", "badge orange", c.error + " error"));
    if (c.unknown) header.appendChild(el("span", "badge", c.unknown + " unknown"));
    if (c.skipped) header.appendChild(el("span", "badge", c.skipped + " skipped"));
    box.appendChild(header);

    var sub = el("div", "diff-sub");
    sub.innerHTML = "<b>" + humanSize(summary.bytes) + "</b> total \u00b7 <b>" +
      humanSize(summary.parsedBytes) + "</b> parsed \u00b7 " + Object.keys(summary.byFormat).length +
      " format(s) recognized";
    box.appendChild(sub);

    var groups = Object.keys(summary.byFormat).map(function (key) { return summary.byFormat[key]; });
    groups.sort(function (a, b) {
      if (b.total !== a.total) return b.total - a.total;
      return a.dir.localeCompare(b.dir);
    });
    if (groups.length) {
      var table = el("table", "scan-table");
      table.innerHTML =
        "<thead><tr><th>Format</th><th class=\"num\">Files</th><th class=\"num\">OK</th>" +
        "<th class=\"num\">Partial</th><th class=\"num\">Error</th><th class=\"num\">Coverage</th></tr></thead>" +
        "<tbody>" + groups.map(function (g) {
          return "<tr><td>" + escapeHtml(g.dir) + "</td>" +
            "<td class=\"num\">" + g.total + "</td>" +
            "<td class=\"num\">" + g.ok + "</td>" +
            "<td class=\"num\">" + g.partial + "</td>" +
            "<td class=\"num\">" + g.error + "</td>" +
            "<td class=\"num\">" + (g.coverage && typeof g.coverage.percent === "number"
              ? g.coverage.percent + "%" : "\u2014") + "</td></tr>";
        }).join("") + "</tbody>";
      var wrap = el("div", "scan-table-wrap");
      wrap.appendChild(table);
      box.appendChild(wrap);
    }
  }

  function openScanEntry(entry) {
    if (!entry || !entry.file) return;
    setMode("inspect");
    loadFile(entry.file);
  }

  function renderScanList() {
    var list = $("#scanList");
    if (!scanState.entries.length) {
      list.classList.add("hidden");
      list.innerHTML = "";
      return;
    }
    var needle = String(scanState.filter || "").trim().toLowerCase();
    var status = scanState.status || "all";
    var filtered = scanState.entries.filter(function (entry) {
      if (status !== "all" && entry.status !== status) return false;
      if (!needle) return true;
      var haystack = [
        entry.path, entry.status, entry.note || "",
        entry.format ? entry.format.dir : "",
        entry.format ? entry.format.id : "",
        entry.format ? entry.format.name : "",
      ].join(" ").toLowerCase();
      return haystack.indexOf(needle) !== -1;
    });
    list.classList.remove("hidden");
    list.innerHTML = "";
    if (!filtered.length) {
      list.appendChild(el("div", "diff-empty", "No files match the filter."));
      return;
    }
    var visible = Math.min(filtered.length, scanState.shown);
    for (var i = 0; i < visible; i++) {
      var entry = filtered[i];
      var row = el("div", "scan-row");
      row.title = entry.note ? entry.path + " \u2014 " + entry.note : entry.path + " \u2014 click to inspect";
      row.appendChild(el("span", "sstatus " + entry.status, entry.status));
      row.appendChild(el("span", "spath", entry.path));
      row.appendChild(el("span", "ssize", humanSize(entry.size || 0)));
      row.appendChild(el("span", "sfmt", entry.format ? entry.format.dir : (entry.status === "unknown" ? "\u2014" : "unknown")));
      row.appendChild(el("span", "spct", entry.format ? entry.parsedPercent.toFixed(1) + "%" : "\u2014"));
      row.appendChild(el("span", "spct", entry.coverage && typeof entry.coverage.percent === "number"
        ? entry.coverage.percent + "%" : "\u2014"));
      row.addEventListener("click", function (item) {
        return function () { openScanEntry(item); };
      }(entry));
      list.appendChild(row);
    }
    if (filtered.length > visible) {
      var more = el("div", "diff-more", "\u2026 " + (filtered.length - visible) + " more \u2014 show next 500");
      more.addEventListener("click", function () {
        scanState.shown += 500;
        renderScanList();
      });
      list.appendChild(more);
    }
  }

  function renderScan() {
    renderScanSummary();
    renderScanList();
    updateScanControls();
  }

  function scanItemsFromFileList(fileList) {
    var items = [];
    for (var i = 0; i < fileList.length; i++) {
      var file = fileList[i];
      items.push({ file: file, path: file.webkitRelativePath || file.name });
    }
    items.sort(function (a, b) { return a.path.localeCompare(b.path); });
    return items;
  }

  function walkDroppedEntry(entry) {
    return new Promise(function (resolve) {
      if (!entry) { resolve([]); return; }
      if (entry.isFile) {
        entry.file(function (file) {
          resolve([{ file: file, path: String(entry.fullPath || file.name).replace(/^\/+/, "") }]);
        }, function () { resolve([]); });
        return;
      }
      if (entry.isDirectory) {
        var reader = entry.createReader();
        var all = [];
        function readBatch() {
          reader.readEntries(function (batch) {
            if (!batch.length) {
              Promise.all(all.map(walkDroppedEntry)).then(function (groups) {
                var out = [];
                groups.forEach(function (g) { out = out.concat(g); });
                resolve(out);
              });
              return;
            }
            all = all.concat(Array.prototype.slice.call(batch));
            readBatch();
          }, function () { resolve([]); });
        }
        readBatch();
        return;
      }
      resolve([]);
    });
  }

  function collectDroppedScanItems(dataTransfer) {
    var roots = [];
    if (dataTransfer && dataTransfer.items) {
      for (var i = 0; i < dataTransfer.items.length; i++) {
        var item = dataTransfer.items[i];
        var entry = item && item.webkitGetAsEntry ? item.webkitGetAsEntry() : null;
        if (entry) roots.push(entry);
      }
    }
    if (roots.length) {
      return Promise.all(roots.map(walkDroppedEntry)).then(function (groups) {
        var items = [];
        groups.forEach(function (g) { items = items.concat(g); });
        items.sort(function (a, b) { return a.path.localeCompare(b.path); });
        return items;
      });
    }
    return Promise.resolve(scanItemsFromFileList((dataTransfer && dataTransfer.files) || []));
  }

  async function startScan(items) {
    if (scanState.scanning) return;
    if (!items || !items.length) {
      toast("No files found in that folder");
      return;
    }
    scanState.scanning = true;
    scanState.cancel = false;
    scanState.entries = [];
    scanState.files = items;
    scanState.summary = null;
    scanState.filter = "";
    scanState.status = "all";
    scanState.shown = 500;
    scanState.progress = scanProgressText(0, items.length, "");
    scanState.rootName = items[0].path && items[0].path.indexOf("/") !== -1
      ? items[0].path.split("/")[0]
      : (items[0].path && items[0].path.indexOf("\\") !== -1
        ? items[0].path.split("\\")[0]
        : "dropped files");
    $("#scanFilter").value = "";
    $("#scanStatus").value = "all";
    renderScan();
    var lastPaint = 0;
    for (var i = 0; i < items.length; i++) {
      if (scanState.cancel) break;
      var entry = await scanFileItem(items[i]);
      if (scanState.cancel) break;
      scanState.entries.push(entry);
      var now = Date.now();
      if (i === 0 || i === items.length - 1 || now - lastPaint > 80 || i % 25 === 0) {
        lastPaint = now;
        scanState.progress = scanProgressText(i + 1, items.length, entry.path);
        scanState.summary = summarizeScan(scanState.entries);
        renderScanSummary();
        await yieldToUI();
      }
    }
    scanState.scanning = false;
    scanState.summary = summarizeScan(scanState.entries);
    scanState.progress = scanState.cancel
      ? "Scan stopped after " + scanState.entries.length + " of " + items.length + " files."
      : "Scanned " + scanState.entries.length + " file(s).";
    renderScan();
  }

  function clearScan() {
    if (scanState.scanning) return;
    scanState.entries = [];
    scanState.files = [];
    scanState.summary = null;
    scanState.rootName = "";
    scanState.filter = "";
    scanState.status = "all";
    scanState.shown = 500;
    scanState.progress = "";
    $("#scanFilter").value = "";
    $("#scanStatus").value = "all";
    $("#folderInput").value = "";
    renderScan();
  }

  function scanReportData() {
    var summary = scanState.summary || summarizeScan(scanState.entries);
    return {
      folder: scanState.rootName,
      generated: new Date().toISOString(),
      summary: {
        files: summary.counts.total,
        ok: summary.counts.ok,
        partial: summary.counts.partial,
        error: summary.counts.error,
        unknown: summary.counts.unknown,
        skipped: summary.counts.skipped,
        totalBytes: summary.bytes,
        parsedBytes: summary.parsedBytes,
        formats: Object.keys(summary.byFormat).map(function (key) {
          var g = summary.byFormat[key];
          return {
            format: g.id, dir: g.dir, name: g.name, coverage: g.coverage,
            files: g.total, ok: g.ok, partial: g.partial, error: g.error,
          };
        }),
      },
      files: scanState.entries.map(function (entry) {
        return {
          path: entry.path,
          size: entry.size,
          status: entry.status,
          format: entry.format ? {
            id: entry.format.id, dir: entry.format.dir, name: entry.format.name,
          } : null,
          parsedPercent: entry.parsedPercent,
          coverage: entry.coverage,
          note: entry.note || "",
        };
      }),
    };
  }

  function setMode(mode) {
    state.mode = mode;
    document.body.classList.toggle("mode-full", mode !== "inspect");
    document.body.classList.toggle("mode-diff", mode === "diff");
    document.body.classList.toggle("mode-scan", mode === "scan");
    Array.prototype.forEach.call(document.querySelectorAll(".mode-tab"), function (tab) {
      var active = tab.getAttribute("data-mode") === mode;
      tab.classList.toggle("active", active);
      tab.setAttribute("aria-selected", active ? "true" : "false");
    });
    $("#inspectView").classList.toggle("hidden", mode !== "inspect");
    $("#diffView").classList.toggle("hidden", mode !== "diff");
    $("#scanView").classList.toggle("hidden", mode !== "scan");
    updateHash();
  }

  // ------------------------------------------------------------------ init

  function init() {
    $("#statFormats").textContent = FORMATS.length;
    $("#statParsers").textContent = parserCount();

    var initial = readHashParams();
    if (initial.tab === "code") state.detailsTab = "code";
    if (initial.mode === "diff" || initial.mode === "scan") state.mode = initial.mode;
    if (initial.format && formatByDir[initial.format]) state.linkedFormat = initial.format;
    if (initial.field) state.pendingField = initial.field;

    var select = $("#formatSelect");
    var blank = el("option", "", "auto-detect");
    blank.value = "";
    select.appendChild(blank);
    var diffSelect = $("#diffFormat");
    FORMATS.forEach(function (format) {
      var label = format.dir + " \u2014 " + format.name;
      if (format.coverage && typeof format.coverage.percent === "number") {
        label += " (" + format.coverage.percent + "%)";
      }
      if (!format.parser) label += " (no parser)";
      var option = el("option", "", label);
      option.value = format.dir;
      select.appendChild(option);
      var diffOption = el("option", "", label);
      diffOption.value = format.dir;
      diffSelect.appendChild(diffOption);
    });

    if (state.linkedFormat && formatByDir[state.linkedFormat]) {
      var linkedFmt = formatByDir[state.linkedFormat];
      select.value = linkedFmt.dir;
      var hint = document.querySelector("#summary .empty p");
      if (hint) {
        hint.textContent = "Drop a " + linkedFmt.name + " file" +
          (state.pendingField ? " to open field " + state.pendingField : " to inspect it") + ".";
      }
    }

    select.addEventListener("change", function () {
      var format = formatByDir[select.value];
      if (!format || !state.bytes) return;
      loadFormat(format);
    });

    Array.prototype.forEach.call(document.querySelectorAll(".mode-tab"), function (tab) {
      tab.addEventListener("click", function () {
        setMode(tab.getAttribute("data-mode"));
      });
    });
    setMode(state.mode);

    var input = $("#fileInput");
    $("#drop").addEventListener("click", function () { input.click(); });
    $("#drop").addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        input.click();
      }
    });
    input.addEventListener("change", function () {
      if (input.files && input.files[0]) loadFile(input.files[0]);
      input.value = "";
    });

    ["a", "b"].forEach(function (side) {
      var suffix = side.toUpperCase();
      var zone = $("#diffDrop" + suffix);
      var fileInput = $("#diffInput" + suffix);
      zone.addEventListener("click", function () { fileInput.click(); });
      zone.addEventListener("keydown", function (event) {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          fileInput.click();
        }
      });
      fileInput.addEventListener("change", function () {
        if (fileInput.files && fileInput.files[0]) loadDiffFile(side, fileInput.files[0]);
        fileInput.value = "";
      });
      ["dragenter", "dragover"].forEach(function (type) {
        zone.addEventListener(type, function (event) {
          event.preventDefault();
          event.stopPropagation();
          zone.classList.add("over");
        });
      });
      ["dragleave", "drop"].forEach(function (type) {
        zone.addEventListener(type, function (event) {
          event.preventDefault();
          event.stopPropagation();
          if (type === "dragleave" && event.relatedTarget) return;
          zone.classList.remove("over");
          if (type === "drop") {
            var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
            if (file) loadDiffFile(side, file);
          }
        });
      });
    });

    diffSelect.addEventListener("change", function () {
      diffState.forcedFormat = diffSelect.value || "";
      diffState.shown = 300;
      reparseDiff();
    });
    $("#diffFilter").addEventListener("input", function () {
      diffState.filter = this.value;
      diffState.shown = 300;
      renderDiffList();
    });
    $("#diffSwap").addEventListener("click", function () {
      var tmp = diffState.a;
      diffState.a = diffState.b;
      diffState.b = tmp;
      diffState.shown = 300;
      updateDiffSideCards();
      updateDiff();
    });
    $("#diffClear").addEventListener("click", clearDiff);
    $("#diffCopyMd").addEventListener("click", function () {
      if (!requireDiffExport()) return;
      copyText(diffMarkdown(), "Markdown copied");
    });
    $("#diffDownloadMd").addEventListener("click", function () {
      if (!requireDiffExport()) return;
      downloadText(diffExportName() + ".md", diffMarkdown(), "text/markdown");
      toast("Diff report downloaded");
    });
    $("#diffCopyJson").addEventListener("click", function () {
      if (!requireDiffExport()) return;
      copyText(diffJsonText(), "JSON copied");
    });
    $("#diffDownloadJson").addEventListener("click", function () {
      if (!requireDiffExport()) return;
      downloadText(diffExportName() + ".json", diffJsonText(), "application/json");
      toast("Diff JSON downloaded");
    });

    var scanDrop = $("#scanDrop");
    var folderInput = $("#folderInput");
    scanDrop.addEventListener("click", function () { folderInput.click(); });
    scanDrop.addEventListener("keydown", function (event) {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        folderInput.click();
      }
    });
    folderInput.addEventListener("change", function () {
      if (folderInput.files && folderInput.files.length) {
        startScan(scanItemsFromFileList(folderInput.files));
      }
      folderInput.value = "";
    });
    ["dragenter", "dragover"].forEach(function (type) {
      scanDrop.addEventListener(type, function (event) {
        event.preventDefault();
        event.stopPropagation();
        scanDrop.classList.add("over");
      });
    });
    ["dragleave", "drop"].forEach(function (type) {
      scanDrop.addEventListener(type, function (event) {
        event.preventDefault();
        event.stopPropagation();
        if (type === "dragleave" && event.relatedTarget) return;
        scanDrop.classList.remove("over");
        if (type === "drop") {
          collectDroppedScanItems(event.dataTransfer).then(
            function (items) { startScan(items); },
            function (err) { toast("Folder read failed: " + String((err && err.message) || err)); }
          );
        }
      });
    });
    $("#scanFilter").addEventListener("input", function () {
      scanState.filter = this.value;
      scanState.shown = 500;
      renderScanList();
    });
    $("#scanStatus").addEventListener("change", function () {
      scanState.status = this.value;
      scanState.shown = 500;
      renderScanList();
    });
    $("#scanCancel").addEventListener("click", function () {
      if (!scanState.scanning) return;
      scanState.cancel = true;
      scanState.progress = "Stopping\u2026";
      renderScanSummary();
    });
    $("#scanExport").addEventListener("click", function () {
      if (!scanState.entries.length) return;
      downloadText((scanState.rootName || "folder") + "-scan.json",
        JSON.stringify(scanReportData(), null, 2), "application/json");
      toast("Scan report downloaded");
    });
    $("#scanClear").addEventListener("click", clearScan);

    ["dragenter", "dragover"].forEach(function (type) {
      window.addEventListener(type, function (event) {
        event.preventDefault();
        if (event.target && event.target.closest &&
            (event.target.closest("#diffView") || event.target.closest("#scanView"))) return;
        $("#drop").classList.add("over");
      });
    });
    ["dragleave", "drop"].forEach(function (type) {
      window.addEventListener(type, function (event) {
        event.preventDefault();
        if (type === "dragleave" && event.relatedTarget) return;
        $("#drop").classList.remove("over");
      });
    });
    window.addEventListener("drop", function (event) {
      event.preventDefault();
      if (event.target && event.target.closest &&
          (event.target.closest("#diffView") || event.target.closest("#scanView"))) return;
      var file = event.dataTransfer && event.dataTransfer.files && event.dataTransfer.files[0];
      if (file) loadFile(file);
    });

    $("#clearBtn").addEventListener("click", clearFile);

    $("#gotoOffset").addEventListener("keydown", function (event) {
      if (event.key !== "Enter" || !state.bytes) return;
      var text = String(this.value).trim().replace(/^0x/i, "");
      var offset = parseInt(text, 16);
      if (!isFinite(offset)) return;
      offset = Math.max(0, Math.min(state.bytes.length - 1, offset));
      renderHex(offset, offset + 1);
    });

    var searchTimer = null;
    $("#searchInput").addEventListener("input", function () {
      var value = this.value;
      clearTimeout(searchTimer);
      searchTimer = setTimeout(function () { runSearch(value); }, 120);
    });

    renderHex(0, 1);
    state.initialized = true;
    updateHash();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
