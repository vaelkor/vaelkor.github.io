/* Sillon — mode Live : on tape des motifs et ils tournent en boucle, en direct.
   Inspiré de l'idée de « mini-notation » de TidalCycles / Strudel, mais tout le code est écrit pour Sillon :
   - motifs = fonctions qui répondent « quels sons entre le cycle a et le cycle b ? » (1 cycle = 1 mesure de 4 temps)
   - planificateur à anticipation sur l'horloge audio (pas de dérive), changement de code calé sur la mesure suivante
   - batterie et synthés fabriqués en Web Audio (aucun fichier à télécharger) */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h;
  const EPS = 1e-9, LOOK = 0.15, MAX_EV = 128;
  const L = SL.Live = { playing: false, bpm: 120, tracks: [], evalLines: [], pending: null, pos: 0, c0: 0, t0: 0, cps: 0.5, nSched: 0, nEval: 0, log: [], vq: [], mute: new Set(), errors: [] };
  let G = null, ui = {}, timer = null, saveT = 0;

  /* =====================================================================
     1. Motifs
     ===================================================================== */
  const Pat = q => ({ q });
  const silence = Pat(() => []);
  const pure = v => Pat((a, b) => { const o = []; for (let c = Math.ceil(a - EPS); c < b - EPS; c++) o.push({ s: c, e: c + 1, v }); return o; });
  // suite de cases (avec poids) qui se partagent chaque cycle
  function timecat(parts) {
    const W = parts.reduce((s, x) => s + x.w, 0);
    let o = 0;
    const sl = parts.map(x => { const r = { a: o / W, b: (o + x.w) / W, p: x.p }; o += x.w; return r; });
    return Pat((a, b) => {
      const out = [];
      for (let c = Math.floor(a); c < b; c++) for (const s of sl) {
        const sa = c + s.a, sb = c + s.b, qa = Math.max(a, sa), qb = Math.min(b, sb);
        if (qb <= qa) continue;
        const k = s.b - s.a;
        for (const ev of s.p.q(c + (qa - sa) / k, c + (qb - sa) / k)) out.push({ s: sa + (ev.s - c) * k, e: sa + (ev.e - c) * k, v: ev.v });
      }
      return out;
    });
  }
  // alternance : un élément par cycle
  function slowcat(ps) {
    const n = ps.length;
    return Pat((a, b) => {
      const out = [];
      for (let c = Math.floor(a); c < b; c++) {
        const qa = Math.max(a, c), qb = Math.min(b, c + 1); if (qb <= qa) continue;
        const i = ((c % n) + n) % n, off = c - Math.floor(c / n);
        for (const ev of ps[i].q(qa - off, qb - off)) out.push({ s: ev.s + off, e: ev.e + off, v: ev.v });
      }
      return out;
    });
  }
  const stack = ps => Pat((a, b) => { const o = []; for (const p of ps) for (const e of p.q(a, b)) o.push(e); return o; });
  const fast = (p, f) => f === 1 ? p : Pat((a, b) => p.q(a * f, b * f).map(e => ({ s: e.s / f, e: e.e / f, v: e.v })));
  const rev = p => Pat((a, b) => {
    const out = [];
    for (let c = Math.floor(a); c < b; c++) for (const e of p.q(c, c + 1)) {
      const s = 2 * c + 1 - Math.min(e.e, c + 1), en = 2 * c + 1 - e.s;
      if (s >= a - EPS && s < b - EPS) out.push({ s, e: en, v: e.v });
    }
    return out.sort((x, y) => x.s - y.s);
  });
  function hash(x) { let t = Math.imul(x ^ 0x9e3779b9, 0x85ebca6b); t ^= t >>> 13; t = Math.imul(t, 0xc2b2ae35); t ^= t >>> 16; return (t >>> 0) / 4294967296; }
  const degrade = (p, pr, seed) => Pat((a, b) => p.q(a, b).filter(e => hash((Math.round(e.s * 1920) + seed * 7919) | 0) >= pr));
  function euclid(k, n, r) {
    const out = [];
    for (let i = 0; i < n; i++) out.push(((i * k) % n) < k);
    r = ((r % n) + n) % n;
    return out.slice(r).concat(out.slice(0, r));
  }
  const withCtrl = (p, key, cp) => Pat((a, b) => p.q(a, b).map(e => {
    const v = Object.assign({}, e.v), x = cp.k !== undefined ? cp.k : valAt(cp.p, e.s);
    if (x !== undefined) v[key] = x;
    return { s: e.s, e: e.e, v };
  }));
  function valAt(p, t) {
    const c = Math.floor(t + EPS); let best = null;
    for (const e of p.q(c, c + 1)) if (e.s <= t + EPS && (!best || e.s > best.s)) best = e;
    return best ? best.v.x : undefined;
  }

  /* =====================================================================
     2. Sons connus, notes, suggestions
     ===================================================================== */
  const DRUMS = ['bd', 'sd', 'hh', 'oh', 'cp', 'rim', 'tom', 'cr'];
  const SYNTHS = ['bass', 'sub', 'lead', 'pad', 'pluck', 'sine', 'saw', 'square', 'triangle'];
  const ALIAS = { kick: 'bd', snare: 'sd', hat: 'hh', hihat: 'hh', openhat: 'oh', clap: 'cp', crash: 'cr', basse: 'bass', sawtooth: 'saw', tri: 'triangle', sqr: 'square', '808': 'sub' };
  const SONS = DRUMS.concat(SYNTHS);
  const DEFNOTE = { bass: 36, sub: 36, lead: 60, pad: 48, pluck: 60, sine: 60, saw: 48, square: 48, triangle: 60 };
  function lev(a, b) {
    const d = []; for (let i = 0; i <= a.length; i++) { d[i] = [i]; }
    for (let j = 1; j <= b.length; j++) d[0][j] = j;
    for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) d[i][j] = Math.min(d[i - 1][j] + 1, d[i][j - 1] + 1, d[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    return d[a.length][b.length];
  }
  function proche(w, list) {
    let best = null, bd = 3;
    for (const x of list) { const d = lev(w.toLowerCase(), x); if (d < bd) { bd = d; best = x; } }
    return best && bd <= Math.max(1, Math.floor(w.length / 2)) ? best : null;
  }
  const NOTE_PC = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
  function parseNote(w) {
    if (/^-?\d+(\.\d+)?$/.test(w)) return +w;
    const m = /^([a-gA-G])((?:#|s|b|f)*)(-?\d)?$/.exec(w); if (!m) return null;
    let n = NOTE_PC[m[1].toLowerCase()];
    for (const c of m[2]) n += (c === '#' || c === 's') ? 1 : -1;
    return n + 12 * ((m[3] != null ? +m[3] : 3) + 1);
  }
  const nomSon = w => { const [a, b] = w.split(':'); const s = ALIAS[a.toLowerCase()] || a.toLowerCase(); return { s, n: b != null && /^\d+$/.test(b) ? +b : 0 }; };

  /* =====================================================================
     3. Mini-notation : "bd [hh hh] <sd cp> hh*4 bd(3,8) [c3,e3,g3]"
     ===================================================================== */
  const WORD = /^[A-Za-z0-9#.\-_:']+/;
  function miniParse(src, base, li) {
    let i = 0;
    const err = (m, at) => { throw { line: li, col: base + (at == null ? i : at), msg: m }; };
    const ws = () => { while (i < src.length && /\s/.test(src[i])) i++; };
    const num = () => { const m = /^-?(\d+\.?\d*|\.\d+)/.exec(src.slice(i)); if (!m) err('il faut un nombre juste après « ' + (src[i - 1] || '') + ' »'); i += m[0].length; return +m[0]; };
    function seq(close, openAt) {
      const parts = [[]];
      for (;;) {
        ws();
        if (i >= src.length) { if (close) err('il manque un « ' + close + ' » pour fermer le groupe ouvert ici', openAt); break; }
        const ch = src[i];
        if (ch === close) { i++; break; }
        if (']>)'.includes(ch)) err('« ' + ch + ' » en trop : aucun groupe à fermer');
        if (ch === ',') { i++; parts.push([]); continue; }
        if (ch === '|') err('le choix au hasard « | » n\'existe pas ici : utilise « ? » ou « < > »');
        const cur = parts[parts.length - 1];
        if (ch === '!') { if (!cur.length) err('« ! » doit suivre un son (ex. : bd ! !)'); i++; cur[cur.length - 1].rep++; continue; }
        if (ch === '_') { if (!cur.length) err('« _ » doit suivre un son'); i++; cur[cur.length - 1].w++; continue; }
        cur.push(step());
      }
      return { t: 'stack', parts };
    }
    function atom() {
      const ch = src[i], at = i;
      if (ch === '[') { i++; return seq(']', at); }
      if (ch === '<') { i++; const n = seq('>', at); n.alt = true; return n; }
      if (ch === '~') { i++; return { t: 'rest' }; }
      const m = WORD.exec(src.slice(i));
      if (!m) err('caractère inattendu « ' + ch + ' »');
      i += m[0].length;
      return { t: 'atom', v: m[0], pos: base + at, end: base + i };
    }
    function step() {
      let node = atom(), w = 1, rep = 1;
      for (;;) {
        const ch = src[i];
        if (ch === '*') { i++; const f = num(); if (!(f > 0 && f <= 64)) err('« * » demande un nombre entre 1 et 64', i - 1); node = { t: 'fast', f, p: node }; }
        else if (ch === '/') { i++; const f = num(); if (!(f > 0 && f <= 64)) err('« / » demande un nombre entre 1 et 64', i - 1); node = { t: 'fast', f: 1 / f, p: node }; }
        else if (ch === '@') { i++; w = num(); if (!(w > 0 && w <= 64)) err('« @ » demande un nombre plus grand que 0'); }
        else if (ch === '!') { i++; const m = /^\d+/.exec(src.slice(i)); if (m) { i += m[0].length; rep = SL.clamp(+m[0], 1, 999); } else rep++; }
        else if (ch === '?') { i++; let pr = 0.5; const m = /^(0?\.\d+|1(\.0*)?|0)/.exec(src.slice(i)); if (m) { i += m[0].length; pr = +m[0]; } node = { t: 'deg', pr, p: node, seed: base + i }; }
        else if (ch === '(') {
          const at = i; i++; ws(); const k = num(); ws();
          if (src[i] !== ',') err('rythme euclidien : écris (coups,cases), par exemple bd(3,8)', at);
          i++; ws(); const n = num(); ws(); let r = 0;
          if (src[i] === ',') { i++; ws(); r = num(); ws(); }
          if (src[i] !== ')') err('il manque « ) » pour fermer le rythme euclidien', at);
          i++;
          if (!(n >= 1 && n <= 64 && k >= 0 && k === Math.round(k) && n === Math.round(n))) err('rythme euclidien : des nombres entiers, au plus 64 cases', at);
          node = { t: 'euclid', k: Math.min(k, n), n, r: Math.round(r), p: node };
        }
        else break;
      }
      return { node, w, rep };
    }
    const root = seq(null, 0);
    return root;
  }
  function build(n, mk) {
    switch (n.t) {
      case 'atom': return pure(mk(n));
      case 'rest': return silence;
      case 'fast': return fast(build(n.p, mk), n.f);
      case 'deg': return degrade(build(n.p, mk), n.pr, n.seed);
      case 'euclid': { const p = build(n.p, mk); return timecat(euclid(n.k, n.n, n.r).map(b => ({ w: 1, p: b ? p : silence }))); }
      case 'stack': {
        const ps = n.parts.filter(x => x.length).map(steps => {
          const ex = []; for (const s of steps) for (let r = 0; r < s.rep; r++) ex.push(s);
          return n.alt ? slowcat(ex.map(s => build(s.node, mk))) : timecat(ex.map(s => ({ w: s.w, p: build(s.node, mk) })));
        });
        return !ps.length ? silence : ps.length === 1 ? ps[0] : stack(ps);
      }
    }
    return silence;
  }

  /* =====================================================================
     4. Une ligne de code : s("…").gain(0.8).lpf(800)…
     ===================================================================== */
  const HEADS = { s: 's', sound: 's', note: 'note', n: 'note' };
  const METH = {
    gain: { k: 'num', min: 0, max: 3, d: 'volume (0 à 3, 1 = normal)' }, lpf: { k: 'num', min: 30, max: 20000, d: 'filtre passe-bas en Hz' }, hpf: { k: 'num', min: 20, max: 15000, d: 'filtre passe-haut en Hz' },
    room: { k: 'num', min: 0, max: 1.5, d: 'réverbération (0 à 1)' }, delay: { k: 'num', min: 0, max: 1, d: 'écho (0 à 1)' }, pan: { k: 'num', min: 0, max: 1, d: 'gauche 0 · centre 0.5 · droite 1' },
    attack: { k: 'num', min: 0, max: 4, d: 'attaque en secondes' }, release: { k: 'num', min: 0.01, max: 8, d: 'relâchement en secondes' },
    sound: { k: 'snd' }, fast: { k: 'tf' }, slow: { k: 'tf' }, rev: { k: 'rev' }
  };
  const MALIAS = { vol: 'gain', volume: 'gain', cutoff: 'lpf', lp: 'lpf', hp: 'hpf', reverb: 'room', s: 'sound', rel: 'release', att: 'attack', echo: 'delay' };
  const FONCS = Object.keys(HEADS).concat(['bpm', 'tempo']);
  function lexLine(t, li) {
    const toks = []; let i = 0;
    while (i < t.length) {
      const c = t[i];
      if (/\s/.test(c)) { i++; continue; }
      if (c === '/' && t[i + 1] === '/') break;
      if (/[A-Za-z_$]/.test(c)) { const m = /^[A-Za-z_$][\w$]*/.exec(t.slice(i)); toks.push({ t: 'id', v: m[0], pos: i }); i += m[0].length; continue; }
      const nm = /^-?(\d+\.?\d*|\.\d+)/.exec(t.slice(i));
      if (nm && (c !== '.' || /\d/.test(t[i + 1]))) { toks.push({ t: 'num', v: +nm[0], pos: i }); i += nm[0].length; continue; }
      if (c === '"' || c === '\'' || c === '`') {
        const j = t.indexOf(c, i + 1);
        if (j < 0) throw { line: li, col: i, msg: 'il manque le guillemet fermant ' + c + ' à la fin du texte' };
        toks.push({ t: 'str', v: t.slice(i + 1, j), pos: i, base: i + 1 }); i = j + 1; continue;
      }
      if ('().,;'.includes(c)) { toks.push({ t: c, pos: i }); i++; continue; }
      throw { line: li, col: i, msg: 'caractère inattendu « ' + c + ' »' };
    }
    return toks;
  }
  function parseCalls(t, li) {
    const tk = lexLine(t, li); if (!tk.length) return null;
    let k = 0;
    const next = () => tk[k++], peek = () => tk[k];
    const fail = (m, tok) => { throw { line: li, col: tok ? tok.pos : t.length, msg: m }; };
    function call(first) {
      const id = next();
      if (!id || id.t !== 'id') fail(first ? 'une ligne commence par s("…"), note("…") ou bpm(…)' : 'il faut le nom d\'un modificateur après le point, comme .gain(0.8)', id);
      const op = next();
      if (!op || op.t !== '(') fail('il manque les parenthèses après « ' + id.v + ' » : écris ' + id.v + '(…)', op || null);
      const args = [];
      if (peek() && peek().t === ')') next();
      else for (;;) {
        const a = next();
        if (!a) fail('il manque la parenthèse fermante « ) »');
        if (a.t === 'str' || a.t === 'num') args.push(a); else fail('mets un nombre ou du texte entre guillemets dans les parenthèses', a);
        const sep = next();
        if (!sep) fail('il manque la parenthèse fermante « ) »');
        if (sep.t === ')') break;
        if (sep.t !== ',') fail('il faut une virgule ou « ) » ici', sep);
      }
      return { name: id.v, args, tok: id };
    }
    const calls = [call(true)];
    while (k < tk.length) {
      const d = next();
      if (d.t === ';') { if (k < tk.length) fail('une seule piste par ligne : passe à la ligne suivante', tk[k]); break; }
      if (d.t !== '.') fail(d.t === 'id' ? 'il manque un point « . » avant « ' + d.v + ' »' : 'il faut un point « . » avant le modificateur suivant', d);
      calls.push(call(false));
    }
    return calls;
  }
  function compileLine(t, li) {
    const calls = parseCalls(t, li); if (!calls) return null;
    const fail = (m, tok) => { throw { line: li, col: tok ? tok.pos : 0, msg: m }; };
    const h0 = calls[0], name0 = h0.name;
    if (name0 === 'bpm' || name0 === 'tempo' || name0 === 'setbpm') {
      const a = h0.args[0], v = a ? +a.v : NaN;
      if (!(v >= 40 && v <= 240)) fail('le tempo doit être un nombre entre 40 et 240, par exemple bpm(120)', a || h0.tok);
      if (calls.length > 1) fail('bpm(…) se met tout seul sur sa ligne', calls[1].tok);
      return { bpm: v };
    }
    const kind = HEADS[name0];
    if (!kind) { const p = proche(name0, FONCS); fail('je ne connais pas « ' + name0 + '(…) »' + (p ? '. Tu voulais dire « ' + p + ' » ?' : '. Une ligne commence par s("…") ou note("…")'), h0.tok); }
    const arg = h0.args[0];
    if (!arg || arg.t !== 'str' || h0.args.length > 1) fail(name0 + '(…) attend un motif entre guillemets, par exemple ' + (kind === 's' ? 's("bd ~ sd ~")' : 'note("c3 e3 g3")'), arg || h0.tok);
    const names = new Set();
    const mkSon = a => { const r = nomSon(a.v); if (!SONS.includes(r.s)) { const p = proche(r.s, SONS.concat(Object.keys(ALIAS))); throw { line: li, col: a.pos, msg: 'je ne connais pas le son « ' + a.v + ' »' + (p ? '. Tu voulais dire « ' + p + ' » ?' : '. Regarde la liste des sons dans l\'aide') }; } names.add(r.s); return { s: r.s, n: r.n, loc: [a.pos, a.end] }; };
    const mkNote = a => { const m = parseNote(a.v); if (m == null || m < 0 || m > 127) throw { line: li, col: a.pos, msg: '« ' + a.v + ' » n\'est pas une note. Exemples : c3, eb4, f#2 (ou un nombre MIDI comme 60)' }; return { note: m, loc: [a.pos, a.end] }; };
    let pat = build(miniParse(arg.v, arg.base, li), kind === 's' ? mkSon : mkNote);
    let snd = null;
    for (const c of calls.slice(1)) {
      const nm = MALIAS[c.name] || c.name, M = METH[nm];
      if (!M) { const p = proche(c.name, Object.keys(METH).concat(Object.keys(MALIAS))); fail('le modificateur « .' + c.name + '(…) » n\'existe pas' + (p ? '. Tu voulais dire « .' + p + ' » ?' : ''), c.tok); }
      const a = c.args[0];
      if (M.k === 'rev') { pat = rev(pat); continue; }
      if (!a || c.args.length > 1) fail('.' + c.name + '(…) attend une valeur dans les parenthèses', c.tok);
      if (M.k === 'tf') {
        const f = +a.v;
        if (!(f > 0 && f <= 64)) fail('.' + c.name + '(…) attend un nombre entre 0 et 64, par exemple .' + c.name + '(2)', a);
        pat = fast(pat, nm === 'fast' ? f : 1 / f); continue;
      }
      if (M.k === 'snd') {
        if (a.t !== 'str') fail('.sound(…) attend un nom entre guillemets, par exemple .sound("saw")', a);
        const mk = x => { const r = nomSon(x.v); if (!SONS.includes(r.s)) { const p = proche(r.s, SONS); throw { line: li, col: x.pos, msg: 'je ne connais pas le son « ' + x.v + ' »' + (p ? '. Tu voulais dire « ' + p + ' » ?' : '') }; } snd = snd || r.s; return { x: r.s }; };
        pat = withCtrl(pat, 'sound', { p: build(miniParse(a.v, a.base, li), mk) }); continue;
      }
      const chk = (v, tok) => { if (!(v >= M.min && v <= M.max)) throw { line: li, col: tok.pos, msg: '.' + nm + ' : ' + M.d + ', entre ' + M.min + ' et ' + M.max }; return v; };
      if (a.t === 'num') pat = withCtrl(pat, nm, { k: chk(a.v, a) });
      else pat = withCtrl(pat, nm, { p: build(miniParse(a.v, a.base, li), x => { const v = parseFloat(x.v); if (!/^-?(\d+\.?\d*|\.\d+)$/.test(x.v)) throw { line: li, col: x.pos, msg: '« ' + x.v + ' » n\'est pas un nombre' }; return { x: chk(v, { pos: x.pos }) }; }) });
    }
    // garde-fou : pas plus de MAX_EV sons par mesure
    for (let c = 0; c < 4; c++) if (pat.q(c, c + 1).length > MAX_EV) fail('trop de sons dans une mesure (plus de ' + MAX_EV + ') : réduis les « * »', arg);
    const nom = kind === 's' ? Array.from(names).slice(0, 3).join(' · ') || 'silence' : (snd || 'triangle');
    return { pat, kind, nom };
  }
  function compileCode(code) {
    const lines = code.replace(/\r/g, '').split('\n'), tracks = [], errors = [];
    let bpm = null;
    lines.forEach((t, li) => {
      try {
        const r = compileLine(t, li); if (!r) return;
        if (r.bpm) bpm = r.bpm; else tracks.push(Object.assign(r, { line: li, text: t }));
      } catch (e) {
        if (e && e.msg) errors.push(e); else errors.push({ line: li, col: 0, msg: 'cette ligne n\'a pas pu être lue (' + (e && e.message || e) + ')' });
      }
    });
    return { tracks, errors, bpm, lines };
  }
  L.compile = compileCode;

  /* =====================================================================
     5. Audio : bus, réverb, écho, batterie et synthés
     ===================================================================== */
  function ensureGraph() {
    if (G) return G;
    const ctx = SL.E.ctx, sr = ctx.sampleRate;
    G = { ctx };
    G.out = ctx.createGain(); G.out.gain.value = 0.9; G.out.connect(SL.E.out);
    const comp = ctx.createDynamicsCompressor(); comp.threshold.value = -12; comp.knee.value = 10; comp.ratio.value = 4; comp.attack.value = 0.004; comp.release.value = 0.18;
    G.bus = ctx.createGain(); G.bus.connect(comp).connect(G.out);
    // réverb : bruit qui s'éteint, un peu assombri
    const len = Math.round(2.8 * sr), ir = ctx.createBuffer(2, len, sr), rnd = SL.rng(4242);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let lp = 0; for (let i = 0; i < len; i++) { const x = rnd() * 2 - 1; lp += (x - lp) * (0.25 + 0.7 * Math.exp(-i / sr * 1.2)); d[i] = lp * Math.exp(-i / sr * 2.4) * (i < sr * 0.012 ? i / (sr * 0.012) : 1); } }
    const cv = ctx.createConvolver(); cv.buffer = ir;
    const rhp = ctx.createBiquadFilter(); rhp.type = 'highpass'; rhp.frequency.value = 220;
    G.rev = ctx.createGain(); const rOut = ctx.createGain(); rOut.gain.value = 0.85;
    G.rev.connect(rhp).connect(cv).connect(rOut).connect(G.bus);
    // écho ping-pong calé sur le tempo (croche pointée)
    G.del = ctx.createGain();
    G.dl = ctx.createDelay(3); G.dr = ctx.createDelay(3);
    const fb = ctx.createGain(); fb.gain.value = 0.42; const dlp = ctx.createBiquadFilter(); dlp.type = 'lowpass'; dlp.frequency.value = 3200;
    const mg = ctx.createChannelMerger(2), dOut = ctx.createGain(); dOut.gain.value = 0.8;
    G.del.connect(G.dl); G.dl.connect(dlp); dlp.connect(G.dr); G.dr.connect(fb); fb.connect(G.dl);
    G.dl.connect(mg, 0, 0); G.dr.connect(mg, 0, 1); mg.connect(dOut).connect(G.bus);
    setDelayTime();
    // mesures pour le vumètre
    const sp = ctx.createChannelSplitter(2); G.out.connect(sp);
    G.an = [0, 1].map(i => { const a = ctx.createAnalyser(); a.fftSize = 1024; sp.connect(a, i); return a; });
    G.tb = new Float32Array(1024);
    // bruit blanc et saturation douce
    G.noise = ctx.createBuffer(1, 2 * sr, sr); { const d = G.noise.getChannelData(0), r = SL.rng(777); for (let i = 0; i < d.length; i++) d[i] = r() * 2 - 1; }
    G.drive = new Float32Array(1024); for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; G.drive[i] = Math.tanh(2.2 * x) / Math.tanh(2.2); }
    return G;
  }
  function setDelayTime() { if (!G) return; const d = 3 / 16 / L.cps, t = G.ctx.currentTime; G.dl.delayTime.setTargetAtTime(d, t, 0.05); G.dr.delayTime.setTargetAtTime(d, t, 0.05); }
  function newSession() {
    const ctx = G.ctx, mk = dest => { const g = ctx.createGain(); g.connect(dest); return g; };
    L.S = { dry: mk(G.bus), rev: mk(G.rev), del: mk(G.del) };
  }
  function killSession() {
    const S = L.S; if (!S) return; L.S = null;
    const t = G.ctx.currentTime;
    for (const k in S) { S[k].gain.cancelScheduledValues(t); S[k].gain.setValueAtTime(S[k].gain.value, t); S[k].gain.linearRampToValueAtTime(0, t + 0.04); }
    setTimeout(() => { for (const k in S) try { S[k].disconnect(); } catch (e) { } }, 400);
  }
  const mtof = m => 440 * Math.pow(2, (m - 69) / 12);
  const VAR = [1, 0.84, 1.19, 1.41, 0.71, 1.6];

  function voice(v, t, dur) {
    const ctx = G.ctx, S = L.S; if (!S) return;
    const snd = v.sound || v.s || 'triangle';
    const pan = ctx.createStereoPanner(); pan.pan.value = SL.clamp(((v.pan != null ? v.pan : 0.5) * 2 - 1), -1, 1);
    const vg = ctx.createGain(); vg.gain.value = (v.gain != null ? v.gain : 1) * 0.9;
    pan.connect(vg); vg.connect(S.dry);
    const extra = [];
    if (v.room > 0) { const g = ctx.createGain(); g.gain.value = Math.min(1.5, v.room); vg.connect(g); g.connect(S.rev); extra.push(g); }
    if (v.delay > 0) { const g = ctx.createGain(); g.gain.value = Math.min(1, v.delay); vg.connect(g); g.connect(S.del); extra.push(g); }
    let inp = pan;
    if (v.lpf) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = v.lpf; f.Q.value = 1.2; f.connect(inp); inp = f; }
    if (v.hpf) { const f = ctx.createBiquadFilter(); f.type = 'highpass'; f.frequency.value = v.hpf; f.Q.value = 0.9; f.connect(inp); inp = f; }
    const last = synth(snd, v, t, dur, inp);
    if (last) last.onended = () => { try { vg.disconnect(); extra.forEach(g => g.disconnect()); } catch (e) { } };
  }

  function synth(snd, v, t, dur, dest) {
    const ctx = G.ctx, n = v.n || 0, vr = VAR[n % VAR.length];
    let lastEnd = 0, lastSrc = null;
    const keep = (src, end) => { if (end >= lastEnd) { lastEnd = end; lastSrc = src; } };
    const gn = val => { const x = ctx.createGain(); x.gain.value = val; return x; };
    const osc = (type, f) => { const o = ctx.createOscillator(); o.type = type; o.frequency.value = f; return o; };
    const filt = (type, f, q) => { const x = ctx.createBiquadFilter(); x.type = type; x.frequency.value = f; if (q != null) x.Q.value = q; return x; };
    const run = (src, end) => { src.start(t); src.stop(end); keep(src, end); return src; };
    const noise = end => { const s = ctx.createBufferSource(); s.buffer = G.noise; s.loop = true; s.start(t, Math.random() * 1.5); s.stop(end); keep(s, end); return s; };
    const perc = (node, peak, d, a) => { a = a || 0.0015; const p = node.gain; p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a); p.exponentialRampToValueAtTime(0.0004, t + a + d); p.linearRampToValueAtTime(0, t + a + d + 0.01); return t + a + d + 0.02; };
    const adsr = (node, peak, a, d, sus, rel) => {
      a = v.attack != null ? Math.max(0.001, v.attack) : a; rel = v.release != null ? v.release : rel;
      const p = node.gain, hold = Math.max(t + a + 0.005, t + dur), dEnd = Math.min(hold, t + a + d);
      p.setValueAtTime(0, t); p.linearRampToValueAtTime(peak, t + a);
      if (dEnd > t + a) p.linearRampToValueAtTime(peak * sus, dEnd);
      p.setValueAtTime(dEnd > t + a ? peak * sus : peak, hold);
      p.exponentialRampToValueAtTime(0.0004, hold + rel); p.linearRampToValueAtTime(0, hold + rel + 0.01);
      return hold + rel + 0.02;
    };
    const metal = (end, bpF, hpF) => {
      const sum = gn(0.16), bp = filt('bandpass', bpF, 0.9), hp = filt('highpass', hpF);
      for (const r of [2, 3, 4.16, 5.43, 6.79, 8.21]) run(osc('square', 40 * r * vr), end).connect(sum);
      sum.connect(bp).connect(hp); return hp;
    };
    const midi = v.note != null ? v.note : DEFNOTE[snd] || 48, f = mtof(midi);
    switch (snd) {
      case 'bd': {
        const o = osc('sine', 150 * vr); o.frequency.setValueAtTime(155 * vr, t); o.frequency.exponentialRampToValueAtTime(54 * vr, t + 0.07); o.frequency.exponentialRampToValueAtTime(42 * vr, t + 0.45);
        const e = gn(0), sh = ctx.createWaveShaper(); sh.curve = G.drive;
        const end = perc(e, 1, 0.42 + (n % 2) * 0.15);
        o.connect(e).connect(sh).connect(dest); run(o, end);
        const ce = gn(0), hp = filt('highpass', 2500); perc(ce, 0.32, 0.008); noise(t + 0.03).connect(hp).connect(ce).connect(dest);
        break;
      }
      case 'sd': {
        const o = osc('triangle', 200 * vr); o.frequency.setValueAtTime(205 * vr, t); o.frequency.exponentialRampToValueAtTime(165 * vr, t + 0.05);
        const be = gn(0); const e1 = perc(be, 0.55, 0.1); o.connect(be).connect(dest); run(o, e1);
        const ne = gn(0), hp = filt('highpass', 1300 * vr), lp = filt('lowpass', 8500); const e2 = perc(ne, 0.62, 0.18 + (n % 2) * 0.08);
        noise(e2).connect(hp).connect(lp).connect(ne).connect(dest);
        break;
      }
      case 'hh': case 'oh': case 'cr': {
        const d = snd === 'hh' ? 0.045 + (n % 2) * 0.03 : snd === 'oh' ? 0.33 : 1.5, end = t + d + 0.05;
        const e = gn(0); perc(e, snd === 'cr' ? 0.35 : 0.5, d);
        metal(end, snd === 'cr' ? 8000 : 10000, snd === 'cr' ? 4500 : 7000).connect(e);
        const ne = gn(snd === 'cr' ? 0.5 : 0.22), hp = filt('highpass', snd === 'cr' ? 5000 : 8000); noise(end).connect(hp).connect(ne).connect(e);
        e.connect(dest);
        break;
      }
      case 'cp': {
        const e = gn(0), bp = filt('bandpass', 1150 * vr, 1.1), p = e.gain;
        p.setValueAtTime(0, t);
        for (let k = 0; k < 3; k++) { const tk = t + k * 0.011; p.setValueAtTime(0.9, tk); p.exponentialRampToValueAtTime(0.1, tk + 0.009); }
        p.setValueAtTime(0.95, t + 0.033); p.exponentialRampToValueAtTime(0.0004, t + 0.033 + 0.19); p.linearRampToValueAtTime(0, t + 0.24);
        noise(t + 0.26).connect(bp).connect(e).connect(dest);
        break;
      }
      case 'rim': {
        const e = gn(0), hp = filt('highpass', 380), end = perc(e, 0.55, 0.035, 0.0008);
        run(osc('triangle', 1720 * vr), end).connect(e); const sq = gn(0.4); run(osc('square', 480 * vr), end).connect(sq).connect(e);
        e.connect(hp).connect(dest);
        break;
      }
      case 'tom': {
        const o = osc('sine', 170 * vr); o.frequency.setValueAtTime(175 * vr, t); o.frequency.exponentialRampToValueAtTime(95 * vr, t + 0.3);
        const e = gn(0), end = perc(e, 0.85, 0.36); o.connect(e).connect(dest); run(o, end);
        const ne = gn(0), lp = filt('lowpass', 1600); perc(ne, 0.14, 0.03); noise(t + 0.06).connect(lp).connect(ne).connect(dest);
        break;
      }
      case 'bass': {
        const e = gn(0), end = adsr(e, 0.42, 0.004, 0.12, 0.8, 0.07);
        const lp = filt('lowpass', 2000, 4); lp.frequency.setValueAtTime(Math.min(2600, f * 10), t); lp.frequency.exponentialRampToValueAtTime(Math.max(140, f * 2.2), t + 0.22);
        run(osc('sawtooth', f), end).connect(lp); const sq = gn(0.5); run(osc('square', f / 2), end).connect(sq).connect(lp);
        lp.connect(e).connect(dest);
        break;
      }
      case 'sub': {
        const e = gn(0), end = adsr(e, 0.7, 0.002, 0.1, 0.9, 0.35), sh = ctx.createWaveShaper(); sh.curve = G.drive;
        const o = osc('sine', f); o.frequency.setValueAtTime(f * 2.2, t); o.frequency.exponentialRampToValueAtTime(f, t + 0.05);
        o.connect(e); const t2 = gn(0.06); run(osc('triangle', f * 2), end).connect(t2).connect(e); run(o, end);
        e.connect(sh).connect(dest);
        break;
      }
      case 'lead': {
        const e = gn(0), end = adsr(e, 0.2, 0.01, 0.2, 0.75, 0.15);
        const lp = filt('lowpass', 3000, 3); lp.frequency.setValueAtTime(5500, t); lp.frequency.exponentialRampToValueAtTime(1900, t + 0.3);
        const lfo = osc('sine', 5.5), ld = gn(0); ld.gain.setValueAtTime(0, t); ld.gain.linearRampToValueAtTime(9, t + 0.35); lfo.connect(ld); run(lfo, end);
        for (const dt of [-8, 8]) { const o = osc('sawtooth', f); o.detune.value = dt; ld.connect(o.detune); run(o, end).connect(lp); }
        const sq = gn(0.35); run(osc('square', f / 2), end).connect(sq).connect(lp);
        lp.connect(e).connect(dest);
        break;
      }
      case 'pad': {
        const e = gn(0), end = adsr(e, 0.11, 0.35, 0.3, 0.9, 1.0);
        const lp = filt('lowpass', 1300, 0.6); lp.frequency.setValueAtTime(700, t); lp.frequency.linearRampToValueAtTime(1500, t + 0.6);
        for (const dt of [-12, 0, 12]) { const o = osc('sawtooth', f); o.detune.value = dt; run(o, end).connect(lp); }
        const tg = gn(0.8); run(osc('triangle', f / 2), end).connect(tg).connect(lp);
        lp.connect(e).connect(dest);
        break;
      }
      case 'pluck': {
        const e = gn(0), end = perc(e, 0.42, Math.min(0.9, 0.35 + dur * 0.5), 0.002);
        const lp = filt('lowpass', 4000, 2); lp.frequency.setValueAtTime(5200, t); lp.frequency.exponentialRampToValueAtTime(520, t + 0.35);
        run(osc('triangle', f), end).connect(lp); const sg = gn(0.4); run(osc('sawtooth', f), end).connect(sg).connect(lp);
        lp.connect(e).connect(dest);
        break;
      }
      default: { // sine, saw, square, triangle
        const type = snd === 'saw' ? 'sawtooth' : snd, peak = type === 'sine' ? 0.42 : type === 'triangle' ? 0.42 : 0.2;
        const e = gn(0), end = adsr(e, peak, 0.005, 0.08, 0.75, 0.12);
        run(osc(type, f), end).connect(e); e.connect(dest);
      }
    }
    return lastSrc;
  }

  /* =====================================================================
     6. Planificateur (horloge audio + anticipation, « A tale of two clocks »)
     ===================================================================== */
  const timeOf = c => L.t0 + (c - L.c0) / L.cps;
  const cycleAt = t => L.c0 + (t - L.t0) * L.cps;
  L.cycleAt = cycleAt; L.timeOf = timeOf;
  function schedule(a, b) {
    const now = G.ctx.currentTime;
    L.tracks.forEach((tr, ti) => {
      if (L.mute.has(tr.line)) return;
      let evs;
      try { evs = tr.pat.q(a, b); } catch (e) { return; }
      if (evs.length > MAX_EV) evs.length = MAX_EV;
      for (const ev of evs) {
        const t = timeOf(ev.s), dur = Math.max(0.01, (ev.e - ev.s) / L.cps);
        if (t < now - 0.02) continue;
        const tt = Math.max(t, now);
        try { voice(ev.v, tt, dur); } catch (e) { continue; }
        L.nSched++;
        L.vq.push({ t: tt, e: tt + dur, ti, line: tr.line, loc: ev.v.loc });
        L.log.push({ line: tr.line, c: ev.s, t: tt, v: ev.v.s || ev.v.note });
      }
    });
    if (L.log.length > 600) L.log.splice(0, L.log.length - 600);
  }
  function swap() {
    const p = L.pending; L.pending = null;
    L.tracks = p.tracks; L.evalLines = p.lines; vizCache.clear();
    if (p.bpm && p.bpm !== L.bpm) setTempo(p.bpm, p.at);
    L.swapAt = p.at;
    majStatut();
  }
  function tick() {
    if (!L.playing || !G) return;
    const now = G.ctx.currentTime;
    let target = cycleAt(now + LOOK);
    if (target - L.pos > 2) L.pos = cycleAt(now); // onglet endormi : on saute le retard au lieu de tout jouer d'un coup
    if (target <= L.pos) return;
    let a = L.pos;
    for (;;) {
      if (L.pending && L.pending.at <= a + EPS) { swap(); target = cycleAt(now + LOOK); if (target <= a) break; }
      const b = L.pending && L.pending.at < target ? L.pending.at : target;
      if (b > a) schedule(a, b);
      a = b; if (b >= target) break;
    }
    L.pos = Math.max(L.pos, a);
  }
  function setTempo(bpm, atCycle) {
    bpm = SL.clamp(Math.round(bpm * 10) / 10, 40, 240);
    if (L.playing) { L.t0 = timeOf(atCycle); L.c0 = atCycle; }
    L.bpm = bpm; L.cps = bpm / 240;
    setDelayTime();
    if (ui.bpm && document.activeElement !== ui.bpm) ui.bpm.value = bpm;
  }
  L.setBpm = function (v) {
    setTempo(+v || 120, L.playing ? L.pos : 0);
    // garde la ligne bpm(…) du code en accord avec le réglage
    if (ui.ta) {
      const lines = ui.ta.value.split('\n'), li = lines.findIndex(x => /^\s*(bpm|tempo|setbpm)\(\s*[\d.]+\s*\)/.test(x));
      if (li >= 0) {
        const old = lines[li], nv = old.replace(/\(\s*[\d.]+\s*\)/, '(' + L.bpm + ')');
        if (nv !== old) { lines[li] = nv; if (L.evalLines[li] === old) L.evalLines[li] = nv; const a = ui.ta.selectionStart, b = ui.ta.selectionEnd; ui.ta.value = lines.join('\n'); try { ui.ta.setSelectionRange(a, b); } catch (e) { } renderHl(); majStatut(); }
      }
    }
    save();
  };
  function startTimer() {
    stopTimer();
    try {
      const url = URL.createObjectURL(new Blob(['setInterval(function(){postMessage(0)},25)'], { type: 'text/javascript' }));
      timer = new Worker(url); URL.revokeObjectURL(url); timer.onmessage = tick;
    } catch (e) { timer = setInterval(tick, 25); }
  }
  function stopTimer() { if (!timer) return; if (timer.terminate) timer.terminate(); else clearInterval(timer); timer = null; }

  L.play = async function () {
    const E = SL.E;
    await E.init(); await E.resume(); ensureGraph();
    if (E.playing) E.pause();
    if (E.previewStop) E.previewStop();
    if (L.playing) return;
    if (!L.tracks.length && !L.pending) { const r = L.evaluate(true); if (!r) return; }
    if (L.pending) { const p = L.pending; L.pending = null; L.tracks = p.tracks; L.evalLines = p.lines; if (p.bpm) L.bpm = p.bpm; }
    newSession();
    L.cps = L.bpm / 240; setDelayTime();
    L.c0 = 0; L.pos = 0; L.t0 = G.ctx.currentTime + 0.08; L.swapAt = null;
    L.playing = true; L.vq.length = 0; vizCache.clear();
    startTimer(); tick();
    document.body.classList.add('live-joue');
    majStatut();
  };
  L.stop = function () {
    if (!L.playing) return;
    L.playing = false; stopTimer(); killSession();
    if (L.pending) { const p = L.pending; L.pending = null; L.tracks = p.tracks; L.evalLines = p.lines; }
    L.vq.length = 0;
    document.body.classList.remove('live-joue');
    majStatut();
  };
  L.toggle = () => L.playing ? L.stop() : L.evaluate();

  // évalue le code de l'éditeur ; renvoie false s'il y a une erreur (la musique continue avec l'ancienne version)
  L.evaluate = function (noStart) {
    const code = ui.ta ? ui.ta.value : L.code;
    const r = compileCode(code);
    L.errors = r.errors; showErrors();
    if (r.errors.length) { renderHl(); majStatut(); return false; }
    L.nEval++;
    if (L.playing) {
      L.pending = { tracks: r.tracks, lines: r.lines, bpm: r.bpm, at: Math.ceil(L.pos - 1e-6) };
      flash('attente');
    } else {
      L.tracks = r.tracks; L.evalLines = r.lines; vizCache.clear();
      if (r.bpm) setTempo(r.bpm, 0);
      if (!noStart) L.play();
      flash('ok');
    }
    renderHl(); majStatut();
    return true;
  };

  /* =====================================================================
     7. Exemples
     ===================================================================== */
  const EX = [
    { id: 'premiers', ico: '👋', nom: 'Premiers pas', d: 'Un petit groove pour comprendre.', code:
`// Chaque ligne est une piste qui tourne en boucle (1 tour = 1 mesure).
// Change un mot puis Ctrl+Entrée (ou ⚡) : ça change à la mesure suivante.
bpm(110)
s("bd ~ [~ bd] ~")
s("~ sd ~ sd").room(0.2)
s("hh*8").gain(0.4)
note("<c2 a1 f1 g1>").sound("bass").lpf(900)
note("<[c4 e4 g4 e4]*2 [a3 c4 e4 c4]*2 [f3 a3 c4 a3]*2 [g3 b3 d4 b3]*2>").sound("pluck").delay(0.3).gain(0.5)` },
    { id: 'boombap', ico: '🎤', nom: 'Boom bap', d: 'Hip-hop des années 90, caisse claire qui claque.', code:
`// Boom bap : grosse caisse lourde, caisse claire sur 2 et 4
bpm(88)
s("bd ~ ~ [~ bd] ~ ~ bd ~").gain(1.1)
s("~ sd ~ sd").room(0.15)
s("[hh hh] [hh hh?] [hh hh] [hh oh]").gain(0.4)
note("c2 ~ [~ c2] ~ eb2 ~ ~ g1").sound("bass").lpf(500)
note("<[c4,eb4,g4,bb4] [ab3,c4,eb4,g4]>").sound("pad").gain(0.6).room(0.4)` },
    { id: 'house', ico: '🪩', nom: 'House', d: '4 temps, charleston ouverte sur le contretemps.', code:
`// House : la grosse caisse sur chaque temps
bpm(124)
s("bd*4")
s("~ cp ~ cp").room(0.2)
s("[~ oh]*4").gain(0.35)
s("hh*16").gain(0.15).pan("0.3 0.7")
note("<[~ a1]*4 [~ f1]*4 [~ c2]*4 [~ g1]*4>").sound("bass").lpf(700)
note("<[a3,c4,e4] [f3,a3,c4] [c4,e4,g4] [g3,b3,d4]>").sound("pad").gain(0.7).room(0.5)` },
    { id: 'trap', ico: '🔥', nom: 'Trap', d: 'Charleston en rafales et basse 808.', code:
`// Trap : tempo rapide mais la caisse claire tombe sur le 3e temps
bpm(140)
s("bd ~ ~ ~ ~ ~ bd ~ ~ ~ bd ~ ~ ~ ~ ~")
s("~ ~ cp ~").room(0.25)
s("[hh hh] [hh hh] [hh hh hh] [hh hh hh hh]").gain(0.35)
note("c1 ~ ~ ~ ~ ~ c1 ~ ~ ~ eb1 ~ ~ ~ ~ ~").sound("sub").release(0.6)
note("<[c5 eb5 g5 ~] [bb4 g4 ~ ~]>").sound("pluck").delay(0.4).gain(0.4).room(0.3)` },
    { id: 'techno', ico: '⚙️', nom: 'Techno', d: 'Une ligne acide dont le filtre s\'ouvre.', code:
`// Techno : le filtre de la ligne acide s'ouvre un peu plus à chaque mesure
bpm(130)
s("bd*4").gain(1.1)
s("[~ hh]*4").gain(0.4)
s("~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ ~ rim ~ rim ~").gain(0.5).delay(0.3)
s("~ cp").fast(2).room(0.3).gain(0.6)
note("c2 c2 c3 c2 eb2 c2 g2 c2").sound("saw").lpf("<400 800 1600 3000>").gain(0.8).delay(0.2)` },
    { id: 'ambiance', ico: '🌌', nom: 'Ambiance', d: 'Nappes lentes et petites étincelles.', code:
`// Ambiance : beaucoup de réverbération, peu de notes
bpm(70)
note("<[c3,g3,e4] [a2,e3,c4] [f2,c3,a3] [g2,d3,b3]>").sound("pad").room(0.8).gain(0.8)
note("e5 ~ g5 ~ b5 ~ ~ d6").sound("sine").delay(0.5).room(0.6).gain(0.3).slow(2)
s("~ ~ ~ rim").gain(0.25).room(0.6)
note("<c2 a1 f1 g1>").sound("sub").gain(0.5)` },
    { id: 'melodie', ico: '🎹', nom: 'Mélodie', d: 'Un lead qui chante sur des accords.', code:
`// Mélodie : un lead, une basse et une batterie toute simple
bpm(108)
s("bd ~ sd ~, hh*8").gain(0.7)
note("c4 e4 g4 b4 a4 g4 e4 d4").sound("lead").lpf(2400).delay(0.25).gain(0.8)
note("<c2 a1 f1 g1>").sound("bass")
note("<[c3,e3,g3] [a2,c3,e3] [f2,a2,c3] [g2,b2,d3]>").sound("pad").gain(0.5).room(0.4)` },
    { id: 'euclide', ico: '🌀', nom: 'Rythmes euclidiens', d: 'Des rythmes du monde avec (coups, cases).', code:
`// Rythmes euclidiens : bd(3,8) = 3 coups répartis le mieux possible sur 8 cases
bpm(115)
s("bd(3,8)")
s("rim(5,8,2)").gain(0.5)
s("hh(7,16)").gain(0.35)
s("tom(3,8,3) tom:2(2,8)").gain(0.6).room(0.2)
note("c3(5,8) <eb3 g3>(3,8)").sound("pluck").delay(0.25).gain(0.5)` }
  ];
  L.EX = EX;

  /* =====================================================================
     8. Interface : éditeur, coloration, erreurs, visualisation
     ===================================================================== */
  const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  const sp = (c, s) => '<span class="' + c + '">' + esc(s) + '</span>';
  function hlMini(s, base, li) {
    let o = '', j = 0;
    while (j < s.length) {
      const c = s[j];
      const m = WORD.exec(s.slice(j));
      if (m) { const w = m[0], isN = /^-?[\d.]+$/.test(w); o += '<span class="lv-w' + (isN ? ' lv-nb' : '') + '" data-k="' + li + ':' + (base + j) + '">' + esc(w) + '</span>'; j += w.length; continue; }
      if (c === '~') o += sp('lv-r', c);
      else if ('[]<>'.includes(c)) o += sp('lv-b', c);
      else if ('*/!@?(),_'.includes(c)) o += sp('lv-o', c);
      else o += esc(c);
      j++;
    }
    return o;
  }
  function hlLine(t, li) {
    let o = '', i = 0;
    while (i < t.length) {
      const c = t[i];
      if (c === '/' && t[i + 1] === '/') { o += sp('lv-cm', t.slice(i)); break; }
      if (c === '"' || c === '\'' || c === '`') {
        const j = t.indexOf(c, i + 1), fin = j < 0 ? t.length : j;
        o += sp('lv-q', c) + hlMini(t.slice(i + 1, fin), i + 1, li) + (j < 0 ? '' : sp('lv-q', c));
        i = j < 0 ? t.length : j + 1; continue;
      }
      if (/[A-Za-z_$]/.test(c)) {
        const w = /^[A-Za-z_$][\w$]*/.exec(t.slice(i))[0];
        const dot = t.slice(0, i).trimEnd().endsWith('.');
        const cls = dot ? ((METH[w] || MALIAS[w]) ? 'lv-me' : 'lv-id') : (HEADS[w] || w === 'bpm' || w === 'tempo') ? 'lv-fn' : 'lv-id';
        o += sp(cls, w); i += w.length; continue;
      }
      const nm = /^-?(\d+\.?\d*|\.\d+)/.exec(t.slice(i));
      if (nm && (c !== '.' || /\d/.test(t[i + 1]))) { o += sp('lv-n', nm[0]); i += nm[0].length; continue; }
      o += '().,;'.includes(c) ? sp('lv-p', c) : esc(c); i++;
    }
    return o;
  }
  let spans = new Map(), actifs = new Set();
  function renderHl() {
    if (!ui.ta) return;
    const lines = ui.ta.value.split('\n'), errL = new Set(L.errors.map(e => e.line));
    ui.code.innerHTML = lines.map((t, li) => {
      const x = hlLine(t, li);
      return errL.has(li) ? '<span class="lv-errl">' + (x || ' ') + '</span>' : x;
    }).join('\n') + '\n ';
    spans = new Map(); actifs = new Set();
    ui.code.querySelectorAll('[data-k]').forEach(s => spans.set(s.dataset.k, s));
    // gouttière : numéros + pastille de piste
    const pistes = new Map(); L.tracks.forEach((tr, i) => pistes.set(tr.line, i));
    ui.gutIn.innerHTML = '';
    lines.forEach((t, li) => {
      const ti = pistes.get(li), err = errL.has(li), stale = ti != null && L.evalLines[li] !== t;
      const d = h('div', { class: 'lv-gl' + (err ? ' err' : '') + (ti != null ? ' piste' : '') + (stale ? ' stale' : '') + (L.mute.has(li) ? ' muet' : ''), style: ti != null ? { '--c': SL.couleur(ti) } : null }, h('i'), String(li + 1));
      ui.gutIn.appendChild(d);
    });
    ui.gutRows = Array.from(ui.gutIn.children);
    syncScroll();
  }
  function syncScroll() {
    if (!ui.ta) return;
    ui.code.style.transform = 'translate(' + (-ui.ta.scrollLeft) + 'px,' + (-ui.ta.scrollTop) + 'px)';
    ui.gutIn.style.transform = 'translateY(' + (-ui.ta.scrollTop) + 'px)';
  }
  function showErrors() {
    const box = ui.err; if (!box) return;
    box.innerHTML = '';
    if (!L.errors.length) { box.hidden = true; return; }
    box.hidden = false;
    box.append(h('b', null, L.errors.length > 1 ? 'Oups, ' + L.errors.length + ' petits soucis' : 'Oups, un petit souci'),
      L.playing ? h('span', { class: 'lv-err-s' }, 'La musique continue avec ta dernière version qui marchait.') : null,
      h('ul', null, L.errors.slice(0, 5).map(e => h('li', null, h('button', { class: 'lv-err-l', title: 'Aller à cet endroit', onclick: () => allerA(e.line, e.col) }, 'Ligne ' + (e.line + 1)), ' ' + e.msg.charAt(0).toUpperCase() + e.msg.slice(1)))));
  }
  function allerA(li, col) {
    const ta = ui.ta, lines = ta.value.split('\n'); let p = 0;
    for (let i = 0; i < li && i < lines.length; i++) p += lines[i].length + 1;
    p += Math.min(col || 0, (lines[li] || '').length);
    ta.focus(); ta.setSelectionRange(p, p);
  }
  function flash(k) {
    const el = ui.edBox; if (!el) return;
    el.classList.remove('flash-ok', 'flash-attente'); void el.offsetWidth; el.classList.add('flash-' + k);
  }
  function majStatut() {
    if (!ui.play) return;
    ui.play.innerHTML = L.playing ? '<span class="ic">■</span> Stop' : '<span class="ic">▶</span> Jouer';
    ui.play.classList.toggle('on', L.playing);
    let txt = '', cls = '';
    const modif = ui.ta && L.evalLines.join('\n') !== ui.ta.value.replace(/\r/g, '');
    if (L.pending) { txt = '⏳ Nouveau code à la prochaine mesure…'; cls = 'attente'; }
    else if (L.errors.length) { txt = '⚠ Corrige l\'erreur puis réessaie'; cls = 'err'; }
    else if (modif && L.playing) { txt = '✎ Code modifié : Ctrl+Entrée pour l\'entendre'; cls = 'modif'; }
    else if (L.playing) { txt = '♪ ' + L.tracks.length + ' piste' + (L.tracks.length > 1 ? 's' : '') + ' en boucle'; cls = 'ok'; }
    else txt = 'Appuie sur Jouer (ou Ctrl+Entrée)';
    ui.statut.textContent = txt; ui.statut.className = 'lv-statut ' + cls;
  }
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(() => { try { localStorage.setItem('sillon-live', JSON.stringify({ code: ui.ta.value, bpm: L.bpm })); } catch (e) { } }, 300);
  }
  function setCode(code) {
    ui.ta.value = code; ui.ta.scrollTop = 0; ui.ta.scrollLeft = 0;
    L.errors = []; showErrors(); renderHl(); majStatut(); save();
  }
  L.setCode = c => setCode(c);
  L.loadExample = async function (id) {
    const ex = EX.find(x => x.id === id); if (!ex) return;
    const cur = ui.ta.value.trim();
    if (cur && !EX.some(x => x.code.trim() === cur) && cur !== ex.code.trim()) {
      const ok = await SL.confirm('Charger « ' + ex.nom + ' » ?', 'Ton code actuel va être remplacé. Pense à le partager ou le copier si tu veux le garder.', 'Charger');
      if (!ok) return;
    }
    setCode(ex.code);
    ui.exs.forEach(b => b.classList.toggle('on', b.dataset.id === id));
    L.evaluate();
    SL.toast(ex.ico + ' ' + ex.nom + (L.playing && L.nEval > 1 ? ' : ça démarre à la prochaine mesure' : ''), 'ok');
  };
  // partage : le code compressé dans l'adresse
  const b64e = s => btoa(unescape(encodeURIComponent(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const b64d = s => decodeURIComponent(escape(atob(s.replace(/-/g, '+').replace(/_/g, '/'))));
  L.shareUrl = () => location.origin + location.pathname + '?live=' + b64e(ui.ta.value) + '#live';
  async function partager() {
    const url = L.shareUrl();
    let ok = false;
    try { await navigator.clipboard.writeText(url); ok = true; } catch (e) { }
    if (ok) SL.toast('🔗 Lien copié ! Colle-le pour partager ton morceau.', 'ok', 3200);
    else SL.modal({ titre: 'Partager ton code', corps: h('div', null, h('p', { class: 'petit' }, 'Copie ce lien : il contient tout ton code.'), h('textarea', { class: 'champ lv-lien', readonly: true, rows: 4, onfocus: e => e.target.select() }, url)) });
  }
  function insert(txt, back) {
    const ta = ui.ta, a = ta.selectionStart, b = ta.selectionEnd;
    ta.focus(); ta.setRangeText(txt, a, b, 'end');
    if (back) ta.setSelectionRange(a + txt.length - back, a + txt.length - back);
    onInput();
  }
  function onInput() { renderHl(); majStatut(); save(); }

  function aideHtml() {
    const r = (code, txt) => '<tr><td><code>' + esc(code) + '</code></td><td>' + txt + '</td></tr>';
    return '<div class="lv-aide-g">' +
      '<div><h4>Le principe</h4><p>Chaque ligne est une <b>piste</b> qui tourne en boucle. Un tour de boucle = <b>une mesure</b> (4 temps). Les sons d\'un motif se partagent la mesure : <code>"bd sd"</code> = 2 sons, <code>"bd sd hh hh"</code> = 4 sons plus serrés.</p>' +
      '<p><kbd>Ctrl</kbd>+<kbd>Entrée</kbd> (ou ⚡) met à jour la musique <b>à la mesure suivante</b>, sans couper le son. <kbd>Ctrl</kbd>+<kbd>.</kbd> arrête tout. Une ligne qui commence par <code>//</code> est un commentaire : pratique pour couper une piste. <code>bpm(120)</code> règle le tempo.</p>' +
      '<h4>Les sons</h4><p><b>Batterie</b> : <code>bd</code> grosse caisse · <code>sd</code> caisse claire · <code>hh</code> charleston · <code>oh</code> charleston ouverte · <code>cp</code> clap · <code>rim</code> bord de caisse · <code>tom</code> · <code>cr</code> cymbale. Variante : <code>bd:1</code>, <code>tom:2</code>…</p>' +
      '<p><b>Instruments</b> : <code>bass</code> (ou <code>basse</code>) · <code>sub</code> (808) · <code>lead</code> · <code>pad</code> · <code>pluck</code> · et les ondes <code>sine</code>, <code>saw</code>, <code>square</code>, <code>triangle</code>.</p></div>' +
      '<div><h4>Mini-notation (entre guillemets)</h4><table>' +
      r('s("bd ~ sd ~")', 'sons de batterie, <code>~</code> = silence') +
      r('s("bd [hh hh]")', '<code>[ ]</code> sous-groupe : 2 sons dans une case') +
      r('s("hh*4")', 'répète 4 fois dans la case') +
      r('s("cp/2")', 'une mesure sur deux (ralentit)') +
      r('s("<bd sd cp>")', 'alternance : un par mesure') +
      r('s("bd!3 sd")', 'copie : <code>bd bd bd sd</code>') +
      r('s("bd@3 sd")', 'case 3 fois plus longue') +
      r('s("hh*8?")', 'une chance sur deux de jouer') +
      r('s("bd(3,8)")', 'rythme euclidien : 3 coups sur 8 cases') +
      r('s("bd*4, hh*8")', '<code>,</code> joue deux motifs en même temps') +
      '</table></div>' +
      '<div><h4>Notes</h4><table>' +
      r('note("c3 e3 g3")', 'do = c, ré = d, mi = e, fa = f, sol = g, la = a, si = b ; le chiffre = l\'octave') +
      r('note("eb3 f#3")', '<code>b</code> bémol, <code>#</code> dièse (ou un nombre MIDI : 60)') +
      r('note("[c3,e3,g3]")', 'accord : notes jouées ensemble') +
      '</table><h4>Modificateurs (à enchaîner)</h4><table>' +
      r('.sound("saw")', 'instrument des notes (par défaut : triangle)') +
      r('.gain(0.8)', 'volume, 1 = normal') +
      r('.lpf(800) .hpf(300)', 'filtre passe-bas / passe-haut (Hz)') +
      r('.room(0.3) .delay(0.3)', 'réverbération / écho calé sur le tempo') +
      r('.pan(0.2)', '0 gauche, 0.5 centre, 1 droite') +
      r('.fast(2) .slow(2)', 'deux fois plus vite / plus lent') +
      r('.rev()', 'joue la mesure à l\'envers') +
      r('.attack(0.1) .release(0.5)', 'début et fin du son (secondes)') +
      r('.lpf("<400 2000>")', 'un motif marche aussi comme valeur') +
      '</table><p class="lv-credit">Idée de la mini-notation : TidalCycles et Strudel. Le moteur, les sons et ce code sont faits maison pour Sillon.</p></div></div>';
  }

  L.init = function () {
    const root = SL.$('#v-live'); if (!root) return;
    try { const s = JSON.parse(localStorage.getItem('sillon-live') || 'null'); if (s && s.code) { L.code = s.code; if (s.bpm) L.bpm = SL.clamp(+s.bpm, 40, 240); } } catch (e) { }
    // code partagé dans l'adresse
    try {
      const q = new URLSearchParams(location.search).get('live');
      if (q) { L.code = b64d(q); const m = /bpm\((\d+(\.\d+)?)\)/.exec(L.code); if (m) L.bpm = SL.clamp(+m[1], 40, 240); L.fromUrl = true; const u = new URL(location.href); u.searchParams.delete('live'); history.replaceState(null, '', u.pathname + u.search + (u.hash || '#live')); }
    } catch (e) { SL.toast('Le lien partagé est abîmé : je garde ton code', 'warn'); }
    if (!L.code) L.code = EX[0].code;
    L.cps = L.bpm / 240;

    ui.ta = h('textarea', { class: 'lv-ta', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', 'aria-label': 'Code du live : une piste par ligne', enterkeyhint: 'enter' });
    ui.ta.value = L.code;
    ui.code = h('code');
    ui.gutIn = h('div', { class: 'lv-gut-in' });
    ui.ta.addEventListener('input', onInput);
    ui.ta.addEventListener('scroll', syncScroll);
    ui.ta.addEventListener('keydown', e => {
      const ctrl = e.ctrlKey || e.metaKey;
      if (ctrl && e.key === 'Enter') { e.preventDefault(); L.evaluate(); return; }
      if ((ctrl && e.key === '.') || (e.altKey && e.key === '.')) { e.preventDefault(); L.stop(); return; }
      if (e.key === 'Tab' && !e.shiftKey && !ctrl) { e.preventDefault(); insert('  '); return; }
    });
    ui.edBox = h('div', { class: 'lv-code' },
      h('div', { class: 'lv-gut', 'aria-hidden': 'true' }, ui.gutIn),
      h('div', { class: 'lv-area' }, h('pre', { class: 'lv-hl', 'aria-hidden': 'true' }, ui.code), ui.ta));
    // barre de symboles pour les claviers tactiles
    const keys = [['s("…")', 's("")', 2], ['note("…")', 'note("")', 2], ['"', '"'], ['~', '~'], ['[ ]', '[]', 1], ['< >', '<>', 1], ['*', '*'], ['( )', '()', 1], ['.', '.'], [',', ','], ['⏎', '\n']];
    ui.keys = h('div', { class: 'lv-keys', role: 'group', 'aria-label': 'Symboles' }, keys.map(([lab, txt, back]) => h('button', { class: 'mini', type: 'button', onpointerdown: e => e.preventDefault(), onclick: () => insert(txt, back) }, lab)));
    ui.err = h('div', { class: 'lv-err', hidden: true, role: 'alert' });
    ui.play = h('button', { class: 'btn plein grand lv-play', onclick: () => L.toggle() });
    ui.bpm = h('input', { type: 'number', min: 40, max: 240, step: 1, value: L.bpm, 'aria-label': 'Tempo en BPM', inputmode: 'numeric' });
    ui.bpm.addEventListener('change', () => L.setBpm(ui.bpm.value));
    const bpmBtn = d => h('button', { class: 'mini', type: 'button', 'aria-label': d > 0 ? 'Plus rapide' : 'Plus lent', onclick: () => { L.setBpm(L.bpm + d); ui.bpm.value = L.bpm; } }, d > 0 ? '+' : '−');
    ui.beats = h('div', { class: 'lv-beats', 'aria-hidden': 'true' }, h('i'), h('i'), h('i'), h('i'));
    ui.mes = h('span', { class: 'lv-mes' }, '—');
    ui.statut = h('div', { class: 'lv-statut' });
    ui.cv = h('canvas', { class: 'lv-cv', 'aria-label': 'Grille des pistes : clique sur une piste pour la couper ou la remettre' });
    ui.cv.addEventListener('click', e => {
      const b = ui.cv.getBoundingClientRect(), y = e.clientY - b.top, i = Math.floor((y - 24) / 30);
      const tr = L.tracks[i]; if (!tr) return;
      if (L.mute.has(tr.line)) L.mute.delete(tr.line); else L.mute.add(tr.line);
      SL.toast((L.mute.has(tr.line) ? '🔇 Piste coupée : ' : '🔊 Piste remise : ') + tr.nom);
      renderHl();
    });
    ui.exs = EX.map(x => h('button', { class: 'lv-ex', 'data-id': x.id, onclick: () => L.loadExample(x.id) },
      h('span', { class: 'lv-ex-i' }, x.ico), h('b', null, x.nom), h('small', null, (/bpm\((\d+)/.exec(x.code) || [, '120'])[1] + ' BPM', h('span', null, ' · ' + x.d))));
    const aide = h('details', { class: 'panel lv-aide', open: window.innerWidth > 760 }, h('summary', null, h('h3', null, 'Aide : la syntaxe'), h('small', null, 'tout ce que tu peux écrire')), h('div', { html: aideHtml() }));
    root.append(
      h('div', { class: 'vue-h' }, h('h2', null, 'Live'), h('p', null, 'Écris des motifs, ils jouent en boucle. Chaque ligne est une piste : change un mot, appuie sur Ctrl+Entrée (ou ⚡) et la musique suit à la mesure suivante, sans s\'arrêter. Comme les live coders !')),
      h('div', { class: 'lv-bar panel' },
        ui.play,
        h('button', { class: 'btn grand lv-eval', title: 'Mettre à jour (Ctrl+Entrée)', onclick: () => L.evaluate() }, '⚡ Mettre à jour', h('kbd', null, 'Ctrl+Entrée')),
        h('div', { class: 'lv-bpm' }, bpmBtn(-1), h('label', null, ui.bpm, h('small', null, 'BPM')), bpmBtn(1)),
        h('div', { class: 'lv-pulse' }, ui.beats, ui.mes),
        h('span', { class: 'sp' }),
        h('button', { class: 'btn', onclick: partager }, '🔗 Partager'),
        h('button', { class: 'btn', onclick: () => { aide.open = true; aide.scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, '? Aide')),
      h('div', { class: 'lv-grid' },
        h('div', { class: 'panel lv-ed' }, h('div', { class: 'panel-h' }, h('h3', null, 'Code'), h('small', null, 'une piste par ligne'), h('span', { class: 'sp' }), ui.statut), ui.edBox, ui.keys, ui.err),
        h('div', { class: 'lv-side' },
          h('div', { class: 'panel lv-viz' }, h('div', { class: 'panel-h' }, h('h3', null, 'En direct'), h('small', null, 'clique sur une piste pour la couper')), ui.cv),
          h('div', { class: 'panel lv-exs' }, h('div', { class: 'panel-h' }, h('h3', null, 'Exemples'), h('small', null, 'clique pour charger et jouer')), h('div', { class: 'lv-ex-g' }, ui.exs)))),
      aide);
    // pré-compile (sans jouer) pour la gouttière et la grille
    const r = compileCode(ui.ta.value);
    if (!r.errors.length) { L.tracks = r.tracks; L.evalLines = r.lines; if (r.bpm) { L.bpm = r.bpm; L.cps = r.bpm / 240; ui.bpm.value = r.bpm; } }
    renderHl(); majStatut();
    SL.on('transport', () => { if (SL.E.playing && L.playing) L.stop(); });
    requestAnimationFrame(boucle);
  };
  L.show = function () { renderHl(); majStatut(); if (L.fromUrl) { L.fromUrl = false; SL.toast('🔗 Code partagé chargé : appuie sur Jouer !', 'ok', 3500); } };
  // raccourcis quand le curseur n'est pas dans l'éditeur
  L.key = function (e) {
    const ctrl = e.ctrlKey || e.metaKey;
    if (e.key === ' ' && !ctrl) { if (/^(BUTTON|SUMMARY|A)$/.test(e.target.tagName)) return 'natif'; L.toggle(); return true; }
    if (ctrl && e.key === 'Enter') { L.evaluate(); return true; }
    if (ctrl && e.key === '.') { L.stop(); return true; }
    return false;
  };

  /* ---------- dessin ---------- */
  const vizCache = new Map();
  function cycleEvents(ti, c) {
    const k = ti + ':' + c;
    if (!vizCache.has(k)) {
      if (vizCache.size > 64) vizCache.clear();
      let ev = []; try { ev = L.tracks[ti].pat.q(c, c + 1).slice(0, MAX_EV); } catch (e) { }
      vizCache.set(k, ev);
    }
    return vizCache.get(k);
  }
  function boucle() {
    requestAnimationFrame(boucle);
    if (!document.body.classList.contains('vue-live')) return;
    const ctx = SL.E.ctx, now = ctx ? ctx.currentTime : 0;
    const cyc = L.playing && ctx ? Math.max(0, cycleAt(now)) : 0, c = Math.floor(cyc);
    // pulsation des temps
    const beat = L.playing ? Math.floor((cyc - c) * 4) : -1;
    for (let i = 0; i < 4; i++) ui.beats.children[i].classList.toggle('on', i === beat);
    ui.mes.textContent = L.playing ? 'Mesure ' + (c + 1) : 'à l\'arrêt';
    // évènements actifs (surlignage du code + gouttière)
    while (L.vq.length && L.vq[0].e < now - 0.5) L.vq.shift();
    const on = new Set(), lignes = new Set();
    const edLines = ui.ta.value.split('\n');
    for (const v of L.vq) if (v.t <= now && now < Math.max(v.e, v.t + 0.09)) {
      lignes.add(v.line);
      if (v.loc && edLines[v.line] === L.evalLines[v.line]) on.add(v.line + ':' + v.loc[0]);
    }
    for (const k of actifs) if (!on.has(k)) { const s = spans.get(k); if (s) s.classList.remove('on'); }
    for (const k of on) if (!actifs.has(k)) { const s = spans.get(k); if (s) s.classList.add('on'); }
    actifs = on;
    if (ui.gutRows) ui.gutRows.forEach((d, i) => d.classList.toggle('joue', lignes.has(i)));
    if (L.swapAt != null && L.playing && cyc >= L.swapAt) { L.swapAt = null; flash('ok'); renderHl(); majStatut(); }
    // grille
    const cv = ui.cv, W = cv.parentElement.clientWidth - 28; if (W <= 0) return;
    const n = L.tracks.length, RH = 30, TOP = 24, VU = 22, LAB = Math.min(110, W * 0.26);
    const H = TOP + Math.max(3, n) * RH + 6, g = SL.canvasFit(cv, W, H), gw = W - LAB - VU - 8;
    g.fillStyle = '#0a0712'; g.fillRect(0, 0, W, H);
    // repères : 16 doubles-croches, 4 temps
    for (let k = 0; k <= 16; k++) {
      const x = LAB + k / 16 * gw;
      g.fillStyle = k % 4 === 0 ? 'rgba(255,255,255,.13)' : 'rgba(255,255,255,.04)'; g.fillRect(x, TOP - 4, 1, H - TOP);
      if (k < 16 && k % 4 === 0) { const lit = L.playing && beat === k / 4; g.fillStyle = lit ? '#f472b6' : '#6f6788'; g.font = '700 10px system-ui'; g.textAlign = 'left'; g.fillText(String(k / 4 + 1), x + 4, 12); }
    }
    if (!n) { g.fillStyle = '#6f6788'; g.font = '13px system-ui'; g.textAlign = 'center'; g.fillText('Écris une ligne comme s("bd ~ sd ~") puis Jouer', LAB + gw / 2, TOP + RH * 1.5); }
    L.tracks.forEach((tr, ti) => {
      const y = TOP + ti * RH, col = SL.couleur(ti), muet = L.mute.has(tr.line);
      g.globalAlpha = muet ? 0.35 : 1;
      g.fillStyle = col; g.fillRect(0, y + 6, 3, RH - 12);
      g.fillStyle = '#e8e2f6'; g.font = '700 11.5px system-ui'; g.textAlign = 'left';
      let nom = tr.nom; while (nom.length > 3 && g.measureText(nom).width > LAB - 16) nom = nom.slice(0, -2) + '…';
      g.fillText(nom, 9, y + RH / 2 + 1);
      g.fillStyle = '#6f6788'; g.font = '600 9.5px system-ui'; g.fillText(muet ? 'coupée' : 'ligne ' + (tr.line + 1), 9, y + RH / 2 + 12);
      for (const ev of cycleEvents(ti, c)) {
        const x0 = LAB + (ev.s - c) * gw, w = Math.max(3, Math.min(ev.e - ev.s, c + 1 - ev.s) * gw - 2);
        const act = L.playing && cyc >= ev.s && cyc < ev.e, age = (cyc - ev.s) / L.cps;
        const k = act ? 0.45 + 0.55 * Math.exp(-age * 7) : 0.28;
        g.globalAlpha = (muet ? 0.35 : 1) * k; g.fillStyle = col;
        if (act && !muet) { g.shadowColor = col; g.shadowBlur = 14 * Math.exp(-age * 5); }
        SL.rrect(g, x0 + 1, y + 5, w, RH - 10, 4); g.fill(); g.shadowBlur = 0;
      }
      g.globalAlpha = 1;
    });
    if (L.playing) { const x = LAB + (cyc - c) * gw; g.fillStyle = '#fff'; g.globalAlpha = 0.85; g.fillRect(x, TOP - 6, 2, H - TOP + 2); g.globalAlpha = 1; }
    // vumètre
    if (G) {
      const vx = W - VU + 2, vh = H - TOP;
      G.an.forEach((a, i) => {
        a.getFloatTimeDomainData(G.tb); let p = 0; for (let k = 0; k < G.tb.length; k++) p = Math.max(p, Math.abs(G.tb[k]));
        const lv = Math.max(0, 1 + SL.gainToDb(p) / 48), x = vx + i * 9;
        g.fillStyle = 'rgba(255,255,255,.06)'; g.fillRect(x, TOP - 4, 7, vh);
        const gr = g.createLinearGradient(0, H, 0, TOP); gr.addColorStop(0, '#5eead4'); gr.addColorStop(0.6, '#a78bfa'); gr.addColorStop(0.85, '#f472b6'); gr.addColorStop(1, '#fb7185');
        g.fillStyle = gr; g.fillRect(x, TOP - 4 + vh * (1 - lv), 7, vh * lv);
      });
    }
  }

  // petit accès pour les tests automatiques
  L.test = {
    events: (code, a, b) => { const r = compileCode(code); if (r.errors.length) return { errors: r.errors }; return r.tracks.map(tr => tr.pat.q(a, b).map(e => ({ s: +e.s.toFixed(6), e: +e.e.toFixed(6), v: e.v.s || e.v.note, ctl: Object.assign({}, e.v, { loc: undefined }) }))); },
    state: () => ({ playing: L.playing, bpm: L.bpm, cps: L.cps, pos: L.pos, nSched: L.nSched, tracks: L.tracks.length, pending: !!L.pending, errors: L.errors.map(e => ({ line: e.line, msg: e.msg })), ctx: SL.E.ctx && SL.E.ctx.state, now: SL.E.ctx && SL.E.ctx.currentTime }),
    log: () => L.log.slice(),
    peak: () => { if (!G) return 0; let p = 0; for (const a of G.an) { a.getFloatTimeDomainData(G.tb); for (let k = 0; k < G.tb.length; k++) p = Math.max(p, Math.abs(G.tb[k])); } return p; }
  };
})();
