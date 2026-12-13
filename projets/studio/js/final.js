// Studio — le lecteur du morceau final : spectre + forme d'onde animés, sonie, téléchargement,
// ajout de l'enregistrement d'Orchestre (rendu → Sillon assemble → master), spectacle synchronisé, Pulsar
import { $, fmtTemps, fmtNombre, pics, creteDb, lufsIntegre, preparerToile, nomApp } from "./outils.js";
import * as audio from "./audio.js";

const CLE = "final";

export function monterFinal() {
  const Pont = window.Pont;
  const sec = $("#final"), cv = $("#visu"), bJouer = $("#fJouer"), temps = $("#fTemps"), curseur = $("#fPos"), lien = $("#fTelecharger");
  let donnees = null, duree = 0, onde = null, urlWav = null, glisse = false;
  let colisFinal = null, avecOrchestre = false, scene = null, morceau = () => null, occupe = false;
  const barres = new Float32Array(72), sommets = new Float32Array(72);

  function afficher(colis, mesures, opts) {
    audio.arreter();
    audio.oublier(CLE);
    colisFinal = colis;
    avecOrchestre = !!(opts && opts.orchestre);
    donnees = colis.donnees;
    duree = donnees.canaux[0].length / donnees.sampleRate;
    onde = pics(donnees, 900);
    const lufs = Number.isFinite(mesures && mesures.lufs) ? mesures.lufs : lufsIntegre(donnees);
    const crete = Number.isFinite(mesures && mesures.crete) ? mesures.crete : creteDb(donnees);
    $("#fLufs").textContent = fmtNombre(lufs, 1);
    $("#fCrete").textContent = fmtNombre(crete, 1);
    $("#fDuree").textContent = fmtTemps(duree);
    $("#finalTitre").textContent = colis.titre || "Brise-Tempête";
    $("#finalInfo").textContent = "Mixé par Sillon" + (avecOrchestre ? " avec ton enregistrement d'Orchestre" : "") + " · " + (colis.bpm ? Math.round(colis.bpm) + " BPM · " : "") +
      (donnees.canaux.length > 1 ? "stéréo" : "mono") + " · " + String(Math.round(donnees.sampleRate / 100) / 10).replace(".", ",") + " kHz";
    if (urlWav) URL.revokeObjectURL(urlWav);
    urlWav = URL.createObjectURL(Pont.wav(donnees));
    lien.href = urlWav;
    const nomWav = (colis.titre || "Brise-Tempête") + ".wav";
    lien.download = nomWav;
    lien.lastChild.textContent = " Télécharger " + nomWav;
    sec.hidden = false;
    $("#orchTempo").textContent = colis.bpm ? Math.round(colis.bpm) + " BPM" : "son tempo";
    majTemps(0);
    requestAnimationFrame(() => sec.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
  }

  // si Orchestre a des pistes, il joue en même temps : on voit ses instruments jouer (spectacle).
  // Quand le mix contient déjà l'enregistrement, Orchestre ne fait que les animations (muet).
  const RETARD = 0.15;
  function orchestrePret() { const i = Pont.presents().orchestre; return !!(i && i.pistes > 0); }
  function lire(depuis) {
    if (!donnees) return;
    const p = depuis != null ? depuis : 0, avec = orchestrePret();
    audio.jouer(CLE, donnees, p, avec ? RETARD : 0);
    if (avec) Pont.commander("orchestre", "jouer", { depuis: p, quand: Date.now() + RETARD * 1000, muet: avecOrchestre, accomp: false }, 5000).catch(() => { });
  }
  function stopOrchestre() { if (Pont.presents().orchestre) Pont.commander("orchestre", "stop", {}, 4000).catch(() => { }); }
  bJouer.addEventListener("click", () => {
    if (!donnees) return;
    if (audio.enCours() === CLE) { audio.arreter(); stopOrchestre(); return; }
    let p = (curseur.value / 1000) * duree;
    if (p >= duree - 0.05) p = 0;
    lire(p);
  });
  audio.surChangement(cle => {
    const joue = cle === CLE;
    bJouer.classList.toggle("joue", joue);
    bJouer.setAttribute("aria-label", joue ? "Pause" : "Écouter " + ($("#finalTitre").textContent || "le morceau"));
  });
  curseur.addEventListener("input", () => { glisse = true; majTemps((curseur.value / 1000) * duree, true); });
  curseur.addEventListener("change", () => {
    glisse = false;
    const p = (curseur.value / 1000) * duree;
    if (audio.enCours() === CLE) lire(p); else majTemps(p);
  });
  cv.addEventListener("click", ev => {
    if (!donnees) return;
    const r = cv.getBoundingClientRect(), u = Math.max(0, Math.min(1, (ev.clientX - r.left) / r.width));
    if (audio.enCours() === CLE) lire(u * duree); else { majTemps(u * duree); lire(u * duree); }
  });

  // ---------------------------------------------------------------- Orchestre : jouer par-dessus, ajouter l'enregistrement, Pulsar
  const bEnvoyer = $("#orchEnvoyer"), bAjouter = $("#orchAjouter"), lPulsar = $("#pulsarLien"), etat = $("#orchEtat");
  function dire(t, genre) { etat.textContent = t; etat.dataset.genre = genre || ""; }
  function occuper(v) { occupe = v; bEnvoyer.disabled = v; bAjouter.disabled = v; lPulsar.classList.toggle("off", v); }
  function voirOrchestre() {
    const e = scene && scene.etat("orchestre");
    if (e) e.panneau.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "center" });
  }
  bEnvoyer.addEventListener("click", async () => {
    if (!colisFinal || occupe) return;
    occuper(true);
    try {
      dire("Envoi du morceau à Orchestre…");
      const id = await Pont.envoyer({ type: "audio", de: "studio", vers: "orchestre", titre: colisFinal.titre || "Morceau", bpm: colisFinal.bpm, tonalite: colisFinal.tonalite, donnees });
      try { await Pont.commander("orchestre", "charger-audio", { id }, 8000); }
      catch (e) { if (scene) scene.ouvrirColis("orchestre", id); }        // Orchestre pas encore prête : on la recharge avec le colis
      dire("C'est dans Orchestre : choisis un instrument, appuie sur ⏺ et joue par-dessus (le métronome suit le morceau). Ensuite, reviens cliquer sur « Ajouter mon enregistrement ».", "ok");
      voirOrchestre();
    } catch (e) { dire("Envoi impossible : " + e.message, "erreur"); }
    occuper(false);
  });
  bAjouter.addEventListener("click", async () => {
    if (occupe) return;
    const m = morceau();
    if (!m) { dire("Crée d'abord le morceau avec le grand bouton, puis enregistre-toi dans Orchestre.", "erreur"); return; }
    occuper(true);
    audio.arreter(); stopOrchestre();
    let app = "orchestre";
    try {
      const [g, b] = await Promise.all([Pont.prendre(m.idG), Pont.prendre(m.idB)]);
      if (!g || !b) throw new Error("les pistes du morceau ne sont plus dans la Boîte : recrée le morceau avec le grand bouton.");
      dire("On demande à Orchestre où il en est…");
      let e;
      try { e = await Pont.commander("orchestre", "etat", {}, 6000); }
      catch (er) { throw new Error("Orchestre ne répond pas : attends que son voyant soit vert, puis réessaie."); }
      if (!e || !e.pistes) throw new Error("Orchestre n'a pas encore d'enregistrement : choisis un instrument et joue quelque chose avec ⏺.");
      const decale = e.bpm && Math.abs(e.bpm - m.bpm) > 0.5;
      scene.mettreEnAvant("orchestre", ["orchestre", "sillon"]);
      dire("🎹 Orchestre rend ton enregistrement (sans son) et l'envoie à Sillon…");
      const r1 = await Pont.commander("orchestre", "rendre-et-envoyer", { type: "audio", vers: "sillon" }, 5 * 60000);
      if (!r1 || !r1.id) throw new Error("Orchestre n'a pas renvoyé l'identifiant du colis.");
      app = "sillon";
      scene.mettreEnAvant("sillon", null);
      dire("💿 Sillon pose les 3 pistes et les mixe…");
      await Pont.commander("sillon", "assembler", { ids: [m.idG, m.idB, r1.id], titre: m.titre + " (avec toi)", bpm: m.bpm, noms: m.noms.concat("Ton jeu (Orchestre)") }, 5 * 60000);
      scene.mettreEnAvant("sillon", ["sillon", "studio"]);
      dire("💿 Sillon fait le master et l'envoie à Studio…");
      const r3 = await Pont.commander("sillon", "exporter", { vers: "studio" }, 5 * 60000);
      const colis = r3 && r3.id && await Pont.prendre(r3.id);
      if (!colis || colis.type !== "audio") throw new Error("le nouveau mix est introuvable dans la Boîte.");
      scene.mettreEnAvant(null);
      afficher(colis, r3, { orchestre: true });
      dire("C'est mixé ! Ton enregistrement fait maintenant partie du morceau. Appuie sur ▶ : tes instruments jouent dans Orchestre en même temps." +
        (decale ? " (Attention : ton enregistrement est à " + Math.round(e.bpm) + " BPM et le morceau à " + Math.round(m.bpm) + " BPM, ça peut ne pas tomber juste.)" : ""), "ok");
    } catch (er) {
      if (scene) { scene.mettreEnAvant(null); scene.marquerErreur(app); }
      dire(nomApp(app) + " : " + er.message, "erreur");
    }
    occuper(false);
  });
  lPulsar.addEventListener("click", async ev => {
    ev.preventDefault();
    if (!colisFinal || occupe) return;
    const onglet = window.open("", "_blank");               // ouvert tout de suite (sinon le navigateur bloque la fenêtre)
    try {
      const id = await Pont.envoyer({ type: "audio", de: "studio", vers: "pulsar", titre: colisFinal.titre || "Morceau", bpm: colisFinal.bpm, donnees });
      const url = Pont.urlApp("pulsar", { pont: id });
      if (onglet) { try { onglet.opener = null; } catch (e) { } onglet.location.href = url; }
      else { lPulsar.href = url; lPulsar.target = "_blank"; dire("Ton navigateur a bloqué l'onglet : clique encore une fois sur le lien Pulsar.", "erreur"); return; }
      dire("🎯 Le morceau est parti dans Pulsar (nouvel onglet).", "ok");
    } catch (e) { if (onglet) onglet.close(); dire("Envoi à Pulsar impossible : " + e.message, "erreur"); }
  });
  function majTemps(p, sansCurseur) {
    temps.textContent = fmtTemps(p) + " / " + fmtTemps(duree);
    if (!sansCurseur && !glisse) curseur.value = String(Math.round(duree ? (p / duree) * 1000 : 0));
    curseur.setAttribute("aria-valuetext", fmtTemps(p) + " sur " + fmtTemps(duree));
  }

  // ---------------------------------------------------------------- visualisation
  let freq = null;
  function dessiner(t) {
    requestAnimationFrame(dessiner);
    if (sec.hidden || document.hidden) return;
    const { g, w, h } = preparerToile(cv);
    const an = audio.analyseurAudio(), joue = audio.enCours() === CLE;
    const pos = joue ? audio.position(CLE) : (curseur.value / 1000) * duree;
    if (joue) majTemps(pos);
    g.clearRect(0, 0, w, h);
    const hOnde = Math.max(46, h * 0.26), hSpec = h - hOnde - 10, mil = hSpec * 0.56;
    // fond : halo qui respire avec les basses
    let basses = 0;
    if (joue && an) {
      if (!freq || freq.length !== an.frequencyBinCount) freq = new Uint8Array(an.frequencyBinCount);
      an.getByteFrequencyData(freq);
      const nyq = audio.contexte().sampleRate / 2, n = freq.length;
      for (let i = 0; i < barres.length; i++) {
        const f0 = 35 * Math.pow(16000 / 35, i / barres.length), f1 = 35 * Math.pow(16000 / 35, (i + 1) / barres.length);
        const a = Math.floor(f0 / nyq * n), b = Math.max(a + 1, Math.floor(f1 / nyq * n));
        let s = 0; for (let k = a; k < b && k < n; k++) s = Math.max(s, freq[k]);
        const v = Math.pow(s / 255, 1.6);
        barres[i] = v > barres[i] ? v : barres[i] * 0.86 + v * 0.14;
      }
      for (let i = 0; i < 6; i++) basses += barres[i] / 6;
    } else {
      for (let i = 0; i < barres.length; i++) {
        const repos = 0.05 + 0.04 * Math.sin(t / 700 + i * 0.35) * Math.sin(t / 1300 + i * 0.11);
        barres[i] = barres[i] * 0.92 + repos * 0.08;
      }
    }
    const halo = g.createRadialGradient(w / 2, mil, 0, w / 2, mil, w * 0.55);
    halo.addColorStop(0, "rgba(236,72,153," + (0.1 + basses * 0.35) + ")");
    halo.addColorStop(0.5, "rgba(139,92,246," + (0.05 + basses * 0.15) + ")");
    halo.addColorStop(1, "transparent");
    g.fillStyle = halo; g.fillRect(0, 0, w, hSpec);
    // barres en miroir
    const n = barres.length, pas = w / n, larg = Math.max(2, pas * 0.62);
    const grad = g.createLinearGradient(0, mil - hSpec * 0.55, 0, mil);
    grad.addColorStop(0, "#fde68a"); grad.addColorStop(0.35, "#f472b6"); grad.addColorStop(1, "#8b5cf6");
    for (let i = 0; i < n; i++) {
      const v = barres[i], hb = Math.max(2, v * (mil - 10));
      const x = i * pas + (pas - larg) / 2;
      sommets[i] = Math.max(sommets[i] - 0.008, v);
      g.fillStyle = grad;
      g.shadowColor = "#f472b6"; g.shadowBlur = joue ? 12 : 0;
      g.fillRect(x, mil - hb, larg, hb);
      g.shadowBlur = 0;
      g.globalAlpha = 0.28;
      g.fillRect(x, mil + 2, larg, hb * 0.55);
      g.globalAlpha = 1;
      if (joue) { g.fillStyle = "#fff"; g.fillRect(x, mil - Math.max(2, sommets[i] * (mil - 10)) - 3, larg, 2); }
    }
    // forme d'onde du morceau + avancée
    if (onde) {
      const y0 = h - hOnde / 2 - 4, m = onde.length / 2, lim = duree ? (pos / duree) * w : 0;
      g.fillStyle = "rgba(255,255,255,.035)"; g.fillRect(0, h - hOnde - 6, w, hOnde + 6);
      for (let x = 0; x < w; x += 2) {
        const i = Math.min(m - 1, Math.floor(x / w * m));
        const a = onde[i * 2] * (hOnde / 2 - 3), b = onde[i * 2 + 1] * (hOnde / 2 - 3);
        g.fillStyle = x < lim ? "#fbbf24" : "rgba(196,181,253,.55)";
        g.fillRect(x, y0 - b, 1.4, Math.max(1, b - a));
      }
      g.fillStyle = "#fff"; g.shadowColor = "#fbbf24"; g.shadowBlur = 10;
      g.fillRect(lim - 1, h - hOnde - 6, 2, hOnde + 6);
      g.shadowBlur = 0;
      // repères des parties, selon le morceau
      const calme = /Calme/.test($("#finalTitre").textContent);
      const parties = calme
        ? [["Calme", 0], ["Montée", 8], ["Riff", 12], ["Refrain", 20], ["Break", 28], ["Refrain", 32], ["Fin", 40]]
        : [["Intro", 0], ["Riff", 4], ["Refrain", 12], ["Break", 20], ["Solo", 24], ["Refrain", 32], ["Fin", 40]];
      const sMes = 240 / (calme ? 150 : 160);
      g.font = "600 10.5px 'Segoe UI',system-ui,sans-serif"; g.fillStyle = "rgba(255,255,255,.45)"; g.textAlign = "left";
      let finTexte = -1;
      parties.forEach(([nom, mes]) => {
        const s = mes * sMes;
        if (s >= duree) return;
        const x = (s / duree) * w;
        g.fillRect(x, h - hOnde - 6, 1, 6);
        if (x + 4 > finTexte) { g.fillText(nom, x + 4, h - hOnde + 6); finTexte = x + 8 + g.measureText(nom).width; }
      });
    }
  }
  requestAnimationFrame(dessiner);

  return {
    afficher,
    cacher: () => { audio.arreter(); sec.hidden = true; colisFinal = null; avecOrchestre = false; dire(""); },
    brancher(o) { scene = o.scene; morceau = o.morceau; },
  };
}
