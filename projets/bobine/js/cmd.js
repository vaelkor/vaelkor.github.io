/* Bobine — commandes d'édition (raccourcis, menus, panneaux) */
(function () {
  'use strict';
  const BB = window.BB;

  BB.EFFETS = {
    vhs: { nom: 'VHS', ico: '📼', f: c => { c.p.vhs = 0.7; c.p.grain = Math.max(c.p.grain || 0, 0.25); } },
    glitch: { nom: 'Glitch', ico: '⚡', f: c => { c.p.glitch = 0.55; c.p.aberr = 0.4; } },
    aberr: { nom: 'Aberration chromatique', ico: '🌈', f: c => { c.p.aberr = 0.6; } },
    flou: { nom: 'Flou', ico: '🌫️', f: c => { c.p.flou = 0.45; } },
    nettete: { nom: 'Netteté', ico: '🔍', f: c => { c.p.nettete = 0.5; } },
    grain: { nom: 'Grain film', ico: '🎞️', f: c => { c.p.grain = 0.4; } },
    vignette: { nom: 'Vignette', ico: '⭕', f: c => { c.p.vignette = 0.55; } },
    pixel: { nom: 'Pixel', ico: '👾', f: c => { c.p.pixel = 0.45; } },
    miroir: { nom: 'Symétrie miroir', ico: '🪞', f: c => { c.miroir = 'sym'; } },
    kaleido: { nom: 'Kaléidoscope', ico: '❄️', f: c => { c.miroir = 'quad'; } },
    shake: { nom: 'Tremblement', ico: '🫨', f: c => { c.p.shake = 0.5; } },
    kenburns: { nom: 'Ken Burns', ico: '🔎', f: c => { c.kb = 'zoomin'; c.p.kbAmt = 0.3; } },
    arrondi: { nom: 'Coins arrondis', ico: '▢', f: c => { c.p.radius = 0.08; } },
    cadre: { nom: 'Cadre blanc', ico: '🖼️', f: c => { c.p.bord = 10; c.bordC = '#ffffff'; c.p.radius = 0.04; } },
    ralenti: { nom: 'Ralenti ×0,5', ico: '🐢', f: c => BB.Cmd.vitesseClip(c, 0.5) },
    accelere: { nom: 'Accéléré ×2', ico: '🐇', f: c => BB.Cmd.vitesseClip(c, 2) },
    reset: { nom: 'Tout effacer', ico: '↺', f: c => { const keep = { x: c.p.x, y: c.p.y, scale: c.p.scale, rot: c.p.rot, opacity: c.p.opacity, vol: c.p.vol }; c.p = {}; for (const k in keep) if (keep[k] != null) c.p[k] = keep[k]; c.look = 'aucun'; c.miroir = 'non'; c.kb = 'non'; c.chroma.on = false; c.masque.type = 'aucun'; for (const k in c.kf) if (!['x', 'y', 'scale', 'rot', 'opacity', 'vol'].includes(k)) delete c.kf[k]; } }
  };

  const visuels = () => BB.selClips().filter(c => BB.VISUELS.includes(c.type) || c.type === 'texte');
  const cibles = c => c ? [c] : visuels();

  const Cmd = BB.Cmd = {
    pressePapier: null,
    couper() {
      const t = BB.Player.t;
      let cl = BB.selClips().filter(c => t > c.start && t < c.start + c.dur);
      if (!cl.length) cl = BB.P.tracks.filter(tr => !tr.verrou).flatMap(tr => tr.clips.filter(c => t > c.start + 1e-3 && t < c.start + c.dur - 1e-3));
      if (!cl.length) { BB.toast('Place la tête de lecture sur un clip pour le couper', 'warn'); return; }
      const nouv = [];
      BB.edit('Couper', () => { for (const c of cl) { const b = BB.ops.split(c, t); if (b) nouv.push(b.id); } });
      if (nouv.length) { BB.select(nouv); BB.toast('Coupé en ' + (nouv.length * 2) + ' morceaux', '', 1000); BB.emit('action', 'couper'); }
    },
    supprimer(ripple) {
      if (BB.selTrans) { const c = BB.clip(BB.selTrans); BB.edit('Supprimer la transition', () => { if (c) c.transIn = null; BB.selTrans = null; }); BB.emit('selection'); return; }
      const ids = Array.from(BB.sel).filter(id => { const f = BB.findClip(id); return f && !f.track.verrou; });
      if (!ids.length) return;
      BB.edit(ripple ? 'Supprimer et refermer' : 'Supprimer', () => BB.ops.supprimer(ids, ripple));
      BB.emit('selection');
    },
    dupliquer() {
      const cl = BB.selClips(); if (!cl.length) return;
      const ids = [];
      BB.edit('Dupliquer', () => { for (const c of cl) ids.push(BB.ops.dupliquer(c).id); });
      BB.select(ids);
    },
    toutSel() { BB.select(BB.allClips().map(c => c.id)); },
    detacherAudio() {
      const c = BB.sel1(); if (!c || c.type !== 'video') return;
      const m = BB.medias.get(c.src); if (!m || !m.hasAudio) { BB.toast('Cette vidéo n’a pas de son', 'warn'); return; }
      if (c.muetAudio) { BB.edit('Son de la vidéo', () => { c.muetAudio = false; }); return; }
      BB.edit('Détacher l’audio', () => {
        const a = BB.newClip('audio', { src: c.src, nom: (c.nom || m.nom) + ' (son)', start: c.start, in: c.in, dur: c.dur, speed: c.speed, reverse: c.reverse, fadeIn: c.fadeIn, fadeOut: c.fadeOut, role: 'voix' });
        if (c.kf.vol) a.kf.vol = JSON.parse(JSON.stringify(c.kf.vol)); if (c.p.vol != null) a.p.vol = c.p.vol;
        const tr = BB.ops.pisteLibre('audio', a.start, a.dur);
        BB.ops.placer(tr, a); c.muetAudio = true;
      });
      BB.toast('Son détaché sur une piste audio', 'ok');
    },
    arretImage() {
      const c = BB.sel1(); if (!c || !BB.VISUELS.includes(c.type)) { BB.toast('Sélectionne un clip vidéo', 'warn'); return; }
      const t = BB.Player.t; if (t <= c.start || t >= c.start + c.dur) { BB.toast('Place la tête de lecture dans le clip', 'warn'); return; }
      BB.edit('Arrêt sur image', () => {
        const tr = BB.trackOf(c.id), D = 2;
        const b = BB.ops.split(c, t) || null;
        for (const o of tr.clips) if (o.start >= t - 1e-4 && o !== c) o.start += D;
        const f = JSON.parse(JSON.stringify(c));
        f.id = BB.uid('c'); f.start = BB.snapT(t); f.dur = D; f.freeze = true; f.in = BB.srcTime(c, Math.max(c.start, t - 1e-3)); f.transIn = null; f.kf = {}; f.nom = (c.nom || '') + ' (arrêt)';
        tr.clips.push(f); BB.sortTrack(tr);
        if (b) { /* la suite reprend après le gel */ }
      });
      BB.toast('Arrêt sur image de 2 s inséré', 'ok');
    },
    inverser() {
      const cl = BB.selClips().filter(c => c.type !== 'texte' && c.type !== 'image'); if (!cl.length) return;
      BB.edit('Inverser', () => cl.forEach(c => { c.reverse = !c.reverse; }));
      BB.toast(cl[0].reverse ? 'Lecture à l’envers' : 'Lecture normale', '', 1200);
    },
    vitesseClip(c, v) {
      v = BB.clamp(v, 0.1, 8);
      const old = c.speed, tr = BB.trackOf(c.id);
      const nd = c.freeze ? c.dur : c.dur * old / v;
      const delta = nd - c.dur, fin = c.start + c.dur;
      c.speed = v; c.dur = BB.snapT(nd) || BB.frame();
      if (delta > 0 && tr) for (const o of tr.clips) if (o !== c && o.start >= fin - 1e-4) o.start += delta;
      for (const k in c.kf) c.kf[k].forEach(f => { f.t *= old / v; });
    },
    vitesse(v) {
      const cl = BB.selClips().filter(c => c.type !== 'texte'); if (!cl.length) return;
      BB.edit('Vitesse', () => cl.forEach(c => Cmd.vitesseClip(c, v)));
    },
    copierEffets() {
      const c = BB.sel1(); if (!c) return;
      Cmd.pressePapier = JSON.parse(JSON.stringify({ p: c.p, kf: c.kf, look: c.look, miroir: c.miroir, kb: c.kb, chroma: c.chroma, masque: c.masque, blend: c.blend, bordC: c.bordC, eq: c.eq }));
      BB.toast('Effets copiés', '', 1000);
    },
    collerEffets() {
      const pp = Cmd.pressePapier; if (!pp) { BB.toast('Rien à coller : copie d’abord les effets d’un clip', 'warn'); return; }
      const cl = BB.selClips(); if (!cl.length) return;
      BB.edit('Coller les effets', () => cl.forEach(c => Object.assign(c, JSON.parse(JSON.stringify(pp)))));
      BB.toast('Effets collés sur ' + cl.length + ' clip(s)', 'ok');
    },
    pip(c) {
      c = c || BB.sel1(); if (!c) return;
      BB.edit('Incrustation', () => {
        c.p.scale = 0.32; c.p.x = BB.P.w * 0.31; c.p.y = -BB.P.h * 0.28; c.p.radius = 0.06; c.p.bord = 6; c.bordC = '#ffffff';
        const tr = BB.trackOf(c.id);
        const vids = BB.P.tracks.filter(t => t.type === 'video');
        if (tr && vids.indexOf(tr) === vids.length - 1) {
          // passe sur une piste au-dessus pour superposer
          const i = BB.P.tracks.indexOf(tr);
          let au = null; for (let j = i - 1; j >= 0; j--) if (BB.P.tracks[j].type === 'video' && BB.ops.libre(BB.P.tracks[j], c.start, c.dur)) { au = BB.P.tracks[j]; break; }
          if (!au) { au = BB.newTrack('video', 'Incrustation'); BB.P.tracks.splice(i, 0, au); }
          tr.clips.splice(tr.clips.indexOf(c), 1); au.clips.push(c); BB.sortTrack(au);
        }
      });
      BB.toast('Incrustation en coin (picture-in-picture)', 'ok');
    },
    transition(type, c) {
      c = c || BB.sel1();
      if (!c || !BB.VISUELS.includes(c.type)) { BB.toast('Sélectionne un plan vidéo ou image (la transition se place à son début)', 'warn'); return; }
      BB.edit('Transition', () => { c.transIn = { type, dur: (c.transIn && c.transIn.dur) || (type === 'glitch' || type === 'eclair' ? 0.5 : 0.8), dir: c.transIn && c.transIn.dir || 'gauche' }; });
      BB.selTrans = c.id; BB.sel.clear(); BB.emit('selection');
      const prev = BB.ops.precedent(c);
      BB.toast('Transition « ' + BB.TRANSITIONS[type].nom + ' » ' + (prev ? 'entre les deux plans' : 'en entrée du plan'), 'ok', 1600);
      BB.emit('action', 'transition');
    },
    transitionsPartout(type) {
      const vids = BB.P.tracks.filter(t => t.type === 'video');
      let n = 0;
      BB.edit('Transitions partout', () => { for (const tr of vids) for (const c of tr.clips) if (BB.ops.precedent(c)) { c.transIn = { type, dur: 0.7, dir: 'gauche' }; n++; } });
      BB.toast(n ? n + ' transitions ajoutées' : 'Aucun raccord entre deux plans collés', n ? 'ok' : 'warn');
    },
    look(id, c) {
      const cl = cibles(c); if (!cl.length) { BB.toast('Sélectionne un clip pour lui appliquer un look', 'warn'); return; }
      BB.edit('Look', () => cl.forEach(x => { x.look = id; if (x.p.lookAmt == null) x.p.lookAmt = 1; }));
      BB.toast('Look « ' + BB.LOOKS[id].nom + ' » appliqué', 'ok', 1200); BB.emit('action', 'look');
    },
    effet(id, c) {
      const cl = cibles(c); if (!cl.length) { BB.toast('Sélectionne un clip pour lui appliquer un effet', 'warn'); return; }
      BB.edit('Effet', () => cl.forEach(x => BB.EFFETS[id].f(x)));
      BB.toast('Effet « ' + BB.EFFETS[id].nom + ' » appliqué', 'ok', 1200); BB.emit('action', 'effet');
    },
    ajouterTitre(i, t, tr) {
      const P = BB.TITRES[i]; if (!P) return;
      let c;
      BB.edit('Ajouter un titre', () => {
        t = t == null ? BB.snapT(BB.Player.t) : t;
        const dur = P.dur || 4;
        const piste = tr && tr.type === 'texte' && BB.ops.libre(tr, t, dur) ? tr : BB.ops.pisteLibre('texte', t, dur, BB.P.tracks.find(x => x.type === 'texte' && !x.sub));
        c = BB.newClip('texte', { start: t, dur, nom: P.nom });
        Object.assign(c.t, P.t, { anim: P.anim });
        if (P.p) Object.assign(c.p, P.p);
        if (BB.P.ratio === '9:16' && c.t.taille > 110) c.t.taille = Math.round(c.t.taille * 0.75);
        if (P.p && P.p.x && BB.P.w < 1600) c.p.x = -BB.P.w * 0.22;
        BB.ops.placer(piste, c);
      });
      BB.select(c.id); BB.emit('action', 'titre');
      return c;
    },
    ajouterSticker(e, t) {
      let c;
      BB.edit('Autocollant', () => {
        t = t == null ? BB.snapT(BB.Player.t) : t;
        const piste = BB.ops.pisteLibre('texte', t, 3, BB.P.tracks.find(x => x.type === 'texte' && !x.sub));
        c = BB.newClip('texte', { start: t, dur: 3, nom: 'Autocollant ' + e });
        Object.assign(c.t, { txt: e, taille: 220, anim: 'sticker', ombre: 0.5, contour: 0, police: 'Segoe UI Emoji, Apple Color Emoji, Noto Color Emoji, sans-serif' });
        c.p.x = Math.round((Math.random() - 0.5) * BB.P.w * 0.5); c.p.y = Math.round((Math.random() - 0.5) * BB.P.h * 0.4); c.p.rot = Math.round((Math.random() - 0.5) * 24);
        BB.ops.placer(piste, c);
      });
      BB.select(c.id);
    },
    marqueur() {
      const t = BB.snapT(BB.Player.t);
      const ex = (BB.P.marqueurs || []).find(m => Math.abs(m.t - t) < 1e-3);
      if (ex) { BB.edit('Marqueur', () => { BB.P.marqueurs = BB.P.marqueurs.filter(m => m !== ex); }); BB.toast('Marqueur retiré', '', 900); return; }
      const cols = ['#fbbf24', '#f472b6', '#5eead4', '#a78bfa', '#fb7185'];
      BB.edit('Marqueur', () => { (BB.P.marqueurs = BB.P.marqueurs || []).push({ id: BB.uid('k'), t, nom: '', c: cols[BB.P.marqueurs.length % cols.length] }); BB.P.marqueurs.sort((a, b) => a.t - b.t); });
      BB.toast('Marqueur ajouté (M)', '', 900);
    },
    /* points de montage : débuts/fins de clips et marqueurs */
    sauter(dir) {
      const t = BB.Player.t, pts = new Set([0, BB.duree()]);
      for (const c of BB.allClips()) { pts.add(+c.start.toFixed(4)); pts.add(+(c.start + c.dur).toFixed(4)); }
      for (const m of BB.P.marqueurs || []) pts.add(m.t);
      const arr = Array.from(pts).sort((a, b) => a - b);
      const cible = dir > 0 ? arr.find(p => p > t + 1e-3) : arr.reverse().find(p => p < t - 1e-3);
      if (cible != null) { BB.Player.pause(); BB.Player.seek(cible); }
    },
    decaler(n) {
      const cl = BB.selClips(); if (!cl.length) return;
      BB.edit('Décaler', () => cl.forEach(c => { c.start = Math.max(0, BB.snapT(c.start + n / BB.P.fps)); }), 'decal');
    }
  };
})();
