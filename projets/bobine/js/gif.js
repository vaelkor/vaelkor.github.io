/* Bobine — encodeur GIF animé maison (palette par coupe médiane, tramage ordonné, LZW) */
(function () {
  'use strict';
  const BB = window.BB;

  function palette(frames, n) {
    // échantillons
    const ech = [];
    const tot = frames.reduce((a, f) => a + f.data.length / 4, 0), pas = Math.max(1, Math.floor(tot / 120000));
    for (const f of frames) for (let i = 0; i < f.data.length; i += 4 * pas) ech.push((f.data[i] << 16) | (f.data[i + 1] << 8) | f.data[i + 2]);
    let boites = [ech];
    while (boites.length < n) {
      // coupe la boîte de plus grande étendue
      let bi = -1, be = -1, bc = 0;
      boites.forEach((b, i) => {
        if (b.length < 2) return;
        let mn = [255, 255, 255], mx = [0, 0, 0];
        for (const p of b) { const c = [p >> 16 & 255, p >> 8 & 255, p & 255]; for (let k = 0; k < 3; k++) { if (c[k] < mn[k]) mn[k] = c[k]; if (c[k] > mx[k]) mx[k] = c[k]; } }
        for (let k = 0; k < 3; k++) { const e = (mx[k] - mn[k]) * (k === 1 ? 1.2 : 1) * Math.sqrt(b.length); if (e > be) { be = e; bi = i; bc = k; } }
      });
      if (bi < 0) break;
      const b = boites[bi], sh = 16 - bc * 8;
      b.sort((x, y) => ((x >> sh) & 255) - ((y >> sh) & 255));
      const m = b.length >> 1;
      boites.splice(bi, 1, b.slice(0, m), b.slice(m));
    }
    const pal = boites.filter(b => b.length).map(b => { let r = 0, g = 0, bb = 0; for (const p of b) { r += p >> 16 & 255; g += p >> 8 & 255; bb += p & 255; } return [Math.round(r / b.length), Math.round(g / b.length), Math.round(bb / b.length)]; });
    while (pal.length < n) pal.push([0, 0, 0]);
    return pal;
  }

  const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function indexer(f, pal, cache) {
    const out = new Uint8Array(f.w * f.h), d = f.data;
    for (let y = 0, i = 0; y < f.h; y++) for (let x = 0; x < f.w; x++, i++) {
      const db = (BAYER[(y & 3) * 4 + (x & 3)] - 7.5) * 2.2;
      const r = BB.clamp(d[i * 4] + db, 0, 255), g = BB.clamp(d[i * 4 + 1] + db, 0, 255), b = BB.clamp(d[i * 4 + 2] + db, 0, 255);
      const key = ((r >> 3) << 10) | ((g >> 3) << 5) | (b >> 3);
      let idx = cache[key];
      if (idx < 0) {
        let best = 0, bd = 1e9; const rr = (r >> 3) * 8 + 4, gg = (g >> 3) * 8 + 4, bb2 = (b >> 3) * 8 + 4;
        for (let k = 0; k < pal.length; k++) { const p = pal[k], dr = p[0] - rr, dg = p[1] - gg, dbb = p[2] - bb2, dd = dr * dr * 2 + dg * dg * 4 + dbb * dbb * 3; if (dd < bd) { bd = dd; best = k; } }
        cache[key] = idx = best;
      }
      out[i] = idx;
    }
    return out;
  }

  function lzw(idx, minCode) {
    const out = []; let cur = 0, shift = 0;
    const clear = 1 << minCode, eoi = clear + 1;
    let next = eoi + 1, size = minCode + 1, table = new Map();
    const emit = c => { cur |= c << shift; shift += size; while (shift >= 8) { out.push(cur & 255); cur >>>= 8; shift -= 8; } };
    emit(clear);
    let ib = idx[0];
    for (let i = 1; i < idx.length; i++) {
      const k = idx[i], key = (ib << 8) | k, c = table.get(key);
      if (c === undefined) {
        emit(ib);
        if (next === 4096) { emit(clear); next = eoi + 1; size = minCode + 1; table = new Map(); }
        else { if (next >= (1 << size)) size++; table.set(key, next++); }
        ib = k;
      } else ib = c;
    }
    emit(ib); emit(eoi);
    if (shift > 0) out.push(cur & 255);
    return out;
  }

  BB.GIF = {
    async encoder(frames, delayCs, prog) {
      const w = frames[0].w, h = frames[0].h;
      const pal = palette(frames, 256);
      const parts = [];
      const hdr = [71, 73, 70, 56, 57, 97, w & 255, w >> 8, h & 255, h >> 8, 0xf7, 0, 0];
      parts.push(new Uint8Array(hdr));
      const gct = new Uint8Array(768); pal.forEach((p, i) => { gct[i * 3] = p[0]; gct[i * 3 + 1] = p[1]; gct[i * 3 + 2] = p[2]; });
      parts.push(gct);
      parts.push(new Uint8Array([0x21, 0xff, 0x0b, ...'NETSCAPE2.0'.split('').map(c => c.charCodeAt(0)), 3, 1, 0, 0, 0]));
      const cache = new Int16Array(32768).fill(-1);
      for (let fi = 0; fi < frames.length; fi++) {
        const f = frames[fi];
        parts.push(new Uint8Array([0x21, 0xf9, 4, 0x04, delayCs & 255, delayCs >> 8, 0, 0]));
        parts.push(new Uint8Array([0x2c, 0, 0, 0, 0, w & 255, w >> 8, h & 255, h >> 8, 0]));
        const data = lzw(indexer(f, pal, cache), 8);
        const blk = [8];
        for (let i = 0; i < data.length; i += 255) { const n = Math.min(255, data.length - i); blk.push(n); for (let j = 0; j < n; j++) blk.push(data[i + j]); }
        blk.push(0);
        parts.push(new Uint8Array(blk));
        if (prog) prog((fi + 1) / frames.length);
        if (fi % 3 === 2) await new Promise(r => setTimeout(r, 0));
      }
      parts.push(new Uint8Array([0x3b]));
      return new Blob(parts, { type: 'image/gif' });
    }
  };
})();
