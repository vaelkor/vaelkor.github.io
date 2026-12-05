/* Bobine — titres animés, autocollants et sous-titres (rendu Canvas 2D) */
(function () {
  'use strict';
  const BB = window.BB;

  BB.POLICES = [
    ['Segoe UI, system-ui, sans-serif', 'Moderne (Segoe UI)'], ['Segoe UI Black, Arial Black, sans-serif', 'Très gras (Black)'], ['Impact, Haettenschweiler, sans-serif', 'Impact'],
    ['Bahnschrift, DIN Alternate, sans-serif', 'Technique (Bahnschrift)'], ['Arial, Helvetica, sans-serif', 'Arial'], ['Verdana, sans-serif', 'Verdana'], ['Trebuchet MS, sans-serif', 'Trebuchet'],
    ['Georgia, serif', 'Georgia (serif)'], ['Times New Roman, serif', 'Times'], ['Palatino Linotype, Palatino, serif', 'Palatino'],
    ['Courier New, monospace', 'Machine (Courier)'], ['Consolas, ui-monospace, monospace', 'Code (Consolas)'],
    ['Comic Sans MS, Comic Neue, cursive', 'Comic'], ['Segoe Script, Brush Script MT, cursive', 'Manuscrite'], ['Segoe Print, cursive', 'Feutre'], ['Gabriola, fantasy', 'Élégante (Gabriola)']
  ];

  BB.ANIMS = {
    aucune: 'Aucune', fondu: 'Fondu', pop: 'Pop', machine: 'Machine à écrire', glitch: 'Glitch', neon: 'Néon', glisse: 'Glissé', monte: 'Montée',
    karaoke: 'Karaoké (mot par mot)', bandeau: 'Bandeau (lower third)', generique: 'Générique (défilement)', rebond: 'Lettres qui rebondissent',
    vague: 'Vague', lettres: 'Lettre par lettre', zoom: 'Zoom flou', sticker: 'Autocollant', soustitre: 'Sous-titre'
  };

  BB.TITRES = [
    { nom: 'Pop', anim: 'pop', t: { txt: 'POP !', taille: 150, police: 'Segoe UI Black, Arial Black, sans-serif', couleur: '#ffffff', contour: 8, contourC: '#7c3aed' } },
    { nom: 'Machine à écrire', anim: 'machine', t: { txt: 'Il était une fois…', taille: 90, police: 'Courier New, monospace', gras: true } },
    { nom: 'Glitch', anim: 'glitch', t: { txt: 'GLITCH', taille: 170, police: 'Segoe UI Black, Arial Black, sans-serif' } },
    { nom: 'Néon', anim: 'neon', t: { txt: 'Néon', taille: 170, police: 'Segoe Script, Brush Script MT, cursive', couleur: '#ffe4f3', couleur2: '#f472b6', gras: false } },
    { nom: 'Glissé', anim: 'glisse', t: { txt: 'Chapitre 1', taille: 120, couleur: '#ffffff' } },
    { nom: 'Montée', anim: 'monte', t: { txt: 'Le grand jour', taille: 120 } },
    { nom: 'Karaoké', anim: 'karaoke', t: { txt: 'chaque mot s’allume en rythme', taille: 90, couleur2: '#fbbf24', contour: 6, contourC: '#120a22' }, p: { y: 320 } },
    { nom: 'Bandeau', anim: 'bandeau', t: { txt: 'Prénom Nom', sous: 'Rôle ou description', taille: 64, couleur2: '#a78bfa' }, p: { x: -560, y: 330 } },
    { nom: 'Générique', anim: 'generique', dur: 8, t: { txt: 'Fin\n\nRéalisation\nToi\n\nMontage\nBobine\n\nMerci d’avoir regardé', taille: 64 } },
    { nom: 'Rebond', anim: 'rebond', t: { txt: 'BOING', taille: 160, police: 'Segoe UI Black, Arial Black, sans-serif', couleur: '#fbbf24', contour: 8, contourC: '#1f1b2e' } },
    { nom: 'Vague', anim: 'vague', t: { txt: 'ça ondule', taille: 120, couleur: '#5eead4' } },
    { nom: 'Lettre par lettre', anim: 'lettres', t: { txt: 'Élégant', taille: 140, police: 'Georgia, serif', gras: false, italique: true } },
    { nom: 'Zoom flou', anim: 'zoom', t: { txt: 'ACTION', taille: 180, police: 'Impact, Haettenschweiler, sans-serif', gras: false } },
    { nom: 'Gros titre YouTube', anim: 'pop', t: { txt: 'INCROYABLE', taille: 170, police: 'Impact, Haettenschweiler, sans-serif', gras: false, couleur: '#fde047', contour: 12, contourC: '#000000', ombre: 0.8 } },
    { nom: 'Citation', anim: 'fondu', t: { txt: '« Le montage, c’est l’écriture\ndu cinéma. »', taille: 70, police: 'Georgia, serif', italique: true, gras: false, fond: true, fondC: '#0b0714', fondOp: 0.6 } },
    { nom: 'Compte à rebours', anim: 'pop', dur: 1, t: { txt: '3', taille: 300, police: 'Segoe UI Black, Arial Black, sans-serif', couleur: '#ffffff', contour: 10, contourC: '#f472b6' } }
  ];
  BB.STICKERS = ['🔥', '😂', '😍', '👍', '🎉', '✨', '💥', '❤️', '⭐', '😎', '🤯', '👀', '💯', '🚀', '🎬', '🎵', '🌈', '⚡', '🙌', '🤩', '😱', '👇', '➡️', '✅', '❌', '💡', '🎮', '🍕', '🐱', '👑'];

  function fontDe(t, taille) {
    return (t.italique ? 'italic ' : '') + (t.gras ? '800 ' : '400 ') + Math.max(1, taille).toFixed(1) + 'px ' + (t.police || 'sans-serif');
  }
  const EO = t => 1 - Math.pow(1 - BB.clamp(t, 0, 1), 3);
  const EBACK = t => { t = BB.clamp(t, 0, 1); const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); };

  function rrect(g, x, y, w, h, r) { g.beginPath(); if (g.roundRect) g.roundRect(x, y, w, h, r); else g.rect(x, y, w, h); }

  /* dessine un fragment avec contour + ombre + remplissage */
  function peindre(g, s, x, y, t, couleur, opt) {
    opt = opt || {};
    if (t.contour > 0) { g.save(); g.lineJoin = 'round'; g.miterLimit = 2; g.lineWidth = t.contour * 2; g.strokeStyle = t.contourC; if (t.ombre > 0) { g.shadowColor = t.ombreC; g.shadowBlur = t.taille * 0.18 * t.ombre; g.shadowOffsetY = t.taille * 0.06 * t.ombre; } g.strokeText(s, x, y); g.restore(); }
    g.save();
    if (opt.glow) { g.shadowColor = opt.glow; g.shadowBlur = opt.glowR; }
    else if (t.ombre > 0 && !(t.contour > 0)) { g.shadowColor = t.ombreC; g.shadowBlur = t.taille * 0.18 * t.ombre; g.shadowOffsetY = t.taille * 0.06 * t.ombre; }
    g.fillStyle = couleur; g.fillText(s, x, y);
    if (opt.glow && opt.double) g.fillText(s, x, y);
    g.restore();
  }

  /* rendu d'un clip texte. g : contexte déjà mis à l'échelle en unités projet (W×H) */
  BB.dessinerTexte = function (g, c, tl, W, H, temps) {
    const t = Object.assign({}, BB.TEXTE_DEF, c.t);
    let txt = String(t.txt || '');
    if (t.majuscules) txt = txt.toUpperCase();
    const anim = t.anim || 'aucune', dur = c.dur, dIn = Math.max(0.05, Math.min(t.dIn, dur / 2)), dOut = Math.max(0.05, Math.min(t.dOut, dur / 2));
    const uIn = BB.clamp(tl / dIn, 0, 1), uOut = BB.clamp((dur - tl) / dOut, 0, 1);
    const sc = BB.pv(c, 'scale', tl), rot = BB.pv(c, 'rot', tl) * Math.PI / 180, op = BB.pv(c, 'opacity', tl);
    const x = W / 2 + BB.pv(c, 'x', tl), y = H / 2 + BB.pv(c, 'y', tl);
    const taille = t.taille;
    g.save();
    g.font = fontDe(t, taille);
    if ('letterSpacing' in g) g.letterSpacing = (t.espace || 0) + 'px';
    g.textBaseline = 'middle';
    const lignes = txt.split('\n');
    const lh = taille * (t.interligne || 1.15);
    const larg = lignes.map(l => g.measureText(l).width);
    const maxW = Math.max(1, ...larg), totH = lh * lignes.length;
    let alpha = op, s = sc, dx = 0, dy = 0, r = rot;
    // animations globales d'entrée / sortie
    if (anim === 'fondu' || anim === 'soustitre') alpha *= Math.min(EO(uIn), EO(uOut));
    else if (anim === 'pop') { s *= uIn < 1 ? Math.max(0.001, EBACK(uIn)) : 1; s *= uOut < 1 ? 0.6 + 0.4 * EO(uOut) : 1; alpha *= Math.min(1, uIn * 3) * EO(uOut); }
    else if (anim === 'zoom') { s *= 1 + (1 - EO(uIn)) * 1.8; alpha *= EO(uIn) * EO(uOut); }
    else if (anim === 'sticker') { s *= Math.max(0.001, BB.ease('elastique', uIn)) * (uOut < 1 ? EO(uOut) : 1); r += Math.sin(temps * 3 + c.start) * 0.08; }
    else if (anim === 'monte') { dy = (1 - EO(uIn)) * lh * 0.9 - (1 - EO(uOut)) * lh * 0.5; alpha *= EO(uOut); }
    else if (anim !== 'generique' && anim !== 'aucune' && anim !== 'karaoke' && anim !== 'glisse' && anim !== 'bandeau') alpha *= EO(uOut);
    else if (anim === 'karaoke') alpha *= Math.min(EO(uIn * 2), EO(uOut));
    if (alpha <= 0.001 || s <= 0.0005) { g.restore(); return null; }
    g.globalAlpha = BB.clamp(alpha, 0, 1);
    g.translate(x + dx, y + dy); g.rotate(r); g.scale(s, s);
    const alignX = w => t.align === 'left' ? -maxW / 2 : t.align === 'right' ? maxW / 2 - w : -w / 2;
    let bbox = { x: x - maxW * s / 2, y: y - totH * s / 2, w: maxW * s, h: totH * s };

    if (anim === 'generique') {
      // défilement de bas en haut sur toute la durée
      const u = tl / Math.max(0.1, dur);
      const off = H / 2 + totH / 2 - u * (H + totH);
      g.textAlign = 'left';
      lignes.forEach((l, i) => {
        const titre = i === 0 || (lignes[i - 1] === '' && lignes[i + 1] && lignes[i + 1] !== '');
        g.font = fontDe(Object.assign({}, t, { gras: titre ? true : t.gras }), titre ? taille * (i === 0 ? 1.35 : 0.8) : taille);
        const w = g.measureText(l).width;
        peindre(g, l, -w / 2, off - totH / 2 + i * lh + lh / 2, t, titre && i > 0 ? t.couleur2 : t.couleur);
      });
      g.restore();
      return { x: x - maxW / 2, y: 0, w: maxW, h: H };
    }

    if (anim === 'bandeau') {
      // barre colorée + nom + sous-titre, alignés à gauche
      g.textAlign = 'left';
      const sousT = Object.assign({}, t, { gras: false, taille: taille * 0.55 });
      const fs = fontDe(sousT, sousT.taille);
      g.font = fs; const ws = t.sous ? g.measureText(t.sous).width : 0;
      g.font = fontDe(t, taille);
      const w1 = larg[0] || 0, pad = taille * 0.35, bw = Math.max(w1, ws) + pad * 2, h1 = taille * 1.25, h2 = t.sous ? taille * 0.85 : 0;
      const uBar = EO(uIn * 1.6), uTxt = EO((tl - dIn * 0.35) / dIn), uO = EO(uOut);
      const larg1 = bw * uBar * uO;
      g.save();
      g.fillStyle = t.couleur2; rrect(g, -bw / 2, -h1 / 2, larg1, h1, taille * 0.12); g.fill();
      if (t.sous) { g.fillStyle = 'rgba(11,7,20,.82)'; rrect(g, -bw / 2, h1 / 2, Math.max(0, larg1 * 0.92), h2, taille * 0.1); g.fill(); }
      g.beginPath(); g.rect(-bw / 2, -h1 / 2, larg1, h1 + h2); g.clip();
      const sl = (1 - uTxt) * -bw * 0.4;
      peindre(g, lignes[0] || '', -bw / 2 + pad + sl, 0, Object.assign({}, t, { ombre: 0 }), t.couleur);
      if (t.sous) { g.font = fs; peindre(g, t.sous, -bw / 2 + pad + sl * 1.3, h1 / 2 + h2 / 2, Object.assign({}, sousT, { ombre: 0, contour: 0 }), '#e9e3ff'); }
      g.restore(); g.restore();
      return { x: x - bw * s / 2, y: y - h1 * s / 2, w: bw * s, h: (h1 + h2) * s };
    }

    // fond
    if (t.fond) {
      const pad = taille * 0.32;
      g.save(); g.globalAlpha *= t.fondOp; g.fillStyle = t.fondC;
      if (anim === 'soustitre' || anim === 'karaoke') {
        lignes.forEach((l, i) => { const w = larg[i]; if (!w) return; rrect(g, alignX(w) - pad, -totH / 2 + i * lh - pad * 0.15, w + pad * 2, lh + pad * 0.3, taille * 0.18); g.fill(); });
      } else { rrect(g, -maxW / 2 - pad, -totH / 2 - pad * 0.6, maxW + pad * 2, totH + pad * 1.2, taille * 0.25); g.fill(); }
      g.restore();
    }

    if (anim === 'glisse') {
      const u = EO(uIn), v = EO(uOut);
      g.save(); g.beginPath(); g.rect(-maxW / 2 - taille * 0.2, -totH / 2 - taille * 0.3, maxW + taille * 0.4, totH + taille * 0.6); g.clip();
      g.textAlign = 'left';
      const off = (1 - u) * -(maxW + taille) + (1 - v) * (maxW + taille);
      lignes.forEach((l, i) => peindre(g, l, alignX(larg[i]) + off, -totH / 2 + i * lh + lh / 2, t, t.couleur));
      // trait d'accent
      g.fillStyle = t.couleur2; g.fillRect(-maxW / 2 - taille * 0.2, totH / 2 + taille * 0.05, (maxW + taille * 0.4) * u * v, taille * 0.08);
      g.restore(); g.restore();
      return bbox;
    }

    const parLettre = ['machine', 'rebond', 'vague', 'lettres', 'karaoke'].includes(anim);
    if (!parLettre) {
      g.textAlign = 'left';
      if (anim === 'glitch') {
        const k = Math.max(1 - uIn, 1 - uOut, 0.15 * (BB.hash(Math.floor(temps * 12)) > 0.6 ? 1 : 0));
        const j = Math.floor(temps * 24);
        lignes.forEach((l, i) => {
          const ly = -totH / 2 + i * lh + lh / 2, lx = alignX(larg[i]);
          if (k > 0.01) {
            g.save(); g.globalCompositeOperation = 'lighter';
            peindre(g, l, lx - taille * 0.05 * k * (1 + BB.hash(j)), ly, Object.assign({}, t, { contour: 0, ombre: 0 }), '#ff2a6d');
            peindre(g, l, lx + taille * 0.05 * k * (1 + BB.hash(j + 7)), ly, Object.assign({}, t, { contour: 0, ombre: 0 }), '#05d9e8');
            g.restore();
          }
          // tranches décalées
          const n = 6;
          for (let b = 0; b < n; b++) {
            const h0 = ly - lh / 2 + b * lh / n, off = k > 0.01 && BB.hash(j * 13 + b + i * 5) > 0.5 ? BB.hash(j * 7 + b) * taille * 0.3 * k : 0;
            g.save(); g.beginPath(); g.rect(-maxW, h0, maxW * 2, lh / n + 0.5); g.clip();
            peindre(g, l, lx + off, ly, t, t.couleur); g.restore();
          }
        });
      } else if (anim === 'neon') {
        const fl = uIn < 1 ? (BB.hash(Math.floor(tl * 30)) > 0.45 + 0.4 * (1 - uIn) ? 1 : 0.15) : 0.92 + 0.08 * Math.sin(temps * 20) * (BB.hash(Math.floor(temps * 4)) > 0.85 ? 1 : 0);
        g.globalAlpha *= fl;
        lignes.forEach((l, i) => {
          const ly = -totH / 2 + i * lh + lh / 2, lx = alignX(larg[i]);
          g.save(); g.lineWidth = taille * 0.05; g.strokeStyle = t.couleur2; g.shadowColor = t.couleur2; g.shadowBlur = taille * 0.5; g.strokeText(l, lx, ly); g.shadowBlur = taille * 0.25; g.strokeText(l, lx, ly); g.restore();
          peindre(g, l, lx, ly, Object.assign({}, t, { contour: 0, ombre: 0 }), t.couleur, { glow: t.couleur2, glowR: taille * 0.3, double: true });
        });
      } else {
        lignes.forEach((l, i) => peindre(g, l, alignX(larg[i]), -totH / 2 + i * lh + lh / 2, t, t.couleur));
      }
      g.restore();
      return bbox;
    }

    // animations lettre par lettre / mot par mot
    g.textAlign = 'left';
    const total = lignes.reduce((a, l) => a + Array.from(l).length, 0);
    let idx = 0;
    const machineN = anim === 'machine' ? Math.floor(BB.clamp(tl / Math.max(0.4, Math.min(dur * 0.6, total * 0.06)), 0, 1) * total) : total;
    // karaoké : progression par mot
    const mots = [];
    if (anim === 'karaoke') lignes.forEach((l, i) => { let x0 = 0; l.split(/(\s+)/).forEach(m => { const w = g.measureText(m).width; if (m.trim()) mots.push({ i, m, x0, w }); x0 += w; }); });
    const kStart = Math.min(dIn * 0.5, dur * 0.1), kEnd = dur - Math.min(dOut, dur * 0.15);
    const kPos = BB.clamp((tl - kStart) / Math.max(0.1, kEnd - kStart), 0, 1) * (mots.length || 1);
    lignes.forEach((l, i) => {
      const ly = -totH / 2 + i * lh + lh / 2, lx = alignX(larg[i]);
      if (anim === 'karaoke') {
        peindre(g, l, lx, ly, t, t.couleur);
        mots.forEach((m, k) => {
          if (m.i !== i) return;
          const f = BB.clamp(kPos - k, 0, 1); if (f <= 0) return;
          g.save(); g.beginPath(); g.rect(lx + m.x0 - 2, ly - lh, m.w * f + 2, lh * 2); g.clip();
          const pulse = f < 1 ? 1 : 1;
          peindre(g, m.m, lx + m.x0, ly, Object.assign({}, t, { contour: t.contour }), t.couleur2, { glow: t.couleur2, glowR: taille * 0.15 * pulse });
          g.restore();
        });
        return;
      }
      const ch = Array.from(l);
      let acc = '';
      for (let k = 0; k < ch.length; k++, idx++) {
        const cx = lx + g.measureText(acc).width; acc += ch[k];
        if (anim === 'machine') { if (idx >= machineN) break; peindre(g, ch[k], cx, ly, t, t.couleur); continue; }
        let a = 1, oy = 0;
        if (anim === 'rebond') { const u = BB.clamp((tl - idx * 0.045) / 0.7, 0, 1); oy = -(1 - BB.ease('rebond', u)) * taille * 1.4; a = Math.min(1, u * 5); }
        else if (anim === 'vague') { oy = Math.sin(temps * 5 - idx * 0.55) * taille * 0.13; a = BB.clamp((tl - idx * 0.03) / 0.25, 0, 1); }
        else if (anim === 'lettres') { const u = BB.clamp((tl - idx * 0.06) / 0.5, 0, 1); a = EO(u); oy = (1 - EO(u)) * taille * 0.3; }
        if (a <= 0) continue;
        g.save(); g.globalAlpha *= a; peindre(g, ch[k], cx, ly + oy, t, t.couleur); g.restore();
      }
    });
    if (anim === 'machine' && (machineN < total || Math.floor(temps * 2) % 2 === 0)) {
      // curseur clignotant
      let n = machineN, li = 0; while (li < lignes.length - 1 && n > Array.from(lignes[li]).length) { n -= Array.from(lignes[li]).length; li++; }
      const avant = Array.from(lignes[li] || '').slice(0, n).join('');
      const cx = alignX(larg[li] || 0) + g.measureText(avant).width + taille * 0.05, cy = -totH / 2 + li * lh + lh / 2;
      g.fillStyle = t.couleur2; g.fillRect(cx, cy - taille * 0.45, taille * 0.08, taille * 0.9);
    }
    g.restore();
    return bbox;
  };

  /* ---------- sous-titres ---------- */
  function parseTemps(s) {
    const m = s.trim().replace(',', '.').match(/(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)/);
    if (!m) return NaN;
    return (+(m[1] || 0)) * 3600 + (+m[2]) * 60 + parseFloat(m[3]);
  }
  function fmtSrt(s) {
    const ms = Math.round(s * 1000), hh = Math.floor(ms / 3600000), mm = Math.floor(ms / 60000) % 60, ss = Math.floor(ms / 1000) % 60, r = ms % 1000;
    const p = (n, l) => String(n).padStart(l || 2, '0');
    return p(hh) + ':' + p(mm) + ':' + p(ss) + ',' + p(r, 3);
  }
  BB.Sous = {
    styleSous: () => ({ anim: 'soustitre', taille: 58, police: 'Segoe UI, system-ui, sans-serif', gras: true, couleur: '#ffffff', fond: true, fondC: '#000000', fondOp: 0.62, contour: 0, ombre: 0.3, dIn: 0.12, dOut: 0.12 }),
    piste() {
      let tr = BB.P.tracks.find(t => t.sub);
      if (!tr) { tr = BB.newTrack('texte', 'Sous-titres', { sub: true }); BB.P.tracks.unshift(tr); }
      return tr;
    },
    yDefaut() { return BB.P.h / 2 - (BB.P.ratio === '9:16' ? BB.P.h * 0.26 : BB.P.h * 0.11); },
    parse(txt) {
      const out = [];
      txt = txt.replace(/\r/g, '').replace(/^﻿/, '').replace(/^WEBVTT[^\n]*\n/, '');
      for (const bloc of txt.split(/\n\s*\n/)) {
        const ls = bloc.split('\n').filter(l => l.trim() !== '');
        const i = ls.findIndex(l => l.includes('-->'));
        if (i < 0) continue;
        const [a, b] = ls[i].split('-->');
        const t0 = parseTemps(a), t1 = parseTemps(b.split(' ').filter(Boolean)[0] || b);
        const texte = ls.slice(i + 1).join('\n').replace(/<[^>]+>/g, '').trim();
        if (isFinite(t0) && isFinite(t1) && t1 > t0 && texte) out.push({ t0, t1, texte });
      }
      return out;
    },
    importerSrt(txt, nom) {
      const items = BB.Sous.parse(txt);
      if (!items.length) { BB.toast('Aucun sous-titre trouvé dans « ' + (nom || 'le fichier') + ' »', 'warn'); return; }
      BB.edit('Importer des sous-titres', () => {
        const tr = BB.Sous.piste();
        for (const it of items) {
          const c = BB.newClip('texte', { start: it.t0, dur: it.t1 - it.t0, nom: it.texte.slice(0, 30) });
          Object.assign(c.t, BB.Sous.styleSous(), { txt: it.texte });
          c.p.y = BB.Sous.yDefaut();
          tr.clips = tr.clips.filter(o => !(o.start < c.start + c.dur && o.start + o.dur > c.start));
          tr.clips.push(c);
        }
        BB.sortTrack(tr);
      });
      BB.toast(items.length + ' sous-titres importés', 'ok');
      BB.emit('sous');
    },
    ajouter(texte, t0, d) {
      let c;
      BB.edit('Ajouter un sous-titre', () => {
        const tr = BB.Sous.piste();
        t0 = BB.snapT(t0 == null ? BB.Player.t : t0); d = d || 2.5;
        const suiv = tr.clips.find(o => o.start > t0 + 0.01);
        if (suiv) d = Math.min(d, suiv.start - t0);
        const cur = tr.clips.find(o => o.start <= t0 && o.start + o.dur > t0);
        if (cur) cur.dur = Math.max(0.2, t0 - cur.start);
        c = BB.newClip('texte', { start: t0, dur: Math.max(0.3, d), nom: (texte || 'Sous-titre').slice(0, 30) });
        Object.assign(c.t, BB.Sous.styleSous(), { txt: texte || 'Nouveau sous-titre' });
        c.p.y = BB.Sous.yDefaut();
        tr.clips.push(c); BB.sortTrack(tr);
      });
      BB.emit('sous');
      return c;
    },
    exporter() {
      const tr = BB.P.tracks.find(t => t.sub);
      const cl = tr ? tr.clips.slice().sort((a, b) => a.start - b.start) : [];
      if (!cl.length) { BB.toast('Aucun sous-titre à exporter', 'warn'); return; }
      const s = cl.map((c, i) => (i + 1) + '\n' + fmtSrt(c.start) + ' --> ' + fmtSrt(c.start + c.dur) + '\n' + c.t.txt + '\n').join('\n');
      BB.download(new Blob([s], { type: 'text/plain' }), BB.slug(BB.P.nom) + '.srt');
    }
  };
})();
