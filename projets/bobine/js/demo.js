/* Bobine — contenus de démo 100 % générés : scènes animées procédurales + musiques synthétisées */
(function () {
  'use strict';
  const BB = window.BB;
  const TAU = Math.PI * 2;

  function etoiles(g, w, h, n, seed, t, s) {
    const r = BB.rng(seed);
    for (let i = 0; i < n; i++) {
      const x = r() * w, y = r() * h * 0.75, z = r();
      const a = 0.35 + 0.65 * (0.5 + 0.5 * Math.sin(t * (1 + z * 3) + i));
      g.fillStyle = 'rgba(255,255,255,' + (a * (0.4 + z * 0.6)).toFixed(3) + ')';
      g.fillRect(x, y, (1 + z * 1.6) * s, (1 + z * 1.6) * s);
    }
  }

  const SCENES = {
    aurore: {
      nom: 'Aurore boréale', draw(g, t, w, h, seed) {
        const s = h / 1080;
        let gr = g.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, '#020617'); gr.addColorStop(0.6, '#0b1a3a'); gr.addColorStop(1, '#10284a');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        etoiles(g, w, h, 220, seed, t, s);
        g.globalCompositeOperation = 'lighter';
        const cols = [[94, 234, 212], [167, 139, 250], [244, 114, 182]];
        for (let b = 0; b < 3; b++) {
          const c = cols[b];
          for (let k = 0; k < 2; k++) {
            g.beginPath();
            const base = h * (0.28 + b * 0.09 + k * 0.03);
            for (let x = 0; x <= w; x += w / 60) {
              const u = x / w;
              const y = base + Math.sin(u * 5 + t * 0.6 + b * 1.7) * h * 0.06 + Math.sin(u * 11 - t * 0.9 + k) * h * 0.025;
              if (x === 0) g.moveTo(x, y); else g.lineTo(x, y);
            }
            for (let x = w; x >= 0; x -= w / 60) {
              const u = x / w;
              const y = base + h * (0.22 + 0.08 * Math.sin(u * 3 + t * 0.4 + b)) + Math.sin(u * 5 + t * 0.6 + b * 1.7) * h * 0.06;
              g.lineTo(x, y);
            }
            const gg = g.createLinearGradient(0, base - h * 0.05, 0, base + h * 0.3);
            gg.addColorStop(0, 'rgba(' + c + ',0)'); gg.addColorStop(0.25, 'rgba(' + c + ',0.32)'); gg.addColorStop(1, 'rgba(' + c + ',0)');
            g.fillStyle = gg; g.fill();
          }
        }
        g.globalCompositeOperation = 'source-over';
        // montagnes
        g.fillStyle = '#030712'; g.beginPath(); g.moveTo(0, h);
        for (let x = 0; x <= w; x += w / 40) g.lineTo(x, h * 0.82 - Math.abs(Math.sin(x / w * 7 + 1)) * h * 0.12 - Math.sin(x / w * 23) * h * 0.02);
        g.lineTo(w, h); g.fill();
      }
    },
    synthwave: {
      nom: 'Ville néon', draw(g, t, w, h) {
        const s = h / 1080, hz = h * 0.58;
        let gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, '#1e0536'); gr.addColorStop(0.7, '#5b1660'); gr.addColorStop(1, '#ff4f9a');
        g.fillStyle = gr; g.fillRect(0, 0, w, hz);
        // soleil
        const R = h * 0.22, cx = w / 2, cy = hz - R * 0.35;
        const sg = g.createLinearGradient(0, cy - R, 0, cy + R); sg.addColorStop(0, '#ffe066'); sg.addColorStop(1, '#ff3d8b');
        g.save(); g.beginPath(); g.arc(cx, cy, R, 0, TAU); g.clip();
        g.fillStyle = sg; g.fillRect(cx - R, cy - R, R * 2, R * 2);
        g.fillStyle = '#5b1660';
        for (let i = 0; i < 7; i++) { const yy = cy + R * (0.05 + i * 0.14) + ((t * 18 * s) % (R * 0.14)); g.fillRect(cx - R, yy, R * 2, (2 + i * 2.2) * s); }
        g.restore();
        // immeubles
        const r = BB.rng(7);
        for (let i = 0; i < 26; i++) {
          const bw = (40 + r() * 90) * s, bh = (60 + r() * 260) * s, bx = r() * w;
          g.fillStyle = '#12021f'; g.fillRect(bx, hz - bh, bw, bh);
          g.fillStyle = 'rgba(94,234,212,.55)';
          for (let y = hz - bh + 10 * s; y < hz - 8 * s; y += 16 * s) for (let x = bx + 6 * s; x < bx + bw - 8 * s; x += 14 * s) if (BB.hash(Math.floor(x * 7 + y * 13 + Math.floor(t * 0.7) * (i % 3 === 0 ? 1 : 0))) > 0.35) g.fillRect(x, y, 5 * s, 6 * s);
        }
        // sol + grille
        g.fillStyle = '#0d0118'; g.fillRect(0, hz, w, h - hz);
        g.strokeStyle = '#f472b6'; g.lineWidth = 2 * s; g.shadowColor = '#f472b6'; g.shadowBlur = 12 * s;
        g.beginPath();
        for (let i = -20; i <= 20; i++) { g.moveTo(cx + i * w * 0.02, hz); g.lineTo(cx + i * w * 0.2, h); }
        const off = (t * 0.6) % 1;
        for (let k = 0; k < 14; k++) { const z = (k + off) / 14, y = hz + (h - hz) * z * z; g.moveTo(0, y); g.lineTo(w, y); }
        g.stroke(); g.shadowBlur = 0;
      }
    },
    ocean: {
      nom: 'Océan au couchant', draw(g, t, w, h) {
        const hz = h * 0.5;
        let gr = g.createLinearGradient(0, 0, 0, hz); gr.addColorStop(0, '#2a1b4d'); gr.addColorStop(0.55, '#d9548a'); gr.addColorStop(1, '#ffb36b');
        g.fillStyle = gr; g.fillRect(0, 0, w, hz + 4);
        const sx = w * 0.62, sy = hz - h * 0.06;
        const sg = g.createRadialGradient(sx, sy, 0, sx, sy, h * 0.35); sg.addColorStop(0, 'rgba(255,240,200,1)'); sg.addColorStop(0.12, 'rgba(255,214,150,.9)'); sg.addColorStop(1, 'rgba(255,150,120,0)');
        g.fillStyle = sg; g.fillRect(0, 0, w, hz);
        // nuages
        g.fillStyle = 'rgba(255,200,220,.18)';
        for (let i = 0; i < 6; i++) { const x = ((i * 0.23 + t * 0.012 * (1 + i % 3)) % 1.3 - 0.15) * w, y = h * (0.1 + (i % 3) * 0.08); g.beginPath(); g.ellipse(x, y, w * 0.12, h * 0.025, 0, 0, TAU); g.fill(); }
        for (let L = 0; L < 7; L++) {
          const y0 = hz + (h - hz) * (L / 7) * (L / 7) * 1.05;
          const c = 30 + L * 8;
          g.fillStyle = 'rgb(' + (c * 0.6 | 0) + ',' + (c * 0.5 + 20 | 0) + ',' + (c + 50) + ')';
          g.beginPath(); g.moveTo(0, h);
          for (let x = 0; x <= w; x += w / 80) g.lineTo(x, y0 + Math.sin(x / w * (8 + L * 3) + t * (1 + L * 0.3) + L) * h * 0.006 * (L + 1));
          g.lineTo(w, h); g.fill();
        }
        // reflet
        g.globalCompositeOperation = 'lighter';
        for (let i = 0; i < 40; i++) {
          const y = hz + (h - hz) * (i / 40), ww = w * 0.04 * (1 + i / 10) * (0.6 + 0.4 * Math.sin(t * 3 + i * 1.7));
          g.fillStyle = 'rgba(255,200,140,' + (0.25 * (1 - i / 40)).toFixed(3) + ')'; g.fillRect(sx - ww / 2 + Math.sin(t * 2 + i) * w * 0.004, y, ww, h * 0.006);
        }
        g.globalCompositeOperation = 'source-over';
      }
    },
    bulles: {
      nom: 'Bokeh coloré', draw(g, t, w, h, seed) {
        const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#120a24'); gr.addColorStop(1, '#2a0d2e');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'lighter';
        const r = BB.rng(seed + 11), cols = ['167,139,250', '244,114,182', '94,234,212', '251,191,36'];
        for (let i = 0; i < 45; i++) {
          const z = r(), R = h * (0.03 + z * 0.12), sp = 0.02 + z * 0.05;
          const x = ((r() + t * sp * (r() > 0.5 ? 1 : -1)) % 1 + 1) % 1 * w, y = ((r() - t * sp * 0.6) % 1 + 1) % 1 * h;
          const c = cols[i % 4], gg = g.createRadialGradient(x, y, 0, x, y, R);
          gg.addColorStop(0, 'rgba(' + c + ',' + (0.12 + 0.2 * (1 - z)).toFixed(2) + ')'); gg.addColorStop(0.75, 'rgba(' + c + ',' + (0.08 + 0.15 * (1 - z)).toFixed(2) + ')'); gg.addColorStop(1, 'rgba(' + c + ',0)');
          g.fillStyle = gg; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill();
        }
        g.globalCompositeOperation = 'source-over';
      }
    },
    espace: {
      nom: 'Hyperespace', draw(g, t, w, h, seed) {
        g.fillStyle = '#03020a'; g.fillRect(0, 0, w, h);
        const cx = w / 2, cy = h / 2, r = BB.rng(seed + 3), M = Math.max(w, h);
        const neb = g.createRadialGradient(cx, cy, 0, cx, cy, M * 0.6); neb.addColorStop(0, 'rgba(124,58,237,.35)'); neb.addColorStop(1, 'rgba(0,0,0,0)');
        g.fillStyle = neb; g.fillRect(0, 0, w, h);
        g.lineCap = 'round';
        for (let i = 0; i < 260; i++) {
          const a = r() * TAU, sp = 0.15 + r() * 0.5, z0 = r();
          const z = (z0 + t * sp * 0.35) % 1, d1 = Math.pow(z, 2.2) * M * 0.8, d2 = Math.pow(Math.max(0, z - 0.04 - sp * 0.05), 2.2) * M * 0.8;
          g.strokeStyle = 'rgba(' + (200 + (i % 3) * 20) + ',' + (210 + (i % 5) * 8) + ',255,' + Math.min(1, z * 1.6).toFixed(2) + ')';
          g.lineWidth = (0.6 + z * 3) * h / 1080;
          g.beginPath(); g.moveTo(cx + Math.cos(a) * d2, cy + Math.sin(a) * d2); g.lineTo(cx + Math.cos(a) * d1, cy + Math.sin(a) * d1); g.stroke();
        }
      }
    },
    formes: {
      nom: 'Formes pop', draw(g, t, w, h, seed) {
        const gr = g.createLinearGradient(0, 0, w, h); gr.addColorStop(0, '#ffd6e7'); gr.addColorStop(1, '#d6e4ff');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        const r = BB.rng(seed + 5), cols = ['#f472b6', '#a78bfa', '#38bdf8', '#fbbf24', '#34d399', '#fb7185'], s = h / 1080;
        for (let i = 0; i < 16; i++) {
          const k = i % 4, R = (50 + r() * 90) * s, vx = (r() - 0.5) * 0.3, vy = (r() - 0.5) * 0.3, x0 = r(), y0 = r();
          let x = (x0 + vx * t) % 2, y = (y0 + vy * t) % 2; x = (x + 2) % 2; y = (y + 2) % 2; if (x > 1) x = 2 - x; if (y > 1) y = 2 - y;
          g.save(); g.translate(x * w, y * h); g.rotate(t * (r() - 0.5) * 2 + i);
          const pulse = 1 + 0.12 * Math.sin(t * 4 + i);
          g.scale(pulse, pulse);
          g.fillStyle = cols[i % cols.length]; g.shadowColor = 'rgba(0,0,0,.18)'; g.shadowBlur = 24 * s; g.shadowOffsetY = 10 * s;
          g.beginPath();
          if (k === 0) g.arc(0, 0, R, 0, TAU);
          else if (k === 1) g.rect(-R, -R, R * 2, R * 2);
          else if (k === 2) { g.moveTo(0, -R); g.lineTo(R * 0.95, R * 0.7); g.lineTo(-R * 0.95, R * 0.7); g.closePath(); }
          else { for (let j = 0; j < 10; j++) { const rr = j % 2 ? R * 0.45 : R; g.lineTo(Math.cos(j * TAU / 10 - Math.PI / 2) * rr, Math.sin(j * TAU / 10 - Math.PI / 2) * rr); } g.closePath(); }
          g.fill(); g.restore();
        }
      }
    },
    fondvert: {
      nom: 'Danseur sur fond vert', draw(g, t, w, h) {
        g.fillStyle = '#00d24a'; g.fillRect(0, 0, w, h);
        const s = h / 1080, cx = w / 2 + Math.sin(t * 1.1) * w * 0.12, cy = h * 0.55, b = Math.sin(t * 6) * 18 * s;
        g.lineCap = 'round'; g.lineJoin = 'round';
        // ombre portée légère (verte plus sombre, sera en partie gardée comme ombre)
        g.fillStyle = 'rgba(0,90,30,.35)'; g.beginPath(); g.ellipse(cx, h * 0.92, 160 * s, 26 * s, 0, 0, TAU); g.fill();
        g.strokeStyle = '#1f1b2e'; g.lineWidth = 46 * s;
        const hip = [cx, cy + 90 * s + b], neck = [cx, cy - 150 * s + b];
        const ln = (a, c) => { g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(c[0], c[1]); g.stroke(); };
        // jambes
        const lk = [cx - 60 * s, cy + 220 * s], rk = [cx + 60 * s, cy + 220 * s + Math.sin(t * 6) * 20 * s];
        g.strokeStyle = '#2b2350'; ln(hip, lk); ln(lk, [cx - 80 * s, h * 0.9]); ln(hip, rk); ln(rk, [cx + 90 * s, h * 0.9]);
        // corps
        g.strokeStyle = '#f472b6'; g.lineWidth = 90 * s; ln(hip, neck);
        // bras qui saluent
        g.lineWidth = 36 * s; g.strokeStyle = '#f9a8d4';
        const a1 = -2.3 + Math.sin(t * 7) * 0.6, a2 = -0.8 + Math.sin(t * 5 + 1) * 0.5;
        const sh = [cx, cy - 120 * s + b];
        const e1 = [sh[0] + Math.cos(a1) * 130 * s, sh[1] + Math.sin(a1) * 130 * s], e2 = [sh[0] + Math.cos(a2) * 130 * s, sh[1] + Math.sin(a2) * 130 * s];
        ln(sh, e1); ln(e1, [e1[0] + Math.cos(a1 - 0.6) * 110 * s, e1[1] + Math.sin(a1 - 0.6) * 110 * s]);
        ln(sh, e2); ln(e2, [e2[0] + Math.cos(a2 - 0.9) * 110 * s, e2[1] + Math.sin(a2 - 0.9) * 110 * s]);
        // tête
        g.fillStyle = '#fde2c8'; g.beginPath(); g.arc(cx, cy - 230 * s + b, 70 * s, 0, TAU); g.fill();
        g.fillStyle = '#3b2a63'; g.beginPath(); g.arc(cx, cy - 250 * s + b, 74 * s, Math.PI * 1.05, Math.PI * 1.95); g.fill();
        g.fillStyle = '#1f1b2e'; g.beginPath(); g.arc(cx - 24 * s, cy - 230 * s + b, 8 * s, 0, TAU); g.arc(cx + 24 * s, cy - 230 * s + b, 8 * s, 0, TAU); g.fill();
        g.strokeStyle = '#1f1b2e'; g.lineWidth = 6 * s; g.beginPath(); g.arc(cx, cy - 210 * s + b, 26 * s, 0.2, Math.PI - 0.2); g.stroke();
      }
    },
    mire: {
      nom: 'Mire & chrono', draw(g, t, w, h) {
        const cols = ['#c0c0c0', '#c0c000', '#00c0c0', '#00c000', '#c000c0', '#c00000', '#0000c0'];
        for (let i = 0; i < 7; i++) { g.fillStyle = cols[i]; g.fillRect(Math.floor(i * w / 7), 0, Math.ceil(w / 7) + 1, h * 0.67); }
        g.fillStyle = '#111'; g.fillRect(0, h * 0.67, w, h * 0.33);
        const s = h / 1080;
        g.fillStyle = '#fff'; g.font = '800 ' + (150 * s) + 'px ' + 'ui-monospace,Consolas,monospace'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(BB.fmtTC(t, 30), w / 2, h * 0.84);
        const a = (t % 1) * TAU;
        g.strokeStyle = '#fff'; g.lineWidth = 10 * s; g.beginPath(); g.arc(w / 2, h * 0.33, 140 * s, -Math.PI / 2, -Math.PI / 2 + a); g.stroke();
      }
    },
    degrade: {
      nom: 'Dégradé animé', draw(g, t, w, h, seed) {
        const a = t * 0.3 + seed, cx = w / 2, cy = h / 2, R = Math.hypot(w, h) / 2;
        const gr = g.createLinearGradient(cx + Math.cos(a) * R, cy + Math.sin(a) * R, cx - Math.cos(a) * R, cy - Math.sin(a) * R);
        gr.addColorStop(0, '#7c3aed'); gr.addColorStop(0.5, '#db2777'); gr.addColorStop(1, '#f59e0b');
        g.fillStyle = gr; g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'soft-light';
        for (let i = 0; i < 3; i++) {
          const x = cx + Math.cos(t * 0.4 + i * 2) * w * 0.3, y = cy + Math.sin(t * 0.5 + i * 2.5) * h * 0.3, rg = g.createRadialGradient(x, y, 0, x, y, R * 0.6);
          rg.addColorStop(0, 'rgba(255,255,255,.55)'); rg.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = rg; g.fillRect(0, 0, w, h);
        }
        g.globalCompositeOperation = 'source-over';
      }
    },
    confettis: {
      nom: 'Confettis', draw(g, t, w, h, seed) {
        g.fillStyle = '#140b24'; g.fillRect(0, 0, w, h);
        const r = BB.rng(seed + 21), cols = ['#f472b6', '#a78bfa', '#5eead4', '#fbbf24', '#fb7185', '#ffffff'], s = h / 1080;
        for (let i = 0; i < 180; i++) {
          const x0 = r() * w, sp = 0.08 + r() * 0.12, ph = r(), y = ((ph + t * sp) % 1.1 - 0.05) * h, x = x0 + Math.sin(t * 2 + i) * 30 * s;
          g.save(); g.translate(x, y); g.rotate(t * (2 + r() * 3) + i); g.scale(1, Math.cos(t * 4 + i));
          g.fillStyle = cols[i % cols.length]; g.fillRect(-9 * s, -5 * s, 18 * s, 10 * s); g.restore();
        }
      }
    }
  };

  BB.Gen = {
    SCENES,
    draw(g, kind, t, w, h, seed) {
      const sc = SCENES[kind] || SCENES.degrade;
      g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'source-over'; g.globalAlpha = 1; g.shadowBlur = 0;
      g.fillStyle = '#000'; g.fillRect(0, 0, w, h);
      try { sc.draw(g, t, w, h, seed || 1); } catch (e) { console.warn(e); }
      g.restore();
    }
  };

  /* ---------- musiques synthétisées (aucun son protégé) ---------- */
  const MUSIQUES = {
    neon: { nom: 'Néon Drive (démo)', bpm: 120, mesures: 16 },
    lofi: { nom: 'Nuage lo-fi (démo)', bpm: 84, mesures: 12 },
    energie: { nom: 'Énergie (démo)', bpm: 128, mesures: 16 }
  };
  const note = n => 440 * Math.pow(2, (n - 69) / 12);

  /* synthèse directe en JavaScript (rapide et déterministe) */
  async function synth(kind) {
    const M = MUSIQUES[kind] || MUSIQUES.neon, sr = 48000, spb = 60 / M.bpm, dur = M.mesures * 4 * spb + 1.5;
    const N = Math.ceil(dur * sr), L = new Float32Array(N), R = new Float32Array(N);
    const sendL = new Float32Array(N), sendR = new Float32Array(N);
    const rr = BB.rng(kind.length * 977 + 3);
    const TAU2 = Math.PI * 2;
    const ecrire = (t0, len, fn, pan, send) => {
      const a = Math.floor(t0 * sr), n = Math.min(Math.floor(len * sr), N - a);
      const gl = Math.cos((pan + 1) * Math.PI / 4), gr = Math.sin((pan + 1) * Math.PI / 4);
      for (let i = 0; i < n; i++) { const v = fn(i / sr, i); L[a + i] += v * gl; R[a + i] += v * gr; if (send) { sendL[a + i] += v * gl * send; sendR[a + i] += v * gr * send; } }
    };
    const kick = (t, v) => { let ph = 0; ecrire(t, 0.42, (x) => { const f = 44 + 120 * Math.exp(-x / 0.028); ph += TAU2 * f / sr; return Math.sin(ph) * Math.exp(-x / 0.13) * (v || 1) * 0.95 + (x < 0.004 ? (rr() - 0.5) * 0.3 : 0); }, 0, 0); };
    const snare = (t, v) => { let lp = 0, ph = 0; ecrire(t, 0.25, (x) => { const n = rr() * 2 - 1; lp += (n - lp) * 0.25; const bp = n - lp; ph += TAU2 * (190 - 40 * x) / sr; return (bp * 0.5 * Math.exp(-x / 0.07) + Math.sin(ph) * 0.35 * Math.exp(-x / 0.04)) * (v || 1); }, 0.1, 0.25); };
    const hat = (t, v, d) => { let lp = 0; ecrire(t, d || 0.06, (x) => { const n = rr() * 2 - 1; lp += (n - lp) * 0.6; return (n - lp) * 0.28 * Math.exp(-x / ((d || 0.06) / 3)) * (v || 1); }, -0.25, 0.05); };
    const freq = n => 440 * Math.pow(2, (n - 69) / 12);
    const saw = p => 2 * (p - Math.floor(p + 0.5));
    const ton = (t, n, d, type, v, cut, pan, send, det) => {
      const f = freq(n), dets = det || [0]; let lp = 0; const ph = dets.map(() => rr());
      const k0 = 1 - Math.exp(-TAU2 * (cut || 2000) / sr);
      ecrire(t, d + 0.02, (x) => {
        let s = 0;
        for (let j = 0; j < dets.length; j++) { ph[j] += f * Math.pow(2, dets[j] / 1200) / sr; const p = ph[j] % 1; s += type === 'square' ? (p < 0.5 ? 0.7 : -0.7) : type === 'sine' ? Math.sin(TAU2 * p) : type === 'triangle' ? 1 - 4 * Math.abs(p - 0.5) : saw(p); }
        s /= dets.length;
        const k = k0 * (0.35 + 0.65 * Math.exp(-x / (d * 0.6)));
        lp += (s - lp) * k;
        const env = Math.min(1, x / 0.008) * (x > d * 0.75 ? Math.max(0, 1 - (x - d * 0.75) / (d * 0.25 + 0.02)) : 1);
        return lp * env * v;
      }, pan || 0, send || 0);
    };
    const pad = (t, notes, d, v, typ) => notes.forEach((n, i) => ton(t, n, d, typ || 'saw', v, 1500, (i % 2 ? 0.4 : -0.4), 0.45, [-9, 9]));
    const padEnv = (t, notes, d, v, typ) => {
      notes.forEach((n, i) => {
        const f = freq(n); let lp = 0; const ph = [rr(), rr()]; const k = 1 - Math.exp(-TAU2 * 1300 / sr);
        ecrire(t, d, (x) => { let s = 0; for (let j = 0; j < 2; j++) { ph[j] += f * (j ? 1.005 : 0.995) / sr; const p = ph[j] % 1; s += typ === 'triangle' ? 1 - 4 * Math.abs(p - 0.5) : saw(p); } lp += (s / 2 - lp) * k; const env = Math.min(1, x / (d * 0.25)) * Math.min(1, (d - x) / (d * 0.2)); return lp * env * v; }, i % 2 ? 0.45 : -0.45, 0.5);
      });
    };
    if (kind === 'lofi') {
      const prog = [[57, 60, 64, 67], [53, 57, 60, 64], [55, 59, 62, 65], [52, 55, 59, 62]];
      for (let bar = 0; bar < M.mesures; bar++) {
        const t0 = bar * 4 * spb, ch = prog[bar % 4];
        padEnv(t0, ch, 4 * spb, 0.07, 'triangle');
        ton(t0, ch[0] - 24, 2 * spb, 'sine', 0.42, 500); ton(t0 + 2.5 * spb, ch[0] - 24, 1.4 * spb, 'sine', 0.36, 500);
        for (let b = 0; b < 4; b++) {
          const t = t0 + b * spb;
          if (b === 0) kick(t, 0.85); if (b === 2) kick(t + spb * 0.5, 0.6);
          if (b === 1 || b === 3) snare(t, 0.55);
          hat(t, 0.55); hat(t + spb * 0.58, 0.32);
        }
        if (bar >= 4) [0, 1, 2, 3].forEach(k => ton(t0 + k * spb + spb * 0.5, ch[(k + bar) % 4] + 12, spb * 0.4, 'triangle', 0.09, 2600, 0.3, 0.5));
      }
      for (let i = 0; i < dur * 9; i++) { const t = rr() * (dur - 0.1), a = 0.04 * rr(); ecrire(t, 0.004, () => (rr() * 2 - 1) * a, 0, 0); }
    } else {
      const energie = kind === 'energie';
      const prog = [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]];
      for (let bar = 0; bar < M.mesures; bar++) {
        const t0 = bar * 4 * spb, ch = prog[bar % 4], intro = bar < 2, pont = bar >= 10 && bar < 12;
        padEnv(t0, ch, 4 * spb, energie ? 0.05 : 0.065);
        for (let b = 0; b < 4; b++) {
          const t = t0 + b * spb;
          if (!intro && !pont) kick(t, 1);
          if (!intro && (b === 1 || b === 3)) snare(t, pont ? 0.5 : 1);
          hat(t + spb / 2, 0.8); if (energie && !intro) { hat(t, 0.4); hat(t + spb * 0.25, 0.3); hat(t + spb * 0.75, 0.3); }
          if (!intro) for (let k = 0; k < 2; k++) ton(t + k * spb / 2, ch[0] - 24 + (k ? 12 : 0), spb * 0.45, 'saw', 0.2, energie ? 900 : 600, 0, 0);
        }
        if (bar >= 4 && !pont) for (let k = 0; k < 8; k++) ton(t0 + k * spb / 2, ch[k % 3] + 12 + (k >= 6 ? 12 : 0), spb * 0.4, energie ? 'saw' : 'square', 0.07, 3000, k % 2 ? 0.35 : -0.35, 0.55, [-6, 6]);
        if (energie && bar % 4 === 3) { let lp = 0; ecrire(t0 + 2 * spb, 2 * spb, (x) => { const n = rr() * 2 - 1; lp += (n - lp) * (0.05 + x * 0.4); return lp * 0.25 * (x / (2 * spb)); }, 0, 0.3); }
      }
    }
    // écho stéréo + petite réverbe (peignes) sur l'envoi
    const dl = Math.floor(spb * 0.75 * sr);
    for (let i = dl; i < N; i++) { sendL[i] += sendR[i - dl] * 0.38; sendR[i] += sendL[i - dl] * 0.38; }
    const combs = [1557, 1617, 1491, 1422].map(x => Math.floor(x * sr / 44100));
    const wetL = new Float32Array(N), wetR = new Float32Array(N);
    for (const c of combs) { for (let i = c; i < N; i++) { wetL[i] += (sendL[i - c] + wetL[i - c] * 0.72) * 0.25; wetR[i] += (sendR[i - c] + wetR[i - c] * 0.74) * 0.25; } }
    // mixage final, fondu, saturation douce
    const fin0 = dur - 2.5;
    for (let i = 0; i < N; i++) {
      const t = i / sr, g = t > fin0 ? Math.max(0, 1 - (t - fin0) / 2.2) : 1;
      L[i] = Math.tanh((L[i] + sendL[i] * 0.25 + wetL[i] * 0.35) * 0.9) * 0.85 * g;
      R[i] = Math.tanh((R[i] + sendR[i] * 0.25 + wetR[i] * 0.35) * 0.9) * 0.85 * g;
    }
    const buf = new AudioBuffer({ length: N, numberOfChannels: 2, sampleRate: sr });
    buf.copyToChannel(L, 0); buf.copyToChannel(R, 1);
    return buf;
  }
  const cache = {};
  BB.Demo = {
    MUSIQUES,
    musique: kind => cache[kind] || (cache[kind] = synth(kind)),

    async assurerGen(kind, seed) {
      const id = 'gen-' + kind + (seed && seed !== 1 ? '-' + seed : '');
      if (BB.medias.has(id)) return BB.medias.get(id);
      return BB.ajouterMedia({ id, nom: SCENES[kind].nom, type: 'gen', gen: { kind, seed: seed || 1 } });
    },
    async assurerMusique(kind) {
      const id = 'synth-' + kind;
      if (BB.medias.has(id)) return BB.medias.get(id);
      return BB.ajouterMedia({ id, nom: MUSIQUES[kind].nom, type: 'audio', synth: kind, meta: { bpm: MUSIQUES[kind].bpm } });
    },
    async toutesLesScenes() { for (const k in SCENES) await BB.Demo.assurerGen(k); },

    /* projet de démo prêt à jouer */
    async projet() {
      BB.busy('Création de la démo…');
      try {
        const g = {};
        for (const k of ['aurore', 'synthwave', 'ocean', 'formes', 'fondvert', 'espace', 'bulles', 'confettis', 'degrade', 'mire']) g[k] = await BB.Demo.assurerGen(k);
        const mus = await BB.Demo.assurerMusique('neon');
        await BB.Demo.assurerMusique('lofi'); await BB.Demo.assurerMusique('energie');
        const P = BB.newProject('16:9');
        P.nom = 'Démo Bobine';
        const T = n => P.tracks.find(t => t.nom === n);
        const v1 = T('Vidéo 1'), v2 = T('Vidéo 2'), tit = T('Titres'), mu = T('Musique'), st = T('Sous-titres');
        const seq = [['aurore', 0, 6], ['synthwave', 6, 6], ['ocean', 12, 6], ['formes', 18, 6], ['confettis', 24, 6]];
        const tr = [null, { type: 'glissement', dur: 0.8 }, { type: 'cercle', dur: 1 }, { type: 'zoom', dur: 0.7 }, { type: 'glitch', dur: 0.6 }];
        seq.forEach((s, i) => {
          const c = BB.newClip('gen', { src: g[s[0]].id, nom: g[s[0]].nom, start: s[1], dur: s[2] });
          if (tr[i]) c.transIn = tr[i]; else c.transIn = { type: 'noir', dur: 1 };
          if (s[0] === 'synthwave') { c.look = 'cine'; c.p.vignette = 0.35; }
          if (s[0] === 'ocean') { c.kb = 'zoomin'; c.p.kbAmt = 0.25; }
          if (s[0] === 'aurore') { c.kf.scale = [{ t: 0, v: 1.15, e: 'douce' }, { t: 6, v: 1, e: 'douce' }]; }
          v1.clips.push(c);
        });
        // incrustation fond vert en incrustation (picture-in-picture)
        const fv = BB.newClip('gen', { src: g.fondvert.id, nom: g.fondvert.nom, start: 13, dur: 5 });
        fv.chroma.on = true; fv.p.scale = 0.62; fv.p.x = 520; fv.p.y = 140;
        fv.kf.x = [{ t: 0, v: 1400, e: 'sortie' }, { t: 0.8, v: 520, e: 'douce' }];
        v2.clips.push(fv);
        const t1 = BB.newClip('texte', { start: 0.4, dur: 4.2, nom: 'Titre' });
        Object.assign(t1.t, { txt: 'BOBINE', taille: 220, anim: 'neon', couleur: '#ffffff', couleur2: '#f472b6', police: 'Segoe UI Black, Arial Black, sans-serif' });
        const t1b = BB.newClip('texte', { start: 6.6, dur: 4.4, nom: 'Sous-titre' });
        Object.assign(t1b.t, { txt: 'monte tes vidéos\ndans le navigateur', taille: 92, anim: 'machine', police: 'Segoe UI, sans-serif', gras: true, fond: true });
        t1b.p.y = 300;
        const t2 = BB.newClip('texte', { start: 12.4, dur: 4.8, nom: 'Bandeau' });
        Object.assign(t2.t, { txt: 'Fond vert', sous: 'incrustation en direct', taille: 64, anim: 'bandeau', couleur: '#ffffff', couleur2: '#a78bfa' });
        t2.p.x = -560; t2.p.y = 330;
        const t3 = BB.newClip('texte', { start: 18.3, dur: 5.4, nom: 'Karaoké' });
        Object.assign(t3.t, { txt: 'coupe, colle, anime et exporte', taille: 96, anim: 'karaoke', couleur: '#ffffff', couleur2: '#fbbf24', contour: 6, contourC: '#1f1b2e' });
        const t4 = BB.newClip('texte', { start: 24.2, dur: 5.8, nom: 'Générique' });
        Object.assign(t4.t, { txt: 'Merci d’avoir regardé !\n\nMontage\nBobine\n\nMusique\nNéon Drive (synthétisée)\n\nImages\n100 % générées', taille: 70, anim: 'generique' });
        tit.clips.push(t1, t1b, t2, t3, t4);
        const sub = BB.newClip('texte', { start: 2, dur: 3.2, nom: 'Sous-titre' });
        Object.assign(sub.t, BB.Sous.styleSous(), { txt: 'Bienvenue dans la démo !' });
        sub.p.y = Math.round(P.h / 2 - P.h * 0.11);
        st.clips.push(sub);
        const m = BB.newClip('audio', { src: mus.id, nom: mus.nom, start: 0, dur: 30, role: 'musique', fadeOut: 2 });
        m.dur = Math.min(30, mus.dur);
        mu.clips.push(m);
        P.bpm = 120;
        const spb = 0.5; P.beats = []; for (let t = 0; t < 30; t += spb) P.beats.push(+t.toFixed(3));
        P.marqueurs = [{ id: BB.uid('k'), t: 6, nom: 'Ville', c: '#f472b6' }, { id: BB.uid('k'), t: 12, nom: 'Océan', c: '#5eead4' }, { id: BB.uid('k'), t: 24, nom: 'Fin', c: '#fbbf24' }];
        P.tracks.forEach(BB.sortTrack);
        BB.setProject(P);
        BB.Player.seek(0.8);
        return P;
      } finally { BB.busy(false); }
    }
  };
})();
