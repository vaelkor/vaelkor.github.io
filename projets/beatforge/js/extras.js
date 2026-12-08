/* BeatForge — extras : sons perso (micro / fichier), mode concert, tutoriel, aide */
(function () {
  'use strict';
  const BF = window.BF, A = BF.A, { $, $$, clamp } = A;

  /* =================== SONS PERSO =================== */
  const DBN = 'beatforge', STORE = 'sons', AUTO = 'auto', mem = {};
  let dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((res, rej) => {
      try {
        if (!window.indexedDB) return rej(new Error('pas d\'IndexedDB'));
        const r = indexedDB.open(DBN, 2);
        r.onupgradeneeded = () => {
          const d = r.result;
          if (!d.objectStoreNames.contains(STORE)) d.createObjectStore(STORE, { keyPath: 'id' });
          if (!d.objectStoreNames.contains(AUTO)) d.createObjectStore(AUTO, { keyPath: 'id' }); // sauvegardes automatiques
        };
        r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
      } catch (e) { rej(e); }
    });
    return dbP;
  }
  async function idbPut(rec) { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction(STORE, 'readwrite'); tx.objectStore(STORE).put(rec); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }); }
  async function idbGet(id) { if (mem[id]) return { data: mem[id] }; const d = await db(); return new Promise((res, rej) => { const r = d.transaction(STORE).objectStore(STORE).get(id); r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error); }); }
  // sauvegardes automatiques (historique) : { id: date, nom, etat }
  async function autoPut(rec) { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction(AUTO, 'readwrite'); tx.objectStore(AUTO).put(rec); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }); }
  async function autoList() { const d = await db(); return new Promise((res, rej) => { const r = d.transaction(AUTO).objectStore(AUTO).getAll(); r.onsuccess = () => res((r.result || []).sort((a, b) => b.id - a.id)); r.onerror = () => rej(r.error); }); }
  async function autoDel(id) { const d = await db(); return new Promise((res, rej) => { const tx = d.transaction(AUTO, 'readwrite'); tx.objectStore(AUTO).delete(id); tx.oncomplete = () => res(); tx.onerror = () => rej(tx.error); }); }
  A.idbAuto = { put: autoPut, list: autoList, del: autoDel };
  async function decode(ab) {
    const c = A.ctx || new (window.OfflineAudioContext || window.webkitOfflineAudioContext)(1, 1, 44100);
    return await c.decodeAudioData(ab.slice(0));
  }
  function register(id, buf) {
    let peak = 0;
    for (let c = 0; c < buf.numberOfChannels; c++) { const d = buf.getChannelData(c); for (let i = 0; i < d.length; i += 4) { const a = Math.abs(d[i]); if (a > peak) peak = a; } }
    BF.SAMPLES[id] = { buf, norm: peak > 0.001 ? Math.min(6, 0.95 / peak) : 1 };
  }
  function autoTrim(buf) {
    const d = buf.getChannelData(0); let peak = 0;
    for (let i = 0; i < d.length; i++) { const a = Math.abs(d[i]); if (a > peak) peak = a; }
    const th = peak * 0.06; let a = 0, b = d.length - 1;
    while (a < d.length && Math.abs(d[a]) < th) a++;
    while (b > a && Math.abs(d[b]) < th) b--;
    return { a: Math.max(0, a / d.length - 0.004), b: Math.min(1, b / d.length + 0.03) };
  }
  async function addSample(ab, nom) {
    const id = 's' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
    const buf = await decode(ab);
    register(id, buf);
    try { await idbPut({ id, nom, data: ab, date: Date.now() }); }
    catch (e) { mem[id] = ab; A.toast('Son gardé pour cette session seulement (stockage indisponible ici)'); }
    return { id, buf };
  }
  A.addSample = addSample; A.registerSample = register;
  A.loadSamples = async () => {
    let changed = false;
    for (const m of A.st.mix) if (m.smp && !BF.SAMPLES[m.smp.id]) {
      try { const rec = await idbGet(m.smp.id); if (rec && rec.data) { register(m.smp.id, await decode(rec.data)); changed = true; } } catch (e) { }
    }
    if (changed) A.renderDrum();
  };
  async function assign(i, ab, nom, sansEcoute) {
    const { id, buf } = await addSample(ab, nom);
    A.pushUndo();
    const tr = autoTrim(buf);
    A.st.mix[i].smp = { id, nom, a: tr.a, b: tr.b };
    A.renderDrum(); A.buildPads(); A.scheduleSave();
    if (!sansEcoute) A.preview(i, 0.9);
    return id;
  }
  A.assignSample = assign;

  let recState = null;
  async function recordMic(i, zone) {
    if (recState) { recState.stop(); return; }
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia || !window.MediaRecorder) { A.toast('Le micro n\'est pas disponible ici (essaie en https ou importe un fichier)'); return; }
    let stream;
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
    catch (e) { A.toast('Micro refusé ou indisponible 🎤'); return; }
    const mr = new MediaRecorder(stream), chunks = [];
    const btn = zone.querySelector('[data-s="mic"]');
    let left = 4;
    btn.classList.add('on'); btn.textContent = '■ Stop (' + left + ')';
    const iv = setInterval(() => { left--; btn.textContent = '■ Stop (' + left + ')'; if (left <= 0) recState && recState.stop(); }, 1000);
    recState = { stop: () => { clearInterval(iv); if (mr.state !== 'inactive') mr.stop(); } };
    mr.ondataavailable = e => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.onstop = async () => {
      stream.getTracks().forEach(t => t.stop()); recState = null;
      try {
        const ab = await new Blob(chunks, { type: mr.mimeType }).arrayBuffer();
        await assign(i, ab, 'Ma voix');
        A.toast('🎤 Ta voix est sur la piste ! Règle le début et la fin sur la forme d\'onde.');
      } catch (e) { A.toast('Impossible de lire l\'enregistrement 😢'); }
      renderSampleZone(zone, i);
    };
    mr.start();
    A.toast('🔴 Parle, chante, tape sur la table… (4 secondes max)');
  }
  function importFile(i, zone) {
    const inp = document.createElement('input'); inp.type = 'file'; inp.accept = 'audio/*';
    inp.onchange = async () => {
      const f = inp.files && inp.files[0]; if (!f) return;
      if (f.size > 8 * 1048576) { A.toast('Fichier trop gros (8 Mo max)'); return; }
      try { await assign(i, await f.arrayBuffer(), f.name.replace(/\.[^.]+$/, '').slice(0, 24) || 'Son'); A.toast('📁 Son importé !'); }
      catch (e) { A.toast('Ce fichier audio n\'est pas lisible 😢'); }
      renderSampleZone(zone, i);
    };
    inp.click();
  }
  function renderSampleZone(zone, i) {
    if (!zone) return;
    const m = A.st.mix[i], smp = m.smp, S = smp && BF.SAMPLES[smp.id];
    if (!smp) {
      zone.innerHTML = `<div class="perso-box"><p class="petit">🎤 <b>Ta voix comme instrument</b> : remplace ce son par un enregistrement du micro ou un fichier audio.</p>
        <div class="rangee"><button class="chip plein" data-s="mic">🎤 Enregistrer</button><button class="chip" data-s="file">📁 Importer un son</button></div></div>`;
    } else {
      zone.innerHTML = `<div class="perso-box"><p class="petit">🎤 Son perso : <b></b>${S ? '' : ' <i>(introuvable sur cet appareil : le son de base est utilisé)</i>'}</p>
        ${S ? '<canvas class="wave" width="600" height="110"></canvas><p class="petit">Glisse les poignées pour couper le début et la fin. La « Hauteur » au-dessus change la note.</p>' : ''}
        <div class="rangee"><button class="chip plein" data-s="play">▶ Écouter</button><button class="chip" data-s="mic">🎤 Ré-enregistrer</button><button class="chip" data-s="file">📁 Autre fichier</button><button class="chip danger" data-s="suppr">Retirer</button></div></div>`;
      zone.querySelector('b').textContent = smp.nom;
      if (S) waveEditor(zone.querySelector('canvas'), i);
    }
    zone.onclick = e => {
      const s = e.target.dataset && e.target.dataset.s; if (!s) return;
      if (s === 'mic') recordMic(i, zone);
      if (s === 'file') importFile(i, zone);
      if (s === 'play') A.preview(i, 0.9);
      if (s === 'suppr') { A.pushUndo(); m.smp = null; A.renderDrum(); A.buildPads(); A.scheduleSave(); renderSampleZone(zone, i); A.toast('Son de base remis'); }
    };
  }
  A.renderSampleZone = renderSampleZone;
  A.onSheetClose = () => { if (recState) recState.stop(); };
  function waveEditor(cv, i) {
    const m = A.st.mix[i], S = BF.SAMPLES[m.smp.id], d = S.buf.getChannelData(0);
    const W = cv.width, H = cv.height, g = cv.getContext('2d');
    const cols = []; const step = Math.max(1, Math.floor(d.length / W));
    for (let x = 0; x < W; x++) { let mn = 1, mx = -1; for (let k = x * step; k < (x + 1) * step && k < d.length; k++) { if (d[k] < mn) mn = d[k]; if (d[k] > mx) mx = d[k]; } cols.push([mn, mx]); }
    const draw = () => {
      g.clearRect(0, 0, W, H);
      const a = m.smp.a * W, b = m.smp.b * W;
      g.fillStyle = 'rgba(168,85,247,.14)'; g.fillRect(a, 0, b - a, H);
      cols.forEach(([mn, mx], x) => { g.fillStyle = x >= a && x <= b ? '#f472b6' : 'rgba(169,155,201,.35)'; const y1 = H / 2 - mx * S.norm * H * 0.45, y2 = H / 2 - mn * S.norm * H * 0.45; g.fillRect(x, y1, 1, Math.max(1, y2 - y1)); });
      for (const x of [a, b]) { g.fillStyle = '#fff'; g.fillRect(x - 1.5, 0, 3, H); g.beginPath(); g.arc(x, H / 2, 9, 0, Math.PI * 2); g.fill(); }
    };
    draw();
    let which = null, pushed = false;
    const pos = e => { const r = cv.getBoundingClientRect(); return clamp((e.clientX - r.left) / r.width, 0, 1); };
    cv.onpointerdown = e => { e.preventDefault(); try { cv.setPointerCapture(e.pointerId); } catch (er) { } const x = pos(e); which = Math.abs(x - m.smp.a) < Math.abs(x - m.smp.b) ? 'a' : 'b'; pushed = false; cv.onpointermove(e); };
    cv.onpointermove = e => {
      if (!which) return;
      if (!pushed) { A.pushUndo(); pushed = true; }
      const x = pos(e);
      if (which === 'a') m.smp.a = Math.min(x, m.smp.b - 0.01); else m.smp.b = Math.max(x, m.smp.a + 0.01);
      draw();
    };
    cv.onpointerup = cv.onpointercancel = () => { if (which) { which = null; A.scheduleSave(); A.preview(i, 0.9); } };
  }

  /* =================== MODE CONCERT =================== */
  const conc = $('#concert'), cc = $('#concertCanvas'), cg = cc.getContext('2d');
  let CW = 0, CH = 0, parts = [], rings = [], kick = 0, snap = 0, hue = 270, rot = 0, lastEv = null, fakeT = 0;
  const fake = A.params.has('concert');
  function csize() { const dpr = Math.min(2, window.devicePixelRatio || 1); CW = cc.width = Math.round(innerWidth * dpr); CH = cc.height = Math.round(innerHeight * dpr); }
  function openConcert() {
    conc.hidden = false; A.concertOn = true; csize();
    try { if (conc.requestFullscreen && !A.params.has('concert')) conc.requestFullscreen().catch(() => { }); } catch (e) { }
    updConcInfo();
  }
  function closeConcert() {
    conc.hidden = true; A.concertOn = false;
    try { if (document.fullscreenElement) document.exitFullscreen(); } catch (e) { }
  }
  A.openConcert = openConcert; A.closeConcert = closeConcert;
  $('#btnConcert').onclick = openConcert;
  $('#concFermer').onclick = closeConcert;
  $('#concPlay').onclick = () => A.toggle();
  cc.addEventListener('pointerdown', () => A.toggle());
  window.addEventListener('resize', () => { if (A.concertOn) csize(); });
  function updConcInfo() {
    const st = A.st;
    $('#concTitre').textContent = st.nom;
    $('#concSous').textContent = `${BF.KITS[st.kit].nom} · ${st.bpm} BPM · ${BF.NOTES[st.key]} ${BF.SCALES[st.scale].nom.toLowerCase()}`;
  }
  const TRK_HUE = [275, 330, 350, 190, 200, 28, 45, 85, 155, 295];
  function burst(n, sp, h, size) {
    const k = Math.min(CW, CH);
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = (0.4 + Math.random()) * sp * k / 400;
      parts.push({ x: CW / 2, y: CH / 2, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 1, h: h + Math.random() * 30 - 15, s: size * (0.5 + Math.random()) * k / 900 });
    }
    if (parts.length > 900) parts.splice(0, parts.length - 900);
  }
  A.onStep((ev, P) => {
    lastEv = ev;
    if (!A.concertOn) return;
    if (ev.s === 0) updConcInfo();
    hue = [270, 325, 190, 45, 85, 25, 215, 350][ev.p];
    if (P.d[0][ev.s]) { kick = 1; rings.push({ r: 0.18, a: 1, h: hue }); burst(26, 7, hue, 5); }
    if (P.d[1][ev.s] || P.d[2][ev.s]) { snap = 1; burst(40, 10, 330, 3.5); }
    for (const i of [3, 4, 7, 8]) if (P.d[i][ev.s]) burst(4, 4, TRK_HUE[i], 2);
    if (P.d[9][ev.s] || P.b[ev.s]) kick = Math.max(kick, 0.6);
  });
  A.onFrame(now => {
    if (!A.concertOn) return;
    const W = CW, H = CH, k = Math.min(W, H), cx = W / 2, cy = H / 2;
    let data = A.getAudioData();
    if (!data && fake) { // capture d'écran sans audio : données simulées
      fakeT += 0.016; const f = new Uint8Array(1024), w = new Uint8Array(2048);
      for (let i = 0; i < 1024; i++) f[i] = Math.max(0, 235 * Math.exp(-i / 160) * (0.7 + 0.3 * Math.sin(i * 0.21 + fakeT * 4)) + 25 * Math.sin(i * 0.05));
      for (let i = 0; i < 2048; i++) w[i] = 128 + 70 * Math.sin(i / 2048 * Math.PI * 10 + fakeT * 3) * Math.sin(i / 2048 * Math.PI);
      data = { freq: f, wave: w, sr: 44100 };
      if (Math.floor(fakeT * 4) !== Math.floor((fakeT - 0.016) * 4)) { kick = 1; rings.push({ r: 0.18, a: 1, h: hue }); burst(30, 7, hue, 5); burst(20, 10, 330, 3.5); }
    }
    let bass = 0, all = 0;
    if (data) { for (let i = 1; i < 12; i++) bass += data.freq[i]; bass /= 11 * 255; for (let i = 0; i < 400; i++) all += data.freq[i]; all /= 400 * 255; }
    // fond avec traînée
    cg.globalCompositeOperation = 'source-over';
    cg.fillStyle = `rgba(6,3,12,${0.28 - kick * 0.1})`; cg.fillRect(0, 0, W, H);
    const bgG = cg.createRadialGradient(cx, cy, 0, cx, cy, k * 0.9);
    bgG.addColorStop(0, `hsla(${hue},80%,${18 + kick * 14}%,${0.25 + bass * 0.3})`); bgG.addColorStop(1, 'rgba(0,0,0,0)');
    cg.fillStyle = bgG; cg.fillRect(0, 0, W, H);
    if (snap > 0.05) { cg.fillStyle = `hsla(330,90%,70%,${snap * 0.08})`; cg.fillRect(0, 0, W, H); }
    cg.globalCompositeOperation = 'lighter';
    rot += 0.002 + all * 0.02;
    const R = k * (0.16 + bass * 0.06 + kick * 0.035);
    // anneaux de choc
    rings = rings.filter(r => r.a > 0.02);
    for (const r of rings) { cg.strokeStyle = `hsla(${r.h},90%,65%,${r.a * 0.6})`; cg.lineWidth = k * 0.006 * r.a; cg.beginPath(); cg.arc(cx, cy, r.r * k, 0, Math.PI * 2); cg.stroke(); r.r += 0.012; r.a *= 0.93; }
    // barres radiales du spectre (symétriques)
    if (data) {
      const N = 96;
      for (let i = 0; i < N; i++) {
        const bin = Math.floor(2 + Math.pow(i / N, 1.7) * 380), v = Math.pow(data.freq[bin] / 255, 1.4);
        const len = k * (0.02 + v * 0.3);
        for (const sgn of [1, -1]) {
          const a = rot + sgn * (i / N) * Math.PI - Math.PI / 2;
          const x1 = cx + Math.cos(a) * R, y1 = cy + Math.sin(a) * R, x2 = cx + Math.cos(a) * (R + len), y2 = cy + Math.sin(a) * (R + len);
          cg.strokeStyle = `hsla(${hue + i * 1.2},90%,${55 + v * 20}%,${0.35 + v * 0.65})`; cg.lineWidth = k * 0.008;
          cg.beginPath(); cg.moveTo(x1, y1); cg.lineTo(x2, y2); cg.stroke();
        }
      }
      // forme d'onde en cercle
      cg.strokeStyle = 'rgba(255,240,255,.75)'; cg.lineWidth = k * 0.003; cg.beginPath();
      const M = 220;
      for (let i = 0; i <= M; i++) {
        const w = (data.wave[Math.floor(i / M * (data.wave.length - 1))] - 128) / 128, a = i / M * Math.PI * 2 - rot * 2;
        const rr = R * 0.82 + w * k * 0.07, x = cx + Math.cos(a) * rr, y = cy + Math.sin(a) * rr;
        i ? cg.lineTo(x, y) : cg.moveTo(x, y);
      }
      cg.stroke();
    }
    // noyau
    const coreG = cg.createRadialGradient(cx, cy, 0, cx, cy, R * 0.75);
    coreG.addColorStop(0, `hsla(${hue + 40},100%,${70 + kick * 20}%,${0.5 + kick * 0.4})`); coreG.addColorStop(1, 'rgba(0,0,0,0)');
    cg.fillStyle = coreG; cg.beginPath(); cg.arc(cx, cy, R * 0.75, 0, Math.PI * 2); cg.fill();
    // particules
    for (const p of parts) {
      p.x += p.vx; p.y += p.vy; p.vx *= 0.985; p.vy *= 0.985; p.life -= 0.012;
      if (p.life <= 0) continue;
      cg.fillStyle = `hsla(${p.h},95%,65%,${p.life})`; cg.beginPath(); cg.arc(p.x, p.y, p.s * (0.5 + p.life), 0, Math.PI * 2); cg.fill();
    }
    parts = parts.filter(p => p.life > 0);
    // barre des pas
    cg.globalCompositeOperation = 'source-over';
    const st = A.st, n = st.steps, bw = Math.min(W * 0.6, k * 1.1) / n, x0 = cx - bw * n / 2, y0 = H - k * 0.07;
    for (let s = 0; s < n; s++) {
      const on = lastEv && A.pl.on && lastEv.s === s;
      cg.fillStyle = on ? `hsl(${hue},90%,70%)` : (s % 4 === 0 ? 'rgba(255,255,255,.28)' : 'rgba(255,255,255,.12)');
      cg.fillRect(x0 + s * bw + bw * 0.15, y0, bw * 0.7, on ? k * 0.014 : k * 0.008);
    }
    if (lastEv && A.pl.on) { $('#concPat').textContent = A.LETTRES[lastEv.p]; $('#concPat').style.color = A.PAT_COL[lastEv.p]; }
    kick *= 0.9; snap *= 0.85;
  });

  /* =================== TUTORIEL & AIDE =================== */
  const TUTO = [
    { sel: '#gridD', txt: '🥁 <b>Touche les cases</b> pour poser des sons. Chaque ligne est un instrument, chaque colonne un moment du rythme.' },
    { sel: '#play', txt: '▶️ <b>Lance la lecture</b> ici (ou barre <kbd>Espace</kbd>). Tu peux modifier le beat pendant qu\'il tourne.' },
    { sel: '#inspire', txt: '🎲 En panne d\'idée ? <b>Inspire-moi</b> crée un beat complet dans le style choisi (Trap, Drill, Phonk…).' },
    { sel: '#tabs', txt: '🎹 Explore les onglets : <b>Mélodie</b> (impossible de jouer faux), <b>Pads</b> pour jouer en live, <b>Projet</b> pour sauver et exporter.' },
    { sel: '#btnConcert', txt: '✨ Le <b>mode concert</b> affiche un visualiseur plein écran qui danse sur ta musique. Le bouton <b>?</b> à côté ouvre l\'aide.' }
  ];
  const tuto = $('#tuto');
  let tk = -1;
  function showTuto(k) {
    tk = k;
    if (k < 0 || k >= TUTO.length) { tuto.hidden = true; tk = -1; A.lsSet('beatforge.tuto', 1); return; }
    const step = TUTO[k];
    if (k === 0 || k === 3) A.setVue('batterie');
    const el = $(step.sel);
    tuto.hidden = false;
    const r = el.getBoundingClientRect(), pad = 8, spot = $('#tutoSpot'), bub = $('#tutoBulle');
    spot.style.left = (r.left - pad) + 'px'; spot.style.top = (r.top - pad) + 'px'; spot.style.width = (r.width + pad * 2) + 'px'; spot.style.height = (r.height + pad * 2) + 'px';
    $('#tutoTxt').innerHTML = step.txt;
    $('#tutoNum').textContent = (k + 1) + ' / ' + TUTO.length;
    $('#tutoSuiv').textContent = k === TUTO.length - 1 ? 'C\'est parti !' : 'Suivant';
    const bw = Math.min(340, innerWidth - 24);
    bub.style.width = bw + 'px';
    bub.style.left = clamp(r.left + r.width / 2 - bw / 2, 12, innerWidth - bw - 12) + 'px';
    const below = r.bottom + 14 + 170 < innerHeight || r.top < 200;
    bub.style.top = below ? Math.min(r.bottom + 14, innerHeight - 190) + 'px' : 'auto';
    bub.style.bottom = below ? 'auto' : (innerHeight - r.top + 14) + 'px';
    bub.classList.remove('pop'); void bub.offsetWidth; bub.classList.add('pop');
  }
  A.showTuto = showTuto;
  $('#tutoSuiv').onclick = () => showTuto(tk + 1);
  $('#tutoPasser').onclick = () => showTuto(-1);
  A.maybeTuto = () => { if (!A.lsGet('beatforge.tuto', 0)) showTuto(0); };
  A.onEscape = () => {
    if (A.concertOn) { closeConcert(); return true; }
    if (tk >= 0) { showTuto(-1); return true; }
    return false;
  };
  window.addEventListener('resize', () => { if (tk >= 0) showTuto(tk); });

  function openAide() {
    const c = A.openSheet('Aide de BeatForge', '#a855f7', `
      <div class="aide-grille">
        <section><h4>🥁 Batterie</h4><ul>
          <li><b>Toucher</b> une case : poser / enlever un son. <b>Appui long</b> : accent.</li>
          <li><b>Glisser</b> le doigt : peindre plusieurs cases.</li>
          <li>Modes : <b>Force</b> (nuances), <b>Roll</b> (×2 ×3 ×4, les rafales de hi-hats), <b>Proba</b> (la case joue parfois), <b>808</b> (note et glisse de la 808).</li>
          <li>Touche le <b>nom d'une piste</b> : volume, hauteur, panoramique, réverb, écho… et <b>ta voix comme son</b> 🎤.</li></ul></section>
        <section><h4>🎹 Mélodie</h4><ul>
          <li>Les notes sont toujours dans la gamme choisie : <b>impossible de jouer faux</b>.</li>
          <li><b>Glisse</b> pour tenir une note. Outil <b>Accord</b> = 3 notes d'un coup.</li>
          <li><b>Progressions</b> : des suites d'accords célèbres en un clic. <b>Arpège</b> : les accords joués note par note.</li>
          <li>Joue au clavier (<kbd>W</kbd> <kbd>X</kbd> <kbd>C</kbd>… <kbd>Q</kbd> <kbd>S</kbd> <kbd>D</kbd>…) ou sur les touches à l'écran. Avec <b>● Rec</b>, c'est enregistré.</li></ul></section>
        <section><h4>🔲 Pads & live</h4><ul>
          <li>Clavier AZERTY : <kbd>A</kbd><kbd>Z</kbd><kbd>E</kbd><kbd>R</kbd> · <kbd>Q</kbd><kbd>S</kbd><kbd>D</kbd><kbd>F</kbd> · <kbd>W</kbd><kbd>X</kbd><kbd>C</kbd><kbd>V</kbd>.</li>
          <li><b>● Rec</b> + lecture : tes frappes s'ajoutent au motif (décompte de 4 temps si activé).</li>
          <li><b>Filtre DJ</b> : glisse sur le carré. Avec <b>● Auto</b>, tes gestes sont enregistrés dans le motif.</li></ul></section>
        <section><h4>🔗 Chanson & export</h4><ul>
          <li>8 motifs <b>A à H</b>. Touches <kbd>1</kbd>…<kbd>8</kbd> pour changer.</li>
          <li>Onglet Projet : la <b>frise</b> se réordonne en glissant ; touche un bloc pour régler ses répétitions.</li>
          <li>Exporte en <b>WAV</b>, en <b>stems</b> (une piste par fichier, en ZIP), ou enregistre ta <b>perf live</b>.</li>
          <li><b>Copier le lien</b> : tes potes ouvrent exactement ton beat.</li></ul></section>
        <section><h4>🎚️ Mixeur & pro</h4><ul>
          <li>Onglet <b>Mixeur</b> : volume, panoramique, muet/solo, envois réverb/écho, <b>swing par piste</b> et vumètre pour chaque piste.</li>
          <li>Vumètre master : crête, RMS et <b>loudness LUFS</b> (instantané, court terme, intégré). Touche-le pour remettre à zéro.</li>
          <li><b>Vélocité</b> : la bande sous la grille règle la force de chaque pas (glisse de haut en bas).</li>
          <li><b>MIDI</b> : branche un clavier ou des pads (onglet Projet), exporte ton beat en fichier .mid.</li>
          <li><b>Glisse un fichier audio</b> sur une ligne de la batterie pour remplacer son son.</li></ul></section>
        <section><h4>⌨️ Raccourcis</h4><ul>
          <li><kbd>Espace</kbd> lecture/stop · <kbd>Ctrl</kbd>+<kbd>Z</kbd> / <kbd>Y</kbd> annuler / rétablir · <kbd>Ctrl</kbd>+<kbd>S</kbd> sauvegarder.</li>
          <li><kbd>Ctrl</kbd>+<kbd>C</kbd> / <kbd>V</kbd> copier / coller le motif · <kbd>←</kbd><kbd>→</kbd><kbd>↑</kbd><kbd>↓</kbd> se déplacer dans la grille, <kbd>Entrée</kbd> poser.</li>
          <li><kbd>?</kbd> affiche <b>tous les raccourcis</b>.</li></ul></section>
      </div>
      <div class="rangee"><button class="chip plein" data-a="tuto">Revoir le tutoriel</button><button class="chip" data-a="raccourcis">⌨️ Tous les raccourcis</button><button class="chip" data-a="concert">✨ Mode concert</button></div>`, true);
    c.onclick = e => {
      const a = e.target.dataset && e.target.dataset.a;
      if (a === 'tuto') { A.closeSheet(); A.lsSet('beatforge.tuto', 0); setTimeout(() => showTuto(0), 200); }
      if (a === 'concert') { A.closeSheet(); openConcert(); }
      if (a === 'raccourcis' && A.openShortcuts) A.openShortcuts();
    };
  }
  A.openAide = openAide;
  $('#btnAide').onclick = openAide;

  A.afterInit = () => {
    if (A.params.has('concert')) openConcert();
    if (A.params.has('tuto')) showTuto(+A.params.get('tuto') || 0);
    if (A.params.has('aide')) openAide();
  };
})();
