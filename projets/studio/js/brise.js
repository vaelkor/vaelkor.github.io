// Studio — « Créer le morceau » : pilote les 3 applis étape par étape (Brise-Tempête ou Le Calme et la Foudre)
import { $, el, LES3, LES4, nomApp, iconeApp, couleurApp, attendre } from "./outils.js";
import * as Calme from "./calme.js";

const MIN = 60000;
const MORCEAUX = {
  brise: { titre: "Brise-Tempête", bpm: 160, sur: "Morceau démo · Mi mineur · 160 BPM · 66 s",
    texte: "Un seul bouton, et les 3 applis fabriquent un morceau ensemble sous tes yeux&nbsp;: Partition Code joue les guitares et la basse, BeatForge la batterie, et Sillon mixe le tout.",
    noms: ["Guitares et basse", "Batterie"] },
  calme: { titre: Calme.TITRE, bpm: Calme.BPM, sur: "Morceau démo · Ré mineur · 150 BPM · 69 s",
    texte: "Tout calme au début (piano, nappe, flûte)… puis la foudre&nbsp;: guitares saturées, double pédale et un lead qui hurle la mélodie de la flûte. Studio envoie la partition à Partition Code et la batterie à BeatForge, puis Sillon mixe.",
    noms: ["Piano, flûte, guitares et basse", "Batterie"] },
};
let M = MORCEAUX.brise;

// attend qu'une appli réponde « etat » avec ce qu'on veut
async function attendreEtat(app, test, quoi, ms) {
  const fin = Date.now() + (ms || 2 * MIN);
  while (Date.now() < fin) {
    try { const e = await window.Pont.commander(app, "etat", {}, 4000); if (e && e.pret && test(e)) return e; } catch (er) { }
    await attendre(1000);
  }
  throw new Error(nomApp(app) + " : " + quoi + " trop long.");
}
// Le Calme et la Foudre : Studio envoie lui-même la partition et la batterie
async function chargerCalmePartition(C) {
  const Pont = window.Pont;
  const id = await Pont.envoyer({ type: "code", de: "studio", vers: "partition", titre: Calme.TITRE, bpm: Calme.BPM, tonalite: "ré mineur", donnees: { langage: "py", texte: Calme.CODE } });
  C.scene.ouvrirColis("partition", id);
  const e = await attendreEtat("partition", x => x.titre === Calme.TITRE && x.mesures === Calme.MESURES, "chargement de la partition", 3 * MIN);
  return resumeDemo(e);
}
async function chargerCalmeBatterie(C) {
  const Pont = window.Pont;
  await attendreEtat("beatforge", () => true, "démarrage");
  // BeatForge complète un import avec la mélodie et la basse du beat actuel : on lui donne une page blanche
  try {
    const BA = C.scene.etat("beatforge").iframe.contentWindow.BF.A, st = BA.st;
    st.pats = st.pats.map(() => BA.emptyPat()); st.song = false; st.chain = [{ p: 0, n: 1 }]; st.cur = 0; st.steps = 16;
    BA.flushSave();
  } catch (er) { /* autre origine : l'import se fera quand même */ }
  const id = await Pont.envoyer({ type: "notes", de: "studio", vers: "beatforge", titre: Calme.TITRE + " (batterie)", bpm: Calme.BPM, tonalite: "ré mineur", donnees: Calme.batterie() });
  await attendre(500);
  C.scene.ouvrirColis("beatforge", id);
  await attendre(3000);
  const e = await attendreEtat("beatforge", x => Math.round(x.bpm) === Calme.BPM && x.mesures >= Calme.MESURES - 1, "import de la batterie");
  await attendre(1000);
  return resumeDemo(e);
}

const ETAPES = [
  { id: "reveil", titre: "Réveil", app: null, detail: "Les 3 applis doivent répondre" },
  { id: "g-charger", titre: "Guitares et basse", app: "partition", detail: "Partition Code charge la partition", phrase: "charge la partition",
    faire: C => M === MORCEAUX.calme ? chargerCalmePartition(C) : C.cmd("partition", "charger-demo", { nom: "brise-tempete" }, 2 * MIN).then(r => resumeDemo(r)) },
  { id: "g-rendre", titre: "Rendu des guitares", app: "partition", cable: ["partition", "sillon"], reprise: "g-charger", detail: "Partition Code → Sillon", phrase: "joue les guitares et la basse, puis envoie le son à Sillon",
    faire: C => C.cmd("partition", "rendre-et-envoyer", { type: "audio", vers: "sillon" }, 5 * MIN).then(r => { C.idG = idDe(r, "Partition Code"); return "Colis envoyé à Sillon"; }) },
  { id: "b-charger", titre: "Batterie", app: "beatforge", detail: "BeatForge charge le rythme", phrase: "charge la batterie",
    faire: C => M === MORCEAUX.calme ? chargerCalmeBatterie(C) : C.cmd("beatforge", "charger-demo", { nom: "brise-tempete" }, 2 * MIN).then(r => resumeDemo(r)) },
  { id: "b-rendre", titre: "Rendu de la batterie", app: "beatforge", cable: ["beatforge", "sillon"], reprise: "b-charger", detail: "BeatForge → Sillon", phrase: "joue la batterie, puis envoie le son à Sillon",
    faire: C => C.cmd("beatforge", "rendre-et-envoyer", { type: "audio", vers: "sillon" }, 5 * MIN).then(r => { C.idB = idDe(r, "BeatForge"); return "Colis envoyé à Sillon"; }) },
  { id: "mix", titre: "Mixage", app: "sillon", detail: "Sillon pose les 2 pistes et les mixe", phrase: "pose les 2 pistes et les mixe",
    faire: C => C.cmd("sillon", "assembler", { ids: [C.idG, C.idB], titre: M.titre, bpm: M.bpm, noms: M.noms }, 5 * MIN)
      .then(r => (r && r.pistes != null ? (Array.isArray(r.pistes) ? r.pistes.length : r.pistes) + " pistes en place" : "Pistes en place")) },
  { id: "master", titre: "Master", app: "sillon", cable: ["sillon", "studio"], reprise: "mix", detail: "Sillon → Studio", phrase: "fait le master et l'envoie à Studio",
    faire: C => C.cmd("sillon", "exporter", { vers: "studio" }, 5 * MIN).then(r => { idDe(r, "Sillon"); C.master = r; return "Morceau reçu par Studio"; }) },
];

function resumeDemo(r) {
  if (!r || typeof r !== "object") return "Démo chargée";
  const b = [];
  if (r.mesures) b.push(r.mesures + " mesures");
  if (r.bpm) b.push(Math.round(r.bpm) + " BPM");
  return b.length ? b.join(" · ") : "Démo chargée";
}
function idDe(r, app) {
  if (!r || typeof r.id !== "string" || !r.id) throw new Error(app + " n'a pas renvoyé l'identifiant du colis.");
  return r.id;
}

export function monterBrise({ scene, final }) {
  const Pont = window.Pont;
  const frise = $("#frise"), barre = $("#friseBarre"), etat = $("#demoEtat"), bCreer = $("#btCreer"), bTxt = $("#btCreerTxt"),
    bStop = $("#btArreter"), chrono = $("#chrono"), boiteErr = $("#erreur");
  const params = new URLSearchParams(location.search);
  const delaiReveil = Math.max(10, Math.min(900, Number(params.get("delai")) || 300)) * 1000;

  // ---------------------------------------------------------------- la frise
  const li = {};
  ETAPES.forEach((e, i) => {
    const l = el("li", "etape");
    l.style.setProperty("--c", e.app ? couleurApp(e.app) : "#fbbf24");
    const num = el("div", "etape-num"); num.appendChild(el("span", "", String(i + 1)));
    const app = el("div", "etape-app", e.app ? iconeApp(e.app) + " " + nomApp(e.app) : "🎛️ Studio");
    const det = el("div", "etape-det", e.detail);
    const tps = el("div", "etape-temps", "");
    l.append(num, el("div", "etape-titre", e.titre), app, det, tps);
    frise.appendChild(l);
    li[e.id] = { l, num, det, tps };
  });
  function marquer(e, statut, texte, part) {
    const x = li[e.id];
    x.l.classList.remove("encours", "fait", "erreur");
    if (statut) x.l.classList.add(statut);
    x.num.firstChild.textContent = statut === "fait" ? "✓" : statut === "erreur" ? "!" : String(ETAPES.indexOf(e) + 1);
    if (texte != null) x.det.textContent = texte;
    x.l.style.setProperty("--p", statut === "fait" ? 1 : part != null ? Math.max(0, Math.min(1, part)) : statut === "encours" ? 0.08 : 0);
    x.l.setAttribute("aria-current", statut === "encours" ? "step" : "false");
    let lbl = e.titre + " : ";
    lbl += statut === "fait" ? "terminé" : statut === "erreur" ? "erreur" : statut === "encours" ? "en cours" : "en attente";
    x.l.setAttribute("aria-label", lbl);
  }
  function remettre() {
    ETAPES.forEach(e => { marquer(e, null, e.detail); li[e.id].tps.textContent = ""; });
    barre.style.width = "0";
  }
  remettre();

  // ---------------------------------------------------------------- choix du morceau
  const choix = [...document.querySelectorAll("[data-morceau]")];
  function choisir(cle) {
    M = MORCEAUX[cle] || MORCEAUX.brise;
    choix.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.morceau === cle)));
    $("#demoSur").textContent = M.sur;
    $("#demoTitre").textContent = M.titre;
    $("#demoTxt").innerHTML = M.texte;
    if (!bCreer.disabled) bTxt.textContent = "Créer " + M.titre;
    document.querySelector(".demo").dataset.morceau = cle;
  }
  choix.forEach(b => b.addEventListener("click", () => { if (!b.disabled) choisir(b.dataset.morceau); }));
  choisir(params.get("morceau") === "calme" ? "calme" : "brise");

  // ---------------------------------------------------------------- déroulé
  let jeton = 0, C = null, echec = null, tChrono = 0, minChrono = 0;
  const ecrire = html => { etat.innerHTML = html; };
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  function majBarre(i, part) {
    barre.style.width = Math.round(((i + (part || 0)) / ETAPES.length) * 100) + "%";
  }

  async function lancer(depuis) {
    const moi = ++jeton;
    boiteErr.hidden = true;
    echec = null;
    scene.marquerErreur(null);
    if (!depuis || !C) {
      C = { idG: null, idB: null, master: null, scene };
      remettre();
      final.cacher();
      depuis = 0;
    } else {
      for (let k = depuis; k < ETAPES.length; k++) { marquer(ETAPES[k], null, ETAPES[k].detail); li[ETAPES[k].id].tps.textContent = ""; }
    }
    C.cmd = (app, action, args, delai) => Pont.commander(app, action, args, delai);
    bCreer.disabled = true; bTxt.textContent = "Fabrication en cours…";
    choix.forEach(b => { b.disabled = true; });
    bStop.hidden = false;
    tChrono = performance.now();
    clearInterval(minChrono);
    minChrono = setInterval(() => { chrono.textContent = ((performance.now() - tChrono) / 1000).toFixed(0) + " s"; }, 250);

    // le réveil est toujours refait (instantané si les applis sont prêtes)
    const etapesAFaire = [0].concat(ETAPES.map((_, k) => k).filter(k => k >= Math.max(1, depuis)));
    for (const i of etapesAFaire) {
      if (moi !== jeton) return;
      const e = ETAPES[i];
      marquer(e, "encours", e.id === "reveil" ? "On attend les applis…" : e.detail);
      majBarre(i, 0);
      scene.mettreEnAvant(e.app, e.cable || null);
      const t0 = performance.now();
      try {
        const res = e.id === "reveil" ? await reveil(moi, e, i) : await suivre(e, i, () => e.faire(C));
        if (moi !== jeton) return;
        marquer(e, "fait", typeof res === "string" ? res : e.detail);
        li[e.id].tps.textContent = ((performance.now() - t0) / 1000).toFixed(1).replace(".", ",") + " s";
        majBarre(i + 1, 0);
      } catch (err) {
        if (moi !== jeton) return;
        return rate(e, i, err);
      }
    }
    // fin : on récupère le morceau final dans la Boîte
    try {
      const colis = await Pont.prendre(C.master.id);
      if (!colis || colis.type !== "audio") throw new Error("le colis du morceau final est introuvable dans la Boîte.");
      if (moi !== jeton) return;
      terminer();
      scene.mettreEnAvant(null);
      final.afficher(colis, C.master);
      Pont.publierTransport({ bpm: colis.bpm || M.bpm, de: "studio" });
      ecrire("<b>" + esc(M.titre) + " est prêt</b> en " + ((performance.now() - tChrono) / 1000).toFixed(0) + " s. Écoute-le juste en dessous, ou télécharge-le.");
      bTxt.textContent = "Recréer " + M.titre;
    } catch (err) {
      rate(ETAPES[ETAPES.length - 1], ETAPES.length - 1, err);
    }
  }

  // exécute une étape en affichant la progression envoyée par l'appli
  async function suivre(e, i, f) {
    ecrire(iconeApp(e.app) + " <b>" + esc(nomApp(e.app)) + "</b> : " + esc(e.phrase) + "…");
    scene.progres(e.app, e.titre + "…", null);
    const off = Pont.surProgres(m => {
      if (m.app !== e.app) return;
      marquer(e, "encours", m.texte || e.detail, m.part);
      majBarre(i, m.part || 0);
      if (m.texte) ecrire(iconeApp(e.app) + " <b>" + esc(nomApp(e.app)) + "</b> : " + esc(m.texte) + (m.part != null ? " (" + Math.round(m.part * 100) + " %)" : ""));
    });
    try { return await f(); }
    finally { off(); scene.progres(e.app, null); }
  }

  // attend que les 3 applis répondent à « etat » avec pret: true
  async function reveil(moi, e, i) {
    const fin = Date.now() + delaiReveil;
    const prets = {}, dernierMsg = {};
    const majTexte = () => {
      const n = LES3.filter(a => prets[a]).length;
      marquer(e, "encours", n + " / 3 prêtes", n / 3);
      majBarre(i, n / 3);
      const manque = LES3.filter(a => !prets[a]);
      if (manque.length) {
        const qui = manque.map(a => "<b>" + esc(nomApp(a)) + "</b>").join(", ");
        const pyo = manque.includes("partition") ? " Partition Code charge Python : la première fois, ça peut prendre une minute." : "";
        ecrire("On attend " + qui + "…" + pyo);
      }
    };
    majTexte();
    await Promise.all(LES3.map(async a => {
      while (!prets[a]) {
        if (moi !== jeton) return;
        if (Date.now() > fin) {
          const p = Pont.presents()[a];
          const err = new Error(p
            ? nomApp(a) + " est ouverte mais ne répond pas à Studio" + (dernierMsg[a] ? " (" + dernierMsg[a] + ")" : "") + "."
            : nomApp(a) + " ne s'est pas connectée au Pont.");
          err.app = a;
          throw err;
        }
        try {
          const r = await Pont.commander(a, "etat", {}, 4000);
          if (r && r.pret) { prets[a] = true; majTexte(); }
          else { dernierMsg[a] = "pas encore prête"; await attendre(1000); }
        } catch (er) {
          dernierMsg[a] = er.message;
          await attendre(800);
        }
      }
    }));
    return "Les 3 applis sont prêtes";
  }

  function rate(e, i, err) {
    clearInterval(minChrono);
    const app = err.app || e.app;
    marquer(e, "erreur", "Erreur");
    scene.mettreEnAvant(null);
    if (app) scene.progres(app, null);
    scene.marquerErreur(app || null);
    echec = { i, app };
    $("#erreurTitre").textContent = app
      ? iconeApp(app) + " " + nomApp(app) + " a un problème à l'étape « " + e.titre + " »"
      : "Problème à l'étape « " + e.titre + " »";
    $("#erreurMsg").textContent = (err && err.message) || String(err);
    const tempsDepasse = /ne répond pas|pas connectée/.test((err && err.message) || "");
    $("#erreurConseil").textContent = tempsDepasse
      ? "L'appli est peut-être encore en train de charger, ou elle n'est pas à jour. Tu peux la recharger, puis réessayer."
      : "Tu peux réessayer cette étape : ce qui a déjà marché est gardé.";
    const bR = $("#errRecharger");
    bR.hidden = !app;
    if (app) bR.textContent = "↻ Recharger " + nomApp(app);
    boiteErr.hidden = false;
    bCreer.disabled = false; bTxt.textContent = "Créer " + M.titre;
    bStop.hidden = true; choix.forEach(b => { b.disabled = false; });
    ecrire("La fabrication s'est arrêtée à l'étape " + (i + 1) + ".");
    $("#errReessayer").focus();
  }
  function terminer() {
    clearInterval(minChrono);
    chrono.textContent = ((performance.now() - tChrono) / 1000).toFixed(0) + " s";
    bCreer.disabled = false; bStop.hidden = true; choix.forEach(b => { b.disabled = false; });
    barre.style.width = "100%";
  }

  // ---------------------------------------------------------------- boutons
  bCreer.addEventListener("click", () => lancer(0));
  bStop.addEventListener("click", () => {
    jeton++;
    clearInterval(minChrono);
    scene.mettreEnAvant(null);
    LES4.forEach(a => scene.progres(a, null));
    ETAPES.forEach(e => { if (li[e.id].l.classList.contains("encours")) marquer(e, null, "Arrêté"); });
    bCreer.disabled = false; bTxt.textContent = "Créer " + M.titre; bStop.hidden = true; choix.forEach(b => { b.disabled = false; });
    ecrire("Fabrication arrêtée. (Une appli peut finir sa tâche en cours de son côté.)");
    bCreer.focus();
  });
  $("#errReessayer").addEventListener("click", () => {
    if (!echec) return lancer(0);
    const e = ETAPES[echec.i];
    const k = e.reprise ? ETAPES.findIndex(x => x.id === e.reprise) : echec.i;
    lancer(Math.max(1, k));
  });
  $("#errRecommencer").addEventListener("click", () => lancer(0));
  $("#errRecharger").addEventListener("click", () => {
    if (!echec || !echec.app) return;
    scene.recharger(echec.app);
    // une appli rechargée a perdu sa démo : on reprend au début de sa partie
    const premiere = ETAPES.findIndex(x => x.app === echec.app);
    const reprise = Math.min(echec.i, premiere < 0 ? echec.i : premiere);
    // le mixage dépend des deux rendus : si Sillon est rechargée, on refait les rendus aussi
    echec.i = echec.app === "sillon" ? 1 : reprise;
    ecrire(esc(nomApp(echec.app)) + " se recharge. Clique sur « Réessayer » quand elle est prête (le voyant passe au vert).");
  });

  // le morceau terminé : les colis de ses pistes (pour y ajouter l'enregistrement d'Orchestre), ou null
  function morceau() {
    if (!C || !C.idG || !C.idB || !C.master) return null;
    return { idG: C.idG, idB: C.idB, titre: M.titre, bpm: M.bpm, noms: M.noms.slice(), master: C.master };
  }
  return { lancer, morceau };
}
