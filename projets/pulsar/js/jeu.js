// Pulsar — le moteur de jeu (temps, jugement, score) et le dessin en canvas 2D
import * as Son from "./audio.js";

// fenêtres de jugement (écart entre ta frappe et la note, en secondes)
export const FENETRES = { parfait: 0.045, super: 0.09, bien: 0.135, max: 0.18 };
export const NOMS = { parfait: "PARFAIT", super: "SUPER", bien: "BIEN", rate: "RATÉ" };
const POINTS = { parfait: 300, super: 200, bien: 100, rate: 0 };
const POIDS = { parfait: 1, super: 0.75, bien: 0.4, rate: 0 };
const ENERGIE = { parfait: 0.022, super: 0.016, bien: 0.006 };
export const AVANCE = 3;                                  // secondes de décompte avant la musique
export const COULEURS = {
  4: ["#2de2ff", "#b26bff", "#ff4fd8", "#ffd23f"],
  5: ["#2de2ff", "#b26bff", "#4dff9a", "#ff4fd8", "#ffd23f"],
  6: ["#4dff9a", "#2de2ff", "#b26bff", "#ff4fd8", "#ffd23f", "#ff8a3d"],
};
const COUL_JUGE = { parfait: "#7df9ff", super: "#4dff9a", bien: "#ffd23f", rate: "#ff4d6d" };

export function noteFinale(p) { return p >= 95 ? "S" : p >= 90 ? "A" : p >= 80 ? "B" : p >= 70 ? "C" : "D"; }

// =====================================================================================  PARTIE
export class Partie {
  constructor(o) {
    this.morceau = o.morceau; this.buffer = o.buffer; this.analyse = o.analyse;
    this.L = o.L; this.diff = o.diff; this.reglages = o.reglages; this.sansEchec = !!o.sansEchec;
    this.notes = o.notes.map((n, i) => ({ t: n.t, l: n.l, d: n.d, i, etat: 0, j: null, queue: null, prisJusqua: 0 }));
    // accords : notes qui tombent au même moment
    for (let i = 1; i < this.notes.length; i++) if (Math.abs(this.notes[i].t - this.notes[i - 1].t) < 0.002) { this.notes[i].accord = this.notes[i - 1]; this.notes[i - 1].accord = this.notes[i]; }
    this.parPiste = Array.from({ length: this.L }, () => []);
    this.notes.forEach(n => this.parPiste[n.l].push(n));
    this.ptr = new Array(this.L).fill(0);
    this.tenues = new Array(this.L).fill(null);
    this.appuye = new Array(this.L).fill(false);
    this.duree = this.buffer.duration;
    this.finNotes = this.notes.reduce((m, n) => Math.max(m, n.t + n.d), 0);
    this.totalJug = this.notes.length + this.notes.filter(n => n.d > 0).length;
    this.compte = { parfait: 0, super: 0, bien: 0, rate: 0 };
    this.combo = 0; this.comboMax = 0; this.score = 0; this.mult = 1; this.energie = 0.6;
    this.sommePoids = 0; this.nbJug = 0; this.tenuesOk = 0; this.tenuesTot = this.notes.filter(n => n.d > 0).length;
    this.histo = [];                                     // [temps, écart ms ou null, jugement]
    this.etat = "pret"; this.perdu = false; this.fx = null; this.surFin = null;
    this.energieMin = 1; this.aEteVide = false;
  }
  get decA() { return (this.reglages.decalageAudio || 0) / 1000; }
  get decV() { return (this.reglages.decalageVisuel || 0) / 1000; }
  demarrer() {
    const c = Son.contexte();
    this.lat = Son.latenceSortie();
    this.T0 = c.currentTime + AVANCE + 0.1;
    this.lecture = Son.jouer(this.buffer, this.T0);
    this.etat = "jeu";
  }
  tempsSon() { return Son.horloge() - this.T0 - this.lat; }            // moment du morceau qu'on entend
  tempsJuge(perf) { return (perf == null ? Son.horloge() : Son.horlogeA(perf)) - this.T0 - this.lat - this.decA; }
  tempsImage() { return this.tempsSon() - this.decA + this.decV; }
  get precision() { return this.nbJug ? (100 * this.sommePoids / this.nbJug) : 100; }

  presser(l, perf) {
    if (this.etat !== "jeu" || l < 0 || l >= this.L) return;
    if (this.appuye[l]) return;
    this.appuye[l] = true;
    const t = this.tempsJuge(perf);
    const liste = this.parPiste[l];
    let k = this.ptr[l];
    while (k < liste.length && liste[k].etat !== 0) k++;
    const n = liste[k];
    if (this.fx) this.fx.appui(l);
    if (!n || Math.abs(t - n.t) > FENETRES.max) return;
    const dt = t - n.t, a = Math.abs(dt);
    const j = a <= FENETRES.parfait ? "parfait" : a <= FENETRES.super ? "super" : a <= FENETRES.bien ? "bien" : "rate";
    n.j = j; n.dt = dt;
    if (j === "rate") { n.etat = 3; if (n.d > 0) { n.queue = "rate"; this.juger("rate", null, n, true); } }
    else if (n.d > 0) { n.etat = 1; this.tenues[l] = n; n.prisJusqua = n.t; }
    else n.etat = 2;
    this.juger(j, dt, n, false);
    Son.frappe(j === "parfait" ? 1 : 0.7, l / this.L);
  }
  relacher(l, perf) {
    if (l < 0 || l >= this.L) return;
    this.appuye[l] = false;
    const n = this.tenues[l];
    if (!n || this.etat !== "jeu") return;
    const t = this.tempsJuge(perf);
    this.tenues[l] = null;
    if (t >= n.t + n.d - 0.16) this.finirTenue(n, true);
    else { n.etat = 4; this.finirTenue(n, false); }
  }
  finirTenue(n, ok) {
    if (n.queue) return;
    n.queue = ok ? "parfait" : "rate";
    if (ok) { n.etat = 2; this.tenuesOk++; }
    this.juger(n.queue, null, n, true);
  }
  juger(j, dt, n, queue) {
    this.compte[j]++; this.nbJug++; this.sommePoids += POIDS[j];
    const ancienMult = this.mult;
    if (j === "rate") {
      this.combo = 0;
      const perte = this.diff === "facile" ? 0.045 : this.diff === "normal" ? 0.06 : 0.075;
      this.energie = Math.max(0, this.energie - perte);
    } else {
      this.combo++; this.comboMax = Math.max(this.comboMax, this.combo);
      this.energie = Math.min(1, this.energie + ENERGIE[j]);
    }
    this.mult = Math.min(4, 1 + Math.floor(this.combo / 10));
    this.score += POINTS[j] * this.mult;
    this.histo.push([n.t + (queue ? n.d : 0), queue ? null : Math.round(dt * 1000), j]);
    this.energieMin = Math.min(this.energieMin, this.energie);
    if (this.fx) this.fx.jugement(n.l, j, dt, queue, this.combo, this.mult > ancienMult ? this.mult : 0);
    if (this.energie <= 0 && !this.sansEchec && !this.perdu) this.perdre();
    if (this.energie <= 0) this.aEteVide = true;
  }
  perdre() {
    this.perdu = true; this.etat = "fini";
    const c = Son.contexte();
    try {
      const s = this.lecture.source, t = c.currentTime;
      s.playbackRate.setValueAtTime(1, t); s.playbackRate.linearRampToValueAtTime(0.25, t + 1.3);
      this.lecture.arreter(1.4);
    } catch (e) { /* rien */ }
    if (this.fx) this.fx.perdu();
    setTimeout(() => this.surFin && this.surFin(this), 1600);
  }
  // à chaque image : notes ratées, notes tenues, fin du morceau
  maj() {
    if (this.etat !== "jeu") return;
    const t = this.tempsJuge();
    for (let l = 0; l < this.L; l++) {
      const liste = this.parPiste[l];
      while (this.ptr[l] < liste.length && liste[this.ptr[l]].etat !== 0 && liste[this.ptr[l]].etat !== 1) this.ptr[l]++;
      for (let k = this.ptr[l]; k < liste.length; k++) {
        const n = liste[k];
        if (n.t > t) break;
        if (n.etat === 0 && t - n.t > FENETRES.bien) {
          n.etat = 3; n.j = "rate";
          this.juger("rate", null, n, false);
          if (n.d > 0) { n.queue = "rate"; this.juger("rate", null, n, true); }
        }
      }
      const h = this.tenues[l];
      if (h) {
        const fin = h.t + h.d;
        // petits points tant que tu tiens
        const pas = 0.1;
        while (h.prisJusqua + pas <= Math.min(t, fin)) { h.prisJusqua += pas; this.score += 10 * this.mult; if (this.fx) this.fx.tenue(l); }
        if (t >= fin) { this.tenues[l] = null; this.finirTenue(h, true); if (this.fx) this.fx.finTenue(l); }
      }
    }
    if (this.etat === "jeu" && this.tempsSon() >= Math.min(this.duree, this.finNotes + 4) + 0.4) this.finir();
  }
  finir() {
    if (this.etat === "fini") return;
    this.etat = "fini";
    try { this.lecture.arreter(0.8); } catch (e) { /* rien */ }
    if (this.surFin) this.surFin(this);
  }
  arreter() { this.etat = "fini"; try { this.lecture && this.lecture.arreter(0.1); } catch (e) { /* rien */ } }
  bilan() {
    const p = Math.round(this.precision * 100) / 100;
    const ecarts = this.histo.filter(h => h[1] != null && h[2] !== "rate").map(h => h[1]);
    const moy = ecarts.length ? ecarts.reduce((a, b) => a + b, 0) / ecarts.length : 0;
    return {
      score: this.score, precision: p, note: this.perdu ? "—" : noteFinale(p), combo: this.comboMax, perdu: this.perdu,
      compte: Object.assign({}, this.compte), total: this.totalJug, tenuesOk: this.tenuesOk, tenuesTot: this.tenuesTot,
      ecartMoyen: Math.round(moy), histo: this.histo, sansEchec: this.sansEchec && this.aEteVide, pleineSerie: this.compte.rate === 0 && !this.perdu,
    };
  }
}

// =====================================================================================  DESSIN
function sprite(w, h, f) {
  const c = document.createElement("canvas"); c.width = w; c.height = h; f(c.getContext("2d"), w, h); return c;
}
function rrect(g, x, y, w, h, r) { g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath(); }
function hexA(c, a) { const n = parseInt(c.slice(1), 16); return `rgba(${n >> 16},${(n >> 8) & 255},${n & 255},${a})`; }

export class Rendu {
  constructor(canvas) {
    this.cv = canvas; this.g = canvas.getContext("2d", { alpha: false });
    this.parts = []; this.anneaux = []; this.popups = []; this.secousse = 0; this.eclair = 0; this.eclairC = "#fff"; this.multTexte = null;
    this.flash = []; this.appuiT = []; this.reduit = false; this.t = 0; this.pulse = 0; this.pulsePtr = 0;
    this.sprites = {}; this.etoiles = [];
    for (let i = 0; i < 140; i++) this.etoiles.push([Math.random(), Math.random() * 0.62, Math.random() * 1.6 + 0.3, Math.random() * 6.28]);
    this.taille();
    addEventListener("resize", () => this.taille());
  }
  taille() {
    const W = innerWidth, H = innerHeight;
    let dpr = Math.min(devicePixelRatio || 1, 2);
    if (W * H * dpr * dpr > 4.2e6) dpr = Math.sqrt(4.2e6 / (W * H));
    this.W = W; this.H = H; this.dpr = dpr;
    this.cv.width = Math.round(W * dpr); this.cv.height = Math.round(H * dpr);
    this.fond = null;
  }
  spriteNote(coul, L) {
    const k = coul + L;
    if (this.sprites[k]) return this.sprites[k];
    const W = 220, Hh = 96, m = 22;
    return this.sprites[k] = sprite(W, Hh, (g) => {
      g.shadowColor = coul; g.shadowBlur = 18;
      const gr = g.createLinearGradient(0, m, 0, Hh - m);
      gr.addColorStop(0, "#ffffff"); gr.addColorStop(0.35, coul); gr.addColorStop(1, hexA(coul, 0.75));
      g.fillStyle = gr; rrect(g, m, m, W - 2 * m, Hh - 2 * m, 16); g.fill();
      g.shadowBlur = 0;
      g.strokeStyle = "rgba(255,255,255,.9)"; g.lineWidth = 3; rrect(g, m + 2, m + 2, W - 2 * m - 4, Hh - 2 * m - 4, 14); g.stroke();
      g.fillStyle = "rgba(255,255,255,.55)"; rrect(g, m + 20, m + 9, W - 2 * m - 40, 7, 4); g.fill();
    });
  }
  spritePoint(coul) {
    const k = "p" + coul;
    if (this.sprites[k]) return this.sprites[k];
    return this.sprites[k] = sprite(48, 48, g => {
      const r = g.createRadialGradient(24, 24, 0, 24, 24, 24);
      r.addColorStop(0, "#fff"); r.addColorStop(0.2, coul); r.addColorStop(1, hexA(coul, 0));
      g.fillStyle = r; g.fillRect(0, 0, 48, 48);
    });
  }
  // ------------------------------------------------------------ géométrie de la piste
  geo(L) {
    const W = this.W, H = this.H, portrait = H > W * 1.05;
    const hitY = H * (portrait ? 0.82 : 0.84), topY = H * (portrait ? 0.2 : 0.1);
    const larg = portrait ? Math.min(W * 0.96, H * 0.56, 118 * L) : Math.min(W * 0.52, H * 0.9, 160 * L);
    const K = 2.1, s1 = 1 / (1 + K);
    return { W, H, portrait, hitY, topY, larg, cx: W / 2, K, s1, L };
  }
  proj(G, dz) {
    const s = 1 / (1 + G.K * Math.max(-0.45, dz));
    return { s, y: G.hitY - (G.hitY - G.topY) * (1 - s) / (1 - G.s1) };
  }
  xPiste(G, l, s) { return G.cx + ((l + 0.5) / G.L - 0.5) * G.larg * s; }

  // ------------------------------------------------------------ effets déclenchés par la partie
  lier(partie) {
    this.partie = partie; const L = partie.L;
    this.flash = new Array(L).fill(0); this.appuiT = new Array(L).fill(0);
    this.parts.length = 0; this.anneaux.length = 0; this.popups.length = 0; this.multTexte = null; this.pulsePtr = 0;
    this.couls = COULEURS[L];
    partie.fx = {
      appui: l => { this.appuiT[l] = 1; },
      jugement: (l, j, dt, queue, combo, multMonte) => this.surJugement(l, j, dt, queue, combo, multMonte),
      tenue: l => { if (!this.reduit || Math.random() < 0.4) this.etincelles(l, 2, 0.6); },
      finTenue: l => { this.flash[l] = 1; this.etincelles(l, this.reduit ? 4 : 12, 1); },
      perdu: () => { this.eclair = 0.6; this.eclairC = "#ff2050"; this.secousse = this.reduit ? 0 : 14; },
    };
  }
  posImpact(l) { const G = this.geo(this.partie.L); return { x: this.xPiste(G, l, 1), y: G.hitY, G }; }
  etincelles(l, n, force) {
    const { x, y, G } = this.posImpact(l), c = this.couls[l], lw = G.larg / G.L;
    for (let i = 0; i < n; i++) {
      if (this.parts.length > 700) this.parts.shift();
      const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.2, v = (180 + Math.random() * 520) * force;
      this.parts.push({ x: x + (Math.random() - 0.5) * lw * 0.6, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vie: 0, max: 0.35 + Math.random() * 0.45, taille: 6 + Math.random() * 12 * force, c: Math.random() < 0.25 ? "#ffffff" : c });
    }
  }
  surJugement(l, j, dt, queue, combo, multMonte) {
    const r = this.reduit;
    if (j !== "rate") {
      this.flash[l] = 1;
      this.etincelles(l, r ? 4 : j === "parfait" ? 18 : 11, j === "parfait" ? 1.15 : 0.85);
      this.anneaux.push({ l, vie: 0, max: 0.35, c: this.couls[l] });
    }
    if (!queue || j === "rate") this.popups.push({ j, dt, vie: 0, queue });
    if (this.popups.length > 3) this.popups.shift();
    if (multMonte) {
      this.multTexte = { m: multMonte, vie: 0 };
      if (!r) { this.eclair = 0.38; this.eclairC = ["#fff", "#fff", "#2de2ff", "#b26bff", "#ff4fd8"][multMonte]; this.secousse = Math.max(this.secousse, 7); }
      const G = this.geo(this.partie.L);
      this.anneaux.push({ centre: true, x: G.cx, y: G.topY + (G.hitY - G.topY) * 0.36, vie: 0, max: 0.7, c: this.eclairC });
    }
    if (combo > 0 && combo % 50 === 0 && !r) { this.secousse = Math.max(this.secousse, 9); this.eclair = Math.max(this.eclair, 0.22); this.eclairC = "#ffd23f"; }
  }

  // ------------------------------------------------------------ fond commun (menus et jeu)
  dessinerFond(g, G, intens, pulse, tAnim) {
    const W = this.W, H = this.H;
    if (!this.fond || this.fond.w !== W || this.fond.h !== H) {
      const c = sprite(Math.max(1, Math.round(W)), Math.max(1, Math.round(H)), (f) => {
        const gr = f.createLinearGradient(0, 0, 0, H);
        gr.addColorStop(0, "#04020c"); gr.addColorStop(0.55, "#0b0520"); gr.addColorStop(1, "#05030d");
        f.fillStyle = gr; f.fillRect(0, 0, W, H);
      });
      this.fond = { c, w: W, h: H };
    }
    g.drawImage(this.fond.c, 0, 0, W, H);
    // couleur selon l'intensité : bleu calme → magenta → rouge
    const hue = 230 + 90 * intens, hue2 = (hue + 40) % 360;
    const hor = G.topY;
    // étoiles
    g.fillStyle = "#fff";
    for (const [x, y, r, ph] of this.etoiles) {
      const yy = y * hor * 1.4;
      if (yy > hor) continue;
      g.globalAlpha = 0.25 + 0.35 * Math.sin(tAnim * 1.3 + ph) ** 2;
      g.fillRect(x * W, yy, r, r);
    }
    g.globalAlpha = 1;
    // lueur de l'horizon qui bat avec les basses
    const R = Math.max(W, H) * (0.55 + 0.12 * pulse);
    const rg = g.createRadialGradient(G.cx, hor, 0, G.cx, hor, R);
    rg.addColorStop(0, `hsla(${hue},100%,62%,${0.3 + 0.4 * pulse})`);
    rg.addColorStop(0.35, `hsla(${hue2},100%,45%,${0.1 + 0.16 * pulse})`);
    rg.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = rg; g.fillRect(0, 0, W, H);
    // le pulsar : une étoile qui tourne avec deux faisceaux
    g.save(); g.translate(G.cx, hor); g.globalCompositeOperation = "lighter";
    const ang = tAnim * 0.6, lf = Math.max(W, H);
    for (let k = 0; k < 2; k++) {
      g.rotate(ang + k * Math.PI);
      const fg = g.createLinearGradient(0, 0, lf, 0);
      fg.addColorStop(0, `hsla(${hue},100%,80%,${(0.16 + 0.22 * pulse) * (this.faisceau || 1)})`); fg.addColorStop(1, "hsla(0,0%,100%,0)");
      g.fillStyle = fg; g.beginPath(); g.moveTo(0, 0); g.lineTo(lf, -lf * 0.05); g.lineTo(lf, lf * 0.05); g.closePath(); g.fill();
      g.rotate(-(ang + k * Math.PI));
    }
    const cg = g.createRadialGradient(0, 0, 0, 0, 0, 46 + 30 * pulse);
    cg.addColorStop(0, "rgba(255,255,255,.95)"); cg.addColorStop(0.25, `hsla(${hue},100%,70%,.7)`); cg.addColorStop(1, "hsla(0,0%,0%,0)");
    g.fillStyle = cg; g.beginPath(); g.arc(0, 0, 46 + 30 * pulse, 0, 6.29); g.fill();
    g.restore();
    // sol quadrillé (sous l'horizon)
    g.save();
    g.beginPath(); g.rect(0, hor, W, H - hor); g.clip();
    const fy = g.createLinearGradient(0, hor, 0, H);
    fy.addColorStop(0, `hsla(${hue},90%,20%,.0)`); fy.addColorStop(1, `hsla(${hue},90%,16%,.55)`);
    g.fillStyle = fy; g.fillRect(0, hor, W, H - hor);
    g.strokeStyle = `hsla(${hue2},100%,65%,${0.13 + 0.12 * pulse})`; g.lineWidth = 1;
    const vy = G.hitY - (G.hitY - G.topY) / (1 - G.s1);     // point de fuite
    g.beginPath();
    for (let k = -14; k <= 14; k++) { const xb = G.cx + k * G.larg * 0.42; g.moveTo(G.cx + (xb - G.cx) * (hor - vy) / (H * 1.3 - vy), hor); g.lineTo(xb, H * 1.3); }
    g.stroke();
    const def = (tAnim * 0.9) % 1;
    g.beginPath();
    for (let k = 0; k < 14; k++) { const p = this.proj(G, (k - def) * 0.16 + 0.02); if (p.y < hor) continue; g.moveTo(0, p.y); g.lineTo(W, p.y); }
    g.stroke();
    g.restore();
  }

  // ------------------------------------------------------------ menus : juste le décor animé
  dessinerMenu(tAnim) {
    const g = this.g; g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    const G = this.geo(4);
    G.topY = this.H * (G.portrait ? 0.72 : 0.7);
    this.faisceau = 0.5;
    const pulse = Math.pow(Math.max(0, Math.sin(tAnim * Math.PI * 2 * 0.9)), 8);
    this.dessinerFond(g, G, 0.35 + 0.25 * Math.sin(tAnim * 0.2), pulse, tAnim);
  }

  // ------------------------------------------------------------ jeu
  dessinerJeu(dtImg, enPause) {
    const P = this.partie, g = this.g, L = P.L, G = this.geo(L), A = P.analyse, R = P.reglages;
    this.reduit = !!R.effetsReduits; this.faisceau = 1;
    const tI = P.etat === "pret" ? -AVANCE : P.tempsImage();
    const tS = P.etat === "pret" ? -AVANCE : P.tempsSon();
    const vt = 1.55 / (R.vitesse || 1);
    // pulsation des basses
    const pl = A.pulses || [];
    while (this.pulsePtr < pl.length - 1 && pl[this.pulsePtr + 1][0] / 1000 <= tS) this.pulsePtr++;
    while (this.pulsePtr > 0 && pl[this.pulsePtr][0] / 1000 > tS) this.pulsePtr--;
    let pulse = 0;
    if (pl.length && pl[this.pulsePtr][0] / 1000 <= tS) pulse = pl[this.pulsePtr][1] * Math.exp(-(tS - pl[this.pulsePtr][0] / 1000) / 0.13);
    if (this.reduit) pulse *= 0.4;
    const D = 240 / A.bpm, mi = Math.max(0, Math.min(A.intensite.length - 1, Math.floor((tS - A.mesure0) / D)));
    const intens = A.intensite.length ? A.intensite[mi] : 0.5;
    this.intensLisse = this.intensLisse == null ? intens : this.intensLisse + (intens - this.intensLisse) * Math.min(1, dtImg * 2);

    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.dessinerFond(g, G, this.intensLisse, pulse, this.t);
    // secousse
    if (this.secousse > 0.1 && !this.reduit) {
      g.translate((Math.random() - 0.5) * this.secousse, (Math.random() - 0.5) * this.secousse);
      this.secousse *= Math.pow(0.002, dtImg);
    } else this.secousse = 0;

    // ---- la piste
    const bas = this.proj(G, -0.3), haut = this.proj(G, 1);
    const xg = s => G.cx - G.larg / 2 * s, xd = s => G.cx + G.larg / 2 * s;
    g.fillStyle = "rgba(6,4,18,.82)";
    g.beginPath(); g.moveTo(xg(haut.s), haut.y); g.lineTo(xd(haut.s), haut.y); g.lineTo(xd(bas.s), bas.y); g.lineTo(xg(bas.s), bas.y); g.closePath(); g.fill();
    // faisceaux des pistes appuyées
    for (let l = 0; l < L; l++) {
      const a = Math.max(P.appuye[l] ? 0.55 : 0, this.flash[l] * 0.7);
      if (a < 0.02) continue;
      const p2 = this.proj(G, 0.55), c = this.couls[l];
      const x0 = this.xPiste(G, l - 0.5, 1), x1 = this.xPiste(G, l + 0.5, 1), x2 = this.xPiste(G, l + 0.5, p2.s), x3 = this.xPiste(G, l - 0.5, p2.s);
      const lg = g.createLinearGradient(0, G.hitY, 0, p2.y);
      lg.addColorStop(0, hexA(c, 0.5 * a)); lg.addColorStop(1, hexA(c, 0));
      g.fillStyle = lg; g.beginPath(); g.moveTo(x0, G.hitY); g.lineTo(x1, G.hitY); g.lineTo(x2, p2.y); g.lineTo(x3, p2.y); g.closePath(); g.fill();
    }
    // lignes des temps et des mesures qui défilent
    const P0 = 60 / A.bpm;
    const k0 = Math.ceil((tI - 0.3 * vt - A.mesure0) / P0), k1 = Math.floor((tI + vt - A.mesure0) / P0);
    for (let k = k0; k <= k1; k++) {
      const tb = A.mesure0 + k * P0, p = this.proj(G, (tb - tI) / vt);
      const mes = ((k % 4) + 4) % 4 === 0;
      g.strokeStyle = mes ? `rgba(190,160,255,${0.35 * Math.min(1, (1 - (tb - tI) / vt) * 4)})` : `rgba(150,130,230,${0.13 * Math.min(1, (1 - (tb - tI) / vt) * 4)})`;
      g.lineWidth = mes ? 2 : 1;
      g.beginPath(); g.moveTo(xg(p.s), p.y); g.lineTo(xd(p.s), p.y); g.stroke();
    }
    // séparations des pistes
    g.strokeStyle = "rgba(170,150,255,.16)"; g.lineWidth = 1; g.beginPath();
    for (let l = 1; l < L; l++) { g.moveTo(this.xPiste(G, l - 0.5, haut.s), haut.y); g.lineTo(this.xPiste(G, l - 0.5, bas.s), bas.y); }
    g.stroke();
    // bords lumineux
    g.globalCompositeOperation = "lighter";
    for (const [cote, c] of [[-1, "#2de2ff"], [1, "#ff4fd8"]]) {
      const xa = cote < 0 ? xg(haut.s) : xd(haut.s), xb = cote < 0 ? xg(bas.s) : xd(bas.s);
      for (const [w, a] of [[10, 0.08 + 0.1 * pulse], [4, 0.25], [1.5, 0.9]]) {
        g.strokeStyle = hexA(c, a); g.lineWidth = w; g.beginPath(); g.moveTo(xa, haut.y); g.lineTo(xb, bas.y); g.stroke();
      }
    }
    g.globalCompositeOperation = "source-over";

    // ---- cibles (ligne de frappe)
    const lw = G.larg / L;
    g.globalCompositeOperation = "lighter";
    g.strokeStyle = `rgba(255,255,255,${0.35 + 0.3 * pulse})`; g.lineWidth = 2;
    g.beginPath(); g.moveTo(xg(1), G.hitY); g.lineTo(xd(1), G.hitY); g.stroke();
    g.globalCompositeOperation = "source-over";
    for (let l = 0; l < L; l++) {
      const x = this.xPiste(G, l, 1), c = this.couls[l], w = lw * 0.84, h = Math.max(16, lw * 0.3);
      const on = P.appuye[l] || this.flash[l] > 0.3;
      g.lineWidth = 3; g.strokeStyle = hexA(c, on ? 1 : 0.65);
      rrect(g, x - w / 2, G.hitY - h / 2, w, h, h * 0.35);
      g.fillStyle = hexA(c, on ? 0.45 : 0.08); g.fill(); g.stroke();
      if (on) { g.globalCompositeOperation = "lighter"; g.drawImage(this.spritePoint(c), x - w * 0.7, G.hitY - w * 0.7, w * 1.4, w * 1.4); g.globalCompositeOperation = "source-over"; }
      // la touche
      const lab = (R.touches[L] || [])[l];
      if (lab && !G.portrait) {
        g.fillStyle = hexA(c, 0.85); g.font = `700 ${Math.round(Math.min(18, lw * 0.2))}px system-ui,sans-serif`; g.textAlign = "center"; g.textBaseline = "top";
        g.fillText(lab[1], x, G.hitY + h / 2 + 8);
      }
    }

    // ---- notes
    const visibles = [];
    for (const n of P.notes) {
      if (n.t - tI > vt * 1.02) break;
      const fin = n.t + n.d;
      if (fin - tI < -0.45 * vt) continue;
      if (n.etat === 2 && !(n.d > 0 && n.queue == null)) continue;       // touchée et finie
      visibles.push(n);
    }
    // corps des notes longues
    for (const n of visibles) {
      if (!(n.d > 0)) continue;
      const tenue = n.etat === 1, rate = n.etat === 3 || n.etat === 4;
      const tDeb = tenue ? Math.max(n.t, tI) : n.t;
      const tFin = Math.min(n.t + n.d, tI + vt);
      if (tFin <= tDeb) continue;
      const pa = this.proj(G, (tDeb - tI) / vt), pb = this.proj(G, (tFin - tI) / vt), c = rate ? "#6b6480" : this.couls[n.l];
      const wa = lw * 0.5 * pa.s, wb = lw * 0.5 * pb.s, xa = this.xPiste(G, n.l, pa.s), xb = this.xPiste(G, n.l, pb.s);
      const al = rate ? 0.25 : tenue ? 0.55 + 0.15 * Math.sin(this.t * 30) : 0.34;
      g.fillStyle = hexA(c, al);
      g.beginPath(); g.moveTo(xa - wa * 0.62, pa.y); g.lineTo(xa + wa * 0.62, pa.y); g.lineTo(xb + wb * 0.62, pb.y); g.lineTo(xb - wb * 0.62, pb.y); g.closePath(); g.fill();
      g.strokeStyle = hexA(rate ? "#9a94ad" : "#ffffff", rate ? 0.3 : 0.75); g.lineWidth = Math.max(1.5, 4 * pa.s);
      g.beginPath(); g.moveTo(xa, pa.y); g.lineTo(xb, pb.y); g.stroke();
      // bout de la note longue
      if (tFin === n.t + n.d) { g.fillStyle = hexA(c, rate ? 0.4 : 0.9); rrect(g, xb - wb * 0.7, pb.y - 4 * pb.s, wb * 1.4, 8 * pb.s, 4 * pb.s); g.fill(); }
    }
    // barres des accords
    g.lineWidth = 3;
    for (const n of visibles) {
      if (!n.accord || n.accord.l < n.l || n.etat !== 0 || n.accord.etat !== 0) continue;
      const p = this.proj(G, (n.t - tI) / vt);
      g.strokeStyle = `rgba(255,255,255,${0.55 * Math.min(1, (1 - (n.t - tI) / vt) * 5)})`; g.lineWidth = Math.max(1.5, 4 * p.s);
      g.beginPath(); g.moveTo(this.xPiste(G, n.accord.l, p.s), p.y); g.lineTo(this.xPiste(G, n.l, p.s), p.y); g.stroke();
    }
    // têtes des notes
    for (let i = visibles.length - 1; i >= 0; i--) {
      const n = visibles[i];
      if (n.etat === 2) continue;
      let tt = n.t;
      if (n.etat === 1) tt = Math.max(n.t, tI);
      const dz = (tt - tI) / vt, p = this.proj(G, dz), x = this.xPiste(G, n.l, p.s);
      const rate = n.etat === 3 || n.etat === 4;
      const w = lw * 0.9 * p.s, h = w * 96 / 220;
      g.globalAlpha = Math.max(0, Math.min(1, (1 - dz) * 6)) * (rate ? 0.35 : 1) * (dz < 0 && !rate && n.etat !== 1 ? Math.max(0, 1 + dz * 6) : 1);
      g.drawImage(this.spriteNote(rate ? "#5d5670" : this.couls[n.l], L), x - w / 2, p.y - h / 2, w, h);
      g.globalAlpha = 1;
    }

    // ---- particules, anneaux
    g.globalCompositeOperation = "lighter";
    for (let i = this.parts.length - 1; i >= 0; i--) {
      const q = this.parts[i];
      q.vie += dtImg;
      if (q.vie >= q.max) { this.parts.splice(i, 1); continue; }
      q.vy += 900 * dtImg; q.x += q.vx * dtImg; q.y += q.vy * dtImg; q.vx *= 0.985;
      const a = 1 - q.vie / q.max, s = q.taille * (0.5 + a);
      g.globalAlpha = a; g.drawImage(this.spritePoint(q.c), q.x - s / 2, q.y - s / 2, s, s);
    }
    g.globalAlpha = 1;
    for (let i = this.anneaux.length - 1; i >= 0; i--) {
      const r = this.anneaux[i]; r.vie += dtImg;
      if (r.vie >= r.max) { this.anneaux.splice(i, 1); continue; }
      const a = 1 - r.vie / r.max;
      g.strokeStyle = hexA(r.c, a * 0.9); g.lineWidth = r.centre ? 6 * a + 1 : 3 * a + 1;
      g.beginPath();
      if (r.centre) g.arc(r.x, r.y, 40 + (1 - a) * Math.max(G.W, G.H) * 0.5, 0, 6.29);
      else { const x = this.xPiste(G, r.l, 1); g.ellipse(x, G.hitY, lw * (0.45 + (1 - a) * 0.6), lw * (0.16 + (1 - a) * 0.22), 0, 0, 6.29); }
      g.stroke();
    }
    g.globalCompositeOperation = "source-over";
    for (let l = 0; l < L; l++) { this.flash[l] = Math.max(0, this.flash[l] - dtImg * 5); }

    // ---- textes : jugement, combo, multiplicateur
    const yCombo = G.topY + (G.hitY - G.topY) * 0.36;
    g.textAlign = "center"; g.textBaseline = "middle";
    for (const pp of this.popups) pp.vie += dtImg;
    const pp = this.popups[this.popups.length - 1];
    if (pp && pp.vie < 0.6) {
      const s = pp.vie < 0.1 ? 1.3 - pp.vie * 3 : 1, a = pp.vie > 0.4 ? 1 - (pp.vie - 0.4) / 0.2 : 1;
      g.save(); g.translate(G.cx, G.hitY - Math.min(G.H * 0.17, 150)); g.scale(s, s); g.globalAlpha = a;
      const fz = Math.round(Math.max(26, Math.min(46, G.larg * 0.075)));
      g.font = `900 ${fz}px "Segoe UI",system-ui,sans-serif`;
      g.lineWidth = 6; g.strokeStyle = "rgba(4,2,12,.85)"; g.strokeText(NOMS[pp.j], 0, 0);
      g.fillStyle = COUL_JUGE[pp.j]; g.fillText(NOMS[pp.j], 0, 0);
      if (pp.dt != null && pp.j !== "parfait" || (pp.dt != null && Math.abs(pp.dt) > 0.015)) {
        g.font = `700 ${Math.round(fz * 0.42)}px system-ui,sans-serif`; g.fillStyle = "rgba(230,225,255,.85)";
        const ms = Math.round(pp.dt * 1000);
        g.fillText((ms > 0 ? "+" : "") + ms + " ms" + (ms > 0 ? " (en retard)" : ms < 0 ? " (en avance)" : ""), 0, fz * 0.75);
      }
      g.restore();
    }
    if (P.combo >= 4) {
      const fz = Math.round(Math.max(44, Math.min(92, G.larg * 0.16)));
      g.font = `900 ${fz}px "Segoe UI",system-ui,sans-serif`;
      g.globalAlpha = 0.92; g.lineWidth = 8; g.strokeStyle = "rgba(4,2,12,.7)"; g.strokeText(P.combo, G.cx, yCombo);
      const cg = g.createLinearGradient(0, yCombo - fz / 2, 0, yCombo + fz / 2);
      cg.addColorStop(0, "#ffffff"); cg.addColorStop(1, this.couls[Math.min(L - 1, P.mult - 1)] || "#2de2ff");
      g.fillStyle = cg; g.fillText(P.combo, G.cx, yCombo);
      g.font = `800 ${Math.round(fz * 0.2)}px system-ui,sans-serif`; g.fillStyle = "rgba(220,210,255,.8)";
      if (g.letterSpacing !== undefined) g.letterSpacing = "4px";
      g.fillText("COMBO", G.cx, yCombo + fz * 0.62);
      if (g.letterSpacing !== undefined) g.letterSpacing = "0px";
      g.globalAlpha = 1;
    }
    if (this.multTexte) {
      const m = this.multTexte; m.vie += dtImg;
      if (m.vie > 1) this.multTexte = null;
      else {
        const s = 1 + 1.4 * Math.pow(1 - Math.min(1, m.vie / 0.25), 2), a = m.vie > 0.7 ? (1 - m.vie) / 0.3 : 1;
        g.save(); g.translate(G.cx, yCombo - Math.min(90, G.H * 0.1)); g.scale(s, s); g.globalAlpha = a;
        g.font = `900 ${Math.round(Math.max(30, G.larg * 0.08))}px "Segoe UI",system-ui,sans-serif`;
        g.fillStyle = "#fff"; g.shadowColor = "#ff4fd8"; g.shadowBlur = 20;
        g.fillText("×" + m.m + " !", 0, 0); g.restore();
      }
    }

    // ---- infos (score, précision, multiplicateur, énergie, progression)
    g.setTransform(this.dpr, 0, 0, this.dpr, 0, 0);
    this.dessinerHUD(g, G, tS);
    // éclair du multiplicateur
    if (this.eclair > 0.01) {
      g.globalCompositeOperation = "lighter"; g.globalAlpha = this.eclair;
      const rg = g.createRadialGradient(G.cx, yCombo, 0, G.cx, yCombo, Math.max(G.W, G.H) * 0.8);
      rg.addColorStop(0, this.eclairC); rg.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = rg; g.fillRect(0, 0, G.W, G.H);
      g.globalAlpha = 1; g.globalCompositeOperation = "source-over";
      this.eclair *= Math.pow(0.004, dtImg);
    }
    // énergie basse : bord rouge
    if (P.energie < 0.25 && P.etat === "jeu") {
      const a = (0.25 - P.energie) * 2.2 * (0.6 + 0.4 * Math.sin(this.t * 8));
      const vg = g.createRadialGradient(G.cx, G.H / 2, Math.min(G.W, G.H) * 0.35, G.cx, G.H / 2, Math.max(G.W, G.H) * 0.75);
      vg.addColorStop(0, "rgba(255,0,60,0)"); vg.addColorStop(1, `rgba(255,0,60,${a})`);
      g.fillStyle = vg; g.fillRect(0, 0, G.W, G.H);
    }
    // décompte
    if (tS < 0.6 && !enPause && P.etat !== "fini") {
      const n = Math.ceil(-tS), f = (-tS) % 1;
      const txt = tS < 0 ? (n <= 3 ? String(n) : "") : "C'est parti !";
      if (txt) {
        const s = tS < 0 ? 0.8 + 0.6 * f : 1 + tS * 0.4, a = tS < 0 ? Math.min(1, f * 3) : 1 - tS / 0.6;
        g.save(); g.translate(G.cx, G.topY + (G.hitY - G.topY) * 0.42); g.scale(s, s); g.globalAlpha = Math.max(0, a);
        g.textAlign = "center"; g.textBaseline = "middle";
        g.font = `900 ${tS < 0 ? 110 : 54}px "Segoe UI",system-ui,sans-serif`;
        g.lineWidth = 10; g.strokeStyle = "rgba(4,2,12,.8)"; g.strokeText(txt, 0, 0);
        const cg = g.createLinearGradient(0, -55, 0, 55); cg.addColorStop(0, "#fff"); cg.addColorStop(1, "#ff4fd8");
        g.fillStyle = cg; g.fillText(txt, 0, 0);
        if (tS < 0) { g.strokeStyle = `rgba(45,226,255,${0.8 * (1 - f)})`; g.lineWidth = 4; g.beginPath(); g.arc(0, 0, 80 + (1 - f) * 40, 0, 6.29); g.stroke(); }
        g.restore();
      }
    }
    for (let l = 0; l < L; l++) this.appuiT[l] = Math.max(0, this.appuiT[l] - dtImg * 6);
  }

  dessinerHUD(g, G, tS) {
    const P = this.partie, W = G.W, H = G.H, port = G.portrait;
    // progression
    const prog = Math.max(0, Math.min(1, tS / P.duree));
    g.fillStyle = "rgba(255,255,255,.08)"; g.fillRect(0, 0, W, 4);
    const pg = g.createLinearGradient(0, 0, W, 0); pg.addColorStop(0, "#2de2ff"); pg.addColorStop(1, "#ff4fd8");
    g.fillStyle = pg; g.fillRect(0, 0, W * prog, 4);
    // score + précision
    const pad = port ? 14 : 26;
    g.textAlign = "right"; g.textBaseline = "top";
    g.font = `900 ${port ? 28 : 40}px "Segoe UI",system-ui,sans-serif`;
    g.fillStyle = "#fff"; g.fillText(P.score.toLocaleString("fr-FR"), W - pad, port ? 16 : 22);
    g.font = `700 ${port ? 15 : 18}px system-ui,sans-serif`; g.fillStyle = "#b9b0e0";
    g.fillText(P.precision.toFixed(2).replace(".", ",") + " %", W - pad, port ? 50 : 68);
    // titre
    g.textAlign = "left";
    g.font = `800 ${port ? 15 : 18}px system-ui,sans-serif`; g.fillStyle = "#ece6ff";
    const maxC = port ? Math.max(10, Math.floor((W - 200) / 9)) : 28;
    const titre = P.morceau.titre.length > maxC ? P.morceau.titre.slice(0, maxC - 1) + "…" : P.morceau.titre;
    g.fillText(titre, port ? 64 : 86, port ? 18 : 24);
    g.font = `600 ${port ? 12 : 14}px system-ui,sans-serif`; g.fillStyle = "#a99bc9";
    g.fillText(({ facile: "Facile", normal: "Normal", difficile: "Difficile", expert: "Expert" })[P.diff] + (P.L !== 4 ? " · " + P.L + " pistes" : "") + (P.sansEchec ? " · sans échec" : ""), port ? 64 : 86, port ? 38 : 48);
    // multiplicateur
    const mx = port ? 36 : G.cx - G.larg / 2 - 70, my = port ? 96 : G.hitY - 70, mr = port ? 20 : 32;
    const prog10 = P.mult >= 4 ? 1 : (P.combo % 10) / 10;
    g.lineWidth = 5; g.strokeStyle = "rgba(255,255,255,.1)"; g.beginPath(); g.arc(mx, my, mr, 0, 6.29); g.stroke();
    const mc = ["#ffffff", "#ffffff", "#2de2ff", "#b26bff", "#ff4fd8"][P.mult];
    g.strokeStyle = mc; g.beginPath(); g.arc(mx, my, mr, -Math.PI / 2, -Math.PI / 2 + prog10 * 6.283); g.stroke();
    g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = mc;
    g.font = `900 ${port ? 18 : 26}px "Segoe UI",system-ui,sans-serif`; g.fillText("×" + P.mult, mx, my + 1);
    // énergie
    const e = P.energie, ec = e > 0.5 ? "#4dff9a" : e > 0.25 ? "#ffd23f" : "#ff4d6d";
    if (port) {
      const x0 = 72, w = W - 72 - 16, y0 = 88;
      g.fillStyle = "rgba(255,255,255,.1)"; rrect(g, x0, y0, w, 8, 4); g.fill();
      g.fillStyle = ec; rrect(g, x0, y0, Math.max(8, w * e), 8, 4); g.fill();
      g.font = "700 10px system-ui"; g.fillStyle = "#a99bc9"; g.textAlign = "left"; g.fillText(P.sansEchec ? "ÉNERGIE (sans échec)" : "ÉNERGIE", x0, y0 + 20);
    } else {
      const x0 = G.cx + G.larg / 2 + 44, y1 = G.hitY, y0 = G.topY + (G.hitY - G.topY) * 0.25, h = y1 - y0;
      g.fillStyle = "rgba(255,255,255,.08)"; rrect(g, x0, y0, 12, h, 6); g.fill();
      const eg = g.createLinearGradient(0, y1, 0, y0); eg.addColorStop(0, ec); eg.addColorStop(1, "#ffffff");
      g.fillStyle = eg; rrect(g, x0, y1 - Math.max(12, h * e), 12, Math.max(12, h * e), 6); g.fill();
      g.save(); g.translate(x0 + 30, y0 + h / 2); g.rotate(-Math.PI / 2);
      g.font = "800 12px system-ui"; g.fillStyle = "#a99bc9";
      if (g.letterSpacing !== undefined) g.letterSpacing = "3px";
      g.fillText(P.sansEchec ? "ÉNERGIE · SANS ÉCHEC" : "ÉNERGIE", 0, 0);
      if (g.letterSpacing !== undefined) g.letterSpacing = "0px";
      g.restore();
    }
  }
}

// graphique de précision dans le temps (écran des résultats)
export function dessinerGraphe(cv, histo, duree) {
  const dpr = Math.min(2, devicePixelRatio || 1), W = cv.clientWidth || 600, H = cv.clientHeight || 200;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, W, H);
  const m = 14, max = FENETRES.max * 1000, y = ms => H / 2 - (ms / max) * (H / 2 - m), x = t => m + (W - 2 * m) * Math.max(0, Math.min(1, t / duree));
  // zones des fenêtres
  for (const [f, c] of [[FENETRES.bien, "rgba(255,210,63,.07)"], [FENETRES.super, "rgba(77,255,154,.08)"], [FENETRES.parfait, "rgba(125,249,255,.12)"]]) {
    g.fillStyle = c; g.fillRect(m, y(f * 1000), W - 2 * m, y(-f * 1000) - y(f * 1000));
  }
  g.strokeStyle = "rgba(255,255,255,.35)"; g.setLineDash([4, 4]); g.beginPath(); g.moveTo(m, H / 2); g.lineTo(W - m, H / 2); g.stroke(); g.setLineDash([]);
  g.font = "600 11px system-ui"; g.fillStyle = "rgba(220,210,255,.6)"; g.textAlign = "right";
  g.fillText("en retard ↑", W - m - 4, m + 10); g.fillText("en avance ↓", W - m - 4, H - m - 4);
  // points
  for (const [t, ms, j] of histo) {
    if (j === "rate") { g.fillStyle = "rgba(255,77,109,.9)"; g.fillRect(x(t) - 1, m, 2, H - 2 * m); continue; }
    if (ms == null) continue;
    g.fillStyle = COUL_JUGE[j]; g.beginPath(); g.arc(x(t), y(Math.max(-max, Math.min(max, ms))), 2.2, 0, 6.29); g.fill();
  }
  // précision glissante
  const pts = [], fen = 24, poids = { parfait: 1, super: 0.75, bien: 0.4, rate: 0 };
  for (let i = 0; i < histo.length; i++) {
    let s = 0, n = 0; for (let k = Math.max(0, i - fen); k <= i; k++) { s += poids[histo[k][2]]; n++; }
    pts.push([histo[i][0], s / n]);
  }
  if (pts.length > 1) {
    g.strokeStyle = "#ff4fd8"; g.lineWidth = 2.5; g.beginPath();
    pts.forEach(([t, p], i) => { const yy = H - m - 6 - p * (H - 2 * m - 12); i ? g.lineTo(x(t), yy) : g.moveTo(x(t), yy); });
    g.stroke();
  }
}
