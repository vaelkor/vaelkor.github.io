/* Sillon — outils « pro » : mesure master (crête, RMS, LUFS, crête vraie, LRA), palette de commandes (Ctrl+K),
   aide des raccourcis générée, contrôleur MIDI (pads, transport, MIDI Learn) */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h, E = SL.E;
  const PRO = SL.Pro = {};
  const fr = (v, d) => v.toFixed(d == null ? 1 : d).replace('.', ',').replace('-', '−');
  const dbs = v => 20 * Math.log10(Math.max(1e-9, v));

  /* =====================================================================
     1. Mesure du master
     ===================================================================== */
  const M = PRO.meter = { last: null, hold: [-120, -120], holdT: [0, 0], hist: [], target: -14, open: false };
  try { const t = localStorage.getItem('sillon-cible'); if (t) M.target = +t; } catch (e) { }
  const RANGE = 60; // échelle des barres : -60 dBFS → 0 dBFS
  const frac = db => Math.max(0, Math.min(1, (db + RANGE) / RANGE));
  let ui = null;

  function buildMeter() {
    const btn = SL.$('#meterBtn'); if (!btn) return;
    const ch = () => h('span', { class: 'm-ch' }, h('i', { class: 'm-pk' }), h('i', { class: 'm-rms' }), h('i', { class: 'm-hold' }));
    const bars = h('span', { class: 'm-bars', 'aria-hidden': 'true' }, ch(), ch());
    const num = h('span', { class: 'm-num' }, h('b', { id: 'mLufs' }, '—'), h('small', null, 'LUFS'));
    btn.append(bars, num);
    ui = { btn, chs: SL.$$('.m-ch', bars), lufs: SL.$('#mLufs', btn) };
    btn.addEventListener('click', () => PRO.toggleMeter());
    SL.on('meter', onMeter);
  }
  function onMeter(d) {
    M.last = d;
    if (!ui) return;
    const now = performance.now();
    for (let c = 0; c < 2; c++) {
      const el = ui.chs[c], pk = dbs(d.pk[c]), rms = dbs(d.rms[c]);
      if (pk > M.hold[c] || now - M.holdT[c] > 1500) { M.hold[c] = pk; M.holdT[c] = now; }
      el.children[0].style.transform = 'scaleY(' + frac(pk).toFixed(3) + ')';
      el.children[1].style.transform = 'scaleY(' + frac(rms).toFixed(3) + ')';
      el.children[2].style.transform = 'translateY(' + ((1 - frac(M.hold[c])) * 100).toFixed(1) + '%)';
      el.classList.toggle('clip', d.pk[c] >= 0.999);
    }
    const s = isFinite(d.S) && d.S > -70 ? fr(d.S) : '—';
    if (ui.lufs.textContent !== s) ui.lufs.textContent = s;
    ui.btn.classList.toggle('chaud', isFinite(d.S) && d.S > M.target + 1);
    // historique court terme pour le graphe (10 valeurs / s)
    if (!M.histT || now - M.histT > 100) { M.histT = now; M.hist.push([d.M, d.S]); if (M.hist.length > 600) M.hist.shift(); }
    if (M.open) renderPop(d);
  }

  let pop = null, popEls = null;
  PRO.toggleMeter = function (force) {
    const open = force != null ? force : !M.open;
    if (!open) { if (pop) pop.remove(); pop = null; M.open = false; if (ui) ui.btn.setAttribute('aria-expanded', 'false'); return; }
    if (!E.meter) {
      SL.modal({ titre: 'Mesures du master', corps: h('p', null, 'La mesure en direct demande AudioWorklet, que ce navigateur ne propose pas. L\'analyse hors ligne du mix reste disponible.'), boutons: [{ t: 'Analyser le mix', fn: () => { setTimeout(() => SL.Projet.analyse(), 50); } }, { t: 'Fermer', cls: 'plein' }] });
      return;
    }
    M.open = true; if (ui) ui.btn.setAttribute('aria-expanded', 'true');
    const v = () => h('b', { class: 'mv' }, '—');
    popEls = { M: v(), S: v(), I: v(), lra: v(), tp: v(), pk: v(), rms: v(), gr: v(), ecart: h('small', { class: 'ecart' }), cv: h('canvas', { class: 'm-graphe', 'aria-label': 'Historique de la sonie (60 s)' }) };
    const ligne = (t, el, extra, large) => h('div', { class: 'm-l' + (large ? ' large' : '') }, h('span', null, t), el, extra || null);
    const cible = SL.select([['-9', '−9 (club)'], ['-14', '−14 (streaming)'], ['-16', '−16 (Apple, podcast)'], ['-23', '−23 (TV, EBU)']], String(M.target), v => { M.target = +v; try { localStorage.setItem('sillon-cible', v); } catch (e) { } }, { 'aria-label': 'Sonie visée' });
    const P = SL.P;
    const lim = h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: P.master.limit !== false, onchange: e => SL.mut('lim', () => { SL.P.master.limit = e.target.checked; }) }), h('span', null, 'Limiteur master'));
    const ceil = SL.select([['-0.3', '−0,3 dBTP'], ['-1', '−1 dBTP'], ['-2', '−2 dBTP']], String(P.master.ceil != null ? P.master.ceil : -1), v => SL.mut('plafond', () => { SL.P.master.ceil = +v; }), { 'aria-label': 'Plafond du limiteur' });
    pop = h('div', { class: 'meter-pop', role: 'dialog', 'aria-label': 'Mesures du master' },
      h('div', { class: 'mp-h' }, h('b', null, 'Sonie du master'), h('small', null, 'EBU R128'), h('span', { class: 'sp' }),
        h('button', { class: 'mini', title: 'Remettre à zéro la sonie intégrée et les crêtes max', onclick: () => { E.meter.port.postMessage({ reset: true }); M.hist.length = 0; } }, '⟲ Zéro'),
        h('button', { class: 'ib', 'aria-label': 'Fermer', onclick: () => PRO.toggleMeter(false) }, '✕')),
      popEls.cv,
      h('div', { class: 'm-grid' },
        ligne('Momentanée', popEls.M), ligne('Court terme', popEls.S),
        ligne('Intégrée', popEls.I, popEls.ecart), ligne('Plage (LRA)', popEls.lra),
        ligne('Crête vraie max', popEls.tp), ligne('Réduction limiteur', popEls.gr),
        ligne('Crête G / D', popEls.pk, null, true), ligne('RMS G / D', popEls.rms, null, true)),
      h('div', { class: 'rangee' }, h('label', { class: 'sel' }, h('span', null, 'Cible'), cible), lim, h('label', { class: 'sel' }, h('span', null, 'Plafond'), ceil)),
      h('div', { class: 'rangee' },
        h('button', { class: 'btn', onclick: () => { PRO.toggleMeter(false); SL.Projet.analyse(); } }, '📈 Analyser le mix entier'),
        h('button', { class: 'btn', onclick: () => { PRO.toggleMeter(false); SL.Projet.exportDialog(); } }, 'Exporter normalisé…')),
      h('p', { class: 'petit' }, 'Mesure en direct de tout ce qui sort de Sillon. La sonie intégrée repart de zéro quand tu lances la lecture depuis le début.'));
    document.body.appendChild(pop);
    pop.addEventListener('keydown', e => { if (e.key === 'Escape') { e.stopPropagation(); PRO.toggleMeter(false); ui && ui.btn.focus(); } });
    if (M.last) renderPop(M.last);
  };
  // fermer en cliquant ailleurs
  document.addEventListener('pointerdown', e => { if (pop && !pop.contains(e.target) && !(ui && ui.btn.contains(e.target)) && !e.target.closest('.modal,.ctx-menu')) PRO.toggleMeter(false); }, true);

  function renderPop(d) {
    if (!popEls) return;
    const L = v => isFinite(v) && v > -70 ? fr(v) + ' LUFS' : '—';
    popEls.M.textContent = L(d.M); popEls.S.textContent = L(d.S); popEls.I.textContent = L(d.I);
    popEls.lra.textContent = isFinite(d.I) ? fr(d.lra) + ' LU' : '—';
    popEls.tp.textContent = d.tpMax > 0 ? fr(dbs(d.tpMax)) + ' dBTP' : '—';
    popEls.tp.classList.toggle('rouge', dbs(d.tpMax) > -1);
    const lv = v => { const x = dbs(v); return x < -90 ? '−∞' : fr(x); };
    popEls.pk.textContent = lv(d.pk[0]) + ' / ' + lv(d.pk[1]) + ' dBFS';
    popEls.rms.textContent = lv(d.rms[0]) + ' / ' + lv(d.rms[1]) + ' dBFS';
    const gr = SL.E.G && SL.E.G.limW && SL.P.master.limit !== false ? (E.gr || 0) : null;
    popEls.gr.textContent = gr == null ? 'inactif' : gr < 0.05 ? '0 dB' : '−' + fr(gr) + ' dB';
    const ec = isFinite(d.I) ? d.I - M.target : null;
    popEls.ecart.textContent = ec == null ? '' : (Math.abs(ec) < 0.5 ? 'sur la cible' : (ec > 0 ? '+' : '−') + fr(Math.abs(ec)) + ' LU vs cible');
    popEls.ecart.className = 'ecart' + (ec != null && Math.abs(ec) >= 0.5 ? (ec > 0 ? ' haut' : ' bas') : ' ok');
    drawGraph();
  }
  function drawGraph() {
    const cv = popEls.cv, W = (pop && pop.clientWidth - 26) || 300, H = 70;
    const g = SL.canvasFit(cv, W, H);
    g.clearRect(0, 0, W, H);
    const y = l => H - (Math.max(-50, Math.min(0, l)) + 50) / 50 * H;
    g.fillStyle = 'rgba(94,234,212,.08)'; g.fillRect(0, y(M.target + 1), W, y(M.target - 1) - y(M.target + 1));
    g.strokeStyle = 'rgba(94,234,212,.6)'; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(0, y(M.target) + 0.5); g.lineTo(W, y(M.target) + 0.5); g.stroke(); g.setLineDash([]);
    const n = M.hist.length, dx = W / 600;
    for (const [k, col, lw] of [[0, 'rgba(167,139,250,.55)', 1], [1, '#f472b6', 2]]) {
      g.strokeStyle = col; g.lineWidth = lw; g.beginPath(); let on = false;
      for (let i = 0; i < n; i++) { const v = M.hist[i][k]; const x = W - (n - i) * dx; if (!isFinite(v) || v < -70) { on = false; continue; } on ? g.lineTo(x, y(v)) : g.moveTo(x, y(v)); on = true; }
      g.stroke();
    }
    g.fillStyle = 'rgba(236,230,255,.45)'; g.font = '10px ui-monospace,Consolas,monospace'; g.textBaseline = 'top';
    g.fillText('cible ' + M.target, 4, Math.max(0, y(M.target) - 12)); g.fillText('M', W - 26, 2); g.fillStyle = '#f472b6'; g.fillText('S', W - 12, 2);
  }

  /* =====================================================================
     2. Commandes : palette (Ctrl+K) et aide (?)
     ===================================================================== */
  const go = v => () => SL.go(v);
  const studio = fn => () => { if (SL.vue !== 'studio') SL.go('studio'); fn(); };
  PRO.commands = function () {
    const S = SL.Studio, PJ = SL.Projet;
    return [
      { cat: 'Transport', t: 'Lecture / pause', k: 'Espace', fn: () => { E.resume(); E.toggle(); } },
      { cat: 'Transport', t: 'Stop (revient au point de départ)', fn: () => E.stop() },
      { cat: 'Transport', t: 'Retour au début', k: 'Origine', fn: () => E.seek(SL.P.loop.on ? SL.P.loop.a : 0) },
      { cat: 'Transport', t: 'Aller à la fin', k: 'Fin', fn: () => E.seek(SL.projEnd()) },
      { cat: 'Transport', t: 'Boucle on / off', k: 'L', fn: () => SL.toggleLoop() },
      { cat: 'Transport', t: 'Métronome on / off', k: 'M', fn: () => { SL.P.metro = !SL.P.metro; SL.toast(SL.P.metro ? 'Métronome activé' : 'Métronome coupé'); } },
      { cat: 'Transport', t: 'Tête de lecture : pas suivant / précédent', k: '← →', fn: studio(() => S.movePlayhead(1)) },
      { cat: 'Transport', t: 'Tête de lecture : mesure suivante / précédente', k: 'Ctrl+← →', fn: studio(() => S.movePlayhead(1, true)) },
      { cat: 'Édition', t: 'Annuler', k: 'Ctrl+Z', fn: () => SL.undo() },
      { cat: 'Édition', t: 'Rétablir', k: 'Ctrl+Y', fn: () => SL.redo() },
      { cat: 'Édition', t: 'Couper les clips à la tête de lecture', k: 'S', fn: studio(() => S.splitAtPlayhead()) },
      { cat: 'Édition', t: 'Dupliquer la sélection', k: 'Ctrl+D', fn: studio(() => S.duplicate()) },
      { cat: 'Édition', t: 'Copier', k: 'Ctrl+C', fn: studio(() => S.copy()) },
      { cat: 'Édition', t: 'Couper (copier + supprimer)', k: 'Ctrl+X', fn: studio(() => S.cut()) },
      { cat: 'Édition', t: 'Coller à la tête de lecture', k: 'Ctrl+V', fn: studio(() => S.paste()) },
      { cat: 'Édition', t: 'Tout sélectionner', k: 'Ctrl+A', fn: studio(() => S.selectAll()) },
      { cat: 'Édition', t: 'Supprimer la sélection', k: 'Suppr', fn: studio(() => S.deleteSel()) },
      { cat: 'Édition', t: 'Décaler les clips sélectionnés d\'un pas', k: '← →', fn: studio(() => S.nudge(1)) },
      { cat: 'Édition', t: 'Menu de la sélection', k: 'Maj+F10', fn: studio(() => S.menuSel()) },
      { cat: 'Studio', t: 'Nouvelle piste', k: 'T', fn: studio(() => S.addTrack()) },
      { cat: 'Studio', t: 'Outil ciseaux / pointeur', k: 'C / V', fn: studio(() => S.setTool(S.view.tool === 'ciseaux' ? 'pointeur' : 'ciseaux')) },
      { cat: 'Studio', t: 'Changer la grille (mesure, temps, 1/8…)', k: 'G', fn: studio(() => S.cycleGrid(1)) },
      { cat: 'Studio', t: 'Magnétisme on / off', k: 'N', fn: studio(() => S.toggleMagnet()) },
      { cat: 'Studio', t: 'Zoomer / dézoomer', k: '+ / −', fn: studio(() => S.zoom(1.4)) },
      { cat: 'Studio', t: 'Tout voir (ajuster le zoom)', k: 'F', fn: studio(() => S.fit()) },
      { cat: 'Studio', t: 'Importer des fichiers audio', k: 'Ctrl+O', fn: () => SL.$('#fichier').click() },
      { cat: 'Studio', t: 'Charger la démo Néon Nocturne', fn: () => SL.loadDemo('A') },
      { cat: 'Studio', t: 'Charger la démo Brume Lo-fi', fn: () => SL.loadDemo('B') },
      { cat: 'Studio', t: 'Remix surprise', fn: () => SL.Outils.surprise() },
      { cat: 'Projet', t: 'Sauvegarder dans le navigateur', k: 'Ctrl+S', fn: () => PJ.save() },
      { cat: 'Projet', t: 'Télécharger le fichier .sillon', k: 'Ctrl+Maj+S', fn: () => PJ.download() },
      { cat: 'Projet', t: 'Récupérer la dernière session automatique', fn: () => PJ.restoreAuto().then(ok => ok && SL.go('studio')) },
      { cat: 'Export', t: 'Exporter… (format, LUFS, crête vraie)', k: 'Ctrl+E', fn: () => PJ.exportDialog() },
      { cat: 'Export', t: 'Exporter le mix en WAV', fn: () => PJ.exportWav() },
      { cat: 'Export', t: 'Exporter les stems (ZIP)', fn: () => PJ.stemsZip() },
      { cat: 'Export', t: 'Analyser la sonie du mix (LUFS, LRA, crête vraie)', fn: () => PJ.analyse() },
      { cat: 'Mesure', t: 'Ouvrir les mesures du master', k: 'I', fn: () => PRO.toggleMeter(true) },
      { cat: 'Mesure', t: 'Remettre à zéro la sonie intégrée', fn: () => { if (E.meter) E.meter.port.postMessage({ reset: true }); M.hist.length = 0; SL.toast('Mesure remise à zéro'); } },
      { cat: 'Mesure', t: 'Limiteur master on / off', fn: () => SL.mut('lim', () => { SL.P.master.limit = SL.P.master.limit === false; SL.toast(SL.P.master.limit ? 'Limiteur master activé' : 'Limiteur master coupé'); }) },
      { cat: 'MIDI', t: 'Contrôleur MIDI (connexion, MIDI Learn)', fn: () => PRO.midiPanel() },
      { cat: 'MIDI', t: 'MIDI Learn : associer une commande', fn: () => PRO.midiLearn(true) },
      { cat: 'Aller à', t: 'Studio', k: 'Alt+1', fn: go('studio') }, { cat: 'Aller à', t: 'Effets', k: 'Alt+2', fn: go('effets') },
      { cat: 'Aller à', t: 'Vitesse et tonalité', k: 'Alt+3', fn: go('vitesse') }, { cat: 'Aller à', t: 'Analyse BPM / tonalité', k: 'Alt+4', fn: go('analyse') },
      { cat: 'Aller à', t: 'Mashup', k: 'Alt+5', fn: go('mashup') }, { cat: 'Aller à', t: 'Platines DJ', k: 'Alt+6', fn: go('dj') },
      { cat: 'Aller à', t: 'Transition DJ', k: 'Alt+7', fn: go('transition') }, { cat: 'Aller à', t: 'Live coding', k: 'Alt+8', fn: go('live') },
      { cat: 'Aller à', t: 'Pads', k: 'Alt+9', fn: go('decoupe') }, { cat: 'Aller à', t: 'Karaoké', fn: go('karaoke') },
      { cat: 'Aller à', t: 'Glitch', fn: go('glitch') }, { cat: 'Aller à', t: 'Visualiseur', fn: go('visuel') },
      { cat: 'Aller à', t: 'Projet', k: 'Alt+0', fn: go('projet') }, { cat: 'Aller à', t: 'Tutos', fn: go('tutos') },
      { cat: 'Aide', t: 'Raccourcis clavier', k: '?', fn: () => PRO.aide() },
      { cat: 'Aide', t: 'Palette de commandes', k: 'Ctrl+K', fn: () => PRO.palette() }
    ];
  };
  PRO.VUES = ['studio', 'effets', 'vitesse', 'analyse', 'mashup', 'dj', 'transition', 'live', 'decoupe', 'projet'];
  const norm = s => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

  PRO.palette = function () {
    if (SL.$('.palette')) return;
    const cmds = PRO.commands();
    const avant = document.activeElement;
    const inp = h('input', { type: 'text', class: 'pal-in', placeholder: 'Que veux-tu faire ? (ex. : exporter, boucle, MIDI…)', 'aria-label': 'Rechercher une commande', role: 'combobox', 'aria-expanded': 'true', 'aria-controls': 'palL', autocomplete: 'off', spellcheck: 'false' });
    const list = h('div', { class: 'pal-l', id: 'palL', role: 'listbox' });
    const box = h('div', { class: 'palette', role: 'dialog', 'aria-modal': 'true', 'aria-label': 'Palette de commandes' }, h('div', { class: 'pal-box' }, inp, list, h('div', { class: 'pal-pied' }, h('span', null, h('kbd', null, '↑'), h('kbd', null, '↓'), ' choisir'), h('span', null, h('kbd', null, 'Entrée'), ' lancer'), h('span', null, h('kbd', null, 'Échap'), ' fermer'))));
    let res = [], i = 0;
    const fermer = () => { box.remove(); if (avant && avant.focus && document.contains(avant)) try { avant.focus({ preventScroll: true }); } catch (e) { } };
    const lancer = c => { fermer(); PRO.nPal = (PRO.nPal || 0) + 1; setTimeout(() => { try { c.fn(); } catch (e) { console.error(e); SL.toast('Commande impossible : ' + e.message, 'warn'); } }, 30); };
    const maj = () => {
      const q = norm(inp.value.trim()), mots = q.split(/\s+/).filter(Boolean);
      res = cmds.map(c => { const t = norm(c.t + ' ' + c.cat); if (!mots.every(m => t.includes(m))) return null; const n = norm(c.t); return { c, s: (n.startsWith(q) ? 0 : n.includes(q) ? 1 : 2) }; }).filter(Boolean).sort((a, b) => a.s - b.s).map(x => x.c);
      i = Math.min(i, Math.max(0, res.length - 1));
      list.textContent = '';
      if (!res.length) list.appendChild(h('p', { class: 'vide-petit' }, 'Aucune commande ne correspond.'));
      res.forEach((c, k) => {
        const it = h('div', { class: 'pal-it' + (k === i ? ' on' : ''), role: 'option', id: 'pal' + k, 'aria-selected': k === i ? 'true' : 'false', onclick: () => lancer(c) },
          h('small', null, c.cat), h('span', null, c.t), c.k ? h('kbd', null, c.k) : null);
        it.addEventListener('pointermove', () => { if (i !== k) { i = k; maj2(); } });
        list.appendChild(it);
      });
      inp.setAttribute('aria-activedescendant', res.length ? 'pal' + i : '');
    };
    const maj2 = () => { SL.$$('.pal-it', list).forEach((x, k) => { x.classList.toggle('on', k === i); x.setAttribute('aria-selected', k === i ? 'true' : 'false'); }); inp.setAttribute('aria-activedescendant', 'pal' + i); const on = list.children[i]; if (on && on.scrollIntoView) on.scrollIntoView({ block: 'nearest' }); };
    inp.addEventListener('input', () => { i = 0; maj(); });
    inp.addEventListener('keydown', e => {
      if (e.key === 'ArrowDown') { e.preventDefault(); if (res.length) { i = (i + 1) % res.length; maj2(); } }
      else if (e.key === 'ArrowUp') { e.preventDefault(); if (res.length) { i = (i - 1 + res.length) % res.length; maj2(); } }
      else if (e.key === 'Enter') { e.preventDefault(); if (res[i]) lancer(res[i]); }
      else if (e.key === 'Escape' || (e.key === 'k' && (e.ctrlKey || e.metaKey))) { e.preventDefault(); fermer(); }
      else if (e.key === 'Tab') e.preventDefault();
      e.stopPropagation();
    });
    box.addEventListener('pointerdown', e => { if (e.target === box) fermer(); });
    document.body.appendChild(box);
    maj(); inp.focus();
  };

  PRO.aide = function () {
    if (document.querySelector('.modal .aide-g')) return;
    const groupes = {};
    for (const c of PRO.commands()) if (c.k) (groupes[c.cat] = groupes[c.cat] || []).push(c);
    // « Ctrl+Maj+S », « + / − », « Clic droit » : « / » sépare des variantes, « + » des touches combinées
    const k = (keys, t) => h('li', null, h('span', { class: 'kbd-k' }, keys.split(' / ').map((alt, i) => [i ? h('i', null, ' / ') : null, (alt === '+' ? ['+'] : alt.split(/\+(?=.)/)).map(x => h('kbd', null, x.trim()))])), h('em', null, t));
    const filtre = h('input', { type: 'search', class: 'champ', placeholder: 'Filtrer les raccourcis…', 'aria-label': 'Filtrer les raccourcis' });
    const colonnes = h('div', { class: 'aide-g' },
      ...Object.entries(groupes).filter(([c]) => c !== 'Aller à').map(([cat, cs]) => h('div', null, h('h4', null, cat), h('ul', { class: 'kbd-l' }, cs.map(c => k(c.k, c.t))))),
      h('div', null, h('h4', null, 'Navigation'), h('ul', { class: 'kbd-l' }, k('Alt+1', 'Studio'), k('Alt+2', 'Effets'), k('Alt+6', 'Platines DJ'), k('Alt+9', 'Pads'), k('Alt+0', 'Projet')),
        h('h4', null, 'Souris'), h('ul', { class: 'kbd-l' }, k('Maj', 'Glisser sans grille ni magnétisme'), k('Ctrl', 'Glisser pour copier'), k('Ctrl+molette', 'Zoom'), k('Clic droit', 'Menu contextuel'), k('Double-clic', 'Couper un clip / boucle sur la règle'))),
      h('div', null, h('h4', null, 'Pads'), h('p', null, 'Rangées 1-2-3-4 / A-Z-E-R / Q-S-D-F / W-X-C-V (AZERTY) pour jouer les 16 pads. Un clavier MIDI joue aussi les pads (notes 36 à 51).'),
        h('h4', null, 'Le saviez-tu ?'), h('ul', { class: 'puces' },
          h('li', null, 'Ctrl+K ouvre la palette : tape ce que tu veux faire.'),
          h('li', null, 'Glisse sur la règle pour créer une boucle, double-clic dessus pour l\'activer.'),
          h('li', null, 'Coins du haut d\'un clip = fondus ; bords = rogner (en boucle, le clip se répète).'),
          h('li', null, 'Les clips s\'aimantent à la grille, aux bords des autres clips et à la tête de lecture.'),
          h('li', null, 'Ton travail est sauvegardé automatiquement dans ce navigateur.'))));
    filtre.addEventListener('input', () => {
      const q = norm(filtre.value.trim());
      SL.$$('.kbd-l li', colonnes).forEach(li => { li.hidden = q && !norm(li.textContent).includes(q); });
    });
    SL.modal({ titre: 'Raccourcis & astuces', large: true, corps: h('div', null, filtre, colonnes),
      boutons: [{ t: '⌘ Palette (Ctrl+K)', fn: () => { setTimeout(() => PRO.palette(), 120); } }, { t: '📚 Tous les tutos', fn: () => { setTimeout(() => SL.go('tutos'), 50); } }, { t: '▶ Revoir la visite', fn: () => { setTimeout(() => SL.Tutos.start('bienvenue'), 250); } }, { t: 'Fermer', cls: 'plein' }] });
  };

  /* =====================================================================
     3. MIDI : pads (notes 36-51), transport (Start/Stop), MIDI Learn sur n'importe quel bouton / curseur / potard
     ===================================================================== */
  const MI = PRO.midi = { acc: null, maps: [], pads: true, transport: true, learn: false, cible: null, last: null, n: 0 };
  try { const o = JSON.parse(localStorage.getItem('sillon-midi') || '{}'); if (o.maps) MI.maps = o.maps; if (o.pads === false) MI.pads = false; if (o.transport === false) MI.transport = false; MI.auto = !!o.on; } catch (e) { }
  const saveMidi = () => { try { localStorage.setItem('sillon-midi', JSON.stringify({ maps: MI.maps, pads: MI.pads, transport: MI.transport, on: !!MI.acc })); } catch (e) { } };
  const LEARN = 'input[type=range], .knob, button';
  const labelOf = el => (el.getAttribute('aria-label') || el.title || el.textContent || '').trim().replace(/\s+/g, ' ').slice(0, 40);
  function ctlKey(el) {
    const sec = el.closest('section.vue, header, nav, .meter-pop');
    const sid = sec ? (sec.id || sec.className.split(' ')[0]) : 'page';
    const lab = labelOf(el), list = SL.$$(LEARN, sec || document).filter(x => labelOf(x) === lab);
    return sid + '|' + lab + '|' + Math.max(0, list.indexOf(el));
  }
  function resolve(key) {
    const [sid, lab, idx] = key.split('|');
    const sec = sid === 'page' ? document : (document.getElementById(sid) || document.querySelector('.' + sid));
    if (!sec) return null;
    return SL.$$(LEARN, sec).filter(x => labelOf(x) === lab)[+idx] || null;
  }
  function vueOf(key) { const sid = key.split('|')[0]; return sid.startsWith('v-') ? sid.slice(2) : null; }

  PRO.midiConnect = async function () {
    if (!navigator.requestMIDIAccess) { SL.toast('Ce navigateur ne gère pas le MIDI (essaie Chrome ou Edge)', 'warn', 5000); return false; }
    if (MI.acc) return true;
    try {
      MI.acc = await navigator.requestMIDIAccess({ sysex: false });
      const bind = () => { for (const inp of MI.acc.inputs.values()) inp.onmidimessage = e => PRO.midiIn(e.data); SL.emit('midi'); };
      bind(); MI.acc.onstatechange = bind;
      saveMidi();
      const n = MI.acc.inputs.size;
      SL.toast(n ? 'MIDI connecté : ' + Array.from(MI.acc.inputs.values()).map(i => i.name).join(', ') : 'MIDI activé, mais aucun appareil branché pour l\'instant', n ? 'ok' : 'warn', 4000);
      return true;
    } catch (e) { SL.toast('Accès MIDI refusé ou indisponible : ' + (e.message || e.name), 'warn', 5000); return false; }
  };
  // entrée MIDI (aussi utilisable pour tester : SL.Pro.midiIn([0x90, 36, 100]))
  PRO.midiIn = function (data) {
    const st = data[0], type = st & 0xF0, ch = st & 0x0F, d1 = data[1], d2 = data[2] || 0;
    MI.n++;
    if (st === 0xFA || st === 0xFB) { if (MI.transport) { E.resume(); E.play(); } return; }
    if (st === 0xFC) { if (MI.transport) E.pause(); return; }
    let kind = null;
    if (type === 0xB0) kind = 'cc'; else if (type === 0x90 || type === 0x80) kind = 'note'; else return;
    const on = type === 0x90 && d2 > 0;
    MI.last = { kind, ch, num: d1, val: d2 };
    SL.emit('midi-msg', MI.last);
    if (MI.learn && MI.cible && (kind === 'cc' || on)) { learnMap(kind, ch, d1); return; }
    const m = MI.maps.find(x => x.kind === kind && x.num === d1 && (x.ch == null || x.ch === ch));
    if (m) { apply(m, kind === 'cc' ? d2 : on ? 127 : 0, kind, on); return; }
    if (kind === 'note' && MI.pads && d1 >= 36 && d1 <= 51) {
      const k = d1 - 36;
      if (on) { if (!SL.Sampler.slices.length) { if (!MI.padWarn) { MI.padWarn = true; SL.toast('Pas encore de pads : ouvre « Pads » et choisis un son à découper', 'warn', 4500); } return; } SL.Sampler.hit(k); }
      else SL.Sampler.release(k);
    }
  };
  const commits = new Map();
  function apply(m, v, kind, on) {
    const el = resolve(m.key);
    if (!el) { const vu = vueOf(m.key); if (vu && SL.vue !== vu && !MI.warned) { MI.warned = true; SL.toast('Cette commande MIDI pilote un réglage de « ' + vu + ' » : ouvre ce mode d\'abord', 'warn'); } return; }
    if (el.matches('input[type=range]')) {
      const mn = +el.min || 0, mx = el.max === '' ? 100 : +el.max;
      el.value = mn + (mx - mn) * v / 127;
      el.dispatchEvent(new Event('input', { bubbles: true }));
      clearTimeout(commits.get(el)); commits.set(el, setTimeout(() => el.dispatchEvent(new Event('change', { bubbles: true })), 250));
    } else if (el.classList.contains('knob') && el.setNorm) {
      el.setNorm(v / 127, false);
      clearTimeout(commits.get(el)); commits.set(el, setTimeout(() => el.setNorm(v / 127, true), 250));
    } else if (el.tagName === 'BUTTON') {
      // bouton : appui à la note (ou CC ≥ 64), relâché à la fin (utile pour les effets « maintenir » des platines)
      const press = kind === 'cc' ? v >= 64 : on;
      if (press && !m.down) { m.down = true; el.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, pointerId: 99, isPrimary: false })); if (!el.disabled) el.click(); }
      else if (!press && m.down) { m.down = false; el.dispatchEvent(new PointerEvent('pointerup', { bubbles: true, pointerId: 99, isPrimary: false })); }
    }
    el.classList.add('midi-flash'); clearTimeout(el._mf); el._mf = setTimeout(() => el.classList.remove('midi-flash'), 160);
  }
  function learnMap(kind, ch, num) {
    const el = MI.cible, key = ctlKey(el);
    MI.maps = MI.maps.filter(x => x.key !== key && !(x.kind === kind && x.num === num && x.ch === ch));
    MI.maps.push({ key, kind, ch, num, nom: labelOf(el) || 'commande' });
    saveMidi();
    el.classList.remove('midi-cible'); MI.cible = null;
    SL.toast('« ' + (labelOf(el) || 'commande') + ' » ← ' + (kind === 'cc' ? 'CC ' : 'note ') + num + ' (canal ' + (ch + 1) + '). Clique une autre commande, ou Échap pour finir.', 'ok', 4000);
    SL.emit('midi');
  }
  PRO.midiLearn = async function (on) {
    if (on && !MI.acc && !(await PRO.midiConnect())) return;
    MI.learn = !!on;
    document.body.classList.toggle('midi-learn', MI.learn);
    if (MI.cible) { MI.cible.classList.remove('midi-cible'); MI.cible = null; }
    if (on) SL.toast('MIDI Learn : clique un bouton, un curseur ou un potard, puis bouge une commande de ton contrôleur. Échap pour finir.', '', 6000);
    else SL.toast('MIDI Learn terminé (' + MI.maps.length + ' association' + (MI.maps.length > 1 ? 's' : '') + ')');
    SL.emit('midi');
  };
  document.addEventListener('pointerdown', e => {
    if (!MI.learn || e.pointerId === 99) return;
    const el = e.target.closest(LEARN);
    if (!el || el.closest('.modal,.ctx-menu,.palette,#toasts') || el.id === 'midiLearnBtn') return;
    e.preventDefault(); e.stopPropagation();
    if (MI.cible) MI.cible.classList.remove('midi-cible');
    MI.cible = el; el.classList.add('midi-cible');
    SL.toast('« ' + (labelOf(el) || 'commande') + ' » choisi : bouge maintenant une commande MIDI…');
  }, true);
  document.addEventListener('click', e => { if (MI.learn && e.isTrusted && e.target.closest(LEARN) && !e.target.closest('.modal,.ctx-menu,.palette') && e.target.closest(LEARN).id !== 'midiLearnBtn') { e.preventDefault(); e.stopPropagation(); } }, true);
  document.addEventListener('keydown', e => { if (MI.learn && e.key === 'Escape' && !document.querySelector('.modal')) { e.stopPropagation(); PRO.midiLearn(false); } }, true);

  PRO.midiPanel = function () {
    const etat = h('p', { class: 'midi-etat' });
    const liste = h('div', { class: 'midi-maps' });
    const dernier = h('small', { class: 'petit' }, 'Dernier message : —');
    const maj = () => {
      const ins = MI.acc ? Array.from(MI.acc.inputs.values()) : [];
      etat.textContent = !navigator.requestMIDIAccess ? 'Ce navigateur ne gère pas le MIDI (Chrome, Edge ou Opera conseillés).' : !MI.acc ? 'Non connecté.' : ins.length ? 'Connecté : ' + ins.map(i => i.name).join(', ') : 'Activé — aucun appareil MIDI détecté. Branche-le : il apparaîtra ici.';
      liste.textContent = '';
      if (!MI.maps.length) liste.appendChild(h('p', { class: 'vide-petit' }, 'Aucune association. Lance « MIDI Learn » puis clique une commande de Sillon.'));
      for (const m of MI.maps) liste.appendChild(h('div', { class: 'midi-map' }, h('kbd', null, (m.kind === 'cc' ? 'CC ' : 'Note ') + m.num), h('span', null, m.nom), h('small', null, (vueOf(m.key) || 'barre du haut') + ' · canal ' + (m.ch + 1)), h('span', { class: 'sp' }),
        h('button', { class: 'mini', 'aria-label': 'Supprimer l\'association ' + m.nom, onclick: () => { MI.maps = MI.maps.filter(x => x !== m); saveMidi(); maj(); } }, '✕')));
    };
    const onMsg = d => { dernier.textContent = 'Dernier message : ' + (d.kind === 'cc' ? 'CC ' : 'note ') + d.num + ' = ' + d.val + ' (canal ' + (d.ch + 1) + ')'; };
    SL.on('midi', maj); SL.on('midi-msg', onMsg);
    maj();
    const tog = (txt, val, fn) => h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: val, onchange: e => { fn(e.target.checked); saveMidi(); } }), h('span', null, txt));
    SL.modal({ titre: 'Contrôleur MIDI', large: true, corps: h('div', { class: 'midi-panel' }, etat,
      h('div', { class: 'rangee' },
        h('button', { class: 'btn plein', onclick: async () => { await PRO.midiConnect(); maj(); } }, '🎹 Connecter'),
        h('button', { class: 'btn', id: 'midiLearnBtn', onclick: () => { document.querySelector('.modal .ib').click(); setTimeout(() => PRO.midiLearn(true), 220); } }, '🎯 MIDI Learn'),
        h('button', { class: 'btn danger', onclick: () => { MI.maps = []; saveMidi(); maj(); } }, 'Tout effacer')),
      tog('Notes 36 à 51 → les 16 pads', MI.pads, v => { MI.pads = v; }),
      tog('Start / Stop MIDI → lecture du studio', MI.transport, v => { MI.transport = v; }),
      dernier,
      h('h4', null, 'Associations'), liste,
      h('p', { class: 'petit' }, 'MIDI Learn marche avec les curseurs, potards et boutons de tous les modes (platines, table de mixage, effets, transport…). Une note sur un bouton « maintenir » (effets des platines) agit tant que la touche est enfoncée.')),
      boutons: [{ t: 'Fermer', cls: 'plein' }] }).then(() => { SL.off('midi', maj); SL.off('midi-msg', onMsg); });
  };
  if (MI.auto && navigator.requestMIDIAccess && navigator.permissions) {
    // reconnexion automatique seulement si l'autorisation est déjà accordée (pas de fenêtre surprise au démarrage)
    navigator.permissions.query({ name: 'midi' }).then(p => { if (p.state === 'granted') PRO.midiConnect(); }).catch(() => { });
  }

  /* =====================================================================
     4. Erreurs inattendues : un message utile plutôt qu'un silence
     ===================================================================== */
  let lastErr = 0;
  const signale = msg => {
    const now = Date.now(); if (now - lastErr < 5000) return; lastErr = now;
    SL.toast('Oups, une erreur inattendue : ' + String(msg || 'inconnue').slice(0, 120) + '. Ton travail est sauvegardé automatiquement ; recharge la page si quelque chose ne répond plus.', 'warn', 7000);
  };
  window.addEventListener('error', e => { if (e.message && !/ResizeObserver/.test(e.message)) signale(e.message); });
  window.addEventListener('unhandledrejection', e => { const r = e.reason; if (r && r.name === 'AbortError') return; signale(r && r.message || r); });

  PRO.init = function () { buildMeter(); };
})();
