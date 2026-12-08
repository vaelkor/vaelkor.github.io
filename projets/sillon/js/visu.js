/* Sillon — visualiseur (barres, onde, cercle, spectrogramme, galaxie), plein écran, mini-spectre et vumètre master */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h;
  const VZ = SL.Visu = { mode: 'barres' };
  let cv, box, spec, specG, fbuf, tbuf, parts = [], hue = 0, specRow = null;
  const MODES = [['barres', 'Barres'], ['onde', 'Onde'], ['cercle', 'Cercle'], ['spectro', 'Spectrogramme'], ['galaxie', 'Galaxie']];

  VZ.init = function () {
    const root = SL.$('#v-visuel');
    cv = h('canvas', { class: 'viz-cv' });
    const seg = h('div', { class: 'seg' }, MODES.map(([v, t]) => h('button', { 'data-v': v, class: VZ.mode === v ? 'on' : '', onclick: e => { VZ.mode = v; seg.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); specRow = null; } }, t)));
    box = h('div', { class: 'viz-box' }, cv,
      h('div', { class: 'viz-ov' }, h('b', { id: 'vizNom' }), h('span', { id: 'vizT' })),
      h('div', { class: 'viz-ctl' },
        h('button', { class: 'tplay petit', 'aria-label': 'Lecture', onclick: () => SL.E.toggle() }, h('span', { class: 'i' }, '▶')),
        h('button', { class: 'btn', onclick: () => VZ.full() }, '⛶ Plein écran')));
    root.append(h('div', { class: 'vue-h' }, h('h2', null, 'Visualiseur'), h('p', null, 'Réagit à tout ce qui sort de Sillon : studio, platines, pads. Lance la lecture puis passe en plein écran.'), h('span', { class: 'sp' }), seg), box);
    box.addEventListener('dblclick', () => VZ.full());
    spec = SL.$('#miniSpec'); specG = spec.getContext('2d');
    requestAnimationFrame(loop);
  };
  VZ.full = function () {
    const el = box;
    if (document.fullscreenElement) document.exitFullscreen();
    else if (el.requestFullscreen) el.requestFullscreen().catch(() => el.classList.toggle('pseudo-full'));
    else el.classList.toggle('pseudo-full');
  };
  function bands(n, fb, sr) {
    // n bandes logarithmiques de 30 Hz à 16 kHz
    const out = new Float32Array(n), N = fb.length * 2;
    for (let i = 0; i < n; i++) {
      const f0 = 30 * Math.pow(16000 / 30, i / n), f1 = 30 * Math.pow(16000 / 30, (i + 1) / n);
      const k0 = Math.floor(f0 * N / sr), k1 = Math.max(k0 + 1, Math.ceil(f1 * N / sr));
      let m = -140; for (let k = k0; k < k1 && k < fb.length; k++) if (fb[k] > m) m = fb[k];
      out[i] = SL.clamp((m + 90) / 75, 0, 1);
    }
    return out;
  }
  const peaksB = new Float32Array(96);
  function loop() {
    requestAnimationFrame(loop);
    const E = SL.E; if (!E.ctx) return;
    const an = E.analyser;
    if (!fbuf) { fbuf = new Float32Array(an.frequencyBinCount); tbuf = new Float32Array(an.fftSize); }
    an.getFloatTimeDomainData(tbuf);
    // silence prolongé : rien ne bouge, on ne redessine pas (économise le processeur)
    let pk = 0; for (let i = 0; i < tbuf.length; i += 4) { const a = tbuf[i] < 0 ? -tbuf[i] : tbuf[i]; if (a > pk) pk = a; }
    VZ.calme = pk < 1e-5 ? (VZ.calme || 0) + 1 : 0;
    if (VZ.calme > 90 && !(VZ.mode === 'galaxie' && parts.length)) return;
    an.getFloatFrequencyData(fbuf);
    const sr = E.ctx.sampleRate;
    // mini-spectre de la barre du haut
    if (spec && spec.offsetParent) {
      const W = spec.width, H = spec.height, b = bands(24, fbuf, sr);
      specG.clearRect(0, 0, W, H);
      const bw = W / 24;
      for (let i = 0; i < 24; i++) { const v = b[i]; const gr = specG.createLinearGradient(0, H, 0, 0); gr.addColorStop(0, '#7c3aed'); gr.addColorStop(1, '#f472b6'); specG.fillStyle = gr; specG.fillRect(i * bw + 1, H - v * H, bw - 2, v * H); }
    }
    // vumètre master de secours (sans AudioWorklet ; sinon la mesure pro de pro.js prend le relais)
    if (E.G && E.G.mAn && !E.meter) {
      if (!VZ._vuShown) { VZ._vuShown = true; SL.$('#masterVu').hidden = false; SL.$('#meterBtn').hidden = true; }
      const vu = SL.$('#masterVu'); const buf = VZ._b || (VZ._b = new Float32Array(1024));
      E.G.mAn.forEach((a, i) => { a.getFloatTimeDomainData(buf); let p = 0; for (let k = 0; k < buf.length; k++) p = Math.max(p, Math.abs(buf[k])); const v = Math.max(0, 1 + SL.gainToDb(p) / 48); const el = vu.children[i]; el.style.transform = `scaleY(${v.toFixed(3)})`; el.classList.toggle('clip', p > 0.98); });
    }
    if (!document.body.classList.contains('vue-visuel')) return;
    const W = cv.clientWidth, H = cv.clientHeight; if (!W) return;
    const g = SL.canvasFit(cv, W, H);
    let rms = 0; for (let i = 0; i < tbuf.length; i++) rms += tbuf[i] * tbuf[i]; rms = Math.sqrt(rms / tbuf.length);
    const bass = bands(8, fbuf, sr).slice(0, 3).reduce((a, b) => a + b, 0) / 3;
    hue = (hue + 0.3 + bass * 2) % 360;
    SL.$('#vizNom').textContent = SL.P.nom;
    SL.$('#vizT').textContent = SL.fmtBBT(SL.E.pos(), SL.P.bpm, SL.P.num) + ' · ' + SL.fmtTime(SL.E.pos(), 1);
    box.querySelector('.viz-ctl .i').textContent = SL.E.playing ? '❚❚' : '▶';
    if (VZ.mode !== 'spectro') { g.fillStyle = `rgba(7,5,12,${VZ.mode === 'galaxie' ? 0.22 : 0.35})`; g.fillRect(0, 0, W, H); }
    if (VZ.mode === 'barres') {
      const n = Math.min(96, Math.floor(W / 10)), b = bands(n, fbuf, sr), bw = W / n;
      for (let i = 0; i < n; i++) {
        const v = b[i], hh = v * H * 0.85;
        peaksB[i] = Math.max(peaksB[i] - 0.006, v);
        const gr = g.createLinearGradient(0, H, 0, H - hh); gr.addColorStop(0, `hsl(${(hue + 260) % 360},85%,55%)`); gr.addColorStop(1, `hsl(${(hue + 320 + i * 1.2) % 360},90%,68%)`);
        g.fillStyle = gr; SL.rrect(g, i * bw + 2, H - hh, bw - 4, hh, 3); g.fill();
        g.fillStyle = 'rgba(255,255,255,.8)'; g.fillRect(i * bw + 2, H - peaksB[i] * H * 0.85 - 3, bw - 4, 2);
        g.globalAlpha = 0.12; g.fillStyle = gr; g.fillRect(i * bw + 2, H, bw - 4, -hh * 0.3); g.globalAlpha = 1;
      }
    } else if (VZ.mode === 'onde') {
      g.lineWidth = 2.5; g.shadowBlur = 18; g.shadowColor = `hsl(${hue},90%,65%)`;
      for (let pass = 0; pass < 2; pass++) {
        g.strokeStyle = pass ? `hsla(${(hue + 60) % 360},90%,70%,.5)` : `hsl(${hue},90%,68%)`;
        g.beginPath();
        const step = tbuf.length / W;
        for (let x = 0; x < W; x++) { const v = tbuf[Math.floor(x * step)] * (pass ? 0.6 : 1); const y = H / 2 + v * H * 0.42 + (pass ? Math.sin(x / 40 + hue / 20) * 6 : 0); x ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
      g.shadowBlur = 0;
    } else if (VZ.mode === 'cercle') {
      const n = 128, b = bands(n, fbuf, sr), cx = W / 2, cy = H / 2, R = Math.min(W, H) * (0.2 + bass * 0.06);
      g.save(); g.translate(cx, cy); g.rotate(hue / 180 * Math.PI * 0.3);
      for (let i = 0; i < n; i++) {
        const a = i / n * Math.PI * 2, v = b[i], L = v * Math.min(W, H) * 0.28;
        g.strokeStyle = `hsl(${(hue + i * 2.4) % 360},90%,${55 + v * 20}%)`; g.lineWidth = Math.max(2, R * 6 / n);
        g.beginPath(); g.moveTo(Math.cos(a) * R, Math.sin(a) * R); g.lineTo(Math.cos(a) * (R + L), Math.sin(a) * (R + L)); g.stroke();
      }
      g.restore();
      const gr = g.createRadialGradient(cx, cy, 0, cx, cy, R * 0.95); gr.addColorStop(0, `hsla(${(hue + 300) % 360},90%,60%,${0.25 + bass * 0.5})`); gr.addColorStop(1, 'rgba(7,5,12,0)');
      g.fillStyle = gr; g.beginPath(); g.arc(cx, cy, R * 0.95, 0, 7); g.fill();
      g.fillStyle = '#fff'; g.font = '900 ' + Math.round(R * 0.32) + 'px "Segoe UI",system-ui'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.globalAlpha = 0.9; g.fillText('Sillon', cx, cy); g.globalAlpha = 1;
    } else if (VZ.mode === 'spectro') {
      if (!specRow || specRow.width !== Math.round(W) || specRow.height !== Math.round(H)) { specRow = document.createElement('canvas'); specRow.width = Math.round(W); specRow.height = Math.round(H); }
      const sg = specRow.getContext('2d');
      sg.drawImage(specRow, -2, 0);
      const n = Math.round(H), b = bands(n, fbuf, sr);
      for (let i = 0; i < n; i++) { const v = b[i]; sg.fillStyle = `hsl(${(270 - v * 120 + 360) % 360},90%,${Math.round(4 + v * 62)}%)`; sg.fillRect(specRow.width - 2, n - 1 - i, 2, 1); }
      g.drawImage(specRow, 0, 0, W, H);
    } else if (VZ.mode === 'galaxie') {
      const cx = W / 2, cy = H / 2;
      for (let k = 0; k < 2 + bass * 14; k++) { const a = Math.random() * Math.PI * 2, s = 0.5 + Math.random() * 2 + bass * 5; parts.push({ x: cx, y: cy, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: 1, hu: (hue + Math.random() * 60) % 360 }); }
      if (parts.length > 900) parts.splice(0, parts.length - 900);
      for (const p of parts) {
        p.x += p.vx * (1 + rms * 6); p.y += p.vy * (1 + rms * 6); p.l -= 0.006;
        const d = Math.hypot(p.x - cx, p.y - cy);
        g.fillStyle = `hsla(${p.hu},90%,70%,${Math.max(0, p.l)})`; g.beginPath(); g.arc(p.x, p.y, 1 + d / 260, 0, 7); g.fill();
      }
      parts = parts.filter(p => p.l > 0 && p.x > -20 && p.x < W + 20 && p.y > -20 && p.y < H + 20);
      g.strokeStyle = `hsla(${hue},90%,70%,.7)`; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, 30 + bass * 80, 0, 7); g.stroke();
    }
  }
})();
