/* Sillon — démarrage, navigation, barre du haut, raccourcis, import de fichiers, démos */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h, E = SL.E;
  SL.vue = 'studio';
  // ouvert dans Studio (iframe ?studio=1) : pas d'accueil, pas de tuto, pas de dialogue bloquant
  const DANS_STUDIO = SL.dansStudio = !!(window.Pont && window.Pont.dansStudio());
  // ouvert avec ?pont=<id> (un son envoyé par une autre appli) : on entre directement, sans démo
  const PONT_COLIS = !!(window.Pont && window.Pont.parametres().colis);

  /* ---------- navigation ---------- */
  const SHOW = {
    studio: () => { SL.Studio.redraw(); },
    effets: () => SL.Effets.show(),
    vitesse: c => SL.Outils.show('vitesse', c), analyse: c => SL.Outils.show('analyse', c), karaoke: c => SL.Outils.show('karaoke', c), glitch: c => SL.Outils.show('glitch', c),
    mashup: () => SL.Mashup.show(), dj: c => SL.DJ.show(c), transition: () => SL.Transition.show(), live: () => SL.Live.show(), decoupe: c => SL.Sampler.show(c), visuel: () => { }, projet: () => SL.Projet.show(), tutos: () => SL.Tutos.renderHub()
  };
  SL.go = function (v, ctx) {
    if (!SHOW[v]) v = 'studio';
    for (const c of Array.from(document.body.classList)) if (c.startsWith('vue-')) document.body.classList.remove(c);
    document.body.classList.add('vue-' + v);
    SL.vue = v;
    SL.$$('#rail button').forEach(b => { b.classList.toggle('on', b.dataset.vue === v); b.setAttribute('aria-current', b.dataset.vue === v ? 'page' : 'false'); });
    const main = SL.$('#main'); if (main) main.scrollTop = 0;
    try { SHOW[v](ctx); } catch (e) { console.error(e); }
    const act = SL.$('#rail button.on'); if (act && act.scrollIntoView && window.innerWidth < 760) act.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    if (location.hash !== '#' + v) history.replaceState(null, '', '#' + v);
  };

  /* ---------- tempo ---------- */
  SL.setBpm = function (v) {
    v = SL.clamp(Math.round((+v || 120) * 1000) / 1000, 40, 240);
    if (v === SL.P.bpm) return;
    SL.mut('bpm', () => { SL.P.bpm = v; });
    SL.emit('bpm');
    if (SL.P.tracks.some(t => t.clips.length)) SL.toast('Grille et effets calés à ' + (+v.toFixed(1)) + ' BPM (les sons gardent leur vitesse : utilise « Vitesse » pour les changer)', '', 3500);
  };
  SL.on('bpm', () => { const i = SL.$('#bpmIn'); if (document.activeElement !== i) i.value = +SL.P.bpm.toFixed(2); SL.Studio.redraw(); });

  /* ---------- import ---------- */
  SL.importFiles = async function (files, o) {
    o = o || {};
    files = Array.from(files);
    await E.init(); await E.resume();
    const list = files.filter(f => /^audio\/|^video\/webm/.test(f.type) || /\.(mp3|wav|ogg|oga|m4a|aac|flac|opus|webm|aif|aiff)$/i.test(f.name));
    const projets = Array.from(files).filter(f => /\.sillon$/i.test(f.name));
    if (projets.length) { SL.Projet.openFile(projets[0]); return []; }
    if (!list.length) { SL.toast('Aucun fichier audio reconnu (mp3, wav, ogg, m4a…)', 'warn'); return []; }
    const wasEmpty = !SL.P.tracks.some(t => t.clips.length);
    const ids = [];
    for (let i = 0; i < list.length; i++) {
      const f = list[i];
      SL.busy('Décodage de « ' + f.name + ' »…', i / list.length);
      try {
        const ab = await f.arrayBuffer();
        const buf = await new Promise((res, rej) => { const p = E.ctx.decodeAudioData(ab, res, rej); if (p && p.then) p.then(res, rej); });
        const id = SL.addSource(buf, f.name.replace(/\.[^.]+$/, '').slice(0, 40), { origine: 'import', fichier: f.name });
        ids.push(id);
      } catch (e) {
        const vide = f.size < 1024;
        SL.toast('Impossible de lire « ' + f.name + ' » : ' + (vide ? 'le fichier est vide ou incomplet.' : /\.(aif|aiff|flac|opus)$/i.test(f.name) ? 'ce navigateur ne décode pas ce format. Convertis-le en WAV ou MP3.' : 'format non reconnu ou fichier abîmé. Essaie un WAV ou un MP3.'), 'warn', 6000);
      }
      finally { SL.busy(false); }
    }
    if (!ids.length) return ids;
    // pose sur la timeline
    ids.forEach((id, k) => SL.Studio.placeSource(id, k === 0 ? o.track : null, o.at != null ? o.at : 0));
    SL.toast(ids.length + ' fichier(s) importé(s) — analyse du tempo…');
    SL.go('studio');
    SL.Studio.fit();
    // analyse en arrière-plan ; si le projet était vide, on adopte le tempo du 1er morceau et on cale son 1er temps sur la grille
    (async () => {
      for (let k = 0; k < ids.length; k++) {
        const s = SL.src.get(ids[k]); if (!s) continue;
        try {
          const m = await SL.Outils.ensureAnalysis(s, true);
          if (k === 0 && wasEmpty && m.bpm) {
            SL.P.bpm = m.bpm;
            const bar = SL.bar(), sh = ((bar - (m.offset || 0) % bar) % bar);
            const t = SL.P.tracks.find(t => t.clips.some(c => c.src === s.id));
            if (t && sh > 0.005 && sh < bar - 0.005) { const c = t.clips.find(c => c.src === s.id); if (c && c.start === 0) c.start = sh; }
            SL.changed(true); SL.emit('bpm');
            SL.toast('« ' + s.nom + ' » : ' + m.bpm + ' BPM, ' + SL.keyName(m.key) + ' — tempo du projet ajusté', 'ok', 4000);
          }
        } catch (e) { console.warn(e); }
      }
      SL.emit('import-fini', ids);
    })();
    return ids;
  };

  /* ---------- démos synthétisées ---------- */
  SL.demoCache = {};
  async function demoSources(which) {
    const exist = Array.from(SL.src.values()).filter(s => s.meta.demo && s.meta.demo.which === which);
    if (exist.length) { const m0 = exist[0].meta; return { stems: exist.filter(s => s.meta.demo.stem !== 'mix').sort((a, b) => a.meta.demo.stem - b.meta.demo.stem), mix: exist.find(s => s.meta.demo.stem === 'mix'), info: SL.demoCache[which] || { nom: m0.songNom || 'Démo', bpm: m0.bpm, key: m0.key } }; }
    const sr = E.ctx.sampleRate;
    const d = await SL.W.run('demo', { which, sr });
    SL.demoCache[which] = { nom: d.nom, bpm: d.bpm, key: d.key };
    const meta = st => ({ demo: { which, stem: st }, songNom: d.nom, bpm: d.bpm, offset: 0, key: d.key, bpmFixe: true, camelot: SLDSP.camelot(d.key) });
    const stems = d.stems.map((s, i) => { const id = SL.addSource(SL.mkBuf(s.chs, sr), d.nom + ' · ' + s.nom, Object.assign(meta(i), { couleur: s.couleur, stemNom: s.nom })); return SL.src.get(id); });
    const mixId = SL.addSource(SL.mkBuf(d.mix, sr), d.nom + ' (mix)', Object.assign(meta('mix'), { mix: true }));
    return { stems, mix: SL.src.get(mixId), info: SL.demoCache[which] };
  }
  SL.loadDemo = async function (which, keepProject) {
    await E.init(); await E.resume();
    SL.busy('Synthèse de la démo…');
    try {
      const list = which === 'AB' ? ['A', 'B'] : [which];
      const res = [];
      for (const w of list) res.push(await demoSources(w));
      if (keepProject) { SL.toast('Démos ajoutées à la bibliothèque'); return res; }
      const d = res[0], info = d.info;
      E.pause();
      const P = SL.newProject();
      P.nom = info.nom + ' — remix'; P.bpm = info.bpm;
      for (const s of d.stems) {
        const t = SL.newTrack(s.meta.stemNom, s.meta.couleur);
        const len = s.buf.duration;
        t.clips.push(SL.newClip(s.id, 0, { loop: true, len, dur: len * 2 }));
        if (/Voix/.test(s.meta.stemNom)) t.vol = 0.85;
        P.tracks.push(t);
      }
      P.loop = { on: false, a: 0, b: d.stems[0].buf.duration };
      E.cursor = 0;
      SL.setProject(P);
      SL.go('studio');
      SL.Studio.fit();
      SL.toast('Démo « ' + info.nom + ' » chargée : ' + info.bpm + ' BPM, ' + SL.keyName(info.key) + '. Appuie sur Espace !', 'ok', 3500);
      return res;
    } finally { SL.busy(false); }
  };

  /* ---------- barre du haut ---------- */
  function initTop() {
    SL.$('#tPlay').addEventListener('click', () => { E.resume(); E.toggle(); });
    SL.$('#tStop').addEventListener('click', () => E.stop());
    SL.$('#tDebut').addEventListener('click', () => E.seek(SL.P.loop.on ? SL.P.loop.a : 0));
    SL.$('#tLoop').addEventListener('click', () => toggleLoop());
    SL.$('#tMetro').addEventListener('click', () => { SL.P.metro = !SL.P.metro; SL.toast(SL.P.metro ? 'Métronome activé' : 'Métronome coupé'); });
    SL.$('#undo').addEventListener('click', () => SL.undo());
    SL.$('#redo').addEventListener('click', () => SL.redo());
    SL.$('#btnExport').addEventListener('click', () => SL.Projet.exportDialog());
    SL.$('#btnSurprise').addEventListener('click', () => SL.Outils.surprise());
    SL.$('#btnAide').addEventListener('click', aide);
    SL.$('#btnPal').addEventListener('click', () => SL.Pro.palette());
    const bpm = SL.$('#bpmIn');
    bpm.value = SL.P.bpm;
    bpm.addEventListener('change', () => SL.setBpm(+bpm.value));
    const nom = SL.$('#projNom');
    nom.addEventListener('change', () => { SL.mut('nom', () => { SL.P.nom = nom.value.trim() || 'Mon remix'; }); });
    SL.on('projet', () => { nom.value = SL.P.nom; SL.emit('bpm'); });
    SL.on('projet-nom', () => { nom.value = SL.P.nom; });
    SL.on('undo', () => { SL.$('#undo').disabled = !SL.canUndo(); SL.$('#redo').disabled = !SL.canRedo(); });
    SL.on('change', () => { nom.value = SL.P.nom; if (document.activeElement !== bpm) bpm.value = +SL.P.bpm.toFixed(2); });
    nom.value = SL.P.nom;
    SL.$('#undo').disabled = true; SL.$('#redo').disabled = true;
    let taps = [];
    SL.$('#tap').addEventListener('click', () => {
      const now = performance.now(); taps = taps.filter(t => now - t < 2500); taps.push(now);
      if (taps.length >= 3) { const iv = (taps[taps.length - 1] - taps[0]) / (taps.length - 1); SL.setBpm(Math.round(60000 / iv * 10) / 10); }
      const b = SL.$('#tap'); b.classList.remove('flash'); void b.offsetWidth; b.classList.add('flash');
    });
    SL.$$('#rail button').forEach(b => b.addEventListener('click', () => SL.go(b.dataset.vue)));
    // LCD
    const bbt = SL.$('#lcdBBT'), tm = SL.$('#lcdTime');
    (function lcd() {
      requestAnimationFrame(lcd);
      const p = E.pos ? E.pos() : 0;
      bbt.textContent = SL.fmtBBT(p, SL.P.bpm, SL.P.num); tm.textContent = SL.fmtTime(p, 1);
      SL.$('#tLoop').classList.toggle('on', !!SL.P.loop.on);
      SL.$('#tMetro').classList.toggle('on', !!SL.P.metro);
      if (SL.P.metro && E.playing) { const b = p * SL.P.bpm / 60; SL.$('#tMetro').style.setProperty('--beat', (1 - (b % 1)).toFixed(2)); }
    })();
  }
  SL.toggleLoop = () => toggleLoop();
  function toggleLoop() {
    const P = SL.P;
    if (!(P.loop.b - P.loop.a > 0.05)) { const bar = SL.bar(), a = Math.floor(E.pos() / bar) * bar; P.loop.a = a; P.loop.b = a + 4 * bar; }
    P.loop.on = !P.loop.on; SL.changed(); E.refresh();
    SL.toast(P.loop.on ? 'Boucle ' + SL.fmtBBT(P.loop.a, P.bpm) + ' → ' + SL.fmtBBT(P.loop.b, P.bpm) : 'Boucle désactivée');
  }

  /* ---------- aide (générée à partir des commandes, voir pro.js) ---------- */
  function aide() { SL.Pro.aide(); }

  /* ---------- clavier ---------- */
  function editable(el) { return el && (el.tagName === 'INPUT' && !/range|checkbox|radio|button/.test(el.type) || el.tagName === 'TEXTAREA' || el.tagName === 'SELECT' || el.isContentEditable); }
  document.addEventListener('keydown', e => {
    if (document.querySelector('.modal,.palette')) return;
    const ctrl = e.ctrlKey || e.metaKey, k = e.key;
    // palette de commandes : partout, même depuis un champ
    if (ctrl && !e.shiftKey && (k === 'k' || k === 'K')) { e.preventDefault(); if (E.ctx) SL.Pro.palette(); return; }
    if (editable(e.target)) { if (e.key === 'Escape') e.target.blur(); return; }
    if (!E.ctx) return;
    if (e.target.closest && e.target.closest('.ctx-menu,.meter-pop')) return;
    if (SL.vue === 'decoupe' && SL.Sampler.key(e, true)) { e.preventDefault(); return; }
    if (SL.vue === 'live') { const r = SL.Live.key(e); if (r) { if (r !== 'natif') e.preventDefault(); return; } }
    if (k === ' ') { e.preventDefault(); E.resume(); E.toggle(); return; }
    if (ctrl && (k === 'z' || k === 'Z')) { e.preventDefault(); e.shiftKey ? SL.redo() : SL.undo(); return; }
    if (ctrl && (k === 'y' || k === 'Y')) { e.preventDefault(); SL.redo(); return; }
    if (ctrl && e.shiftKey && (k === 's' || k === 'S')) { e.preventDefault(); SL.Projet.download(); return; }
    if (ctrl && (k === 's' || k === 'S')) { e.preventDefault(); SL.Projet.save(); return; }
    if (ctrl && (k === 'o' || k === 'O')) { e.preventDefault(); SL.$('#fichier').click(); return; }
    if (e.altKey && !ctrl && /^Digit[0-9]$/.test(e.code)) { e.preventDefault(); const d = +e.code.slice(5); const v = SL.Pro.VUES[d === 0 ? 9 : d - 1]; if (v) SL.go(v); return; }
    if (ctrl && (k === 'e' || k === 'E')) { e.preventDefault(); SL.Projet.exportDialog(); return; }
    if (k === 'Home' || (k === 'Enter' && !/^(BUTTON|A|SUMMARY)$/.test(e.target.tagName))) { E.seek(SL.P.loop.on ? SL.P.loop.a : 0); return; }
    if (k === 'End') { E.seek(SL.projEnd()); return; }
    if (k === '?') { aide(); return; }
    if (SL.vue === 'studio' && SL.Studio.key(e)) { e.preventDefault(); return; }
    if (ctrl || e.altKey) return;
    if (k === 'l' || k === 'L') { toggleLoop(); return; }
    if (k === 'm' || k === 'M') { SL.P.metro = !SL.P.metro; SL.toast(SL.P.metro ? 'Métronome activé' : 'Métronome coupé'); return; }
    if (k === 'i' || k === 'I') { SL.Pro.toggleMeter(); return; }
  });
  document.addEventListener('keyup', e => { if (SL.vue === 'decoupe' && !editable(e.target)) SL.Sampler.key(e, false); });

  /* ---------- glisser-déposer global ---------- */
  let dragN = 0;
  window.addEventListener('dragenter', e => { if (e.dataTransfer && e.dataTransfer.types.includes('Files')) { dragN++; SL.$('#dropZone').hidden = false; } });
  window.addEventListener('dragleave', () => { dragN = Math.max(0, dragN - 1); if (!dragN) SL.$('#dropZone').hidden = true; });
  window.addEventListener('dragover', e => { if (e.dataTransfer && e.dataTransfer.types.includes('Files')) e.preventDefault(); });
  window.addEventListener('drop', e => { dragN = 0; SL.$('#dropZone').hidden = true; if (e.dataTransfer && e.dataTransfer.files.length) { e.preventDefault(); SL.importFiles(e.dataTransfer.files); } });
  window.addEventListener('beforeunload', e => { if (!DANS_STUDIO && SL.dirty && SL.P.tracks.length) { e.preventDefault(); e.returnValue = ''; } });

  /* ---------- accueil ---------- */
  function accAnim() {
    const cv = SL.$('#accCanvas'); if (!cv) return;
    let t = 0;
    (function f() {
      if (SL.$('#accueil').hidden) return;
      requestAnimationFrame(f); t += 0.012;
      const W = innerWidth, H = innerHeight, g = SL.canvasFit(cv, W, H);
      g.clearRect(0, 0, W, H);
      for (let k = 0; k < 7; k++) {
        g.beginPath();
        const amp = 22 + k * 8, yb = H * 0.88 + k * 9;
        for (let x = 0; x <= W; x += 6) { const y = yb + Math.sin(x / (120 + k * 30) + t * (1 + k * 0.2)) * amp * Math.sin(t * 0.7 + k) + Math.sin(x / 33 + t * 3) * 4; x ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.strokeStyle = `hsla(${270 + k * 10},85%,${60 + k * 3}%,${0.14 + k * 0.035})`; g.lineWidth = 1.5; g.stroke();
      }
    })();
  }
  async function entrer(reprendre) {
    const acc = SL.$('#accueil');
    try { await E.init(); await E.resume(); } catch (e) { SL.toast('Audio indisponible : ' + e.message, 'warn', 5000); }
    if (reprendre === true) {
      acc.classList.add('sortie'); setTimeout(() => { acc.hidden = true; }, 450); document.body.classList.add('pret');
      SL.go('studio');
      if (!await SL.Projet.restoreAuto()) { if (!SL.P.tracks.length) await SL.loadDemo('A').catch(e => console.error(e)); }
      SL.go('studio'); SL.Studio.fit();
      return;
    }
    acc.classList.add('sortie');
    setTimeout(() => { acc.hidden = true; }, 450);
    document.body.classList.add('pret');
    const v = (location.hash || '').slice(1);
    SL.go(SHOW[v] ? v : 'studio');
    SL.Studio.fit && SL.Studio.fit();
    if (DANS_STUDIO || PONT_COLIS) return; // projet vide : Studio envoie les pistes (commande « assembler ») ou on reçoit des sons par le Pont
    if (v !== 'live' && !/vide/.test(location.search) && !SL.P.tracks.length) { try { await SL.loadDemo('A'); if (SHOW[v] && v !== 'studio') SL.go(v); } catch (e) { console.error(e); } }
    if (v !== 'live') SL.Tutos.maybeWelcome(); // un lien partagé du mode Live ne doit pas partir dans la visite du studio
  }
  SL.entrer = entrer;

  document.addEventListener('DOMContentLoaded', () => {
    SL.Studio.init(); SL.Effets.init(); SL.Outils.initVitesse(); SL.Outils.initAnalyse(); SL.Outils.initKaraoke(); SL.Outils.initGlitch();
    SL.Mashup.init(); SL.DJ.init(); SL.Transition.init(); SL.Live.init(); SL.Sampler.init(); SL.Visu.init(); SL.Projet.init(); SL.Tutos.init();
    initTop();
    SL.Pro.init();
    // session sauvegardée automatiquement : proposer de la reprendre dès l'accueil
    SL.Projet.autoInfo().then(info => {
      if (!info || DANS_STUDIO) return;
      const il = Date.now() - info.date, quand = il < 3600e3 ? 'il y a ' + Math.max(1, Math.round(il / 60e3)) + ' min' : new Date(info.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' });
      const b = SL.h('button', { class: 'btn-reprise', id: 'reprendre', onclick: () => entrer(true) }, SL.h('b', null, '↺ Reprendre « ' + info.nom + ' »'), SL.h('small', null, info.n + ' piste' + (info.n > 1 ? 's' : '') + ' · ' + quand));
      SL.$('.acc-btns').appendChild(b);
    });
    SL.$('#fichier').addEventListener('change', e => { if (e.target.files.length) SL.importFiles(e.target.files); e.target.value = ''; });
    SL.$('#entrer').addEventListener('click', () => entrer());
    if (DANS_STUDIO) document.body.classList.add('dans-studio');
    if (DANS_STUDIO || PONT_COLIS) { SL.$('#accueil').hidden = true; entrer(); }
    accAnim();
    window.addEventListener('resize', () => { SL.Sampler.resize && SL.Sampler.resize(); });
    if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol) && !/test/.test(location.search)) navigator.serviceWorker.register('sw.js').catch(() => { });
  });
})();
