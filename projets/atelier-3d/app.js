// app.js : la page de l'atelier (visionneuses, galerie, testeur de fichier, formulaire de demande)
"use strict";

const Atelier = (() => {
  const $ = s => document.querySelector(s);
  const el = (tag, classe, texte) => {
    const e = document.createElement(tag);
    if (classe) e.className = classe;
    if (texte != null) e.textContent = texte;
    return e;
  };
  const F = STL.format;
  const TEST = /[?&]test=1\b/.test(location.search);

  const FILAMENTS = [
    ["Violet", "#a855f7"], ["Rose", "#f472b6"], ["Blanc", "#eeeaf4"], ["Noir", "#2b2833"],
    ["Rouge", "#e0373f"], ["Orange", "#f97316"], ["Jaune", "#facc15"], ["Vert", "#22a35a"],
    ["Bleu", "#2f6fdf"], ["Gris", "#8d8f9b"],
  ];

  // ---------- chargement des modèles (avec cache) ----------
  const cache = new Map();
  function chargerSTL(url) {
    if (!cache.has(url)) {
      cache.set(url, fetch(url).then(r => {
        if (!r.ok) throw new Error("HTTP " + r.status);
        return r.arrayBuffer();
      }).then(buf => {
        const m = STL.lire(buf);
        m.mesures = STL.mesurer(m.positions);
        return m;
      }).catch(e => { cache.delete(url); throw e; }));
    }
    return cache.get(url);
  }
  // charge toutes les pièces d'une liste et renvoie les pièces prêtes pour la visionneuse
  function chargerPieces(pieces) {
    return Promise.all(pieces.map(p => chargerSTL(p.stl).then(m => Object.assign({}, p, { positions: m.positions, mesures: m.mesures, triangles: m.triangles }))));
  }

  function creerVisionneuse(canvas, options) {
    try { return new Visionneuse(canvas, options); }
    catch (e) { console.warn(e); return null; }
  }

  // ---------- palette de filaments ----------
  function palette(conteneur, couleurDepart, quandChange) {
    conteneur.textContent = "";
    const boutons = [];
    const choisir = hex => {
      boutons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.hex === hex.toLowerCase())));
      quandChange(hex);
    };
    FILAMENTS.forEach(([nom, hex]) => {
      const b = el("button", "pastille-fil");
      b.type = "button"; b.style.background = hex; b.dataset.hex = hex.toLowerCase();
      b.title = "Filament " + nom.toLowerCase(); b.setAttribute("aria-label", "Filament " + nom.toLowerCase());
      b.onclick = () => choisir(hex);
      boutons.push(b); conteneur.append(b);
    });
    const perso = el("label", "pastille-fil perso");
    perso.title = "Autre couleur";
    const inp = el("input"); inp.type = "color"; inp.value = couleurDepart; inp.setAttribute("aria-label", "Choisir une autre couleur de filament");
    inp.oninput = () => choisir(inp.value);
    perso.append(inp); conteneur.append(perso);
    boutons.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.hex === couleurDepart.toLowerCase())));
    return { choisir };
  }

  function couleurPrincipale(pieces) { return (pieces.find(p => !p.fixe) || pieces[0] || {}).couleur || "#a855f7"; }
  function dimsPiece(p) { return F.dims(p.mesures.taille); }
  // dimensions de l'objet entier (toutes les pièces, placées comme dans la vue)
  function dimsEnsemble(pieces) {
    if (pieces.length === 1 && !pieces[0].rotation) return dimsPiece(pieces[0]);
    const lo = [Infinity, Infinity, Infinity], hi = [-Infinity, -Infinity, -Infinity];
    pieces.forEach(p => {
      const tr = Visionneuse.transformeur(p.rotation, p.position), s = p.positions;
      for (let i = 0; i < s.length; i += 3) {
        const q = tr(s[i], s[i + 1], s[i + 2]);
        for (let k = 0; k < 3; k++) { if (q[k] < lo[k]) lo[k] = q[k]; if (q[k] > hi[k]) hi[k] = q[k]; }
      }
    });
    return F.dims(hi.map((h, k) => h - lo[k]));
  }

  // ---------- hero ----------
  let heroV = null, heroItem = null, heroPal = null;
  function hero() {
    const canvas = $("#c-hero"), charge = $("#hero-charge");
    if (!Visionneuse.disponible()) { charge.classList.add("erreur"); charge.textContent = "Ton navigateur n'affiche pas la 3D (WebGL désactivé)."; return; }
    heroV = creerVisionneuse(canvas, { autoRotation: true, couleur: "#f472b6", vitesse: 0.4 });
    if (!heroV) { charge.classList.add("erreur"); charge.textContent = "La 3D n'a pas pu démarrer sur cet appareil."; return; }
    heroV.vue(-0.55, 0.32);
    heroV.lacet0 = -0.55; heroV.tangage0 = 0.32;
    const choix = $("#hero-modeles");
    choix.setAttribute("role", "tablist");
    REALISATIONS.forEach((it, i) => {
      const b = el("button", "", it.court || it.titre.split(" ")[0]);
      b.type = "button"; b.setAttribute("role", "tab"); b.setAttribute("aria-selected", String(i === 0));
      b.onclick = () => {
        choix.querySelectorAll("button").forEach(x => x.setAttribute("aria-selected", String(x === b)));
        choix.scrollTo({ left: b.offsetLeft - choix.clientWidth / 2 + b.offsetWidth / 2, behavior: "smooth" });
        montrerHero(it);
      };
      choix.append(b);
    });
    // la molette fait défiler la ligne de boutons (sinon on n'atteint pas les derniers à la souris)
    choix.addEventListener("wheel", e => {
      if (choix.scrollWidth <= choix.clientWidth || Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;
      e.preventDefault(); choix.scrollLeft += e.deltaY;
    }, { passive: false });
    heroPal = palette($("#hero-fil"), "#f472b6", hex => heroV.couleur(hex));
    $("#hero-zp").onclick = () => heroV.zoomer(1.2);
    $("#hero-zm").onclick = () => heroV.zoomer(1 / 1.2);
    $("#hero-auto").onclick = e => { const v = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", String(v)); heroV.autoRotation(v); };
    $("#hero-plein").onclick = () => heroItem && ouvrir(heroItem);
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) { heroV.autoRotation(false); $("#hero-auto").setAttribute("aria-pressed", "false"); }
    if (REALISATIONS.length) montrerHero(REALISATIONS[0]);
  }
  function montrerHero(it) {
    heroItem = it;
    const charge = $("#hero-charge");
    charge.className = "chargement"; charge.innerHTML = '<span class="spin"></span>Chargement du modèle…';
    chargerPieces(it.pieces).then(pieces => {
      if (heroItem !== it) return;
      heroV.definirPieces(pieces);
      const c = couleurPrincipale(it.pieces);
      heroPal.choisir(c);
      charge.classList.add("fini");
      $("#hero-legende").textContent = it.titre + " · " + dimsEnsemble(pieces) + (it.materiau ? " · " + it.materiau : "");
    }).catch(e => {
      console.warn(e);
      charge.className = "chargement erreur";
      charge.textContent = "Impossible de charger le modèle 3D.";
    });
  }

  // ---------- galerie ----------
  let photographe = null;
  function galerie() {
    const g = $("#galerie");
    REALISATIONS.forEach(it => {
      const carte = el("button", "carte");
      carte.type = "button";
      carte.setAttribute("aria-label", it.titre + " : voir en 3D");
      const vig = el("div", "vignette");
      vig.append(el("span", "spin"));
      vig.append(el("span", "voir3d", "VOIR EN 3D"));
      const corps = el("div", "corps");
      corps.append(el("h3", "", it.titre), el("p", "", it.resume));
      const meta = el("div", "meta");
      if (it.materiau) meta.append(el("span", "tag", it.materiau));
      (it.tags || []).slice(0, 2).forEach(t => meta.append(el("span", "tag", t)));
      corps.append(meta);
      carte.append(vig, corps);
      carte.onclick = () => ouvrir(it);
      g.append(carte);
      chargerPieces(it.pieces).then(pieces => {
        const d = el("span", "tag dim", dimsEnsemble(pieces));
        d.title = pieces.length > 1 ? "Dimensions : objet monté" : pieces[0].nom ? "Dimensions : " + pieces[0].nom : "Dimensions";
        meta.prepend(d);
        const src = vignette(pieces, it.angle);
        if (src) {
          const img = el("img"); img.alt = "Aperçu 3D : " + it.titre; img.src = src; img.decoding = "async";
          vig.querySelector(".spin").replaceWith(img);
        } else vig.querySelector(".spin").remove();
      }).catch(() => { const s = vig.querySelector(".spin"); if (s) s.replaceWith(el("span", "voir3d", "Modèle indisponible")); });
    });
    // une carte pour donner envie de demander
    const vide = el("a", "carte vide");
    vide.href = "#demande";
    vide.append(el("span", "plus", "+"), el("h3", "", "Ta pièce ici ?"), el("p", "", "Un objet utile, une pièce cassée à refaire, un cadeau… Décris-moi ton idée."));
    g.append(vide);
  }
  function vignette(pieces, angle) {
    if (!Visionneuse.disponible()) return null;
    if (!photographe) {
      const c = document.createElement("canvas");
      c.width = 720; c.height = 540;
      photographe = creerVisionneuse(c, { conserverImage: true, interactive: false, autoRotation: false, tailleFixe: [720, 540] });
      if (!photographe) return null;
    }
    photographe.definirPieces(pieces);
    photographe.vue(...(angle || [-0.62, 0.45]));
    return photographe.photo("image/png");
  }

  // ---------- fenêtre visionneuse ----------
  let fenV = null, fenPal = null, fenItem = null, focusAvant = null;
  function ouvrir(it, vueIndex) {
    fenItem = it;
    const f = $("#fenetre");
    if (f.hidden) focusAvant = document.activeElement;
    f.hidden = false;
    document.body.classList.add("bloque");
    $("#v-titre").textContent = it.titre;
    $("#v-histoire").textContent = it.histoire || it.resume || "";
    const tags = $("#v-tags"); tags.textContent = "";
    (it.tags || []).forEach(t => tags.append(el("span", "tag", t)));
    const vues = [{ nom: it.vues && it.vues.length ? (it.nomVue || "Pièces à plat") : "", pieces: it.pieces }].concat(it.vues || []);
    const choixVues = $("#v-vues"); choixVues.textContent = "";
    if (vues.length > 1) vues.forEach((v, i) => {
      const b = el("button", "", v.nom); b.type = "button";
      b.setAttribute("aria-selected", String(i === (vueIndex || 0)));
      b.onclick = () => ouvrir(it, i);
      choixVues.append(b);
    });
    const vue = vues[vueIndex || 0];
    const charge = $("#fen-charge");
    charge.className = "chargement"; charge.innerHTML = '<span class="spin"></span>Chargement…';
    if (!fenV && Visionneuse.disponible()) {
      fenV = creerVisionneuse($("#c-fen"), { autoRotation: true, couleur: "#a855f7" });
      if (fenV) {
        $("#v-zp").onclick = () => fenV.zoomer(1.2);
        $("#v-zm").onclick = () => fenV.zoomer(1 / 1.2);
        $("#v-reset").onclick = () => fenV.reinitialiser();
        $("#v-auto").onclick = e => { const v = e.currentTarget.getAttribute("aria-pressed") !== "true"; e.currentTarget.setAttribute("aria-pressed", String(v)); fenV.autoRotation(v); };
        fenPal = palette($("#v-fil"), "#a855f7", hex => fenV.couleur(hex));
      }
    }
    const fiche = $("#v-fiche"); fiche.textContent = "";
    chargerPieces(vue.pieces).then(pieces => {
      if (fenItem !== it) return;
      if (fenV) {
        fenV.definirPieces(pieces);
        fenV.reinitialiser();
        fenPal.choisir(couleurPrincipale(vue.pieces));
        charge.classList.add("fini");
      } else { charge.className = "chargement erreur"; charge.textContent = "Ton navigateur n'affiche pas la 3D."; }
      const ligne = (dt, dd) => fiche.append(el("dt", "", dt), el("dd", "", dd));
      // dimensions de chaque pièce, telles qu'elles sortent de l'imprimante
      const base = it.pieces;
      chargerPieces(base).then(ps => {
        if (fenItem !== it) return;
        fiche.textContent = "";
        ps.forEach(p => ligne(ps.length > 1 ? p.nom : "Dimensions", dimsPiece(p)));
        if (it.materiau) ligne("Matière", it.materiau);
        ligne("Triangles", ps.reduce((s, p) => s + p.triangles, 0).toLocaleString("fr-FR"));
        if (it.annee) ligne("Année", it.annee);
      });
    }).catch(() => { charge.className = "chargement erreur"; charge.textContent = "Impossible de charger le modèle 3D."; });
    $("#v-fermer").focus({ preventScroll: true });
  }
  function fermer() {
    const f = $("#fenetre");
    if (f.hidden) return;
    f.hidden = true; fenItem = null;
    document.body.classList.remove("bloque");
    if (focusAvant && focusAvant.focus) focusAvant.focus({ preventScroll: true });
  }
  function fenetre() {
    $("#v-fermer").onclick = fermer;
    $("#fenetre").addEventListener("click", e => { if (e.target.id === "fenetre") fermer(); });
    $("#v-demander").onclick = () => {
      const it = fenItem; fermer();
      if (it && !$("#f-desc").value.trim()) $("#f-desc").value = "Je voudrais quelque chose comme « " + it.titre + " » : ";
    };
    addEventListener("keydown", e => {
      if (e.key === "Escape") fermer();
      if (e.key === "Tab" && !$("#fenetre").hidden) {   // garder le focus dans la fenêtre
        const f = [...$("#fenetre").querySelectorAll("button,a[href],canvas,input")].filter(x => x.offsetParent !== null);
        if (!f.length) return;
        if (e.shiftKey && document.activeElement === f[0]) { e.preventDefault(); f[f.length - 1].focus(); }
        else if (!e.shiftKey && document.activeElement === f[f.length - 1]) { e.preventDefault(); f[0].focus(); }
      }
    });
  }

  // ---------- teste ton fichier ----------
  const etatTest = { modele: null, nom: "", resume: "" };
  let testV = null, testPal = null;

  function lireReglages() {
    const echelle = Math.min(1000, Math.max(1, Number($("#r-echelle").value) || 100)) / 100;
    const unite = Number($("#r-unite").value) || 1;
    let plateau;
    if ($("#r-plateau").value === "perso") {
      plateau = ["#r-px", "#r-py", "#r-pz"].map(s => Math.min(2000, Math.max(10, Number($(s).value) || 200)));
    } else plateau = $("#r-plateau").value.split(",").map(Number);
    return { echelle, unite, plateau, remplissage: Number($("#r-rempl").value) / 100, parois: Number($("#r-parois").value) };
  }

  // texte joint à la demande
  function resumeFichier(nom, m, r, fit, est) {
    const pl = r.plateau.join(" × ") + " mm";
    const verdicts = { ok: "rentre tel quel", tourne: "rentre en le tournant sur le plateau", couche: "rentre couché sur un autre côté", non: "trop grand (max " + Math.floor(fit.echelleMax * 100) + " %)" };
    return [
      "Fichier testé : " + nom,
      "Dimensions : " + F.dims(m.taille) + (r.echelle !== 1 ? " (échelle " + Math.round(r.echelle * 100) + " %)" : ""),
      "Volume : " + F.volume(m.volume) + " · Surface : " + F.surface(m.surface) + " · " + m.triangles.toLocaleString("fr-FR") + " triangles" + (m.ferme === false ? " · maillage ouvert" : ""),
      "Plateau " + pl + " : " + verdicts[fit.mode],
      "Estimation : ≈ " + F.grammes(est.grammes) + " de PLA, " + F.duree(est.tempsMin) + " à " + F.duree(est.tempsMax) + " (remplissage " + Math.round(r.remplissage * 100) + " %, " + r.parois + " parois)",
    ].join("\n");
  }

  function majTest() {
    if (!etatTest.modele) return;
    const r = lireReglages();
    $("#o-rempl").textContent = Math.round(r.remplissage * 100) + " %";
    $("#o-parois").textContent = r.parois;
    const m = STL.aLEchelle(etatTest.modele.mesures, r.echelle * r.unite);
    const fit = STL.tientSurPlateau(m.taille, r.plateau);
    const est = STL.estimer(m, { remplissage: r.remplissage, parois: r.parois });
    $("#s-dims").textContent = F.dims(m.taille);
    $("#s-vol").textContent = F.volume(m.volume);
    $("#s-surf").textContent = F.surface(m.surface);
    $("#s-tri").textContent = m.triangles.toLocaleString("fr-FR");
    $("#stats").hidden = false;

    const v = $("#verdict"); v.hidden = false; v.textContent = "";
    const pl = r.plateau.join(" × ") + " mm";
    const [cls, ic, titre, detail] = {
      ok: ["ok", "✅", "Rentre sur le plateau", "Plateau " + pl + " : tel quel, sans rien changer."],
      tourne: ["ok", "✅", "Rentre sur le plateau", "Plateau " + pl + " : en le tournant d'un quart de tour."],
      couche: ["moyen", "🟡", "Rentre, mais couché", "Plateau " + pl + " : seulement en le posant sur un autre côté."],
      non: ["non", "❌", "Trop grand pour ce plateau", "Plateau " + pl + " : réduis-le à " + Math.floor(fit.echelleMax * 100) + " % maximum, ou on le découpe en morceaux."],
    }[fit.mode];
    v.className = "verdict " + cls;
    const txt = el("div"); txt.append(el("b", "", titre), el("small", "", detail));
    v.append(el("span", "ic", ic), txt);

    const alertes = [];
    const maxDim = Math.max(...m.taille);
    if (maxDim < 3) alertes.push("Tout petit (moins de 3 mm) : ton fichier est peut-être en mètres ou en pouces ? Change l'unité dans les réglages.");
    if (m.ferme === false) alertes.push("Le maillage n'est pas fermé (il a des trous) : le volume et l'estimation peuvent être faux.");
    const msg = $("#test-msg");
    msg.className = "message " + (alertes.length ? "non" : "ok");
    msg.textContent = alertes.length ? "⚠ " + alertes.join(" ") : "Fichier lu ✓ " + (etatTest.modele.format === "texte" ? "(STL texte)" : "(STL binaire)") + (m.ferme ? " · maillage fermé" : "");

    $("#estimation").hidden = false;
    $("#e-g").textContent = "≈ " + F.grammes(est.grammes);
    $("#e-m").textContent = "(" + F.grammes(est.grammesMin).replace(" g", "") + " à " + F.grammes(est.grammesMax) + " · ≈ " + F.nf(est.metres, est.metres < 10 ? 1 : 0) + " m)";
    $("#e-t").textContent = F.duree(est.tempsMin) + " – " + F.duree(est.tempsMax);

    etatTest.resume = resumeFichier(etatTest.nom, m, r, fit, est);
    $("#test-utiliser").hidden = false;
    majJoint();
  }

  async function chargerFichierTest(nom, buffer) {
    const msg = $("#test-msg");
    try {
      const modele = STL.lire(buffer);
      modele.mesures = STL.mesurer(modele.positions);
      if (!(modele.mesures.taille.some(v => v > 0))) throw new STL.ErreurSTL("Ce modèle est vide (toutes ses dimensions sont nulles).");
      etatTest.modele = modele; etatTest.nom = nom;
      $("#zone-depot").classList.add("charge");
      $("#test-outils").hidden = false; $("#test-bas").hidden = false;
      $("#nom-fichier").textContent = nom;
      $("#nom-fichier").title = nom;
      if (!testV && Visionneuse.disponible()) {
        testV = creerVisionneuse($("#c-test"), { autoRotation: true, couleur: "#a855f7", vitesse: 0.3 });
        if (testV) testPal = palette($("#test-fil"), "#a855f7", hex => testV.couleur(hex));
      }
      if (testV) { testV.definirPieces([{ positions: modele.positions }]); testV.reinitialiser(); }
      majTest();
      return true;
    } catch (e) {
      msg.className = "message non";
      msg.textContent = "😕 " + (e instanceof STL.ErreurSTL ? e.message : "Impossible de lire ce fichier.") + " Vérifie que c'est bien un fichier .stl.";
      return false;
    }
  }

  function testeur() {
    const zone = $("#zone-depot"), input = $("#fichier");
    const prendre = async fichier => {
      if (!fichier) return;
      if (!/\.stl$/i.test(fichier.name) && !TEST) {
        const msg = $("#test-msg"); msg.className = "message non";
        msg.textContent = "😕 « " + fichier.name + " » n'est pas un fichier .stl. Exporte ton modèle en STL depuis ton logiciel (ou ton slicer).";
        return;
      }
      $("#test-msg").className = "message"; $("#test-msg").textContent = "Lecture de « " + fichier.name + " »…";
      try { await chargerFichierTest(fichier.name, await fichier.arrayBuffer()); }
      catch (e) { $("#test-msg").className = "message non"; $("#test-msg").textContent = "😕 Impossible de lire ce fichier."; }
    };
    input.onchange = () => { prendre(input.files[0]); input.value = ""; };
    ["dragenter", "dragover"].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); zone.classList.add("survol"); }));
    ["dragleave", "drop"].forEach(t => zone.addEventListener(t, e => { e.preventDefault(); if (t === "drop" || e.target === zone || !zone.contains(e.relatedTarget)) zone.classList.remove("survol"); }));
    zone.addEventListener("drop", e => prendre(e.dataTransfer && e.dataTransfer.files[0]));
    // éviter que le navigateur ouvre le fichier si on le lâche à côté
    addEventListener("dragover", e => e.preventDefault());
    addEventListener("drop", e => { if (!zone.contains(e.target)) e.preventDefault(); });
    $("#test-autre").onclick = () => input.click();
    $("#test-zp").onclick = () => testV && testV.zoomer(1.2);
    $("#test-zm").onclick = () => testV && testV.zoomer(1 / 1.2);
    $("#test-exemple").onclick = () => {
      const msg = $("#test-msg"); msg.className = "message"; msg.textContent = "Chargement de l'exemple…";
      return fetch("modeles/goutte_eau.stl").then(r => { if (!r.ok) throw new Error("HTTP " + r.status); return r.arrayBuffer(); })
        .then(b => chargerFichierTest("goutte_eau.stl (exemple)", b))
        .catch(() => { msg.className = "message non"; msg.textContent = "Impossible de charger l'exemple."; return false; });
    };
    ["#r-echelle", "#r-unite", "#r-plateau", "#r-px", "#r-py", "#r-pz", "#r-rempl", "#r-parois"].forEach(s => $(s).addEventListener("input", () => {
      $("#plateau-perso").hidden = $("#r-plateau").value !== "perso";
      majTest();
    }));
    $("#r-plateau").addEventListener("change", () => { $("#plateau-perso").hidden = $("#r-plateau").value !== "perso"; majTest(); });
    $("#test-utiliser").onclick = () => { $("#f-joindre").checked = true; majJoint(); $("#demande").scrollIntoView({ behavior: "smooth" }); };
  }

  function majJoint() {
    const j = $("#f-joint");
    j.hidden = !etatTest.resume;
    $("#f-joint-txt").textContent = etatTest.resume;
    j.classList.toggle("off", !$("#f-joindre").checked);
  }

  // ---------- demande d'impression ----------
  const TYPES = [["🔧", "Objet utile"], ["⚙️", "Pièce de rechange"], ["🎁", "Cadeau"], ["🐉", "Figurine"], ["💬", "Autre"]];
  const RE_MAIL = /^[^\s@<>()",;:]+@[^\s@<>()",;:]+\.[a-z]{2,}$/i;

  // Vérifie les champs ; renvoie { ok, erreurs: {champ: message}, donnees (nettoyées) }
  function validerDemande(d) {
    const erreurs = {};
    const s = v => String(v == null ? "" : v).trim();
    const donnees = {
      type: s(d.type), description: s(d.description), dimensions: s(d.dimensions), couleur: s(d.couleur),
      delai: s(d.delai) || "Pas pressé", lien: s(d.lien), pseudo: s(d.pseudo), mail: s(d.mail), infosFichier: s(d.infosFichier),
    };
    if (!TYPES.some(t => t[1] === donnees.type)) erreurs.type = "Choisis le type de demande juste au-dessus.";
    if (donnees.description.length < 10) erreurs.description = donnees.description ? "Décris un peu plus ton idée (au moins 10 caractères) 😉" : "Décris ton idée en quelques mots.";
    else if (donnees.description.length > 4000) erreurs.description = "Ton message est trop long (4 000 caractères maximum).";
    if (!donnees.mail) erreurs.mail = "Il me faut ton e-mail pour pouvoir te répondre.";
    else if (!RE_MAIL.test(donnees.mail) || donnees.mail.length > 120) erreurs.mail = "Cet e-mail n'a pas l'air valide (ex. : toi@exemple.fr).";
    if (donnees.lien) {
      let l = donnees.lien;
      if (!/^[a-z][a-z0-9+.-]*:/i.test(l) && /^[\w-]+(\.[\w-]+)+(\/|$)/.test(l)) l = "https://" + l;
      let ok = false;
      try { const u = new URL(l); ok = (u.protocol === "https:" || u.protocol === "http:") && /\./.test(u.hostname); } catch (e) { ok = false; }
      if (ok) donnees.lien = l; else erreurs.lien = "Ce lien n'a pas l'air valide (il doit commencer par https://).";
    }
    if (donnees.pseudo.length > 60) erreurs.pseudo = "Pseudo trop long.";
    return { ok: Object.keys(erreurs).length === 0, erreurs, donnees };
  }

  // Les données envoyées à FormSubmit (en JSON)
  function construirePayload(d) {
    const de = d.pseudo || "Anonyme";
    const p = {
      _subject: "[Atelier 3D] " + d.type + " — demande de " + de,
      _template: "table",
      _captcha: "false",
      _replyto: d.mail,
      "Type de demande": d.type,
      "Description": d.description,
      "Dimensions": d.dimensions || "—",
      "Couleur / matière": d.couleur || "—",
      "Délai": d.delai,
      "Lien vers un modèle": d.lien || "—",
      "De": de,
      "E-mail pour répondre": d.mail,
    };
    if (d.infosFichier) p["Fichier testé (infos)"] = d.infosFichier;
    return p;
  }

  function adresse() {
    const ct = typeof MOI !== "undefined" && MOI && MOI.contact;
    return ct && ct.nom && ct.domaine ? ct.nom + "@" + ct.domaine : "";
  }

  async function envoyerDemande(payload) {
    const mail = adresse();
    if (!mail) throw new Error("adresse manquante");
    const r = await fetch("https://formsubmit.co/ajax/" + mail, {
      method: "POST",
      headers: { "Content-Type": "application/json", "Accept": "application/json" },
      body: JSON.stringify(payload),
    });
    const j = await r.json().catch(() => ({}));
    if (!r.ok || String(j.success) !== "true") throw new Error(j.message || "HTTP " + r.status);
    return j;
  }

  let typeChoisi = "";
  function formulaire() {
    const types = $("#f-types");
    types.setAttribute("role", "radiogroup");
    types.setAttribute("aria-label", "Type de demande");
    TYPES.forEach(([e, t]) => {
      const b = el("button", "", e + " " + t);
      b.type = "button"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", "false"); b.dataset.type = t;
      b.onclick = () => choisirType(t);
      types.append(b);
    });
    $("#f-joindre").onchange = majJoint;
    const mail = adresse();
    if (mail) { $("#mail-txt").textContent = mail; $("#mail-direct").hidden = false; }
    else {
      $("#f-envoyer").disabled = true;
      const etat = $("#f-etat"); etat.className = "etat non"; etat.textContent = "Le formulaire est indisponible pour le moment. Reviens un peu plus tard !";
    }
    // effacer l'erreur d'un champ dès qu'on le corrige
    [["#f-desc", "desc"], ["#f-mail", "mail"], ["#f-lien", "lien"]].forEach(([s, k]) => $(s).addEventListener("input", () => montrerErreur(k, "")));
    $("#f-demande").addEventListener("submit", soumettre);
  }
  function choisirType(t) {
    typeChoisi = t;
    document.querySelectorAll("#f-types button").forEach(b => b.setAttribute("aria-checked", String(b.dataset.type === t)));
    const etat = $("#f-etat");
    if (etat.dataset.err === "type") { etat.textContent = ""; etat.className = "etat"; etat.dataset.err = ""; }
  }
  function montrerErreur(cle, texte) {
    const e = $("#err-" + cle);
    if (!e) return;
    e.textContent = texte;
    e.parentElement.classList.toggle("invalide", !!texte);
  }

  async function soumettre(ev) {
    ev.preventDefault();
    const etat = $("#f-etat");
    if ($("#f-pot").value) { etat.className = "etat oui"; etat.textContent = "Demande envoyée ✓"; return "robot"; }
    const v = validerDemande({
      type: typeChoisi, description: $("#f-desc").value, dimensions: $("#f-dims").value, couleur: $("#f-couleur").value,
      delai: $("#f-delai").value, lien: $("#f-lien").value, pseudo: $("#f-pseudo").value, mail: $("#f-mail").value,
      infosFichier: etatTest.resume && $("#f-joindre").checked ? etatTest.resume : "",
    });
    ["desc", "mail", "lien"].forEach(k => montrerErreur(k, ""));
    etat.dataset.err = "";
    if (!v.ok) {
      montrerErreur("desc", v.erreurs.description || "");
      montrerErreur("mail", v.erreurs.mail || "");
      montrerErreur("lien", v.erreurs.lien || "");
      etat.className = "etat non";
      if (v.erreurs.type) { etat.textContent = "👆 " + v.erreurs.type; etat.dataset.err = "type"; }
      else etat.textContent = "Il manque quelque chose : regarde les champs en rouge.";
      const premier = v.erreurs.type ? $("#f-types button") : v.erreurs.description ? $("#f-desc") : v.erreurs.lien ? $("#f-lien") : $("#f-mail");
      if (premier) premier.focus();
      return "invalide";
    }
    if (v.donnees.lien) $("#f-lien").value = v.donnees.lien;
    const btn = $("#f-envoyer");
    btn.disabled = true; btn.textContent = "Envoi…";
    etat.className = "etat encours"; etat.textContent = "Envoi en cours…";
    try {
      await envoyerDemande(construirePayload(v.donnees));
      etat.className = "etat oui";
      etat.textContent = "Demande envoyée ✓ Merci ! Je te réponds par mail dès que possible (pense à regarder tes spams).";
      ["#f-desc", "#f-dims", "#f-couleur", "#f-lien"].forEach(s => $(s).value = "");
      return "envoye";
    } catch (err) {
      etat.className = "etat non";
      etat.textContent = "Oups, l'envoi n'a pas marché. Réessaie dans un moment" + (adresse() ? ", ou écris-moi directement à " + adresse() : "") + ".";
      return "erreur";
    } finally {
      btn.disabled = !adresse(); btn.textContent = "Envoyer ma demande";
    }
  }

  // ---------- démarrage ----------
  function demarrer() {
    galerie();
    fenetre();
    testeur();
    formulaire();
    hero();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", demarrer);
  else demarrer();

  return { validerDemande, construirePayload, envoyerDemande, adresse, soumettre, choisirType, chargerFichierTest, chargerSTL, etatTest, ouvrir, fermer, TYPES };
})();
