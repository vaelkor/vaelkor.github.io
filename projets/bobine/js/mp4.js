/* Bobine — multiplexeur MP4 maison (ISO BMFF, « faststart ») : H.264 (avc1) + AAC (mp4a) ou Opus */
(function () {
  'use strict';
  const BB = window.BB;
  const enc = new TextEncoder();

  function cat(parts) {
    let n = 0; for (const p of parts) n += p.length;
    const out = new Uint8Array(n); let o = 0;
    for (const p of parts) { out.set(p, o); o += p.length; }
    return out;
  }
  const u8 = v => new Uint8Array([v & 255]);
  const u16 = v => new Uint8Array([(v >> 8) & 255, v & 255]);
  const u24 = v => new Uint8Array([(v >> 16) & 255, (v >> 8) & 255, v & 255]);
  const u32 = v => { const b = new Uint8Array(4); new DataView(b.buffer).setUint32(0, v >>> 0); return b; };
  const i32 = v => { const b = new Uint8Array(4); new DataView(b.buffer).setInt32(0, v | 0); return b; };
  const u64 = v => { const b = new Uint8Array(8); const d = new DataView(b.buffer); d.setUint32(0, Math.floor(v / 4294967296)); d.setUint32(4, v >>> 0); return b; };
  const str = s => enc.encode(s);
  const zeros = n => new Uint8Array(n);
  function box(type, ...parts) { const body = cat(parts.flat()); return cat([u32(body.length + 8), str(type), body]); }
  function fbox(type, v, flags, ...parts) { return box(type, u8(v), u24(flags), ...parts); }
  const MATRIX = cat([u32(0x00010000), u32(0), u32(0), u32(0), u32(0x00010000), u32(0), u32(0), u32(0), u32(0x40000000)]);

  function rle(vals) { const out = []; for (const v of vals) { const l = out[out.length - 1]; if (l && l[1] === v) l[0]++; else out.push([1, v]); } return out; }
  function desc(tag, payload) { return cat([u8(tag), new Uint8Array([0x80, 0x80, 0x80, payload.length]), payload]); }

  const FREQS = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350];
  function asc(sr, ch) { const fi = Math.max(0, FREQS.indexOf(sr)); return new Uint8Array([(2 << 3) | (fi >> 1), ((fi & 1) << 7) | (ch << 3)]); }

  class Muxer {
    constructor(o) {
      this.o = o; this.v = []; this.a = []; this.vDesc = null; this.aDesc = null;
    }
    addVideo(chunk, meta) {
      const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d);
      if (meta && meta.decoderConfig && meta.decoderConfig.description && !this.vDesc) this.vDesc = new Uint8Array(meta.decoderConfig.description instanceof ArrayBuffer ? meta.decoderConfig.description : meta.decoderConfig.description.buffer.slice(meta.decoderConfig.description.byteOffset, meta.decoderConfig.description.byteOffset + meta.decoderConfig.description.byteLength));
      this.v.push({ data: d, ts: chunk.timestamp, dur: chunk.duration || 0, key: chunk.type === 'key' });
    }
    addAudio(chunk, meta) {
      const d = new Uint8Array(chunk.byteLength); chunk.copyTo(d);
      if (meta && meta.decoderConfig && meta.decoderConfig.description && !this.aDesc) { const ds = meta.decoderConfig.description; this.aDesc = new Uint8Array(ds instanceof ArrayBuffer ? ds : ds.buffer.slice(ds.byteOffset, ds.byteOffset + ds.byteLength)); }
      this.a.push({ data: d, ts: chunk.timestamp, dur: chunk.duration || 0 });
    }
    finish() {
      const o = this.o, VTS = 90000, fps = o.fps;
      const frameT = Math.round(VTS / fps);
      // --- vidéo : pts / dts / ctts
      const V = this.v, nV = V.length;
      const pts = V.map(s => Math.round(s.ts * VTS / 1e6));
      const sorted = pts.slice().sort((a, b) => a - b);
      let delay = 0;
      for (let i = 0; i < nV; i++) delay = Math.max(delay, sorted[i] - pts[i]);
      const dts = sorted.map(p => p - delay);
      const cto = pts.map((p, i) => p - dts[i]);
      const needCtts = cto.some(x => x !== 0);
      const vDur = dts.map((d, i) => i < nV - 1 ? dts[i + 1] - d : frameT);
      const vTotal = nV ? (dts[nV - 1] + frameT - dts[0]) : 0;
      // --- audio
      const A = this.a, ATS = o.audio ? o.audio.sampleRate : 48000;
      const aDur = A.map(s => s.dur ? Math.round(s.dur * ATS / 1e6) : (o.audio && o.audio.codec === 'opus' ? 960 : 1024));
      const aTotal = aDur.reduce((x, y) => x + y, 0);
      // --- ordre d'écriture entrelacé
      const items = [];
      V.forEach((s, i) => items.push({ t: dts[i] / VTS, v: true, i }));
      A.forEach((s, i) => items.push({ t: s.ts / 1e6, v: false, i }));
      items.sort((x, y) => x.t - y.t || (x.v ? -1 : 1));
      const ftyp = box('ftyp', str('isom'), u32(512), str('isom'), str('iso2'), str('avc1'), str('mp41'));
      const build = base => {
        const vOff = new Array(nV), aOff = new Array(A.length);
        let off = base;
        for (const it of items) { if (it.v) { vOff[it.i] = off; off += V[it.i].data.length; } else { aOff[it.i] = off; off += A[it.i].data.length; } }
        const movieDur = Math.max(vTotal / VTS, aTotal / ATS) * 1000;
        const traks = [];
        if (nV) {
          const avcC = box('avcC', this.vDesc || zeros(0));
          const avc1 = box('avc1', zeros(6), u16(1), u16(0), u16(0), zeros(12), u16(o.w), u16(o.h), u32(0x00480000), u32(0x00480000), u32(0), u16(1), zeros(32), u16(0x18), u16(0xffff), avcC,
            box('pasp', u32(1), u32(1)));
          const stts = rle(vDur); const stss = []; V.forEach((s, i) => { if (s.key) stss.push(i + 1); });
          const stbl = box('stbl',
            fbox('stsd', 0, 0, u32(1), avc1),
            fbox('stts', 0, 0, u32(stts.length), ...stts.map(([c, d]) => cat([u32(c), u32(d)]))),
            fbox('stss', 0, 0, u32(stss.length), ...stss.map(u32)),
            needCtts ? fbox('ctts', 0, 0, ...(() => { const r = rle(cto); return [u32(r.length), ...r.map(([c, d]) => cat([u32(c), u32(d)]))]; })()) : zeros(0),
            fbox('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)),
            fbox('stsz', 0, 0, u32(0), u32(nV), ...V.map(s => u32(s.data.length))),
            fbox('co64', 0, 0, u32(nV), ...vOff.map(u64)));
          const edts = delay ? box('edts', fbox('elst', 0, 0, u32(1), u32(Math.round(vTotal / VTS * 1000)), u32(delay), u32(0x00010000))) : zeros(0);
          traks.push(box('trak',
            fbox('tkhd', 0, 3, u32(0), u32(0), u32(1), u32(0), u32(Math.round(vTotal / VTS * 1000)), zeros(8), u16(0), u16(0), u16(0), u16(0), MATRIX, u32(o.w * 65536), u32(o.h * 65536)),
            edts,
            box('mdia',
              fbox('mdhd', 0, 0, u32(0), u32(0), u32(VTS), u32(vTotal), u16(0x55c4), u16(0)),
              fbox('hdlr', 0, 0, u32(0), str('vide'), zeros(12), str('Bobine video\0')),
              box('minf', fbox('vmhd', 0, 1, u16(0), zeros(6)), box('dinf', fbox('dref', 0, 0, u32(1), fbox('url ', 0, 1))), stbl))));
        }
        if (A.length) {
          const ch = o.audio.channels, sr = o.audio.sampleRate;
          let entry;
          if (o.audio.codec === 'opus') {
            let preskip = 312;
            if (this.aDesc && this.aDesc.length >= 12) preskip = this.aDesc[10] | (this.aDesc[11] << 8);
            const dOps = box('dOps', u8(0), u8(ch), u16(preskip), u32(sr), u16(0), u8(0));
            entry = box('Opus', zeros(6), u16(1), zeros(8), u16(ch), u16(16), u16(0), u16(0), u32(48000 * 65536), dOps);
          } else {
            const ascB = this.aDesc && this.aDesc.length ? this.aDesc : asc(sr, ch);
            const dsi = desc(0x05, ascB);
            const dcd = desc(0x04, cat([u8(0x40), u8(0x15), u24(0), u32(o.audio.bitrate || 192000), u32(o.audio.bitrate || 192000), dsi]));
            const esd = desc(0x03, cat([u16(2), u8(0), dcd, desc(0x06, u8(2))]));
            entry = box('mp4a', zeros(6), u16(1), zeros(8), u16(ch), u16(16), u16(0), u16(0), u32((sr % 65536) * 65536), fbox('esds', 0, 0, esd));
          }
          const stts = rle(aDur);
          const stbl = box('stbl',
            fbox('stsd', 0, 0, u32(1), entry),
            fbox('stts', 0, 0, u32(stts.length), ...stts.map(([c, d]) => cat([u32(c), u32(d)]))),
            fbox('stsc', 0, 0, u32(1), u32(1), u32(1), u32(1)),
            fbox('stsz', 0, 0, u32(0), u32(A.length), ...A.map(s => u32(s.data.length))),
            fbox('co64', 0, 0, u32(A.length), ...aOff.map(u64)));
          traks.push(box('trak',
            fbox('tkhd', 0, 3, u32(0), u32(0), u32(2), u32(0), u32(Math.round(aTotal / ATS * 1000)), zeros(8), u16(0), u16(1), u16(0x0100), u16(0), MATRIX, u32(0), u32(0)),
            box('mdia',
              fbox('mdhd', 0, 0, u32(0), u32(0), u32(ATS), u32(aTotal), u16(0x55c4), u16(0)),
              fbox('hdlr', 0, 0, u32(0), str('soun'), zeros(12), str('Bobine audio\0')),
              box('minf', fbox('smhd', 0, 0, u16(0), u16(0)), box('dinf', fbox('dref', 0, 0, u32(1), fbox('url ', 0, 1))), stbl))));
        }
        const mvhd = fbox('mvhd', 0, 0, u32(0), u32(0), u32(1000), u32(Math.round(movieDur)), u32(0x00010000), u16(0x0100), zeros(10), MATRIX, zeros(24), u32(3));
        return box('moov', mvhd, ...traks);
      };
      let mdatLen = 8; for (const s of V) mdatLen += s.data.length; for (const s of A) mdatLen += s.data.length;
      const m0 = build(0);
      const moov = build(ftyp.length + m0.length + 8);
      const parts = [ftyp, moov, cat([u32(mdatLen), str('mdat')])];
      for (const it of items) parts.push(it.v ? V[it.i].data : A[it.i].data);
      return new Blob(parts, { type: 'video/mp4' });
    }
  }
  BB.MP4 = { Muxer, asc };
})();
