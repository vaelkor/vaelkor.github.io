/* Maison nette — appli (interface + synchro Supabase) */
(function () {
  'use strict';
  const R = window.Recur;
  const SB_URL = 'https://zwuurzdrehuuzwaziulj.supabase.co';
  const SB_CLE = 'sb_publishable_15Ps6IuvltZlE6BoKYG8sg_M6VIAFkq';
  const $ = s => document.querySelector(s);
  const esc = v => String(v == null ? '' : v).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const uid = () => Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-4);
  const COULEURS = ['#0ea5a4', '#6366f1', '#f59e0b', '#ec4899', '#22c55e', '#ef4444', '#3b82f6', '#a855f7', '#f97316', '#64748b'];
  const EMOJIS_P = ['🙂', '😎', '🦊', '🐱', '🐶', '🐼', '🦁', '🐸', '🐵', '🦄', '🐰', '🐻', '👩', '👨', '👧', '👦', '👵', '👴', '🐺', '🧛', '🧛‍♀️', '🧟', '🧙', '🧙‍♀️', '🧚', '🧜', '🧞', '🦸', '🦹', '🥷', '🤴', '👸', '🤖', '👽', '👻', '💀', '🎃', '😈', '👹', '🤡', '🤠', '🥳', '🤓', '😇', '🥶', '🤯', '😴', '🤩', '😺', '😼', '🐯', '🐮', '🐷', '🐨', '🐹', '🐭', '🐔', '🐧', '🐦', '🦅', '🦉', '🦇', '🐝', '🦋', '🐞', '🐢', '🐍', '🦎', '🦖', '🐉', '🐙', '🦑', '🦈', '🐬', '🐳', '🐟', '🦀', '🦓', '🦒', '🐘', '🦏', '🦛', '🐪', '🦘', '🦥', '🦦', '🦨', '🦡', '🐿️', '🦔', '🐾', '🌵', '🌻', '🌙', '⭐', '🔥', '⚡', '❄️', '🌈', '🍕', '🍔', '🍩', '🍪', '🍓', '🍉', '⚽', '🏀', '🎮', '🎸', '🎧', '🚀', '🏍️', '🛹', '👑', '💎', '🗡️', '🛡️', '🏹'];
  const EMOJIS_PIECE = ['🍳', '🛋️', '🛁', '🛏️', '🚽', '🚪', '🌳', '🧺', '🧸', '💻', '🚗', '🐾', '🪴', '🏠', '🧹', '📦'];
  const PIECES_DEF = [['Cuisine', '🍳'], ['Salon', '🛋️'], ['Salle de bain', '🛁'], ['Chambres', '🛏️'], ['Toilettes', '🚽'], ['Entrée', '🚪'], ['Extérieur', '🌳'], ['Linge', '🧺']];
  const MODELES = [
    { nom: 'Sortir les poubelles', piece: 'Extérieur', rep: { type: 'semaines', n: 1, jours: [1, 4] }, duree: 5 },
    { nom: 'Vider le lave-vaisselle', piece: 'Cuisine', rep: { type: 'jours', n: 1 }, duree: 10 },
    { nom: 'Mettre la table', piece: 'Cuisine', rep: { type: 'jours', n: 1 }, duree: 5, heure: '19:30' },
    { nom: 'Passer l\'aspirateur', piece: 'Salon', rep: { type: 'semaines', n: 1, jours: [6] }, duree: 30 },
    { nom: 'Passer la serpillière', piece: 'Salon', rep: { type: 'semaines', n: 2, jours: [6] }, duree: 30 },
    { nom: 'Passer le balai', piece: 'Entrée', rep: { type: 'mois_nieme', n: 1, niemes: [3], joursSem: [4] }, duree: 15 },
    { nom: 'Nettoyer la salle de bain', piece: 'Salle de bain', rep: { type: 'semaines', n: 1, jours: [0] }, duree: 30 },
    { nom: 'Nettoyer les toilettes', piece: 'Toilettes', rep: { type: 'jours', n: 3 }, duree: 10 },
    { nom: 'Faire une lessive', piece: 'Linge', rep: { type: 'semaines', n: 1, jours: [3, 6] }, duree: 15 },
    { nom: 'Étendre le linge', piece: 'Linge', rep: { type: 'suite', n: 0 }, source: 'Faire une lessive', duree: 10 },
    { nom: 'Changer les draps', piece: 'Chambres', rep: { type: 'apres', n: 14 }, duree: 20 },
    { nom: 'Ranger sa chambre', piece: 'Chambres', rep: { type: 'semaines', n: 1, jours: [3] }, duree: 20 },
    { nom: 'Nettoyer le frigo', piece: 'Cuisine', rep: { type: 'mois_nieme', n: 1, niemes: [1], joursSem: [0] }, duree: 30 },
    { nom: 'Arroser les plantes', piece: 'Salon', rep: { type: 'jours', n: 3 }, duree: 5 },
    { nom: 'Nettoyer les vitres', piece: 'Salon', rep: { type: 'mois_jour', n: 3, joursMois: [1] }, duree: 45 },
    { nom: 'Détartrer la bouilloire', piece: 'Cuisine', rep: { type: 'mois_nieme', n: 1, niemes: [-1], joursSem: [6] }, duree: 10 },
  ];
  const DUREES = [0, 5, 10, 15, 20, 30, 45, 60, 90, 120];
  const TYPES = [['une', 'Une fois'], ['jours', 'Tous les X jours'], ['semaines', 'Semaines'], ['mois_jour', 'Mois (date)'], ['mois_nieme', 'Mois (ex. 3e jeudi)'], ['ans', 'Chaque année'], ['apres', 'Après la dernière fois'], ['suite', 'Après une autre tâche']];
  const ORDRE_JS = [0, 1, 2, 3, 4, 5, 6];         // semaines du dimanche au samedi
  const MOIS_C = ['janv.', 'févr.', 'mars', 'avr.', 'mai', 'juin', 'juil.', 'août', 'sept.', 'oct.', 'nov.', 'déc.'];
  const LETTRE_JS = { 1: 'L', 2: 'M', 3: 'M', 4: 'J', 5: 'V', 6: 'S', 0: 'D' };

  /* ---------- état ---------- */
  const S = {
    cle: null, foyer: { nom: 'Maison', personnes: [], pieces: [] }, taches: {}, faits: new Map(),
    file: [], onglet: 'jour', moi: '', filtre: 'tous', semaineDecal: 0, moisDecal: 0, jourMois: null, recherche: '',
    enLigne: true, envoi: false, chargeOk: false,
  };
  const lsGet = (k, d) => { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } };
  const lsSet = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { } };
  const cleFait = (t, j) => t + '|' + j;
  const aujd = () => R.aujourdhui();
  const dateLocaleISO = iso => { const d = new Date(iso); return R.deYmd(d.getFullYear(), d.getMonth(), d.getDate()); };

  function sauverCache() {
    if (!S.cle) return;
    lsSet('mn_cache_' + S.cle, { foyer: S.foyer, taches: S.taches, faits: [...S.faits.values()] });
    lsSet('mn_file_' + S.cle, S.file);
  }
  function chargerCache() {
    const c = lsGet('mn_cache_' + S.cle, null);
    S.file = lsGet('mn_file_' + S.cle, []);
    if (c) appliquerServeur(c, true);
  }
  function appliquerServeur(d, brut) {
    S.foyer = Object.assign({ nom: 'Maison', personnes: [], pieces: [] }, d.foyer || {});
    S.taches = {};
    if (brut) Object.assign(S.taches, d.taches || {});
    else (d.taches || []).forEach(x => { S.taches[x.id] = x.d; });
    S.faits = new Map();
    (d.faits || []).forEach(f => S.faits.set(cleFait(f.t, f.j), f));
    S.file.forEach(op => appliquerLocal(op));     // ce qui n'est pas encore envoyé reste visible
  }

  /* ---------- Supabase ---------- */
  async function rpc(fn, args) {
    const r = await fetch(SB_URL + '/rest/v1/rpc/' + fn, {
      method: 'POST', headers: { apikey: SB_CLE, 'Content-Type': 'application/json' }, body: JSON.stringify(args || {}),
    });
    const txt = await r.text();
    let j = null; try { j = txt ? JSON.parse(txt) : null; } catch (e) { }
    if (!r.ok) { const e = new Error((j && j.message) || ('Erreur ' + r.status)); e.statut = r.status; throw e; }
    return j;
  }
  function appliquerLocal(op) {
    const a = op.a;
    if (op.f === 'mn_tache_sauver') S.taches[a.p_id] = a.p_donnees;
    else if (op.f === 'mn_tache_suppr') { delete S.taches[a.p_id]; for (const k of [...S.faits.keys()]) if (k.startsWith(a.p_id + '|') || k.startsWith(a.p_id + MIDI + '|')) S.faits.delete(k); }
    else if (op.f === 'mn_foyer_sauver') S.foyer = a.p_donnees;
    else if (op.f === 'mn_marquer') {
      const k = cleFait(a.p_tache, a.p_jour);
      if (a.p_etat) S.faits.set(k, { t: a.p_tache, j: a.p_jour, e: a.p_etat, p: a.p_par, q: op.q });
      else S.faits.delete(k);
    }
  }
  function envoyer(f, a) {
    const op = { f, a, q: new Date().toISOString() };
    // une seule op en attente par cible : la dernière gagne
    const cible = o => o.f + '|' + (o.a.p_id || '') + '|' + (o.a.p_tache || '') + '|' + (o.a.p_jour || '');
    if (f !== 'mn_tache_suppr') S.file = S.file.filter(o => cible(o) !== cible(op));
    S.file.push(op);
    appliquerLocal(op);
    sauverCache();
    rendre();
    vider();
  }
  async function vider() {
    if (S.envoi || !S.cle) return;
    S.envoi = true;
    try {
      while (S.file.length) {
        const op = S.file[0];
        try { await rpc(op.f, Object.assign({ p_cle: S.cle }, op.a)); }
        catch (e) {
          if (e.statut && e.statut < 500 && e.statut !== 408 && e.statut !== 429) { console.warn('op refusée', op, e); toast('Un changement a été refusé : ' + e.message); }
          else throw e;
        }
        S.file.shift(); sauverCache();
      }
      etatSync(true);
    } catch (e) { etatSync(false); setTimeout(vider, 8000); }
    finally { S.envoi = false; }
  }
  async function charger(silencieux) {
    if (!S.cle) return;
    try {
      const d = await rpc('mn_charger', { p_cle: S.cle });
      appliquerServeur(d, false);
      S.chargeOk = true;
      setTimeout(verifierMoi, 50);
      sauverCache(); etatSync(true);
      if (!document.querySelector('.feuille:not([hidden]) input:focus, .feuille:not([hidden]) textarea:focus')) rendre();
      else rendreFond();
    } catch (e) {
      if (/introuvable/.test(e.message)) { quitter(true); toast('Ce foyer n\'existe plus ou le lien est faux.'); return; }
      etatSync(false);
      if (!silencieux) toast('Pas de connexion : je montre la dernière version enregistrée.');
    }
  }
  function etatSync(ok) {
    S.enLigne = ok;
    const el = $('#sync'); if (!el) return;
    el.classList.toggle('ko', !ok);
    $('#syncTxt').textContent = ok ? (S.file.length ? 'Envoi…' : 'Synchronisé') : 'Hors ligne · ' + (S.file.length ? S.file.length + ' changement(s) en attente' : 'lecture seule du cache');
  }

  /* ---------- calculs ---------- */
  const personne = id => S.foyer.personnes.find(p => p.id === id);
  const acteur = id => { const p = personne(id); return !!p && !p.spectateur; };   // spectateur = regarde seulement, ne fait pas de tâches
  const acteurs = () => S.foyer.personnes.filter(p => !p.spectateur);
  const piece = id => S.foyer.pieces.find(p => p.id === id);
  const tachesActives = () => Object.entries(S.taches).filter(([, t]) => !t.archive).map(([id, t]) => Object.assign({ id }, t));
  const faitsDe = (id, avecMidi) => { const r = []; for (const f of S.faits.values()) if (f.t === id || (avecMidi && f.t === id + MIDI)) r.push(Object.assign({ qj: f.q ? dateLocaleISO(f.q) : R.dn(f.j) }, f)); return r; };
  const typeDe = t => R.norm(t).type;
  /* Repas du midi : certains jours (ex. le week-end), la tâche se fait le midi ET le soir.
     Le « fait » du midi est enregistré sous l'id de la tâche + « ~m ». Sur un même jour : midi d'abord, puis soir. */
  const MIDI = '~m';
  const baseId = x => String(x).endsWith(MIDI) ? String(x).slice(0, -MIDI.length) : String(x);
  const fidDe = (t, m) => m === 'midi' ? t.id + MIDI : t.id;
  const avecMidi = t => !!(t.midi && t.midi.jours && t.midi.jours.length) && !['une', 'apres', 'suite'].includes(typeDe(t));
  const aMidi = (t, n) => avecMidi(t) && t.midi.jours.map(Number).includes(R.jourSem(n)) && (!t.midi.debut || n >= R.dn(t.midi.debut));
  const momentsDe = (t, n) => aMidi(t, n) ? ['midi', 'soir'] : [null];
  const momentDe = (fid, n) => { if (String(fid).endsWith(MIDI)) return 'midi'; const t = S.taches[fid]; return t && aMidi(Object.assign({ id: fid }, t), n) ? 'soir' : null; };
  const heureDe = e => e.m === 'midi' ? (e.t.heureMidi || '12:00') : (e.t.heure || '');
  function occSuite(t, a, b) {
    const r = R.norm(t), set = new Set();
    if (!r.source || !S.taches[r.source]) return [];
    for (const f of faitsDe(r.source)) if (f.e === 'fait') { const n = f.qj + r.n; if (n >= a && n <= b && R.estActif(t, n)) set.add(n); }
    return [...set].sort((x, y) => x - y);
  }
  const occ = (t, a, b) => typeDe(t) === 'suite' ? occSuite(t, a, b) : R.occurrences(t, a, b);
  function indexTour(t, n, m) {
    const q = t.qui || {}, ty = typeDe(t), soirApresMidi = m === 'soir' && aMidi(t, n);
    if (q.surFait) {                                  // le tour ne passe que quand c'est fait
      const auj = aujd(); let c = 0;
      for (const f of faitsDe(t.id, true)) if (f.e === 'fait' && (R.dn(f.j) < n || (soirApresMidi && f.t === t.id + MIDI && R.dn(f.j) === n))) c++;
      // prévision pour les jours à venir (sauf si la tâche n'est pas obligée à chaque fois : on garde la même personne)
      if (!t.facultatif) {
        if (n > auj && ty !== 'apres') for (const x of occ(t, auj, n - 1)) for (const mm of momentsDe(t, x)) if (!S.faits.get(cleFait(fidDe(t, mm), R.ds(x)))) c++;
        if (soirApresMidi && n >= auj && !S.faits.get(cleFait(t.id + MIDI, R.ds(n)))) c++;
      }
      return c;
    }
    if (ty === 'apres' || ty === 'suite') return faitsDe(t.id).length;
    let i = R.indexOcc(t, n);
    if (avecMidi(t)) { for (const x of occ(t, R.dn(t.debut), n - 1)) if (aMidi(t, x)) i++; if (soirApresMidi) i++; }
    return i;
  }
  function resumeT(t) {
    if (typeDe(t) !== 'suite') return R.resume(t);
    const src = S.taches[R.norm(t).source];
    return R.resume(Object.assign({}, t, { nomSource: src ? src.nom : 'tâche supprimée' }));
  }
  function qui(t, n, m) {
    const q = t.qui || { mode: 'aucun' };
    const ps = (q.personnes || []).filter(acteur);
    if (q.mode === 'tous') return { mode: 'tous' };
    if (!ps.length || q.mode === 'aucun') return { mode: 'aucun' };
    if (q.mode === 'personne') return { mode: 'personne', id: ps[0] };
    const idx = indexTour(t, n, m);
    return { mode: 'tour', id: ps[((idx + (q.decalage || 0)) % ps.length + ps.length) % ps.length], suivant: ps[((idx + 1 + (q.decalage || 0)) % ps.length + ps.length) % ps.length] };
  }
  /* éléments (tâche × jour) entre a et b */
  function elements(a, b) {
    const res = [];
    for (const t of tachesActives()) {
      if (R.norm(t).type === 'apres') {
        const due = R.prochaineApres(t, faitsDe(t.id).filter(f => f.j !== null));
        if (due !== null && due >= a && due <= b) res.push({ t, n: due });
        // les fois déjà faites dans la période restent visibles
        for (const f of faitsDe(t.id)) { const n = R.dn(f.j); if (n >= a && n <= b && n !== due) res.push({ t, n }); }
      } else for (const n of occ(t, a, b)) for (const m of momentsDe(t, n)) res.push({ t, n, m });
    }
    return res.map(e => Object.assign(e, { f: S.faits.get(cleFait(fidDe(e.t, e.m), R.ds(e.n))) || null }));
  }
  function enRetard() {
    const auj = aujd(), res = [];
    for (const t of tachesActives()) {
      if (t.facultatif) continue;                     // pas obligée à chaque fois : jamais en retard
      if (R.norm(t).type === 'apres') {
        const due = R.prochaineApres(t, faitsDe(t.id));
        if (due !== null && due < auj && !S.faits.get(cleFait(t.id, R.ds(due)))) res.push({ t, n: due, f: null });
        continue;
      }
      if (occ(t, auj, auj).length) continue;          // déjà prévue aujourd'hui
      const passes = occ(t, auj - 60, auj - 1);
      if (!passes.length) continue;
      const der = passes[passes.length - 1];
      for (const m of momentsDe(t, der)) if (!S.faits.get(cleFait(fidDe(t, m), R.ds(der)))) res.push({ t, n: der, m, f: null });
    }
    return res;
  }
  function filtrer(lst) {
    if (S.filtre === 'tous') return lst;
    return lst.filter(e => { const q = qui(e.t, e.n, e.m); return S.filtre === 'sans' ? q.mode === 'aucun' || q.mode === 'tous' : q.id === S.filtre || q.mode === 'tous'; });
  }
  const trier = lst => lst.sort((x, y) => x.n - y.n || (heureDe(x) || '99').localeCompare(heureDe(y) || '99') || x.t.nom.localeCompare(y.t.nom));
  /* prochaine fois pas encore faite : { n: jour, m: moment } */
  function prochaineOcc(t) {
    const auj = aujd();
    if (R.norm(t).type === 'apres') { const n = R.prochaineApres(t, faitsDe(t.id)); return n === null ? null : { n, m: null }; }
    for (const n of occ(t, auj, auj + 3700)) for (const m of momentsDe(t, n)) if (!S.faits.get(cleFait(fidDe(t, m), R.ds(n)))) return { n, m };
    return null;
  }
  function prochaine(t) { const p = prochaineOcc(t); return p ? p.n : null; }
  function libJour(n, court) {
    const d = n - aujd();
    if (d === 0) return 'aujourd\'hui';
    if (d === 1) return 'demain';
    if (d === -1) return 'hier';
    const [y, m, j] = R.ymd(n);
    const s = (court ? R.JOURS_COURTS : R.JOURS)[R.jourSem(n)] + ' ' + (j === 1 ? '1er' : j) + ' ' + (court ? MOIS_C[m] : R.MOIS[m]);
    return s + (y !== R.ymd(aujd())[0] ? ' ' + y : '');
  }
  const dateLongue = n => { const [, m, j] = R.ymd(n); return (j === 1 ? '1er' : j) + ' ' + R.MOIS[m]; };
  const deNom = nom => /^[aeiouyhàâéèêëîïôöûü]/i.test(nom) ? 'd’' : 'de ';
  const appareil = () => matchMedia('(pointer: coarse)').matches ? 'ce téléphone' : 'cet ordi';
  const majuscule = s => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---------- rendu ---------- */
  function avatar(id, petit) {
    const p = personne(id);
    if (!p) return '';
    return `<span class="ava${petit ? ' petit' : ''}" style="--c:${esc(p.couleur)}" title="${esc(p.nom)}">${esc(p.emoji || p.nom.charAt(0))}</span>`;
  }
  function badgeQui(q) {
    if (q.mode === 'tous') return '<span class="qui-tous" title="N\'importe qui">👥</span>';
    if (q.mode === 'aucun') return '';
    return avatar(q.id);
  }
  function ligne(e, opts = {}) {
    const t = e.t, pc = piece(t.piece), q = qui(t, e.n, e.m), etat = e.f ? e.f.e : '', fid = fidDe(t, e.m), h = heureDe(e);
    const bits = [];
    if (opts.date) bits.push(majuscule(libJour(e.n, true)));
    if (e.m) bits.push(e.m === 'midi' ? '☀️ midi' : '🌙 soir');
    if (pc) bits.push(esc(pc.emoji + ' ' + pc.nom));
    if (h) bits.push('🕒 ' + esc(h));
    if (t.duree) bits.push('⏱ ' + (t.duree >= 60 ? (t.duree / 60 + ' h').replace('.5 h', ' h 30') : t.duree + ' min'));
    if (etat === 'fait' && e.f.p && personne(e.f.p)) bits.push('fait par ' + esc(personne(e.f.p).nom));
    if (etat === 'saute') bits.push('sautée');
    return `<li class="el ${etat}${opts.retard ? ' retard' : ''}" data-act="occ" data-t="${esc(fid)}" data-n="${e.n}">
      <button class="coche" type="button" data-act="cocher" data-t="${esc(fid)}" data-n="${e.n}" aria-label="${etat === 'fait' ? 'Annuler' : 'Marquer comme fait'}">${etat === 'fait' ? '✓' : etat === 'saute' ? '↷' : ''}</button>
      <div class="el-txt"><b>${esc(t.nom)}</b><small>${bits.join(' · ')}</small></div>
      ${badgeQui(q)}
    </li>`;
  }
  function puces() {
    const ps = S.foyer.personnes;
    if (!ps.length) return '';
    return `<div class="puces">${[['tous', 'Tout le monde']].concat(acteurs().map(p => [p.id, (p.emoji ? p.emoji + ' ' : '') + p.nom])).concat([['sans', 'Pas attribuées']])
      .map(([id, lib]) => `<button type="button" class="puce${S.filtre === id ? ' on' : ''}" data-act="filtre" data-id="${esc(id)}">${esc(lib)}</button>`).join('')}</div>`;
  }
  const vide = (emoji, txt) => `<div class="vide"><span>${emoji}</span><p>${txt}</p></div>`;

  function vueJour() {
    const auj = aujd();
    const retard = trier(filtrer(enRetard()));
    const ajd = trier(filtrer(elements(auj, auj)));
    const afaire = ajd.filter(e => !e.f), finies = ajd.filter(e => e.f);
    // les tâches « pas obligées à chaque fois » (ex. lave-vaisselle) ne sont pas répétées pour chaque jour à venir
    const semaine = trier(filtrer(elements(auj + 1, auj + 7)).filter(e => !e.f && !e.t.facultatif));
    // tâches sans rien dans les 7 jours (ex. tous les mois) : leur prochaine date
    const dansSemaine = new Set(elements(auj, auj + 7).map(e => e.t.id));
    const plusTard = trier(filtrer(tachesActives().filter(t => !dansSemaine.has(t.id)).map(t => ({ t, n: prochaine(t), f: null })).filter(e => e.n !== null && e.n > auj + 7)));
    const total = ajd.length, nbF = finies.filter(e => e.f.e === 'fait').length;
    let h = `<div class="entete"><p class="sur">${esc(majuscule(R.JOURS[R.jourSem(auj)]))}</p><h2>${esc(dateLongue(auj))}</h2></div>`;
    h += puces();
    if (!Object.keys(S.taches).length) {
      return h + `<div class="vide grand"><span>🧽</span><p>Aucune tâche pour l'instant.</p><button class="btn" type="button" data-act="modeles">Choisir des tâches toutes prêtes</button><button class="btn sec" type="button" data-act="nouvelle">Créer ma tâche</button></div>`;
    }
    if (total) h += `<div class="avancee"><div class="barre"><i style="width:${Math.round(100 * finies.length / total)}%"></i></div><span>${finies.length} / ${total} réglée${total > 1 ? 's' : ''}${nbF !== finies.length ? ' (dont ' + (finies.length - nbF) + ' sautée' + (finies.length - nbF > 1 ? 's' : '') + ')' : ''}</span></div>`;
    if (retard.length) h += `<h3 class="titre-sec rouge">En retard</h3><ul class="liste">${retard.map(e => ligne(e, { date: true, retard: true })).join('')}</ul>`;
    h += `<h3 class="titre-sec">À faire aujourd'hui</h3>`;
    h += afaire.length ? `<ul class="liste">${afaire.map(e => ligne(e)).join('')}</ul>` : vide('🌿', total ? 'Tout est réglé pour aujourd\'hui.' : 'Rien de prévu aujourd\'hui.');
    if (finies.length) h += `<h3 class="titre-sec">Déjà fait</h3><ul class="liste">${finies.map(e => ligne(e)).join('')}</ul>`;
    if (semaine.length) {
      h += `<h3 class="titre-sec">Cette semaine</h3>`;
      for (let n = auj + 1; n <= auj + 7; n++) {
        const du = semaine.filter(e => e.n === n);
        if (du.length) h += `<p class="sous-jour">${esc(majuscule(libJour(n)))}</p><ul class="liste attenue">${du.map(e => ligne(e)).join('')}</ul>`;
      }
    }
    if (plusTard.length) h += `<h3 class="titre-sec">Plus tard</h3><ul class="liste attenue">${plusTard.map(e => ligne(e, { date: true })).join('')}</ul>`;
    return h;
  }

  function vueSemaine() {
    const auj = aujd();
    const debutSem = auj - R.jourSem(auj) + 7 * S.semaineDecal;
    const els = filtrer(elements(debutSem, debutSem + 6));
    const [, m1, j1] = R.ymd(debutSem), [, m2, j2] = R.ymd(debutSem + 6);
    let h = `<div class="nav-per"><button type="button" class="rond" data-act="sem" data-d="-1" aria-label="Semaine précédente">‹</button>
      <div><h2>Semaine du ${j1}${m1 !== m2 ? ' ' + R.MOIS[m1] : ''} au ${j2} ${R.MOIS[m2]}</h2>${S.semaineDecal ? '<button type="button" class="lien" data-act="sem" data-d="0">Revenir à cette semaine</button>' : '<p class="sur">Cette semaine</p>'}</div>
      <button type="button" class="rond" data-act="sem" data-d="1" aria-label="Semaine suivante">›</button></div>`;
    h += puces();
    for (let n = debutSem; n < debutSem + 7; n++) {
      const du = trier(els.filter(e => e.n === n));
      const tot = du.reduce((s, e) => s + (+e.t.duree || 0), 0);
      h += `<div class="jour-bloc${n === auj ? ' ajd' : ''}${n < auj ? ' passe' : ''}"><div class="jour-tete"><b>${esc(majuscule(R.JOURS[R.jourSem(n)]))} ${R.ymd(n)[2]}</b>${n === auj ? '<span class="tag">aujourd\'hui</span>' : ''}<small>${du.length ? du.length + ' tâche' + (du.length > 1 ? 's' : '') + (tot ? ' · ~' + (tot >= 60 ? Math.floor(tot / 60) + ' h ' + (tot % 60 ? String(tot % 60).padStart(2, '0') : '') : tot + ' min') : '') : 'libre'}</small></div>
        ${du.length ? `<ul class="liste">${du.map(e => ligne(e)).join('')}</ul>` : ''}</div>`;
    }
    return h;
  }

  function vueMois() {
    const auj = aujd(), [ya, ma] = R.ymd(auj);
    const k = ya * 12 + ma + S.moisDecal, y = Math.floor(k / 12), m = k % 12;
    const prem = R.deYmd(y, m, 1), nb = R.nbJoursMois(y, m), der = prem + nb - 1;
    const els = filtrer(elements(prem, der));
    if (S.jourMois === null || S.jourMois < prem || S.jourMois > der) S.jourMois = (auj >= prem && auj <= der) ? auj : prem;
    let h = `<div class="nav-per"><button type="button" class="rond" data-act="mois" data-d="-1" aria-label="Mois précédent">‹</button>
      <div><h2>${esc(majuscule(R.MOIS[m]))} ${y}</h2>${S.moisDecal ? '<button type="button" class="lien" data-act="mois" data-d="0">Revenir à ce mois</button>' : '<p class="sur">Ce mois-ci</p>'}</div>
      <button type="button" class="rond" data-act="mois" data-d="1" aria-label="Mois suivant">›</button></div>`;
    h += puces();
    h += '<div class="cal"><div class="cal-tete">' + ORDRE_JS.map(j => `<span>${LETTRE_JS[j]}</span>`).join('') + '</div><div class="cal-grille">';
    const dec = R.jourSem(prem);
    for (let i = 0; i < dec; i++) h += '<span class="cal-vide"></span>';
    for (let n = prem; n <= der; n++) {
      const du = els.filter(e => e.n === n), fin = du.filter(e => e.f).length;
      const pts = du.slice(0, 4).map(e => { const q = qui(e.t, e.n, e.m); const p = q.id ? personne(q.id) : null; return `<i class="${e.f ? 'ok' : ''}" style="${p ? '--c:' + esc(p.couleur) : ''}"></i>`; }).join('');
      h += `<button type="button" class="cal-j${n === auj ? ' ajd' : ''}${n === S.jourMois ? ' sel' : ''}${n < auj ? ' passe' : ''}${du.length && fin === du.length ? ' fini' : ''}" data-act="jourmois" data-n="${n}">
        <span>${n - prem + 1}</span><em>${pts}${du.length > 4 ? '<b>+' + (du.length - 4) + '</b>' : ''}</em></button>`;
    }
    h += '</div></div>';
    const du = trier(els.filter(e => e.n === S.jourMois));
    h += `<h3 class="titre-sec">${esc(majuscule(libJour(S.jourMois)))}</h3>`;
    h += du.length ? `<ul class="liste">${du.map(e => ligne(e)).join('')}</ul>` : vide('☕', 'Rien de prévu ce jour-là.');
    return h;
  }

  function vueTaches() {
    const toutes = Object.entries(S.taches).map(([id, t]) => Object.assign({ id }, t));
    const rq = S.recherche.trim().toLowerCase();
    const lst = toutes.filter(t => !rq || t.nom.toLowerCase().includes(rq)).sort((a, b) => a.nom.localeCompare(b.nom));
    let h = `<div class="entete"><h2>Toutes les tâches</h2><p class="sur">${toutes.length} tâche${toutes.length > 1 ? 's' : ''}</p></div>
      <div class="barre-outils"><input type="search" id="recherche" placeholder="Rechercher une tâche…" value="${esc(S.recherche)}"><button class="btn sec" type="button" data-act="modeles">Idées</button></div>`;
    if (!toutes.length) return h + vide('📋', 'Ajoute ta première tâche avec le bouton +, ou pioche dans les idées.');
    const groupes = new Map();
    for (const t of lst) { const k = t.archive ? '~archive' : (piece(t.piece) ? t.piece : '~sans'); if (!groupes.has(k)) groupes.set(k, []); groupes.get(k).push(t); }
    const ordre = S.foyer.pieces.map(p => p.id).concat(['~sans', '~archive']);
    for (const k of ordre) {
      const g = groupes.get(k); if (!g) continue;
      const pc = piece(k);
      h += `<h3 class="titre-sec">${k === '~archive' ? '⏸️ Désactivées' : k === '~sans' ? '🏠 Sans pièce' : esc(pc.emoji + ' ' + pc.nom)}</h3><ul class="liste cartes">`;
      for (const t of g) {
        const po = t.archive ? null : prochaineOcc(t), pro = po ? po.n : null, q = po ? qui(t, po.n, po.m) : { mode: (t.qui || {}).mode };
        const enPause = !t.archive && (t.pauses || []).some(p => p.du && p.au && aujd() >= R.dn(p.du) && aujd() <= R.dn(p.au));
        h += `<li class="carte" data-act="editer" data-t="${esc(t.id)}"><div class="el-txt"><b>${esc(t.nom)}</b>
          <small>${esc(resumeT(t))}${avecMidi(t) ? ' · midi et soir le ' + esc(t.midi.jours.map(j => R.JOURS_COURTS[j]).join(', ')) : ''}${t.heure ? ' · 🕒 ' + esc(t.heure) : ''}</small>
          <small class="pro">${t.archive ? 'Désactivée' : pro === null ? (typeDe(t) === 'suite' ? 'Arrivera quand l\'autre tâche sera faite' : 'Plus rien de prévu') : 'Prochaine fois : ' + esc(libJour(pro))}${enPause ? ' · <span class="tag">en pause</span>' : ''}${q.mode === 'tour' ? ' · chacun son tour' : ''}</small></div>${badgeQui(q)}</li>`;
      }
      h += '</ul>';
    }
    return h;
  }

  function lienPartage() { return location.origin + location.pathname + '#foyer=' + S.cle; }
  function vueReglages() {
    const f = S.foyer, th = lsGet('mn_theme', 'auto');
    let h = `<div class="entete"><h2>Réglages</h2></div>`;
    h += `<div class="bloc"><label class="champ"><span>Nom du foyer</span><input id="rNom" maxlength="40" value="${esc(f.nom)}"></label></div>`;
    h += `<div class="bloc"><div class="bloc-tete"><h3>Personnes</h3><button class="btn petit" type="button" data-act="ajPers">+ Ajouter</button></div>
      ${f.personnes.length ? '<ul class="liste-reg">' + f.personnes.map(p => `<li>${avatar(p.id)}<b>${esc(p.nom)}</b>${p.spectateur ? '<span class="tag">👀 regarde seulement</span>' : ''}<button type="button" class="lien" data-act="modPers" data-id="${esc(p.id)}">Modifier</button></li>`).join('') + '</ul>' : '<p class="aide">Ajoute les membres de la famille pour répartir les tâches (facultatif).</p>'}</div>`;
    h += `<div class="bloc"><div class="bloc-tete"><h3>Pièces</h3><button class="btn petit" type="button" data-act="ajPiece">+ Ajouter</button></div>
      <ul class="liste-reg">${f.pieces.map(p => `<li><span class="emo">${esc(p.emoji)}</span><b>${esc(p.nom)}</b><button type="button" class="lien" data-act="modPiece" data-id="${esc(p.id)}">Modifier</button></li>`).join('')}</ul></div>`;
    h += `<div class="bloc"><h3>Ce téléphone</h3>
      <label class="champ"><span>Qui utilise ${appareil()} ?</span><select id="rMoi"><option value="">Personne en particulier</option>${f.personnes.map(p => `<option value="${esc(p.id)}"${S.moi === p.id ? ' selected' : ''}>${esc(p.nom)}</option>`).join('')}</select></label>
      <p class="aide">Quand tu coches une tâche « n'importe qui », elle est notée à ton nom.</p>
      <label class="champ"><span>Thème</span><select id="rTheme"><option value="auto"${th === 'auto' ? ' selected' : ''}>Automatique</option><option value="clair"${th === 'clair' ? ' selected' : ''}>Clair</option><option value="sombre"${th === 'sombre' ? ' selected' : ''}>Sombre</option></select></label></div>`;
    h += `<div class="bloc"><h3>Partager avec la famille</h3>
      <p class="aide">Envoie ce lien aux autres : en l'ouvrant, ils rejoignent ce foyer et voient les mêmes tâches. <b>Toute personne qui a le lien peut modifier</b>, ne le publie pas.</p>
      <div class="partage"><input readonly id="rLien" value="${esc(lienPartage())}"><button class="btn" type="button" data-act="copier">Copier</button></div>
      ${navigator.share ? '<button class="btn sec" type="button" data-act="partager">Envoyer…</button>' : ''}</div>`;
    h += `<div class="bloc"><h3>Données</h3>
      <div class="rangee"><button class="btn sec" type="button" data-act="exporter">Télécharger une sauvegarde</button><button class="btn sec" type="button" data-act="modeles">Ajouter des tâches toutes prêtes</button></div>
      <button class="btn danger" type="button" data-act="quitter">Quitter ce foyer sur ce téléphone</button>
      <p class="aide">Quitter ne supprime rien : tu pourras revenir avec le lien.</p></div>`;
    h += `<p class="pied">Maison nette · fait par <a href="../../">vaelkor</a></p>`;
    return h;
  }

  function rendre() {
    if (!S.cle) return;
    rendreFond();
    const v = $('#vue');
    const y = window.scrollY;
    const actif = document.activeElement && document.activeElement.id;
    v.innerHTML = ({ jour: vueJour, semaine: vueSemaine, mois: vueMois, taches: vueTaches, reglages: vueReglages }[S.onglet])();
    window.scrollTo(0, y);
    if (actif === 'recherche') { const r = $('#recherche'); r.focus(); r.setSelectionRange(r.value.length, r.value.length); }
  }
  function rendreFond() {
    $('#nomFoyer').textContent = S.foyer.nom || 'Maison nette';
    document.title = (S.foyer.nom || 'Maison') + ' · Maison nette';
    const m = personne(S.moi);
    $('#btnMoi').innerHTML = m ? avatar(m.id) : '<span class="ava vide-ava">?</span>';
    document.querySelectorAll('#onglets button').forEach(b => b.classList.toggle('on', b.dataset.onglet === S.onglet));
    $('#fab').hidden = !(S.onglet === 'jour' || S.onglet === 'taches' || S.onglet === 'semaine' || S.onglet === 'mois');
    etatSync(S.enLigne);
  }

  /* ---------- feuilles (fenêtres) ---------- */
  let feuilleFermer = null;
  function ouvrir(html, onClose) {
    const f = $('#feuille');
    f.innerHTML = '<div class="poignee"></div>' + html;
    f.hidden = false; $('#voile').hidden = false;
    document.body.classList.add('fige');
    feuilleFermer = onClose || null;
    requestAnimationFrame(() => f.classList.add('ouverte'));
    const p = f.querySelector('[autofocus]'); if (p && matchMedia('(pointer:fine)').matches) p.focus();
  }
  function fermer() {
    const f = $('#feuille');
    if (f.hidden) return;
    f.classList.remove('ouverte'); f.hidden = true; $('#voile').hidden = true;
    document.body.classList.remove('fige');
    const cb = feuilleFermer; feuilleFermer = null; if (cb) cb();
    rendre();
    setTimeout(verifierMoi, 250);
  }
  function toast(t) { const el = $('#toast'); el.textContent = t; el.classList.add('vu'); clearTimeout(toast.h); toast.h = setTimeout(() => el.classList.remove('vu'), 3200); }

  /* action sur une occurrence */
  function feuilleOcc(fid, n) {
    const id = baseId(fid); if (!S.taches[id]) return;
    const t = Object.assign({ id }, S.taches[id]), m = momentDe(fid, n);
    const f = S.faits.get(cleFait(fid, R.ds(n))), q = qui(t, n, m), ps = acteurs();
    let h = `<h2>${esc(t.nom)}${m ? (m === 'midi' ? ' · ☀️ midi' : ' · 🌙 soir') : ''}</h2><p class="sous">${esc(majuscule(libJour(n)))} · ${esc(resumeT(t))}</p>`;
    if (q.mode === 'tour') h += `<p class="info">C'est le tour ${deNom(personne(q.id).nom)}<b>${esc(personne(q.id).nom)}</b>${q.suivant !== q.id ? ', puis ' + esc(personne(q.suivant).nom) : ''}${(t.qui || {}).surFait ? ' (le tour passe quand c\'est fait)' : ''}.</p>`;
    else if (q.mode === 'personne') h += `<p class="info">Tâche ${deNom(personne(q.id).nom)}<b>${esc(personne(q.id).nom)}</b>.</p>`;
    else if (q.mode === 'tous') h += `<p class="info">N'importe qui peut la faire.</p>`;
    if (t.note) h += `<p class="note">${esc(t.note)}</p>`;
    if (f) {
      h += `<p class="info">${f.e === 'fait' ? '✓ Faite' : '↷ Sautée'}${f.p && personne(f.p) ? ' par ' + esc(personne(f.p).nom) : ''}.</p>
        <button class="btn sec large" type="button" data-act="annulerOcc" data-t="${esc(fid)}" data-n="${n}">Annuler (remettre à faire)</button>`;
    } else {
      h += `<button class="btn large" type="button" data-act="faitPar" data-t="${esc(fid)}" data-n="${n}" data-p="">✓ C'est fait${(() => { const p = parDefaut(q); return p ? ' (' + esc(personne(p).nom) + ')' : ''; })()}</button>`;
      if (ps.length > 1) h += `<p class="sous">Fait par quelqu'un d'autre :</p><div class="rangee">${ps.map(p => `<button class="btn sec" type="button" data-act="faitPar" data-t="${esc(fid)}" data-n="${n}" data-p="${esc(p.id)}">${avatar(p.id, true)} ${esc(p.nom)}</button>`).join('')}</div>`;
      h += `<button class="btn sec large" type="button" data-act="sauter" data-t="${esc(fid)}" data-n="${n}">↷ Sauter cette fois</button>`;
    }
    h += `<button class="btn lien-btn large" type="button" data-act="editer" data-t="${esc(id)}">Modifier la tâche</button>`;
    ouvrir(h);
  }
  const parDefaut = q => (q.mode === 'tour' || q.mode === 'personne') ? q.id : (S.moi && acteur(S.moi) ? S.moi : null);
  function marquer(id, n, etat, par) {
    envoyer('mn_marquer', { p_tache: id, p_jour: R.ds(n), p_etat: etat, p_par: par || null });
  }

  /* ---------- éditeur de tâche ---------- */
  let E = null;   // brouillon
  function nouvelleTache(modele) {
    const d = { nom: '', piece: '', rep: { type: 'semaines', n: 1, jours: [R.jourSem(aujd())] }, debut: R.ds(aujd()), fin: '', pauses: [], qui: { mode: S.foyer.personnes.length ? 'tous' : 'aucun', personnes: [], decalage: 0 }, heure: '', duree: 0, note: '' };
    if (modele) {
      d.nom = modele.nom; d.rep = JSON.parse(JSON.stringify(modele.rep)); d.duree = modele.duree || 0; d.heure = modele.heure || '';
      const pc = S.foyer.pieces.find(p => p.nom === modele.piece); if (pc) d.piece = pc.id;
      if (modele.source) { const src = Object.entries(S.taches).find(([, x]) => x.nom === modele.source); d.rep.source = src ? src[0] : ''; }
    }
    return d;
  }
  function editer(id, modele) {
    const base = id ? JSON.parse(JSON.stringify(S.taches[id])) : nouvelleTache(modele);
    base.rep = Object.assign({}, R.norm(base));
    base.qui = Object.assign({ mode: 'aucun', personnes: [], decalage: 0 }, base.qui || {});
    base.pauses = base.pauses || [];
    E = { id: id || null, d: base, prochainPour: null };
    base.qui.personnes = base.qui.personnes.filter(acteur);
    const po = id ? prochaineOcc(Object.assign({ id }, base)) : null;
    if (id && base.qui.mode === 'tour' && po) E.prochainPour = qui(Object.assign({ id }, base), po.n, po.m).id;
    rendreEditeur();
  }
  const tog = (act, val, on, lib, extra = '') => `<button type="button" class="tg${on ? ' on' : ''}" data-act="${act}" data-v="${esc(val)}" ${extra}>${lib}</button>`;
  function rendreEditeur() {
    const d = E.d, r = d.rep, ps = acteurs();
    const nb = (lib1, libN) => `<label class="inline">${lib1} <input type="number" min="1" max="999" id="eN" value="${r.n}" inputmode="numeric"> ${libN}</label>`;
    let rep = '';
    switch (r.type) {
      case 'une': rep = `<p class="aide">Une seule fois, à la date de début.</p>`; break;
      case 'jours': rep = nb('Tous les', 'jour(s)') + `<div class="rangee raccourcis">${[[1, 'Tous les jours'], [2, 'Un jour sur deux'], [3, 'Tous les 3 jours']].map(([v, l]) => tog('nRapide', v, r.n === v, l)).join('')}</div>`; break;
      case 'semaines': rep = nb('Toutes les', 'semaine(s)') + `<div class="rangee raccourcis">${[[1, 'Chaque semaine'], [2, 'Une semaine sur deux'], [3, 'Toutes les 3 sem.'], [4, 'Toutes les 4 sem.']].map(([v, l]) => tog('nRapide', v, r.n === v, l)).join('')}</div>
        <p class="sous">Quels jours ?</p><div class="jours">${ORDRE_JS.map(j => tog('jourSem', j, r.jours.includes(j), R.JOURS_COURTS[j])).join('')}</div>`; break;
      case 'mois_jour': rep = nb('Tous les', 'mois') + `<p class="sous">Quel(s) jour(s) du mois ?</p><div class="grille-mois">${Array.from({ length: 31 }, (_, i) => tog('jourMois', i + 1, r.joursMois.includes(i + 1), i + 1)).join('')}${tog('jourMois', -1, r.joursMois.includes(-1), 'Dernier jour', 'style="grid-column:span 4"')}</div>
        <p class="aide">S'il n'y a pas de 31 (ou de 30, 29…) ce mois-là, la tâche n'a pas lieu. Pour la fin du mois, choisis « Dernier jour ».</p>`; break;
      case 'mois_nieme': rep = nb('Tous les', 'mois') + `<p class="sous">Le combientième ?</p><div class="jours">${[1, 2, 3, 4, 5, -1].map(v => tog('nieme', v, r.niemes.includes(v), v === -1 ? 'Dernier' : v === 1 ? '1er' : v + 'e')).join('')}</div>
        <p class="sous">Quel jour de la semaine ?</p><div class="jours">${ORDRE_JS.map(j => tog('jourSemN', j, r.joursSem.includes(j), R.JOURS_COURTS[j])).join('')}</div>`; break;
      case 'ans': rep = nb('Tous les', 'an(s)') + `<p class="aide">Chaque année à la même date que la date de début.</p>`; break;
      case 'suite': {
        const autres = Object.entries(S.taches).filter(([id]) => id !== E.id).sort((a, b) => a[1].nom.localeCompare(b[1].nom));
        rep = `<label class="champ"><span>Quand cette tâche-là est faite :</span><select id="eSource"><option value="">— choisir une tâche —</option>${autres.map(([id, x]) => `<option value="${esc(id)}"${r.source === id ? ' selected' : ''}>${esc(x.nom)}</option>`).join('')}</select></label>
          <label class="inline"><input type="number" min="0" max="999" id="eN" value="${r.n}" inputmode="numeric"> jour(s) après (0 = le jour même)</label>
          <div class="rangee raccourcis">${[[0, 'Le jour même'], [1, 'Le lendemain'], [2, '2 jours après'], [7, '1 semaine après']].map(([v, l]) => tog('nRapide', v, r.n === v, l)).join('')}</div>
          <p class="aide">Ex. « Étendre le linge » juste après « Faire une lessive ». La tâche apparaît chaque fois que l'autre est cochée « fait » (pas quand elle est sautée).</p>`;
        if (!autres.length) rep += `<p class="aide">Crée d'abord une autre tâche.</p>`;
        break;
      }
      case 'apres': rep = nb('', 'jour(s) après la dernière fois où c\'est fait') + `<p class="aide">Si c'est fait en retard, la prochaine fois est décalée d'autant. Pratique pour les draps, l'arrosage…</p>`; break;
    }
    const q = d.qui;
    let quiH = `<div class="segm">${[['aucun', 'Personne'], ['tous', 'N\'importe qui'], ['personne', 'Une personne'], ['tour', 'Chacun son tour']].map(([v, l]) => tog('quiMode', v, q.mode === v, l)).join('')}</div>`;
    if ((q.mode === 'personne' || q.mode === 'tour') && !ps.length) quiH += `<p class="aide">Ajoute d'abord des personnes dans Réglages.</p>`;
    else if (q.mode === 'personne') quiH += `<div class="rangee">${ps.map(p => tog('quiUn', p.id, q.personnes[0] === p.id, avatar(p.id, true) + ' ' + esc(p.nom))).join('')}</div>`;
    else if (q.mode === 'tour') {
      quiH += `<p class="sous">Qui participe ? (l'ordre = l'ordre où tu les touches)</p><div class="rangee">${ps.map(p => { const i = q.personnes.indexOf(p.id); return tog('quiTour', p.id, i >= 0, (i >= 0 ? '<em>' + (i + 1) + '</em>' : '') + avatar(p.id, true) + ' ' + esc(p.nom)); }).join('')}</div>`;
      quiH += `<label class="case"><input type="checkbox" id="eSurFait"${q.surFait ? ' checked' : ''}><span><b>Le tour passe seulement quand c'est fait</b><small>Si la personne ne l'a pas faite, c'est toujours son tour. Sinon, le tour change à chaque date.</small></span></label>`;
      if (q.personnes.length > 1) quiH += `<label class="champ"><span>La prochaine fois, c'est le tour de</span><select id="eProchain">${q.personnes.filter(acteur).map(id => `<option value="${esc(id)}"${E.prochainPour === id ? ' selected' : ''}>${esc(personne(id).nom)}</option>`).join('')}</select></label>`;
    }
    const mj = (d.midi && d.midi.jours) || [];
    const midiH = ['une', 'apres', 'suite'].includes(r.type) ? '' : `<div class="champ"><span>Repas du midi aussi</span>
      <div class="jours">${ORDRE_JS.map(j => tog('midiJour', j, mj.includes(j), R.JOURS_COURTS[j])).join('')}</div>
      <p class="aide">Les jours cochés (ex. sam et dim), la tâche est à faire <b>le midi et le soir</b>, et le tour change entre les deux.</p>
      ${mj.length ? `<label class="inline">Heure du midi <input type="time" id="eHeureMidi" value="${esc(d.heureMidi || '12:00')}"></label>` : ''}</div>`;
    const facH = `<label class="case"><input type="checkbox" id="eFacultatif"${d.facultatif ? ' checked' : ''}><span><b>Pas obligée à chaque fois</b><small>Jamais « en retard » : elle reste à faire tant que personne ne l'a cochée (ex. vider le lave-vaisselle quand il est plein).</small></span></label>`;
    const piecesH = `<div class="rangee">${tog('piece', '', !d.piece, '🏠 Aucune')}${S.foyer.pieces.map(p => tog('piece', p.id, d.piece === p.id, esc(p.emoji + ' ' + p.nom))).join('')}</div>`;
    const pausesH = d.pauses.map((p, i) => `<div class="pause"><label>Du <input type="date" data-pause="${i}" data-k="du" value="${esc(p.du)}"></label><label>au <input type="date" data-pause="${i}" data-k="au" value="${esc(p.au)}"></label><button type="button" class="rond petit" data-act="suppPause" data-v="${i}" aria-label="Retirer cette pause">×</button></div>`).join('');
    const h = `<h2>${E.id ? 'Modifier la tâche' : 'Nouvelle tâche'}</h2>
      <label class="champ"><span>Nom</span><input id="eNom" maxlength="60" placeholder="ex. Passer le balai" value="${esc(d.nom)}" autofocus list="eIdees"><datalist id="eIdees">${MODELES.map(m => `<option value="${esc(m.nom)}">`).join('')}</datalist></label>
      <div class="champ"><span>Pièce</span>${piecesH}</div>
      <div class="champ"><span>Répétition</span><select id="eType">${TYPES.map(([v, l]) => `<option value="${v}"${r.type === v ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
      <div class="rep-boite">${rep}</div>
      <div class="resume" id="eResume"></div>
      <div class="deux"><label class="champ"><span>${r.type === 'une' ? 'Date' : 'À partir du'}</span><input type="date" id="eDebut" value="${esc(d.debut)}"></label>
        ${r.type === 'une' ? '' : `<label class="champ"><span>Jusqu'au (facultatif)</span><input type="date" id="eFin" value="${esc(d.fin || '')}"></label>`}</div>
      ${r.type === 'une' ? '' : `<div class="champ"><span>Pauses (vacances…)</span>${pausesH}<button class="btn sec petit" type="button" data-act="ajPause">+ Ajouter une pause</button></div>`}
      ${midiH}
      <div class="champ"><span>Qui s'en occupe ?</span>${quiH}</div>
      ${r.type === 'une' ? '' : facH}
      <div class="deux"><label class="champ"><span>Heure (facultatif)</span><input type="time" id="eHeure" value="${esc(d.heure || '')}"></label>
        <label class="champ"><span>Durée</span><select id="eDuree">${DUREES.map(v => `<option value="${v}"${+d.duree === v ? ' selected' : ''}>${v === 0 ? '—' : v < 60 ? v + ' min' : (v / 60 + ' h').replace('.5 h', ' h 30')}</option>`).join('')}</select></label></div>
      <label class="champ"><span>Note (facultatif)</span><textarea id="eNote" maxlength="300" rows="2" placeholder="ex. produit sous l'évier">${esc(d.note || '')}</textarea></label>
      ${E.id ? `<div class="rangee"><button class="btn sec petit" type="button" data-act="archiver">${d.archive ? '▶ Réactiver' : '⏸ Désactiver'}</button><button class="btn danger petit" type="button" data-act="supprimer">Supprimer</button></div>` : ''}
      <div class="actions"><span class="espace"></span><button class="btn sec" type="button" data-act="fermer">Annuler</button><button class="btn" type="button" data-act="enregistrer">Enregistrer</button></div>`;
    const f = $('#feuille');
    if (f.hidden) ouvrir(h, () => { E = null; });
    else { const sc = f.scrollTop; f.innerHTML = '<div class="poignee"></div>' + h; f.scrollTop = sc; }
    majApercu();
  }
  function lireEditeur() {
    if (!E) return;
    const d = E.d, v = id => { const el = $('#' + id); return el ? el.value : null; };
    if (v('eNom') !== null) d.nom = v('eNom');
    if (v('eN') !== null) { let nv = parseInt(v('eN'), 10); if (isNaN(nv)) nv = d.rep.type === 'suite' ? 0 : 1; d.rep.n = Math.max(d.rep.type === 'suite' ? 0 : 1, Math.min(999, nv)); }
    if (v('eSource') !== null) d.rep.source = v('eSource');
    const sf = $('#eSurFait'); if (sf) d.qui.surFait = sf.checked;
    const fa = $('#eFacultatif'); if (fa) d.facultatif = fa.checked;
    if (v('eHeureMidi') !== null) d.heureMidi = v('eHeureMidi');
    if (v('eDebut')) d.debut = v('eDebut');
    d.fin = v('eFin') || '';
    if (v('eHeure') !== null) d.heure = v('eHeure');
    if (v('eDuree') !== null) d.duree = +v('eDuree');
    if (v('eNote') !== null) d.note = v('eNote');
    if (v('eProchain')) E.prochainPour = v('eProchain');
    document.querySelectorAll('[data-pause]').forEach(el => { const p = d.pauses[+el.dataset.pause]; if (p) p[el.dataset.k] = el.value; });
  }
  function brouillonTache() {
    const d = JSON.parse(JSON.stringify(E.d));
    d.nom = d.nom.trim();
    d.pauses = d.pauses.filter(p => p.du && p.au).map(p => p.du > p.au ? { du: p.au, au: p.du } : p);
    if (d.fin && d.fin < d.debut) d.fin = '';
    if (d.rep.type === 'une') { d.fin = ''; d.pauses = []; }
    const r = d.rep, garde = { type: r.type, n: r.n };
    if (r.type === 'semaines') garde.jours = r.jours.slice().sort();
    if (r.type === 'mois_jour') garde.joursMois = r.joursMois.slice();
    if (r.type === 'mois_nieme') { garde.niemes = r.niemes.slice(); garde.joursSem = r.joursSem.slice(); }
    if (r.type === 'suite') garde.source = r.source || '';
    d.rep = garde;
    if (!d.heure) delete d.heure;
    if (!d.note) delete d.note;
    if (!d.duree) delete d.duree;
    if (!d.facultatif || r.type === 'une') delete d.facultatif;
    if (!d.midi || !d.midi.jours || !d.midi.jours.length || ['une', 'apres', 'suite'].includes(r.type)) { delete d.midi; delete d.heureMidi; }
    else { d.midi.jours = d.midi.jours.map(Number).sort(); if (!d.heureMidi) d.heureMidi = '12:00'; }
    // décalage de rotation pour que « la prochaine fois » tombe sur la bonne personne
    const q = d.qui;
    q.personnes = q.personnes.filter(acteur);
    if (q.mode === 'personne') q.personnes = q.personnes.slice(0, 1);
    if (q.mode !== 'tour') q.decalage = 0;
    if (q.mode !== 'tour' || !q.surFait) delete q.surFait;
    if (q.mode === 'tour' && q.personnes.length) {
      const id = E.id || '__brouillon';
      const t = Object.assign({ id }, d);
      q.decalage = 0;
      const po = prochaineOcc(t);
      const voulu = Math.max(0, q.personnes.indexOf(E.prochainPour));
      if (po) { const idx = indexTour(t, po.n, po.m); q.decalage = ((voulu - idx) % q.personnes.length + q.personnes.length) % q.personnes.length; }
    }
    return d;
  }
  function majApercu() {
    lireEditeur();
    const el = $('#eResume'); if (!el || !E) return;
    const d = brouillonTache(), t = Object.assign({ id: E.id || '__brouillon' }, d);
    const auj = aujd(); let prochaines = [];
    if (d.rep.type === 'apres') {
      const due = R.prochaineApres(t, faitsDe(t.id));
      if (due !== null) prochaines = [due];
    } else if (d.rep.type === 'suite') prochaines = occSuite(t, auj, auj + 3700).filter(n => !S.faits.get(cleFait(t.id, R.ds(n)))).slice(0, 6);
    else {
      prochaines = [];
      for (const n of R.occurrences(t, Math.max(auj, R.dn(d.debut)), auj + 3700)) {
        for (const m of momentsDe(t, n)) if (!S.faits.get(cleFait(fidDe(t, m), R.ds(n)))) prochaines.push({ n, m });
        if (prochaines.length >= 6) break;
      }
      prochaines = prochaines.slice(0, 6);
    }
    prochaines = prochaines.map(x => typeof x === 'number' ? { n: x, m: null } : x);
    el.innerHTML = `<b>${esc(resumeT(t))}</b>${d.fin ? ' · jusqu\'au ' + esc(libJour(R.dn(d.fin))) : ''}
      ${prochaines.length ? '<ul>' + prochaines.map(({ n, m }) => { const q = qui(t, n, m); return `<li><span class="d">${esc(majuscule(libJour(n, true)))}${m ? (m === 'midi' ? ' midi' : ' soir') : ''}</span>${q.id ? ' ' + avatar(q.id, true) + ' ' + esc(personne(q.id).nom) : ''}</li>`; }).join('') + '</ul>' : d.rep.type === 'suite' ? (d.rep.source ? '<p class="aide">Elle apparaîtra dès que l\'autre tâche sera cochée.</p>' + (() => { if (d.qui.mode !== 'tour' || !d.qui.personnes.length) return ''; const q = qui(t, auj + 1); return q.id ? '<p class="aide">La prochaine fois : ' + avatar(q.id, true) + ' ' + esc(personne(q.id).nom) + '</p>' : ''; })() : '<p class="aide">Choisis la tâche d\'avant.</p>') : '<p class="aide">Aucune date à venir avec ces réglages.</p>'}
      ${d.rep.type === 'apres' && prochaines.length ? '<p class="aide">Puis ' + d.rep.n + ' jour(s) après chaque fois.</p>' : ''}`;
  }
  function enregistrer() {
    lireEditeur();
    const d = brouillonTache();
    if (!d.nom) { toast('Donne un nom à la tâche.'); $('#eNom').focus(); return; }
    if (d.rep.type === 'semaines' && !d.rep.jours.length) { toast('Choisis au moins un jour.'); return; }
    if (d.rep.type === 'mois_jour' && !d.rep.joursMois.length) { toast('Choisis au moins un jour du mois.'); return; }
    if (d.rep.type === 'suite' && !d.rep.source) { toast('Choisis la tâche d\'avant.'); return; }
    if (d.rep.type === 'mois_nieme' && (!d.rep.niemes.length || !d.rep.joursSem.length)) { toast('Choisis le combientième et le jour.'); return; }
    if (d.qui.mode === 'tour' && d.qui.personnes.length < 2) { toast('Pour « chacun son tour », choisis au moins 2 personnes.'); return; }
    if (d.qui.mode === 'personne' && !d.qui.personnes.length) { toast('Choisis la personne.'); return; }
    const id = E.id || uid();
    envoyer('mn_tache_sauver', { p_id: id, p_donnees: d });
    toast(E.id ? 'Tâche modifiée' : 'Tâche ajoutée');
    fermer();
  }

  /* ---------- modèles ---------- */
  function feuilleModeles() {
    const existants = new Set(Object.values(S.taches).map(t => t.nom));
    const h = `<h2>Tâches toutes prêtes</h2><p class="sous">Coche celles qui te servent : tu pourras tout régler ensuite.</p>
      <ul class="liste-mod">${MODELES.map((m, i) => `<li><label><input type="checkbox" data-mod="${i}"${existants.has(m.nom) ? ' disabled' : ''}><span><b>${esc(m.nom)}</b><small>${esc(R.resume({ debut: R.ds(aujd()), rep: m.rep, nomSource: m.source }))}${existants.has(m.nom) ? ' · déjà ajoutée' : ''}</small></span></label></li>`).join('')}</ul>
      <div class="actions"><span class="espace"></span><button class="btn sec" type="button" data-act="fermer">Annuler</button><button class="btn" type="button" data-act="ajModeles">Ajouter</button></div>`;
    ouvrir(h);
  }
  function ajouterModeles() {
    const choix = [...document.querySelectorAll('[data-mod]:checked')].map(c => MODELES[+c.dataset.mod]);
    for (const m of choix) {
      const d = nouvelleTache(m);
      if (m.source && !d.rep.source) { toast('« ' + m.nom + ' » a besoin de « ' + m.source + ' » : ajoute-la aussi.'); continue; }
      if (m.rep.type === 'semaines' || m.rep.type === 'mois_nieme') d.debut = R.ds(aujd());
      envoyer('mn_tache_sauver', { p_id: uid(), p_donnees: d });
    }
    if (choix.length) toast(choix.length + ' tâche(s) ajoutée(s)');
    fermer();
  }

  /* ---------- personnes / pièces ---------- */
  function sauverFoyer() { envoyer('mn_foyer_sauver', { p_donnees: JSON.parse(JSON.stringify(S.foyer)) }); }
  function feuillePersonne(id) {
    feuillePersonne.pourMoi = false;
    const p = id ? personne(id) : { id: uid(), nom: '', emoji: EMOJIS_P[S.foyer.personnes.length % EMOJIS_P.length], couleur: COULEURS[S.foyer.personnes.length % COULEURS.length] };
    const h = `<h2>${id ? 'Modifier' : 'Ajouter une personne'}</h2>
      <label class="champ"><span>Prénom ou surnom</span><input id="pNom" maxlength="24" value="${esc(p.nom)}" autofocus></label>
      <div class="champ"><span>Emoji</span><div class="rangee emojis">${EMOJIS_P.map(e => tog('pEmoji', e, p.emoji === e, e)).join('')}</div></div>
      <div class="champ"><span>Couleur</span><div class="rangee">${COULEURS.map(c => `<button type="button" class="pastille-c${p.couleur === c ? ' on' : ''}" style="--c:${c}" data-act="pCouleur" data-v="${c}" aria-label="Couleur ${c}"></button>`).join('')}</div></div>
      <label class="case"><input type="checkbox" id="pSpect"${p.spectateur ? ' checked' : ''}><span><b>Regarde seulement</b><small>Voit tout, mais ne reçoit aucune tâche (ex. les parents).</small></span></label>
      <div class="actions">${id ? '<button class="btn danger" type="button" data-act="suppPers">Retirer</button>' : ''}<span class="espace"></span><button class="btn sec" type="button" data-act="fermer">Annuler</button><button class="btn" type="button" data-act="okPers">OK</button></div>`;
    ouvrir(h);
    feuillePersonne.p = Object.assign({}, p); feuillePersonne.nouveau = !id;
  }
  function feuillePiece(id) {
    const p = id ? piece(id) : { id: uid(), nom: '', emoji: '🏠' };
    const h = `<h2>${id ? 'Modifier la pièce' : 'Ajouter une pièce'}</h2>
      <label class="champ"><span>Nom</span><input id="pcNom" maxlength="30" value="${esc(p.nom)}" autofocus></label>
      <div class="champ"><span>Emoji</span><div class="rangee emojis">${EMOJIS_PIECE.map(e => tog('pcEmoji', e, p.emoji === e, e)).join('')}</div></div>
      <div class="actions">${id ? '<button class="btn danger" type="button" data-act="suppPiece">Retirer</button>' : ''}<span class="espace"></span><button class="btn sec" type="button" data-act="fermer">Annuler</button><button class="btn" type="button" data-act="okPiece">OK</button></div>`;
    ouvrir(h);
    feuillePiece.p = Object.assign({}, p); feuillePiece.nouveau = !id;
  }

  /* ---------- accueil (créer / rejoindre) ---------- */
  let A = { nom: '', personnes: [] };
  function accueil() {
    ['#haut', '#onglets', '#fab'].forEach(s => { $(s).hidden = true; });
    $('#vue').innerHTML = `<div class="accueil">
      <div class="logo-g">✨</div><h1>Maison nette</h1>
      <p class="intro">Les tâches de la maison, partagées en famille. Répétitions réglables à fond : un jour sur deux, une semaine sur deux, le 3e jeudi du mois, 14 jours après la dernière fois… Chacun son tour, sur tous les téléphones.</p>
      <div class="bloc"><h3>Créer notre foyer</h3>
        <label class="champ"><span>Nom du foyer</span><input id="aNom" maxlength="40" placeholder="ex. La maison, Chez nous…" value="${esc(A.nom)}"></label>
        <div class="champ"><span>Qui vit ici ? (facultatif)</span><div class="rangee" id="aPers">${A.personnes.map((p, i) => `<span class="puce on">${esc(p)} <button type="button" data-act="aSupp" data-v="${i}" aria-label="Retirer">×</button></span>`).join('')}</div>
          <div class="partage"><input id="aPersNom" maxlength="24" placeholder="Prénom"><button class="btn sec" type="button" data-act="aAjout">Ajouter</button></div></div>
        <button class="btn large" type="button" data-act="creer">Créer</button></div>
      <div class="bloc"><h3>J'ai déjà un lien</h3><p class="aide">Quelqu'un de ta famille t'a envoyé un lien Maison nette ? Ouvre-le directement, ou colle-le ici.</p>
        <div class="partage"><input id="aLien" placeholder="https://…#foyer=…"><button class="btn sec" type="button" data-act="rejoindre">Rejoindre</button></div></div>
      <p class="pied">Pas de compte, pas de pub. Le foyer est protégé par son lien secret.</p></div>`;
  }
  async function creer() {
    A.nom = ($('#aNom').value || '').trim() || 'Notre maison';
    const nom = ($('#aPersNom').value || '').trim(); if (nom) A.personnes.push(nom);
    const foyer = {
      nom: A.nom,
      personnes: A.personnes.map((n, i) => ({ id: uid(), nom: n, emoji: EMOJIS_P[i % EMOJIS_P.length], couleur: COULEURS[i % COULEURS.length] })),
      pieces: PIECES_DEF.map(([n, e]) => ({ id: uid(), nom: n, emoji: e })),
    };
    const b = document.querySelector('[data-act="creer"]'); b.disabled = true; b.textContent = 'Création…';
    try {
      const cle = await rpc('mn_creer', { p_donnees: foyer });
      entrer(cle);
      S.foyer = foyer;
      rendre();
      setTimeout(feuilleModeles, 300);
    } catch (e) { b.disabled = false; b.textContent = 'Créer'; toast('Impossible de créer le foyer (connexion ?)'); }
  }
  function cleDepuis(txt) { const m = String(txt || '').match(/foyer=([a-f0-9]{32,80})/i) || String(txt || '').trim().match(/^([a-f0-9]{64})$/i); return m ? m[1].toLowerCase() : null; }
  function entrer(cle) {
    S.cle = cle; lsSet('mn_cle', cle);
    S.moi = lsGet('mn_moi_' + cle, '') || ''; S.moiDemande = false;
    history.replaceState(null, '', location.pathname + location.search + '#foyer=' + cle);
    ['#haut', '#onglets'].forEach(s => { $(s).hidden = false; });
    S.foyer = { nom: 'Maison', personnes: [], pieces: [] }; S.taches = {}; S.faits = new Map();
    chargerCache();
    rendre();
    charger();
    vider();
  }
  function quitter(sansConfirm) {
    if (!sansConfirm && !confirm('Quitter ce foyer sur ce téléphone ? (Rien n\'est supprimé, tu pourras revenir avec le lien.)')) return;
    localStorage.removeItem('mn_cle');
    S.cle = null;
    history.replaceState(null, '', location.pathname + location.search);
    fermer(); accueil();
  }

  /* ---------- événements ---------- */
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-act], [data-onglet]');
    if (!b) return;
    if (b.dataset.onglet) { S.onglet = b.dataset.onglet; rendre(); window.scrollTo(0, 0); return; }
    const a = b.dataset.act, t = b.dataset.t, n = b.dataset.n != null ? +b.dataset.n : null, v = b.dataset.v;
    if (a === 'cocher') {
      ev.stopPropagation();
      const f = S.faits.get(cleFait(t, R.ds(n)));
      if (f) marquer(t, n, null);
      else {
        const tt = Object.assign({ id: baseId(t) }, S.taches[baseId(t)]);
        marquer(t, n, 'fait', parDefaut(qui(tt, n, momentDe(t, n))));
        if (navigator.vibrate) navigator.vibrate(15);
      }
      return;
    }
    if (E && b.closest('#feuille')) {        // éditeur
      lireEditeur();
      const r = E.d.rep, q = E.d.qui, bascule = (arr, x) => { const i = arr.indexOf(x); if (i >= 0) arr.splice(i, 1); else arr.push(x); };
      let maj = true;
      switch (a) {
        case 'nRapide': r.n = +v; break;
        case 'jourSem': bascule(r.jours, +v); break;
        case 'jourMois': bascule(r.joursMois, +v); break;
        case 'nieme': bascule(r.niemes, +v); break;
        case 'jourSemN': bascule(r.joursSem, +v); break;
        case 'midiJour': if (!E.d.midi) E.d.midi = { jours: [], debut: R.ds(aujd()) }; bascule(E.d.midi.jours, +v); break;
        case 'piece': E.d.piece = v; break;
        case 'quiMode': q.mode = v; if (v === 'personne' && q.personnes.length > 1) q.personnes = q.personnes.slice(0, 1); break;
        case 'quiUn': q.personnes = [v]; break;
        case 'quiTour': bascule(q.personnes, v); if (!q.personnes.includes(E.prochainPour)) E.prochainPour = q.personnes[0] || null; break;
        case 'ajPause': { const d0 = R.ds(aujd()); E.d.pauses.push({ du: d0, au: R.ds(aujd() + 7) }); break; }
        case 'suppPause': E.d.pauses.splice(+v, 1); break;
        case 'enregistrer': enregistrer(); return;
        case 'archiver': E.d.archive = !E.d.archive; if (!E.d.archive) delete E.d.archive; enregistrer(); return;
        case 'supprimer': if (confirm('Supprimer « ' + E.d.nom + ' » et son historique ?')) { envoyer('mn_tache_suppr', { p_id: E.id }); toast('Tâche supprimée'); fermer(); } return;
        case 'fermer': fermer(); return;
        default: maj = false;
      }
      if (maj) { rendreEditeur(); return; }
    }
    switch (a) {
      case 'occ': feuilleOcc(t, n); break;
      case 'faitPar': marquer(t, n, 'fait', b.dataset.p || parDefaut(qui(Object.assign({ id: baseId(t) }, S.taches[baseId(t)]), n, momentDe(t, n)))); fermer(); break;
      case 'sauter': marquer(t, n, 'saute', S.moi || null); toast('Sautée pour cette fois'); fermer(); break;
      case 'annulerOcc': marquer(t, n, null); fermer(); break;
      case 'editer': if (!$('#feuille').hidden) { $('#feuille').hidden = true; $('#voile').hidden = true; feuilleFermer = null; } editer(baseId(t)); break;
      case 'nouvelle': editer(null); break;
      case 'modeles': feuilleModeles(); break;
      case 'ajModeles': ajouterModeles(); break;
      case 'fermer': fermer(); break;
      case 'filtre': S.filtre = b.dataset.id; rendre(); break;
      case 'sem': S.semaineDecal = +b.dataset.d === 0 ? 0 : S.semaineDecal + +b.dataset.d; rendre(); break;
      case 'mois': S.moisDecal = +b.dataset.d === 0 ? 0 : S.moisDecal + +b.dataset.d; S.jourMois = null; rendre(); break;
      case 'jourmois': S.jourMois = n; rendre(); break;
      case 'ajPers': feuillePersonne(null); break;
      case 'modPers': feuillePersonne(b.dataset.id); break;
      case 'pEmoji': feuillePersonne.p.emoji = v; b.parentNode.querySelectorAll('.tg').forEach(x => x.classList.toggle('on', x === b)); break;
      case 'pCouleur': feuillePersonne.p.couleur = v; b.parentNode.querySelectorAll('.pastille-c').forEach(x => x.classList.toggle('on', x === b)); break;
      case 'okPers': {
        const p = feuillePersonne.p; p.nom = $('#pNom').value.trim(); if (!p.nom) { toast('Écris un prénom.'); return; }
        if ($('#pSpect').checked) p.spectateur = true; else delete p.spectateur;
        if (feuillePersonne.nouveau) S.foyer.personnes.push(p); else S.foyer.personnes = S.foyer.personnes.map(x => x.id === p.id ? p : x);
        if (feuillePersonne.pourMoi) { S.moi = p.id; lsSet('mn_moi_' + S.cle, p.id); feuillePersonne.pourMoi = false; }
        sauverFoyer(); fermer(); break;
      }
      case 'suppPers': {
        const p = feuillePersonne.p;
        if (!confirm('Retirer ' + p.nom + ' ? Ses tâches ne seront plus attribuées à cette personne.')) return;
        S.foyer.personnes = S.foyer.personnes.filter(x => x.id !== p.id);
        if (S.moi === p.id) { S.moi = ''; lsSet('mn_moi_' + S.cle, ''); }
        if (S.filtre === p.id) S.filtre = 'tous';
        sauverFoyer(); fermer(); break;
      }
      case 'ajPiece': feuillePiece(null); break;
      case 'modPiece': feuillePiece(b.dataset.id); break;
      case 'pcEmoji': feuillePiece.p.emoji = v; b.parentNode.querySelectorAll('.tg').forEach(x => x.classList.toggle('on', x === b)); break;
      case 'okPiece': {
        const p = feuillePiece.p; p.nom = $('#pcNom').value.trim(); if (!p.nom) { toast('Écris un nom.'); return; }
        if (feuillePiece.nouveau) S.foyer.pieces.push(p); else Object.assign(piece(p.id), p);
        sauverFoyer(); fermer(); break;
      }
      case 'suppPiece': {
        const p = feuillePiece.p;
        if (!confirm('Retirer la pièce « ' + p.nom + ' » ? Les tâches restent, sans pièce.')) return;
        S.foyer.pieces = S.foyer.pieces.filter(x => x.id !== p.id); sauverFoyer(); fermer(); break;
      }
      case 'copier': {
        const l = lienPartage();
        (navigator.clipboard ? navigator.clipboard.writeText(l) : Promise.reject()).then(() => toast('Lien copié !'), () => { $('#rLien').select(); document.execCommand('copy'); toast('Lien copié !'); });
        break;
      }
      case 'partager': navigator.share({ title: 'Maison nette · ' + S.foyer.nom, text: 'Rejoins notre foyer sur Maison nette :', url: lienPartage() }).catch(() => { }); break;
      case 'exporter': {
        const blob = new Blob([JSON.stringify({ appli: 'maison-nette', date: new Date().toISOString(), foyer: S.foyer, taches: S.taches, faits: [...S.faits.values()] }, null, 2)], { type: 'application/json' });
        const u = URL.createObjectURL(blob), l = document.createElement('a'); l.href = u; l.download = 'maison-nette-sauvegarde.json'; l.click(); setTimeout(() => URL.revokeObjectURL(u), 2000);
        break;
      }
      case 'quitter': quitter(); break;
      case 'creer': creer(); break;
      case 'aAjout': { const i = $('#aPersNom'); const nm = i.value.trim(); if (nm && A.personnes.length < 12) { A.nom = $('#aNom').value; A.personnes.push(nm); accueil(); $('#aPersNom').focus(); } break; }
      case 'aSupp': A.nom = $('#aNom').value; A.personnes.splice(+v, 1); accueil(); break;
      case 'rejoindre': { const c = cleDepuis($('#aLien').value); if (c) entrer(c); else toast('Ce lien ne ressemble pas à un lien Maison nette.'); break; }
    }
  });
  document.addEventListener('input', ev => {
    const id = ev.target.id;
    if (E && ev.target.closest('#feuille')) {
      if (id === 'eType') return;
      majApercu();
      return;
    }
    if (id === 'recherche') { S.recherche = ev.target.value; rendre(); }
  });
  document.addEventListener('change', ev => {
    const id = ev.target.id, v = ev.target.value;
    if (id === 'eType' && E) { lireEditeur(); E.d.rep.type = v; E.d.rep = Object.assign({}, R.norm(Object.assign({}, E.d, { rep: { type: v, n: v === 'suite' ? 0 : Math.max(1, E.d.rep.n) } }))); rendreEditeur(); return; }
    if (id === 'eProchain' && E) { E.prochainPour = v; majApercu(); return; }
    if (id === 'rNom') { S.foyer.nom = v.trim() || 'Maison'; sauverFoyer(); }
    if (id === 'rMoi') { S.moi = v; lsSet('mn_moi_' + S.cle, v); rendre(); }
    if (id === 'rTheme') { lsSet('mn_theme', v); if (v === 'auto') delete document.documentElement.dataset.theme; else document.documentElement.dataset.theme = v; }
  });
  document.addEventListener('keydown', ev => {
    if (ev.key === 'Escape') fermer();
    if (ev.key === 'Enter' && ev.target.id === 'aPersNom') { ev.preventDefault(); document.querySelector('[data-act="aAjout"]').click(); }
    if (ev.key === 'Enter' && ev.target.id === 'aLien') document.querySelector('[data-act="rejoindre"]').click();
  });
  $('#voile').addEventListener('click', fermer);
  $('#fab').addEventListener('click', () => editer(null));
  function demanderMoi() {
    const ps = S.foyer.personnes;
    S.moiDemande = true;
    ouvrir(`<h2>Qui utilise ${appareil()} ?</h2><p class="sous">Les tâches que tu coches seront notées à ce nom. Tu pourras changer en touchant la bulle en haut à droite.</p>
      <div class="choix-moi">${ps.map(p => `<button type="button" class="btn sec" data-act="choisirMoi" data-id="${esc(p.id)}">${avatar(p.id)} ${esc(p.nom)}</button>`).join('')}</div>
      <button type="button" class="btn sec large" data-act="ajPersMoi">+ Je ne suis pas dans la liste</button>
      <button type="button" class="btn lien-btn large" data-act="choisirMoi" data-id="">Personne en particulier (appareil partagé)</button>`);
  }
  function verifierMoi() {
    if (!S.cle || S.moiDemande || !S.foyer.personnes.length || !$('#feuille').hidden) return;
    const m = lsGet('mn_moi_' + S.cle, null);
    if (m === '' || (m && personne(m))) return;      // déjà choisi (et la personne existe encore)
    demanderMoi();
  }
  $('#btnMoi').addEventListener('click', demanderMoi);
  document.addEventListener('click', ev => {
    const b = ev.target.closest('[data-act="choisirMoi"], [data-act="ajPersMoi"]'); if (!b) return;
    if (b.dataset.act === 'ajPersMoi') { $('#feuille').hidden = true; feuilleFermer = null; feuillePersonne(null); feuillePersonne.pourMoi = true; return; }
    S.moi = b.dataset.id; lsSet('mn_moi_' + S.cle, S.moi); fermer();
  });
  window.addEventListener('hashchange', () => { const c = cleDepuis(location.hash); if (c && c !== S.cle) entrer(c); });
  document.addEventListener('visibilitychange', () => { if (!document.hidden && S.cle) { charger(true); vider(); } });
  window.addEventListener('online', () => { vider(); charger(true); });
  setInterval(() => { if (!document.hidden && S.cle && !S.envoi && !S.file.length) charger(true); }, 30000);
  let jourVu = aujd();
  setInterval(() => { if (aujd() !== jourVu) { jourVu = aujd(); rendre(); } }, 60000);

  /* ---------- démarrage ---------- */
  const cleUrl = cleDepuis(location.hash);
  const cle = cleUrl || lsGet('mn_cle', null);
  if (cle) entrer(cle); else accueil();
  window.MN = { S, R, elements, enRetard, qui };   // pour les tests
})();
