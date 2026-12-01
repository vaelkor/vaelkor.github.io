/* BeatForge — tests automatiques (chargé seulement avec ?test=1 ou ?selftest=1) */
(function () {
  'use strict';
  const BF = window.BF, A = BF.A, { $, $$ } = A;
  const wait = ms => new Promise(r => setTimeout(r, ms));
  const f3 = x => x.toFixed(3);

  /* ---------- tests audio ---------- */
  async function runTests() {
    const out = [], pre = document.createElement('pre'); pre.id = 'testOut'; pre.className = 'test-out'; document.body.appendChild(pre);
    const log = s => { console.log('BFTEST ' + s); out.push(s); pre.textContent = out.join('\n'); };
    const bad = [];
    const check = (c, m) => { if (!c) bad.push(m); };
    const one = async (s, opts) => BF.stats((await BF.renderSong(s, Object.assign({ order: [0], tail: 0.6 }, opts || {}))).buf);
    try {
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
      log(`[roll] rms sans ${f3(rA.rms)} / avec ×4 ${f3(rB.rms)}`); check(rB.rms > rA.rms * 1.4, 'roll');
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
      log(bad.length ? 'PROBLÈMES : ' + bad.join(' ; ') : 'TOUT EST OK');
      log('TEST TERMINÉ');
      document.title = bad.length ? 'TEST PROBLÈMES' : 'TEST OK';
    } catch (e) { log('ÉCHEC : ' + e.message + '\n' + e.stack); document.title = 'TEST ÉCHEC'; }
  }

  /* ---------- auto-test de l'interface ---------- */
  async function selfTest() {
    const L = m => console.log('BFSELF ' + m);
    const ptr = (el, type, x, y) => { const r = el.getBoundingClientRect(); el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'mouse', clientX: x != null ? x : r.left + r.width / 2, clientY: y != null ? y : r.top + r.height / 2, button: 0, buttons: 1 })); };
    const tap = el => { ptr(el, 'pointerdown'); ptr(el, 'pointerup'); };
    const center = el => { el.scrollIntoView({ block: 'center' }); const r = el.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; };
    const ok = (c, m) => L((c ? 'OK   ' : 'FAIL ') + m);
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
      st().countIn = 1; A.toggleRec(); ok(A.pl.pre > 0, 'décompte avant enregistrement'); await wait(150);
      ok(!$('#decompteAff').hidden, 'décompte affiché (' + $('#decompteAff').textContent + ')'); A.stop();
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
      L('FIN');
    } catch (e) { L('EXCEPTION ' + e.message + ' ' + e.stack); }
  }

  if (A.params.has('test')) runTests();
  if (A.params.has('selftest')) setTimeout(selfTest, 400);
})();
