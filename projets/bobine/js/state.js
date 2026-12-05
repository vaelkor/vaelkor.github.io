/* Bobine — modèle de projet : pistes, clips, images clés, annuler / rétablir */
(function () {
  'use strict';
  const BB = window.BB;

  BB.RATIOS = {
    '16:9': { w: 1920, h: 1080, nom: 'YouTube 16:9', ico: '▭' },
    '9:16': { w: 1080, h: 1920, nom: 'TikTok / Short 9:16', ico: '▯' },
    '1:1': { w: 1080, h: 1080, nom: 'Carré 1:1', ico: '□' },
    '4:5': { w: 1080, h: 1350, nom: 'Portrait 4:5', ico: '▯' },
    '21:9': { w: 2560, h: 1080, nom: 'Cinéma 21:9', ico: '▬' }
  };

  /* propriétés numériques (animables par images clés) */
  BB.PROPS = {
    x: { nom: 'Position X', min: -2500, max: 2500, pas: 1, def: 0, u: 'px' },
    y: { nom: 'Position Y', min: -2500, max: 2500, pas: 1, def: 0, u: 'px' },
    scale: { nom: 'Échelle', min: 0.05, max: 5, pas: 0.01, def: 1, u: '×' },
    rot: { nom: 'Rotation', min: -360, max: 360, pas: 0.5, def: 0, u: '°' },
    opacity: { nom: 'Opacité', min: 0, max: 1, pas: 0.01, def: 1, u: '%' },
    cropL: { nom: 'Rogner gauche', min: 0, max: 0.49, pas: 0.005, def: 0, u: '%' },
    cropR: { nom: 'Rogner droite', min: 0, max: 0.49, pas: 0.005, def: 0, u: '%' },
    cropT: { nom: 'Rogner haut', min: 0, max: 0.49, pas: 0.005, def: 0, u: '%' },
    cropB: { nom: 'Rogner bas', min: 0, max: 0.49, pas: 0.005, def: 0, u: '%' },
    radius: { nom: 'Coins arrondis', min: 0, max: 0.5, pas: 0.005, def: 0, u: '%' },
    bord: { nom: 'Bordure', min: 0, max: 40, pas: 1, def: 0, u: 'px' },
    lum: { nom: 'Luminosité', min: -1, max: 1, pas: 0.01, def: 0, u: '' },
    contraste: { nom: 'Contraste', min: -1, max: 1, pas: 0.01, def: 0, u: '' },
    sat: { nom: 'Saturation', min: -1, max: 1, pas: 0.01, def: 0, u: '' },
    temp: { nom: 'Température', min: -1, max: 1, pas: 0.01, def: 0, u: '' },
    teinte: { nom: 'Teinte', min: -180, max: 180, pas: 1, def: 0, u: '°' },
    lookAmt: { nom: 'Intensité du look', min: 0, max: 1, pas: 0.01, def: 1, u: '%' },
    vignette: { nom: 'Vignette', min: 0, max: 1, pas: 0.01, def: 0, u: '%' },
    grain: { nom: 'Grain', min: 0, max: 1, pas: 0.01, def: 0, u: '%' },
    flou: { nom: 'Flou', min: 0, max: 1, pas: 0.01, def: 0, u: '%' },
    nettete: { nom: 'Netteté', min: 0, max: 1, pas: 0.01, def: 0, u: '%' },
    vhs: { nom: 'VHS', min: 0, max: 1, pas: 0.01, def: 0, u: '%' },
    aberr: { nom: 'Aberration chromatique', min: 0, max: 1, pas: 0.01, def: 0, u: '%' },
    pixel: { nom: 'Pixelisation', min: 0, max: 1, pas: 0.01, def: 0, u: '%' },
    glitch: { nom: 'Glitch', min: 0, max: 1, pas: 0.01, def: 0, u: '%' },
    shake: { nom: 'Tremblement', min: 0, max: 1, pas: 0.01, def: 0, u: '%' },
    kbAmt: { nom: 'Force Ken Burns', min: 0, max: 1, pas: 0.01, def: 0.3, u: '%' },
    vol: { nom: 'Volume', min: 0, max: 2, pas: 0.01, def: 1, u: '%' }
  };

  BB.VISUELS = ['video', 'image', 'anim', 'gen'];
  BB.typePiste = t => t === 'audio' ? 'audio' : t === 'texte' ? 'texte' : 'video';

  BB.newTrack = (type, nom, o) => Object.assign({ id: BB.uid('t'), type, nom: nom || (type === 'audio' ? 'Audio' : type === 'texte' ? 'Titres' : 'Vidéo'), muet: false, cache: false, verrou: false, vol: 1, clips: [] }, o || {});

  BB.TEXTE_DEF = {
    txt: 'Ton titre ici', sous: '', police: 'Segoe UI', taille: 96, couleur: '#ffffff', couleur2: '#f472b6', gras: true, italique: false, align: 'center',
    contour: 0, contourC: '#000000', ombre: 0.4, ombreC: '#000000', fond: false, fondC: '#0b0714', fondOp: 0.75, anim: 'pop', dIn: 0.6, dOut: 0.4, interligne: 1.15, espace: 0, majuscules: false
  };

  BB.newClip = function (type, o) {
    const c = {
      id: BB.uid('c'), type, src: null, nom: '', start: 0, in: 0, dur: 5, speed: 1, reverse: false, freeze: false,
      p: {}, kf: {}, fit: 'ajuster', blend: 'normal', look: 'aucun', miroir: 'non', kb: 'non', bordC: '#ffffff',
      chroma: { on: false, couleur: '#00d24a', seuil: 0.32, douceur: 0.12, spill: 0.6 },
      masque: { type: 'aucun', x: 0.5, y: 0.5, w: 0.6, h: 0.6, plume: 0.08, inverse: false },
      fadeIn: 0, fadeOut: 0, eq: { grave: 0, medium: 0, aigu: 0, passeHaut: 0, debruit: false }, role: 'auto', muetAudio: false,
      transIn: null, t: null
    };
    if (type === 'texte') c.t = Object.assign({}, BB.TEXTE_DEF);
    return Object.assign(c, o || {});
  };

  BB.newProject = function (ratio) {
    const r = BB.RATIOS[ratio || '16:9'];
    return {
      v: 1, id: BB.uid('p'), nom: 'Mon montage', ratio: ratio || '16:9', w: r.w, h: r.h, fps: 30, fond: '#000000',
      tracks: [BB.newTrack('texte', 'Titres'), BB.newTrack('texte', 'Sous-titres', { sub: true }), BB.newTrack('video', 'Vidéo 2'), BB.newTrack('video', 'Vidéo 1'), BB.newTrack('audio', 'Voix', { role: 'voix' }), BB.newTrack('audio', 'Musique', { role: 'musique' })],
      marqueurs: [], beats: [], bpm: 0, ducking: { on: true, niveau: -12 }, volume: 1, cree: Date.now(), modif: Date.now()
    };
  };

  BB.P = BB.newProject();
  BB.sel = new Set();
  BB.selTrans = null; // id du clip dont la transition d'entrée est sélectionnée
  BB.ver = 0;

  /* ---------- accès ---------- */
  BB.clipEnd = c => c.start + c.dur;
  BB.allClips = () => BB.P.tracks.flatMap(t => t.clips);
  BB.findClip = function (id) {
    for (const t of BB.P.tracks) for (const c of t.clips) if (c.id === id) return { clip: c, track: t };
    return null;
  };
  BB.clip = id => { const f = BB.findClip(id); return f ? f.clip : null; };
  BB.trackOf = id => { const f = BB.findClip(id); return f ? f.track : null; };
  BB.track = id => BB.P.tracks.find(t => t.id === id);
  BB.duree = () => { let d = 0; for (const t of BB.P.tracks) for (const c of t.clips) d = Math.max(d, c.start + c.dur); return d; };
  BB.selClips = () => Array.from(BB.sel).map(BB.clip).filter(Boolean);
  BB.sel1 = () => { const a = BB.selClips(); return a.length ? a[a.length - 1] : null; };
  BB.sortTrack = t => t.clips.sort((a, b) => a.start - b.start);
  BB.frame = () => 1 / (BB.P.fps || 30);
  BB.snapT = t => Math.round(t * BB.P.fps) / BB.P.fps;

  /* temps source (en secondes dans le média) pour un temps du montage */
  BB.srcTime = function (c, t) {
    let local = t - c.start;
    if (c.freeze) return c.in;
    local = BB.clamp(local, 0, c.dur);
    const s = c.reverse ? c.in + (c.dur - local) * c.speed : c.in + local * c.speed;
    const m = BB.medias && BB.medias.get(c.src);
    if (m && m.dur && (m.type === 'video' || m.type === 'audio')) return BB.clamp(s, 0, Math.max(0, m.dur - 0.001));
    return Math.max(0, s);
  };
  BB.maxDur = function (c) {
    const m = BB.medias && BB.medias.get(c.src);
    if (!m || c.freeze || !(m.type === 'video' || m.type === 'audio')) return Infinity;
    return Math.max(BB.frame(), (m.dur - c.in) / c.speed);
  };

  /* valeur animée d'une propriété au temps local tl (secondes depuis le début du clip) */
  BB.pv = function (c, k, tl) {
    const ks = c.kf && c.kf[k];
    if (ks && ks.length) {
      if (ks.length === 1 || tl <= ks[0].t) return ks[0].v;
      const last = ks[ks.length - 1];
      if (tl >= last.t) return last.v;
      for (let i = 0; i < ks.length - 1; i++) {
        const a = ks[i], b = ks[i + 1];
        if (tl >= a.t && tl <= b.t) { const u = (tl - a.t) / Math.max(1e-6, b.t - a.t); return a.v + (b.v - a.v) * BB.ease(a.e || 'douce', u); }
      }
      return last.v;
    }
    const v = c.p[k];
    return v == null ? (BB.PROPS[k] ? BB.PROPS[k].def : 0) : v;
  };
  BB.hasKf = (c, k) => !!(c.kf && c.kf[k] && c.kf[k].length);
  BB.kfAt = (c, k, tl) => (c.kf[k] || []).find(f => Math.abs(f.t - tl) < 0.5 / BB.P.fps);
  BB.setKf = function (c, k, tl, v, e) {
    const ks = c.kf[k] = c.kf[k] || [];
    tl = Math.round(BB.clamp(tl, 0, c.dur) * BB.P.fps) / BB.P.fps;
    const f = ks.find(f => Math.abs(f.t - tl) < 0.5 / BB.P.fps);
    if (f) { f.v = v; if (e) f.e = e; } else ks.push({ t: tl, v, e: e || 'douce' });
    ks.sort((a, b) => a.t - b.t);
  };
  /* règle une propriété : image clé si la propriété est animée, valeur fixe sinon */
  BB.setProp = function (c, k, v, tAbs) {
    if (BB.hasKf(c, k)) BB.setKf(c, k, (tAbs == null ? BB.Player.t : tAbs) - c.start, v);
    else c.p[k] = v;
  };

  /* ---------- annuler / rétablir ---------- */
  const U = [], R = [];
  let lastKey = null, lastT = 0;
  BB.edit = function (label, fn, groupKey) {
    const now = performance.now();
    const geste = groupKey && groupKey.startsWith('drag');
    if (geste) groupKey += '#' + (BB.geste || 0);
    if (!(groupKey && groupKey === lastKey && (geste || now - lastT < 900))) {
      U.push(JSON.stringify(BB.P)); if (U.length > 150) U.shift(); R.length = 0;
    }
    lastKey = groupKey || null; lastT = now;
    if (fn) fn();
    BB.changed();
  };
  BB.changed = function (visuelSeul) {
    BB.P.modif = Date.now(); BB.ver++;
    BB.emit('projet', visuelSeul);
  };
  function restore(json) {
    BB.P = JSON.parse(json);
    for (const id of Array.from(BB.sel)) if (!BB.findClip(id)) BB.sel.delete(id);
    if (BB.selTrans && !BB.findClip(BB.selTrans)) BB.selTrans = null;
    BB.ver++; BB.emit('projet'); BB.emit('selection'); BB.emit('format');
  }
  BB.undo = function () { if (!U.length) { BB.toast('Rien à annuler'); return; } R.push(JSON.stringify(BB.P)); restore(U.pop()); lastKey = null; BB.toast('Annulé', '', 900); };
  BB.redo = function () { if (!R.length) { BB.toast('Rien à rétablir'); return; } U.push(JSON.stringify(BB.P)); restore(R.pop()); lastKey = null; BB.toast('Rétabli', '', 900); };
  BB.resetHist = () => { U.length = 0; R.length = 0; lastKey = null; };
  BB.canUndo = () => U.length > 0;
  BB.canRedo = () => R.length > 0;

  BB.setProject = function (P) {
    BB.P = P; BB.sel.clear(); BB.selTrans = null; BB.resetHist(); BB.ver++;
    BB.emit('projet'); BB.emit('selection'); BB.emit('format'); BB.emit('nouveau-projet');
  };
  BB.select = function (ids, add) {
    if (!add) BB.sel.clear();
    [].concat(ids || []).forEach(id => { if (add && BB.sel.has(id)) BB.sel.delete(id); else BB.sel.add(id); });
    BB.selTrans = null;
    BB.emit('selection');
  };

  /* ---------- opérations d'édition ---------- */
  BB.ops = {
    placer(track, c) { track.clips.push(c); BB.sortTrack(track); return c; },
    // pistes compatibles
    pisteFor(type, pref) {
      const tt = BB.typePiste(type);
      if (pref && pref.type === tt) return pref;
      let t = BB.P.tracks.find(t => t.type === tt && !t.sub && !t.verrou && (tt !== 'audio' || type !== 'audio' || true));
      if (!t) { t = BB.newTrack(tt); if (tt === 'audio') BB.P.tracks.push(t); else BB.P.tracks.splice(BB.P.tracks.findIndex(x => x.type === 'audio') < 0 ? BB.P.tracks.length : BB.P.tracks.findIndex(x => x.type === 'audio'), 0, t); }
      return t;
    },
    libre(track, start, dur, ignore) {
      return !track.clips.some(c => c.id !== ignore && c.start < start + dur - 1e-4 && c.start + c.dur > start + 1e-4);
    },
    // trouve une piste du même type où le créneau est libre (ou en crée une)
    pisteLibre(type, start, dur, pref) {
      const tt = BB.typePiste(type);
      if (pref && pref.type === tt && BB.ops.libre(pref, start, dur)) return pref;
      const cands = BB.P.tracks.filter(t => t.type === tt && !t.verrou && !t.sub);
      const ordre = tt === 'video' ? cands.slice().reverse() : cands;
      for (const t of ordre) if (BB.ops.libre(t, start, dur)) return t;
      const t = BB.newTrack(tt, (tt === 'video' ? 'Vidéo ' : tt === 'audio' ? 'Audio ' : 'Titres ') + (cands.length + 1));
      if (tt === 'audio') BB.P.tracks.push(t);
      else { const i = BB.P.tracks.findIndex(x => x.type === tt); BB.P.tracks.splice(i < 0 ? 0 : i, 0, t); }
      return t;
    },
    split(c, t) {
      const tr = BB.trackOf(c.id); if (!tr) return null;
      t = BB.snapT(t);
      if (t <= c.start + 1e-3 || t >= c.start + c.dur - 1e-3) return null;
      const local = t - c.start;
      const b = JSON.parse(JSON.stringify(c));
      b.id = BB.uid('c'); b.start = t; b.dur = c.dur - local; b.transIn = null;
      if (!c.freeze) {
        if (c.reverse) { b.in = c.in; c.in = c.in + b.dur * c.speed; }
        else b.in = c.in + local * c.speed;
      }
      c.dur = local;
      // images clés : réparties
      for (const k in c.kf) {
        const ks = c.kf[k]; if (!ks.length) continue;
        const vSplit = BB.pv(Object.assign({}, c, { kf: { [k]: ks } }), k, local);
        const ka = ks.filter(f => f.t <= local + 1e-6), kb = ks.filter(f => f.t > local + 1e-6).map(f => Object.assign({}, f, { t: f.t - local }));
        if (ka.length && kb.length) { if (Math.abs(ka[ka.length - 1].t - local) > 1e-4) ka.push({ t: local, v: vSplit, e: 'douce' }); kb.unshift({ t: 0, v: vSplit, e: 'douce' }); }
        c.kf[k] = ka.length ? ka : [{ t: 0, v: vSplit, e: 'douce' }];
        b.kf[k] = kb.length ? kb : [{ t: 0, v: vSplit, e: 'douce' }];
      }
      b.fadeIn = 0; c.fadeOut = 0;
      if (c.t && c.t.anim === 'karaoke') { /* le karaoké garde son texte entier */ }
      tr.clips.push(b); BB.sortTrack(tr);
      return b;
    },
    supprimer(ids, ripple) {
      for (const id of ids) {
        const f = BB.findClip(id); if (!f) continue;
        const { clip, track } = f;
        track.clips.splice(track.clips.indexOf(clip), 1);
        if (ripple) {
          const fin = clip.start + clip.dur;
          for (const c of track.clips) if (c.start >= fin - 1e-4) c.start = Math.max(0, c.start - clip.dur);
        }
        BB.sel.delete(id);
      }
    },
    dupliquer(c, at, track) {
      const d = JSON.parse(JSON.stringify(c));
      d.id = BB.uid('c'); d.start = at == null ? c.start + c.dur : at; d.transIn = null;
      const tr = track || BB.trackOf(c.id);
      const cible = BB.ops.libre(tr, d.start, d.dur) ? tr : BB.ops.pisteLibre(c.type, d.start, d.dur, tr);
      cible.clips.push(d); BB.sortTrack(cible);
      return d;
    },
    // précédent adjacent sur la même piste (pour les transitions)
    precedent(c) {
      const tr = BB.trackOf(c.id); if (!tr) return null;
      let best = null;
      for (const o of tr.clips) if (o !== c && Math.abs(o.start + o.dur - c.start) < 1.5 / BB.P.fps) best = o;
      return best;
    }
  };

  /* clip visible à un temps donné sur une piste (le plus récent qui commence) */
  BB.clipsAt = function (track, t) {
    return track.clips.filter(c => t >= c.start - 1e-6 && t < c.start + c.dur - 1e-6);
  };
})();
