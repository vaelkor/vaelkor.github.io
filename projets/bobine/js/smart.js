/* Bobine — outils malins : rythme, montage auto, modèles, format du projet */
(function () {
  'use strict';
  const BB = window.BB, h = BB.h;
  const S = BB.Smart = {};

  /* ---------- format ---------- */
  S.format = function (ratio, fps) {
    const R = BB.RATIOS[ratio]; if (!R) return;
    const P = BB.P, kx = R.w / P.w, ky = R.h / P.h;
    if (P.ratio === ratio && (!fps || fps === P.fps)) return;
    BB.edit('Format du projet', () => {
      for (const c of BB.allClips()) {
        if (c.p.x) c.p.x = Math.round(c.p.x * kx); if (c.p.y) c.p.y = Math.round(c.p.y * ky);
        if (c.kf.x) c.kf.x.forEach(f => { f.v = Math.round(f.v * kx); }); if (c.kf.y) c.kf.y.forEach(f => { f.v = Math.round(f.v * ky); });
        if (c.type === 'texte' && kx < 0.8) c.t.taille = Math.round(c.t.taille * Math.max(0.6, kx * 1.25));
      }
      P.ratio = ratio; P.w = R.w; P.h = R.h; if (fps) P.fps = fps;
    });
    BB.emit('format');
    if (ratio === '9:16') { BB.Player.zones = true; BB.Player.dirty = true; }
    BB.toast('Format ' + R.nom, 'ok', 1400);
    BB.emit('action', 'format');
  };

  /* ---------- rythme ---------- */
  function clipMusique() {
    const sel = BB.selClips().find(c => c.type === 'audio');
    if (sel) return sel;
    const aud = BB.P.tracks.filter(t => t.type === 'audio' && !t.muet).flatMap(t => t.clips.map(c => ({ c, t })));
    const mus = aud.filter(x => BB.A.role(x.c, x.t) === 'musique').sort((a, b) => b.c.dur - a.c.dur);
    if (mus.length) return mus[0].c;
    return aud.sort((a, b) => b.c.dur - a.c.dur)[0]?.c || null;
  }
  S.analyser = async function (silencieux) {
    const c = clipMusique();
    if (!c) { if (!silencieux) BB.toast('Ajoute d’abord une musique sur une piste audio', 'warn'); return null; }
    const m = BB.medias.get(c.src); if (!m || !m.buf) return null;
    BB.busy('Analyse du rythme de « ' + (c.nom || m.nom) + ' »…');
    await BB.wait(30);
    try {
      const s0 = c.in, s1 = Math.min(m.dur, c.in + c.dur * c.speed);
      const r = BB.A.rythme(m.buf, s0, s1);
      if (!r.bpm || r.beats.length < 4) { BB.toast('Rythme introuvable dans ce son', 'warn'); return null; }
      const beats = r.beats.map(b => c.start + (b - c.in) / c.speed).filter(t => t >= c.start - 1e-3 && t <= c.start + c.dur + 1e-3).map(t => +t.toFixed(3));
      const bpm = Math.round(r.bpm * c.speed * 10) / 10;
      BB.edit('Rythme', () => { BB.P.beats = beats; BB.P.bpm = bpm; BB.P.fort = r.fort || 0; });
      if (!silencieux) BB.toast('🥁 ' + bpm + ' BPM — ' + beats.length + ' temps posés sur la timeline', 'ok', 3200);
      BB.emit('action', 'rythme');
      return { beats, bpm };
    } finally { BB.busy(false); }
  };
  async function beatsOuAnalyse() {
    if (BB.P.beats && BB.P.beats.length > 3) return BB.P.beats;
    const r = await S.analyser(true); return r ? r.beats : null;
  }
  function demander(titre, opts) {
    return new Promise(res => {
      let r = null;
      const etat = {}; opts.forEach(o => { etat[o.k] = o.def; });
      const corps = opts.map(o => h('div', { class: 'exp-l' }, h('span', null, o.nom), h('div', { class: 'seg' }, ...o.choix.map(([v, n]) => h('button', { class: etat[o.k] === v ? 'on' : '', onclick: e => { etat[o.k] = v; e.currentTarget.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, n)))));
      BB.modal({ titre, corps, onClose: () => res(r), boutons: [{ txt: 'Annuler' }, { txt: 'Valider', cls: 'plein', action: () => { r = etat; } }] });
    });
  }
  S.couperRythme = async function () {
    let cl = BB.selClips().filter(c => BB.VISUELS.includes(c.type));
    if (!cl.length) { BB.toast('Sélectionne les clips vidéo à couper (Maj+clic pour plusieurs)', 'warn'); return; }
    const beats = await beatsOuAnalyse(); if (!beats) return;
    const o = await demander('Couper sur les temps', [{ k: 'n', nom: 'Couper tous les', def: 2, choix: [[1, '1 temps'], [2, '2 temps'], [4, '1 mesure']] }]);
    if (!o) return;
    let n = 0;
    BB.edit('Couper sur le rythme', () => {
      const pts = beats.filter((b, i) => i % o.n === 0);
      for (const c0 of cl) {
        let c = c0;
        for (const t of pts) { if (t > c.start + 0.05 && t < c.start + c.dur - 0.05) { const b = BB.ops.split(c, t); if (b) { c = b; n++; } } }
      }
    });
    BB.toast(n + ' coupes sur le rythme', 'ok');
  };
  /* recompose les clips choisis : un plan différent à chaque groupe de temps */
  S.monterRythme = async function (opts) {
    let cl = (opts && opts.clips) || BB.selClips().filter(c => BB.VISUELS.includes(c.type));
    if (!cl.length) { BB.toast('Sélectionne les clips vidéo à monter (Maj+clic pour plusieurs)', 'warn'); return; }
    const beats = await beatsOuAnalyse(); if (!beats) return;
    const o = opts || await demander('Monter sur le rythme', [
      { k: 'n', nom: 'Un plan tous les', def: 2, choix: [[1, '1 temps'], [2, '2 temps'], [4, '1 mesure']] },
      { k: 'trans', nom: 'Transitions', def: 'quelques', choix: [['aucune', 'Coupes franches'], ['quelques', 'Quelques-unes'], ['toutes', 'À chaque plan']] }]);
    if (!o) return;
    cl = cl.slice().sort((a, b) => a.start - b.start);
    const tr0 = BB.trackOf(cl[0].id);
    const t0 = Math.min(...cl.map(c => c.start));
    const pts = beats.filter(b => b >= t0 - 1e-3).filter((b, i) => i % o.n === 0);
    if (pts.length < 2) { BB.toast('Pas assez de temps après ces clips', 'warn'); return; }
    BB.edit('Monter sur le rythme', () => {
      const pos = new Map(cl.map(c => [c.id, c.in]));
      BB.ops.supprimer(cl.map(c => c.id));
      const nouveaux = [];
      const transs = ['fondu', 'zoom', 'glissement', 'eclair', 'glitch', 'flou'];
      for (let k = 0; k < pts.length - 1; k++) {
        const src = cl[k % cl.length], d = pts[k + 1] - pts[k];
        const m = BB.medias.get(src.src);
        let inn = pos.get(src.id);
        if (m && m.type === 'video' && inn + d * src.speed > m.dur) inn = src.in;
        const c = JSON.parse(JSON.stringify(src));
        c.id = BB.uid('c'); c.start = BB.snapT(pts[k]); c.dur = BB.snapT(pts[k + 1]) - c.start; c.in = inn; c.transIn = null; c.kf = {};
        if (o.trans === 'toutes' && k > 0) c.transIn = { type: transs[k % transs.length], dur: Math.min(0.4, d * 0.5) };
        else if (o.trans === 'quelques' && k > 0 && k % 4 === 0) c.transIn = { type: transs[(k / 4) % transs.length], dur: Math.min(0.5, d * 0.6) };
        pos.set(src.id, inn + d * src.speed);
        const tr = BB.ops.libre(tr0, c.start, c.dur) ? tr0 : BB.ops.pisteLibre(c.type, c.start, c.dur, tr0);
        tr.clips.push(c); nouveaux.push(c.id);
      }
      BB.P.tracks.forEach(BB.sortTrack);
      BB.sel = new Set(nouveaux);
    });
    BB.emit('selection'); BB.emit('action', 'monter');
    BB.toast('Montage sur le rythme : ' + (pts.length - 1) + ' plans', 'ok');
  };

  /* ---------- montage auto ---------- */
  S.montageAuto = async function () {
    BB.busy('Préparation…');
    try { await BB.Demo.assurerMusique('neon'); } finally { BB.busy(false); }
    const vis = Array.from(BB.medias.values()).filter(m => BB.VISUELS.includes(m.type));
    const aud = Array.from(BB.medias.values()).filter(m => m.type === 'audio');
    const exclus = ['gen-fondvert', 'gen-mire'];
    const choisis = new Set(vis.filter(m => !exclus.includes(m.id) && (m.type !== 'gen' || vis.every(x => x.type === 'gen'))).slice(0, 8).map(m => m.id));
    const etat = { musique: (aud.find(m => !m.synth) || aud[0] || {}).id, style: 'dynamique', duree: 'musique', titre: 'Mon montage', fin: true };
    const grille = h('div', { class: 'auto-grille' }, ...vis.map(m => {
      const cv = h('canvas', { width: 128, height: 72 }); const th = m.thumbs && m.thumbs[0];
      if (th) { const g = cv.getContext('2d'), r = Math.max(128 / th.bmp.width, 72 / th.bmp.height); g.drawImage(th.bmp, (128 - th.bmp.width * r) / 2, (72 - th.bmp.height * r) / 2, th.bmp.width * r, th.bmp.height * r); }
      const b = h('button', { class: 'auto-c' + (choisis.has(m.id) ? ' on' : ''), title: m.nom, onclick: () => { if (choisis.has(m.id)) choisis.delete(m.id); else choisis.add(m.id); b.classList.toggle('on', choisis.has(m.id)); } }, cv, h('span', null, m.nom), h('i', null, '✓'));
      return b;
    }));
    const selMus = h('select', { onchange: e => { etat.musique = e.target.value; } }, ...aud.map(m => h('option', { value: m.id, selected: m.id === etat.musique }, m.nom + ' (' + BB.fmtTime(m.dur, 0) + ')')));
    const seg = (k, opts) => h('div', { class: 'seg' }, ...opts.map(([v, n]) => h('button', { class: etat[k] === v ? 'on' : '', onclick: e => { etat[k] = v; e.currentTarget.parentElement.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, n)));
    const titre = h('input', { class: 'champ', value: etat.titre, placeholder: 'Titre d’ouverture (vide = aucun)', oninput: e => { etat.titre = e.target.value; } });
    const m = BB.modal({
      titre: '✨ Montage auto', large: true, cls: 'modal-auto',
      corps: [
        h('p', { class: 'petit' }, '1. Choisis tes clips (vidéos, images, scènes)'), vis.length ? grille : h('p', { class: 'vide-petit' }, 'Importe d’abord des vidéos ou des images (ou ajoute des scènes de démo).'),
        h('div', { class: 'exp-l' }, h('span', null, '2. Musique'), h('label', { class: 'sel grand' }, selMus)),
        h('div', { class: 'exp-l' }, h('span', null, '3. Style'), seg('style', [['doux', '🌙 Doux'], ['dynamique', '⚡ Dynamique'], ['energique', '🔥 Énergique'], ['cine', '🎞️ Ciné']])),
        h('div', { class: 'exp-l' }, h('span', null, 'Durée'), seg('duree', [['musique', 'Toute la musique'], [15, '15 s'], [30, '30 s'], [60, '60 s']])),
        h('div', { class: 'exp-l' }, h('span', null, 'Titre'), titre),
        h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: true, onchange: e => { etat.fin = e.target.checked; } }), 'Ajouter un écran de fin'),
        h('p', { class: 'aide' }, 'Le montage actuel est remplacé (Ctrl+Z pour revenir en arrière).')],
      boutons: [{ txt: 'Annuler' }, { txt: '✨ Générer le montage', cls: 'plein', action: async () => { if (!choisis.size) { BB.toast('Choisis au moins un clip', 'warn'); return false; } await generer(Array.from(choisis).map(id => BB.medias.get(id)), BB.medias.get(etat.musique), etat); } }]
    });
    return m;
  };
  async function generer(medias, mus, o) {
    BB.busy('Montage en cours…');
    await BB.wait(30);
    try {
      const STY = {
        doux: { n: 4, trans: ['fondu', 'fondu', 'flou', 'luma'], tdur: 1, look: 'pastel', anim: 'lettres' },
        dynamique: { n: 2, trans: ['glissement', 'zoom', 'cercle', 'fondu', 'volet'], tdur: 0.5, look: 'pop', anim: 'pop' },
        energique: { n: 1, trans: ['eclair', 'glitch', 'zoom', 'pixel'], tdur: 0.3, look: 'neon', anim: 'glitch', fxEvery: 4 },
        cine: { n: 4, trans: ['noir', 'fondu', 'rideau'], tdur: 1.1, look: 'cine', anim: 'monte', bandes: true }
      }[o.style];
      let beats = null, bpm = 0;
      const Dmax = o.duree === 'musique' ? (mus ? mus.dur : 30) : +o.duree;
      if (mus && mus.buf) {
        const r = BB.A.rythme(mus.buf, 0, Math.min(mus.dur, Dmax + 2));
        if (r.bpm) { beats = r.beats.filter(b => b <= Dmax + 0.01); bpm = r.bpm; }
      }
      if (!beats || beats.length < 4) { beats = []; for (let t = 0; t <= Dmax; t += 0.5) beats.push(t); bpm = 120; }
      // départ sur le premier temps fort
      const pts = beats.filter((b, i) => i % STY.n === 0);
      if (pts[0] > 0.05) pts.unshift(0);
      const fin = Math.min(Dmax, mus ? mus.dur : Dmax);
      if (pts[pts.length - 1] < fin - 0.3) pts.push(fin);
      BB.edit('Montage auto', () => {
        const P = BB.P;
        P.tracks.forEach(t => { t.clips = []; }); P.marqueurs = [];
        const T = (type, sub) => P.tracks.find(t => t.type === type && !!t.sub === !!sub && (type !== 'audio' || t.role === 'musique')) || BB.ops.pisteFor(type);
        const v1 = P.tracks.filter(t => t.type === 'video').pop() || BB.ops.pisteFor('video');
        const tit = T('texte', false), muT = T('audio');
        if (mus) { const c = BB.newClip('audio', { src: mus.id, nom: mus.nom, start: 0, dur: BB.snapT(fin), role: 'musique', fadeOut: Math.min(2, fin / 4) }); muT.clips.push(c); }
        const pos = new Map(medias.map(m => [m.id, 0]));
        const ordre = medias.slice().sort(() => Math.random() - 0.5);
        for (let k = 0; k < pts.length - 1; k++) {
          const m = ordre[k % ordre.length], d = pts[k + 1] - pts[k];
          let inn = pos.get(m.id);
          if (m.type === 'video') { if (inn + d > m.dur) inn = Math.max(0, (m.dur - d) * Math.random()); pos.set(m.id, inn + d); }
          const c = BB.newClip(m.type, { src: m.id, nom: m.nom, start: BB.snapT(pts[k]), in: inn, fit: 'remplir' });
          c.dur = BB.snapT(pts[k + 1]) - c.start;
          if (m.type === 'image' || m.type === 'anim') { c.kb = ['zoomin', 'zoomout', 'gauche', 'droite'][k % 4]; c.p.kbAmt = 0.25; }
          if (m.type === 'gen') c.in = Math.random() * 6;
          c.look = STY.look; c.p.lookAmt = 0.7;
          if (k > 0 && (STY.n >= 2 || k % 2 === 0)) c.transIn = { type: STY.trans[k % STY.trans.length], dur: Math.min(STY.tdur, d * 0.8), dir: ['gauche', 'droite', 'haut', 'bas'][k % 4] };
          if (k === 0) c.transIn = { type: 'noir', dur: Math.min(1, d) };
          if (STY.fxEvery && k % STY.fxEvery === STY.fxEvery - 1) { c.p.shake = 0.35; c.p.aberr = 0.3; }
          v1.clips.push(c);
        }
        if (STY.bandes) {
          // bandes noires « cinémascope »
          const tr = P.tracks.find(t => t.type === 'video' && t !== v1) || BB.ops.pisteFor('video');
          if (!BB.medias.has('gen-degrade')) { /* pas de média : on utilise un masque via un texte vide */ }
        }
        if (o.titre && o.titre.trim()) {
          const c = BB.newClip('texte', { start: 0.3, dur: Math.min(3.5, fin / 3), nom: 'Titre' });
          Object.assign(c.t, { txt: o.titre.trim(), anim: STY.anim, taille: P.ratio === '9:16' ? 120 : 150, police: 'Segoe UI Black, Arial Black, sans-serif', contour: 6, contourC: '#120a22', couleur2: '#f472b6' });
          tit.clips.push(c);
        }
        if (o.fin && fin > 6) {
          const c = BB.newClip('texte', { start: BB.snapT(Math.max(0, fin - 3)), dur: BB.snapT(Math.min(3, fin)), nom: 'Fin' });
          Object.assign(c.t, { txt: 'Merci d’avoir regardé !', anim: 'zoom', taille: P.ratio === '9:16' ? 90 : 110, fond: true, fondOp: 0.55 });
          if (tit.clips.some(x => x.start < c.start + c.dur && x.start + x.dur > c.start)) c.start = BB.snapT(Math.max(...tit.clips.map(x => x.start + x.dur)));
          tit.clips.push(c);
        }
        P.beats = beats.map(b => +b.toFixed(3)); P.bpm = bpm;
        P.tracks.forEach(BB.sortTrack);
      });
      BB.select([]);
      BB.Player.seek(0);
      BB.TL.ajuster();
      BB.toast('✨ Montage généré : ' + (pts.length - 1) + ' plans calés sur ' + Math.round(bpm) + ' BPM. Appuie sur Espace !', 'ok', 4000);
      BB.emit('action', 'auto');
    } finally { BB.busy(false); }
  }

  /* ---------- modèles ---------- */
  S.MODELES = [
    { id: 'tiktok', ico: '📱', nom: 'TikTok / Short', desc: 'Vertical 9:16, accroche, sous-titres', ratio: '9:16' },
    { id: 'youtube', ico: '▶️', nom: 'Vidéo YouTube', desc: '16:9, intro, bandeau, écran de fin', ratio: '16:9' },
    { id: 'carre', ico: '◻️', nom: 'Post carré', desc: '1:1 pour Instagram', ratio: '1:1' },
    { id: 'intro', ico: '💥', nom: 'Intro de chaîne', desc: '5 s : logo glitch + flash', ratio: null },
    { id: 'outro', ico: '🎉', nom: 'Outro / générique', desc: 'Confettis + « Abonne-toi »', ratio: null }
  ];
  S.modele = async function (id) {
    const M = S.MODELES.find(m => m.id === id); if (!M) return;
    const vide = !BB.allClips().length;
    const ajout = id === 'intro' || id === 'outro';
    if (!vide && !ajout && !await BB.confirm('Le modèle « ' + M.nom + ' » remplace le montage actuel (Ctrl+Z pour annuler). Continuer ?', 'Appliquer')) return;
    BB.busy('Préparation du modèle…');
    try {
      const g = {};
      for (const k of ['degrade', 'synthwave', 'formes', 'espace', 'confettis', 'bulles', 'aurore']) g[k] = await BB.Demo.assurerGen(k);
      const mus = await BB.Demo.assurerMusique(id === 'carre' ? 'lofi' : 'energie');
      if (M.ratio && BB.P.ratio !== M.ratio) S.format(M.ratio);
      BB.edit('Modèle ' + M.nom, () => {
        const P = BB.P;
        if (!ajout) { P.tracks.forEach(t => { t.clips = []; }); P.marqueurs = []; P.beats = []; P.bpm = 0; }
        const vids = P.tracks.filter(t => t.type === 'video');
        const v1 = vids[vids.length - 1] || BB.ops.pisteFor('video');
        const tit = P.tracks.find(t => t.type === 'texte' && !t.sub) || BB.ops.pisteFor('texte');
        const musT = P.tracks.find(t => t.type === 'audio' && t.role === 'musique') || BB.ops.pisteFor('audio');
        const V = (k, s, d, o) => { const c = BB.newClip('gen', Object.assign({ src: g[k].id, nom: g[k].nom, start: s, dur: d }, o || {})); const tr = BB.ops.libre(v1, s, d) ? v1 : BB.ops.pisteLibre('gen', s, d); tr.clips.push(c); return c; };
        const T = (txt, s, d, t, p) => { const c = BB.newClip('texte', { start: s, dur: d, nom: txt.slice(0, 20) }); Object.assign(c.t, t, { txt }); if (p) Object.assign(c.p, p); const tr = BB.ops.libre(tit, s, d) ? tit : BB.ops.pisteLibre('texte', s, d, tit); tr.clips.push(c); return c; };
        const Mu = (s, d) => { const c = BB.newClip('audio', { src: mus.id, nom: mus.nom, start: s, dur: Math.min(d, mus.dur), role: 'musique', fadeOut: 1 }); const tr = BB.ops.libre(musT, s, c.dur) ? musT : BB.ops.pisteLibre('audio', s, c.dur); tr.clips.push(c); };
        const fin = ajout ? BB.snapT(BB.duree()) : 0;
        if (id === 'tiktok') {
          V('degrade', 0, 12, { transIn: { type: 'zoom', dur: 0.5 } });
          T('Attends la fin… 👀', 0, 3, { anim: 'pop', taille: 100, police: 'Segoe UI Black, Arial Black, sans-serif', contour: 8, contourC: '#120a22' }, { y: -560 });
          T('Remplace ce fond par ta vidéo', 3, 4.5, { anim: 'karaoke', taille: 70, couleur2: '#fde047', contour: 6, contourC: '#000' }, { y: 360 });
          T('🔥', 7.5, 3, { anim: 'sticker', taille: 260, ombre: 0.5, police: 'Segoe UI Emoji, sans-serif' }, { y: -100 });
          const s = BB.Sous.piste(); const c = BB.newClip('texte', { start: 1, dur: 2.5, nom: 'Sous-titre' }); Object.assign(c.t, BB.Sous.styleSous(), { txt: 'Ajoute tes sous-titres ici' }); c.p.y = BB.Sous.yDefaut(); s.clips.push(c);
          Mu(0, 12);
        } else if (id === 'youtube') {
          V('espace', 0, 5, { transIn: { type: 'noir', dur: 1 } });
          V('aurore', 5, 10, { transIn: { type: 'flou', dur: 1 }, kb: 'zoomin' });
          V('bulles', 15, 6, { transIn: { type: 'fondu', dur: 1 } });
          T('MA CHAÎNE', 0.5, 4, { anim: 'neon', taille: 200, couleur2: '#a78bfa' });
          T('Ton prénom', 6, 5, { anim: 'bandeau', sous: 'Ce que tu fais', taille: 64, couleur2: '#f472b6' }, { x: -560, y: 330 });
          T('Abonne-toi ! 🔔', 15.5, 5, { anim: 'rebond', taille: 130, couleur: '#fde047', contour: 8, contourC: '#1f1b2e', police: 'Segoe UI Black, Arial Black, sans-serif' });
          Mu(0, 21);
        } else if (id === 'carre') {
          V('formes', 0, 10, { transIn: { type: 'cercle', dur: 0.8 } });
          T('Nouveau post !', 0.4, 4, { anim: 'rebond', taille: 130, couleur: '#ffffff', contour: 10, contourC: '#7c3aed', police: 'Segoe UI Black, Arial Black, sans-serif' });
          T('écris ton message ici', 4.6, 5, { anim: 'machine', taille: 80, couleur: '#1f1b2e', ombre: 0, police: 'Courier New, monospace' });
          Mu(0, 10);
        } else if (id === 'intro') {
          V('synthwave', fin, 5, { transIn: { type: 'eclair', dur: 0.5 }, look: 'neon' });
          T('TON NOM', fin + 0.4, 4.4, { anim: 'glitch', taille: 220, police: 'Segoe UI Black, Arial Black, sans-serif' });
          Mu(fin, 5);
        } else if (id === 'outro') {
          V('confettis', fin, 8, { transIn: { type: 'fondu', dur: 1 } });
          T('Merci d’avoir regardé !', fin + 0.4, 3.5, { anim: 'pop', taille: 120 });
          T('Abonne-toi 🔔', fin + 4, 4, { anim: 'neon', taille: 150, couleur2: '#f472b6' });
          T('👍', fin + 4.2, 3.6, { anim: 'sticker', taille: 200, police: 'Segoe UI Emoji, sans-serif' }, { x: -BB.P.w * 0.3, y: BB.P.h * 0.2 });
          Mu(fin, 8);
        }
        P.tracks.forEach(BB.sortTrack);
      });
      BB.Player.seek(ajout ? Math.max(0, BB.duree() - 6) : 0);
      BB.TL.ajuster();
      BB.toast('Modèle « ' + M.nom + ' » appliqué — remplace les fonds par tes vidéos', 'ok', 3500);
      BB.emit('action', 'modele');
    } finally { BB.busy(false); }
  };

  /* ---------- assistant de nouveau projet ---------- */
  S.nouveauAssistant = function () {
    let ratio = '16:9';
    const nom = h('input', { class: 'champ', value: 'Mon montage', 'aria-label': 'Nom du projet' });
    const cartes = h('div', { class: 'grille-ratio' }, ...Object.keys(BB.RATIOS).map(k => h('button', { class: 'carte-ratio' + (k === ratio ? ' on' : ''), onclick: e => { ratio = k; cartes.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); } }, h('i', { style: { aspectRatio: BB.RATIOS[k].w + '/' + BB.RATIOS[k].h } }), h('b', null, k), h('small', null, BB.RATIOS[k].nom.replace(/ \d.*$/, '')))));
    BB.modal({
      titre: 'Nouveau projet', large: true,
      corps: [h('p', { class: 'petit' }, 'Nom'), nom, h('p', { class: 'petit', style: { marginTop: '12px' } }, 'Format'), cartes],
      boutons: [{ txt: 'Annuler' }, { txt: 'Créer', cls: 'plein', action: async () => { await BB.Projet.nouveau(ratio); BB.edit('Nom', () => { BB.P.nom = nom.value.slice(0, 40) || 'Mon montage'; }); BB.emit('nom'); } }]
    });
  };
})();
