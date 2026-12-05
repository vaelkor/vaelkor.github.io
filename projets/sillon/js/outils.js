/* Sillon — outils : Vitesse & tonalité, Analyse (BPM/tonalité), Karaoké/séparation, Glitch, Remix surprise */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h;
  const O = SL.Outils = {};

  /* ---------- sélecteur de son commun ---------- */
  function picker(onChange) {
    const st = { src: null, clip: null };
    const sel = h('select', { 'aria-label': 'Son à traiter' });
    const info = h('small', { class: 'pick-info' });
    const clipChip = h('span', { class: 'chip-clip', hidden: true });
    const ecoute = h('button', { class: 'mini rond', title: 'Écouter l\'original', 'aria-label': 'Écouter l\'original', onclick: () => { const s = SL.src.get(st.src); if (!s) return; SL.E.previewing('orig' + s.id) ? SL.E.previewStop() : SL.E.preview(s.buf, 'orig' + s.id); } }, '▶');
    const el = h('div', { class: 'pick' }, h('label', { class: 'sel grand' }, h('span', null, 'Son'), sel), ecoute, info, clipChip);
    function fill() {
      const cur = st.src;
      sel.textContent = '';
      if (!SL.src.size) { sel.appendChild(h('option', { value: '' }, '— aucun son : importe ou charge une démo —')); st.src = null; info.textContent = ''; return; }
      for (const s of SL.src.values()) sel.appendChild(h('option', { value: s.id, selected: s.id === cur }, s.nom));
      if (!cur || !SL.src.get(cur)) st.src = sel.value;
      sel.value = st.src; upd();
    }
    function upd() {
      const s = SL.src.get(st.src);
      info.textContent = s ? SL.fmtTime(s.buf.duration, 1) + (s.meta.bpm ? ' · ' + s.meta.bpm + ' BPM' : '') + (s.meta.key ? ' · ' + SL.keyName(s.meta.key) : '') : '';
      const f = st.clip && SL.findClip(st.clip);
      clipChip.hidden = !f || f.clip.src !== st.src;
      if (f) clipChip.textContent = 'Clip sélectionné sur « ' + f.track.nom + ' »';
    }
    sel.addEventListener('change', () => { st.src = sel.value; st.clip = null; upd(); onChange && onChange(); });
    SL.on('sources', fill); SL.on('change', upd);
    st.el = el;
    st.set = ctx => {
      if (!ctx) { fill(); return; }
      if (ctx.clip) { const f = SL.findClip(ctx.clip); if (f) { st.clip = ctx.clip; st.src = f.clip.src; } }
      else if (ctx.src) { st.src = ctx.src; st.clip = null; }
      fill(); onChange && onChange();
    };
    st.source = () => SL.src.get(st.src);
    st.clipObj = () => { const f = st.clip && SL.findClip(st.clip); return f && f.clip.src === st.src ? f : null; };
    st.refreshInfo = upd;
    fill();
    return st;
  }
  O.picker = picker;
  function needSrc(p) { const s = p.source(); if (!s) { SL.toast('Choisis d\'abord un son (importe un fichier ou charge une démo)', 'warn'); return null; } return s; }

  /* ---------- carte résultat ---------- */
  // opts: {pick, ratio (nouvelle durée/ancienne), extra(trackId), note}
  function result(box, id, opts) {
    const s = SL.src.get(id);
    const playId = 'res' + id;
    const f = opts.pick && opts.pick.clipObj();
    const btnP = h('button', { class: 'mini rond', 'aria-label': 'Écouter', onclick: () => { SL.E.previewing(playId) ? SL.E.previewStop() : SL.E.preview(s.buf, playId); } }, '▶');
    SL.on('preview', () => { btnP.textContent = SL.E.previewing(playId) ? '■' : '▶'; btnP.classList.toggle('on', SL.E.previewing(playId)); });
    const card = h('div', { class: 'res' },
      btnP,
      h('div', { class: 'res-t' }, h('b', null, s.nom), h('small', null, SL.fmtTime(s.buf.duration, 1) + (s.meta.bpm ? ' · ' + s.meta.bpm + ' BPM' : '') + (opts.note ? ' · ' + opts.note : ''))),
      h('div', { class: 'res-b' },
        h('button', { class: 'btn plein', onclick: () => { const c = SL.Studio.placeSource(id, null, f ? f.clip.start : 0); if (opts.extra) opts.extra(SL.findClip(c.id).track.id); SL.toast('Ajouté au studio sur une nouvelle piste'); } }, '＋ Nouvelle piste'),
        f ? h('button', { class: 'btn', onclick: () => { replaceClip(f.clip, id, opts.ratio || 1); if (opts.extra) opts.extra(f.track.id); SL.toast('Clip remplacé'); } }, '⇄ Remplacer le clip') : null,
        h('button', { class: 'btn', onclick: () => SL.download(SL.wavBlob(s.buf), SL.slug(s.nom) + '.wav') }, '⬇ WAV')));
    box.prepend(card);
    while (box.children.length > 6) box.lastChild.remove();
    SL.E.preview(s.buf, playId);
  }
  function replaceClip(c, id, ratio) {
    SL.mut('remplacer', () => {
      c.src = id; c.off *= ratio; c.dur *= ratio;
      if (c.loop) { c.len *= ratio; c.ph = (c.ph || 0) * ratio; }
      c.start = c.start;
    });
    SL.E.refresh();
  }
  O.replaceClip = replaceClip;

  /* =====================================================================
     VITESSE & TONALITÉ
     ===================================================================== */
  const PRESETS = [
    { id: 'nightcore', nom: 'Nightcore', ico: '⚡', d: 'Plus rapide et plus aigu (×1,25, mode vinyle)', tempo: 1.25, semis: 0, linked: true },
    { id: 'slowed', nom: 'Slowed + Reverb', ico: '🌙', d: 'Ralenti ×0,82, plus grave, avec une grosse réverb', tempo: 0.82, semis: 0, linked: true, reverb: { taille: 3.6, mix: 0.38, damp: 0.6 } },
    { id: 'daycore', nom: 'Daycore', ico: '☁', d: 'Ralenti ×0,85 et plus grave, réverb légère', tempo: 0.85, semis: 0, linked: true, reverb: { taille: 2, mix: 0.2 } },
    { id: 'chipmunk', nom: 'Chipmunk', ico: '🐿', d: 'Voix d\'écureuil : +9 demi-tons, même tempo', tempo: 1, semis: 9, linked: false },
    { id: 'monstre', nom: 'Voix de monstre', ico: '👹', d: '−7 demi-tons, même tempo', tempo: 1, semis: -7, linked: false },
    { id: 'halftime', nom: 'Demi-temps', ico: '½', d: 'Deux fois plus lent, même hauteur', tempo: 0.5, semis: 0, linked: false },
    { id: 'speed', nom: 'Speed-up', ico: '⏩', d: '×1,3 sans changer la hauteur', tempo: 1.3, semis: 0, linked: false },
    { id: 'reverse', nom: 'À l\'envers', ico: '⇄', d: 'Le morceau joué à l\'envers', reverse: true }
  ];
  const V = { tempo: 1, semis: 0, linked: false, preset: null };
  let vp, vInfo, vRes, sTempo, sSemis, cLinked, tBpm, tKey;
  O.initVitesse = function () {
    const root = SL.$('#v-vitesse');
    vp = picker(() => updV());
    sTempo = SL.slider({ nom: 'Vitesse (tempo)', min: 0.5, max: 2, pas: 0.01, val: 1, def: 1, fmt: v => '×' + v.toFixed(2), onInput: v => { V.tempo = v; V.preset = null; updV(); } });
    sSemis = SL.slider({ nom: 'Tonalité', min: -12, max: 12, pas: 0.1, val: 0, def: 0, fmt: v => (v > 0 ? '+' : '') + v.toFixed(1) + ' demi-tons', onInput: v => { V.semis = v; V.preset = null; updV(); } });
    cLinked = h('input', { type: 'checkbox', onchange: e => { V.linked = e.target.checked; V.preset = null; updV(); } });
    tBpm = h('input', { type: 'number', min: 30, max: 300, step: 0.1, class: 'champ court', placeholder: 'BPM', 'aria-label': 'Tempo cible' });
    tBpm.addEventListener('change', () => { const s = vp.source(); if (!s || !s.meta.bpm || !+tBpm.value) return SL.toast('Analyse d\'abord le BPM du son (onglet Analyse)', 'warn'); V.tempo = SL.clamp(+tBpm.value / s.meta.bpm, 0.5, 2); sTempo.setVal(V.tempo); updV(); });
    tKey = h('select', { 'aria-label': 'Tonalité cible' });
    tKey.addEventListener('change', () => { const s = vp.source(); if (!s || !s.meta.key || tKey.value === '') return; let d = (+tKey.value - s.meta.key.tonic) % 12; if (d > 6) d -= 12; if (d < -6) d += 12; V.semis = d; V.linked = false; cLinked.checked = false; sSemis.setVal(d); updV(); });
    vInfo = h('div', { class: 'info-res' });
    vRes = h('div', { class: 'resultats' });
    const grid = h('div', { class: 'presets' }, PRESETS.map(p => h('button', { class: 'preset', 'data-p': p.id, onclick: () => applyPreset(p) }, h('span', { class: 'pr-ico' }, p.ico), h('b', null, p.nom), h('small', null, p.d))));
    root.append(
      h('div', { class: 'vue-h' }, h('h2', null, 'Vitesse & tonalité'), h('p', null, 'Change le tempo sans changer la hauteur (et inversement) grâce à un étirement temporel WSOLA calculé hors ligne, ou passe en mode vinyle pour les deux à la fois.')),
      h('div', { class: 'panel' }, vp.el),
      h('div', { class: 'grille-2' },
        h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Préréglages')), grid),
        h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Réglages fins')),
          sTempo, sSemis,
          h('label', { class: 'tog' }, cLinked, h('span', null, 'Mode vinyle : vitesse et tonalité liées')),
          h('div', { class: 'rangee' }, h('label', { class: 'sel' }, h('span', null, 'Tempo cible'), tBpm), h('label', { class: 'sel' }, h('span', null, 'Tonalité cible'), tKey)),
          vInfo,
          h('div', { class: 'rangee' }, h('button', { class: 'btn plein grand', onclick: () => O.processVitesse() }, '⚙ Calculer'), h('button', { class: 'btn', onclick: () => { V.tempo = 1; V.semis = 0; V.linked = false; V.preset = null; sTempo.setVal(1); sSemis.setVal(0); cLinked.checked = false; updV(); } }, 'Réinitialiser')))),
      h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Résultats'), h('small', null, 'ajoutés aussi à la bibliothèque')), vRes));
    updV();
  };
  function applyPreset(p) {
    V.preset = p.id;
    if (!p.reverse) { V.tempo = p.tempo; V.semis = p.semis; V.linked = p.linked; sTempo.setVal(p.tempo); sSemis.setVal(p.semis); cLinked.checked = p.linked; }
    updV();
    O.processVitesse();
  }
  function updV() {
    if (!vInfo) return;
    SL.$$('.preset', SL.$('#v-vitesse')).forEach(b => b.classList.toggle('on', b.dataset.p === V.preset));
    const s = vp.source();
    const semis = V.linked ? 12 * Math.log2(V.tempo) : V.semis;
    const bpm = s && s.meta.bpm ? s.meta.bpm * V.tempo : null;
    let key = null; if (s && s.meta.key) key = { tonic: ((s.meta.key.tonic + Math.round(semis)) % 12 + 12) % 12, mode: s.meta.key.mode };
    vInfo.textContent = '';
    vInfo.append(
      h('span', null, 'Durée : ', h('b', null, s ? SL.fmtTime(s.buf.duration / V.tempo, 1) : '—')),
      h('span', null, 'Tempo : ', h('b', null, bpm ? bpm.toFixed(1) + ' BPM' : '×' + V.tempo.toFixed(2))),
      h('span', null, 'Hauteur : ', h('b', null, (semis > 0 ? '+' : '') + semis.toFixed(1) + ' demi-tons')),
      key ? h('span', null, 'Tonalité : ', h('b', null, SL.keyName(key))) : null);
    sSemis.input.disabled = V.linked;
    const cur = tKey.value;
    tKey.textContent = '';
    tKey.appendChild(h('option', { value: '' }, s && s.meta.key ? '—' : 'analyse d\'abord'));
    if (s && s.meta.key) for (let i = 0; i < 12; i++) tKey.appendChild(h('option', { value: i, selected: String(i) === cur }, SL.NOTES[i] + (s.meta.key.mode === 'min' ? ' mineur' : ' majeur')));
  }
  O.vitesseState = V;
  O.processVitesse = async function (opts) {
    const s = needSrc(vp); if (!s) return;
    const p = PRESETS.find(x => x.id === V.preset);
    let r, nom, ratio, meta = {};
    if (p && p.reverse) {
      r = await SL.work('Inversion…', 'reverse', { chs: SL.srcChans(s) });
      nom = s.nom + ' (à l\'envers)'; ratio = 1;
    } else {
      if (Math.abs(V.tempo - 1) < 1e-3 && Math.abs(V.semis) < 1e-3 && !V.linked) return SL.toast('Change la vitesse ou la tonalité d\'abord');
      r = await SL.work(V.linked ? 'Changement de vitesse (vinyle)…' : 'Étirement temporel en cours…', 'timePitch', { chs: SL.srcChans(s), sr: s.buf.sampleRate, tempo: V.tempo, semis: V.semis, linked: V.linked });
      ratio = 1 / V.tempo;
      const semis = V.linked ? 12 * Math.log2(V.tempo) : V.semis;
      if (s.meta.bpm) meta.bpm = Math.round(s.meta.bpm * V.tempo * 10) / 10;
      if (s.meta.offset != null) meta.offset = s.meta.offset / V.tempo;
      if (s.meta.key) meta.key = { tonic: ((s.meta.key.tonic + Math.round(semis)) % 12 + 12) % 12, mode: s.meta.key.mode };
      nom = s.nom + ' (' + (p ? p.nom : (V.tempo !== 1 ? '×' + V.tempo.toFixed(2) : '') + (V.linked ? ' vinyle' : (V.semis ? ' ' + (V.semis > 0 ? '+' : '') + V.semis.toFixed(1) + 'dt' : ''))).trim() + ')';
    }
    const id = SL.addSource(SL.mkBuf(r.chs, s.buf.sampleRate), nom, meta);
    const extra = p && p.reverb ? (tid => { SL.Effets.add('reverb', p.reverb, tid); }) : null;
    result(vRes, id, { pick: vp, ratio, extra, note: p && p.reverb ? '+ réverb ajoutée sur la piste' : '' });
    return id;
  };

  /* =====================================================================
     ANALYSE : BPM & TONALITÉ
     ===================================================================== */
  let ap, aRes, aB1, aB2;
  O.initAnalyse = function () {
    const root = SL.$('#v-analyse');
    ap = picker(() => showAnalyse());
    aRes = h('div', { class: 'ana' });
    aB1 = h('select', { 'aria-label': 'Morceau de référence' }); aB2 = h('select', { 'aria-label': 'Morceau à caler' });
    const fillSync = () => { for (const s of [aB1, aB2]) { const v = s.value; s.textContent = ''; for (const x of SL.src.values()) s.appendChild(h('option', { value: x.id }, x.nom)); if (v && SL.src.get(v)) s.value = v; } if (aB1.value === aB2.value && aB2.options.length > 1) aB2.selectedIndex = 1; };
    SL.on('sources', fillSync);
    root.append(
      h('div', { class: 'vue-h' }, h('h2', null, 'BPM & tonalité'), h('p', null, 'Détection du tempo par autocorrélation des attaques, et de la tonalité par chromagramme (profils de Krumhansl). Ensuite, cale un morceau sur un autre en un clic.')),
      h('div', { class: 'panel' }, ap.el, h('div', { class: 'rangee' }, h('button', { class: 'btn plein grand', onclick: () => O.analyse() }, '🔍 Analyser'))),
      aRes,
      h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Synchroniser deux morceaux')),
        h('p', { class: 'petit' }, 'Le second morceau est étiré (sans changer sa hauteur) pour avoir le même tempo que le premier, puis les deux sont posés dans le studio, calés sur le premier temps.'),
        h('div', { class: 'rangee' }, h('label', { class: 'sel' }, h('span', null, 'Référence'), aB1), h('span', null, '←'), h('label', { class: 'sel' }, h('span', null, 'À caler'), aB2),
          h('button', { class: 'btn plein', onclick: () => O.syncTwo(aB1.value, aB2.value) }, '⇆ Caler et poser dans le studio'))));
    fillSync();
  };
  O.ensureAnalysis = async function (s, silent) {
    if (s.meta.bpm && s.meta.key && s.meta.offset != null) return s.meta;
    const r = silent ? await SL.W.run('analyse', { chs: SL.srcChans(s), sr: s.buf.sampleRate }) : await SL.work('Analyse de « ' + s.nom + ' »…', 'analyse', { chs: SL.srcChans(s), sr: s.buf.sampleRate });
    if (!s.meta.bpmFixe) { s.meta.bpm = r.bpm; s.meta.offset = r.offset; }
    if (!s.meta.key) s.meta.key = r.key;
    s.meta.conf = r.conf; s.meta.chroma = r.chroma; s.meta.camelot = r.camelot; s.meta.keyConf = r.key.conf;
    SL.emit('sources');
    return s.meta;
  };
  O.analyse = async function () {
    const s = needSrc(ap); if (!s) return;
    const r = await SL.work('Analyse du tempo et de la tonalité…', 'analyse', { chs: SL.srcChans(s), sr: s.buf.sampleRate });
    O.nAna = (O.nAna || 0) + 1;
    Object.assign(s.meta, { bpm: r.bpm, offset: r.offset, conf: r.conf, key: r.key, keyConf: r.key.conf, chroma: r.chroma, camelot: r.camelot, analysed: true });
    SL.emit('sources');
    showAnalyse();
    return r;
  };
  function showAnalyse() {
    if (!aRes) return;
    aRes.textContent = '';
    const s = ap.source(); if (!s || !s.meta.bpm) { aRes.append(h('div', { class: 'panel vide-petit' }, s ? 'Clique sur « Analyser » pour détecter le tempo et la tonalité.' : 'Choisis un son.')); return; }
    const m = s.meta, P = SL.P;
    const chroma = h('canvas', { class: 'chroma', width: 480, height: 150 });
    const setBpm = v => { s.meta.bpm = Math.round(v * 10) / 10; s.meta.bpmFixe = true; SL.emit('sources'); showAnalyse(); };
    const manual = h('input', { type: 'number', class: 'champ court', step: 0.1, value: m.bpm, 'aria-label': 'Corriger le BPM' });
    manual.addEventListener('change', () => +manual.value > 20 && setBpm(+manual.value));
    aRes.append(h('div', { class: 'grille-3' },
      h('div', { class: 'panel big-stat' }, h('small', null, 'Tempo'), h('b', { id: 'anaBpm' }, m.bpm.toFixed(1)), h('span', null, 'BPM'),
        h('div', { class: 'conf' }, h('i', { style: { width: Math.round((m.conf || 0) * 100) + '%' } })), h('small', null, 'Confiance ' + Math.round((m.conf || 0) * 100) + ' % · 1er temps à ' + (m.offset || 0).toFixed(3) + ' s'),
        h('div', { class: 'rangee' }, h('button', { class: 'mini', onclick: () => setBpm(m.bpm / 2) }, '÷2'), h('button', { class: 'mini', onclick: () => setBpm(m.bpm * 2) }, '×2'), manual)),
      h('div', { class: 'panel big-stat' }, h('small', null, 'Tonalité'), h('b', { id: 'anaKey' }, SL.keyShort(m.key)), h('span', null, SL.keyName(m.key) + (m.camelot ? ' · Camelot ' + m.camelot : '')),
        h('div', { class: 'conf' }, h('i', { style: { width: Math.round((m.keyConf || 0) * 100) + '%' } })), h('small', null, 'Confiance ' + Math.round((m.keyConf || 0) * 100) + ' %')),
      h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Chromagramme')), chroma)),
      h('div', { class: 'panel rangee' },
        h('button', { class: 'btn', onclick: () => { SL.mut('bpm', () => { P.bpm = m.bpm; }); SL.emit('bpm'); SL.toast('Tempo du projet : ' + m.bpm + ' BPM'); } }, 'Utiliser ce tempo pour le projet'),
        h('button', { class: 'btn plein', onclick: () => O.stretchTo(s, P.bpm) }, '⇆ Caler sur le projet (' + P.bpm + ' BPM)'),
        h('button', { class: 'btn', onclick: () => SL.go('vitesse', { src: s.id }) }, 'Changer la tonalité…')));
    if (m.chroma) {
      const g = chroma.getContext('2d'), W = chroma.width, H = chroma.height, bw = W / 12;
      g.clearRect(0, 0, W, H);
      m.chroma.forEach((v, i) => {
        const hh = v * (H - 24), on = m.key && i === m.key.tonic;
        const gr = g.createLinearGradient(0, H - 20 - hh, 0, H - 20); gr.addColorStop(0, on ? '#f472b6' : '#a78bfa'); gr.addColorStop(1, on ? 'rgba(244,114,182,.3)' : 'rgba(167,139,250,.2)');
        g.fillStyle = gr; SL.rrect(g, i * bw + 4, H - 20 - hh, bw - 8, hh, 4); g.fill();
        g.fillStyle = on ? '#fff' : '#a49bbd'; g.font = '600 12px system-ui'; g.textAlign = 'center'; g.fillText(SL.NOTES_EN[i], i * bw + bw / 2, H - 5);
      });
    }
  }
  O.showAnalyse = showAnalyse;
  O.stretchTo = async function (s, bpm, silent) {
    await O.ensureAnalysis(s);
    const f = s.meta.bpm / bpm;
    if (Math.abs(f - 1) < 0.002) { if (!silent) SL.toast('Déjà au bon tempo'); return s.id; }
    const r = await SL.work('Calage de « ' + s.nom + ' » sur ' + bpm + ' BPM…', 'stretch', { chs: SL.srcChans(s), sr: s.buf.sampleRate, factor: f });
    const id = SL.addSource(SL.mkBuf(r.chs, s.buf.sampleRate), s.nom + ' @' + Math.round(bpm), { bpm, offset: (s.meta.offset || 0) * f, key: s.meta.key, bpmFixe: true });
    if (!silent) { SL.toast('« ' + SL.src.get(id).nom + ' » ajouté à la bibliothèque'); SL.Studio.placeSource(id, null, 0); }
    return id;
  };
  O.syncTwo = async function (a, b) {
    const A = SL.src.get(a), B = SL.src.get(b);
    if (!A || !B || a === b) return SL.toast('Choisis deux sons différents', 'warn');
    await O.ensureAnalysis(A); await O.ensureAnalysis(B);
    const idB = await O.stretchTo(B, A.meta.bpm, true);
    const nB = SL.src.get(idB);
    SL.mut('bpm', () => { SL.P.bpm = A.meta.bpm; });
    SL.emit('bpm');
    // on cale le 1er temps de B sur le 1er temps de A
    const d = (A.meta.offset || 0) - (nB.meta.offset || 0);
    SL.Studio.placeSource(a, null, 0);
    SL.Studio.placeSource(idB, null, d >= 0 ? d : 0, d >= 0 ? null : { off: -d });
    SL.go('studio'); SL.Studio.fit();
    SL.toast('« ' + B.nom + ' » calé sur ' + A.meta.bpm + ' BPM');
  };

  /* =====================================================================
     KARAOKÉ / SÉPARATION
     ===================================================================== */
  const SEP = [
    { m: 'instru', nom: 'Instrumental', ico: '🎸', d: 'Retire ce qui est au centre du mix (souvent la voix)' },
    { m: 'voix', nom: 'Voix seule', ico: '🎤', d: 'Garde le centre, coupe graves et extrêmes aigus' },
    { m: 'basse', nom: 'Basses', ico: '🔊', d: 'Uniquement sous ~160 Hz (basse + kick)' },
    { m: 'perc', nom: 'Percussions', ico: '🥁', d: 'Séparation harmonique/percussive (HPSS) : les attaques' },
    { m: 'harmo', nom: 'Sans percussions', ico: '🎹', d: 'HPSS : garde les sons tenus (accords, voix, nappes)' },
    { m: 'aigus', nom: 'Aigus', ico: '✨', d: 'Uniquement au-dessus de ~2,5 kHz' }
  ];
  let kp, kRes, kForce = 1;
  O.initKaraoke = function () {
    const root = SL.$('#v-karaoke');
    kp = picker();
    kRes = h('div', { class: 'resultats' });
    root.append(
      h('div', { class: 'vue-h' }, h('h2', null, 'Karaoké & séparation'), h('p', null, 'Isole ou retire des parties d\'un morceau stéréo.')),
      h('div', { class: 'avert' }, h('b', null, 'À savoir : '), 'ce sont des approximations par filtrage (analyse du centre stéréo et filtrage médian du spectrogramme), pas une IA de séparation. Ça marche bien quand la voix est bien au centre et les instruments étalés en stéréo ; il restera souvent un peu de réverb ou d\'instruments. Un fichier mono ne peut pas être séparé par le centre.'),
      h('div', { class: 'panel' }, kp.el, SL.slider({ nom: 'Intensité', min: 0, max: 1, val: kForce, def: 1, fmt: v => Math.round(v * 100) + ' %', onInput: v => { kForce = v; } })),
      h('div', { class: 'presets sep' }, SEP.map(x => h('button', { class: 'preset', onclick: () => O.separate(x.m) }, h('span', { class: 'pr-ico' }, x.ico), h('b', null, x.nom), h('small', null, x.d)))),
      h('div', { class: 'rangee' }, h('button', { class: 'btn plein', onclick: () => O.separateAll() }, '⧉ Tout séparer en 4 pistes (voix, basses, percussions, mélodique)')),
      h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Résultats')), kRes));
  };
  O.separate = async function (mode, silent, srcObj) {
    const s = srcObj || needSrc(kp); if (!s) return;
    const x = SEP.find(e => e.m === mode);
    let r;
    try { r = await SL.work(x.nom + '… (approximation)', 'separate', { chs: SL.srcChans(s), sr: s.buf.sampleRate, mode, force: kForce }); }
    catch (e) { SL.toast(/mono/.test(e.message) ? 'Ce son est en mono : impossible d\'isoler le centre stéréo.' : 'Erreur : ' + e.message, 'warn', 4000); return null; }
    const id = SL.addSource(SL.mkBuf(r.chs, s.buf.sampleRate), s.nom + ' — ' + x.nom.toLowerCase(), { bpm: s.meta.bpm, offset: s.meta.offset, key: s.meta.key });
    if (!silent) result(kRes, id, { pick: kp, ratio: 1, note: 'approximation' });
    return id;
  };
  O.separateAll = async function () {
    const s = needSrc(kp); if (!s) return;
    const ids = [];
    for (const m of ['voix', 'basse', 'perc', 'harmo']) { const id = await O.separate(m, true, s); if (id) ids.push([m, id]); }
    if (!ids.length) return;
    const f = kp.clipObj(), at = f ? f.clip.start : 0;
    for (const [m, id] of ids) {
      const c = SL.Studio.placeSource(id, null, at);
      if (m === 'harmo') { const tr = SL.findClip(c.id).track; SL.mut('vol', () => { tr.vol = 0.55; }); }
    }
    if (f) SL.mut('mute', () => { f.track.mute = true; });
    SL.toast('4 pistes créées dans le studio'); SL.go('studio');
  };

  /* =====================================================================
     GLITCH, TRANSITIONS, GÉNÉRATEURS
     ===================================================================== */
  const GL = [
    { t: 'stutter', nom: 'Stutter', ico: '▚', d: 'La fin de chaque bloc bégaie en 1/16', o: { div: 16, beats: 1, monte: true } },
    { t: 'repeat', nom: 'Beat repeat', ico: '↻', d: 'Le début de la mesure se répète sur la 2e moitié', o: { div: 8 } },
    { t: 'tapestop', nom: 'Arrêt cassette', ico: '⏏', d: 'Ralentit jusqu\'à l\'arrêt en fin de bloc', o: { beats: 2 } },
    { t: 'tapestart', nom: 'Démarrage cassette', ico: '▶', d: 'Le bloc démarre en accélérant', o: { beats: 1.5 } },
    { t: 'scratch', nom: 'Scratch vinyle', ico: '◐', d: 'Baby scratch sur la dernière mesure du bloc', o: {} },
    { t: 'reverse', nom: 'Fin à l\'envers', ico: '⇄', d: 'Les 2 derniers temps du bloc à l\'envers', o: { beats: 2 } },
    { t: 'gate', nom: 'Hachoir', ico: '▮▯', d: 'Coupe le son en rythme (1/16)', o: {} },
    { t: 'halftime', nom: 'Demi-temps', ico: '½', d: 'Tout le clip deux fois plus lent, même hauteur', o: {} }
  ];
  let gp, gRes, gEvery = 4;
  O.initGlitch = function () {
    const root = SL.$('#v-glitch');
    gp = picker();
    gRes = h('div', { class: 'resultats' });
    const every = SL.select([['1', 'Chaque mesure'], ['2', 'Toutes les 2 mesures'], ['4', 'Toutes les 4 mesures'], ['8', 'Toutes les 8 mesures'], ['tout', 'Tout le clip (cassette, envers)']], gEvery, v => { gEvery = v; });
    const gen = (k, nom, ico, d, bars) => h('button', { class: 'preset', onclick: () => O.generate(k, bars) }, h('span', { class: 'pr-ico' }, ico), h('b', null, nom), h('small', null, d));
    root.append(
      h('div', { class: 'vue-h' }, h('h2', null, 'Glitch & transitions'), h('p', null, 'Effets de remix « destructifs » calés sur le tempo : bégaiements, arrêts de cassette, scratchs… plus des générateurs de montées et d\'impacts pour tes drops.')),
      h('div', { class: 'surprise-box' },
        h('div', null, h('b', null, '🎲 Remix surprise'), h('p', null, 'Un arrangement complet au hasard mais musical : structure intro / montée / drop, effets par piste, pompe sidechain, riser et impact. Relance autant que tu veux (Ctrl+Z pour revenir).')),
        h('button', { class: 'btn surprise grand', onclick: () => O.surprise() }, 'Lancer le remix surprise')),
      h('div', { class: 'panel' }, gp.el, h('label', { class: 'sel' }, h('span', null, 'Où'), every)),
      h('div', { class: 'presets' }, GL.map(x => h('button', { class: 'preset', onclick: () => O.glitch(x.t) }, h('span', { class: 'pr-ico' }, x.ico), h('b', null, x.nom), h('small', null, x.d)))),
      h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Générateurs'), h('small', null, 'posés sur une piste « FX » autour de la tête de lecture')),
        h('div', { class: 'presets' },
          gen('riser', 'Montée (riser) 4 mesures', '↗', 'Bruit + synthé qui montent, finit sur la tête de lecture', 4),
          gen('riser', 'Montée courte 2 mesures', '↗', 'Version courte', 2),
          gen('impact', 'Impact / drop', '💥', 'Sub qui tombe + souffle, à la tête de lecture', 0),
          gen('downlifter', 'Descente (downlifter)', '↘', 'Souffle qui retombe sur 2 mesures', 2))),
      h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Résultats')), gRes));
  };
  O.glitch = async function (tool) {
    const s = needSrc(gp); if (!s) return;
    const f = gp.clipObj(), P = SL.P;
    let bpm = P.bpm, offset = 0;
    if (f) { const rate = f.clip.rate || 1; bpm = P.bpm * rate; const barSrc = 4 * 60 / bpm; offset = ((f.clip.off - f.clip.start * rate) % barSrc + barSrc) % barSrc; }
    else if (s.meta.bpm) { bpm = s.meta.bpm; offset = s.meta.offset || 0; }
    let r, ratio = 1;
    if (tool === 'halftime') { r = await SL.work('Demi-temps…', 'stretch', { chs: SL.srcChans(s), sr: s.buf.sampleRate, factor: 2 }); ratio = 2; }
    else {
      const def = GL.find(x => x.t === tool);
      const o = Object.assign({}, def.o, { every: gEvery === 'tout' ? 4 : +gEvery, zone: gEvery === 'tout' ? 'tout' : 'blocs', offset });
      r = await SL.work(def.nom + '…', 'glitch', { chs: SL.srcChans(s), sr: s.buf.sampleRate, bpm, tool, o });
    }
    const nom = s.nom + ' (' + GL.find(x => x.t === tool).nom.toLowerCase() + ')';
    const id = SL.addSource(SL.mkBuf(r.chs, s.buf.sampleRate), nom, { bpm: s.meta.bpm && ratio === 2 ? s.meta.bpm / 2 : s.meta.bpm, offset: s.meta.offset, key: s.meta.key });
    result(gRes, id, { pick: gp, ratio });
    return id;
  };
  async function genSource(kind, bars) {
    const P = SL.P, sr = SL.E.ctx.sampleRate;
    const r = await SL.W.run('generate', { kind, sr, bpm: P.bpm, bars: bars || 2 });
    const noms = { riser: 'Montée ' + bars + ' mes.', impact: 'Impact', downlifter: 'Descente' };
    return SL.addSource(SL.mkBuf(r.chs, sr), noms[kind], { gen: kind });
  }
  function fxTrack() {
    let t = SL.P.tracks.find(t => t.nom === 'FX transitions');
    if (!t) t = SL.Studio.addTrack('FX transitions', 9);
    return t;
  }
  O.generate = async function (kind, bars) {
    SL.busy('Génération…');
    try {
      const id = await genSource(kind, bars);
      const s = SL.src.get(id), at = SL.Studio.snapT(SL.E.pos(), true);
      const start = kind === 'riser' ? Math.max(0, at - s.buf.duration) : at;
      const t = fxTrack();
      SL.Studio.placeSource(id, t.id, start);
      SL.toast(s.nom + ' posé sur la piste « FX transitions »');
      return id;
    } finally { SL.busy(false); }
  };

  /* ---------- REMIX SURPRISE ---------- */
  const VIBES = [
    { nom: 'Club', rate: 1, fx: { drums: [['eq3', { low: 3 }], ['comp', { seuil: -20, ratio: 4, gain: 4 }]], bass: [['pump', { depth: 0.7 }]], harm: [['pump', { depth: 0.8 }], ['reverb', { taille: 2.2, mix: 0.25 }]], vocal: [['delay', { temps: '1/8.', fb: 0.4, mix: 0.25 }], ['reverb', { taille: 2.5, mix: 0.25 }]] }, master: 'Club' },
    { nom: 'Nightcore', rate: 1.25, fx: { drums: [['comp', { seuil: -18, ratio: 3, gain: 3 }]], bass: [['pump', { depth: 0.6 }]], harm: [['pump', { depth: 0.7 }], ['widener', { largeur: 1.6 }]], vocal: [['reverb', { taille: 1.8, mix: 0.2 }]] }, master: 'Large & brillant' },
    { nom: 'Slowed + Reverb', rate: 0.82, fx: { drums: [['filtre', { type: 'lowpass', freq: 6000, q: 0.7 }], ['reverb', { taille: 3, mix: 0.2 }]], bass: [], harm: [['reverb', { taille: 5, mix: 0.45 }]], vocal: [['reverb', { taille: 6, mix: 0.5, predelay: 0.05 }]] }, master: null },
    { nom: 'Lo-fi', rate: 0.92, fx: { drums: [['crusher', { bits: 10, reduce: 3, mix: 0.5 }], ['filtre', { type: 'lowpass', freq: 4200 }]], bass: [], harm: [['chorus', { rate: 0.3, depth: 0.4, mix: 0.4 }], ['filtre', { type: 'lowpass', freq: 3000 }]], vocal: [['delay', { temps: '1/4', fb: 0.35, mix: 0.25 }], ['reverb', { taille: 2.4, mix: 0.3 }]] }, master: 'Lo-fi cassette' },
    { nom: 'Trance hachée', rate: 1.08, fx: { drums: [['comp', { seuil: -18, ratio: 4, gain: 3 }]], bass: [['pump', { depth: 0.8 }]], harm: [['gater', { motif: 'trance', depth: 0.9 }], ['delay', { temps: '1/8.', fb: 0.45, mix: 0.3 }]], vocal: [['phaser', { rate: 0.3, mix: 0.4 }], ['reverb', { taille: 3, mix: 0.3 }]] }, master: null },
    { nom: 'Dub', rate: 0.95, fx: { drums: [['delay', { temps: '1/4.', fb: 0.5, mix: 0.2 }]], bass: [['eq3', { low: 4 }]], harm: [['delay', { temps: '1/4.', fb: 0.6, pp: true, mix: 0.4 }], ['filtre', { type: 'highpass', freq: 300 }]], vocal: [['delay', { temps: '1/4', fb: 0.65, mix: 0.45 }], ['reverb', { taille: 4, mix: 0.35 }]] }, master: null }
  ];
  function role(t) {
    const n = (t.nom || '').toLowerCase();
    if (/batt|drum|perc|kick|beat/.test(n)) return 'drums';
    if (/bass|basse|sub|808/.test(n)) return 'bass';
    if (/voix|vocal|chant|vox|acapella|a cappella/.test(n)) return 'vocal';
    return 'harm';
  }
  O.surprise = async function () {
    let P = SL.P;
    if (!P.tracks.some(t => t.clips.length)) { await SL.loadDemo('A'); P = SL.P; }
    const R = Math.random, vibe = SL.pick(VIBES);
    // matière première : 1er clip de chaque piste musicale
    const mats = [];
    for (const t of P.tracks) {
      if (t.nom === 'FX transitions') continue;
      const c = t.clips[0]; if (!c) continue;
      const s = SL.src.get(c.src); if (!s) continue;
      const rate = c.rate || 1;
      mats.push({ t, c, s, role: role(t), rate });
    }
    if (!mats.length) return;
    SL.busy('Remix surprise : ' + vibe.nom + '…');
    try {
      const bpm0 = P.bpm, bar0 = 4 * 60 / bpm0;
      // générateurs (calculés avant de modifier le projet)
      const bpm = Math.round(bpm0 * vibe.rate * 1000) / 1000, bar = 4 * 60 / bpm;
      const sr = SL.E.ctx.sampleRate;
      const [rz, im] = await Promise.all([SL.W.run('generate', { kind: 'riser', sr, bpm, bars: 4 }), SL.W.run('generate', { kind: 'impact', sr, bpm, bars: 1 })]);
      const idR = SL.addSource(SL.mkBuf(rz.chs, sr), 'Montée 4 mes.', { gen: 'riser' }), idI = SL.addSource(SL.mkBuf(im.chs, sr), 'Impact', { gen: 'impact' });
      SL.checkpoint();
      P.bpm = bpm;
      const single = mats.length === 1;
      // structure en mesures
      const S = single ? [['intro', 8], ['build', 4], ['drop', 8], ['break', 4], ['build2', 4], ['drop2', 8]] : [['intro', 8], ['build', 4], ['drop', 8], ['break', 4], ['drop2', 8]];
      let pos = 0; const secs = S.map(([n, b]) => { const o = { n, a: pos * bar, b: (pos + b) * bar, bars: b }; pos += b; return o; });
      const actif = {
        intro: { drums: R() < 0.5, bass: false, harm: true, vocal: R() < 0.5 },
        build: { drums: true, bass: true, harm: true, vocal: R() < 0.6 },
        drop: { drums: true, bass: true, harm: true, vocal: true },
        break: { drums: false, bass: R() < 0.3, harm: true, vocal: true },
        drop2: { drums: true, bass: true, harm: true, vocal: R() < 0.8 }
      };
      const keep = new Set(mats.map(m => m.t.id));
      P.tracks = P.tracks.filter(t => keep.has(t.id));
      for (const m of mats) {
        const t = m.t, c0 = m.c, rate = m.rate * vibe.rate;
        const srcBar = m.s.meta.bpm && single ? 4 * 60 / m.s.meta.bpm : bar0 * m.rate;
        // segment bouclé (4 ou 8 mesures de la source)
        const segBars = single ? 1 : (c0.loop ? Math.max(1, Math.round(c0.len / srcBar)) : Math.max(1, Math.min(8, Math.round(c0.dur * m.rate / srcBar))));
        const off0 = c0.loop ? c0.off : c0.off;
        t.clips = []; t.fx = []; t.auto = { show: false, param: 'vol', target: null, vol: [], cutoff: [], wet: [] };
        t.mute = false; t.solo = false;
        if (single) {
          // un seul morceau : on garde le morceau dans l'ordre, avec un bloc répété pendant la montée
          const off = (m.s.meta.offset || 0);
          const songBar = (m.s.meta.bpm ? 4 * 60 / m.s.meta.bpm : srcBar);
          const r2 = (m.s.meta.bpm ? (bpm / m.s.meta.bpm) : rate);
          const section = (a, b, srcBar0, loopBars) => {
            const c = SL.newClip(m.s.id, a, { off: off + srcBar0 * songBar, dur: b - a, rate: r2 });
            if (loopBars) { c.loop = true; c.len = loopBars * songBar; }
            const maxD = (m.s.buf.duration - c.off) / r2; if (!c.loop && c.dur > maxD) c.dur = Math.max(0.1, maxD);
            t.clips.push(c);
          };
          const mid = Math.max(8, Math.floor((m.s.buf.duration - off) / songBar / 2) - 8);
          section(secs[0].a, secs[0].b, 0);
          section(secs[1].a, secs[1].b, 8, 1);
          section(secs[2].a, secs[2].b, 8);
          section(secs[3].a, secs[3].b, mid, 2);
          section(secs[4].a, secs[4].b, mid + 2, 1);
          section(secs[5].a, secs[5].b, mid);
          t.auto.cutoff = [{ t: secs[0].a, v: 0.42 }, { t: secs[0].b - 0.01, v: 0.6 }, { t: secs[1].a, v: 0.55 }, { t: secs[1].b - 0.05, v: 1 }, { t: secs[3].a, v: 0.5 }, { t: secs[4].b - 0.05, v: 1 }];
          t.auto.show = true; t.auto.param = 'cutoff';
          for (const [ty, p] of (vibe.fx.harm || [])) t.fx.push(SL.FX.newState(ty, p));
        } else {
          for (const sc of secs) {
            const on = (actif[sc.n] || actif.drop)[m.role];
            if (!on) continue;
            const c = SL.newClip(m.s.id, sc.a, { off: off0, dur: sc.b - sc.a, loop: true, len: segBars * srcBar, ph: 0, rate, gain: c0.gain == null ? 1 : c0.gain });
            if (sc.n === 'build' && m.role === 'drums' && R() < 0.7) { c.len = srcBar / (R() < 0.5 ? 2 : 1); }
            t.clips.push(c);
          }
          for (const [ty, p] of (vibe.fx[m.role] || [])) t.fx.push(SL.FX.newState(ty, p));
          const b = secs[1];
          if (m.role === 'harm' || m.role === 'drums') { t.auto.cutoff = [{ t: b.a, v: 0.38 }, { t: b.b - 0.02, v: 1 }]; }
          if (m.role === 'bass' && R() < 0.5) { t.auto.vol = [{ t: b.a, v: 0.2 }, { t: b.b - 0.02, v: 0.95 }]; }
        }
      }
      // riser avant le drop, impact sur le drop
      const fxT = SL.newTrack('FX transitions', 9); fxT.vol = 0.7;
      const drops = secs.filter(s => s.n.startsWith('drop'));
      for (const d of drops) {
        const rs = SL.src.get(idR).buf.duration;
        fxT.clips.push(SL.newClip(idR, Math.max(0, d.a - rs)));
        fxT.clips.push(SL.newClip(idI, d.a));
      }
      fxT.fx.push(SL.FX.newState('reverb', { taille: 3, mix: 0.25 }));
      P.tracks.push(fxT);
      P.master.fx = [];
      if (vibe.master) { const pr = SL.FX.PRESETS.find(p => p.nom === vibe.master); if (pr) for (const x of pr.chain) P.master.fx.push(SL.FX.newState(x.type, x.p)); }
      P.loop.on = false;
      P.nom = (P.nom.replace(/ \(remix .*\)$/, '')) + ' (remix ' + vibe.nom.toLowerCase() + ')';
      SL.changed(true); SL.emit('bpm'); SL.emit('projet-nom');
      SL.E.cursor = 0;
      SL.go('studio'); SL.Studio.fit();
      SL.toast('🎲 Remix surprise : ambiance « ' + vibe.nom + ' » — ' + (+bpm.toFixed(1)) + ' BPM', 'ok', 3500);
      SL.lastVibe = vibe.nom; SL.nSurprise = (SL.nSurprise || 0) + 1;
      return vibe.nom;
    } finally { SL.busy(false); }
  };

  O.show = function (vue, ctx) {
    const p = { vitesse: vp, analyse: ap, karaoke: kp, glitch: gp }[vue];
    if (p) p.set(ctx || (SL.Studio.sel.size === 1 ? { clip: [...SL.Studio.sel][0] } : null));
    if (vue === 'vitesse') updV();
    if (vue === 'analyse') showAnalyse();
  };
  O.pickers = () => ({ vitesse: vp, analyse: ap, karaoke: kp, glitch: gp });
})();
