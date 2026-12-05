/* Bobine — export : MP4 (WebCodecs H.264 + AAC, rendu image par image hors temps réel), WebM (repli MediaRecorder), PNG, GIF */
(function () {
  'use strict';
  const BB = window.BB, h = BB.h;
  const X = BB.Export = { annule: false, dernier: null };

  const H264 = ['avc1.640033', 'avc1.64002a', 'avc1.640028', 'avc1.4d0033', 'avc1.4d002a', 'avc1.4d0028', 'avc1.42e033', 'avc1.42e02a', 'avc1.42e01f', 'avc1.42001f'];
  X.support = async function (w, h, fps, br) {
    const r = { video: null, audio: null };
    if (!('VideoEncoder' in window) || !('VideoFrame' in window)) return r;
    for (const codec of H264) {
      try {
        const s = await VideoEncoder.isConfigSupported({ codec, width: w, height: h, bitrate: br, framerate: fps, avc: { format: 'avc' } });
        if (s && s.supported) { r.video = codec; break; }
      } catch (e) { }
    }
    if ('AudioEncoder' in window) {
      for (const [codec, nom] of [['mp4a.40.2', 'aac'], ['opus', 'opus']]) {
        try { const s = await AudioEncoder.isConfigSupported({ codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 }); if (s && s.supported) { r.audio = { codec, nom }; break; } } catch (e) { }
      }
    }
    return r;
  };

  function dims(cote) {
    const P = BB.P, k = cote / Math.min(P.w, P.h);
    return { w: Math.round(P.w * k / 2) * 2, h: Math.round(P.h * k / 2) * 2 };
  }
  function plage(mode) {
    const D = BB.duree();
    if (mode === 'tete') return [BB.Player.t, Math.max(BB.Player.t + 0.1, D)];
    if (mode === 'sel') { const cl = BB.selClips(); if (cl.length) return [Math.min(...cl.map(c => c.start)), Math.max(...cl.map(c => c.start + c.dur))]; }
    return [0, D];
  }
  const fmtEta = s => !isFinite(s) ? '…' : s < 60 ? Math.ceil(s) + ' s' : Math.floor(s / 60) + ' min ' + String(Math.ceil(s % 60)).padStart(2, '0');

  /* ---------- MP4 hors temps réel ---------- */
  X.mp4 = async function (o, prog) {
    X.annule = false;
    const { w, h: hh, fps, t0, t1, bitrate, son } = o;
    const sup = await X.support(w, hh, fps, bitrate);
    if (!sup.video) throw new Error('H264');
    const dur = t1 - t0, N = Math.max(1, Math.round(dur * fps));
    const cv = document.createElement('canvas');
    const R = new BB.Rendu(cv, 'export'); R.taille(w, hh);
    const audioOk = son && sup.audio;
    const mux = new BB.MP4.Muxer({ w, h: hh, fps, audio: audioOk ? { codec: sup.audio.nom, sampleRate: 48000, channels: 2, bitrate: 192000 } : null });
    let err = null;
    const venc = new VideoEncoder({ output: (c, m) => mux.addVideo(c, m), error: e => { err = e; } });
    venc.configure({ codec: sup.video, width: w, height: hh, bitrate, framerate: fps, avc: { format: 'avc' }, latencyMode: 'quality', bitrateMode: 'variable' });
    // son d'abord (rapide)
    if (audioOk) {
      prog({ phase: 'Mixage du son…', p: 0 });
      const buf = await BB.A.mixer(t0, N / fps, 48000);
      const aenc = new AudioEncoder({ output: (c, m) => mux.addAudio(c, m), error: e => { err = e; } });
      aenc.configure({ codec: sup.audio.codec, sampleRate: 48000, numberOfChannels: 2, bitrate: 192000 });
      const L = buf.getChannelData(0), Rr = buf.getChannelData(1), F = 1024;
      for (let off = 0; off < buf.length; off += F) {
        const n = Math.min(F, buf.length - off), data = new Float32Array(n * 2);
        data.set(L.subarray(off, off + n), 0); data.set(Rr.subarray(off, off + n), n);
        const ad = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: n, numberOfChannels: 2, timestamp: Math.round(off * 1e6 / 48000), data });
        aenc.encode(ad); ad.close();
        if (aenc.encodeQueueSize > 50) await BB.wait(0);
      }
      await aenc.flush(); aenc.close();
    }
    const tDeb = performance.now();
    for (let i = 0; i < N; i++) {
      if (X.annule) { try { venc.close(); } catch (e) { } R.liberer(); throw new Error('annule'); }
      if (err) throw err;
      const t = t0 + i / fps;
      await R.preparer(t);
      R.dessiner(t);
      const vf = new VideoFrame(cv, { timestamp: Math.round(i * 1e6 / fps), duration: Math.round(1e6 / fps) });
      venc.encode(vf, { keyFrame: i % (fps * 2) === 0 });
      vf.close();
      while (venc.encodeQueueSize > 4) await BB.wait(2);
      if (i % 3 === 0 || i === N - 1) {
        const el = (performance.now() - tDeb) / 1000, p = (i + 1) / N;
        prog({ phase: 'Rendu des images…', p, i: i + 1, N, eta: el / p - el, el });
        await BB.wait(0);
      }
    }
    await venc.flush(); venc.close();
    if (err) throw err;
    R.liberer();
    try { const ext = R.compo.gl && R.compo.gl.getExtension('WEBGL_lose_context'); if (ext) ext.loseContext(); } catch (e) { }
    prog({ phase: 'Assemblage du fichier MP4…', p: 1 });
    const blob = mux.finish();
    return { blob, ext: 'mp4', info: sup.video + (audioOk ? ' + ' + sup.audio.nom.toUpperCase() : ' (sans son)') };
  };

  /* ---------- WebM en temps réel (repli) ---------- */
  X.webm = async function (o, prog) {
    X.annule = false;
    const { w, h: hh, fps, t0, t1, bitrate, son } = o;
    if (!window.MediaRecorder) throw new Error('MediaRecorder');
    const mime = ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'].find(m => MediaRecorder.isTypeSupported(m)) || '';
    const cv = document.createElement('canvas');
    const R = new BB.Rendu(cv, 'export'); R.taille(w, hh);
    const stream = cv.captureStream(fps);
    await BB.A.resume();
    const ctx = BB.A.ctx, dest = ctx.createMediaStreamDestination();
    if (son) stream.addTrack(dest.stream.getAudioTracks()[0]);
    const rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: bitrate, audioBitsPerSecond: 160000 } : undefined);
    const chunks = []; rec.ondataavailable = e => { if (e.data.size) chunks.push(e.data); };
    const fini = new Promise(r => { rec.onstop = r; });
    // premier rendu
    await R.preparer(t0); R.dessiner(t0);
    rec.start(500);
    const when = ctx.currentTime + 0.05;
    const nodes = son ? BB.A.construire(ctx, dest, t0, when, t1) : [];
    const d0 = performance.now() + 50, dur = t1 - t0;
    await new Promise(res => {
      const tick = () => {
        if (X.annule) { res(); return; }
        const t = t0 + Math.max(0, (performance.now() - d0) / 1000);
        if (t >= t1) { res(); return; }
        for (const L of R.calques(t)) {
          const cl = L.trans ? [L.trans.A, L.trans.B].filter(Boolean) : [L.c];
          for (const c of cl) {
            const m = BB.medias.get(c.src); if (!m || m.type !== 'video') continue;
            const v = R.video(c), st = BB.srcExt(c, t), actif = !L.trans && !c.reverse && !c.freeze;
            if (actif) { v.playbackRate = c.speed; if (v.paused) { v.currentTime = st; v.play().catch(() => { }); } else if (Math.abs(v.currentTime - st) > 0.25) v.currentTime = st; }
            else { if (!v.paused) v.pause(); if (!v.seeking && Math.abs(v.currentTime - st) > 0.04) v.currentTime = st; }
          }
        }
        R.dessiner(t);
        prog({ phase: 'Enregistrement en temps réel…', p: (t - t0) / dur, eta: t1 - t, el: t - t0 });
        requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    rec.stop(); await fini;
    nodes.forEach(n => { try { if (n.stop) n.stop(); n.disconnect(); } catch (e) { } });
    for (const v of R.videos.values()) v.pause();
    R.liberer();
    if (X.annule) throw new Error('annule');
    return { blob: new Blob(chunks, { type: (mime || 'video/webm').split(';')[0] }), ext: mime.includes('mp4') ? 'mp4' : 'webm', info: (mime || 'webm') + ' (temps réel)' };
  };

  /* ---------- image PNG ---------- */
  X.png = async function (cote) {
    const { w, h: hh } = cote ? dims(cote) : { w: BB.P.w, h: BB.P.h };
    const cv = document.createElement('canvas');
    const R = new BB.Rendu(cv, 'export'); R.taille(w, hh);
    const t = BB.Player.t;
    await R.preparer(t); R.dessiner(t);
    const blob = await new Promise(r => cv.toBlob(r, 'image/png'));
    R.liberer();
    return blob;
  };
  X.imagePNG = async function () {
    BB.busy('Capture de l’image…');
    try { const b = await X.png(); BB.download(b, BB.slug(BB.P.nom) + '-' + BB.fmtTC(BB.Player.t, BB.P.fps).replace(/:/g, '-') + '.png'); BB.toast('Image PNG enregistrée (' + BB.P.w + '×' + BB.P.h + ')', 'ok'); }
    finally { BB.busy(false); }
  };

  /* ---------- GIF ---------- */
  X.gif = async function (o, prog) {
    X.annule = false;
    const { t0, t1, fps, largeur } = o;
    const k = largeur / BB.P.w, w = Math.round(largeur / 2) * 2, hh = Math.round(BB.P.h * k / 2) * 2;
    const cv = document.createElement('canvas');
    const R = new BB.Rendu(cv, 'export'); R.taille(w, hh);
    const c2 = document.createElement('canvas'); c2.width = w; c2.height = hh; const g2 = c2.getContext('2d', { willReadFrequently: true });
    const N = Math.max(1, Math.round((t1 - t0) * fps)), frames = [];
    for (let i = 0; i < N; i++) {
      if (X.annule) throw new Error('annule');
      const t = t0 + i / fps;
      await R.preparer(t); R.dessiner(t);
      g2.drawImage(cv, 0, 0);
      frames.push({ w, h: hh, data: g2.getImageData(0, 0, w, hh).data });
      prog({ phase: 'Rendu des images…', p: (i + 1) / N * 0.5 });
      if (i % 4 === 0) await BB.wait(0);
    }
    R.liberer();
    const blob = await BB.GIF.encoder(frames, Math.round(100 / fps), p => prog({ phase: 'Compression GIF…', p: 0.5 + p * 0.5 }));
    return { blob, ext: 'gif', info: w + '×' + hh + ', ' + fps + ' i/s' };
  };

  /* ---------- fenêtre d'export ---------- */
  X.ouvrir = async function (format) {
    BB.Player.pause();
    const P = BB.P;
    if (!BB.duree()) { BB.toast('Ton montage est vide : ajoute d’abord des clips', 'warn'); return; }
    const etat = { format: format || 'mp4', cote: Math.min(P.w, P.h) >= 1080 ? 1080 : 720, fps: P.fps, qualite: 'std', plage: 'tout', son: true, gifLarg: 480, gifFps: 12, gifDur: 4 };
    const sup = await X.support(1920, 1080, 30, 8e6);
    if (!sup.video && etat.format === 'mp4') etat.format = 'webm';
    const seg = (k, opts, apres) => h('div', { class: 'seg' }, ...opts.map(([v, n]) => { const b = h('button', { class: etat[k] === v ? 'on' : '', onclick: e => { etat[k] = v; e.currentTarget.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === e.currentTarget)); maj(); if (apres) apres(); } }, n); return b; }));
    const resume = h('p', { class: 'exp-resume' });
    const zoneVideo = h('div', { class: 'exp-opts' });
    const zoneGif = h('div', { class: 'exp-opts' });
    const formats = h('div', { class: 'exp-formats' }, ...[
      ['mp4', 'MP4', 'H.264 + AAC · image par image', !sup.video],
      ['webm', 'WebM', 'Repli · temps réel', !window.MediaRecorder],
      ['gif', 'GIF animé', 'Extrait court en boucle', false],
      ['png', 'Image PNG', 'L’image sous la tête de lecture', false]
    ].map(([v, n, d, off]) => h('button', { class: 'exp-f' + (etat.format === v ? ' on' : ''), disabled: off, 'data-f': v, onclick: e => { etat.format = v; formats.querySelectorAll('button').forEach(b => b.classList.toggle('on', b === e.currentTarget)); maj(); } }, h('b', null, n), h('small', null, off ? 'Non pris en charge ici' : d))));
    const ratioLab = P.h > P.w ? 'vertical' : P.h === P.w ? 'carré' : 'horizontal';
    zoneVideo.append(
      h('div', { class: 'exp-l' }, h('span', null, 'Résolution (' + ratioLab + ')'), seg('cote', [[480, '480p'], [720, '720p'], [1080, '1080p']])),
      h('div', { class: 'exp-l' }, h('span', null, 'Images par seconde'), seg('fps', [[24, '24'], [25, '25'], [30, '30'], [60, '60']])),
      h('div', { class: 'exp-l' }, h('span', null, 'Qualité'), seg('qualite', [['eco', 'Légère'], ['std', 'Standard'], ['haute', 'Haute']])),
      h('div', { class: 'exp-l' }, h('span', null, 'Plage'), seg('plage', [['tout', 'Tout'], ['tete', 'Depuis la tête'], ['sel', 'Sélection']])),
      h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: true, onchange: e => { etat.son = e.target.checked; maj(); } }), 'Inclure le son'));
    zoneGif.append(
      h('div', { class: 'exp-l' }, h('span', null, 'Largeur'), seg('gifLarg', [[320, '320 px'], [480, '480 px'], [640, '640 px']])),
      h('div', { class: 'exp-l' }, h('span', null, 'Fluidité'), seg('gifFps', [[10, '10 i/s'], [12, '12 i/s'], [15, '15 i/s']])),
      h('div', { class: 'exp-l' }, h('span', null, 'Durée (depuis la tête)'), seg('gifDur', [[2, '2 s'], [4, '4 s'], [6, '6 s'], [10, '10 s']])));
    function params() {
      const { w, h: hh } = dims(etat.cote);
      const bpp = { eco: 0.055, std: 0.1, haute: 0.17 }[etat.qualite];
      const [t0, t1] = plage(etat.plage);
      return { w, h: hh, fps: etat.fps, t0, t1, bitrate: Math.round(BB.clamp(w * hh * etat.fps * bpp, 1e6, 40e6)), son: etat.son };
    }
    function maj() {
      zoneVideo.hidden = !(etat.format === 'mp4' || etat.format === 'webm');
      zoneGif.hidden = etat.format !== 'gif';
      const p = params();
      if (etat.format === 'png') resume.textContent = 'Image ' + P.w + '×' + P.h + ' à ' + BB.fmtTC(BB.Player.t, P.fps);
      else if (etat.format === 'gif') resume.textContent = 'GIF de ' + etat.gifDur + ' s depuis ' + BB.fmtTime(BB.Player.t) + ', ' + etat.gifLarg + ' px de large';
      else {
        const d = p.t1 - p.t0, mo = (p.bitrate * d + (p.son ? 192000 * d : 0)) / 8 / 1048576;
        resume.textContent = p.w + '×' + p.h + ' · ' + p.fps + ' i/s · ' + BB.fmtTime(d, 1) + ' · environ ' + mo.toFixed(1).replace('.', ',') + ' Mo' + (etat.format === 'webm' ? ' · dure ' + BB.fmtTime(d, 0) + ' (temps réel)' : '');
      }
    }
    const barre = h('div', { class: 'exp-barre' }, h('i'));
    const pInfo = h('div', { class: 'exp-pinfo' });
    const prog = h('div', { class: 'exp-prog', hidden: true }, h('b', { class: 'exp-phase' }, 'Préparation…'), barre, pInfo);
    const resultat = h('div', { class: 'exp-res', hidden: true });
    const go = h('button', { class: 'btn plein grand', 'data-tour': 'exp-go' }, BB.svg('M12 3v12M7 10l5 5 5-5M5 21h14'), 'Exporter');
    const stop = h('button', { class: 'btn danger', hidden: true, onclick: () => { X.annule = true; } }, 'Annuler');
    const m = BB.modal({ titre: 'Exporter', large: true, cls: 'modal-export', corps: [formats, zoneVideo, zoneGif, resume, prog, resultat, h('div', { class: 'modal-b' }, stop, go)], onClose: () => { X.annule = true; } });
    maj();
    go.onclick = async () => {
      X.annule = false;
      go.disabled = true; stop.hidden = false; prog.hidden = false; resultat.hidden = true;
      formats.classList.add('bloque'); zoneVideo.classList.add('bloque'); zoneGif.classList.add('bloque');
      const onP = s => {
        prog.querySelector('.exp-phase').textContent = s.phase;
        barre.firstChild.style.width = Math.round(BB.clamp(s.p, 0, 1) * 100) + '%';
        pInfo.textContent = Math.round(s.p * 100) + ' %' + (s.N ? ' · image ' + s.i + '/' + s.N : '') + (s.eta != null ? ' · reste ' + fmtEta(s.eta) : '') + (s.el != null ? ' · écoulé ' + fmtEta(s.el) : '');
      };
      const t00 = performance.now();
      try {
        let r;
        if (etat.format === 'png') { onP({ phase: 'Capture…', p: 0.5 }); r = { blob: await X.png(), ext: 'png', info: P.w + '×' + P.h }; }
        else if (etat.format === 'gif') { const t0 = BB.Player.t; r = await X.gif({ t0, t1: Math.min(BB.duree(), t0 + etat.gifDur) || t0 + etat.gifDur, fps: etat.gifFps, largeur: etat.gifLarg }, onP); }
        else if (etat.format === 'mp4') {
          try { r = await X.mp4(params(), onP); }
          catch (e) { if (e.message === 'annule') throw e; console.warn(e); BB.toast('Encodeur MP4 indisponible : repli en WebM (temps réel)', 'warn', 4000); r = await X.webm(params(), onP); }
        } else r = await X.webm(params(), onP);
        X.dernier = r.blob;
        const nom = BB.slug(P.nom) + '.' + r.ext;
        BB.download(r.blob, nom);
        const url = URL.createObjectURL(r.blob);
        resultat.innerHTML = '';
        resultat.append(
          r.ext === 'png' || r.ext === 'gif' ? h('img', { src: url, alt: 'Aperçu de l’export' }) : h('video', { src: url, controls: true, playsinline: true }),
          h('div', { class: 'exp-res-i' }, h('b', null, '✅ ' + nom), h('span', null, BB.fmtTaille(r.blob.size) + ' · ' + r.info + ' · en ' + fmtEta((performance.now() - t00) / 1000)),
            h('button', { class: 'btn plein', onclick: () => BB.download(r.blob, nom) }, 'Télécharger à nouveau')));
        resultat.hidden = false; prog.hidden = true;
        BB.toast('Export terminé : ' + nom, 'ok', 3500);
        BB.emit('action', 'export');
        BB.emit('exporte', r);
      } catch (e) {
        prog.hidden = true;
        if (e.message === 'annule') BB.toast('Export annulé', 'warn');
        else { console.error(e); BB.toast('Échec de l’export : ' + (e.message || e), 'warn', 5000); }
      } finally {
        go.disabled = false; stop.hidden = true; X.annule = false;
        formats.classList.remove('bloque'); zoneVideo.classList.remove('bloque'); zoneGif.classList.remove('bloque');
        go.lastChild.textContent = 'Exporter à nouveau';
      }
    };
    return m;
  };
})();
