/* Sillon — modèle du projet, sources audio, annuler/rétablir */
(function () {
  'use strict';
  const SL = window.SL;
  SL.COULEURS = ['#a78bfa', '#f472b6', '#5eead4', '#fbbf24', '#60a5fa', '#fb7185', '#a3e635', '#c084fc', '#f97316', '#22d3ee', '#e879f9', '#facc15'];
  SL.couleur = i => SL.COULEURS[((i % SL.COULEURS.length) + SL.COULEURS.length) % SL.COULEURS.length];

  SL.newProject = () => ({
    v: 1, id: SL.uid('p'), nom: 'Mon remix', bpm: 120, num: 4,
    tracks: [], master: { vol: 0.85, fx: [], limit: true },
    loop: { on: false, a: 0, b: 8 }, metro: false
  });
  SL.P = SL.newProject();
  SL.src = new Map();

  SL.newTrack = function (nom, couleur) {
    const P = SL.P;
    return {
      id: SL.uid('t'), nom: nom || 'Piste ' + (P.tracks.length + 1), couleur: couleur != null ? couleur : P.tracks.length,
      vol: 0.8, pan: 0, mute: false, solo: false, fx: [], clips: [],
      auto: { show: false, param: 'vol', target: null, vol: [], cutoff: [], wet: [] }
    };
  };
  SL.newClip = function (srcId, start, o) {
    const s = SL.src.get(srcId), d = s ? s.buf.duration : 1;
    const c = Object.assign({ id: SL.uid('c'), src: srcId, start: start || 0, off: 0, dur: d, rate: 1, gain: 1, fi: 0, fo: 0, loop: false, len: d, ph: 0 }, o || {});
    if (o && o.off && o.dur == null && !c.loop) c.dur = Math.max(0.05, (d - o.off) / (c.rate || 1));
    return c;
  };
  SL.clipEnd = c => c.start + c.dur;
  SL.projEnd = function () { let e = 0; for (const t of SL.P.tracks) for (const c of t.clips) e = Math.max(e, c.start + c.dur); return e; };
  SL.findClip = function (id) { for (const t of SL.P.tracks) { const c = t.clips.find(c => c.id === id); if (c) return { clip: c, track: t }; } return null; };
  SL.track = id => SL.P.tracks.find(t => t.id === id);
  SL.beat = () => 60 / SL.P.bpm;
  SL.bar = () => 60 / SL.P.bpm * SL.P.num;

  /* ---------- sources audio ---------- */
  SL.mkBuf = function (chs, sr) {
    const ctx = SL.E.ctx, n = Math.max(1, chs[0].length);
    const b = ctx.createBuffer(chs.length, n, sr || ctx.sampleRate);
    chs.forEach((c, i) => b.copyToChannel(c.length === n ? c : c.slice(0, n), i));
    return b;
  };
  SL.addSource = function (buf, nom, meta, id) {
    id = id || SL.uid('s');
    let n = nom || 'Son', k = 2;
    const noms = new Set(Array.from(SL.src.values()).map(s => s.nom));
    while (noms.has(n)) n = (nom || 'Son') + ' ' + k++;
    SL.src.set(id, { id, nom: n, buf, meta: meta || {}, peaks: null });
    SL.emit('sources');
    return id;
  };
  SL.srcChans = s => SL.bufChans(s.buf).map(c => c.slice());
  SL.peaks = function (s) {
    if (s.peaks) return s.peaks;
    const B = 256, chs = SL.bufChans(s.buf), n = Math.ceil(chs[0].length / B);
    const mn = new Float32Array(n), mx = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      let a = 1, b = -1;
      for (const c of chs) { const e = Math.min(c.length, (i + 1) * B); for (let j = i * B; j < e; j++) { const v = c[j]; if (v < a) a = v; if (v > b) b = v; } }
      mn[i] = a; mx[i] = b;
    }
    // niveau grossier ×16
    const n2 = Math.ceil(n / 16), mn2 = new Float32Array(n2), mx2 = new Float32Array(n2);
    for (let i = 0; i < n2; i++) { let a = 1, b = -1; for (let j = i * 16; j < Math.min(n, i * 16 + 16); j++) { if (mn[j] < a) a = mn[j]; if (mx[j] > b) b = mx[j]; } mn2[i] = a; mx2[i] = b; }
    s.peaks = { B, mn, mx, B2: B * 16, mn2, mx2, sr: s.buf.sampleRate };
    return s.peaks;
  };
  // min/max d'une source entre deux positions (secondes)
  SL.peakRange = function (pk, t0, t1) {
    const sr = pk.sr;
    let useB = pk.B, mn = pk.mn, mx = pk.mx;
    if ((t1 - t0) * sr > pk.B2 * 2) { useB = pk.B2; mn = pk.mn2; mx = pk.mx2; }
    let i0 = Math.floor(t0 * sr / useB), i1 = Math.ceil(t1 * sr / useB);
    if (i1 <= i0) i1 = i0 + 1;
    let a = 0, b = 0;
    for (let i = Math.max(0, i0); i < Math.min(mn.length, i1); i++) { if (mn[i] < a) a = mn[i]; if (mx[i] > b) b = mx[i]; }
    return [a, b];
  };
  SL.srcUsed = id => SL.P.tracks.some(t => t.clips.some(c => c.src === id));

  /* ---------- annuler / rétablir ---------- */
  const U = { past: [], fut: [], lastKey: '', lastT: 0 };
  SL.checkpoint = function (key) {
    const now = Date.now();
    if (key && key === U.lastKey && now - U.lastT < 1500) { U.lastT = now; return; }
    U.lastKey = key || ''; U.lastT = now;
    U.past.push(JSON.stringify(SL.P));
    if (U.past.length > 120) U.past.shift();
    U.fut.length = 0;
    SL.dirty = true;
    SL.emit('undo');
  };
  SL.changed = function (struct) { SL.dirty = true; SL.emit('change', { struct: !!struct }); };
  SL.mut = function (label, fn, struct) { SL.checkpoint(); fn(); SL.changed(struct); };
  SL.undo = function () {
    if (!U.past.length) return SL.toast('Rien à annuler');
    U.fut.push(JSON.stringify(SL.P)); SL.P = JSON.parse(U.past.pop()); U.lastKey = ''; SL.nUndo = (SL.nUndo || 0) + 1;
    SL.changed(true); SL.emit('undo'); SL.toast('Annulé');
  };
  SL.redo = function () {
    if (!U.fut.length) return SL.toast('Rien à rétablir');
    U.past.push(JSON.stringify(SL.P)); SL.P = JSON.parse(U.fut.pop()); U.lastKey = '';
    SL.changed(true); SL.emit('undo'); SL.toast('Rétabli');
  };
  SL.canUndo = () => U.past.length > 0;
  SL.canRedo = () => U.fut.length > 0;
  SL.resetHistory = () => { U.past.length = 0; U.fut.length = 0; SL.emit('undo'); };
  SL.setProject = function (P) { SL.P = P; SL.resetHistory(); SL.changed(true); SL.emit('projet'); };

  /* ---------- automation ---------- */
  SL.autoVal = function (pts, t, def) {
    if (!pts || !pts.length) return def;
    if (t <= pts[0].t) return pts[0].v;
    for (let i = 1; i < pts.length; i++) if (t <= pts[i].t) { const a = pts[i - 1], b = pts[i]; return a.v + (b.v - a.v) * ((t - a.t) / Math.max(1e-9, b.t - a.t)); }
    return pts[pts.length - 1].v;
  };
  SL.AUTO = {
    vol: { nom: 'Volume', def: 1, map: v => v * v },
    cutoff: { nom: 'Filtre (coupure)', def: 1, map: v => 20 * Math.pow(1000, v) },
    wet: { nom: 'Mix d\'effet', def: 0.5, map: v => v }
  };
})();
