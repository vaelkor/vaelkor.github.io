/* Sillon — worker de calcul (étirement, analyse, séparation…) pour garder l'interface fluide */
importScripts('dsp.js?v=7', 'demo.js?v=7', 'sonie.js?v=7');
const D = self.SLDSP;

function run(op, a, prog) {
  switch (op) {
    case 'demo': { const s = D.demo(a.which, a.sr); return { nom: s.nom, bpm: s.bpm, key: s.key, stems: s.stems, mix: s.mix }; }
    case 'timePitch': return { chs: D.timePitch(a.chs, a.sr, a.tempo, a.semis, a.linked, prog) };
    case 'stretch': return { chs: D.stretch(a.chs, a.sr, a.factor, prog) };
    case 'resample': return { chs: a.chs.map(c => D.resample(c, a.ratio, a.sr)) };
    case 'reverse': return { chs: a.chs.map(c => c.slice().reverse()) };
    case 'analyse': {
      const m = D.mono(a.chs);
      prog(0.1);
      const t = D.detectBpm(m, a.sr);
      prog(0.6);
      const k = D.detectKey(m, a.sr);
      return { bpm: t.bpm, offset: t.offset, conf: t.conf, key: { tonic: k.tonic, mode: k.mode, conf: k.conf }, chroma: k.chroma, camelot: D.camelot(k) };
    }
    case 'bpm': return D.detectBpm(D.mono(a.chs), a.sr);
    case 'slices': return { times: D.slicePoints(D.mono(a.chs), a.sr, a.count, a.sens) };
    case 'separate': return { chs: D.separate(a.chs, a.sr, a.mode, a.force, prog) };
    case 'glitch': return { chs: D.glitch(a.chs, a.sr, a.bpm, a.tool, a.o) };
    case 'generate': return { chs: D.generate(a.kind, a.sr, a.bpm, a.bars) };
    case 'domFreq': return { f: D.domFreq(a.x, a.sr) };
    case 'trAna': return D.transitionAna(D.mono(a.chs), a.sr, a.bpm, a.offset);
    case 'measure': return D.measure(a.chs, a.sr);
    case 'master': return D.master(a.chs, a.sr, a.o, prog);
    // même chaîne, mais renvoie le son traité (pour l'envoyer par le Pont) au lieu d'un WAV
    case 'masterChs': { const r = D.master(a.chs, a.sr, Object.assign({}, a.o, { encode: false }), prog); r.chs = a.chs; return r; }
    case 'encode': return { wav: D.encodeWav(a.chs, a.sr, a.bits, a.dither) };
  }
  throw new Error('op inconnue ' + op);
}
function transfers(r) {
  const t = [];
  const walk = v => {
    if (!v) return;
    if (v instanceof ArrayBuffer) { if (t.indexOf(v) < 0) t.push(v); }
    else if (v instanceof Float32Array) { if (t.indexOf(v.buffer) < 0) t.push(v.buffer); }
    else if (Array.isArray(v)) v.forEach(walk);
    else if (typeof v === 'object') for (const k in v) walk(v[k]);
  };
  walk(r); return t;
}
self.onmessage = e => {
  const { id, op, args } = e.data;
  let last = 0;
  const prog = p => { const now = Date.now(); if (now - last > 80) { last = now; self.postMessage({ id, prog: p }); } };
  try {
    const r = run(op, args, prog);
    self.postMessage({ id, ok: true, r }, transfers(r));
  } catch (err) {
    self.postMessage({ id, ok: false, err: String(err && err.message || err) });
  }
};
