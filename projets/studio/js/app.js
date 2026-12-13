// Studio — démarrage : scène, Boîte, morceau démo, transport partagé
import { $, LES4, nomApp } from "./outils.js";
import { monterScene } from "./scene.js";
import { monterBoite } from "./boite.js";
import { monterFinal } from "./final.js";
import { monterBrise } from "./brise.js";
import * as audio from "./audio.js";

const Pont = window.Pont;

if (!Pont) {
  $("#sansPont").hidden = false;
  $("#btCreer").disabled = true;
} else {
  demarrer();
}

function demarrer() {
  const boiteSec = $("#boite");
  const scene = monterScene({
    surArrivee: vers => {
      if (vers === "studio") { boiteSec.classList.remove("flash"); void boiteSec.offsetWidth; boiteSec.classList.add("flash"); }
    },
  });
  monterBoite();
  const final = monterFinal();
  const brise = monterBrise({ scene, final });
  final.brancher({ scene, morceau: brise.morceau });

  // un colis passe : une particule voyage de l'expéditeur au(x) destinataire(s)
  Pont.ecouter(m => {
    if (m.k !== "colis" || !m.colis) return;
    const { de, vers, type } = m.colis;
    const cibles = vers === "*" ? LES4.concat("studio").filter(a => a !== de) : [vers];
    cibles.forEach(v => scene.particule(de, v, type));
  });

  // ---------------------------------------------------------------- transport partagé
  const tTempo = $("#tTempo"), tQui = $("#tQui"), tMsg = $("#tMsg");
  let tempo = null;
  Pont.presenter("studio", () => ({ titre: "Studio", bpm: tempo || undefined, joue: !!audio.enCours() }));
  function majTransport() {
    const pres = Pont.presents(), tr = Pont.transport();
    const qui = LES4.filter(a => pres[a] && pres[a].joue);
    if (audio.enCours()) qui.push("studio");
    // tempo : celui du transport s'il a été publié, sinon celui d'une appli qui joue, sinon d'une appli ouverte
    let bpm = null;
    if (tr && tr.de && tr.bpm) bpm = tr.bpm;
    const joueuse = qui.find(a => pres[a] && pres[a].bpm);
    if (joueuse) bpm = pres[joueuse].bpm;
    if (!bpm) { const o = LES4.find(a => pres[a] && pres[a].bpm); if (o) bpm = pres[o].bpm; }
    tempo = bpm;
    const tb = bpm ? String(Math.round(bpm * 10) / 10).replace(".", ",") : "—";
    if (tTempo.textContent !== tb) tTempo.textContent = tb;
    const tq = qui.length ? qui.map(nomApp).join(" + ") : (tr && tr.joue && tr.de ? nomApp(tr.de) : "Rien ne joue");
    if (tQui.textContent !== tq) { tQui.textContent = tq; tQui.title = tq; }
  }
  setInterval(majTransport, 500);
  Pont.ecouter(m => { if (m.k === "transport" || m.k === "presence") majTransport(); });
  majTransport();

  let msgMin = 0;
  const dire = t => { tMsg.textContent = t; clearTimeout(msgMin); msgMin = setTimeout(() => { tMsg.textContent = ""; }, 5000); };
  async function partout(action) {
    const pres = Pont.presents(), cibles = LES4.filter(a => pres[a]);
    if (!cibles.length) { dire("Aucune appli n'est encore connectée."); return; }
    const res = await Promise.allSettled(cibles.map(a => Pont.commander(a, action, {}, 6000)));
    const rates = cibles.filter((a, i) => res[i].status === "rejected");
    if (rates.length) dire(rates.map(nomApp).join(", ") + (rates.length > 1 ? " n'ont" : " n'a") + " pas répondu.");
    else dire(action === "jouer" ? "Lecture lancée dans " + cibles.map(nomApp).join(", ") + "." : "Tout est arrêté.");
    majTransport();
  }
  $("#tJouer").addEventListener("click", () => partout("jouer"));
  $("#tStop").addEventListener("click", () => { audio.arreter(); partout("stop"); });

  // ---------------------------------------------------------------- appli installable (hors ligne)
  if ("serviceWorker" in navigator && location.protocol === "https:") {
    navigator.serviceWorker.register("sw.js").catch(() => {});
  }
}
