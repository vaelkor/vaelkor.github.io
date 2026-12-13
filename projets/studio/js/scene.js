// Studio — les 4 applis en direct (iframes), voyants, onglets, plein écran, câbles animés
import { $, el, LES4, nomApp, iconeApp, couleurApp, preparerToile } from "./outils.js";

const ROLES = { partition: "Guitares et basse", beatforge: "Batterie", sillon: "Mixage", orchestre: "Tes instruments" };
const ATTENTES = {
  partition: "Python se charge : ça peut prendre jusqu'à une minute la première fois.",
  beatforge: "La boîte à rythmes prépare ses sons.",
  sillon: "Le studio de remix démarre.",
  orchestre: "Les instruments s'accordent.",
};
const NOEUDS = ["partition", "beatforge", "sillon", "orchestre", "studio"];
const COURTS = { partition: "Partition", beatforge: "BeatForge", sillon: "Sillon", orchestre: "Orchestre", studio: "Studio" };
const SVG = {
  recharger: '<svg viewBox="0 0 24 24"><path d="M20 11a8 8 0 1 0-2.3 5.7"/><path d="M20 4v7h-7"/></svg>',
  agrandir: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7"/></svg>',
  reduire: '<svg viewBox="0 0 24 24"><path d="M10 4v6H4M14 20v-6h6M4 4l6 6M20 20l-6-6"/></svg>',
  ouvrir: '<svg viewBox="0 0 24 24"><path d="M14 4h6v6M20 4l-9 9"/><path d="M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg>',
};

export function monterScene({ surArrivee } = {}) {
  const Pont = window.Pont;
  const grille = $("#grille"), onglets = $("#onglets"), baie = $("#baie"), toile = $("#cables");
  const params = new URLSearchParams(location.search);
  // ?faux=/chemin/page.html : remplace les applis par une page de test (même site uniquement)
  const faux = params.get("faux");
  const fauxOk = !!faux && /^\/[\w\-/]+\.html$/.test(faux) && !faux.startsWith("//");
  const adresse = app => (fauxOk ? faux + "?app=" + app + "&studio=1" : "../" + Pont.APPS[app].dossier + "/?studio=1");
  const adresseSeule = app => (fauxOk ? faux + "?app=" + app : "../" + Pont.APPS[app].dossier + "/");

  const P = {};                    // app -> { panneau, iframe, voyant, info, attente, progres, onglet, chargeA }
  let ongletActif = "partition", agrandi = null, voile = null, enAvant = null;
  const modeOnglets = matchMedia("(max-width: 860px)");

  // ---------------------------------------------------------------- panneaux
  LES4.forEach(app => {
    const c = couleurApp(app);
    const pan = el("article", "panneau");
    pan.id = "pan-" + app; pan.dataset.app = app; pan.style.setProperty("--c", c);
    pan.setAttribute("aria-label", nomApp(app) + " en direct");
    const tete = el("header", "p-tete");
    const voy = el("span", "voyant"); voy.dataset.etat = "charge"; voy.setAttribute("role", "img"); voy.setAttribute("aria-label", "en chargement");
    const ic = el("span", "p-ic", iconeApp(app)); ic.setAttribute("aria-hidden", "true");
    const noms = el("div", "p-noms");
    const h = el("h3", "", nomApp(app));
    const info = el("span", "p-info", ROLES[app]);
    noms.append(h, info);
    const btns = el("div", "p-btns");
    const bRech = el("button", "p-bt"); bRech.type = "button"; bRech.innerHTML = SVG.recharger;
    bRech.title = "Recharger " + nomApp(app); bRech.setAttribute("aria-label", "Recharger " + nomApp(app));
    const bAgr = el("button", "p-bt"); bAgr.type = "button"; bAgr.innerHTML = SVG.agrandir;
    bAgr.title = "Agrandir en plein écran"; bAgr.setAttribute("aria-label", "Agrandir " + nomApp(app)); bAgr.setAttribute("aria-pressed", "false");
    const bOuv = el("a", "p-bt"); bOuv.innerHTML = SVG.ouvrir; bOuv.href = adresseSeule(app); bOuv.target = "_blank"; bOuv.rel = "noopener";
    bOuv.title = "Ouvrir dans un nouvel onglet"; bOuv.setAttribute("aria-label", "Ouvrir " + nomApp(app) + " dans un nouvel onglet");
    btns.append(bRech, bAgr, bOuv);
    tete.append(voy, ic, noms, btns);
    const prog = el("div", "p-progres"); prog.hidden = true;
    const progBarre = el("i"), progTxt = el("span");
    prog.append(progBarre, progTxt);
    prog.setAttribute("role", "status");
    const corps = el("div", "p-corps");
    const ifr = document.createElement("iframe");
    ifr.title = nomApp(app) + " (appli en direct)";
    ifr.setAttribute("allow", "autoplay; midi; fullscreen; clipboard-read; clipboard-write");
    const att = el("div", "p-attente");
    att.append(el("div", "anneau"), el("p", "", "Chargement de " + nomApp(app) + "…"), el("small", "", ATTENTES[app]));
    corps.append(ifr, att);
    pan.append(tete, prog, corps);
    grille.appendChild(pan);

    // onglet (téléphone)
    const og = el("button", "onglet"); og.type = "button"; og.style.setProperty("--c", c);
    og.id = "og-" + app; og.setAttribute("role", "tab"); og.setAttribute("aria-controls", pan.id);
    const ogVoy = el("span", "voyant"); ogVoy.dataset.etat = "charge"; ogVoy.setAttribute("aria-hidden", "true");
    og.append(ogVoy, el("span", "og-ic", iconeApp(app)), el("span", "nom", COURTS[app]));
    og.setAttribute("aria-label", nomApp(app));
    og.onclick = () => choisirOnglet(app, true);
    onglets.appendChild(og);

    const e = P[app] = { panneau: pan, iframe: ifr, voyant: voy, ogVoyant: ogVoy, info, attente: att, prog, progBarre, progTxt, onglet: og, bAgr, chargeA: 0, charge: false };
    ifr.addEventListener("load", () => {
      e.charge = true;
      setTimeout(() => att.classList.add("parti"), 350);
    });
    bRech.onclick = () => recharger(app);
    bAgr.onclick = () => basculerAgrandi(app);
    charger(app);
  });

  function charger(app) {
    const e = P[app];
    e.charge = false; e.chargeA = Date.now();
    e.attente.classList.remove("parti");
    e.iframe.src = adresse(app);
  }
  function ouvrirColis(app, id) {   // recharge l'appli en lui donnant un colis du Pont
    const e = P[app];
    e.charge = false; e.chargeA = Date.now();
    e.attente.classList.remove("parti");
    e.iframe.src = adresse(app) + "&pont=" + encodeURIComponent(id);
    majVoyants();
  }
  function recharger(app) {
    const e = P[app];
    e.charge = false; e.chargeA = Date.now();
    e.attente.classList.remove("parti");
    try { e.iframe.contentWindow.location.reload(); } catch (er) { e.iframe.src = adresse(app); }
    majVoyants();
  }

  // ---------------------------------------------------------------- onglets (téléphone)
  function choisirOnglet(app, focus) {
    ongletActif = app;
    LES4.forEach(a => {
      const sel = a === app;
      P[a].onglet.setAttribute("aria-selected", String(sel));
      P[a].onglet.tabIndex = sel ? 0 : -1;
      P[a].panneau.classList.toggle("visible", sel);
    });
    if (focus) P[app].onglet.focus();
    requestAnimationFrame(placer);
  }
  onglets.addEventListener("keydown", e => {
    const i = LES4.indexOf(ongletActif), n = LES4.length;
    let j = null;
    if (e.key === "ArrowRight") j = (i + 1) % n;
    else if (e.key === "ArrowLeft") j = (i + n - 1) % n;
    else if (e.key === "Home") j = 0;
    else if (e.key === "End") j = n - 1;
    if (j != null) { e.preventDefault(); choisirOnglet(LES4[j], true); }
  });
  function appliquerMode() {
    const tel = modeOnglets.matches;
    LES4.forEach(a => {
      const p = P[a].panneau;
      if (tel) { p.setAttribute("role", "tabpanel"); p.setAttribute("aria-labelledby", P[a].onglet.id); }
      else { p.removeAttribute("role"); p.removeAttribute("aria-labelledby"); }
    });
    choisirOnglet(ongletActif, false);
  }
  modeOnglets.addEventListener("change", appliquerMode);
  appliquerMode();

  // ---------------------------------------------------------------- plein écran
  function basculerAgrandi(app) {
    if (agrandi) {
      const a = agrandi; agrandi = null;
      P[a].panneau.classList.remove("agrandi");
      P[a].bAgr.innerHTML = SVG.agrandir; P[a].bAgr.setAttribute("aria-pressed", "false");
      P[a].bAgr.setAttribute("aria-label", "Agrandir " + nomApp(a)); P[a].bAgr.title = "Agrandir en plein écran";
      if (voile) { voile.remove(); voile = null; }
      document.body.classList.remove("un-agrandi");
      P[a].bAgr.focus();
      if (a === app) return;
    }
    agrandi = app;
    voile = el("div", "voile"); voile.onclick = () => basculerAgrandi(app);
    document.body.appendChild(voile);
    P[app].panneau.classList.add("agrandi");
    P[app].bAgr.innerHTML = SVG.reduire; P[app].bAgr.setAttribute("aria-pressed", "true");
    P[app].bAgr.setAttribute("aria-label", "Réduire " + nomApp(app)); P[app].bAgr.title = "Réduire (Échap)";
    document.body.classList.add("un-agrandi");
    P[app].bAgr.focus();
  }
  document.addEventListener("keydown", e => { if (e.key === "Escape" && agrandi) basculerAgrandi(agrandi); });

  // ---------------------------------------------------------------- voyants de présence
  function majVoyants() {
    const pres = Pont.presents();
    LES4.forEach(a => {
      const e = P[a];
      let etat, txt;
      if (pres[a]) { etat = "ok"; txt = "connectée au Pont"; }
      else if (!e.charge || Date.now() - e.chargeA < 45000) { etat = "charge"; txt = "en chargement"; }
      else { etat = "absente"; txt = "pas connectée au Pont"; }
      if (e.voyant.dataset.etat !== etat) {
        e.voyant.dataset.etat = etat; e.ogVoyant.dataset.etat = etat;
        e.voyant.setAttribute("aria-label", txt); e.voyant.title = nomApp(a) + " : " + txt;
      }
      const i = pres[a];
      let t = ROLES[a];
      if (i) {
        const bouts = [];
        if (i.titre) bouts.push("« " + i.titre + " »");
        if (i.bpm) bouts.push(Math.round(i.bpm) + " BPM");
        if (i.joue) bouts.push("▶ joue");
        if (bouts.length) t = bouts.join(" · ");
      }
      if (e.info.textContent !== t) e.info.textContent = t;
    });
  }
  setInterval(majVoyants, 1000);
  majVoyants();

  // ---------------------------------------------------------------- progression dans les panneaux
  const finsProgres = {};
  function progres(app, texte, part) {
    const e = P[app]; if (!e) return;
    if (texte == null) { e.prog.hidden = true; return; }
    e.prog.hidden = false;
    e.progTxt.textContent = texte;
    e.progBarre.classList.toggle("indet", part == null);
    e.progBarre.style.width = part == null ? "" : Math.round(Math.max(0, Math.min(1, part)) * 100) + "%";
    clearTimeout(finsProgres[app]);
    if (part != null && part >= 1) finsProgres[app] = setTimeout(() => { if (!enAvant || enAvant.app !== app) e.prog.hidden = true; }, 2500);
  }
  Pont.surProgres(m => { if (P[m.app]) progres(m.app, m.texte || "…", m.part); });

  // l'appli en panne est entourée de rouge (null = plus aucune)
  function marquerErreur(app) {
    LES4.forEach(a => P[a].panneau.classList.toggle("en-erreur", a === app));
  }
  // l'appli qui travaille est mise en avant, les autres un peu en retrait
  function mettreEnAvant(app, cable) {
    if (app) marquerErreur(null);
    enAvant = app ? { app, cable } : null;
    LES4.forEach(a => {
      P[a].panneau.classList.toggle("actif", a === app);
      P[a].panneau.classList.toggle("repos", !!app && a !== app);
      P[a].onglet.classList.toggle("actif", a === app);
      if (a !== app && !app) progres(a, null);
    });
    if (app && modeOnglets.matches) choisirOnglet(app, false);
  }

  // ---------------------------------------------------------------- câbles et particules
  const pos = {};                      // app -> x (px CSS dans la baie)
  let W = 0, H = 0, aligne = false;    // aligne : les panneaux sont tous sur une seule rangée
  const particules = [], ondes = [];
  const chaleur = {};                  // "a|b" -> 0..1 (câble qui vient de servir)
  const cle = (a, b) => (a < b ? a + "|" + b : b + "|" + a);
  function placer() {
    const r = baie.getBoundingClientRect();
    W = r.width; H = r.height;
    const visibles = LES4.filter(a => P[a].panneau.offsetParent !== null && !P[a].panneau.classList.contains("agrandi"));
    const hauts = new Set(visibles.map(a => Math.round(P[a].panneau.getBoundingClientRect().top)));
    aligne = !modeOnglets.matches && visibles.length === LES4.length && hauts.size === 1;
    if (aligne) {
      LES4.forEach(a => { const p = P[a].panneau.getBoundingClientRect(); pos[a] = p.left + p.width / 2 - r.left; });
      const s = P[LES4[LES4.length - 1]].panneau.getBoundingClientRect();
      pos.studio = Math.min(W - 26, s.right - r.left - 26);
    } else {
      NOEUDS.forEach((a, i) => { pos[a] = W * (i + 0.5) / NOEUDS.length; });
    }
  }
  new ResizeObserver(placer).observe(baie);
  window.addEventListener("resize", placer);
  placer();

  const Y0 = () => H - 12;
  function hauteur(a, b) { return Math.min(H - 24, 16 + Math.abs(pos[a] - pos[b]) * 0.2); }
  function point(a, b, u) {           // point sur la courbe a -> b (cubique de Bézier)
    const x0 = pos[a], x3 = pos[b], y = Y0(), k = hauteur(a, b) * 1.33;
    const v = 1 - u;
    return {
      x: v * v * v * x0 + 3 * v * v * u * x0 + 3 * v * u * u * x3 + u * u * u * x3,
      y: v * v * v * y + 3 * v * v * u * (y - k) + 3 * v * u * u * (y - k) + u * u * u * y,
    };
  }
  function particule(de, vers, type) {
    if (pos[de] == null || pos[vers] == null || de === vers) return;
    const n = 1 + (type === "audio" ? 2 : 1);
    for (let i = 0; i < n; i++) particules.push({ de, vers, t0: performance.now() + i * 140, dur: 1500, type });
    chaleur[cle(de, vers)] = 1;
  }

  const reduit = matchMedia("(prefers-reduced-motion: reduce)");
  let dernier = 0;
  function dessiner(t) {
    requestAnimationFrame(dessiner);
    if (document.hidden || !W) return;
    if (reduit.matches && !particules.length && t - dernier < 500) return;
    dernier = t;
    const { g } = preparerToile(toile);
    g.clearRect(0, 0, W, H);
    const pres = Pont.presents();
    // câbles
    for (let i = 0; i < NOEUDS.length; i++) for (let j = i + 1; j < NOEUDS.length; j++) {
      const a = NOEUDS[i], b = NOEUDS[j], k = cle(a, b);
      const chaud = Math.max(chaleur[k] || 0, enAvant && enAvant.cable && cle(enAvant.cable[0], enAvant.cable[1]) === k ? 0.85 : 0);
      const vivant = (a === "studio" || pres[a]) && (b === "studio" || pres[b]);
      const grad = g.createLinearGradient(pos[a], 0, pos[b], 0);
      grad.addColorStop(0, couleurApp(a)); grad.addColorStop(1, couleurApp(b));
      g.beginPath();
      const y = Y0(), h = hauteur(a, b) * 1.33;
      g.moveTo(pos[a], y); g.bezierCurveTo(pos[a], y - h, pos[b], y - h, pos[b], y);
      g.strokeStyle = grad;
      g.lineWidth = 1.4 + chaud * 2.2;
      g.globalAlpha = (vivant ? 0.2 : 0.08) + chaud * 0.7;
      if (chaud > 0.05) { g.shadowColor = couleurApp(b); g.shadowBlur = 14 * chaud; }
      g.setLineDash(vivant ? [] : [3, 5]);
      g.stroke();
      if (chaud > 0.3 && !reduit.matches) {    // courant qui circule dans le câble
        g.setLineDash([2, 14]); g.lineDashOffset = -t / 22; g.lineWidth = 2.5; g.strokeStyle = "#fff"; g.globalAlpha = chaud * 0.6; g.stroke();
      }
      g.setLineDash([]); g.shadowBlur = 0;
      if (chaleur[k]) chaleur[k] = Math.max(0, chaleur[k] - 0.006);
    }
    g.globalAlpha = 1;
    // particules
    g.globalCompositeOperation = "lighter";
    for (let i = particules.length - 1; i >= 0; i--) {
      const p = particules[i], u0 = (t - p.t0) / p.dur;
      if (u0 < 0) continue;
      if (u0 >= 1) {
        particules.splice(i, 1);
        ondes.push({ app: p.vers, t0: t });
        if (!particules.some(q => q.vers === p.vers && q.de === p.de)) {
          if (P[p.vers]) { P[p.vers].panneau.classList.remove("flash"); void P[p.vers].panneau.offsetWidth; P[p.vers].panneau.classList.add("flash"); }
          if (surArrivee) surArrivee(p.vers, p.de);
        }
        continue;
      }
      const u = u0 < 0.5 ? 2 * u0 * u0 : 1 - Math.pow(-2 * u0 + 2, 2) / 2;   // douceur à l'arrivée
      const col = p.type === "audio" ? "#f9a8d4" : p.type === "notes" ? "#93c5fd" : "#6ee7b7";
      for (let k = 14; k >= 0; k--) {
        const q = point(p.de, p.vers, Math.max(0, u - k * 0.012));
        const r = (p.type === "audio" ? 5 : 4) * (1 - k / 16);
        g.globalAlpha = (1 - k / 15) * 0.55;
        g.fillStyle = col;
        g.beginPath(); g.arc(q.x, q.y, r, 0, 7); g.fill();
      }
      const q = point(p.de, p.vers, u);
      const halo = g.createRadialGradient(q.x, q.y, 0, q.x, q.y, 18);
      halo.addColorStop(0, "rgba(255,255,255,.95)"); halo.addColorStop(0.25, col); halo.addColorStop(1, "transparent");
      g.globalAlpha = 1; g.fillStyle = halo;
      g.beginPath(); g.arc(q.x, q.y, 18, 0, 7); g.fill();
    }
    // ondes d'arrivée
    for (let i = ondes.length - 1; i >= 0; i--) {
      const o = ondes[i], v = (t - o.t0) / 700;
      if (v >= 1) { ondes.splice(i, 1); continue; }
      g.globalAlpha = 1 - v; g.strokeStyle = couleurApp(o.app); g.lineWidth = 2;
      g.beginPath(); g.arc(pos[o.app], Y0(), 6 + v * 26, 0, 7); g.stroke();
    }
    g.globalCompositeOperation = "source-over"; g.globalAlpha = 1;
    // prises
    const tel = !aligne;
    NOEUDS.forEach(a => {
      const x = pos[a], y = Y0(), c = couleurApp(a), on = a === "studio" || pres[a];
      if (!tel && a !== "studio") {           // petit cordon jusqu'au cadre de l'appli
        g.strokeStyle = c; g.globalAlpha = on ? 0.8 : 0.35; g.lineWidth = 2;
        g.beginPath(); g.moveTo(x, y + 6); g.lineTo(x, H); g.stroke(); g.globalAlpha = 1;
      }
      g.fillStyle = "#05030a"; g.strokeStyle = c; g.lineWidth = 2;
      g.shadowColor = c; g.shadowBlur = on ? 12 : 0;
      g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.stroke();
      g.shadowBlur = 0;
      if (on) { g.fillStyle = c; g.beginPath(); g.arc(x, y, 2.5, 0, 7); g.fill(); }
      if (a === "studio" || tel) {
        g.font = "600 11px 'Segoe UI',system-ui,sans-serif"; g.textAlign = "center"; g.fillStyle = "#cfc6e6";
        g.fillText(COURTS[a], x, y - 13);
      }
    });
  }
  requestAnimationFrame(dessiner);

  return { particule, mettreEnAvant, marquerErreur, progres, recharger, ouvrirColis, majVoyants, placer, etat: app => P[app] };
}
