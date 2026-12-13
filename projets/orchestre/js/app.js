// Orchestre — démarrage et chef d'orchestre : instruments, clavier, enregistrement, lecture spectacle, projets, Pont
import { $, $$, el, clamp, nomClasse, gammeDe, armure, nomTon, lireTon, BLANCHES, DEMI_BLANCHES, NOIRES, RANGEE_HAUTE, GAMMES, etiquette, lireDisposition } from "./util.js";
import { INSTRUMENTS, INSTR, KIT, nomCourt } from "./instruments.js";
import { creerVue } from "./vues.js";
import { creerLecteur, rendreHorsLigne } from "./lecteur.js?v=3";
import { creerPartition } from "./partition.js";
import { creerScene } from "./scene.js";
import { DEMOS } from "./demos.js";
import { nouveauProjet, nouvellePiste, pisteDe, trier, finTemps, nbNotes, mesures, quantifier, stock, reparer, versColisNotes, depuisColisNotes } from "./projet.js";

const Pont = window.Pont || null;
const params = new URLSearchParams(location.search);
const STUDIO = !!(Pont ? Pont.dansStudio() : params.get("studio") === "1" && window.parent !== window);
if (STUDIO) document.body.classList.add("dans-studio");

// ---------------------------------------------------------------- état
let P = nouveauProjet();
let instCourant = "piano", vue = null, curseur = 0, gammeOn = false, etiqOn = true, sustain = false, metroOn = true, vueMode = "jouer";
const octaves = {};
let carte = new Map();                        // code clavier -> [midis]
const tenues = new Map();                     // "source:midi" -> poignée de note
const soutenues = new Set();                  // notes gardées par le sustain
const touchesTenues = new Map();              // code -> [midis] (au moment de l'appui)
const prises = [];                            // pile d'annulation

const lecteur = creerLecteur({
  projet: () => P,
  surVisu(p, n, on) {
    if (p.instrument === instCourant && vue && vueMode === "jouer") on ? vue.allumer(n.midi, p.couleur, n.vel) : vue.eteindre(n.midi);
    if (vueMode === "spectacle") scene.note(p, n, on);
    if (on) flashChip(p.instrument, p.couleur);
  },
  surFin() { finLecture(); },
});

// ---------------------------------------------------------------- petits outils d'interface
let toastMin = 0;
function toast(t, duree) {
  const z = $("#toast");
  z.textContent = t; z.hidden = false; z.classList.remove("parti"); void z.offsetWidth; z.classList.add("vu");
  clearTimeout(toastMin); toastMin = setTimeout(() => { z.classList.remove("vu"); z.hidden = true; }, duree || 3200);
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

// ---------------------------------------------------------------- les instruments (barre de choix)
const chips = new Map();
INSTRUMENTS.forEach(i => {
  const b = el("button", "chip-instr"); b.type = "button";
  b.style.setProperty("--c", i.couleur);
  b.dataset.id = i.id;
  b.setAttribute("aria-pressed", "false");
  b.append(el("span", "ci-ic", i.icone), el("span", "ci-nom", nomCourt(i)));
  b.title = i.nom;
  b.onclick = () => choisirInstrument(i.id);
  $("#instruments").appendChild(b);
  chips.set(i.id, b);
});
const flashs = new Map();
function flashChip(id, c) {
  const b = chips.get(id); if (!b) return;
  b.classList.add("vit");
  clearTimeout(flashs.get(id)); flashs.set(id, setTimeout(() => b.classList.remove("vit"), 140));
}

function choisirInstrument(id, silencieux) {
  if (!INSTR[id]) return;
  toutLacher();
  instCourant = id;
  chips.forEach((b, k) => b.setAttribute("aria-pressed", String(k === id)));
  const ch = chips.get(id); if (ch && !silencieux) ch.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
  document.documentElement.style.setProperty("--ci", INSTR[id].couleur);
  monterVue();
  const p = pisteDe(P, id);
  $("#volInstr").value = p ? p.volume : 0.9;
  majPistes();
  if (vueMode === "spectacle" && !silencieux) basculerVue("jouer");
}

function monterVue() {
  if (vue) vue.detruire();
  const inst = INSTR[instCourant];
  if (octaves[instCourant] == null) octaves[instCourant] = inst.octave;
  vue = creerVue($("#vueJeu"), inst, { joueur, octave: octaves[instCourant], ton: P.ton });
  $("#outilOctave").classList.toggle("off", inst.vue === "batterie" || inst.vue === "pads");
  majOctave();
  appliquerGamme();
}
new ResizeObserver(() => { if (vue) vue.redimensionner(); scene.redimensionner(); partition.dessiner(); }).observe($("#estrade"));

// ---------------------------------------------------------------- jouer une note (souris, doigt, clavier)
const joueur = {
  appuyer(midi, vel, src) { jouerNote(midi, vel, src); },
  relacher(midi, src) { lacherNote(midi, src); },
};
function jouerNote(midi, vel, src) {
  const inst = INSTR[instCourant];
  if (midi < inst.min - 12 || midi > inst.max + 12) return;
  const cle = src + ":" + midi;
  if (tenues.has(cle)) lacherNote(midi, src);
  // la même note gardée par le sustain : on la relâche avant de la rejouer
  soutenues.forEach(h => { if (h.midi === midi && h.instrument === instCourant) { lecteur.relacher(h); soutenues.delete(h); } });
  const h = lecteur.appuyer(instCourant, midi, vel);
  h.cle = cle;
  tenues.set(cle, h);
  if (vue) vue.allumer(midi, inst.couleur, vel);
  flashChip(instCourant, inst.couleur);
  if (lecteur.enregistre()) $("#bEnr").classList.add("capte");
}
function lacherNote(midi, src) {
  const cle = src + ":" + midi, h = tenues.get(cle);
  if (!h) return;
  tenues.delete(cle);
  if (vue && h.instrument === instCourant) vue.eteindre(midi);
  if (sustain && h.instrument !== "batterie") { soutenues.add(h); return; }
  lecteur.relacher(h);
}
function toutLacher() {
  [...tenues.keys()].forEach(k => { const h = tenues.get(k); lacherNote(h.midi, k.slice(0, k.lastIndexOf(":"))); });
  touchesTenues.clear();
  soutenues.forEach(h => lecteur.relacher(h)); soutenues.clear();
}
function poserSustain(v) {
  sustain = v;
  $("#sustain").classList.toggle("on", v);
  if (!v) { soutenues.forEach(h => lecteur.relacher(h)); soutenues.clear(); }
}

// ---------------------------------------------------------------- clavier du PC
function calculerCarte() {
  carte = new Map();
  const inst = INSTR[instCourant], etiq = new Map();
  if (inst.vue === "batterie") KIT.forEach(k => { carte.set(k.code, [k.midi]); etiq.set(k.midi, etiquette(k.code)); });
  else if (inst.vue === "pads") {
    if (vue && vue.accords) vue.accords().forEach((a, i) => carte.set((a.sept ? RANGEE_HAUTE : BLANCHES)[i % 8], a.midis));
    if (vue) vue.etiquettes(etiqOn ? new Map([[0, "x"]]) : new Map());
    return;
  } else {
    const o = octaves[instCourant];
    if (gammeOn) {
      const g = GAMMES[P.ton.mode], base = (o + 1) * 12 + P.ton.tonique - (P.ton.tonique > 6 ? 12 : 0);
      const deg = k => base + g[k % 7] + 12 * Math.floor(k / 7);
      BLANCHES.forEach((c, i) => carte.set(c, [deg(i)]));
      RANGEE_HAUTE.forEach((c, i) => carte.set(c, [deg(i + 7)]));
    } else {
      const base = (o + 1) * 12;
      BLANCHES.forEach((c, i) => carte.set(c, [base + DEMI_BLANCHES[i]]));
      for (const c in NOIRES) carte.set(c, [base + NOIRES[c]]);
    }
    carte.forEach((ms, c) => { const m = ms[0]; if (m < inst.min || m > inst.max) carte.delete(c); else if (!etiq.has(m)) etiq.set(m, etiquette(c)); });
  }
  if (vue) vue.etiquettes(etiqOn ? etiq : new Map());
}
const champTexte = t => t && (t.isContentEditable || /^(INPUT|SELECT|TEXTAREA)$/.test(t.tagName) && !(t.type === "range" || t.type === "checkbox"));
document.addEventListener("keydown", e => {
  if (e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.querySelector("dialog[open]") || !$("#accueil").hidden) return;
  if (e.key === "Escape") { arreterTout(); return; }
  if (champTexte(e.target)) return;
  if (e.code === "Space") { e.preventDefault(); if (!e.repeat) poserSustain(true); return; }
  if (e.code === "KeyZ" || e.code === "KeyX") { e.preventDefault(); if (!e.repeat) changerOctave(e.code === "KeyZ" ? -1 : 1); return; }
  const ms = carte.get(e.code);
  if (!ms) return;
  e.preventDefault();
  if (e.repeat || touchesTenues.has(e.code)) return;
  const vel = INSTR[instCourant].vue === "batterie" ? (e.shiftKey ? 127 : 100) : (e.shiftKey ? 122 : 94);
  touchesTenues.set(e.code, ms);
  ms.forEach(m => jouerNote(m, vel, "k" + e.code));
});
document.addEventListener("keyup", e => {
  if (e.code === "Space") { poserSustain(false); return; }
  const ms = touchesTenues.get(e.code);
  if (!ms) return;
  touchesTenues.delete(e.code);
  ms.forEach(m => lacherNote(m, "k" + e.code));
});
window.addEventListener("blur", () => { toutLacher(); poserSustain(false); });

function changerOctave(d) {
  const inst = INSTR[instCourant];
  if (inst.vue === "batterie" || inst.vue === "pads") return;
  toutLacher();
  const lo = Math.floor(inst.min / 12) - 1, hi = Math.max(lo, Math.floor(inst.max / 12) - 2);
  octaves[instCourant] = clamp(octaves[instCourant] + d, lo, hi);
  if (vue) vue.octave(octaves[instCourant]);
  majOctave();
  calculerCarte();
}
function majOctave() {
  const o = octaves[instCourant];
  $("#octave").textContent = "Oct. " + o;
  $("#octave").title = "Les touches Q S D F… jouent à partir de " + nomClasse(0) + o;
}
$("#octMoins").onclick = () => changerOctave(-1);
$("#octPlus").onclick = () => changerOctave(1);

// ---------------------------------------------------------------- tonalité, gamme, étiquettes, métronome, tempo
const selTon = $("#tonique");
for (let i = 0; i < 12; i++) selTon.appendChild(new Option(nomClasse(i, [1, 3, 8, 10].includes(i)), i));
function majTonUI() { selTon.value = P.ton.tonique; $("#mode").value = P.ton.mode; }
function appliquerGamme() {
  if (!vue) return;
  if (vue.ton) vue.ton(P.ton);
  const g = gammeDe(P.ton); g.tonique = P.ton.tonique;
  vue.gamme(gammeOn ? g : null);
  calculerCarte();
}
selTon.onchange = $("#mode").onchange = () => {
  P.ton = { tonique: +selTon.value, mode: $("#mode").value };
  appliquerGamme(); modifie(); partition.dessiner();
};
function bascule(b, v) { b.setAttribute("aria-pressed", String(v)); }
$("#bGamme").onclick = () => { gammeOn = !gammeOn; bascule($("#bGamme"), gammeOn); toutLacher(); appliquerGamme(); toast(gammeOn ? "Mode gamme : seules les notes de " + nomTon(P.ton) + " s'allument" : "Toutes les notes"); };
$("#bEtiq").onclick = () => { etiqOn = !etiqOn; bascule($("#bEtiq"), etiqOn); calculerCarte(); };
$("#bMetro").onclick = () => { metroOn = !metroOn; bascule($("#bMetro"), metroOn); };
$("#tempo").addEventListener("change", () => {
  const v = clamp(Math.round(+$("#tempo").value || 110), 40, 240);
  $("#tempo").value = v;
  if (v === P.bpm) return;
  P.bpm = v; modifie();
  if (lecteur.joue() && !lecteur.enregistre()) relancer();
});
$("#titre").addEventListener("change", () => { P.titre = $("#titre").value.trim().slice(0, 60) || "Mon morceau"; $("#titre").value = P.titre; modifie(); });
$("#volInstr").addEventListener("input", () => {
  const v = +$("#volInstr").value;
  const p = pisteDe(P, instCourant);
  if (p) { p.volume = v; modifie(true); majPistes(); }
  lecteur.volumeInstrument(instCourant, p && p.muet ? 0 : v);
});
$("#quantif").onchange = () => { };

// ---------------------------------------------------------------- vues : jouer / spectacle
const scene = creerScene($("#spectacle"), { surChoix: p => choisirInstrument(p.instrument) });
function basculerVue(m) {
  vueMode = m;
  $("#ongJouer").setAttribute("aria-selected", String(m === "jouer"));
  $("#ongSpect").setAttribute("aria-selected", String(m === "spectacle"));
  $("#vueJeu").hidden = m !== "jouer";
  $("#spectacle").hidden = m !== "spectacle";
  $(".barre-outils").classList.toggle("spect", m === "spectacle");
  if (m === "spectacle") { scene.construire(P); requestAnimationFrame(() => scene.redimensionner()); }
  else { if (vue) { vue.toutEteindre(); vue.redimensionner(); } scene.eteindre(); }
}
$("#ongJouer").onclick = () => basculerVue("jouer");
$("#ongSpect").onclick = () => basculerVue("spectacle");

// ---------------------------------------------------------------- partition
const partition = creerPartition($("#partition"), { surClic: b => { if (!lecteur.joue()) { curseur = b; majPosition(b); partition.maj({ beat: b }); } } });
function modePartition(m) {
  partition.mode(m);
  $("#modePortee").setAttribute("aria-selected", String(m === "portee"));
  $("#modeRoll").setAttribute("aria-selected", String(m === "roll"));
}
$("#modePortee").onclick = () => modePartition("portee");
$("#modeRoll").onclick = () => modePartition("roll");
$("#zMoins").onclick = () => partition.zoom(1 / 1.25);
$("#zPlus").onclick = () => partition.zoom(1.25);

// ---------------------------------------------------------------- transport
const bJouer = $("#bJouer"), bEnr = $("#bEnr");
function majBoutons() {
  const joue = lecteur.joue(), enr = lecteur.enregistre();
  bJouer.classList.toggle("joue", joue && !enr);
  bJouer.setAttribute("aria-label", joue && !enr ? "Pause" : "Lecture");
  bEnr.classList.toggle("actif", enr);
  bEnr.setAttribute("aria-label", enr ? "Arrêter l'enregistrement" : "Enregistrer une prise");
  document.body.classList.toggle("en-lecture", joue);
  document.body.classList.toggle("en-enr", enr);
}
function jouer(o = {}) {
  if (!finTemps(P, true) && !o.enregistrer) { toast("Rien à lire pour l'instant : enregistre une piste avec ⏺ ou charge une démo."); return; }
  toutLacher();
  if (vue) vue.toutEteindre(); scene.eteindre();
  if (vueMode === "spectacle") scene.construire(P);
  lecteur.jouer(Object.assign({ depuis: curseur, metro: metroOn && !o.demo }, o));
  majBoutons();
  boucle();
}
function relancer() { const b = lecteur.beat(); lecteur.arreter(); jouer({ depuis: Math.max(0, b) }); }
function pause() {
  const b = lecteur.beat();
  stopper();
  if (b != null) { curseur = Math.max(0, Math.round(b * 4) / 4); majPosition(curseur); partition.maj({ beat: curseur }); }
}
function stopper() {
  const enr = lecteur.enregistre();
  const prise = lecteur.arreter();
  if (vue) vue.toutEteindre(); scene.eteindre();
  $("#decompte").hidden = true;
  bEnr.classList.remove("capte");
  majBoutons();
  if (enr) {
    if (prise && prise.length) poserPrise(prise);
    else toast("Aucune note jouée pendant la prise.");
  }
  partition.maj({ joue: false, beat: curseur, actifs: null });
  majPosition(curseur);
}
function arreterTout() { if (lecteur.joue()) stopper(); else { curseur = 0; majPosition(0); partition.maj({ beat: 0 }); partition.voir(0); } }
function finLecture() { if (vue) vue.toutEteindre(); scene.eteindre(); majBoutons(); partition.maj({ joue: false, beat: curseur, actifs: null }); majPosition(curseur); }
bJouer.onclick = () => { if (lecteur.joue()) { if (lecteur.enregistre()) stopper(); else pause(); } else jouer(); };
$("#bStop").onclick = () => { if (lecteur.joue()) stopper(); else arreterTout(); };
$("#bDebut").onclick = () => { const j = lecteur.joue() && !lecteur.enregistre(); if (j) lecteur.arreter(); curseur = 0; majPosition(0); partition.voir(0); if (j) jouer(); };
bEnr.onclick = () => {
  if (lecteur.enregistre()) { stopper(); return; }
  if (lecteur.joue()) stopper();
  lecteur.contexte();
  jouer({ enregistrer: true, decompte: true });
  toast("Décompte… puis joue de : " + INSTR[instCourant].nom, 2200);
};

function majPosition(b) {
  const x = Math.max(0, b);
  const t = (Math.floor(x / 4) + 1) + "." + (Math.floor(x % 4) + 1);
  const z = $("#lcdPos"); if (z.textContent !== t) z.textContent = t;
}
let rafId = 0;
function boucle() {
  cancelAnimationFrame(rafId);
  const tick = () => {
    if (!lecteur.joue()) { rafId = 0; return; }
    lecteur.animer();
    const b = lecteur.beat(), tr = lecteur.transport();
    if (tr) {
      if (tr.enr && b < tr.debutEnr) {
        const n = Math.ceil(tr.debutEnr - b - 1e-6);
        const d = $("#decompte");
        if (d.hidden) d.hidden = false;
        if (d.textContent !== String(n)) { d.textContent = String(n); d.classList.remove("bat"); void d.offsetWidth; d.classList.add("bat"); }
        $("#lcdQuoi").textContent = "décompte";
      } else {
        if (!$("#decompte").hidden) $("#decompte").hidden = true;
        $("#lcdQuoi").textContent = tr.enr ? "● enregistre" : "mesure";
      }
      majPosition(b);
      partition.maj({ projet: P, beat: Math.max(0, b), joue: true, actifs: lecteur.allumees() });
    }
    rafId = requestAnimationFrame(tick);
  };
  rafId = requestAnimationFrame(tick);
}

// ---------------------------------------------------------------- les prises
function poserPrise(prise) {
  const q = +$("#quantif").value;
  const parInst = new Map();
  prise.forEach(n => { if (!parInst.has(n.instrument)) parInst.set(n.instrument, []); parInst.get(n.instrument).push(n); });
  const annule = { ajouts: [], creees: [] };
  let total = 0;
  parInst.forEach((notes, id) => {
    let p = pisteDe(P, id);
    if (!p) { p = nouvellePiste(P, id); annule.creees.push(p.id); }
    const propres = quantifier(notes.map(n => ({ t: Math.max(0, n.t), d: n.d, midi: n.midi, vel: n.vel })), q, id === "batterie");
    p.notes.push(...propres); trier(p.notes);
    annule.ajouts.push({ piste: p.id, notes: propres });
    total += propres.length;
  });
  prises.push(annule);
  $("#bAnnuler").disabled = false;
  delete P.demo;
  modifie();
  majPistes();
  toast("Prise enregistrée : " + total + " note" + (total > 1 ? "s" : "") + " sur " + [...parInst.keys()].map(i => INSTR[i].nom).join(", "));
}
$("#bAnnuler").onclick = () => {
  const a = prises.pop();
  if (!a) return;
  a.ajouts.forEach(x => { const p = P.pistes.find(y => y.id === x.piste); if (p) { const s = new Set(x.notes); p.notes = p.notes.filter(n => !s.has(n)); } });
  P.pistes = P.pistes.filter(p => !(a.creees.includes(p.id) && !p.notes.length));
  $("#bAnnuler").disabled = !prises.length;
  modifie(); majPistes();
  toast("Dernière prise annulée");
};

// ---------------------------------------------------------------- liste des pistes
function majPistes() {
  const ul = $("#pistes");
  ul.replaceChildren();
  if (!P.pistes.length) {
    const li = el("li", "piste-vide", "Pas encore de piste. Choisis un instrument et appuie sur ⏺.");
    ul.appendChild(li);
  }
  P.pistes.forEach(p => {
    const inst = INSTR[p.instrument];
    const li = el("li", "piste" + (p.instrument === instCourant ? " courante" : "") + (p.muet ? " muette" : ""));
    li.style.setProperty("--c", p.couleur);
    const choisir = el("button", "pi-ic", inst.icone); choisir.type = "button";
    choisir.title = "Jouer de cet instrument"; choisir.setAttribute("aria-label", "Jouer de : " + inst.nom);
    choisir.onclick = () => choisirInstrument(p.instrument);
    const noms = el("div", "pi-noms");
    const nom = el("input", "pi-nom"); nom.type = "text"; nom.value = p.nom; nom.maxLength = 30; nom.setAttribute("aria-label", "Nom de la piste"); nom.spellcheck = false;
    nom.onchange = () => { p.nom = nom.value.trim().slice(0, 30) || inst.nom; nom.value = p.nom; modifie(); };
    const info = el("small", "", inst.nom + " · " + p.notes.length + " note" + (p.notes.length > 1 ? "s" : ""));
    noms.append(nom, info);
    const vol = el("input", "pi-vol"); vol.type = "range"; vol.min = 0; vol.max = 1.4; vol.step = 0.01; vol.value = p.volume; vol.setAttribute("aria-label", "Volume de " + p.nom);
    vol.oninput = () => { p.volume = +vol.value; lecteur.volumeInstrument(p.instrument, p.muet ? 0 : p.volume); if (p.instrument === instCourant) $("#volInstr").value = p.volume; modifie(true); };
    const muet = el("button", "pi-bt" + (p.muet ? " sur" : ""), p.muet ? "🔇" : "🔊"); muet.type = "button";
    muet.setAttribute("aria-pressed", String(!!p.muet)); muet.setAttribute("aria-label", (p.muet ? "Rétablir le son de " : "Couper le son de ") + p.nom);
    muet.title = p.muet ? "Rétablir le son" : "Couper le son";
    muet.onclick = () => { p.muet = !p.muet; lecteur.appliquerVolumes(); modifie(); majPistes(); if (lecteur.joue() && !lecteur.enregistre()) relancer(); };
    const sup = el("button", "pi-bt", "🗑"); sup.type = "button"; sup.title = "Supprimer la piste"; sup.setAttribute("aria-label", "Supprimer la piste " + p.nom);
    let armee = 0;
    sup.onclick = () => {
      if (!armee) { sup.classList.add("sur"); sup.textContent = "Sûr ?"; armee = setTimeout(() => { armee = 0; sup.classList.remove("sur"); sup.textContent = "🗑"; }, 2500); return; }
      clearTimeout(armee);
      P.pistes = P.pistes.filter(x => x !== p);
      modifie(); majPistes(); toast("Piste « " + p.nom + " » supprimée");
    };
    const btns = el("div", "pi-btns"); btns.append(muet, sup);
    li.append(choisir, noms, btns, vol);
    ul.appendChild(li);
  });
  majAccomp();
  if (vueMode === "spectacle") scene.construire(P);
  partition.maj({ projet: P, beat: lecteur.joue() ? Math.max(0, lecteur.beat()) : curseur });
}
function majAccomp() {
  const z = $("#accomp"), A = P.accomp;
  z.hidden = !A;
  if (!A) return;
  z.replaceChildren();
  const tete = el("div", "acc-tete");
  tete.append(el("span", "acc-pastille", "Accompagnement"), el("b", "", A.titre || "Son reçu"));
  const cv = el("canvas", "acc-onde");
  const ligne = el("div", "acc-ligne");
  const vol = el("input", "pi-vol"); vol.type = "range"; vol.min = 0; vol.max = 1.2; vol.step = 0.01; vol.value = A.volume ?? 0.8; vol.setAttribute("aria-label", "Volume de l'accompagnement");
  vol.oninput = () => { A.volume = +vol.value; lecteur.appliquerVolumes(); };
  const muet = el("button", "pi-bt" + (A.muet ? " sur" : ""), A.muet ? "🔇" : "🔊"); muet.type = "button"; muet.setAttribute("aria-label", "Couper l'accompagnement");
  muet.onclick = () => { A.muet = !A.muet; lecteur.appliquerVolumes(); majAccomp(); };
  const sup = el("button", "pi-bt", "✕"); sup.type = "button"; sup.title = "Retirer l'accompagnement"; sup.setAttribute("aria-label", "Retirer l'accompagnement");
  sup.onclick = () => { if (lecteur.joue()) stopper(); P.accomp = null; modifie(); majAccomp(); partition.dessiner(); };
  ligne.append(muet, vol, sup);
  const dur = A.canaux[0].length / A.sampleRate;
  z.append(tete, cv, el("small", "acc-info", Math.round(dur) + " s · calé sur " + Math.round(P.bpm) + " BPM · joue par-dessus avec ⏺"), ligne);
  requestAnimationFrame(() => {
    const w = cv.clientWidth || 260, h = cv.clientHeight || 40, dpr = Math.min(2, devicePixelRatio || 1);
    cv.width = w * dpr; cv.height = h * dpr;
    const g = cv.getContext("2d"); g.scale(dpr, dpr);
    const d = A.canaux[0], pas = Math.max(1, Math.floor(d.length / w));
    g.fillStyle = "#22d3ee";
    for (let x = 0; x < w; x++) {
      let mx = 0; for (let i = x * pas; i < (x + 1) * pas && i < d.length; i += 8) mx = Math.max(mx, Math.abs(d[i]));
      const hh = Math.max(1, mx * h * 0.9); g.globalAlpha = 0.75; g.fillRect(x, (h - hh) / 2, 1, hh);
    }
  });
}

// ---------------------------------------------------------------- projets : sauvegarde automatique, liste, démos
let minSauve = 0;
function modifie(leger) {
  if (!leger) delete P.demo;
  clearTimeout(minSauve);
  minSauve = setTimeout(sauver, leger ? 1500 : 600);
  majPresence();
  if (!leger) partition.maj({ projet: P });
}
async function sauver() {
  if (P.demo) return;
  try { await stock.sauver(P); await stock.noterDernier(P.id); } catch (e) { console.warn("sauvegarde", e); }
}
function remplacer(nP, opts = {}) {
  if (lecteur.joue()) stopper();
  if (!P.demo && nbNotes(P)) sauver();
  P = reparer(nP);
  prises.length = 0; $("#bAnnuler").disabled = true;
  curseur = 0;
  $("#titre").value = P.titre;
  $("#tempo").value = Math.round(P.bpm);
  majTonUI();
  appliquerGamme();
  lecteur.appliquerVolumes();
  const premier = P.pistes.find(p => p.notes.length);
  if (opts.instrument !== false && premier && !pisteDe(P, instCourant)) choisirInstrument(premier.instrument, true);
  majPistes();
  partition.maj({ projet: P, beat: 0, joue: false, actifs: null });
  partition.voir(0);
  majPosition(0);
  if (!opts.sansSauver) modifie();
  majPresence();
}
function chargerDemo(id, jouerTout) {
  const d = DEMOS.find(x => x.id === id);
  if (!d) throw new Error("Démo inconnue : " + id);
  const nP = d.faire(); nP.demo = true;
  remplacer(nP, { sansSauver: true });
  P.demo = true;
  if (jouerTout) { basculerVue("spectacle"); lecteur.contexte(); jouer({ demo: true }); }
  return nP;
}
function cartesDemos(z, petit) {
  DEMOS.forEach(d => {
    const b = el("button", "demo-carte"); b.type = "button";
    b.append(el("span", "dc-ic", d.icone), el("b", "", d.titre), el("small", "", d.sous));
    b.onclick = () => { fermerAccueil(); $$("dialog[open]").forEach(x => x.close()); chargerDemo(d.id, true); };
    z.appendChild(b);
  });
}
cartesDemos($("#accDemos"));
cartesDemos($("#dlgDemos"), true);

async function majListeProjets() {
  const ul = $("#listeProjets");
  ul.replaceChildren(el("li", "lp-vide", "Chargement…"));
  let l = [];
  try { l = await stock.liste(); } catch (e) { ul.replaceChildren(el("li", "lp-vide", "Sauvegarde indisponible : " + e.message)); return; }
  ul.replaceChildren();
  if (!l.length) ul.appendChild(el("li", "lp-vide", "Aucun projet sauvegardé pour l'instant."));
  l.forEach(x => {
    const li = el("li", "lp" + (x.id === P.id ? " courant" : ""));
    const t = el("div", "lp-noms");
    t.append(el("b", "", x.titre), el("small", "", x.pistes + " piste" + (x.pistes > 1 ? "s" : "") + " · " + x.notes + " notes · " + Math.round(x.bpm) + " BPM" + (x.accomp ? " · accompagnement" : "") + " · " + new Date(x.modifie).toLocaleDateString("fr-FR")));
    const o = el("button", "bt plein", "Ouvrir"); o.type = "button";
    o.onclick = async () => { try { const p = await stock.lire(x.id); remplacer(p, { sansSauver: true }); stock.noterDernier(p.id); $("#dlgProjets").close(); toast("« " + p.titre + " » ouvert"); } catch (e) { toast("Ouverture impossible : " + e.message); } };
    const s = el("button", "bt", "🗑"); s.type = "button"; s.setAttribute("aria-label", "Supprimer " + x.titre);
    let armee = 0;
    s.onclick = async () => {
      if (!armee) { s.textContent = "Sûr ?"; s.classList.add("sur"); armee = setTimeout(() => { armee = 0; s.textContent = "🗑"; s.classList.remove("sur"); }, 2500); return; }
      await stock.supprimer(x.id); majListeProjets();
    };
    li.append(t, o, s);
    ul.appendChild(li);
  });
}
$("#bProjets").onclick = () => { majListeProjets(); $("#dlgProjets").showModal(); };
$("#bNouveau").onclick = () => { remplacer(nouveauProjet()); $("#dlgProjets").close(); toast("Nouveau projet"); };
$("#bAide").onclick = () => $("#dlgAide").showModal();
$$("[data-fermer]").forEach(b => { b.onclick = () => b.closest("dialog").close(); });
$$("dialog").forEach(d => d.addEventListener("click", e => { if (e.target === d) d.close(); }));

// ---------------------------------------------------------------- écran d'accueil
function fermerAccueil() { $("#accueil").hidden = true; lecteur.contexte(); }
$("#accGo").onclick = () => { fermerAccueil(); $("#estrade").focus(); };

// ---------------------------------------------------------------- le Pont
let presenceInfo = () => ({ titre: P.titre, bpm: P.bpm, joue: lecteur.joue(), pistes: P.pistes.filter(p => p.notes.length).length });
function majPresence() { /* la présence est relue toutes les 2 s par le Pont */ }
async function rendreAudio(prog) {
  const d = await rendreHorsLigne(P, { prog });
  return { titre: P.titre + " (Orchestre)", bpm: P.bpm, tonalite: nomTon(P.ton).toLowerCase(), mesure: "4/4", donnees: { sampleRate: d.sampleRate, canaux: d.canaux } };
}
function recevoirNotes(c) {
  const nP = depuisColisNotes(c);
  if (P.accomp && Math.abs((c.bpm || P.bpm) - P.bpm) < 0.5) nP.accomp = P.accomp;      // on garde l'accompagnement s'il va avec
  remplacer(nP);
  basculerVue("spectacle");
  toast("« " + nP.titre + " » : " + nP.pistes.length + " piste" + (nP.pistes.length > 1 ? "s" : "") + " — appuie sur ▶ pour les voir jouer", 4500);
}
function recevoirAudio(c) {
  const d = c.donnees;
  if (!d || !d.canaux || !d.canaux.length) throw new Error("ce colis ne contient pas de son");
  if (lecteur.joue()) stopper();
  if (P.demo) remplacer(nouveauProjet(), { sansSauver: true });       // pas d'accompagnement par-dessus une démo
  P.accomp = { titre: (c.titre || "Son reçu").slice(0, 60), sampleRate: d.sampleRate, canaux: d.canaux.slice(0, 2), volume: 0.8, muet: false, decalage: 0, de: c.de };
  if (c.bpm) { P.bpm = clamp(+c.bpm, 30, 300); $("#tempo").value = Math.round(P.bpm); }
  const ton = lireTon(c.tonalite); if (ton) { P.ton = ton; majTonUI(); appliquerGamme(); }
  if (!nbNotes(P) && P.titre === "Mon morceau" && c.titre) { P.titre = ("Sur " + c.titre).slice(0, 60); $("#titre").value = P.titre; }
  delete P.demo;
  curseur = 0; majPosition(0);
  modifie(); majAccomp(); partition.voir(0);
  toast("Accompagnement chargé, calé à " + Math.round(P.bpm) + " BPM : appuie sur ⏺ pour jouer par-dessus", 4500);
}
if (Pont) {
  Pont.presenter("orchestre", () => presenceInfo());
  Pont.monterBouton($("#zonePont"), {
    app: "orchestre",
    envois: [
      { type: "notes", titre: "Mes pistes en notes", faire: async () => versColisNotes(P) },
      { type: "audio", titre: "Le son de mes pistes", faire: () => rendreAudio() },
    ],
    recevoir: { notes: async c => recevoirNotes(c), audio: async c => recevoirAudio(c) },
  });
  let occupe = false;
  Pont.surCommande("orchestre", async (action, a) => {
    a = a || {};
    switch (action) {
      case "etat": return { pret: true, titre: P.titre, bpm: P.bpm, joue: lecteur.joue(), mesures: mesures(P), pistes: P.pistes.filter(p => p.notes.length).length, accomp: !!P.accomp };
      case "jouer": {
        const depuis = a.depuisTemps != null ? +a.depuisTemps : a.depuis != null ? +a.depuis * P.bpm / 60 : curseur;
        if (!finTemps(P, a.accomp !== false)) return null;
        if (lecteur.joue()) lecteur.arreter();
        curseur = Math.max(0, depuis);
        if (vueMode !== "spectacle" && a.spectacle !== false) basculerVue("spectacle");
        jouer({ depuis: curseur, quand: a.quand, muet: !!a.muet, accomp: a.accomp, metro: false, demo: true });
        return null;
      }
      case "stop": if (lecteur.joue()) stopper(); return null;
      case "rendre-et-envoyer": {
        const type = a.type || "audio";
        if (type !== "audio" && type !== "notes") throw new Error("Orchestre envoie du son (audio) ou des notes, pas « " + type + " »");
        if (occupe) throw new Error("Orchestre est déjà en train de rendre");
        occupe = true;
        try {
          let r;
          if (type === "notes") r = versColisNotes(P);
          else {
            Pont.progres("orchestre", "Rendu de tes pistes (hors ligne, sans son)…", 0);
            r = await rendreAudio(f => Pont.progres("orchestre", "Rendu de tes pistes… " + Math.round(f * 100) + " %", f * 0.95));
            Pont.progres("orchestre", "Envoi du son…", 0.97);
          }
          const id = await Pont.envoyer(Object.assign({ type, de: "orchestre", vers: a.vers || "*" }, r));
          Pont.progres("orchestre", type === "audio" ? "Son envoyé ✓" : "Notes envoyées ✓", 1);
          return { id };
        } finally { occupe = false; }
      }
      case "charger-notes": {
        const c = await Pont.prendre(a.id);
        if (!c) throw new Error("Colis introuvable : " + a.id);
        if (c.type !== "notes") throw new Error("Ce colis n'est pas une partition (notes)");
        recevoirNotes(c);
        return { titre: P.titre, bpm: P.bpm, mesures: mesures(P), pistes: P.pistes.length };
      }
      case "charger-audio": {
        const c = await Pont.prendre(a.id);
        if (!c) throw new Error("Colis introuvable : " + a.id);
        if (c.type !== "audio") throw new Error("Ce colis n'est pas un son");
        recevoirAudio(c);
        return { titre: P.titre, bpm: P.bpm, mesures: mesures(P) };
      }
      case "charger-demo": {
        const d = DEMOS.find(x => x.id === a.nom);
        if (!d) throw new Error("Orchestre n'a pas de démo « " + a.nom + " »");
        chargerDemo(d.id, false);
        return { titre: P.titre, bpm: P.bpm, mesures: mesures(P) };
      }
    }
    throw new Error("Orchestre ne connaît pas la commande « " + action + " »");
  });
}

// ---------------------------------------------------------------- morceau .vmus glissé sur la page : Orchestre prend ses instruments
document.addEventListener("dragover", e => { if (e.dataTransfer && [...e.dataTransfer.types].includes("Files")) e.preventDefault(); });
document.addEventListener("drop", async e => {
  const f = e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files[0];
  if (!f || !/\.vmus$/i.test(f.name)) return;
  e.preventDefault();
  try {
    if (!window.Morceau) throw new Error("lecteur de morceaux absent");
    const v = window.Morceau.lire(await f.text());
    if (!v.orchestre) { toast("« " + v.titre + " » n'a pas de partie pour Orchestre (section == orchestre)", 4500); return; }
    if (lecteur.joue()) stopper();
    recevoirNotes({ titre: v.titre, bpm: v.bpm, tonalite: v.tonalite, donnees: v.orchestre });
  } catch (err) { toast("Morceau .vmus illisible : " + (err.message || err), 5000); }
});

// ---------------------------------------------------------------- démarrage
async function demarrer() {
  try {
    const id = await stock.dernier();
    const p = id && await stock.lire(id);
    if (p) remplacer(p, { sansSauver: true });
  } catch (e) { /* première visite */ }
  majTonUI();
  choisirInstrument(P.pistes.length ? P.pistes[P.pistes.length - 1].instrument : "piano", true);
  majPistes();
  partition.maj({ projet: P, beat: 0 });
  if (await lireDisposition()) calculerCarte();
  const demo = params.get("demo");
  if (demo && DEMOS.some(d => d.id === demo)) { chargerDemo(demo, false); basculerVue("spectacle"); }
  if (!STUDIO && !params.get("pont") && !params.has("test") && !demo) $("#accueil").hidden = false;
  if ("serviceWorker" in navigator && location.protocol === "https:") navigator.serviceWorker.register("sw.js").catch(() => { });
}
demarrer();

// accès pour les tests automatiques
window.ORCH = { get P() { return P; }, lecteur, jouer, stopper, chargerDemo, rendreAudio, choisirInstrument, basculerVue, modePartition, recevoirNotes, recevoirAudio, poserPrise, vue: () => vue };
