/* Bobine — médiathèque : import, décodage, vignettes, formes d'onde, GIF animés, enregistrements */
(function () {
  'use strict';
  const BB = window.BB, h = BB.h;
  BB.medias = new Map();
  let decCtx = null;
  const ctxDec = () => decCtx || (decCtx = new OfflineAudioContext(2, 1, 48000));

  const EXT_VIDEO = /\.(mp4|m4v|webm|mov|mkv|ogv|avi|3gp)$/i, EXT_IMG = /\.(png|jpe?g|webp|gif|bmp|svg|avif|ico)$/i, EXT_AUDIO = /\.(mp3|wav|ogg|oga|m4a|aac|flac|opus|aif|aiff|weba)$/i;
  function typeDe(f) {
    const t = f.type || '', n = f.name || '';
    if (/\.srt$/i.test(n) || /\.vtt$/i.test(n)) return 'srt';
    if (/\.bobine$/i.test(n)) return 'projet';
    if (t.startsWith('image/') || EXT_IMG.test(n)) return 'image';
    if (t.startsWith('audio/') || EXT_AUDIO.test(n)) return 'audio';
    if (t.startsWith('video/') || EXT_VIDEO.test(n)) return 'video';
    return null;
  }

  function attendre(el, ev, ms) {
    return new Promise(res => {
      let fini = false;
      const ok = () => { if (fini) return; fini = true; el.removeEventListener(ev, ok); res(true); };
      el.addEventListener(ev, ok);
      setTimeout(() => { if (!fini) { fini = true; el.removeEventListener(ev, ok); res(false); } }, ms || 4000);
    });
  }
  BB.attendre = attendre;

  BB.videoEl = function (url) {
    const v = document.createElement('video');
    v.muted = true; v.playsInline = true; v.preload = 'auto'; v.crossOrigin = 'anonymous';
    v.setAttribute('playsinline', ''); v.disablePictureInPicture = true;
    v.src = url;
    let box = document.getElementById('vpool');
    if (!box) { box = h('div', { id: 'vpool', 'aria-hidden': 'true' }); document.body.appendChild(box); }
    box.appendChild(v);
    return v;
  };

  async function dureeVideo(v) {
    if (!(v.readyState >= 1)) await attendre(v, 'loadedmetadata', 8000);
    if (!isFinite(v.duration) || !v.duration) {
      // WebM issu de MediaRecorder : durée inconnue → on va tout au bout
      v.currentTime = 1e7;
      await attendre(v, 'durationchange', 4000);
      await attendre(v, 'seeked', 1500);
      v.currentTime = 0; await attendre(v, 'seeked', 1500);
    }
    return isFinite(v.duration) ? v.duration : 0;
  }

  function peaksDe(buf) {
    const n = Math.max(1, Math.ceil(buf.duration * 100)), out = new Float32Array(n), bs = buf.sampleRate / 100;
    const chs = []; for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) chs.push(buf.getChannelData(c));
    for (let i = 0; i < n; i++) {
      let m = 0; const a = Math.floor(i * bs), b = Math.min(buf.length, Math.floor((i + 1) * bs));
      for (const d of chs) for (let j = a; j < b; j += 2) { const v = d[j] < 0 ? -d[j] : d[j]; if (v > m) m = v; }
      out[i] = m;
    }
    return out;
  }

  async function decoderAudio(blob) {
    const ab = await blob.arrayBuffer();
    return await new Promise((res, rej) => { const p = ctxDec().decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
  }

  async function vignettesVideo(m) {
    const v = BB.videoEl(m.url);
    try {
      await dureeVideo(v);
      if (!(v.readyState >= 2)) await attendre(v, 'loadeddata', 6000);
      const th = 72, tw = Math.max(32, Math.min(160, Math.round(th * (m.w / m.h || 16 / 9))));
      const cv = document.createElement('canvas'); cv.width = tw; cv.height = th;
      const g = cv.getContext('2d');
      const n = BB.clamp(Math.ceil(m.dur / 1.5), 2, 32);
      m.thumbs = [];
      for (let i = 0; i < n; i++) {
        const t = Math.min(m.dur - 0.05, (i + 0.5) * m.dur / n);
        v.currentTime = Math.max(0, t);
        await attendre(v, 'seeked', 3000);
        g.drawImage(v, 0, 0, tw, th);
        m.thumbs.push({ t, bmp: await createImageBitmap(cv) });
        if (i === 0) BB.emit('medias');
      }
    } catch (e) { console.warn('vignettes', e); }
    v.removeAttribute('src'); v.load(); v.remove();
  }

  async function vignetteImg(m, src) {
    const th = 72, tw = Math.max(32, Math.min(160, Math.round(th * (m.w / m.h || 1))));
    const cv = document.createElement('canvas'); cv.width = tw; cv.height = th;
    const g = cv.getContext('2d');
    // remplissage « cover »
    const r = Math.max(tw / m.w, th / m.h), dw = m.w * r, dh = m.h * r;
    g.drawImage(src, (tw - dw) / 2, (th - dh) / 2, dw, dh);
    return createImageBitmap(cv);
  }

  async function chargerImage(m) {
    let bmp = null;
    if (m.mime === 'image/svg+xml' || /\.svg$/i.test(m.nom)) {
      const img = new Image(); img.src = m.url; await img.decode();
      const cv = document.createElement('canvas'); const s = Math.min(4, 2048 / Math.max(img.naturalWidth || 512, img.naturalHeight || 512));
      cv.width = Math.round((img.naturalWidth || 512) * s); cv.height = Math.round((img.naturalHeight || 512) * s);
      cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height);
      bmp = await createImageBitmap(cv);
    } else bmp = await createImageBitmap(m.blob);
    // limite la taille (texture GPU)
    if (bmp.width > 4096 || bmp.height > 4096) {
      const s = 4096 / Math.max(bmp.width, bmp.height);
      const b2 = await createImageBitmap(bmp, { resizeWidth: Math.round(bmp.width * s), resizeHeight: Math.round(bmp.height * s), resizeQuality: 'high' });
      bmp.close(); bmp = b2;
    }
    m.bmp = bmp; m.w = bmp.width; m.h = bmp.height; m.dur = 0;
  }

  async function chargerGif(m) {
    if (!('ImageDecoder' in window)) return false;
    try {
      const dec = new ImageDecoder({ data: await m.blob.arrayBuffer(), type: 'image/gif' });
      await dec.tracks.ready;
      const n = Math.min(400, dec.tracks.selectedTrack.frameCount);
      if (n < 2) { dec.close(); return false; }
      m.frames = []; let t = 0;
      for (let i = 0; i < n; i++) {
        const r = await dec.decode({ frameIndex: i });
        const d = Math.max(0.02, (r.image.duration || 100000) / 1e6);
        const bmp = await createImageBitmap(r.image);
        r.image.close();
        m.frames.push({ bmp, t0: t, d }); t += d;
      }
      dec.close();
      m.type = 'anim'; m.dur = t; m.w = m.frames[0].bmp.width; m.h = m.frames[0].bmp.height; m.bmp = m.frames[0].bmp;
      return true;
    } catch (e) { console.warn('gif', e); return false; }
  }
  BB.animFrame = function (m, t) {
    const tt = ((t % m.dur) + m.dur) % m.dur;
    let lo = 0, hi = m.frames.length - 1;
    while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (m.frames[mid].t0 <= tt) lo = mid; else hi = mid - 1; }
    return m.frames[lo].bmp;
  };

  /* charge un média (depuis un import ou depuis la base locale) */
  BB.chargerMedia = async function (rec) {
    const m = { id: rec.id, nom: rec.nom, type: rec.type, mime: rec.mime || (rec.blob && rec.blob.type) || '', blob: rec.blob || null, taille: rec.blob ? rec.blob.size : 0, cree: rec.cree || Date.now(), meta: rec.meta || {}, dur: 0, w: 0, h: 0, thumbs: [], pret: false };
    if (m.blob) m.url = URL.createObjectURL(m.blob);
    if (rec.gen) { m.gen = rec.gen; m.type = 'gen'; }
    if (rec.synth) m.synth = rec.synth;
    BB.medias.set(m.id, m);
    try {
      if (m.type === 'gen') {
        m.w = BB.P.w; m.h = BB.P.h; m.dur = 0;
        const cv = document.createElement('canvas'); cv.width = 128; cv.height = 72;
        for (let i = 0; i < 6; i++) { BB.Gen.draw(cv.getContext('2d'), m.gen.kind, i * 1.3 + 0.5, 128, 72, m.gen.seed || 1); m.thumbs.push({ t: i * 1.3, bmp: await createImageBitmap(cv) }); }
      } else if (m.type === 'audio') {
        if (m.synth && !m.blob) { m.buf = await BB.Demo.musique(m.synth); }
        else m.buf = await decoderAudio(m.blob);
        m.dur = m.buf.duration; m.peaks = peaksDe(m.buf); m.hasAudio = true;
      } else if (m.type === 'image') {
        const gif = (m.mime === 'image/gif' || /\.gif$/i.test(m.nom)) && await chargerGif(m);
        if (!gif) await chargerImage(m);
        m.thumbs = [{ t: 0, bmp: await vignetteImg(m, m.bmp) }];
      } else if (m.type === 'video') {
        const v = BB.videoEl(m.url);
        m.dur = await dureeVideo(v);
        if (!(v.readyState >= 2)) await attendre(v, 'loadeddata', 6000);
        m.w = v.videoWidth; m.h = v.videoHeight;
        if ((!m.dur || !isFinite(m.dur)) && m.meta.duree) m.dur = m.meta.duree;
        if (!m.w && m.meta.w) { m.w = m.meta.w; m.h = m.meta.h; }
        v.removeAttribute('src'); v.load(); v.remove();
        if (!m.w || !m.dur) throw new Error('vidéo illisible');
        try { m.buf = await decoderAudio(m.blob); m.peaks = peaksDe(m.buf); m.hasAudio = m.buf.duration > 0.05; } catch (e) { m.hasAudio = false; }
        vignettesVideo(m).then(() => BB.emit('medias'));
      }
      m.pret = true;
    } catch (e) {
      console.warn('média', m.nom, e);
      BB.medias.delete(m.id); if (m.url) URL.revokeObjectURL(m.url);
      throw e;
    }
    BB.emit('medias');
    return m;
  };

  BB.bufRev = function (m) {
    if (m.bufRev) return m.bufRev;
    const b = m.buf, r = new AudioBuffer({ length: b.length, numberOfChannels: b.numberOfChannels, sampleRate: b.sampleRate });
    for (let c = 0; c < b.numberOfChannels; c++) { const s = b.getChannelData(c), d = r.getChannelData(c); for (let i = 0, n = s.length; i < n; i++) d[i] = s[n - 1 - i]; }
    return (m.bufRev = r);
  };

  /* ajoute un média : sauvegarde locale + chargement */
  BB.ajouterMedia = async function (rec) {
    rec.id = rec.id || BB.uid('m'); rec.cree = Date.now();
    const m = await BB.chargerMedia(rec);
    if (rec.blob || rec.gen || rec.synth) BB.idb.put('medias', { id: rec.id, nom: rec.nom, type: m.type === 'anim' ? 'image' : rec.type, mime: rec.mime, blob: rec.blob || null, gen: rec.gen || null, synth: rec.synth || null, cree: rec.cree, meta: rec.meta || {} }).catch(e => console.warn('idb', e));
    return m;
  };

  BB.importer = async function (files, o) {
    o = o || {};
    files = Array.from(files || []);
    const res = [];
    const proj = files.find(f => typeDe(f) === 'projet');
    if (proj) { BB.Projet.ouvrirFichier(proj); return res; }
    const srt = files.filter(f => typeDe(f) === 'srt');
    for (const f of srt) BB.Sous.importerSrt(await f.text(), f.name);
    const liste = files.filter(f => ['video', 'image', 'audio'].includes(typeDe(f)));
    if (!liste.length) { if (!srt.length) BB.toast('Aucun fichier reconnu (vidéo, image, audio ou .srt)', 'warn'); return res; }
    for (let i = 0; i < liste.length; i++) {
      const f = liste[i];
      BB.busy('Import de « ' + f.name + ' »… (' + (i + 1) + '/' + liste.length + ')', i / liste.length);
      try {
        const m = await BB.ajouterMedia({ nom: f.name.replace(/\.[^.]+$/, '').slice(0, 60), type: typeDe(f), mime: f.type, blob: f, meta: o.meta });
        res.push(m);
      } catch (e) { BB.toast('Impossible de lire « ' + f.name + ' » : format non pris en charge par ce navigateur', 'warn', 4500); }
      finally { BB.busy(false); }
    }
    if (res.length) {
      BB.toast(res.length + ' média' + (res.length > 1 ? 's importés' : ' importé') + ' — glisse-les sur la timeline', 'ok');
      if (o.poser) res.forEach(m => BB.poserMedia(m, o.at));
      BB.emit('import', res);
    }
    return res;
  };

  /* pose un média sur la timeline (au curseur par défaut) */
  BB.poserMedia = function (m, at, track, sansEdit) {
    const fn = () => {
      const type = m.type;
      const dur = type === 'video' || type === 'audio' ? m.dur : type === 'anim' ? Math.max(m.dur, 3) : 5;
      const start = at == null ? BB.snapT(BB.Player.t) : at;
      const tr = BB.ops.pisteLibre(type, start, dur, track);
      const c = BB.newClip(type, { src: m.id, nom: m.nom, start, dur });
      if (type === 'audio') c.role = tr.role || (m.meta && m.meta.voix ? 'voix' : 'auto');
      if (type === 'image') c.kb = 'zoomin';
      BB.ops.placer(tr, c);
      BB.select(c.id);
      return c;
    };
    if (sansEdit) return fn();
    let c; BB.edit('Ajouter un média', () => { c = fn(); }); return c;
  };

  BB.supprimerMedia = async function (id) {
    const m = BB.medias.get(id); if (!m) return;
    const util = BB.allClips().filter(c => c.src === id);
    if (util.length && !await BB.confirm('« ' + m.nom + ' » est utilisé par ' + util.length + ' clip(s) du montage. Les retirer aussi ?', 'Supprimer')) return;
    if (util.length) BB.edit('Supprimer un média', () => BB.ops.supprimer(util.map(c => c.id)));
    BB.medias.delete(id);
    if (m.url) URL.revokeObjectURL(m.url);
    BB.Player.oublier(id);
    // ne supprime de la base que si aucun autre projet ne l'utilise
    try {
      const ps = await BB.idb.all('projets');
      const autre = ps.some(p => p.id !== BB.P.id && p.medias && p.medias.includes(id));
      if (!autre) await BB.idb.del('medias', id);
    } catch (e) { }
    BB.emit('medias');
  };

  /* ---------- enregistrements : caméra, écran, voix off ---------- */
  function mimeRec(audioSeul) {
    const c = audioSeul ? ['audio/webm;codecs=opus', 'audio/webm', 'audio/mp4', 'audio/ogg'] : ['video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm', 'video/mp4'];
    return c.find(t => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || '';
  }
  BB.enregistrer = async function (kind) {
    if (!window.MediaRecorder || !navigator.mediaDevices) { BB.toast('L’enregistrement n’est pas disponible dans ce navigateur', 'warn'); return; }
    let stream;
    try {
      if (kind === 'ecran') stream = await navigator.mediaDevices.getDisplayMedia({ video: { frameRate: 30 }, audio: true });
      else if (kind === 'camera') stream = await navigator.mediaDevices.getUserMedia({ video: { width: { ideal: 1280 }, height: { ideal: 720 } }, audio: true });
      else stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: true, noiseSuppression: true } });
    } catch (e) { BB.toast(kind === 'ecran' ? 'Partage d’écran refusé ou indisponible' : 'Accès ' + (kind === 'voix' ? 'au micro' : 'à la caméra') + ' refusé ou indisponible', 'warn', 4000); return; }
    const audioSeul = kind === 'voix';
    const titres = { camera: 'Enregistrer la caméra', ecran: 'Enregistrer l’écran', voix: 'Voix off' };
    const apercu = audioSeul ? h('canvas', { class: 'rec-vu', width: 480, height: 80 }) : h('video', { class: 'rec-video', autoplay: true, muted: true, playsinline: true });
    if (!audioSeul) apercu.srcObject = stream;
    const chrono = h('b', { class: 'rec-chrono' }, '0:00.0');
    const synchro = h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: true }), 'Lire le montage pendant l’enregistrement (pour commenter)');
    let rec = null, t0 = 0, raf = 0, chunks = [], an = null, debutMontage = 0;
    const bRec = h('button', { class: 'btn plein grand rec' }, h('i'), 'Démarrer');
    const m = BB.modal({
      titre: titres[kind], large: !audioSeul, cls: 'modal-rec',
      corps: [apercu, h('div', { class: 'rangee' }, chrono, h('span', { class: 'sp' }), bRec), audioSeul ? synchro : h('p', { class: 'aide' }, 'L’enregistrement arrive dans ta médiathèque à l’arrêt.'), audioSeul ? h('p', { class: 'aide' }, 'La voix off se pose sur la piste « Voix » à la tête de lecture ; la musique baissera automatiquement sous ta voix (ducking).') : null],
      onClose: () => { if (rec && rec.state === 'recording') rec.stop(); else stop(); }
    });
    function stop() { cancelAnimationFrame(raf); stream.getTracks().forEach(t => t.stop()); if (an) an.ctx.close().catch(() => { }); if (BB.Player.playing && audioSeul) BB.Player.pause(); }
    if (audioSeul) {
      const ac = new AudioContext(), s = ac.createMediaStreamSource(stream), a = ac.createAnalyser(); a.fftSize = 1024; s.connect(a); an = { ctx: ac, a };
    }
    const dessiner = () => {
      if (rec && rec.state === 'recording') chrono.textContent = BB.fmtTime((performance.now() - t0) / 1000);
      if (an) {
        const g = apercu.getContext('2d'), d = new Float32Array(an.a.fftSize); an.a.getFloatTimeDomainData(d);
        g.fillStyle = '#0b0714'; g.fillRect(0, 0, 480, 80); g.strokeStyle = rec ? '#fb7185' : '#a78bfa'; g.lineWidth = 2; g.beginPath();
        for (let i = 0; i < 480; i++) { const v = d[Math.floor(i * d.length / 480)]; g.lineTo(i, 40 + v * 38); } g.stroke();
      }
      raf = requestAnimationFrame(dessiner);
    };
    dessiner();
    bRec.onclick = () => {
      if (!rec) {
        const mime = mimeRec(audioSeul);
        rec = new MediaRecorder(stream, mime ? { mimeType: mime, videoBitsPerSecond: 6e6 } : undefined);
        rec.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
        rec.onstop = async () => {
          stop(); m.fermer();
          const blob = new Blob(chunks, { type: rec.mimeType || mime || (audioSeul ? 'audio/webm' : 'video/webm') });
          if (!blob.size) return;
          const d = new Date(), nom = { camera: 'Caméra', ecran: 'Écran', voix: 'Voix off' }[kind] + ' ' + d.getHours() + 'h' + String(d.getMinutes()).padStart(2, '0');
          BB.busy('Préparation de l’enregistrement…');
          try {
            const vt = stream.getVideoTracks()[0], st = vt && vt.getSettings ? vt.getSettings() : {};
            const med = await BB.ajouterMedia({ nom, type: audioSeul ? 'audio' : 'video', mime: blob.type, blob, meta: { voix: audioSeul, duree: (performance.now() - t0) / 1000, w: st.width, h: st.height } });
            if (audioSeul) {
              BB.edit('Voix off', () => {
                let tr = BB.P.tracks.find(t => t.type === 'audio' && t.role === 'voix');
                if (!tr || !BB.ops.libre(tr, debutMontage, med.dur)) tr = BB.ops.pisteLibre('audio', debutMontage, med.dur);
                const c = BB.newClip('audio', { src: med.id, nom, start: debutMontage, dur: med.dur, role: 'voix' });
                BB.ops.placer(tr, c); BB.select(c.id);
              });
              BB.toast('Voix off posée sur la timeline', 'ok');
            } else BB.toast('« ' + nom + ' » ajouté à la médiathèque', 'ok');
          } catch (e) { BB.toast('Enregistrement illisible', 'warn'); }
          BB.busy(false);
        };
        rec.start(250); t0 = performance.now();
        bRec.classList.add('on'); bRec.lastChild.textContent = 'Arrêter';
        debutMontage = BB.snapT(BB.Player.t);
        if (audioSeul && synchro.querySelector('input').checked) { BB.Player.mute = true; BB.Player.play(); }
      } else if (rec.state === 'recording') { BB.Player.mute = false; rec.stop(); }
    };
    stream.getVideoTracks().forEach(t => t.addEventListener('ended', () => { if (rec && rec.state === 'recording') rec.stop(); }));
  };

  BB.typeFichier = typeDe;
})();
