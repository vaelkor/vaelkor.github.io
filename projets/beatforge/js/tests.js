/* BeatForge — tests automatiques (chargé seulement avec ?test=1 ou ?selftest=1) */
(function () {
  'use strict';
  const BF = window.BF, A = BF.A, { $, $$ } = A;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const f3 = x => x.toFixed(3);

  /* ---------- tests audio ---------- */
  async function runTests() {
    const out = [], pre = document.createElement('pre'); pre.id = 'testOut'; pre.className = 'test-out'; document.body.appendChild(pre);
    const log = s => { console.log('BFTEST ' + s); A.report(s); out.push(s); pre.textContent = out.join('\n'); };
    const bad = [];
    const check = (c, m) => { if (!c) bad.push(m); };
    const one = async (s, opts) => BF.stats((await BF.renderSong(s, Object.assign({ order: [0], tail: 0.6 }, opts || {}))).buf);
    try {
      if (A.params.get('test') !== 'pro') { // ?test=pro : seulement les tests des fonctions pro (plus rapide)
      for (const kid of BF.KIT_ORDER) {
        const parts = [];
        for (let i = 0; i < 10; i++) {
          const s = A.newState(kid); s.pats[0].d[i][0] = 2; s.fx.rev = 0; s.fx.del = 0;
          const r = await one(s); parts.push(BF.TRACKS[i].id + ' ' + f3(r.peak));
          check(r.peak > 0.05 && r.peak < 1, `voix ${kid}/${BF.TRACKS[i].id} peak ${f3(r.peak)}`);
        }
        log('[' + kid + '] ' + parts.join(' | '));
      }
      const sp = [];
      for (const k of BF.SYNTH_ORDER) { const s = A.newState('trap'); s.synth = k; s.fx.rev = 0; s.fx.del = 0; s.pats[0].m[0] = 128; s.pats[0].m[1] = 128; s.pats[0].mt[1] = 128; const r = await one(s); sp.push(k + ' ' + f3(r.peak)); check(r.peak > 0.08 && r.peak < 1, 'synthé ' + k + ' ' + f3(r.peak)); }
      log('[synthés] ' + sp.join(' | '));
      const bp = [];
      for (const k of BF.BASS_ORDER) { const s = A.newState('trap'); s.bass = k; s.fx.rev = 0; s.fx.del = 0; s.pats[0].b[0] = 1; s.pats[0].b[1] = 1; s.pats[0].bt[1] = 1; const r = await one(s); bp.push(k + ' ' + f3(r.peak)); check(r.peak > 0.15 && r.peak < 1, 'basse ' + k + ' ' + f3(r.peak)); }
      log('[basses] ' + bp.join(' | '));
      for (const d of BF.DEMOS) {
        const st = A.fromDef(d), t0 = performance.now();
        const { buf, dur } = await BF.renderSong(st, { order: A.expandChain(st) });
        const r = BF.stats(buf);
        check(r.peak < 1 && r.rms > 0.1, 'démo ' + d.nom);
        log(`[démo] ${d.nom}: ${dur.toFixed(1)}s peak ${f3(r.peak)} rms ${f3(r.rms)} (${Math.round(performance.now() - t0)} ms)`);
      }
      const saved = A.st;
      for (const kid of BF.KIT_ORDER) {
        A.st = A.newState(kid); const ns = A.inspire();
        const r = BF.stats((await BF.renderSong(ns, { order: A.expandChain(ns) })).buf);
        check(r.peak < 1 && r.rms > 0.08, 'inspire ' + kid);
        log(`[inspire ${kid}] ${ns.nom} ${BF.SCALES[ns.scale].nom} peak ${f3(r.peak)} rms ${f3(r.rms)}`);
      }
      A.st = saved;
      // fonctions : roll, proba, panoramique, envoi réverb, automation, arpège, glisse 808, son perso
      const hats = () => { const s = A.newState('trap'); s.fx.rev = 0; s.fx.del = 0; for (let k = 0; k < 16; k += 4) s.pats[0].d[3][k] = 2; return s; };
      const sA = hats(), sB = hats(); for (let k = 0; k < 16; k += 4) sB.pats[0].r[3][k] = 3;
      const rA = await one(sA), rB = await one(sB);
      log(`[roll] rms sans ${f3(rA.rms)} / avec ×4 ${f3(rB.rms)}`); check(rB.rms > rA.rms * 1.3, 'roll'); // le rapport varie de 1,39 à 1,48 (bruit aléatoire) : seuil 1,3
      const sP = hats(); for (let k = 0; k < 16; k += 4) sP.pats[0].q[3][k] = 3;
      let tot = 0; for (let k = 0; k < 4; k++) tot += (await one(sP)).rms;
      log(`[proba 25%] rms moyen ${f3(tot / 4)} (plein ${f3(rA.rms)})`); check(tot / 4 < rA.rms, 'proba');
      const sPan = A.newState('trap'); sPan.fx.rev = 0; sPan.fx.del = 0; sPan.pats[0].d[0][0] = 2; sPan.mix[0].pan = -1;
      const bPan = (await BF.renderSong(sPan, { order: [0], tail: 0.5 })).buf;
      const pk = ch => { let m = 0; const d = bPan.getChannelData(ch); for (let i = 0; i < d.length; i++) m = Math.max(m, Math.abs(d[i])); return m; };
      log(`[pan gauche] G ${f3(pk(0))} D ${f3(pk(1))}`); check(pk(0) > pk(1) * 3, 'pan');
      const sR0 = A.newState('trap'), sR1 = A.newState('trap'); [sR0, sR1].forEach(s => { s.pats[0].d[1][0] = 2; s.fx.del = 0; s.fx.rev = 1; }); sR0.mix[1].rv = 0; sR1.mix[1].rv = 1;
      const tail = async s => { const b = (await BF.renderSong(s, { order: [0], tail: 2 })).buf, d = b.getChannelData(0); let e = 0; for (let i = Math.floor(b.sampleRate * 1.2); i < d.length; i++) e += d[i] * d[i]; return Math.sqrt(e / d.length); };
      const t0 = await tail(sR0), t1 = await tail(sR1);
      log(`[envoi réverb] queue 0% ${t0.toExponential(2)} / 100% ${t1.toExponential(2)}`); check(t1 > t0 * 5, 'envoi réverb');
      const sF0 = A.newState('house'), sF1 = A.newState('house');
      [sF0, sF1].forEach(s => { s.fx.rev = 0; s.fx.del = 0; for (let k = 0; k < 16; k++) s.pats[0].d[3][k] = 2; });
      sF1.pats[0].fa.fill(4); sF1.pats[0].fy.fill(20);
      const f0 = await one(sF0), f1 = await one(sF1);
      log(`[automation filtre] rms ouvert ${f3(f0.rms)} / filtré ${f3(f1.rms)}`); check(f1.rms < f0.rms * 0.5, 'automation filtre');
      const sArp = A.newState('trap'); sArp.synth = 'pluck'; sArp.arp = { mode: 1, rate: 2, oct: 2 }; sArp.fx.rev = 0; sArp.fx.del = 0;
      A.writeNotes(sArp, sArp.pats[0], 'm', [[0, 7, 16, 'tri']]);
      const rArp = await one(sArp); log(`[arpège] peak ${f3(rArp.peak)} rms ${f3(rArp.rms)}`); check(rArp.rms > 0.02, 'arpège');
      const s8 = A.newState('drill'); s8.fx.rev = 0; s8.fx.del = 0; s8.pats[0].d[9][0] = 2; s8.pats[0].d[9][6] = 2; s8.pats[0].n8[6] = 5; s8.pats[0].g8[6] = 1;
      const r8 = await one(s8, { tail: 1.5 }); log(`[808 glisse] peak ${f3(r8.peak)}`); check(r8.peak > 0.2 && r8.peak < 1, '808 glisse');
      const sr = 44100, oc = new OfflineAudioContext(1, sr, sr), tb = oc.createBuffer(1, sr, sr), td = tb.getChannelData(0);
      for (let i = 0; i < sr; i++) td[i] = Math.sin(i / sr * 2 * Math.PI * 330) * Math.exp(-i / sr * 4) * 0.3;
      A.registerSample('test', tb);
      const sS = A.newState('trap'); sS.fx.rev = 0; sS.fx.del = 0; sS.pats[0].d[1][0] = 2; sS.mix[1].smp = { id: 'test', nom: 'Test', a: 0, b: 0.5 }; sS.mix[1].p = 7;
      const rS = await one(sS); log(`[son perso] peak ${f3(rS.peak)}`); check(rS.peak > 0.2 && rS.peak < 1, 'son perso');
      // WAV
      const { buf } = await BF.renderSong(A.fromDef(BF.DEMOS[0]), { order: [1] });
      const wav = new DataView(BF.encodeWav(buf));
      const tag = String.fromCharCode(...[0, 1, 2, 3].map(i => wav.getUint8(i))) + '/' + String.fromCharCode(...[8, 9, 10, 11].map(i => wav.getUint8(i)));
      let nz = 0, pk2 = 0; const n = (wav.byteLength - 44) / 2;
      for (let i = 0; i < n; i++) { const v = Math.abs(wav.getInt16(44 + i * 2, true)); if (v > 30) nz++; if (v > pk2) pk2 = v; }
      log(`[wav] ${tag} ${wav.byteLength} octets, sr ${wav.getUint32(24, true)}, canaux ${wav.getUint16(22, true)}, non-silence ${(nz / n * 100).toFixed(1)}%, crête ${pk2}`);
      check(tag === 'RIFF/WAVE' && nz / n > 0.3, 'wav');
      // stems
      const sz = A.fromDef(BF.DEMOS[5]); sz.chain = [{ p: 1, n: 1 }];
      const t1s = performance.now(), zip = await A.renderStems(sz), zb = new Uint8Array(await zip.arrayBuffer());
      const ed = new DataView(zb.buffer, zb.length - 22), cnt = ed.getUint16(10, true);
      log(`[stems] ZIP ${zb.length} octets, ${cnt} fichiers, signature ${String.fromCharCode(zb[0], zb[1])} (${Math.round(performance.now() - t1s)} ms)`);
      check(zb[0] === 0x50 && zb[1] === 0x4b && cnt >= 5, 'stems');
      // partage v2 + ancien format v1
      const s0 = A.fromDef(BF.DEMOS[6]); s0.pats[2].r[3][5] = 2; s0.pats[2].fa[3] = 20; s0.mix[2].pan = -0.5; s0.mix[3].rv = 0.7;
      const code = await A.encodeShare(s0), back = await A.decodeShare(code); delete back._smpOmis;
      log(`[partage v2] ${code.length} caractères, identique : ${JSON.stringify(back) === JSON.stringify(A.sanitize(s0))}`); check(JSON.stringify(back) === JSON.stringify(A.sanitize(s0)), 'partage v2');
      const v1 = { nom: 'Vieux', kit: 'house', bpm: 124, swing: 8, steps: 16, key: 9, scale: 'mineur', synth: 'stab', bass: 'acide', vol: 0.8, fx: { rev: 0.3, del: 0.25, pump: 0.5, fx: 0.5, fy: 0.15 },
        mix: Array.from({ length: 12 }, () => [0.85, 0, 0, 0]), pats: [0, 1, 2, 3].map(() => ({ d: Array.from({ length: 10 }, () => '2000200020002000' + '0'.repeat(16)), m: '0.'.repeat(31) + '0', mt: '0.'.repeat(31) + '0', b: '1.'.repeat(31) + '1', bt: '0.'.repeat(31) + '0' })), chain: [0, 0, 1, 2], song: true, cur: 0 };
      const old = await A.decodeShare('j' + btoa(unescape(encodeURIComponent(JSON.stringify(v1)))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''));
      const okV1 = old.pats.length === 8 && old.chain.length === 3 && old.chain[0].n === 2 && old.pats[0].d[0][4] === 2 && old.pats[0].r[0][4] === 0 && old.v === 2;
      log(`[lien v1] motifs ${old.pats.length}, chaîne ${JSON.stringify(old.chain)}, ok : ${okV1}`); check(okV1, 'lien v1');
      }
      await proTests(log, check);
      if (window.Pont) await pontTests(log, check); else log('[pont] pont.js absent : tests du Pont sautés');
      log(bad.length ? 'PROBLÈMES : ' + bad.join(' ; ') : 'TOUT EST OK');
      log('TEST TERMINÉ');
      document.title = bad.length ? 'TEST PROBLÈMES' : 'TEST OK';
    } catch (e) { log('ÉCHEC : ' + e.message + '\n' + e.stack); document.title = 'TEST ÉCHEC'; }
  }

  /* ---------- tests du Pont et de Brise-Tempête ---------- */
  async function pontTests(log, check) {
    const saved = A.st;
    const k = BF.DEMOS.findIndex(d => d.id === 'brise-tempete');
    check(k >= 0 && A.demoIndex('brise-tempete') === k, 'démo brise-tempete trouvable par son nom');
    const bt = A.fromDef(BF.DEMOS[k]), order = A.expandChain(bt);
    const mes = order.length * bt.steps / 16;
    log(`[brise-tempête] kit ${bt.kit}, ${bt.bpm} BPM, ${bt.steps} pas, chaîne ${order.length} motifs = ${mes} mesures`);
    check(bt.kit === 'metal' && bt.bpm === 160 && bt.steps === 32 && mes === 44, 'brise-tempête : 160 BPM, 44 mesures');
    BF.DEMOS[k].pats.forEach((p, i) => Object.keys(p.d).forEach(id => check(p.d[id].length === 32, `motif ${i} ${id} : 32 pas`)));
    // rendu du Pont : temps 0 = 1er échantillon, 44 mesures + queue
    const t0 = performance.now();
    A.st = bt;
    const r = await A.pontAudio();
    const sr = r.donnees.sampleRate, L = r.donnees.canaux[0], Rr = r.donnees.canaux[1];
    let peak = 0, clip = 0, sq = 0;
    for (const c of r.donnees.canaux) for (let i = 0; i < c.length; i++) { const a = Math.abs(c[i]); if (a > peak) peak = a; if (a >= 0.999) clip++; sq += c[i] * c[i]; }
    const rms = Math.sqrt(sq / (L.length * 2)), fin = Math.max(Math.abs(L[L.length - 1]), Math.abs(Rr[Rr.length - 1]));
    log(`[pont son] ${r.duree.toFixed(3)} s (${r.mesures} mesures + ${(r.duree - 66).toFixed(2)} s de queue), crête ${f3(peak)}, rms ${f3(rms)}, écrêtés ${clip}, dernier échantillon ${fin.toExponential(1)} (${Math.round(performance.now() - t0)} ms)`);
    check(Math.abs(r.mesures - 44) < 1e-9 && r.duree >= 66 && r.duree <= 68, 'pont son : 44 mesures + queue ≤ 2 s');
    let prem = 0; while (prem < L.length && Math.abs(L[prem]) < 0.02) prem++;
    log(`[pont son] 1er son à ${(prem / sr * 1000).toFixed(2)} ms`); check(prem / sr < 0.003, 'pont son : démarre au temps 0');
    check(peak < 0.99 && clip === 0 && rms > 0.08 && fin < 1e-4, 'pont son : niveau sans écrêtage');
    // grosse caisse seule : chaque coup démarre à l'heure et retombe avant le suivant (double pédale lisible)
    const sK = JSON.parse(JSON.stringify(bt)); sK.mix.forEach((m, i) => { m.m = i ? 1 : 0; }); sK.fx.rev = 0;
    const lat = await BF.latence(44100, true), bK = (await BF.renderSong(sK, { order, t0: 0, tail: 0.5 })).buf, K = bK.getChannelData(0).slice(lat);
    log(`[latence master] ${lat} échantillons (${(lat / 44.1).toFixed(2)} ms), retirés du son envoyé par le Pont`);
    const kicks = BF.songNotes(bt, order).notes.filter(n => n.k === 'd' && n.i === 0);
    let enRetard = 0, maxEcart = 0, pasLisible = 0;
    const rmsW = (a, b) => { let e = 0; a = Math.max(0, a); for (let i = a; i < b; i++) e += K[i] * K[i]; return Math.sqrt(e / Math.max(1, b - a)); };
    kicks.forEach((n, j) => {
      const i0 = Math.round(n.t * sr);
      let pk = 0; for (let i = i0; i < i0 + sr * 0.03; i++) pk = Math.max(pk, Math.abs(K[i]));
      let on = Math.max(0, i0 - Math.round(sr * 0.005)); while (on < i0 + sr * 0.03 && Math.abs(K[on]) < pk * 0.1) on++;
      const ecart = (on - i0) / sr * 1000; maxEcart = Math.max(maxEcart, Math.abs(ecart));
      if (ecart < -1 || ecart > 3) enRetard++;
      const nx = kicks[j + 1];
      if (nx && nx.t - n.t < 0.1) { // doubles croches : creux avant le coup suivant
        const i1 = Math.round(nx.t * sr), creux = rmsW(i1 - sr * 0.008, i1 - sr * 0.001), haut = rmsW(i0, i0 + sr * 0.02);
        if (creux > haut * 0.2) pasLisible++;
      }
    });
    log(`[double pédale] ${kicks.length} coups de grosse caisse, attaque à ±${maxEcart.toFixed(2)} ms du pas, ${enRetard} décalé(s), ${pasLisible} doubles croches pas assez séparées`);
    check(kicks.length > 300 && enRetard === 0 && pasLisible === 0, 'grosse caisse à l\'heure et lisible');
    // notes GM
    const nt = A.pontNotes(), bat = nt.donnees.pistes.find(p => p.batterie), GM = new Set([36, 38, 42, 46, 45, 48, 49, 51, 52]);
    const mauvaises = nt.donnees.notes.filter(n => !(GM.has(n.midi) && n.t >= 0 && n.t < 176 && n.d > 0 && n.vel >= 1 && n.vel <= 127 && n.piste === bat.id));
    const k16 = nt.donnees.notes.filter(n => n.midi === 36 && n.t >= 16 && n.t < 20).map(n => n.t).join(',');
    log(`[pont notes] ${nt.donnees.notes.length} notes, pistes ${nt.donnees.pistes.map(p => p.id).join('/')}, ${mauvaises.length} invalide(s), grosse caisse mesure 5 : ${k16}`);
    check(bat && mauvaises.length === 0 && k16 === '16,16.25,16.5,16.75,17,17.25,17.5,17.75,18,18.25,18.5,18.75,19,19.25,19.5,19.75', 'pont notes GM');
    check(nt.donnees.notes.some(n => n.midi === 49 && n.t === 0) && nt.donnees.notes.some(n => n.midi === 52) && nt.donnees.notes.some(n => n.midi === 51), 'crash au temps 0, china et ride présents');
    // aller-retour : les notes renvoyées à BeatForge redonnent la même batterie
    const flat = s => { const o = []; A.expandChain(s).forEach(p => { for (let st_ = 0; st_ < s.steps; st_++) o.push(s.pats[p].d.map(r => r[st_]).join('')); }); return o.join('|'); };
    A.st = A.newState('metal');
    const imp = await A.recevoirNotes(Object.assign({ titre: 'Retour', type: 'notes' }, nt));
    const same = flat(A.st) === flat(bt);
    log(`[pont aller-retour] ${imp.mesures} mesures, ${imp.motifs} motifs de ${imp.pas} pas, chaîne ${A.st.chain.map(c => 'ABCDEFGH'[c.p] + c.n).join(' ')}, batterie identique : ${same}`);
    check(same && imp.mesures === 44 && imp.motifs <= 8, 'aller-retour notes');
    // tonalités
    const tons = ['Mi mineur', 'E minor', 'Em', 'La majeur', 'Fa# mineur', 'Si bémol majeur'].map(t => { const x = A.lireTonalite(t); return x ? x.key + x.scale[1] : '?'; }).join(' ');
    log(`[tonalités] ${tons}`); check(tons === '4i 4i 4i 9a 6i 10a', 'lecture des tonalités');
    // notes mélodiques : basse + mélodie sur un beat existant (la batterie est gardée)
    A.st = A.fromDef(BF.DEMOS[0]); const drums0 = flat(A.st).slice(0, 200);
    const mel = { titre: 'Mélodie', bpm: 140, tonalite: 'Mi mineur', donnees: { pistes: [{ id: 'lead', nom: 'Lead' }, { id: 'bas', nom: 'Basse' }], notes: [
      { t: 0, d: 1, midi: 64, vel: 100, piste: 'lead' }, { t: 1, d: 0.5, midi: 67, vel: 90, piste: 'lead' }, { t: 1.5, d: 0.5, midi: 66, piste: 'lead' }, { t: 2, d: 2, midi: 71, piste: 'lead' }, { t: 4, d: 1, midi: 65, piste: 'lead' },
      { t: 0, d: 2, midi: 40, piste: 'bas' }, { t: 2, d: 2, midi: 43, piste: 'bas' }] } };
    const im2 = await A.recevoirNotes(mel);
    const P0 = A.st.pats[A.st.chain[0].p], notesM = P0.m.filter(Boolean).length, notesB = P0.b.filter(Boolean).length;
    log(`[pont mélodie] ${A.st.key === 4 && A.st.scale === 'mineur' ? 'Mi mineur' : 'tonalité ?'}, ${A.st.bpm} BPM, pas avec mélodie ${notesM}, avec basse ${notesB}, batterie gardée : ${flat(A.st).slice(0, 200) === drums0} · ${im2.info.join(' · ')}`);
    check(A.st.key === 4 && notesM >= 8 && notesB >= 8 && P0.mt[1] && flat(A.st).slice(0, 200) === drums0 && im2.info.some(x => /hors gamme/.test(x)), 'pont mélodie + basse');
    // son reçu -> ligne de batterie
    const oc = new OfflineAudioContext(2, 22050, 44100), b = oc.createBuffer(2, 22050, 44100);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = Math.sin(i / 7) * Math.exp(-i / 4000) * 0.5; }
    A.st = A.newState('trap'); A.renderAll();
    const ra = await A.recevoirAudio({ titre: 'Son de Sillon', type: 'audio', donnees: Pont.depuisBuffer(b) });
    const m = A.st.mix[ra.ligne];
    log(`[pont son reçu] ligne ${BF.TRACKS[ra.ligne].nom}, son « ${m.smp && m.smp.nom} », chargé ${!!(m.smp && BF.SAMPLES[m.smp.id])}, coup posé ${A.st.pats[A.st.cur].d[ra.ligne][0]}`);
    check(m.smp && m.smp.nom === 'Son de Sillon' && BF.SAMPLES[m.smp.id] && A.st.pats[A.st.cur].d[ra.ligne][0] === 2, 'son reçu sur une ligne');
    // MIDI du kit Metal : china / ride / crash en GM
    const midi = BF.makeMidi(bt, order);
    log(`[midi metal] ${midi.length} octets`); check(midi[0] === 0x4d && midi.length > 5000, 'midi metal');
    A.setState(saved);
  }

  /* ---------- tests des fonctions pro (v3) ---------- */
  async function proTests(log, check) {
    const near = (a, b, e) => Math.abs(a - b) <= e;
    // --- WAV 16 / 24 / 32 bits ---
    const oc0 = new OfflineAudioContext(2, 1000, 48000), tb = oc0.createBuffer(2, 1000, 48000);
    for (let c = 0; c < 2; c++) { const d = tb.getChannelData(c); for (let i = 0; i < 1000; i++) d[i] = 0.8 * Math.sin(i / 7 + c); }
    const L0 = tb.getChannelData(0), R0 = tb.getChannelData(1);
    const w24 = new DataView(BF.encodeWav(tb, 1, 24));
    const s24 = o => { let v = w24.getUint8(o) | (w24.getUint8(o + 1) << 8) | (w24.getUint8(o + 2) << 16); if (v & 0x800000) v -= 0x1000000; return v; };
    const e24 = Math.max(...[0, 10, 500, 999].map(i => Math.abs(s24(44 + i * 6) / (s24(44 + i * 6) < 0 ? 0x800000 : 0x7fffff) - L0[i])));
    const ok24 = w24.getUint16(20, true) === 1 && w24.getUint16(34, true) === 24 && w24.getUint16(32, true) === 6 && w24.getUint32(24, true) === 48000 && w24.getUint32(40, true) === 6000 && w24.byteLength === 6044 && e24 < 2e-7;
    log(`[wav 24 bits] format ${w24.getUint16(20, true)}, ${w24.getUint16(34, true)} bits, bloc ${w24.getUint16(32, true)}, erreur max ${e24.toExponential(1)}`); check(ok24, 'wav 24 bits');
    const w32 = new DataView(BF.encodeWav(tb, null, 32)), tag = o => String.fromCharCode(...[0, 1, 2, 3].map(i => w32.getUint8(o + i)));
    const ok32 = w32.getUint16(20, true) === 3 && w32.getUint32(16, true) === 18 && tag(38) === 'fact' && w32.getUint32(46, true) === 1000 && tag(50) === 'data' && w32.getUint32(54, true) === 8000 && w32.getFloat32(58, true) === Math.fround(L0[0]) && w32.getFloat32(58 + 4 * 1999 + 4 - 4, true) === Math.fround(R0[999]) && w32.getUint32(4, true) === w32.byteLength - 8;
    log(`[wav 32 bits flottant] format ${w32.getUint16(20, true)}, fmt ${w32.getUint32(16, true)} octets, ${tag(38)}/${tag(50)}, ${w32.byteLength} octets, échantillons exacts : ${ok32}`); check(ok32, 'wav 32 bits');
    const w16 = new DataView(BF.encodeWav(tb, 1, 16));
    let e16 = 0; for (let i = 0; i < 1000; i++) e16 = Math.max(e16, Math.abs(w16.getInt16(44 + i * 4, true) - L0[i] * 32767));
    log(`[wav 16 bits + dither] écart max ${e16.toFixed(2)} LSB`); check(w16.getUint16(34, true) === 16 && e16 <= 1.6, 'wav 16 bits dither');
    // --- loudness BS.1770 ---
    const sine = (sr, sec, amp, chans) => { const o = new OfflineAudioContext(2, sr * sec, sr), b = o.createBuffer(2, sr * sec, sr); for (const c of chans) { const d = b.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = amp * Math.sin(2 * Math.PI * 997 * i / sr); } return b; };
    const l1 = BF.lufs(sine(48000, 5, 0.1, [0, 1])), l2 = BF.lufs(sine(44100, 5, 0.1, [0])), l3 = BF.lufs(sine(48000, 5, 1, [0]));
    log(`[LUFS] sinus 997 Hz −20 dBFS stéréo ${l1.integrated.toFixed(2)} (attendu −20,0) · mono G ${l2.integrated.toFixed(2)} (−23,0) · 0 dBFS mono ${l3.integrated.toFixed(2)} (−3,0)`);
    check(near(l1.integrated, -20, 0.1) && near(l2.integrated, -23, 0.1) && near(l3.integrated, -3.01, 0.1), 'LUFS');
    const sil = BF.lufs(sine(48000, 2, 0, [0, 1])); check(sil.integrated === -Infinity, 'LUFS silence = −∞');
    // --- vumètre AudioWorklet hors-ligne == mesure JS ---
    if (A.makeMeterNode) {
      const sr = 48000, oc = new OfflineAudioContext(2, sr * 3, sr), msgs = [];
      const node = await A.makeMeterNode(oc, m => msgs.push(m));
      if (node) {
        const o = oc.createOscillator(), g = oc.createGain(); o.frequency.value = 997; g.gain.value = 0.1;
        o.connect(g); g.connect(node); g.connect(oc.destination); node.connect(oc.destination); o.start();
        const buf = await oc.startRendering(); await wait(400);
        const segs = []; for (let i = 0; i + 3 < msgs.length; i += 4) segs.push(msgs[i].k + msgs[i + 1].k + msgs[i + 2].k + msgs[i + 3].k);
        const wl = BF.loudnessFromSegments(segs, node.sub * 4).integrated, js = BF.lufs(buf).integrated, pk = Math.max(...msgs.map(m => m.pk[0]));
        log(`[vumètre worklet] ${msgs.length} mesures, intégré ${wl.toFixed(2)} LUFS / calcul JS ${js.toFixed(2)} LUFS, crête ${pk.toFixed(3)}`);
        check(msgs.length > 100 && near(wl, js, 0.15) && near(wl, -20, 0.2) && near(pk, 0.1, 0.002), 'vumètre worklet');
      } else log('[vumètre worklet] AudioWorklet indisponible ici (secours analyseur)');
    }
    // --- limiteur master ---
    const loud = lim => { const s = A.newState('phonk'); s.vol = 1; s.lim = lim; s.fx.rev = 0.5; for (let i = 0; i < 12; i++) s.mix[i].v = 1; for (let k = 0; k < 16; k++) { s.pats[0].d[0][k] = 3; s.pats[0].d[9][k] = 3; s.pats[0].d[2][k] = 3; s.pats[0].d[3][k] = 3; } s.pats[0].b.fill(1); return s; };
    const pOn = BF.stats((await BF.renderSong(loud(1), { order: [0], tail: 0.5 })).buf).peak, pOff = BF.stats((await BF.renderSong(loud(0), { order: [0], tail: 0.5 })).buf).peak;
    const cv = BF.ceilingCurve(), at = x => cv[Math.round((x / 2 + 1) / 2 * (cv.length - 1))];
    log(`[limiteur] crête avec ${pOn.toFixed(3)} (${BF.dB(pOn).toFixed(2)} dBFS) / sans ${pOff.toFixed(3)} · courbe : 0,5→${at(0.5).toFixed(3)} 1,5→${at(1.5).toFixed(3)} 2→${at(2).toFixed(3)}`);
    const hot = async on => { // sinus à +6 dBFS injecté juste avant le limiteur
      const oc = new OfflineAudioContext(2, 24000, 48000), E = new BF.Engine(oc); E.applyAll(Object.assign(A.newState('trap'), { lim: on ? 1 : 0 }));
      const o = oc.createOscillator(), g = oc.createGain(); o.frequency.value = 440; g.gain.value = 2; o.connect(g).connect(E.out); o.start();
      const b = await oc.startRendering(); return BF.stats(b).peak;
    };
    const hOn = await hot(true), hOff = await hot(false);
    log(`[limiteur] sinus +6 dBFS : sortie ${BF.dB(hOn).toFixed(2)} dBFS avec limiteur / ${BF.dB(hOff).toFixed(2)} dBFS sans`);
    check(hOn <= 0.956 && hOff > 1.5, 'limiteur : plafond');
    const qb = new OfflineAudioContext(1, 22050, 44100).createBuffer(1, 22050, 44100), qd = qb.getChannelData(0);
    for (let i = 0; i < qd.length; i++) qd[i] = 0.5 * Math.sin(2 * Math.PI * 220 * i / 44100);
    A.registerSample('limtest', qb);
    const quiet = async lim => { const q = A.newState('trap'); q.lim = lim; q.vol = 0.3; q.fx.rev = 0; q.fx.del = 0; q.pats[0].d[1][0] = 2; q.mix[1].smp = { id: 'limtest', nom: 'x', a: 0, b: 1 }; q.mix[1].rv = 0; q.mix[1].dl = 0; return BF.stats((await BF.renderSong(q, { order: [0], tail: 0.3 })).buf).rms; };
    const qOn = await quiet(1), qOff = await quiet(0);
    log(`[limiteur] signal faible (RMS) : avec ${BF.dB(qOn).toFixed(2)} dBFS / sans ${BF.dB(qOff).toFixed(2)} dBFS (doit être identique)`);
    check(pOn <= 0.956 && near(at(0.5), 0.5, 1e-6) && at(2) < 0.956 && at(1.5) > 0.9 && Math.abs(BF.dB(qOn) - BF.dB(qOff)) < 0.05, 'limiteur');
    // --- nettoyage des voix (pas de fuite de nœuds) ---
    const E = new BF.Engine(new OfflineAudioContext(2, 48000, 48000)); E.applyAll(A.newState('trap')); E.rt = true;
    E.drum(0, 0.1, 1); E.drum(9, 0.2, 1); E.note('synth', 60, 0.3, 0.2, 0.8); const h = E.noteOn('bass', 40, 0.3, 0.8);
    const n0 = E.live.length; E.lastSweep = -1; const k1 = E.sweep(1.0), drumsKept = E.live.length; h.release(1.0); E.lastSweep = -1; const k2 = E.sweep(4.0); E.lastSweep = -1; const k3 = E.sweep(9);
    log(`[nettoyage] ${n0} voix suivies, débranchées à 1 s : ${k1} (encore actives : ${drumsKept}), à 4 s : ${k2}, à 9 s : ${k3}, restantes ${E.live.length}`);
    check(n0 === 3 && k1 === 0 && drumsKept === 3 && k1 + k2 + k3 === 4 && E.live.length === 0, 'nettoyage des voix');
    // --- swing par piste & vélocité fine (via l'ordonnanceur) ---
    const sw = A.newState('trap'); sw.bpm = 120; sw.swing = 0; for (let k = 0; k < 16; k++) { sw.pats[0].d[3][k] = 2; sw.pats[0].d[0][k] = k % 2 ? 2 : 0; } sw.pats[0].d[0][1] = 2; sw.mix[3].sw = 50;
    sw.pats[0].vl[0][1] = 20;
    const evs = BF.collectEvents(sw, [0]).ev, sd = 60 / 120 / 4;
    const hat1 = evs.find(e => e.k === 'd' && e.i === 3 && e.t > sd * 0.99 && e.t < sd * 1.9), kick1 = evs.find(e => e.k === 'd' && e.i === 0 && near(e.t, sd, 0.01));
    log(`[swing par piste] charley pas 2 à ${(hat1.t * 1000).toFixed(1)} ms (attendu ${((sd + 0.5 * sd * 0.66) * 1000).toFixed(1)}), kick pas 2 à ${(kick1.t * 1000).toFixed(1)} ms (sans swing) · vélocité fine ${Math.round(kick1.vel * 127)}/127`);
    check(near(hat1.t, sd + 0.5 * sd * 0.66, 1e-6) && near(kick1.t, sd, 1e-9) && Math.round(kick1.vel * 127) === 20, 'swing par piste + vélocité fine');
    const vA = A.newState('trap'), vB = A.newState('trap'); [vA, vB].forEach(s => { s.fx.rev = 0; s.fx.del = 0; s.pats[0].d[1][0] = 3; }); vB.pats[0].vl[1][0] = 25;
    const rA = BF.stats((await BF.renderSong(vA, { order: [0], tail: 0.5 })).buf), rB = BF.stats((await BF.renderSong(vB, { order: [0], tail: 0.5 })).buf);
    log(`[vélocité fine] caisse accent crête ${rA.peak.toFixed(3)} / vélocité 25 crête ${rB.peak.toFixed(3)}`); check(rB.peak < rA.peak * 0.4, 'vélocité fine audible');
    // --- export MIDI ---
    const sm = A.fromDef(BF.DEMOS[0]), order = A.expandChain(sm), mid = BF.makeMidi(sm, order), dv = new DataView(mid.buffer);
    const str4 = o => String.fromCharCode(mid[o], mid[o + 1], mid[o + 2], mid[o + 3]);
    let o = 14, ntr = dv.getUint16(10), on = { 9: 0, 2: 0, 0: 0, 1: 0 }, tempo = 0, okTr = true, notesBal = 0;
    for (let k = 0; k < ntr; k++) {
      if (str4(o) !== 'MTrk') { okTr = false; break; }
      const len = dv.getUint32(o + 4), end = o + 8 + len; let p = o + 8, run = 0;
      const vlq = () => { let v = 0, b; do { b = mid[p++]; v = (v << 7) | (b & 0x7f); } while (b & 0x80); return v; };
      while (p < end) {
        vlq(); let st0 = mid[p];
        if (st0 === 0xff) { const ty = mid[p + 1]; p += 2; const l = vlq(); if (ty === 0x51) tempo = (mid[p] << 16) | (mid[p + 1] << 8) | mid[p + 2]; p += l; continue; }
        if (st0 & 0x80) { run = st0; p++; } else st0 = run;
        const cmd = run & 0xf0, ch = run & 15;
        if (cmd === 0x90 || cmd === 0x80) { const vel = mid[p + 1]; p += 2; if (cmd === 0x90 && vel > 0) { on[ch] = (on[ch] || 0) + 1; notesBal++; } else notesBal--; }
        else if (cmd === 0xc0 || cmd === 0xd0) p += 1; else p += 2;
      }
      o = end;
    }
    const ce = BF.collectEvents(sm, order).ev, nd = ce.filter(e => e.k === 'd').length;
    log(`[MIDI] ${str4(0)} format ${dv.getUint16(8)}, ${ntr} pistes, ${dv.getUint16(12)} PPQ, tempo ${Math.round(60000000 / tempo)} BPM, notes batterie ${on[9]} (attendu ${nd}), 808 ${on[2]}, synthé ${on[0]}, basse ${on[1]}, notes ouvertes ${notesBal}`);
    check(str4(0) === 'MThd' && okTr && ntr >= 3 && dv.getUint16(12) === 480 && Math.round(60000000 / tempo) === sm.bpm && on[9] === nd && on[0] > 0 && notesBal === 0, 'export MIDI');
    // --- partage : vélocité fine, swing par piste, limiteur ---
    const s0 = A.fromDef(BF.DEMOS[2]); s0.pats[1].vl[0][0] = s0.pats[1].d[0][0] ? 77 : 0; s0.pats[1].d[3][5] = 2; s0.pats[1].vl[3][5] = 99; s0.mix[3].sw = 35; s0.lim = 0;
    const back = await A.decodeShare(await A.encodeShare(s0)); delete back._smpOmis;
    const same = JSON.stringify(back) === JSON.stringify(A.sanitize(s0));
    log(`[partage v3] vélocité ${back.pats[1].vl[3][5]}, swing piste ${back.mix[3].sw}, limiteur ${back.lim}, identique : ${same}`); check(same && back.pats[1].vl[3][5] === 99 && back.mix[3].sw === 35 && back.lim === 0, 'partage v3');
    const oldSt = JSON.parse(JSON.stringify(A.newState('house'))); oldSt.pats.forEach(P => delete P.vl); oldSt.mix.forEach(m => delete m.sw); delete oldSt.lim; oldSt.pats[0].d[0][0] = 2;
    const san = A.sanitize(oldSt); check(san.pats[0].vl[0].length === 32 && san.mix[0].sw === null && san.lim === 1 && BF.velOf(san.pats[0], 0, 0) === BF.VEL[2], 'ancien projet sans vélocité fine');
  }

  /* ---------- auto-test de l'interface ---------- */
  async function selfTest() {
    const L = m => { console.log('BFSELF ' + m); A.report('BFSELF ' + m); };
    const ptr = (el, type, x, y) => { const r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse', clientX: x != null ? x : r.left + r.width / 2, clientY: y != null ? y : r.top + r.height / 2, button: 0, buttons: 1 })); };
    const tap = el => { ptr(el, 'pointerdown'); ptr(el, 'pointerup'); };
    const center = el => { el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    let fails = 0;
    const ok = (c, m) => { if (!c) fails++; L((c ? 'OK   ' : 'FAIL ') + m); };
    const key = (type, code) => document.dispatchEvent(new KeyboardEvent(type, { code, key: code.replace('Key', '').toLowerCase(), bubbles: true }));
    const st = () => A.st, P = () => A.curPat();
    try {
      A.setVue('batterie'); A.selectPat(0);
      P().d[1].fill(0); P().d[2].fill(0); A.renderDrum();
      const cell = (t, s) => $(`#gridD .cell[data-t="${t}"][data-s="${s}"]`);
      tap(cell(1, 1)); ok(P().d[1][1] === 2, 'tap pose une note');
      tap(cell(1, 1)); ok(P().d[1][1] === 0, 're-tap enlève');
      ptr(cell(1, 1), 'pointerdown'); await wait(450); ptr(cell(1, 1), 'pointerup'); ok(P().d[1][1] === 3, 'appui long = accent');
      const [x, y] = center(cell(2, 3)); ptr(cell(2, 0), 'pointerdown'); ptr($('#gridD'), 'pointermove', x, y); ptr(cell(2, 3), 'pointerup', x, y);
      ok(P().d[2].slice(0, 4).every(v => v === 2), 'glisser peint 4 cases');
      A.undo(); ok(P().d[2][0] === 0, 'annuler'); A.redo(); ok(P().d[2][0] === 2, 'rétablir');
      // modes roll / proba / 808
      $('#modeSeg [data-m="roll"]').click(); tap(cell(3, 2)); tap(cell(3, 2));
      ok(P().d[3][2] && P().r[3][2] === 2 && cell(3, 2).dataset.lab.includes('×3'), 'mode roll ×3 (' + cell(3, 2).dataset.lab + ')');
      $('#modeSeg [data-m="proba"]').click(); tap(cell(3, 2)); ok(P().q[3][2] === 1 && cell(3, 2).dataset.lab.includes('75%'), 'mode proba 75%');
      $('#modeSeg [data-m="808"]').click(); P().d[9][4] = 0; tap(cell(9, 4));
      ok(!$('#sheet').hidden && P().d[9][4] === 2, 'mode 808 ouvre le choix de note');
      const nb = $$('#sheetCorps .n8').find(b => +b.dataset.n === 3 || +b.dataset.n === 2); nb.click(); $('#sheetCorps [data-a="glisse"]').click();
      ok(P().n8[4] === +nb.dataset.n && P().g8[4] === 1, '808 : note ' + nb.textContent + ' + glisse');
      $('#sheetCorps [data-a="ok"]').click(); ok($('#sheet').hidden, 'feuille 808 fermée');
      $('#modeSeg [data-m="notes"]').click();
      // feuille de piste : pan + envois
      ptr($('#gridD .lbl[data-t="0"]'), 'pointerdown');
      const inp = a => $(`#sheetCorps input[data-a="${a}"]`);
      inp('pan').value = -0.6; inp('pan').dispatchEvent(new Event('input', { bubbles: true }));
      inp('rv').value = 0.4; inp('rv').dispatchEvent(new Event('input', { bubbles: true }));
      ok(st().mix[0].pan === -0.6 && st().mix[0].rv === 0.4, 'panoramique et envoi réverb');
      ok(!!$('#sampleZone [data-s="mic"]'), 'zone « ta voix » présente');
      A.closeSheet();
      // 16 -> 32 : la 2e moitié modifiée est conservée
      $('#pasSeg [data-n="32"]').click();
      const Pc = P(), other = st().pats[3];
      A.setDrum(0, 20, 0); ok(Pc.h2 === 1, 'édition 2e moitié marquée');
      $('#pasSeg [data-n="16"]').click(); Pc.d[0][4] = 3; other.d[0][4] = 3;
      $('#pasSeg [data-n="32"]').click();
      ok(Pc.d[0][20] === 0 && other.d[0][20] === 3, '16→32 ne réécrit pas une 2e moitié modifiée');
      $('#pasSeg [data-n="16"]').click();
      // 8 motifs
      $$('#pats button')[7].click(); ok(st().cur === 7 && $$('#pats button').length === 8, '8 motifs (H)');
      A.selectPat(0);
      // mélodie : hauteur de la grille, arpège, accords, octave, clavier
      window.scrollTo(0, 0); A.setVue('melodie'); await wait(80);
      if (innerWidth >= 1000) { const rb = $('#roll').getBoundingClientRect(); ok(rb.bottom <= innerHeight + 2, `piano roll tient à l'écran (bas ${Math.round(rb.bottom)} / ${innerHeight})`); }
      const am = $('#arpMode'); am.value = '3'; am.dispatchEvent(new Event('change')); ok(st().arp.mode === 3, 'arpège aller-retour');
      am.value = '0'; am.dispatchEvent(new Event('change'));
      $('#progSel').value = '0'; $('#progGo').click(); ok(P().m.slice(0, 16).filter(v => v).length >= 12 && P().b[0], 'progression d\'accords remplie');
      $('#octPlus').click(); ok(st().oct.m === 1, 'octave +1'); $('#octMoins').click();
      key('keydown', 'KeyZ'); ok(A.held.size === 1 && $('#clavier .touche[data-r="0"]').classList.contains('down'), 'clavier ordinateur tient la note');
      key('keyup', 'KeyZ'); ok(A.held.size === 0, 'relâcher arrête la note');
      const tch = $('#clavier .touche[data-r="2"]'); ptr(tch, 'pointerdown'); ok(A.held.size === 1, 'touche écran tenue'); ptr(tch, 'pointerup'); ok(A.held.size === 0, 'touche écran relâchée');
      // pads tenus
      A.setVue('pads'); $('#banqueSeg [data-b="notes"]').click();
      ptr($('#pads .pad'), 'pointerdown'); ok(A.held.size === 1, 'pad note tenu'); await wait(200); ptr($('#pads .pad'), 'pointerup'); ok(A.held.size === 0, 'pad note relâché');
      $('#banqueSeg [data-b="bat"]').click();
      // enregistrement live au clavier (sans décompte)
      A.setVue('melodie'); st().countIn = 0; P().m.fill(0); P().mt.fill(0); A.renderRoll();
      A.toggleRec(); await wait(400);
      key('keydown', 'KeyC'); await wait(600); key('keyup', 'KeyC'); await wait(50);
      const recN = P().m.filter(v => v & 4).length, cnt = st().pats.reduce((a, Q) => a + Q.m.filter(v => v & 4).length, 0);
      ok(cnt >= 2, `note jouée en live enregistrée et tenue (${cnt} pas)`);
      A.stop(); ok(!A.ui.rec, 'stop arrête l\'enregistrement');
      // décompte
      st().countIn = 1; A.toggleRec(); ok(A.pl.pre > 0, 'décompte avant enregistrement');
      const tD = performance.now(); while ($('#decompteAff').hidden && performance.now() - tD < 1500) await wait(20);
      ok(!$('#decompteAff').hidden, `décompte affiché (${$('#decompteAff').textContent}) après ${Math.round(performance.now() - tD)} ms · latence sortie ${Math.round((A.ctx.outputLatency || 0) * 1000)} ms, base ${Math.round((A.ctx.baseLatency || 0) * 1000)} ms`); A.stop();
      // automation du filtre
      A.setVue(innerWidth >= 1000 ? 'batterie' : 'effets'); P().fa.fill(-1);
      $('#autoRec').click(); ok(A.pl.on, 'Auto lance la lecture');
      const xyEl = $('#xy'), r = xyEl.getBoundingClientRect();
      xyEl.scrollIntoView({ block: 'center' });
      const r2 = xyEl.getBoundingClientRect();
      ptr(xyEl, 'pointerdown', r2.left + 10, r2.top + r2.height / 2);
      for (let k = 0; k < 8; k++) { await wait(90); ptr(xyEl, 'pointermove', r2.left + 10 + k * 8, r2.top + r2.height / 2); }
      ptr(xyEl, 'pointerup'); await wait(500);
      const autoN = st().pats.reduce((a, Q) => a + Q.fa.filter(v => v >= 0).length, 0);
      ok(autoN >= 3, `automation enregistrée (${autoN} pas)`);
      $('#autoRec').click(); A.stop();
      ok($$('#autoLane i.lp,#autoLane i.hp').length > 0 || st().cur !== A.pl.curPat, 'automation visible');
      // métronome
      $('#metro').click(); ok(st().metro === 1, 'métronome'); $('#metro').click();
      // frise
      A.setVue('projet'); st().chain = [{ p: 0, n: 1 }, { p: 1, n: 1 }, { p: 2, n: 1 }]; A.updChain();
      const blks = () => $$('#timeline .blk');
      const b0 = blks()[0], last = blks()[2]; last.scrollIntoView({ block: 'center' });
      const lr = last.getBoundingClientRect(), b0r = b0.getBoundingClientRect();
      ptr(b0, 'pointerdown', b0r.left + 5, b0r.top + 10); ptr($('#timeline'), 'pointermove', b0r.left + 30, b0r.top + 10); ptr($('#timeline'), 'pointermove', lr.right - 3, lr.top + lr.height / 2); ptr($('#timeline'), 'pointerup', lr.right - 3, lr.top + lr.height / 2);
      ok(st().chain.map(c => c.p).join('') === '120', 'glisser réordonne la frise (' + st().chain.map(c => A.LETTRES[c.p]).join('') + ')');
      tap(blks()[0]); ok(A.ui.tlSel === 0 && !$('#tlCtrl').hidden, 'bloc sélectionné');
      $('#tlCtrl [data-a="plus"]').click(); $('#tlCtrl [data-a="plus"]').click(); ok(st().chain[0].n === 3, 'répétitions ×3');
      ok(A.expandChain(st()).length === 5, 'chaîne dépliée');
      // concert, tuto, aide
      A.openConcert(); await wait(200); ok(A.concertOn && !$('#concert').hidden, 'mode concert ouvert');
      document.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true })); ok(!A.concertOn, 'Échap ferme le concert');
      A.showTuto(0); ok(!$('#tuto').hidden, 'tutoriel affiché');
      for (let k = 0; k < 5; k++) $('#tutoSuiv').click();
      ok($('#tuto').hidden, 'tutoriel terminé');
      $('#btnAide').click(); ok(!$('#sheet').hidden && $('#sheetCorps').textContent.includes('Raccourcis'), 'aide ouverte'); A.closeSheet();
      // son perso (fichier simulé)
      const sr = 44100, oc = new OfflineAudioContext(1, sr / 2, sr), b = oc.createBuffer(1, sr / 2, sr), d = b.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = i > 2000 ? Math.sin(i / 20) * Math.exp(-i / 8000) * 0.5 : 0;
      await A.assignSample(1, BF.encodeWav(b, 1), 'Test');
      ok(st().mix[1].smp && BF.SAMPLES[st().mix[1].smp.id] && st().mix[1].smp.a > 0, 'son perso assigné + coupe auto (début ' + st().mix[1].smp.a.toFixed(3) + ')');
      A.setVue('batterie'); ptr($('#gridD .lbl[data-t="1"]'), 'pointerdown'); ok(!!$('#sampleZone canvas'), 'forme d\'onde du son perso'); A.closeSheet();
      const code = await A.encodeShare(st()), back = await A.decodeShare(code);
      ok(back._smpOmis && !back.mix[1].smp, 'lien : son perso signalé comme non inclus');
      // enregistrement de perf
      A.togglePerf(); await wait(700); ok(A.perfActive(), 'enregistrement de perf démarré');
      A.togglePerf(); await wait(400); ok(!A.perfActive(), 'perf arrêtée'); A.stop();
      // démos
      for (let i = 0; i < BF.DEMOS.length; i++) A.loadDemo(i, false);
      ok(st().nom === BF.DEMOS[BF.DEMOS.length - 1].nom, 'chargement des ' + BF.DEMOS.length + ' démos');
      await proSelfTest(ok, ptr, key);
      L('FIN · ' + fails + ' échec(s)');
    } catch (e) { L('EXCEPTION ' + e.message + ' ' + e.stack); }
  }

  /* ---------- auto-test des fonctions pro (interface) ---------- */
  async function proSelfTest(ok, ptr, key) {
    const st = () => A.st, P = () => A.curPat();
    const kd = (k, o) => document.dispatchEvent(new KeyboardEvent('keydown', Object.assign({ key: k, code: o && o.code || '', bubbles: true, cancelable: true }, o || {})));
    A.closeSheet(); A.stop(); A.loadDemo(0, false);
    document.activeElement && document.activeElement.blur && document.activeElement.blur();
    // curseur clavier
    A.setVue('batterie'); A.selectPat(0); A.ui.kc = null; A.ui.selT = 0; A.ui.page = 0;
    const cleanRow = 7; P().d[cleanRow].fill(0); P().vl[cleanRow].fill(0); A.renderDrum();
    kd('ArrowRight'); ok(A.ui.kc && !!$('#gridD .cell.kc'), 'flèche : curseur affiché dans la grille');
    for (let k = 0; k < 7; k++) kd('ArrowDown');
    ok(A.ui.kc.t === cleanRow + 0 || A.ui.kc.t === 7, 'flèches ↓ : piste ' + A.ui.kc.t);
    A.ui.kc = { t: cleanRow, s: 2 }; A.drawCursor();
    kd('Enter'); ok(P().d[cleanRow][2] === 2, 'Entrée pose un son');
    const v0 = Math.round(BF.velOf(P(), cleanRow, 2) * 127);
    kd('ArrowUp', { shiftKey: true }); kd('ArrowUp', { shiftKey: true });
    const v1 = P().vl[cleanRow][2]; ok(v1 === Math.min(127, v0 + 16), `Maj+↑ : vélocité ${v0} → ${v1}`);
    ok(($('#annonce').textContent || '').includes('pas 3'), 'annonce pour lecteur d\'écran : « ' + $('#annonce').textContent + ' »');
    kd('Enter', { shiftKey: true }); ok(P().d[cleanRow][2] === 3 && !P().vl[cleanRow][2], 'Maj+Entrée = accent');
    kd('ArrowRight', { shiftKey: true }); ok(P().d[cleanRow][3] === 3 && !P().d[cleanRow][2], 'Maj+→ décale la piste');
    kd('Delete'); ok(P().d[cleanRow][3] === 0, 'Suppr efface le pas');
    A.undo(); ok(P().d[cleanRow][3] === 3, 'annuler après Suppr');
    // bande de vélocité
    A.ui.selT = cleanRow; A.renderVelLane();
    const bars = $('#velLane .vl-bars'), br = bars.getBoundingClientRect(), colW = br.width / A.ui.cols;
    bars.scrollIntoView({ block: 'center' });
    const br2 = bars.getBoundingClientRect();
    ptr(bars, 'pointerdown', br2.left + colW * 3.5, br2.top + 2); ptr(bars, 'pointerup', br2.left + colW * 3.5, br2.top + 2);
    const vTop = P().vl[cleanRow][3];
    ptr(bars, 'pointerdown', br2.left + colW * 3.5, br2.bottom - 3); ptr(bars, 'pointerup', br2.left + colW * 3.5, br2.bottom - 3);
    const vBot = P().vl[cleanRow][3];
    ok(vTop >= 120 && vBot <= 12 && P().d[cleanRow][3] === 1, `bande de vélocité : haut ${vTop}, bas ${vBot} (niveau ${P().d[cleanRow][3]})`);
    // copier / coller / dupliquer
    const ref = JSON.stringify(P());
    kd('c', { ctrlKey: true }); A.selectPat(7); st().pats[7] = A.emptyPat(); A.renderPatternChange();
    kd('v', { ctrlKey: true }); ok(JSON.stringify(st().pats[7]) === ref, 'Ctrl+C / Ctrl+V : motif A collé dans H');
    A.selectPat(0); A.ui.kc = { t: 0, s: 0 };
    kd('C', { ctrlKey: true, shiftKey: true }); A.ui.kc = { t: cleanRow, s: 0 }; kd('v', { ctrlKey: true });
    ok(P().d[cleanRow].join('') === P().d[0].join(''), 'Ctrl+Maj+C : piste kick copiée sur ' + A.trackName(cleanRow, true));
    for (let k = 4; k < 7; k++) st().pats[k] = A.emptyPat();
    A.selectPat(3); kd('d', { ctrlKey: true }); ok(st().cur === 4 && JSON.stringify(st().pats[4]) === JSON.stringify(st().pats[3]), 'Ctrl+D duplique vers le motif libre suivant (E)');
    kd('PageDown'); ok(st().cur === 5, 'Page↓ = motif suivant');
    A.selectPat(0); A.ui.kc = null;
    // état vide
    A.selectPat(6); ok(!$('#videD').hidden, 'motif vide : message d\'aide affiché'); A.selectPat(0); ok($('#videD').hidden, 'motif rempli : message caché');
    // Ctrl+S, ?, Ctrl+E
    const nList = (A.lsGet('beatforge.projets', []) || []).length; st().nom = 'Test raccourci ' + Date.now();
    kd('s', { ctrlKey: true }); ok((A.lsGet('beatforge.projets', []) || []).length === nList + 1, 'Ctrl+S sauvegarde le projet');
    kd('?'); ok(!$('#sheet').hidden && $('#sheetTitre').textContent.includes('Raccourcis') && $$('#sheetCorps kbd').length > 30, 'touche ? : aide des raccourcis (' + $$('#sheetCorps tr').length + ' lignes)');
    kd('Escape'); ok($('#sheet').hidden, 'Échap ferme l\'aide');
    kd('e', { ctrlKey: true }); ok(!$('#sheet').hidden && $$('#sheetCorps input[name="bits"]').length === 3 && $$('#sheetCorps input[name="sr"]').length === 2, 'Ctrl+E : fenêtre d\'export (formats et fréquences)');
    const r24 = $('#sheetCorps input[name="bits"][value="32"]'); r24.checked = true; r24.dispatchEvent(new Event('change', { bubbles: true }));
    ok(A.expOpts.bits === 32 && A.lsGet('beatforge.export', {}).bits === 32, 'choix 32 bits mémorisé');
    A.closeSheet();
    // Alt+4 = mixeur
    kd('4', { altKey: true, code: 'Digit4' }); ok(A.ui.vue === 'mixeur' && $$('#mixer .mx-strip').length === 13, 'Alt+4 : mixeur (12 pistes + master)');
    const fader = $('#mixer .mx-strip[data-i="2"] .mx-fader'); fader.value = 0.5; fader.dispatchEvent(new Event('input', { bubbles: true }));
    ok(st().mix[2].v === 0.5 && $('#mixer .mx-strip[data-i="2"] .mx-db').textContent.includes('-6.0'), 'fader du mixeur (−6,0 dB)');
    const swSel = $('#mixer .mx-strip[data-i="3"] select[data-a="sw"]'); swSel.value = '30'; swSel.dispatchEvent(new Event('change', { bubbles: true }));
    ok(st().mix[3].sw === 30, 'swing par piste depuis le mixeur');
    $('#mixer .mx-strip[data-i="1"] [data-a="m"]').click(); ok(st().mix[1].m === 1 && $('#mixer .mx-strip[data-i="1"] [data-a="m"]').getAttribute('aria-pressed') === 'true', 'muet depuis le mixeur');
    $('#mixer .mx-strip[data-i="1"] [data-a="m"]').click();
    const limBox = $('#mixer [data-a="lim"]'); limBox.checked = false; limBox.dispatchEvent(new Event('change', { bubbles: true }));
    ok(st().lim === 0 && (!A.E || A.E.limOn === false), 'limiteur master coupé'); limBox.checked = true; limBox.dispatchEvent(new Event('change', { bubbles: true }));
    ok(st().lim === 1 && (!A.E || A.E.limOn === true), 'limiteur master remis');
    ok(!!A.meter.mode, 'vumètre master branché (' + A.meter.mode + ')');
    // MIDI simulé
    A.ensureAudio();
    const hits = []; const od = A.E.drum.bind(A.E); A.E.drum = (i, t, v, o) => { hits.push([i, v]); return od(i, t, v, o); };
    A.setVue('batterie');
    A.midiMessage([0x99, 38, 127]); A.midiMessage([0x90, 36, 64]); A.midiMessage([0x80, 36, 0]);
    ok(hits.length === 2 && hits[0][0] === 1 && hits[0][1] === 1 && hits[1][0] === 0 && Math.abs(hits[1][1] - 64 / 127) < 1e-6, 'MIDI : canal 10 GM (caisse) + note 36 = pad kick, avec vélocité');
    A.E.drum = od;
    A.setVue('melodie'); A.midiMessage([0x90, 64, 100]); ok(A.held.size === 1, 'MIDI : note jouée sur la mélodie (dans la gamme)');
    A.midiMessage([0x90, 64, 0]); ok(A.held.size === 0, 'MIDI : note relâchée (vélocité 0)');
    A.midi.follow = true; A.setBpm(120);
    for (let k = 0; k < 49; k++) A.midiMessage([0xf8], 1000 + k * 25); // 25 ms entre impulsions = 100 BPM
    ok(st().bpm === 100, 'horloge MIDI : tempo suivi (' + st().bpm + ' BPM)');
    A.midiMessage([0xfa]); ok(A.pl.on, 'MIDI Start lance la lecture'); A.midiMessage([0xfc]); ok(!A.pl.on, 'MIDI Stop arrête');
    A.midi.follow = false;
    A.midiMessage([0xb0, 1, 0]); ok(st().fx.fx === 0, 'CC1 pilote le filtre DJ'); st().fx.fx = 0.5; A.placePuck(); if (A.E) A.E.setFilter(0.5, st().fx.fy);
    // glisser-déposer d'un son sur une ligne
    A.setVue('batterie'); st().mix[6].smp = null; A.renderDrum();
    const sr = 44100, oc = new OfflineAudioContext(1, sr / 4, sr), b = oc.createBuffer(1, sr / 4, sr), d = b.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.sin(i / 9) * Math.exp(-i / 3000) * 0.6;
    const file = new File([BF.encodeWav(b, 1, 16)], 'Mon clap.wav', { type: 'audio/wav' });
    const rowCell = $('#gridD .cell[data-t="6"][data-s="1"]'); rowCell.scrollIntoView({ block: 'center' });
    const rr = rowCell.getBoundingClientRect(), dt = new DataTransfer(); dt.items.add(file);
    document.dispatchEvent(new DragEvent('dragenter', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: rr.left + 3, clientY: rr.top + 3 }));
    ok(!$('#depot').hidden, 'glisser : zone de dépôt affichée');
    rowCell.dispatchEvent(new DragEvent('drop', { bubbles: true, cancelable: true, dataTransfer: dt, clientX: rr.left + 3, clientY: rr.top + 3 }));
    for (let k = 0; k < 30 && !st().mix[6].smp; k++) await wait(100);
    ok(st().mix[6].smp && st().mix[6].smp.nom === 'Mon clap' && $('#depot').hidden, 'déposer un WAV sur la ligne ' + BF.TRACKS[6].nom + ' remplace son son');
    // fichier projet
    const proj = new File([JSON.stringify({ app: 'BeatForge', format: 1, etat: Object.assign(A.newState('lofi'), { nom: 'Projet fichier' }) })], 'x.beatforge.json', { type: 'application/json' });
    await A.openProjectFile(proj); ok(st().nom === 'Projet fichier' && st().kit === 'lofi', 'ouvrir un projet .json');
    // sauvegardes automatiques
    const okSnap = await A.autoSnapshot(true), list = await A.idbAuto.list();
    ok(okSnap && list.length >= 1 && list[0].nom === 'Projet fichier', 'sauvegarde automatique dans IndexedDB (' + list.length + ')');
    A.setVue('projet'); await wait(150); st().nom = 'Modifié';
    const rb = $('#listeAuto button'); rb && rb.click(); ok(st().nom === 'Projet fichier', 'restaurer une sauvegarde automatique');
    ok(!!$('#midiBox button, #midiBox select'), 'carte MIDI affichée');
    // export MIDI depuis l'interface
    const bytes = A.exportMidi(); ok(bytes && bytes[0] === 0x4d && bytes[1] === 0x54, 'bouton export MIDI (' + bytes.length + ' octets)');
    A.setVue('batterie');
  }

  if (A.params.has('test')) runTests();
  if (A.params.has('selftest')) setTimeout(selfTest, 400);
})();
