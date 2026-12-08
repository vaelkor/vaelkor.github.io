/* Sillon — projet : sauvegarde IndexedDB (audio compris), sauvegarde automatique, fichier .sillon,
   export WAV 16/24/32 bits avec normalisation LUFS et plafond de crête vraie, stems ZIP, WebM, rapport de sonie */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h;
  const PJ = SL.Projet = {};
  const exp = { range: 'tout', sr: 44100, bits: 16, tail: 1.5, norm: null, ceil: -1, dither: true };
  try { Object.assign(exp, JSON.parse(localStorage.getItem('sillon-export') || '{}')); } catch (e) { }
  const saveExp = () => { try { localStorage.setItem('sillon-export', JSON.stringify(exp)); } catch (e) { } };

  /* ---------- IndexedDB ---------- */
  let dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((res, rej) => {
      const r = indexedDB.open('sillon', 2);
      r.onupgradeneeded = () => {
        const d = r.result;
        for (const n of ['projets', 'auto', 'audio']) if (!d.objectStoreNames.contains(n)) d.createObjectStore(n, { keyPath: 'id' });
      };
      r.onblocked = () => SL.toast('Ferme les autres onglets de Sillon pour mettre à jour le stockage', 'warn', 5000);
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return dbP;
  }
  const txs = (store, mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction(store, mode), st = t.objectStore(store); const r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }));
  const tx = (mode, fn) => txs('projets', mode, fn);
  const msgErr = e => { const n = e && e.name; if (n === 'QuotaExceededError') return 'espace de stockage du navigateur plein (supprime d\'anciens projets)'; return (e && e.message) || String(e); };

  function toI16(c) { const y = new Int16Array(c.length); for (let i = 0; i < c.length; i++) { const s = c[i] > 1 ? 1 : c[i] < -1 ? -1 : c[i]; y[i] = s < 0 ? s * 32768 : s * 32767; } return y; }
  function toF32(y) { const c = new Float32Array(y.length); for (let i = 0; i < y.length; i++) c[i] = y[i] / 32768; return c; }
  PJ.serialize = function () {
    const sources = [];
    for (const s of SL.src.values()) {
      const meta = Object.assign({}, s.meta); delete meta.chroma;
      const e = { id: s.id, nom: s.nom, meta, sr: s.buf.sampleRate, len: s.buf.length, nch: s.buf.numberOfChannels };
      if (!meta.demo) e.data = SL.bufChans(s.buf).map(toI16);
      sources.push(e);
    }
    return { id: SL.P.id, nom: SL.P.nom, date: Date.now(), bpm: SL.P.bpm, json: JSON.stringify(SL.P), sources };
  };
  async function restore(rec) {
    const P = JSON.parse(rec.json);
    SL.E.pause();
    SL.src.clear();
    const demos = {};
    for (const e of rec.sources) if (e.meta && e.meta.demo) demos[e.meta.demo.which] = true;
    const gen = {};
    let manque = 0;
    for (const w of Object.keys(demos)) gen[w] = await SL.W.run('demo', { which: w, sr: SL.E.ctx.sampleRate });
    for (const e of rec.sources) {
      let buf;
      if (e.meta && e.meta.demo) { const d = gen[e.meta.demo.which], st = e.meta.demo.stem; const chs = st === 'mix' ? d.mix.map(c => c.slice()) : d.stems[st].chs.map(c => c.slice()); buf = SL.mkBuf(chs, SL.E.ctx.sampleRate); }
      else if (!e.data) { manque++; continue; }
      else buf = SL.mkBuf(e.data.map(d => d instanceof Float32Array ? d : toF32(d)), e.sr);
      SL.src.set(e.id, { id: e.id, nom: e.nom, buf, meta: e.meta || {}, peaks: null });
    }
    SL.emit('sources');
    SL.E.cursor = 0;
    SL.setProject(P);
    SL.dirty = false;
    if (manque) SL.toast(manque + ' son(s) n\'ont pas pu être récupérés : leurs clips restent vides', 'warn', 5000);
  }
  PJ.save = async function (silent) {
    if (!SL.P.tracks.length && !SL.src.size) return SL.toast('Projet vide');
    SL.busy('Sauvegarde…');
    try { await tx('readwrite', st => st.put(PJ.serialize())); SL.dirty = false; PJ.nSave = (PJ.nSave || 0) + 1; if (!silent) SL.toast('Projet « ' + SL.P.nom + ' » sauvegardé dans le navigateur', 'ok'); PJ.renderList(); return true; }
    catch (e) { SL.toast('Sauvegarde impossible : ' + msgErr(e), 'warn', 5000); return false; }
    finally { SL.busy(false); }
  };
  PJ.list = () => tx('readonly', st => st.getAll()).then(a => (a || []).map(r => ({ id: r.id, nom: r.nom, date: r.date, bpm: r.bpm, n: (JSON.parse(r.json).tracks || []).length })).sort((a, b) => b.date - a.date));
  PJ.load = async function (id) {
    SL.busy('Chargement…');
    try { const r = await tx('readonly', st => st.get(id)); if (!r) throw new Error('introuvable'); await restore(r); SL.toast('Projet « ' + SL.P.nom + ' » chargé', 'ok'); SL.go('studio'); }
    catch (e) { SL.toast('Chargement impossible : ' + e.message, 'warn'); }
    finally { SL.busy(false); }
  };
  PJ.del = id => tx('readwrite', st => st.delete(id)).then(() => PJ.renderList());

  /* ---------- sauvegarde automatique ----------
     Le projet (JSON) est réécrit quelques secondes après chaque modification ; l'audio de chaque son n'est écrit
     qu'une fois (un son ne change jamais après sa création), puis les sons qui ne servent plus sont effacés.
     La session d'un AUTRE projet trouvée au démarrage est gardée de côté (« précédente ») pour ne jamais l'écraser par erreur. */
  const AUTO = { t: null, first: 0, busy: false, again: false, saved: null, last: 0, warned: false, prevIds: null };
  const allKeys = store => txs(store, 'readonly', st => st.getAllKeys());
  PJ.autosave = async function () {
    clearTimeout(AUTO.t); AUTO.t = null; AUTO.first = 0;
    if (AUTO.busy) { AUTO.again = true; return false; }
    if (!SL.P.tracks.length && !SL.src.size) return false;
    AUTO.busy = true;
    try {
      if (!AUTO.saved) AUTO.saved = new Set(await allKeys('audio').catch(() => []));
      if (!AUTO.prevIds) {
        const cur = await txs('auto', 'readonly', st => st.get('session')).catch(() => null);
        let prev = null;
        try { if (cur && JSON.parse(cur.json).id !== SL.P.id) { prev = Object.assign({}, cur, { id: 'precedente' }); await txs('auto', 'readwrite', st => st.put(prev)); } } catch (e) { }
        if (!prev) prev = await txs('auto', 'readonly', st => st.get('precedente')).catch(() => null);
        AUTO.prevIds = new Set(prev ? prev.sources.map(e => e.id) : []);
      }
      const sources = [], keep = new Set(AUTO.prevIds);
      for (const s of SL.src.values()) {
        const meta = Object.assign({}, s.meta); delete meta.chroma;
        sources.push({ id: s.id, nom: s.nom, meta, sr: s.buf.sampleRate, len: s.buf.length, nch: s.buf.numberOfChannels });
        if (meta.demo) continue;
        keep.add(s.id);
        if (!AUTO.saved.has(s.id)) { await txs('audio', 'readwrite', st => st.put({ id: s.id, data: SL.bufChans(s.buf) })); AUTO.saved.add(s.id); }
      }
      await txs('auto', 'readwrite', st => st.put({ id: 'session', date: Date.now(), nom: SL.P.nom, bpm: SL.P.bpm, n: SL.P.tracks.length, json: JSON.stringify(SL.P), sources }));
      const old = [...AUTO.saved].filter(id => !keep.has(id));
      if (old.length) { await txs('audio', 'readwrite', st => { old.forEach(id => st.delete(id)); }); old.forEach(id => AUTO.saved.delete(id)); }
      AUTO.last = Date.now(); PJ.nAuto = (PJ.nAuto || 0) + 1;
      SL.emit('autosave');
      return true;
    } catch (e) {
      console.warn('sauvegarde auto', e);
      if (!AUTO.warned) { AUTO.warned = true; SL.toast('Sauvegarde automatique impossible : ' + msgErr(e), 'warn', 5000); }
      return false;
    } finally {
      AUTO.busy = false;
      if (AUTO.again) { AUTO.again = false; PJ.scheduleAuto(); }
    }
  };
  // attend 3 s de calme après une modification, mais jamais plus de 20 s
  PJ.scheduleAuto = function () {
    if (PJ.autoOff) return;
    const now = Date.now();
    if (!AUTO.first) AUTO.first = now;
    clearTimeout(AUTO.t);
    AUTO.t = setTimeout(PJ.autosave, now - AUTO.first > 20000 ? 0 : 3000);
    SL.emit('autosave-attente');
  };
  PJ.autoPending = () => !!AUTO.t;
  PJ.autoLast = () => AUTO.last;
  PJ.autoInfo = (qui) => txs('auto', 'readonly', st => st.get(qui || 'session')).then(r => r && r.n ? { nom: r.nom, date: r.date, n: r.n, bpm: r.bpm } : null).catch(() => null);
  PJ.restoreAuto = async function (qui) {
    SL.busy('Récupération de la session…');
    try {
      const r = await txs('auto', 'readonly', st => st.get(qui || 'session'));
      if (!r) throw new Error('aucune session enregistrée');
      const ids = r.sources.filter(e => !(e.meta && e.meta.demo)).map(e => e.id);
      const datas = await txs('audio', 'readonly', st => { const out = {}; ids.forEach(id => { const q = st.get(id); q.onsuccess = () => { out[id] = q.result; }; }); return { get result() { return out; } }; });
      for (const e of r.sources) if (datas[e.id]) e.data = datas[e.id].data;
      Object.keys(datas).forEach(id => AUTO.saved && AUTO.saved.add(id));
      await restore(r);
      SL.toast('Session « ' + SL.P.nom + ' » récupérée', 'ok', 3500);
      return true;
    } catch (e) { SL.toast('Récupération impossible : ' + msgErr(e), 'warn', 5000); return false; }
    finally { SL.busy(false); }
  };
  // avant de remplacer le projet sans rien demander (commande « assembler » du Pont) : on écrit la session tout de suite
  // et on la range dans « précédente », récupérable par « ↺ Session d'avant » dans la vue Projet
  PJ.garderDeCote = async function () {
    for (let i = 0; i < 100 && AUTO.busy; i++) await SL.wait(50);
    if (SL.P.tracks.length) await PJ.autosave();
    const cur = await txs('auto', 'readonly', st => st.get('session')).catch(() => null);
    if (!cur || !cur.n) return false;
    await txs('auto', 'readwrite', st => st.put(Object.assign({}, cur, { id: 'precedente' })));
    AUTO.prevIds = new Set(cur.sources.map(e => e.id));
    return true;
  };
  // seulement après une vraie modification (charger une démo ou un projet ne déclenche rien)
  SL.on('undo', () => { if (SL.canUndo() || SL.canRedo()) PJ.scheduleAuto(); });
  SL.on('change', () => { if (SL.canUndo() && SL.dirty) PJ.scheduleAuto(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && AUTO.t) PJ.autosave(); });
  window.addEventListener('pagehide', () => { if (AUTO.t) PJ.autosave(); });

  /* ---------- fichier .sillon ---------- */
  PJ.fileBlob = function () {
    const rec = PJ.serialize(), bins = [];
    let off = 0;
    for (const e of rec.sources) { if (e.data) { e.chunks = e.data.map(d => { const o = off; off += d.byteLength; bins.push(d); return o; }); delete e.data; } }
    const json = new TextEncoder().encode(JSON.stringify(rec));
    const head = new Uint8Array(12); head.set(new TextEncoder().encode('SILLON01')); new DataView(head.buffer).setUint32(8, json.length, true);
    return new Blob([head, json, ...bins], { type: 'application/octet-stream' });
  };
  PJ.download = function () { SL.download(PJ.fileBlob(), SL.slug(SL.P.nom) + '.sillon'); SL.toast('Fichier projet téléchargé (audio compris)'); };
  PJ.openFile = async function (file) {
    SL.busy('Ouverture du projet…');
    try {
      const ab = await file.arrayBuffer();
      if (new TextDecoder().decode(new Uint8Array(ab, 0, 8)) !== 'SILLON01') throw new Error('ce n\'est pas un fichier Sillon');
      const jl = new DataView(ab).getUint32(8, true);
      const rec = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 12, jl)));
      const base = 12 + jl;
      for (const e of rec.sources) if (e.chunks) e.data = e.chunks.map(o => new Int16Array(ab.slice(base + o, base + o + e.len * 2)));
      await restore(rec);
      SL.toast('Projet ouvert : ' + SL.P.nom, 'ok'); SL.go('studio');
    } catch (e) { SL.toast('Ouverture impossible : ' + e.message, 'warn', 4000); }
    finally { SL.busy(false); }
  };

  /* ---------- exports ---------- */
  function range() {
    const P = SL.P;
    if (exp.range === 'boucle' && P.loop.b > P.loop.a) return [P.loop.a, P.loop.b, 0];
    return [0, SL.projEnd(), exp.tail];
  }
  PJ.renderMix = async function (o) {
    const [from, to, tail] = range();
    if (to - from < 0.05) throw new Error('rien à exporter');
    return SL.E.render(Object.assign({ from, to, sr: exp.sr, tail }, o || {}));
  };
  const fmtNom = () => (exp.bits === 32 ? '32 bits flottant' : exp.bits + ' bits') + ', ' + (exp.sr / 1000).toLocaleString('fr-FR') + ' kHz';
  PJ.fmtNom = fmtNom;
  const dB = (v, u) => isFinite(v) ? (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toFixed(1).replace('.', ',') + ' ' + u : '−∞ ' + u;
  PJ.dB = dB;
  // mix → (normalisation LUFS + limiteur crête vraie) → dither → WAV, tout dans le worker
  PJ.exportWav = async function () {
    if (!SL.projEnd()) return SL.toast('La timeline est vide : ajoute un son avant d\'exporter', 'warn');
    SL.busy('Rendu du mix (hors ligne)…');
    try {
      const b = await PJ.renderMix();
      SL.busy(exp.norm != null ? 'Normalisation à ' + exp.norm + ' LUFS et encodage…' : 'Mesure et encodage…', 0);
      const r = await SL.W.run('master', { chs: SL.bufChans(b), sr: b.sampleRate, o: { target: exp.norm, ceil: exp.ceil, bits: exp.bits, dither: exp.dither } }, p => SL.busyProg(p));
      const nom = SL.slug(SL.P.nom) + (exp.norm != null ? '-' + Math.abs(exp.norm) + 'lufs' : '') + '.wav';
      SL.download(new Blob([r.wav], { type: 'audio/wav' }), nom);
      delete r.wav;
      PJ.last = Object.assign(r, { fmt: fmtNom(), dur: b.duration, date: Date.now() });
      const a = r.after;
      SL.toast('WAV exporté (' + fmtNom() + ') · ' + dB(a.I, 'LUFS') + ' · crête vraie ' + dB(a.tp, 'dBTP') + (r.limited > 0.05 ? ' · limiteur ' + dB(-r.limited, 'dB') : ''), 'ok', 6000);
      if (a.tp > -0.05 && exp.norm == null) setTimeout(() => SL.toast('Attention : le mix touche 0 dBFS (crête vraie ' + dB(a.tp, 'dBTP') + '). Active la normalisation ou le limiteur.', 'warn', 6000), 800);
      PJ.nWav = (PJ.nWav || 0) + 1; SL.emit('export', PJ.last); return PJ.last;
    } catch (e) { SL.toast('Export impossible : ' + msgErr(e), 'warn', 5000); }
    finally { SL.busy(false); }
  };
  async function encode(b) {
    const r = await SL.W.run('encode', { chs: SL.bufChans(b), sr: b.sampleRate, bits: exp.bits, dither: exp.dither });
    return r.wav;
  }
  PJ.exportStem = async function (tid) {
    const t = SL.track(tid); if (!t) return;
    if (!t.clips.length) return SL.toast('Cette piste est vide', 'warn');
    SL.busy('Rendu de la piste « ' + t.nom + ' »…');
    try { const b = await PJ.renderMix({ only: tid, stem: true }); SL.download(new Blob([await encode(b)], { type: 'audio/wav' }), SL.slug(SL.P.nom + '-' + t.nom) + '.wav'); SL.toast('Piste exportée (' + fmtNom() + ')', 'ok'); }
    catch (e) { SL.toast('Export impossible : ' + msgErr(e), 'warn', 5000); }
    finally { SL.busy(false); }
  };
  PJ.stemsZip = async function () {
    const P = SL.P, files = [];
    if (!P.tracks.some(t => t.clips.length)) return SL.toast('Aucune piste à exporter', 'warn');
    SL.busy('Rendu des stems…');
    try {
      const tracks = P.tracks.filter(t => t.clips.length);
      for (let i = 0; i < tracks.length; i++) {
        const t = tracks[i];
        SL.busy('Stem ' + (i + 1) + '/' + tracks.length + ' : ' + t.nom, i / tracks.length);
        const b = await PJ.renderMix({ only: t.id, stem: true });
        files.push({ name: String(i + 1).padStart(2, '0') + '-' + SL.slug(t.nom) + '.wav', data: new Uint8Array(await encode(b)) });
      }
      const zip = SL.zip(files);
      SL.download(zip, SL.slug(P.nom) + '-stems.zip');
      SL.toast(files.length + ' stems exportés en ZIP (' + fmtNom() + ', même point de départ, sans effets master)', 'ok', 5000);
      PJ.lastZip = { n: files.length, names: files.map(f => f.name), size: zip.size };
      return files.length;
    } catch (e) { SL.toast('Export des stems impossible : ' + msgErr(e), 'warn', 5000); }
    finally { SL.busy(false); }
  };
  /* ---------- rapport de sonie ---------- */
  const CIBLES = [['Spotify · YouTube · Tidal', -14], ['Deezer', -15], ['Apple Music', -16], ['Radio / TV (EBU R128)', -23]];
  PJ.analyse = async function () {
    if (!SL.projEnd()) return SL.toast('La timeline est vide', 'warn');
    SL.busy('Rendu du mix pour l\'analyse…');
    try {
      const b = await PJ.renderMix();
      SL.busy('Mesure de la sonie (EBU R128)…', 0.5);
      const m = await SL.W.run('measure', { chs: SL.bufChans(b), sr: b.sampleRate });
      PJ.lastMeasure = m;
      PJ.report(m, 'Analyse du mix (' + (exp.range === 'boucle' ? 'région de boucle' : 'morceau entier') + ')');
      return m;
    } catch (e) { SL.toast('Analyse impossible : ' + msgErr(e), 'warn', 5000); }
    finally { SL.busy(false); }
  };
  PJ.report = function (m, titre) {
    const ligne = (k, v, note) => h('tr', null, h('th', null, k), h('td', null, v), h('td', { class: 'petit' }, note || ''));
    const plat = CIBLES.map(([n, c]) => {
      let g = c - m.I;
      // les plateformes ne montent pas un titre au point de le faire saturer
      if (g > 0) g = Math.min(g, Math.max(0, -1 - m.tp));
      const t = !isFinite(m.I) ? '—' : Math.abs(g) < 0.5 ? 'presque inchangé' : g < 0 ? 'baissé de ' + Math.abs(g).toFixed(1).replace('.', ',') + ' dB' : 'monté de ' + g.toFixed(1).replace('.', ',') + ' dB';
      return h('tr', null, h('th', null, n), h('td', null, c + ' LUFS'), h('td', { class: 'petit' }, t));
    });
    const corps = h('div', { class: 'rapport' },
      h('table', { class: 'tab-mes' }, h('tbody', null,
        ligne('Sonie intégrée', dB(m.I, 'LUFS'), 'moyenne perçue sur tout le morceau'),
        ligne('Plage de sonie (LRA)', isFinite(m.lra) ? m.lra.toFixed(1).replace('.', ',') + ' LU' : '—', m.lra < 4 ? 'très compressé' : m.lra > 12 ? 'très dynamique' : 'dynamique normale'),
        ligne('Court terme max', dB(m.sMax, 'LUFS'), 'passage le plus fort (3 s)'),
        ligne('Momentanée max', dB(m.mMax, 'LUFS'), '400 ms'),
        ligne('Crête vraie', dB(m.tp, 'dBTP'), m.tp > -1 ? 'au-dessus de −1 dBTP : risque de saturation à l\'encodage MP3/AAC' : 'OK'),
        ligne('Crête échantillon', dB(m.sp, 'dBFS')),
        ligne('RMS', dB(m.rms, 'dBFS')),
        ligne('Durée', SL.fmtTime(m.dur, 1)))),
      h('h4', null, 'Sur les plateformes'),
      h('table', { class: 'tab-mes' }, h('tbody', null, plat)),
      h('p', { class: 'petit' }, 'Mesure ITU-R BS.1770-4 (porte absolue −70 LUFS, relative −10 LU), crête vraie sur-échantillonnée ×4. Pour viser une plateforme, choisis la normalisation dans les options d\'export.'));
    SL.modal({ titre: titre || 'Rapport de sonie', corps, boutons: [{ t: 'Options d\'export', fn: () => { setTimeout(() => PJ.exportDialog(), 60); } }, { t: 'Fermer', cls: 'plein' }] });
  };
  PJ.webm = async function () {
    const E = SL.E;
    if (!window.MediaRecorder) return SL.toast('Enregistrement WebM non disponible ici', 'warn');
    const [from, to] = range();
    if (to - from < 0.1) return SL.toast('La timeline est vide', 'warn');
    const dest = E.recDest || (E.recDest = E.ctx.createMediaStreamDestination());
    E.out.connect(dest);
    const mime = ['audio/webm;codecs=opus', 'audio/webm', 'audio/ogg'].find(m => MediaRecorder.isTypeSupported(m)) || '';
    const rec = new MediaRecorder(dest.stream, mime ? { mimeType: mime } : undefined), chunks = [];
    rec.ondataavailable = e => e.data.size && chunks.push(e.data);
    const done = new Promise(r => rec.onstop = r);
    rec.start(250);
    E.play(from);
    const dur = to - from;
    SL.busy('Enregistrement en temps réel… (Échap pour arrêter)', 0);
    const t0 = performance.now();
    let stop = false; const kd = e => { if (e.key === 'Escape') stop = true; }; document.addEventListener('keydown', kd);
    while (!stop && (performance.now() - t0) / 1000 < dur + 0.3) { SL.busyProg(((performance.now() - t0) / 1000) / dur); await SL.wait(100); }
    document.removeEventListener('keydown', kd);
    rec.stop(); E.pause(); await done; E.out.disconnect(dest);
    SL.busy(false);
    const blob = new Blob(chunks, { type: mime || 'audio/webm' });
    SL.download(blob, SL.slug(SL.P.nom) + (mime.includes('ogg') ? '.ogg' : '.webm'));
    SL.toast('Fichier compressé exporté', 'ok');
    return blob.size;
  };
  PJ.exportDialog = function () {
    const P = SL.P;
    const sel = (lab, opts, val, fn, aide) => h('label', { class: 'sel' }, h('span', null, lab), SL.select(opts, String(val), v => { fn(v); saveExp(); maj(); }), aide ? h('small', { class: 'aide-c' }, aide) : null);
    const dith = h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: !!exp.dither, onchange: e => { exp.dither = e.target.checked; saveExp(); } }), h('span', null, 'Dither (TPDF)'));
    const info = h('p', { class: 'petit' });
    const maj = () => {
      dith.hidden = exp.bits === 32;
      info.textContent = 'Durée : ' + SL.fmtTime(SL.projEnd(), 1) + ' · ' + P.tracks.length + ' piste(s) · ' + fmtNom() + '. ' +
        (exp.norm != null ? 'Le mix sera ajusté à ' + exp.norm + ' LUFS intégrés, avec un limiteur à crête vraie (plafond ' + exp.ceil + ' dBTP). ' : 'Pas de normalisation : le niveau du mix est conservé. ') +
        'Rendu hors ligne : plus rapide que le temps réel et sans craquements. Les stems ne sont jamais normalisés (ils gardent leur équilibre).';
    };
    const o = h('div', { class: 'exp-opts' },
      sel('Portée', [['tout', 'Tout le morceau'], ['boucle', 'Région de boucle']], exp.range, v => { exp.range = v; }),
      sel('Fréquence', [['44100', '44,1 kHz (CD, streaming)'], ['48000', '48 kHz (vidéo)'], ['96000', '96 kHz']], exp.sr, v => { exp.sr = +v; }),
      sel('Format', [['16', 'WAV 16 bits'], ['24', 'WAV 24 bits (studio)'], ['32', 'WAV 32 bits flottant']], exp.bits, v => { exp.bits = +v; }),
      sel('Normalisation', [['', 'Aucune'], ['-14', '−14 LUFS (Spotify, YouTube)'], ['-16', '−16 LUFS (Apple Music, podcast)'], ['-23', '−23 LUFS (radio / TV, EBU R128)'], ['-9', '−9 LUFS (club, très fort)']], exp.norm == null ? '' : exp.norm, v => { exp.norm = v === '' ? null : +v; }),
      sel('Plafond crête vraie', [['-1', '−1 dBTP (recommandé)'], ['-2', '−2 dBTP (encodage MP3 prudent)'], ['-0.3', '−0,3 dBTP']], exp.ceil, v => { exp.ceil = +v; }),
      sel('Queue', [['0', 'Aucune'], ['1.5', '1,5 s (réverb)'], ['4', '4 s']], exp.tail, v => { exp.tail = +v; }),
      dith, info);
    maj();
    SL.modal({ titre: 'Exporter « ' + P.nom + ' »', large: true, corps: o, boutons: [
      { t: 'Analyser la sonie', fn: () => { setTimeout(() => PJ.analyse(), 50); } },
      { t: 'WebM (temps réel)', fn: () => { setTimeout(() => PJ.webm(), 50); } },
      { t: 'Stems (ZIP)', fn: () => { setTimeout(() => PJ.stemsZip(), 50); } },
      { t: 'Mix WAV', cls: 'plein', fn: () => { setTimeout(() => PJ.exportWav(), 50); } }] });
  };
  PJ.exp = exp;

  /* ---------- vue ---------- */
  let listEl, nomIn, bpmIn;
  PJ.init = function () {
    const root = SL.$('#v-projet');
    const fileIn = h('input', { type: 'file', accept: '.sillon', hidden: true, onchange: e => { if (e.target.files[0]) PJ.openFile(e.target.files[0]); e.target.value = ''; } });
    nomIn = h('input', { type: 'text', class: 'champ', maxlength: 40, 'aria-label': 'Nom du projet' });
    nomIn.addEventListener('change', () => { SL.mut('nom', () => { SL.P.nom = nomIn.value.trim() || 'Mon remix'; }); SL.emit('projet-nom'); });
    bpmIn = h('input', { type: 'number', class: 'champ court', min: 40, max: 240, step: 0.1, 'aria-label': 'Tempo' });
    bpmIn.addEventListener('change', () => SL.setBpm(+bpmIn.value));
    listEl = h('div', { class: 'proj-list' });
    const autoEl = h('div', { class: 'auto-box' }, h('span', { id: 'autoTxt' }, 'Sauvegarde automatique active.'), h('span', { class: 'sp' }),
      h('button', { class: 'btn', onclick: () => reprendre('session') }, '↺ Récupérer la dernière session'),
      h('button', { class: 'btn', id: 'btnPrec', hidden: true, onclick: () => reprendre('precedente') }, '↺ Session d\'avant'));
    const reprendre = async qui => {
      const info = await PJ.autoInfo(qui);
      if (!info) return SL.toast('Aucune session enregistrée pour l\'instant', 'warn');
      if (SL.dirty && SL.P.tracks.length && !await SL.confirm('Récupérer « ' + info.nom + ' » ?', 'Le projet ouvert sera remplacé par la session enregistrée le ' + new Date(info.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) + ' (' + info.n + ' pistes).', 'Récupérer')) return;
      if (await PJ.restoreAuto(qui)) SL.go('studio');
    };
    SL.on('autosave', () => { const t = SL.$('#autoTxt'); if (t) t.textContent = 'Sauvegardé automatiquement à ' + new Date(AUTO.last).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit', second: '2-digit' }) + '.'; });
    root.append(
      h('div', { class: 'vue-h' }, h('h2', null, 'Projet'), h('p', null, 'Sauvegarde ton travail dans le navigateur (les sons importés aussi), télécharge-le en fichier, ou exporte ton remix.')),
      h('div', { class: 'grille-2' },
        h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Réglages')),
          h('label', { class: 'sel grand' }, h('span', null, 'Nom'), nomIn),
          h('div', { class: 'rangee' }, h('label', { class: 'sel' }, h('span', null, 'Tempo'), bpmIn), h('label', { class: 'sel' }, h('span', null, 'Mesure'), SL.select([['3', '3/4'], ['4', '4/4'], ['6', '6/8']], SL.P.num, v => SL.mut('num', () => { SL.P.num = +v; }), { id: 'numSel' }))),
          h('div', { class: 'rangee' },
            h('button', { class: 'btn', onclick: async () => { if (SL.dirty && SL.P.tracks.length && !await SL.confirm('Nouveau projet', 'Le projet actuel n\'est peut-être pas sauvegardé. Continuer ?', 'Nouveau projet')) return; SL.E.pause(); SL.setProject(SL.newProject()); SL.go('studio'); } }, '✦ Nouveau projet'),
            h('button', { class: 'btn', onclick: () => SL.loadDemo('A') }, '♫ Démo Néon Nocturne'),
            h('button', { class: 'btn', onclick: () => SL.loadDemo('B') }, '♫ Démo Brume Lo-fi')),
          h('div', { class: 'rangee' },
            h('button', { class: 'btn', onclick: () => SL.Pro.midiPanel() }, '🎹 Contrôleur MIDI'),
            h('button', { class: 'btn', onclick: () => SL.Pro.aide() }, '⌨ Raccourcis clavier'),
            h('button', { class: 'btn', onclick: () => SL.Pro.palette() }, '⌘ Palette (Ctrl+K)'))),
        h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Exporter')),
          h('div', { class: 'big-btns' },
            h('button', { class: 'big-b', onclick: () => PJ.exportWav() }, h('b', null, '🎧 Mix en WAV'), h('small', { id: 'expFmt' }, fmtNom())),
            h('button', { class: 'big-b', onclick: () => PJ.stemsZip() }, h('b', null, '📦 Stems (ZIP)'), h('small', null, 'un WAV par piste')),
            h('button', { class: 'big-b', onclick: () => PJ.webm() }, h('b', null, '⏺ WebM'), h('small', null, 'compressé, en temps réel')),
            h('button', { class: 'big-b', onclick: () => PJ.exportDialog() }, h('b', null, '⚙ Options'), h('small', null, 'format, LUFS, crête vraie')),
            h('button', { class: 'big-b', onclick: () => PJ.analyse() }, h('b', null, '📈 Analyser la sonie'), h('small', null, 'LUFS, LRA, crête vraie'))),
          autoEl)),
      h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Mes projets'), h('small', null, 'stockés dans ce navigateur'), h('span', { class: 'sp' }),
        h('button', { class: 'btn plein', onclick: () => PJ.save() }, '💾 Sauvegarder'),
        h('button', { class: 'btn', onclick: () => PJ.download() }, '⬇ Fichier .sillon'),
        h('button', { class: 'btn', onclick: () => fileIn.click() }, '⤒ Ouvrir un fichier'), fileIn),
        listEl),
      h('footer', { class: 'credit' }, 'Sillon · un projet de ', h('a', { href: '../../' }, 'vaelkor'), ' · aucune musique protégée incluse, tout le son des démos est synthétisé · tes fichiers ne quittent jamais ton appareil'));
  };
  PJ.show = function () { const ef = SL.$('#expFmt'); if (ef) ef.textContent = fmtNom(); PJ.autoInfo('precedente').then(i => { const b = SL.$('#btnPrec'); if (b) { b.hidden = !i; if (i) b.title = '« ' + i.nom + ' », ' + new Date(i.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }); } }); nomIn.value = SL.P.nom; bpmIn.value = SL.P.bpm; SL.$('#numSel').value = SL.P.num; PJ.renderList(); };
  PJ.renderList = async function () {
    if (!listEl) return;
    let L = [];
    try { L = await PJ.list(); } catch (e) { listEl.textContent = 'Stockage du navigateur indisponible.'; return; }
    listEl.textContent = '';
    if (!L.length) { listEl.append(h('p', { class: 'vide-petit' }, 'Aucun projet sauvegardé pour l\'instant.')); return; }
    for (const p of L) listEl.append(h('div', { class: 'proj-it' + (p.id === SL.P.id ? ' actuel' : '') },
      h('div', null, h('b', null, p.nom), h('small', null, new Date(p.date).toLocaleString('fr-FR', { dateStyle: 'short', timeStyle: 'short' }) + ' · ' + p.n + ' piste(s) · ' + (+p.bpm).toFixed(1) + ' BPM')),
      h('span', { class: 'sp' }),
      h('button', { class: 'btn', onclick: () => PJ.load(p.id) }, 'Ouvrir'),
      h('button', { class: 'mini', title: 'Supprimer', onclick: async () => { if (await SL.confirm('Supprimer ?', 'Supprimer « ' + p.nom + ' » de ce navigateur ?', 'Supprimer')) PJ.del(p.id); } }, '✕')));
  };
})();
