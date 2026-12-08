/* Sillon — branchement sur le Pont (../commun/pont.js) : bouton « ⇄ Pont », réception de sons et de notes,
   commandes de Studio (etat, jouer, stop, rendre-et-envoyer, assembler, exporter), tempo partagé.
   Si pont.js est absent, ce fichier ne fait rien et Sillon marche comme avant. */
(function () {
  'use strict';
  const SL = window.SL, Pont = window.Pont;
  if (!Pont) return;
  const E = SL.E, h = SL.h;
  const APP = 'sillon';
  const CIBLE_LUFS = -14, PLAFOND = -1;
  const SX = SL.Pont = {};

  const prog = (texte, part) => { try { Pont.progres(APP, texte, part); } catch (e) { } };
  const vide = () => !SL.P.tracks.some(t => t.clips.length);
  const arrondi = (v, n) => isFinite(v) ? Math.round(v * Math.pow(10, n)) / Math.pow(10, n) : v;
  const bpmOk = v => SL.clamp(Math.round((+v || 120) * 1000) / 1000, 40, 240);
  function poserBpm(v) { SL.P.bpm = bpmOk(v); SL.changed(); SL.emit('bpm'); }

  /* ================================================================ rendus */
  // fréquence d'échantillonnage du rendu : celle des sons du projet si elle est commune, sinon 44,1 kHz
  function srProjet() {
    const set = new Set();
    for (const t of SL.P.tracks) for (const c of t.clips) { const s = SL.src.get(c.src); if (s) set.add(s.buf.sampleRate); }
    return set.size === 1 && [44100, 48000].includes([...set][0]) ? [...set][0] : 44100;
  }
  // coupe le silence de la fin (la queue de réverb reste), garde 0,1 s
  function couperFin(chs, sr) {
    let fin = 0;
    for (const c of chs) for (let i = c.length - 1; i > fin; i--) if (Math.abs(c[i]) > 1e-4) { fin = i; break; }
    const n = Math.min(chs[0].length, fin + Math.round(sr * 0.1));
    return n < chs[0].length ? chs.map(c => c.slice(0, n)) : chs;
  }
  // mix master → −14 LUFS intégrés, crête vraie ≤ −1 dBTP (même chaîne que l'export WAV, dans le worker)
  async function rendreMaster(etape) {
    etape = etape || prog;
    await E.init();
    const fin = SL.projEnd();
    if (fin < 0.05) throw new Error('Le projet est vide : rien à rendre');
    const sr = srProjet();
    etape('Rendu du mix (hors ligne, sans son)…', 0.1);
    const b = await E.render({ from: 0, to: fin, sr, tail: 1.5 });
    etape('Mastering : ' + CIBLE_LUFS + ' LUFS, crête vraie ' + PLAFOND + ' dBTP…', 0.45);
    const r = await SL.W.run('masterChs', { chs: SL.bufChans(b).map(c => c.slice()), sr, o: { target: CIBLE_LUFS, ceil: PLAFOND } }, p => etape('Mastering…', 0.45 + 0.45 * p));
    const canaux = couperFin(r.chs, sr);
    return { donnees: { sampleRate: sr, canaux }, after: r.after, before: r.before, gainDb: r.gainDb, limited: r.limited };
  }
  SX.rendreMaster = rendreMaster;

  function clipChoisi() {
    for (const id of SL.Studio.sel) { const f = SL.findClip(id); if (f) return f; }
    return null;
  }
  // le clip sélectionné seul, avec les effets de sa piste
  async function rendreClip() {
    const f = clipChoisi();
    if (!f) throw new Error('Sélectionne d\'abord un clip dans le Studio');
    await E.init();
    const t = JSON.parse(JSON.stringify(f.track));
    t.clips = [Object.assign({}, f.clip, { start: 0 })]; t.mute = false; t.solo = false;
    t.auto = { show: false, param: 'vol', target: null, vol: [], cutoff: [], wet: [] };
    const P = { v: 1, id: 'rendu', nom: '', bpm: SL.P.bpm, num: SL.P.num, tracks: [t], master: { vol: 1, fx: [], limit: true, ceil: PLAFOND }, loop: { on: false, a: 0, b: 1 } };
    const s = SL.src.get(f.clip.src);
    const b = await E.render({ project: P, from: 0, to: f.clip.dur, tail: t.fx.length ? 1 : 0, sr: s ? s.buf.sampleRate : 44100 });
    return { donnees: Pont.depuisBuffer(b), bpm: SL.P.bpm, titre: (s ? s.nom : 'Clip') + ' (clip)' };
  }

  /* ================================================================ réception */
  async function recevoirAudio(c) {
    await E.init();
    const d = c.donnees;
    if (!d || !d.canaux || !d.canaux.length) throw new Error('ce colis ne contient pas de son');
    const etaitVide = vide();
    if (etaitVide && c.bpm) poserBpm(c.bpm);
    const buf = Pont.versBuffer(E.ctx, d);
    const meta = { origine: 'pont', de: c.de };
    if (c.bpm) Object.assign(meta, { bpm: c.bpm, offset: 0, bpmFixe: true });
    const id = SL.addSource(buf, (c.titre || 'Son reçu').slice(0, 40), meta);
    SL.go('studio');
    SL.Studio.placeSource(id, null, etaitVide ? 0 : E.pos());
    SL.Studio.fit();
    return id;
  }

  // notes → un clip audio synthétisé simple par piste (batterie GM comprise)
  function bruit() { let s = 0x2545F491; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 2147483648 - 1; }; }
  function synthBatterie(out, sr, t0, midi, amp, rnd) {
    const i0 = Math.round(t0 * sr), N = out.length;
    const ecrire = (dur, f) => { const n = Math.min(N - i0, Math.round(dur * sr)); for (let i = 0; i < n; i++) out[i0 + i] += f(i / sr, i) * amp; };
    if (midi === 35 || midi === 36) {
      let ph = 0;
      ecrire(0.35, t => { const fr = 48 + 110 * Math.exp(-t * 28); ph += 2 * Math.PI * fr / sr; return Math.sin(ph) * Math.exp(-t * 9) * 1.1 + (t < 0.004 ? rnd() * 0.5 : 0); });
    } else if (midi === 38 || midi === 40 || midi === 37 || midi === 39) {
      let lp = 0, ph = 0;
      ecrire(0.22, t => { const n = rnd(); lp += 0.6 * (n - lp); ph += 2 * Math.PI * 190 / sr; return ((n - lp) * 0.8 * Math.exp(-t * 16) + Math.sin(ph) * 0.5 * Math.exp(-t * 25)) * 0.9; });
    } else if ([41, 43, 45, 47, 48, 50].includes(midi)) {
      let ph = 0; const f0 = 80 + (midi - 41) * 18;
      ecrire(0.4, t => { ph += 2 * Math.PI * f0 * (1 + 0.6 * Math.exp(-t * 20)) / sr; return Math.sin(ph) * Math.exp(-t * 7) * 0.9; });
    } else {
      // cymbales : bruit passe-haut, plus ou moins long
      const dur = { 42: 0.06, 44: 0.08, 46: 0.35, 49: 1.4, 57: 1.4, 52: 1.1, 55: 0.9, 51: 0.7, 59: 0.7, 53: 0.6 }[midi] || 0.3;
      const fort = midi === 42 || midi === 44 ? 0.35 : midi === 51 || midi === 59 || midi === 53 ? 0.3 : 0.45;
      let prev = 0;
      ecrire(dur, t => { const n = rnd(), y = n - prev; prev = n; return y * fort * Math.exp(-t * 5 / dur); });
    }
  }
  function synthNote(out, sr, t0, dur, midi, amp, genre) {
    const f = 440 * Math.pow(2, (midi - 69) / 12), i0 = Math.round(t0 * sr);
    const rel = 0.08, n = Math.min(out.length - i0, Math.round((dur + rel) * sr));
    const coupure = genre === 'basse' ? Math.min(1200, f * 4) : genre === 'guitare' ? Math.min(5000, f * 10) : Math.min(7000, f * 8);
    const a = 1 - Math.exp(-2 * Math.PI * coupure / sr);
    let p1 = 0, p2 = 0.37, lp = 0, lp2 = 0;
    for (let i = 0; i < n; i++) {
      const t = i / sr;
      p1 += f / sr; if (p1 >= 1) p1 -= 1;
      p2 += f * 1.004 / sr; if (p2 >= 1) p2 -= 1;
      let x = (2 * p1 - 1) + (2 * p2 - 1) * 0.6;
      lp += a * (x - lp); lp2 += a * (lp - lp2);
      let y = lp2;
      if (genre === 'guitare') y = Math.tanh(y * 3) * 0.6;
      const env = Math.min(1, t / 0.005) * (t < dur ? 0.75 + 0.25 * Math.exp(-t * 8) : Math.max(0, (0.75 + 0.25 * Math.exp(-dur * 8)) * (1 - (t - dur) / rel)));
      out[i0 + i] += y * env * amp;
    }
  }
  function synthNotes(c, sr) {
    const d = c.donnees, bpm = c.bpm || SL.P.bpm, spb = 60 / bpm;
    const pistes = (d.pistes && d.pistes.length) ? d.pistes : [{ id: null, nom: c.titre || 'Notes' }];
    const groupes = new Map();
    for (const n of d.notes) {
      let p = pistes.find(p => p.id != null && p.id === n.piste);
      if (!p && Number.isInteger(n.piste) && pistes[n.piste]) p = pistes[n.piste];
      if (!p) p = pistes[0];
      if (!groupes.has(p)) groupes.set(p, []);
      groupes.get(p).push(n);
    }
    const res = [], rnd = bruit();
    for (const [p, notes] of groupes) {
      const fin = notes.reduce((m, n) => Math.max(m, n.t + n.d), 0) * spb + 1.6;
      const out = new Float32Array(Math.ceil(fin * sr));
      const inst = (p.instrument || '') + ' ' + (p.nom || '');
      const batt = !!p.batterie || /batt|drum/i.test(inst);
      const genre = /bass|basse/i.test(inst) ? 'basse' : /guit|disto|riff/i.test(inst) ? 'guitare' : 'synthe';
      for (const n of notes) {
        const amp = ((n.vel || 100) / 127) * (batt ? 0.5 : 0.18);
        if (batt) synthBatterie(out, sr, n.t * spb, Math.round(n.midi), amp, rnd);
        else synthNote(out, sr, n.t * spb, n.d * spb, n.midi, amp, genre);
      }
      let pk = 0; for (let i = 0; i < out.length; i++) pk = Math.max(pk, Math.abs(out[i]));
      if (pk > 0.9) { const k = 0.9 / pk; for (let i = 0; i < out.length; i++) out[i] *= k; }
      res.push({ nom: p.nom || (batt ? 'Batterie' : 'Notes'), chs: [out, out.slice()], batt });
    }
    return res;
  }
  async function recevoirNotes(c) {
    await E.init();
    const d = c.donnees;
    if (!d || !d.notes || !d.notes.length) throw new Error('aucune note dedans. Sillon reçoit surtout des sons : envoie plutôt le rendu audio');
    const sr = E.ctx.sampleRate;
    const etaitVide = vide();
    if (etaitVide && c.bpm) poserBpm(c.bpm);
    SL.busy('Synthèse des notes reçues…');
    try {
      await SL.wait(20);
      const pistes = synthNotes(c, sr);
      const at = etaitVide ? 0 : E.pos();
      SL.go('studio');
      for (const p of pistes) {
        const id = SL.addSource(SL.mkBuf(p.chs, sr), ((c.titre ? c.titre + ' · ' : '') + p.nom).slice(0, 40), { origine: 'pont', de: c.de, notes: true });
        SL.Studio.placeSource(id, null, at);
      }
      SL.Studio.fit();
      SL.toast('Notes reçues jouées par un synthé simple (' + pistes.length + ' piste' + (pistes.length > 1 ? 's' : '') + '). Pour le vrai son, envoie le rendu audio depuis l\'autre appli.', 'ok', 5000);
    } finally { SL.busy(false); }
  }

  /* ================================================================ assembler (Studio → Sillon) */
  function nomParlant(c, i, noms) {
    if (noms && typeof noms[i] === 'string' && noms[i].trim()) return noms[i].trim().slice(0, 30);
    const t = (c.titre || '').toLowerCase();
    if (/batt|drum|beat|kick|caisse/.test(t) || (c.de === 'beatforge' && !/guit|bass/.test(t))) return 'Batterie';
    if (/guit|bass|riff/.test(t) || c.de === 'partition') return 'Guitares & basse';
    return (c.titre || 'Piste ' + (i + 1)).slice(0, 30);
  }
  function role(nom) {
    if (/batt|drum|perc/i.test(nom)) return 'batterie';
    if (/guit|bass|riff/i.test(nom)) return 'guitares';
    if (/voix|chant|vocal/i.test(nom)) return 'voix';
    return 'autre';
  }
  // sonie visée de chaque piste avant le bus (la batterie un poil devant, les guitares juste derrière)
  const CIBLES = { batterie: -18, guitares: -18.5, voix: -18, autre: -20.5 };
  const fx = (type, p) => SL.FX.newState(type, p);
  function effetsPiste(r) {
    if (r === 'guitares') return [
      fx('eq3', { low: -2, mid: -1.5, midf: 500, high: 1.5 }),                              // moins de boue, un peu d'air
      fx('reverb', { taille: 1.6, predelay: 0.025, damp: 0.6, hp: 350, mix: 0.12 })];         // un peu de place
    if (r === 'batterie') return [
      fx('comp', { seuil: -14, ratio: 2.5, att: 0.006, rel: 0.12, gain: 0 })];                 // tient les coups
    if (r === 'voix') return [fx('comp', { seuil: -20, ratio: 3, att: 0.005, rel: 0.15, gain: 2 }), fx('reverb', { taille: 1.8, mix: 0.15 })];
    return [];
  }
  function effetsBus() {
    return [
      fx('eq3', { low: 1, mid: -1, midf: 400, high: 1.5 }),
      fx('comp', { seuil: -12, ratio: 2, att: 0.02, rel: 0.25, gain: 0 })];                   // colle le mix, sans écraser
  }

  async function assembler(a) {
    a = a || {};
    const ids = Array.isArray(a.ids) ? a.ids.filter(Boolean) : [];
    if (!ids.length) throw new Error('Rien à assembler : il faut une liste de colis (« ids »)');
    await E.init();
    E.pause();
    if (SL.Live && SL.Live.playing) SL.Live.stop();
    prog('Mise de côté du projet ouvert…', 0.02);
    try { await SL.Projet.garderDeCote(); } catch (e) { console.warn('garderDeCote', e); }

    const recus = [];
    for (let i = 0; i < ids.length; i++) {
      prog('Réception des pistes…', 0.05 + 0.15 * i / ids.length);
      const c = await Pont.prendre(ids[i]);
      if (!c) throw new Error('Colis introuvable (' + ids[i] + ') : il a peut-être été supprimé');
      if (c.type !== 'audio') continue;
      recus.push({ c, nom: nomParlant(c, i, a.noms) });
    }
    if (!recus.length) throw new Error('Aucun son parmi les colis : Sillon assemble des sons (colis audio)');

    const P = SL.newProject();
    P.nom = String(a.titre || recus[0].c.titre || 'Mon morceau').slice(0, 40);
    P.bpm = bpmOk(a.bpm || recus[0].c.bpm || SL.P.bpm);
    const anciens = new Map(SL.src);
    SL.src.clear();
    const details = [];
    let fin = 0;
    try {
    recus.forEach(({ c, nom }, i) => {
      prog('Équilibrage : « ' + nom + ' »…', 0.2 + 0.3 * i / recus.length);
      const d = c.donnees, sr = d.sampleRate, r = role(nom);
      const I = window.SLDSP.loudness(d.canaux, sr).I;
      const gDb = isFinite(I) ? SL.clamp(CIBLES[r] - I, -40, 30) : 0, g = SL.dbToGain(gDb);
      const chs = d.canaux.map(x => { const y = new Float32Array(x.length); for (let k = 0; k < x.length; k++) y[k] = x[k] * g; return y; });
      const id = SL.addSource(SL.mkBuf(chs, sr), nom, { origine: 'pont', de: c.de, bpm: P.bpm, offset: 0, bpmFixe: true });
      const t = SL.newTrack(nom, r === 'batterie' ? 3 : r === 'guitares' ? 5 : i);
      t.vol = 0.8; t.fx = effetsPiste(r);
      t.clips.push(SL.newClip(id, 0));
      P.tracks.push(t);
      details.push({ nom, lufsRecu: arrondi(I, 1), gainDb: arrondi(gDb, 1) });
    });
    P.master.fx = effetsBus();
    P.master.limit = true; P.master.ceil = PLAFOND;
    fin = P.tracks.reduce((m, t) => Math.max(m, ...t.clips.map(c => c.start + c.dur)), 0);
    P.loop = { on: false, a: 0, b: Math.min(fin, 4 * 4 * 60 / P.bpm) };

    // chaque piste mesurée seule, APRÈS ses effets (le compresseur ajoute du gain) : on corrige son volume pour viser sa cible
    const essai = JSON.parse(JSON.stringify(P)); essai.master.limit = false; essai.master.vol = 1;
    for (let i = 0; i < P.tracks.length; i++) {
      const t = P.tracks[i];
      prog('Mesure de « ' + t.nom + ' » dans le mix…', 0.4 + 0.25 * i / P.tracks.length);
      const bt = await E.render({ project: essai, only: t.id, from: 0, to: fin, sr: 44100, tail: 0 });
      const It = window.SLDSP.loudness(SL.bufChans(bt), 44100).I;
      if (isFinite(It)) {
        t.vol = arrondi(SL.clamp(t.vol * SL.dbToGain(CIBLES[role(t.nom)] - It), 0.1, 1.4), 3);
        essai.tracks[i].vol = t.vol;
        details[i].lufsPiste = CIBLES[role(t.nom)];
      }
    }
    // volume du bus : on rend le mix sans limiteur et on le règle pour sonner près de −14 LUFS en lecture
    prog('Réglage du niveau du mix…', 0.7);
    const b = await E.render({ project: essai, from: 0, to: fin, sr: 44100, tail: 0 });
    const Imix = window.SLDSP.loudness(SL.bufChans(b), 44100).I;
    P.master.vol = isFinite(Imix) ? arrondi(SL.clamp(SL.dbToGain(CIBLE_LUFS - 0.5 - Imix), 0.2, 2), 3) : 0.85;
    } catch (e) {
      // échec : on remet les sons du projet ouvert, qui reste intact
      SL.src.clear(); anciens.forEach((v, k) => SL.src.set(k, v)); SL.emit('sources');
      throw e;
    }

    E.cursor = 0;
    SL.setProject(P);
    SL.go('studio');
    SL.Studio.fit();
    prog('Sauvegarde automatique…', 0.9);
    try { await SL.Projet.autosave(); } catch (e) { console.warn(e); }
    prog('Pistes assemblées ✓', 1);
    return { pistes: P.tracks.map(t => t.nom), titre: P.nom, bpm: P.bpm, duree: arrondi(fin, 2), details, volumeBus: P.master.vol };
  }

  async function exporter(a) {
    a = a || {};
    const vers = a.vers || 'studio';
    if (vers !== '*' && !Pont.APPS[vers]) throw new Error('Destinataire inconnu : ' + vers);
    const r = await rendreMaster(prog);
    prog('Envoi du mix…', 0.95);
    const id = await Pont.envoyer({ type: 'audio', de: APP, vers, titre: SL.P.nom, bpm: SL.P.bpm, mesure: SL.P.num + '/4', donnees: r.donnees });
    prog('Mix envoyé ✓', 1);
    return { id, lufs: arrondi(r.after.I, 2), crete: arrondi(r.after.tp, 2), duree: arrondi(r.donnees.canaux[0].length / r.donnees.sampleRate, 2) };
  }

  /* ================================================================ commandes de Studio */
  async function commande(action, args) {
    switch (action) {
      case 'etat': return { pret: true, titre: SL.P.nom, bpm: SL.P.bpm, joue: !!E.playing, pistes: SL.P.tracks.length, duree: arrondi(SL.projEnd(), 2) };
      case 'jouer': await E.init(); await E.resume(); if (!E.playing) E.play(); return null;
      case 'stop': if (E.ctx) E.stop(); return null;
      case 'charger-demo': {
        // Sillon n'a pas de partie à lui dans la démo : il assemble celles des autres (commande « assembler »)
        if (vide()) { SL.P.nom = 'Brise-Tempête'; poserBpm(160); SL.emit('projet-nom'); }
        return { titre: 'Brise-Tempête', bpm: 160, mesures: 44, rien: true };
      }
      case 'rendre-et-envoyer': {
        const type = (args && args.type) || 'audio';
        if (type !== 'audio') throw new Error('Sillon envoie seulement du son (audio), pas « ' + type + ' »');
        const r = await rendreMaster(prog);
        const id = await Pont.envoyer({ type: 'audio', de: APP, vers: (args && args.vers) || '*', titre: SL.P.nom, bpm: SL.P.bpm, donnees: r.donnees });
        prog('Mix envoyé ✓', 1);
        return { id };
      }
      case 'assembler': return assembler(args);
      case 'exporter': return exporter(args);
    }
    throw new Error('Sillon ne connaît pas la commande « ' + action + ' »');
  }
  SX.commande = commande;

  /* ================================================================ tempo partagé */
  let suivre = false, enSuivi = false;
  try { suivre = localStorage.getItem('sillon-suivre-tempo') === '1'; } catch (e) { }
  function publier() {
    if (enSuivi) return;
    try { Pont.publierTransport({ bpm: SL.P.bpm, joue: !!E.playing, origine: Date.now() - (E.pos ? E.pos() : 0) * 1000, de: APP }); } catch (e) { }
  }
  SL.on('transport', publier);
  SL.on('seek', () => { if (E.playing) publier(); });
  SL.on('bpm', () => { if (E.playing) publier(); });
  Pont.ecouter(m => {
    if (!suivre || m.k !== 'transport' || !m.transport || m.transport.de === APP) return;
    const tr = m.transport;
    enSuivi = true;
    try {
      if (tr.bpm && Math.abs(tr.bpm - SL.P.bpm) > 0.01) poserBpm(tr.bpm);
      if (E.ctx) {
        if (tr.joue && !E.playing) E.play(Math.max(0, (Date.now() - tr.origine) / 1000));
        else if (!tr.joue && E.playing) E.pause();
      }
    } finally { enSuivi = false; }
  });
  function majSuivre() {
    const b = SL.$('#pontSuivre'); if (!b) return;
    b.classList.toggle('on', suivre); b.setAttribute('aria-pressed', String(suivre));
  }
  SX.basculerSuivi = function (v) {
    suivre = v != null ? !!v : !suivre;
    try { localStorage.setItem('sillon-suivre-tempo', suivre ? '1' : '0'); } catch (e) { }
    majSuivre();
    if (suivre) { const tr = Pont.transport(); if (tr && tr.de && tr.de !== APP && tr.bpm) poserBpm(tr.bpm); }
    SL.toast(suivre ? 'Sillon suit le tempo partagé des autres applis' : 'Sillon garde son propre tempo');
  };

  /* ================================================================ montage */
  let bouton = null;
  function monter() {
    Pont.presenter(APP, () => ({ titre: SL.P.nom, bpm: SL.P.bpm, joue: !!E.playing }));
    Pont.surCommande(APP, commande);
    const place = h('span', { class: 'pont-place' });
    const suivi = h('button', { class: 'tb', id: 'pontSuivre', type: 'button', 'aria-pressed': 'false', title: 'Suivre le tempo partagé des autres applis', 'aria-label': 'Suivre le tempo partagé', onclick: () => SX.basculerSuivi() });
    const top = SL.$('.top-r'), ref = SL.$('#btnExport');
    top.insertBefore(suivi, ref); top.insertBefore(place, ref);
    suivi.innerHTML = '<svg viewBox="0 0 24 24"><path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/></svg>';
    majSuivre();
    const opt = {
      app: APP,
      get envois() {
        const l = [{ type: 'audio', titre: 'Mix master (' + CIBLE_LUFS + ' LUFS)', faire: async () => { const r = await rendreMaster(() => { }); return { donnees: r.donnees, bpm: SL.P.bpm, titre: SL.P.nom }; } }];
        const f = clipChoisi();
        if (f) { const s = SL.src.get(f.clip.src); l.push({ type: 'audio', titre: 'Clip « ' + (s ? s.nom : 'sélectionné') + ' »', faire: rendreClip }); }
        return l;
      },
      recevoir: { audio: recevoirAudio, notes: recevoirNotes }
    };
    bouton = Pont.monterBouton(place, opt);
    // palette Ctrl+K
    const cmds = SL.Pro.commands;
    SL.Pro.commands = () => cmds().concat([
      { cat: 'Pont', t: 'Pont : envoyer / ouvrir les sons reçus', fn: () => bouton.bouton.click() },
      { cat: 'Pont', t: 'Pont : suivre le tempo partagé (on / off)', fn: () => SX.basculerSuivi() }]);
  }
  SX.bouton = () => bouton;
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', monter); else monter();
})();
