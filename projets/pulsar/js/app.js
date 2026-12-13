// Pulsar — les écrans, les commandes (clavier, tactile, souris) et le Pont
import * as Son from "./audio.js";
import * as S from "./stockage.js";
import { Partie, Rendu, dessinerGraphe, COULEURS } from "./jeu.js";
import { VERSION_ALGO, DIFFS, decompacter, analyser, fabriquerTout, resume } from "./analyse.js";

// ---------------------------------------------------------------- les morceaux fournis (originaux de vaelkor)
const MORCEAUX = [
  { id: "brise-tempete", titre: "Brise-Tempête", style: "Metal", bpm: 160, fichier: "musique/brise-tempete.mp3", duree: 67.6, c1: "#2de2ff", c2: "#b26bff",
    desc: "Riffs au galop, refrain épique, solo qui file. Accroche-toi." },
  { id: "calme-et-foudre", titre: "Le Calme et la Foudre", style: "Calme puis metal", bpm: 150, fichier: "musique/calme-et-foudre.mp3", duree: 68.8, c1: "#4dff9a", c2: "#2de2ff",
    desc: "Ça commence tout doux… puis la foudre tombe." },
  { id: "comete-de-minuit", titre: "Comète de minuit", style: "Synthwave", bpm: 112, fichier: "musique/comete-de-minuit.mp3", duree: 122.1, c1: "#ff4fd8", c2: "#ffd23f",
    desc: "Néons, nuit et synthés : une balade à toute vitesse." },
  { id: "plus-que-le-wifi", titre: "Je t'aime plus que le Wi-Fi", style: "Metal chanté", bpm: 132, fichier: "musique/plus-que-le-wifi.mp3", duree: 151.6, c1: "#ffd23f", c2: "#ff4fd8",
    desc: "Une déclaration d'amour… à pleine puissance." },
].map(m => Object.assign(m, { integre: true }));
const DIFF_INFO = {
  facile: { nom: "Facile", c: "#4dff9a", crans: 1, texte: "Les gros coups, tranquille. Parfait pour commencer." },
  normal: { nom: "Normal", c: "#2de2ff", crans: 2, texte: "Le rythme du morceau, quelques accords." },
  difficile: { nom: "Difficile", c: "#ff4fd8", crans: 3, texte: "Plus de notes, des enchaînements rapides." },
  expert: { nom: "Expert", c: "#ffd23f", crans: 4, texte: "Tout le morceau, jusqu'aux doubles croches. 4, 5 ou 6 pistes." },
};

const $ = id => document.getElementById(id);
const pont = window.Pont || null;
const dansStudio = !!(pont && pont.dansStudio());
let reglages = S.chargerReglages();
let rendu = null, partie = null, ecran = "accueil", precedent = "accueil";
let morceauSel = null, diffSel = "normal";
let imports = [];
const charges = new Map();                   // id → { buffer, donnees }

// ---------------------------------------------------------------- écrans
const ECRANS = ["accueil", "aide", "morceaux", "difficulte", "chargement", "pause", "resultats", "reglages", "calibrage"];
function montrer(nom) {
  if (nom !== "reglages" && nom !== "calibrage" && nom !== "aide" && ecran !== "reglages" && ecran !== "calibrage") precedent = ecran;
  ecran = nom;
  for (const e of ECRANS) $("e-" + e).hidden = e !== nom;
  $("barre").hidden = !["morceaux", "difficulte", "reglages", "resultats"].includes(nom);
  $("bRetour").hidden = nom === "morceaux" && dansStudio;
  $("bPause").hidden = nom !== "jeu";
  document.body.dataset.ecran = nom;
  const f = document.querySelector("#e-" + nom + " h2, #e-" + nom + " h1");
  if (f && nom !== "jeu") { f.tabIndex = -1; f.focus({ preventScroll: true }); }
}
function retour() {
  if (ecran === "difficulte") montrer("morceaux");
  else if (ecran === "morceaux") { if (!dansStudio) montrer("accueil"); }
  else if (ecran === "reglages") { arreterCalib(); montrer(precedent === "jeu" ? "morceaux" : precedent || "accueil"); afficherCartes(); }
  else if (ecran === "resultats") { afficherCartes(); montrer("morceaux"); }
  else if (ecran === "aide") montrer("accueil");
  else if (ecran === "calibrage") { arreterCalib(); montrer("reglages"); }
}
const annoncer = t => { $("annonce").textContent = t; };

// ---------------------------------------------------------------- cartes des morceaux
const fmtDuree = s => Math.floor(s / 60) + ":" + String(Math.round(s % 60)).padStart(2, "0");
function meilleur(id, d) {
  if (d !== "expert") return S.record(id, d + "4");
  return ["expert4", "expert5", "expert6"].map(k => S.record(id, k)).filter(Boolean).sort((a, b) => b.score - a.score)[0] || null;
}
function tousLesMorceaux() { return MORCEAUX.concat(imports); }
function afficherCartes() {
  const box = $("cartes"); box.replaceChildren();
  for (const m of tousLesMorceaux()) {
    const b = document.createElement("button");
    b.type = "button"; b.className = "carte"; b.setAttribute("role", "listitem");
    b.style.setProperty("--c1", m.c1 || "#2de2ff"); b.style.setProperty("--c2", m.c2 || "#ff4fd8");
    const duree = m.duree || (charges.get(m.id) && charges.get(m.id).buffer.duration) || (m.donnees && m.donnees.analyse.duree);
    const bpm = m.bpm || (m.donnees && m.donnees.analyse.bpm);
    b.innerHTML = `<span class="carte-style"></span><h3></h3><p class="carte-info"></p><p class="carte-desc"></p><div class="carte-recs"></div>`;
    b.querySelector(".carte-style").textContent = m.integre ? m.style : (m.source === "pont" ? "Reçu par le Pont" : "Importé");
    b.querySelector("h3").textContent = m.titre;
    b.querySelector(".carte-info").textContent = [bpm ? Math.round(bpm) + " BPM" : "", duree ? fmtDuree(duree) : ""].filter(Boolean).join(" · ");
    b.querySelector(".carte-desc").textContent = m.desc || "Niveau fabriqué à partir de ton son.";
    const recs = b.querySelector(".carte-recs");
    let label = m.titre + ". ";
    for (const d of DIFFS) {
      const r = meilleur(m.id, d), el = document.createElement("span");
      el.className = "rec";
      el.innerHTML = `<small></small><b></b><i></i>`;
      el.querySelector("small").textContent = DIFF_INFO[d].nom;
      el.querySelector("b").textContent = r ? r.note : "–";
      el.querySelector("b").className = r ? "note-" + r.note : "note-vide";
      el.querySelector("i").textContent = r ? r.score.toLocaleString("fr-FR") : " ";
      recs.appendChild(el);
      label += DIFF_INFO[d].nom + " : " + (r ? "note " + r.note + ", " + r.score + " points. " : "pas encore joué. ");
    }
    b.setAttribute("aria-label", label);
    b.onclick = () => choisirMorceau(m);
    if (!m.integre) {
      const sup = document.createElement("button");
      sup.type = "button"; sup.className = "carte-sup"; sup.textContent = "✕"; sup.title = "Retirer ce morceau";
      sup.setAttribute("aria-label", "Retirer " + m.titre);
      sup.onclick = async e => {
        e.stopPropagation();
        if (!sup.dataset.sur) { sup.dataset.sur = "1"; sup.textContent = "Sûr ?"; sup.style.width = "auto"; sup.style.padding = "0 8px"; return; }
        await S.supprimerImport(m.id); charges.delete(m.id);
        imports = await S.listerImports(); afficherCartes();
      };
      const w = document.createElement("div"); w.style.position = "relative"; w.setAttribute("role", "listitem");
      b.removeAttribute("role"); w.append(b, sup); box.appendChild(w);
    } else box.appendChild(b);
  }
  // importer
  const imp = document.createElement("button");
  imp.type = "button"; imp.className = "carte carte-import"; imp.setAttribute("role", "listitem");
  imp.innerHTML = `<span class="plus" aria-hidden="true">+</span><h3>Importer ton morceau</h3><p class="carte-desc">MP3, WAV, OGG… depuis ton ordi ou ton téléphone. Pulsar écoute le son et fabrique le niveau tout seul.</p>`;
  imp.onclick = () => $("fichier").click();
  box.appendChild(imp);
}

// ---------------------------------------------------------------- préparation d'un morceau (son + niveaux)
function progresChargement(texte, p) {
  $("chTexte").textContent = texte;
  $("chBarre").style.width = Math.round(Math.max(0, Math.min(1, p)) * 100) + "%";
  if (pont) pont.progres("pulsar", texte, p);
}
function analyserBuffer(buffer, bpm, prog) {
  const enLigne = () => {
    const A = analyser(Son.mono(buffer), buffer.sampleRate, { bpm });
    return { version: VERSION_ALGO, analyse: resume(A), niveaux: fabriquerTout(A, 1) };
  };
  return new Promise((ok, ko) => {
    let w = null;
    try { w = new Worker(new URL("./worker.js", import.meta.url), { type: "module" }); } catch (e) { w = null; }
    if (!w) { setTimeout(() => { try { ok(enLigne()); } catch (e) { ko(e); } }, 30); return; }
    let fini = false;
    w.onmessage = e => {
      const d = e.data;
      if (d.progres != null) prog(d.progres);
      else if (d.fini) { fini = true; w.terminate(); ok(d.fini); }
      else if (d.erreur) { fini = true; w.terminate(); ko(new Error(d.erreur)); }
    };
    w.onerror = e => { if (fini) return; fini = true; e.preventDefault && e.preventDefault(); w.terminate(); try { ok(enLigne()); } catch (er) { ko(er); } };
    const mono = Son.mono(buffer);
    w.postMessage({ id: 1, mono, sr: buffer.sampleRate, bpm }, [mono.buffer]);
  });
}
async function preparer(m) {
  if (charges.has(m.id)) return charges.get(m.id);
  progresChargement("Je charge la musique…", 0.04);
  let ab;
  if (m.fichier) {
    for (let essai = 0; ; essai++) {
      try {
        const r = await fetch(m.fichier);
        if (!r.ok) throw new Error("Impossible de charger la musique (" + r.status + ")");
        ab = await r.arrayBuffer(); break;
      } catch (e) {
        if (essai >= 2) throw new Error("La musique ne se charge pas. Vérifie ta connexion");
        await new Promise(ok => setTimeout(ok, 700 * (essai + 1)));
      }
    }
  } else if (m.blob) ab = await m.blob.arrayBuffer();
  else { const enr = await S.lireImport(m.id); if (!enr) throw new Error("Morceau introuvable"); Object.assign(m, enr); ab = await m.blob.arrayBuffer(); }
  progresChargement("Je décode le son…", 0.1);
  const buffer = await Son.decoder(ab);
  let donnees = m.integre ? S.niveauEnCache(m.id, VERSION_ALGO) : (m.donnees && m.donnees.version === VERSION_ALGO ? m.donnees : null);
  if (!donnees) {
    progresChargement("J'écoute le morceau pour fabriquer les niveaux…", 0.15);
    donnees = await analyserBuffer(buffer, m.bpm || 0, p => progresChargement(p < 0.78 ? "J'écoute le morceau pour fabriquer les niveaux…" : "Je place les notes sur le rythme…", 0.15 + 0.8 * p));
    if (m.integre) S.mettreNiveauEnCache(m.id, donnees);
    else { m.donnees = donnees; m.bpm = donnees.analyse.bpm; m.duree = buffer.duration; try { await S.sauverImport(enregistrement(m)); } catch (e) { /* on joue quand même */ } }
  }
  progresChargement("C'est prêt !", 1);
  const r = { buffer, donnees };
  charges.set(m.id, r);
  return r;
}
const enregistrement = m => ({ id: m.id, titre: m.titre, source: m.source, de: m.de, cree: m.cree, blob: m.blob, bpm: m.bpm, duree: m.duree, donnees: m.donnees });

async function choisirMorceau(m) {
  morceauSel = m;
  montrer("chargement"); $("chErreur").hidden = true; $("chRetour").hidden = true;
  try {
    await preparer(m);
    afficherDiffs();
    montrer("difficulte");
  } catch (e) {
    console.error(e);
    $("chErreur").textContent = "Oups : " + (e.message || e) + ". Essaie un autre fichier.";
    $("chErreur").hidden = false; $("chRetour").hidden = false;
    throw e;
  }
}

// ---------------------------------------------------------------- difficulté
function cleNiveau(d) { return d + (d === "expert" ? reglages.pistesExpert : 4); }
function afficherDiffs() {
  const m = morceauSel, ch = charges.get(m.id), A = ch.donnees.analyse;
  $("dTitre").textContent = m.titre;
  $("dInfo").textContent = (m.integre ? m.style : "Ton morceau") + " · " + Math.round(A.bpm) + " BPM · " + fmtDuree(A.duree);
  const box = $("diffs"); box.replaceChildren();
  for (const d of DIFFS) {
    const I = DIFF_INFO[d], b = document.createElement("button");
    const nb = ch.donnees.niveaux[cleNiveau(d)].length / 3, r = S.record(m.id, cleNiveau(d));
    b.type = "button"; b.className = "diff"; b.setAttribute("role", "radio"); b.setAttribute("aria-checked", String(d === diffSel));
    b.style.setProperty("--dc", I.c);
    b.innerHTML = `<h3></h3><div class="crans" aria-hidden="true">${[1, 2, 3, 4].map(k => `<i class="${k <= I.crans ? "on" : ""}"></i>`).join("")}</div><p></p><p class="d-rec"></p>`;
    b.querySelector("h3").textContent = I.nom;
    b.querySelector("p").textContent = I.texte + " " + nb + " notes.";
    b.querySelector(".d-rec").innerHTML = r ? `Record : <b class="note-${r.note}">${r.note}</b> · ${r.score.toLocaleString("fr-FR")} · ${String(r.precision).replace(".", ",")} %` : "Pas encore joué";
    b.onclick = () => { diffSel = d; afficherDiffs(); };
    b.ondblclick = () => { diffSel = d; lancer(); };
    box.appendChild(b);
  }
  document.querySelectorAll("[data-pistes]").forEach(b => b.setAttribute("aria-checked", String(+b.dataset.pistes === reglages.pistesExpert)));
  $("optPistes").style.opacity = diffSel === "expert" ? 1 : 0.45;
  $("optSansEchec").checked = !!reglages.sansEchec;
}

// ---------------------------------------------------------------- partie
let botMinuteur = 0;
async function lancer() {
  const m = morceauSel;
  if (!m) return;
  Son.reveiller();
  let ch;
  try { ch = await preparer(m); } catch (e) { return; }
  const L = diffSel === "expert" ? reglages.pistesExpert : 4;
  const notes = decompacter(ch.donnees.niveaux[cleNiveau(diffSel)]);
  Son.volumes(reglages.volMusique, reglages.volEffets);
  if (partie) partie.arreter();
  partie = new Partie({ morceau: m, buffer: ch.buffer, analyse: ch.donnees.analyse, L, diff: diffSel, reglages, sansEchec: reglages.sansEchec, notes });
  partie.surFin = finPartie;
  rendu.lier(partie);
  relacherTout();
  montrer("jeu");
  await Son.reveiller();
  partie.demarrer();
  annoncer(m.titre + ", " + DIFF_INFO[diffSel].nom + ". 3, 2, 1…");
}
function pause() {
  if (!partie || partie.etat !== "jeu" || ecran !== "jeu") return;
  Son.suspendre();
  montrer("pause");
}
let repriseMin = 0;
function reprendre() {
  if (!partie) return;
  montrer("jeu");
  // petit décompte avant de repartir (le temps du jeu est gelé)
  let n = 3;
  const el = document.createElement("div");
  el.className = "reprise"; el.setAttribute("aria-live", "assertive");
  el.style.cssText = "position:fixed;inset:0;display:grid;place-items:center;font:900 120px 'Segoe UI',system-ui;color:#fff;text-shadow:0 0 30px #ff4fd8,0 0 60px #2de2ff;pointer-events:none;z-index:25";
  document.body.appendChild(el);
  const tic = () => {
    if (ecran !== "jeu") { el.remove(); return; }
    if (n === 0) { el.remove(); Son.reprendre(); return; }
    el.textContent = n; n--; repriseMin = setTimeout(tic, 600);
  };
  clearTimeout(repriseMin); tic();
}
function quitter() {
  if (partie) partie.arreter();
  Son.reprendre();
  partie = null;
  afficherCartes(); afficherDiffs();
  montrer("difficulte");
}
function finPartie(p) {
  if (p !== partie) return;
  const b = p.bilan(), m = p.morceau, cle = p.diff + p.L;
  let nouveau = false;
  if (!b.perdu) nouveau = S.proposerRecord(m.id, cle, { score: b.score, precision: b.precision, note: b.note, combo: b.combo, date: Date.now(), sansEchec: b.sansEchec });
  $("rTitre").textContent = m.titre;
  $("rInfo").textContent = DIFF_INFO[p.diff].nom + (p.L !== 4 ? " · " + p.L + " pistes" : "") + (b.sansEchec ? " · sans échec" : "");
  const rn = $("rNote");
  rn.textContent = b.perdu ? "Perdu" : b.note;
  rn.className = "note-geante " + (b.perdu ? "note-vide" : "note-" + b.note);
  $("rRecord").hidden = !nouveau;
  $("sParfait").textContent = b.compte.parfait; $("sSuper").textContent = b.compte.super; $("sBien").textContent = b.compte.bien; $("sRate").textContent = b.compte.rate;
  $("sPrecision").textContent = b.precision.toFixed(2).replace(".", ",") + " %";
  $("sCombo").textContent = b.combo;
  $("sTenues").textContent = b.tenuesOk + " / " + b.tenuesTot;
  $("sEcart").textContent = (b.ecartMoyen > 0 ? "+" : "") + b.ecartMoyen + " ms";
  let msg;
  if (b.perdu) msg = "L'énergie est tombée à zéro. Essaie le mode sans échec ou une difficulté plus facile !";
  else if (b.pleineSerie) msg = "Aucune note ratée : série parfaite ! 🔥";
  else msg = { S: "Incroyable, tu as le rythme dans la peau !", A: "Excellent ! Encore un effort pour le S.", B: "Bien joué ! Tu tiens le rythme.", C: "Pas mal ! Rejoue pour progresser.", D: "Courage, ça vient avec l'entraînement !" }[b.note];
  if (Math.abs(b.ecartMoyen) >= 20) msg += ` Tu tapes en moyenne ${Math.abs(b.ecartMoyen)} ms ${b.ecartMoyen > 0 ? "en retard" : "en avance"} : règle la latence dans les réglages.`;
  if (b.sansEchec) msg += " (Mode sans échec : ton énergie est tombée à zéro pendant le morceau.)";
  $("rMessage").textContent = msg;
  montrer("resultats");
  // le score qui défile
  const el = $("rScore"), t0 = performance.now();
  const anim = now => { const f = Math.min(1, (now - t0) / 900); el.textContent = Math.round(b.score * (1 - Math.pow(1 - f, 3))).toLocaleString("fr-FR"); if (f < 1 && ecran === "resultats") requestAnimationFrame(anim); };
  requestAnimationFrame(anim);
  requestAnimationFrame(() => dessinerGraphe($("rGraphe"), b.histo, p.duree));
  annoncer((b.perdu ? "Perdu. " : "Note " + b.note + ". ") + b.score + " points, précision " + Math.round(b.precision) + " %." + (nouveau ? " Nouveau record !" : ""));
  window.__dernierBilan = b;
}

// ---------------------------------------------------------------- clavier, tactile, souris
function tableTouches(L) {
  const t = {};
  (reglages.touches[L] || []).forEach(([code], i) => { t[code] = i; });
  if (L === 4) S.FLECHES.forEach((c, i) => { if (t[c] == null) t[c] = i; });
  return t;
}
let ecouteTouche = null;
const pointeurs = new Map();
function relacherTout() { pointeurs.clear(); }
addEventListener("keydown", e => {
  if (ecouteTouche) { e.preventDefault(); ecouteTouche(e); return; }
  if (ecran === "calibrage") {
    if (e.code === "Space" || e.code === "Enter" || (tableTouches(4)[e.code] != null)) { e.preventDefault(); if (!e.repeat) tapCalib(e.timeStamp); }
    else if (e.key === "Escape") retour();
    return;
  }
  if (ecran === "jeu" && partie) {
    if (e.key === "Escape") { e.preventDefault(); pause(); return; }
    const l = tableTouches(partie.L)[e.code];
    if (l == null) return;
    e.preventDefault();
    if (e.repeat) return;
    partie.presser(l, e.timeStamp);
    return;
  }
  if (ecran === "pause" && e.key === "Escape") { e.preventDefault(); reprendre(); return; }
  if (e.key === "Escape" && ecran !== "accueil" && !document.querySelector(".pont-panneau")) { e.preventDefault(); retour(); }
});
addEventListener("keyup", e => {
  if (ecran === "jeu" && partie) { const l = tableTouches(partie.L)[e.code]; if (l != null) partie.relacher(l, e.timeStamp); }
});
function pisteSous(x) {
  const G = rendu.geo(partie.L), lw = G.larg / G.L;
  const l = Math.floor((x - (G.cx - G.larg / 2)) / lw);
  if (l < -1 || l > G.L) return null;
  return Math.max(0, Math.min(G.L - 1, l));
}
const cv = $("scene");
cv.addEventListener("pointerdown", e => {
  if (ecran !== "jeu" || !partie) return;
  e.preventDefault();
  const l = pisteSous(e.clientX);
  if (l == null) return;
  pointeurs.set(e.pointerId, l);
  try { cv.setPointerCapture(e.pointerId); } catch (er) { /* rien */ }
  partie.presser(l, e.timeStamp);
});
const finPointeur = e => {
  const l = pointeurs.get(e.pointerId);
  if (l == null) return;
  pointeurs.delete(e.pointerId);
  if (partie && ![...pointeurs.values()].includes(l)) partie.relacher(l, e.timeStamp);
};
cv.addEventListener("pointerup", finPointeur);
cv.addEventListener("pointercancel", finPointeur);
cv.addEventListener("contextmenu", e => e.preventDefault());
document.addEventListener("visibilitychange", () => { if (document.hidden) pause(); });
addEventListener("blur", () => { if (partie && ecran === "jeu") for (let l = 0; l < partie.L; l++) if (partie.appuye[l]) partie.relacher(l); });

// ---------------------------------------------------------------- réglages
function majReglagesUI() {
  const r = reglages;
  $("rVitesse").value = r.vitesse; $("vVitesse").textContent = "×" + Number(r.vitesse).toFixed(1).replace(".", ",");
  $("rMusique").value = r.volMusique; $("vMusique").textContent = Math.round(r.volMusique * 100) + " %";
  $("rEffets").value = r.volEffets; $("vEffets").textContent = r.volEffets > 0 ? Math.round(r.volEffets * 100) + " %" : "coupé";
  $("rDecA").value = r.decalageAudio; $("vDecA").textContent = (r.decalageAudio > 0 ? "+" : "") + r.decalageAudio + " ms";
  $("rDecV").value = r.decalageVisuel; $("vDecV").textContent = (r.decalageVisuel > 0 ? "+" : "") + r.decalageVisuel + " ms";
  $("rReduits").checked = !!r.effetsReduits;
  const box = $("touches"); box.replaceChildren();
  for (const n of [4, 5, 6]) {
    const ligne = document.createElement("div"); ligne.className = "touches-l";
    const lab = document.createElement("span"); lab.textContent = n + " pistes"; ligne.appendChild(lab);
    r.touches[n].forEach(([code, nom], i) => {
      const b = document.createElement("button"); b.type = "button"; b.className = "touche"; b.textContent = nom;
      b.style.setProperty("--tc", COULEURS[n][i]);
      b.setAttribute("aria-label", "Piste " + (i + 1) + " sur " + n + " : " + nom + ". Clique pour changer.");
      b.onclick = () => {
        b.classList.add("attente"); b.textContent = "…";
        ecouteTouche = e => {
          ecouteTouche = null;
          if (e.key !== "Escape") {
            const nomT = e.code === "Space" ? "Espace" : e.key.length === 1 ? e.key.toUpperCase() : e.key.replace("Arrow", "").replace("Left", "←").replace("Right", "→").replace("Up", "↑").replace("Down", "↓");
            r.touches[n].forEach((t, k) => { if (k !== i && t[0] === e.code) r.touches[n][k] = r.touches[n][i]; });   // échange si déjà prise
            r.touches[n][i] = [e.code, nomT];
            S.sauverReglages(r);
          }
          majReglagesUI();
        };
      };
      ligne.appendChild(b);
    });
    box.appendChild(ligne);
  }
}
function brancherReglages() {
  const lier = (id, cle, f = Number) => $(id).addEventListener("input", e => { reglages[cle] = f(e.target.value); S.sauverReglages(reglages); Son.volumes(reglages.volMusique, reglages.volEffets); majReglagesUI(); });
  lier("rVitesse", "vitesse"); lier("rMusique", "volMusique"); lier("rEffets", "volEffets");
  lier("rDecA", "decalageAudio", v => Math.round(+v)); lier("rDecV", "decalageVisuel", v => Math.round(+v));
  $("rReduits").addEventListener("change", e => { reglages.effetsReduits = e.target.checked; S.sauverReglages(reglages); });
  $("bTouchesDefaut").onclick = () => { reglages.touches = JSON.parse(JSON.stringify(S.TOUCHES_DEFAUT)); S.sauverReglages(reglages); majReglagesUI(); };
  $("bEffacer").onclick = () => {
    const b = $("bEffacer");
    if (!b.dataset.sur) { b.dataset.sur = "1"; b.textContent = "Sûr ? Clique encore pour tout effacer"; setTimeout(() => { delete b.dataset.sur; b.textContent = "Effacer mes records"; }, 4000); return; }
    S.effacerRecords(); delete b.dataset.sur; b.textContent = "Records effacés ✓"; afficherCartes();
  };
  $("bCalibV").onclick = () => demarrerCalib("visuel");
  $("bCalibA").onclick = () => demarrerCalib("audio");
}

// ---------------------------------------------------------------- calibrage de la latence
let calib = null;
const mediane = a => { const t = [...a].sort((x, y) => x - y); return t.length ? t[Math.floor(t.length / 2)] : 0; };
async function demarrerCalib(mode) {
  arreterCalib();
  montrer("calibrage");
  const periode = 0.6;
  calib = { mode, periode, taps: [], oscs: [], raf: 0, flashs: [] };
  $("cGarder").disabled = true;
  $("cResultat").innerHTML = "Appuie sur <kbd>Espace</kbd> ou touche le cercle.";
  if (mode === "visuel") {
    $("cTitre").textContent = "Test sans son";
    $("cConsigne").textContent = "Le cercle s'allume en rythme. Tape au moment exact où il s'allume, au moins 10 fois.";
    calib.debut = performance.now() + 900;
    let dernierK = -1;
    const boucle = now => {
      if (!calib) return;
      const k = Math.floor((now - calib.debut) / (periode * 1000));
      if (k >= 0 && k !== dernierK) {
        // on retient l'image où le flash est vraiment dessiné (comme les notes pendant le jeu)
        dernierK = k; calib.flashs.push(now); if (calib.flashs.length > 40) calib.flashs.shift();
        const c = $("cCible"); c.classList.add("flash"); setTimeout(() => c.classList.remove("flash"), 90);
      }
      calib.raf = requestAnimationFrame(boucle);
    };
    calib.raf = requestAnimationFrame(boucle);
  } else {
    $("cTitre").textContent = "Test avec métronome";
    $("cConsigne").textContent = "Écoute les clics et tape en même temps, au moins 10 fois. (Le cercle ne bouge pas : fie-toi à tes oreilles.)";
    const c = await Son.reveiller();
    calib.debutA = c.currentTime + 0.8;
    for (let k = 0; k < 40; k++) calib.oscs.push(Son.clic(calib.debutA + k * periode, k % 4 === 0));
  }
}
function tapCalib(ts) {
  if (!calib) return;
  const c = $("cCible"); c.classList.add("tape"); setTimeout(() => c.classList.remove("tape"), 80);
  let off;
  if (calib.mode === "visuel") {
    if (!calib.flashs.length) return;
    off = calib.flashs.reduce((m, f) => Math.abs(ts - f) < Math.abs(m) ? ts - f : m, 1e9);
  } else {
    const t = Son.horlogeA(ts) - Son.latenceSortie(), x = (t - calib.debutA) / calib.periode, k = Math.round(x);
    if (k < 0) return;
    off = (x - k) * calib.periode * 1000;
  }
  if (Math.abs(off) > 250) return;
  calib.taps.push(off);
  const utiles = calib.taps.slice(2);
  if (utiles.length < 3) { $("cResultat").textContent = "Continue… (" + calib.taps.length + ")"; return; }
  const m = Math.round(mediane(utiles));
  calib.resultat = m;
  $("cResultat").textContent = `${calib.taps.length} frappes · tu tapes en moyenne ${Math.abs(m)} ms ${m > 0 ? "après" : m < 0 ? "avant" : "pile sur"} le ${calib.mode === "visuel" ? "flash" : "clic"}.`;
  $("cGarder").disabled = calib.taps.length < 10;
}
function arreterCalib() {
  if (!calib) return;
  cancelAnimationFrame(calib.raf);
  const t = Son.contexte().currentTime;
  calib.oscs.forEach(o => { try { o.stop(t); } catch (e) { /* déjà fini */ } });
  calib = null;
}
$("cGarder").onclick = () => {
  if (!calib || calib.resultat == null) return;
  if (calib.mode === "visuel") reglages.decalageVisuel = calib.resultat; else reglages.decalageAudio = calib.resultat;
  S.sauverReglages(reglages); arreterCalib(); majReglagesUI(); montrer("reglages");
};
$("cAnnuler").onclick = () => { arreterCalib(); montrer("reglages"); };
$("cCible").addEventListener("pointerdown", e => { e.preventDefault(); tapCalib(e.timeStamp); });
$("cCible").addEventListener("click", e => e.preventDefault());

// ---------------------------------------------------------------- import d'un fichier ou d'un colis du Pont
async function importerMorceau(m, buffer) {
  if (buffer.duration < 8) throw new Error("Le morceau est trop court (8 secondes minimum)");
  if (buffer.duration > 600) throw new Error("Le morceau est trop long (10 minutes maximum)");
  morceauSel = m;
  montrer("chargement"); $("chErreur").hidden = true; $("chRetour").hidden = true;
  progresChargement("J'écoute ton morceau pour fabriquer les niveaux…", 0.15);
  const donnees = await analyserBuffer(buffer, m.bpm || 0, p => progresChargement(p < 0.78 ? "J'écoute ton morceau pour fabriquer les niveaux…" : "Je place les notes sur le rythme…", 0.15 + 0.8 * p));
  m.donnees = donnees; m.bpm = donnees.analyse.bpm; m.duree = buffer.duration;
  try { await S.sauverImport(enregistrement(m)); } catch (e) { console.warn("Sauvegarde impossible", e); }
  charges.set(m.id, { buffer, donnees });
  imports = await S.listerImports();
  if (!imports.some(x => x.id === m.id)) imports.unshift(m);
  else imports = imports.map(x => x.id === m.id ? m : x);
  afficherCartes(); afficherDiffs();
  montrer("difficulte");
  return m;
}
$("fichier").addEventListener("change", async e => {
  const f = e.target.files && e.target.files[0];
  e.target.value = "";
  if (!f) return;
  montrer("chargement"); $("chErreur").hidden = true; $("chRetour").hidden = true;
  progresChargement("Je décode ton fichier…", 0.08);
  try {
    const buffer = await Son.decoder(await f.arrayBuffer());
    const titre = f.name.replace(/\.[a-z0-9]+$/i, "").replace(/[_]+/g, " ").trim().slice(0, 60) || "Mon morceau";
    await importerMorceau({ id: "imp-" + Date.now().toString(36), titre, source: "fichier", cree: Date.now(), blob: f }, buffer);
  } catch (er) {
    console.error(er);
    $("chErreur").textContent = "Oups : " + (er.message || "ce fichier n'est pas lisible") + ".";
    $("chErreur").hidden = false; $("chRetour").hidden = false;
  }
});
$("chRetour").onclick = () => { afficherCartes(); montrer("morceaux"); };

async function recevoirAudio(colis) {
  const buffer = pont.versBuffer(Son.contexte(), colis.donnees);
  const m = { id: "pont-" + colis.id, titre: colis.titre || "Morceau reçu", source: "pont", de: colis.de, cree: Date.now(), blob: pont.wav(colis.donnees), bpm: colis.bpm || 0 };
  await importerMorceau(m, buffer);
}
async function niveauEnNotes() {
  if (!morceauSel || !charges.has(morceauSel.id)) throw new Error("Choisis d'abord un morceau dans Pulsar");
  const ch = charges.get(morceauSel.id), bpm = ch.donnees.analyse.bpm, L = diffSel === "expert" ? reglages.pistesExpert : 4;
  const hauteurs = [60, 64, 67, 72, 76, 79];
  const notes = decompacter(ch.donnees.niveaux[cleNiveau(diffSel)]).map(n => ({ t: n.t * bpm / 60, d: Math.max(0.25, n.d * bpm / 60), midi: hauteurs[n.l] || 60, vel: 100, piste: "pulsar" }));
  if (!notes.length) throw new Error("Ce niveau n'a pas de notes");
  return { donnees: { pistes: [{ id: "pulsar", nom: "Pulsar · " + DIFF_INFO[diffSel].nom }], notes }, bpm, titre: "Pulsar · " + morceauSel.titre + " (" + DIFF_INFO[diffSel].nom + ")" };
}

// ---------------------------------------------------------------- boutons
$("bJouer").onclick = () => { Son.reveiller(); afficherCartes(); montrer("morceaux"); };
$("bAide").onclick = () => montrer("aide");
document.querySelector("#e-aide [data-fermer]").onclick = () => montrer("accueil");
$("bReglagesAcc").onclick = () => { majReglagesUI(); montrer("reglages"); };
$("bReglages").onclick = () => { majReglagesUI(); montrer("reglages"); };
$("bRetour").onclick = retour;
$("bLancer").onclick = () => lancer();
document.querySelectorAll("[data-pistes]").forEach(b => b.onclick = () => { reglages.pistesExpert = +b.dataset.pistes; S.sauverReglages(reglages); diffSel = "expert"; afficherDiffs(); });
$("optSansEchec").addEventListener("change", e => { reglages.sansEchec = e.target.checked; S.sauverReglages(reglages); });
$("bPause").onclick = () => pause();
$("pReprendre").onclick = () => reprendre();
$("pRecommencer").onclick = () => { if (partie) partie.arreter(); Son.reprendre(); lancer(); };
$("pQuitter").onclick = () => quitter();
$("rRejouer").onclick = () => lancer();
$("rDiff").onclick = () => { afficherDiffs(); montrer("difficulte"); };
$("rMorceaux").onclick = () => { afficherCartes(); montrer("morceaux"); };

// ---------------------------------------------------------------- boucle d'affichage
let derT = performance.now();
function boucle(now) {
  const dt = Math.min(0.05, Math.max(0, (now - derT) / 1000)); derT = now;
  rendu.t += dt;
  try {
    if (partie && (ecran === "jeu" || ecran === "pause")) { partie.maj(); rendu.dessinerJeu(dt, ecran === "pause"); }
    else rendu.dessinerMenu(now / 1000);
  } catch (e) { console.error(e); }
  requestAnimationFrame(boucle);
}

// ---------------------------------------------------------------- Pont (si présent)
function brancherPont() {
  if (!pont) return;
  pont.presenter("pulsar", () => ({ titre: morceauSel ? morceauSel.titre : "Pulsar", bpm: morceauSel ? (morceauSel.bpm || null) : null, joue: !!(partie && partie.etat === "jeu") }));
  pont.monterBouton($("zonePont"), {
    app: "pulsar",
    envois: [{ type: "notes", titre: "Le niveau choisi, en notes", faire: niveauEnNotes }],
    recevoir: { audio: recevoirAudio },
  });
  pont.surCommande("pulsar", async (action, args) => {
    args = args || {};
    if (action === "etat") return { pret: true, titre: morceauSel ? morceauSel.titre : "Pulsar", bpm: morceauSel ? (morceauSel.bpm || null) : null, joue: !!(partie && partie.etat === "jeu"), ecran };
    if (action === "charger-demo") {
      const nom = String(args.nom || "brise-tempete");
      const m = MORCEAUX.find(x => x.id === nom || nom.includes(x.id.split("-")[0]) || x.titre.toLowerCase().includes(nom.toLowerCase()));
      if (!m) throw new Error("Pulsar ne connaît pas le morceau « " + nom + " »");
      await choisirMorceau(m);
      const A = charges.get(m.id).donnees.analyse;
      return { titre: m.titre, bpm: A.bpm, mesures: Math.floor((A.duree - 0.5) * A.bpm / 240) };
    }
    if (action === "jouer") { if (!morceauSel) throw new Error("Choisis d'abord un morceau dans Pulsar"); await lancer(); return null; }
    if (action === "stop") { if (partie) quitter(); return null; }
    if (action === "rendre-et-envoyer") {
      if (args.type && args.type !== "notes") throw new Error("Pulsar ne peut envoyer que des notes (le niveau)");
      const r = await niveauEnNotes();
      const id = await pont.envoyer(Object.assign({ type: "notes", de: "pulsar", vers: args.vers || "*" }, r));
      return { id };
    }
    throw new Error("Commande inconnue pour Pulsar : " + action);
  });
}

// ---------------------------------------------------------------- pour les tests automatiques
window.Pulsar = {
  version: VERSION_ALGO, MORCEAUX,
  etat: () => ({ ecran, morceau: morceauSel && morceauSel.id, diff: diffSel, partie: partie && { etat: partie.etat, score: partie.score, combo: partie.combo, comboMax: partie.comboMax, compte: partie.compte, precision: partie.precision, energie: partie.energie, t: partie.tempsSon(), nb: partie.notes.length, mult: partie.mult } }),
  choisir: async (id) => { await choisirMorceau(tousLesMorceaux().find(m => m.id === id)); return true; },
  lancer: async (diff, L) => { diffSel = diff; if (L) reglages.pistesExpert = L; await lancer(); return true; },
  donnees: id => charges.get(id) && charges.get(id).donnees,
  reglages: () => reglages,
  // un robot qui appuie au bon moment (avec les vraies touches du clavier)
  bot(on, imprecision = 0) {
    clearInterval(botMinuteur);
    if (!on) return;
    const lachers = [];
    const envoyer = (type, l) => {
      const [code, nom] = reglages.touches[partie.L][l];
      dispatchEvent(new KeyboardEvent(type, { code, key: nom.toLowerCase(), bubbles: true }));
    };
    botMinuteur = setInterval(() => {
      if (!partie || partie.etat !== "jeu" || ecran !== "jeu") return;
      const t = partie.tempsJuge(), now = performance.now();
      for (let i = lachers.length - 1; i >= 0; i--) if (now >= lachers[i][0]) { envoyer("keyup", lachers[i][1]); lachers.splice(i, 1); }
      for (let l = 0; l < partie.L; l++) {
        const liste = partie.parPiste[l];
        for (let k = partie.ptr[l]; k < liste.length; k++) {
          const n = liste[k];
          if (n.etat !== 0) continue;
          if (n.t + (n.bruit || (n.bruit = (Math.random() - 0.5) * 2 * imprecision)) <= t + 0.0005 && !partie.appuye[l]) {
            envoyer("keydown", l);
            lachers.push([now + (n.d > 0 ? n.d * 1000 + 30 : 45), l]);
          }
          break;
        }
      }
    }, 2);
  },
};

// ---------------------------------------------------------------- démarrage
async function demarrer() {
  rendu = new Rendu(cv);
  brancherReglages();
  imports = await S.listerImports();
  afficherCartes();
  requestAnimationFrame(boucle);
  brancherPont();
  if (dansStudio) { document.body.classList.add("studio"); montrer("morceaux"); }
  else if (!(pont && pont.parametres().colis)) montrer("accueil");
  if ("serviceWorker" in navigator && location.protocol !== "file:" && !/[?&]nosw\b/.test(location.search)) navigator.serviceWorker.register("sw.js").catch(() => {});
}
demarrer();
