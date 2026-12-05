/* Bobine — démarrage, barre du haut, transport, barre d'outils de la timeline, raccourcis, import par glisser-déposer */
(function () {
  'use strict';
  const BB = window.BB, h = BB.h, Pl = BB.Player;
  const App = BB.App = {};

  /* ---------- barre d'outils de la timeline ---------- */
  function barreTL() {
    const bar = BB.$('#tlBar');
    const ib = (ico, titre, fn, o) => h('button', Object.assign({ class: 'tb', title: titre, 'aria-label': titre, onclick: fn }, o || {}), BB.svg(ico));
    const outils = h('div', { class: 'seg outils' },
      h('button', { class: 'on', 'data-o': 'select', title: 'Sélection (V)', onclick: () => App.outil('select') }, BB.svg('M5 3l14 8-6 2-2 6z'), h('span', null, 'Sélection')),
      h('button', { 'data-o': 'lame', title: 'Lame : clique sur un clip pour le couper (C)', onclick: () => App.outil('lame') }, BB.svg('M6 20L18 4M14 4h4v4'), h('span', null, 'Lame')));
    const aim = ib('M6 4v8a6 6 0 0 0 12 0V4h-4v8a2 2 0 0 1-4 0V4z', 'Aimantation (N)', () => { BB.TL.aimant = !BB.TL.aimant; BB.ls.set('aimant', BB.TL.aimant); aim.classList.toggle('on', BB.TL.aimant); BB.toast('Aimantation ' + (BB.TL.aimant ? 'activée' : 'désactivée'), '', 900); }, { id: 'tlAimant' });
    aim.classList.toggle('on', BB.TL.aimant);
    const zoom = h('input', { id: 'tlZoom', type: 'range', min: Math.log(2), max: Math.log(800), step: 0.01, value: Math.log(BB.TL.Z), 'aria-label': 'Zoom de la timeline', oninput: e => { BB.TL.zoomA(Math.exp(+e.target.value), Math.max(0, (Pl.t - BB.TL.sx) * BB.TL.Z)); } });
    bar.append(outils,
      h('span', { class: 'sep' }),
      ib('M6 4v16M18 4v16M6 12h12', 'Couper à la tête de lecture (S)', BB.Cmd.couper, { 'data-tour': 'couper' }),
      ib('M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3', 'Supprimer (Suppr)', () => BB.Cmd.supprimer(false)),
      ib('M4 7h10M8 11v6M6 7l1 13h6l1-13M16 12h5M18 9l3 3-3 3', 'Supprimer et refermer le trou (Maj+Suppr)', () => BB.Cmd.supprimer(true)),
      ib('M8 8h12v12H8zM4 16V4h12', 'Dupliquer (Ctrl+D)', BB.Cmd.dupliquer),
      ib('M12 2v20M5 6l14 12M19 6L5 18', 'Arrêt sur image', BB.Cmd.arretImage),
      ib('M6 3h12v18l-6-5-6 5z', 'Marqueur (M)', BB.Cmd.marqueur),
      h('span', { class: 'sep' }), aim,
      ib('M3 12h3l2-6 4 12 3-9 2 3h4', 'Détecter le rythme de la musique', () => BB.Smart.analyser()),
      h('span', { class: 'sp' }),
      ib('M5 12h14', 'Dézoomer (−)', () => BB.TL.zoom(1 / 1.4)), zoom, ib('M5 12h14M12 5v14', 'Zoomer (+)', () => BB.TL.zoom(1.4)),
      ib('M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', 'Tout voir (Maj+Z)', BB.TL.ajuster));
    BB.majRange(zoom);
    BB.$('#tlAddPiste').onclick = e => BB.menu(e.clientX, e.clientY, [
      { txt: 'Piste vidéo', action: () => BB.TL.ajouterPiste('video') },
      { txt: 'Piste audio', action: () => BB.TL.ajouterPiste('audio') },
      { txt: 'Piste texte', action: () => BB.TL.ajouterPiste('texte') }]);
  }
  App.outil = function (o) {
    BB.TL.outil = o;
    BB.$$('#tlBar .outils button').forEach(b => b.classList.toggle('on', b.dataset.o === o));
    document.body.classList.toggle('outil-lame', o === 'lame');
  };

  /* ---------- haut ---------- */
  function majTop() {
    const nom = BB.$('#projNom'); if (document.activeElement !== nom) nom.value = BB.P.nom;
    BB.$('#fmtTxt').textContent = BB.P.ratio + ' · ' + BB.P.fps + ' i/s';
    const ic = BB.$('#fmtIco'); ic.style.aspectRatio = BB.P.w + '/' + BB.P.h;
    BB.$('#undo').disabled = !BB.canUndo(); BB.$('#redo').disabled = !BB.canRedo();
    BB.$('#tcDur').textContent = BB.fmtTC(BB.duree(), BB.P.fps);
    BB.$('#tZones').classList.toggle('on', Pl.zones);
  }
  function majTemps() { BB.$('#tcCur').textContent = BB.fmtTC(Pl.t, BB.P.fps); }

  function transport() {
    BB.$('#tPlay').onclick = () => Pl.toggle();
    BB.$('#tDebut').onclick = () => { Pl.pause(); Pl.seek(0); };
    BB.$('#tFin').onclick = () => { Pl.pause(); Pl.seek(BB.duree()); };
    BB.$('#tPrec').onclick = () => Pl.pas(-1);
    BB.$('#tSuiv').onclick = () => Pl.pas(1);
    BB.$('#tBoucle').onclick = e => { Pl.boucle = !Pl.boucle; e.currentTarget.classList.toggle('on', Pl.boucle); };
    BB.$('#tZones').onclick = e => { Pl.zones = !Pl.zones; BB.ls.set('zones', Pl.zones); e.currentTarget.classList.toggle('on', Pl.zones); Pl.dirty = true; };
    BB.$('#tPng').onclick = () => BB.Export.imagePNG();
    BB.$('#tPlein').onclick = pleinEcran;
    BB.on('vu', n => { const i = BB.$('#vu i'); i.style.transform = 'scaleY(' + Math.min(1, n * 1.1).toFixed(3) + ')'; i.classList.toggle('clip', n > 0.98); });
    BB.on('lecture', on => { if (!on) BB.$('#vu i').style.transform = 'scaleY(0)'; BB.$('#tPlay').setAttribute('aria-label', on ? 'Pause' : 'Lecture'); });
  }
  function pleinEcran() {
    const e = BB.$('#ecran').parentElement;
    if (document.fullscreenElement) document.exitFullscreen(); else if (e.requestFullscreen) e.requestFullscreen().catch(() => { });
  }

  /* ---------- presse-papiers de clips ---------- */
  let pp = null;
  function copier() { const cl = BB.selClips(); if (!cl.length) return; const t0 = Math.min(...cl.map(c => c.start)); pp = cl.map(c => ({ c: JSON.parse(JSON.stringify(c)), tr: BB.trackOf(c.id).id, dt: c.start - t0 })); BB.toast(cl.length + ' clip(s) copié(s)', '', 900); }
  function coller() {
    if (!pp) return;
    const ids = [];
    BB.edit('Coller', () => {
      for (const it of pp) {
        const c = JSON.parse(JSON.stringify(it.c)); c.id = BB.uid('c'); c.start = BB.snapT(Pl.t + it.dt); c.transIn = null;
        let tr = BB.track(it.tr); if (!tr || !BB.ops.libre(tr, c.start, c.dur)) tr = BB.ops.pisteLibre(c.type, c.start, c.dur, tr);
        tr.clips.push(c); BB.sortTrack(tr); ids.push(c.id);
      }
    });
    BB.select(ids);
  }

  App.coller = coller; App.copier = copier; App.aPP = () => !!pp;

  /* ---------- raccourcis ---------- */
  const RACC = [
    ['Lecture', [['Espace', 'Lecture / pause'], ['J K L', 'Reculer / stop / avancer (répéter = plus vite)'], ['← →', 'Image précédente / suivante'], ['Maj + ← →', '1 seconde'], ['↑ ↓', 'Point de montage précédent / suivant'], ['Origine / Fin', 'Début / fin du montage'], ['F', 'Plein écran']]],
    ['Montage', [['S', 'Couper à la tête de lecture'], ['C / V', 'Outil lame / sélection'], ['Suppr', 'Supprimer'], ['Maj + Suppr', 'Supprimer et refermer le trou'], ['Ctrl + D', 'Dupliquer'], ['Ctrl + C / V', 'Copier / coller des clips'], ['Ctrl + Alt + C / V', 'Copier / coller les effets'], [', .', 'Décaler d’une image'], ['M', 'Marqueur'], ['N', 'Aimantation'], ['Ctrl + A', 'Tout sélectionner'], ['Échap', 'Désélectionner']]],
    ['Affichage & fichiers', [['+ −', 'Zoomer la timeline'], ['Maj + Z', 'Tout voir'], ['Ctrl + molette', 'Zoomer sous la souris'], ['Ctrl + Z / Y', 'Annuler / rétablir'], ['Ctrl + E', 'Exporter'], ['Ctrl + I', 'Importer'], ['Ctrl + S', 'Enregistrer'], ['?', 'Cette aide']]]
  ];
  App.raccourcis = function () {
    BB.modal({ titre: 'Raccourcis clavier', large: true, corps: h('div', { class: 'raccs' }, ...RACC.map(([t, l]) => h('div', null, h('h5', null, t), h('dl', null, ...l.flatMap(([k, d]) => [h('dt', null, ...k.split(' ').map(x => x === '+' || x === '/' ? ' ' + x + ' ' : h('kbd', null, x))), h('dd', null, d)]))))) });
  };
  function clavier(e) {
    const t = e.target, tag = t && t.tagName;
    if (BB.Tuto.actif()) return;
    if (tag === 'INPUT' && !['range', 'checkbox', 'button', 'color'].includes(t.type) || tag === 'TEXTAREA' || tag === 'SELECT' || (t && t.isContentEditable)) { if (e.key === 'Escape') t.blur(); return; }
    if (BB.$('.modal')) return;
    const k = e.key, ctrl = e.ctrlKey || e.metaKey;
    const go = fn => { e.preventDefault(); fn(); };
    if (ctrl) {
      const kl = k.toLowerCase();
      if (kl === 'z' && !e.shiftKey) return go(BB.undo);
      if (kl === 'y' || (kl === 'z' && e.shiftKey)) return go(BB.redo);
      if (kl === 'd') return go(BB.Cmd.dupliquer);
      if (kl === 'a') return go(BB.Cmd.toutSel);
      if (kl === 'e') return go(() => BB.Export.ouvrir());
      if (kl === 'i') return go(() => BB.$('#fichier').click());
      if (kl === 's') return go(() => { if (e.shiftKey) BB.Projet.enregistrerFichier(); else BB.Projet.sauver().then(() => BB.toast('Projet enregistré dans ce navigateur', 'ok', 1200)); });
      if (kl === 'c' && e.altKey) return go(BB.Cmd.copierEffets);
      if (kl === 'v' && e.altKey) return go(BB.Cmd.collerEffets);
      if (kl === 'c') return go(copier);
      if (kl === 'v') return go(coller);
      return;
    }
    if (tag === 'BUTTON' && (k === ' ' || k === 'Enter')) return;
    switch (k) {
      case ' ': return go(() => Pl.toggle());
      case 'j': case 'J': return go(() => Pl.navette(-1));
      case 'k': case 'K': return go(() => Pl.navette(0));
      case 'l': case 'L': return go(() => Pl.navette(1));
      case 'ArrowLeft': return go(() => e.shiftKey ? (Pl.pause(), Pl.seek(Pl.t - 1)) : Pl.pas(-1));
      case 'ArrowRight': return go(() => e.shiftKey ? (Pl.pause(), Pl.seek(Pl.t + 1)) : Pl.pas(1));
      case 'ArrowUp': return go(() => BB.Cmd.sauter(-1));
      case 'ArrowDown': return go(() => BB.Cmd.sauter(1));
      case 'Home': return go(() => { Pl.pause(); Pl.seek(0); });
      case 'End': return go(() => { Pl.pause(); Pl.seek(BB.duree()); });
      case 's': case 'S': return go(BB.Cmd.couper);
      case 'c': case 'C': return go(() => App.outil('lame'));
      case 'v': case 'V': return go(() => App.outil('select'));
      case 'Delete': case 'Backspace': return go(() => BB.Cmd.supprimer(e.shiftKey));
      case 'm': case 'M': return go(BB.Cmd.marqueur);
      case 'n': case 'N': return go(() => BB.$('#tlAimant').click());
      case '+': case '=': return go(() => BB.TL.zoom(1.4));
      case '-': case '_': return go(() => BB.TL.zoom(1 / 1.4));
      case 'Z': if (e.shiftKey) return go(BB.TL.ajuster); return;
      case ',': return go(() => BB.Cmd.decaler(-1));
      case '.': return go(() => BB.Cmd.decaler(1));
      case 'f': case 'F': return go(pleinEcran);
      case '?': return go(App.raccourcis);
      case 'Escape': return go(() => { BB.select([]); App.outil('select'); });
    }
  }

  /* ---------- import par glisser-déposer sur la page ---------- */
  function dnd() {
    const dz = BB.$('#dropZone'); let n = 0;
    const fichiers = e => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes('Files');
    document.addEventListener('dragenter', e => { if (!fichiers(e)) return; n++; if (!BB.$('#tlZone').contains(e.target)) dz.hidden = false; });
    document.addEventListener('dragleave', () => { n = Math.max(0, n - 1); if (!n) dz.hidden = true; });
    document.addEventListener('dragover', e => { if (fichiers(e)) { e.preventDefault(); dz.hidden = BB.$('#tlZone').contains(e.target); } });
    document.addEventListener('drop', e => {
      n = 0; dz.hidden = true;
      if (!fichiers(e)) return;
      e.preventDefault();
      if (BB.$('#tlZone').contains(e.target)) return;
      BB.importer(e.dataTransfer.files);
    });
    BB.$('#fichier').addEventListener('change', e => { BB.importer(e.target.files); e.target.value = ''; });
  }

  /* ---------- redimensionnement de la timeline ---------- */
  function poignee() {
    const p = BB.$('#tlPoignee'), app = BB.$('#app');
    let y0 = 0, h0 = 0;
    const set = v => { document.documentElement.style.setProperty('--tlh', BB.clamp(v, 150, innerHeight * 0.7) + 'px'); };
    const hs = BB.ls.get('tlh', null); if (hs) set(hs);
    p.addEventListener('pointerdown', e => { y0 = e.clientY; h0 = BB.$('#bas').getBoundingClientRect().height; p.setPointerCapture(e.pointerId); p.classList.add('on'); });
    p.addEventListener('pointermove', e => { if (!p.classList.contains('on')) return; set(h0 - (e.clientY - y0)); });
    p.addEventListener('pointerup', () => { p.classList.remove('on'); BB.ls.set('tlh', BB.$('#bas').getBoundingClientRect().height); });
  }

  /* ---------- accueil ---------- */
  function accueil() {
    const cv = BB.$('#accCanvas'), g = cv.getContext('2d');
    let raf = 0;
    const anim = ts => {
      const w = cv.width = innerWidth, hh = cv.height = innerHeight, t = ts / 1000;
      g.clearRect(0, 0, w, hh);
      // pellicule qui défile
      for (let r = 0; r < 2; r++) {
        const y = hh * (r ? 0.94 : 0.07), off = ((t * 40 * (r ? -1 : 1)) % 120 + 120) % 120;
        g.fillStyle = 'rgba(167,139,250,.07)'; g.fillRect(0, y - 34, w, 68);
        for (let x = -120 + off; x < w + 120; x += 120) {
          g.fillStyle = 'rgba(244,114,182,.06)'; g.fillRect(x + 8, y - 22, 104, 44);
          g.fillStyle = 'rgba(7,5,12,.8)'; for (let k = 0; k < 6; k++) { g.fillRect(x + k * 20 + 4, y - 32, 10, 6); g.fillRect(x + k * 20 + 4, y + 26, 10, 6); }
        }
      }
      raf = requestAnimationFrame(anim);
    };
    raf = requestAnimationFrame(anim);
    return () => cancelAnimationFrame(raf);
  }

  App.init = async function () {
    BB.$('#projNom').addEventListener('change', e => { BB.edit('Nom du projet', () => { BB.P.nom = e.target.value.trim().slice(0, 40) || 'Mon montage'; }); });
    BB.$('#undo').onclick = BB.undo; BB.$('#redo').onclick = BB.redo;
    BB.$('#btnExport').onclick = () => BB.Export.ouvrir();
    BB.$('#btnProjets').onclick = () => BB.Projet.ouvrir();
    BB.$('#btnTutos').onclick = () => BB.Tuto.ouvrir();
    BB.$('#btnAuto').onclick = () => BB.Smart.montageAuto();
    BB.$('#btnFormat').onclick = () => { BB.Panneaux.show('outils'); };
    BB.$$('#mobNav button').forEach(b => b.onclick = () => {
      const m = b.dataset.m;
      if (m === 'ins') { document.body.classList.remove('pn-ouvert'); if (document.body.classList.contains('ins-ouvert')) document.body.classList.remove('ins-ouvert'); else BB.Inspecteur.ouvrir(); }
      else { document.body.classList.remove('ins-ouvert'); if (BB.Panneaux.onglet === m && document.body.classList.contains('pn-ouvert')) document.body.classList.remove('pn-ouvert'); else BB.Panneaux.show(m); }
    });
    BB.Player.init();
    BB.TL.init();
    barreTL();
    BB.Panneaux.init();
    BB.Inspecteur.init();
    BB.Projet.init();
    BB.Tuto.init();
    transport(); dnd(); poignee();
    document.body.classList.remove('pn-ouvert');
    BB.on('projet', majTop); BB.on('format', majTop); BB.on('nouveau-projet', majTop);
    BB.on('temps', majTemps);
    BB.on('sauve', () => { const s = BB.$('#etatSauve'); s.textContent = '✓ Enregistré'; s.classList.add('flash'); setTimeout(() => s.classList.remove('flash'), 900); });
    document.addEventListener('keydown', clavier);
    majTop(); majTemps();

    // chargement du dernier projet (ou de la démo) pendant l'accueil
    const stopAcc = accueil();
    const pret = (async () => {
      let ok = false;
      try { ok = await BB.Projet.restaurer(); } catch (e) { console.warn(e); }
      if (!ok) { try { await BB.Demo.projet(); } catch (e) { console.error(e); } BB.Projet.charge = true; BB.Projet.sauver(); }
      const r = BB.$('#accReprise'); r.hidden = false; r.textContent = ok ? 'Reprise de « ' + BB.P.nom + ' »' : 'Un projet de démo t’attend';
      setTimeout(BB.TL.ajuster, 50);
    })();
    BB.$('#entrer').onclick = async () => {
      BB.A.resume();
      const a = BB.$('#accueil'); a.classList.add('sortie');
      setTimeout(() => { a.remove(); stopAcc(); Pl.ajuster(); }, 450);
      await pret;
      const p = BB.ls.get('tuto', {});
      if (!p.tour) setTimeout(() => BB.Tuto.tour(), 550);
    };
    App.pret = pret;
    if ('serviceWorker' in navigator && (location.protocol === 'https:') && !/[?&]nosw/.test(location.search)) navigator.serviceWorker.register('sw.js').catch(() => { });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', App.init); else App.init();
})();
