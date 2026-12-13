// Orchestre — la partition qui défile : vraie portée (une par piste, clé de sol / fa / percussion) ou piano-roll
import { clamp, armure, estNoire, nomNote } from "./util.js";
import { KIT_ALIAS } from "./instruments.js";

const POLICE_MUS = "'Segoe UI Symbol','Noto Music','Noto Sans Symbols 2','Apple Symbols','Bravura',serif";
const DUREES = [4, 3, 2, 1.5, 1, 0.75, 0.5, 0.25];
const LETTRE_D = [0, 0, 1, 1, 2, 3, 3, 4, 4, 5, 5, 6], ALT_D = [0, 1, 0, 1, 0, 0, 1, 0, 1, 0, 1, 0];
const LETTRE_B = [0, 1, 1, 2, 2, 3, 4, 4, 5, 5, 6, 6], ALT_B = [0, -1, 0, -1, 0, 0, -1, 0, -1, 0, -1, 0];
const ORDRE_D = [3, 0, 4, 1, 5, 2, 6], ORDRE_B = [6, 2, 5, 1, 4, 0, 3];
const POS_D = [38, 35, 39, 36, 33, 37, 34], POS_B = [34, 37, 33, 36, 32, 35, 31];      // clé de sol ; clé de fa = −14
// batterie : hauteur sur la portée (pas diatoniques, clé de sol) et tête en croix
const BATT = { 36: [31], 35: [31], 38: [35], 40: [35], 37: [35, 1], 39: [35, 1], 42: [39, 1], 44: [29, 1], 46: [39, 2], 49: [40, 1], 57: [40, 1], 55: [40, 1],
  51: [38, 1], 59: [38, 1], 53: [38, 1], 52: [41, 1], 48: [37], 50: [37], 45: [36], 47: [36], 41: [33], 43: [33] };

function ecrire(midi, bemols) {
  const pc = ((midi % 12) + 12) % 12, oct = Math.floor(midi / 12) - 1;
  const l = (bemols ? LETTRE_B : LETTRE_D)[pc], a = (bemols ? ALT_B : ALT_D)[pc];
  return { dn: oct * 7 + l, lettre: l, alt: a };
}
const dureeGlyphe = d => DUREES.reduce((b, x) => (Math.abs(x - d) < Math.abs(b - d) ? x : b), 4);

export function creerPartition(cv, { surClic } = {}) {
  let mode = "portee", px = 34, debut = 0, glisse = null, auto = true;
  const MARGE = 92, HB = 104, GAP = 8;
  const st = { projet: null, beat: 0, joue: false, actifs: null };

  function taille() {
    const r = cv.getBoundingClientRect(), dpr = Math.min(2, window.devicePixelRatio || 1);
    const p = st.projet, nb = p ? Math.max(1, p.pistes.filter(x => x.notes.length).length) : 1;
    const h = mode === "portee" ? Math.max(130, nb * HB + 14) : Math.max(220, Math.min(420, 180 + nb * 30));
    if (cv.style.height !== h + "px") cv.style.height = h + "px";
    const w = Math.max(200, Math.round(r.width));
    if (cv.width !== Math.round(w * dpr) || cv.height !== Math.round(h * dpr)) { cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); }
    const g = cv.getContext("2d"); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { g, w, h };
  }
  const xDe = b => MARGE + (b - debut) * px;
  const beatDe = x => debut + (x - MARGE) / px;

  // ------------------------------------------------------------ portée
  function dessinerPortee(g, w, h) {
    const p = st.projet, bem = armure(p.ton) < 0, nArm = Math.abs(armure(p.ton));
    const acc = new Array(7).fill(0);
    (bem ? ORDRE_B : ORDRE_D).slice(0, nArm).forEach(l => { acc[l] = bem ? -1 : 1; });
    const pistes = p.pistes.filter(x => x.notes.length);
    const visibles = (w - MARGE) / px, fin = debut + visibles;
    if (!pistes.length) {
      g.fillStyle = "#8f87ab"; g.font = "600 14px 'Segoe UI',system-ui,sans-serif"; g.textAlign = "left";
      g.fillText("Ta partition s'écrira ici quand tu enregistreras (bouton ⏺).", 20, 70);
      return;
    }
    pistes.forEach((pi, n) => {
      const y0 = 14 + n * HB, yb = y0 + 66;                         // y de la ligne du bas
      const batt = pi.instrument === "batterie";
      const moy = pi.notes.reduce((s, x) => s + x.midi, 0) / pi.notes.length;
      const fa = !batt && moy < 57;
      const bas = fa ? 18 : 30;                                     // dn de la ligne du bas (sol2 / mi4)
      const yDn = dn => yb - (dn - bas) * GAP / 2;
      // fond de la piste
      g.fillStyle = "rgba(255,255,255,.018)"; g.fillRect(0, y0 - 6, w, HB - 6);
      // lignes
      g.strokeStyle = "rgba(220,215,255,.32)"; g.lineWidth = 1;
      for (let i = 0; i < 5; i++) { const y = Math.round(yb - i * GAP) + 0.5; g.beginPath(); g.moveTo(8, y); g.lineTo(w - 4, y); g.stroke(); }
      // mesures et numéros
      const m0 = Math.max(0, Math.floor(debut / 4)), m1 = Math.ceil(fin / 4);
      g.font = "600 10px 'Segoe UI',system-ui,sans-serif"; g.textAlign = "left";
      for (let m = m0; m <= m1; m++) {
        const x = xDe(m * 4); if (x < MARGE - 1 || x > w) continue;
        g.fillStyle = "rgba(220,215,255,.45)"; g.fillRect(Math.round(x), yb - 4 * GAP, 1, 4 * GAP);
        if (n === 0) { g.fillStyle = "rgba(220,215,255,.5)"; g.fillText(String(m + 1), x + 3, y0 - 0); }
      }
      // pauses : mesure vide = pause de ronde
      for (let m = m0; m < m1; m++) {
        if (pi.notes.some(x => x.t < (m + 1) * 4 && x.t + x.d > m * 4)) continue;
        const x = xDe(m * 4 + 2); if (x < MARGE + 6 || x > w) continue;
        g.fillStyle = "rgba(220,215,255,.38)"; g.fillRect(x - 5, yb - 3 * GAP, 10, 4);
      }
      // notes visibles
      const coul = pi.couleur;
      const groupes = new Map();
      for (const x of pi.notes) {
        if (x.t > fin + 1) break;
        if (x.t + Math.max(x.d, 0.5) < debut - 0.5) continue;
        const k = Math.round(x.t * 48);
        if (!groupes.has(k)) groupes.set(k, []);
        groupes.get(k).push(x);
      }
      g.save(); g.beginPath(); g.rect(MARGE - 4, y0 - 10, w - MARGE + 4, HB); g.clip();
      groupes.forEach(gr => {
        const t = gr[0].t, x = xDe(t);
        const dur = dureeGlyphe(Math.max(...gr.map(z => z.d)));
        const pos = gr.map(z => {
          if (batt) { const b = BATT[z.midi] || BATT[KIT_ALIAS[z.midi]] || [35]; return { z, dn: b[0], croix: b[1] || 0, alt: null }; }
          const e = ecrire(z.midi, bem);
          return { z, dn: e.dn, alt: e.alt !== acc[e.lettre] ? e.alt : null };
        });
        const lo = Math.min(...pos.map(q => q.dn)), hi = Math.max(...pos.map(q => q.dn));
        const enHaut = batt || (lo + hi) / 2 < bas + 4;
        const vif = pos.some(q => st.actifs && st.actifs.has(q.z));
        g.fillStyle = coul; g.strokeStyle = coul;
        if (vif) { g.shadowColor = coul; g.shadowBlur = 14; }
        // lignes supplémentaires
        g.lineWidth = 1.2; g.globalAlpha = 0.75;
        for (let d = bas - 2; d >= lo; d -= 2) { const y = yDn(d); g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + 8, y); g.stroke(); }
        for (let d = bas + 10; d <= hi; d += 2) { const y = yDn(d); g.beginPath(); g.moveTo(x - 8, y); g.lineTo(x + 8, y); g.stroke(); }
        g.globalAlpha = 1;
        // têtes
        pos.forEach(q => {
          const y = yDn(q.dn), vide = dur >= 2 && !batt;
          g.lineWidth = 1.6;
          if (q.croix) {
            g.beginPath(); g.moveTo(x - 4, y - 4); g.lineTo(x + 4, y + 4); g.moveTo(x + 4, y - 4); g.lineTo(x - 4, y + 4); g.stroke();
            if (q.croix === 2) { g.lineWidth = 1; g.beginPath(); g.arc(x, y - 11, 3, 0, 7); g.stroke(); }
          } else {
            g.beginPath(); g.ellipse(x, y, 4.9, 3.5, -0.38, 0, 7);
            if (vide) { g.lineWidth = 1.7; g.stroke(); } else g.fill();
          }
          if (q.alt != null) {
            g.font = "15px " + POLICE_MUS; g.textAlign = "center";
            g.fillText(q.alt === 1 ? "♯" : q.alt === -1 ? "♭" : "♮", x - 12, y + 5);
          }
          if (dur === 3 || dur === 1.5 || dur === 0.75) { g.beginPath(); g.arc(x + 8, y - (q.dn % 2 === 0 ? 3 : 0), 1.6, 0, 7); g.fill(); }
          // durée réelle : un trait fin sous la note (lisible même si le rythme est simplifié)
          g.globalAlpha = vif ? 0.55 : 0.22;
          g.fillRect(x, y - 1, Math.max(0, q.z.d * px - 6), 2);
          g.globalAlpha = 1;
        });
        // hampe et crochets
        if (dur < 4 || batt) {
          g.lineWidth = 1.3;
          const sx = enHaut ? x + 4.3 : x - 4.3;
          const yA = enHaut ? yDn(lo) : yDn(hi), yB = enHaut ? yDn(hi) - 27 : yDn(lo) + 27;
          g.beginPath(); g.moveTo(sx, yA); g.lineTo(sx, yB); g.stroke();
          const cr = dur === 0.5 || dur === 0.75 ? 1 : dur === 0.25 ? 2 : 0;
          for (let i = 0; i < cr; i++) {
            const yy = yB + (enHaut ? i * 6 : -i * 6), s = enHaut ? 1 : -1;
            g.beginPath(); g.moveTo(sx, yy); g.quadraticCurveTo(sx + 9, yy + s * 7, sx + 7, yy + s * 15); g.stroke();
          }
        }
        g.shadowBlur = 0;
      });
      g.restore();
      // en-tête fixe : nom, clé, armure
      const fond = g.createLinearGradient(0, 0, MARGE, 0);
      fond.addColorStop(0, "#0b0816"); fond.addColorStop(0.85, "#0b0816"); fond.addColorStop(1, "rgba(11,8,22,0)");
      g.fillStyle = fond; g.fillRect(0, y0 - 10, MARGE, HB - 2);
      g.strokeStyle = "rgba(220,215,255,.32)"; g.lineWidth = 1;
      for (let i = 0; i < 5; i++) { const y = Math.round(yb - i * GAP) + 0.5; g.beginPath(); g.moveTo(8, y); g.lineTo(MARGE - 6, y); g.stroke(); }
      g.fillStyle = coul; g.font = "700 11px 'Segoe UI',system-ui,sans-serif"; g.textAlign = "left";
      g.fillText((pi.nom || "Piste").slice(0, 16) + (pi.muet ? " (muet)" : ""), 8, y0 - 1);
      g.fillStyle = "#e9e4ff";
      if (batt) { g.fillRect(16, yb - 3 * GAP, 3, 2 * GAP); g.fillRect(22, yb - 3 * GAP, 3, 2 * GAP); }
      else if (fa) { g.font = "34px " + POLICE_MUS; g.fillText("𝄢", 9, yb - 1.2 * GAP); }
      else { g.font = "44px " + POLICE_MUS; g.fillText("𝄞", 6, yb + 0.4 * GAP); }
      if (!batt) {
        g.font = "15px " + POLICE_MUS;
        (bem ? POS_B : POS_D).slice(0, nArm).forEach((d, i) => g.fillText(bem ? "♭" : "♯", 36 + i * 7, yDn(d - (fa ? 14 : 0)) + 5));
      }
    });
  }

  // ------------------------------------------------------------ piano-roll
  function dessinerRoll(g, w, h) {
    const p = st.projet, pistes = p.pistes.filter(x => x.notes.length);
    const mel = pistes.filter(x => x.instrument !== "batterie"), bat = pistes.filter(x => x.instrument === "batterie");
    let lo = 127, hi = 0;
    mel.forEach(pi => pi.notes.forEach(n => { lo = Math.min(lo, n.midi); hi = Math.max(hi, n.midi); }));
    if (lo > hi) { lo = 55; hi = 79; }
    lo = Math.max(0, lo - 2); hi = Math.min(127, hi + 2);
    const hBat = bat.length ? 70 : 0, hMel = h - hBat - 8;
    const rh = hMel / (hi - lo + 1);
    const fin = debut + (w - MARGE) / px;
    // rangées
    for (let m = lo; m <= hi; m++) {
      const y = 4 + (hi - m) * rh;
      g.fillStyle = estNoire(m) ? "rgba(255,255,255,.015)" : "rgba(255,255,255,.04)";
      g.fillRect(MARGE, y, w - MARGE, rh - 0.5);
      // petit clavier
      g.fillStyle = estNoire(m) ? "#1d1830" : "#d9d4ea"; g.fillRect(MARGE - 30, y, 26, rh - 0.5);
      if (m % 12 === 0 && rh > 5) { g.fillStyle = "#b8b0d6"; g.font = "600 10px 'Segoe UI',system-ui,sans-serif"; g.textAlign = "right"; g.fillText(nomNote(m), MARGE - 34, y + rh / 2 + 3.5); }
    }
    for (let b = Math.floor(debut); b <= fin; b++) {
      const x = xDe(b); if (x < MARGE) continue;
      g.fillStyle = b % 4 === 0 ? "rgba(220,215,255,.22)" : "rgba(220,215,255,.07)";
      g.fillRect(Math.round(x), 4, 1, h - 8);
      if (b % 4 === 0) { g.fillStyle = "rgba(220,215,255,.5)"; g.font = "600 10px 'Segoe UI',system-ui,sans-serif"; g.textAlign = "left"; g.fillText(String(b / 4 + 1), x + 3, 13); }
    }
    g.save(); g.beginPath(); g.rect(MARGE, 0, w - MARGE, h); g.clip();
    mel.forEach(pi => {
      for (const n of pi.notes) {
        if (n.t > fin) break;
        if (n.t + n.d < debut) continue;
        const x = xDe(n.t), y = 4 + (hi - n.midi) * rh, vif = st.actifs && st.actifs.has(n);
        g.fillStyle = pi.couleur; g.globalAlpha = vif ? 1 : 0.45 + 0.4 * (n.vel || 100) / 127;
        if (vif) { g.shadowColor = pi.couleur; g.shadowBlur = 16; }
        rond(g, x + 0.5, y + 0.5, Math.max(3, n.d * px - 1.5), Math.max(2.5, rh - 1.5), Math.min(4, rh / 2));
        g.shadowBlur = 0;
      }
    });
    g.globalAlpha = 1;
    if (bat.length) {
      const y0 = h - hBat - 2, rangs = [[49, 57, 55, 52], [51, 59, 53], [42, 44, 46], [48, 50, 45, 47, 41, 43], [38, 40, 37, 39], [36, 35]];
      g.fillStyle = "rgba(232,121,249,.06)"; g.fillRect(MARGE, y0, w - MARGE, hBat);
      const rh2 = hBat / rangs.length;
      bat.forEach(pi => {
        for (const n of pi.notes) {
          if (n.t > fin) break;
          if (n.t < debut - 0.5) continue;
          const r = rangs.findIndex(x => x.includes(n.midi)), y = y0 + (r < 0 ? 4 : r) * rh2, vif = st.actifs && st.actifs.has(n);
          g.fillStyle = pi.couleur; g.globalAlpha = vif ? 1 : 0.65;
          if (vif) { g.shadowColor = pi.couleur; g.shadowBlur = 14; }
          g.beginPath(); g.arc(xDe(n.t) + 3, y + rh2 / 2, Math.min(4.5, rh2 / 2 - 0.5), 0, 7); g.fill();
          g.shadowBlur = 0;
        }
      });
      g.globalAlpha = 1;
    }
    g.restore();
    if (bat.length) {
      g.fillStyle = "#e879f9"; g.font = "700 10.5px 'Segoe UI',system-ui,sans-serif"; g.textAlign = "right";
      g.fillText("Batterie", MARGE - 6, h - 40);
    }
  }
  function rond(g, x, y, w, h, r) {
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.fill();
  }

  // ------------------------------------------------------------ dessin général
  function dessiner() {
    if (!st.projet) return;
    const { g, w, h } = taille();
    const visibles = (w - MARGE) / px;
    if (st.joue && auto) {
      const cible = Math.max(0, st.beat - visibles * 0.28);
      debut = cible;
    }
    g.clearRect(0, 0, w, h);
    g.fillStyle = "#0b0816"; g.fillRect(0, 0, w, h);
    // ce qui est déjà joué
    const xc = xDe(st.beat);
    if (xc > MARGE) { g.fillStyle = "rgba(34,211,238,.045)"; g.fillRect(MARGE, 0, Math.min(w, xc) - MARGE, h); }
    if (mode === "portee") dessinerPortee(g, w, h); else dessinerRoll(g, w, h);
    // curseur de lecture
    if (xc >= MARGE - 2 && xc <= w) {
      const gr = g.createLinearGradient(0, 0, 0, h);
      gr.addColorStop(0, "rgba(34,211,238,0)"); gr.addColorStop(0.1, "#22d3ee"); gr.addColorStop(0.9, "#22d3ee"); gr.addColorStop(1, "rgba(34,211,238,0)");
      g.fillStyle = gr; g.shadowColor = "#22d3ee"; g.shadowBlur = 12;
      g.fillRect(Math.round(xc) - 1, 0, 2, h);
      g.shadowBlur = 0;
      g.fillStyle = "#22d3ee"; g.beginPath(); g.moveTo(xc - 6, 0); g.lineTo(xc + 6, 0); g.lineTo(xc, 8); g.fill();
    }
  }

  // ------------------------------------------------------------ interactions : glisser pour défiler, cliquer pour placer le curseur
  cv.addEventListener("pointerdown", e => {
    glisse = { x: e.clientX, d: debut, bouge: false };
    try { cv.setPointerCapture(e.pointerId); } catch (er) { }
  });
  cv.addEventListener("pointermove", e => {
    if (!glisse) return;
    const dx = e.clientX - glisse.x;
    if (Math.abs(dx) > 4) glisse.bouge = true;
    if (glisse.bouge) { debut = Math.max(0, glisse.d - dx / px); auto = false; dessiner(); }
  });
  cv.addEventListener("pointerup", e => {
    if (glisse && !glisse.bouge && surClic) {
      const r = cv.getBoundingClientRect(), x = e.clientX - r.left;
      if (x > MARGE) surClic(Math.max(0, Math.round(beatDe(x) * 4) / 4));
    }
    glisse = null;
  });
  cv.addEventListener("wheel", e => {
    if (Math.abs(e.deltaX) < Math.abs(e.deltaY) && !e.shiftKey) return;
    e.preventDefault();
    debut = Math.max(0, debut + (e.deltaX || e.deltaY) / px); auto = false; dessiner();
  }, { passive: false });

  return {
    maj(o) { Object.assign(st, o); if (o.joue) auto = true; dessiner(); },
    mode(m) { mode = m; dessiner(); }, modeActuel: () => mode,
    zoom(f) { px = clamp(px * f, 12, 120); dessiner(); },
    voir(beat) { const w = cv.clientWidth; debut = Math.max(0, beat - (w - MARGE) / px * 0.28); auto = true; dessiner(); },
    dessiner,
  };
}
