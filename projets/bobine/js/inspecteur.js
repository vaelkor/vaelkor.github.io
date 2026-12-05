/* Bobine — inspecteur (panneau de droite) : transformations, images clés, texte, couleur, effets, vitesse, audio */
(function () {
  'use strict';
  const BB = window.BB, h = BB.h;
  const I = BB.Inspecteur = { onglet: 'clip' };
  let maj = [], clipId = null, corps = null;

  const pct = k => BB.PROPS[k] && BB.PROPS[k].u === '%';
  function fmtVal(k, v) {
    if (pct(k)) return Math.round(v * 100) + ' %';
    const P = BB.PROPS[k]; if (!P) return String(v);
    if (P.u === '×') return v.toFixed(2) + '×';
    if (P.u === '°') return Math.round(v) + '°';
    if (P.u === 'px') return Math.round(v) + ' px';
    return (v > 0 ? '+' : '') + Math.round(v * 100);
  }
  const tl = c => BB.Player.t - c.start;
  const dansClip = c => BB.Player.t >= c.start - 1e-6 && BB.Player.t <= c.start + c.dur + 1e-6;

  /* curseur de propriété avec bouton d'image clé */
  function prop(c, k, o) {
    o = o || {};
    const P = BB.PROPS[k];
    const r = h('input', { type: 'range', min: o.min != null ? o.min : P.min, max: o.max != null ? o.max : P.max, step: P.pas, 'aria-label': P.nom });
    const out = h('output', { title: 'Double-clic pour saisir une valeur' });
    const kfb = h('button', { class: 'kf-b', title: 'Image clé (animer cette propriété)', 'aria-label': 'Image clé ' + P.nom });
    const reset = () => BB.edit(P.nom, () => { if (BB.hasKf(c, k)) { delete c.kf[k]; } c.p[k] = P.def; });
    const lab = h('span', { class: 'sl-lab', title: 'Double-clic : réinitialiser', ondblclick: reset }, P.nom);
    r.addEventListener('pointerdown', () => { BB.geste = (BB.geste || 0) + 1; });
    r.addEventListener('keydown', () => { BB.geste = (BB.geste || 0) + 1; });
    r.addEventListener('input', () => {
      if (BB.hasKf(c, k) && !dansClip(c)) { BB.toast('Place la tête de lecture dans le clip pour poser une image clé', 'warn', 1800); }
      BB.edit(P.nom, () => BB.setProp(c, k, +r.value), 'drag-sl-' + k);
    });
    out.addEventListener('dblclick', async () => {
      const cur = BB.pv(c, k, tl(c));
      const v = await BB.demande(P.nom, pct(k) ? Math.round(cur * 100) : +cur.toFixed(2), pct(k) ? 'Valeur en %' : 'Valeur');
      if (v != null && isFinite(parseFloat(v))) BB.edit(P.nom, () => BB.setProp(c, k, BB.clamp(pct(k) ? parseFloat(v) / 100 : parseFloat(v), +r.min, +r.max)));
    });
    kfb.addEventListener('click', () => {
      if (!dansClip(c)) { BB.toast('Place la tête de lecture dans le clip', 'warn'); return; }
      const l = tl(c), cur = BB.pv(c, k, l);
      BB.edit('Image clé', () => {
        if (!BB.hasKf(c, k)) { BB.setKf(c, k, l, cur); if (l > 0.05) { /* première image clé */ } }
        else if (BB.kfAt(c, k, l)) { c.kf[k] = c.kf[k].filter(f => f !== BB.kfAt(c, k, l)); if (!c.kf[k].length) { delete c.kf[k]; c.p[k] = cur; } }
        else BB.setKf(c, k, l, cur);
      });
      BB.emit('action', 'kf');
    });
    const up = () => {
      const v = BB.pv(c, k, tl(c));
      if (document.activeElement !== r) r.value = v;
      BB.majRange(r);
      out.textContent = fmtVal(k, v);
      const anim = BB.hasKf(c, k), ici = anim && BB.kfAt(c, k, tl(c));
      kfb.className = 'kf-b' + (anim ? ' anim' : '') + (ici ? ' ici' : '');
    };
    maj.push(up); up();
    return h('div', { class: 'slider kf' + (o.cls ? ' ' + o.cls : '') }, lab, r, out, o.sansKf ? h('span') : kfb);
  }
  /* curseur simple sur un objet */
  function slide(nom, obj, k, min, max, pas, fmt, label) {
    const r = h('input', { type: 'range', min, max, step: pas, 'aria-label': nom });
    const out = h('output');
    r.addEventListener('pointerdown', () => { BB.geste = (BB.geste || 0) + 1; });
    r.addEventListener('input', () => BB.edit(nom, () => { obj()[k] = +r.value; }, 'drag-s-' + k + nom));
    const up = () => { const o = obj(); if (!o) return; if (document.activeElement !== r) r.value = o[k]; BB.majRange(r); out.textContent = fmt ? fmt(o[k]) : o[k]; };
    maj.push(up); up();
    return h('div', { class: 'slider' }, h('span', { class: 'sl-lab' }, label || nom), r, out);
  }
  function tog(nom, obj, k, apres) {
    const i = h('input', { type: 'checkbox', onchange: e => { BB.edit(nom, () => { obj()[k] = e.target.checked; if (apres) apres(e.target.checked); }); } });
    maj.push(() => { i.checked = !!obj()[k]; });
    i.checked = !!obj()[k];
    return h('label', { class: 'tog' }, i, nom);
  }
  function choix(nom, obj, k, opts, apres) {
    const s = h('select', { 'aria-label': nom, onchange: e => BB.edit(nom, () => { obj()[k] = e.target.value; if (apres) apres(e.target.value); }) }, ...Object.entries(opts).map(([v, n]) => h('option', { value: v }, Array.isArray(n) ? n[0] : n)));
    s.value = obj()[k];
    maj.push(() => { if (document.activeElement !== s) s.value = obj()[k]; });
    return h('label', { class: 'sel grand' }, h('span', null, nom), s);
  }
  function couleur(nom, obj, k) {
    const i = h('input', { type: 'color', 'aria-label': nom, oninput: e => BB.edit(nom, () => { obj()[k] = e.target.value; }, 'col-' + k) });
    i.value = obj()[k];
    maj.push(() => { if (document.activeElement !== i) i.value = obj()[k]; });
    return h('label', { class: 'sel coul' }, h('span', null, nom), i);
  }
  const groupe = (titre, ...kids) => h('div', { class: 'ins-g' }, titre ? h('h5', null, titre) : null, ...kids);

  /* ---------- onglets ---------- */
  function ongletClip(c) {
    const vis = c.type !== 'texte';
    return [
      barreKf(c),
      groupe('Transformation', prop(c, 'x', { min: -BB.P.w, max: BB.P.w }), prop(c, 'y', { min: -BB.P.h, max: BB.P.h }), prop(c, 'scale'), prop(c, 'rot'), prop(c, 'opacity'),
        h('div', { class: 'rangee serre' },
          h('button', { class: 'mini', onclick: () => BB.edit('Centrer', () => { BB.setProp(c, 'x', 0); BB.setProp(c, 'y', 0); }) }, 'Centrer'),
          vis ? h('button', { class: 'mini', onclick: () => BB.Cmd.pip(c) }, 'Incrustation en coin') : null,
          h('button', { class: 'mini', onclick: () => BB.edit('Réinitialiser', () => { ['x', 'y', 'scale', 'rot', 'opacity'].forEach(k => { delete c.kf[k]; delete c.p[k]; }); }) }, 'Réinitialiser'))),
      vis ? groupe('Cadrage', choix('Ajustement', () => c, 'fit', { ajuster: 'Ajuster (tout voir)', remplir: 'Remplir (recadrer)', etirer: 'Étirer' }),
        prop(c, 'cropL', { sansKf: true }), prop(c, 'cropR', { sansKf: true }), prop(c, 'cropT', { sansKf: true }), prop(c, 'cropB', { sansKf: true }),
        prop(c, 'radius'), prop(c, 'bord'), couleur('Couleur de bordure', () => c, 'bordC')) : null,
      groupe('Fusion', choix('Mode de fusion', () => c, 'blend', BB.BLENDS))
    ];
  }
  function barreKf(c) {
    const ease = h('select', { 'aria-label': 'Courbe d’animation', onchange: e => { const fs = kfsIci(); if (!fs.length) return; BB.edit('Courbe', () => fs.forEach(f => { f.e = e.target.value; })); } }, ...Object.entries(BB.EASES).map(([k, v]) => h('option', { value: k }, v.nom)));
    const info = h('span', { class: 'kf-info' });
    function tous() { const ts = new Set(); for (const k in c.kf) for (const f of c.kf[k]) ts.add(+f.t.toFixed(4)); return Array.from(ts).sort((a, b) => a - b); }
    function kfsIci() { const l = tl(c), out = []; for (const k in c.kf) { const f = BB.kfAt(c, k, l); if (f) out.push(f); } return out; }
    const nav = d => { const ts = tous(), l = tl(c); const t = d > 0 ? ts.find(x => x > l + 1e-3) : ts.reverse().find(x => x < l - 1e-3); if (t != null) { BB.Player.pause(); BB.Player.seek(c.start + t); } };
    maj.push(() => {
      const n = tous().length, ici = kfsIci();
      info.textContent = n ? n + ' image' + (n > 1 ? 's' : '') + ' clé' + (n > 1 ? 's' : '') + (ici.length ? ' · ici : ' + ici.length : '') : 'Aucune animation';
      ease.disabled = !ici.length; if (ici.length) ease.value = ici[0].e || 'douce';
    });
    return h('div', { class: 'barre-kf', 'data-tour': 'kf' }, h('button', { class: 'mini', title: 'Image clé précédente', onclick: () => nav(-1) }, '◀'), h('span', { class: 'kf-ico' }, '◆'), h('button', { class: 'mini', title: 'Image clé suivante', onclick: () => nav(1) }, '▶'), info, h('label', { class: 'sel petit' }, ease));
  }
  function ongletTexte(c) {
    const T = () => c.t;
    const ta = h('textarea', { class: 'champ ins-txt', rows: 3, 'aria-label': 'Texte', oninput: e => BB.edit('Texte', () => { c.t.txt = e.target.value; c.nom = e.target.value.slice(0, 30); }, 'txt-' + c.id) });
    ta.value = c.t.txt;
    maj.push(() => { if (document.activeElement !== ta) ta.value = c.t.txt; });
    const sous = h('input', { class: 'champ', placeholder: 'Sous-titre du bandeau', 'aria-label': 'Sous-titre', oninput: e => BB.edit('Texte', () => { c.t.sous = e.target.value; }, 'sous-' + c.id) });
    sous.value = c.t.sous || '';
    const pol = {}; BB.POLICES.forEach(([v, n]) => { pol[v] = n; }); if (!pol[c.t.police]) pol[c.t.police] = c.t.police;
    const align = h('div', { class: 'seg' }, ...[['left', 'Gauche'], ['center', 'Centre'], ['right', 'Droite']].map(([v, n]) => { const b = h('button', { onclick: () => BB.edit('Alignement', () => { c.t.align = v; }) }, n); maj.push(() => b.classList.toggle('on', c.t.align === v)); return b; }));
    return [
      groupe('Texte', ta, c.t.anim === 'bandeau' ? sous : null,
        h('div', { class: 'grille-anims' }, ...Object.entries(BB.ANIMS).map(([k, n]) => { const b = h('button', { class: 'mini', onclick: () => BB.edit('Animation', () => { c.t.anim = k; }) }, n); maj.push(() => b.classList.toggle('on', c.t.anim === k)); return b; }))),
      groupe('Style', choix('Police', T, 'police', pol), slide('Taille', T, 'taille', 12, 400, 1, v => v + ' px'),
        h('div', { class: 'rangee serre' }, couleur('Couleur', T, 'couleur'), couleur('Accent', T, 'couleur2')),
        h('div', { class: 'rangee serre' }, tog('Gras', T, 'gras'), tog('Italique', T, 'italique'), tog('MAJUSCULES', T, 'majuscules')),
        align, slide('Interligne', T, 'interligne', 0.8, 2.2, 0.05, v => (+v).toFixed(2)), slide('Espacement', T, 'espace', -10, 40, 1, v => v + ' px')),
      groupe('Contour & ombre', slide('Contour', T, 'contour', 0, 30, 1, v => v + ' px'), couleur('Couleur du contour', T, 'contourC'), slide('Ombre', T, 'ombre', 0, 1, 0.01, v => Math.round(v * 100) + ' %'), couleur('Couleur d’ombre', T, 'ombreC')),
      groupe('Fond', tog('Boîte de fond', T, 'fond'), couleur('Couleur du fond', T, 'fondC'), slide('Opacité', T, 'fondOp', 0, 1, 0.01, v => Math.round(v * 100) + ' %')),
      groupe('Animation', slide('Entrée', T, 'dIn', 0.05, 3, 0.05, v => (+v).toFixed(2) + ' s'), slide('Sortie', T, 'dOut', 0.05, 3, 0.05, v => (+v).toFixed(2) + ' s'))
    ];
  }
  function ongletCouleur(c) {
    const looks = {}; for (const k in BB.LOOKS) looks[k] = BB.LOOKS[k].nom;
    return [
      groupe('Look', choix('Look', () => c, 'look', looks), prop(c, 'lookAmt')),
      groupe('Réglages', prop(c, 'lum'), prop(c, 'contraste'), prop(c, 'sat'), prop(c, 'temp'), prop(c, 'teinte'),
        h('button', { class: 'mini', onclick: () => BB.edit('Couleur', () => { ['lum', 'contraste', 'sat', 'temp', 'teinte'].forEach(k => { delete c.p[k]; delete c.kf[k]; }); c.look = 'aucun'; }) }, 'Réinitialiser la couleur'))
    ];
  }
  function ongletEffets(c) {
    const vis = c.type !== 'texte';
    const ch = () => c.chroma, mq = () => c.masque;
    const pip = h('button', { class: 'mini', title: 'Clique ensuite dans l’aperçu sur la couleur du fond', onclick: () => pipette(c) }, '💧 Pipette');
    return [
      groupe('Effets', prop(c, 'flou'), prop(c, 'nettete'), prop(c, 'vignette'), prop(c, 'grain'), prop(c, 'vhs'), prop(c, 'aberr'), prop(c, 'pixel'), prop(c, 'glitch'), prop(c, 'shake'),
        vis ? choix('Miroir', () => c, 'miroir', BB.MIROIRS) : null),
      vis ? groupe('Ken Burns (zoom lent)', choix('Mouvement', () => c, 'kb', { non: 'Aucun', zoomin: 'Zoom avant', zoomout: 'Zoom arrière', gauche: 'Panoramique ←', droite: 'Panoramique →' }), prop(c, 'kbAmt', { sansKf: true })) : null,
      vis ? h('div', { class: 'ins-g', 'data-tour': 'chroma' }, h('h5', null, 'Fond vert (incrustation)'), tog('Activer l’incrustation', ch, 'on'),
        h('div', { class: 'rangee serre' }, couleur('Couleur à retirer', ch, 'couleur'), pip),
        slide('Tolérance', ch, 'seuil', 0, 1, 0.01, v => Math.round(v * 100) + ' %'), slide('Douceur', ch, 'douceur', 0, 1, 0.01, v => Math.round(v * 100) + ' %'), slide('Anti-débordement', ch, 'spill', 0, 1, 0.01, v => Math.round(v * 100) + ' %')) : null,
      vis ? groupe('Masque', choix('Forme', mq, 'type', { aucun: 'Aucun', rect: 'Rectangle', ellipse: 'Ellipse' }),
        slide('Centre X', mq, 'x', 0, 1, 0.005, v => Math.round(v * 100) + ' %'), slide('Centre Y', mq, 'y', 0, 1, 0.005, v => Math.round(v * 100) + ' %'),
        slide('Largeur', mq, 'w', 0.02, 1.5, 0.005, v => Math.round(v * 100) + ' %'), slide('Hauteur', mq, 'h', 0.02, 1.5, 0.005, v => Math.round(v * 100) + ' %'),
        slide('Adoucir', mq, 'plume', 0, 0.5, 0.005, v => Math.round(v * 100) + ' %'), tog('Inverser', mq, 'inverse')) : null
    ];
  }
  function ongletVitesse(c) {
    const m = BB.medias.get(c.src);
    const presets = h('div', { class: 'seg vit' }, ...[0.25, 0.5, 0.75, 1, 1.5, 2, 4].map(v => { const b = h('button', { onclick: () => BB.edit('Vitesse', () => BB.Cmd.vitesseClip(c, v)) }, String(v).replace('.', ',') + '×'); maj.push(() => b.classList.toggle('on', Math.abs(c.speed - v) < 1e-3)); return b; }));
    const r = h('input', { type: 'range', min: Math.log(0.1), max: Math.log(8), step: 0.01, 'aria-label': 'Vitesse' });
    const out = h('output');
    r.addEventListener('pointerdown', () => { BB.geste = (BB.geste || 0) + 1; });
    r.addEventListener('input', () => BB.edit('Vitesse', () => BB.Cmd.vitesseClip(c, +Math.exp(+r.value).toFixed(2)), 'drag-vit'));
    maj.push(() => { if (document.activeElement !== r) r.value = Math.log(c.speed); BB.majRange(r); out.textContent = c.speed.toFixed(2).replace('.', ',') + '×'; });
    const dur = h('p', { class: 'aide' });
    maj.push(() => { dur.textContent = 'Durée sur la timeline : ' + BB.fmtTime(c.dur, 2) + (m && m.dur ? ' · média : ' + BB.fmtTime(m.dur, 2) : ''); });
    return [
      groupe('Vitesse', presets, h('div', { class: 'slider' }, h('span', { class: 'sl-lab' }, 'Précise'), r, out), dur,
        h('p', { class: 'aide' }, 'En dessous de 1× : ralenti. Le son suit la vitesse (plus grave au ralenti).')),
      groupe('Lecture', c.type !== 'image' ? tog('Lire à l’envers', () => c, 'reverse') : null, c.type !== 'audio' ? tog('Arrêt sur image (geler)', () => c, 'freeze') : null,
        c.type !== 'audio' && c.type !== 'image' ? h('button', { class: 'mini', onclick: BB.Cmd.arretImage }, 'Insérer un arrêt sur image de 2 s à la tête de lecture') : null)
    ];
  }
  function ongletAudio(c) {
    const E = () => c.eq;
    const roles = { auto: 'Automatique', voix: 'Voix (fait baisser la musique)', musique: 'Musique (baisse sous les voix)', effet: 'Effet sonore (ne bouge pas)' };
    return [
      groupe('Volume', prop(c, 'vol'), slide('Fondu d’entrée', () => c, 'fadeIn', 0, Math.min(10, c.dur / 2), 0.05, v => (+v).toFixed(2) + ' s'), slide('Fondu de sortie', () => c, 'fadeOut', 0, Math.min(10, c.dur / 2), 0.05, v => (+v).toFixed(2) + ' s'),
        c.type === 'video' ? h('div', { class: 'rangee serre' }, tog('Couper le son de ce clip', () => c, 'muetAudio'), h('button', { class: 'mini', onclick: BB.Cmd.detacherAudio }, 'Détacher l’audio')) : null),
      groupe('Égaliseur', slide('Graves', E, 'grave', -15, 15, 0.5, v => (v > 0 ? '+' : '') + v + ' dB'), slide('Médiums', E, 'medium', -15, 15, 0.5, v => (v > 0 ? '+' : '') + v + ' dB'), slide('Aigus', E, 'aigu', -15, 15, 0.5, v => (v > 0 ? '+' : '') + v + ' dB'),
        slide('Coupe-bas', E, 'passeHaut', 0, 400, 5, v => v > 0 ? v + ' Hz' : 'off'), tog('Réduction de bruit (souffle, vent)', E, 'debruit')),
      groupe('Ducking', choix('Rôle', () => c, 'role', roles))
    ];
  }

  /* pipette pour le fond vert */
  function pipette(c) {
    const ov = BB.$('#vueOv');
    BB.toast('Clique sur la couleur du fond dans l’aperçu', '', 2500);
    document.body.classList.add('pipette');
    const f = e => {
      e.stopPropagation(); e.preventDefault();
      ov.removeEventListener('pointerdown', f, true); document.body.classList.remove('pipette');
      const R = BB.Player.rendu(), gl = R.compo.gl;
      const avant = c.chroma.on; c.chroma.on = false;
      R.dessiner(BB.Player.t);
      const r = ov.getBoundingClientRect(), x = Math.floor((e.clientX - r.left) / r.width * R.w), y = Math.floor((1 - (e.clientY - r.top) / r.height) * R.h);
      let hex = '#00d24a';
      if (gl) { const px = new Uint8Array(4); gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.readPixels(x, y, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px); hex = '#' + [px[0], px[1], px[2]].map(v => v.toString(16).padStart(2, '0')).join(''); }
      else { const d = R.compo.g.getImageData(x, R.h - y, 1, 1).data; hex = '#' + [d[0], d[1], d[2]].map(v => v.toString(16).padStart(2, '0')).join(''); }
      c.chroma.on = avant;
      BB.edit('Pipette', () => { c.chroma.couleur = hex; c.chroma.on = true; });
      BB.toast('Couleur ' + hex + ' retirée', 'ok', 1400);
    };
    ov.addEventListener('pointerdown', f, true);
  }

  function ongletTransition(c) {
    const T = () => c.transIn;
    const prev = BB.ops.precedent(c);
    return [
      h('div', { class: 'ins-titre' }, h('b', null, 'Transition'), h('small', null, prev ? 'entre « ' + (prev.nom || 'plan') + ' » et « ' + (c.nom || 'plan') + ' »' : 'en entrée de « ' + (c.nom || 'plan') + ' » (depuis le fond)')),
      groupe('Type', h('div', { class: 'grille-anims' }, ...Object.keys(BB.TRANSITIONS).map(k => { const b = h('button', { class: 'mini', onclick: () => BB.edit('Transition', () => { c.transIn.type = k; }) }, BB.TRANSITIONS[k].nom); maj.push(() => b.classList.toggle('on', c.transIn && c.transIn.type === k)); return b; }))),
      groupe('Réglages', slide('Durée', T, 'dur', 0.1, Math.min(4, c.dur), 0.05, v => (+v).toFixed(2) + ' s'),
        choix('Direction', T, 'dir', { gauche: 'Vers la gauche', droite: 'Vers la droite', haut: 'Vers le haut', bas: 'Vers le bas' })),
      h('button', { class: 'btn danger large', onclick: () => { BB.edit('Supprimer la transition', () => { c.transIn = null; }); BB.selTrans = null; BB.emit('selection'); } }, 'Supprimer la transition')
    ];
  }

  function vueVide() {
    const P = BB.P, n = BB.allClips().length;
    return [
      h('div', { class: 'ins-vide' },
        h('div', { class: 'ins-vide-ico' }, BB.svg('M4 4h16v16H4zM9 9l6 3-6 3z')),
        h('b', null, 'Aucun clip sélectionné'),
        h('p', null, 'Clique sur un clip de la timeline ou directement dans l’image pour régler sa position, ses couleurs, ses effets, sa vitesse et son son.'),
        h('div', { class: 'ins-stats' },
          h('div', null, h('b', null, P.ratio), h('small', null, 'format')), h('div', null, h('b', null, P.fps), h('small', null, 'images/s')),
          h('div', null, h('b', null, BB.fmtTime(BB.duree(), 1)), h('small', null, 'durée')), h('div', null, h('b', null, n), h('small', null, 'clips'))),
        h('div', { class: 'col-btn' }, h('button', { class: 'btn large', onclick: () => BB.Tuto.ouvrir() }, '🎓 Tutos & recettes'), h('button', { class: 'btn large', onclick: () => BB.App.raccourcis() }, '⌨️ Raccourcis clavier')))
    ];
  }

  function construire() {
    maj = [];
    corps = BB.$('#insCorps'); const tabs = BB.$('#insTabs');
    corps.innerHTML = ''; tabs.innerHTML = '';
    const sel = BB.selClips();
    if (BB.selTrans) { const c = BB.clip(BB.selTrans); if (c && c.transIn) { clipId = 'T' + c.id; corps.append(...ongletTransition(c)); BB.$('#insTitre').textContent = 'Transition'; return; } }
    if (!sel.length) { clipId = null; BB.$('#insTitre').textContent = 'Propriétés'; corps.append(...vueVide()); return; }
    if (sel.length > 1) {
      clipId = 'multi'; BB.$('#insTitre').textContent = sel.length + ' clips';
      corps.append(h('div', { class: 'ins-vide' }, h('b', null, sel.length + ' clips sélectionnés'), h('p', null, 'Les looks, effets, vitesses et suppressions s’appliquent à tous.'),
        h('div', { class: 'col-btn' },
          h('button', { class: 'btn large', onclick: BB.Cmd.dupliquer }, 'Dupliquer'), h('button', { class: 'btn large', onclick: () => BB.Smart.couperRythme() }, 'Couper sur les temps'),
          h('button', { class: 'btn large', onclick: () => BB.Smart.monterRythme() }, 'Monter sur le rythme'), h('button', { class: 'btn large danger', onclick: () => BB.Cmd.supprimer(false) }, 'Supprimer'))));
      return;
    }
    const c = sel[0]; clipId = c.id;
    const m = BB.medias.get(c.src);
    const audio = c.type === 'audio' || (c.type === 'video' && m && m.hasAudio);
    const ongs = c.type === 'texte' ? [['texte', 'Texte'], ['clip', 'Position'], ['effets', 'Effets'], ['couleur', 'Couleur']]
      : c.type === 'audio' ? [['audio', 'Audio'], ['vitesse', 'Vitesse']]
        : [['clip', 'Position'], ['couleur', 'Couleur'], ['effets', 'Effets'], ['vitesse', 'Vitesse']].concat(audio ? [['audio', 'Audio']] : []);
    if (!ongs.some(o => o[0] === I.onglet)) I.onglet = ongs[0][0];
    ongs.forEach(([k, n]) => tabs.appendChild(h('button', { class: I.onglet === k ? 'on' : '', 'data-tour': 'ins-' + k, onclick: () => { I.onglet = k; construire(); BB.Player.dirty = true; } }, n)));
    BB.$('#insTitre').textContent = c.type === 'texte' ? 'Titre' : (c.nom || (m ? m.nom : 'Clip'));
    corps.appendChild(h('div', { class: 'ins-titre' }, h('b', null, { video: 'Vidéo', image: 'Image', anim: 'GIF animé', gen: 'Scène animée', audio: 'Son', texte: 'Texte' }[c.type]), h('small', { class: 'ins-tc' })));
    maj.push(() => { const s = BB.$('.ins-tc'); if (s) s.textContent = BB.fmtTC(c.start, BB.P.fps) + ' → ' + BB.fmtTC(c.start + c.dur, BB.P.fps) + ' (' + BB.fmtTime(c.dur, 2) + ')'; });
    const F = { clip: ongletClip, texte: ongletTexte, couleur: ongletCouleur, effets: ongletEffets, vitesse: ongletVitesse, audio: ongletAudio };
    corps.append(...F[I.onglet](c).filter(Boolean));
    maj.forEach(f => f());
  }
  function rafraichir() {
    const sel = BB.selClips();
    const id = BB.selTrans ? 'T' + BB.selTrans : !sel.length ? null : sel.length > 1 ? 'multi' : sel[0].id;
    if (id !== clipId) { construire(); return; }
    if (clipId && clipId !== 'multi' && !clipId.startsWith('T')) { const c = BB.clip(clipId); if (!c) { construire(); return; } }
    if (clipId && clipId.startsWith('T')) { const c = BB.clip(clipId.slice(1)); if (!c || !c.transIn) { BB.selTrans = null; construire(); return; } }
    if (!clipId) { construire(); return; }
    maj.forEach(f => { try { f(); } catch (e) { } });
  }
  I.ouvrir = function (onglet) { if (onglet) I.onglet = onglet; construire(); document.body.classList.add('ins-ouvert'); BB.emit('inspecteur'); };
  I.focusTexte = function () { I.onglet = 'texte'; construire(); document.body.classList.add('ins-ouvert'); const t = BB.$('.ins-txt'); if (t) { t.focus(); t.select(); } };
  I.init = function () {
    BB.on('selection', construire);
    BB.on('projet', rafraichir);
    BB.on('selection-props', rafraichir);
    const tmp = BB.debounce(() => { if (clipId && clipId !== 'multi') rafraichir(); }, 60);
    BB.on('temps', () => { if (!BB.Player.playing) tmp(); });
    BB.on('lecture', on => { if (!on) tmp(); });
    construire();
  };
})();
