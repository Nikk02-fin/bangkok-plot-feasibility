// Minimal ESRI shapefile reader for polygon (type 5) records and their dBASE attributes.
// Enough for 3D-GloBFP tiles: reads records whose bounding box meets a lng/lat box, without loading
// geometry for the rest. Spec: ESRI Shapefile Technical Description (July 1998); dBASE III header.
import { closeSync, openSync, readSync, fstatSync } from 'node:fs';


/**
 * Polygon records whose bbox intersects [minX, minY, maxX, maxY].
 * Returns [{ index, rings }], index is the 0-based record number (row in the .dbf), rings are [[x, y], ...].
 */
export function readPolygons(shpPath, box) {
  const fd = openSync(shpPath, 'r');
  const size = fstatSync(fd).size;
  const out = [];
  let pos = 100; // after the main file header
  let index = 0;
  const head = Buffer.alloc(8 + 4 + 32);
  try {
    while (pos + 8 <= size) {
      readSync(fd, head, 0, head.length, pos);
      const contentBytes = head.readInt32BE(4) * 2;
      const type = head.readInt32LE(8);
      if (type === 5 || type === 15 || type === 25) {
        const [x0, y0, x1, y1] = [12, 20, 28, 36].map((o) => head.readDoubleLE(o));
        if (x1 >= box[0] && x0 <= box[2] && y1 >= box[1] && y0 <= box[3]) {
          const rec = Buffer.alloc(contentBytes);
          readSync(fd, rec, 0, contentBytes, pos + 8);
          const nParts = rec.readInt32LE(36);
          const nPoints = rec.readInt32LE(40);
          const parts = [];
          for (let k = 0; k < nParts; k++) parts.push(rec.readInt32LE(44 + 4 * k));
          const p0 = 44 + 4 * nParts;
          const rings = parts.map((start, k) => {
            const end = k + 1 < nParts ? parts[k + 1] : nPoints;
            const ring = [];
            for (let i = start; i < end; i++) ring.push([rec.readDoubleLE(p0 + 16 * i), rec.readDoubleLE(p0 + 16 * i + 8)]);
            return ring;
          });
          out.push({ index, rings });
        }
      }
      pos += 8 + contentBytes;
      index++;
    }
  } finally {
    closeSync(fd);
  }
  return { records: out, total: index };
}

/** dBASE fields: [{ name, type, length, decimals, offset }] plus record count and sizes. */
export function dbfHeader(dbfPath) {
  const fd = openSync(dbfPath, 'r');
  try {
    const h = Buffer.alloc(32);
    readSync(fd, h, 0, 32, 0);
    const count = h.readUInt32LE(4);
    const headerLen = h.readUInt16LE(8);
    const recordLen = h.readUInt16LE(10);
    const desc = Buffer.alloc(headerLen - 32);
    readSync(fd, desc, 0, desc.length, 32);
    const fields = [];
    let offset = 1; // deletion flag
    for (let p = 0; p + 32 <= desc.length && desc[p] !== 0x0d; p += 32) {
      const name = desc.subarray(p, p + 11).toString('latin1').replace(/\0.*$/, '');
      const f = { name, type: String.fromCharCode(desc[p + 11]), length: desc[p + 16], decimals: desc[p + 17], offset };
      fields.push(f);
      offset += f.length;
    }
    return { count, headerLen, recordLen, fields };
  } finally {
    closeSync(fd);
  }
}

/** Attribute rows for the given record indices, as objects of trimmed strings (numbers for N and F). */
export function readRows(dbfPath, indices) {
  const { headerLen, recordLen, fields } = dbfHeader(dbfPath);
  const fd = openSync(dbfPath, 'r');
  const rows = new Map();
  const buf = Buffer.alloc(recordLen);
  try {
    for (const i of indices) {
      readSync(fd, buf, 0, recordLen, headerLen + i * recordLen);
      const row = {};
      for (const f of fields) {
        const raw = buf.subarray(f.offset, f.offset + f.length).toString('utf8').trim();
        row[f.name] = f.type === 'N' || f.type === 'F' ? (raw === '' ? null : Number(raw)) : raw;
      }
      rows.set(i, row);
    }
  } finally {
    closeSync(fd);
  }
  return rows;
}

