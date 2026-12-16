// Trame — l'interface : grille de pas, piano roll, playlist du morceau, table de mixage.
import { SONS, SON, FAMILLES } from "./son.js?v=2";
import { lireTrame, ecrireTrame, estTrame } from "./format.js?v=3";
import { PAS_MESURE, uid, nouveauProjet, nouveauCanal, nouveauPattern, normaliser, longueur, patternDe, finMorceau, demo, exporterMidi, wav } from "./projet.js?v=2";
import { creerLecteur, rendre } from "./lecteur.js?v=2";

const $ = s => document.querySelector(s);
function el(tag, cls, txt) { const e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const NOMS = ["Do", "Do♯", "Ré", "Ré♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"];
const nomNote = m => NOMS[((m % 12) + 12) % 12] + (Math.floor(m / 12) - 1);
const estNoire = m => [1, 3, 6, 8, 10].includes(((m % 12) + 12) % 12);
const CLE = "trame-projet-v1", CLE_UI = "trame-ui-v1";

// ------------------------------------------------------------ état
let P;
try { const s = localStorage.getItem(CLE); P = s ? normaliser(JSON.parse(s)) : demo(); } catch (e) { P = demo(); }
const ui = Object.assign({ vue: "rythme", mode: "pattern", canalPR: null, outil: "crayon", snap: 1, zoomPR: 24, dureeNote: 1, accord: "", gamme: "", snapM: 4, zoomM: 4, depart: 0 },
  (() => { try { return JSON.parse(localStorage.getItem(CLE_UI)) || {}; } catch (e) { return {}; } })());
const lecteur = creerLecteur(() => P);
const pat = () => patternDe(P, P.pat) || P.patterns[0];
const notesDe = (p, cid) => (p.notes[cid] ||= []);
const canalPR = () => P.canaux.find(c => c.id === ui.canalPR) || P.canaux.find(c => SON[c.son].type === "mel") || P.canaux[0];

// ------------------------------------------------------------ annuler / refaire, sauvegarde
const passe = [], futur = [];
function memo() { passe.push(JSON.stringify(P)); if (passe.length > 100) passe.shift(); futur.length = 0; }
function annuler() { if (!passe.length) return toast("Rien à annuler"); futur.push(JSON.stringify(P)); P = normaliser(JSON.parse(passe.pop())); apresChargement(); }
function refaire() { if (!futur.length) return toast("Rien à refaire"); passe.push(JSON.stringify(P)); P = normaliser(JSON.parse(futur.pop())); apresChargement(); }
let minuteSauve = null;
function sauverBientot() {
  clearTimeout(minuteSauve);
  minuteSauve = setTimeout(() => {
    try { localStorage.setItem(CLE, JSON.stringify(P)); localStorage.setItem(CLE_UI, JSON.stringify(ui)); } catch (e) { }
  }, 400);
}
// après une modification du projet
function changer() { sauverBientot(); lecteur.invalider(); lecteur.appliquer(); rendreVue(); rendreBarrePattern(); }
function apresChargement() {
  lecteur.invalider(); lecteur.appliquer(true);
  $("#titre").value = P.titre; $("#bpm").value = P.bpm; $("#swing").value = P.swing;
  ui.depart = Math.min(ui.depart, finMorceau(P));
  rendreBarrePattern(); rendreVue(); sauverBientot();
}

let toastMin = null;
function toast(txt, ms = 2600) {
  const t = $("#toast"); t.textContent = txt; t.hidden = false;
  clearTimeout(toastMin); if (ms) toastMin = setTimeout(() => (t.hidden = true), ms);
}
function telecharger(blob, nom) {
  const a = el("a"); a.href = URL.createObjectURL(blob); a.download = nom; document.body.append(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const nomFichier = () => (P.titre || "morceau").replace(/[\\/:*?"<>|]+/g, "").trim() || "morceau";
function taille(cv, w, h) {
  const d = window.devicePixelRatio || 1;
  cv.width = Math.max(1, Math.round(w * d)); cv.height = Math.max(1, Math.round(h * d));
  cv.style.width = w + "px"; cv.style.height = h + "px";
  const g = cv.getContext("2d"); g.setTransform(d, 0, 0, d, 0, 0); return g;
}

// ------------------------------------------------------------ onglets
function montrer(vue) {
  ui.vue = vue;
  document.querySelectorAll(".onglets button").forEach(b => { const a = b.dataset.vue === vue; b.classList.toggle("actif", a); b.setAttribute("aria-selected", a); });
  ["rythme", "piano", "morceau", "mix"].forEach(v => ($("#v-" + v).hidden = v !== vue));
  $("#barrePattern").hidden = !(vue === "rythme" || vue === "piano");
  rendreVue(); sauverBientot();
}
function rendreVue() {
  if (ui.vue === "rythme") rendreRack();
  else if (ui.vue === "piano") rendrePR();
  else if (ui.vue === "morceau") rendreMorceau();
  else rendreMix();
}

// ------------------------------------------------------------ barre du pattern
function rendreBarrePattern() {
  const s = $("#selPattern"); s.innerHTML = "";
  P.patterns.forEach(p => { const o = el("option", null, p.nom); o.value = p.id; s.append(o); });
  s.value = pat().id;
  $("#selMesures").value = String(pat().mesures);
  $("#patCouleur").value = pat().couleur;
}
$("#selPattern").onchange = e => { P.pat = e.target.value; changer(); };
$("#btPatNouveau").onclick = () => { memo(); const p = nouveauPattern(P); P.patterns.push(p); P.pat = p.id; changer(); toast("Nouveau pattern : " + p.nom); };
$("#btPatCloner").onclick = () => {
  memo(); const o = pat(), p = JSON.parse(JSON.stringify(o)); p.id = uid(); p.nom = o.nom + " (copie)";
  P.patterns.splice(P.patterns.indexOf(o) + 1, 0, p); P.pat = p.id; changer();
};
$("#btPatRenommer").onclick = () => { const n = prompt("Nom du pattern :", pat().nom); if (n && n.trim()) { memo(); pat().nom = n.trim().slice(0, 30); changer(); } };
$("#btPatSuppr").onclick = () => {
  if (P.patterns.length < 2) return toast("Il faut garder au moins un pattern.");
  const p = pat(); if (!confirm(`Supprimer le pattern « ${p.nom} » (et ses blocs dans le morceau) ?`)) return;
  memo(); P.patterns = P.patterns.filter(x => x !== p); P.clips = P.clips.filter(c => c.pat !== p.id); P.pat = P.patterns[0].id; changer();
};
$("#selMesures").onchange = e => { memo(); pat().mesures = +e.target.value; changer(); };
$("#patCouleur").oninput = e => { pat().couleur = e.target.value; sauverBientot(); if (ui.vue === "morceau") rendreMorceau(); };
$("#patCouleur").onchange = () => changer();

// ------------------------------------------------------------ Rythme : la grille de pas
let casesParCol = [], colJouee = -1;
function rendreRack() {
  const p = pat(), L = longueur(p), rack = $("#rack");
  rack.innerHTML = ""; casesParCol = Array.from({ length: L }, () => []); colJouee = -1;
  P.canaux.forEach(c => {
    const def = SON[c.son], row = el("div", "canal"); row.style.setProperty("--c", c.couleur);
    const tete = el("div", "tete-canal");
    const nom = el("button", "nom", `${def.icone} ${c.nom}`); nom.title = "Réglages de " + c.nom; nom.onclick = () => ouvrirCanal(c);
    const m = el("button", "ms m", "M"); m.title = "Couper ce son"; m.classList.toggle("actif", c.mute); m.onclick = () => { memo(); c.mute = !c.mute; changer(); };
    const s = el("button", "ms s", "S"); s.title = "Écouter ce son seul"; s.classList.toggle("actif", c.solo); s.onclick = () => { memo(); c.solo = !c.solo; changer(); };
    const vol = curseur(0, 1.25, 0.01, c.vol, v => { c.vol = v; lecteur.appliquer(); }); vol.title = "Volume";
    tete.append(nom, m, s, vol); row.append(tete);
    const notes = p.notes[c.id] || [];
    const simple = notes.every(n => n.m === c.note && Number.isInteger(n.t) && n.d <= 1);
    if (simple) {
      const pas = el("div", "pas");
      for (let b = 0; b < L; b += 4) {
        const g = el("div", "temps");
        for (let i = b; i < b + 4; i++) {
          const n = notes.find(x => x.t === i), bt = el("button", "case");
          bt.setAttribute("aria-label", `${c.nom}, case ${i + 1}`);
          if (n) { bt.classList.add("on"); if (n.v >= 115) bt.classList.add("fort"); else if (n.v < 75) bt.classList.add("doux"); }
          bt.onclick = () => basculerPas(c, i);
          bt.oncontextmenu = e => { e.preventDefault(); forcePas(c, i); };
          g.append(bt); casesParCol[i].push(bt);
        }
        pas.append(g);
      }
      row.append(pas);
    } else {
      const groupes = L / 4, w = groupes * 119 + (groupes - 1) * 3;
      const cv = el("canvas", "apercu"); cv.title = "Ce son a des notes : clique pour ouvrir le piano roll";
      row.append(cv);
      const g = taille(cv, w, 32), lo = Math.min(...notes.map(n => n.m)), hi = Math.max(...notes.map(n => n.m)), et = Math.max(1, hi - lo);
      g.fillStyle = c.couleur;
      notes.forEach(n => { const y = 26 - (n.m - lo) / et * 20; g.fillRect(n.t / L * w, y, Math.max(2, n.d / L * w - 1), 4); });
      cv.onclick = () => { ui.canalPR = c.id; montrer("piano"); };
    }
    const pr = el("button", "bt-pr", "🎹"); pr.title = "Choisir les notes (piano roll)"; pr.onclick = () => { ui.canalPR = c.id; montrer("piano"); };
    row.append(pr);
    rack.append(row);
  });
}
function basculerPas(c, i) {
  memo();
  const arr = notesDe(pat(), c.id), k = arr.findIndex(n => n.t === i && n.m === c.note);
  if (k >= 0) arr.splice(k, 1);
  else { arr.push({ t: i, d: 1, m: c.note, v: 100 }); lecteur.previsualiser(c, c.note, 100); }
  changer();
}
function forcePas(c, i) {
  const n = (pat().notes[c.id] || []).find(x => x.t === i && x.m === c.note);
  if (!n) return;
  memo(); n.v = n.v >= 115 ? 60 : n.v < 75 ? 100 : 127;
  lecteur.previsualiser(c, n.m, n.v); changer();
  toast(n.v >= 115 ? "Coup fort" : n.v < 75 ? "Coup doux" : "Coup normal", 900);
}
// petit curseur : memo() au début du geste, sauvegarde à la fin
function curseur(min, max, pas, val, surChange) {
  const r = el("input"); r.type = "range"; r.min = min; r.max = max; r.step = pas; r.value = val;
  r.addEventListener("pointerdown", memo); r.addEventListener("keydown", e => { if (e.key.startsWith("Arrow")) memo(); });
  r.oninput = () => surChange(+r.value);
  r.onchange = () => { sauverBientot(); lecteur.invalider(); };
  return r;
}
$("#btAjoutCanal").onclick = () => choisirSon("Ajouter un son", id => { memo(); const c = nouveauCanal(id); P.canaux.push(c); changer(); toast(c.nom + " ajouté"); });

// ------------------------------------------------------------ choix d'un son
let choixSon = null, familleSon = -1;
const canalApercu = { id: "__apercu", son: "piano", vol: 0.8, pan: 0, rev: 0.15, echo: 0, coupe: 1, mute: false, solo: false };
function ecouterSon(id) {
  const d = SON[id]; canalApercu.son = id; canalApercu.rev = d.type === "mel" ? 0.2 : 0.06;
  if (d.type === "batt") lecteur.previsualiser(canalApercu, d.note, 110, 0.3);
  else if (d.f === 10) lecteur.previsualiser(canalApercu, d.note, 110, 1.4);
  else [0, 4, 7].forEach((iv, k) => setTimeout(() => lecteur.previsualiser(canalApercu, d.note + iv, 100, 0.45), k * 170));
}
function remplirSons() {
  const L = $("#listeSons"), q = $("#chercheSon").value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  L.innerHTML = "";
  const chips = $("#famillesSon"); chips.innerHTML = "";
  [["Tout", -1], ...FAMILLES.map((f, i) => [f, i])].forEach(([nom, i]) => {
    const b = el("button", "chip", nom); b.type = "button"; b.classList.toggle("actif", familleSon === i);
    b.onclick = () => { familleSon = i; remplirSons(); }; chips.append(b);
  });
  FAMILLES.forEach((fam, fi) => {
    if (familleSon >= 0 && familleSon !== fi) return;
    const liste = SONS.filter(x => x.f === fi && (!q || (x.nom + " " + fam).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").includes(q)));
    if (!liste.length) return;
    L.append(el("h3", null, fam));
    const g = el("div", "grille-sons");
    liste.forEach(x => {
      const carte = el("div", "carte-son"); carte.style.setProperty("--c", x.couleur);
      const b = el("button", "choisir", `${x.icone} ${x.nom}`); b.type = "button";
      b.onclick = () => { $("#dlgSon").close(); const f2 = choixSon; choixSon = null; f2 && f2(x.id); };
      const e = el("button", "ecoute", "▶"); e.type = "button"; e.title = "Écouter " + x.nom; e.setAttribute("aria-label", "Écouter " + x.nom);
      e.onclick = () => ecouterSon(x.id);
      carte.append(b, e); g.append(carte);
    });
    L.append(g);
  });
  if (!L.children.length) L.append(el("p", "astuce", "Aucun son ne correspond."));
}
function choisirSon(titre, cb) {
  choixSon = cb; $("#dlgSonTitre").textContent = titre; $("#chercheSon").value = "";
  remplirSons();
  $("#dlgSon").showModal();
  $("#chercheSon").focus();
}
$("#chercheSon").oninput = () => remplirSons();

// ------------------------------------------------------------ réglages d'un canal
let canalOuvert = null;
(function () {
  const s = $("#cNote");
  for (let m = 96; m >= 24; m--) { const o = el("option", null, nomNote(m) + (m === 60 ? " (do du milieu)" : "")); o.value = m; s.append(o); }
})();
function ouvrirCanal(c) {
  canalOuvert = c;
  $("#cNom").value = c.nom; $("#cCouleur").value = c.couleur; $("#cNote").value = c.note;
  $("#cSon").textContent = `${SON[c.son].icone} ${SON[c.son].nom}`; $("#cSon").dataset.son = c.son;
  $("#dlgCanal").showModal();
}
$("#cSon").onclick = () => {
  const d = $("#dlgCanal"); d.close("garder");
  choisirSon("Changer le son", id => { $("#cSon").dataset.son = id; $("#cSon").textContent = `${SON[id].icone} ${SON[id].nom}`; d.showModal(); });
  $("#dlgSon").addEventListener("close", function rouvrir() { if (!d.open) d.showModal(); $("#dlgSon").removeEventListener("close", rouvrir); });
};
$("#dlgCanal").addEventListener("close", () => {
  const c = canalOuvert; if (!c || $("#dlgCanal").returnValue !== "ok") return;
  const nom = $("#cNom").value.trim().slice(0, 30) || c.nom, son = $("#cSon").dataset.son, coul = $("#cCouleur").value, note = +$("#cNote").value;
  if (nom === c.nom && son === c.son && coul === c.couleur && note === c.note) return;
  memo();
  if (son !== c.son) { const avant = SON[c.son]; if (c.nom === avant.nom && nom === c.nom) c.nom = SON[son].nom; else c.nom = nom; if (coul === c.couleur && c.couleur === avant.couleur) c.couleur = SON[son].couleur; else c.couleur = coul; c.son = son; }
  else { c.nom = nom; c.couleur = coul; }
  // la note des cases change : les cases déjà posées suivent
  if (note !== c.note) { P.patterns.forEach(p => (p.notes[c.id] || []).forEach(n => { if (n.m === c.note) n.m = note; })); c.note = note; }
  canalOuvert = null; changer();
});
$("#cSuppr").onclick = () => {
  const c = canalOuvert; if (!c || !confirm(`Supprimer « ${c.nom} » et toutes ses notes ?`)) return;
  memo(); P.canaux = P.canaux.filter(x => x !== c); P.patterns.forEach(p => delete p.notes[c.id]);
  canalOuvert = null; $("#dlgCanal").close("supprime"); changer();
};
$("#cDupliquer").onclick = () => {
  const c = canalOuvert; if (!c) return;
  memo(); const d = JSON.parse(JSON.stringify(c)); d.id = uid(); d.nom = c.nom + " 2";
  P.canaux.splice(P.canaux.indexOf(c) + 1, 0, d);
  P.patterns.forEach(p => { if (p.notes[c.id]) p.notes[d.id] = JSON.parse(JSON.stringify(p.notes[c.id])); });
  canalOuvert = null; $("#dlgCanal").close("dup"); changer();
};

// ------------------------------------------------------------ Piano roll
const BAS = 24, HAUT = 96, RH = 14, KW = 56;
const GAMMES = { maj: [0, 2, 4, 5, 7, 9, 11], min: [0, 2, 3, 5, 7, 8, 10] };
(function () {
  const s = $("#selGamme"); s.append(Object.assign(el("option", null, "aucune"), { value: "" }));
  for (let r = 0; r < 12; r++) for (const md of ["maj", "min"]) { const o = el("option", null, `${NOMS[r]} ${md === "maj" ? "majeur" : "mineur"}`); o.value = r + ":" + md; s.append(o); }
})();
function dansGamme(m) {
  if (!ui.gamme) return null;
  const [r, md] = ui.gamme.split(":"), d = (((m - +r) % 12) + 12) % 12;
  return { dedans: GAMMES[md].includes(d), tonique: d === 0 };
}
let centrePR = null;
function rendrePR() {
  const sel = $("#selCanalPR"); sel.innerHTML = "";
  P.canaux.forEach(c => { const o = el("option", null, `${SON[c.son].icone} ${c.nom}`); o.value = c.id; sel.append(o); });
  const c = canalPR(); if (!c) return;
  ui.canalPR = c.id; sel.value = c.id;
  $("#selSnap").value = String(ui.snap); $("#selAccord").value = ui.accord; $("#selGamme").value = ui.gamme;
  majOutils();
  dessinerPR();
  if (centrePR !== c.id + pat().id) {
    centrePR = c.id + pat().id;
    const ns = pat().notes[c.id] || [], ms = ns.map(n => n.m).sort((a, b) => a - b);
    // centre sur le milieu des notes ; si elles s'étalent beaucoup, on monte vers la mélodie (en haut)
    let m = ms.length ? ms[Math.floor(ms.length / 2)] : c.note;
    if (ms.length) { const max = ms[ms.length - 1], place = Math.floor($("#prDefil").clientHeight / RH) - 4; if (max - m > place / 2) m = max - Math.floor(place / 2); }
    const d = $("#prDefil"); d.scrollTop = (HAUT - m) * RH - d.clientHeight / 2 + 22; d.scrollLeft = 0;
  }
}
function dessinerPR() {
  const p = pat(), c = canalPR(); if (!c) return;
  const L = longueur(p), z = ui.zoomPR, W = L * z, H = (HAUT - BAS + 1) * RH;
  // la grille
  const g = taille($("#prGrille"), W, H);
  for (let m = HAUT; m >= BAS; m--) {
    const y = (HAUT - m) * RH, gm = dansGamme(m);
    g.fillStyle = gm ? (gm.tonique ? "#2a2060" : gm.dedans ? "#1d1845" : (estNoire(m) ? "#0b0a17" : "#100e20")) : (estNoire(m) ? "#0e0c1d" : "#15132b");
    g.fillRect(0, y, W, RH);
    g.fillStyle = m % 12 === 0 ? "#3a3270" : "#1b1835"; g.fillRect(0, y + RH - 1, W, 1);
  }
  for (let s = 0; s <= L; s++) {
    g.fillStyle = s % 16 === 0 ? "#5b4fb0" : s % 4 === 0 ? "#2f2960" : "#1c1938";
    g.fillRect(Math.round(s * z), 0, s % 16 === 0 ? 2 : 1, H);
  }
  // les notes des autres sons (en fantôme)
  g.fillStyle = "rgba(255,255,255,.09)";
  for (const id in p.notes) if (id !== c.id && SON[P.canaux.find(x => x.id === id)?.son]?.type === "mel")
    for (const n of p.notes[id]) if (n.t < L) g.fillRect(n.t * z + 1, (HAUT - n.m) * RH + 2, Math.max(2, n.d * z - 2), RH - 4);
  // les notes du son édité
  g.font = "600 10px system-ui, sans-serif"; g.textBaseline = "middle";
  for (const n of notesDe(p, c.id)) {
    if (n.t >= L || n.m < BAS || n.m > HAUT) continue;
    const x = n.t * z, y = (HAUT - n.m) * RH, w = Math.max(4, Math.min(n.d, L - n.t) * z - 1);
    g.globalAlpha = 0.5 + 0.5 * n.v / 127; g.fillStyle = c.couleur; arrondi(g, x + 0.5, y + 1, w, RH - 2, 3); g.fill();
    g.globalAlpha = 1; g.strokeStyle = "rgba(255,255,255,.55)"; g.lineWidth = 1; g.stroke();
    g.fillStyle = "rgba(255,255,255,.35)"; g.fillRect(x + w - 3, y + 3, 1.5, RH - 6);
    if (w > 34) { g.fillStyle = "#0b0716"; g.fillText(nomNote(n.m), x + 4, y + RH / 2); }
  }
  // le clavier
  const k = taille($("#prTouches"), KW, H);
  k.font = "9px system-ui, sans-serif"; k.textBaseline = "middle";
  for (let m = HAUT; m >= BAS; m--) {
    const y = (HAUT - m) * RH, n = estNoire(m);
    k.fillStyle = n ? "#1a1730" : "#e9e6f7"; k.fillRect(0, y, KW, RH);
    k.fillStyle = n ? "#000" : "#b9b3d9"; k.fillRect(0, y + RH - 1, KW, 1);
    if (m % 12 === 0) { k.fillStyle = "#3b2f80"; k.fillText(nomNote(m), KW - 30, y + RH / 2); }
  }
  // la règle
  const r = taille($("#prRegle"), W, 22);
  r.fillStyle = "#181530"; r.fillRect(0, 0, W, 22); r.font = "600 11px system-ui, sans-serif"; r.textBaseline = "middle";
  for (let s = 0; s < L; s += 4) {
    r.fillStyle = s % 16 === 0 ? "#c4b5fd" : "#5b5490"; r.fillRect(s * z, s % 16 === 0 ? 4 : 12, 1, 22);
    if (s % 16 === 0) r.fillText(String(s / 16 + 1), s * z + 4, 11); else if (z >= 14) { r.fillStyle = "#6f68a3"; r.fillText(`${Math.floor(s / 16) + 1}.${(s % 16) / 4 + 1}`, s * z + 3, 13); }
  }
  // la force (vélocité)
  const v = taille($("#prVel"), W, 74);
  v.fillStyle = "#0c0a19"; v.fillRect(0, 0, W, 74);
  for (let s = 0; s <= L; s += 4) { v.fillStyle = s % 16 === 0 ? "#3b3375" : "#1e1b3a"; v.fillRect(s * z, 0, 1, 74); }
  for (const n of notesDe(p, c.id)) {
    if (n.t >= L) continue;
    const x = n.t * z, h = n.v / 127 * 64;
    v.fillStyle = c.couleur; v.fillRect(x + 1, 72 - h, 3, h); v.beginPath(); v.arc(x + 2.5, 72 - h, 3.5, 0, 7); v.fill();
  }
  $("#prTete").style.height = H + "px";
  syncVel();
}
function arrondi(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function syncVel() { $("#prVel").style.transform = `translateX(${-$("#prDefil").scrollLeft}px)`; }
$("#prDefil").addEventListener("scroll", syncVel, { passive: true });

function trouverNote(arr, s, m) {
  for (let i = arr.length - 1; i >= 0; i--) { const n = arr[i]; if (n.m === m && s >= n.t && s < n.t + n.d) return n; }
  return null;
}
let geste = null;
const grille = $("#prGrille");
grille.addEventListener("contextmenu", e => e.preventDefault());
function posPR(e) { const r = grille.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top; return { x, s: x / ui.zoomPR, m: clamp(HAUT - Math.floor(y / RH), BAS, HAUT) }; }
grille.addEventListener("pointerdown", e => {
  const c = canalPR(); if (!c) return;
  const p = pat(), L = longueur(p), arr = notesDe(p, c.id), { x, s, m } = posPR(e), sous = trouverNote(arr, s, m);
  memo(); grille.setPointerCapture(e.pointerId);
  if (e.button === 2 || ui.outil === "gomme") { geste = { type: "gomme" }; if (sous) arr.splice(arr.indexOf(sous), 1); dessinerPR(); return; }
  if (sous) {
    lecteur.previsualiser(c, sous.m, sous.v, Math.min(0.6, sous.d * 60 / P.bpm / 4));
    ui.dureeNote = sous.d;
    const finX = (sous.t + sous.d) * ui.zoomPR;
    geste = x > finX - Math.min(8, sous.d * ui.zoomPR / 3) ? { type: "taille", n: sous } : { type: "bouge", n: sous, ds: s - sous.t };
  } else {
    const t = clamp(Math.floor(s / ui.snap) * ui.snap, 0, L - ui.snap);
    const ivs = ui.accord ? ui.accord.split(",").map(Number) : [0];
    const crees = ivs.map(iv => ({ t, d: Math.min(ui.dureeNote, L - t), m: clamp(m + iv, BAS, HAUT), v: 100 }));
    crees.forEach(n => { arr.push(n); lecteur.previsualiser(c, n.m, 100, 0.4); });
    geste = { type: "neuf", notes: crees, t0: t };
  }
  dessinerPR();
});
grille.addEventListener("pointermove", e => {
  const c = canalPR(); if (!c) return;
  const p = pat(), L = longueur(p), arr = notesDe(p, c.id), { x, s, m } = posPR(e), sn = ui.snap;
  if (!geste) {
    const n = trouverNote(arr, s, m);
    grille.style.cursor = ui.outil === "gomme" ? "not-allowed" : !n ? "crosshair" : x > (n.t + n.d) * ui.zoomPR - Math.min(8, n.d * ui.zoomPR / 3) ? "ew-resize" : "move";
    return;
  }
  if (geste.type === "gomme") { const n = trouverNote(arr, s, m); if (n) { arr.splice(arr.indexOf(n), 1); dessinerPR(); } return; }
  if (geste.type === "taille") { const n = geste.n; n.d = clamp(Math.round((s - n.t) / sn) * sn, sn, L - n.t); ui.dureeNote = n.d; }
  else if (geste.type === "bouge") {
    const n = geste.n, t = clamp(Math.round((s - geste.ds) / sn) * sn, 0, L - Math.min(n.d, L));
    if (m !== n.m) lecteur.previsualiser(c, m, n.v, 0.25);
    n.t = t; n.m = m;
  } else if (geste.type === "neuf") {
    const d = clamp(Math.ceil((s - geste.t0) / sn) * sn, sn, L - geste.t0);
    if (s - geste.t0 > sn * 0.6 || d !== geste.notes[0].d) { geste.notes.forEach(n => (n.d = d)); ui.dureeNote = d; }
  }
  dessinerPR();
});
function finGeste() { if (!geste) return; geste = null; changer(); }
grille.addEventListener("pointerup", finGeste);
grille.addEventListener("pointercancel", finGeste);
grille.addEventListener("dblclick", e => {
  const c = canalPR(), arr = notesDe(pat(), c.id), { s, m } = posPR(e), n = trouverNote(arr, s, m);
  if (n) { memo(); arr.splice(arr.indexOf(n), 1); changer(); }
});
$("#prTouches").addEventListener("pointerdown", e => {
  const r = e.currentTarget.getBoundingClientRect(), m = clamp(HAUT - Math.floor((e.clientY - r.top) / RH), BAS, HAUT);
  const c = canalPR(); if (c) lecteur.previsualiser(c, m, 100, 0.5);
});
// la force : on la dessine en glissant
const vel = $("#prVel");
let gesteVel = false;
function majVel(e) {
  const c = canalPR(), r = vel.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  const v = clamp(Math.round((72 - y) / 64 * 127), 1, 127), z = ui.zoomPR;
  let touche = false;
  for (const n of notesDe(pat(), c.id)) if (Math.abs(n.t * z + 2.5 - x) <= Math.max(5, z * 0.45)) { n.v = v; touche = true; }
  if (touche) dessinerPR();
}
vel.addEventListener("pointerdown", e => { memo(); gesteVel = true; vel.setPointerCapture(e.pointerId); majVel(e); });
vel.addEventListener("pointermove", e => { if (gesteVel) majVel(e); });
vel.addEventListener("pointerup", () => { if (gesteVel) { gesteVel = false; changer(); } });

$("#selCanalPR").onchange = e => { ui.canalPR = e.target.value; rendrePR(); sauverBientot(); };
$("#selSnap").onchange = e => { ui.snap = +e.target.value; ui.dureeNote = Math.max(ui.snap, ui.dureeNote); sauverBientot(); };
$("#selAccord").onchange = e => { ui.accord = e.target.value; sauverBientot(); };
$("#selGamme").onchange = e => { ui.gamme = e.target.value; dessinerPR(); sauverBientot(); };
function transposer(d) {
  const c = canalPR(), arr = notesDe(pat(), c.id); if (!arr.length) return;
  memo(); arr.forEach(n => (n.m = clamp(n.m + d, 0, 127))); changer();
}
$("#btTrBas").onclick = () => transposer(-1); $("#btTrHaut").onclick = () => transposer(1);
$("#btOctBas").onclick = () => transposer(-12); $("#btOctHaut").onclick = () => transposer(12);
$("#btQuantif").onclick = () => {
  const arr = notesDe(pat(), canalPR().id); if (!arr.length) return;
  memo(); arr.forEach(n => { n.t = Math.round(n.t / ui.snap) * ui.snap; n.d = Math.max(ui.snap, Math.round(n.d / ui.snap) * ui.snap); }); changer(); toast("Notes alignées sur la grille");
};
$("#btEffacerPR").onclick = () => { const c = canalPR(); if (!(pat().notes[c.id] || []).length || !confirm(`Effacer toutes les notes de « ${c.nom} » dans ce pattern ?`)) return; memo(); pat().notes[c.id] = []; changer(); };
$("#btZoomMoinsPR").onclick = () => { ui.zoomPR = Math.max(8, ui.zoomPR - 4); dessinerPR(); sauverBientot(); };
$("#btZoomPlusPR").onclick = () => { ui.zoomPR = Math.min(64, ui.zoomPR + 4); dessinerPR(); sauverBientot(); };
function majOutils() { document.querySelectorAll("[data-outil]").forEach(b => b.classList.toggle("actif", b.dataset.outil === ui.outil)); }
document.querySelectorAll("[data-outil]").forEach(b => (b.onclick = () => { ui.outil = b.dataset.outil; majOutils(); sauverBientot(); }));

// ------------------------------------------------------------ Morceau : la playlist
const PH = 44;
const totalPas = () => Math.max(32 * 16, finMorceau(P) + 16 * 16);
function rendreMorceau() {
  // les pinceaux (patterns)
  const lp = $("#listePat"); lp.innerHTML = "";
  P.patterns.forEach(p => {
    const b = el("button", "pinceau"); b.type = "button"; b.style.setProperty("--c", p.couleur);
    b.append(el("i"), el("span", null, `${p.nom} · ${p.mesures} m.`));
    b.classList.toggle("actif", p.id === P.pat); b.title = "Clic : choisir · double-clic : ouvrir";
    b.onclick = () => { P.pat = p.id; rendreMorceau(); rendreBarrePattern(); sauverBientot(); };
    b.ondblclick = () => { P.pat = p.id; rendreBarrePattern(); montrer("rythme"); };
    lp.append(b);
  });
  // les têtes de pistes
  const tp = $("#mPistes"); tp.innerHTML = "";
  P.pistes.forEach((pi, i) => {
    const d = el("div", "m-piste"); d.style.height = PH + "px";
    const n = el("input"); n.value = pi.nom; n.maxLength = 20; n.setAttribute("aria-label", "Nom de la piste " + (i + 1));
    n.onchange = () => { memo(); pi.nom = n.value.trim() || "Piste " + (i + 1); changer(); };
    const m = el("button", null, "M"); m.title = "Couper la piste"; m.classList.toggle("actif", pi.mute);
    m.onclick = () => { memo(); pi.mute = !pi.mute; changer(); };
    d.append(n, m); tp.append(d);
  });
  $("#selSnapM").value = String(ui.snapM); majOutils();
  dessinerMorceau();
  const f = finMorceau(P), sec = f * 60 / P.bpm / 4;
  $("#dureeMorceau").textContent = P.clips.length ? `Durée : ${Math.floor(sec / 60)}:${String(Math.round(sec % 60)).padStart(2, "0")} (${f / 16} mesures)` : "Pose un pattern dans une piste pour commencer le morceau";
}
function dessinerMorceau() {
  const z = ui.zoomM, T = totalPas(), W = T * z, H = P.pistes.length * PH;
  const g = taille($("#mGrille"), W, H);
  for (let i = 0; i < P.pistes.length; i++) { g.fillStyle = i % 2 ? "#100e21" : "#131128"; g.fillRect(0, i * PH, W, PH); g.fillStyle = "#221e42"; g.fillRect(0, i * PH + PH - 1, W, 1); }
  for (let s = 0; s <= T; s += 4) {
    if (s % 16 && z < 3) continue;
    g.fillStyle = s % 64 === 0 ? "#4c4390" : s % 16 === 0 ? "#2f2960" : "#1a1736"; g.fillRect(Math.round(s * z), 0, 1, H);
  }
  g.font = "600 11px system-ui, sans-serif"; g.textBaseline = "top";
  for (const cl of P.clips) {
    const p = patternDe(P, cl.pat); if (!p) continue;
    const x = cl.debut * z, y = cl.piste * PH + 3, w = cl.duree * z, h = PH - 6, L = longueur(p), mute = P.pistes[cl.piste]?.mute;
    g.globalAlpha = mute ? 0.35 : 1;
    g.fillStyle = p.couleur + "40"; arrondi(g, x + 0.5, y, w - 1, h, 5); g.fill();
    g.strokeStyle = p.couleur; g.lineWidth = 1.2; g.stroke();
    g.fillStyle = p.couleur + "d0"; g.fillRect(x + 1, y + 1, w - 2, 13);
    // les notes en miniature
    const toutes = []; for (const id in p.notes) for (const n of p.notes[id]) if (n.t < L) toutes.push(n);
    if (toutes.length) {
      const lo = Math.min(...toutes.map(n => n.m)), hi = Math.max(...toutes.map(n => n.m)), et = Math.max(1, hi - lo);
      g.fillStyle = "rgba(255,255,255,.75)";
      for (let r = 0; r * L < cl.duree; r++) for (const n of toutes) {
        const s = r * L + n.t; if (s >= cl.duree) continue;
        g.fillRect(x + s * z, y + h - 4 - (n.m - lo) / et * (h - 20), Math.max(1, Math.min(n.d, cl.duree - s) * z - 0.5), 2);
      }
    }
    g.fillStyle = "rgba(255,255,255,.4)";
    for (let r = 1; r * L < cl.duree; r++) g.fillRect(x + r * L * z, y + 14, 1, h - 14);
    g.save(); g.beginPath(); g.rect(x, y, w - 4, h); g.clip();
    g.fillStyle = "#0b0716"; g.fillText(p.nom, x + 5, y + 2); g.restore();
    g.globalAlpha = 1;
  }
  // la règle
  const r = taille($("#mRegle"), W, 24);
  r.fillStyle = "#181530"; r.fillRect(0, 0, W, 24); r.font = "600 11px system-ui, sans-serif"; r.textBaseline = "middle";
  const tous = z >= 2.5 ? 1 : z >= 1.5 ? 2 : 4;
  for (let s = 0; s < T; s += 16) {
    const b = s / 16;
    r.fillStyle = "#5b5490"; r.fillRect(s * z, 14, 1, 10);
    if (b % tous === 0) { r.fillStyle = "#c4b5fd"; r.fillText(String(b + 1), s * z + 3, 9); }
  }
  // le point de départ
  r.fillStyle = "#22d3ee"; r.beginPath(); r.moveTo(ui.depart * z, 24); r.lineTo(ui.depart * z - 6, 14); r.lineTo(ui.depart * z + 6, 14); r.closePath(); r.fill();
  $("#mTete").style.height = H + "px";
}
const mg = $("#mGrille");
mg.addEventListener("contextmenu", e => e.preventDefault());
function posM(e) { const r = mg.getBoundingClientRect(); const x = e.clientX - r.left, y = e.clientY - r.top; return { x, s: x / ui.zoomM, piste: Math.floor(y / PH) }; }
function clipSous(s, piste) { for (let i = P.clips.length - 1; i >= 0; i--) { const c = P.clips[i]; if (c.piste === piste && s >= c.debut && s < c.debut + c.duree) return c; } return null; }
let gesteM = null;
mg.addEventListener("pointerdown", e => {
  const { x, s, piste } = posM(e); if (piste < 0 || piste >= P.pistes.length) return;
  const cl = clipSous(s, piste), sn = ui.snapM;
  memo(); mg.setPointerCapture(e.pointerId);
  if (e.button === 2 || ui.outil === "gomme") { gesteM = { type: "gomme" }; if (cl) P.clips.splice(P.clips.indexOf(cl), 1); dessinerMorceau(); return; }
  if (cl) {
    if (P.pat !== cl.pat) { P.pat = cl.pat; rendreBarrePattern(); document.querySelectorAll(".pinceau").forEach((b, i) => b.classList.toggle("actif", P.patterns[i]?.id === P.pat)); }
    gesteM = x > (cl.debut + cl.duree) * ui.zoomM - 8 ? { type: "taille", cl } : { type: "bouge", cl, ds: s - cl.debut };
  } else {
    const p = pat(), d = Math.max(0, Math.floor(s / sn) * sn);
    const c = { id: uid(), pat: p.id, piste, debut: d, duree: longueur(p) };
    P.clips.push(c); gesteM = { type: "bouge", cl: c, ds: s - d };
  }
  dessinerMorceau();
});
mg.addEventListener("pointermove", e => {
  const { x, s, piste } = posM(e), sn = ui.snapM;
  if (!gesteM) {
    const cl = clipSous(s, piste);
    mg.style.cursor = ui.outil === "gomme" ? "not-allowed" : !cl ? "copy" : x > (cl.debut + cl.duree) * ui.zoomM - 8 ? "ew-resize" : "move";
    return;
  }
  if (gesteM.type === "gomme") { const cl = clipSous(s, piste); if (cl) { P.clips.splice(P.clips.indexOf(cl), 1); dessinerMorceau(); } return; }
  const cl = gesteM.cl;
  if (gesteM.type === "taille") cl.duree = Math.max(sn, Math.round((s - cl.debut) / sn) * sn);
  else { cl.debut = Math.max(0, Math.round((s - gesteM.ds) / sn) * sn); cl.piste = clamp(piste, 0, P.pistes.length - 1); }
  dessinerMorceau();
});
function finGesteM() { if (!gesteM) return; gesteM = null; changer(); }
mg.addEventListener("pointerup", finGesteM);
mg.addEventListener("pointercancel", finGesteM);
mg.addEventListener("dblclick", e => { const { s, piste } = posM(e), cl = clipSous(s, piste); if (cl) { P.pat = cl.pat; rendreBarrePattern(); montrer("rythme"); } });
$("#mRegle").addEventListener("pointerdown", e => {
  const r = e.currentTarget.getBoundingClientRect(), s = (e.clientX - r.left) / ui.zoomM;
  ui.depart = Math.max(0, Math.floor(s / 16) * 16);
  dessinerMorceau(); sauverBientot();
  if (lecteur.enLecture() && lecteur.mode() === "morceau") lecteur.lire("morceau", P.pat, ui.depart);
});
$("#selSnapM").onchange = e => { ui.snapM = +e.target.value; sauverBientot(); };
$("#btZoomMoinsM").onclick = () => { ui.zoomM = Math.max(1, ui.zoomM - 1); dessinerMorceau(); sauverBientot(); };
$("#btZoomPlusM").onclick = () => { ui.zoomM = Math.min(12, ui.zoomM + 1); dessinerMorceau(); sauverBientot(); };
$("#btAjoutPiste").onclick = () => { memo(); P.pistes.push({ nom: "Piste " + (P.pistes.length + 1), mute: false }); changer(); };

// ------------------------------------------------------------ Mixage
let vumetres = [];
function rendreMix() {
  const mix = $("#mix"); mix.innerHTML = ""; vumetres = [];
  const reglage = (nom, min, max, pas, val, f) => { const l = el("label", "bouton-reg"); l.append(el("span", null, nom), curseur(min, max, pas, val, f)); return l; };
  P.canaux.forEach(c => {
    const t = el("div", "tranche"); t.style.setProperty("--c", c.couleur);
    const nom = el("div", "nom", c.nom); nom.title = c.nom;
    const sonB = el("button", "son", `${SON[c.son].icone} ${SON[c.son].nom}`); sonB.title = "Changer le son";
    sonB.onclick = () => choisirSon("Changer le son de " + c.nom, id => { memo(); if (c.nom === SON[c.son].nom) c.nom = SON[id].nom; c.son = id; changer(); });
    const fad = el("div", "fader"), vol = curseur(0, 1.25, 0.01, c.vol, v => { c.vol = v; lecteur.appliquer(); });
    vol.setAttribute("aria-label", "Volume " + c.nom);
    const vu = el("canvas"); vu.width = 10; vu.height = 150; fad.append(vol, vu); vumetres.push({ id: c.id, cv: vu, crete: 0 });
    const msr = el("div", "msr");
    const m = el("button", "m", "M"); m.classList.toggle("actif", c.mute); m.title = "Couper"; m.onclick = () => { memo(); c.mute = !c.mute; changer(); };
    const s = el("button", "s", "S"); s.classList.toggle("actif", c.solo); s.title = "Solo"; s.onclick = () => { memo(); c.solo = !c.solo; changer(); };
    msr.append(m, s);
    t.append(nom, sonB, fad,
      reglage("Gauche ↔ droite", -1, 1, 0.01, c.pan, v => { c.pan = v; lecteur.appliquer(); }),
      reglage("Réverb", 0, 1, 0.01, c.rev, v => { c.rev = v; lecteur.appliquer(); }),
      reglage("Écho", 0, 1, 0.01, c.echo, v => { c.echo = v; lecteur.appliquer(); }),
      reglage("Filtre (aigus)", 0, 1, 0.01, c.coupe, v => { c.coupe = v; lecteur.appliquer(); }),
      msr);
    mix.append(t);
  });
  const t = el("div", "tranche maitre"); t.style.setProperty("--c", "#fff");
  const fad = el("div", "fader"), vol = curseur(0, 1.2, 0.01, P.volume, v => { P.volume = v; lecteur.appliquer(); });
  vol.setAttribute("aria-label", "Volume général");
  const vu = el("canvas"); vu.width = 10; vu.height = 150; fad.append(vol, vu); vumetres.push({ id: null, cv: vu, crete: 0 });
  t.append(el("div", "nom", "Master"), el("div", "son", "tout le son"), fad);
  mix.append(t);
}

// ------------------------------------------------------------ transport
function majLire() { const b = $("#btLire"), j = lecteur.enLecture(); b.textContent = j ? "■" : "▶"; b.classList.toggle("joue", j); b.setAttribute("aria-label", j ? "Arrêt" : "Lecture"); }
function lire() {
  if (lecteur.enLecture()) { lecteur.arreter(); majLire(); return; }
  if (ui.mode === "morceau" && !P.clips.length) { toast("Le morceau est vide : pose des patterns dans l'onglet 🧩 Morceau. Je joue le pattern."); ui.mode = "pattern"; majMode(); }
  lecteur.lire(ui.mode, P.pat, ui.mode === "morceau" ? Math.min(ui.depart, finMorceau(P) - 1) : 0);
  majLire();
}
function majMode() { document.querySelectorAll("[data-mode]").forEach(b => b.classList.toggle("actif", b.dataset.mode === ui.mode)); }
$("#btLire").onclick = lire;
document.querySelectorAll("[data-mode]").forEach(b => (b.onclick = () => {
  ui.mode = b.dataset.mode; majMode(); sauverBientot();
  if (lecteur.enLecture()) { lecteur.arreter(); lire(); }
}));
$("#bpm").onchange = e => { const v = clamp(Math.round(+e.target.value || 120), 40, 300), a = P.bpm; e.target.value = v; if (v === a) return; memo(); P.bpm = v; lecteur.majTempo(a); changer(); };
$("#swing").addEventListener("pointerdown", memo);
$("#swing").oninput = e => { P.swing = +e.target.value; sauverBientot(); };
$("#titre").onchange = e => { memo(); P.titre = e.target.value.trim() || "Mon morceau"; sauverBientot(); };

// position : affichage, tête de lecture, case jouée, vumètres
function posDansPattern(pos) {
  if (pos == null) return null;
  const L = longueur(pat());
  if (lecteur.mode() === "pattern") return pos % L;
  for (const c of P.clips) if (c.pat === P.pat && pos >= c.debut && pos < c.debut + c.duree && !P.pistes[c.piste]?.mute) return (pos - c.debut) % L;
  return null;
}
// en lecture du morceau, le piano roll suit le pattern qui joue pour le canal affiché
function suivrePR(pos) {
  if (pos == null || lecteur.mode() !== "morceau") return;
  const c = canalPR(); if (!c) return;
  const clip = P.clips.find(k => pos >= k.debut && pos < k.debut + k.duree && !P.pistes[k.piste]?.mute && (patternDe(P, k.pat)?.notes[c.id] || []).length);
  if (clip && clip.pat !== P.pat) { P.pat = clip.pat; rendreBarrePattern(); rendrePR(); }
}
let creteMaitre = 0;
function boucle() {
  requestAnimationFrame(boucle);
  const pos = lecteur.position(), dp = posDansPattern(pos);
  $("#pos").textContent = pos == null ? "1.1" : `${Math.floor(pos / 16) + 1}.${Math.floor((pos % 16) / 4) + 1}`;
  if (ui.vue === "rythme") {
    const col = dp == null ? -1 : Math.floor(dp);
    if (col !== colJouee) {
      (casesParCol[colJouee] || []).forEach(b => b.classList.remove("joue"));
      (casesParCol[col] || []).forEach(b => b.classList.add("joue"));
      colJouee = col;
    }
  } else if (ui.vue === "piano") {
    suivrePR(pos);
    const dp2 = posDansPattern(pos);
    const t = $("#prTete"); t.hidden = dp2 == null; if (dp2 != null) {
      t.style.transform = `translateX(${dp2 * ui.zoomPR}px)`;
      // la vue défile pour garder la tête de lecture à l'écran
      const d = $("#prDefil"), x = dp2 * ui.zoomPR, w = d.clientWidth - 56;
      if (x < d.scrollLeft || x > d.scrollLeft + w - 40) { d.scrollLeft = Math.max(0, x - 40); syncVel(); }
    }
  } else if (ui.vue === "morceau") {
    const t = $("#mTete"), ok = pos != null && lecteur.mode() === "morceau"; t.hidden = !ok; if (ok) t.style.transform = `translateX(${pos * ui.zoomM}px)`;
  } else if (ui.vue === "mix") {
    for (const v of vumetres) {
      v.crete = Math.max(lecteur.niveau(v.id), v.crete * 0.9);
      const g = v.cv.getContext("2d"), h = Math.min(1, v.crete) * 150;
      g.clearRect(0, 0, 10, 150); const gr = g.createLinearGradient(0, 150, 0, 0);
      gr.addColorStop(0, "#22c55e"); gr.addColorStop(0.7, "#facc15"); gr.addColorStop(1, "#ef4444");
      g.fillStyle = gr; g.fillRect(0, 150 - h, 10, h);
    }
  }
  creteMaitre = Math.max(lecteur.niveau(null), creteMaitre * 0.9);
  const g = $("#vuMaitre").getContext("2d"), w = Math.min(1, creteMaitre) * 90;
  g.fillStyle = "#000"; g.fillRect(0, 0, 90, 16);
  g.fillStyle = creteMaitre > 0.98 ? "#ef4444" : creteMaitre > 0.7 ? "#facc15" : "#22c55e"; g.fillRect(0, 3, w, 10);
  if (!lecteur.enLecture() && $("#btLire").classList.contains("joue")) majLire();
}

// ------------------------------------------------------------ fichiers
$("#btNouveau").onclick = () => { if (!confirm("Commencer un nouveau projet ? (Ctrl+Z pour revenir en arrière)")) return; memo(); lecteur.arreter(); majLire(); P = nouveauProjet(); ui.depart = 0; apresChargement(); montrer("rythme"); };
$("#btDemo").onclick = montrerAccueil;
$("#btSauver").onclick = () => { telecharger(new Blob([ecrireTrame(P)], { type: "text/plain" }), nomFichier() + ".trame"); toast("Projet enregistré (" + nomFichier() + ".trame)"); };
$("#btOuvrir").onclick = () => $("#fichier").click();
$("#fichier").onchange = async e => {
  const f = e.target.files[0]; e.target.value = ""; if (!f) return;
  ouvrirTexte(await f.text(), f.name);
};
// ouvre un fichier .trame (texte) ou un ancien projet (JSON) : tout est rangé, et la lecture démarre
function ouvrirTexte(txt, nom, jouer = true) {
  let n;
  try { n = estTrame(txt) ? lireTrame(txt) : normaliser(JSON.parse(txt)); }
  catch (err) { toast(`Impossible d'ouvrir ${nom || "ce fichier"} : ${err.message}`, 6000); return false; }
  memo(); lecteur.arreter(); majLire(); P = n; ui.depart = 0; centrePR = null;
  fermerAccueil(); apresChargement();
  if (jouer) ecouterDebut(); else montrer(P.clips.length ? "morceau" : "rythme");
  toast("« " + P.titre + " » ouvert" + (jouer ? " : ça joue !" : ""));
  return true;
}
function ecouterDebut() {
  ui.mode = P.clips.length ? "morceau" : "pattern"; majMode(); ui.depart = 0;
  if (P.vue === "piano") { const c = P.canaux.find(x => SON[x.son].type === "mel"); if (c) ui.canalPR = c.id; centrePR = null; montrer("piano"); }
  else montrer(P.clips.length ? "morceau" : "rythme");
  lecteur.lire(ui.mode, P.pat, 0); majLire();
  setTimeout(() => { if (lecteur.etat() !== "running") { lecteur.arreter(); majLire(); $("#ecouter").hidden = false; } }, 500);
}
$("#btEcouter").onclick = () => { $("#ecouter").hidden = true; lecteur.contexte(); ecouterDebut(); };
async function chargerMorceau(cle) {
  try {
    const r = await fetch("morceaux/" + encodeURIComponent(cle) + ".trame", { cache: "no-cache" });
    if (!r.ok) throw new Error("introuvable");
    return ouvrirTexte(await r.text(), cle + ".trame");
  } catch (err) { toast("Morceau « " + cle + " » introuvable", 4000); return false; }
}
// glisser-déposer un fichier sur la page
addEventListener("dragover", e => { if ([...(e.dataTransfer?.types || [])].includes("Files")) { e.preventDefault(); document.body.classList.add("depot"); } });
addEventListener("dragleave", e => { if (!e.relatedTarget) document.body.classList.remove("depot"); });
addEventListener("drop", async e => {
  document.body.classList.remove("depot");
  const f = e.dataTransfer?.files?.[0]; if (!f) return;
  e.preventDefault(); ouvrirTexte(await f.text(), f.name);
});
// ouvert depuis l'explorateur de fichiers (appli installée)
if ("launchQueue" in window) launchQueue.setConsumer(async params => {
  const h = params.files && params.files[0]; if (!h) return;
  const f = await h.getFile(); ouvrirTexte(await f.text(), f.name);
});

// ------------------------------------------------------------ accueil
const DEMOS = [
  { cle: "forge-d-acier", titre: "Forge d'acier", genre: "Métal · 176 BPM", texte: "Riff galopant, double pédale, breakdown, solo et chœurs.", icone: "🤘", fond: "linear-gradient(135deg,#7f1d1d,#1c1917 70%)" },
  { cle: "ceux-qui-ne-meurent-pas", titre: "Ceux qui ne meurent pas", genre: "Combat de boss · rétro · 128 BPM", texte: "Basse 8-bit qui galope, cuivres, timbales et chœur : l'ennemi refuse de mourir.", icone: "💀", fond: "linear-gradient(135deg,#450a0a,#0a0a0a 55%,#3b0764)" },
  { cle: "heure-la-plus-noire", titre: "L'heure la plus noire", genre: "Sombre · rétro · 70 BPM", texte: "Une horloge, un cœur qui bat, une mélodie 8-bit… puis tout monte jusqu'au sommet.", icone: "🕯️", fond: "linear-gradient(135deg,#1e1b4b,#0a0a0a 60%,#450a0a)" },
  { cle: "rives-de-tuonela", titre: "Rives de Tuonela", genre: "Folk nordique sombre · 84 BPM", texte: "Au bord du royaume des morts : harpe façon kantele, tambours, flûte, chœur et violoncelle.", icone: "🎲", fond: "linear-gradient(135deg,#134e4a,#1c1917 60%,#451a03)" },
  { cle: "nuit-sans-soleil", titre: "Nuit sans soleil", genre: "Rétro 8-bit · nuit polaire · 96 BPM", texte: "Ambiance de jeu rétro où le soleil a disparu : arpèges 8-bit, nappes glacées, boîte à musique.", icone: "🌌", fond: "linear-gradient(135deg,#164e63,#0f172a 55%,#3b0764)" },
  { cle: "pluie-d-automne", titre: "Pluie d'automne", genre: "Piano seul · 72 BPM", texte: "Tout au piano roll : arpèges, mélodie, et l'écran suit la musique.", icone: "🎹", fond: "linear-gradient(135deg,#0c4a6e,#1e1b4b 75%)" },
  { cle: "neon", titre: "Néon", genre: "Trap / électro · 140 BPM", texte: "808, charleys en rafale, pluck et supersaw.", icone: "🌃", fond: "linear-gradient(135deg,#4c1d95,#0e7490 90%)" },
];
function montrerAccueil() {
  const g = $("#accDemos"); g.innerHTML = "";
  DEMOS.forEach(d => {
    const b = el("button", "carte-demo"); b.type = "button"; b.style.background = d.fond;
    b.innerHTML = `<span class="cd-ic" aria-hidden="true">${d.icone}</span><b>${d.titre}</b><small>${d.genre}</small><span class="cd-txt">${d.texte}</span><span class="cd-go">▶ Écouter</span>`;
    b.onclick = () => d.cle === "neon" ? chargerDemoNeon() : chargerMorceau(d.cle);
    g.append(b);
  });
  $("#accueil").hidden = false;
}
function fermerAccueil() { $("#accueil").hidden = true; }
function chargerDemoNeon() { memo(); lecteur.arreter(); P = demo(); ui.depart = 0; centrePR = null; fermerAccueil(); apresChargement(); ecouterDebut(); toast("« Néon » : ça joue !"); }
$("#accNouveau").onclick = () => { memo(); lecteur.arreter(); majLire(); P = nouveauProjet(); ui.depart = 0; fermerAccueil(); apresChargement(); montrer("rythme"); };
$("#accOuvrir").onclick = () => $("#fichier").click();
$("#accReprendre").onclick = () => fermerAccueil();
$("#btAccueil").onclick = montrerAccueil;

function quoiExporter() { return ui.mode === "morceau" && P.clips.length ? "morceau" : "pattern"; }
$("#btMidi").onclick = () => {
  const q = quoiExporter(), data = exporterMidi(P, q, P.pat);
  telecharger(new Blob([data], { type: "audio/midi" }), nomFichier() + (q === "pattern" ? " - " + pat().nom : "") + ".mid");
  toast(q === "morceau" ? "Morceau exporté en MIDI" : "Pattern « " + pat().nom + " » exporté en MIDI (passe en mode Morceau pour tout exporter)", 4000);
};
let rendu = false;
$("#btWav").onclick = async () => {
  if (rendu) return;
  const q = quoiExporter(); rendu = true;
  toast((q === "morceau" ? "Fabrication du WAV du morceau" : "Fabrication du WAV du pattern") + "…", 0);
  try {
    const debut = (q === "morceau" ? "Fabrication du WAV du morceau" : "Fabrication du WAV du pattern");
    const ch = await rendre(P, q, P.pat, 44100, f => toast(`${debut}… ${Math.round(f * 100)} %`, 0));
    telecharger(wav(ch, 44100), nomFichier() + (q === "pattern" ? " - " + pat().nom : "") + ".wav");
    toast("WAV prêt (" + Math.round(ch[0].length / 44100) + " s)");
  } catch (err) { console.error(err); toast("Le rendu a échoué : " + err.message, 5000); }
  rendu = false;
};
$("#btAnnuler").onclick = annuler; $("#btRefaire").onclick = refaire;
$("#btAide").onclick = () => $("#dlgAide").showModal();
document.querySelectorAll(".onglets button").forEach(b => (b.onclick = () => montrer(b.dataset.vue)));

// ------------------------------------------------------------ clavier
document.addEventListener("keydown", e => {
  const cible = e.target, texte = cible.matches("input[type=text], input[type=number], textarea, select");
  if ((e.ctrlKey || e.metaKey) && !texte) {
    const k = e.key.toLowerCase();
    if (k === "z" && !e.shiftKey) { e.preventDefault(); annuler(); return; }
    if (k === "y" || (k === "z" && e.shiftKey)) { e.preventDefault(); refaire(); return; }
    if (k === "s") { e.preventDefault(); $("#btSauver").click(); return; }
  }
  if (texte || e.ctrlKey || e.metaKey || e.altKey || document.querySelector("dialog[open]")) return;
  if (e.code === "Space") { e.preventDefault(); lire(); }
  else if (["1", "2", "3", "4"].includes(e.key)) montrer(["rythme", "piano", "morceau", "mix"][+e.key - 1]);
});

// ------------------------------------------------------------ départ
majMode(); apresChargement(); montrer(ui.vue);
{
  const q = new URLSearchParams(location.search), m = q.get("morceau");
  if (m) chargerMorceau(m);
  else if (!localStorage.getItem(CLE) || q.has("accueil")) montrerAccueil();
}
requestAnimationFrame(boucle);
if ("serviceWorker" in navigator && location.protocol !== "file:") navigator.serviceWorker.register("sw.js").catch(() => { });
window.Trame = { get P() { return P; }, lecteur, ui, montrer };
