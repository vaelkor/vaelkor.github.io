// Orchestre — le lecteur : jeu en direct, lecture planifiée des pistes, métronome, décompte, enregistrement, rendu hors ligne
import { creerMoteur } from "./audio.js";
import { finTemps } from "./projet.js";
import { clamp } from "./util.js";

export function creerLecteur({ projet, surVisu, surFin }) {
  let ctx = null, moteur = null, analyseur = null;
  let tr = null;                 // transport en cours
  let metro = true;
  const directes = new Set();    // voix jouées à la main

  function contexte() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      ctx = new AC({ latencyHint: "interactive" });
      analyseur = ctx.createAnalyser(); analyseur.fftSize = 1024;
      analyseur.connect(ctx.destination);
      moteur = creerMoteur(ctx, analyseur, projet().bpm);
      appliquerVolumes();
    }
    if (ctx.state === "suspended") ctx.resume().catch(() => { });
    return ctx;
  }
  const latence = () => ctx ? (ctx.baseLatency || 0) + (ctx.outputLatency || 0) : 0;
  function appliquerVolumes() {
    if (!moteur) return;
    const P = projet();
    const vus = new Set();
    P.pistes.forEach(p => { if (!vus.has(p.instrument)) { vus.add(p.instrument); moteur.volume(p.instrument, p.muet ? 0 : p.volume); } });
    if (tr && tr.gainAcc && P.accomp) tr.gainAcc.gain.setTargetAtTime(P.accomp.muet ? 0 : (P.accomp.volume ?? 0.8), ctx.currentTime, 0.03);
  }
  function volumeInstrument(id, v) { contexte(); moteur.volume(id, v); }

  // ------------------------------------------------------------ jeu en direct
  function appuyer(instrument, midi, vel) {
    contexte();
    const voix = moteur.note(instrument, midi, vel, ctx.currentTime);
    const h = { voix, instrument, midi, vel, note: null };
    if (tr && tr.enr) {
      const b = beatA(ctx.currentTime - latence());
      if (b >= tr.debutEnr - 0.5) { h.note = { t: Math.max(tr.debutEnr - 0.1, b), d: 0, midi, vel, instrument }; tr.ouvertes.add(h); }
    }
    directes.add(h);
    return h;
  }
  function relacher(h) {
    if (!h || !directes.has(h)) return;
    directes.delete(h);
    if (ctx) h.voix.arreter(ctx.currentTime);
    fermerNote(h);
  }
  function fermerNote(h) {
    if (!h.note || !tr) return;
    const b = beatA(ctx.currentTime - latence());
    h.note.d = Math.max(0.06, b - h.note.t);
    h.note.t = Math.max(0, h.note.t);
    tr.prise.push(h.note);
    tr.ouvertes.delete(h);
    h.note = null;
  }

  // ------------------------------------------------------------ transport
  const spb = () => 60 / (tr ? tr.bpm : projet().bpm);
  function beatA(temps) { return tr ? tr.depart + (temps - tr.t0) / spb() : 0; }
  function beat() { return tr ? beatA(ctx.currentTime - latence()) : null; }

  /* jouer({ depuis, enregistrer, decompte, muet, accomp, quand })
     depuis : temps (noires) de départ ; enregistrer : prise en cours ; decompte : 1 mesure de métronome avant ;
     muet : seulement les animations (Studio joue déjà le son) ; quand : heure (ms, Date.now) du départ, pour se caler sur Studio */
  function jouer(o = {}) {
    contexte();
    arreter(true);
    const P = projet();
    moteur.tempo(P.bpm);
    const depuis = Math.max(0, o.depuis || 0);
    const pre = o.decompte ? 4 : 0;
    let t0 = ctx.currentTime + 0.08;
    if (o.quand) t0 = ctx.currentTime + clamp((o.quand - Date.now()) / 1000, 0.01, 2);
    const evts = [];
    P.pistes.forEach(p => { if (!p.muet) p.notes.forEach(n => { if (n.t >= depuis - pre - 1e-6 && (n.t >= depuis - 1e-6 || o.decompte)) evts.push({ n, p }); }); });
    evts.sort((a, b) => a.n.t - b.n.t);
    tr = {
      bpm: P.bpm, depart: depuis - pre, t0, evts, i: 0, clic: Math.ceil(depuis - pre - 1e-6), visu: [], allumees: new Set(),
      enr: !!o.enregistrer, debutEnr: depuis, prise: [], ouvertes: new Set(), muet: !!o.muet, metro: o.metro !== false, voix: [],
      fin: Math.max(finTemps(P, o.accomp !== false), depuis) + 0.5, gainAcc: null, srcAcc: null,
    };
    // l'accompagnement (son reçu) démarre au temps 0 du morceau
    if (P.accomp && o.accomp !== false && !o.muet) {
      const A = P.accomp, b = ctx.createBuffer(A.canaux.length, A.canaux[0].length, A.sampleRate);
      A.canaux.forEach((c, i) => b.copyToChannel(c, i));
      const s = ctx.createBufferSource(), g = ctx.createGain();
      s.buffer = b; g.gain.value = A.muet ? 0 : (A.volume ?? 0.8);
      s.connect(g); g.connect(moteur.sortie);
      const decal = (A.decalage || 0);
      const quandA = t0 + (decal - tr.depart) * spb();
      if (quandA >= ctx.currentTime) s.start(quandA); else s.start(ctx.currentTime, (ctx.currentTime - quandA));
      tr.srcAcc = s; tr.gainAcc = g;
    }
    tr.minuteur = setInterval(planifier, 25);
    planifier();
    return tr;
  }
  function planifier() {
    if (!tr) return;
    const horizon = ctx.currentTime + 0.14, s = spb();
    const temps = b => tr.t0 + (b - tr.depart) * s;
    while (tr.i < tr.evts.length) {
      const { n, p } = tr.evts[tr.i], t = temps(n.t);
      if (t > horizon) break;
      tr.i++;
      if (t < ctx.currentTime - 0.05) continue;
      if (!tr.muet) {
        const v = moteur.note(p.instrument, n.midi, n.vel || 100, t), f = t + n.d * s;
        v.arreter(f);
        tr.voix.push({ v, f });
        if (tr.voix.length > 400) tr.voix = tr.voix.filter(x => x.f > ctx.currentTime);
      }
      tr.visu.push({ n, p, debut: t, fin: t + Math.max(n.d * s, 0.09) });
    }
    // métronome (toujours pendant le décompte)
    while (temps(tr.clic) < horizon) {
      const b = tr.clic++;
      const dansDecompte = b < tr.debutEnr && tr.enr;
      if (!tr.muet && (dansDecompte || (metro && tr.metro)) && temps(b) >= ctx.currentTime - 0.01) moteur.clic(temps(b), ((b % 4) + 4) % 4 === 0);
    }
    if (!tr.enr && beatA(ctx.currentTime) > tr.fin && tr.i >= tr.evts.length) {
      arreter();
      if (surFin) surFin();
    }
  }
  // appelée à chaque image : allume / éteint ce qui sonne maintenant
  function animer() {
    if (!tr || !ctx) return;
    const maintenant = ctx.currentTime - latence();
    for (let k = tr.visu.length - 1; k >= 0; k--) {
      const e = tr.visu[k];
      if (!e.on && maintenant >= e.debut) { e.on = true; tr.allumees.add(e.n); surVisu(e.p, e.n, true); }
      if (e.on && maintenant >= e.fin) { tr.allumees.delete(e.n); surVisu(e.p, e.n, false); tr.visu.splice(k, 1); }
    }
  }
  // arrête tout ; renvoie la prise enregistrée (notes avec leur instrument)
  function arreter(silencieux) {
    if (!tr) return null;
    const t = tr;
    clearInterval(t.minuteur);
    if (t.enr) [...t.ouvertes].forEach(fermerNote);
    if (t.srcAcc) { try { t.srcAcc.stop(); } catch (e) { } }
    t.visu.forEach(e => { if (e.on) surVisu(e.p, e.n, false); });
    tr = null;
    // coupe les notes planifiées qui sonnent encore
    const now = ctx.currentTime;
    t.voix.forEach(x => { if (x.f > now) { try { x.v.arreter(now); } catch (e) { } } });
    return t.enr ? t.prise : null;
  }

  return {
    contexte, appuyer, relacher, jouer, arreter, animer, beat, appliquerVolumes, volumeInstrument,
    joue: () => !!tr, enregistre: () => !!(tr && tr.enr), transport: () => tr,
    metronome(v) { if (v != null) metro = !!v; return metro; },
    analyseur: () => analyseur, allumees: () => (tr ? tr.allumees : null),
    toutCouper() { directes.forEach(h => { try { h.voix.arreter(ctx.currentTime); } catch (e) { } }); directes.clear(); },
  };
}

// ------------------------------------------------------------ rendu hors ligne (OfflineAudioContext : jamais sur les haut-parleurs)
export async function rendreHorsLigne(P, { avecAccomp = false, sr = 44100, prog } = {}) {
  const pistes = P.pistes.filter(p => !p.muet && p.notes.length);
  if (!pistes.length && !(avecAccomp && P.accomp)) throw new Error("Rien à rendre : enregistre d'abord une piste (bouton ⏺)");
  const s = 60 / P.bpm;
  const dur = finTemps({ pistes, accomp: avecAccomp ? P.accomp : null, bpm: P.bpm }, avecAccomp) * s + 2;
  const OAC = window.OfflineAudioContext || window.webkitOfflineAudioContext;
  // sans suspend() (Firefox…) : on rend le morceau par tranches dans des contextes séparés, puis on les additionne
  // (on regarde sur le vrai contexte : une protection anti-pistage peut remplacer OfflineAudioContext par une copie sans suspend)
  const off = new OAC(2, Math.ceil(dur * sr), sr);
  if (typeof off.suspend !== "function" || typeof off.resume !== "function")
    return finir(await rendreParTranches(P, pistes, avecAccomp, sr, dur, s, OAC, prog), sr, prog);
  const m = creerMoteur(off, off.destination, P.bpm);
  const vus = new Set();
  pistes.forEach(p => { if (!vus.has(p.instrument)) { vus.add(p.instrument); m.canal(p.instrument).vol.gain.value = p.volume ?? 0.9; } });
  if (avecAccomp && P.accomp && !P.accomp.muet) {
    const A = P.accomp, b = off.createBuffer(A.canaux.length, A.canaux[0].length, A.sampleRate);
    A.canaux.forEach((c, i) => b.copyToChannel(c, i));
    const src = off.createBufferSource(), g = off.createGain(); src.buffer = b; g.gain.value = A.volume ?? 0.8;
    src.connect(g); g.connect(m.sortie); src.start((A.decalage || 0) * s);
  }
  const evts = [];
  pistes.forEach(p => p.notes.forEach(n => evts.push({ n, p })));
  evts.sort((a, b) => a.n.t - b.n.t);
  // on planifie par tranches de 2 s (moins de nœuds à la fois) en suspendant le rendu
  const TR = 2;
  let i = 0;
  const planifier = jusque => {
    while (i < evts.length && evts[i].n.t * s < jusque) {
      const { n, p } = evts[i++], t = n.t * s;
      m.note(p.instrument, n.midi, n.vel || 100, t).arreter(t + n.d * s);
    }
  };
  planifier(TR + 0.5);
  const nb = Math.floor(dur / TR);
  for (let k = 1; k <= nb; k++) {
    const q = k * TR;
    if (q >= dur - 0.05) break;
    let attente;
    try { attente = off.suspend(q); } catch (e) { attente = null; }
    if (!attente || typeof attente.then !== "function")      // suspend() refusé : rendu par tranches
      return finir(await rendreParTranches(P, pistes, avecAccomp, sr, dur, s, OAC, prog), sr, prog);
    attente.then(() => { planifier(q + TR + 0.5); if (prog) prog(q / dur); off.resume(); });
  }
  const buf = await off.startRendering();
  return finir([buf.getChannelData(0), buf.getChannelData(1)], sr, prog);
}

// rendu par tranches de 6 s (+ 4 s de queue pour les notes qui résonnent), additionnées dans le résultat
async function rendreParTranches(P, pistes, avecAccomp, sr, dur, s, OAC, prog) {
  const total = Math.ceil(dur * sr);
  const sortie = [new Float32Array(total), new Float32Array(total)];
  const evts = [];
  pistes.forEach(p => p.notes.forEach(n => evts.push({ n, p })));
  const TRANCHE = 6, QUEUE = Math.min(20, Math.max(4, 2 + Math.max(0, ...evts.map(e => e.n.d * s))));   // assez pour la note la plus longue
  evts.sort((a, b) => a.n.t - b.n.t);
  const nb = Math.ceil(dur / TRANCHE);
  let i = 0;
  for (let k = 0; k < nb; k++) {
    const t0 = k * TRANCHE, t1 = t0 + TRANCHE, long = Math.min(TRANCHE + QUEUE, dur - t0);
    const off = new OAC(2, Math.ceil(long * sr), sr);
    const m = creerMoteur(off, off.destination, P.bpm);
    const vus = new Set();
    pistes.forEach(p => { if (!vus.has(p.instrument)) { vus.add(p.instrument); m.canal(p.instrument).vol.gain.value = p.volume ?? 0.9; } });
    if (avecAccomp && P.accomp && !P.accomp.muet) {
      const A = P.accomp, b = off.createBuffer(A.canaux.length, A.canaux[0].length, A.sampleRate);
      A.canaux.forEach((c, j) => b.copyToChannel(c, j));
      const src = off.createBufferSource(), g = off.createGain(); src.buffer = b; g.gain.value = A.volume ?? 0.8;
      src.connect(g); g.connect(m.sortie);
      const debut = (A.decalage || 0) * s;
      if (debut >= t0) src.start(debut - t0); else src.start(0, t0 - debut);
      src.stop(Math.min(long, TRANCHE));                   // la tranche suivante reprend l'accompagnement
    }
    while (i < evts.length && evts[i].n.t * s < t1) {
      const { n, p } = evts[i++], t = n.t * s - t0;
      m.note(p.instrument, n.midi, n.vel || 100, Math.max(0, t)).arreter(t + n.d * s);
    }
    const buf = await off.startRendering(), deb = Math.round(t0 * sr);
    for (let c = 0; c < 2; c++) {
      const d = buf.getChannelData(Math.min(c, buf.numberOfChannels - 1)), o = sortie[c];
      for (let j = 0; j < d.length && deb + j < total; j++) o[deb + j] += d[j];
    }
    if (prog) prog((k + 1) / nb * 0.98);
  }
  return sortie;
}

function finir(chans, sr, prog) {
  const buf = { numberOfChannels: chans.length, getChannelData: c => chans[c] };
  // une petite marge sous 0 dBFS
  let pk = 0;
  for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let j = 0; j < d.length; j++) { const v = Math.abs(d[j]); if (v > pk) pk = v; } }
  const canaux = [];
  const k = pk > 0.94 ? 0.94 / pk : 1;
  for (let c = 0; c < buf.numberOfChannels; c++) { const d = new Float32Array(buf.getChannelData(c)); if (k !== 1) for (let j = 0; j < d.length; j++) d[j] *= k; canaux.push(d); }
  if (prog) prog(1);
  return { sampleRate: sr, canaux, crete: pk * k };
}
