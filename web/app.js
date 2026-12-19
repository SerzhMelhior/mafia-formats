/* Mafia file inspector: parses a dropped file with the generated Kaitai
   parsers and shows every field with its byte range, type, enum name and
   documentation.  Runs entirely in the page. */
(function () {
  "use strict";

  var FORMATS = (globalThis.MAFIA_FORMATS || []).slice();
  var PARSERS = globalThis.MafiaParsers;
  var KS = globalThis.KaitaiStream;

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
    named.forEach(function (f) { namedDirs[f.dir] = true; });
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
        (namedDirs[format.dir] ? 500 : 0) +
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
    var box = $("#details");
    box.classList.remove("hidden");
    box.innerHTML = "";

    box.appendChild(el("div", "path", info.path || info.name));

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
    var text = jsonText();
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        function () { toast("JSON copied"); },
        function () { fallbackCopy(text); }
      );
    } else {
      fallbackCopy(text);
    }
  }

  function fallbackCopy(text) {
    var area = el("textarea");
    area.value = text;
    area.style.position = "fixed";
    area.style.opacity = "0";
    document.body.appendChild(area);
    area.select();
    try { document.execCommand("copy"); toast("JSON copied"); }
    catch (err) { toast("copy failed"); }
    area.remove();
  }

  function downloadJson(format) {
    var blob = new Blob([jsonText()], { type: "application/json" });
    var link = el("a");
    link.href = URL.createObjectURL(blob);
    link.download = (state.fileName || format.dir) + ".json";
    link.click();
    setTimeout(function () { URL.revokeObjectURL(link.href); }, 1000);
  }

  // ---------------------------------------------------------- format info

  function sourceHtml(source) {
    var text = String(source);
    var marvis = /^marvis-re:([^\s)]+)/.exec(text);
    if (marvis) {
      var href = "https://github.com/Marvisak/mafia-re/blob/master/" + marvis[1];
      return '<a href="' + escapeHtml(href) + '" target="_blank" rel="noreferrer">' +
        escapeHtml(text) + "</a>";
    }
    return escapeHtml(text);
  }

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
    state.typeIndex = buildTypeIndex(format);
    $("#formatSelect").value = format.dir;
    showFormatInfo(format);

    if (!format.parser) {
      showParseError(
        format,
        "This format has no Kaitai spec: it is a shared type library used by the other formats."
      );
      return;
    }

    var result;
    try {
      result = parseWith(format, state.bytes, false);
    } catch (err) {
      showParseError(format, String((err && err.message) || err));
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
  }

  function clearFile() {
    state.fileName = "";
    state.bytes = null;
    state.format = null;
    state.root = null;
    state.typeIndex = null;
    state.consumed = 0;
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
  }

  function loadFile(file) {
    var reader = new FileReader();
    reader.onload = function () {
      state.bytes = new Uint8Array(reader.result);
      state.fileName = file.name;
      state.root = null;
      state.format = null;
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

  // ------------------------------------------------------------------ init

  function init() {
    $("#statFormats").textContent = FORMATS.length;
    $("#statParsers").textContent = parserCount();

    var select = $("#formatSelect");
    var blank = el("option", "", "auto-detect");
    blank.value = "";
    select.appendChild(blank);
    FORMATS.forEach(function (format) {
      var label = format.dir + " \u2014 " + format.name;
      if (format.coverage && typeof format.coverage.percent === "number") {
        label += " (" + format.coverage.percent + "%)";
      }
      if (!format.parser) label += " (no parser)";
      var option = el("option", "", label);
      option.value = format.dir;
      select.appendChild(option);
    });

    select.addEventListener("change", function () {
      var format = formatByDir[select.value];
      if (!format || !state.bytes) return;
      loadFormat(format);
    });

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

    ["dragenter", "dragover"].forEach(function (type) {
      window.addEventListener(type, function (event) {
        event.preventDefault();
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
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
