/* Semantic field diff shared by the browser inspector and tools/mafia.js.
   Works on parsed Kaitai objects (debug build: _io + _debug) or plain nested
   values.  No DOM and no Node-only APIs. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.MafiaDiff = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  function isParsed(value) {
    return !!value && typeof value === "object" && !Array.isArray(value) &&
      !(value instanceof Uint8Array) && !!value._io;
  }

  function isBytes(value) {
    return value instanceof Uint8Array ||
      (typeof Buffer !== "undefined" && Buffer.isBuffer && Buffer.isBuffer(value));
  }

  function hexByte(n) {
    return (n < 16 ? "0" : "") + n.toString(16);
  }

  function bytesPreview(value) {
    var parts = [];
    var limit = Math.min(value.length, 32);
    for (var i = 0; i < limit; i++) parts.push(hexByte(value[i]));
    var text = parts.join(" ");
    if (value.length > limit) text += " \u2026";
    if (value.length !== limit) text += " (" + value.length + " bytes)";
    return text || "(0 bytes)";
  }

  function formatValue(entry) {
    if (!entry) return "\u2014";
    if (entry.kind === "array") return "[" + entry.value + "]";
    if (entry.kind === "bytes") return bytesPreview(entry.value);
    if (entry.kind === "number") {
      var v = entry.value;
      if (Object.is(v, -0)) return "-0";
      if (!isFinite(v)) return String(v);
      var text = String(v);
      if (Number.isInteger(v) && v >= 0 && v <= 0xffffffff) {
        text += " (0x" + v.toString(16) + ")";
      }
      return text;
    }
    if (entry.kind === "boolean") return entry.value ? "true" : "false";
    if (entry.kind === "bigint") return entry.value.toString();
    if (entry.kind === "string") {
      var s = JSON.stringify(entry.value);
      return s.length > 160 ? s.slice(0, 157) + "\u2026\"" : s;
    }
    if (entry.kind === "null") return "null";
    return String(entry.value);
  }

  function entryJSON(entry) {
    if (!entry) return null;
    return {
      value: formatValue(entry),
      kind: entry.kind,
      start: entry.start,
      end: entry.end,
    };
  }

  function makeEntry(path, value, start, end) {
    var kind;
    if (value === null || value === undefined) kind = "null";
    else if (isBytes(value)) kind = "bytes";
    else if (typeof value === "number") kind = "number";
    else if (typeof value === "string") kind = "string";
    else if (typeof value === "boolean") kind = "boolean";
    else if (typeof value === "bigint") kind = "bigint";
    else kind = "other";
    return {
      path: path,
      kind: kind,
      value: value,
      start: start,
      end: end,
    };
  }

  // Flatten the parsed tree into leaf entries plus array-length markers.
  function flatten(root, options) {
    options = options || {};
    var maxEntries = options.maxEntries || 500000;
    var maxDepth = options.maxDepth || 64;
    var entries = [];
    var byPath = new Map();
    var truncated = false;

    function add(entry) {
      if (entries.length >= maxEntries) {
        truncated = true;
        return false;
      }
      entries.push(entry);
      byPath.set(entry.path, entry);
      return true;
    }

    function emit(path, value, debug) {
      var start = debug && debug.start !== undefined ? debug.start : undefined;
      var end = debug && debug.end !== undefined ? debug.end : undefined;
      if (Array.isArray(value)) {
        if (!add({ path: path, kind: "array", value: value.length, start: start, end: end })) return;
        var baseMeta = debug && debug.arr ? debug.arr : null;
        for (var i = 0; i < value.length; i++) {
          var elemMeta = baseMeta ? baseMeta[i] : null;
          emit(path + "[" + i + "]", value[i], elemMeta);
          if (truncated) return;
        }
        return;
      }
      if (isParsed(value)) {
        walkObject(value, path);
        return;
      }
      add(makeEntry(path, value, start, end));
    }

    function walkObject(obj, prefix) {
      var keys;
      try { keys = Object.keys(obj); } catch (err) { return; }
      for (var k = 0; k < keys.length; k++) {
        if (truncated) return;
        var key = keys[k];
        if (key.charAt(0) === "_") continue;
        var value;
        try { value = obj[key]; } catch (err) { continue; }
        if (typeof value === "function" || value === undefined) continue;
        var childPath = prefix ? prefix + "." + key : key;
        var meta = obj._debug && obj._debug[key] ? obj._debug[key] : null;
        emit(childPath, value, meta);
      }
    }

    if (isParsed(root)) {
      walkObject(root, "");
    } else {
      emit("", root, null);
    }

    return {
      root: root,
      entries: entries,
      byPath: byPath,
      truncated: truncated,
    };
  }

  function sameEntry(a, b) {
    if (!a || !b) return false;
    if (a.kind !== b.kind) return false;
    if (a.kind === "bytes") {
      if (a.value.length !== b.value.length) return false;
      for (var i = 0; i < a.value.length; i++) {
        if (a.value[i] !== b.value[i]) return false;
      }
      return true;
    }
    if (typeof a.value === "number" && typeof b.value === "number") {
      return Object.is(a.value, b.value);
    }
    return a.value === b.value;
  }

  function diffRoots(aRoot, bRoot, options) {
    options = options || {};
    var fa = flatten(aRoot, options);
    var fb = flatten(bRoot, options);
    var changes = [];
    var counts = { changed: 0, added: 0, removed: 0, total: 0 };

    for (var i = 0; i < fa.entries.length; i++) {
      var ea = fa.entries[i];
      var eb = fb.byPath.get(ea.path);
      if (!eb) {
        changes.push({ path: ea.path, change: "removed", a: ea, b: null });
        counts.removed += 1;
      } else if (!sameEntry(ea, eb)) {
        changes.push({ path: ea.path, change: "changed", a: ea, b: eb });
        counts.changed += 1;
      }
    }
    for (var j = 0; j < fb.entries.length; j++) {
      var eb2 = fb.entries[j];
      if (!fa.byPath.has(eb2.path)) {
        changes.push({ path: eb2.path, change: "added", a: null, b: eb2 });
        counts.added += 1;
      }
    }
    counts.total = counts.changed + counts.added + counts.removed;

    return {
      changes: changes,
      counts: counts,
      entriesA: fa.entries.length,
      entriesB: fb.entries.length,
      truncated: !!(fa.truncated || fb.truncated),
    };
  }

  function byteDiff(a, b) {
    var min = Math.min(a.length, b.length);
    var changes = 0;
    var first = -1;
    var last = -1;
    for (var i = 0; i < min; i++) {
      if (a[i] !== b[i]) {
        changes += 1;
        if (first < 0) first = i;
        last = i;
      }
    }
    var extra = Math.abs(a.length - b.length);
    if (extra) {
      changes += extra;
      if (first < 0) first = min;
      last = Math.max(a.length, b.length) - 1;
    }
    return {
      identical: changes === 0 && a.length === b.length,
      changes: changes,
      first: first,
      last: last,
      lengthA: a.length,
      lengthB: b.length,
      delta: b.length - a.length,
    };
  }

  return {
    flatten: flatten,
    diffRoots: diffRoots,
    byteDiff: byteDiff,
    formatValue: formatValue,
    entryJSON: entryJSON,
    isParsed: isParsed,
    isBytes: isBytes,
  };
});
