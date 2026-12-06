/* Maison nette — moteur de répétition (pur, testable avec node)
   Toutes les dates sont des « numéros de jour » (jours depuis le 1/1/1970, en UTC) pour éviter les soucis d'heure d'été. */
(function (racine) {
  'use strict';
  const JOUR_MS = 864e5;
  const JOURS = ['dimanche', 'lundi', 'mardi', 'mercredi', 'jeudi', 'vendredi', 'samedi'];
  const JOURS_COURTS = ['dim', 'lun', 'mar', 'mer', 'jeu', 'ven', 'sam'];
  const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];

  const dn = s => { const [y, m, d] = s.split('-').map(Number); return Math.round(Date.UTC(y, m - 1, d) / JOUR_MS); };
  const ds = n => { const d = new Date(n * JOUR_MS); return d.getUTCFullYear() + '-' + String(d.getUTCMonth() + 1).padStart(2, '0') + '-' + String(d.getUTCDate()).padStart(2, '0'); };
  const ymd = n => { const d = new Date(n * JOUR_MS); return [d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()]; };
  const deYmd = (y, m, d) => Math.round(Date.UTC(y, m, d) / JOUR_MS);
  const jourSem = n => ((n % 7) + 11) % 7;             // 0 = dimanche (le 1/1/1970 était un jeudi)
  const semaine = n => Math.floor((n + 4) / 7);         // semaines commençant le dimanche
  const nbJoursMois = (y, m) => new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const mod = (a, b) => ((a % b) + b) % b;
  const aujourdhui = () => { const d = new Date(); return deYmd(d.getFullYear(), d.getMonth(), d.getDate()); };

  function nieme(y, m, n, js) {                          // n-ième (1..5, -1 = dernier) jour de semaine js du mois
    const nb = nbJoursMois(y, m);
    if (n === -1) { const der = deYmd(y, m, nb); return der - mod(jourSem(der) - js, 7); }
    const prem = deYmd(y, m, 1);
    const jour = 1 + mod(js - jourSem(prem), 7) + 7 * (n - 1);
    return jour > nb ? null : prem + jour - 1;
  }

  /* Normalise une répétition (valeurs par défaut) */
  function norm(t) {
    const r = Object.assign({ type: 'semaines', n: 1 }, t.rep || {});
    let nv = parseInt(r.n, 10); if (isNaN(nv)) nv = 1;
    r.n = Math.max(r.type === 'suite' ? 0 : 1, Math.min(999, nv));
    const deb = dn(t.debut);
    if (r.type === 'semaines' && !(r.jours && r.jours.length)) r.jours = [jourSem(deb)];
    if (r.type === 'mois_jour' && !(r.joursMois && r.joursMois.length)) r.joursMois = [ymd(deb)[2]];
    if (r.type === 'mois_nieme') {
      if (!(r.niemes && r.niemes.length)) r.niemes = [Math.min(4, Math.ceil(ymd(deb)[2] / 7))];
      if (!(r.joursSem && r.joursSem.length)) r.joursSem = [jourSem(deb)];
    }
    return r;
  }

  function estActif(t, n) {
    if (n < dn(t.debut)) return false;
    if (t.fin && n > dn(t.fin)) return false;
    for (const p of (t.pauses || [])) if (p.du && p.au && n >= dn(p.du) && n <= dn(p.au)) return false;
    return true;
  }

  /* Occurrences prévues entre a et b (numéros de jour inclus). Pas pour le type « apres ». */
  function occurrences(t, a, b) {
    const r = norm(t), deb = dn(t.debut), res = [];
    if (t.fin) b = Math.min(b, dn(t.fin));
    a = Math.max(a, deb);
    if (a > b) return res;
    const ajoute = n => { if (n >= a && n <= b && estActif(t, n)) res.push(n); };
    switch (r.type) {
      case 'une': ajoute(deb); break;
      case 'jours': {
        let n = deb + Math.ceil((a - deb) / r.n) * r.n;
        for (; n <= b; n += r.n) ajoute(n);
        break;
      }
      case 'semaines': {
        const w0 = semaine(deb), js = new Set(r.jours.map(Number));
        for (let n = a; n <= b; n++) if (js.has(jourSem(n)) && mod(semaine(n) - w0, r.n) === 0) ajoute(n);
        break;
      }
      case 'mois_jour': case 'mois_nieme': {
        const [y0, m0] = ymd(deb); const [ya, ma] = ymd(a); const [yb, mb] = ymd(b);
        for (let k = ya * 12 + ma; k <= yb * 12 + mb; k++) {
          if (mod(k - (y0 * 12 + m0), r.n) !== 0) continue;
          const y = Math.floor(k / 12), m = k % 12, lst = [];
          if (r.type === 'mois_jour') {
            const nb = nbJoursMois(y, m);
            for (const j of r.joursMois) { const jj = +j === -1 ? nb : +j; if (jj >= 1 && jj <= nb) lst.push(deYmd(y, m, jj)); }
          } else {
            for (const ni of r.niemes) for (const js of r.joursSem) { const x = nieme(y, m, +ni, +js); if (x !== null) lst.push(x); }
          }
          [...new Set(lst)].sort((p, q) => p - q).forEach(ajoute);
        }
        break;
      }
      case 'ans': {
        const [y0, m0, d0] = ymd(deb);
        for (let y = ymd(a)[0]; y <= ymd(b)[0]; y++) {
          if (mod(y - y0, r.n) !== 0 || d0 > nbJoursMois(y, m0)) continue;
          ajoute(deYmd(y, m0, d0));
        }
        break;
      }
    }
    return res;
  }

  /* Pour « N jours après la dernière fois » : date due à partir de la dernière fois faite/sautée */
  function prochaineApres(t, faitsTache) {
    const r = norm(t);
    let base = null;
    for (const f of faitsTache) { const q = f.qj != null ? f.qj : dn(f.j); if (base === null || q > base) base = q; }
    let due = base === null ? dn(t.debut) : base + r.n;
    due = Math.max(due, dn(t.debut));
    for (let i = 0; i < 400 && !estActif(t, due); i++) due++;     // sort des pauses
    if (t.fin && due > dn(t.fin)) return null;
    return due;
  }

  /* Index de l'occurrence (pour « chacun son tour ») */
  function indexOcc(t, n, nbFaits) {
    if (norm(t).type === 'apres') return nbFaits || 0;
    return occurrences(t, dn(t.debut), n - 1).length;
  }

  const lesJours = js => {
    const ordre = [0, 1, 2, 3, 4, 5, 6].filter(j => js.map(Number).includes(j));
    if (ordre.length === 7) return 'tous les jours';
    if (ordre.length === 5 && !ordre.includes(0) && !ordre.includes(6)) return 'en semaine (lundi → vendredi)';
    if (ordre.length === 2 && ordre.includes(0) && ordre.includes(6)) return 'le week-end';
    return 'le ' + liste(ordre.map(j => JOURS[j]));
  };
  const liste = a => a.length <= 1 ? (a[0] || '') : a.slice(0, -1).join(', ') + ' et ' + a[a.length - 1];
  const ord = n => n === -1 ? 'dernier' : n === 1 ? '1er' : n + 'e';

  /* Phrase lisible */
  function resume(t) {
    const r = norm(t);
    let s;
    switch (r.type) {
      case 'une': { const [y, m, d] = ymd(dn(t.debut)); s = 'Une seule fois, le ' + (d === 1 ? '1er' : d) + ' ' + MOIS[m] + ' ' + y; break; }
      case 'jours': s = r.n === 1 ? 'Tous les jours' : r.n === 2 ? 'Un jour sur deux' : 'Tous les ' + r.n + ' jours'; break;
      case 'semaines': {
        const j = lesJours(r.jours);
        if (r.n === 1) s = j === 'tous les jours' ? 'Tous les jours' : 'Chaque semaine, ' + j;
        else s = (r.n === 2 ? 'Une semaine sur deux' : 'Toutes les ' + r.n + ' semaines') + ', ' + j;
        break;
      }
      case 'mois_jour': {
        const js = r.joursMois.map(Number).sort((a, b) => (a === -1 ? 99 : a) - (b === -1 ? 99 : b)).map(j => j === -1 ? 'dernier jour' : j === 1 ? '1er' : String(j));
        s = 'Le ' + liste(js) + (r.n === 1 ? ' de chaque mois' : r.n === 2 ? ', un mois sur deux' : ', tous les ' + r.n + ' mois');
        break;
      }
      case 'mois_nieme': {
        const ns = r.niemes.map(Number).sort((a, b) => (a === -1 ? 9 : a) - (b === -1 ? 9 : b)).map(ord);
        const js = [0, 1, 2, 3, 4, 5, 6].filter(j => r.joursSem.map(Number).includes(j)).map(j => JOURS[j]);
        s = 'Le ' + liste(ns) + ' ' + liste(js) + (r.n === 1 ? ' du mois' : r.n === 2 ? ' du mois, un mois sur deux' : ' du mois, tous les ' + r.n + ' mois');
        break;
      }
      case 'ans': { const [, m, d] = ymd(dn(t.debut)); s = (r.n === 1 ? 'Tous les ans' : r.n === 2 ? 'Un an sur deux' : 'Tous les ' + r.n + ' ans') + ', le ' + (d === 1 ? '1er' : d) + ' ' + MOIS[m]; break; }
      case 'apres': s = (r.n === 1 ? 'Le lendemain' : r.n + ' jours') + ' après la dernière fois'; break;
      case 'suite': s = (r.n === 0 ? 'Juste après' : r.n === 1 ? 'Le lendemain de' : r.n + ' jours après') + ' « ' + (t.nomSource || 'une autre tâche') + ' »'; break;
      default: s = '';
    }
    return s;
  }

  const api = { dn, ds, ymd, deYmd, jourSem, semaine, nbJoursMois, aujourdhui, nieme, norm, estActif, occurrences, prochaineApres, indexOcc, resume, JOURS, JOURS_COURTS, MOIS };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else racine.Recur = api;
})(typeof self !== 'undefined' ? self : this);
