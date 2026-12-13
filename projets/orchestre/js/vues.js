// Orchestre — les interfaces des instruments, jouables à la souris, au doigt (multi-touch) et animées pendant la lecture.
// creerVue(hote, inst, opts) → { racine, allumer(midi, couleur, vel), eteindre(midi), toutEteindre(), etiquettes(Map midi→texte),
//                                gamme(Set|null), redimensionner(), detruire() }
// opts : { mini, plage: [lo, hi], octave, joueur: { appuyer(midi, vel, src), relacher(midi, src) }, ton, codes }
import { el, svg, clamp, estNoire, nomNote, nomClasse, armure, GAMMES, BLANCHES, RANGEE_HAUTE, etiquette } from "./util.js";
import { KIT, KIT_ALIAS } from "./instruments.js";

const anime = (e, k, o) => { try { return e.animate(k, o); } catch (er) { return null; } };
const reduit = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

// ------------------------------------------------------------ pointeurs : souris, doigts, stylet (multi-touch, glissando)
function brancherPointeur(racine, trouver, joueur, glisse) {
  const actifs = new Map();                  // pointerId -> { midis: [...] }
  const presser = (id, c) => { actifs.set(id, c); c.midis.forEach(m => joueur.appuyer(m, c.vel, "p" + id)); };
  const lacher = id => { const a = actifs.get(id); if (!a) return; actifs.delete(id); a.midis.forEach(m => joueur.relacher(m, "p" + id)); };
  racine.addEventListener("pointerdown", e => {
    if (e.button > 0) return;
    const c = trouver(e.clientX, e.clientY, e);
    if (!c) return;
    e.preventDefault();
    try { racine.setPointerCapture(e.pointerId); } catch (er) { }
    lacher(e.pointerId);
    presser(e.pointerId, c);
  });
  racine.addEventListener("pointermove", e => {
    if (!glisse) return;
    const a = actifs.get(e.pointerId);
    if (!a) return;
    const c = trouver(e.clientX, e.clientY, e);
    if (c && c.cle === a.cle) return;
    lacher(e.pointerId);
    if (c) presser(e.pointerId, c);
  });
  const fin = e => lacher(e.pointerId);
  racine.addEventListener("pointerup", fin);
  racine.addEventListener("pointercancel", fin);
  racine.addEventListener("lostpointercapture", fin);
  racine.addEventListener("contextmenu", e => e.preventDefault());
  return () => [...actifs.keys()].forEach(lacher);
}
// élément [data-midi] sous le doigt, dans la racine
function sous(racine, x, y, sel) {
  const e = document.elementFromPoint(x, y);
  const c = e && e.closest(sel || "[data-midi]");
  return c && racine.contains(c) ? c : null;
}
const velY = (c, y, inverse) => {
  const r = c.getBoundingClientRect(), u = clamp((y - r.top) / Math.max(1, r.height), 0, 1);
  return Math.round(clamp(45 + 82 * (inverse ? 1 - u : u), 20, 127));
};

// compteur d'allumages : une note peut être allumée par le jeu ET par la lecture
function compteur() {
  const n = new Map();
  return {
    plus(m) { const v = (n.get(m) || 0) + 1; n.set(m, v); return v; },
    moins(m) { const v = (n.get(m) || 0) - 1; if (v <= 0) { n.delete(m); return 0; } n.set(m, v); return v; },
    vider() { n.clear(); }, a: m => n.has(m), cles: () => [...n.keys()],
  };
}

// plage de notes d'une vue « clavier » selon la largeur (grand) ou les notes de la piste (mini)
function plageBlanches(opts, larg, minBl, maxBl, pas) {
  if (opts.plage) {
    let [lo, hi] = opts.plage;
    lo = Math.floor(lo / 12) * 12; hi = Math.ceil((hi + 1) / 12) * 12;
    if (hi - lo < 24) { const m = Math.round((lo + hi) / 24) * 12; lo = m - 12; hi = m + 12; }
    return [lo, hi];
  }
  const nb = clamp(Math.floor(larg / pas), minBl, maxBl);
  const oct = Math.max(1, Math.round(nb / 7 * 10) / 10);
  const o = opts.octave != null ? opts.octave : 4;
  let lo = (o + 1) * 12 - (oct >= 3 ? 12 : 0);
  let hi = lo + Math.floor(oct) * 12 + (oct % 1 >= 0.3 ? 5 : 0);
  return [lo, hi];
}

// ================================================================ PIANO (piano, piano électrique, orgue, flûte, trompette, lead)
function vuePiano(hote, inst, opts) {
  const racine = el("div", "vue vue-piano peau-" + (inst.peau || "piano") + (opts.mini ? " mini" : ""));
  const deco = opts.mini ? null : decoPeau(inst);
  if (deco) racine.appendChild(deco.racine);
  const clavier = el("div", "clavier");
  racine.appendChild(clavier);
  hote.appendChild(racine);
  const touches = new Map(), cpt = compteur();
  let plage = null, etiq = new Map(), gam = null;

  function construire() {
    const w = clavier.clientWidth || hote.clientWidth || 800;
    const p = plageBlanches(opts, w, 10, 38, opts.compact ? 30 : 40);
    if (plage && p[0] === plage[0] && p[1] === plage[1]) return;
    plage = p;
    clavier.replaceChildren(); touches.clear();
    const blanches = [];
    for (let m = p[0]; m <= p[1]; m++) if (!estNoire(m)) blanches.push(m);
    const N = blanches.length, lb = 100 / N;
    blanches.forEach((m, i) => {
      const k = el("div", "k kb"); k.dataset.midi = m;
      k.style.left = (i * lb) + "%"; k.style.width = lb + "%";
      if (m % 12 === 0) k.appendChild(el("span", "k-nom", nomNote(m)));
      k.appendChild(el("span", "k-touche"));
      clavier.appendChild(k); touches.set(m, k);
      if (i < N - 1 && estNoire(m + 1)) {
        const n = el("div", "k kn"); n.dataset.midi = m + 1;
        n.style.left = ((i + 1) * lb - lb * 0.31) + "%"; n.style.width = (lb * 0.62) + "%";
        n.appendChild(el("span", "k-touche"));
        clavier.appendChild(n); touches.set(m + 1, n);
      }
    });
    appliquer();
  }
  function appliquer() {
    touches.forEach((k, m) => {
      const t = etiq.get(m) || "";
      const s = k.querySelector(".k-touche"); if (s.textContent !== t) s.textContent = t;
      k.classList.toggle("hors", !!gam && !gam.has(((m % 12) + 12) % 12));
      k.classList.toggle("dans", !!gam && gam.has(((m % 12) + 12) % 12));
      k.classList.toggle("tonique", !!gam && gam.tonique === ((m % 12) + 12) % 12);
      if (cpt.a(m)) k.classList.add("on");
    });
  }
  const stop = opts.mini ? null : brancherPointeur(clavier, (x, y) => {
    const k = sous(clavier, x, y);
    if (!k || k.classList.contains("hors")) return null;
    const m = +k.dataset.midi;
    return { cle: m, midis: [m], vel: velY(k, y) };
  }, opts.joueur, true);

  let actifsDeco = 0;
  const v = {
    racine,
    allumer(m, couleur, vel) {
      cpt.plus(m);
      const k = touches.get(m);
      if (k) { k.style.setProperty("--c", couleur || inst.couleur); k.classList.add("on"); }
      if (deco) { actifsDeco++; deco.jouer(true, couleur || inst.couleur, m, vel); }
    },
    eteindre(m) {
      if (cpt.moins(m) === 0) { const k = touches.get(m); if (k) k.classList.remove("on"); }
      if (deco) { actifsDeco = Math.max(0, actifsDeco - 1); if (!actifsDeco) deco.jouer(false); }
    },
    toutEteindre() { cpt.vider(); touches.forEach(k => k.classList.remove("on")); actifsDeco = 0; if (deco) deco.jouer(false); },
    etiquettes(map) { etiq = map || new Map(); appliquer(); },
    gamme(g) { gam = g; appliquer(); },
    octave(o) { opts.octave = o; construire(); },
    redimensionner() { construire(); },
    detruire() { if (stop) stop(); racine.remove(); },
    plage: () => plage,
  };
  requestAnimationFrame(construire);
  construire();
  return v;
}

// décor au-dessus du clavier selon l'instrument (tirettes de l'orgue, trompette, flûte, écran du synthé…)
function decoPeau(inst) {
  const p = inst.peau;
  if (p === "piano") {
    const r = el("div", "deco deco-piano");
    r.innerHTML = '<div class="deco-marque">ORCHESTRE <small>GRAND</small></div><div class="deco-pupitre"></div>';
    return { racine: r, jouer(on) { r.classList.toggle("vit", !!on); } };
  }
  if (p === "orgue") {
    const r = el("div", "deco deco-orgue");
    const coul = ["brun", "brun", "blanc", "blanc", "noir", "blanc", "noir", "noir", "blanc"];
    const tir = [];
    coul.forEach((c, i) => { const t = el("div", "tirette " + c); t.style.setProperty("--h", [8, 8, 6, 4, 0, 3, 0, 2, 1][i] / 8); r.appendChild(t); tir.push(t); });
    const lum = el("div", "deco-lampe"); r.appendChild(lum);
    return { racine: r, jouer(on, c) { r.classList.toggle("vit", !!on); if (on) r.style.setProperty("--c", c); } };
  }
  if (p === "epiano") {
    const r = el("div", "deco deco-epiano");
    r.innerHTML = '<span class="bouton-rond"></span><span class="bouton-rond"></span><span class="bouton-rond"></span><b>ÉLECTRIQUE 73</b><span class="led"></span>';
    return { racine: r, jouer(on) { r.classList.toggle("vit", !!on); } };
  }
  if (p === "lead") {
    const r = el("div", "deco deco-lead");
    const cv = el("canvas", "ecran"); r.appendChild(cv);
    const b = el("b", "", "LEAD ⚡ SYNTH"); r.appendChild(b);
    let on = false, f = 440, raf = 0, coul = inst.couleur;
    const dessiner = t => {
      const w = cv.clientWidth, h = cv.clientHeight; if (!w) { raf = 0; return; }
      if (cv.width !== w) { cv.width = w; cv.height = h; }
      const g = cv.getContext("2d"); g.clearRect(0, 0, w, h);
      g.strokeStyle = coul; g.lineWidth = 2; g.shadowColor = coul; g.shadowBlur = 8; g.beginPath();
      const amp = on ? h * 0.36 : h * 0.03, per = clamp(9000 / f, 10, 70);
      for (let x = 0; x <= w; x += 2) { const ph = ((x + t / 8) / per) % 1; g.lineTo(x, h / 2 + amp * (ph * 2 - 1)); }
      g.stroke();
      raf = on ? requestAnimationFrame(dessiner) : 0;
    };
    return { racine: r, jouer(o, c, m) { on = !!o; if (c) coul = c; if (m) f = 440 * Math.pow(2, (m - 69) / 12); r.classList.toggle("vit", on); if (!raf) raf = requestAnimationFrame(dessiner); } };
  }
  if (p === "trompette" || p === "flute") {
    const r = el("div", "deco deco-" + p);
    const s = svg("svg", { viewBox: p === "trompette" ? "0 0 300 70" : "0 0 300 40", "aria-hidden": "true" }, r);
    if (p === "trompette") {
      svg("path", { d: "M20 34h150M20 42h150", class: "tube" }, s);
      svg("path", { d: "M60 30 v-14 h70 v14 M70 46 v12 h60 v-12", class: "tube fin" }, s);
      [95, 110, 125].forEach(x => { svg("rect", { x: x - 4, y: 10, width: 8, height: 22, rx: 2, class: "piston" }, s); svg("circle", { cx: x, cy: 9, r: 5, class: "piston-t" }, s); });
      svg("path", { d: "M170 30 Q230 28 280 4 L280 66 Q230 42 170 46 Z", class: "pavillon" }, s);
      svg("rect", { x: 6, y: 33, width: 16, height: 10, rx: 3, class: "embouchure" }, s);
    } else {
      svg("rect", { x: 10, y: 14, width: 280, height: 12, rx: 6, class: "tube" }, s);
      for (let i = 0; i < 9; i++) svg("circle", { cx: 80 + i * 22, cy: 20, r: 5, class: "cle" }, s);
      svg("ellipse", { cx: 40, cy: 20, rx: 7, ry: 4, class: "embouchure" }, s);
    }
    return { racine: r, jouer(on, c) { r.classList.toggle("vit", !!on); if (on) r.style.setProperty("--c", c); } };
  }
  return null;
}

// ================================================================ MANCHE (guitare, basse) et VIOLON (avec archet)
const INCRUST = [3, 5, 7, 9, 12, 15, 17, 19, 21];
function vueManche(hote, inst, opts) {
  const violon = inst.vue === "violon";
  const racine = el("div", "vue vue-manche " + (violon ? "est-violon" : "est-" + inst.id) + (opts.mini ? " mini" : ""));
  const manche = el("div", "manche");
  racine.appendChild(manche);
  hote.appendChild(racine);
  const cordes = inst.cordes, NC = cordes.length, cases = inst.cases;
  // position x (0..1) des frettes, espacement réel un peu resserré
  const xBois = violon ? 0.66 : 1;               // le violon garde la droite pour la caisse et l'archet
  const x0 = 0.055 * xBois;
  const fx = k => x0 + (1 - x0) * xBois * (1 - Math.pow(2, -k / 15)) / (1 - Math.pow(2, -cases / 15));
  const bois = el("div", "bois"); bois.style.width = (xBois * 100) + "%"; manche.appendChild(bois);
  if (!violon) {
    for (let k = 1; k <= cases; k++) { const f = el("div", "frette"); f.style.left = (fx(k) * 100) + "%"; manche.appendChild(f); }
    INCRUST.filter(k => k <= cases).forEach(k => {
      const xm = (fx(k - 1) + fx(k)) / 2 * 100;
      (k === 12 ? [30, 70] : [50]).forEach(y => { const d = el("div", "incrust"); d.style.left = xm + "%"; d.style.top = y + "%"; manche.appendChild(d); });
    });
  } else {
    [2, 4, 5, 7, 9, 12].forEach(k => { const d = el("div", "repere"); d.style.left = (fx(k) * 100) + "%"; manche.appendChild(d); });
  }
  const sillet = el("div", "sillet"); sillet.style.left = (x0 * 100) + "%"; manche.appendChild(sillet);
  if (violon) {
    const caisse = el("div", "caisse");
    caisse.innerHTML = '<svg viewBox="0 0 200 160" aria-hidden="true"><path class="corps" d="M8 80C8 40 30 14 62 16c18 1 24 14 38 14s20-13 38-14c32-2 54 24 54 64s-22 66-54 64c-18-1-24-14-38-14s-20 13-38 14C30 146 8 120 8 80Z"/><path class="ouie" d="M70 48c-8 10 8 18 0 30s8 22 0 34M130 48c8 10-8 18 0 30s-8 22 0 34"/><rect class="chevalet" x="96" y="40" width="9" height="80" rx="3"/></svg>';
    manche.appendChild(caisse);
  }
  // cordes (la plus aiguë en haut) et cases cliquables
  const lignes = [], cellules = new Map();         // "c:k" -> cellule
  const yCorde = s => (NC - 1 - s + 0.5) / NC * 100;
  cordes.forEach((ouv, s) => {
    const ligne = el("div", "corde"); ligne.style.top = yCorde(s) + "%";
    ligne.style.setProperty("--ep", (violon ? 1.2 + (NC - 1 - s) * 0.35 : inst.id === "basse" ? 2.2 + (NC - 1 - s) * 0.7 : 1 + (NC - 1 - s) * 0.45) + "px");
    ligne.style.right = violon ? "4%" : "0";
    const vib = el("i"); ligne.appendChild(vib);
    manche.appendChild(ligne); lignes.push(ligne);
    for (let k = 0; k <= cases; k++) {
      const c = el("div", "case"); c.dataset.midi = ouv + k; c.dataset.corde = s; c.dataset.k = k;
      const g = k === 0 ? 0 : fx(k - 1), d = k === 0 ? x0 : fx(k);
      c.style.left = (k === 0 ? 0 : g * 100) + "%"; c.style.width = ((d - (k === 0 ? 0 : g)) * 100) + "%";
      c.style.top = ((NC - 1 - s) / NC * 100) + "%"; c.style.height = (100 / NC) + "%";
      const doigt = el("span", "doigt"); c.appendChild(doigt);
      c.appendChild(el("span", "c-touche"));
      manche.appendChild(c); cellules.set(s + ":" + k, c);
    }
  });
  let archet = null;
  if (violon) { archet = el("div", "archet"); archet.innerHTML = "<i></i>"; manche.appendChild(archet); }
  if (!opts.mini && !violon) {
    const nums = el("div", "numeros");
    [3, 5, 7, 9, 12, 15].filter(k => k <= cases).forEach(k => { const n = el("span", "", String(k)); n.style.left = ((fx(k - 1) + fx(k)) / 2 * 100) + "%"; nums.appendChild(n); });
    racine.appendChild(nums);
  }

  const occupe = new Map();            // corde -> { midi, k }
  const prefere = new Map();           // midi -> corde choisie au doigt
  function position(m, libre) {
    if (prefere.has(m)) { const s = prefere.get(m); if (m - cordes[s] >= 0 && m - cordes[s] <= cases) return { s, k: m - cordes[s] }; }
    let best = null, sc = 1e9;
    cordes.forEach((o, s) => {
      const k = m - o;
      if (k < 0 || k > cases) return;
      let v = k + (k > 9 ? 6 : 0) + (libre === false ? 0 : occupe.has(s) ? 50 : 0) + (violon ? 0 : s * 0.1);
      if (v < sc) { sc = v; best = { s, k }; }
    });
    if (!best) {                         // hors tessiture : la corde la plus proche, à la case la plus proche
      const s = m < cordes[0] ? 0 : NC - 1;
      best = { s, k: clamp(m - cordes[s], 0, cases), hors: true };
    }
    return best;
  }
  const cpt = compteur();
  let etiq = new Map(), gam = null;
  function majArchet() {
    if (!archet) return;
    const s = [...occupe.keys()];
    archet.classList.toggle("joue", s.length > 0);
    if (s.length) {
      const moy = s.reduce((a, b) => a + yCorde(b), 0) / s.length;
      archet.style.setProperty("--y", moy + "%");
      archet.style.setProperty("--c", occupe.get(s[0]).c);
      archet.style.setProperty("--incl", ((moy - 50) * -0.35) + "deg");
    }
  }
  const stop = opts.mini ? null : brancherPointeur(manche, (x, y) => {
    const c = sous(manche, x, y, ".case");
    if (!c || c.classList.contains("hors")) return null;
    const m = +c.dataset.midi, s = +c.dataset.corde;
    prefere.set(m, s);
    const r = c.getBoundingClientRect(), dy = Math.abs((y - r.top) / r.height - 0.5) * 2;
    return { cle: s + ":" + m, midis: [m], vel: Math.round(clamp(118 - dy * 50, 40, 127)) };
  }, opts.joueur, true);

  function appliquer() {
    cellules.forEach(c => {
      const m = +c.dataset.midi;
      c.classList.toggle("hors", !!gam && !gam.has(m % 12));
      c.classList.toggle("dans", !!gam && gam.has(m % 12));
      c.classList.toggle("tonique", !!gam && gam.tonique === m % 12);
      c.querySelector(".c-touche").textContent = "";
    });
    // l'étiquette d'une touche va sur la position que cette touche jouerait
    etiq.forEach((t, m) => { const p = position(m, false); if (p.hors) return; const c = cellules.get(p.s + ":" + p.k); if (c) c.querySelector(".c-touche").textContent = t; });
  }
  const v = {
    racine,
    allumer(m, couleur, vel) {
      cpt.plus(m);
      const p = position(m);
      const ancien = occupe.get(p.s);
      if (ancien && ancien.midi !== m) { const c = cellules.get(p.s + ":" + ancien.k); if (c) c.classList.remove("on"); }
      const col = couleur || inst.couleur;
      occupe.set(p.s, { midi: m, k: p.k, c: col });
      const c = cellules.get(p.s + ":" + p.k);
      if (c) { c.style.setProperty("--c", col); c.classList.add("on"); }
      const l = lignes[p.s];
      l.style.setProperty("--c", col);
      l.style.setProperty("--amp", (0.8 + (vel || 100) / 127 * 2.2) + "px");
      l.style.setProperty("--dep", (fx(p.k) * 100) + "%");
      l.classList.remove("vibre"); void l.offsetWidth; l.classList.add("vibre");
      majArchet();
    },
    eteindre(m) {
      if (cpt.moins(m) > 0) return;
      prefere.delete(m);
      occupe.forEach((o, s) => {
        if (o.midi !== m) return;
        occupe.delete(s);
        const c = cellules.get(s + ":" + o.k); if (c) c.classList.remove("on");
        lignes[s].classList.remove("vibre");
      });
      majArchet();
    },
    toutEteindre() {
      cpt.vider(); occupe.clear(); prefere.clear();
      cellules.forEach(c => c.classList.remove("on")); lignes.forEach(l => l.classList.remove("vibre")); majArchet();
    },
    etiquettes(map) { etiq = map || new Map(); appliquer(); },
    gamme(g) { gam = g; appliquer(); },
    octave() { }, redimensionner() { },
    detruire() { if (stop) stop(); racine.remove(); },
  };
  return v;
}

// ================================================================ BATTERIE (kit vu de face)
function vueBatterie(hote, inst, opts) {
  const racine = el("div", "vue vue-batterie" + (opts.mini ? " mini" : ""));
  const s = svg("svg", { viewBox: "0 0 640 380", class: "kit", role: "img", "aria-label": "Batterie : clique sur les fûts et les cymbales" }, racine);
  hote.appendChild(racine);
  const defs = svg("defs", {}, s);
  defs.innerHTML = `
    <radialGradient id="gPeau" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fbfaf6"/><stop offset=".7" stop-color="#e5e1d6"/><stop offset="1" stop-color="#bdb6a6"/></radialGradient>
    <linearGradient id="gFut" x1="0" x2="1"><stop offset="0" stop-color="#3b0d4f"/><stop offset=".35" stop-color="#9d2fbf"/><stop offset=".55" stop-color="#d36df0"/><stop offset="1" stop-color="#3b0d4f"/></linearGradient>
    <linearGradient id="gCymb" x1="0" x2="1"><stop offset="0" stop-color="#6b4f12"/><stop offset=".3" stop-color="#e9c46a"/><stop offset=".5" stop-color="#fff1b8"/><stop offset=".7" stop-color="#d4a73c"/><stop offset="1" stop-color="#6b4f12"/></linearGradient>
    <linearGradient id="gChrome" x1="0" x2="1"><stop offset="0" stop-color="#555"/><stop offset=".5" stop-color="#eee"/><stop offset="1" stop-color="#555"/></linearGradient>
    <radialGradient id="gGc" cx=".5" cy=".45" r=".6"><stop offset="0" stop-color="#1b0a26"/><stop offset=".85" stop-color="#12061b"/><stop offset="1" stop-color="#2d0e3d"/></radialGradient>`;
  const sol = svg("ellipse", { cx: 320, cy: 368, rx: 300, ry: 12, class: "sol" }, s);
  const pieces = new Map();                  // midi -> { g, type }
  const pied = (x1, y1, x2, y2) => svg("line", { x1, y1, x2, y2, class: "pied" }, s);
  function cymbale(midi, cx, cy, rx, nom, extra) {
    pied(cx, cy, cx, 362); pied(cx, 362, cx - 26, 372); pied(cx, 362, cx + 26, 372);
    const g = svg("g", { class: "piece cymbale", "data-midi": midi }, s);
    svg("ellipse", { cx, cy, rx, ry: rx * 0.17, fill: "url(#gCymb)", class: "metal" }, g);
    svg("ellipse", { cx, cy: cy - 2, rx: rx * 0.18, ry: rx * 0.05, class: "cloche" }, g);
    svg("ellipse", { cx, cy, rx: rx + 6, ry: rx * 0.17 + 14, class: "zone" }, g);
    pieces.set(midi, { g, type: "cymbale", nom, cx, cy, extra });
    return g;
  }
  function fut(midi, cx, cy, r, h, nom) {
    const g = svg("g", { class: "piece fut", "data-midi": midi }, s);
    svg("rect", { x: cx - r, y: cy, width: r * 2, height: h, rx: 4, fill: "url(#gFut)", class: "coque" }, g);
    svg("ellipse", { cx, cy: cy + h, rx: r, ry: r * 0.22, class: "bas-fut" }, g);
    svg("ellipse", { cx, cy, rx: r, ry: r * 0.3, fill: "url(#gPeau)", class: "peau" }, g);
    svg("ellipse", { cx, cy, rx: r, ry: r * 0.3, class: "cercle" }, g);
    for (let i = 0; i < 4; i++) svg("rect", { x: cx - r + 6 + i * (2 * r - 16) / 3, y: cy + 6, width: 4, height: h - 10, rx: 2, class: "tirant" }, g);
    svg("rect", { x: cx - r - 8, y: cy - r * 0.3 - 8, width: 2 * r + 16, height: h + r * 0.6 + 16, rx: 10, class: "zone" }, g);
    pieces.set(midi, { g, type: "fut", nom, cx, cy });
    return g;
  }
  // derrière : cymbales hautes
  cymbale(49, 150, 70, 92, "Crash");
  cymbale(51, 500, 84, 98, "Ride");
  cymbale(52, 590, 168, 48, "China");
  // charley : deux cymbales ; en haut = ouvert, en bas = fermé
  pied(62, 176, 62, 362); pied(62, 362, 36, 372); pied(62, 362, 88, 372);
  const ch = svg("g", { class: "piece cymbale charley", "data-midi": 46 }, s);
  svg("ellipse", { cx: 62, cy: 168, rx: 56, ry: 9, fill: "url(#gCymb)", class: "metal haut" }, ch);
  svg("ellipse", { cx: 62, cy: 162, rx: 62, ry: 16, class: "zone" }, ch);
  pieces.set(46, { g: ch, type: "cymbale", nom: "Charley ouvert", cx: 62, cy: 168 });
  const chf = svg("g", { class: "piece cymbale charley-bas", "data-midi": 42 }, s);
  svg("ellipse", { cx: 62, cy: 184, rx: 56, ry: 9, fill: "url(#gCymb)", class: "metal" }, chf);
  svg("ellipse", { cx: 62, cy: 190, rx: 62, ry: 16, class: "zone" }, chf);
  pieces.set(42, { g: chf, type: "cymbale", nom: "Charley fermé", cx: 62, cy: 184 });
  // toms sur la grosse caisse, tom basse, caisse claire
  pied(255, 170, 300, 215); pied(385, 175, 340, 215);
  fut(48, 245, 120, 46, 46, "Tom aigu");
  fut(45, 395, 122, 52, 50, "Tom médium");
  pied(500, 340, 480, 372); pied(578, 340, 598, 372);
  fut(41, 540, 250, 62, 96, "Tom basse");
  // grosse caisse vue de face
  const gc = svg("g", { class: "piece fut gc", "data-midi": 36 }, s);
  svg("circle", { cx: 320, cy: 268, r: 98, fill: "url(#gFut)", class: "coque" }, gc);
  svg("circle", { cx: 320, cy: 268, r: 86, fill: "url(#gGc)", class: "peau-av" }, gc);
  svg("circle", { cx: 320, cy: 268, r: 52, class: "logo-rond" }, gc);
  const txt = svg("text", { x: 320, y: 274, "text-anchor": "middle", class: "logo" }, gc); txt.textContent = "ORCHESTRE";
  for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; svg("circle", { cx: 320 + Math.cos(a) * 92, cy: 268 + Math.sin(a) * 92, r: 3.5, class: "tirant" }, gc); }
  svg("circle", { cx: 320, cy: 268, r: 100, class: "zone" }, gc);
  pieces.set(36, { g: gc, type: "gc", nom: "Grosse caisse", cx: 320, cy: 268 });
  pied(180, 330, 160, 372); pied(180, 330, 200, 372);
  fut(38, 180, 262, 56, 48, "Caisse claire");
  // pads en plus : clap et cercle
  [[39, 594, 330, "Clap"], [37, 82, 330, "Cercle"]].forEach(([m, x, y, nom]) => {
    const g = svg("g", { class: "piece pad-rond", "data-midi": m }, s);
    svg("rect", { x: x - 34, y: y - 20, width: 68, height: 40, rx: 12, class: "pad-fond" }, g);
    const t = svg("text", { x, y: y + 5, "text-anchor": "middle", class: "pad-txt" }, g); t.textContent = nom;
    pieces.set(m, { g, type: "pad", nom, cx: x, cy: y });
  });
  // étiquettes des touches
  const badges = new Map();
  if (!opts.mini) KIT.forEach(k => {
    const p = pieces.get(k.midi); if (!p) return;
    const pos = { 49: [70, 40], 51: [590, 60], 52: [604, 130], 46: [16, 150], 42: [16, 198], 48: [245, 88], 45: [395, 90], 41: [540, 222], 36: [320, 200], 38: [180, 232], 39: [550, 330], 37: [126, 330] }[k.midi];
    const g = svg("g", { class: "badge" }, s);
    svg("rect", { x: pos[0] - 11, y: pos[1] - 11, width: 22, height: 22, rx: 6 }, g);
    const t = svg("text", { x: pos[0], y: pos[1] + 5, "text-anchor": "middle" }, g);
    badges.set(k.midi, t);
  });
  const majBadges = () => KIT.forEach(k => { const t = badges.get(k.midi); if (t) t.textContent = etiquette(k.code); });
  majBadges();
  const titres = new Map();
  pieces.forEach((p, m) => { const t = svg("title", {}, p.g); t.textContent = p.nom; titres.set(m, t); });

  const stop = opts.mini ? null : brancherPointeur(s, (x, y) => {
    const e = document.elementFromPoint(x, y);
    const g = e && e.closest(".piece");
    if (!g || !s.contains(g)) return null;
    const m = +g.dataset.midi, p = pieces.get(m);
    // vélocité : plus on tape au centre, plus c'est fort
    const r = g.getBoundingClientRect(), dx = (x - (r.left + r.width / 2)) / (r.width / 2), dy = (y - (r.top + r.height / 2)) / (r.height / 2);
    const d = clamp(Math.hypot(dx, dy), 0, 1);
    return { cle: m, midis: [m], vel: Math.round(clamp(127 - d * 62, 40, 127)) };
  }, opts.joueur, false);

  const on = new Map();
  function frapper(m, couleur, vel) {
    const mm = pieces.has(m) ? m : KIT_ALIAS[m];
    const p = pieces.get(mm); if (!p) return;
    const g = p.g, f = (vel || 100) / 127;
    g.style.setProperty("--c", couleur || inst.couleur);
    g.classList.add("on");
    clearTimeout(on.get(mm)); on.set(mm, setTimeout(() => g.classList.remove("on"), 170));
    if (reduit()) return;
    if (p.type === "cymbale") {
      const a = 3 + f * 7;
      anime(g, [{ transform: "rotate(0deg)" }, { transform: `rotate(${-a}deg)` }, { transform: `rotate(${a * 0.6}deg)` }, { transform: `rotate(${-a * 0.3}deg)` }, { transform: "rotate(0deg)" }],
        { duration: m === 42 ? 220 : 700, easing: "ease-out" });
      if (mm === 46) anime(g, [{ translate: "0 -4px" }, { translate: "0 0" }], { duration: 300 });
    } else if (p.type === "gc") {
      anime(g, [{ transform: "scale(1)" }, { transform: `scale(${1 + 0.035 * f})` }, { transform: "scale(1)" }], { duration: 160, easing: "ease-out" });
    } else {
      anime(g, [{ transform: "translateY(0) scale(1)" }, { transform: `translateY(${2 + f * 3}px) scale(${1 - 0.025 * f})` }, { transform: "translateY(0) scale(1)" }], { duration: 150, easing: "ease-out" });
    }
  }
  const v = {
    racine,
    allumer(m, couleur, vel) { frapper(m, couleur, vel); },
    eteindre() { }, toutEteindre() { pieces.forEach(p => p.g.classList.remove("on")); },
    etiquettes(map) { majBadges(); s.classList.toggle("sans-badges", !(map && map.size)); }, gamme() { }, octave() { }, redimensionner() { },
    detruire() { if (stop) stop(); racine.remove(); },
  };
  return v;
}

// ================================================================ PADS d'accords (nappe) + petit clavier
const DEG = ["I", "II", "III", "IV", "V", "VI", "VII", "I"];
function accordsDe(ton) {
  const g = GAMMES[ton.mode], bem = armure(ton) < 0, res = [];
  const note = d => ton.tonique + g[d % 7] + 12 * Math.floor(d / 7);
  for (const sept of [false, true]) for (let d = 0; d < 8; d++) {
    const base = 48 + note(d);
    const iv = [0, 2, 4].concat(sept ? [6] : []).map(k => 48 + note(d + k));
    // voix serrées autour du do central
    let midis = iv.map(m => m);
    while (midis[0] < 53) midis = midis.map(m => m + 12);
    while (midis[0] > 64) midis = midis.map(m => m - 12);
    const t3 = (note(d + 2) - note(d) + 24) % 12, t5 = (note(d + 4) - note(d) + 24) % 12;
    const qual = t3 === 4 ? (t5 === 8 ? "aug" : "") : (t5 === 6 ? "dim" : "m");
    let nom = nomClasse(base % 12, bem) + (qual === "m" ? "m" : qual === "dim" ? "°" : qual === "aug" ? "+" : "");
    if (sept) { const t7 = (note(d + 6) - note(d) + 24) % 12; nom += t7 === 11 ? "7M" : "7"; }
    const deg = qual === "m" || qual === "dim" ? DEG[d].toLowerCase() : DEG[d];
    res.push({ nom, deg: deg + (sept ? "7" : ""), midis: midis.concat(d === 7 ? [] : []), basse: midis[0] - 12, sept });
  }
  return res;
}
function vuePads(hote, inst, opts) {
  const racine = el("div", "vue vue-pads");
  const grille = el("div", "pads");
  racine.appendChild(grille);
  const sousHote = el("div", "pads-clavier");
  racine.appendChild(sousHote);
  hote.appendChild(racine);
  const clav = vuePiano(sousHote, Object.assign({}, inst, { peau: "nappe" }), { mini: false, compact: true, octave: 3, plage: [48, 83], joueur: opts.joueur });
  let accords = [], etiq = false;
  const cpt = compteur();
  function construire() {
    accords = accordsDe(opts.ton || { tonique: 0, mode: "majeur" });
    grille.replaceChildren();
    accords.forEach((a, i) => {
      const p = el("div", "pad" + (a.sept ? " sept" : ""));
      p.dataset.i = i;
      p.append(el("b", "", a.nom), el("small", "", a.deg), el("span", "p-touche", etiq ? etiquette((a.sept ? RANGEE_HAUTE : BLANCHES)[i % 8]) : ""));
      grille.appendChild(p);
      a.el = p;
    });
  }
  construire();
  const stop = brancherPointeur(grille, (x, y) => {
    const p = sous(grille, x, y, ".pad");
    if (!p) return null;
    const a = accords[+p.dataset.i];
    return { cle: p.dataset.i, midis: a.midis, vel: velY(p, y) };
  }, opts.joueur, false);
  function majPads() {
    const pcs = new Set(cpt.cles().map(m => m % 12));
    accords.forEach(a => {
      const ok = pcs.size >= 2 && a.midis.every(m => pcs.has(m % 12));
      a.el.classList.toggle("on", ok);
    });
  }
  const v = {
    racine, accords: () => accords,
    allumer(m, couleur, vel) { cpt.plus(m); racine.style.setProperty("--c", couleur || inst.couleur); clav.allumer(m, couleur, vel); majPads(); },
    eteindre(m) { cpt.moins(m); clav.eteindre(m); majPads(); },
    toutEteindre() { cpt.vider(); clav.toutEteindre(); majPads(); },
    etiquettes(map) { etiq = !!map && map.size > 0; construire(); majPads(); clav.etiquettes(new Map()); },
    gamme(g) { clav.gamme(g); },
    ton(t) { opts.ton = t; construire(); majPads(); },
    octave() { }, redimensionner() { clav.redimensionner(); },
    detruire() { stop(); clav.detruire(); racine.remove(); },
  };
  return v;
}

// ================================================================ LAMES (marimba)
function vueLames(hote, inst, opts) {
  const racine = el("div", "vue vue-lames" + (opts.mini ? " mini" : ""));
  const cadre = el("div", "lames");
  racine.appendChild(cadre);
  hote.appendChild(racine);
  const lames = new Map(), cpt = compteur();
  let plage = null, etiq = new Map(), gam = null;
  function construire() {
    const p = plageBlanches(opts, cadre.clientWidth || hote.clientWidth || 800, 10, 30, 44);
    if (plage && p[0] === plage[0] && p[1] === plage[1]) return;
    plage = p;
    cadre.replaceChildren(); lames.clear();
    const bl = []; for (let m = p[0]; m <= p[1]; m++) if (!estNoire(m)) bl.push(m);
    const N = bl.length, lb = 100 / N;
    const haut = m => 100 - 42 * (m - p[0]) / Math.max(1, p[1] - p[0]);       // les graves sont plus longues
    bl.forEach((m, i) => {
      const t = el("div", "tube"); t.style.left = (i * lb + lb * 0.3) + "%"; t.style.width = (lb * 0.4) + "%"; t.style.height = (haut(m) * 0.32) + "%";
      cadre.appendChild(t);
      const l = el("div", "lame blanche"); l.dataset.midi = m;
      l.style.left = (i * lb + lb * 0.06) + "%"; l.style.width = (lb * 0.88) + "%"; l.style.height = (haut(m) * 0.5) + "%";
      if (m % 12 === 0) l.appendChild(el("span", "k-nom", nomNote(m)));
      l.appendChild(el("span", "k-touche"));
      cadre.appendChild(l); lames.set(m, l);
      if (i < N - 1 && estNoire(m + 1)) {
        const n = el("div", "lame noire"); n.dataset.midi = m + 1;
        n.style.left = ((i + 1) * lb - lb * 0.4) + "%"; n.style.width = (lb * 0.8) + "%"; n.style.height = (haut(m + 1) * 0.36) + "%";
        n.appendChild(el("span", "k-touche"));
        cadre.appendChild(n); lames.set(m + 1, n);
      }
    });
    appliquer();
  }
  function appliquer() {
    lames.forEach((l, m) => {
      l.querySelector(".k-touche").textContent = etiq.get(m) || "";
      l.classList.toggle("hors", !!gam && !gam.has(m % 12));
      l.classList.toggle("dans", !!gam && gam.has(m % 12));
      l.classList.toggle("tonique", !!gam && gam.tonique === m % 12);
      if (cpt.a(m)) l.classList.add("on");
    });
  }
  const stop = opts.mini ? null : brancherPointeur(cadre, (x, y) => {
    const l = sous(cadre, x, y, ".lame");
    if (!l || l.classList.contains("hors")) return null;
    const m = +l.dataset.midi, r = l.getBoundingClientRect(), d = Math.abs((y - r.top) / r.height - 0.5) * 2;
    return { cle: m, midis: [m], vel: Math.round(clamp(122 - d * 60, 35, 127)) };
  }, opts.joueur, true);
  const v = {
    racine,
    allumer(m, couleur, vel) {
      cpt.plus(m);
      const l = lames.get(m); if (!l) return;
      l.style.setProperty("--c", couleur || inst.couleur); l.classList.add("on");
      if (!reduit()) anime(l, [{ transform: "translateY(0)" }, { transform: `translateY(${1.5 + (vel || 100) / 127 * 3}px)` }, { transform: "translateY(0)" }], { duration: 140, easing: "ease-out" });
    },
    eteindre(m) { if (cpt.moins(m) === 0) { const l = lames.get(m); if (l) l.classList.remove("on"); } },
    toutEteindre() { cpt.vider(); lames.forEach(l => l.classList.remove("on")); },
    etiquettes(map) { etiq = map || new Map(); appliquer(); },
    gamme(g) { gam = g; appliquer(); },
    octave(o) { opts.octave = o; construire(); },
    redimensionner() { construire(); },
    detruire() { if (stop) stop(); racine.remove(); },
  };
  requestAnimationFrame(construire);
  construire();
  return v;
}

// ================================================================ HARPE (cordes verticales, glissando)
function vueHarpe(hote, inst, opts) {
  const racine = el("div", "vue vue-harpe" + (opts.mini ? " mini" : ""));
  const cadre = el("div", "harpe");
  racine.appendChild(cadre);
  hote.appendChild(racine);
  const cordes = new Map(), cpt = compteur();
  let plage = null, etiq = new Map(), gam = null;
  function construire() {
    const p = plageBlanches(opts, cadre.clientWidth || hote.clientWidth || 800, 12, 36, 30);
    if (plage && p[0] === plage[0] && p[1] === plage[1]) return;
    plage = p;
    cadre.replaceChildren(); cordes.clear();
    cadre.insertAdjacentHTML("beforeend", '<svg class="h-cadre" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true"><path d="M2 98 L2 14 Q30 -4 58 12 Q80 26 98 20 L98 26 Q80 34 58 22 Q30 6 6 22 L6 98 Z"/><rect x="0" y="94" width="100" height="6" rx="2"/></svg>');
    const bl = []; for (let m = p[0]; m <= p[1]; m++) if (!estNoire(m)) bl.push(m);
    const N = bl.length;
    bl.forEach((m, i) => {
      const x = 9 + (i + 0.5) / N * 88;
      // le haut des cordes suit la console courbe
      const u = (x - 6) / 92, yh = 20 + 6 * Math.sin(u * Math.PI * 1.6) + (1 - u) * 4;
      const z = el("div", "h-zone"); z.dataset.midi = m;
      z.style.left = (9 + i / N * 88) + "%"; z.style.width = (88 / N) + "%";
      const c = el("div", "h-corde" + (m % 12 === 0 ? " do" : m % 12 === 5 ? " fa" : ""));
      c.style.top = yh + "%"; c.style.setProperty("--ep", (2.6 - 1.6 * i / N) + "px");
      c.appendChild(el("i"));
      z.appendChild(c);
      if (m % 12 === 0) z.appendChild(el("span", "k-nom", nomNote(m)));
      z.appendChild(el("span", "k-touche"));
      cadre.appendChild(z); cordes.set(m, z);
    });
    appliquer();
  }
  // une note noire fait vibrer la corde blanche du dessous (pédale de dièse)
  const blanche = m => (estNoire(m) ? m - 1 : m);
  function appliquer() {
    cordes.forEach((z, m) => {
      z.querySelector(".k-touche").textContent = etiq.get(m) || "";
      z.classList.toggle("hors", !!gam && !gam.has(m % 12));
      z.classList.toggle("tonique", !!gam && gam.tonique === m % 12);
    });
  }
  const stop = opts.mini ? null : brancherPointeur(cadre, (x, y) => {
    const z = sous(cadre, x, y, ".h-zone");
    if (!z || z.classList.contains("hors")) return null;
    const m = +z.dataset.midi;
    return { cle: m, midis: [m], vel: velY(z, y, true) };
  }, opts.joueur, true);
  const v = {
    racine,
    allumer(m, couleur, vel) {
      cpt.plus(m);
      const z = cordes.get(blanche(m)); if (!z) return;
      const c = z.firstChild;
      z.style.setProperty("--c", couleur || inst.couleur);
      z.style.setProperty("--amp", (1 + (vel || 100) / 127 * 2.5) + "px");
      z.classList.toggle("diese", estNoire(m));
      z.classList.add("on");
      c.classList.remove("vibre"); void c.offsetWidth; c.classList.add("vibre");
    },
    eteindre(m) {
      if (cpt.moins(m) > 0) return;
      const z = cordes.get(blanche(m)); if (!z) return;
      if (!cpt.a(blanche(m)) && !cpt.a(blanche(m) + 1)) { z.classList.remove("on", "diese"); z.firstChild.classList.remove("vibre"); }
    },
    toutEteindre() { cpt.vider(); cordes.forEach(z => { z.classList.remove("on", "diese"); z.firstChild.classList.remove("vibre"); }); },
    etiquettes(map) { etiq = map || new Map(); appliquer(); },
    gamme(g) { gam = g; appliquer(); },
    octave(o) { opts.octave = o; construire(); },
    redimensionner() { construire(); },
    detruire() { if (stop) stop(); racine.remove(); },
  };
  requestAnimationFrame(construire);
  construire();
  return v;
}

export function creerVue(hote, inst, opts) {
  opts = Object.assign({ joueur: { appuyer() { }, relacher() { } } }, opts);
  if (inst.vue === "manche" || inst.vue === "violon") return vueManche(hote, inst, opts);
  if (inst.vue === "batterie") return vueBatterie(hote, inst, opts);
  if (inst.vue === "pads") return opts.mini ? vuePiano(hote, Object.assign({}, inst, { peau: "nappe" }), opts) : vuePads(hote, inst, opts);
  if (inst.vue === "lames") return vueLames(hote, inst, opts);
  if (inst.vue === "harpe") return vueHarpe(hote, inst, opts);
  return vuePiano(hote, inst, opts);
}
