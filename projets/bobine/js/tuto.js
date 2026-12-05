/* Bobine — tutoriels : visite guidée (projecteur sur la vraie interface), mini-tutos, recettes interactives, glossaire */
(function () {
  'use strict';
  const BB = window.BB, h = BB.h;
  const Tu = BB.Tuto = {};
  const prog = () => BB.ls.get('tuto', { tour: false, minis: {}, recettes: {} });
  const sauver = p => BB.ls.set('tuto', p);

  /* ---------- moteur de visite ---------- */
  let visite = null;
  function cible(sel) {
    if (!sel) return null;
    const els = BB.$$(sel).filter(e => { const r = e.getBoundingClientRect(); return r.width > 4 && r.height > 4 && getComputedStyle(e).visibility !== 'hidden'; });
    return els[0] || null;
  }
  function placer() {
    if (!visite) return;
    const s = visite.etapes[visite.i], el = cible(s.sel);
    const { trou, carte } = visite;
    if (el) {
      const r = el.getBoundingClientRect(), m = 6;
      Object.assign(trou.style, { left: (r.left - m) + 'px', top: (r.top - m) + 'px', width: (r.width + m * 2) + 'px', height: (r.height + m * 2) + 'px', opacity: 1 });
      trou.classList.remove('centre');
      const cw = carte.offsetWidth, ch = carte.offsetHeight, W = innerWidth, H = innerHeight;
      let x, y;
      const place = s.place || (r.right + cw + 24 < W ? 'droite' : r.left - cw - 24 > 0 ? 'gauche' : r.bottom + ch + 20 < H ? 'bas' : 'haut');
      if (place === 'droite') { x = r.right + 16; y = r.top + r.height / 2 - ch / 2; }
      else if (place === 'gauche') { x = r.left - cw - 16; y = r.top + r.height / 2 - ch / 2; }
      else if (place === 'bas') { x = r.left + r.width / 2 - cw / 2; y = r.bottom + 16; }
      else { x = r.left + r.width / 2 - cw / 2; y = r.top - ch - 16; }
      carte.style.left = BB.clamp(x, 10, W - cw - 10) + 'px'; carte.style.top = BB.clamp(y, 10, H - ch - 10) + 'px';
    } else {
      Object.assign(trou.style, { left: '50%', top: '50%', width: '0px', height: '0px' });
      trou.classList.add('centre');
      carte.style.left = (innerWidth / 2 - carte.offsetWidth / 2) + 'px'; carte.style.top = (innerHeight / 2 - carte.offsetHeight / 2) + 'px';
    }
  }
  function afficher() {
    const v = visite, s = v.etapes[v.i];
    if (s.avant) { try { s.avant(); } catch (e) { } }
    v.carte.innerHTML = '';
    v.carte.append(
      h('div', { class: 'tour-n' }, v.titre ? v.titre + ' · ' : '', (v.i + 1) + ' / ' + v.etapes.length),
      h('h4', null, s.titre), h('p', { html: s.txt }),
      h('div', { class: 'tour-pts' }, ...v.etapes.map((_, i) => h('i', { class: i === v.i ? 'on' : i < v.i ? 'fait' : '' }))),
      h('div', { class: 'tour-b' },
        h('button', { class: 'btn petit-btn', onclick: () => fin(false) }, v.etapes.length > 1 ? 'Passer' : 'Fermer'),
        h('span', { class: 'sp' }),
        v.i > 0 ? h('button', { class: 'btn petit-btn', onclick: () => { v.i--; afficher(); } }, '← Précédent') : null,
        h('button', { class: 'btn petit-btn plein', 'data-tour-next': '1', onclick: () => { if (v.i < v.etapes.length - 1) { v.i++; afficher(); } else fin(true); } }, v.i < v.etapes.length - 1 ? 'Suivant →' : 'Terminer ✓')));
    requestAnimationFrame(() => { placer(); setTimeout(placer, 260); });
    const nx = v.carte.querySelector('[data-tour-next]'); if (nx) nx.focus({ preventScroll: true });
  }
  function fin(complet) {
    if (!visite) return;
    const v = visite; visite = null;
    v.fond.remove(); v.trou.remove(); v.carte.remove();
    removeEventListener('resize', placer); document.removeEventListener('keydown', clavier, true);
    if (v.onFin) v.onFin(complet);
  }
  function clavier(e) {
    if (!visite) return;
    if (e.key === 'Escape') { e.stopPropagation(); e.preventDefault(); fin(false); }
    else if (e.key === 'ArrowRight' || e.key === 'Enter') { e.stopPropagation(); e.preventDefault(); const v = visite; if (v.i < v.etapes.length - 1) { v.i++; afficher(); } else fin(true); }
    else if (e.key === 'ArrowLeft') { e.stopPropagation(); e.preventDefault(); if (visite.i > 0) { visite.i--; afficher(); } }
  }
  Tu.visite = function (etapes, o) {
    fin(false);
    o = o || {};
    const fond = h('div', { class: 'tour-fond', onclick: e => e.stopPropagation() });
    const trou = h('div', { class: 'tour-trou' });
    const carte = h('div', { class: 'tour-carte', role: 'dialog', 'aria-live': 'polite' });
    document.body.append(fond, trou, carte);
    visite = { etapes, i: 0, fond, trou, carte, onFin: o.onFin, titre: o.titre };
    addEventListener('resize', placer); document.addEventListener('keydown', clavier, true);
    afficher();
  };
  Tu.actif = () => !!visite;

  const onglet = k => () => { BB.Panneaux.show(k); document.body.classList.add('pn-ouvert'); };
  const mob = () => innerWidth < 860;

  /* ---------- visite principale ---------- */
  Tu.TOUR = () => [
    { titre: 'Bienvenue dans Bobine 🎬', txt: 'Bobine est un studio de montage vidéo complet <b>dans ton navigateur</b> : couper, ajouter du texte, de la musique, des transitions, des effets… puis exporter en MP4.<br><br>Petit tour de 1 minute ? (← → pour naviguer, Échap pour passer)' },
    { sel: '#gauche', titre: 'La médiathèque', txt: 'Importe tes vidéos, photos, GIF et sons ici (ou glisse-les sur la page). Tu peux aussi filmer ta <b>caméra</b>, ton <b>écran</b> ou enregistrer une <b>voix off</b>.<br>Pas de fichier ? Les scènes animées et musiques de démo sont libres de droits.', avant: onglet('medias') },
    { sel: '#ecran', titre: 'L’aperçu', txt: 'Le rendu en direct, calculé par ta carte graphique. <b>Clique sur un élément</b> de l’image pour le sélectionner, puis glisse pour le déplacer, tire un coin pour l’agrandir, la poignée rose pour le tourner.' },
    { sel: '#transport', titre: 'Lecture', txt: '<kbd>Espace</kbd> lecture/pause, <kbd>J</kbd> <kbd>K</kbd> <kbd>L</kbd> pour reculer, s’arrêter, avancer (appuie plusieurs fois pour aller plus vite), <kbd>←</kbd> <kbd>→</kbd> image par image.' },
    { sel: '#tl', titre: 'La timeline', txt: 'Les pistes du haut passent <b>devant</b> celles du bas. Glisse un clip pour le déplacer, tire ses bords pour le raccourcir, <kbd>S</kbd> pour le couper à la tête de lecture. Les clips s’aimantent entre eux.', place: 'haut' },
    { sel: '#tlBar', titre: 'Outils de montage', txt: 'Couper, supprimer en refermant le trou, dupliquer, aimant, marqueurs, zoom… Molette + <kbd>Ctrl</kbd> pour zoomer la timeline.', place: 'haut' },
    { sel: '#droite', titre: 'L’inspecteur', txt: 'Tous les réglages du clip choisi : position, couleur, effets, fond vert, vitesse, son. Le petit losange <b>◆</b> à droite d’un réglage crée une <b>image clé</b> pour l’animer dans le temps.', avant: () => { if (mob()) document.body.classList.add('ins-ouvert'); } },
    { sel: '[data-tour="tab-texte"]', titre: 'Titres & sous-titres', txt: '16 titres animés (pop, machine à écrire, glitch, néon, karaoké, générique…), des autocollants et un éditeur de sous-titres (import .srt).', avant: () => { document.body.classList.remove('ins-ouvert'); onglet('texte')(); } },
    { sel: '[data-tour="tab-transitions"]', titre: 'Transitions', txt: '20 transitions GPU : fondu, glissement, cercle, glitch, rideau… Glisse-les entre deux plans.', avant: onglet('transitions') },
    { sel: '[data-tour="tab-effets"]', titre: 'Looks & effets', txt: 'Ciné, Vintage, N&B, Néon, VHS, Teal & Orange… plus flou, grain, glitch, pixel, miroir, tremblement, Ken Burns.', avant: onglet('effets') },
    { sel: '[data-tour="auto"]', titre: 'Montage auto ✨', txt: 'Choisis des clips et une musique : Bobine détecte le rythme et monte tout pour toi, avec transitions et titres. Les <b>modèles</b> TikTok, YouTube, intro et outro sont juste en dessous.', avant: onglet('outils') },
    { sel: '#btnExport', titre: 'Exporter', txt: 'Exporte en <b>MP4</b> (720p, 1080p, vertical…), en GIF animé ou en image PNG. Le rendu se fait image par image pour une qualité parfaite.' },
    { sel: '#btnTutos', titre: 'Besoin d’aide ?', txt: 'Retrouve ici cette visite, des <b>recettes pas à pas</b> (TikTok, sous-titres, rythme, fond vert…), des mini-tutos et un glossaire. Ton travail est <b>sauvegardé automatiquement</b>. Bon montage !', avant: onglet('medias') }
  ];
  Tu.tour = function () {
    Tu.visite(Tu.TOUR(), { titre: 'Visite', onFin: () => { const p = prog(); p.tour = true; sauver(p); BB.emit('tuto'); } });
  };

  /* ---------- mini-tutos ---------- */
  Tu.MINIS = {
    medias: { nom: 'Importer et poser des médias', etapes: [
      { sel: '[data-tour="importer"]', titre: 'Importer', txt: 'Clique ici ou glisse tes fichiers n’importe où sur la page. Formats : MP4, WebM, MOV (selon le navigateur), JPG, PNG, GIF, WAV, MP3, OGG…', avant: onglet('medias') },
      { sel: '#grilleMedias', titre: 'Poser sur la timeline', txt: 'Glisse une vignette sur une piste, ou clique sur <b>+</b> pour la poser à la tête de lecture. Double-clic marche aussi.' },
      { sel: '.grille-gen', titre: 'Scènes de démo', txt: 'Des scènes animées générées par le code : aucune image protégée. Pratiques pour essayer, ou comme fonds.' }] },
    texte: { nom: 'Titres, autocollants, sous-titres', etapes: [
      { sel: '[data-tour="titres"]', titre: 'Choisir un titre', txt: 'Clique un style : il se pose à la tête de lecture. Ensuite, modifie le texte dans l’inspecteur à droite.', avant: onglet('texte') },
      { sel: '.grille-stickers', titre: 'Autocollants', txt: 'Des émojis animés à poser par-dessus ta vidéo. Déplace-les directement dans l’aperçu.' },
      { sel: '[data-tour="sous-ajout"]', titre: 'Sous-titres', txt: 'Ajoute un sous-titre à la tête de lecture, tape le texte dans la liste. Tu peux aussi importer/exporter un fichier .srt.' }] },
    transitions: { nom: 'Transitions', etapes: [
      { sel: '[data-tour="transitions"]', titre: 'Glisser une transition', txt: 'Glisse une carte sur le raccord entre deux plans d’une même piste. Survole une carte pour voir son animation.', avant: onglet('transitions') },
      { sel: '#tl', titre: 'Régler la durée', txt: 'La transition apparaît en dégradé sur la timeline. Tire ses bords pour l’allonger ; clique dessus pour changer son type ou sa direction.', place: 'haut' }] },
    effets: { nom: 'Looks et effets', etapes: [
      { sel: '[data-tour="looks"]', titre: 'Un look en un clic', txt: 'Sélectionne un clip puis clique un look. Son intensité se règle dans l’onglet Couleur de l’inspecteur.', avant: onglet('effets') },
      { sel: '.grille-fx', titre: 'Effets', txt: 'VHS, glitch, flou, pixel, miroir, Ken Burns… Chaque effet se règle (et s’anime) dans l’onglet Effets de l’inspecteur.' }] },
    audio: { nom: 'Son, rythme et ducking', etapes: [
      { sel: '[data-tour="rythme"]', titre: 'Le rythme', txt: 'Bobine détecte les temps de ta musique (les traits roses dans la règle). Ensuite, coupe ou remonte tes clips pile dessus.', avant: onglet('audio') },
      { sel: '#pnCorps', titre: 'Ducking', txt: 'Quand quelqu’un parle (voix off, son des vidéos), la musique baisse toute seule puis remonte. Règle la profondeur ici.' }] },
    outils: { nom: 'Montage auto et modèles', etapes: [
      { sel: '[data-tour="auto"]', titre: 'Montage auto', txt: 'Choisis des clips, une musique, un style : en un clic tout est monté sur le rythme.', avant: onglet('outils') },
      { sel: '.grille-ratio', titre: 'Format', txt: '16:9 pour YouTube, 9:16 pour TikTok/Shorts, 1:1 pour Instagram. Active les zones de sécurité pour éviter que l’interface des applis cache ton texte.' }] },
    apercu: { nom: 'Manipuler dans l’aperçu', etapes: [
      { sel: '#ecran', titre: 'Sélectionner', txt: 'Clique un élément dans l’image : un cadre apparaît.' },
      { sel: '#ecran', titre: 'Transformer', txt: 'Glisse pour déplacer (il s’aimante au centre), tire un coin pour agrandir, la poignée rose pour tourner (<kbd>Maj</kbd> = pas de 15°).' }] },
    images: { nom: 'Animer avec des images clés', etapes: [
      { sel: '#droite', titre: 'Le losange ◆', txt: 'Sélectionne un clip. Place la tête de lecture au début, clique le losange ◆ de « Échelle » : une image clé est créée.' },
      { sel: '#tl', titre: 'Deuxième image clé', txt: 'Avance la tête de lecture, change la valeur : une 2e image clé apparaît, Bobine anime entre les deux. Les losanges jaunes se déplacent sur la timeline.', place: 'haut' },
      { sel: '[data-tour="kf"]', titre: 'La courbe', txt: 'Sur une image clé, choisis la courbe : douce, rebond, élastique… pour des animations vivantes.' }] }
  };
  Tu.mini = function (id) {
    const M = Tu.MINIS[id]; if (!M) return;
    Tu.visite(M.etapes, { titre: M.nom, onFin: c => { if (c) { const p = prog(); p.minis[id] = true; sauver(p); BB.emit('tuto'); } } });
  };

  /* ---------- recettes ---------- */
  const visuels = () => BB.allClips().filter(c => BB.VISUELS.includes(c.type));
  const sousT = () => (BB.P.tracks.find(t => t.sub) || { clips: [] }).clips;
  const titres = () => BB.P.tracks.filter(t => t.type === 'texte' && !t.sub).flatMap(t => t.clips);
  const musique = () => BB.allClips().some(c => c.type === 'audio' && BB.A.role(c, BB.trackOf(c.id)) === 'musique');
  let actions = new Set();
  BB.on('action', a => { actions.add(a); majRecette(); });
  Tu.RECETTES = {
    tiktok: { nom: 'Faire un TikTok', ico: '📱', desc: 'Une vidéo verticale avec accroche, musique et sous-titres.', etapes: [
      { txt: 'Passe le projet au format vertical 9:16', ok: () => BB.P.ratio === '9:16', sel: '.grille-ratio', avant: onglet('outils') },
      { txt: 'Pose au moins 2 plans (vidéos, images ou scènes)', ok: () => visuels().length >= 2, sel: '#gauche', avant: onglet('medias') },
      { txt: 'Ajoute un titre d’accroche en haut', ok: () => titres().length >= 1, sel: '[data-tour="titres"]', avant: onglet('texte') },
      { txt: 'Ajoute une musique', ok: musique, sel: '.liste-mus', avant: onglet('medias') },
      { txt: 'Ajoute au moins un sous-titre', ok: () => sousT().length >= 1, sel: '[data-tour="sous-ajout"]', avant: onglet('texte') },
      { txt: 'Exporte ta vidéo', ok: () => actions.has('export'), sel: '#btnExport' }] },
    sous: { nom: 'Ajouter des sous-titres', ico: '💬', desc: 'Écrire, caler et exporter des sous-titres.', etapes: [
      { txt: 'Ouvre l’onglet Texte', ok: () => BB.Panneaux.onglet === 'texte', sel: '[data-tour="tab-texte"]' },
      { txt: 'Ajoute un sous-titre à la tête de lecture', ok: () => sousT().length >= 1, sel: '[data-tour="sous-ajout"]', avant: onglet('texte') },
      { txt: 'Écris ton propre texte dedans', ok: () => sousT().some(c => c.t.txt && c.t.txt !== 'Nouveau sous-titre' && c.t.txt !== 'Bienvenue dans la démo !'), sel: '#stListe', avant: onglet('texte') },
      { txt: 'Ajoute-en au moins 3 au total', ok: () => sousT().length >= 3, sel: '[data-tour="sous-ajout"]', avant: onglet('texte') }] },
    rythme: { nom: 'Monter sur le rythme', ico: '🥁', desc: 'Des coupes pile sur les temps de la musique.', etapes: [
      { txt: 'Pose une musique sur une piste audio', ok: musique, sel: '.liste-mus', avant: onglet('medias') },
      { txt: 'Détecte le rythme (traits roses dans la règle)', ok: () => (BB.P.beats || []).length > 3, sel: '[data-tour="rythme"]', avant: onglet('audio') },
      { txt: 'Sélectionne plusieurs plans (Maj + clic)', ok: () => BB.selClips().filter(c => BB.VISUELS.includes(c.type)).length >= 2 || actions.has('monter'), sel: '#tl' },
      { txt: 'Clique « Monter les clips choisis sur le rythme »', ok: () => actions.has('monter') || actions.has('auto'), sel: '[data-tour="rythme"]', avant: onglet('audio') }] },
    fondvert: { nom: 'Fond vert', ico: '🟩', desc: 'Incruster un personnage sur un autre décor.', etapes: [
      { txt: 'Ajoute la scène « Danseur sur fond vert » à la timeline', ok: () => BB.allClips().some(c => c.src === 'gen-fondvert'), sel: '.grille-gen', avant: onglet('medias') },
      { txt: 'Mets un décor en dessous (sur une piste plus basse)', ok: () => { const fv = BB.allClips().find(c => c.src === 'gen-fondvert'); if (!fv) return false; const vids = BB.P.tracks.filter(t => t.type === 'video'); const i = vids.indexOf(BB.trackOf(fv.id)); return vids.slice(i + 1).some(t => t.clips.some(c => c.start < fv.start + fv.dur && c.start + c.dur > fv.start)); }, sel: '#tl' },
      { txt: 'Active l’incrustation (onglet Effets de l’inspecteur)', ok: () => BB.allClips().some(c => c.chroma && c.chroma.on), sel: '#droite', avant: () => { const fv = BB.allClips().find(c => c.src === 'gen-fondvert'); if (fv) { BB.select(fv.id); BB.Inspecteur.ouvrir('effets'); } } },
      { txt: 'Règle la tolérance pour un détourage propre', ok: () => BB.allClips().some(c => c.chroma && c.chroma.on && Math.abs(c.chroma.seuil - 0.32) > 0.005), sel: '[data-tour="chroma"]' },
      { txt: 'Réduis-le et place-le où tu veux dans l’aperçu', ok: () => BB.allClips().some(c => c.chroma && c.chroma.on && BB.pv(c, 'scale', 0) < 0.98), sel: '#ecran' }] },
    premier: { nom: 'Mon premier montage', ico: '🎬', desc: 'Les gestes de base en 5 étapes.', etapes: [
      { txt: 'Pose 2 plans sur la timeline', ok: () => visuels().length >= 2, sel: '#gauche', avant: onglet('medias') },
      { txt: 'Coupe un plan avec S (tête de lecture dessus)', ok: () => actions.has('couper'), sel: '#tlBar' },
      { txt: 'Ajoute une transition entre deux plans', ok: () => BB.allClips().some(c => c.transIn && BB.ops.precedent(c)), sel: '[data-tour="transitions"]', avant: onglet('transitions') },
      { txt: 'Ajoute un titre', ok: () => titres().length >= 1, sel: '[data-tour="titres"]', avant: onglet('texte') },
      { txt: 'Applique un look à un plan', ok: () => visuels().some(c => c.look && c.look !== 'aucun'), sel: '[data-tour="looks"]', avant: onglet('effets') }] },
    anim: { nom: 'Animer avec des images clés', ico: '◆', desc: 'Faire bouger un élément dans le temps.', etapes: [
      { txt: 'Sélectionne un clip sur la timeline', ok: () => BB.sel.size >= 1, sel: '#tl' },
      { txt: 'Crée une image clé avec le losange ◆', ok: () => BB.allClips().some(c => Object.values(c.kf || {}).some(k => k.length >= 1)) && actions.has('kf'), sel: '#droite' },
      { txt: 'Avance la tête de lecture et change la valeur', ok: () => BB.allClips().some(c => Object.values(c.kf || {}).some(k => k.length >= 2 && k.some(f => f.v !== k[0].v))) && actions.has('kf'), sel: '#droite' },
      { txt: 'Lis le résultat avec Espace', ok: () => actions.has('lecture'), sel: '#transport' }] }
  };
  BB.on('lecture', on => { if (on) { actions.add('lecture'); majRecette(); } });

  let carteR = null, recette = null;
  function majRecette() {
    if (!carteR || !recette) return;
    const R = Tu.RECETTES[recette];
    const p = prog(); const done = new Set(p.recettes[recette] && p.recettes[recette].faites || []);
    let tout = true;
    const liste = carteR.querySelector('.rc-liste'); liste.innerHTML = '';
    R.etapes.forEach((e, i) => {
      let ok = false; try { ok = e.ok(); } catch (er) { }
      if (ok) done.add(i);
      const fait = done.has(i); if (!fait) tout = false;
      liste.appendChild(h('li', { class: fait ? 'fait' : '' }, h('i', null, fait ? '✓' : i + 1), h('span', null, e.txt),
        !fait && e.sel ? h('button', { class: 'mini', onclick: () => { if (e.avant) e.avant(); setTimeout(() => Tu.visite([{ sel: e.sel, titre: R.nom + ' — étape ' + (i + 1), txt: e.txt }]), 60); } }, 'Montre-moi') : null));
    });
    p.recettes[recette] = { faites: Array.from(done), fini: tout || (p.recettes[recette] && p.recettes[recette].fini) };
    sauver(p);
    carteR.querySelector('.rc-barre i').style.width = Math.round(done.size / R.etapes.length * 100) + '%';
    if (tout && !carteR.classList.contains('fini')) { carteR.classList.add('fini'); BB.toast('🎉 Recette « ' + R.nom + ' » réussie !', 'ok', 4000); BB.emit('tuto'); }
  }
  Tu.recette = function (id) {
    const R = Tu.RECETTES[id]; if (!R) return;
    if (carteR) carteR.remove();
    recette = id; actions = new Set();
    carteR = h('div', { class: 'carte-recette', role: 'complementary', 'aria-label': 'Recette ' + R.nom },
      h('div', { class: 'rc-h' }, h('b', null, R.ico + ' ' + R.nom), h('button', { class: 'tb', title: 'Réduire', onclick: () => carteR.classList.toggle('reduit') }, '–'), h('button', { class: 'tb', title: 'Fermer la recette', onclick: () => { carteR.remove(); carteR = null; recette = null; } }, '✕')),
      h('div', { class: 'rc-barre' }, h('i')), h('ol', { class: 'rc-liste' }));
    document.body.appendChild(carteR);
    majRecette();
  };
  BB.on('projet', BB.debounce(majRecette, 250));
  BB.on('selection', BB.debounce(majRecette, 250));
  BB.on('onglet', () => majRecette());

  /* ---------- glossaire ---------- */
  Tu.GLOSSAIRE = [
    ['Timeline', 'La frise du montage : le temps va de gauche à droite, les pistes s’empilent de haut en bas.'],
    ['Piste', 'Une ligne de la timeline. Les pistes vidéo du haut passent devant celles du bas.'],
    ['Clip / plan', 'Un morceau de média posé sur la timeline. Un plan = ce que filme la caméra sans couper.'],
    ['Rush', 'Une vidéo brute, telle que filmée, avant montage.'],
    ['Tête de lecture', 'Le trait rose : la position actuelle dans le montage.'],
    ['Couper (cut)', 'Séparer un clip en deux à la tête de lecture (touche S).'],
    ['Rogner (trim)', 'Raccourcir le début ou la fin d’un clip en tirant ses bords.'],
    ['Ripple', 'Supprimer un clip en refermant le trou : tout ce qui suit recule (Maj + Suppr).'],
    ['Raccord', 'Le passage d’un plan au suivant. Une transition adoucit le raccord.'],
    ['Transition', 'Effet entre deux plans : fondu, glissement, cercle…'],
    ['Fondu', 'Apparition ou disparition progressive (de l’image ou du son).'],
    ['Image clé (keyframe)', 'Une valeur fixée à un instant précis. Entre deux images clés, Bobine calcule l’animation.'],
    ['Courbe (easing)', 'La façon d’aller d’une image clé à l’autre : linéaire, douce, rebond…'],
    ['Incrustation / fond vert (chroma key)', 'Rendre transparente une couleur (souvent le vert) pour placer un personnage sur un autre décor.'],
    ['Masque', 'Une forme qui ne garde qu’une partie de l’image (rectangle, ellipse), avec des bords adoucis.'],
    ['PiP (picture-in-picture)', 'Une petite vidéo dans un coin, par-dessus une autre.'],
    ['Mode de fusion', 'La façon dont un calque se mélange à ceux du dessous : écran, produit, incrustation…'],
    ['Look / LUT', 'Un réglage de couleurs tout prêt qui donne une ambiance (ciné, vintage…).'],
    ['Étalonnage', 'Régler les couleurs : luminosité, contraste, saturation, température.'],
    ['Ken Burns', 'Un zoom ou un panoramique lent sur une photo pour lui donner vie.'],
    ['Ratio', 'La forme de l’image : 16:9 (horizontal), 9:16 (vertical), 1:1 (carré).'],
    ['Zones de sécurité', 'Les bords où le texte risque d’être caché (par l’interface d’une appli ou une télé).'],
    ['FPS (images/s)', 'Le nombre d’images par seconde : 24 (cinéma), 30 (web), 60 (fluide, jeux).'],
    ['Résolution', 'Le nombre de pixels : 720p = 1280×720, 1080p = 1920×1080.'],
    ['Codec', 'La méthode de compression : H.264 pour la vidéo, AAC pour le son.'],
    ['Conteneur', 'Le format du fichier qui range vidéo et son ensemble : MP4, WebM…'],
    ['Débit (bitrate)', 'La quantité de données par seconde : plus il est haut, plus c’est beau et lourd.'],
    ['BPM', 'Battements par minute : la vitesse d’une musique.'],
    ['Ducking', 'Baisser automatiquement la musique quand quelqu’un parle.'],
    ['Voix off', 'Une voix enregistrée par-dessus les images.'],
    ['J-cut / L-cut', 'Le son du plan suivant commence avant l’image (J), ou le son continue après (L).'],
    ['B-roll', 'Plans d’illustration montés par-dessus une interview ou une voix off.'],
    ['Arrêt sur image', 'Figer une image pendant quelques secondes.'],
    ['Lower third (bandeau)', 'Le nom et le rôle d’une personne affichés en bas de l’écran.']
  ];

  /* ---------- fenêtre des tutos ---------- */
  Tu.ouvrir = function (sec) {
    const p = prog();
    const nR = Object.keys(Tu.RECETTES).length, nM = Object.keys(Tu.MINIS).length;
    const faits = (p.tour ? 1 : 0) + Object.values(p.minis).filter(Boolean).length + Object.values(p.recettes).filter(r => r && r.fini).length, total = 1 + nM + nR;
    const corps = h('div', { class: 'tuto-c' });
    const onglets = h('div', { class: 'seg' });
    const SECS = {
      depart: () => [
        h('div', { class: 'tuto-hero' }, h('b', null, '🎓 Apprendre Bobine'), h('p', null, 'Progression : ' + faits + ' / ' + total), h('div', { class: 'rc-barre' }, h('i', { style: { width: Math.round(faits / total * 100) + '%' } }))),
        h('button', { class: 'carte-tuto' + (p.tour ? ' fait' : ''), onclick: () => { m.fermer(); Tu.tour(); } }, h('b', null, (p.tour ? '✓ ' : '') + '🧭 Visite guidée'), h('small', null, '13 étapes sur la vraie interface — 1 minute')),
        h('button', { class: 'carte-tuto', onclick: async () => { m.fermer(); await BB.Projet.demo(); } }, h('b', null, '🎬 Charger le projet de démo'), h('small', null, 'Un montage complet à explorer et modifier'))],
      recettes: () => [h('p', { class: 'aide' }, 'Une liste d’étapes qui se cochent toute seule pendant que tu travailles. « Montre-moi » t’indique où cliquer.'),
        ...Object.entries(Tu.RECETTES).map(([k, R]) => { const r = p.recettes[k] || {}; const n = (r.faites || []).length; return h('button', { class: 'carte-tuto' + (r.fini ? ' fait' : ''), onclick: () => { m.fermer(); Tu.recette(k); } }, h('b', null, (r.fini ? '✓ ' : '') + R.ico + ' ' + R.nom), h('small', null, R.desc + ' · ' + n + '/' + R.etapes.length)); })],
      minis: () => Object.entries(Tu.MINIS).map(([k, M]) => h('button', { class: 'carte-tuto' + (p.minis[k] ? ' fait' : ''), onclick: () => { m.fermer(); Tu.mini(k); } }, h('b', null, (p.minis[k] ? '✓ ' : '') + M.nom), h('small', null, M.etapes.length + ' étapes'))),
      glossaire: () => {
        const q = h('input', { class: 'champ', placeholder: 'Chercher un mot…', 'aria-label': 'Chercher dans le glossaire' });
        const dl = h('dl', { class: 'glossaire' });
        const remplir = () => { dl.innerHTML = ''; const s = q.value.toLowerCase(); Tu.GLOSSAIRE.filter(([a, b]) => !s || (a + b).toLowerCase().includes(s)).forEach(([a, b]) => dl.append(h('dt', null, a), h('dd', null, b))); };
        q.oninput = remplir; remplir();
        return [q, dl];
      }
    };
    const aller = k => { corps.innerHTML = ''; corps.append(...SECS[k]()); onglets.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.k === k)); };
    [['depart', 'Démarrer'], ['recettes', 'Recettes'], ['minis', 'Mini-tutos'], ['glossaire', 'Glossaire']].forEach(([k, n]) => onglets.appendChild(h('button', { 'data-k': k, onclick: () => aller(k) }, n)));
    const m = BB.modal({ titre: 'Tutos & aide', large: true, cls: 'modal-tuto', corps: [onglets, corps] });
    aller(sec || 'depart');
  };
  Tu.init = function () {
    BB.on('tuto', () => { const p = prog(); const b = BB.$('#btnTutos'); if (b) b.classList.toggle('neuf', !p.tour); });
    BB.emit('tuto');
  };
})();
