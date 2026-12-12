#!/usr/bin/env node
// CHG reader: lists blocks and expands the car COMP/STCars payloads.
const fs = require('fs');
const path = require('path');

const COMP_MAGIC = 0x504d4f43;

function ramDecompress(src) {
  if (src.length < 13 || src.readUInt32LE(0) !== COMP_MAGIC) return null;
  const size = src.readUInt32LE(4);
  const packedSize = src.readUInt32LE(8);
  const esc = src[12];
  if (packedSize < 13 || packedSize > src.length) return null;
  const out = Buffer.allocUnsafe(size);
  let pos = 13, o = 0;
  while (pos < packedSize && o < size) {
    if (src[pos] === esc) {
      const c = src[pos + 1];
      const n = src[pos + 2];
      pos += 3;
      for (let j = 0; j < n && o < size; j++) out[o++] = c;
    } else {
      out[o++] = src[pos++];
    }
  }
  return { data: out.slice(0, o), size, packedSize, esc };
}

function readChg(file) {
  const buf = fs.readFileSync(file);
  const fileSign = buf.readUInt16LE(0);
  const fileSize = buf.readUInt32LE(2);
  const blocks = [];
  let off = 6;
  while (off + 6 <= fileSize) {
    const sign = buf.readUInt16LE(off);
    const size = buf.readUInt32LE(off + 2);
    if (size < 6 || off + size > buf.length) break;
    const body = buf.slice(off + 6, off + size);
    let type = null;
    if (sign === 100 || sign === 200 || sign === 400) {
      let p = 0;
      if (sign === 400) p += 4 + body.readUInt32LE(0);
      type = body.readUInt32LE(p);
    }
    blocks.push({ sign, size, type, body });
    off += size;
  }
  return { buf, fileSign, fileSize, blocks, appendix: buf.slice(fileSize) };
}

function carData(block) {
  const b = block.body;
  let p = 0;
  if (block.sign === 400) p += 4 + b.readUInt32LE(0);
  p += 4; // object/link type
  const version = b.readUInt32LE(p); p += 4;
  const compressedSize = b.readUInt32LE(p); p += 4;
  if (version !== 1) return { version, compressedSize, error: 'version != 1' };
  const comp = b.slice(p);
  const r = ramDecompress(comp);
  return { version, compressedSize, ...r };
}

function main() {
  const [cmd, file, outdir] = process.argv.slice(2);
  if (!cmd || !file) {
    console.error('usage: node tools/chg.js list|check|cars <file.chg> [outdir]');
    process.exit(2);
  }
  const chg = readChg(file);
  if (cmd === 'list') {
    console.log(`sign 0x${chg.fileSign.toString(16)}, ${chg.blocks.length} blocks, appendix ${chg.appendix.length} bytes`);
    for (const b of chg.blocks) console.log(`${b.sign}\t${b.size}\t${b.type === null ? '-' : b.type}`);
  } else if (cmd === 'check') {
    let cars = 0, bad = 0;
    for (const b of chg.blocks) {
      if ((b.sign === 200 || b.sign === 400) && b.type === 4) {
        cars++;
        const c = carData(b);
        if (c.error || !c.data || c.data.length !== c.size) { console.log('BAD CAR', path.basename(file), c); bad++; }
        else if (c.compressedSize !== c.packedSize) { console.log('SIZE MISMATCH', c.compressedSize, c.packedSize); bad++; }
      }
    }
    console.log(`${path.basename(file)}: ${chg.blocks.length} blocks, ${cars} cars, ${bad} bad`);
    process.exitCode = bad ? 1 : 0;
  } else if (cmd === 'cars') {
    if (!outdir) { console.error('cars needs an output directory'); process.exit(2); }
    fs.mkdirSync(outdir, { recursive: true });
    let n = 0;
    for (const b of chg.blocks) {
      if ((b.sign === 200 || b.sign === 400) && b.type === 4) {
        const c = carData(b);
        if (c.data) {
          fs.writeFileSync(path.join(outdir, `${path.basename(file)}.${n}.stcars`), c.data);
          n++;
        }
      }
    }
    console.log(`wrote ${n} STCars payloads`);
  } else {
    console.error('unknown command ' + cmd);
    process.exit(2);
  }
}

if (require.main === module) main();
module.exports = { readChg, carData, ramDecompress };
