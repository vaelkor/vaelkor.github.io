// Studio — le lecteur du morceau final : spectre + forme d'onde animés, sonie, téléchargement
import { $, fmtTemps, fmtNombre, pics, creteDb, lufsIntegre, preparerToile } from "./outils.js";
import * as audio from "./audio.js";

const CLE = "final";

export function monterFinal() {
  const Pont = window.Pont;
  const sec = $("#final"), cv = $("#visu"), bJouer = $("#fJouer"), temps = $("#fTemps"), curseur = $("#fPos"), lien = $("#fTelecharger");
  let donnees = null, duree = 0, onde = null, urlWav = null, glisse = false;
  const barres = new Float32Array(72), sommets = new Float32Array(72);

  function afficher(colis, mesures) {
    audio.arreter();
    audio.oublier(CLE);
    donnees = colis.donnees;
    duree = donnees.canaux[0].length / donnees.sampleRate;
    onde = pics(donnees, 900);
    const lufs = Number.isFinite(mesures && mesures.lufs) ? mesures.lufs : lufsIntegre(donnees);
    const crete = Number.isFinite(mesures && mesures.crete) ? mesures.crete : creteDb(donnees);
    $("#fLufs").textContent = fmtNombre(lufs, 1);
    $("#fCrete").textContent = fmtNombre(crete, 1);
    $("#fDuree").textContent = fmtTemps(duree);
    $("#finalTitre").textContent = colis.titre || "Brise-Tempête";
    $("#finalInfo").textContent = "Mixé par Sillon · " + (colis.bpm ? Math.round(colis.bpm) + " BPM · " : "") +
      (donnees.canaux.length > 1 ? "stéréo" : "mono") + " · " + String(Math.round(donnees.sampleRate / 100) / 10).replace(".", ",") + " kHz";
    if (urlWav) URL.revokeObjectURL(urlWav);
    urlWav = URL.createObjectURL(Pont.wav(donnees));
    lien.href = urlWav;
    const nomWav = (colis.titre || "Brise-Tempête") + ".wav";
    lien.download = nomWav;
    lien.lastChild.textContent = " Télécharger " + nomWav;
    sec.hidden = false;
    majTemps(0);
    requestAnimationFrame(() => sec.scrollIntoView({ behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth", block: "start" }));
  }

  function lire(depuis) {
    if (!donnees) return;
    audio.jouer(CLE, donnees, depuis != null ? depuis : 0);
  }
  bJouer.addEventListener("click", () => {
    if (!donnees) return;
    if (audio.enCours() === CLE) { audio.arreter(); return; }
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

  return { afficher, cacher: () => { audio.arreter(); sec.hidden = true; } };
}
