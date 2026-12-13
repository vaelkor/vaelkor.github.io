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
    noms: ["Piano, flûte, guitares et basse", "Batterie"],
    source: () => ({ titre: Calme.TITRE, bpm: Calme.BPM, tonalite: "ré mineur", mesures: Calme.MESURES, kit: null,
      partition: { langage: "py", texte: Calme.CODE }, batterie: Calme.batterie() }) },
};
let M = MORCEAUX.brise;

// ---------------------------------------------------------------- les morceaux .vmus (fichiers Morceau Vaelkor)
const esc0 = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
export function morceauDepuisVmus(texte, nomFichier) {
  if (!window.Morceau) throw new Error("le lecteur de morceaux (commun/morceau.js) n'est pas chargé");
  const v = window.Morceau.lire(texte);
  if (!v.partition) throw new Error("ce morceau n'a pas de section « == partition » : Partition Code n'aurait rien à jouer");
  if (!v.batterie) throw new Error("ce morceau n'a pas de section « == batterie » : BeatForge n'aurait rien à jouer");
  if (v.bpm < 50 || v.bpm > 200) throw new Error("BeatForge joue entre 50 et 200 BPM (ce morceau est à " + v.bpm + ")");
  // Partition Code donne son titre au morceau : on le met en tête du code s'il n'y est pas
  const code = /^\s*titre\s*\(/m.test(v.partition.texte) ? v.partition.texte : "titre(" + JSON.stringify(v.titre) + ")\n" + v.partition.texte;
  const tpsMesure = 4 * +v.mesure.split("/")[0] / +v.mesure.split("/")[1];
  const duree = Math.round(v.mesures * tpsMesure * 60 / v.bpm);
  return {
    titre: v.titre, bpm: v.bpm,
    sur: "Fichier .vmus · " + (v.tonalite ? v.tonalite.charAt(0).toUpperCase() + v.tonalite.slice(1) + " · " : "") + v.bpm + " BPM · " + duree + " s",
    texte: "Le morceau <b>" + esc0(v.titre) + "</b>" + (nomFichier ? " (" + esc0(nomFichier) + ")" : "") + " est écrit en code&nbsp;: Studio envoie la partition à Partition Code, la batterie à BeatForge"
      + (v.kit ? " (style " + esc0(v.kit) + ")" : "")
      + (v.orchestre ? ", et " + v.orchestre.pistes.length + " instruments à Orchestre (" + v.orchestre.pistes.map(q => esc0(q.nom)).join(", ") + ")" : "")
      + ", puis Sillon mixe le tout." + (v.avert.length ? " <small>⚠ " + v.avert.map(esc0).join(" · ") + "</small>" : ""),
    noms: ["Partition", "Batterie"].concat(v.orchestre ? ["Orchestre"] : []),
    source: () => ({ titre: v.titre, bpm: v.bpm, tonalite: v.tonalite, mesures: v.mesures, kit: v.kit,
      partition: { langage: v.partition.langage, texte: code }, batterie: v.batterie, orchestre: v.orchestre }),
  };
}

// attend qu'une appli réponde « etat » avec ce qu'on veut
async function attendreEtat(app, test, quoi, ms) {
  const fin = Date.now() + (ms || 2 * MIN);
  while (Date.now() < fin) {
    try { const e = await window.Pont.commander(app, "etat", {}, 4000); if (e && e.pret && test(e)) return e; } catch (er) { }
    await attendre(1000);
  }
  throw new Error(nomApp(app) + " : " + quoi + " trop long.");
}
// Le Calme et la Foudre et les fichiers .vmus : Studio envoie lui-même la partition et la batterie
async function chargerPartition(C, S) {
  const Pont = window.Pont;
  const id = await Pont.envoyer({ type: "code", de: "studio", vers: "partition", titre: S.titre, bpm: S.bpm, tonalite: S.tonalite || undefined, donnees: S.partition });
  C.scene.ouvrirColis("partition", id);
  const e = await attendreEtat("partition", x => x.titre === S.titre && x.mesures > 0 && (!S.mesures || Math.abs(x.mesures - S.mesures) <= 1), "chargement de la partition", 3 * MIN);
  return resumeDemo(e);
}
async function chargerBatterie(C, S) {
  const Pont = window.Pont;
  await attendreEtat("beatforge", () => true, "démarrage");
  // BeatForge complète un import avec la mélodie et la basse du beat actuel : on lui donne une page blanche
  try {
    const BA = C.scene.etat("beatforge").iframe.contentWindow.BF.A, st = BA.st;
    st.pats = st.pats.map(() => BA.emptyPat()); st.song = false; st.chain = [{ p: 0, n: 1 }]; st.cur = 0; st.steps = 16;
    if (S.kit) st.kit = S.kit;
    BA.flushSave();
  } catch (er) { /* autre origine : l'import se fera quand même */ }
  const id = await Pont.envoyer({ type: "notes", de: "studio", vers: "beatforge", titre: S.titre + " (batterie)", bpm: S.bpm, tonalite: S.tonalite || undefined, donnees: S.batterie });
  await attendre(500);
  C.scene.ouvrirColis("beatforge", id);
  await attendre(3000);
  const finBat = Math.ceil((Math.max(...S.batterie.notes.map(n => n.t)) + 0.01) / 4);
  const e = await attendreEtat("beatforge", x => Math.round(x.bpm) === Math.round(S.bpm) && x.mesures >= Math.min(S.mesures || finBat, finBat) - 1, "import de la batterie");
  await attendre(1000);
  return resumeDemo(e);
}

// Orchestre : Studio lui envoie ses parties (violons, trompettes…), il les joue et les rend en son
async function chargerOrchestre(C, S) {
  const Pont = window.Pont;
  await attendreEtat("orchestre", () => true, "démarrage d'Orchestre");
  const id = await Pont.envoyer({ type: "notes", de: "studio", vers: "orchestre", titre: S.titre, bpm: S.bpm, tonalite: S.tonalite || undefined, mesure: "4/4", donnees: S.orchestre });
  const r = await Pont.commander("orchestre", "charger-notes", { id }, 30000);
  return (r && r.pistes ? r.pistes + " instruments" : "Parties chargées") + (r && r.mesures ? " · " + r.mesures + " mesures" : "");
}
const avecOrchestre = () => !!(M.source && M.source().orchestre);

const ETAPES = [
  { id: "reveil", titre: "Réveil", app: null, detail: "Les 3 applis doivent répondre" },
  { id: "g-charger", titre: "Guitares et basse", app: "partition", detail: "Partition Code charge la partition", phrase: "charge la partition",
    faire: C => M.source ? chargerPartition(C, M.source()) : C.cmd("partition", "charger-demo", { nom: "brise-tempete" }, 2 * MIN).then(r => resumeDemo(r)) },
  { id: "g-rendre", titre: "Rendu des guitares", app: "partition", cable: ["partition", "sillon"], reprise: "g-charger", detail: "Partition Code → Sillon", phrase: "joue les guitares et la basse, puis envoie le son à Sillon",
    faire: C => C.cmd("partition", "rendre-et-envoyer", { type: "audio", vers: "sillon" }, 5 * MIN).then(r => { C.idG = idDe(r, "Partition Code"); return "Colis envoyé à Sillon"; }) },
  { id: "b-charger", titre: "Batterie", app: "beatforge", detail: "BeatForge charge le rythme", phrase: "charge la batterie",
    faire: C => M.source ? chargerBatterie(C, M.source()) : C.cmd("beatforge", "charger-demo", { nom: "brise-tempete" }, 2 * MIN).then(r => resumeDemo(r)) },
  { id: "b-rendre", titre: "Rendu de la batterie", app: "beatforge", cable: ["beatforge", "sillon"], reprise: "b-charger", detail: "BeatForge → Sillon", phrase: "joue la batterie, puis envoie le son à Sillon",
    faire: C => C.cmd("beatforge", "rendre-et-envoyer", { type: "audio", vers: "sillon" }, 5 * MIN).then(r => { C.idB = idDe(r, "BeatForge"); return "Colis envoyé à Sillon"; }) },
  { id: "o-charger", titre: "Orchestre", app: "orchestre", detail: "Orchestre reçoit ses instruments", phrase: "reçoit les violons, les trompettes et les autres instruments",
    faire: C => avecOrchestre() ? chargerOrchestre(C, M.source()) : Promise.resolve("Pas de partie pour Orchestre dans ce morceau") },
  { id: "o-rendre", titre: "Rendu de l'orchestre", app: "orchestre", cable: ["orchestre", "sillon"], reprise: "o-charger", detail: "Orchestre → Sillon", phrase: "joue ses instruments, puis envoie le son à Sillon",
    faire: C => !avecOrchestre() ? Promise.resolve("—") : C.cmd("orchestre", "rendre-et-envoyer", { type: "audio", vers: "sillon" }, 8 * MIN).then(r => { C.idO = idDe(r, "Orchestre"); return "Colis envoyé à Sillon"; }) },
  { id: "mix", titre: "Mixage", app: "sillon", detail: "Sillon pose les pistes et les mixe", phrase: "pose les pistes et les mixe",
    faire: C => C.cmd("sillon", "assembler", { ids: [C.idG, C.idB].concat(C.idO ? [C.idO] : []), titre: M.titre, bpm: M.bpm, noms: M.noms.slice(0, C.idO ? 3 : 2) }, 5 * MIN)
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
    if (!MORCEAUX[cle]) cle = "brise";
    M = MORCEAUX[cle];
    choix.forEach(b => b.setAttribute("aria-pressed", String(b.dataset.morceau === cle)));
    $("#demoSur").textContent = M.sur;
    $("#demoTitre").textContent = M.titre;
    $("#demoTxt").innerHTML = M.texte;
    if (!bCreer.disabled) bTxt.textContent = "Créer " + M.titre;
    document.querySelector(".demo").dataset.morceau = cle;
  }
  // les morceaux .vmus : Supernova (sur le site), ou un fichier à toi (bouton ou glisser-déposer)
  async function chargerVmus(cle, texte, nomFichier) {
    try {
      MORCEAUX[cle] = morceauDepuisVmus(texte, nomFichier);
      choisir(cle);
      if (cle === "fichier") {
        const b = document.querySelector('[data-morceau="fichier"]');
        if (b) b.textContent = "📂 " + MORCEAUX.fichier.titre;
      }
      return true;
    } catch (err) {
      ecrire("<b>Ce fichier .vmus ne marche pas</b> : " + esc(err.message || err));
      return false;
    }
  }
  const SUR_LE_SITE = ["supernova", "supernova-orchestre"];          // fichiers de commun/morceaux/
  async function chargerDuSite(cle) {
    if (MORCEAUX[cle]) return choisir(cle);
    try {
      const r = await fetch("../commun/morceaux/" + cle + ".vmus", { cache: "no-cache" });
      if (!r.ok) throw new Error("HTTP " + r.status);
      await chargerVmus(cle, await r.text());
    } catch (err) { ecrire("Impossible de charger ce morceau (" + esc(err.message || err) + ")."); }
  }
  async function ouvrirFichier() {
    const f = await window.Morceau.choisirFichier();
    if (f) await chargerVmus("fichier", f.texte, f.nom);
  }
  choix.forEach(b => b.addEventListener("click", () => {
    if (b.disabled) return;
    const k = b.dataset.morceau;
    if (SUR_LE_SITE.includes(k)) chargerDuSite(k);
    else if (k === "fichier") ouvrirFichier();
    else choisir(k);
  }));
  document.addEventListener("dragover", e => { if (e.dataTransfer && [...e.dataTransfer.types].includes("Files")) e.preventDefault(); });
  document.addEventListener("drop", async e => {
    const f = e.dataTransfer && e.dataTransfer.files[0];
    if (!f) return;
    e.preventDefault();
    if (bCreer.disabled) { ecrire("Attends la fin de la fabrication pour ouvrir un autre morceau."); return; }
    const t = await f.text();
    if (!window.Morceau || !window.Morceau.estVmus(t)) { ecrire("Glisse un fichier <b>.vmus</b> (un morceau écrit en code)."); return; }
    await chargerVmus("fichier", t, f.name);
  });
  const demande = params.get("morceau");
  choisir(demande === "calme" ? "calme" : "brise");
  if (SUR_LE_SITE.includes(demande)) chargerDuSite(demande);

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
      C = { idG: null, idB: null, idO: null, master: null, scene };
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
