/* Sillon — effets Web Audio (marchent en temps réel et dans OfflineAudioContext) */
(function () {
  'use strict';
  const SL = window.SL;

  const DIV = [['1/16', '1/16'], ['1/8', '1/8'], ['1/8.', '1/8 pointée'], ['1/4', '1/4'], ['1/4.', '1/4 pointée'], ['1/2', '1/2'], ['1', '1 mesure']];
  const DIVB = { '1/32': 0.125, '1/16': 0.25, '1/8T': 1 / 3, '1/8': 0.5, '1/8.': 0.75, '1/4': 1, '1/4.': 1.5, '1/2': 2, '1': 4 };
  const PATTERNS = { trance: 'x.xx.xx.x.xx.x.x', hachoir: 'x.x.x.x.x.x.x.x.', syncope: 'x..x..x...x..x..', croches: 'xx..xx..xx..xx..', galop: 'x.xxx.xxx.xxx.xx', stutter: 'xxxxxxxx.x.x.x.x' };
  const patBits = s => { let b = 0; for (let i = 0; i < 16; i++) if (s[i] === 'x') b |= 1 << i; return b; };

  /* ---------- réverbération : réponse impulsionnelle générée ---------- */
  const irCache = new Map();
  function impulse(ctx, secs, damp) {
    const sr = ctx.sampleRate, key = sr + '|' + secs.toFixed(2) + '|' + damp.toFixed(2);
    let b = irCache.get(key);
    if (b) return b;
    const n = Math.max(1, Math.round(secs * sr)), data = [];
    let seed = 1234567;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 2147483648 - 1; };
    for (let c = 0; c < 2; c++) {
      const d = new Float32Array(n); let lp = 0;
      for (let i = 0; i < n; i++) {
        const t = i / n, a = 0.95 - (0.95 - 0.06) * Math.pow(t, 0.6) * damp;
        lp += a * (rnd() - lp);
        let env = Math.exp(-6.9 * t) * (i < sr * 0.004 ? i / (sr * 0.004) : 1);
        // premières réflexions
        if (i < sr * 0.08 && rnd() > 0.995) lp += rnd() * 0.8;
        d[i] = lp * env;
      }
      data.push(d);
    }
    b = ctx.createBuffer(2, n, sr);
    b.copyToChannel(data[0], 0); b.copyToChannel(data[1], 1);
    if (irCache.size > 24) irCache.delete(irCache.keys().next().value);
    irCache.set(key, b);
    return b;
  }

  // nœuds qui tournent tout seuls (oscillateurs, worklets) : collectés pour être arrêtés quand le graphe est reconstruit
  let COL = null;
  const collect = arr => { COL = arr; };
  const keep = n => { if (COL && n) COL.push(n); return n; };
  function lfo(ctx, rate, depth, type) {
    const o = keep(ctx.createOscillator()); o.type = type || 'sine'; o.frequency.value = rate;
    const g = ctx.createGain(); g.gain.value = depth; o.connect(g); o.start();
    return { o, g };
  }
  function passthrough(ctx) { const g = ctx.createGain(); return { in: g, out: g, set() { } }; }
  function modNode(ctx, env, cfg) {
    if (!env.worklets) return null;
    try {
      return keep(new AudioWorkletNode(ctx, 'sl-mod', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [2], processorOptions: Object.assign({ bpm: env.bpm, t0: env.t0 || 0 }, cfg) }));
    } catch (e) { return null; }
  }

  const DEFS = {
    eq3: {
      nom: 'EQ 3 bandes', ico: '≋', mix: false,
      params: [
        { k: 'low', nom: 'Graves', min: -30, max: 12, def: 0, unite: ' dB', bip: true },
        { k: 'mid', nom: 'Médiums', min: -24, max: 12, def: 0, unite: ' dB', bip: true },
        { k: 'midf', nom: 'Fréq. méd.', min: 200, max: 5000, def: 1000, log: true, unite: ' Hz' },
        { k: 'high', nom: 'Aigus', min: -30, max: 12, def: 0, unite: ' dB', bip: true }],
      build(ctx) {
        const lo = ctx.createBiquadFilter(), mi = ctx.createBiquadFilter(), hi = ctx.createBiquadFilter();
        lo.type = 'lowshelf'; lo.frequency.value = 220; mi.type = 'peaking'; mi.Q.value = 0.9; hi.type = 'highshelf'; hi.frequency.value = 4000;
        lo.connect(mi).connect(hi);
        return { in: lo, out: hi, set(p) { lo.gain.value = p.low; mi.gain.value = p.mid; mi.frequency.value = p.midf; hi.gain.value = p.high; } };
      }
    },
    filtre: {
      nom: 'Filtre', ico: '⌒', mix: false,
      params: [
        { k: 'type', nom: 'Type', choix: [['lowpass', 'Passe-bas'], ['highpass', 'Passe-haut'], ['bandpass', 'Passe-bande'], ['notch', 'Coupe-bande']], def: 'lowpass' },
        { k: 'freq', nom: 'Coupure', min: 20, max: 20000, def: 1200, log: true, unite: ' Hz' },
        { k: 'q', nom: 'Résonance', min: 0.1, max: 24, def: 1.2, log: true },
        { k: 'raide', nom: 'Pente 24 dB', type: 'bool', def: false }],
      build(ctx) {
        const a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), out = ctx.createGain();
        a.connect(b).connect(out);
        return {
          in: a, out, auto: a.frequency, set(p) {
            const ny = ctx.sampleRate * 0.49;
            for (const f of [a, b]) { f.type = p.type; f.frequency.value = Math.min(p.freq, ny); }
            a.Q.value = p.q; b.Q.value = p.raide ? 0.7 : 0.0001;
            b.type = p.raide ? p.type : 'allpass'; if (!p.raide) b.frequency.value = Math.min(20000, ny);
          }
        };
      }
    },
    reverb: {
      nom: 'Réverbération', ico: '◌', mixDef: 0.3,
      params: [
        { k: 'taille', nom: 'Taille', min: 0.3, max: 9, def: 2.4, log: true, unite: ' s' },
        { k: 'predelay', nom: 'Pré-délai', min: 0, max: 0.2, def: 0.02, unite: ' s' },
        { k: 'damp', nom: 'Amorti', min: 0, max: 1, def: 0.5 },
        { k: 'hp', nom: 'Coupe-bas', min: 20, max: 1000, def: 150, log: true, unite: ' Hz' }],
      build(ctx) {
        const pre = ctx.createDelay(1), conv = ctx.createConvolver(), hp = ctx.createBiquadFilter(), out = ctx.createGain();
        hp.type = 'highpass'; out.gain.value = 1.4;
        pre.connect(hp).connect(conv).connect(out);
        let last = '';
        return { in: pre, out, set(p) { pre.delayTime.value = p.predelay; hp.frequency.value = p.hp; const k = p.taille.toFixed(2) + p.damp.toFixed(2); if (k !== last) { last = k; conv.buffer = impulse(ctx, p.taille, p.damp); } } };
      }
    },
    delay: {
      nom: 'Écho / Delay', ico: '⋯', mixDef: 0.3,
      params: [
        { k: 'temps', nom: 'Temps', choix: DIV, def: '1/8.' },
        { k: 'fb', nom: 'Répétitions', min: 0, max: 0.92, def: 0.45 },
        { k: 'ton', nom: 'Couleur', min: 500, max: 16000, def: 4500, log: true, unite: ' Hz' },
        { k: 'pp', nom: 'Ping-pong', type: 'bool', def: true }],
      build(ctx, env) {
        const inp = ctx.createGain(), dL = ctx.createDelay(4), dR = ctx.createDelay(4), tone = ctx.createBiquadFilter(), m = ctx.createChannelMerger(2), out = ctx.createGain();
        const fbLL = ctx.createGain(), fbLR = ctx.createGain(), fbRL = ctx.createGain(), toR = ctx.createGain();
        tone.type = 'lowpass';
        inp.connect(tone).connect(dL);
        dL.connect(fbLL).connect(tone); dL.connect(fbLR).connect(dR); dR.connect(fbRL).connect(tone);
        dL.connect(m, 0, 0); dR.connect(m, 0, 1); dL.connect(toR).connect(m, 0, 1);
        m.connect(out);
        let lastP = null;
        const set = p => {
          lastP = p;
          const T = Math.min(3.9, (DIVB[p.temps] || 0.75) * 60 / env.bpm);
          dL.delayTime.value = T; dR.delayTime.value = T; tone.frequency.value = Math.min(p.ton, ctx.sampleRate * 0.49);
          if (p.pp) { fbLL.gain.value = 0; fbLR.gain.value = 1; fbRL.gain.value = p.fb; toR.gain.value = 0; }
          else { fbLL.gain.value = p.fb; fbLR.gain.value = 0; fbRL.gain.value = 0; toR.gain.value = 1; }
        };
        return { in: inp, out, set, bpm() { if (lastP) set(lastP); } };
      }
    },
    dist: {
      nom: 'Distorsion', ico: '⚡', mixDef: 1,
      params: [
        { k: 'drive', nom: 'Saturation', min: 0, max: 1, def: 0.4 },
        { k: 'ton', nom: 'Tonalité', min: 400, max: 18000, def: 7000, log: true, unite: ' Hz' },
        { k: 'mode', nom: 'Caractère', choix: [['doux', 'Lampe'], ['dur', 'Fuzz'], ['fold', 'Repli']], def: 'doux' }],
      build(ctx) {
        const ws = ctx.createWaveShaper(), lp = ctx.createBiquadFilter(), out = ctx.createGain();
        ws.oversample = '4x'; lp.type = 'lowpass'; ws.connect(lp).connect(out);
        let last = '';
        return {
          in: ws, out, set(p) {
            lp.frequency.value = Math.min(p.ton, ctx.sampleRate * 0.49);
            const key = p.drive.toFixed(3) + p.mode; if (key === last) return; last = key;
            const n = 2048, c = new Float32Array(n), k = 1 + p.drive * 60;
            for (let i = 0; i < n; i++) {
              const x = i / (n - 1) * 2 - 1;
              c[i] = p.mode === 'dur' ? Math.max(-1, Math.min(1, x * k * 0.6)) * 0.8 + Math.tanh(x * k) * 0.2
                : p.mode === 'fold' ? Math.sin(x * (1 + p.drive * 6) * Math.PI / 2)
                  : Math.tanh(x * k) / Math.tanh(k);
            }
            ws.curve = c; out.gain.value = 0.85 - p.drive * 0.3;
          }
        };
      }
    },
    crusher: {
      nom: 'Bitcrusher', ico: '▦', mixDef: 1,
      params: [
        { k: 'bits', nom: 'Bits', min: 1, max: 16, def: 8, pas: 1 },
        { k: 'reduce', nom: 'Échantillonnage ÷', min: 1, max: 40, def: 4, pas: 1 }],
      build(ctx, env) {
        let node = null;
        if (env.worklets) try { node = keep(new AudioWorkletNode(ctx, 'sl-crusher', { outputChannelCount: [2] })); } catch (e) { node = null; }
        if (!node) {
          const ws = ctx.createWaveShaper();
          return { in: ws, out: ws, set(p) { const n = 4096, c = new Float32Array(n), q = Math.pow(2, p.bits - 1); for (let i = 0; i < n; i++) { const x = i / (n - 1) * 2 - 1; c[i] = Math.round(x * q) / q; } ws.curve = c; } };
        }
        return { in: node, out: node, set(p) { node.parameters.get('bits').value = p.bits; node.parameters.get('reduce').value = p.reduce; } };
      }
    },
    comp: {
      nom: 'Compresseur', ico: '◧', mix: false,
      params: [
        { k: 'seuil', nom: 'Seuil', min: -60, max: 0, def: -20, unite: ' dB' },
        { k: 'ratio', nom: 'Ratio', min: 1, max: 20, def: 4, log: true },
        { k: 'att', nom: 'Attaque', min: 0.001, max: 0.3, def: 0.008, log: true, unite: ' s' },
        { k: 'rel', nom: 'Relâche', min: 0.02, max: 1, def: 0.2, log: true, unite: ' s' },
        { k: 'gain', nom: 'Gain', min: 0, max: 24, def: 5, unite: ' dB' }],
      build(ctx) {
        const c = ctx.createDynamicsCompressor(), g = ctx.createGain();
        c.knee.value = 8; c.connect(g);
        return { in: c, out: g, comp: c, set(p) { c.threshold.value = p.seuil; c.ratio.value = p.ratio; c.attack.value = p.att; c.release.value = p.rel; g.gain.value = SL.dbToGain(p.gain); } };
      }
    },
    chorus: {
      nom: 'Chorus', ico: '≈', mixDef: 0.5,
      params: [
        { k: 'rate', nom: 'Vitesse', min: 0.05, max: 6, def: 0.8, log: true, unite: ' Hz' },
        { k: 'depth', nom: 'Profondeur', min: 0, max: 1, def: 0.5 }],
      build(ctx) {
        const inp = ctx.createGain(), sp = ctx.createChannelSplitter(2), m = ctx.createChannelMerger(2), out = ctx.createGain();
        const dL = ctx.createDelay(0.1), dR = ctx.createDelay(0.1);
        dL.delayTime.value = 0.022; dR.delayTime.value = 0.026;
        inp.connect(sp); sp.connect(dL, 0); sp.connect(dR, 1); dL.connect(m, 0, 0); dR.connect(m, 0, 1); m.connect(out);
        const l1 = lfo(ctx, 0.8, 0.004), l2 = lfo(ctx, 0.8 * 1.07, -0.004);
        l1.g.connect(dL.delayTime); l2.g.connect(dR.delayTime);
        return { in: inp, out, set(p) { l1.o.frequency.value = p.rate; l2.o.frequency.value = p.rate * 1.07; l1.g.gain.value = 0.008 * p.depth; l2.g.gain.value = -0.008 * p.depth; } };
      }
    },
    flanger: {
      nom: 'Flanger', ico: '∿', mixDef: 0.5,
      params: [
        { k: 'rate', nom: 'Vitesse', min: 0.03, max: 4, def: 0.25, log: true, unite: ' Hz' },
        { k: 'depth', nom: 'Profondeur', min: 0, max: 1, def: 0.7 },
        { k: 'fb', nom: 'Réinjection', min: -0.95, max: 0.95, def: 0.6, bip: true }],
      build(ctx) {
        const inp = ctx.createGain(), d = ctx.createDelay(0.05), fb = ctx.createGain(), out = ctx.createGain();
        d.delayTime.value = 0.004;
        inp.connect(d); d.connect(fb).connect(d); d.connect(out);
        const l = lfo(ctx, 0.25, 0.003); l.g.connect(d.delayTime);
        return { in: inp, out, set(p) { l.o.frequency.value = p.rate; l.g.gain.value = 0.0035 * p.depth; fb.gain.value = p.fb; } };
      }
    },
    phaser: {
      nom: 'Phaser', ico: '◑', mixDef: 0.6,
      params: [
        { k: 'rate', nom: 'Vitesse', min: 0.03, max: 8, def: 0.4, log: true, unite: ' Hz' },
        { k: 'depth', nom: 'Profondeur', min: 0, max: 1, def: 0.7 },
        { k: 'fb', nom: 'Réinjection', min: 0, max: 0.85, def: 0.4 }],
      build(ctx) {
        const inp = ctx.createGain(), out = ctx.createGain(), fb = ctx.createGain(), fd = ctx.createDelay(0.01);
        const st = []; let prev = inp;
        const l = lfo(ctx, 0.4, 600);
        for (let i = 0; i < 6; i++) { const f = ctx.createBiquadFilter(); f.type = 'allpass'; f.frequency.value = 900; f.Q.value = 0.6; l.g.connect(f.frequency); prev.connect(f); prev = f; st.push(f); }
        prev.connect(out); prev.connect(fb).connect(fd).connect(st[0]); fd.delayTime.value = 0.003;
        return { in: inp, out, set(p) { l.o.frequency.value = p.rate; l.g.gain.value = 800 * p.depth; fb.gain.value = p.fb; } };
      }
    },
    tremolo: {
      nom: 'Trémolo', ico: '〰', mix: false,
      params: [
        { k: 'div', nom: 'Rythme', choix: [['1/32', '1/32'], ['1/16', '1/16'], ['1/8T', '1/8 triolet'], ['1/8', '1/8'], ['1/4', '1/4'], ['1/2', '1/2']], def: '1/8' },
        { k: 'depth', nom: 'Profondeur', min: 0, max: 1, def: 0.7 },
        { k: 'shape', nom: 'Forme', choix: [['sine', 'Douce'], ['carre', 'Carrée'], ['dent', 'Dent de scie']], def: 'sine' }],
      build(ctx, env) {
        const n = modNode(ctx, env, { mode: 'trem' }); if (!n) return passthrough(ctx);
        return { in: n, out: n, mod: n, set(p) { n.port.postMessage({ div: DIVB[p.div] || 0.5, depth: p.depth, shape: p.shape }); } };
      }
    },
    widener: {
      nom: 'Élargisseur stéréo', ico: '↔', mix: false,
      params: [{ k: 'largeur', nom: 'Largeur', min: 0, max: 2.5, def: 1.6 }],
      build(ctx) {
        const sp = ctx.createChannelSplitter(2), m = ctx.createChannelMerger(2);
        const ll = ctx.createGain(), lr = ctx.createGain(), rl = ctx.createGain(), rr = ctx.createGain();
        sp.connect(ll, 0); sp.connect(lr, 0); sp.connect(rl, 1); sp.connect(rr, 1);
        ll.connect(m, 0, 0); rl.connect(m, 0, 0); lr.connect(m, 0, 1); rr.connect(m, 0, 1);
        return { in: sp, out: m, set(p) { const a = 0.5 + 0.5 * p.largeur, b = 0.5 - 0.5 * p.largeur; ll.gain.value = a; rr.gain.value = a; rl.gain.value = b; lr.gain.value = b; } };
      }
    },
    pump: {
      nom: 'Pompe (sidechain)', ico: '◖', mix: false,
      params: [
        { k: 'div', nom: 'Rythme', choix: [['1/8', '1/8'], ['1/4', 'Chaque temps'], ['1/2', 'Tous les 2 temps']], def: '1/4' },
        { k: 'depth', nom: 'Profondeur', min: 0, max: 1, def: 0.75 },
        { k: 'rel', nom: 'Retour', min: 0.15, max: 0.98, def: 0.6 }],
      build(ctx, env) {
        const n = modNode(ctx, env, { mode: 'pump' }); if (!n) return passthrough(ctx);
        return { in: n, out: n, mod: n, set(p) { n.port.postMessage({ div: DIVB[p.div] || 1, depth: p.depth, rel: p.rel }); } };
      }
    },
    gater: {
      nom: 'Gate rythmique', ico: '▮▯', mix: false,
      params: [
        { k: 'motif', nom: 'Motif', choix: [['trance', 'Trance'], ['hachoir', 'Hachoir'], ['syncope', 'Syncopé'], ['croches', 'Croches'], ['galop', 'Galop'], ['stutter', 'Stutter']], def: 'trance' },
        { k: 'depth', nom: 'Profondeur', min: 0, max: 1, def: 1 },
        { k: 'smooth', nom: 'Douceur', min: 0.5, max: 30, def: 3, log: true, unite: ' ms' }],
      build(ctx, env) {
        const n = modNode(ctx, env, { mode: 'gate', div: 4 }); if (!n) return passthrough(ctx);
        return { in: n, out: n, mod: n, set(p) { n.port.postMessage({ div: 4, pattern: patBits(PATTERNS[p.motif] || PATTERNS.trance), depth: p.depth, smooth: p.smooth }); } };
      }
    }
  };
  const ORDER = ['eq3', 'filtre', 'comp', 'dist', 'crusher', 'chorus', 'flanger', 'phaser', 'tremolo', 'pump', 'gater', 'delay', 'reverb', 'widener'];

  function defaults(type) {
    const d = DEFS[type], p = {};
    for (const s of d.params) p[s.k] = s.def;
    if (d.mix !== false) p.mix = d.mixDef != null ? d.mixDef : 1;
    return p;
  }
  function newState(type, p) { return { id: SL.uid('f'), type, on: true, p: Object.assign(defaults(type), p || {}) }; }

  // instance : entrée/sortie + mélange sec/humide
  function create(ctx, st, env) {
    const def = DEFS[st.type];
    const input = ctx.createGain(), output = ctx.createGain(), dry = ctx.createGain(), wet = ctx.createGain();
    const core = def.build(ctx, env);
    input.connect(dry).connect(output);
    input.connect(core.in); core.out.connect(wet).connect(output);
    const inst = {
      st, def, input, output, core, wet: wet.gain, dry: dry.gain,
      mixVal() { return def.mix === false ? 1 : (st.p.mix != null ? st.p.mix : 1); },
      apply() {
        const mix = inst.mixVal();
        wet.gain.value = st.on ? mix : 0; dry.gain.value = st.on ? 1 - mix : 1;
        core.set(st.p);
      },
      sync(t0, bpm) { env.bpm = bpm; if (core.mod) core.mod.port.postMessage({ t0, bpm }); if (core.bpm) core.bpm(); },
      dispose() { try { input.disconnect(); output.disconnect(); } catch (e) { } }
    };
    inst.apply();
    return inst;
  }

  const P = (type, p) => ({ type, p });
  const PRESETS = [
    { nom: 'Radio vintage', chain: [P('eq3', { low: -14, mid: 5, high: -10, midf: 1400 }), P('filtre', { type: 'bandpass', freq: 1600, q: 0.6 }), P('dist', { drive: 0.25, mix: 0.6 })] },
    { nom: 'Club', chain: [P('eq3', { low: 4, high: 3 }), P('comp', { seuil: -22, ratio: 4, gain: 6 }), P('widener', { largeur: 1.3 })] },
    { nom: 'Lo-fi cassette', chain: [P('filtre', { type: 'lowpass', freq: 3800, q: 0.7 }), P('crusher', { bits: 10, reduce: 3, mix: 0.45 }), P('chorus', { rate: 0.3, depth: 0.25, mix: 0.4 }), P('reverb', { taille: 1.6, mix: 0.22 })] },
    { nom: 'Cathédrale', chain: [P('eq3', { low: -4 }), P('reverb', { taille: 7.5, damp: 0.35, predelay: 0.06, mix: 0.55 })] },
    { nom: 'Sous l\'eau', chain: [P('filtre', { type: 'lowpass', freq: 520, q: 5 }), P('chorus', { rate: 0.5, depth: 0.8, mix: 0.6 }), P('reverb', { taille: 3, mix: 0.35 })] },
    { nom: 'Écho dub', chain: [P('filtre', { type: 'highpass', freq: 280, q: 0.8 }), P('delay', { temps: '1/4.', fb: 0.62, pp: true, ton: 2500, mix: 0.45 }), P('reverb', { taille: 2.5, mix: 0.2 })] },
    { nom: 'Pompe EDM', chain: [P('pump', { div: '1/4', depth: 0.8, rel: 0.55 }), P('comp', { seuil: -18, ratio: 3, gain: 3 })] },
    { nom: 'Robot', chain: [P('crusher', { bits: 6, reduce: 6, mix: 0.8 }), P('flanger', { rate: 2.5, depth: 0.6, fb: 0.8, mix: 0.5 })] },
    { nom: 'Hachoir trance', chain: [P('gater', { motif: 'trance', depth: 1 }), P('delay', { temps: '1/8', fb: 0.35, mix: 0.25 })] },
    { nom: 'Téléphone', chain: [P('filtre', { type: 'bandpass', freq: 1800, q: 2.2 }), P('dist', { drive: 0.35, mix: 0.5, ton: 4000 })] },
    { nom: 'Large & brillant', chain: [P('eq3', { high: 5, low: 1 }), P('widener', { largeur: 1.9 }), P('comp', { seuil: -16, ratio: 2.5, gain: 3 })] },
    { nom: 'Psyché', chain: [P('phaser', { rate: 0.25, depth: 0.9, fb: 0.6, mix: 0.7 }), P('delay', { temps: '1/8.', fb: 0.5, mix: 0.3 }), P('reverb', { taille: 4, mix: 0.3 })] }
  ];

  SL.FX = { DEFS, ORDER, DIVB, PATTERNS, patBits, defaults, newState, create, PRESETS, impulse, collect };
})();
