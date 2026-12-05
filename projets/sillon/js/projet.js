/* Sillon — projet : sauvegarde IndexedDB (audio compris), fichier .sillon, export WAV / stems ZIP / WebM */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h;
  const PJ = SL.Projet = {};
  const exp = { range: 'tout', sr: 44100, bits: 16, tail: 1.5 };

  /* ---------- IndexedDB ---------- */
  let dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((res, rej) => {
      const r = indexedDB.open('sillon', 1);
      r.onupgradeneeded = () => { const d = r.result; if (!d.objectStoreNames.contains('projets')) d.createObjectStore('projets', { keyPath: 'id' }); };
      r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
    });
    return dbP;
  }
  const tx = (mode, fn) => db().then(d => new Promise((res, rej) => { const t = d.transaction('projets', mode), st = t.objectStore('projets'); const r = fn(st); t.oncomplete = () => res(r && r.result); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error); }));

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
    for (const w of Object.keys(demos)) gen[w] = await SL.W.run('demo', { which: w, sr: SL.E.ctx.sampleRate });
    for (const e of rec.sources) {
      let buf;
      if (e.meta && e.meta.demo) { const d = gen[e.meta.demo.which], st = e.meta.demo.stem; const chs = st === 'mix' ? d.mix.map(c => c.slice()) : d.stems[st].chs.map(c => c.slice()); buf = SL.mkBuf(chs, SL.E.ctx.sampleRate); }
      else buf = SL.mkBuf(e.data.map(toF32), e.sr);
      SL.src.set(e.id, { id: e.id, nom: e.nom, buf, meta: e.meta || {}, peaks: null });
    }
    SL.emit('sources');
    SL.E.cursor = 0;
    SL.setProject(P);
    SL.dirty = false;
  }
  PJ.save = async function (silent) {
    if (!SL.P.tracks.length && !SL.src.size) return SL.toast('Projet vide');
    SL.busy('Sauvegarde…');
    try { await tx('readwrite', st => st.put(PJ.serialize())); SL.dirty = false; PJ.nSave = (PJ.nSave || 0) + 1; if (!silent) SL.toast('Projet « ' + SL.P.nom + ' » sauvegardé dans le navigateur', 'ok'); PJ.renderList(); return true; }
    catch (e) { SL.toast('Sauvegarde impossible : ' + (e && e.message || e), 'warn', 4000); return false; }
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
  PJ.exportWav = async function () {
    if (!SL.projEnd()) return SL.toast('La timeline est vide', 'warn');
    SL.busy('Rendu du mix (hors ligne)…');
    try {
      const b = await PJ.renderMix();
      SL.download(SL.wavBlob(b, exp.bits), SL.slug(SL.P.nom) + '.wav');
      SL.toast('WAV exporté : ' + SL.fmtTime(b.duration, 1) + ', ' + b.sampleRate + ' Hz, ' + exp.bits + ' bits', 'ok', 3500);
      PJ.last = b; PJ.nWav = (PJ.nWav || 0) + 1; return b;
    } catch (e) { SL.toast('Export impossible : ' + e.message, 'warn'); }
    finally { SL.busy(false); }
  };
  PJ.exportStem = async function (tid) {
    const t = SL.track(tid); if (!t) return;
    SL.busy('Rendu de la piste « ' + t.nom + ' »…');
    try { const b = await PJ.renderMix({ only: tid, stem: true }); SL.download(SL.wavBlob(b, exp.bits), SL.slug(SL.P.nom + '-' + t.nom) + '.wav'); }
    finally { SL.busy(false); }
  };
  PJ.stemsZip = async function () {
    const P = SL.P, files = [];
    if (!P.tracks.some(t => t.clips.length)) return SL.toast('Aucune piste à exporter', 'warn');
    SL.busy('Rendu des stems…', 0);
    try {
      const tracks = P.tracks.filter(t => t.clips.length);
      for (let i = 0; i < tracks.length; i++) {
        const t = tracks[i];
        SL.busy('Stem ' + (i + 1) + '/' + tracks.length + ' : ' + t.nom, i / tracks.length);
        const b = await PJ.renderMix({ only: t.id, stem: true });
        files.push({ name: String(i + 1).padStart(2, '0') + '-' + SL.slug(t.nom) + '.wav', data: new Uint8Array(SL.encodeWav(SL.bufChans(b), b.sampleRate, exp.bits)) });
        SL.busy(false);
      }
      const zip = SL.zip(files);
      SL.download(zip, SL.slug(P.nom) + '-stems.zip');
      SL.toast(files.length + ' stems exportés (ZIP)', 'ok');
      PJ.lastZip = { n: files.length, names: files.map(f => f.name), size: zip.size };
      return files.length;
    } finally { SL.busy(false); }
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
    const o = h('div', { class: 'exp-opts' },
      h('label', { class: 'sel' }, h('span', null, 'Portée'), SL.select([['tout', 'Tout le morceau'], ['boucle', 'Région de boucle']], exp.range, v => { exp.range = v; })),
      h('label', { class: 'sel' }, h('span', null, 'Fréquence'), SL.select([['44100', '44,1 kHz'], ['48000', '48 kHz']], exp.sr, v => { exp.sr = +v; })),
      h('label', { class: 'sel' }, h('span', null, 'Format'), SL.select([['16', 'WAV 16 bits'], ['32', 'WAV 32 bits flottant']], exp.bits, v => { exp.bits = +v; })),
      h('label', { class: 'sel' }, h('span', null, 'Queue'), SL.select([['0', 'Aucune'], ['1.5', '1,5 s (réverb)'], ['4', '4 s']], exp.tail, v => { exp.tail = +v; })),
      h('p', { class: 'petit' }, 'Durée : ' + SL.fmtTime(SL.projEnd(), 1) + ' · ' + P.tracks.length + ' piste(s). Le rendu se fait hors ligne : plus rapide que le temps réel et sans craquements.'));
    SL.modal({ titre: 'Exporter « ' + P.nom + ' »', corps: o, boutons: [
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
    root.append(
      h('div', { class: 'vue-h' }, h('h2', null, 'Projet'), h('p', null, 'Sauvegarde ton travail dans le navigateur (les sons importés aussi), télécharge-le en fichier, ou exporte ton remix.')),
      h('div', { class: 'grille-2' },
        h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Réglages')),
          h('label', { class: 'sel grand' }, h('span', null, 'Nom'), nomIn),
          h('div', { class: 'rangee' }, h('label', { class: 'sel' }, h('span', null, 'Tempo'), bpmIn), h('label', { class: 'sel' }, h('span', null, 'Mesure'), SL.select([['3', '3/4'], ['4', '4/4'], ['6', '6/8']], SL.P.num, v => SL.mut('num', () => { SL.P.num = +v; }), { id: 'numSel' }))),
          h('div', { class: 'rangee' },
            h('button', { class: 'btn', onclick: async () => { if (SL.dirty && SL.P.tracks.length && !await SL.confirm('Nouveau projet', 'Le projet actuel n\'est peut-être pas sauvegardé. Continuer ?', 'Nouveau projet')) return; SL.E.pause(); SL.setProject(SL.newProject()); SL.go('studio'); } }, '✦ Nouveau projet'),
            h('button', { class: 'btn', onclick: () => SL.loadDemo('A') }, '♫ Démo Néon Nocturne'),
            h('button', { class: 'btn', onclick: () => SL.loadDemo('B') }, '♫ Démo Brume Lo-fi'))),
        h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Exporter')),
          h('div', { class: 'big-btns' },
            h('button', { class: 'big-b', onclick: () => PJ.exportWav() }, h('b', null, '🎧 Mix en WAV'), h('small', null, '16 bits, rendu hors ligne')),
            h('button', { class: 'big-b', onclick: () => PJ.stemsZip() }, h('b', null, '📦 Stems (ZIP)'), h('small', null, 'un WAV par piste')),
            h('button', { class: 'big-b', onclick: () => PJ.webm() }, h('b', null, '⏺ WebM'), h('small', null, 'compressé, en temps réel')),
            h('button', { class: 'big-b', onclick: () => PJ.exportDialog() }, h('b', null, '⚙ Options'), h('small', null, 'portée, fréquence, format'))))),
      h('div', { class: 'panel' }, h('div', { class: 'panel-h' }, h('h3', null, 'Mes projets'), h('small', null, 'stockés dans ce navigateur'), h('span', { class: 'sp' }),
        h('button', { class: 'btn plein', onclick: () => PJ.save() }, '💾 Sauvegarder'),
        h('button', { class: 'btn', onclick: () => PJ.download() }, '⬇ Fichier .sillon'),
        h('button', { class: 'btn', onclick: () => fileIn.click() }, '⤒ Ouvrir un fichier'), fileIn),
        listEl),
      h('footer', { class: 'credit' }, 'Sillon · un projet de ', h('a', { href: '../../' }, 'vaelkor'), ' · aucune musique protégée incluse, tout le son des démos est synthétisé · tes fichiers ne quittent jamais ton appareil'));
  };
  PJ.show = function () { nomIn.value = SL.P.nom; bpmIn.value = SL.P.bpm; SL.$('#numSel').value = SL.P.num; PJ.renderList(); };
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
