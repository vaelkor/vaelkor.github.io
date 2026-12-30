'use strict';
/* ================================================================================================
   PAVILLON 13 : zone « AILE B : Soins, bloc opératoire, morgue » (id de zone 'aileB').
   Fichier chargé APRÈS jeux/jeux_pavillon.js. Toutes les coordonnées sont locales à l'origine (0, 50) :
   x de -28 à 28, z de -30 (jonction avec l'accueil, couloir de 2,4 m centré sur x = 0) à 29,6.

   Plan :
     sas (z -30..-25) → couloir de soins nord-sud (x = 0) : chambres 21, 22, lingerie, douches (ouest),
     chambre 23, poste infirmier (vitré), radiologie + cabine (est) → couloir transversal (z = 6) :
     vestiaire des internes, local électrique (sud-ouest), local technique (sud-est),
     morgue (nord-ouest), BLOC OPÉRATOIRE + cabinet du Dr Vasseur (nord), stérilisation (nord-est).

   Énigmes (solutions aléatoires, état chez l'hôte, résolubles par la triche) :
     b_horloge      L'armoire du poste infirmier (code = heure de la pendule arrêtée)  → fusible n° 2
     b_courant      Le tableau électrique B (3 fusibles + 4 câbles selon le schéma)    → courant_B
     b_negatoscope  Les radiographies du Treize (chiffres dans les crânes, ordre des dates) → clé de la morgue
     b_morgue       Les tiroirs de la morgue (lettre d'une mère + registre)            → œil de verre
     b_disjoncteurs Les disjoncteurs du bloc (COOP : ouest + est ensemble ; seul : cliquet temporisé)
     b_plateau      Le plateau chirurgical (protocole affiché, une ligne tachée)        → cabinet du Docteur
     b_sceau        Le Sceau de l'Œil (poser l'œil de verre dans la cire)               → SCEAU B
   ================================================================================================ */
{ const PI = Math.PI, H = Math.hypot, ZID = 'aileB';

/* ---------- Objets propres à l'aile B ---------- */
PAV.objetDef('fusible_b', { n: 'Fusible (aile B)', ico: '🔌', d: 'Un gros fusible à culot rouge, marqué « B ». Pour le tableau électrique de l’aile B.', modele: 'fusible' });
PAV.objetDef('cle_morgue', { n: 'Clé de la morgue', ico: '🗝️', d: 'Une clé glacée. Étiquette : « CH. FROIDE, aile B ».', modele: 'cle' });
PAV.objetDef('oeil_verre', { n: 'Œil de verre', ico: '👁️', d: 'Froid et lisse. Il te suit du regard, même au fond de ta poche.', modele: 'calmant' });
PAV.objetDef('cassette_b1', { n: 'Cassette « Sujet 13 »', ico: '📼', d: 'Étiquette : « C.R. opératoire, Dr Vasseur ». Prends-la en main et utilise un magnétophone.', modele: 'cassette' });

/* ---------- Sons synthétisés (A = le moteur de son : A.osc, A.bruit, A.x = AudioContext) ---------- */
PAV.sonDef('b_sonnerie', (A, t, v, d) => { for (const t0 of [0, .55]) for (let k = 0; k < 9; k++) { A.osc(t + t0 + k * .045, .04, 1480, 1420, 'triangle', v * .22, .002, d); A.osc(t + t0 + k * .045 + .02, .035, 2150, 2100, 'sine', v * .1, .002, d); } });
PAV.sonDef('b_etincelle', (A, t, v, d) => { for (let k = 0; k < 7; k++) A.bruit(t + k * .035 + Math.random() * .02, .03 + Math.random() * .04, 3000 + Math.random() * 3000, .8, v * .55, 'highpass', d); A.osc(t, .35, 120, 60, 'sawtooth', v * .25, .004, d); });
PAV.sonDef('b_tiroir', (A, t, v, d) => { A.bruit(t, .7, 700, 3, v * .45, 'bandpass', d, .08); A.bruit(t + .1, .5, 1800, 6, v * .12, 'bandpass', d, .05); A.osc(t + .75, .18, 130, 45, 'sine', v * .7, .003, d); });
PAV.sonDef('b_interphone', (A, t, v, d) => { A.osc(t, .7, 660, 660, 'sine', v * .28, .01, d); A.osc(t + .42, 1.1, 524, 524, 'sine', v * .28, .01, d); A.bruit(t, 2.6, 2600, .6, v * .05, 'bandpass', d, .2); });
PAV.sonDef('b_ressort', (A, t, v, d) => { A.osc(t, .09, 1200, 300, 'square', v * .16, .002, d); A.bruit(t, .08, 2500, 1, v * .3, 'bandpass', d); A.osc(t + .05, .25, 180, 90, 'sine', v * .4, .003, d); });

/* ---------- Constantes des énigmes ---------- */
const pad = n => String(n).padStart(2, '0');
const COUL = ['ROUGE', 'BLEU', 'JAUNE', 'VERT', 'BLANC'];
const COUL_HEX = { ROUGE: '#c0221a', BLEU: '#2255c8', JAUNE: '#e0b81e', VERT: '#22a046', BLANC: '#e8e6dc' };
const BORNES = ['I', 'II', 'III', 'IV'];
const INSTR = ['Scalpel', 'Écarteur', 'Pince', 'Clamp', 'Ciseaux', 'Aiguille'];
const GESTE = ['Inciser', 'Écarter', 'Saisir', 'Clamper', 'Couper', 'Suturer'];
const CASSE = ['la lame est ébréchée', 'les mors sont faussés', 'il est tordu', 'la pointe est cassée', 'il ne ferme plus', 'il est rouillé'];
const RETARD = [20, 14, 10];   // secondes que tient le cliquet d'un disjoncteur (solo) selon la difficulté
const PRE_H = ['Lucien', 'Marcel', 'André', 'Georges', 'Henri', 'Roger', 'Paul', 'Émile', 'Gaston', 'René', 'Jacques', 'Louis', 'Bernard', 'Michel', 'Raymond', 'Albert'];
const PRE_F = ['Marthe', 'Suzanne', 'Odette', 'Lucienne', 'Germaine', 'Yvonne', 'Simone', 'Paulette', 'Jeanne', 'Colette', 'Denise', 'Renée', 'Monique', 'Gisèle', 'Josette', 'Arlette'];
const NOMS = ['BERTIN', 'DUVAL', 'LECOMTE', 'MARCHAND', 'ROUSSEL', 'PERRIN', 'GAUTHIER', 'FAURE', 'BLANCHARD', 'CARON', 'MOREL', 'LEFEBVRE', 'GIRARD', 'BRUNET', 'COLLET', 'MAILLARD', 'LEMOINE', 'BARBIER', 'ARNAUD', 'CHEVALIER', 'GUÉRIN', 'DUMONT', 'RENAUD', 'HUET', 'PICARD', 'LEROUX', 'VIDAL', 'MERCIER'];
const PAIRES = [['une cicatrice en forme d’œil au poignet gauche', 'une cicatrice en forme d’œil au poignet droit'], ['une croix tatouée sur la nuque', 'une croix tatouée au creux du poignet'],
  ['une brûlure en étoile sur la main droite', 'une brûlure en étoile sur la main gauche'], ['trois points tatoués entre le pouce et l’index gauches', 'trois points tatoués entre le pouce et l’index droits']];
const AUTRES = ['une ancre tatouée sur l’avant-bras', 'aucun signe particulier', 'une tache de naissance sur la tempe', 'un doigt manquant à la main gauche', 'une longue cicatrice au ventre', 'des cheveux entièrement blancs', 'aucun signe particulier', 'une dent en or', 'les ongles rongés jusqu’au sang'];
const EXAMENS = ['crâne, face', 'crâne, profil', 'crâne et rachis cervical', 'crâne, incidence de Hirtz'];
const MOIS = ['janvier', 'février', 'mars'];

/* lit la valeur d'un cadran : symboles collés ('ROUGEBLEU…') ou indices ('0,2,1') */
const lireCadran = (v, SYM, n) => { if (v == null) return null; const s = String(v); if (/^\d+(,\d+)*$/.test(s)) { const r = s.split(',').map(Number); return r.length === n ? r : null; }
  const r = []; let i = 0; while (i < s.length && r.length < n) { let k = -1, l = 0; SYM.forEach((y, q) => { if (s.startsWith(y, i) && y.length > l) { k = q; l = y.length; } }); if (k < 0) return null; r.push(k); i += l; } return r.length === n && i === s.length ? r : null; };
/* joueurs : position locale à la zone */
const loc = (E, j) => [j.x - E.ox, j.z - E.oz];
const dansZone = (E, j) => { const [x, z] = loc(E, j); return x > -28.5 && x < 28.5 && z > -30.5 && z < 30; };
const plusProche = (E, x, z, humains = true) => { let b = null, bd = 1e9; for (const j of (humains ? E.humains() : E.joueurs())) { const [a, c] = loc(E, j), d = H(a - x, c - z); if (d < bd) { bd = d; b = j; } } return b; };
const autour = (E, x, z, r) => E.joueurs().filter(j => { const [a, c] = loc(E, j); return H(a - x, c - z) < r; }).map(j => j.k);

/* File d'événements scriptés (dans un flag : survit à la prise de relais). Entrées : [t, type, ...]
   types : st (texte, qui, durée, [k…]) · son (nom, x, z, v) · doc (x, z) = alerter · docApp (x, z) · chasse · fx (type, data) · hal (type, [k…]) · flag (nom, v) */
/* (la file est écrite directement dans l'état synchronisé ; un petit compteur signale le changement, pour ne pas diffuser toute la file dans les événements) */
function poserFile(E, q) { E.W.st.f.b_file = q; E.flag('b_fn', ((E.flag('b_fn') || 0) + 1) % 1000); }
function file(E, lignes) { const q = (E.W.st.f.b_file || []).slice(); for (const l of lignes) q.push([+(E.t + l[0]).toFixed(2), ...l.slice(1)]); q.sort((a, b) => a[0] - b[0]); poserFile(E, q); }
function deroulerFile(E) { const q = E.W.st.f.b_file; if (!q || !q.length || q[0][0] > E.t) return; const reste = [];
  for (const l of q) { if (l[0] > E.t) { reste.push(l); continue; } const [, ty, a, b, c, d] = l;
    try {
      if (ty === 'st') { if (Array.isArray(d)) for (const k of d) E.sousTitre(a, b, c, { k }); else E.sousTitre(a, b, c); }
      else if (ty === 'son') E.son(a, b, c, d);
      else if (ty === 'doc') { if (E.docteur.actif()) E.docteur.alerter(a, b); }
      else if (ty === 'docApp') { if (E.docteur.actif()) E.docteur.apparaitre(a, b); }
      else if (ty === 'chasse') { if (E.docteur.actif()) { const j = plusProche(E, 2, 20); if (j) E.docteur.chasser(j); } }
      else if (ty === 'fx') E.effet(a, b);
      else if (ty === 'hal') { if (Array.isArray(b)) for (const k of b) E.hallucination({ k }, a); else E.hallucination(null, a); }
      else if (ty === 'flag') E.flag(a, b);
    } catch (err) { console.warn('[aileB] file', err); } }
  poserFile(E, reste); }

/* ---------- Textes : cassettes ---------- */
const K_B0 = [
  [0, '[Clac. Le souffle de la bande.]', 'Cassette', 3],
  [2.5, 'Hélène Marchal, infirmière de nuit, aile B. Nuit du 13 au 14 mars.', 'Hélène Marchal', 4.5],
  [7.5, 'Si quelqu’un écoute ça, c’est que je n’ai pas réussi à sortir.', 'Hélène Marchal', 4],
  [12, 'Le docteur opère encore. Sans anesthésiste. Sans personne. Il dit que ses patients n’ont plus besoin de dormir.', 'Hélène Marchal', 5.5],
  [18, 'Alors j’ai coupé le courant de l’aile, et j’ai caché les trois fusibles du tableau.', 'Hélène Marchal', 5],
  [23.5, 'Un dans l’armoire du poste. Un dans la lingerie : j’ai cloué la porte. Le dernier… dans une chambre. Il ne pensera pas à chercher là.', 'Hélène Marchal', 6.5],
  [30.5, 'Tant que son bloc reste dans le noir, il ne peut pas…', 'Hélène Marchal', 3.5],
  [34.5, '[Une porte, loin dans le couloir. La voix baisse.]', 'Cassette', 3],
  [37.5, '… il est là. Il ne marche pas. Il attend que je le regarde.', 'Hélène Marchal', 4.5],
  [42.5, '[Clac.]', 'Cassette', 2]];
const K_B1 = [
  [0, '[Clac. Un dictaphone. Une voix calme, très proche du micro.]', 'Cassette', 3.5],
  [3, 'Compte rendu opératoire. Sujet treize. Vasseur.', 'Dr Vasseur', 3.5],
  [7, 'Énucléation de l’œil gauche. Aucune complication. Le sujet n’a pas crié.', 'Dr Vasseur', 4.5],
  [12, 'Au réveil, il décrit la salle les paupières closes. Il compte mes doigts. Il ne se trompe pas.', 'Dr Vasseur', 5],
  [17.5, 'Il dit qu’il voit par l’œil que je lui ai pris. Que l’œil, dans son bocal, continue de regarder.', 'Dr Vasseur', 5],
  [23, 'Il dit aussi qu’il y a quelqu’un d’autre. Quelqu’un qui respire dans les couloirs quand la lumière baisse.', 'Dr Vasseur', 5.5],
  [29, 'Il l’appelle « le Souffle ». Je note : hallucination probable.', 'Dr Vasseur', 4],
  [33.5, '[Un long silence.] Je note aussi que les néons ont baissé pendant qu’il en parlait.', 'Dr Vasseur', 5],
  [39, '[Clac.]', 'Cassette', 2]];
const K_B2 = [
  [0, '[Le magnétophone du docteur se met en marche tout seul.]', 'Cassette', 3.5],
  [3, 'Si vous entendez ceci, vous êtes dans mon cabinet. Vous avez rallumé mon bloc. Merci.', 'Dr Vasseur', 5],
  [8.5, 'On a fermé Saint-Aubert. On a muré le Pavillon. On croit que je suis parti.', 'Dr Vasseur', 4.5],
  [13.5, 'Je n’ai jamais quitté le bloc. Je n’ai plus besoin de dormir. Ni de lumière.', 'Dr Vasseur', 4.5],
  [18.5, 'Vous voulez sortir ? Posez l’œil dans la cire. Brisez le sceau. Je vous laisserai partir.', 'Dr Vasseur', 5],
  [24, '[Un rire bref, mouillé.] C’est ce que je dis à tous.', 'Dr Vasseur', 4],
  [28.5, '[Clac.]', 'Cassette', 2]];
const K_TEL = [
  [0, '[Une respiration, lente, tout contre le combiné.]', 'Téléphone', 3.5],
  [3.5, '… chambre vingt-trois… elle a sonné… personne n’est venu…', '???', 4],
  [8, '… ne raccrochez pas… il entend quand on raccroche…', '???', 4],
  [12.5, '[Tonalité.] Le fil du téléphone a été coupé. Net. Depuis longtemps.', '', 4.5]];

PAV.zone({
  id: ZID, nom: 'Aile B : Soins, bloc et morgue',
  ambiance: { brouillard: .075, coul: '#05060a', lum: .01, son: 'hopital' },

  construire(c) {
    const r = c.rng, D = c.donnees, ent = n => Math.floor(r() * n);
    const lum = (o = {}) => Object.assign({ flag: 'courant_B' }, o);

    /* ================= Données aléatoires de la partie ================= */
    // pendule du poste (b_horloge) + leurre dans le couloir
    D.hh = 1 + ent(12); D.mm = 5 * ent(12); D.codeArmoire = pad(D.hh) + pad(D.mm);
    D.hh2 = (D.hh + 2 + ent(8)) % 12 + 1; D.mm2 = (D.mm + 5 * (2 + ent(8))) % 60;
    // fusibles : un dans une des trois chambres, un dans l'armoire du poste, un dans la lingerie ; pied-de-biche : douches ou chambre 22
    D.fusA = ent(3); D.pied = ent(2);
    // câbles : borne i ← couleur D.fils[i]
    D.fils = r.melange([0, 1, 2, 3, 4]).slice(0, 4);
    // radiographies : 4 films (chiffres), 6 lignes au registre (dates distinctes)
    const noms = r.melange(NOMS), jours = r.melange(Array.from({ length: 26 }, (_, i) => i + 2)).slice(0, 6);
    D.films = [0, 1, 2, 3].map(i => ({ nom: noms[i], ini: r.choix('ABCDEGHJLMPR'), ch: String(ent(10)), jour: jours[i], ex: r.choix(EXAMENS) }));
    D.autresRadio = [4, 5].map(i => ({ nom: noms[i], ini: r.choix('ABCDEGHJLMPR'), jour: jours[i], ex: r.choix(['thorax', 'bassin', 'genou droit', 'main gauche']) }));
    D.ordreFilms = r.melange([0, 1, 2, 3]);                       // position sur le négatoscope (A, B, C, D) → film
    D.codePlomb = [...D.films].sort((a, b) => a.jour - b.jour).map(f => f.ch).join('');
    // morgue : 12 corps, une seule correspondance aux trois indices de la lettre
    { const p = ent(PAIRES.length), cote = ent(2), sexe = ent(2), sej = 8 + ent(14);
      const tm = PAIRES[p][cote], om = PAIRES[p][1 - cote];
      const corps = [{ s: sexe, sej, m: tm, cible: 1 }, { s: sexe, sej, m: om }, { s: 1 - sexe, sej, m: tm }, { s: sexe, sej: sej + (r() < .5 ? -1 : 1) * (1 + ent(3)), m: tm }];
      while (corps.length < 12) { const s = ent(2), sj = 3 + ent(38), m = r() < .25 ? om : r.choix(AUTRES); if (s === sexe && sj === sej && m === tm) continue; corps.push({ s, sej: sj, m }); }
      const nomsM = noms.slice(6), ph = r.melange(PRE_H), pf = r.melange(PRE_F); let ih = 0, iF = 0;
      D.morgue = r.melange(corps).map((q, i) => ({ n: i + 1, nom: nomsM[i], pre: q.s ? pf[iF++] : ph[ih++], s: q.s, age: q.cible ? 17 + ent(6) : 18 + ent(62), sej: q.sej, m: q.m, cible: !!q.cible }));
      D.cible = D.morgue.find(q => q.cible).n; D.lettre = { s: sexe, sej, m: tm };
      const autres = D.morgue.filter(q => !q.cible); D.seul = r.choix(autres).n; }
    // plateau : 5 gestes dans un ordre aléatoire, un instrument retiré, une ligne tachée
    { const o = r.melange([0, 1, 2, 3, 4, 5]); D.proto = o.slice(0, 5); D.exclu = o[5]; D.tache = ent(5); D.casse = r.choix(CASSE); }

    /* ================= Géométrie ================= */
    // --- couloir de soins (nord-sud), du sas à la jonction transversale ---
    c.couloir(0, -30, 0, 4.8, 2.4, { bouts: ['s', 'n'], sol: 'lino', mur: 'mur_hopital', lumiere: lum({ clig: .45, coul: '#dfe8ff' }),
      ouvertures: [{ cote: 'e', a: 15.5, l: 3, h: 3 }],
      portes: [
        { cote: 'o', a: 9, id: 'b_p_ch21', texte: '' }, { cote: 'o', a: 15, id: 'b_p_ch22' },
        { cote: 'o', a: 21, id: 'b_p_linge', verrou: { pied: 1 }, texte: 'LINGERIE. Des planches clouées en travers de la porte. Au feutre, sur le bois : « NE PAS OUVRIR ». Un pied-de-biche ferait l’affaire.' },
        { cote: 'o', a: 29, id: 'b_p_douches' },
        { cote: 'e', a: 9, id: 'b_p_ch23' }, { cote: 'e', a: 19, id: 'b_p_poste' }, { cote: 'e', a: 25, id: 'b_p_radio', type: 'metal' }] });
    // fenêtre du poste infirmier sur le couloir (vitre : on voit à travers, on ne passe pas)
    c.boite(1.05, -16, .15, 3, { h: 1, mat: 'mur_hopital' }); c.boite(1.05, -16, .15, 3, { y: 2.2, h: .8, mat: 'mur_hopital' }); c.vitre(1.2, -16, 1.2, -13, { y: 1, h: 1.2 });
    // sas d'entrée : une double porte (ouverte) qui claquera derrière les joueurs
    c.mur(-1.2, -25, -.82, -25); c.mur(.82, -25, 1.2, -25); c.boite(-.82, -25.075, 1.64, .15, { y: 2.22, h: .78, mat: 'mur_hopital' });
    c.porte({ id: 'b_sas', x: 0, z: -25, axe: 'x', l: 1.6, h: 2.2, type: 'bois', ouvert: true, bruit: 9 });
    c.lumiere({ id: 'b_secours', x: 0, z: -27.6, y: 2.75, coul: '#ff2414', int: .32, portee: 5, type: 'applique', clig: .15 });
    c.decal({ x: 0, y: 2.6, z: -25.09, face: 's', w: 2.2, h: .32, texte: 'AILE B · SOINS · BLOC · MORGUE', coul: '#b8b2a0' });
    c.note({ id: 'b_reglement', x: .95, y: 1.45, z: -27, w: .1, hh: .5, d: .4, modele: null, titre: 'Règlement intérieur, aile B (affiché au mur)', opts: { style: 'papier' },
      contenu: '**AILE B : SOINS**\n\n1. Après 22 h, ne pas allumer dans les chambres.\n2. Si un patient se tient debout, immobile, **ne pas détourner le regard**. Appeler l’infirmière de garde.\n3. Si les lumières baissent, rejoindre **immédiatement** un placard ou un lit. Ne pas attendre de voir.\n4. Le bloc opératoire est réservé au Dr Vasseur. Ne jamais y entrer pendant une intervention.\n5. Le personnel ne descend pas seul à la morgue.\n\n(Au crayon, en bas : « et s’il vous parle, ne répondez pas »)' });
    c.decal({ x: 1.13, y: 1.45, z: -27, face: 'o', w: .45, h: .6, tex: 'tache', coul: '#d8d2c0' });
    c.deco({ modele: 'brancard', x: -.62, z: -28.2, rot: .08, col: true });
    c.decal({ x: .2, y: .01, z: -26.5, face: 'sol', w: 1.4, h: 2.2, tex: 'marques', coul: '#2a0505' });

    // décor du couloir
    c.deco({ id: 'b_horloge2', modele: 'horloge', x: -1.03, y: 2.0, z: -18.6, rot: -PI / 2, param: { heure: D.hh2 + ':' + pad(D.mm2) } });
    c.interactif({ id: 'b_pendule2', x: -.98, y: 2.2, z: -18.6, w: .15, hh: .45, d: .45, texte: 'Examiner la pendule du couloir', action: (E, j) => E.message(j, 'La pendule du couloir s’est arrêtée à ' + D.hh2 + ' h ' + pad(D.mm2) + '. Le verre est fendu, comme si on l’avait frappée.') });
    c.deco({ id: 'b_fauteuil', modele: 'fauteuil', x: -.55, z: -5.4, rot: -PI / 2 });
    c.deco({ modele: 'brancard', x: .62, z: 1.2, rot: 0, col: true }); c.deco({ modele: 'b_corps', x: .62, y: .92, z: 1.2, w: .5, h: .25, d: 1.75 });
    c.deco({ modele: 'chariot', x: -.82, z: -11.2, rot: PI / 2 });
    c.ecriture({ x: -1.04, y: 1.55, z: -12.3, face: 'e', texte: 'NE RESTEZ PAS DANS LE NOIR', coul: '#4a0606', w: 2.2, h: .45 });
    c.decal({ x: -1.04, y: 1.1, z: -9.0, face: 'e', w: .9, h: 1, tex: 'griffes', coul: '#3a0606' });
    c.decal({ x: 0, y: .01, z: -16, face: 'sol', w: 1.2, h: 3.5, tex: 'sang', coul: '#2e0303' });
    c.decal({ x: 1.04, y: 1.3, z: -2.2, face: 'o', w: .8, h: .8, tex: 'main', coul: '#3a0404' });
    c.ecriture({ x: 1.04, y: 2.0, z: -21.5, face: 'o', texte: '213', coul: '#3a3020', w: .7, h: .4 });
    c.ecriture({ x: -1.04, y: 1.0, z: -23.4, face: 'e', texte: 'IL VOIT PAR NOS YEUX', uv: true, w: 2, h: .4 });

    // --- couloir transversal (est-ouest), fermé aux deux bouts ---
    c.couloir(-28, 6, 28, 6, 2.4, { bouts: [], sol: 'lino', mur: 'mur_hopital', lumiere: lum({ clig: .35 }),
      ouvertures: [{ cote: 's', a: 28, l: 2.4, h: 3 }],
      portes: [
        { cote: 's', a: 4, id: 'b_p_vest' }, { cote: 's', a: 13.5, id: 'b_p_elec', type: 'metal' }, { cote: 's', a: 51, id: 'b_p_tech', type: 'metal' },
        { cote: 'n', a: 9, id: 'b_p_morgue', type: 'metal', verrou: { cle: 'cle_morgue' }, texte: 'MORGUE, CHAMBRE FROIDE. Fermée à clé. Une fiche scotchée : « Clé rangée en radiologie, armoire plombée. »' },
        { cote: 'n', a: 30, id: 'b_p_bloc', type: 'metal', l: 1.6, h: 2.3, verrou: { flag: 'b_bloc_ok' }, texte: 'BLOC OPÉRATOIRE. Les portes électriques ne bougent pas. Le voyant « circuit bloc » est éteint.' },
        { cote: 'n', a: 49, id: 'b_p_ster' }] });
    c.decal({ x: 2, y: 2.6, z: 7.04, face: 's', w: 2.4, h: .34, texte: 'BLOC OPÉRATOIRE', coul: '#b8b2a0' });
    c.decal({ x: -19, y: 2.5, z: 7.04, face: 's', w: 1.4, h: .3, texte: 'MORGUE', coul: '#b8b2a0' });
    c.decal({ x: 21, y: 2.5, z: 7.04, face: 's', w: 2, h: .3, texte: 'STÉRILISATION', coul: '#b8b2a0' });
    c.decal({ x: -14.5, y: 2.45, z: 4.96, face: 'n', w: 1.8, h: .3, texte: '⚡ LOCAL ÉLECTRIQUE', coul: '#d8b020' });
    c.decal({ x: 23, y: 2.45, z: 4.96, face: 'n', w: 1.8, h: .3, texte: 'LOCAL TECHNIQUE', coul: '#b8b2a0' });
    c.decal({ x: -24, y: 2.45, z: 4.96, face: 'n', w: 1.6, h: .3, texte: 'VESTIAIRE', coul: '#b8b2a0' });
    c.decal({ x: 2, y: .01, z: 6, face: 'sol', w: 1.6, h: 1.6, tex: 'sang', coul: '#2e0303' });
    c.decal({ x: -6, y: 1.4, z: 7.04, face: 's', w: 1.2, h: 1, tex: 'griffes', coul: '#3a0606' });
    c.deco({ modele: 'fauteuil', x: 12.5, z: 6.6, rot: PI * .8 }); c.deco({ modele: 'potence_perfusion', x: -8.5, z: 6.7, w: .5, h: 2, d: .5 });
    c.ecriture({ x: 16, y: 1.5, z: 4.97, face: 'n', texte: 'NE BOUGE QUE QUAND IL NE REGARDE PAS', coul: '#3d0505', w: 3.6, h: .4 });

    // --- chambres, lingerie, douches (ouest du couloir de soins) ---
    c.salle(-8, -24, 6.8, 6, { sansMur: ['e'], sol: 'lino', lumiere: lum({ clig: .55, type: 'ampoule', coul: '#ffe2b0' }) });   // chambre 21
    c.salle(-8, -18, 6.8, 6, { sansMur: ['e'], sol: 'lino', lumiere: lum({ clig: .4, type: 'ampoule', coul: '#ffe2b0' }) });    // chambre 22
    c.salle(-8, -12, 6.8, 6, { sansMur: ['e'], sol: 'beton', lumiere: lum({ clig: .8, type: 'ampoule', coul: '#ffd59a' }) });   // lingerie
    c.salle(-8, -6, 6.8, 10.8, { sansMur: ['e'], sol: 'carrelage', mur: 'carrelage_mur', lumieres: [[-4.6, -3], [-4.6, 2.2]], lumiere: lum({ clig: .6, coul: '#d8f0ff' }) }); // douches
    // --- chambre 23, poste infirmier, radiologie (est du couloir) ---
    c.salle(1.2, -24, 6.8, 6, { sansMur: ['o'], sol: 'lino', lumiere: lum({ clig: .5, type: 'ampoule', coul: '#ffe2b0' }) });   // chambre 23
    c.salle(1.2, -18, 6.8, 8, { sansMur: ['o'], sol: 'lino', lumiere: lum({ clig: .25, int: 1.25 }) });                                     // poste
    c.salle(1.2, -10, 10.8, 14.8, { sansMur: ['o'], sol: 'carrelage', mur: 'carrelage_mur', lumieres: [[4.6, -1], [4.6, 3]], lumiere: lum({ clig: .3, int: 1.2 }) }); // radiologie
    // --- au sud du couloir transversal ---
    c.salle(-28, -4, 8, 8.8, { sansMur: ['n'], sol: 'lino', lumiere: lum({ clig: .5 }) });                                       // vestiaire
    c.salle(-20, -4, 11, 8.8, { sansMur: ['n'], sol: 'beton', mur: 'beton', lumieres: [[-14.5, 0]], lumiere: lum({ clig: .7, type: 'ampoule', coul: '#ffd59a' }) }); // local électrique
    c.salle(18, -4, 10, 8.8, { sansMur: ['n'], sol: 'beton', mur: 'beton', lumiere: lum({ clig: .6, type: 'ampoule', coul: '#ffd59a' }) }); // local technique
    // --- au nord : morgue, bloc, cabinet du Docteur, stérilisation ---
    c.salle(-28, 7.2, 18, 14.8, { sansMur: ['s'], sol: 'carrelage', mur: 'carrelage_mur', lumieres: [[-23, 11], [-15, 11], [-23, 17.5], [-15, 17.5]], lumiere: lum({ clig: .3, coul: '#cfe6ff', int: 1.3 }) });
    c.salle(-6, 7.2, 16, 14.8, { sansMur: ['s'], sol: 'carrelage', mur: 'carrelage_mur', lumieres: [[-2.5, 11], [6.5, 11], [-2.5, 19], [6.5, 19]], lumiere: lum({ clig: .2, coul: '#eaf4ff', int: 1.45 }),
      portes: [{ cote: 'n', a: 8, id: 'b_p_repaire', type: 'metal', verrou: { enigme: 'b_plateau' }, docteur: true, texte: 'Une porte capitonnée de cuir, sans poignée. Plaque : « Dr E. VASSEUR ». Elle se commande depuis le bloc.' }] });
    c.salle(-6, 22, 16, 7.6, { ouvertures: [{ cote: 's', a: 8, l: 1.25, h: 2.2 }], sol: 'parquet', mur: 'papier_peint', lumieres: [[2, 25.8]], lumiere: lum({ clig: .25, type: 'ampoule', coul: '#ff3a22', int: 1.5, portee: 10 }) });
    c.salle(14, 7.2, 14, 10.8, { sansMur: ['s'], sol: 'carrelage', mur: 'carrelage_mur', lumiere: lum({ clig: .6 }) });
    // cabine de radiologie (cloison vitrée, porte)
    c.mur(8.5, -10, 8.5, -8.5); c.boite(8.425, -8.5, .15, 2, { h: 1, mat: 'mur_hopital' }); c.boite(8.425, -8.5, .15, 2, { y: 2.2, h: .8, mat: 'mur_hopital' }); c.vitre(8.5, -8.5, 8.5, -6.5, { y: 1, h: 1.2 }); c.mur(8.5, -6.5, 8.5, -4);
    c.mur(8.5, -4, 9.7, -4); c.mur(10.8, -4, 12, -4); c.boite(9.7, -4.075, 1.1, .15, { y: 2.15, h: .85, mat: 'mur_hopital' });
    c.porte({ id: 'b_p_cabine', x: 10.25, z: -4, axe: 'x', type: 'metal' });
    c.lumiere(lum({ x: 10.25, z: -7, y: 2.9, coul: '#ffe0b0', type: 'ampoule', clig: .2 }));

    /* ================= Chambres ================= */
    const chevets = [[-7.5, -21.9], [-7.5, -15.9], [7.5, -21.9]];
    for (const [x, z] of chevets) c.deco({ modele: 'boite', x, z, w: .45, h: .6, d: .42, mat: 'bois', col: true });
    // chambre 21
    c.cachette({ type: 'lit', x: -6.55, z: -20.4, rot: 0 });
    c.deco({ modele: 'potence_perfusion', x: -5.6, z: -21.9, w: .5, h: 2, d: .5 }); c.deco({ modele: 'chaise', x: -3, z: -23.2, rot: PI * .9 });
    c.note({ id: 'b_carnet21', x: -6.35, y: .7, z: -19.8, modele: 'papier', titre: 'Carnet, chambre 21', opts: { style: 'journal' },
      contenu: '**Jour 6.** Ils ne nous attachent plus. Le docteur dit que ce n’est plus la peine, qu’on a appris.\nSi je ne bouge pas quand quelqu’un me regarde, rien ne m’arrive.\nJ’ai compté les dalles du plafond : **213**. Hier, il y en avait 214.\n\n**Jour 9.** Mon voisin est descendu au bloc. Il est revenu sans ses yeux.\nIl voit encore. Il me regarde dormir.\n\n**Jour 11.** La nuit, l’infirmière pleure dans le poste. Elle a éteint toute l’aile. Le docteur, lui, n’a pas besoin de lumière.' });
    c.decal({ x: -4.4, y: 1.25, z: -18.17, face: 's', w: 1.3, h: .7, tex: 'marques', coul: '#2a2018' });
    // chambre 22
    c.cachette({ type: 'lit', x: -6.55, z: -14.4, rot: 0 });
    c.note({ id: 'b_dessin22', x: -7.82, y: 1.5, z: -13.2, w: .42, hh: .32, d: .05, modele: 'dessin', rot: -PI / 2, titre: 'Un dessin punaisé au mur', opts: { style: 'dessin' },
      param: { dessin: 'oeil22' }, contenu: 'Un dessin au crayon gras : un grand œil ouvert, sans paupière, au-dessus d’un lit. Sous le lit, des dizaines de petits yeux.\n\nDessous, d’une écriture appliquée :\n**« IL REGARDE POUR NOUS. »**' });
    c.deco({ modele: 'chaise', x: -2.6, z: -16.8, rot: -PI / 3 }); c.deco({ modele: 'lavabo', x: -2.0, z: -12.45, rot: 0 });
    c.decal({ x: -5, y: .01, z: -13.4, face: 'sol', w: 1, h: 1, tex: 'tache', coul: '#1a1410' });
    // chambre 23 (la lettre de la mère)
    c.cachette({ type: 'lit', x: 6.55, z: -20.4, rot: 0 });
    c.deco({ modele: 'fauteuil', x: 3, z: -23.1, rot: PI * 1.1 }); c.deco({ modele: 'potence_perfusion', x: 5.6, z: -21.9, w: .5, h: 2, d: .5 });
    { const L2 = D.lettre, fils = L2.s ? 'ma fille' : 'mon fils', il = L2.s ? 'elle' : 'il', Il = L2.s ? 'Elle' : 'Il', enfant = L2.s ? 'ma petite' : 'mon garçon', e = L2.s ? 'e' : '', le = L2.s ? 'la' : 'le', lui = L2.s ? 'elle' : 'lui';
      c.note({ id: 'b_lettre', x: 6.75, y: .7, z: -19.7, modele: 'papier', titre: 'Une lettre, glissée sous le matelas', opts: { style: 'papier' },
        contenu: `Saint-Aubert, le 2 avril 1987\n\nDocteur,\n\nOn m’a écrit que ${fils} était mort${e}, qu’${il} avait « fait une crise » et qu’on l’avait descendu${e} à la morgue de l’aile B. On ne m’a pas laissée ${le} voir. Au téléphone, l’infirmière a dit son nom de travers, comme si ce n’était pas ${lui}.\n\n${Il} n’est resté${e} que **${L2.sej} jours** dans votre Pavillon. ${L2.sej} jours, Docteur.\n\nSi vous ${le} cherchez parmi les autres, vous ${le} reconnaîtrez : ${il} a **${L2.m}**, depuis l’enfance. ${Il} disait que c’était pour voir derrière ${lui}.\n\nRendez-moi ${enfant}. Rendez-moi au moins ses yeux.\n\n**M. R.**\n\n(Quelqu’un a souligné « de travers » trois fois.)` }); }
    c.decal({ x: 7.83, y: 1.4, z: -19.5, face: 'o', w: 1, h: 1, tex: 'main', coul: '#3a0404' });
    // fusible n° 1 : sur une des trois tables de chevet
    { const [x, z] = chevets[D.fusA]; c.objet({ id: 'b_fusA', item: 'fusible_b', x: x + .05, y: .64, z }); }
    // pied-de-biche : dans la baignoire des douches ou au pied du lit de la chambre 22
    { const P = [[-4, .32, 3.2], [-5.4, .06, -13.1]][D.pied]; c.objet({ id: 'b_pied', item: 'pied', x: P[0], y: P[1], z: P[2] }); }

    /* ================= Lingerie (barricadée) ================= */
    for (const z of [-10.9, -9.5]) c.deco({ modele: 'etagere', x: -7.62, z, rot: -PI / 2, col: true });
    c.deco({ modele: 'etagere', x: -4, z: -6.42, rot: 0, col: true });
    c.deco({ modele: 'caisse', x: -2.4, z: -11.2, w: .7, h: .6, d: .7, col: true }); c.deco({ modele: 'chariot', x: -3.8, z: -10.6, rot: .4 });
    c.objet({ id: 'b_fusC', item: 'fusible_b', x: -7.4, y: 1.03, z: -10.9 });
    c.objet({ item: 'piles', x: -4.2, y: 1.48, z: -6.5 });
    c.fige({ x: -6.6, z: -6.9, rot: -PI / 4, flag: 'b_f_linge', portee: 9 });
    c.ecriture({ x: -1.37, y: 1.6, z: -9.6, face: 'o', texte: 'IL EST SOUS LES DRAPS', coul: '#4a0606', w: 1.8, h: .4 });
    c.declencheur({ id: 'b_t_linge', x: -7.8, z: -11.8, w: 6.4, d: 5.6, quand: (E, j) => { E.flag('b_f_linge', 1); E.son('tissu', -6.6, -6.9, 1);
      E.sousTitre('Dans le coin, un drap blanc se tient debout. Dessous, la forme d’un homme. Ne le quitte pas des yeux.', '', 5.5, j); } });

    /* ================= Douches ================= */
    for (const z of [-4.6, -3, -1.4]) c.deco({ modele: 'lavabo', x: -7.6, z, rot: -PI / 2 });
    c.deco({ modele: 'boite', x: -7.83, y: 1.05, z: -3, w: .03, h: .85, d: 4, coul: '#7f8a8e' });       // le miroir
    c.decal({ x: -7.8, y: 1.5, z: -3, face: 'e', w: 2.6, h: .6, texte: 'LAVE TES YEUX', coul: '#6a0505', flag: 'b_miroir' });
    c.decal({ x: -7.8, y: 1.2, z: -1.9, face: 'e', w: .6, h: .6, tex: 'main', coul: '#5a0505', flag: 'b_miroir' });
    c.deco({ modele: 'baignoire', x: -4, z: 3.2, rot: PI / 2, col: true });
    for (const x of [-6.2, -4.4]) c.mur(x, 4.65, x, 3.9, { h: 2.1, mat: 'carrelage_mur' });
    c.deco({ modele: 'banc', x: -3.4, z: -4.9, col: true });
    c.decal({ x: -5, y: .01, z: 0, face: 'sol', w: 2.4, h: 2.4, tex: 'tache', coul: '#14181a' });
    c.decal({ x: -4, y: .02, z: 3.2, face: 'sol', w: .8, h: .8, tex: 'sang', coul: '#3a0303' });
    c.objet({ item: 'calmant', x: -3.0, y: .53, z: -4.9 });
    c.declencheur({ id: 'b_t_douches', x: -7.8, z: -5.8, w: 6.4, d: 10.4, quand: (E) => { if (!E.flag('b_miroir_t')) E.flag('b_miroir_t', +(E.t + 3.5).toFixed(1)); } });

    /* ================= Poste infirmier ================= */
    c.deco({ modele: 'comptoir', x: 2.0, z: -15.5, rot: PI / 2, col: true });
    c.deco({ modele: 'bureau', x: 5, z: -10.55, rot: 0, col: true }); c.deco({ modele: 'chaise', x: 5, z: -11.5, rot: PI });
    c.deco({ modele: 'armoire', x: 7.57, z: -13, rot: PI / 2, col: true });
    c.interactif({ id: 'b_armoire', x: 7.27, y: 1.25, z: -12.7, w: .2, hh: .3, d: .25, modele: 'clavier', rot: PI / 2, texte: 'Clavier de l’armoire à pharmacie', ui: 'clavier', enigme: 'b_horloge',
      opts: { n: 4, titre: 'Armoire à pharmacie', indice: 'Quatre chiffres : deux pour les heures, deux pour les minutes.' } });
    c.objet({ id: 'b_fusB', item: 'fusible_b', x: 7.15, y: 1.0, z: -13.25, visible: false });
    c.objet({ id: 'b_calmB', item: 'calmant', x: 7.15, y: 1.0, z: -12.85, visible: false });
    c.deco({ modele: 'horloge', x: 4.6, y: 2.0, z: -17.82, rot: PI, param: { heure: D.hh + ':' + pad(D.mm) } });
    c.interactif({ id: 'b_pendule', x: 4.6, y: 2.2, z: -17.76, w: .45, hh: .45, d: .15, texte: 'Examiner la pendule du poste', action: (E, j) => E.message(j, 'La pendule du poste est arrêtée à ' + D.hh + ' h ' + pad(D.mm) + '. Quelqu’un a arraché la pile.') });
    c.interactif({ id: 'b_magneto', x: 4.45, y: .86, z: -10.55, w: .45, hh: .2, d: .32, modele: 'magneto', texte: 'Magnétophone (une cassette est déjà dedans)', action: (E, j, it, a) => lireCassette(E, j, a, 4.45, -10.55, 'b0') });
    c.interactif({ id: 'b_tel', x: 5.75, y: .84, z: -10.5, w: .26, hh: .15, d: .26, modele: 'telephone_cadran', texte: 'Le téléphone du poste', action: (E, j) => decrocher(E, j) });
    c.note({ id: 'b_journal', x: 5.05, y: .8, z: -10.6, modele: 'dossier', titre: 'Cahier de transmissions de nuit', opts: { style: 'journal' },
      contenu: '**Nuit du 13 au 14 mars 1987.** H. Marchal.\n\n2 h : le Dr Vasseur est descendu au bloc avec le patient de la 23. Pas d’anesthésiste. Il m’a dit de ne pas le déranger.\n\nJ’ai attendu. J’ai entendu la scie.\n\nQuand il est remonté, les gants pleins, j’ai **arrêté la pendule du poste**. Pour ne jamais oublier l’heure.\nJ’ai réglé le code de l’armoire sur cette heure-là : les heures, puis les minutes.\n\n(Celle du couloir s’est arrêtée toute seule, plus tard. Je ne veux pas savoir pourquoi.)\n\nJ’ai coupé le courant de l’aile. Il ne doit plus jamais rallumer son bloc.' });
    c.cachette({ type: 'casier', x: 7.5, z: -17.3, rot: PI / 2 });
    c.decal({ x: 4, y: .01, z: -14, face: 'sol', w: 1.2, h: 1.2, tex: 'tache', coul: '#1a1410' });
    c.declencheur({ id: 'b_t_poste', x: 2.6, z: -17.6, w: 5, d: 7, quand: (E) => { if (!E.flag('courant_B') && !E.flag('b_tel')) E.flag('b_tel', +E.t.toFixed(1)); } });

    /* ================= Radiologie ================= */
    c.deco({ modele: 'brancard', x: 4.4, z: -1.2, rot: 0, col: true });
    c.deco({ modele: 'b_appareil_radio', x: 6.1, z: -1.2, w: .5, h: 2.4, d: .5, col: true });
    c.interactif({ id: 'b_nega', x: 5, y: 1.55, z: 4.55, w: 1.9, hh: .75, d: .15, modele: null, texte: 'Le négatoscope : quatre radiographies', ui: 'note', enigme: 'b_negatoscope', titre: 'Le négatoscope',
      opts: { style: 'dossier' }, contenu: (e, st) => texteNegatoscope(D, !!st?.f?.courant_B) });
    c.lumiere({ id: 'b_nega_l', x: 5, z: 4.1, y: 1.6, coul: '#dce8ff', int: .55, portee: 4, type: 'aucun', flag: 'courant_B', clig: 0 });
    c.cachette({ type: 'casier', x: 1.65, z: 3.6, rot: -PI / 2 });
    c.deco({ modele: 'chaise', x: 3, z: 2.4, rot: .5 });
    c.decal({ x: 8.38, y: 2.4, z: -7.5, face: 'o', w: 1.4, h: .32, texte: '☢ RAYONS X', coul: '#d8b020' });
    c.decal({ x: 5.5, y: .01, z: -5, face: 'sol', w: 1.5, h: 1.5, tex: 'sang', coul: '#2e0303' });
    // cabine
    c.deco({ modele: 'boite', x: 8.85, z: -7.5, w: .5, h: 1, d: 2, coul: '#3a3e40', col: true });
    c.deco({ modele: 'bureau', x: 10.25, z: -9.5, rot: PI, col: true });
    c.note({ id: 'b_registre_radio', x: 9.85, y: .8, z: -9.5, modele: 'dossier', titre: 'Registre des examens, radiologie', opts: { style: 'dossier' }, contenu: () => texteRegistreRadio(D) });
    c.note({ id: 'b_mot_lhomme', x: 10.7, y: .8, z: -9.45, modele: 'papier', titre: 'Un mot, griffonné à la hâte', opts: { style: 'papier' },
      contenu: 'Je ne remets plus les pieds ici.\n\nLes crânes du Pavillon 13… il y a du métal dedans. Des agrafes, tordues exprès. Elles forment des **chiffres**. Il les numérote. De l’intérieur.\n\nJ’ai enfermé la clé de la morgue dans l’armoire plombée. Le code, ce sont ces chiffres, **dans l’ordre où j’ai fait les clichés**. Les dates sont au registre.\n\nLe négatoscope ne marche qu’avec le courant. Comme tout le reste ici. Comme lui.\n\n**B. Lhomme**, manipulateur radio' });
    c.deco({ modele: 'armoire', x: 11.57, z: -6.5, rot: PI / 2, col: true, coul: '#5a5e60' });
    c.interactif({ id: 'b_plomb', x: 11.27, y: 1.25, z: -6.15, w: .2, hh: .3, d: .25, modele: 'clavier', rot: PI / 2, texte: 'Armoire plombée (clavier électrique)', ui: 'clavier', enigme: 'b_negatoscope',
      opts: { n: 4, titre: 'Armoire plombée', indice: 'Quatre chiffres. Le clavier ne s’allume qu’avec le courant.' } });
    c.objet({ id: 'b_cleM', item: 'cle_morgue', x: 11.15, y: 1.05, z: -6.8, visible: false });
    c.objet({ id: 'b_serR', item: 'seringue', x: 11.15, y: 1.05, z: -6.45, visible: false });

    /* ================= Vestiaire des internes ================= */
    for (const x of [-27.2, -26.6, -26.0]) c.cachette({ type: 'casier', x, z: -3.55, rot: PI });
    for (const x of [-25.4, -24.8]) c.deco({ modele: 'casier', x, z: -3.55, rot: PI, col: true });
    c.deco({ modele: 'banc', x: -24, z: .6, rot: PI / 2, col: true });
    c.note({ id: 'b_schema1', x: -23.95, y: .53, z: .1, modele: 'papier', titre: 'Fiche d’intervention : tableau B (déchirée)', opts: { style: 'papier' },
      contenu: () => `**SAINT-AUBERT, SERVICES TECHNIQUES**\nTableau divisionnaire B (soins, bloc, morgue)\n\nAprès remplacement des **trois fusibles**, raccorder les câbles sur les bornes :\n\nBorne **I** : câble **${COUL[D.fils[0]]}**\nBorne **II** : câble **${COUL[D.fils[1]]}**\n\n(Le reste de la feuille a été arraché. Au dos, au crayon : « la suite est sur le mur du local, à la lumière noire ».)` });
    c.objet({ id: 'b_uv', item: 'uv', x: -24, y: .53, z: 1.1 });
    c.deco({ modele: 'etagere', x: -20.55, z: 1, rot: PI / 2, col: true });
    c.objet({ item: 'piles', x: -20.75, y: 1.02, z: 1.2 });
    c.decal({ x: -27.83, y: 1.6, z: 1, face: 'e', w: 1.6, h: 1, tex: 'griffes', coul: '#2a0505' });
    c.ecriture({ x: -27.83, y: 1.1, z: 2.6, face: 'e', texte: 'CACHE-TOI AVANT QUE ÇA RESPIRE', uv: true, w: 2.4, h: .4 });

    /* ================= Local électrique : tableau B + disjoncteur ouest ================= */
    c.interactif({ id: 'b_tab_fus', x: -15.2, y: 1.5, z: -3.72, w: .6, hh: .8, d: .22, modele: 'boitier', rot: PI, texte: 'Tableau électrique B : trois logements de fusibles', enigme: 'b_courant' });
    c.interactif({ id: 'b_tab_fils', x: -14.2, y: 1.5, z: -3.72, w: .6, hh: .8, d: .22, modele: 'boitier', rot: PI, texte: 'Bornes de raccordement (I à IV)', ui: 'cadran', enigme: 'b_courant',
      opts: { n: 4, symboles: COUL, titre: 'Raccorder les câbles', indice: 'De gauche à droite : bornes I, II, III, IV. Choisis la couleur du câble de chaque borne.' } });
    c.ecriture({ x: -12.4, y: 1.75, z: -3.83, face: 'n', uv: true, w: 2.2, h: .6, texte: 'III : ' + COUL[D.fils[2]] + '   IV : ' + COUL[D.fils[3]] });
    c.ecriture({ x: -14.7, y: 2.45, z: -3.83, face: 'n', texte: 'LA SUITE ? À LA LUMIÈRE NOIRE', coul: '#bdb7a0', w: 2.4, h: .28 });
    c.deco({ modele: 'boite', x: -11, z: -2.6, w: 1.4, h: 2, d: 1, coul: '#4a5052', col: true });
    c.deco({ modele: 'boite', x: -18.6, z: -2.6, w: 1, h: 1.6, d: 1, coul: '#3d4244', col: true });
    c.deco({ modele: 'tuyau', x: -12.5, y: 2.6, z: -3.7, rot: PI / 2, w: .15, h: .15, d: 6 });
    c.interactif({ id: 'b_disj_o', x: -19.7, y: 1.3, z: 1.5, modele: 'levier', rot: -PI / 2, texte: 'Disjoncteur du bloc, OUEST : abaisser', maintenir: true, enigme: 'b_disjoncteurs' });
    c.deco({ modele: 'boitier', x: -19.78, y: .2, z: 1.5, rot: -PI / 2 });
    c.decal({ x: -19.83, y: 2.1, z: 1.5, face: 'e', w: 1.6, h: .3, texte: 'DISJ. BLOC : OUEST', coul: '#d8b020' });
    c.deco({ modele: 'bureau', x: -17.4, z: 4.3, rot: 0, col: true });
    c.note({ id: 'b_consigne_o', x: -17.4, y: .8, z: 4.3, modele: 'papier', titre: 'Consigne de sécurité', opts: { style: 'papier' },
      contenu: '**CIRCUIT DU BLOC OPÉRATOIRE**\n\nEn cas de coupure, le bloc ne redémarre qu’après réarmement des disjoncteurs **OUEST** (ce local) et **EST** (local technique, au bout du couloir) **en même temps**.\n\nSécurité anti-arc : un disjoncteur abaissé seul remonte aussitôt.\n\nLe tableau B doit être sous tension.' });
    c.cachette({ type: 'casier', x: -9.43, z: -1, rot: PI / 2 });
    c.decal({ x: -15, y: .01, z: -1.5, face: 'sol', w: 1.4, h: 1.4, tex: 'tache', coul: '#111' });

    /* ================= Local technique : disjoncteur est ================= */
    c.interactif({ id: 'b_disj_e', x: 27.7, y: 1.3, z: 0, modele: 'levier', rot: PI / 2, texte: 'Disjoncteur du bloc, EST : abaisser', maintenir: true, enigme: 'b_disjoncteurs' });
    c.deco({ modele: 'boitier', x: 27.78, y: .2, z: 0, rot: PI / 2 });
    c.decal({ x: 27.83, y: 2.1, z: 0, face: 'o', w: 1.6, h: .3, texte: 'DISJ. BLOC : EST', coul: '#d8b020' });
    c.deco({ modele: 'chaudiere', x: 24, z: -1.8, col: true });
    c.deco({ modele: 'tuyau', x: 22, y: 2.5, z: -.5, rot: 0, w: .15, h: .15, d: 4 });
    c.deco({ modele: 'bureau', x: 21, z: 4.3, rot: 0, col: true });
    c.note({ id: 'b_consigne_e', x: 20.8, y: .8, z: 4.3, modele: 'papier', titre: 'Un mot scotché sur le bureau', opts: { style: 'papier' },
      contenu: () => `Pour Robert, de nuit :\n\nLe disjoncteur du bloc, c’est **ensemble ou rien** : un ici, un au local électrique, et on abaisse en même temps.\n\nTout seul ? Garde la manette en bas **trois bonnes secondes** : le cliquet la retient. Il tient à peu près **${RETARD[1]} secondes**, moins quand le ressort est fatigué. Après, cours. Et ne cours pas trop fort : il entend tout.\n\n**R.**` });
    c.cachette({ type: 'casier', x: 18.45, z: -2, rot: -PI / 2 });
    c.deco({ modele: 'caisse', x: 26.4, z: -3.2, w: .8, h: .8, d: .8, col: true });
    c.objet({ item: 'piles', x: 26.4, y: .83, z: -3.1 }); c.objet({ item: 'seringue', x: 20.6, y: .8, z: 4.4 });
    c.decal({ x: 22, y: 1.3, z: -3.84, face: 'n', w: 1.2, h: 1, tex: 'griffes', coul: '#2a0505' });

    /* ================= Morgue ================= */
    // la batterie de 12 tiroirs réfrigérés (dessinée dans preparer), contre le mur nord
    c.boite(-21.2, 19.7, 4.4, 2.15, { h: 2.3, mat: 'invisible' });
    D.tiroirs = [];
    for (let n = 1; n <= 12; n++) { const col = (n - 1) % 4, row = Math.floor((n - 1) / 4), x = -20.65 + col * 1.1, y = [1.8, 1.15, .5][row], q = D.morgue[n - 1];
      D.tiroirs.push([x, y]);
      c.interactif({ id: 'b_tiroir_' + n, x, y, z: 19.62, w: .95, hh: .56, d: .14, texte: 'Tiroir n° ' + n + ' : ' + q.nom + ' ' + q.pre[0] + '.', enigme: 'b_morgue' }); }
    { const [x, y] = D.tiroirs[D.cible - 1]; c.objet({ id: 'b_oeil', item: 'oeil_verre', modele: 'b_oeil', x, y: y + .1, z: 18.98, w: .12, hh: .1, d: .12, visible: false }); }
    c.deco({ modele: 'brancard', x: -24, z: 13, rot: 0, col: true }); c.deco({ modele: 'b_corps', x: -24, y: .92, z: 13, w: .5, h: .25, d: 1.75 });
    c.deco({ modele: 'brancard', x: -14, z: 12.4, rot: .15, col: true });
    c.fige({ x: -14.2, z: 16.6, rot: PI, flag: 'b_f_morgue', portee: 14 });
    c.deco({ modele: 'bureau', x: -10.5, z: 10.5, rot: PI / 2, col: true });
    c.note({ id: 'b_registre_morgue', x: -10.5, y: .8, z: 10.2, modele: 'dossier', titre: 'Registre de la chambre froide', opts: { style: 'dossier' }, contenu: () => texteRegistreMorgue(D) });
    c.objet({ item: 'calmant', x: -10.5, y: .82, z: 10.9 });
    for (const z of [10, 12.5]) c.deco({ modele: 'lavabo', x: -27.6, z, rot: -PI / 2 });
    c.cachette({ type: 'casier', x: -27.45, z: 15.5, rot: -PI / 2 }); c.cachette({ type: 'casier', x: -27.45, z: 18.5, rot: -PI / 2 });
    c.deco({ modele: 'chariot', x: -21.5, z: 14.8, rot: .3 });
    c.decal({ x: -19, y: .01, z: 16, face: 'sol', w: 3, h: 2, tex: 'sang', coul: '#240303' });
    c.decal({ x: -12, y: .01, z: 15, face: 'sol', w: .8, h: .8, tex: 'tache', coul: '#0c0c0c' });
    c.ecriture({ x: -19, y: 2.62, z: 21.83, face: 's', texte: 'UN SEUL EST À SA MÈRE', coul: '#4a0606', w: 3.2, h: .35 });
    c.declencheur({ id: 'b_t_morgue', x: -21.5, z: 7.3, w: 5, d: 2.6, quand: (E, j) => { E.flag('b_f_morgue', 1); E.flag('b_tiroir_seul', 1);
      const [x, y] = D.tiroirs[D.seul - 1]; E.son('b_tiroir', x, 19.4, 1.3);
      E.sousTitre('Au fond de la salle, un tiroir glisse tout seul sur ses rails.', '', 4.5, j); } });

    /* ================= Bloc opératoire (le repaire du Docteur) ================= */
    c.deco({ modele: 'table_operation', x: 2, z: 15, rot: 0, w: .7, h: 1, d: 2, col: true });
    c.deco({ id: 'b_scialytique', modele: 'lampe_scialytique', x: 2, y: 1.95, z: 15, w: 1.1, h: 1, d: 1.1 });
    c.lumiere({ id: 'b_scialy', x: 2, z: 15, y: 2.25, coul: '#fff4e4', int: 1.5, portee: 7, type: 'aucun', flag: 'b_bloc_ok', clig: 0 });
    c.deco({ modele: 'b_gueridon', x: 3.5, z: 13.7, w: .62, h: .92, d: .46 });
    c.interactif({ id: 'b_plateau_i', x: 3.5, y: .97, z: 13.7, w: .56, hh: .08, d: .4, modele: 'plateau_instruments', texte: 'Le plateau chirurgical n° 13 (cinq emplacements)', ui: 'cadran', enigme: 'b_plateau',
      opts: { n: 5, symboles: INSTR, titre: 'Plateau n° 13', indice: 'Cinq emplacements, de gauche à droite : un instrument par geste, dans l’ordre du protocole.' } });
    c.deco({ modele: 'chariot', x: .4, z: 13.7, rot: 0 });
    c.note({ id: 'b_lexique', x: .4, y: .95, z: 13.7, modele: 'papier', titre: 'Étiquette plastifiée, sur le chariot', opts: { style: 'papier' },
      contenu: '**PLATEAU N° 13 : un instrument par geste**\n\nInciser → **Scalpel**\nÉcarter → **Écarteur**\nSaisir → **Pince**\nClamper → **Clamp**\nCouper → **Ciseaux**\nSuturer → **Aiguille**\n\nPoser de gauche à droite, dans l’ordre du protocole affiché.' });
    c.deco({ modele: 'tableau', x: -5.83, y: 1.0, z: 15, rot: -PI / 2, param: { texte: D.proto.map((g, i) => (i + 1) + '. ' + (i === D.tache ? '▓▓▓▓▓▓▓' : GESTE[g])).join('\n') } });
    c.interactif({ id: 'b_protocole', x: -5.75, y: 1.5, z: 15, w: .1, hh: 1, d: 1.6, texte: 'Lire le protocole affiché', ui: 'note', titre: 'Protocole n° 13', opts: { style: 'papier' },
      contenu: '**PROTOCOLE OPÉRATOIRE N° 13**\nDr E. Vasseur. Ne pas modifier.\n\n' + D.proto.map((g, i) => (i + 1) + '. ' + (i === D.tache ? '▓▓▓▓▓▓ (une giclée de sang séché recouvre la ligne)' : GESTE[g])).join('\n') });
    c.decal({ x: -5.83, y: 2.25, z: 15, face: 'e', w: 1.8, h: .3, texte: 'PROTOCOLE N° 13', coul: '#c8c0a8' });
    c.decal({ x: -5.82, y: 1.3, z: 15.3, face: 'e', w: .7, h: .5, tex: 'sang', coul: '#3a0303' });
    for (const [x, z] of [[.6, 16.6], [3.4, 16.9]]) c.deco({ modele: 'potence_perfusion', x, z, w: .5, h: 2, d: .5 });
    c.deco({ modele: 'armoire', x: 9.57, z: 11.5, rot: PI / 2, col: true }); c.deco({ modele: 'vitrine', x: 9.6, z: 13.2, rot: PI / 2, col: true });
    c.cachette({ type: 'casier', x: 9.6, z: 17.2, rot: PI / 2 }); c.cachette({ type: 'casier', x: 9.6, z: 17.8, rot: PI / 2 });
    c.deco({ modele: 'lavabo', x: -5.6, z: 9.5, rot: -PI / 2 }); c.deco({ modele: 'lavabo', x: -5.6, z: 10.5, rot: -PI / 2 });
    c.decal({ x: 2, y: .01, z: 15, face: 'sol', w: 2.6, h: 3.4, tex: 'sang', coul: '#2a0202' });
    c.decal({ x: 2, y: .01, z: 18.5, face: 'sol', w: 1, h: 3, tex: 'marques', coul: '#2a0202' });
    c.ecriture({ x: -1, y: 2.1, z: 21.82, face: 's', texte: 'IL VOIT AVEC VOS YEUX', coul: '#4a0606', w: 3, h: .45 });
    c.fige({ x: -4.8, z: 20.6, rot: PI * .8, flag: 'b_f_bloc', portee: 16 });
    c.declencheur({ id: 'b_t_bloc', x: -1, z: 7.4, w: 6, d: 3, quand: (E, j) => { E.flag('b_f_bloc', 1); E.son('grondement', 2, 15, .7); E.son('b_ressort', 2, 15, .8);
      E.sousTitre('Le scialytique s’allume seul. Il éclaire une table vide… dont le drap est encore tiède.', '', 5.5, j); E.hallucination(j, 'chuchote'); } });

    /* ================= Le cabinet du Dr Vasseur ================= */
    c.deco({ modele: 'bureau', x: 2, z: 29.1, rot: 0, col: true }); c.deco({ modele: 'fauteuil', x: 2, z: 28.1, rot: PI });
    c.note({ id: 'b_journal_vasseur', x: 1.55, y: .8, z: 29.1, modele: 'dossier', titre: 'Notes personnelles du Dr E. Vasseur', opts: { style: 'journal' },
      contenu: '**14 février 1987.** L’œil n’est qu’une fenêtre. Ce qui regarde se tient derrière. Si l’on ferme la fenêtre, ce qui regarde ne s’en va pas : il cherche une autre ouverture.\n\n**2 mars.** Sujet n° 9, énucléation bilatérale. Il suit toujours mes mains. Il me décrit le couloir, la porte, l’infirmière Marchal qui pleure dans le poste. Il ne s’est pas trompé une seule fois.\n\n**9 mars.** Les sujets ont compris la règle d’eux-mêmes : ils ne bougent que lorsque personne ne les regarde. Ils disent que c’est **lui** qui le leur demande. Celui qui passe quand la lumière baisse.\n\n**13 mars.** J’ai scellé l’œil du Treize dans la cire, avec les deux autres sceaux. Tant que les trois tiennent, la grille ne s’ouvrira pour personne. Ni pour eux, ni pour moi.\n\n(D’une autre encre, tremblée :) **Je les entends taper aux tiroirs. Il faut que quelqu’un vienne ouvrir.**' });
    c.interactif({ id: 'b_magneto2', x: 2.6, y: .86, z: 29.05, w: .45, hh: .2, d: .32, modele: 'magneto', texte: 'Le magnétophone du docteur', action: (E, j, it, a) => lireCassette(E, j, a, 2.6, 29.05, 'b2') });
    for (const z of [24.2, 26.4]) c.deco({ modele: 'etagere', x: -5.62, z, rot: -PI / 2, col: true });
    for (let i = 0; i < 6; i++) c.deco({ modele: 'bocal_labo', x: -5.55, y: [.55, 1.0, 1.45][i % 3] + .02, z: 23.8 + Math.floor(i / 3) * 2.2 + (i % 2) * .5, w: .16, h: .26, d: .16, param: { i } });
    c.deco({ modele: 'boite', x: 7.6, z: 26, w: .6, h: 1.1, d: .6, mat: 'bois', col: true });
    c.interactif({ id: 'b_sceau_i', x: 7.55, y: 1.36, z: 26, w: .52, hh: .52, d: .12, modele: 'sceau_oeil', rot: PI / 2, texte: 'Le Sceau de l’Œil : une orbite vide, creusée dans la cire', enigme: 'b_sceau' });
    c.decal({ x: 9.83, y: 1.6, z: 26, face: 'o', w: 1.6, h: 1.6, tex: 'sang', coul: '#3a0303' });
    c.cachette({ type: 'lit', x: -3.4, z: 26.2, rot: 0 });
    c.deco({ modele: 'cadre', x: 6, y: 1.3, z: 29.42, rot: 0, param: { raye: 1 } });
    c.ecriture({ x: 2, y: 2.3, z: 29.42, face: 's', texte: 'TANT QUE LES SCEAUX TIENNENT', uv: true, w: 3.2, h: .4 });
    c.declencheur({ id: 'b_t_repaire', x: -1, z: 22.2, w: 6, d: 2, quand: (E, j) => { E.sousTitre('Le cabinet du Dr Vasseur. Ça sent la cire chaude… et l’éther.', '', 4.5, j); E.hallucination(j, 'visage'); } });

    /* ================= Stérilisation ================= */
    for (const x of [16.6, 19]) c.deco({ modele: 'b_autoclave', x, z: 17.4, w: 1, h: 1.4, d: .8, col: true });
    for (const z of [10, 12.6]) c.deco({ modele: 'etagere', x: 27.62, z, rot: PI / 2, col: true });
    c.deco({ modele: 'bureau', x: 24, z: 14.5, rot: 0, col: true });
    c.note({ id: 'b_inventaire', x: 23.7, y: .8, z: 14.5, modele: 'dossier', titre: 'Inventaire des plateaux, 12 mars 1987', opts: { style: 'dossier' },
      contenu: () => `**STÉRILISATION : inventaire des plateaux**\n\nPlateau 7 : complet.\nPlateau 9 : complet.\nPlateau 11 : envoyé en réparation.\nPlateau 13 (Dr Vasseur) : **${INSTR[D.exclu]} retiré**, ${D.casse}. Non remplacé : le docteur refuse qu’on touche à son plateau.\n\nRappel : six instruments par plateau, mais le n° 13 n’en garde que cinq. Un par geste, dans l’ordre du protocole affiché au bloc.` });
    c.objet({ item: 'cassette_b1', x: 24.4, y: .82, z: 14.6 });
    c.objet({ item: 'seringue', x: 27.4, y: 1.0, z: 10 });
    c.cachette({ type: 'casier', x: 14.45, z: 12, rot: -PI / 2 });
    c.ecriture({ x: 14.17, y: 1.6, z: 15, face: 'e', texte: 'LE TREIZE N’EST PAS MORT', uv: true, w: 2.6, h: .4 });
    c.decal({ x: 18, y: .01, z: 12, face: 'sol', w: 1.2, h: 1.2, tex: 'tache', coul: '#101010' });
    c.declencheur({ id: 'b_t_ster', x: 19, z: 7.3, w: 4, d: 2.4, quand: (E, j) => { E.son('claque', 16.6, 17, 1.2); E.hallucination(j, 'pas'); } });

    /* ================= Déclencheurs du couloir (frayeurs) ================= */
    c.declencheur({ id: 'b_t_entree', x: -1.2, z: -30, w: 2.4, d: 2.6, quand: (E, j) => {
      if (!E.flag('courant_B')) E.objectif('Aile B : rétablissez le courant. Trouvez les trois fusibles du tableau électrique');
      E.sousTitre('Aile B. Ça sent l’éther et la rouille. Aucune lumière : rien que ta lampe.', '', 5, j); } });
    c.declencheur({ id: 'b_t_sas', x: -1.2, z: -24.3, w: 2.4, d: 2, une_fois: false, quand: (E, j) => {
      if (E.flag('b_claque') || !E.porteOuverte('b_sas')) return;
      if (E.tous().some(o => { const [x, z] = loc(E, o); return Math.abs(z + 25) < .75 && Math.abs(x) < 1.3; })) return;
      E.flag('b_claque', 1); E.porte('b_sas', { ouvert: false }); E.son('claque', 0, -25, 1.4); E.effet('secousse', .5);
      file(E, [[.8, 'st', '(La porte s’est refermée derrière vous. Personne ne l’a touchée.)', '', 4.5], [4, 'hal', 'chuchote', [j.k]]]); } });
    c.declencheur({ id: 'b_t_fauteuil', x: -1.2, z: -13.6, w: 2.4, d: 2, quand: (E) => { E.flag('b_fauteuil', 1); E.son('grince', 0, -5, 1.2); } });

    /* ================= Le Docteur : patrouille, repères ================= */
    // (les points de la morgue, du bloc et du cabinet sont ajoutés par avancer() quand leurs portes sont déverrouillées : le moteur bloque le Docteur sur un point inaccessible)
    c.patrouille([[0, -22], [0, -12], [0, 0], [-24, 6], [-12, 6], [10, 6], [24, 6], [21, 12], [5, -3], [-15, 0], [24, 1.5], [-24, 1]]);
    c.repere('b_entree', 0, -28, PI); c.repere('b_couloir', 0, -10, PI); c.repere('b_poste', 4.5, -14.5, 0); c.repere('b_radio', 5, 1.5, PI);
    c.repere('b_cabine', 10.25, -6.5, 0); c.repere('b_vest', -24, 2, 0); c.repere('b_elec', -15, -1, 0); c.repere('b_tech', 25.5, 1, -PI / 2);
    c.repere('b_morgue', -19, 15, PI); c.repere('b_bloc', 2, 11, PI); c.repere('b_repaire', 4, 25.5, -PI / 2); c.repere('b_ster', 21, 11, PI);
    c.repere('b_douches', -4, -1, PI / 2); c.repere('b_linge', -3, -9, PI / 2); c.repere('b_ch23', 4.5, -21, -PI / 2); c.repere('b_transversal', 0, 6, PI / 2);

    /* ================================== LES ÉNIGMES ================================== */
    // 1. L'armoire du poste infirmier
    c.enigme({ id: 'b_horloge', nom: 'L’armoire du poste infirmier', etat: { essais: 0 },
      solution: () => D.codeArmoire + ' (pendule du poste arrêtée à ' + D.hh + ' h ' + pad(D.mm) + ')',
      interagir(E, j, cible, a) { if (E.etat.ok) { E.message(j, 'L’armoire est déjà ouverte.'); return; } if (a.v == null) return;
        if (String(a.v) === D.codeArmoire) { E.etat.ok = 1; E.etat.par = j.id; }
        else { E.etat.essais++; E.refuser(j, 'Bip sec. Le voyant reste rouge.'); E.son('faux', 7.2, -12.7, .8); E.bruit(7, -12.7, 8); if (E.etat.essais % 3 === 0) E.hallucination(j, 'chuchote'); } },
      resolue: e => !!e.ok,
      surResolution(E) { E.son('bon', 7.2, -12.7, 1); E.objet('b_fusB', true); E.objet('b_calmB', true);
        E.message(null, 'L’armoire à pharmacie s’ouvre. Derrière les flacons, un fusible à culot rouge.', '#ffd166'); },
      aideBot(E, bot) { return E.humains().some(h => E.dans(h, 1.2, -18, 6.8, 8)) ? { dire: 'L’infirmière parle d’une pendule arrêtée… celle du poste, pas celle du couloir.' } : null; } });

    // 2. Le courant : trois fusibles + quatre câbles
    c.enigme({ id: 'b_courant', nom: 'Le tableau électrique B', etat: { f: 0, err: 0 },
      solution: e => 'fusibles ' + (e.f || 0) + '/3 (chevet ' + ['ch. 21', 'ch. 22', 'ch. 23'][D.fusA] + ', armoire du poste, lingerie) · câbles ' + D.fils.map((k, i) => BORNES[i] + '=' + COUL[k]).join(' '),
      interagir(E, j, cible, a) { const e = E.etat; if (e.ok) { E.message(j, 'Le tableau ronronne. Le courant passe.'); return; }
        if (cible.id === 'b_tab_fus') {
          if (e.f >= 3) { E.message(j, 'Les trois fusibles sont en place. Reste à raccorder les câbles, à droite.'); return; }
          if (a.it === 'fusible_b') { E.retirer(j, 'fusible_b'); e.f++; E.son('clic', -15.2, -3.7, 1); E.message(j, 'Fusible enfoncé (' + e.f + '/3).' + (e.f === 3 ? ' Il faut maintenant raccorder les câbles.' : ''), '#ffe08a'); return; }
          if (a.it === 'fusible') { E.refuser(j, 'Ce fusible-là n’a pas le bon calibre. Il faut ceux de l’aile B, à culot rouge.'); return; }
          if (E.a(j, 'fusible_b')) { E.message(j, 'Prends le fusible en main (molette ou 1 à 9), puis E sur le tableau.'); return; }
          E.refuser(j, 'Trois logements de fusibles. ' + (3 - e.f) + ' vide' + (3 - e.f > 1 ? 's' : '') + '. Quelqu’un les a retirés exprès.'); return; }
        if (a.v == null) return;
        if (e.f < 3) { E.refuser(j, 'Sans les trois fusibles, le tableau est mort. Brancher les câbles ne servirait à rien.'); return; }
        const v = lireCadran(a.v, COUL, 4);
        if (v && v.every((k, i) => k === D.fils[i])) { e.ok = 1; e.par = j.id; return; }
        e.err++; E.son('b_etincelle', -14.2, -3.7, 1.3); E.effet('b_etincelles', { x: -14.2, y: 1.5, z: -3.6 }); E.effet('flash', .7, j);
        E.blesser(j, 14 * E.D.degats, 8); E.bruit(-14.2, -3.7, 22); E.refuser(j, 'Un arc électrique te mord la main ! Mauvais branchement.');
        if (e.err >= 3 && E.docteur.actif()) E.docteur.alerter(-14.5, -1); },
      resolue: e => !!e.ok,
      surResolution(E) { E.etat.f = 3; E.flag('courant_B', 1); E.effet('lumieres', 2.4); E.son('courant', -14.7, -3.6, 1.3);
        E.message(null, '⚡ Le courant revient dans l’aile B. Les néons claquent un à un…', '#ffe08a');
        file(E, [[1, 'son', 'b_interphone', 0, -10, 1], [1, 'son', 'b_interphone', 2, 6, 1], [1.6, 'st', '« Le docteur Vasseur est attendu au bloc opératoire. »', 'Interphone', 4.5],
          [6.6, 'st', '« Le docteur Vasseur est attendu au bloc. Préparez le patient. »', 'Interphone', 4.5], [11.5, 'st', 'Quelque part dans l’aile, des pas lourds se mettent en marche.', '', 4.5], [11.5, 'doc', -14.5, 1]]);
        E.objectif('Aile B : réarmez les deux disjoncteurs du bloc (ouest et est) en même temps'); },
      aideBot(E, bot) { if (E.humains().some(h => E.dans(h, -20, -4, 11, 8.8))) return { dire: E.etat.f < 3 ? 'Il manque des fusibles… l’infirmière parlait d’une armoire, d’une lingerie et d’une chambre.' : 'Les câbles… la fiche du vestiaire donne le début, le reste est écrit à la lumière noire.' }; return null; } });

    // 3. Le négatoscope : les chiffres dans les crânes, dans l'ordre des examens
    c.enigme({ id: 'b_negatoscope', nom: 'Les radiographies du Treize', etat: { essais: 0 },
      solution: () => D.codePlomb + ' (ordre des dates : ' + [...D.films].sort((a, b) => a.jour - b.jour).map(f => f.nom + ' ' + f.jour + ' mars').join(', ') + ')',
      interagir(E, j, cible, a) { const e = E.etat;
        if (cible.id === 'b_nega') { if (a.type === 'lu' && E.flag('courant_B') && !e.vu) { e.vu = 1; file(E, [[1.2, 'hal', 'visage', [j.k]], [1.4, 'st', 'Sur le film C, l’espace d’un instant, le crâne a tourné la tête vers toi.', '', 4, [j.k]]]); } return; }
        if (e.ok) { E.message(j, 'L’armoire plombée est ouverte.'); return; } if (a.v == null) return;
        if (!E.flag('courant_B')) { E.refuser(j, 'Le clavier reste éteint. Pas de courant.'); return; }
        if (String(a.v) === D.codePlomb) { e.ok = 1; e.par = j.id; }
        else { e.essais++; E.refuser(j, 'Trois bips rageurs. Le pêne ne bouge pas.'); E.son('faux', 11.2, -6.15, .9); E.bruit(11, -6.2, 10); if (e.essais % 2 === 0) E.hallucination(j, 'rire'); } },
      resolue: e => !!e.ok,
      surResolution(E) { E.son('bon', 11.2, -6.15, 1); E.son('verrou', 11.2, -6.15, 1); E.objet('b_cleM', true); E.objet('b_serR', true);
        E.message(null, 'L’armoire plombée s’ouvre dans un soupir. Une clé pend à un crochet : « CH. FROIDE ».', '#ffd166'); } });

    // 4. Les tiroirs de la morgue
    c.enigme({ id: 'b_morgue', nom: 'Les tiroirs de la morgue', etat: { ouverts: [], err: 0 },
      solution: () => { const q = D.morgue[D.cible - 1]; return 'tiroir n° ' + D.cible + ' (' + q.nom + ' ' + q.pre + ', ' + (q.s ? 'femme' : 'homme') + ', ' + q.sej + ' jours, ' + q.m + ')'; },
      interagir(E, j, cible, a) { const e = E.etat, n = +String(cible.id).split('_')[2]; if (!n) return;
        if (e.ouverts.includes(n)) { E.message(j, n === D.cible ? 'Le corps te fixe de son orbite vide.' : 'Ce tiroir est déjà ouvert. Le corps ne bouge plus… pour l’instant.'); return; }
        if (n === D.seul && E.flag('b_tiroir_seul')) { E.message(j, 'Ce tiroir s’est ouvert tout seul. Sous le drap, les yeux du mort sont grands ouverts. Ce n’est pas celui que tu cherches.'); return; }
        e.ouverts.push(n); E.son('b_tiroir', D.tiroirs[n - 1][0], 19.4, 1.1);
        if (n === D.cible) { e.ok = 1; e.par = j.id; return; }
        e.err++; E.jumpscare(j, 'fige'); E.blesser(j, 14 * E.D.degats, 20); E.bruit(-19, 18, 12); E.son('cri', D.tiroirs[n - 1][0], 19.2, .9);
        const phr = ['Le corps se redresse d’un coup et t’agrippe le bras !', 'Une main jaillit du drap et te laboure le visage.', 'Le tiroir est vide… puis quelque chose te souffle dans la nuque.', 'Le cadavre ouvre la bouche. Il en sort un rire qui n’est pas le sien.'];
        E.refuser(j, phr[(n + e.err) % phr.length]); E.hallucination(j, e.err % 2 ? 'rire' : 'sang');
        if (e.err >= 3 && E.docteur.actif()) E.docteur.alerter(-19, 12); },
      resolue: e => !!e.ok,
      surResolution(E) { const e = E.etat; if (!e.ouverts.includes(D.cible)) e.ouverts.push(D.cible); E.objet('b_oeil', true);
        E.message(null, 'Sous le drap, un visage jeune. Dans son orbite gauche, un œil de verre… qui te suit quand tu bouges.', '#ffd166'); E.son('pleur', -19, 18, .6); },
      aideBot(E, bot) { return E.humains().some(h => E.dans(h, -28, 7.2, 18, 14.8)) ? { dire: 'N’ouvre pas les tiroirs au hasard… Il faut savoir qui on cherche.' } : null; } });

    // 5. COOP : les deux disjoncteurs du bloc (alternative solo : le cliquet temporisé)
    c.enigme({ id: 'b_disjoncteurs', nom: 'Les disjoncteurs du bloc', etat: { ho: null, he: null, arm: '', fin: 0, deux: null },
      solution: () => 'abaisser les disjoncteurs OUEST (local électrique) et EST (local technique) ensemble 1,2 s · seul : tenir l’un 3 s (cliquet ' + RETARD.join('/') + ' s selon la difficulté) puis courir à l’autre',
      interagir(E, j) { if (!E.flag('courant_B')) E.refuser(j, 'La manette descend, puis remonte mollement. Pas de courant dans le tableau B.'); else E.message(j, 'Maintiens E pour garder la manette en bas.'); },
      avancer(E, dt) { const e = E.etat; if (e.ok || !E.flag('courant_B')) return;
        const o = E.tenants('b_disj_o').length > 0, es = E.tenants('b_disj_e').length > 0, t = +E.t.toFixed(2);
        if (o && e.ho == null) e.ho = t; if (!o && e.ho != null) e.ho = null;
        if (es && e.he == null) e.he = t; if (!es && e.he != null) e.he = null;
        if (!e.arm) { const s = e.ho != null && t - e.ho >= 3 && !es ? 'o' : e.he != null && t - e.he >= 3 && !o ? 'e' : '';
          if (s) { e.arm = s; e.fin = +(t + RETARD[E.difficulte] ).toFixed(2); const [x, z] = s === 'o' ? [-19.7, 1.5] : [27.7, 0]; E.son('b_ressort', x, z, 1.2);
            for (const h of E.tenants(s === 'o' ? 'b_disj_o' : 'b_disj_e')) E.message(h, 'Clac ! Le cliquet retient la manette. Tu as ' + RETARD[E.difficulte] + ' secondes pour abaisser l’autre disjoncteur !', '#ffe08a'); } }
        else if (t >= e.fin) { const [x, z] = e.arm === 'o' ? [-19.7, 1.5] : [27.7, 0]; e.arm = ''; e.fin = 0; E.son('b_ressort', x, z, 1.4); E.son('claque', x, z, .8); E.bruit(x, z, 9); }
        const bo = o || e.arm === 'o', be = es || e.arm === 'e';
        if (bo && be) { if (e.deux == null) e.deux = t; else if (t - e.deux >= 1.2) e.ok = 1; } else if (e.deux != null) e.deux = null; },
      resolue: e => !!e.ok,
      surResolution(E) { const e = E.etat; e.arm = ''; E.flag('b_bloc_ok', 1); E.son('gong', 2, 7.2, 1.2); E.son('b_ressort', -19.7, 1.5, 1); E.son('b_ressort', 27.7, 0, 1);
        E.message(null, 'Deux claquements sourds, aux deux bouts de l’aile. Les portes du bloc opératoire s’écartent.', '#ffd166');
        file(E, [[2.5, 'st', 'Au fond du bloc, sous le scialytique, quelque chose se redresse lentement.', '', 4.5], [3, 'docApp', 6, 20.5], [3.4, 'doc', 2, 8.5]]);
        E.objectif('Le bloc est ouvert : préparez le plateau chirurgical selon le protocole'); },
      aideBot(E, bot) { if (!E.flag('courant_B')) return null;
        const hO = E.tenants('b_disj_o').some(h => !h.bot) || E.humains().some(h => E.dans(h, -20, -4, 11, 8.8)), hE = E.tenants('b_disj_e').some(h => !h.bot) || E.humains().some(h => E.dans(h, 18, -4, 10, 8.8));
        if (hO && !hE) return { tenir: 'b_disj_e' }; if (hE && !hO) return { tenir: 'b_disj_o' };
        return E.humains().some(h => dansZone(E, h)) ? { dire: 'Un disjoncteur à chaque bout du couloir… Va à l’un, je cours à l’autre !' } : null; } });

    // 6. Le plateau chirurgical
    c.enigme({ id: 'b_plateau', nom: 'Le plateau chirurgical n° 13', etat: { err: 0 },
      solution: () => D.proto.map(k => INSTR[k]).join(' · ') + ' (ligne ' + (D.tache + 1) + ' tachée ; ' + INSTR[D.exclu] + ' retiré)',
      interagir(E, j, cible, a) { const e = E.etat; if (e.ok) { E.message(j, 'Le plateau est prêt. Le docteur peut opérer.'); return; } if (a.v == null) return;
        const v = lireCadran(a.v, INSTR, 5);
        if (v && v.every((k, i) => k === D.proto[i])) { e.ok = 1; e.par = j.id; return; }
        e.err++; E.son('alerte', 2, 15, .9); E.effet('flash', .5, j); E.effet('lumieres', 1.5); E.blesser(j, 0, 12); E.bruit(2, 15, 16 + e.err * 4);
        E.refuser(j, ['Le scialytique vire au rouge. Quelque part, quelqu’un soupire d’impatience.', 'Une voix, tout contre ton oreille : « Non. Recommencez. »', 'Les instruments tremblent sur le plateau. Le bloc attend.'][e.err % 3]);
        if (e.err >= 3 && E.docteur.actif()) { if (E.difficulte >= 2) E.docteur.chasser(j); else E.docteur.alerter(2, 12); } },
      resolue: e => !!e.ok,
      surResolution(E) { E.son('verrou', 2, 22, 1.2); E.son('bon', 3.5, 13.7, 1);
        E.message(null, 'Le plateau s’enfonce de quelques millimètres. Un déclic : la porte capitonnée du fond se déverrouille.', '#ffd166');
        E.objectif('Le cabinet du Dr Vasseur : brisez le Sceau de l’Œil'); },
      aideBot(E, bot) { return E.humains().some(h => E.dans(h, -6, 7.2, 16, 14.8)) ? { dire: 'Une ligne du protocole est couverte de sang… la stérilisation doit savoir quel instrument manque.' } : null; } });

    // 7. Le Sceau de l'Œil (brise le sceau B)
    c.enigme({ id: 'b_sceau', nom: 'Le Sceau de l’Œil', sceau: 'B', etat: {},
      solution: () => 'poser l’œil de verre (tiroir n° ' + D.cible + ' de la morgue) dans la cire du sceau',
      interagir(E, j, cible, a) { if (E.etat.ok) { E.message(j, 'La cire est fendue en deux. L’œil de verre te regarde encore.'); return; }
        if (a.it === 'oeil_verre') { E.retirer(j, 'oeil_verre'); E.etat.ok = 1; E.etat.par = j.id; return; }
        if (E.a(j, 'oeil_verre')) { E.message(j, 'Prends l’œil de verre en main (molette ou 1 à 9), puis E sur le sceau.'); return; }
        E.refuser(j, 'Un grand sceau de cire rouge, gravé d’un œil. Au centre, l’orbite est vide. Il manque quelque chose… un œil.'); E.hallucination(j, 'chuchote'); },
      resolue: e => !!e.ok,
      surResolution(E) { E.flag('b_final', 1); E.effet('rouge', 1); E.effet('lumieres', 4); E.effet('secousse', .9); E.son('grondement', 2, 26, 1.4); E.son('sceau', 7.5, 26, 1);
        E.message(null, 'L’œil de verre s’enfonce dans la cire… Le Sceau de l’Œil se fend en deux avec un bruit d’os.', '#ff7b6b');
        file(E, [[2, 'st', '« Merci. »', 'Dr Vasseur', 3.5], [3.6, 'st', 'La voix venait de juste derrière toi.', '', 3.5], [4, 'docApp', -22, 6], [4.3, E.difficulte > 0 ? 'chasse' : 'doc', 0, 6], [5, 'st', 'IL ARRIVE. QUITTEZ L’AILE B !', '', 3.5]]);
        E.objectif('Le Sceau de l’Œil est brisé : retournez à l’accueil, vite'); } });
  },

  /* ---------- Hôte : scripts de la zone ---------- */
  avancer(E, dt) { const D = E.donnees;
    deroulerFile(E);
    // le repaire du Docteur : ses points de patrouille s'ajoutent quand les portes s'ouvrent (carte de l'hôte seulement)
    { const M = E.M, P = M._bP || (M._bP = {}), pm = M.portes.find(p => p.id === 'b_p_morgue');
      const ajout = (k, ok, pts) => { if (P[k] || !ok) return; P[k] = 1; for (const [x, z] of pts) M.patr.push({ x: x + E.ox, z: z + E.oz, zone: ZID }); };
      ajout('bloc', E.flag('b_bloc_ok'), [[2, 11], [-2, 18], [6, 19.5], [2, 18]]);
      ajout('cabinet', E.resolue('b_plateau'), [[2, 26], [-1.5, 24.5]]);
      ajout('morgue', pm && E.W.st.po[pm.i] && !E.W.st.po[pm.i][1], [[-19, 13], [-24, 16], [-14, 10]]); }
    // le téléphone du poste qui sonne… sans courant
    const tel = E.flag('b_tel');
    if (tel && !E.flag('b_tel_rep')) { const k = Math.floor((E.t - tel) / 3.2); if (k > (E.flag('b_tel_k') ?? -1)) { if (k >= 9) E.flag('b_tel_rep', 2); else { E.flag('b_tel_k', k); E.son('b_sonnerie', 5.75, -10.5, 1.1); } } }
    // le miroir des douches
    const mt = E.flag('b_miroir_t'); if (mt && !E.flag('b_miroir') && E.t >= mt) { E.flag('b_miroir', 1); E.son('goutte', -7.4, -3, 1.2); const ks = E.humains().filter(h => E.dans(h, -8, -6, 6.8, 10.8)).map(h => h.k);
      file(E, [[0, 'hal', 'chuchote', ks], [.4, 'st', 'Sur le miroir, quelque chose a écrit avec les doigts. De l’intérieur.', '', 4.5, ks]]); }
    // gouttes, grincements, tiroirs qui claquent au loin : l'aile respire
    const ici = E.humains().filter(h => dansZone(E, h)); if (!ici.length) return;
    const nx = E.flag('b_amb') || 0; if (E.t < nx) return; E.flag('b_amb', +(E.t + 14 + E.hasard() * 22).toFixed(1));
    const j = ici[Math.floor(E.hasard() * ici.length)], [x, z] = loc(E, j), noir = !E.flag('courant_B'), rr = E.hasard();
    if (rr < .3) E.son('goutte', x + (E.hasard() - .5) * 8, z + (E.hasard() - .5) * 8, .8);
    else if (rr < .5) E.son('b_tiroir', D.tiroirs[Math.floor(E.hasard() * 12)][0], 19.4, .9);
    else if (rr < .65) E.son('grince', x + (E.hasard() - .5) * 12, z + 6, .7);
    else if (rr < .8 && noir) E.hallucination(j, 'pas');
    else if (rr < .9) E.son('craque', x, z + 4, .6);
    else if (noir) E.hallucination(j, 'chuchote'); },

  /* ---------- Client : décor dessiné à la main, animations ---------- */
  preparer(R) { try { preparerB(R); } catch (err) { console.error('[aileB] preparer', err); } },
  rendu(R, dt) { renduB(R, dt); }
});

/* ---------- Cassettes et téléphone (hôte) ---------- */
function lireCassette(E, j, a, x, z, defaut) { const fin = E.flag('b_mag_fin') || 0; if (E.t < fin) { E.message(j, 'La bande tourne encore…'); return; }
  const k = a?.it === 'cassette_b1' ? 'b1' : defaut, T = { b0: K_B0, b1: K_B1, b2: K_B2 }[k], ks = autour(E, x, z, 12);
  E.son('cassette', x, z, 1); E.flag('b_mag_fin', +(E.t + T.at(-1)[0] + 1).toFixed(1)); E.flag('b_cas_' + k, 1);
  file(E, T.map(([d, t, q, du]) => [d + .4, 'st', t, q, du, ks]));
  if (k === 'b2' && !E.flag('b_rire2')) { E.flag('b_rire2', 1); file(E, [[24.4, 'son', 'rire', x, z, .8]]); }
  if (k === 'b1') file(E, [[33.9, 'fx', 'lumieres', 1.5]]); }
function decrocher(E, j) { const ks = autour(E, 5.75, -10.5, 9);
  if (E.flag('b_tel') && !E.flag('b_tel_rep')) { E.flag('b_tel_rep', 1); E.son('clic', 5.75, -10.5, 1); E.blesser(j, 0, 8);
    file(E, K_TEL.map(([d, t, q, du]) => [d + .3, 'st', t, q, du, ks]).concat([[4, 'hal', 'chuchote', [j.k]]])); return; }
  if (!E.flag('courant_B')) { E.message(j, 'Pas de tonalité. Évidemment : il n’y a pas de courant.'); return; }
  if (!E.flag('b_tel2')) { E.flag('b_tel2', 1); file(E, [[.3, 'st', '[Une tonalité… puis, au bout du fil, quelqu’un qui retient son souffle.]', 'Téléphone', 4.5, ks], [4.8, 'st', '« Bloc opératoire, j’écoute. »', 'Dr Vasseur', 3.5, ks]]); E.blesser(j, 0, 6); return; }
  E.message(j, 'Le fil est coupé. Il l’a toujours été.'); }

/* ---------- Textes calculés (négatoscope, registres) ---------- */
function texteNegatoscope(D, allume) {
  if (!allume) return 'Quatre films sont pincés sur une vitre éteinte. À contre-jour de ta lampe, on ne devine que des ombres d’os.\n\nIl faudrait du **courant** pour les éclairer.';
  return 'La vitre s’allume en grésillant. Quatre clichés de crânes, tous du Pavillon 13.\n\n' + D.ordreFilms.map((fi, p) => { const f = D.films[fi];
    return `**Film ${'ABCD'[p]}** : ${f.nom} ${f.ini}. (${f.ex}). Dans l’os, des agrafes tordues dessinent nettement un **${f.ch}**.`; }).join('\n\n') + '\n\nAucune date sur les films. Seulement les noms.'; }
function texteRegistreRadio(D) { const l = [...D.films, ...D.autresRadio].sort((a, b) => a.nom.localeCompare(b.nom, 'fr'));
  return '**REGISTRE DES EXAMENS, RADIOLOGIE, AILE B**\n(classé par ordre alphabétique)\n\n' + l.map(f => `${f.nom} ${f.ini}. : ${f.ex}, le **${f.jour} mars 1987**`).join('\n') + '\n\nVisa du médecin demandeur : **E. V.** (sur chaque ligne)'; }
function texteRegistreMorgue(D) {
  return '**CHAMBRE FROIDE, AILE B : registre des entrées, mars 1987**\n(Recopié de la main du Dr Vasseur. Les noms ont été « corrigés ».)\n\n' + D.morgue.map(q => `**${q.n}.** ${q.nom} ${q.pre}, ${q.s ? 'femme' : 'homme'}, ${q.age} ans · ${q.sej} jours au Pavillon · ${q.m}`).join('\n'); }

/* ================================== RENDU (client) ================================== */
const MT = {};
let B = null;   // ce que preparer a construit (rendu s'en sert)
function ctex(T, w, h, f) { const cv = document.createElement('canvas'); cv.width = w; cv.height = h; f(cv.getContext('2d'), w, h); const t = new T.CanvasTexture(cv); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const ms = (T, k, o) => MT[k] || (MT[k] = new T.MeshStandardMaterial(o));
function bx(T, g, w, h, d, x, y, z, m) { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; }
function cy(T, g, r1, r2, h, x, y, z, m, s = 14) { const o = new T.Mesh(new T.CylinderGeometry(r1, r2, h, s), m); o.position.set(x, y, z); o.castShadow = true; o.receiveShadow = true; g.add(o); return o; }
function sp(T, g, r, x, y, z, m, s = 14) { const o = new T.Mesh(new T.SphereGeometry(r, s, Math.max(6, s * .7 | 0)), m); o.position.set(x, y, z); o.castShadow = true; g.add(o); return o; }

/* modèles de repli pour les noms d'assets que le moteur ne connaît pas (remplacés par les GLB du manifest s'ils existent) */
const BUILD = {
  table_operation(T, g, R) { const me = R.mat('metal'), cuir = ms(T, 'b_vert', { color: '#34493f', roughness: .55 });
    bx(T, g, .62, .06, .9, 0, .04, 0, me); cy(T, g, .14, .18, .72, 0, .42, 0, me); bx(T, g, .5, .08, .6, 0, .8, 0, me);
    bx(T, g, .62, .07, 1.95, 0, .88, 0, me); bx(T, g, .58, .07, 1.9, 0, .95, 0, cuir); bx(T, g, .4, .1, .28, 0, 1.02, -.78, cuir);
    for (const z of [-.2, .45]) bx(T, g, .66, .03, .07, 0, .995, z, ms(T, 'b_sangle', { color: '#2a1d12', roughness: .8 })); },
  lampe_scialytique(T, g, R) { const me = ms(T, 'b_creme', { color: '#cfc9b8', roughness: .4, metalness: .3 });
    cy(T, g, .025, .025, .65, 0, .75, 0, R.mat('metal'), 8); const d = cy(T, g, .52, .38, .14, 0, .38, 0, me, 28);
    const lent = new T.MeshStandardMaterial({ color: '#2a2a28', emissive: '#000000', roughness: .2 }); g.userData.lentille = lent;
    for (let i = 0; i < 7; i++) { const a = i / 6 * PI * 2, rr = i ? .26 : 0, l = new T.Mesh(new T.CircleGeometry(.1, 18), lent); l.rotation.x = PI / 2; l.position.set(Math.cos(a) * rr, .305, Math.sin(a) * rr); g.add(l); }
    const p = cy(T, g, .03, .03, .25, .45, .25, 0, me, 8); p.rotation.z = .6; },
  potence_perfusion(T, g, R) { const me = R.mat('metal'); for (let i = 0; i < 5; i++) { const b = bx(T, g, .32, .025, .03, 0, .04, 0, me); b.rotation.y = i / 5 * PI * 2; b.position.set(Math.cos(i / 5 * PI * 2) * .14, .04, Math.sin(i / 5 * PI * 2) * .14); }
    cy(T, g, .012, .012, 1.9, 0, .98, 0, me, 8); bx(T, g, .34, .015, .015, 0, 1.92, 0, me);
    const sac = bx(T, g, .13, .22, .04, .15, 1.72, 0, ms(T, 'b_poche', { color: '#c8b860', roughness: .25, transparent: true, opacity: .7 })); sac.castShadow = false;
    cy(T, g, .003, .003, .9, .15, 1.15, 0, ms(T, 'b_tube', { color: '#d8d0b0', roughness: .3, transparent: true, opacity: .6 }), 4); },
  telephone_cadran(T, g) { const n = ms(T, 'b_bakelite', { color: '#141210', roughness: .25, metalness: .1 });
    bx(T, g, .2, .08, .22, 0, .04, 0, n); const c = cy(T, g, .07, .07, .015, 0, .085, .02, ms(T, 'b_cadran', { color: '#d8d0b8', roughness: .4 }), 20); c.rotation.x = -.35;
    const cb = cy(T, g, .022, .022, .23, 0, .125, -.06, n, 10); cb.rotation.z = PI / 2; for (const x of [-.11, .11]) sp(T, g, .035, x, .125, -.06, n, 10); },
  b_appareil_radio(T, g) { const cr = ms(T, 'b_creme2', { color: '#bdb6a2', roughness: .5, metalness: .2 }), me = ms(T, 'b_acier', { color: '#6a6e70', roughness: .35, metalness: .7 });
    bx(T, g, .5, .1, .5, 0, .05, 0, me); bx(T, g, .3, 2.3, .3, 0, 1.2, 0, cr); bx(T, g, 1.8, .2, .26, -.8, 2.0, 0, cr);
    cy(T, g, .2, .24, .34, -1.6, 1.78, 0, cr, 20); cy(T, g, .14, .14, .06, -1.6, 1.58, 0, me, 20);
    bx(T, g, .2, .3, .05, .1, 1.3, .17, ms(T, 'b_cadrans', { color: '#202224', roughness: .4 })); },
  b_autoclave(T, g) { const me = ms(T, 'b_inox', { color: '#9aa0a2', roughness: .3, metalness: .8 }); bx(T, g, 1, 1.4, .8, 0, .7, 0, me);
    const p = cy(T, g, .34, .34, .06, 0, .85, -.41, ms(T, 'b_inox2', { color: '#7e8486', roughness: .25, metalness: .85 }), 28); p.rotation.x = PI / 2;
    const v = cy(T, g, .06, .06, .05, .3, 1.25, -.42, ms(T, 'b_jauge', { color: '#e8e2d0', roughness: .4 }), 16); v.rotation.x = PI / 2;
    bx(T, g, .5, .04, .04, 0, .85, -.45, ms(T, 'b_noir', { color: '#151515', roughness: .6 })); },
  bocal_labo(T, g, R, o) { const vr = ms(T, 'b_verre', { color: '#cfe0d8', roughness: .05, metalness: 0, transparent: true, opacity: .28 }), liq = ms(T, 'b_formol', { color: '#9a9a50', roughness: .1, transparent: true, opacity: .45, emissive: '#1a1a06' });
    const v = cy(T, g, .075, .075, .24, 0, .12, 0, vr, 16); v.castShadow = false; const l = cy(T, g, .07, .07, .19, 0, .1, 0, liq, 16); l.castShadow = false;
    cy(T, g, .08, .08, .025, 0, .25, 0, ms(T, 'b_couvercle', { color: '#3a2a1a', roughness: .6 }), 16);
    const oe = sp(T, g, .038, .01, .11, -.01, ms(T, 'b_blanc_oeil', { color: '#e8e0cc', roughness: .3 }), 14);
    const ir = new T.Mesh(new T.CircleGeometry(.017, 14), ms(T, 'b_iris' + ((o.param?.i || 0) % 3), { color: ['#3a5a7a', '#5a4020', '#4a6a40'][(o.param?.i || 0) % 3], roughness: .3 }));
    ir.position.set(.01, .11, -.049); ir.rotation.y = PI; g.add(ir); },
  b_corps(T, g) { const dr = ms(T, 'b_drap', { color: '#d4d0c4', roughness: .9 });
    const c = new T.Mesh(new T.CapsuleGeometry(.2, 1.3, 6, 12), dr); c.rotation.x = PI / 2; c.scale.set(1.15, 1, .55); c.position.set(0, .1, .05); c.castShadow = true; g.add(c);
    sp(T, g, .14, 0, .14, -.72, dr, 14).scale.set(1, .8, 1.1); for (const x of [-.08, .08]) sp(T, g, .06, x, .2, .78, dr, 10); },
  plateau_instruments(T, g) { const me = ms(T, 'b_inox', { color: '#9aa0a2', roughness: .3, metalness: .8 }); bx(T, g, .56, .02, .4, 0, .01, 0, me);
    for (const [x, z] of [[-.27, 0], [.27, 0]]) bx(T, g, .015, .04, .4, x, .03, z, me); for (const z of [-.19, .19]) bx(T, g, .56, .04, .015, 0, .03, z, me);
    const chrome = ms(T, 'b_chrome', { color: '#c8ccd0', roughness: .15, metalness: .95 }), manche = ms(T, 'b_manche', { color: '#8a9094', roughness: .3, metalness: .8 }), tissu = ms(T, 'b_champ', { color: '#2f5a4c', roughness: .9 });
    bx(T, g, .52, .006, .36, 0, .023, 0, tissu).castShadow = false;
    g.userData.instr = []; for (let i = 0; i < 5; i++) { const s = new T.Group(); s.position.set(-.2 + i * .1, .035, .02); bx(T, s, .022, .016, .15, 0, 0, .04, manche); bx(T, s, i % 2 ? .05 : .03, .012, .07, 0, .002, -.07, chrome); g.add(s); g.userData.instr.push(s); } },
  b_gueridon(T, g, R) { const me = R.mat('metal'); for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + PI / 4; const b = bx(T, g, .34, .025, .03, Math.cos(a) * .14, .03, Math.sin(a) * .14, me); b.rotation.y = -a; }
    cy(T, g, .02, .02, .86, -.22, .45, 0, me, 8); bx(T, g, .62, .02, .46, 0, .9, 0, me); bx(T, g, .03, .02, .46, -.22, .88, 0, me); },
  sceau_oeil(T, g) { const cire = new T.MeshStandardMaterial({ color: '#7a0c0a', roughness: .45, emissive: '#200000' }); g.userData.cire = cire;
    const tx = ctex(T, 256, 256, (c, w, h) => { c.fillStyle = '#7a0c0a'; c.fillRect(0, 0, w, h); c.strokeStyle = '#3a0303'; c.lineWidth = 9; c.beginPath(); c.ellipse(128, 128, 92, 46, 0, 0, PI * 2); c.stroke();
      c.lineWidth = 5; for (let i = 0; i < 9; i++) { const a = -PI * .8 + i * PI * .2; c.beginPath(); c.moveTo(128 + Math.cos(a) * 70, 128 - 40 + Math.sin(a) * 18); c.lineTo(128 + Math.cos(a) * 92, 128 - 58 + Math.sin(a) * 22); c.stroke(); }
      c.font = 'bold 26px Georgia'; c.textAlign = 'center'; c.fillStyle = '#3a0303'; c.fillText('PAVILLON · XIII', 128, 230); });
    const fm = new T.MeshStandardMaterial({ map: tx, roughness: .45, emissive: '#ffffff', emissiveIntensity: .12 }); fm.emissiveMap = tx; g.userData.face = fm;
    const gA = new T.Group(), gB = new T.Group(); g.add(gA); g.add(gB); g.userData.moities = [gA, gB];
    for (const [gg, s] of [[gA, -1], [gB, 1]]) { const d = new T.Mesh(new T.CylinderGeometry(.24, .26, .07, 32, 1, false, s < 0 ? PI : 0, PI), cire); d.rotation.x = PI / 2; d.position.set(0, .26, 0); d.castShadow = true; gg.add(d);
      const f = new T.Mesh(new T.CircleGeometry(.235, 32, s < 0 ? -PI / 2 : PI / 2, PI), fm); f.position.set(0, .26, -.036); f.rotation.y = PI; gg.add(f); }
    const tr = sp(T, g, .05, 0, .26, -.03, ms(T, 'b_trou', { color: '#080202', roughness: 1 }), 12); tr.scale.z = .5;
    const oe = sp(T, g, .048, 0, .26, -.04, ms(T, 'b_oeil_v', { color: '#efe8da', roughness: .08, metalness: .1 }), 16); oe.visible = false; g.userData.oeil = oe;
    const ir = new T.Mesh(new T.CircleGeometry(.022, 16), ms(T, 'b_iris_v', { color: '#5a7a9a', roughness: .1, emissive: '#0a1218' })); ir.position.set(0, .26, -.089); ir.rotation.y = PI; ir.visible = false; g.add(ir); g.userData.iris = ir; },
  b_oeil(T, g) { const o = sp(T, g, .028, 0, .03, 0, ms(T, 'b_oeil_v', { color: '#efe8da', roughness: .08, metalness: .1 }), 16);
    const ir = new T.Mesh(new T.CircleGeometry(.013, 14), ms(T, 'b_iris_v', { color: '#5a7a9a', roughness: .1, emissive: '#0a1218' })); ir.position.set(0, .03, -.0285); ir.rotation.y = PI; g.add(ir); }
};

/* le négatoscope : quatre radiographies dessinées (les chiffres n'apparaissent qu'avec le courant) */
function texNega(T, D, allume) { return ctex(T, 1024, 384, (c, w, h) => {
  c.fillStyle = allume ? '#c9d6e6' : '#16191c'; c.fillRect(0, 0, w, h);
  D.ordreFilms.forEach((fi, p) => { const f = D.films[fi], x0 = 18 + p * 252, y0 = 16, fw = 232, fh = 318, cx = x0 + fw / 2, cy0 = y0 + 140;
    c.fillStyle = allume ? '#0b0f14' : '#0a0b0c'; c.fillRect(x0, y0, fw, fh);
    const g = c.createRadialGradient(cx, cy0, 10, cx, cy0, 150); g.addColorStop(0, allume ? 'rgba(120,140,160,.35)' : 'rgba(40,44,48,.25)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(x0, y0, fw, fh);
    c.strokeStyle = allume ? 'rgba(220,230,240,.78)' : 'rgba(70,74,78,.5)'; c.lineWidth = 7;
    c.beginPath(); c.ellipse(cx, cy0 - 10, 84, 100, 0, 0, PI * 2); c.stroke();
    c.lineWidth = 4; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(cx + s * 34, cy0 + 8, 22, 18, 0, 0, PI * 2); c.stroke(); }
    c.beginPath(); c.moveTo(cx - 10, cy0 + 40); c.lineTo(cx, cy0 + 56); c.lineTo(cx + 10, cy0 + 40); c.stroke();
    c.beginPath(); c.moveTo(cx - 56, cy0 + 70); c.quadraticCurveTo(cx, cy0 + 120, cx + 56, cy0 + 70); c.stroke();
    for (let k = 0; k < 7; k++) { c.fillStyle = allume ? 'rgba(200,210,220,.5)' : 'rgba(60,60,60,.4)'; c.fillRect(cx - 14, cy0 + 112 + k * 16, 28, 10); }
    if (allume) { c.save(); c.translate(cx + ((fi * 7) % 9 - 4), cy0 - 34); c.rotate(((fi * 13) % 7 - 3) * .05); c.shadowColor = '#ffffff'; c.shadowBlur = 16; c.fillStyle = '#ffffff';
      c.font = 'bold 92px "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(f.ch, 0, 0);
      c.shadowBlur = 0; c.strokeStyle = '#f4f8ff'; c.lineWidth = 3; for (let k = 0; k < 4; k++) { c.beginPath(); c.moveTo(-40 + k * 26, 46); c.lineTo(-30 + k * 26, 56); c.stroke(); } c.restore(); }
    c.fillStyle = allume ? '#e8ecf0' : '#3a3c3e'; c.font = 'bold 22px system-ui, sans-serif'; c.textAlign = 'left'; c.textBaseline = 'alphabetic'; c.fillText('ABCD'[p] + ' · ' + f.nom + ' ' + f.ini + '.', x0 + 10, y0 + fh - 12); }); }); }

function preparerB(R) { const T = R.THREE, M = R.M, Z = M.zones.find(z => z.id === ZID); if (!Z) return; const D = Z.donnees;
  B = { T, D, Z, tiroirs: [], ouv: [], etin: [], fauteuil: null, fauteuilT: null, nega: null, lampes: [], tScia: null };
  // repli des modèles inconnus du moteur
  for (const d of M.deco) { if (d.zone !== ZID || !BUILD[d.modele]) continue; const g = R.obj(d.id); if (!g || g.userData.glb) continue; g.clear(); BUILD[d.modele](T, g, R, d); }
  for (const it of M.inter) { if (it.zone !== ZID || !BUILD[it.modele]) continue; const g = R.obj(it.id); if (!g || g.userData.glb) continue; g.clear(); BUILD[it.modele](T, g, R, it); }
  // la batterie de tiroirs de la morgue
  { const [gx, gz] = R.g(ZID, -19, 20.775), grp = new T.Group(); grp.position.set(gx, 0, gz); R.scene.add(grp);
    const inox = ms(T, 'b_inox_m', { color: '#8d9496', roughness: .38, metalness: .75 }), fond = ms(T, 'b_inox_f', { color: '#5d6264', roughness: .5, metalness: .6 }), dr = ms(T, 'b_drap', { color: '#d4d0c4', roughness: .9 });
    bx(T, grp, 4.4, 2.3, 2.15, 0, 1.15, 0, fond); bx(T, grp, 4.5, .08, 2.2, 0, 2.34, 0, inox);
    for (let n = 1; n <= 12; n++) { const [x, y] = D.tiroirs[n - 1], q = D.morgue[n - 1], tg = new T.Group(); tg.position.set(x + 19, y, -1.075); grp.add(tg);
      const porte = bx(T, tg, .95, .56, .05, 0, 0, -.03, inox);
      const poi = cy(T, tg, .018, .018, .32, 0, -.14, -.075, ms(T, 'b_chrome', { color: '#c8ccd0', roughness: .15, metalness: .95 }), 8); poi.rotation.z = PI / 2;
      const lab = ctex(T, 160, 60, (c, w, h) => { c.fillStyle = '#e8e2cc'; c.fillRect(0, 0, w, h); c.strokeStyle = '#555'; c.lineWidth = 3; c.strokeRect(2, 2, w - 4, h - 4); c.fillStyle = '#1a1a1a'; c.font = 'bold 26px Georgia'; c.textAlign = 'center'; c.fillText('N° ' + n, w / 2, 26); c.font = '17px Georgia'; c.fillText(q.nom, w / 2, 50); });
      const lp = new T.Mesh(new T.PlaneGeometry(.26, .1), new T.MeshStandardMaterial({ map: lab, roughness: .7 })); lp.position.set(0, .12, -.057); lp.rotation.y = PI; tg.add(lp);
      const pl = bx(T, tg, .78, .04, 1.9, 0, -.2, .95, fond); const corps = new T.Group(); corps.position.set(0, -.18, .95); tg.add(corps); BUILD.b_corps(T, corps); corps.scale.setScalar(.95);
      if (n === D.seul) { const bras = cy(T, corps, .035, .03, .55, .3, -.1, -.35, ms(T, 'b_peau', { color: '#9a9284', roughness: .7 }), 8); bras.rotation.z = .25; }
      B.tiroirs.push({ g: tg, n, z0: -1.075, o: 0 }); } }
  // le négatoscope
  { const it = M.inter.find(q => q.id === 'b_nega'); if (it) { const g = new T.Group(); g.position.set(it.x, it.y, it.z + .03); R.scene.add(g);
    bx(T, g, 1.98, .82, .08, 0, 0, .02, ms(T, 'b_creme2', { color: '#bdb6a2', roughness: .5, metalness: .2 }));
    const off = new T.MeshStandardMaterial({ map: texNega(T, D, false), roughness: .35 }), on = new T.MeshStandardMaterial({ map: texNega(T, D, true), emissive: '#ffffff', emissiveIntensity: 1.05, roughness: .35 }); on.emissiveMap = on.map;
    const p = new T.Mesh(new T.PlaneGeometry(1.86, .7), off); p.position.set(0, 0, -.025); p.rotation.y = PI; g.add(p); B.nega = { p, off, on, etat: null }; } }
  // voyants du tableau électrique (3 fusibles) + voyant « circuit bloc » près des portes du bloc
  { const g = R.obj('b_tab_fus'); if (g) for (let i = 0; i < 3; i++) { const m = new T.MeshStandardMaterial({ color: '#300', emissive: '#400000' }), s = new T.Mesh(new T.SphereGeometry(.025, 10, 8), m); s.position.set(-.15 + i * .15, .66, -.12); g.add(s); B.lampes.push(m); } }
  { const [x, z] = R.g(ZID, 3.15, 7.0), m = new T.MeshStandardMaterial({ color: '#200', emissive: '#300000' }), s = new T.Mesh(new T.BoxGeometry(.12, .06, .02), m); s.position.set(x, 1.6, z); R.scene.add(s); B.voyantBloc = m; }
  // le fauteuil roulant qui traverse le couloir
  { const g = R.obj('b_fauteuil'); if (g) { B.fauteuil = g; const [x0, z0] = R.g(ZID, -.55, -5.4), [x1, z1] = R.g(ZID, .7, -3.3); B.fa = { x0, z0, x1, z1, a0: g.rotation.y }; if (R.flag('b_fauteuil')) { g.position.set(x1, 0, z1); g.rotation.y += 1.1; B.fauteuilT = -1; } } } }

PAV.effet('b_etincelles', (a, b) => { const R = a && a.scene ? a : b, d = a && a.scene ? b : a; if (!R || !B || !R.scene) return; const T = R.THREE, [x, z] = R.g(ZID, d?.x ?? -14.2, d?.z ?? -3.6);
  const l = new T.PointLight('#ffb060', 6, 6, 2); l.position.set(x, d?.y ?? 1.5, z); R.scene.add(l); const parts = [];
  const m = new T.MeshBasicMaterial({ color: '#ffd080' }); for (let i = 0; i < 16; i++) { const s = new T.Mesh(new T.BoxGeometry(.015, .015, .04), m); s.position.copy(l.position); R.scene.add(s); parts.push({ s, vx: (Math.random() - .5) * 3, vy: Math.random() * 2.5, vz: -Math.random() * 2.5 }); }
  B.etin.push({ l, parts, t0: R.t }); });

function renduB(R, dt) { if (!B) return; const T = B.T, D = B.D, t = R.t, courant = !!R.flag('courant_B');
  // ambiance : noir total sans courant
  B.Z.amb.lum = courant ? .03 : .008; B.Z.amb.brouillard = courant ? .06 : .08;
  // tiroirs
  const em = R.etat('b_morgue') || {}, ouv = new Set(em.ouverts || []); if (R.flag('b_tiroir_seul')) ouv.add(D.seul);
  for (const q of B.tiroirs) { const cible = ouv.has(q.n) ? 1 : 0; if (Math.abs(q.o - cible) > .001) { q.o += (cible - q.o) * Math.min(1, dt * 2.2); q.g.position.z = q.z0 - q.o * .95; } }
  // négatoscope
  if (B.nega && B.nega.etat !== courant) { B.nega.etat = courant; B.nega.p.material = courant ? B.nega.on : B.nega.off; }
  if (B.nega && courant) B.nega.on.emissiveIntensity = .95 + Math.sin(t * 50) * .03 + (Math.random() < .01 ? -.5 : 0);
  // voyants
  const ec = R.etat('b_courant') || {}; B.lampes.forEach((m, i) => { const ok = courant || (ec.f || 0) > i; m.emissive.set(ok ? '#10c040' : '#500000'); m.emissiveIntensity = ok ? 1.4 : .6 + Math.sin(t * 4 + i) * .3; });
  if (B.voyantBloc) B.voyantBloc.emissive.set(R.flag('b_bloc_ok') ? '#10c040' : courant ? '#c00000' : '#200000');
  // disjoncteurs
  const ed = R.etat('b_disjoncteurs') || {}, jo = R.joueurs();
  for (const [id, s] of [['b_disj_o', 'o'], ['b_disj_e', 'e']]) { const o = R.obj(id), it = R.M.inter.find(q => q.id === id); if (!o?.userData.bras || !it) continue;
    const bas = R.flag('b_bloc_ok') || ed.arm === s || jo.some(j => j.tient === it.i); const b = o.userData.bras; b.rotation.x += ((bas ? -.75 : .6) - b.rotation.x) * Math.min(1, dt * 9); }
  // scialytique
  const sc = R.obj('b_scialytique'); if (sc?.userData.lentille) { const L = sc.userData.lentille; if (R.flag('b_f_bloc') && B.tScia == null) B.tScia = t;
    if (!R.flag('b_bloc_ok')) L.emissive.setRGB(0, 0, 0); else if (B.tScia != null && t - B.tScia < 7 && !R.resolue('b_plateau')) { const k = .5 + .5 * Math.sin((t - B.tScia) * 9); L.emissive.setRGB(1.4 * k + .2, .05, .02); }
    else if (R.flag('b_final')) L.emissive.setRGB(1.2 + Math.sin(t * 6) * .3, .08, .05); else L.emissive.setRGB(1.6, 1.5, 1.35); }
  // plateau : les instruments se rangent une fois résolu
  const pl = R.obj('b_plateau_i'); if (pl?.userData.instr && R.resolue('b_plateau')) pl.userData.instr.forEach((s, i) => { s.position.y += (.012 - s.position.y) * Math.min(1, dt * 3); s.rotation.y += (0 - s.rotation.y) * dt * 3; });
  else if (pl?.userData.instr) pl.userData.instr.forEach((s, i) => { s.rotation.y = Math.sin(i * 7.3) * .5; });
  // sceau
  const se = R.obj('b_sceau_i'); if (se?.userData.moities) { const ok = R.resolue('b_sceau'); se.userData.oeil.visible = se.userData.iris.visible = ok; const [a, b] = se.userData.moities;
    const cible = ok ? .07 : 0; a.position.z += (-cible * .3 - a.position.z) * Math.min(1, dt * 2); a.position.y += (-cible - a.position.y) * Math.min(1, dt * 2); b.position.y += (cible * .4 - b.position.y) * Math.min(1, dt * 2); a.rotation.z += ((ok ? .12 : 0) - a.rotation.z) * dt * 2; b.rotation.z += ((ok ? -.08 : 0) - b.rotation.z) * dt * 2;
    se.userData.cire.emissive.setRGB(ok ? .02 : .12 + Math.sin(t * 2.2) * .06, 0, 0); }
  // fauteuil roulant
  if (B.fauteuil && R.flag('b_fauteuil') && B.fauteuilT == null) { B.fauteuilT = t; }
  if (B.fauteuil && B.fauteuilT != null && B.fauteuilT >= 0) { const k = Math.min(1, (t - B.fauteuilT) / 2.8), e = k * k * (3 - 2 * k), f = B.fa, g = B.fauteuil; g.position.set(f.x0 + (f.x1 - f.x0) * e, 0, f.z0 + (f.z1 - f.z0) * e); g.rotation.y = f.a0 + e * 1.1; if (k >= 1) B.fauteuilT = -1; }
  // étincelles
  for (let i = B.etin.length - 1; i >= 0; i--) { const s = B.etin[i], age = t - s.t0; s.l.intensity = Math.max(0, 6 * (1 - age / .5)) * (Math.random() < .5 ? 1 : .4);
    for (const p of s.parts) { p.vy -= 9.8 * dt; p.s.position.x += p.vx * dt; p.s.position.y = Math.max(.01, p.s.position.y + p.vy * dt); p.s.position.z += p.vz * dt; }
    if (age > .9) { R.scene.remove(s.l); for (const p of s.parts) { R.scene.remove(p.s); p.s.geometry.dispose(); } B.etin.splice(i, 1); } } }
}
