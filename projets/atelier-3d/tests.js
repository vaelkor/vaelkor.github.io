// tests.js : chargé seulement avec ?test=1. Aucun envoi réel : fetch vers FormSubmit est simulé.
"use strict";
(async () => {
  if (document.readyState === "loading") await new Promise(r => addEventListener("DOMContentLoaded", r));
  await new Promise(r => setTimeout(r, 50));
  const vraiFetch = window.fetch.bind(window);
  // sécurité : en mode test, aucune requête ne part vers FormSubmit
  window.fetch = (url, opts) => {
    if (/formsubmit\.co/i.test(String(url))) return Promise.reject(new Error("FormSubmit bloqué en mode test"));
    return vraiFetch(url, opts);
  };

  const boutonExemple = document.querySelector("#test-exemple");   // gardé avant qu'un fichier testé ne remplace le message
  const res = [];
  let pass = 0, fail = 0;
  const ok = (nom, cond, info) => { if (cond) pass++; else fail++; res.push((cond ? "PASS " : "FAIL ") + nom + (cond || info === undefined ? "" : "  → " + info)); };
  const proche = (a, b, tol) => Math.abs(a - b) <= (tol == null ? 1e-6 : tol);
  const leve = (f, re) => { try { f(); return false; } catch (e) { return e instanceof STL.ErreurSTL && (!re || re.test(e.message)); } };
  const attendre = ms => new Promise(r => setTimeout(r, ms));

  // ---------- fabrication de STL de test ----------
  // pavé [x0,x1]×[y0,y1]×[z0,z1], triangles orientés vers l'extérieur
  function pave(x0, y0, z0, x1, y1, z1) {
    const P = [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0], [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]];
    const F = [[0, 2, 1], [0, 3, 2], [4, 5, 6], [4, 6, 7], [0, 1, 5], [0, 5, 4], [1, 2, 6], [1, 6, 5], [2, 3, 7], [2, 7, 6], [3, 0, 4], [3, 4, 7]];
    return F.map(f => f.map(i => P[i]));
  }
  function binaire(tris, entete) {
    const buf = new ArrayBuffer(84 + tris.length * 50), dv = new DataView(buf);
    const h = entete || "test binaire";
    for (let i = 0; i < Math.min(80, h.length); i++) dv.setUint8(i, h.charCodeAt(i));
    dv.setUint32(80, tris.length, true);
    tris.forEach((t, k) => { let o = 84 + k * 50 + 12; t.forEach(p => p.forEach(v => { dv.setFloat32(o, v, true); o += 4; })); });
    return buf;
  }
  function texte(tris) {
    let s = "solid cube_main\n";
    tris.forEach(t => { s += " facet normal 0 0 0\n  outer loop\n" + t.map(p => "   vertex " + p.map(v => v.toExponential(6)).join(" ") + "\n").join("") + "  endloop\n endfacet\n"; });
    return new TextEncoder().encode(s + "endsolid cube_main\n").buffer;
  }
  const enc = s => new TextEncoder().encode(s).buffer;

  // ---------- lecture ----------
  const cube = pave(0, 0, 0, 10, 10, 10);
  let m = STL.lire(binaire(cube));
  ok("binaire : 12 triangles", m.triangles === 12 && m.positions.length === 108 && m.format === "binaire");
  m = STL.lire(texte(cube));
  ok("texte : 12 triangles", m.triangles === 12 && m.format === "texte" && m.nom === "cube_main");
  ok("texte : coordonnées lues", m.positions[0] === 0 && Math.max(...m.positions) === 10);
  m = STL.lire(binaire(cube, "solid trompeur (en-tete binaire qui commence par solid)"));
  ok("binaire dont l'en-tête commence par « solid »", m.format === "binaire" && m.triangles === 12);
  const cubeMain = enc("solid t\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid t\n");
  ok("texte écrit à la main (1 triangle)", STL.lire(cubeMain).triangles === 1);
  ok("texte avec majuscules / CRLF", STL.lire(enc("SOLID x\r\n FACET NORMAL 0 0 1\r\n OUTER LOOP\r\n VERTEX 0 0 0\r\n VERTEX 1 0 0\r\n VERTEX 0 1 0\r\n ENDLOOP\r\n ENDFACET\r\nENDSOLID")).triangles === 1);
  const binTrop = binaire(cube); const plus = new Uint8Array(binTrop.byteLength + 3); plus.set(new Uint8Array(binTrop));
  ok("binaire avec octets en trop à la fin", STL.lire(plus.buffer).triangles === 12);

  // fichiers abîmés
  ok("fichier vide refusé", leve(() => STL.lire(new ArrayBuffer(0)), /vide/));
  ok("vertex incomplet refusé", leve(() => STL.lire(enc("solid x\nfacet normal 0 0 1\nouter loop\nvertex 0 0\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid")), /illisible/));
  ok("vertex non numérique refusé", leve(() => STL.lire(enc("solid x\nfacet normal 0 0 1\nouter loop\nvertex 0 0 abc\nvertex 1 0 0\nvertex 0 1 0\nendloop\nendfacet\nendsolid")), /illisible/));
  ok("triangle incomplet refusé", leve(() => STL.lire(enc("solid x\nfacet normal 0 0 1\nouter loop\nvertex 0 0 0\nvertex 1 0 0\nendloop\nendfacet\nendsolid")), /abîmé/));
  ok("solid sans triangle refusé", leve(() => STL.lire(enc("solid vide\nendsolid vide\n")), /Aucun/));
  ok("texte quelconque refusé", leve(() => STL.lire(enc("Bonjour, ceci n'est pas un STL du tout, juste du texte."))));
  const aleatoire = new Uint8Array(1000); for (let i = 0; i < aleatoire.length; i++) aleatoire[i] = (i * 7919 + 13) % 251;
  ok("octets au hasard refusés", leve(() => STL.lire(aleatoire.buffer)));
  const tronque = binaire(cube).slice(0, 84 + 50 * 5);
  ok("binaire tronqué refusé", leve(() => STL.lire(tronque)));
  const nan = binaire(cube); new DataView(nan).setFloat32(84 + 12, NaN, true);
  ok("binaire avec NaN refusé", leve(() => STL.lire(nan), /invalides/));
  ok("pas un ArrayBuffer refusé", leve(() => STL.lire("solid")));

  // ---------- mesures ----------
  let me = STL.mesurer(STL.lire(binaire(cube)).positions);
  ok("cube 10 mm : volume 1000 mm³", proche(me.volume, 1000, 1e-3), me.volume);
  ok("cube 10 mm : volume signé positif", me.volumeSigne > 0);
  ok("cube 10 mm : surface 600 mm²", proche(me.surface, 600, 1e-3), me.surface);
  ok("cube 10 mm : boîte 10 × 10 × 10", me.taille.every(v => proche(v, 10)) && me.min.every(v => v === 0));
  ok("cube 10 mm : fermé", me.ferme === true);
  ok("cube texte = cube binaire", proche(STL.mesurer(STL.lire(texte(cube)).positions).volume, 1000, 1e-3));
  me = STL.mesurer(STL.lire(binaire(pave(-5, 2, 3, 15, 12, 8))).positions);
  ok("pavé 20 × 10 × 5 : volume 1000, surface 700", proche(me.volume, 1000, 1e-3) && proche(me.surface, 700, 1e-3), me.volume + " / " + me.surface);
  ok("pavé : dimensions", proche(me.taille[0], 20) && proche(me.taille[1], 10) && proche(me.taille[2], 5));
  me = STL.mesurer(STL.lire(binaire(pave(1000, 1000, 1000, 1010, 1010, 1010))).positions);
  ok("cube loin de l'origine : volume 1000", proche(me.volume, 1000, 0.05), me.volume);
  const tetra = [[[0, 0, 0], [0, 3, 0], [3, 0, 0]], [[0, 0, 0], [3, 0, 0], [0, 0, 3]], [[0, 0, 0], [0, 0, 3], [0, 3, 0]], [[3, 0, 0], [0, 3, 0], [0, 0, 3]]];
  me = STL.mesurer(STL.lire(binaire(tetra)).positions);
  ok("tétraèdre (arêtes 3) : volume 4,5", proche(me.volume, 4.5, 1e-4) && me.volumeSigne > 0, me.volume);
  ok("tétraèdre : surface 3×4,5 + 9√3/2", proche(me.surface, 13.5 + 9 * Math.sqrt(3) / 2, 1e-4), me.surface);
  const inverse = cube.map(t => [t[0], t[2], t[1]]);
  me = STL.mesurer(STL.lire(binaire(inverse)).positions);
  ok("cube à l'envers : volume 1000 (signé -1000)", proche(me.volume, 1000, 1e-3) && proche(me.volumeSigne, -1000, 1e-3));
  me = STL.mesurer(STL.lire(binaire(cube.slice(1))).positions);
  ok("cube troué : maillage ouvert détecté", me.ferme === false);
  const deux = STL.mesurer(STL.lire(binaire(pave(0, 0, 0, 10, 10, 10).concat(pave(20, 0, 0, 30, 10, 10)))).positions);
  ok("deux cubes : volume 2000, fermé", proche(deux.volume, 2000, 1e-3) && deux.ferme === true);
  const ech = STL.aLEchelle(STL.mesurer(STL.lire(binaire(cube)).positions), 2);
  ok("échelle ×2 : volume ×8, surface ×4, taille ×2", proche(ech.volume, 8000, 1e-2) && proche(ech.surface, 2400, 1e-2) && proche(ech.taille[0], 20));

  // ---------- plateau ----------
  const B = [220, 220, 250];
  ok("plateau : 100³ tel quel", STL.tientSurPlateau([100, 100, 100], B).mode === "ok");
  ok("plateau : 220 × 220 × 250 pile", STL.tientSurPlateau([220, 220, 250], B).mode === "ok");
  ok("plateau : tourné de 90°", STL.tientSurPlateau([210, 150, 10], [160, 220, 250]).mode === "tourne");
  ok("plateau : couché", STL.tientSurPlateau([230, 100, 50], B).mode === "couche");
  const gros = STL.tientSurPlateau([300, 10, 10], B);
  ok("plateau : trop grand + échelle max 83 %", gros.mode === "non" && Math.floor(gros.echelleMax * 100) === 83, JSON.stringify(gros));
  ok("plateau : 400 × 400 × 450 sur grand format", STL.tientSurPlateau([400, 400, 450], [400, 400, 450]).mode === "ok");
  ok("plateau : 221 × 221 × 251 refusé", STL.tientSurPlateau([221, 221, 251], B).mode === "non");

  // ---------- estimation ----------
  const mc = STL.mesurer(STL.lire(binaire(cube)).positions);
  let e = STL.estimer(mc, { remplissage: 0.15, parois: 2 });
  ok("estimation : coque = surface × 2 × 0,42", proche(e.coque, 504, 1e-3), e.coque);
  ok("estimation : plastique = 504 + 496 × 15 %", proche(e.plastique, 504 + 496 * 0.15, 1e-3), e.plastique);
  ok("estimation : poids = plastique × 1,24 g/cm³", proche(e.grammes, (504 + 74.4) / 1000 * 1.24, 1e-6), e.grammes);
  e = STL.estimer(mc, { remplissage: 1 });
  ok("estimation : 100 % rempli = cube plein 1,24 g", proche(e.grammes, 1.24, 1e-6), e.grammes);
  ok("estimation : longueur de filament 1,75 mm", proche(e.metres, 1000 / (Math.PI * 0.875 * 0.875) / 1000, 1e-6), e.metres);
  e = STL.estimer(mc, { remplissage: 0 });
  ok("estimation : 0 % rempli = juste la coque", proche(e.plastique, 504, 1e-3));
  ok("estimation : temps min < temps max", e.tempsMin > 0 && e.tempsMin < e.tempsMax);
  ok("estimation : 50 couches de 0,2 mm", e.couches === 50);
  const mince = STL.mesurer(STL.lire(binaire(pave(0, 0, 0, 50, 50, 0.6))).positions);
  ok("estimation : pièce fine, coque ≤ volume", proche(STL.estimer(mince).plastique, mince.volume, 1e-3));
  ok("estimation : grammes min ≤ g ≤ max", e.grammesMin <= e.grammes && e.grammes <= e.grammesMax);
  ok("format : durée 1 h 30", STL.format.duree(5400) === "1 h 30", STL.format.duree(5400));
  ok("format : durée 1 h", STL.format.duree(3600) === "1 h");
  ok("format : durée 20 min", STL.format.duree(20 * 60) === "20 min");
  ok("format : 4,7 g", STL.format.grammes(4.66) === "4,7 g", STL.format.grammes(4.66));
  ok("format : dimensions", STL.format.dims([134, 69, 27]).replace(/\s/g, " ") === "134 × 69,0 × 27,0 mm" || /134 × 69/.test(STL.format.dims([134, 69, 27])), STL.format.dims([134, 69, 27]));
  ok("format : volume en cm³", STL.format.volume(36441) === "36,4 cm³", STL.format.volume(36441));

  // ---------- formulaire : validation ----------
  const A = Atelier;
  let v = A.validerDemande({});
  ok("validation : tout vide → 3 erreurs", !v.ok && v.erreurs.type && v.erreurs.description && v.erreurs.mail);
  const bon = { type: "Cadeau", description: "Un porte-clés avec mon pseudo", mail: "toi@exemple.fr", delai: "Pas pressé" };
  v = A.validerDemande(bon);
  ok("validation : demande correcte", v.ok, JSON.stringify(v.erreurs));
  ok("validation : type inconnu refusé", !A.validerDemande(Object.assign({}, bon, { type: "Arme" })).ok);
  ok("validation : description trop courte", A.validerDemande(Object.assign({}, bon, { description: " court " })).erreurs.description);
  ok("validation : description trop longue", A.validerDemande(Object.assign({}, bon, { description: "x".repeat(4001) })).erreurs.description);
  ok("validation : e-mail obligatoire", /e-mail/.test(A.validerDemande(Object.assign({}, bon, { mail: "  " })).erreurs.mail || ""));
  ["toto@", "toto", "a@b", "a b@c.fr", "@exemple.fr"].forEach(x => ok("validation : e-mail invalide « " + x + " »", !!A.validerDemande(Object.assign({}, bon, { mail: x })).erreurs.mail));
  ok("validation : e-mail avec + et sous-domaine", A.validerDemande(Object.assign({}, bon, { mail: "prenom.nom+3d@mail.exemple.co.uk" })).ok);
  v = A.validerDemande(Object.assign({}, bon, { lien: "printables.com/model/12345-support" }));
  ok("validation : lien sans https complété", v.ok && v.donnees.lien === "https://printables.com/model/12345-support", v.donnees.lien);
  ok("validation : lien MakerWorld accepté", A.validerDemande(Object.assign({}, bon, { lien: "https://makerworld.com/fr/models/123" })).ok);
  ok("validation : lien javascript: refusé", !!A.validerDemande(Object.assign({}, bon, { lien: "javascript:alert(1)" })).erreurs.lien);
  ok("validation : lien ftp refusé", !!A.validerDemande(Object.assign({}, bon, { lien: "ftp://exemple.fr/x.stl" })).erreurs.lien);
  ok("validation : lien bidon refusé", !!A.validerDemande(Object.assign({}, bon, { lien: "pas un lien" })).erreurs.lien);
  ok("validation : espaces retirés", A.validerDemande(Object.assign({}, bon, { mail: "  toi@exemple.fr  " })).donnees.mail === "toi@exemple.fr");
  const p = A.construirePayload(A.validerDemande(Object.assign({}, bon, { pseudo: "Léo", infosFichier: "Fichier testé : x.stl" })).donnees);
  ok("payload : sujet, réponse, type", /\[Atelier 3D\] Cadeau/.test(p._subject) && /Léo/.test(p._subject) && p._replyto === "toi@exemple.fr" && p["Type de demande"] === "Cadeau");
  ok("payload : infos du fichier jointes", p["Fichier testé (infos)"] === "Fichier testé : x.stl");
  ok("payload : pas d'infos fichier si rien testé", !("Fichier testé (infos)" in A.construirePayload(A.validerDemande(bon).donnees)));
  ok("payload : pseudo vide → Anonyme", A.construirePayload(A.validerDemande(bon).donnees).De === "Anonyme");

  // ---------- adresse ----------
  const adr = A.adresse();
  ok("adresse reconstruite depuis mes-infos.js", typeof MOI !== "undefined" && adr === MOI.contact.nom + "@" + MOI.contact.domaine && /@/.test(adr));
  try {
    const html = await (await vraiFetch(location.pathname.replace(/[^/]*$/, "") + "index.html")).text();
    ok("adresse absente du HTML en clair", !html.includes(adr) && !html.includes(MOI.contact.nom));
  } catch (err) { res.push("SKIP adresse absente du HTML (file://)"); }

  // ---------- formulaire : envoi simulé ----------
  const appels = [];
  let reponse = { ok: true, status: 200, json: { success: "true", message: "ok" } };
  window.fetch = (url, opts) => {
    if (/formsubmit\.co/i.test(String(url))) {
      appels.push({ url: String(url), opts });
      return Promise.resolve({ ok: reponse.ok, status: reponse.status, json: () => Promise.resolve(reponse.json) });
    }
    return vraiFetch(url, opts);
  };
  const q = s => document.querySelector(s);
  const remplir = () => { A.choisirType("Pièce de rechange"); q("#f-desc").value = "Un bouton de rechange pour ma machine à laver"; q("#f-mail").value = "test@exemple.fr"; q("#f-pseudo").value = "Testeur"; q("#f-lien").value = ""; q("#f-pot").value = ""; };
  const soumettre = () => A.soumettre({ preventDefault() {} });

  A.choisirType(""); q("#f-desc").value = ""; q("#f-mail").value = "";
  let r = await soumettre();
  ok("envoi : formulaire vide bloqué", r === "invalide" && appels.length === 0 && q("#f-etat").classList.contains("non"));
  ok("envoi : messages d'erreur affichés", q("#err-desc").textContent.length > 0 && q("#err-mail").textContent.length > 0);
  remplir(); q("#f-mail").value = "pas-un-mail";
  r = await soumettre();
  ok("envoi : e-mail invalide bloqué", r === "invalide" && appels.length === 0 && /valide/.test(q("#err-mail").textContent));
  remplir();
  r = await soumettre();
  const corps = appels[0] ? JSON.parse(appels[0].opts.body) : {};
  ok("envoi : succès simulé", r === "envoye" && appels.length === 1 && q("#f-etat").classList.contains("oui"), r);
  ok("envoi : bonne URL FormSubmit AJAX", appels[0] && appels[0].url === "https://formsubmit.co/ajax/" + adr);
  ok("envoi : JSON + en-têtes", appels[0] && appels[0].opts.method === "POST" && appels[0].opts.headers["Content-Type"] === "application/json" && corps["Type de demande"] === "Pièce de rechange" && corps._replyto === "test@exemple.fr");
  ok("envoi : champs vidés après succès", q("#f-desc").value === "");
  ok("envoi : erreurs effacées", q("#err-mail").textContent === "");
  remplir(); reponse = { ok: false, status: 500, json: { success: "false", message: "panne" } };
  r = await soumettre();
  ok("envoi : erreur serveur affichée", r === "erreur" && q("#f-etat").classList.contains("non") && /Réessaie/.test(q("#f-etat").textContent));
  ok("envoi : bouton réactivé après erreur", !q("#f-envoyer").disabled);
  remplir(); q("#f-pot").value = "robot"; const avant = appels.length;
  r = await soumettre();
  ok("envoi : pot de miel → rien n'est envoyé", r === "robot" && appels.length === avant);
  q("#f-pot").value = "";

  // ---------- testeur intégré ----------
  ok("testeur : fichier abîmé → message d'erreur", !(await A.chargerFichierTest("casse.stl", enc("solid x\nfacet\nvertex 1 2\nendsolid"))) && q("#test-msg").classList.contains("non"));
  ok("testeur : cube chargé", await A.chargerFichierTest("cube.stl", binaire(cube)));
  ok("testeur : dimensions affichées", /10,0 × 10,0 × 10,0 mm/.test(q("#s-dims").textContent), q("#s-dims").textContent);
  ok("testeur : volume affiché 1 cm³", q("#s-vol").textContent === "1,0 cm³", q("#s-vol").textContent);
  ok("testeur : rentre sur le plateau", q("#verdict").classList.contains("ok"));
  ok("testeur : estimation affichée", /g$/.test(q("#e-g").textContent) && /min/.test(q("#e-t").textContent));
  ok("testeur : infos jointes au formulaire", !q("#f-joint").hidden && /cube\.stl/.test(q("#f-joint-txt").textContent));
  q("#r-echelle").value = "3000"; q("#r-echelle").dispatchEvent(new Event("input"));
  ok("testeur : échelle limitée à 1000 % → 100 mm", /100 × 100 × 100 mm/.test(q("#s-dims").textContent), q("#s-dims").textContent);
  q("#r-unite").value = "1000"; q("#r-echelle").value = "100"; q("#r-unite").dispatchEvent(new Event("input"));
  ok("testeur : unité mètres → trop grand", q("#verdict").classList.contains("non"));
  q("#r-unite").value = "1"; q("#r-unite").dispatchEvent(new Event("input"));
  remplir(); appels.length = 0; reponse = { ok: true, status: 200, json: { success: "true" } };
  await soumettre();
  ok("envoi : infos du fichier testé jointes", appels[0] && /cube\.stl/.test(JSON.parse(appels[0].opts.body)["Fichier testé (infos)"] || ""));

  // ---------- exemple du testeur ----------
  if (location.protocol !== "file:") {
    const okEx = await boutonExemple.onclick();
    ok("testeur : exemple (goutte d'eau) chargé", okEx === true && /goutte_eau\.stl/.test(q("#nom-fichier").textContent), q("#test-msg").textContent);
    ok("testeur : exemple sans alerte (maillage fermé)", q("#test-msg").classList.contains("ok"), q("#test-msg").textContent);
  }

  // ---------- vrais modèles ----------
  const attendus = {
    "modeles/phare_a_socle_rocher.stl": { tri: 864, dims: [35, 35, 8], vol: 3730.61, ferme: true },
    "modeles/phare_b_bande1_rouge.stl": { tri: 1296, dims: [26, 26, 17], vol: 6198.85, ferme: true },
    "modeles/phare_c_bande2_blanc.stl": { tri: 1296, dims: [23.5, 23.5, 17], vol: 5001.38, ferme: true },
    "modeles/phare_d_bande3_rouge.stl": { tri: 1296, dims: [21, 21, 17], vol: 3931.37, ferme: true },
    "modeles/phare_e_bande4_blanc.stl": { tri: 1296, dims: [18.5, 18.5, 17], vol: 2988.84, ferme: true },
    "modeles/phare_f_galerie_lanterne.stl": { tri: 1584, dims: [25, 25, 16], vol: 2253.57, ferme: true },
    "modeles/phare_g_toit_rouge.stl": { tri: 1440, dims: [17, 17, 12], vol: 906.8, ferme: true },
    // modèles allégés (décimés) : le maillage n'est plus parfaitement fermé, mais l'aperçu est fidèle
    "modeles/bague_triskele.stl": { tri: 28891, dims: [29.74, 30.991, 8], vol: 1982.75, ferme: false },
    "modeles/bague_vaelkor.stl": { tri: 28467, dims: [28.547, 29.852, 8.4], vol: 1680.49, ferme: false },
    "modeles/bague_viking.stl": { tri: 28741, dims: [28.548, 29.833, 8.4], vol: 1687.97, ferme: false },
    "modeles/boucles_renard_lune.stl": { tri: 27657, dims: [53.915, 29.977, 7.633], vol: 2759.14, ferme: false },
    "modeles/pendentif_hibou_lune.stl": { tri: 27233, dims: [29.5, 40.2, 6.267], vol: 1692.74, ferme: false },
    "modeles/porte_cles_tortue.stl": { tri: 27327, dims: [49.792, 44, 9.495], vol: 5457.81, ferme: false },
    "modeles/plaque_sacs_poubelle.stl": { tri: 27730, dims: [75.615, 76.063, 50], vol: 79289.72, ferme: false },
    "modeles/goutte_eau.stl": { tri: 5184, dims: [25, 25, 49.834], vol: 12390.3, ferme: true },
    "modeles/canard_viking.stl": { tri: 17958, dims: [69.2, 65.998, 58.256], vol: 48243.06, ferme: true },
  };
  const tousLesSTL = [...new Set(REALISATIONS.flatMap(x => x.pieces.concat(...(x.vues || []).map(v => v.pieces)).map(pc => pc.stl)))];
  ok("vrais modèles : chaque fichier utilisé a ses valeurs attendues", tousLesSTL.length === Object.keys(attendus).length && tousLesSTL.every(u => u in attendus), tousLesSTL.filter(u => !(u in attendus)).join(", "));
  if (location.protocol === "file:") res.push("SKIP vrais modèles (file:// : lance un serveur local)");
  else {
    for (const [url, a] of Object.entries(attendus)) {
      try {
        const mm = await A.chargerSTL(url);
        ok(url + " : " + a.tri + " triangles, binaire", mm.triangles === a.tri && mm.format === "binaire", mm.triangles + " " + mm.format);
        ok(url + " : dimensions", mm.mesures.taille.every((t, i) => proche(t, a.dims[i], 0.02)), mm.mesures.taille.join(" "));
        ok(url + " : volume", proche(mm.mesures.volume, a.vol, Math.max(0.5, a.vol * 1e-4)), mm.mesures.volume);
        ok(url + " : maillage " + (a.ferme ? "fermé" : "allégé"), mm.mesures.ferme === a.ferme, mm.mesures.ferme);
      } catch (err) { ok(url + " chargé", false, err.message); }
    }
    let plusLourd = 0, nomLourd = "";
    for (const url of Object.keys(attendus)) {
      const r = await vraiFetch(url, { method: "HEAD" }).catch(() => null);
      const n = r && Number(r.headers.get("content-length"));
      if (n > plusLourd) { plusLourd = n; nomLourd = url; }
    }
    if (plusLourd) ok("chaque modèle < 1,5 Mo", plusLourd < 1.5e6, nomLourd + " : " + plusLourd);
    for (const vieux of ["modeles/boitier_base.stl", "modeles/coeur_bureau.stl", "modeles/sapin.stl"]) {
      const r = await vraiFetch(vieux, { method: "HEAD" }).catch(() => null);
      ok("ancien modèle supprimé : " + vieux, !r || r.status === 404, r && r.status);
    }
  }

  // ---------- données des réalisations ----------
  ok("réalisations : au moins 3, champs obligatoires", REALISATIONS.length >= 3 && REALISATIONS.every(x => x.id && x.titre && x.resume && x.pieces && x.pieces.length && x.pieces.every(pc => /\.stl$/i.test(pc.stl))));
  ok("réalisations : identifiants uniques", new Set(REALISATIONS.map(x => x.id)).size === REALISATIONS.length);
  ok("réalisations : le phare en premier (hero), le canard en dernier", REALISATIONS[0].id === "phare" && REALISATIONS[REALISATIONS.length - 1].id === "canard");
  ok("réalisations : 8 pièces maximum par vue", REALISATIONS.every(x => [x.pieces].concat((x.vues || []).map(v => v.pieces)).every(ps => ps.length <= Visionneuse.MAX_PIECES)));
  ok("réalisations : plus de boîtier, cœur ni sapin", !/boitier|bo[iî]tier|coeur|cœur|sapin/i.test(JSON.stringify(REALISATIONS)));
  ok("page : aucune mention des anciens modèles", !/bo[iî]tier|cœur|sapin/i.test(document.body.innerText));
  await attendre(1500);
  ok("hero : légende du phare monté (35 × 35 × 80 mm)", /Phare/.test(q("#hero-legende").textContent) && /35,0 × 35,0 × 80,0 mm|35 × 35 × 80/.test(q("#hero-legende").textContent.replace(/\s/g, " ")), q("#hero-legende").textContent);
  ok("galerie : une carte par réalisation + la carte « Ta pièce ici »", document.querySelectorAll("#galerie .carte").length === REALISATIONS.length + 1);

  // ---------- rendu WebGL ----------
  if (Visionneuse.disponible()) {
    const c = document.createElement("canvas");
    const vv = new Visionneuse(c, { conserverImage: true, interactive: false, autoRotation: false, tailleFixe: [200, 150] });
    c.width = 200; c.height = 150;
    vv.definirPieces([{ positions: STL.lire(binaire(cube)).positions, couleur: "#ff0000" }]);
    const gl = vv.gl, px = new Uint8Array(4);
    gl.readPixels(100, 75, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    ok("rendu WebGL : le cube est dessiné au centre", px[3] === 255 && px[0] > px[2], Array.from(px).join(","));
    gl.readPixels(2, 148, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    ok("rendu WebGL : fond transparent dans le coin", px[3] === 0, Array.from(px).join(","));
    ok("rendu WebGL : pas d'erreur GL", gl.getError() === gl.NO_ERROR);
    vv.liberer();
  } else res.push("SKIP rendu WebGL (indisponible)");

  // remettre l'état propre
  window.fetch = (url, opts) => /formsubmit\.co/i.test(String(url)) ? Promise.reject(new Error("FormSubmit bloqué en mode test")) : vraiFetch(url, opts);
  const out = document.createElement("pre");
  out.id = "tests";
  out.className = fail ? "ko" : "ok";
  out.textContent = (fail ? "❌ " : "✅ ") + "TESTS : " + pass + " PASS, " + fail + " FAIL\n\n" + res.join("\n");
  document.body.append(out);
  document.title = "TESTS " + pass + " PASS " + fail + " FAIL";
  console.log(out.textContent);
  window.__tests = { pass, fail, lignes: res };
})().catch(err => {
  document.title = "TESTS ERREUR " + err.message;
  const out = document.createElement("pre"); out.id = "tests"; out.className = "ko"; out.textContent = "ERREUR dans les tests : " + err.stack;
  document.body.append(out);
  window.__tests = { pass: 0, fail: 1, erreur: String(err) };
});
