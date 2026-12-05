/* Bobine — rendu d'une image du montage (aperçu temps réel et export image par image) */
(function () {
  'use strict';
  const BB = window.BB;
  const MIR = { non: 0, h: 1, v: 2, sym: 3, quad: 4 };

  /* temps source sans bornage local (pour prolonger un plan pendant une transition) */
  function srcExt(c, t) {
    if (c.freeze) return c.in;
    const local = t - c.start;
    let s = c.reverse ? c.in + (c.dur - local) * c.speed : c.in + local * c.speed;
    const m = BB.medias.get(c.src);
    if (m && (m.type === 'video' || m.type === 'audio') && m.dur) s = BB.clamp(s, 0, Math.max(0, m.dur - 0.02));
    return Math.max(0, s);
  }
  BB.srcExt = srcExt;

  function bruit(t, k) { const i = Math.floor(t), f = t - i, a = BB.hash(i * 31 + k), b = BB.hash(i * 31 + 31 + k); return a + (b - a) * (f * f * (3 - 2 * f)); }

  /* paramètres d'un calque visuel au temps t */
  BB.layerParams = function (c, t, sw, sh, plein) {
    const P = BB.P, tl = t - c.start, pv = k => BB.pv(c, k, tl);
    let bw, bh;
    if (plein || c.fit === 'etirer') { bw = P.w; bh = P.h; }
    else { const r = c.fit === 'remplir' ? Math.max(P.w / sw, P.h / sh) : Math.min(P.w / sw, P.h / sh); bw = sw * r; bh = sh * r; }
    // un calque « plein » (texte) a déjà sa position/échelle/rotation dessinées dans le canvas
    let x = plein ? 0 : pv('x'), y = plein ? 0 : pv('y'), s = plein ? 1 : pv('scale'), rot = plein ? 0 : pv('rot');
    if (c.kb && c.kb !== 'non' && !plein) {
      const u = BB.clamp(tl / Math.max(0.1, c.dur), 0, 1), a = pv('kbAmt'), e = u * u * (3 - 2 * u) * 0.5 + u * 0.5;
      if (c.kb === 'zoomin') s *= 1 + a * e;
      else if (c.kb === 'zoomout') s *= 1 + a * (1 - e);
      else { s *= 1 + a * 0.6; const dx = (c.kb === 'gauche' ? 1 : -1) * (e - 0.5) * a * 0.5 * bw; x -= dx; }
    }
    const sk = pv('shake');
    if (sk > 0) { x += (bruit(t * 9, 1) - 0) * sk * P.w * 0.025; y += bruit(t * 9, 7) * sk * P.h * 0.025; rot += bruit(t * 6, 13) * sk * 2.2; s *= 1 + sk * 0.06; }
    const cx = P.w / 2 + x, cy = P.h / 2 + y, rr = rot * Math.PI / 180, co = Math.cos(rr), si = Math.sin(rr), ss = Math.max(1e-4, s);
    const a00 = co / (ss * bw), a01 = si / (ss * bw), a10 = -si / (ss * bh), a11 = co / (ss * bh);
    const inv = new Float32Array([a00, a10, 0, a01, a11, 0, -(a00 * cx + a01 * cy) + 0.5, -(a10 * cx + a11 * cy) + 0.5, 1]);
    const lk = BB.lookU(c.look);
    const m = c.masque || {}, ch = c.chroma || {};
    return {
      inv, bw, bh, sw, sh, s: ss, cx, cy, rotRad: rr,
      crop: [pv('cropL'), pv('cropT'), pv('cropR'), pv('cropB')], radius: pv('radius'), bord: pv('bord') / ss, bordC: BB.hex2rgb(c.bordC || '#fff'),
      opacity: plein ? 1 : BB.clamp(pv('opacity'), 0, 1),
      lum: pv('lum'), con: pv('contraste'), sat: pv('sat'), temp: pv('temp'), hue: pv('teinte') * Math.PI / 180,
      look: lk, lookAmt: pv('lookAmt'),
      vig: pv('vignette'), grain: pv('grain'), blur: pv('flou'), sharp: pv('nettete'), vhs: Math.min(1, pv('vhs') + (lk.on && BB.LOOKS[c.look].vhs ? BB.LOOKS[c.look].vhs * pv('lookAmt') : 0)),
      aberr: pv('aberr'), pixel: pv('pixel'), glitch: pv('glitch'), time: t, mirror: MIR[c.miroir] || 0,
      chroma: ch.on ? { key: BB.hex2rgb(ch.couleur), sim: ch.seuil, smooth: ch.douceur, spill: ch.spill } : null,
      mask: m.type === 'rect' || m.type === 'ellipse' ? { type: m.type === 'rect' ? 1 : 2, x: m.x, y: m.y, w: m.w, h: m.h, plume: m.plume, inv: m.inverse } : null
    };
  };

  /* coins du calque (coordonnées projet) pour la manipulation dans l'aperçu */
  function coins(L) {
    const pts = [[-0.5, -0.5], [0.5, -0.5], [0.5, 0.5], [-0.5, 0.5]], co = Math.cos(L.rotRad), si = Math.sin(L.rotRad);
    return pts.map(([u, v]) => { const lx = u * L.bw * L.s, ly = v * L.bh * L.s; return [L.cx + lx * co - ly * si, L.cy + lx * si + ly * co]; });
  }

  class Rendu {
    constructor(canvas, mode, opts) {
      this.mode = mode; this.compo = BB.creerCompo(canvas, opts && opts.force2d);
      this.txt = document.createElement('canvas'); this.gen = document.createElement('canvas');
      this.boites = new Map(); this.videos = new Map(); this.utilises = new Set();
    }
    get d2() { return !!this.compo.d2; }
    taille(w, h) { this.compo.resize(w, h); this.w = w; this.h = h; if (this.txt.width !== w || this.txt.height !== h) { this.txt.width = w; this.txt.height = h; } }
    /* élément vidéo pour un clip */
    video(c) {
      if (this.mode === 'preview') return BB.Player.videoPour(c);
      let v = this.videos.get(c.id);
      if (!v) { const m = BB.medias.get(c.src); v = BB.videoEl(m.url); this.videos.set(c.id, v); }
      return v;
    }
    liberer() { for (const v of this.videos.values()) { v.removeAttribute('src'); v.load(); v.remove(); } this.videos.clear(); }

    /* liste des calques à dessiner au temps t (de bas en haut) */
    calques(t) {
      const out = [];
      const pistes = BB.P.tracks.filter(tr => tr.type !== 'audio' && !tr.cache);
      for (let i = pistes.length - 1; i >= 0; i--) {
        const tr = pistes[i];
        let actif = null, trans = null;
        for (const c of tr.clips) {
          if (t >= c.start - 1e-6 && t < c.start + c.dur - 1e-6) actif = c;
          if (tr.type === 'video' && c.transIn && c.transIn.type) {
            const prev = BB.ops.precedent(c);
            const d = Math.min(c.transIn.dur, c.dur, prev ? prev.dur * 2 : c.dur * 2);
            const a0 = prev ? c.start - d / 2 : c.start, a1 = prev ? c.start + d / 2 : c.start + d;
            if (t >= a0 && t < a1) trans = { B: c, A: prev, p: (t - a0) / (a1 - a0), type: c.transIn.type, dir: c.transIn.dir };
          }
        }
        if (trans) out.push({ trans, track: tr });
        else if (actif) out.push({ c: actif, track: tr });
      }
      return out;
    }
    /* export : positionne précisément les vidéos nécessaires */
    async preparer(t) {
      const att = [];
      for (const L of this.calques(t)) {
        const cl = L.trans ? [L.trans.A, L.trans.B].filter(Boolean) : [L.c];
        for (const c of cl) {
          const m = BB.medias.get(c.src);
          if (!m || m.type !== 'video') continue;
          const v = this.video(c), st = srcExt(c, t) + 0.0005;
          if (v.readyState < 1) att.push(BB.attendre(v, 'loadeddata', 6000).then(() => seek(v, st)));
          else att.push(seek(v, st));
        }
      }
      await Promise.all(att);
    }
    source(c, t) {
      const m = c.type === 'texte' ? null : BB.medias.get(c.src);
      const cp = this.compo;
      if (c.type === 'texte') {
        const g = this.txt.getContext('2d'); g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, this.w, this.h);
        const k = this.w / BB.P.w; g.setTransform(k, 0, 0, k, 0, 0);
        const bb = BB.dessinerTexte(g, c, t - c.start, BB.P.w, BB.P.h, t);
        if (!bb) return null;
        this.boites.set(c.id, { texte: true, x: bb.x, y: bb.y, w: bb.w, h: bb.h });
        this.utilises.add('t:' + c.id);
        return { tex: cp.upload('t:' + c.id, this.txt, true), sw: this.w, sh: this.h, plein: true };
      }
      if (!m) return null;
      if (m.type === 'image') return { tex: cp.upload('i' + m.id, m.bmp, false), sw: m.w, sh: m.h };
      if (m.type === 'anim') { const f = BB.animFrame(m, srcExt(c, t)); return { tex: cp.upload('a' + c.id, f, false), sw: m.w, sh: m.h }; }
      if (m.type === 'gen') {
        const gw = this.w, gh = this.h;
        if (this.gen.width !== gw || this.gen.height !== gh) { this.gen.width = gw; this.gen.height = gh; }
        BB.Gen.draw(this.gen.getContext('2d'), m.gen.kind, srcExt(c, t), gw, gh, m.gen.seed);
        this.utilises.add('g:' + c.id);
        return { tex: cp.upload('g:' + c.id, this.gen, true), sw: BB.P.w, sh: BB.P.h };
      }
      if (m.type === 'video') {
        const v = this.video(c);
        const tex = cp.upload('v' + c.id, v, true);
        return tex ? { tex, sw: m.w, sh: m.h } : null;
      }
      return null;
    }
    dessinerClip(c, t, out) {
      const S = this.source(c, t); if (!S || !S.tex) return false;
      const L = BB.layerParams(c, t, S.sw, S.sh, S.plein);
      this.compo.layer(S.tex, L, out);
      if (!S.plein) this.boites.set(c.id, { coins: coins(L), L });
      return true;
    }
    dessiner(t) {
      const cp = this.compo; if (!cp.ok) return;
      this.boites.clear();
      this.utilises = new Set();
      cp.begin(BB.P.fond, { w: BB.P.w, h: BB.P.h });
      for (const L of this.calques(t)) {
        if (L.trans) {
          const T = L.trans, info = BB.TRANSITIONS[T.type] || BB.TRANSITIONS.fondu;
          let okA = false;
          if (T.A) okA = this.dessinerClip(T.A, t, 'L0');
          if (!okA) cp.clear && !cp.d2 ? cp.clear('L0', 0, 0, 0, 0) : this.vider('L0');
          if (!this.dessinerClip(T.B, t, 'L1')) { if (cp.d2) this.vider('L1'); else cp.clear('L1', 0, 0, 0, 0); }
          cp.transition('L0', 'L1', info.id, BB.clamp(T.p, 0, 1), BB.DIRS[T.dir] || 0, 'T');
          cp.composite('T', BB.BLENDS[T.B.blend] ? BB.BLENDS[T.B.blend][1] : 0);
        } else {
          if (this.dessinerClip(L.c, t, 'L0')) cp.composite('L0', BB.BLENDS[L.c.blend] ? BB.BLENDS[L.c.blend][1] : 0);
        }
      }
      cp.end();
      // libère les textures de texte / scènes qui ne servent plus
      if (cp.tex) for (const k of Array.from(cp.tex.keys())) if ((k.startsWith('t:') || k.startsWith('g:')) && !this.utilises.has(k)) cp.oublier(k);
    }
    vider(k) { const c = this.compo.c && this.compo.c[k]; if (c) c.getContext('2d').clearRect(0, 0, c.width, c.height); }
  }

  function seek(v, st) {
    if (Math.abs(v.currentTime - st) < 0.0008 && v.readyState >= 2 && !v.seeking) return Promise.resolve();
    v.currentTime = st;
    return new Promise(res => {
      let fini = false;
      const ok = () => { if (fini) return; fini = true; v.removeEventListener('seeked', ok); res(); };
      v.addEventListener('seeked', ok);
      setTimeout(ok, 4000);
    });
  }

  BB.Rendu = Rendu;
})();
