/* Sillon — mode Mashup : deux morceaux calés au même tempo (et à la même tonalité), superposés ou enchaînés */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h;
  const M = SL.Mashup = { o: { tempo: 'A', custom: 120, key: true, struct: 'super', fade: 8, bars: 32, nudge: 0, partA: 'instru', partB: 'voix' } };
  let selA, selB, infoA, infoB, compat, root;
  const PARTS = [['complet', 'Complet'], ['instru', 'Instrumental (sans voix)'], ['voix', 'Voix seule (approx.)'], ['perc', 'Percussions'], ['harmo', 'Sans percussions'], ['basse', 'Basses']];

  M.init = function () {
    root = SL.$('#v-mashup');
    const o = M.o;
    selA = h('select', { 'aria-label': 'Morceau A' }); selB = h('select', { 'aria-label': 'Morceau B' });
    infoA = h('div', { class: 'mu-info' }); infoB = h('div', { class: 'mu-info' });
    compat = h('div', { class: 'compat' });
    const fill = () => {
      const mixes = Array.from(SL.src.values()).filter(s => s.meta.mix || s.meta.origine === 'import');
      for (const s of [selA, selB]) { const v = s.value; s.textContent = ''; for (const x of SL.src.values()) s.appendChild(h('option', { value: x.id }, x.nom)); if (v && SL.src.get(v) && (M.touched || !mixes.length)) s.value = v; else if (mixes.length) s.value = mixes[s === selA ? 0 : Math.min(1, mixes.length - 1)].id; }
      if (selA.value === selB.value && selB.options.length > 1) selB.selectedIndex = selA.selectedIndex === 0 ? 1 : 0;
      upd();
    };
    selA.addEventListener('change', () => { M.touched = true; upd(true); }); selB.addEventListener('change', () => { M.touched = true; upd(true); });
    SL.on('sources', fill);
    const deck = (lab, sel, info, part, key) => h('div', { class: 'panel mu-deck' },
      h('div', { class: 'panel-h' }, h('span', { class: 'mu-l' }, lab), h('h3', null, 'Morceau ' + lab)),
      h('label', { class: 'sel grand' }, h('span', null, 'Son'), sel), info,
      h('label', { class: 'sel' }, h('span', null, 'Partie'), SL.select(PARTS, part, v => { o[key] = v; })),
      h('button', { class: 'mini', onclick: () => { const s = SL.src.get(sel.value); if (s) SL.E.previewing('mu' + s.id) ? SL.E.previewStop() : SL.E.preview(s.buf, 'mu' + s.id); } }, '▶ Écouter'));
    const custom = h('input', { type: 'number', class: 'champ court', min: 50, max: 220, step: 0.1, value: o.custom, 'aria-label': 'Tempo personnalisé' });
    custom.addEventListener('change', () => { o.custom = +custom.value || 120; o.tempo = 'custom'; tempoSeg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === 'custom')); upd(); });
    const tempoSeg = h('div', { class: 'seg' }, [['A', 'Tempo de A'], ['B', 'Tempo de B'], ['moy', 'Moyenne'], ['custom', 'Perso']].map(([v, t]) => h('button', { 'data-v': v, class: o.tempo === v ? 'on' : '', onclick: e => { o.tempo = v; tempoSeg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); upd(); } }, t)));
    root.append(
      h('div', { class: 'vue-h' }, h('h2', null, 'Mashup'), h('p', null, 'Choisis deux morceaux : Sillon détecte leur tempo et leur tonalité, les étire au même BPM sans changer leur hauteur, les transpose si besoin et les cale sur le premier temps.')),
      h('div', { class: 'mu-grid' }, deck('A', selA, infoA, o.partA, 'partA'), h('div', { class: 'mu-x' }, '×'), deck('B', selB, infoB, o.partB, 'partB')),
      compat,
      h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Réglages')),
        h('div', { class: 'mu-opts' },
          h('div', { class: 'opt' }, h('span', null, 'Tempo final'), tempoSeg, custom),
          h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: o.key, onchange: e => { o.key = e.target.checked; upd(); } }), h('span', null, 'Transposer B dans la tonalité de A')),
          h('label', { class: 'sel' }, h('span', null, 'Structure'), SL.select([['super', 'Superposition (A + B ensemble)'], ['trans', 'Transition DJ (A puis B)'], ['alt', 'Alternance toutes les 8 mesures']], o.struct, v => { o.struct = v; })),
          h('label', { class: 'sel' }, h('span', null, 'Longueur'), SL.select([['16', '16 mesures'], ['32', '32 mesures'], ['64', '64 mesures'], ['0', 'Tout']], String(o.bars), v => { o.bars = +v; })),
          h('label', { class: 'sel' }, h('span', null, 'Fondu (transition)'), SL.select([['4', '4 mesures'], ['8', '8 mesures'], ['16', '16 mesures']], String(o.fade), v => { o.fade = +v; })),
          SL.slider({ nom: 'Décalage fin de B', min: -250, max: 250, pas: 1, val: o.nudge, def: 0, fmt: v => (v > 0 ? '+' : '') + v + ' ms', onInput: v => { o.nudge = v; } })),
        h('div', { class: 'rangee' },
          h('button', { class: 'btn plein grand', onclick: () => M.create(true) }, '⚗ Créer le mashup'),
          h('button', { class: 'btn', onclick: () => M.create(false) }, 'Ajouter au projet actuel'),
          h('button', { class: 'btn', onclick: async () => { await SL.loadDemo('AB', true); const m = Array.from(SL.src.values()).filter(s => s.meta.mix); if (m.length >= 2) M.select(m[0].id, m[1].id); } }, 'Charger les 2 démos'))));
    fill();
  };
  M.show = function () { upd(true); };
  const rel = k => k.mode === 'min' ? (k.tonic + 3) % 12 : k.tonic;
  function keyShift(A, B) { let d = rel(A) - rel(B); d = ((d % 12) + 12) % 12; if (d > 6) d -= 12; return d; }
  function camelotDist(a, b) { if (!a || !b) return 9; const na = parseInt(a), nb = parseInt(b); let d = Math.abs(na - nb); d = Math.min(d, 12 - d); return d + (a.slice(-1) !== b.slice(-1) ? (d === 0 ? 0.5 : 1) : 0); }
  function target(A, B) {
    const o = M.o;
    if (o.tempo === 'B') return B.meta.bpm;
    if (o.tempo === 'moy') return Math.round((A.meta.bpm + B.meta.bpm) / 2 * 10) / 10;
    if (o.tempo === 'custom') return o.custom;
    return A.meta.bpm;
  }
  async function upd(analyse) {
    const A = SL.src.get(selA.value), B = SL.src.get(selB.value);
    const show = (s, el) => { el.textContent = ''; if (!s) return; el.append(h('span', null, h('b', null, s.meta.bpm ? s.meta.bpm.toFixed(1) : '…'), ' BPM'), h('span', null, h('b', null, s.meta.key ? SL.keyShort(s.meta.key) : '…'), s.meta.camelot ? ' · ' + s.meta.camelot : ''), h('span', null, SL.fmtTime(s.buf.duration, 0))); };
    show(A, infoA); show(B, infoB);
    compat.textContent = '';
    if (!A || !B) { compat.append(h('span', null, 'Importe ou charge au moins deux sons (bouton « Charger les 2 démos »).')); return; }
    if (analyse && (!A.meta.bpm || !A.meta.key || !B.meta.bpm || !B.meta.key)) {
      compat.append(h('span', null, 'Analyse en cours…'));
      try { await SL.Outils.ensureAnalysis(A, true); await SL.Outils.ensureAnalysis(B, true); } catch (e) { }
      return upd(false);
    }
    if (!A.meta.bpm || !B.meta.bpm) return;
    const T = target(A, B), d = A.meta.key && B.meta.key ? keyShift(A.meta.key, B.meta.key) : 0;
    const cd = camelotDist(A.meta.camelot, B.meta.camelot);
    const stars = M.o.key ? 3 : cd <= 1 ? 3 : cd <= 2 ? 2 : 1;
    compat.append(
      h('span', null, 'Tempo final ', h('b', null, T.toFixed(1) + ' BPM'), ' — A ×' + (T / A.meta.bpm).toFixed(3) + ', B ×' + (T / B.meta.bpm).toFixed(3)),
      h('span', null, 'Harmonie ', h('b', { class: 'etoiles' }, '★'.repeat(stars) + '☆'.repeat(3 - stars)), M.o.key && d ? ' — B transposé de ' + (d > 0 ? '+' : '') + d + ' demi-tons' : cd <= 1 ? ' — tonalités compatibles' : ' — active la transposition pour un meilleur accord'));
  }
  async function prep(s, part, tempo, semis) {
    let chs = SL.srcChans(s), sr = s.buf.sampleRate;
    if (part !== 'complet') {
      try { const r = await SL.work('Séparation de « ' + s.nom + ' » (' + part + ')…', 'separate', { chs, sr, mode: part, force: 0.85 }); chs = r.chs; }
      catch (e) { SL.toast('« ' + s.nom + ' » est en mono : utilisé complet', 'warn'); chs = SL.srcChans(s); }
    }
    if (Math.abs(tempo - 1) > 1e-3 || Math.abs(semis) > 1e-3) {
      const r = await SL.work('Étirement de « ' + s.nom + ' » ×' + tempo.toFixed(3) + (semis ? ', ' + (semis > 0 ? '+' : '') + semis + ' dt' : '') + '…', 'timePitch', { chs, sr, tempo, semis, linked: false });
      chs = r.chs;
    }
    return SL.mkBuf(chs, sr);
  }
  M.create = async function (nouveau) {
    const A = SL.src.get(selA.value), B = SL.src.get(selB.value), o = M.o;
    if (!A || !B) return SL.toast('Choisis deux sons', 'warn');
    if (A === B) return SL.toast('Choisis deux sons différents', 'warn');
    await SL.Outils.ensureAnalysis(A); await SL.Outils.ensureAnalysis(B);
    const T = target(A, B), semis = o.key && A.meta.key && B.meta.key ? keyShift(A.meta.key, B.meta.key) : 0;
    const tA = T / A.meta.bpm, tB = T / B.meta.bpm;
    const bufA = await prep(A, o.partA, tA, 0), bufB = await prep(B, o.partB, tB, semis);
    const lab = p => p === 'complet' ? '' : ' — ' + PARTS.find(x => x[0] === p)[1].replace(/ \(.*\)/, '').toLowerCase();
    const idA = SL.addSource(bufA, A.nom + lab(o.partA) + ' @' + Math.round(T), { bpm: T, offset: (A.meta.offset || 0) / tA, key: A.meta.key });
    const kB = B.meta.key ? { tonic: ((B.meta.key.tonic + semis) % 12 + 12) % 12, mode: B.meta.key.mode } : null;
    const idB = SL.addSource(bufB, B.nom + lab(o.partB) + ' @' + Math.round(T), { bpm: T, offset: (B.meta.offset || 0) / tB, key: kB });
    const oA = (A.meta.offset || 0) / tA, oB = Math.max(0, (B.meta.offset || 0) / tB + o.nudge / 1000);
    const bar = 4 * 60 / T;
    const lenA = bufA.duration - oA, lenB = bufB.duration - oB;
    const maxBars = o.bars || 9999;
    if (nouveau) { const P = SL.newProject(); P.nom = 'Mashup ' + A.nom.slice(0, 16) + ' × ' + B.nom.slice(0, 16); SL.setProject(P); }
    SL.checkpoint();
    const P = SL.P; P.bpm = T;
    const tA_ = SL.newTrack('A · ' + A.nom.slice(0, 20), 0), tB_ = SL.newTrack('B · ' + B.nom.slice(0, 20), 1);
    const loopIfShort = (id, off, len, start, dur) => {
      const c = SL.newClip(id, start, { off, dur });
      if (len < dur - 0.01) { c.loop = true; c.len = Math.max(bar, Math.floor(len / bar) * bar); }
      return c;
    };
    if (o.struct === 'trans') {
      const barsA = Math.min(Math.floor(lenA / bar), maxBars), barsB = Math.min(Math.floor(lenB / bar), maxBars);
      const fade = Math.min(o.fade, Math.max(1, barsA - 1), Math.max(1, barsB));
      const startB = (barsA - fade) * bar;
      tA_.clips.push(SL.newClip(idA, 0, { off: oA, dur: barsA * bar }));
      tB_.clips.push(SL.newClip(idB, startB, { off: oB, dur: barsB * bar }));
      tA_.auto.vol = [{ t: startB, v: 1 }, { t: barsA * bar, v: 0 }];
      tB_.auto.vol = [{ t: startB, v: 0 }, { t: startB + fade * bar * 0.6, v: 0.85 }, { t: barsA * bar, v: 1 }];
      tB_.auto.cutoff = [{ t: startB, v: 0.45 }, { t: barsA * bar, v: 1 }];
      tA_.auto.show = true; tB_.auto.show = true; tB_.auto.param = 'cutoff';
    } else {
      const bars = o.bars ? o.bars : Math.max(Math.floor(lenA / bar), Math.floor(lenB / bar));
      const dur = Math.max(1, bars) * bar;
      tA_.clips.push(loopIfShort(idA, oA, lenA, 0, dur));
      tB_.clips.push(loopIfShort(idB, oB, lenB, 0, dur));
      if (o.struct === 'alt') {
        const pts = (inv) => { const p = []; for (let k = 0; k * 8 * bar < dur; k++) { const on = (k % 2 === 0) !== inv; const v = on ? 1 : 0.25; p.push({ t: k * 8 * bar + 0.01, v }, { t: (k + 1) * 8 * bar - 0.05, v }); } return p; };
        tA_.auto.vol = pts(false); tB_.auto.vol = pts(true); tA_.auto.show = tB_.auto.show = true;
      }
      if (o.partB === 'voix') tB_.fx.push(SL.FX.newState('reverb', { taille: 1.8, mix: 0.18 }));
    }
    tB_.vol = o.partB === 'voix' ? 0.95 : 0.75;
    P.tracks.push(tA_, tB_);
    P.loop.on = false;
    SL.changed(true); SL.emit('bpm'); SL.emit('projet-nom');
    SL.E.cursor = 0;
    SL.go('studio'); SL.Studio.fit();
    M.nCreate = (M.nCreate || 0) + 1;
    SL.toast('Mashup prêt : ' + T.toFixed(1) + ' BPM' + (semis ? ', B transposé de ' + (semis > 0 ? '+' : '') + semis : '') + ' — appuie sur Espace', 'ok', 4000);
  };
  M.select = (a, b) => { M.touched = true; if (a) selA.value = a; if (b) selB.value = b; upd(true); };
})();
