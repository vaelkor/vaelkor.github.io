/* ================================================================================================
   PAVILLON 13 — zone ACCUEIL (le hub) : hall d'entrée, réception, salle d'attente, admissions,
   vestiaire du personnel, couloir des ascenseurs, lingerie, galerie des portraits, palier du sous-sol.
   Énigmes : L'appel de minuit (téléphone + registre + tableau des clés), L'heure qui saigne (3 horloges),
   Le lustre (coopératif, ou pied-de-biche en solo). Finale : la grande grille aux 3 sceaux.
   Ce fichier fournit aussi window.PAV13 : des modèles procéduraux de repli pour les noms d'assets
   Blender (machine_ecrire, telephone_cadran, ...) tant que le manifest ne les contient pas.
   Coordonnées locales = globales (origine (0,0)). Voir C:\projets\pavillon\API.md.
   ================================================================================================ */
{ const PI = Math.PI;

/* ---------------------------------------------------------------------------------------------
   PAV13 : outils partagés par les zones accueil et aileA (côté client uniquement, dans preparer)
   --------------------------------------------------------------------------------------------- */
window.PAV13 = window.PAV13 || (() => {
  const MC = {};
  const P = {
    /* matériau simple mis en cache */
    m(T, c, r = .7, me = 0, e = 0, extra) { const k = c + '|' + r + '|' + me + '|' + e + '|' + (extra ? JSON.stringify(extra) : ''); return MC[k] || (MC[k] = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: me, emissive: e || 0x000000 }, extra || {}))); },
    bx(T, g, w, h, d, x, y, z, m, ry = 0) { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.y = ry; o.castShadow = o.receiveShadow = true; g.add(o); return o; },
    cy(T, g, r1, r2, h, x, y, z, m, s = 12, rx = 0, rz = 0) { const o = new T.Mesh(new T.CylinderGeometry(r1, r2, h, s), m); o.position.set(x, y, z); o.rotation.x = rx; o.rotation.z = rz; o.castShadow = o.receiveShadow = true; g.add(o); return o; },
    tex(T, w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; t.userData = { canvas: c }; return t; },
    /* une phase de lune (k = 0 nouvelle … 4 pleine … 7 dernier croissant) dessinée dans un canvas */
    lune(c, cx, cy, r, k, clair = '#efe6c4', sombre = '#191714') {
      c.fillStyle = sombre; c.beginPath(); c.arc(cx, cy, r, 0, 2 * PI); c.fill(); if (k === 0) { c.strokeStyle = '#555'; c.lineWidth = 2; c.stroke(); return; }
      c.fillStyle = clair; if (k === 4) { c.beginPath(); c.arc(cx, cy, r, 0, 2 * PI); c.fill(); return; }
      const crois = k < 4, t = (crois ? k : 8 - k) / 4; c.beginPath(); if (crois) c.arc(cx, cy, r, -PI / 2, PI / 2, false); else c.arc(cx, cy, r, PI / 2, 3 * PI / 2, false); c.closePath(); c.fill();
      const rx = r * Math.abs(2 * t - 1); if (rx > .5) { c.fillStyle = t < .5 ? sombre : clair; c.beginPath(); c.ellipse(cx, cy, rx, r, 0, 0, 2 * PI); c.fill(); }
      c.strokeStyle = 'rgba(0,0,0,.35)'; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, r, 0, 2 * PI); c.stroke(); },
    PHASES: ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'],
    NOMS_PHASES: ['nouvelle lune', 'premier croissant', 'premier quartier', 'gibbeuse croissante', 'pleine lune', 'gibbeuse décroissante', 'dernier quartier', 'dernier croissant'],
    /* une silhouette humaine sombre (fantômes, reflets, silhouettes derrière les draps) */
    silhouette(T, coul = '#050505', op = 1) { const g = new T.Group(), m = new T.MeshBasicMaterial({ color: coul, transparent: op < 1, opacity: op, fog: true });
      const corps = new T.Mesh(new T.CylinderGeometry(.2, .26, 1.25, 10), m); corps.position.y = .95; g.add(corps);
      const tete = new T.Mesh(new T.SphereGeometry(.15, 12, 10), m); tete.position.y = 1.72; tete.scale.y = 1.15; g.add(tete);
      for (const s of [-1, 1]) { const b = new T.Mesh(new T.CylinderGeometry(.05, .045, .8, 6), m); b.position.set(s * .26, 1.05, 0); b.rotation.z = s * .08; g.add(b); const j = new T.Mesh(new T.CylinderGeometry(.07, .06, .7, 6), m); j.position.set(s * .1, .35, 0); g.add(j); }
      return g; },
    texte(T, lignes, o = {}) { const w = o.w || 512, h = o.h || 256; return P.tex(T, w, h, (c) => { c.fillStyle = o.fond || '#d8cfb4'; c.fillRect(0, 0, w, h); c.fillStyle = o.coul || '#222'; c.textAlign = 'center'; c.textBaseline = 'middle';
      const L = [].concat(lignes); L.forEach((l, i) => { c.font = (i === 0 ? 'bold ' : '') + (o.taille || 40) + 'px ' + (o.police || 'Georgia, serif'); c.fillText(l, w / 2, h / 2 + (i - (L.length - 1) / 2) * (o.taille || 40) * 1.3); }); }); },
  };
  const { m, bx, cy } = P;
  /* modèles de repli : (T, g, o, R) — origine au sol (ou au pied du mur), face avant vers -z (convention du moteur) */
  P.MODELES = {
    comptoir_accueil: 'comptoir', bureau_admin: 'bureau', etagere_archives: 'etagere', fauteuil_roulant: 'fauteuil', lit_hopital: 'lit', armoire_metal: 'armoire',
    chariot_instruments: 'chariot', radio_ancienne: 'radio', magnetophone: 'magneto', digicode: 'clavier', dossier_patient: 'dossier', cle_laiton: 'cle', levier_mural: 'levier',
    horloge_murale: 'horloge', dessin_enfant: 'dessin', cle_fer: 'cle', trousseau: 'cle', fusible: 'fusible', lampe_uv: 'uv', pied_de_biche: 'pied', piles: 'piles', seringue_adrenaline: 'seringue',
    classeur_tiroirs(T, g) { const me = m(T, '#59605a', .55, .45), f = m(T, '#3d433f', .6, .4), ch = m(T, '#c8c4b0', .3, .8); bx(T, g, .5, 1.35, .6, 0, .675, 0, me);
      for (let i = 0; i < 4; i++) { bx(T, g, .46, .3, .02, 0, .2 + i * .325, -.305, f); bx(T, g, .12, .025, .03, 0, .3 + i * .325, -.325, ch); bx(T, g, .08, .04, .005, 0, .25 + i * .325, -.318, m(T, '#e8e0c8', .9)); } },
    machine_ecrire(T, g) { const n = m(T, '#1d2420', .35, .5), ch = m(T, '#bdb7a5', .3, .85), pap = m(T, '#ece6d2', .95);
      bx(T, g, .44, .1, .34, 0, .05, 0, n); const pente = bx(T, g, .4, .05, .2, 0, .12, -.06, n); pente.rotation.x = -.35;
      for (let r = 0; r < 4; r++) for (let k = 0; k < 10; k++) cy(T, g, .011, .011, .02, -.17 + k * .038 + r * .008, .115 + r * .022, -.14 + r * .045, m(T, '#e8e2d0', .4), 8);
      cy(T, g, .03, .03, .5, 0, .19, .1, m(T, '#151515', .5), 14, 0, PI / 2); cy(T, g, .022, .022, .04, .27, .19, .1, ch, 10, 0, PI / 2); bx(T, g, .06, .015, .015, -.29, .22, .1, ch);
      const f = bx(T, g, .22, .2, .003, 0, .3, .12, pap); f.rotation.x = -.12; f.name = 'feuille'; bx(T, g, .36, .07, .06, 0, .16, .16, n); },
    telephone_cadran(T, g) { const b = m(T, '#0e0e0f', .25, .1), ch = m(T, '#d9d2bd', .35, .5); bx(T, g, .22, .08, .18, 0, .04, 0, b); const f = bx(T, g, .2, .05, .1, 0, .095, -.035, b); f.rotation.x = -.5;
      const d = cy(T, g, .055, .055, .012, 0, .11, -.06, ch, 20, -.5 - PI / 2); d.rotation.x = PI / 2 - .5; const d2 = cy(T, g, .03, .03, .016, 0, .112, -.062, b, 16); d2.rotation.x = PI / 2 - .5;
      const c = new T.Group(); c.name = 'combine'; c.position.set(0, .14, .02); g.add(c); cy(T, c, .018, .018, .22, 0, 0, 0, b, 8, 0, PI / 2); for (const s of [-1, 1]) cy(T, c, .03, .025, .05, s * .1, -.02, 0, b, 10); },
    tableau_cles(T, g, o) { const bois = m(T, '#5a3b24', .75), t = P.tex(T, 384, 256, (c, w, h) => { c.fillStyle = '#6b4a2e'; c.fillRect(0, 0, w, h); c.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = 0; i < 30; i++) { c.beginPath(); c.moveTo(0, i * 9); c.bezierCurveTo(w / 3, i * 9 + 6, w / 2, i * 9 - 4, w, i * 9 + 3); c.stroke(); }
      c.fillStyle = '#e9dfc0'; c.font = 'bold 22px Georgia'; c.textAlign = 'center'; for (let i = 0; i < 30; i++) c.fillText(String(i + 1), 34 + (i % 6) * 63, 34 + Math.floor(i / 6) * 48); c.fillStyle = '#d8cc9c'; c.font = 'bold 16px Georgia'; c.fillText('CLÉS — SERVICE DE NUIT', w / 2, h - 10); });
      bx(T, g, 1.2, .8, .03, 0, 0, 0, m(T, '#fff', .8, 0, 0, { map: t })); const lait = m(T, '#b59a4a', .35, .85), crochet = m(T, '#999', .4, .8);
      const rg = (o?.param?.graine || 7) >>> 0; let s = rg; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 30; i++) { const x = -.6 + .089 + (i % 6) * .197, y = .4 - .14 - Math.floor(i / 6) * .15; cy(T, g, .006, .006, .04, x, y - .015, -.03, crochet, 6, PI / 2);
        if (rnd() < .8) { bx(T, g, .018, .07, .004, x, y - .06, -.045, lait).rotation.z = (rnd() - .5) * .3; const a = new T.Mesh(new T.TorusGeometry(.014, .004, 5, 10), lait); a.position.set(x, y - .022, -.045); g.add(a); } }
      g.children.forEach(c => c.position.y += .4); },
    projecteur_diapos(T, g) { const c = m(T, '#cdbf9e', .5, .2), n = m(T, '#1a1a1a', .4, .3); bx(T, g, .3, .14, .36, 0, .07, 0, c); bx(T, g, .28, .02, .3, 0, .145, 0, n);
      cy(T, g, .045, .05, .12, 0, .09, -.23, n, 16, PI / 2); const v = cy(T, g, .036, .036, .01, 0, .09, -.295, m(T, '#88a0c0', .05, .2, 0x334466), 16, PI / 2); v.name = 'verre';
      const car = new T.Group(); car.name = 'carrousel'; car.position.set(0, .2, .02); g.add(car); cy(T, car, .14, .14, .08, 0, 0, 0, m(T, '#2a2622', .5), 24); for (let i = 0; i < 24; i++) { const a = i / 24 * 2 * PI; bx(T, car, .004, .05, .03, Math.cos(a) * .12, .03, Math.sin(a) * .12, m(T, '#ddd', .8), -a); } car.visible = false; },
    coffre_mural(T, g) { const a = m(T, '#2b2f31', .35, .8), ch = m(T, '#bba870', .3, .9); bx(T, g, .6, .6, .06, 0, .3, .0, m(T, '#1a1c1d', .5, .7));
      const p = new T.Group(); p.name = 'porte'; p.position.set(-.27, .3, -.035); g.add(p); bx(T, p, .54, .54, .05, .27, 0, 0, a); const d = cy(T, p, .07, .07, .03, .27, .05, -.035, ch, 24, PI / 2); d.name = 'cadran'; bx(T, p, .14, .025, .03, .27, -.13, -.04, ch); bx(T, p, .03, .5, .02, .5, 0, -.03, m(T, '#111', .5, .6)); },
    sceau_lune(T, g) { const bois = m(T, '#3b2416', .55), cire = m(T, '#8a0c0c', .38, 0, 0x2a0000);
      bx(T, g, .5, .9, .5, 0, .45, 0, bois); bx(T, g, .56, .05, .56, 0, .92, 0, m(T, '#2a170c', .5)); const tx = P.tex(T, 256, 256, (c, w) => { c.fillStyle = '#7c0a0a'; c.beginPath(); c.arc(128, 128, 124, 0, 2 * PI); c.fill(); c.fillStyle = '#a5201a'; c.beginPath(); c.arc(128, 128, 96, 0, 2 * PI); c.fill(); c.fillStyle = '#5c0606'; c.beginPath(); c.arc(128, 128, 70, 0, 2 * PI); c.fill(); c.fillStyle = '#a5201a'; c.beginPath(); c.arc(152, 112, 64, 0, 2 * PI); c.fill(); c.fillStyle = '#e0b0a0'; c.font = 'bold 22px Georgia'; c.textAlign = 'center'; c.fillText('LVNA', 128, 220); });
      const s = new T.Mesh(new T.CylinderGeometry(.17, .18, .05, 28), [cire, new T.MeshStandardMaterial({ map: tx, roughness: .4, emissive: 0x200000 }), cire]); s.position.set(0, 1.12, 0); s.rotation.x = -PI / 2.6; s.name = 'cire'; g.add(s);
      const s2 = s.clone(); s2.name = 'cire_b'; s2.visible = false; g.add(s2); for (const k of [-1, 1]) { const c = cy(T, g, .02, .02, .25, k * .2, 1.07, 0, m(T, '#e8dcc0', .6), 8); c.name = 'bougie'; const fl = new T.Mesh(new T.SphereGeometry(.018, 8, 6), new T.MeshBasicMaterial({ color: 0xffb060 })); fl.position.set(k * .2, 1.21, 0); fl.name = 'flamme'; g.add(fl); } },
    lustre_tombe(T, g) { const lait = m(T, '#8a7440', .4, .8), cri = m(T, '#d8e8f0', .05, .1, 0, { transparent: true, opacity: .55 });
      const anneau = new T.Group(); anneau.name = 'anneau'; g.add(anneau); anneau.rotation.set(.18, .4, -.12); anneau.position.y = .25;
      const t = new T.Mesh(new T.TorusGeometry(1.05, .05, 8, 40), lait); t.rotation.x = PI / 2; anneau.add(t); const t2 = new T.Mesh(new T.TorusGeometry(.55, .04, 8, 30), lait); t2.rotation.x = PI / 2; t2.position.y = .35; anneau.add(t2);
      for (let i = 0; i < 12; i++) { const a = i / 12 * 2 * PI; const bras = cy(T, anneau, .02, .02, .6, Math.cos(a) * .8, .18, Math.sin(a) * .8, lait, 6, 0, 0); bras.rotation.set(Math.sin(a) * .9, 0, -Math.cos(a) * .9);
        if (i % 3) { const goutte = new T.Mesh(new T.OctahedronGeometry(.06, 0), cri); goutte.position.set(Math.cos(a) * 1.05, -.12, Math.sin(a) * 1.05); goutte.scale.y = 1.8; anneau.add(goutte); }
        cy(T, anneau, .03, .03, .1, Math.cos(a) * 1.05, .08, Math.sin(a) * 1.05, m(T, '#ddd6c0', .6), 8); }
      cy(T, anneau, .12, .05, .7, 0, .5, 0, lait, 12); for (let i = 0; i < 26; i++) { const e = new T.Mesh(new T.TetrahedronGeometry(.03 + ((i * 37) % 7) / 120, 0), cri); e.position.set(Math.cos(i * 2.4) * (1.2 + (i % 5) * .25), .02, Math.sin(i * 2.4) * (1.1 + (i % 4) * .3)); e.rotation.set(i, i * 2, 0); g.add(e); }
      for (let i = 0; i < 6; i++) { const l = new T.Mesh(new T.TorusGeometry(.05, .012, 5, 10), m(T, '#3a3530', .5, .8)); l.position.set(.2 + i * .09, .03, -.9 - i * .07); l.rotation.set(PI / 2, i * .9, 0); g.add(l); } },
    gravats(T, g, o) { const b = m(T, '#8d877c', .95), p = m(T, '#b9b2a2', .95); let s = 13; const r = () => (s = (s * 16807) % 2147483647) / 2147483647; const n = o?.param?.n || 14, L = o?.w || 1.2;
      for (let i = 0; i < n; i++) { const e = .08 + r() * .3, mm = new T.Mesh(r() < .5 ? new T.DodecahedronGeometry(e, 0) : new T.BoxGeometry(e * 1.6, e * .7, e), r() < .6 ? b : p); mm.position.set((r() - .5) * L, e * .35, (r() - .5) * L * .8); mm.rotation.set(r() * 3, r() * 3, r() * 3); mm.castShadow = mm.receiveShadow = true; g.add(mm); } },
    ascenseur_panne(T, g) { const cad = m(T, '#3d3c38', .45, .7), por = m(T, '#8b8c86', .3, .85), noir = m(T, '#050505', 1);
      bx(T, g, 1.9, 2.6, .12, 0, 1.3, .06, cad); const cab = new T.Group(); cab.name = 'cabine'; g.add(cab); bx(T, cab, 1.5, 2.3, .04, 0, 1.15, 1.6, m(T, '#3a2f22', .8)); bx(T, cab, .04, 2.3, 1.5, -.75, 1.15, .85, m(T, '#3a2f22', .8)); bx(T, cab, .04, 2.3, 1.5, .75, 1.15, .85, m(T, '#3a2f22', .8)); bx(T, cab, 1.5, .04, 1.5, 0, .02, .85, m(T, '#2a2520', .9)); bx(T, cab, 1.5, .04, 1.5, 0, 2.3, .85, noir);
      const l = new T.Mesh(new T.PlaneGeometry(.5, .2), new T.MeshBasicMaterial({ color: 0x9a8a60 })); l.position.set(0, 2.25, .85); l.rotation.x = PI / 2; cab.add(l);
      const pg = bx(T, g, .76, 2.25, .04, -.38, 1.125, -.02, por); pg.name = 'pg'; const pd = bx(T, g, .76, 2.25, .04, .38, 1.125, -.02, por); pd.name = 'pd';
      const s = P.silhouette(T, '#070707'); s.name = 'silhouette'; s.position.set(.1, 0, 1.1); s.visible = false; g.add(s); const vis = new T.Mesh(new T.PlaneGeometry(.16, .2), new T.MeshBasicMaterial({ color: 0xc8c0b0 })); vis.position.set(0, 1.74, -.14); s.add(vis);
      const tx = P.texte(T, ['HORS SERVICE'], { w: 256, h: 48, fond: '#7a1a10', coul: '#f0e0c0', taille: 30 }); const pan = new T.Mesh(new T.PlaneGeometry(.7, .13), new T.MeshStandardMaterial({ map: tx, roughness: .7 })); pan.position.set(0, 2.45, -.01); pan.rotation.y = PI; g.add(pan);
      const v = new T.Mesh(new T.CircleGeometry(.03, 12), new T.MeshBasicMaterial({ color: 0x401010 })); v.name = 'voyant'; v.position.set(1.05, 1.2, -.01); v.rotation.y = PI; g.add(v); },
    televiseur(T, g) { const b = m(T, '#3b2a1c', .5), n = m(T, '#111', .4); bx(T, g, .62, .5, .48, 0, .25, 0, b); bx(T, g, .5, .4, .02, -.0, .26, -.245, n);
      const t = P.tex(T, 128, 96, (c, w, h) => { c.fillStyle = '#0b0d0c'; c.fillRect(0, 0, w, h); }); const e = new T.Mesh(new T.PlaneGeometry(.44, .33), new T.MeshBasicMaterial({ map: t, color: 0x888888 })); e.position.set(-.02, .26, -.257); e.rotation.y = PI; e.name = 'ecran'; g.add(e);
      for (const x of [.22]) { cy(T, g, .02, .02, .02, x, .38, -.25, m(T, '#bbb', .4, .6), 10, PI / 2); cy(T, g, .02, .02, .02, x, .3, -.25, m(T, '#bbb', .4, .6), 10, PI / 2); } bx(T, g, .1, .5, .1, 0, -.25, .1, m(T, '#222', .5, .6)); },
    distributeur_tickets(T, g) { cy(T, g, .025, .03, 1.1, 0, .55, 0, m(T, '#888', .4, .7), 10); bx(T, g, .22, .28, .16, 0, 1.25, 0, m(T, '#9a1d16', .45, .2)); const t = P.texte(T, ['PRENEZ', 'UN NUMÉRO'], { w: 128, h: 96, fond: '#e8e0c8', taille: 20 }); const p = new T.Mesh(new T.PlaneGeometry(.18, .13), new T.MeshStandardMaterial({ map: t })); p.position.set(0, 1.3, -.081); p.rotation.y = PI; g.add(p); bx(T, g, .06, .012, .03, 0, 1.13, -.09, m(T, '#eee', .9)); },
    afficheur(T, g) { bx(T, g, .7, .3, .08, 0, 0, 0, m(T, '#111', .4, .4)); const t = P.tex(T, 256, 96, (c, w, h) => { c.fillStyle = '#100'; c.fillRect(0, 0, w, h); }); const p = new T.Mesh(new T.PlaneGeometry(.64, .24), new T.MeshBasicMaterial({ map: t })); p.position.set(0, 0, -.041); p.rotation.y = PI; p.name = 'ecran'; g.add(p); },
    aquarium(T, g) { bx(T, g, 1.1, .7, .45, 0, .35, 0, m(T, '#2a1c12', .6)); bx(T, g, 1, .5, .4, 0, .95, 0, m(T, '#9fb4a8', .05, 0, 0, { transparent: true, opacity: .3 })); bx(T, g, .96, .28, .36, 0, .84, 0, m(T, '#28361a', .3, 0, 0x020500, { transparent: true, opacity: .85 })); bx(T, g, .96, .05, .36, 0, .72, 0, m(T, '#3c3020', .9));
      const pois = m(T, '#c9c2a0', .6); for (let i = 0; i < 3; i++) { const p = new T.Mesh(new T.SphereGeometry(.03, 8, 6), pois); p.scale.set(1.6, .5, .8); p.position.set(-.3 + i * .25, .98 + i * .02, .02 * i); p.rotation.z = PI / 2; g.add(p); } },
    lavelinge(T, g) { bx(T, g, .6, .85, .6, 0, .425, 0, m(T, '#d6d2c4', .4, .1)); const r = new T.Mesh(new T.TorusGeometry(.17, .03, 8, 24), m(T, '#999', .3, .8)); r.position.set(0, .45, -.305); g.add(r); const v = new T.Mesh(new T.CircleGeometry(.15, 20), m(T, '#1a2024', .1, .3)); v.position.set(0, .45, -.302); v.rotation.y = PI; g.add(v); bx(T, g, .5, .08, .02, 0, .78, -.305, m(T, '#888', .5, .5)); },
    globe(T, g) { cy(T, g, .15, .2, .05, 0, .025, 0, m(T, '#3a2414', .5), 16); cy(T, g, .02, .02, .7, 0, .38, 0, m(T, '#a08a50', .4, .8), 8); const s = new T.Mesh(new T.SphereGeometry(.22, 20, 14), m(T, '#7a8a6a', .6)); s.position.y = .95; g.add(s); const a = new T.Mesh(new T.TorusGeometry(.24, .01, 6, 30, PI * 1.3), m(T, '#a08a50', .4, .8)); a.position.y = .95; a.rotation.z = .4; g.add(a); },
    miroir(T, g) { bx(T, g, .8, 1, .03, 0, .5, 0, m(T, '#5a4a36', .6)); const p = new T.Mesh(new T.PlaneGeometry(.7, .9), m(T, '#8a9296', .05, 1)); p.position.set(0, .5, -.017); p.rotation.y = PI; g.add(p); },
    cadenas(T, g) { bx(T, g, .09, .09, .04, 0, .045, 0, m(T, '#7a6a3a', .35, .8)); const a = new T.Mesh(new T.TorusGeometry(.03, .008, 6, 12, PI), m(T, '#aaa', .3, .9)); a.position.y = .09; g.add(a); for (let i = 0; i < 4; i++) cy(T, g, .012, .012, .02, -.03 + i * .02, .04, -.025, m(T, '#ccc', .4, .7), 8, PI / 2); },
    meuble_classement(T, g) { const b = m(T, '#4a3220', .65), f = m(T, '#3a2618', .6); bx(T, g, 2.6, 1.4, .6, 0, .7, 0, b); bx(T, g, 2.7, .05, .66, 0, 1.42, 0, m(T, '#2a1a0e', .5));
      for (let i = 0; i < 5; i++) { const x = -1.04 + i * .52; const t = new T.Group(); t.name = 't' + i; t.position.set(x, 1.0, -.29); g.add(t); bx(T, t, .46, .32, .04, 0, 0, 0, f); bx(T, t, .44, .28, .5, 0, 0, .26, m(T, '#2e1e12', .8)); cy(T, t, .012, .012, .14, 0, -.06, -.03, m(T, '#b49a5a', .3, .9), 8, 0, PI / 2);
        const tx = P.texte(T, [['I', 'II', 'III', 'IV', 'V'][i]], { w: 64, h: 40, fond: '#d8cfb0', taille: 28 }); const e = new T.Mesh(new T.PlaneGeometry(.12, .07), new T.MeshStandardMaterial({ map: tx, roughness: .9 })); e.position.set(0, .07, -.022); e.rotation.y = PI; t.add(e);
        const d = bx(T, t, .3, .03, .36, 0, .14, .2, m(T, '#b59a62', .9)); d.name = 'dossier'; d.visible = false; }
      for (let i = 0; i < 5; i++) for (let k = 0; k < 2; k++) bx(T, g, .46, .26, .02, -1.04 + i * .52, .3 + k * .3, -.302, f); },
    table_longue(T, g, o) { const L = o?.w || 6, b = m(T, '#3a2414', .45); bx(T, g, L, .06, 1.5, 0, .76, 0, b); for (const x of [-L / 2 + .2, L / 2 - .2]) for (const z of [-.6, .6]) bx(T, g, .08, .74, .08, x, .37, z, b); bx(T, g, L * .6, .005, .4, 0, .795, 0, m(T, '#5a1a14', .9)); },
    portemanteau(T, g) { cy(T, g, .2, .22, .04, 0, .02, 0, m(T, '#2a1a0e', .6), 12); cy(T, g, .025, .025, 1.8, 0, .9, 0, m(T, '#3a2414', .5), 8); const bl = m(T, '#d9d4c4', .9); const c = bx(T, g, .38, .9, .14, .05, 1.2, -.12, bl); c.rotation.z = .05; bx(T, g, .2, .25, .16, .05, 1.68, -.12, bl); },
    potence_perfusion(T, g) { cy(T, g, .2, .2, .03, 0, .04, 0, m(T, '#888', .4, .7), 5); cy(T, g, .012, .012, 1.9, 0, 1, 0, m(T, '#aaa', .3, .8), 6); bx(T, g, .1, .16, .03, .08, 1.78, 0, m(T, '#c8d8d0', .1, 0, 0, { transparent: true, opacity: .6 })); },
    buste(T, g) { bx(T, g, .4, 1.1, .4, 0, .55, 0, m(T, '#6a6458', .8)); const p = m(T, '#cfc8b8', .5); const t = new T.Mesh(new T.SphereGeometry(.13, 14, 12), p); t.position.y = 1.5; t.scale.y = 1.2; g.add(t); bx(T, g, .36, .2, .2, 0, 1.25, 0, p); },
    radiateur(T, g) { const me = m(T, '#bdb8a8', .5, .4); for (let i = 0; i < 10; i++) bx(T, g, .06, .6, .1, -.3 + i * .066, .4, 0, me); bx(T, g, .7, .04, .06, 0, .12, 0, me); },
    lavabo2: 'lavabo',
  };
  /* remplace le repli « boîte » du moteur par le modèle procédural du même nom, tant qu'aucun GLB n'est chargé */
  P.remplacer = (R, zones) => { const T = R.THREE; const l = [...R.M.deco, ...R.M.inter.filter(i => i.modele)];
    for (const d of l) { if (!zones.includes(d.zone)) continue; const f = P.MODELES[d.modele]; if (!f) continue; const g = R.obj(d.id); if (!g || g.userData.glb || g.userData.p13) continue;
      g.clear(); g.userData.p13 = 1; try { if (typeof f === 'string') { const s = R.modele(f, d); s.children.slice().forEach(ch => g.add(ch)); } else f(T, g, d, R); } catch (err) { console.warn('[pavillon] repli ' + d.modele, err); }
      g.traverse(c => { if (c.isMesh && c.castShadow === undefined) c.castShadow = true; }); } };
  /* détection côté client d'un flag qui vient de passer à vrai : renvoie le temps local depuis l'allumage (ou -1) */
  const vus = {}; P.depuis = (R, f) => { const v = R.flag(f); if (!v) { delete vus[f]; return -1; } if (vus[f] === undefined) vus[f] = R.t; return R.t - vus[f]; };
  P.norm = s => String(s ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toUpperCase().replace(/[^A-Z0-9]/g, '');
  P.symboles = (v, sy) => { const s = String(v ?? ''); if (/^\d+(,\d+)*$/.test(s)) return s.split(',').map(Number); const a = Array.from(s); const out = []; let i = 0; while (i < a.length) { let k = sy.indexOf(a[i]); if (k < 0 && i + 1 < a.length) { k = sy.indexOf(a[i] + a[i + 1]); if (k >= 0) i++; } if (k >= 0) out.push(k); i++; } return out; };
  return P;
})();

/* ---------- sons propres à la zone (synthétisés) ---------- */
PAV.sonDef('sonnerie', (A, t, v, o) => { for (const d of [0, .5]) for (let i = 0; i < 14; i++) { A.osc(t + d + i * .03, .02, 1150, 1100, 'square', .045 * v, .002, o); A.osc(t + d + i * .03 + .015, .02, 900, 880, 'triangle', .04 * v, .002, o); } });
PAV.sonDef('machine', (A, t, v, o) => { let k = 0; for (let i = 0; i < 11; i++) { k += .07 + Math.random() * .12; A.bruit(t + k, .03, 2400, 2, .22 * v, 'bandpass', o); A.osc(t + k, .03, 220, 90, 'square', .05 * v, .002, o); } A.osc(t + k + .25, .9, 2600, 2580, 'sine', .07 * v, .003, o); });
PAV.sonDef('diapo', (A, t, v, o) => { A.bruit(t, .04, 1800, 1.5, .25 * v, 'bandpass', o); A.osc(t + .02, .08, 140, 60, 'sine', .18 * v, .003, o); A.bruit(t + .12, .05, 3000, 1, .12 * v, 'highpass', o); });
PAV.sonDef('volets', (A, t, v, o) => { for (let i = 0; i < 9; i++) { A.bruit(t + i * .045, .025, 2600 + Math.random() * 800, 2, .16 * v, 'bandpass', o); A.osc(t + i * .045, .02, 400, 200, 'square', .03 * v, .002, o); } });
PAV.sonDef('ding', (A, t, v, o) => { A.osc(t, 1.4, 1320, 1318, 'sine', .12 * v, .004, o); A.osc(t + .35, 1.8, 1046, 1044, 'sine', .12 * v, .004, o); });
PAV.sonDef('chute', (A, t, v, o) => { A.bruit(t, .5, 900, .7, .35 * v, 'lowpass', o, .2); A.bruit(t + 1.6, 1.6, 300, .8, .6 * v, 'lowpass', o, .005); A.osc(t + 1.6, 1.2, 70, 28, 'sine', .45 * v, .004, o); for (let i = 0; i < 6; i++) A.bruit(t + 1.7 + i * .17, .15, 2000 + i * 300, 2, .12 * v, 'bandpass', o); });
PAV.sonDef('tv', (A, t, v, o) => { A.bruit(t, 2.5, 4000, .3, .12 * v, 'highpass', o, .05); A.osc(t, 2.5, 15625 / 2, 15625 / 2, 'sine', .01 * v, .01, o); });
PAV.sonDef('tiroir', (A, t, v, o) => { A.bruit(t, .25, 600, 1, .2 * v, 'lowpass', o, .05); A.osc(t + .22, .12, 120, 60, 'sine', .25 * v, .003, o); });
PAV.sonDef('platre', (A, t, v, o) => { A.bruit(t, .2, 1500, .6, .3 * v, 'bandpass', o); for (let i = 0; i < 8; i++) A.bruit(t + .1 + Math.random() * .5, .05, 3000, 1, .1 * v, 'highpass', o); });

PAV.objetDef('cle_administration', { n: 'Clé de l’Administration', ico: '🗝️', d: 'Une grosse clé de laiton. Étiquette : « ADMINISTRATION — AILE A ».' });
PAV.objetDef('cassette_vasseur1', { n: 'Cassette « V-1 »', ico: '📼', d: 'Étiquette manuscrite : « Journal — bande 1 ». À écouter sur le magnétophone de la réception.' });

const TXT_CASSETTES = {
  cassette_vasseur1: [
    [0, '(Souffle de la bande, puis une voix d’homme, calme, presque douce.)', ''],
    [3, 'Journal du docteur Vasseur. Bande numéro un. Trois février mille neuf cent quatre-vingt-sept.', 'Dr Vasseur'],
    [8, 'Les patients du Pavillon 13 ne dorment plus depuis quarante nuits. Ils ne souffrent pas. Ils attendent.', 'Dr Vasseur'],
    [14, 'Quand personne ne les regarde, ils se rapprochent. Un peu. Toujours un peu.', 'Dr Vasseur'],
    [19, 'J’ai fait poser trois sceaux sur la grande grille du hall. Un par aile. Tant qu’ils tiendront, rien ne remontera du sous-sol.', 'Dr Vasseur'],
    [26, 'Ni eux.', 'Dr Vasseur'], [28, '… Ni moi.', 'Dr Vasseur'], [31, '(Un bruit de fil que l’on coupe. La bande s’arrête.)', ''] ],
  cassette_vasseur2: [
    [0, '(La bande grésille. La voix est plus rauque, plus proche du micro.)', ''],
    [3, 'Bande sept. Trente mars. Le protocole Lune fonctionne : à chaque phase, ils s’éveillent un peu plus.', 'Dr Vasseur'],
    [9, 'Mme Aubrac a vu les dossiers. Elle a appelé quelqu’un, cette nuit, depuis son bureau. Je l’ai entendue.', 'Dr Vasseur'],
    [15, 'J’ai cousu le masque moi-même. Il faut bien que quelqu’un fasse taire les bouches qui parlent trop.', 'Dr Vasseur'],
    [21, 'Si vous écoutez ceci, c’est que vous êtes entrés. Restez. Je viens vous recevoir.', 'Dr Vasseur'] ],
};

PAV.zone({
  id: 'accueil', nom: 'Accueil — hall d’entrée',
  ambiance: { brouillard: .045, coul: '#07080b', lum: .048, son: 'hopital' },

  construire(c) {
    const r = c.rng, D = c.donnees, ent = n => Math.floor(r() * n), pad = n => String(n).padStart(2, '0');
    const Z = PAV.ZONES, existe = id => !!(Z[id] && !Z[id].demo);

    /* ================= données aléatoires ================= */
    const NOMS = ['Paul Ferrand', 'Jeanne Lacombe', 'René Vautrin', 'Germaine Pujol', 'Marcel Daubigny', 'Suzanne Castel', 'André Brunet', 'Lucienne Morand', 'Étienne Royer', 'Colette Sarrazin', 'Robert Mazet', 'Denise Fabre'];
    const noms = r.melange(NOMS).slice(0, 6), jours = r.melange(Array.from({ length: 28 }, (_, i) => i + 1)).slice(0, 6).sort((a, b) => a - b), crochets = r.melange(Array.from({ length: 30 }, (_, i) => i + 1)).slice(0, 6);
    D.registre = noms.map((n, i) => ({ nom: n, jour: jours[i], crochet: crochets[i], age: 19 + ent(60) }));
    D.bon = ent(6); D.crochet = D.registre[D.bon].crochet; D.date = D.registre[D.bon].jour + (D.registre[D.bon].jour === 1 ? 'er' : '') + ' mars';
    /* les 3 horloges arrêtées : une seule « pleure » */
    const hs = r.melange([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]);
    D.horloges = [0, 1, 2].map(i => ({ h: hs[i], m: ent(12) * 5 }));
    D.pleure = ent(3); D.codeVest = pad(D.horloges[D.pleure].h) + pad(D.horloges[D.pleure].m);
    const heure = k => D.horloges[k].h + ':' + pad(D.horloges[k].m), heureTxt = k => D.horloges[k].h + ' h ' + pad(D.horloges[k].m);

    /* ================= LE PORCHE ET LE SAS ================= */
    c.sol(-3, -22, 6, 2, 'beton');
    c.boite(-3.2, -22.3, 6.4, .3, { h: 3, mat: 'invisible', opaque: false }); c.boite(-3.2, -22, .2, 2, { h: 3, mat: 'invisible', opaque: false }); c.boite(3, -22, .2, 2, { h: 3, mat: 'invisible', opaque: false });
    c.salle(-3, -20, 6, 5, { h: 3.4, sol: 'damier', mur: 'mur_hopital', plafond: 'platre', sansMur: ['n'],
      portes: [{ cote: 's', a: 3, id: 'acc_entree', type: 'metal', l: 2, h: 2.5, ouvert: true, verrou: { bloque: 1 }, docteur: false, bruit: 16, texte: 'Les portes se sont refermées derrière vous. Verrouillées… de l’extérieur.' }],
      lumiere: { id: 'acc_l_sas', type: 'ampoule', coul: '#ffcf90', int: .55, portee: 6, clig: .55 } });
    c.decal({ x: 2.84, y: 1.7, z: -17.5, face: 'o', w: 1.6, h: .9, texte: 'FERMÉ PAR ARRÊTÉ\nPRÉFECTORAL\n2 avril 1987', coul: '#2a2620' });
    c.note({ id: 'acc_affiche', x: 2.8, y: 1.45, z: -16.6, w: .2, hh: .6, d: .5, modele: null, texte: 'Lire l’affiche', titre: 'Avis de fermeture', opts: { style: 'papier' },
      contenu: 'PRÉFECTURE — ARRÊTÉ N° 87-114\n\nL’hôpital psychiatrique départemental de **Saint-Aubert** est fermé à compter du 2 avril 1987, à la suite de « l’incident du Pavillon 13 ».\n\nTous les patients ont été transférés.\n\n(Quelqu’un a ajouté au feutre : « **Pas tous.** »)' });
    c.ecriture({ x: 0, y: 2.75, z: -19.84, face: 'n', texte: 'TROP TARD', uv: true, w: 1.6, h: .4 });
    c.deco({ modele: 'boite', x: -2.4, z: -16, w: .3, h: .6, d: .3, coul: '#2a2f2a' }); // porte-parapluies

    /* ================= LE GRAND HALL (double hauteur) ================= */
    c.salle(-10, -15, 20, 18, { h: 7.5, sol: 'damier', mur: 'mur_hopital', plafond: 'platre', lumiere: false,
      ouvertures: [{ cote: 's', a: 10, l: 2.4, h: 2.9 }, { cote: 'o', a: 15, l: 2.4, h: 2.7 }, { cote: 'e', a: 15, l: 2.4, h: 2.7 }, { cote: 'n', a: 3, l: 1.8, h: 2.5 }, { cote: 'n', a: 17, l: 1.8, h: 2.5 }],
      portes: [{ cote: 'n', a: 10, id: 'acc_grille', type: 'grille', l: 2.6, h: 3, docteur: false, bruit: 18, verrou: { flags: ['sceau_A', 'sceau_B', 'sceau_C'] }, sceaux: ['sceau_A', 'sceau_B', 'sceau_C'],
        texte: 'La grande grille du sous-sol. Trois sceaux de cire rouge la retiennent — un pour chaque aile de l’hôpital.' },
        { cote: 'e', a: 5.5, id: 'acc_p_attente' }, { cote: 'o', a: 4.5, id: 'acc_p_admissions', texte: '' }] });
    /* lumières : secours ambrées, néons éteints (courant de l'aile B), alarme rouge (finale) */
    for (const [x, z] of [[-9.7, -12.5], [-9.7, 1.6], [9.7, -3.5], [-4, -14.7]]) c.lumiere({ x, y: 2.6, z, type: 'applique', coul: '#ffa865', int: .62, portee: 8.5, clig: .3 });
    c.lumiere({ id: 'acc_l_grille', x: -1.95, y: 2.75, z: 2.7, type: 'applique', coul: '#ff3a22', int: .8, portee: 7, clig: .22 }); c.lumiere({ id: 'acc_l_grille2', x: 1.95, y: 2.75, z: 2.7, type: 'applique', coul: '#ff3a22', int: .6, portee: 6, clig: .4 });
    c.lumiere({ id: 'acc_l_comptoir', x: -6.55, y: 1.45, z: -8.9, type: 'ampoule', coul: '#cfffb0', int: .5, portee: 4.5, clig: .35 });
    for (const [x, z] of [[-5, -9], [5, -9], [-5, -1], [5, -1]]) c.lumiere({ x, y: 7.35, z, type: 'neon', flag: 'courant', int: 1.15, portee: 13, clig: .12 });
    for (const [x, z] of [[-8, -5], [8, -5], [0, -13.5]]) c.lumiere({ x, y: 3, z, type: 'applique', coul: '#ff1a10', flag: 'acc_alarme', int: 1.1, portee: 10, clig: .7 });
    /* mezzanine (est) et colonnes */
    c.boite(7.1, -14.85, 2.75, 17.7, { y: 3.6, h: .25, mat: 'beton', col: false });
    for (const z of [-11, -6, -1.6, 2.2]) c.boite(6.9, z - .22, .45, .45, { h: 3.6, mat: 'platre' });
    for (let z = -14.8; z < 2.8; z += .55) { if (z > -4.2 && z < -1.9) continue; c.boite(7.02, z, .05, .05, { y: 3.85, h: .9, mat: 'metal', col: false }); }
    c.boite(7.0, -14.85, .09, 10.65, { y: 4.75, h: .07, mat: 'bois', col: false }); c.boite(7.0, -1.9, .09, 4.75, { y: 4.75, h: .07, mat: 'bois', col: false });
    /* le grand escalier, effondré au milieu */
    for (let k = 0; k < 12; k++) { const x = 1.6 + k * .46, top = (k + 1) * .3; if (k >= 5 && k <= 7) { c.boite(x, -14.8, .46, 1.75, { h: .25 + (k % 2) * .12, mat: 'beton', col: false }); continue; }
      if (k < 5) c.boite(x, -14.8, .46, 1.75, { h: top, mat: 'beton', col: false }); else c.boite(x, -14.8, .46, 1.75, { y: top - .55, h: .55, mat: 'beton', col: false });
      c.boite(x, -14.85, .46, 1.8, { y: top - .02, h: .04, mat: 'moquette', col: false }); }
    for (let k = 0; k < 12; k++) if (k < 5 || k > 7) c.boite(1.6 + k * .46 + .2, -13.08, .05, .05, { y: (k + 1) * .3, h: .9, mat: 'metal', col: false });
    c.boite(1.5, -14.85, 5.6, 1.95, { h: 1.6, mat: 'invisible', opaque: false });
    c.deco({ id: 'acc_gravats_esc', modele: 'gravats', x: 4.6, z: -12.4, w: 1.6, h: .4, d: 1, col: true, param: { n: 18 } });
    c.decal({ x: 4.2, y: .01, z: -12.1, face: 'sol', w: 2.6, h: 1.6, tex: 'tache', coul: '#3a352c' });
    /* le lustre tombé (énigme coopérative) et la chaîne qui pend encore */
    c.deco({ id: 'acc_lustre', modele: 'lustre_tombe', x: -1.5, z: -5.5, w: 2.4, h: .9, d: 2.4, col: true });
    c.decal({ x: -1.5, y: .012, z: -5.5, face: 'sol', w: 3.6, h: 3.4, tex: 'tache', coul: '#26221c' });
    c.interactif({ id: 'acc_lustre_g', x: -2.95, y: .6, z: -5.5, w: .4, hh: .8, d: .9, texte: 'Soulever le lustre (côté ouest)', maintenir: true, enigme: 'acc_lustre' });
    c.interactif({ id: 'acc_lustre_d', x: -.05, y: .6, z: -5.5, w: .4, hh: .8, d: .9, texte: 'Soulever le lustre (côté est)', maintenir: true, enigme: 'acc_lustre' });
    c.interactif({ id: 'acc_lustre_pied', x: -1.5, y: .35, z: -4.15, w: 1.2, hh: .5, d: .3, texte: 'Quelque chose brille sous l’armature', enigme: 'acc_lustre' });
    c.objet({ id: 'acc_cassette1', item: 'cassette_vasseur1', x: -1.3, y: .03, z: -3.95, visible: false });
    c.objet({ id: 'acc_lustre_piles', item: 'piles', x: -2.0, y: .05, z: -3.9, visible: false });
    c.objet({ id: 'acc_lustre_seringue', item: 'seringue', x: -.8, y: .03, z: -3.95, visible: false });
    /* réception */
    c.deco({ modele: 'comptoir_accueil', x: -6.4, z: -8.25, rot: -PI / 2, w: 2.5, h: 1.1, d: .7, col: true });
    c.deco({ modele: 'chaise', x: -7.6, z: -8.3, rot: PI / 2 + .5 });
    c.deco({ modele: 'classeur_tiroirs', x: -9.5, z: -10.2, rot: -PI / 2, w: .5, h: 1.35, d: .6, col: true });
    c.deco({ modele: 'portemanteau', x: -9.4, z: -5.6, rot: -PI / 2 });
    c.interactif({ id: 'acc_tel', x: -6.45, y: 1.2, z: -7.45, w: .25, hh: .16, d: .22, modele: 'telephone_cadran', rot: -PI / 2, texte: 'Décrocher le téléphone', enigme: 'acc_appel' });
    c.note({ id: 'acc_registre', x: -6.4, y: 1.14, z: -8.55, w: .35, hh: .06, d: .45, modele: 'dossier', rot: -PI / 2 + .2, texte: 'Lire le registre des admissions', titre: 'Registre des admissions — mars 1987', opts: { style: 'dossier' },
      contenu: () => D.registre.map(e => `**Nuit du ${e.jour}${e.jour === 1 ? 'er' : ''} mars** — ${e.nom}, ${e.age} ans. Effets personnels déposés au **crochet n° ${e.crochet}**.`).join('\n') +
        '\n\n__Rappel au personnel de nuit__ : les clés de service sont rangées avec les effets des patients. Ne jamais donner un numéro de crochet au téléphone.' });
    c.interactif({ id: 'acc_magneto', x: -6.4, y: 1.2, z: -9.2, w: .45, hh: .2, d: .34, modele: 'magnetophone', rot: -PI / 2, texte: 'Magnétophone (prends une cassette en main, puis E)',
      action: (E, j, it, a) => { const k = a.it; if (!k || !String(k).startsWith('cassette')) { E.message(j, 'Un vieux magnétophone à bandes. Il lui faut une cassette (choisis-la avec la molette ou 1-9).'); return; }
        if (E.flag('acc_magneto_t') && E.t < E.flag('acc_magneto_t')) { E.message(j, 'Une bande est déjà en train de tourner…'); return; }
        const l = TXT_CASSETTES[k]; E.son('cassette', -6.4, -9.2, 1);
        if (!l) { E.sousTitre('(La bande crache des chuchotements inaudibles… puis, très net : « …il vous attend en bas… »)', '', 6); E.flag('acc_magneto_t', E.t + 6); return; }
        E.flag('acc_magneto_t', E.t + l[l.length - 1][0] + 3); for (const [t, txt, qui] of l) E.apres(t + .3, E2 => E2.sousTitre(txt, qui, 6)); } });
    c.interactif({ id: 'acc_cles', x: -9.8, y: 1.65, z: -7.4, w: 1.2, hh: .85, d: .1, modele: 'tableau_cles', rot: -PI / 2, param: { graine: (r() * 1e6) | 0 }, texte: 'Le tableau des clés', ui: 'clavier', enigme: 'acc_appel',
      opts: { n: 2, titre: 'Tableau des clés — 30 crochets', indice: 'Trente crochets numérotés. Une clé pend à presque tous. **Quel crochet ?**' } });
    c.ecriture({ x: -6.03, y: .62, z: -8.2, face: 'e', texte: 'NE DÉCROCHEZ PAS', uv: true, w: 1.9, h: .32 });
    c.decal({ x: -9.84, y: 2.5, z: -7.4, face: 'e', w: 1.4, h: .3, texte: 'RÉCEPTION', coul: '#2a2420' });
    /* bancs, plantes mortes, fauteuil roulant, plan */
    for (const [x, z, a] of [[-4.5, -12, 0], [-1, -12, 0], [-4.5, -10.4, PI], [3.2, -8.6, PI / 2 + .1]]) c.deco({ modele: 'banc', x, z, rot: a, col: true });
    for (const [x, z] of [[-9.2, -14.2], [-9.2, 2.2], [5.9, 2.2]]) c.deco({ modele: 'plante', x, z });
    c.deco({ id: 'acc_fauteuil_hall', modele: 'fauteuil_roulant', x: 2.6, z: -2.2, rot: .8, w: .7, h: 1, d: .9, col: true });
    c.note({ id: 'acc_plan', x: -9.82, y: 1.5, z: -3.6, w: .1, hh: .8, d: 1.1, modele: null, rot: -PI / 2, texte: 'Lire le plan de l’hôpital', titre: 'Plan d’évacuation — Saint-Aubert', opts: { style: 'papier' },
      contenu: '**VOUS ÊTES ICI : HALL D’ACCUEIL**\n\n← Ouest : **Aile A** — Administration, Archives.\n→ Est : **Aile C** — Dortoirs, Salle de jeux, Chapelle.\n↑ Nord (par la galerie des portraits) : **Aile B** — Soins, Bloc opératoire, Morgue.\n\nSous-sol (chaufferie) : accès par l’escalier derrière la grande grille. **Réservé au service technique.**\n\n(Le Pavillon 13 n’apparaît sur aucun plan. Quelqu’un a dessiné un treize au crayon, sous le hall.)' });
    c.decal({ x: -9.84, y: 3.15, z: 0, face: 'e', w: 2.4, h: .4, texte: 'AILE A — ADMINISTRATION · ARCHIVES', coul: '#1f1b17' });
    c.decal({ x: 9.84, y: 3.15, z: 0, face: 'o', w: 2.4, h: .4, texte: 'AILE C — DORTOIRS · CHAPELLE', coul: '#1f1b17' });
    c.decal({ x: 0, y: 4.15, z: 2.84, face: 's', w: 3.2, h: .45, texte: 'SOUS-SOL — ACCÈS INTERDIT', coul: '#3a0a06' });
    c.decal({ x: -4.6, y: 2.2, z: 2.84, face: 's', w: 2.8, h: 1.2, texte: 'SORTEZ', coul: '#5a0606' });
    c.ecriture({ x: 4.2, y: 1.8, z: 2.84, face: 's', texte: 'ILS NE SONT JAMAIS SORTIS', uv: true, w: 2.6, h: .45 });
    c.decal({ x: 6, y: .012, z: -3.5, face: 'sol', w: 1.4, h: 2.2, tex: 'sang', coul: '#3a0404' });
    c.decal({ x: -8.5, y: .012, z: -1, face: 'sol', w: .8, h: .8, tex: 'main', coul: '#3a0404' });
    /* la grande horloge (au-dessus de la grille) */
    c.deco({ modele: 'horloge', x: 0, y: 2.95, z: 2.81, rot: 0, ech: 1.8, param: { heure: heure(0) } });
    c.note({ id: 'acc_horloge_0', x: 0, y: 3.31, z: 2.7, w: .8, hh: .8, d: .3, modele: null, texte: 'Regarder la grande horloge', titre: 'La grande horloge du hall', opts: { style: 'papier' },
      contenu: () => 'Le balancier ne bouge plus. Les aiguilles sont figées sur **' + heureTxt(0) + '**.' + (D.pleure === 0 ? '\n\nDu cadran suinte un liquide sombre et épais qui a coulé jusqu’au bas du mur. **L’horloge pleure.**' : '\n\nLe verre est fendu, mais le cadran est sec.') });
    if (D.pleure === 0) { c.decal({ x: 0, y: 2.1, z: 2.84, face: 's', w: .7, h: 1.6, tex: 'sang', coul: '#3e0303' }); }
    /* cachettes du hall */
    c.cachette({ type: 'casier', x: -9.55, z: -2.3, rot: -PI / 2 }); c.cachette({ type: 'casier', x: 9.55, z: -6.2, rot: PI / 2 });

    /* ================= ADMISSIONS (sud-ouest) ================= */
    c.salle(-19, -12, 9, 10.8, { h: 3.1, sol: 'lino', mur: 'mur_hopital', ouvertures: [{ cote: 'e', a: 1.5, l: 1.2, h: 2.2 }],
      portes: [{ cote: 'n', a: 4, id: 'acc_p_admissions_n' }], lumiere: { type: 'neon', clig: .6, int: .7, coul: '#dfe8ff' } });
    c.deco({ modele: 'bureau_admin', x: -15, z: -9.5, rot: 0, w: 1.4, h: .78, d: .7, col: true }); c.deco({ modele: 'chaise', x: -15, z: -8.8, rot: PI });
    c.deco({ modele: 'bureau_admin', x: -15.5, z: -5, rot: PI, w: 1.4, h: .78, d: .7, col: true }); c.deco({ modele: 'chaise', x: -15.4, z: -5.8, rot: .3 });
    for (let i = 0; i < 3; i++) c.deco({ modele: 'classeur_tiroirs', x: -18.6, z: -10.8 + i * .6, rot: -PI / 2, w: .5, h: 1.35, d: .6, col: true });
    c.deco({ modele: 'caisse', x: -11.2, z: -3, col: true }); c.deco({ modele: 'boite', x: -12.2, z: -2.4, w: .5, h: .4, d: .4, coul: '#8a7650' });
    c.cachette({ type: 'lit', x: -17.6, z: -3.6, rot: PI / 2 });
    c.note({ id: 'acc_lettre_mere', x: -15, y: .8, z: -9.5, modele: 'papier', titre: 'Lettre (jamais envoyée)', opts: { style: 'journal' },
      contenu: 'Madame, Monsieur,\n\nVoilà trois semaines que je n’ai plus de nouvelles de mon fils, admis chez vous le 14 février. On me répond qu’il « a été transféré au Pavillon 13 », mais personne ne sait me dire où se trouve ce pavillon.\n\nIl m’a écrit une seule fois. Une seule ligne, répétée sur toute la page :\n\n__« ne le regardez pas dormir »__\n\nJe vous en supplie, rendez-le-moi.' });
    c.note({ id: 'acc_consigne', x: -15.5, y: .8, z: -5, modele: 'papier', titre: 'Consigne du Dr Vasseur', opts: { style: 'papier' },
      contenu: 'À l’attention du personnel de l’accueil :\n\nLes admissions de nuit sont désormais **toutes** orientées vers le Pavillon 13.\nNe notez plus les noms dans le registre officiel.\nNe répondez plus aux familles.\n\nEt si le téléphone sonne après minuit, **ne décrochez pas**. Ce n’est jamais pour vous.\n\n— Dr A. Vasseur' });
    c.decal({ x: -10.16, y: 1.5, z: -7, face: 'o', w: 1.2, h: 1, tex: 'griffes', coul: '#2a1a14' });

    /* ================= COULOIR VERS L'AILE A ================= */
    c.couloir(-20, 0, -10, 0, 2.4, { sol: 'lino', ouvertures: [{ cote: 's', a: 5, l: 1.2, h: 2.2 }], lumiere: { clig: .65, int: .8 },
      portes: existe('aileA') ? [] : [{ cote: 'o', a: 1.2, id: 'acc_vers_A', verrou: { bloque: 1 }, texte: 'Aile A — Administration. (Cette aile n’est pas chargée.)' }], bouts: existe('aileA') ? ['o', 'e'] : ['e'] });
    c.deco({ modele: 'chariot_instruments', x: -17.5, z: .75, w: .6, h: .9, d: .45, col: true });

    /* ================= SALLE D'ATTENTE (sud-est) ================= */
    c.salle(10, -14, 9.5, 12.8, { h: 3.2, sol: 'lino', mur: 'papier_peint', ouvertures: [{ cote: 'o', a: 4.5, l: 1.2, h: 2.2 }],
      lumieres: [[14.7, -10], [14.7, -4.5]], lumiere: { type: 'neon', coul: '#e8f0ff', int: .65, clig: .55 } });
    for (let rr = 0; rr < 3; rr++) for (let k = 0; k < 4; k++) c.deco({ modele: 'chaise', x: 12.8 + k * .9 + (k > 1 ? .9 : 0), z: -11.5 + rr * 1.7, rot: PI + (r() - .5) * .25, col: true });
    c.deco({ id: 'acc_tv', modele: 'televiseur', x: 14.7, y: 2.05, z: -1.62, rot: 0, w: .62, h: .5, d: .48 });
    c.deco({ id: 'acc_afficheur', modele: 'afficheur', x: 12.4, y: 2.4, z: -1.42, rot: 0 });
    c.deco({ modele: 'distributeur_tickets', x: 11, z: -2.4, rot: -PI / 4, w: .3, h: 1.4, d: .3, col: true });
    c.deco({ modele: 'aquarium', x: 11, z: -13.4, rot: PI, w: 1.1, h: 1.2, d: .45, col: true });
    c.deco({ modele: 'plante', x: 18.8, z: -13.4 }); c.deco({ modele: 'radiateur', x: 16.5, z: -13.75, rot: PI });
    /* coin des enfants */
    c.deco({ modele: 'boite', x: 17.8, z: -2.6, w: .9, h: .45, d: .6, coul: '#6a4a30' });
    for (const [x, z, l] of [[17.5, -2.6, 'A'], [17.9, -2.5, 'B'], [18.6, -3.4, 'C']]) c.deco({ modele: 'jouet', x, y: l === 'C' ? 0 : .45, z, param: { lettre: l } });
    c.deco({ modele: 'poupee', x: 18.2, y: .45, z: -2.75, rot: PI });
    c.note({ id: 'acc_dessin', x: 19.32, y: 1.3, z: -3.6, w: .1, hh: .35, d: .45, modele: 'dessin', rot: PI / 2, param: { nb: 4, texte: 'le monsieur qui coud' }, texte: 'Regarder le dessin', titre: 'Dessin d’enfant', opts: { style: 'dessin' },
      contenu: 'Quatre bonshommes devant une grande maison. Le dernier est noir, plus grand que la maison, et il tient quelque chose de pointu.\n\nEn dessous, d’une écriture appliquée :\n__« le monsieur qui coud les bouches il dit que la nuit les horloges pleurent »__' });
    /* la note de service + horloge n° 2 */
    c.deco({ modele: 'tableau', x: 19.32, y: .9, z: -8.2, rot: PI / 2, param: { texte: 'NOTE DE SERVICE\nVestiaire : code changé\nvoir avec la ronde' } });
    c.note({ id: 'acc_memo', x: 19.3, y: 1.4, z: -8.2, w: .15, hh: 1, d: 1.6, modele: null, rot: PI / 2, texte: 'Lire la note de service', titre: 'Note de service — personnel de nuit', opts: { style: 'papier' },
      contenu: 'Suite aux vols répétés, le **code du vestiaire du personnel** change chaque nuit.\n\nLe nouveau code, c’est l’heure à laquelle la dernière ronde s’est arrêtée : **quatre chiffres**, heures puis minutes (par exemple 3 h 05 → **0305**).\n\n— Le surveillant de nuit\n\n(Écrit dessous, d’une main tremblante : « Trois horloges se sont arrêtées cette nuit-là. Seule celle qui pleure dit vrai. Les autres mentent. »)' });
    c.deco({ modele: 'horloge', x: 19.31, y: 2, z: -5, rot: PI / 2, param: { heure: heure(1) } });
    c.note({ id: 'acc_horloge_1', x: 19.2, y: 2.2, z: -5, w: .3, hh: .5, d: .5, modele: null, rot: PI / 2, texte: 'Regarder l’horloge', titre: 'Horloge de la salle d’attente', opts: { style: 'papier' },
      contenu: () => 'Une horloge murale ordinaire, arrêtée sur **' + heureTxt(1) + '**.' + (D.pleure === 1 ? '\n\nSous le boîtier, le papier peint est gorgé de sang séché. Il en coule encore une goutte, de temps en temps. **L’horloge pleure.**' : '\n\nLa pile a coulé. Rien d’autre.') });
    if (D.pleure === 1) c.decal({ x: 19.33, y: 1.4, z: -5, face: 'o', w: .45, h: 1.3, tex: 'sang', coul: '#3e0303' });
    c.cachette({ type: 'casier', x: 19.05, z: -12.3, rot: PI / 2 });

    /* ================= COULOIR VERS L'AILE C + VESTIAIRE ================= */
    c.couloir(10, 0, 20, 0, 2.4, { sol: 'lino', ouvertures: [{ cote: 'n', a: 5, l: 1.2, h: 2.2 }], lumiere: { clig: .5, int: .8 },
      portes: existe('aileC') ? [] : [{ cote: 'e', a: 1.2, id: 'acc_vers_C', verrou: { bloque: 1 }, texte: 'Aile C — Dortoirs. (Cette aile n’est pas chargée.)' }], bouts: existe('aileC') ? ['o', 'e'] : ['o'] });
    c.salle(11, 1.2, 8.5, 8, { h: 3, sol: 'lino', mur: 'carrelage_mur', lumiere: { id: 'acc_l_vest', type: 'neon', clig: .7, int: .7 },
      portes: [{ cote: 's', a: 4, id: 'acc_p_vestiaire', type: 'metal', verrou: { code: D.codeVest, titre: 'Vestiaire du personnel — code à 4 chiffres' }, texte: 'VESTIAIRE DU PERSONNEL. Un clavier à code.' }] });
    for (let i = 0; i < 7; i++) { if (i === 2 || i === 5) c.cachette({ type: 'casier', x: 12 + i * .62, z: 8.7, rot: PI }); else c.deco({ modele: 'casier', x: 12 + i * .62, z: 8.7, rot: PI, col: true }); }
    c.deco({ modele: 'banc', x: 15, z: 5.5, col: true }); c.deco({ modele: 'portemanteau', x: 18.8, z: 2, rot: PI / 2 });
    c.objet({ item: 'uv', x: 14.6, y: .53, z: 5.5 }); c.objet({ item: 'pied', x: 18.4, y: .05, z: 7.6 }); c.objet({ item: 'piles', x: 15.6, y: .53, z: 5.45 });
    c.deco({ modele: 'boite', x: 11.6, z: 3, w: .5, h: 1, d: .5, coul: '#5a5f60' });
    c.note({ id: 'acc_journal_gardien', x: 15.3, y: .53, z: 5.6, modele: 'papier', titre: 'Carnet du gardien de nuit', opts: { style: 'journal' },
      contenu: '**28 mars.** Encore ces pas, au-dessus du hall. Il n’y a pourtant plus d’étage praticable depuis que l’escalier s’est effondré.\n\n**30 mars.** Le docteur a fait poser trois sceaux de cire sur la grille du sous-sol. « Un par aile, m’a-t-il dit. La Lune, dans mon administration. Les deux autres, vous n’avez pas besoin de savoir. »\n\n**31 mars.** Le téléphone de l’accueil a sonné à minuit. J’ai décroché. Ils connaissaient mon nom.\n\n**1er avril.** Je laisse la lampe UV ici. Ceux d’en bas écrivent sur les murs avec quelque chose qu’on ne voit pas à l’œil nu. Si quelqu’un trouve ce carnet : **ne courez pas.** Il entend tout.' });
    c.ecriture({ x: 15, y: 1.9, z: 1.36, face: 'n', texte: 'LE TEMPS SAIGNE', uv: true, w: 2, h: .4 });

    /* ================= NORD : couloir des ascenseurs, palier, lingerie, galerie ================= */
    /* couloir des ascenseurs (nord-ouest) */
    c.salle(-10, 3, 6, 8, { h: 3.2, sol: 'lino', mur: 'mur_hopital', ouvertures: [{ cote: 's', a: 3, l: 1.8, h: 2.5 }, { cote: 'n', a: 3, l: 1.8, h: 2.5 }, { cote: 'o', a: 4, l: 1.6, h: 2.3 }],
      lumiere: { id: 'acc_l_asc', type: 'neon', clig: .75, int: .6 } });
    c.deco({ id: 'acc_ascenseur', modele: 'ascenseur_panne', x: -9.92, z: 7, rot: -PI / 2, w: 1.9, h: 2.6, d: .2 });
    c.boite(-10.6, 6.1, .6, 1.8, { h: 2.6, mat: 'invisible', opaque: true });
    c.interactif({ id: 'acc_asc_bouton', x: -9.83, y: 1.25, z: 5.9, w: .1, hh: .2, d: .15, texte: 'Appeler l’ascenseur',
      action: (E, j) => { if (E.flag('acc_asc')) { E.message(j, 'Le bouton reste éteint. Plus rien ne viendra par là.'); return; } E.son('clic', -9.83, 5.9, .6); E.message(j, 'Le bouton s’allume en rouge… puis s’éteint. Très loin, au fond de la cage, quelque chose remonte.'); E.bruit(-9.8, 7, 7); } });
    c.deco({ id: 'acc_fauteuil_asc', modele: 'fauteuil_roulant', x: -5.2, z: 9.4, rot: PI / 2 + .3, w: .7, h: 1, d: .9 });
    c.decal({ x: -4.16, y: 1.3, z: 7, face: 'o', w: 1.2, h: 1.6, tex: 'griffes', coul: '#1e1612' });
    c.declencheur({ id: 'acc_t_asc', x: -9.5, z: 4.5, w: 5, d: 5, quand: (E, j) => { if (E.flag('acc_asc')) return; if (E.t < 50 && !E.flag('acc_appel_fin')) { E.W.st.tf['acc_t_asc'] = 0; return; }
      E.flag('acc_asc', 1); E.son('ding', -9.8, 7, 1.1); E.lumiere('acc_l_asc', false);
      E.apres(4.4, E2 => { E2.son('chute', -9.8, 7, 1.5); E2.effet('secousse', .9); E2.sousTitre('La cabine se décroche. Le fracas remonte longtemps du fond de la cage… comme si elle tombait bien plus bas que le sous-sol.', '', 6); E2.bruit(-9.8, 7, 20); });
      E.apres(7, E2 => E2.lumiere('acc_l_asc', true)); } });
    /* palier du sous-sol (derrière la grille) : construit à la main, avec la cage d'escalier qui descend */
    c.sol(-4, 3, 8, 3.5, 'beton'); c.sol(-4, 6.5, 2.5, 4.5, 'beton'); c.sol(1.5, 6.5, 2.5, 4.5, 'beton'); c.plafond(-4, 3, 8, 8, 'beton', 3.2);
    for (let k = 0; k < 11; k++) c.boite(-1.5, 6.5 + k * .4, 3, .4, { y: -(k + 1) * .27 - .27, h: .27, mat: 'beton', col: false });
    c.boite(-1.65, 6.5, .15, 4.5, { y: -3.4, h: 3.4, mat: 'brique', col: false }); c.boite(1.5, 6.5, .15, 4.5, { y: -3.4, h: 3.4, mat: 'brique', col: false }); c.boite(-1.5, 10.85, 3, .15, { y: -3.4, h: 3.4, mat: 'brique', col: false });
    c.boite(-1.6, 6.4, 3.2, 4.6, { h: 1.2, mat: 'invisible', opaque: false });
    for (const x of [-1.6, 1.55]) { c.boite(x, 6.45, .05, 4.4, { y: .95, h: .05, mat: 'metal', col: false }); for (let z = 6.5; z < 10.9; z += .6) c.boite(x, z, .04, .04, { h: .97, mat: 'metal', col: false }); }
    c.lumiere({ id: 'acc_l_palier', x: 0, y: 3.05, z: 5, type: 'ampoule', coul: '#ff5a3a', int: .6, portee: 7, clig: .45 });
    c.lumiere({ id: 'acc_l_escalier', x: 0, y: -1.5, z: 9.5, type: 'aucun', coul: '#ff6a40', int: .5, portee: 5, clig: .6, flag: 'acc_finale' });
    c.decal({ x: 3.84, y: 1.6, z: 6, face: 'o', w: 1.6, h: .5, texte: 'CHAUFFERIE ↓', coul: '#2a1a14' });
    c.ecriture({ x: -3.84, y: 1.5, z: 8.5, face: 'e', texte: 'ON NE REMONTE PAS', uv: true, w: 2.2, h: .4 });
    c.interactif({ id: 'acc_descente', x: 0, y: 1.1, z: 6.25, w: 2.8, hh: 2, d: .6, texte: 'Descendre au sous-sol (tout le monde ensemble)',
      action: (E, j) => { const ss = existe('soussol'), hum = E.humains().filter(o => o.et < 2), loin = hum.filter(o => Math.hypot(o.x - 0, o.z - 6) > 6);
        if (loin.length) { E.refuser(j, 'Il faut que tout le monde soit là (' + (hum.length - loin.length) + '/' + hum.length + ').'); return; }
        if (!ss) { E.message(null, 'Vous descendez dans le noir… (le sous-sol n’est pas chargé : fin de la partie)', '#9be7b0'); E.victoire(); return; }
        const M = E.M, p = M.reperes['ss_arrivee'] || M.reperes['depart_soussol'] || M.reperes['soussol'], oo = PAV.ORIGINES.soussol || [0, -80];
        const [x, z, a] = p ? p : [oo[0], oo[1] + 25, PI];
        E.tous().filter(o => o.et < 2 && !o.parti && (!o.bot || o.et === 0)).forEach((o, n) => { E.effet('noir', 1.2, o); E.teleporter(o, x + Math.cos(n * 1.7) * .7, z + Math.sin(n * 1.7) * .7, a); });
        E.flag('acc_descendu', 1); E.message(null, 'Les marches s’enfoncent dans une chaleur moite. Derrière vous, la grille se referme.', '#ffb3a0');
        E.porte('acc_grille', { ouvert: false }); } });
    /* lingerie (nord-est) */
    c.salle(4, 3, 6, 8, { h: 3.2, sol: 'carrelage', mur: 'carrelage_mur', ouvertures: [{ cote: 's', a: 3, l: 1.8, h: 2.5 }, { cote: 'n', a: 3, l: 1.8, h: 2.5 }],
      lumiere: { id: 'acc_l_linge', type: 'neon', clig: .5, int: .55, coul: '#e6efff' } });
    for (let i = 0; i < 3; i++) c.deco({ modele: 'lavelinge', x: 9.45, z: 4.2 + i * .75, rot: PI / 2, w: .6, h: .85, d: .6, col: true });
    c.deco({ modele: 'chariot', x: 5, z: 4, rot: .3, col: true }); c.deco({ modele: 'etagere', x: 4.4, z: 9.3, rot: -PI / 2, col: true });
    c.cachette({ type: 'casier', x: 9.5, z: 9.8, rot: PI / 2 }); c.cachette({ type: 'casier', x: 4.5, z: 5.8, rot: -PI / 2 });
    c.objet({ item: 'calmant', x: 4.45, y: 1.05, z: 9.3 });
    c.declencheur({ id: 'acc_t_linge', x: 4.6, z: 5, w: 4.8, d: 4.2, quand: (E, j) => { E.flag('acc_drap', 1); E.son('souffleCourt', 7.2, 8, 1); E.apres(.7, E2 => E2.son('tissu', 7.2, 8, 1.2)); E.hallucination(j, 'chuchote'); } });
    /* galerie des portraits (nord) */
    c.salle(-10, 11, 20, 9, { h: 4.2, sol: 'parquet', mur: 'papier_peint', plafond: 'platre', ouvertures: [{ cote: 's', a: 3, l: 1.8, h: 2.5 }, { cote: 's', a: 17, l: 1.8, h: 2.5 }, { cote: 'n', a: 10, l: 2.4, h: 2.7 }],
      portes: existe('aileB') ? [] : [{ cote: 'n', a: 10, id: 'acc_vers_B', l: 2.2, verrou: { bloque: 1 }, texte: 'Aile B — Soins. (Cette aile n’est pas chargée.)' }],
      lumieres: [[-6, 15.5], [6, 15.5]], lumiere: { type: 'ampoule', coul: '#ffd49a', int: .55, portee: 8, clig: .35 } });
    const PORTRAITS = [[-7, 19.83, 0, 'Dr H. Lemaire — 1921-1946'], [-4.2, 19.83, 0, 'Dr P. Castagné — 1946-1962'], [4.2, 19.83, 0, 'Dr J. Rives — 1962-1979'], [7, 19.83, 0, 'Dr A. VASSEUR — 1979-1987'], [-3, 11.17, PI, 'Mère supérieure Agathe — 1902'], [3, 11.17, PI, 'Les bienfaiteurs — 1898']];
    PORTRAITS.forEach(([x, z, a, t], i) => { c.deco({ id: 'acc_portrait_' + i, modele: 'cadre', x, y: 1.2, z, rot: a, ech: 1.45, param: { raye: i === 3 ? 1 : 0 } }); c.decal({ x, y: .95, z: z + (a ? .02 : -.02), face: a ? 'n' : 's', w: 1.1, h: .14, texte: t, coul: '#2a2014' }); });
    c.decal({ x: 7, y: 1.95, z: 19.84, face: 's', w: 1.9, h: .55, texte: 'IL VOUS A VUS ENTRER', coul: '#6a0808', flag: 'acc_portrait' });
    c.deco({ modele: 'horloge', x: -9.81, y: 2, z: 15.5, rot: -PI / 2, param: { heure: heure(2) } });
    c.note({ id: 'acc_horloge_2', x: -9.7, y: 2.2, z: 15.5, w: .3, hh: .5, d: .5, modele: null, rot: -PI / 2, texte: 'Regarder l’horloge', titre: 'Horloge de la galerie', opts: { style: 'papier' },
      contenu: () => 'Une pendule en bois verni. Le balancier pend, immobile. Elle indique **' + heureTxt(2) + '**.' + (D.pleure === 2 ? '\n\nUne traînée rouge sombre coule du cadran, comme une larme, jusqu’à la plinthe. **L’horloge pleure.**' : '\n\nRien d’anormal… à part le silence.') });
    if (D.pleure === 2) c.decal({ x: -9.84, y: 1.4, z: 15.5, face: 'e', w: .45, h: 1.3, tex: 'sang', coul: '#3e0303' });
    c.deco({ modele: 'buste', x: 0, z: 15.5, w: .4, h: 1.7, d: .4, col: true });
    for (const [x, a] of [[-6, 0], [6, 0]]) c.deco({ modele: 'banc', x, z: 13.2, rot: a, col: true });
    c.cachette({ type: 'casier', x: 9.55, z: 17.5, rot: PI / 2 }); c.cachette({ type: 'casier', x: -9.55, z: 12.6, rot: -PI / 2 });
    c.ecriture({ x: -1.5, y: 1.4, z: 19.84, face: 's', texte: 'VASSEUR MENT', uv: true, w: 1.8, h: .4 });
    c.decal({ x: 0, y: 3.15, z: 19.84, face: 's', w: 2.6, h: .4, texte: 'AILE B — SOINS · BLOC OPÉRATOIRE', coul: '#1f1b17' });
    c.declencheur({ id: 'acc_t_galerie', x: -2, z: 12.5, w: 10, d: 5.5, quand: (E, j) => { E.flag('acc_portrait', 1); E.son('claque', 7, 19.5, 1.2); E.bruit(7, 19, 9); E.effet('peur', 1, j); E.apres(.6, E2 => E2.hallucination(j, 'chuchote')); E.sousTitre('Le portrait du docteur Vasseur s’est décroché du mur.', '', 4, j); } });

    /* ================= frayeurs du hall ================= */
    c.declencheur({ id: 'acc_t_platre', x: -1, z: -3.2, w: 4, d: 3, quand: (E, j) => { if (!E.flag('acc_claque')) { E.W.st.tf['acc_t_platre'] = 0; return; } E.flag('acc_platre', E.t); E.son('platre', 1, -1.6, 1.3); E.son('craque', 1, -1.6, 1); E.effet('secousse', .6); E.bruit(1, -1.6, 10); E.sousTitre('Un morceau de plafond s’écrase juste à côté de vous. Là-haut, la chaîne du lustre grince encore.', '', 4); } });
    c.declencheur({ id: 'acc_t_attente', x: 11, z: -13, w: 7.5, d: 10, quand: (E, j) => { E.flag('acc_tv', 1); E.son('tv', 14.7, -1.7, 1.1);
      E.apres(2.4, E2 => { E2.son('ding', 12.4, -1.5, 1); E2.sousTitre('« Numéro treize… C’est à vous. »', 'Haut-parleur', 4); });
      E.apres(4.5, E2 => { const q = E2.joueurs().filter(o => E2.dans(o, 10, -14, 9.5, 12.8)); for (const o of q) E2.hallucination(o, 'visage'); E2.effet('lumieres', 1.2); }); } });
    c.ecriture({ x: 19.33, y: 2.3, z: -11, face: 'o', texte: 'ATTENDEZ VOTRE TOUR', uv: true, w: 2.4, h: .4 });

    /* ================= patrouille, repères, départ ================= */
    c.patrouille([[0, -11], [-5, -3], [5, -4], [-7.5, -11], [-15, 0], [-14.5, -6.5], [15, 0], [14.5, -8], [15, 5], [-7, 7], [7, 7], [-6, 15.5], [6, 15.5], [0, 17.5], [-17, 0], [17, 0]]);
    c.depart(0, -18, PI);
    c.repere('acc_hall', 0, -8, PI); c.repere('acc_reception', -7.6, -8, -PI / 2); c.repere('acc_attente', 14.5, -6, PI); c.repere('acc_vestiaire', 15, 4, PI);
    c.repere('acc_admissions', -15, -7, PI); c.repere('acc_galerie', 0, 13.5, PI); c.repere('acc_palier', 0, 4.5, PI); c.repere('acc_linge', 7, 6, PI); c.repere('acc_ascenseurs', -7, 6, PI / 2); c.repere('acc_lustre', -1.5, -3.3, PI);

    /* ================= LES ÉNIGMES ================= */
    const LIGNES = [[0, '(Grésillements.) … Accueil de Saint-Aubert, bonsoir.'], [3.2, 'Vous êtes en retard. Le docteur n’aime pas attendre.'],
      [7, () => 'Votre admission a été enregistrée la nuit du ' + D.date + '. Le registre est sur le comptoir.'], [12, 'Vos effets personnels vous attendent au tableau des clés. Le même crochet, comme toujours.'],
      [16.5, 'Et surtout… ne courez pas dans les couloirs. Il entend tout.'], [21, '(Une respiration lente, tout près du combiné. Puis, dans un murmure :) … Je vous vois.']];
    c.enigme({ id: 'acc_appel', nom: 'L’appel de minuit', etat: { ph: 0, tr: 0, t0: 0, l: 0, essais: 0, ok: 0 },
      solution: () => 'Décrocher le téléphone (la voix donne la nuit du ' + D.date + ') → registre → crochet n° ' + D.crochet + ' au tableau des clés',
      avancer(E, dt) { const e = E.etat;
        if (e.ph === 0 && E.flag('acc_claque') && E.t > E.flag('acc_claque') + 4.5) { e.ph = 1; e.tr = 0; E.objectif('Le téléphone de l’accueil sonne… Allez décrocher.'); }
        if (e.ph === 1) { e.tr -= dt; if (e.tr <= 0) { e.tr = 3.3; E.son('sonnerie', -6.45, -7.45, 1.4); } }
        if (e.ph === 2) { const k = E.t - e.t0; while (e.l < LIGNES.length && k >= LIGNES[e.l][0]) { const t = LIGNES[e.l][1]; E.sousTitre(typeof t === 'function' ? t() : t, 'Voix au téléphone', 5); e.l++; }
          if (e.l >= LIGNES.length && k > 24) { e.ph = 3; E.flag('acc_appel_fin', E.t); E.son('clic', -6.45, -7.45, 1); E.effet('lumieres', 1.8); E.son('souffleCourt', -6.4, -7.4, .9); if (!e.ok) E.objectif('Trouvez la bonne clé au tableau des clés, derrière le comptoir'); } } },
      interagir(E, j, cible, a) { const e = E.etat;
        if (cible.id === 'acc_tel') {
          if (e.ph === 0) { E.message(j, 'Tonalité morte. Le fil est arraché du mur… et pourtant, le combiné est tiède.'); return; }
          if (e.ph === 1) { e.ph = 2; e.t0 = E.t; e.l = 0; E.son('clic', -6.45, -7.45, 1); return; }
          if (e.ph === 2) { E.message(j, 'La voix continue de parler, sans vous écouter.'); return; }
          E.son('clic', -6.45, -7.45, .8); E.sousTitre('(Une tonalité… puis la même voix, enregistrée :) « …la nuit du ' + D.date + '… le même crochet, comme toujours… »', 'Voix au téléphone', 6); return; }
        if (cible.id === 'acc_cles') { if (a.v == null || a.v === 'lu') return; if (e.ok) { E.message(j, 'Vous avez déjà pris la clé qui vous était destinée.'); return; }
          if (parseInt(a.v, 10) === D.crochet) { e.ok = 1; E.donner(j, 'cle_administration'); E.son('pris', -9.8, -7.4, 1);
            E.message(null, 'Au crochet n° ' + D.crochet + ', parmi les effets d’un patient, une grosse clé étiquetée « ADMINISTRATION — AILE A ».', '#ffd166'); E.objectif('La clé de l’Administration ouvre l’aile A (couloir ouest du hall)'); return; }
          e.essais++; E.son('verrou', -9.8, -7.4, .8); E.refuser(j, 'Crochet n° ' + parseInt(a.v, 10) + ' : un trousseau rouillé… il n’ouvre rien ici. Vous le raccrochez.');
          if (e.essais % 2 === 0) { E.son('grille', -9.8, -7.4, .7); E.bruit(-9.8, -7.4, 14); E.message(j, 'Tout un trousseau tombe du tableau dans un fracas métallique.'); }
          if (e.essais === 3) E.hallucination(j, 'rire'); } },
      resolue: e => !!e.ok });
    c.enigme({ id: 'acc_horloge', nom: 'L’heure qui saigne', etat: { ok: 0 },
      solution: () => 'L’horloge qui pleure est celle ' + ['du hall (au-dessus de la grille)', 'de la salle d’attente', 'de la galerie des portraits'][D.pleure] + ' : ' + heureTxt(D.pleure) + ' → code du vestiaire ' + D.codeVest,
      avancer(E) { if (!E.etat.ok && E.porteOuverte('acc_p_vestiaire')) { E.etat.ok = 1; E.message(null, 'Le clavier clignote vert. Le vestiaire du personnel s’ouvre.', '#ffd166'); E.son('bon', 15, 1.2, 1); } },
      resolue: e => !!e.ok });
    c.enigme({ id: 'acc_lustre', nom: 'Sous le lustre', etat: { t: 0, ok: 0, solo: null },
      solution: () => 'Deux joueurs maintiennent E sur les deux côtés du lustre 2 s (ou, seul : pied-de-biche en main sur le reflet, rester 6 s à côté — très bruyant)',
      avancer(E, dt) { const e = E.etat; if (e.ok) return;
        const g = E.tenants('acc_lustre_g').length, d = E.tenants('acc_lustre_d').length;
        if (g && d) { e.t = +(e.t + dt).toFixed(3); if (!e.cr) { e.cr = 1; E.son('grince', -1.5, -5.5, 1); } if (e.t >= 2.2) this._gagne(E); }
        else { e.t = Math.max(0, +(e.t - dt * 2).toFixed(3)); if (e.cr && e.t === 0) { e.cr = 0; E.son('pose', -1.5, -5.5, 1.2); } }
        if (e.solo) { const j = E.tous().find(p => p.id === e.solo.j); if (!j || j.et !== 0 || Math.hypot(j.x + 1.5, j.z + 4.1) > 2.2) { e.solo = null; E.son('pose', -1.5, -5.5, 1.4); E.bruit(-1.5, -5.5, 10); E.message(null, 'Le lustre retombe lourdement.'); }
          else { const av = Math.floor(e.solo.k); e.solo.k = +(e.solo.k + dt).toFixed(3); if (Math.floor(e.solo.k) !== av) { E.son('grince', -1.5, -5.5, 1.2); E.bruit(-1.5, -5.5, 18); } if (e.solo.k >= 6) this._gagne(E); } } },
      _gagne(E) { const e = E.etat; e.ok = 1; e.solo = null; for (const id of ['acc_cassette1', 'acc_lustre_piles', 'acc_lustre_seringue']) E.objet(id, true); E.son('craque', -1.5, -5.5, 1.2); E.bruit(-1.5, -5.5, 12);
        E.message(null, 'L’armature se soulève dans un grincement. Dessous : une cassette, des piles… et une seringue encore pleine.', '#ffd166'); },
      interagir(E, j, cible, a) { const e = E.etat; if (cible.id !== 'acc_lustre_pied') return; if (e.ok) { E.message(j, 'Il n’y a plus rien sous le lustre.'); return; }
        if (a.it === 'pied') { if (e.solo) return; e.solo = { j: j.id, k: 0 }; E.message(j, 'Tu cales le pied-de-biche sous l’armature et tu pèses de tout ton poids… Reste à côté (6 s). Ça va faire du bruit.', '#ffb3a0'); return; }
        E.message(j, E.a(j, 'pied') ? 'Prends le pied-de-biche en main (molette ou 1-9) pour faire levier.' : 'Une cassette brille sous l’armature. Trop lourd pour une seule personne : à deux, de chaque côté… ou avec un levier.'); },
      aideBot(E, bot) { const g = E.tenants('acc_lustre_g').filter(x => !x.bot).length, d = E.tenants('acc_lustre_d').filter(x => !x.bot).length;
        if (g && !d) return { tenir: 'acc_lustre_d' }; if (d && !g) return { tenir: 'acc_lustre_g' };
        if (E.joueurs().some(x => !x.bot && Math.hypot(x.x + 1.5, x.z + 5.5) < 4)) return { dire: 'Ce lustre… prends un côté, je soulève l’autre.' }; return null; },
      resolue: e => !!e.ok });
  },

  demarrer(E) { E.objectif('Entrez dans le hall de l’hôpital…'); },

  avancer(E, dt) {
    /* 1) l'intro : la porte claque derrière les joueurs */
    if (!E.flag('acc_claque') && (E.t > 8 || E.humains().some(j => j.z > -15.3))) {
      for (const j of E.joueurs()) if (j.z < -19.4) E.teleporter(j, 0, -18.4, PI);
      E.porte('acc_entree', { ouvert: false }); E.flag('acc_claque', E.t); E.son('claque', 0, -20, 1.6); E.son('porteF', 0, -20, 1.2); E.effet('secousse', 1); E.effet('lumieres', 1.6);
      E.sousTitre('BLAM ! Les portes d’entrée se sont refermées toutes seules.', '', 4); E.objectif('Trouvez un autre moyen de sortir…'); }
    /* 2) le Docteur se réveille après l'appel (ou au bout d'un moment) */
    const dif = E.difficulte, retard = [70, 25, 10][dif] ?? 25, fin = E.flag('acc_appel_fin');
    if (!E.flag('acc_doc_on') && ((fin && E.t > fin + retard) || E.t > [260, 170, 110][dif])) {
      E.flag('acc_doc_on', 1); if (!E.docteur.actif()) E.docteur.activer(true); E.sousTitre('Des pas lourds, quelque part au-dessus du hall. Puis plus rien.', '', 5); E.son('pasDoc', 7, -6, .9); }
    if (!E.flag('souffle') && (E.sceaux() >= 1 || E.t > [700, 480, 300][dif])) E.flag('souffle', 1);
    /* 3) les sceaux se brisent sur la grille */
    const n = E.sceaux(); if (n > (E.flag('acc_nsceaux') || 0)) { E.flag('acc_nsceaux', n); E.son('sceau', 0, 2.8, 1.4); E.son('craque', 0, 2.8, .9);
      if (n < 3) E.sousTitre('Dans le hall, un sceau de cire se fend sur la grande grille (' + n + '/3).', '', 5); }
    /* 4) la finale : la grille s'ouvre, l'alarme, le Docteur fonce sur vous */
    if (n >= 3 && !E.flag('acc_finale')) {
      E.flag('acc_finale', 1); E.flag('acc_alarme', 1); E.porte('acc_grille', { verrou: false, ouvert: true }); E.son('grille', 0, 3, 1.5); E.son('alerte', 0, -5, 1.2); E.effet('secousse', 1.2); E.effet('lumieres', 2.5);
      E.objectif('La grille est ouverte ! Descendez au sous-sol — tous ensemble, vite.'); E.sousTitre('Le troisième sceau tombe. La grande grille s’ouvre d’un coup… et un hurlement monte de partout à la fois.', '', 6);
      if (!E.docteur.actif()) E.docteur.activer(true);
      const cible = E.joueurs().filter(j => !j.bot).sort((a, b) => Math.hypot(a.x, a.z - 2) - Math.hypot(b.x, b.z - 2))[0] || E.joueurs()[0];
      if (cible) { const [dx, dz] = cible.x > 0 ? [-12, 16] : [12, 16]; E.docteur.apparaitre(dx, dz); E.apres(1.5, E2 => { const c2 = E2.joueurs().find(j => j.id === cible.id); if (c2) E2.docteur.chasser(c2); }); } }
  },

  /* ------------------------------ client : décor animé ------------------------------ */
  preparer(R) {
    const T = R.THREE, P = window.PAV13, A = this._a = {}; P.remplacer(R, ['accueil']);
    /* l'extérieur : nuit, lune, arbres (vu par la porte ouverte au début) */
    const ciel = P.tex(T, 512, 256, (c, w, h) => { const g = c.createLinearGradient(0, 0, 0, h); g.addColorStop(0, '#0a1424'); g.addColorStop(.7, '#1b2a40'); g.addColorStop(1, '#0d1118'); c.fillStyle = g; c.fillRect(0, 0, w, h);
      c.fillStyle = '#e8ecf0'; c.beginPath(); c.arc(380, 60, 22, 0, 2 * PI); c.fill(); c.fillStyle = 'rgba(232,236,240,.08)'; c.beginPath(); c.arc(380, 60, 60, 0, 2 * PI); c.fill();
      c.fillStyle = '#05070a'; for (let i = 0; i < 26; i++) { const x = i * 21 + (i % 3) * 7, hh = 70 + (i * 53) % 90; c.beginPath(); c.moveTo(x - 18, h); c.lineTo(x, h - hh); c.lineTo(x + 18, h); c.fill(); } c.fillRect(0, h - 30, w, 30); });
    const fond = new T.Mesh(new T.PlaneGeometry(14, 7), new T.MeshBasicMaterial({ map: ciel, fog: false })); fond.position.set(0, 3, -22.4); R.scene.add(fond); A.fond = fond;
    const lune = new T.SpotLight(0x8aa4d0, 6, 14, .6, .6, 1.2); lune.position.set(0, 3.2, -21.8); lune.target.position.set(0, 0, -16); R.scene.add(lune); R.scene.add(lune.target); A.lune = lune;
    /* les hautes fenêtres du hall (vitres bleutées, lumière de lune qui tombe en biais) */
    const vit = new T.MeshBasicMaterial({ color: 0x3a4c6a, transparent: true, opacity: .85 }), cad = P.m(T, '#1a1a1a', .7);
    for (const x of [-6, -2.5, 2.5, 6]) { const v = new T.Mesh(new T.PlaneGeometry(1.4, 2.4), vit); v.position.set(x, 5.6, -14.83); R.scene.add(v); for (const k of [-1, 0, 1]) { const b = new T.Mesh(new T.BoxGeometry(.05, 2.4, .04), cad); b.position.set(x + k * .7, 5.6, -14.82); R.scene.add(b); } const b2 = new T.Mesh(new T.BoxGeometry(1.45, .05, .04), cad); b2.position.set(x, 5.6, -14.82); R.scene.add(b2); }
    const rayon = new T.SpotLight(0x7f9cd0, 2.4, 18, .38, .75, 1.2); rayon.position.set(-1.5, 6.8, -14.4); rayon.target.position.set(-2.2, 0, -6.5); R.scene.add(rayon); R.scene.add(rayon.target); A.rayon = rayon;
    /* la chaîne du lustre qui pend encore du plafond */
    const ch = new T.Group(); ch.position.set(-1.5, 7.45, -5.5); R.scene.add(ch); A.chaine = ch; const mc = P.m(T, '#3a3530', .5, .8);
    for (let i = 0; i < 14; i++) { const l = new T.Mesh(new T.TorusGeometry(.06, .015, 5, 10), mc); l.position.y = -i * .1; l.rotation.y = i % 2 ? PI / 2 : 0; ch.add(l); }
    const rosace = new T.Mesh(new T.CylinderGeometry(.5, .35, .12, 20), P.m(T, '#cfc8b4', .8)); rosace.position.set(-1.5, 7.44, -5.5); R.scene.add(rosace);
    /* les draps de la lingerie */
    A.draps = []; const dm = new T.MeshStandardMaterial({ color: 0xd8d4c8, roughness: .95, side: T.DoubleSide, transparent: true, opacity: .93 });
    for (const [x, z] of [[5.6, 5.2], [7.2, 6.8], [8.6, 5.2], [5.8, 8.4], [8.4, 8.6]]) { const p = new T.Mesh(new T.PlaneGeometry(1.3, 1.9, 4, 6), dm); p.position.set(x, 1.95, z); p.castShadow = true; R.scene.add(p); A.draps.push({ p, x, z, ph: x * 1.7 + z }); const fil = new T.Mesh(new T.CylinderGeometry(.006, .006, 1.6, 4), P.m(T, '#888', .5, .5)); fil.rotation.z = PI / 2; fil.position.set(x, 2.92, z); R.scene.add(fil); }
    const sil = P.silhouette(T, '#0a0a0a', .92); sil.position.set(7.25, 0, 7.3); R.scene.add(sil); A.silDrap = sil;
    /* écran du distributeur, télé */
    A.tv = R.obj('acc_tv'); A.aff = R.obj('acc_afficheur'); A.asc = R.obj('acc_ascenseur'); A.lustre = R.obj('acc_lustre'); A.portrait = R.obj('acc_portrait_3'); A.fauteuil = R.obj('acc_fauteuil_asc');
    if (A.portrait) A.portrait.userData.y0 = A.portrait.position.y; if (A.fauteuil) A.fauteuil.userData.x0 = A.fauteuil.position.x;
    A.debris = new T.Group(); for (let i = 0; i < 7; i++) { const d = new T.Mesh(new T.DodecahedronGeometry(.08 + i * .02, 0), P.m(T, '#cfc8b4', .9)); d.position.set((i % 3) * .3 - .3, 0, Math.floor(i / 3) * .3 - .2); d.castShadow = true; A.debris.add(d); } A.debris.position.set(1, 7.2, -1.6); A.debris.visible = false; R.scene.add(A.debris);
  },

  rendu(R, dt) {
    const A = this._a; if (!A) return; const P = window.PAV13, t = R.t, T = R.THREE;
    /* extérieur : visible tant que la porte est ouverte */
    const claque = R.flag('acc_claque'); if (A.fond) A.fond.visible = !claque; if (A.lune) A.lune.intensity = claque ? 0 : 6;
    if (A.chaine) { A.chaine.rotation.z = Math.sin(t * .7) * .05; A.chaine.rotation.x = Math.sin(t * .53) * .04; }
    /* draps qui ondulent ; la silhouette derrière le drap disparaît quand on approche */
    for (const d of A.draps || []) { const pos = d.p.geometry.attributes.position; for (let i = 0; i < pos.count; i++) { const y = pos.getY(i), x = pos.getX(i), f = (.95 - y) / 1.9; pos.setZ(i, Math.sin(t * 1.3 + d.ph + x * 2) * .06 * f * f + Math.sin(t * 2.7 + y) * .01); } pos.needsUpdate = true; }
    const dr = P.depuis(R, 'acc_drap'); if (A.silDrap) { A.silDrap.visible = dr < 0 || dr < .55; if (dr >= 0 && dr < .55) A.silDrap.position.x = 7.25 + dr * 1.5; }
    if (dr >= 0 && A.draps[1]) { const k = Math.min(1, dr / .8); A.draps[1].p.position.y = 1.95 - k * 1.5; A.draps[1].p.rotation.x = -k * 1.4; }
    /* télé et afficheur de la salle d'attente */
    const tv = P.depuis(R, 'acc_tv'), ecr = A.tv?.getObjectByName('ecran');
    if (ecr && ecr.material.map?.userData?.canvas) { const on = tv >= 0 && tv < 7.5; if (on || ecr.userData.on) { const cv = ecr.material.map.userData.canvas, c = cv.getContext('2d'); const id = c.createImageData(cv.width, cv.height);
        for (let i = 0; i < id.data.length; i += 4) { const v = on ? Math.random() * 255 : 8; id.data[i] = id.data[i + 1] = id.data[i + 2] = v; id.data[i + 3] = 255; } c.putImageData(id, 0, 0);
        if (on && tv > 4.4 && tv < 4.75) { c.fillStyle = '#000'; c.beginPath(); c.ellipse(64, 50, 22, 30, 0, 0, 2 * PI); c.fill(); c.fillStyle = '#ddd'; c.fillRect(52, 42, 7, 4); c.fillRect(69, 42, 7, 4); }
        ecr.material.map.needsUpdate = true; ecr.material.color.setScalar(on ? 1 : .5); ecr.userData.on = on; } }
    const aff = A.aff?.getObjectByName('ecran'); if (aff && aff.material.map?.userData?.canvas) { const v = tv >= 2.4 ? '13' : String(40 + (Math.floor(t / 9) % 6)); if (aff.userData.v !== v || (tv >= 2.4 && tv < 6)) { aff.userData.v = v; const cv = aff.material.map.userData.canvas, c = cv.getContext('2d');
      c.fillStyle = '#120000'; c.fillRect(0, 0, cv.width, cv.height); const cl = tv >= 2.4 && tv < 6 && Math.floor(t * 4) % 2 ? '#ff8060' : '#ff2a10'; c.fillStyle = cl; c.font = 'bold 26px monospace'; c.textAlign = 'left'; c.fillText('NUMÉRO', 14, 58); c.font = 'bold 64px monospace'; c.textAlign = 'right'; c.fillText(v, 244, 72); aff.material.map.needsUpdate = true; } }
    /* l'ascenseur : les portes s'ouvrent seules sur une silhouette, puis la cabine tombe */
    const as = P.depuis(R, 'acc_asc'); if (A.asc) { const pg = A.asc.getObjectByName('pg'), pd = A.asc.getObjectByName('pd'), s = A.asc.getObjectByName('silhouette'), cab = A.asc.getObjectByName('cabine'), vo = A.asc.getObjectByName('voyant');
      let o = 0; if (as >= 0) { o = as < .4 ? 0 : as < 1.6 ? (as - .4) / 1.2 : as < 3.6 ? 1 : as < 4.4 ? 1 - (as - 3.6) / .8 : 0; }
      if (pg) pg.position.x = -.38 - o * .72; if (pd) pd.position.x = .38 + o * .72; if (s) s.visible = as > .5 && as < 4.3 && !(as > 2.9 && as < 3.0);
      if (cab) cab.position.y = as > 4.4 ? -Math.min(30, (as - 4.4) * (as - 4.4) * 9) : 0; if (vo) vo.material.color.setHex(as >= 0 && as < 4.4 ? (Math.floor(t * 3) % 2 ? 0xff3020 : 0x401010) : 0x401010); }
    /* le lustre qu'on soulève */
    const el = R.etat('acc_lustre'); if (A.lustre && el) { const k = el.ok ? 1 : el.solo ? el.solo.k / 6 * .8 : el.t / 2.2; const cible = k * .42; A.lustre.userData.lift = (A.lustre.userData.lift || 0) + (cible - (A.lustre.userData.lift || 0)) * Math.min(1, dt * 6);
      const an = A.lustre.getObjectByName('anneau'); if (an) { an.position.y = .25 + A.lustre.userData.lift; an.rotation.z = -.12 - A.lustre.userData.lift * .5; } }
    /* le portrait du docteur qui tombe */
    const pr = P.depuis(R, 'acc_portrait'); if (A.portrait && pr >= 0) { const k = Math.min(1, pr / .45); A.portrait.position.y = A.portrait.userData.y0 - k * 1.2; A.portrait.rotation.x = -k * 1.35; A.portrait.position.z = 19.83 - k * .5; }
    /* le fauteuil roulant du couloir des ascenseurs avance tout seul pendant l'événement */
    if (A.fauteuil && as >= 0) A.fauteuil.position.x = A.fauteuil.userData.x0 - Math.min(1.2, as * .25);
    /* plâtre qui tombe */
    const pl = P.depuis(R, 'acc_platre'); if (A.debris) { A.debris.visible = pl >= 0 && pl < 30; if (pl >= 0) A.debris.position.y = Math.max(.08, 7.2 - pl * pl * 20); }
    /* le rayon de lune pâlit quand l'alarme sonne */
    if (A.rayon) A.rayon.intensity = R.flag('acc_alarme') ? .8 + Math.random() * .4 : 2.4;
  },
});
}
