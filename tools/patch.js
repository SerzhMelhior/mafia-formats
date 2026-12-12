#!/usr/bin/env node
// Script patch reader for PATCH\a1.bin .. a4.bin: parses the chunk, decodes
// the XORed change strings and lists or extracts the script sources.
const fs = require('fs');
const path = require('path');

function readChange(b, o, index) {
  const key = 0x85 + (index % 13);
  const strings = [];
  for (let k = 0; k < 4; k++) {
    const len = b.readUInt32LE(o);
    o += 4;
    const bytes = Buffer.from(b.slice(o, o + len));
    for (let i = 0; i < bytes.length; i++) bytes[i] ^= key;
    o += len;
    strings.push(bytes);
  }
  return { o, mission: strings[0], program: strings[1], frame: strings[2], source: strings[3] };
}

function readPatch(file) {
  const b = fs.readFileSync(file);
  if (b.length < 6) throw new Error('too short');
  const type = b.readUInt16LE(0);
  const size = b.readUInt32LE(2);
  if (type !== 0x64) throw new Error('type 0x' + type.toString(16) + ', expected 0x64');
  if (size !== b.length) throw new Error('size ' + size + ' != file ' + b.length);
  const changes = [];
  let o = 6;
  while (o < size) {
    const c = readChange(b, o, changes.length);
    if (c.o > size) throw new Error('change ' + changes.length + ' overruns');
    o = c.o;
    changes.push(c);
  }
  if (o !== size) throw new Error('end at ' + o + ', size ' + size);
  return { b, type, size, changes };
}

function text(buf) {
  const n = buf.indexOf(0);
  return buf.slice(0, n < 0 ? buf.length : n).toString('latin1');
}

function main() {
  const [cmd, file, arg] = process.argv.slice(2);
  if (!cmd || !file) {
    console.error('usage: node tools/patch.js list|check|extract <a1.bin> [outdir]');
    process.exit(2);
  }
  try {
    const p = readPatch(file);
    if (cmd === 'list') {
      console.log(`${path.basename(file)}: ${p.changes.length} changes, ${p.size} bytes`);
      for (let i = 0; i < p.changes.length; i++) {
        const c = p.changes[i];
        console.log(`${i}\t${JSON.stringify(text(c.mission))}\t${JSON.stringify(text(c.frame))}\tsource ${c.source.length}`);
      }
    } else if (cmd === 'check') {
      for (let i = 0; i < p.changes.length; i++) {
        if (p.changes[i].source.length === 0) throw new Error('change ' + i + ' has no source');
      }
      console.log(`ok ${path.basename(file)}: ${p.changes.length} changes, ${p.size} bytes`);
    } else if (cmd === 'extract') {
      const outdir = arg || path.join(path.dirname(file), path.basename(file, '.bin') + '_patch');
      fs.mkdirSync(outdir, { recursive: true });
      for (let i = 0; i < p.changes.length; i++) {
        const c = p.changes[i];
        const mission = text(c.mission).replace(/[\\/:*?"<>|]/g, '_') || 'mission';
        const frame = text(c.frame).replace(/[\\/:*?"<>|]/g, '_') || 'frame';
        fs.writeFileSync(path.join(outdir, `${i}_${mission}_${frame}.mps`), c.source.slice(0, c.source.length && c.source[c.source.length - 1] === 0 ? c.source.length - 1 : c.source.length));
      }
      console.log(`extracted ${p.changes.length} sources to ${outdir}`);
    } else {
      console.error('unknown command ' + cmd);
      process.exit(2);
    }
  } catch (e) {
    console.error(path.basename(file) + ': ' + e.message);
    process.exitCode = 1;
  }
}

if (require.main === module) main();
module.exports = { readPatch, text };
