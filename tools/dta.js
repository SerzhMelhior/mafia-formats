#!/usr/bin/env node
// DTA archive reader: decrypts the table and metadata, decompresses the
// blocks (LZ and WAV DPCM) and extracts the files.
const fs = require('fs');
const path = require('path');

const KEY_PAIRS = [
  [0xD8D0A975, 0x467ACDE0, 'A0/AB'],
  [0x3D98766C, 0xDE7009CD, 'A1'],
  [0x82A1C97B, 0x2D5085D4, 'A2'],
  [0x43876FEA, 0x900CDBA8, 'A3/A4/AC'],
  [0xDEAC5342, 0x760CE652, 'A5'],
  [0x64CD8D0A, 0x4BC97B2D, 'A6'],
  [0xD8DD8FAC, 0x5324ACE5, 'A8'],
  [0xD6FEA900, 0xCDB76CE6, 'A7'],
  [0x6FEE6324, 0xACDA4783, 'A9'],
  [0x5342760C, 0xEDEAC652, 'AA'],
];

const BLOCK_SIZE = 0x8000;
const BLOCK_COMPRESSED = 1;
const BLOCK_WAV = 8;

function keyBytes(key) {
  const b = Buffer.alloc(8);
  b.writeBigUInt64LE(BigInt.asUintN(64, key));
  return b;
}

function decrypt(buf, key) {
  const out = Buffer.from(buf);
  const kb = keyBytes(key);
  const chunks = Math.floor(out.length / 8);
  for (let i = 0; i < chunks * 8; i++) out[i] ^= kb[i & 7];
  for (let i = chunks * 8; i < out.length; i++) out[i] ^= kb[i - chunks * 8];
  return out;
}

function findKey(buf) {
  for (const [k1, k2, name] of KEY_PAIRS) {
    const key = (BigInt(k1) << 32n) | BigInt(k2);
    const h = decrypt(buf.slice(4, 20), key);
    const n = h.readUInt32LE(0);
    const off = h.readUInt32LE(4);
    const size = h.readUInt32LE(8);
    if (n > 0 && n < 2000000 && size === n * 28 && off + size === buf.length) {
      return { key, name, n, off, size };
    }
  }
  return null;
}

function lzDecompress(buf) {
  // buffer[0] is the block type (1). The stream starts at 1? rw_data's
  // Decompression is called with the whole block; buffer[0] is DTA_BLOCK_COMPRESSED.
  let out;
  if (!buf[0]) return Buffer.from(buf.slice(1));
  out = Buffer.allocUnsafe(buf.length * 8 + 0x10000);
  let position = 3;
  let flags = (buf[1] << 8) | buf[2];
  let bits = 16;
  let o = 0;
  while (position < buf.length) {
    if (!bits) {
      flags = (buf[position] << 8) | buf[position + 1];
      bits = 16;
      position += 2;
    }
    if (!(flags & 0x8000)) {
      out[o++] = buf[position++];
    } else {
      const offset = (buf[position] << 4) + (buf[position + 1] >> 4);
      if (!offset) {
        let count = ((buf[position + 1] << 8) + buf[position + 2] + 15) & 0xffff;
        count = (count + 1) & 0xffff;
        for (let i = 0; i < count; i++) out[o + i] = buf[position + 3];
        position += 4;
        o += count;
      } else {
        let count = ((buf[position + 1] & 0xF) + 2) & 0xffff;
        count = (count + 1) & 0xffff;
        for (let i = 0; i < count; i++) out[o + i] = out[o - offset + i];
        position += 2;
        o += count;
      }
    }
    flags = (flags << 1) & 0xffff;
    bits--;
  }
  return out.slice(0, o);
}

let WAV_TABLE;
function loadWavTable() {
  if (!WAV_TABLE) {
    WAV_TABLE = JSON.parse(fs.readFileSync(path.join(__dirname, 'dta_wav_table.json'), 'utf8'));
  }
}
function wavDecompress(buf, wavHeader) {
  loadWavTable();
  let dpcmType = 0;
  let position = 1;
  if (buf[0] === BLOCK_WAV + 4) dpcmType = 1;
  else if (buf[0] === BLOCK_WAV + 8) dpcmType = 2;
  else if (buf[0] === BLOCK_WAV + 12) dpcmType = 3;
  else if (buf[0] === BLOCK_WAV + 16) dpcmType = 4;
  else if (buf[0] === BLOCK_WAV + 20) dpcmType = 5;
  else if (buf[0] === BLOCK_WAV + 24) dpcmType = 6;
  let out = Buffer.allocUnsafe(buf.length * 4 + 0x1000);
  let d = 0;
  const hdr = buf.slice(1, 1 + 44);
  const same = wavHeader && hdr.readUInt32LE(0) === wavHeader.readUInt32LE(0) &&
    hdr.readUInt32LE(12) === wavHeader.readUInt32LE(12) &&
    hdr.readUInt32LE(36) === wavHeader.readUInt32LE(36);
  if (same) {
    hdr.copy(out, 0); d = 44; position = 45;
  }
  if (position >= buf.length) return out.slice(0, d);
  const wav = wavHeader || hdr;
  const channels = wav.readUInt16LE(22);
  const blockAlign = wav.readUInt16LE(32);
  if (Math.floor(blockAlign / channels) === 2) {
    if (channels === 2) {
      for (let i = 0; i < 4; i++) out[d++] = buf[position++];
      if (position < buf.length) {
        let left = out.readInt16LE(d - 4), right = out.readInt16LE(d - 2);
        const base = dpcmType * 128;
        while (position < buf.length) {
          let idx = buf[position] & 0x7f;
          left += (buf[position] & 0x80) ? -WAV_TABLE[base + idx] : WAV_TABLE[base + idx];
          out.writeInt16LE(left, d); d += 2; position++;
          idx = buf[position] & 0x7f;
          right += (buf[position] & 0x80) ? -WAV_TABLE[base + idx] : WAV_TABLE[base + idx];
          out.writeInt16LE(right, d); d += 2; position++;
        }
      }
    } else {
      for (let i = 0; i < 2; i++) out[d++] = buf[position++];
      if (position < buf.length) {
        let value = out.readInt16LE(d - 2);
        const base = dpcmType * 128;
        while (position < buf.length) {
          const idx = buf[position] & 0x7f;
          value += (buf[position] & 0x80) ? -WAV_TABLE[base + idx] : WAV_TABLE[base + idx];
          out.writeInt16LE(value, d); d += 2; position++;
        }
      }
    }
  } else {
    const r = lzDecompress(buf.slice(position));
    r.copy(out, d); d += r.length;
  }
  return out.slice(0, d);
}

function readArchive(file) {
  const buf = fs.readFileSync(file);
  const keyInfo = findKey(buf);
  if (!keyInfo) throw new Error('no known DTA key matched');
  const { key, n, off, size } = keyInfo;
  const table = decrypt(buf.slice(off, off + size), key);
  const files = [];
  for (let i = 0; i < n; i++) {
    const e = i * 28;
    const nameLen = table.readUInt16LE(e + 2);
    const headerOff = table.readUInt32LE(e + 4);
    const dataOff = table.readUInt32LE(e + 8);
    const head = decrypt(buf.slice(headerOff, headerOff + 32), key);
    const flags = head.readUInt32LE(24);
    const name = decrypt(buf.slice(headerOff + 32, headerOff + 32 + (flags & 0x7fff)), key).toString('latin1');
    files.push({
      name,
      size: head.readUInt32LE(16),
      blockCount: head.readUInt32LE(20),
      encrypted: (flags & 0x8000) !== 0,
      dataOff,
      head,
    });
  }
  return { buf, key, keyName: keyInfo.name, files };
}

function extractFile(arc, f) {
  const out = Buffer.allocUnsafe(f.size);
  let written = 0;
  let pos = f.dataOff;
  let wavHeader = null;
  for (let b = 0; b < f.blockCount && written < f.size; b++) {
    const hdr = arc.buf.readUInt32LE(pos);
    const compressedSize = hdr & 0xffff;
    let block = arc.buf.slice(pos + 4, pos + 4 + compressedSize);
    if (f.encrypted) block = decrypt(block, arc.key);
    if (block[0] === BLOCK_COMPRESSED) {
      const r = lzDecompress(block);
      r.copy(out, written); written += r.length;
    } else if (block[0] >= BLOCK_WAV) {
      // The first WAV header is encrypted even when the rest of the file is not.
      if (b === 0 && !f.encrypted && block.length >= 45) {
        decrypt(block.slice(1, 45), arc.key).copy(block, 1);
      }
      if (!wavHeader && block.length >= 45 && block.slice(1,5).toString('latin1') === 'RIFF') {
        wavHeader = Buffer.from(block.slice(1, 45));
      }
      const r = wavDecompress(block, wavHeader);
      r.copy(out, written); written += r.length;
    } else {
      block.copy(out, written, 1); written += block.length - 1;
    }
    pos += 4 + compressedSize;
  }
  return out.slice(0, Math.min(written, f.size));
}

function main() {
  const [cmd, file, outdir] = process.argv.slice(2);
  if (!cmd || !file) {
    console.error('usage: node tools/dta.js list|check|extract <archive> [outdir]');
    process.exit(2);
  }
  const arc = readArchive(file);
  if (cmd === 'list') {
    console.log(`key ${arc.keyName}, ${arc.files.length} files`);
    for (const f of arc.files) console.log(`${f.size}\t${f.blockCount}\t${f.encrypted ? 'E' : '-'}\t${f.name}`);
  } else if (cmd === 'check') {
    let bad = 0;
    for (const f of arc.files) {
      try {
        const data = extractFile(arc, f);
        if (data.length !== f.size) { console.log('SIZE', f.name, data.length, f.size); bad++; }
      } catch (e) { console.log('ERROR', f.name, e.message); bad++; }
    }
    console.log(`key ${arc.keyName}: ${arc.files.length} files, ${bad} bad`);
    process.exitCode = bad ? 1 : 0;
  } else if (cmd === 'extract') {
    if (!outdir) { console.error('extract needs an output directory'); process.exit(2); }
    let bad = 0;
    for (const f of arc.files) {
      try {
        const data = extractFile(arc, f);
        const dest = path.join(outdir, f.name.replace(/\\/g, path.sep));
        fs.mkdirSync(path.dirname(dest), { recursive: true });
        fs.writeFileSync(dest, data);
        if (data.length !== f.size) { console.log('SIZE', f.name, data.length, f.size); bad++; }
      } catch (e) { console.log('ERROR', f.name, e.message); bad++; }
    }
    console.log(`extracted ${arc.files.length} files, ${bad} bad`);
    process.exitCode = bad ? 1 : 0;
  } else {
    console.error('unknown command ' + cmd);
    process.exit(2);
  }
}

if (require.main === module) main();
module.exports = { readArchive, extractFile, lzDecompress, wavDecompress };
