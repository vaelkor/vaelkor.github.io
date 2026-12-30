/* =====================================================================================================
   PAVILLON 13 — AILE C : DORTOIRS, SALLE DE JEUX DES ENFANTS, SALLE DE MUSIQUE, SALLES DE BAIN, CHAPELLE
   Zone 'aileC' (origine globale (50,0) ; coordonnées LOCALES ci-dessous, x = est, z = nord).
   Récompense : le SCEAU DE LA MAIN (sceau C).

   Trois pistes en parallèle, qui se rejoignent dans la chapelle :
   1) Salle de jeux : « Jacques a dit » (jouets à toucher dans l'ordre écrit à l'UV) → clé de remontage
      → boîte à musique (mélodie aléatoire + bande perforée) ─┐
   2) Dortoir : horloge comtoise (dessins + fiche du lit de Lucie) → clé de la salle de musique ─┴→ piano
      (rejouer la mélodie) → clé de la sacristie → dalles de pression (coop, ou statuettes en solo) → Main de cire
   3) Salles de bain : la buée du miroir (code écrit à l'envers) → bureau de la surveillante → allumettes
      + journal de Lucie → cierges de la chapelle dans l'ordre → autel.
   Finale : la Main de cire rendue à l'autel brise le sceau C ; le Docteur surgit à la porte de la chapelle.
   ===================================================================================================== */
{ const PI = Math.PI;
const ZID = 'aileC';

/* ---------- Objets propres à l'aile ---------- */
PAV.objetDef('cle_musique', { n: 'Petite clé de laiton', ico: '🗝️', d: 'Une étiquette jaunie : « Musique ».', modele: 'cle' });
PAV.objetDef('cle_sacristie', { n: 'Clé de la sacristie', ico: '🗝️', d: 'Lourde, en fer forgé. Elle sent la cire froide.', modele: 'cle' });
PAV.objetDef('manivelle_boite', { n: 'Clé de remontage', ico: '🔩', d: 'Une petite clé papillon en laiton, pour remonter un mécanisme.', modele: 'engrenage' });
PAV.objetDef('allumettes', { n: 'Boîte d’allumettes', ico: '🔥', d: 'De quoi allumer des cierges. Il en reste une dizaine.', modele: 'cassette' });
PAV.objetDef('cassette_c', { n: 'Cassette « Séance 41 »', ico: '📼', d: 'Étiquette : « Protocole Soleil — séance 41 ». À écouter dans un magnétophone.', modele: 'cassette' });
PAV.objetDef('main_cire', { n: 'La Main de cire', ico: '✋', d: 'Une main d’enfant moulée dans la cire rouge. Elle est tiède.', modele: 'sceau_main' });
PAV.objetDef('statue_vierge', { n: 'Vierge de plâtre (lourde)', ico: '🗿', d: 'Lourde comme un enfant. Pose-la par terre avec G (sur une dalle, par exemple).', modele: 'statuette' });
PAV.objetDef('statue_saint', { n: 'Saint de plâtre (lourd)', ico: '🗿', d: 'Lourd comme un enfant. Pose-le par terre avec G (sur une dalle, par exemple).', modele: 'statuette' });
PAV.objetDef('buste_mozart', { n: 'Buste de plâtre (lourd)', ico: '🗿', d: 'Un buste de compositeur, très lourd. Pose-le par terre avec G.', modele: 'statuette' });
const STATUES = ['statue_vierge', 'statue_saint', 'buste_mozart'];

/* ---------- Données fixes ---------- */
const NOTES = ['DO', 'RÉ', 'MI', 'FA', 'SOL', 'LA', 'SI'];
const F_MB = [523.25, 587.33, 659.25, 698.46, 783.99, 880, 987.77];   // boîte à musique (octave haute)
const F_PI = [261.63, 293.66, 329.63, 349.23, 392, 440, 493.88];      // piano
const SYMB = [{ g: '♥', n: 'le Cœur', de: 'du Cœur' }, { g: '☾', n: 'la Lune', de: 'de la Lune' }, { g: '⚓', n: 'l’Ancre', de: 'de l’Ancre' },
  { g: '✦', n: 'l’Étoile', de: 'de l’Étoile' }, { g: '✝', n: 'la Croix', de: 'de la Croix' }, { g: '❀', n: 'la Fleur', de: 'de la Fleur' }];
const JOUETS = [
  { id: 'ours', n: 'l’ours en peluche', m: 'ours', x: -19.5, z: -13.35, y: .2, hh: .4, w: .36, d: .32, rot: 0, uv: [-19.5, 1.05, -13.84, 'n'], son: 'tissu' },
  { id: 'cheval', n: 'le cheval à bascule', m: 'cheval_bascule', x: -15.5, z: -13.2, y: .47, hh: .94, w: .95, d: .35, rot: 0, uv: [-15.5, 1.55, -13.84, 'n'], son: 'grince' },
  { id: 'toupie', n: 'la toupie', m: 'toupie', x: -11, z: -13.35, y: .14, hh: .28, w: .26, d: .26, rot: 0, uv: [-11, 1.0, -13.84, 'n'], son: 'clic' },
  { id: 'poupee', n: 'la poupée de porcelaine', m: 'poupee', x: -21.45, z: -9, y: .2, hh: .4, w: .25, d: .3, rot: -PI / 2, uv: [-21.84, 1.05, -9, 'e'], son: 'tissu' },
  { id: 'train', n: 'le petit train', m: 'train_jouet', x: -21.3, z: -5, y: .12, hh: .25, w: .55, d: .22, rot: -PI / 2, uv: [-21.84, .95, -5, 'e'], son: 'clic' },
  { id: 'cubes', n: 'les cubes de l’alphabet', m: 'cubes', x: -6.6, z: -11, y: .12, hh: .25, w: .4, d: .36, rot: PI / 2, uv: [-6.16, 1.05, -11, 'o'], son: 'craque' }];
const ENFANTS = [
  ['Thomas B.', 'Admis', 'Somnambule. Sangles la nuit.'],
  ['Inès R.', 'Admise', 'Ne parle plus depuis la séance du 12 janvier.'],
  ['Paul D.', 'Admis', 'A tenté de s’enfuir par la chapelle. Privé de jeux.'],
  ['Margot L.', 'Admise', 'Fixe les gens sans cligner des yeux. Signalée au Dr Vasseur.'],
  ['Hugo F.', 'Admis', 'Transféré au Pavillon 13 le 14 mars. Revenu le 15. Ne pas lui tourner le dos.'],
  ['Chloé A.', 'Admise', 'Très calme depuis le protocole. « Ne bouge plus quand on la regarde. »'],
  ['Samuel K.', 'Admis', '(Le reste de la fiche a été arraché.)'],
  ['Rose T.', 'Admise', 'Réclame sa mère. Calmants le soir.'],
  ['Jules P.', 'Admis', 'Joue à « Un, deux, trois, soleil » malgré l’interdiction. Isolé.'],
  ['Anna V.', 'Admise', 'Lit vide depuis le 3 mars. Ne pas réattribuer.'],
  ['Victor N.', 'Admis', 'Mord. Les mains attachées la nuit.'],
  ['Léa G.', 'Admise', 'Chante la nuit, toujours la même chanson.'],
  ['Noé C.', 'Admis', 'Dit qu’« elles » se lèvent quand la surveillante éteint.']];
const MOIS = ['septembre', 'octobre', 'novembre', 'décembre', 'janvier', 'février'];

/* lits du dortoir : [x, z, rot, cachette] */
const LITS = [[-20.4, 13.8, PI, 1], [-18.0, 13.8, PI, 0], [-12.2, 13.8, PI, 1], [-9.0, 13.8, PI, 0], [-5.8, 13.8, PI, 1],
  [-20.4, 2.7, 0, 0], [-17.6, 2.7, 0, 1], [-14.8, 2.7, 0, 0], [-9.2, 2.7, 0, 1], [-6.0, 2.7, 0, 0],
  [-18.0, 7.2, PI, 0], [-18.0, 9.3, 0, 1], [-7.0, 7.2, PI, 1], [-7.0, 9.3, 0, 0]];
const BERCEAUX = [[-17.2, 24.1, PI], [-14.6, 24.1, PI], [-12.0, 24.1, PI], [-9.4, 24.1, PI], [-16.0, 19.2, 0], [-12.5, 19.2, 0], [-9.0, 19.2, 0]];
const CIERGES_Z = [-2.5, -1.5, -.5, .5, 1.5, 2.5], CIERGES_X = 23.8;
const PIANO = { x: 4, z: 10.53 }, BOITE = { x: -13, z: -7 }, HORL = { x: -2.36, z: 8.25 }, MIROIR = { x: -.6, z: -11.85 };
const DALLE1 = { x: 17.15, z: 15.35 }, DALLE2 = { x: 21.75, z: 9.95 }, GRILLE = { x: 24.5, z: 14.6 };
const pad2 = n => String(n).padStart(2, '0');
const demoAccueil = () => !!(PAV.ZONES.accueil && PAV.ZONES.accueil.demo);

/* ---------- Sons synthétisés propres à l'aile (A = moteur son, t = heure audio, v = volume, dest = sortie) ---------- */
F_MB.forEach((f, k) => PAV.sonDef('c_mb' + k, (A, t, v, dest) => { A.osc(t, 1.7, f, f, 'sine', .32 * v, .003, dest); A.osc(t, .55, f * 3, f * 3, 'sine', .07 * v, .002, dest); A.osc(t, .22, f * 5.4, f * 5.4, 'sine', .035 * v, .001, dest); }));
F_PI.forEach((f, k) => PAV.sonDef('c_pi' + k, (A, t, v, dest) => { A.osc(t, 2.2, f, f * .997, 'triangle', .3 * v, .004, dest); A.osc(t, 1.3, f * 2, f * 2, 'sine', .1 * v, .003, dest); A.osc(t, .5, f * 4.01, f * 4, 'sine', .03 * v, .002, dest); A.bruit(t, .05, 2600, 1, .04 * v, 'bandpass', dest); }));
F_PI.forEach((f, k) => PAV.sonDef('c_hum' + k, (A, t, v, dest) => { A.osc(t, .95, f, f * .99, 'sine', .13 * v, .18, dest); A.osc(t, .9, f * 2, f * 2, 'sine', .025 * v, .2, dest); }));
PAV.sonDef('c_disso', (A, t, v, dest) => { for (const f of [130.8, 138.6, 146.8, 155.6, 277.2]) A.osc(t, 2.6, f, f * .99, 'triangle', .11 * v, .01, dest); A.bruit(t, .08, 800, 1, .1 * v, 'lowpass', dest); });
PAV.sonDef('c_bascule', (A, t, v, dest) => { A.bruit(t, .32, 650, 7, .3 * v, 'bandpass', dest, .09); A.osc(t, .28, 190, 120, 'sawtooth', .025 * v, .06, dest); });
PAV.sonDef('c_eau', (A, t, v, dest) => { A.bruit(t, 2.1, 2700, .7, .1 * v, 'bandpass', dest, .25); A.bruit(t, 2.1, 600, .8, .07 * v, 'lowpass', dest, .25); });
PAV.sonDef('c_allume', (A, t, v, dest) => { A.bruit(t, .1, 4200, 2, .3 * v, 'highpass', dest, .002); A.bruit(t + .08, .55, 900, 1, .14 * v, 'bandpass', dest, .05); });
PAV.sonDef('c_rafale', (A, t, v, dest) => { A.bruit(t, 1.6, 420, .8, .4 * v, 'lowpass', dest, .35); A.bruit(t + .2, 1.1, 1500, 3, .08 * v, 'bandpass', dest, .3); });
PAV.sonDef('c_tic', (A, t, v, dest) => { A.bruit(t, .018, 3200, 5, .2 * v, 'bandpass', dest, .001); });
PAV.sonDef('c_cloche', (A, t, v, dest) => { for (const [m, g] of [[1, .35], [2.76, .12], [5.4, .05]]) A.osc(t, 3.2 / m ** .3, 147 * m, 146 * m, 'sine', g * v, .004, dest); });
PAV.sonDef('c_orgue', (A, t, v, dest) => { const f = A.x.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 1100; f.connect(dest);
  for (const fr of [73.4, 110, 146.8, 174.6, 220, 293.7]) A.osc(t, 3.6, fr, fr * .995, 'sawtooth', .055 * v, .35, f); });

/* ---------- Effets côté client (signature moteur : (R, data)) ---------- */
const ZR = { mbJoue: 0, balleT: -99, eteintT: -99, berceauxT: -99, chevalT: -99, finalT: -99, nCh: null, nBe: null, nbPiano: null, pianoT: -99, pianoK: -1 };
const fx = f => (a, b) => { const R = a && a.scene ? a : b && b.scene ? b : null, d = a && a.scene ? b : (a && !a.scene ? a : b); try { f(R, d || {}); } catch (err) { console.error('Zone aileC effet', err); } };
const maintenant = () => performance.now() / 1000;
PAV.effet('c_melodie', fx((R, d) => { const l = d.n || [], pas = d.pas || .62; ZR.mbJoue = maintenant() + l.length * pas + .6;
  l.forEach((k, i) => setTimeout(() => PAV.son((d.k || 'c_mb') + k, d.x, d.z, d.v ?? 1), 250 + i * pas * 1000)); }));
PAV.effet('c_carillon', fx((R, d) => { for (let i = 0; i < (d.n || 13); i++) setTimeout(() => PAV.son('c_cloche', d.x, d.z, 1), 400 + i * 1050); }));
PAV.effet('c_balle', fx(() => { ZR.balleT = maintenant(); setTimeout(() => PAV.son('rire', ...ZR.gBalle || [0, 0], .7), 2300); }));
PAV.effet('c_eteint', fx(() => { ZR.eteintT = maintenant(); }));
PAV.effet('c_final', fx(() => { ZR.finalT = maintenant(); }));

PAV.zone({
  id: ZID, nom: 'Aile C — Dortoirs et chapelle',
  ambiance: { brouillard: .068, coul: '#0a080d', lum: .034, son: 'hopital' },

  construire(c) {
    const r = c.rng, D = c.donnees;
    /* ===== 1. Tout l'aléatoire d'abord (mêmes valeurs chez tout le monde) ===== */
    const mel = []; while (mel.length < 6) { const k = r.ent(0, 6); if (k !== mel[mel.length - 1]) mel.push(k); }
    D.melodie = mel;
    D.ordreJouets = r.melange([0, 1, 2, 3, 4, 5]).slice(0, 4);
    D.heure = r.ent(1, 12); D.age = r.ent(3, 11); D.minute = (D.age * 5) % 60;
    D.code = r.code(4);
    D.place = r.melange([0, 1, 2, 3, 4, 5]);                // symbole de chaque cierge (position → symbole)
    D.ordreSym = r.melange([0, 1, 2, 3, 4, 5]).slice(0, 4);  // l'ordre du journal (symboles)
    D.cierges = D.ordreSym.map(s => D.place.indexOf(s));     // l'ordre en positions de cierges
    D.litLucie = r.ent(0, LITS.length - 1);
    const autres = r.melange(ENFANTS.map((_, i) => i));
    D.fiches = LITS.map((_, i) => i === D.litLucie ? -1 : autres.pop());
    D.ages = LITS.map((_, i) => i === D.litLucie ? D.age : r.ent(4, 11));
    D.mois = LITS.map(() => r.ent(0, MOIS.length - 1));
    D.jours = LITS.map(() => r.ent(1, 28));
    const melodie = n => mel.slice(0, n);

    /* ===== 2. Le plan ===== */
    const jz = demoAccueil() ? -3 : 0;   // la démo du moteur arrive en z = -3, la vraie jonction est en z = 0
    // Le sas d'entrée
    c.salle(-30, -4.5, 6, 6, { h: 3.2, sol: 'lino', mur: 'platre', ouvertures: [{ cote: 'o', a: jz + 4.5, l: 2.4, h: 2.6 }],
      portes: [{ cote: 'e', a: 4.5, id: 'c_p_entree', l: 1.6, type: 'bois', texte: '' }],
      lumiere: { id: 'c_lv', type: 'ampoule', clig: .55, coul: '#ffd8a0', int: .8 } });
    // Le grand couloir de l'aile (épine dorsale), du sas à la chapelle
    c.couloir(-24, 0, 10, 0, 3, { h: 3, sol: 'lino', mur: 'mur_hopital', lumiere: false,
      ouvertures: [{ cote: 'n', a: 12, l: 1.4, h: 2.25 }, { cote: 'n', a: 28, l: 1.4, h: 2.25 }, { cote: 's', a: 10, l: 1.4, h: 2.25 }, { cote: 's', a: 23, l: 1.3, h: 2.25 }, { cote: 's', a: 31, l: 1.2, h: 2.25 }] });
    [-20, -13, -6, 1, 7].forEach((x, i) => c.lumiere({ id: 'c_lc' + i, x, z: 0, y: 2.94, type: 'neon', clig: [.3, .7, .2, .85, .4][i], coul: '#dfe8ff', int: .85, portee: 8 }));
    c.lumiere({ id: 'c_lcr0', x: -17, y: 2.5, z: 1.35, type: 'applique', flag: 'c_final', coul: '#ff2a10', int: 1.1, portee: 9, clig: .3 });
    c.lumiere({ id: 'c_lcr1', x: -3, y: 2.5, z: -1.35, type: 'applique', flag: 'c_final', coul: '#ff2a10', int: 1.1, portee: 9, clig: .3 });

    // Le dortoir des grands
    c.salle(-22, 1.5, 20, 13.5, { h: 3.4, sol: 'parquet', mur: 'platre', plafond: 'dalles', lumiere: false,
      portes: [{ cote: 's', a: 10, id: 'c_p_dortoir', l: 1.3, type: 'bois' }, { cote: 'n', a: 7, id: 'c_p_petits', l: 1.1, type: 'bois' }] });
    [[-17, 13], [-7, 13], [-17, 8.25], [-7, 8.25], [-17, 3.5], [-7, 3.5]].forEach(([x, z], i) =>
      c.lumiere({ id: 'c_ld' + i, x, z, y: 3.34, type: 'neon', clig: i === 2 ? .6 : .18, coul: '#e4ecff', int: .8, portee: 8 }));
    // Le dortoir des petits
    c.salle(-19, 15, 13, 10, { h: 3, sol: 'parquet', mur: 'papier_peint', lumiere: false, ouvertures: [{ cote: 's', a: 4, l: 1.2, h: 2.2 }] });
    c.lumiere({ id: 'c_lp0', x: -12.5, z: 20.5, y: 2.94, type: 'ampoule', clig: .6, coul: '#ffc890', int: .6, portee: 7 });
    c.lumiere({ id: 'c_lp1', x: -6.35, z: 21, y: 1.1, type: 'applique', clig: 0, coul: '#5f7cff', int: .45, portee: 5 });
    // La salle de musique
    c.salle(-2, 1.5, 12, 9.5, { h: 3.2, sol: 'parquet', mur: 'papier_peint', lumieres: [[1, 6.5], [7, 6.5]], lumiere: { type: 'ampoule', clig: .35, coul: '#ffd9a8', int: .75 },
      portes: [{ cote: 's', a: 6, id: 'c_p_musique', l: 1.3, type: 'bois', verrou: { cle: 'cle_musique' }, texte: 'Salle de musique — fermée à clé. Une petite serrure de laiton.' }] });
    // La salle de jeux des enfants
    c.salle(-22, -14, 16, 12.5, { h: 3.2, sol: 'moquette', mur: 'papier_peint', lumieres: [[-18, -8], [-10, -8]], lumiere: { type: 'ampoule', clig: .45, coul: '#ffcf9a', int: .72 },
      portes: [{ cote: 'n', a: 8, id: 'c_p_jeux', l: 1.3, type: 'bois' }] });
    // Les salles de bain
    c.salle(-6, -12, 10, 10.5, { h: 3, sol: 'carrelage', mur: 'carrelage_mur', lumieres: [[-1, -4.5], [-1, -9.5]], lumiere: { clig: .65, coul: '#e0ecff', int: .8 },
      portes: [{ cote: 'n', a: 5, id: 'c_p_bains', l: 1.2, type: 'bois' }] });
    // Le bureau de la surveillante
    c.salle(4, -8, 6, 6.5, { h: 3, sol: 'parquet', mur: 'papier_peint', lumiere: { id: 'c_lb', type: 'ampoule', clig: .25, coul: '#ffd6a0', int: .7 },
      portes: [{ cote: 'n', a: 3, id: 'c_p_bureau', l: 1.1, type: 'bois', verrou: { enigme: 'c_miroir' }, texte: 'Bureau de la surveillante. Verrouillé : un clavier à code est fixé au mur, juste à droite.' }] });
    // La chapelle
    c.salle(10, -9, 18, 18, { h: 7, sol: 'damier', mur: 'platre', plafond: 'platre', lumiere: false,
      portes: [{ cote: 'o', a: 9, id: 'c_p_chapelle', l: 1.8, h: 2.6, type: 'bois', bruit: 10 },
        { cote: 'n', a: 10, id: 'c_p_sacristie', l: 1.1, type: 'bois', verrou: { cle: 'cle_sacristie' }, texte: 'Sacristie — fermée à clé. La serrure est grosse comme un poing.' }] });
    for (const [x, z] of [[13, -8.75], [21, -8.75], [13, 8.75], [21, 8.75]]) c.lumiere({ x, z, y: 2.7, type: 'applique', coul: '#ffb070', int: .55, portee: 6, clig: .5 });
    c.lumiere({ id: 'c_lune', x: 19, z: 0, y: 5.5, type: 'aucun', coul: '#7f9cff', int: .55, portee: 16, clig: 0 });
    c.lumiere({ id: 'c_l_cierges', x: 23.6, z: 0, y: 1.8, type: 'aucun', coul: '#ffaa55', int: 1.15, portee: 8, clig: 0, on: false });
    c.lumiere({ id: 'c_l_rouge', x: 18, z: 0, y: 3.5, type: 'aucun', flag: 'c_final', coul: '#ff2a10', int: 1.5, portee: 18, clig: .2 });
    // La sacristie et son reliquaire grillagé
    c.salle(16, 9, 12, 8, { h: 3, sol: 'parquet', mur: 'platre', lumiere: { id: 'c_ls', type: 'ampoule', clig: .5, coul: '#ffcf90', int: .7 }, ouvertures: [{ cote: 's', a: 4, l: 1.2, h: 2.2 }] });
    c.mur(24.5, 12.5, 27.85, 12.5, { mat: 'platre' });
    c.mur(24.5, 12.5, 24.5, 14.0, { mat: 'platre' }); c.mur(24.5, 15.2, 24.5, 16.85, { mat: 'platre' }); c.mur(24.5, 14.0, 24.5, 15.2, { y: 2.2, h: .8, mat: 'platre' });
    c.porte({ id: 'c_p_reliquaire', x: GRILLE.x, z: GRILLE.z, axe: 'z', l: 1.1, h: 2.15, type: 'grille', verrou: { bloque: 1 }, docteur: false,
      texte: 'Une grille de fer forgé. Elle ne s’ouvre pas à la main : un mécanisme sous le plancher la retient.' });
    c.lumiere({ id: 'c_lr', x: 26.3, z: 14.7, y: 2.9, type: 'ampoule', clig: .2, coul: '#ff9a60', int: .55, portee: 5 });

    /* ===== 3. Décor, indices, énigmes, salle par salle ===== */
    /* --- Le sas --- */
    c.deco({ modele: 'fauteuil_roulant', x: -28.6, z: -3.5, rot: .8, w: .68, h: 1, d: .98, col: true });
    c.decal({ x: -27, y: 2.45, z: 1.33, face: 's', w: 2.6, h: .45, texte: 'AILE C · ENFANTS', coul: '#cfc4a8' });
    c.note({ id: 'c_reglement', x: -26.4, y: 1.5, z: 1.32, w: .45, hh: .62, d: .05, modele: 'affiche', titre: 'Aile C — Pavillon des enfants · Règlement intérieur', opts: { style: 'papier' },
      contenu: '1. Extinction des feux à 20 h. Aucun enfant ne quitte son lit après l’extinction.\n2. Les jeux sont autorisés dans la salle prévue à cet effet, sous la surveillance d’une sœur.\n3. Le jeu dit « **Un, deux, trois, soleil** » est __strictement interdit__, de jour comme de nuit.\n4. Un enfant qui ne dort pas garde les yeux fermés. Un enfant qui a les yeux ouverts regarde le mur.\n5. Les séances du Dr Vasseur ont lieu le jeudi, à la chapelle. Les enfants s’y rendent en silence.\n\n— La surveillante, **Sœur Marthe**' });
    c.decal({ x: -29.2, y: .01, z: -1, face: 'sol', w: 1.2, h: 1.2, tex: 'tache', coul: '#2a2418' });
    c.declencheur({ id: 'c_t_entree', x: -27, z: -3, w: 2.5, d: 4, quand: (E, j) => {
      if (!E.flag('sceau_C')) E.objectif('Aile C : trouvez ce que la chapelle cache au bout du couloir');
      E.sousTitre('Des dessins d’enfants punaisés partout. Une odeur de cire froide… et, très loin, une comptine.', '', 6); } });

    /* --- Le couloir --- */
    c.deco({ modele: 'fauteuil_roulant', x: -21, z: 1.0, rot: 1.9, w: .68, h: 1, d: .98 });
    c.deco({ modele: 'chariot', x: 5.5, z: -1.05, rot: .1 });
    c.deco({ modele: 'banc', x: -8.6, z: 1.15, rot: PI, col: true });
    c.objet({ item: 'piles', x: 5.4, y: .92, z: -1.0 });
    c.deco({ modele: 'dessin', x: -16, y: 1.3, z: 1.34, rot: 0, param: { dessin: 'c1', texte: 'MAMAN' } });
    c.deco({ modele: 'dessin', x: -10.4, y: 1.4, z: -1.34, rot: PI, param: { dessin: 'c2', nb: 4 } });
    c.deco({ modele: 'dessin', x: 2.2, y: 1.25, z: 1.34, rot: 0, param: { dessin: 'c3', nb: 3, texte: 'NE BOUGE PAS' } });
    c.decal({ x: -6, y: 1.5, z: 1.34, face: 's', w: 1.2, h: 1.2, tex: 'main', coul: '#5a0808' });
    c.ecriture({ x: 0, y: 1.6, z: -1.34, face: 'n', texte: 'UN DEUX TROIS', uv: true, w: 2.4 });
    c.ecriture({ x: -19, y: 1.2, z: 1.34, face: 's', texte: 'ILS BOUGENT QUAND TU CLIGNES', uv: true, w: 3.6, h: .4 });
    c.fige({ x: -9.6, z: 1.0, rot: PI / 2, flag: 'c_final', portee: 14 });
    c.fige({ x: -20.6, z: -1.0, rot: -PI / 2, flag: 'c_final', portee: 14 });
    c.declencheur({ id: 'c_t_balle', x: -4.6, z: -1.4, w: 2, d: 2.8, quand: (E) => { const [gx, gz] = E.g(-1.6, 1.2); E.effet('c_balle', { x: gx, z: gz }); E.son('craque', -1, -1.2, .6); } });

    /* --- Le dortoir des grands --- */
    LITS.forEach(([x, z, rot, cache], i) => {
      if (cache) c.cachette({ id: 'c_lit' + i, type: 'lit', x, z, rot, sortie: [x + .78, z] });
      else c.deco({ id: 'c_litd' + i, modele: 'lit', x, z, rot, col: true });
      const pied = z + (rot ? -.82 : .82), e = D.fiches[i], lucie = e < 0, nom = lucie ? 'Lucie M.' : ENFANTS[e][0];
      const adm = lucie ? 'Admise' : ENFANTS[e][1], rem = lucie ? 'Terreurs nocturnes. Dessine beaucoup. Ne plus lui laisser de feutres noirs.' : ENFANTS[e][2];
      c.note({ id: 'c_fiche' + i, x, y: .69, z: pied, modele: 'papier', titre: 'Fiche du lit n° ' + (i + 1), opts: { style: 'dossier' },
        contenu: `**${nom}** — ${D.ages[i]} ans\n${adm} le ${D.jours[i]} ${MOIS[D.mois[i]]} ${D.mois[i] < 4 ? 1986 : 1987}.\n\n${rem}`,
        lu: lucie ? (E, j) => { if (E.flag('c_lu_lucie')) return; E.flag('c_lu_lucie', 1); E.son('chuchote', x, z, .8); E.apres(1.4, E2 => E2.sousTitre('« C’est mon lit. Tu es assis sur mon lit. »', 'Voix d’enfant', 4, j)); } : null });
    });
    c.deco({ modele: 'caisse', x: -21.3, z: 8.25, ech: .6, col: true });
    c.deco({ modele: 'paravent', x: -3.4, z: 3.6, rot: -PI / 2, w: 1.8, h: 1.77, d: .26 });
    c.deco({ modele: 'crucifix', x: -12, y: 0, z: 14.84, rot: 0, w: .34, h: .6, d: .04 });
    c.deco({ modele: 'dessins_enfants', x: -21.84, y: 0, z: 11.5, rot: -PI / 2, w: 1, h: .7, d: .05 });
    c.decal({ x: -12, y: .01, z: 8.25, face: 'sol', w: 2.2, h: 1.4, tex: 'marques', coul: '#3a3026' });
    c.ecriture({ x: -21.84, y: 1.6, z: 5, face: 'e', texte: 'ON NE DORT PAS ON ATTEND', uv: true, w: 3.4, h: .45 });
    c.decal({ x: -15.5, y: 2.1, z: 14.84, face: 's', w: 1.6, h: .5, texte: 'CHUT', coul: '#4a0606' });
    // l'horloge comtoise (énigme)
    c.deco({ id: 'c_horloge_m', modele: 'horloge_comtoise', x: HORL.x, z: HORL.z, rot: PI / 2, w: .56, h: 2.3, d: .4, col: true });
    c.interactif({ id: 'c_h_heures', x: -2.62, y: 1.42, z: 8.12, w: .26, hh: .26, d: .26, texte: 'Tourner la petite aiguille (les heures)', enigme: 'c_horloge' });
    c.interactif({ id: 'c_h_minutes', x: -2.62, y: 1.42, z: 8.38, w: .26, hh: .26, d: .26, texte: 'Tourner la grande aiguille (les minutes)', enigme: 'c_horloge' });
    c.interactif({ id: 'c_h_chaine', x: -2.62, y: .85, z: 8.25, w: .3, hh: .45, d: .4, texte: 'Tirer la chaîne du balancier (faire sonner l’heure)', enigme: 'c_horloge' });
    c.objet({ id: 'c_cle_musique', item: 'cle_musique', x: -2.95, y: .04, z: 8.25, visible: false });
    for (const [x, z] of [[-15.2, 5.1], [-10.6, 11.6], [-19.5, 11.7], [-4.4, 5.3], [-12.5, 8.3]]) c.fige({ x, z, rot: 0, flag: 'c_figes_dortoir', portee: 10 });
    c.declencheur({ id: 'c_t_dortoir', x: -14, z: 1.7, w: 4, d: 2.2, quand: (E) => { if (!E.flag('c_seqD')) E.flag('c_seqD', +E.t.toFixed(2) || .01); } });

    /* --- Le dortoir des petits --- */
    BERCEAUX.forEach(([x, z, rot], i) => c.deco({ id: 'c_berceau' + i, modele: 'lit_enfant', x, z, rot, w: .78, h: 1, d: 1.46, col: true }));
    c.cachette({ id: 'c_lit_veille', type: 'lit', x: -7.2, z: 17.2, rot: 0, sortie: [-8.05, 17.2] });
    c.cachette({ id: 'c_armoire_p', type: 'casier', x: -18.6, z: 18.6, rot: -PI / 2 });
    c.deco({ modele: 'fauteuil', x: -17.4, z: 16.4, rot: .6, col: true });
    c.deco({ modele: 'caisse', x: -18.4, z: 21.2, ech: .7, col: true });
    c.objet({ item: 'statue_vierge', modele: 'statuette', x: -18.4, y: .56 + .23, z: 21.2, w: .22, hh: .46, d: .22 });
    c.objet({ item: 'cassette_c', x: -12.5, y: .02, z: 19.2 });
    c.objet({ item: 'uv', x: -9.4, y: .55, z: 24.1 });
    c.note({ id: 'c_dessinA', x: -18.83, y: 1.45, z: 21.6, w: .08, hh: .5, d: .62, modele: null, titre: 'Dessin aux crayons de couleur', opts: { style: 'dessin' },
      contenu: `Des petits lits alignés, des enfants qui dorment. Au milieu, un très grand monsieur tout en blanc, avec un masque cousu sur la bouche.\n\nAu mur du dessin, une horloge ronde. Il n’y a qu’une seule aiguille : **la petite, sur le ${D.heure}**.\n\nEn dessous, en lettres maladroites :\n« QUAND LA PETITE AIGUILLE EST LÀ, LE MONSIEUR VIENT CHERCHER QUELQU’UN. »` });
    c.ecriture({ x: -12.5, y: 2.98, z: 20.5, face: 'plafond', texte: 'IL NOUS REGARDE DORMIR', uv: true, w: 4.2, h: .6 });
    c.decal({ x: -6.17, y: 1.2, z: 18, face: 'o', w: .7, h: .7, tex: 'main', coul: '#4a0606' });
    c.fige({ x: -18.2, z: 23.9, rot: 0, flag: 'c_figes_petits', portee: 9 });
    c.fige({ x: -6.9, z: 23.9, rot: 0, flag: 'c_figes_petits', portee: 9 });
    c.declencheur({ id: 'c_t_petits', x: -16.5, z: 15.2, w: 3, d: 2, quand: (E) => { if (!E.flag('c_seqP')) E.flag('c_seqP', +E.t.toFixed(2) || .01); } });

    /* --- La salle de musique --- */
    c.deco({ id: 'c_piano_m', modele: 'piano_droit', x: PIANO.x, z: PIANO.z, rot: 0, w: 1.47, h: 1.29, d: .63, col: true });
    NOTES.forEach((nm, k) => c.interactif({ id: 'c_touche_' + k, x: PIANO.x - .6 + k * .2 - .05, y: .76, z: PIANO.z - .2, w: .2, hh: .25, d: .3, texte: 'Jouer la touche ' + nm, enigme: 'c_piano' }));
    c.objet({ id: 'c_cle_sacristie', item: 'cle_sacristie', x: PIANO.x + .3, y: 1.31, z: PIANO.z + .05, visible: false });
    c.deco({ id: 'c_pupitre', modele: 'pupitre', x: 2.4, z: 9.2, rot: .2, w: .45, h: 1.1, d: .3 });
    c.note({ id: 'c_partition', x: 2.4, y: 1.12, z: 9.2, modele: 'papier', titre: 'Partition déchirée', opts: { style: 'papier' },
      contenu: 'Au crayon, sur une portée vide :\n« Pour les endormir, rejouer au piano la chanson de la boîte, **note après note**. Une seule fausse note, et tout est à recommencer. — S. M. »\n\nPlus bas, une écriture d’enfant :\n« la boîte, elle est dans la salle de jeux. il faut la remonter avec la petite clé. »' });
    c.deco({ modele: 'tableau', x: -1.84, y: 1.0, z: 6.2, rot: -PI / 2, param: { texte: 'DO   RÉ   MI   FA\nSOL   LA   SI\n(du grave à l’aigu)' } });
    c.deco({ modele: 'boite', x: 8.6, z: 3.2, w: .8, h: .75, d: .6, mat: 'bois', col: true });
    c.note({ id: 'c_rapport', x: 8.6, y: .77, z: 3.2, modele: 'dossier', titre: 'Protocole « Soleil » — séance 41 — Dr A. Vasseur', opts: { style: 'dossier' },
      contenu: 'Sujets : neuf enfants de l’aile C.\n**Phase 1** — conditionnement auditif : la mélodie de la boîte, répétée quarante fois avant l’extinction des feux.\n**Phase 2** — jeu d’immobilité. Le sujet doit se figer dès qu’un regard se pose sur lui.\n\nRésultats : six sujets sur neuf cessent tout mouvement sous observation. Fait remarquable : en l’absence de regard, ils se déplacent vers l’observateur le plus proche, sans bruit, et ne s’arrêtent qu’au contact.\n\nLa mélodie rejouée sans faute les apaise. Une seule erreur, et l’effet s’inverse.\n\nProchaine étape : le Pavillon 13. __Les sujets ne doivent plus jamais dormir.__' });
    c.deco({ modele: 'boite', x: 9.25, z: 9.9, w: .42, h: 1.0, d: .42, mat: '#cfc8b8', col: true });
    c.objet({ item: 'buste_mozart', modele: 'statuette', x: 9.25, y: 1.0 + .2, z: 9.9, w: .26, hh: .4, d: .22 });
    for (const [x, z, a] of [[1.6, 6.4, .5], [3.2, 5.6, .2], [4.8, 5.6, -.2], [6.4, 6.4, -.5], [2.2, 3.6, .3], [6, 3.4, -.3]]) c.deco({ modele: 'chaise', x, z, rot: a + PI });
    c.cachette({ id: 'c_armoire_m', type: 'casier', x: 9.62, z: 7.2, rot: PI / 2 });
    c.decal({ x: 5.5, y: .01, z: 8.4, face: 'sol', w: 1.4, h: 1, tex: 'tache', coul: '#2a1f14' });
    c.declencheur({ id: 'c_t_musique', x: 3, z: 1.7, w: 2, d: 2, quand: (E) => { if (!E.flag('c_seqM')) E.flag('c_seqM', +E.t.toFixed(2) || .01); } });

    /* --- La salle de jeux --- */
    JOUETS.forEach((t, k) => {
      c.interactif({ id: 'c_jouet_' + k, x: t.x, y: t.y, z: t.z, w: t.w, hh: t.hh, d: t.d, rot: t.rot, modele: t.m, texte: 'Toucher ' + t.n, enigme: 'c_jouets', param: { lettre: 'L' } });
      const i = D.ordreJouets.indexOf(k), [ux, uy, uz, uf] = t.uv;
      c.ecriture({ x: ux, y: uy, z: uz, face: uf, texte: i >= 0 ? String(i + 1) : 'PAS MOI', uv: true, w: i >= 0 ? .5 : 1.1, h: i >= 0 ? .6 : .35, police: '"Segoe Print","Comic Sans MS",cursive' });
    });
    c.deco({ id: 'c_coffre_m', modele: 'coffre_jouets', x: -6.75, z: -6, rot: PI / 2, w: 1.0, h: .55, d: .55, col: true });
    c.interactif({ id: 'c_coffre', x: -6.75, y: .55, z: -6, w: .6, hh: .3, d: 1.0, texte: 'Le coffre à jouets', enigme: 'c_jouets' });
    c.objet({ id: 'c_manivelle', item: 'manivelle_boite', x: -6.75, y: .36, z: -6.1, visible: false });
    c.deco({ modele: 'boite', x: BOITE.x, z: BOITE.z, w: 1.2, h: .55, d: .8, mat: 'bois', col: true });
    c.interactif({ id: 'c_boite', x: BOITE.x, y: .55 + .1, z: BOITE.z, w: .3, hh: .2, d: .24, modele: 'boite_musique', texte: 'La boîte à musique', enigme: 'c_boite' });
    c.note({ id: 'c_cylindre', x: BOITE.x + .45, y: .56, z: BOITE.z + .15, modele: 'papier', visible: false, titre: 'La bande perforée de la boîte', opts: { style: 'papier' },
      contenu: (e, st) => { const n = st?.e?.c_piano?.n || 5, m = melodie(n); let t = 'Une bande de carton est sortie de la boîte. Chaque trou fait sonner une lame. Le temps va de gauche à droite.\n\n';
        for (let row = 6; row >= 0; row--) t += (row === 6 ? 'aigu  ' : row === 0 ? 'grave ' : '      ') + m.map(k => k === row ? '●' : '○').join(' ') + '\n';
        return t + '\n(Les lames sont rangées comme les touches d’un piano : la plus grave en bas.)'; } });
    for (const [x, z, a] of [[-13.9, -7.1, -PI / 2], [-12.1, -7.5, PI / 2], [-13, -7.9, 0]]) c.deco({ modele: 'chaise', x, z, rot: a, ech: .65 });
    c.note({ id: 'c_tableau', x: -18.5, y: 1.5, z: -1.72, w: 1.6, hh: 1, d: .08, modele: 'tableau', param: { texte: 'Jacques a dit :\ntouchez les jouets\ndans le bon ordre !' }, titre: 'Le tableau noir', opts: { style: 'papier' },
      contenu: 'À la craie, d’une main d’adulte :\n« Jacques a dit : touchez les jouets **dans le bon ordre**. »\n\nEn dessous, d’une écriture d’enfant, presque effacée :\n« les chiffres sont cachés, comme nous. on les voit qu’avec la lumière violette. »' });
    c.note({ id: 'c_dessinB', x: -6.18, y: 1.45, z: -3.4, w: .08, hh: .5, d: .62, modele: null, titre: 'Dessin au feutre — signé « Lucie »', opts: { style: 'dessin' },
      contenu: 'Une grande horloge, dessinée de travers. La petite aiguille a été effacée, frottée jusqu’à trouer le papier. La grande aiguille, elle, est repassée au feutre rouge, plusieurs fois.\n\nÀ côté, une petite fille en robe, avec une flèche : « MOI ».\n\nEn bas, en lettres maladroites :\n« **LA GRANDE AIGUILLE, ELLE EST SUR MON ÂGE.** »' });
    c.deco({ modele: 'dessins_enfants', x: -21.84, y: 0, z: -12.2, rot: -PI / 2, w: 1, h: .7, d: .05 });
    c.deco({ modele: 'etagere', x: -16, z: -1.9, rot: PI, col: true });
    c.cachette({ id: 'c_casier_j', type: 'casier', x: -21.6, z: -2.6, rot: -PI / 2 });
    c.cachette({ id: 'c_lit_sieste', type: 'lit', x: -9, z: -3.25, rot: 0, sortie: [-9.85, -3.25] });
    c.decal({ x: -17, y: .01, z: -10, face: 'sol', w: 1.8, h: 1.8, tex: 'marques', coul: '#3a2c20' });
    c.ecriture({ x: -6.16, y: 2.1, z: -8, face: 'o', texte: 'JACQUES NE DIT RIEN', uv: true, w: 3, h: .4 });
    c.declencheur({ id: 'c_t_jeux', x: -15.5, z: -3.8, w: 3, d: 2.1, quand: (E) => { if (!E.flag('c_seqJ')) E.flag('c_seqJ', +E.t.toFixed(2) || .01); } });

    /* --- Les salles de bain --- */
    for (const x of [-4.2, -2.4, -.6, 1.2]) { c.deco({ modele: 'lavabo', x, z: -11.6, rot: PI, col: true }); c.deco({ modele: 'miroir', x, y: 0, z: -11.84, rot: PI, w: .58, h: .84, d: .12 }); }
    c.deco({ modele: 'baignoire', x: 3.3, z: -4.6, rot: 0, col: true });
    c.deco({ modele: 'baignoire', x: 3.3, z: -8.4, rot: 0, col: true });
    c.interactif({ id: 'c_robinet', x: 3.3, y: .72, z: -9.2, w: .3, hh: .25, d: .3, texte: 'Le robinet d’eau chaude', enigme: 'c_miroir' });
    c.note({ id: 'c_mot_soeur', x: 1.2, y: .93, z: -11.5, modele: 'papier', titre: 'Un mot coincé sous le savon', opts: { style: 'papier' },
      contenu: 'Pour Sœur Agnès :\n« Je ne note jamais le code du bureau. Je l’écris du bout du doigt dans la buée du **troisième miroir**, __à l’envers__, pour que seul le miroir puisse le lire.\nFaites couler l’eau chaude, et surtout : refermez-la. Le bruit attire le docteur. »\n— S. M.' });
    c.cachette({ id: 'c_armoire_b', type: 'casier', x: -5.6, z: -3.2, rot: -PI / 2 });
    c.mur(-4.3, -11.85, -4.3, -10.0, { mat: 'carrelage_mur', h: 2.1 });
    c.decal({ x: 3.3, y: .62, z: -4.6, face: 'sol', w: .6, h: 1.4, tex: 'sang', coul: '#2a0404' });
    c.decal({ x: -1.5, y: .01, z: -7, face: 'sol', w: 2.4, h: 2.4, tex: 'tache', coul: '#1e2620' });
    c.fige({ x: -5.25, z: -10.9, rot: -PI / 2, flag: 'c_buee', portee: 8 });

    /* --- Le bureau de la surveillante --- */
    c.interactif({ id: 'c_clavier_bureau', x: 8.1, y: 1.3, z: -1.32, w: .2, hh: .28, d: .08, modele: 'clavier', rot: PI, texte: 'Clavier du bureau de la surveillante', ui: 'clavier', enigme: 'c_miroir',
      opts: { n: 4, titre: 'Bureau de la surveillante', indice: 'Quatre chiffres.' } });
    c.deco({ modele: 'bureau_admin', x: 7, z: -6.1, rot: PI, w: 1.4, h: .8, d: .75, col: true });
    c.deco({ modele: 'chaise', x: 7, z: -6.95, rot: 0 });
    c.note({ id: 'c_journal', x: 6.5, y: .81, z: -6.0, modele: 'journal_intime', w: .2, hh: .05, d: .26, titre: 'Journal de Lucie — « confisqué » (Sœur M.)', opts: { style: 'journal' },
      contenu: () => { const de = D.ordreSym.map(s => SYMB[s].de);
        return `**Jeudi.** Ce soir, on retourne à la chapelle. Sœur Marthe dit que si on allume les cierges dans le bon ordre, le bon Dieu ferme la porte et le docteur ne peut plus entrer.\nElle allume toujours d’abord celui **${de[0]}**, puis celui **${de[1]}**, ensuite celui **${de[2]}**, et à la fin celui **${de[3]}**. Jamais les autres. Les autres, c’est pour le docteur.\n\n**Vendredi.** Margot ne bouge plus quand on la regarde. Elle bouge seulement quand on a le dos tourné. Le docteur dit que c’est un progrès.\n\n**Samedi.** J’ai caché mes feutres sous le matelas. J’ai dessiné l’heure où il vient. Je n’ai pas le droit de le dire, alors j’ai fait un jeu, en deux dessins.\n\n**Dimanche.** Ils ont emmené Hugo au Pavillon 13. Il est revenu le lendemain. Mais ce n’était plus Hugo.`; } });
    c.note({ id: 'c_lettre', x: 7.35, y: .81, z: -5.95, modele: 'papier', titre: 'Lettre de Sœur Marthe (jamais envoyée)', opts: { style: 'papier' },
      contenu: 'Monseigneur,\nJe vous écris pour la troisième fois. Le Dr Vasseur emmène les enfants de l’aile C à la chapelle chaque jeudi soir. Il leur fait écouter la même petite chanson, encore et encore, puis il joue avec eux à « Un, deux, trois, soleil ». Ceux qui bougent sont punis. Ceux qui ne bougent plus, il les emmène au Pavillon 13.\n\nIls reviennent changés. Ils ne dorment plus. Ils restent debout près des lits, la nuit, et ils attendent qu’on se retourne.\n\nJ’ai scellé la grande grille avec **la Main de cire**, comme vous me l’avez appris. Je l’ai enfermée dans le reliquaire de la sacristie : la grille ne se lève que si **deux poids** pèsent sur les dalles, et je n’ai plus personne qui me croie.\n\nSi cette lettre vous parvient, priez pour eux. Ne priez pas pour moi.\n— Sœur Marthe, le 13 mars 1987' });
    c.objet({ item: 'allumettes', x: 7.9, y: .82, z: -6.15 });
    c.interactif({ id: 'c_magneto', x: 6.0, y: .92, z: -6.15, w: .34, hh: .24, d: .2, modele: 'magnetophone', rot: PI, texte: 'Le magnétophone',
      action: (E, j) => { if (E.flag('c_seqK7')) { if (E.t - E.flag('c_seqK7') < 40) { E.message(j, 'La bande tourne encore…'); return; } E.flag('c_seqK7_i', 0); E.flag('c_seqK7', +E.t.toFixed(2)); return; }
        if (!E.a(j, 'cassette_c')) { E.refuser(j, 'Un magnétophone à cassettes. Il est vide.'); return; }
        E.retirer(j, 'cassette_c'); E.flag('c_seqK7', +E.t.toFixed(2) || .01); E.message(j, 'Tu enfonces la cassette. Clac. La bande se met à tourner.'); } });
    c.deco({ modele: 'caisse', x: 9.4, z: -2.6, ech: .6, col: true });
    c.deco({ modele: 'radio_ancienne', x: 9.4, y: .48, z: -2.6, rot: PI / 2, w: .5, h: .37, d: .23 });
    c.deco({ modele: 'crucifix', x: 7, y: 0, z: -7.84, rot: PI, w: .34, h: .6, d: .04 });
    c.cachette({ id: 'c_armoire_s', type: 'casier', x: 4.45, z: -5.6, rot: -PI / 2 });
    c.objet({ item: 'calmant', x: 9.3, y: .5, z: -2.25 });

    /* --- La chapelle --- */
    for (const x of [13.2, 14.8, 16.4, 18.0, 19.6]) for (const z of [-4.6, 4.6]) c.deco({ modele: 'banc_chapelle', x, z, rot: -PI / 2, w: 2.2, h: .98, d: .8, col: true });
    c.deco({ id: 'c_autel_m', modele: 'autel', x: 25.6, z: 0, rot: PI / 2, w: 2.0, h: 1.0, d: 1.0, col: true });
    c.interactif({ id: 'c_autel', x: 25.15, y: 1.05, z: 0, w: .5, hh: .3, d: 1.0, texte: 'L’autel (une empreinte de main dans la pierre)', enigme: 'c_sceau' });
    c.deco({ modele: 'croix', x: 27.75, y: 2.2, z: 0, rot: PI / 2, ech: 3 });
    CIERGES_Z.forEach((z, k) => c.interactif({ id: 'c_cierge_' + k, x: CIERGES_X, y: 1.12, z, w: .3, hh: .36, d: .3, modele: 'bougie', texte: 'Le cierge ' + SYMB[D.place[k]].de + ' (' + SYMB[D.place[k]].g + ')', enigme: 'c_bougies' }));
    c.deco({ modele: 'boite', x: 22.2, z: -3.8, w: .5, h: 1.1, d: .4, mat: 'bois', col: true });
    c.note({ id: 'c_priere', x: 22.2, y: 1.12, z: -3.8, modele: 'papier', titre: 'Prière épinglée au pupitre', opts: { style: 'papier' },
      contenu: '« Quatre lumières pour fermer la porte,\nune main de cire pour la sceller.\nQuand les quatre brûleront, rendez la main à l’autel,\net ce que j’ai scellé sera rompu. »\n\nEn dessous, au crayon, d’une main qui tremble : « Pardon. »' });
    c.deco({ modele: 'boite', x: 11.2, z: 7.9, w: .5, h: 1.0, d: .5, mat: 'beton', col: true });
    c.objet({ item: 'statue_saint', modele: 'statuette', x: 11.2, y: 1.0 + .23, z: 7.9, w: .22, hh: .46, d: .22 });
    c.cachette({ id: 'c_conf0', type: 'casier', x: 13.4, z: -8.5, rot: PI });
    c.cachette({ id: 'c_conf1', type: 'casier', x: 15.9, z: -8.5, rot: PI });
    c.decal({ x: 18, y: .01, z: 0, face: 'sol', w: 2, h: 5, tex: 'marques', coul: '#2c241c' });
    c.ecriture({ x: 27.84, y: 1.5, z: -3.2, face: 'o', texte: 'IL ÉCOUTE LES PRIÈRES', uv: true, w: 3, h: .4 });
    c.decal({ x: 10.17, y: 2.9, z: -4, face: 'e', w: 2.4, h: .5, texte: 'NE TE RETOURNE PAS', coul: '#4a0606' });
    c.fige({ x: 15.6, z: -6.8, rot: -PI / 2, flag: 'c_final', portee: 16 });
    c.fige({ x: 17.2, z: 6.9, rot: -PI / 2, flag: 'c_final', portee: 16 });
    c.declencheur({ id: 'c_t_chapelle', x: 10.3, z: -1.4, w: 2.4, d: 2.8, quand: (E) => { if (!E.flag('c_seqCh')) E.flag('c_seqCh', +E.t.toFixed(2) || .01); } });
    c.declencheur({ id: 'c_t_confess', x: 12.6, z: -8.85, w: 4.2, d: 1.8, quand: (E, j) => { E.son('frappe', 13.4, -8.5, .7); E.son('chuchote', 13.4, -8.5, .8);
      E.sousTitre('« Pardonnez-moi, ma sœur, parce que j’ai regardé… »', 'Voix dans le confessionnal', 5, j); } });

    /* --- La sacristie --- */
    c.deco({ id: 'c_dalle1_m', modele: 'plaque_pression', x: DALLE1.x + .45, z: DALLE1.z + .45, w: .9, h: .05, d: .9 });
    c.deco({ id: 'c_dalle2_m', modele: 'plaque_pression', x: DALLE2.x + .45, z: DALLE2.z + .45, w: .9, h: .05, d: .9 });
    c.declencheur({ id: 'c_dalle1', x: DALLE1.x, z: DALLE1.z, w: .9, d: .9, une_fois: false, bots: true });
    c.declencheur({ id: 'c_dalle2', x: DALLE2.x, z: DALLE2.z, w: .9, d: .9, une_fois: false, bots: true });
    c.ecriture({ x: 16.17, y: 1.6, z: 15.8, face: 'e', texte: 'UN POIDS ICI', coul: '#4a0808', w: 1.6, h: .4 });
    c.ecriture({ x: 22.2, y: 1.6, z: 9.17, face: 'n', texte: 'ET UN POIDS LÀ', coul: '#4a0808', w: 1.8, h: .4 });
    c.deco({ modele: 'boite', x: 26.6, z: 14.7, w: .5, h: 1.0, d: .5, mat: '#6b5a48', col: true });
    c.objet({ id: 'c_main', item: 'main_cire', modele: 'sceau_main', x: 26.6, y: 1.0 + .08, z: 14.7, w: .22, hh: .16, d: .26, enigme: 'c_plaques' });
    c.interactif({ id: 'c_levier_secours', x: 27.65, y: 1.25, z: 13.3, modele: 'levier', rot: PI / 2, texte: 'Un levier rouillé (le forcer)', maintenir: true, enigme: 'c_plaques' });
    c.ecriture({ x: 27.84, y: 1.8, z: 15.5, face: 'o', texte: 'ELLE NE DOIT PAS SORTIR', uv: true, w: 2.6, h: .35 });
    c.cachette({ id: 'c_armoire_sac', type: 'casier', x: 16.45, z: 11.8, rot: -PI / 2 });
    c.deco({ id: 'c_mannequin', modele: 'mannequin_soutane', x: 23.6, z: 16.3, rot: PI, w: .5, h: 1.75, d: .4, col: true });
    c.deco({ modele: 'boite', x: 20.3, z: 16.35, w: 1.2, h: .8, d: .6, mat: 'bois', col: true });
    c.deco({ modele: 'armoire', x: 27.4, z: 10.4, rot: PI / 2, col: true });

    /* --- Patrouille du Docteur, repères --- */
    c.patrouille([[-27, -1.5], [-18, 0], [-8, 0], [4, 0], [-12, 5], [-12, 11.5], [-4.5, 8.2], [-14, -6], [-10, -10], [-1, -5], [7, -4.5], [14, 0], [20, -6.5], [20, 6.5], [22, 12.6], [-12.5, 21.5], [4, 7.5]]);
    c.repere('c_entree', -27, jz, -PI / 2); c.repere('c_couloir', -8, 0, -PI / 2); c.repere('c_dortoir', -12, 5, PI); c.repere('c_petits', -12.5, 17, PI);
    c.repere('c_musique', 4, 8.6, PI); c.repere('c_jeux', -14, -6, 0); c.repere('c_bains', -1, -7, 0); c.repere('c_bureau', 7, -4, 0);
    c.repere('c_chapelle', 20, 0, -PI / 2); c.repere('c_sacristie', 20, 12.5, PI);

    /* ===== 4. Les énigmes ===== */
    const poids = (E, p) => { const [gx, gz] = E.g(p.x, p.z); let n = 0; for (const s of E.W.st.sol) if (STATUES.includes(s[1]) && s[2] >= gx - .12 && s[2] <= gx + 1.02 && s[3] >= gz - .12 && s[3] <= gz + 1.02) n++; return n; };
    const charge = (E, id, p) => E.presents(id).length + poids(E, p);
    const pres = (E, x, z, w, d) => E.joueurs().filter(j => !j.bot && E.dans(j, x, z, w, d));

    // A) Les deux dalles du reliquaire (coopérative ; en solo : deux statuettes)
    c.enigme({ id: 'c_plaques', nom: 'Les deux dalles du reliquaire', etat: { a: 0, b: 0, lev: 0, force: 0 },
      solution: () => 'Un poids sur chaque dalle de la sacristie en même temps (joueur, robot, ou statuette posée avec G) : la grille du reliquaire se lève, un autre prend la Main de cire. Seul : poser deux des trois statuettes (Vierge des petits, buste de la musique, saint de la chapelle). Secours : maintenir le levier rouillé 4 s (grille ouverte 6 s).',
      avancer(E, dt) { const e = E.etat; const a = charge(E, 'c_dalle1', DALLE1) ? 1 : 0, b = charge(E, 'c_dalle2', DALLE2) ? 1 : 0;
        if (a !== e.a || b !== e.b) { if (a > e.a) E.son('craque', DALLE1.x + .45, DALLE1.z + .45, .7); if (b > e.b) E.son('craque', DALLE2.x + .45, DALLE2.z + .45, .7); e.a = a; e.b = b; }
        if (e.force > 0) e.force = Math.max(0, +(e.force - dt).toFixed(2));
        if (!e.ok) { if (E.tenants('c_levier_secours').length) { e.lev = +(e.lev + dt).toFixed(2); if (e.lev >= 4) { e.lev = 0; e.force = 6; E.son('grince', 27.6, 13.3, 1); E.message(null, 'Le levier rouillé cède : la grille se soulève… pour quelques secondes.', '#ffd166'); } } else if (e.lev) e.lev = 0; }
        const veut = (a && b) || e.force > 0 || e.ok, ouverte = E.porteOuverte('c_p_reliquaire');
        if (veut && !ouverte) { E.porte('c_p_reliquaire', { verrou: false, ouvert: true }); E.son('grille', GRILLE.x, GRILLE.z, 1);
          if (!e.vu) { e.vu = 1; E.message(null, 'Sous le plancher, des chaînes grincent. La grille du reliquaire se lève.', '#ffd166'); } }
        else if (!veut && ouverte && !E.joueurs().some(j => E.dans(j, 23.95, 13.85, 1.1, 1.5))) { E.porte('c_p_reliquaire', { ouvert: false, verrou: true }); E.son('claque', GRILLE.x, GRILLE.z, 1); } },
      interagir(E, j, cible, a) { const e = E.etat;
        if (cible.id === 'c_main' || a.type === 'prendre') { if (!e.ok) { e.ok = 1; E.flag('c_seqMain', +E.t.toFixed(2) || .01); } return; }
        if (cible.id === 'c_levier_secours') E.message(j, 'Rouillé jusqu’à l’os. Il faut le maintenir longtemps (garde E enfoncé)…'); },
      resolue: e => !!e.ok,
      aideBot(E, bot) { if (E.etat.ok) return null; if (!pres(E, 16, 9, 12, 8).length) return null;
        const libres = [], occH = id => E.presents(id).some(j => !j.bot);
        if (!occH('c_dalle1') && !poids(E, DALLE1)) libres.push([DALLE1.x + .45, DALLE1.z + .45]);
        if (!occH('c_dalle2') && !poids(E, DALLE2)) libres.push([DALLE2.x + .45, DALLE2.z + .45]);
        const bots = E.joueurs().filter(j => j.bot).sort((p, q) => p.k - q.k), i = bots.indexOf(bot);
        if (i >= 0 && i < libres.length) return { aller: libres[i], dire: libres.length > 1 && i === 0 ? 'Les dalles ! Je prends celle-ci, il faut un poids sur l’autre.' : 'Je reste sur la dalle. Vas-y, prends ce qu’il y a derrière la grille !' };
        return null; } });

    // B) Jacques a dit : les jouets dans l'ordre (écritures à l'UV)
    c.enigme({ id: 'c_jouets', nom: 'Jacques a dit', etat: { p: 0, ko: 0 },
      solution: (e, d) => (d.ordreJouets || D.ordreJouets).map(k => JOUETS[k].n).join(' → ') + ' (chiffres à la lampe UV)',
      interagir(E, j, cible) { const e = E.etat;
        if (cible.id === 'c_coffre') { if (!e.ok) E.refuser(j, 'Le coffre à jouets est verrouillé par un drôle de mécanisme. Sur le couvercle, peint à la main : « Jacques a dit… »'); return; }
        const k = +cible.id.split('_')[2], t = JOUETS[k]; if (!t) return;
        E.son(t.son, t.x, t.z, .7);
        if (e.ok) { E.message(j, 'Il ne se passe plus rien.'); return; }
        if (k === D.ordreJouets[e.p]) { e.p++; E.son('clic', -6.75, -6, .9);
          if (e.p >= D.ordreJouets.length) { e.ok = 1; E.objet('c_manivelle', true); E.objet('c_coffre', false); E.son('verrou', -6.75, -6, 1); E.son('boite_musique', -6.75, -6, .5);
            E.message(null, 'Le coffre à jouets s’ouvre tout seul, en grinçant. Au fond, une petite clé de remontage en laiton.', '#ffd166'); }
          else E.message(j, 'Un petit déclic, quelque part dans la pièce.'); }
        else { e.p = 0; e.ko++; E.compte('c_cheval'); E.son('rire', -15.5, -13.2, .8); E.bruit(t.x, t.z, 8);
          E.refuser(j, 'Rien. Puis, derrière toi, le cheval à bascule se met à grincer. Tout seul.'); if (e.ko % 2 === 0) E.hallucination(j, 'rire'); } },
      resolue: e => !!e.ok,
      aideBot(E, bot) { return pres(E, -22, -14, 16, 12.5).length && E.dans(bot, -22, -14, 16, 12.5) ? { dire: 'Il y a des chiffres partout… mais on ne les voit pas. Avec la lampe violette, peut-être ?' } : null; } });

    // C) La boîte à musique (à remonter ; elle joue la mélodie et libère la bande perforée)
    c.enigme({ id: 'c_boite', nom: 'La boîte à musique', etat: {},
      solution: () => 'Remonter la boîte avec la clé de remontage (coffre à jouets). Mélodie : ' + melodie(5).map(k => NOTES[k]).join(' ') + ' (longueur selon la difficulté)',
      interagir(E, j) { const e = E.etat, n = E.etatDe('c_piano')?.n || 5, m = melodie(n);
        if (!e.ok) { if (!E.a(j, 'manivelle_boite')) { E.refuser(j, 'Une boîte à musique en bois peint. Le remontoir est vide : il manque sa petite clé.'); return; }
          e.ok = 1; E.objet('c_cylindre', true); E.message(null, 'La clé s’enfonce. Tu remontes la boîte… le couvercle se soulève et une danseuse se met à tourner.', '#ffd166');
          E.apres(m.length * .62 + 1.2, E2 => { E2.son('rire', BOITE.x, BOITE.z, .5); E2.message(null, 'Une bande de carton perforé dépasse maintenant de la boîte.', '#c8d8ff'); }); }
        if (E.t < (e.t || 0)) { E.message(j, 'La boîte joue encore…'); return; }
        e.t = +(E.t + m.length * .62 + 1).toFixed(1); const [gx, gz] = E.g(BOITE.x, BOITE.z); E.effet('c_melodie', { n: m, x: gx, z: gz, k: 'c_mb', pas: .62 }); },
      resolue: e => !!e.ok });

    // D) L'horloge comtoise du dortoir
    c.enigme({ id: 'c_horloge', nom: 'L’horloge du dortoir',
      etatInitial: (rng) => { let h = 1 + Math.floor(rng() * 12); if (h === D.heure) h = h % 12 + 1; return { h, m: 5 * Math.floor(rng() * 12), ko: 0 }; },
      solution: () => `${D.heure} h ${pad2(D.minute)} (petite aiguille sur ${D.heure} : dessin des petits ; grande aiguille sur l’âge de Lucie = ${D.age} : fiche de son lit n° ${D.litLucie + 1}), puis tirer la chaîne`,
      interagir(E, j, cible) { const e = E.etat;
        if (e.ok) { E.message(j, 'L’horloge est arrêtée sur ' + e.h + ' h ' + pad2(e.m) + '.'); return; }
        if (cible.id === 'c_h_heures') { e.h = e.h % 12 + 1; E.son('c_tic', HORL.x, HORL.z, 1); E.message(j, 'La petite aiguille avance : ' + e.h + ' h ' + pad2(e.m) + '.'); return; }
        if (cible.id === 'c_h_minutes') { e.m = (e.m + 5) % 60; E.son('c_tic', HORL.x, HORL.z, 1); E.message(j, 'La grande aiguille avance : ' + e.h + ' h ' + pad2(e.m) + '.'); return; }
        if (e.h === D.heure && e.m === D.minute) { e.ok = 1; E.objet('c_cle_musique', true);
          const [gx, gz] = E.g(HORL.x, HORL.z); E.effet('c_carillon', { x: gx, z: gz, n: 13 });
          E.message(null, 'Le balancier repart. Un déclic : une petite clé de laiton tombe au pied de l’horloge.', '#ffd166');
          E.sousTitre('L’horloge sonne. Un coup… deux coups… Elle ne s’arrête pas. Treize coups.', '', 8);
          E.apres(9, E2 => { E2.docteur.alerter(-4, 8.25); E2.sousTitre('Quelque part, des pas lourds se dirigent vers le dortoir.', '', 4); }); }
        else { e.ko++; E.son('c_cloche', HORL.x, HORL.z, 1); E.bruit(HORL.x, HORL.z, 12);
          E.refuser(j, 'Un seul coup, sourd et faux. Ce n’est pas la bonne heure.'); if (e.ko % 2 === 0) E.hallucination(j, 'pas'); } },
      resolue: e => !!e.ok,
      aideBot(E, bot) { return pres(E, -22, 1.5, 20, 13.5).length && E.dans(bot, -22, 1.5, 20, 13.5) ? { dire: 'Cette horloge… Les enfants ont dessiné une heure quelque part. Et regarde les fiches au pied des lits.' } : null; } });

    // E) Le piano : rejouer la mélodie de la boîte
    c.enigme({ id: 'c_piano', nom: 'La berceuse au piano', etat: { s: [], nb: 0, dern: -1, n: 5, prev: 0, ko: 0 },
      solution: (e) => melodie(e.n || 5).map(k => NOTES[k]).join(' – '),
      interagir(E, j, cible) { const e = E.etat, k = +cible.id.split('_')[2]; if (!(k >= 0 && k < 7)) return;
        E.son('c_pi' + k, PIANO.x - .6 + k * .2, PIANO.z, 1); e.nb++; e.dern = k;
        if (e.ok) return;
        const m = melodie(e.n || 5); e.s.push(k); if (e.s.length > m.length) e.s.shift();
        if (e.s.length === m.length && e.s.every((v, i) => v === m[i])) { e.ok = 1; E.objet('c_cle_sacristie', true);
          E.flag('c_berceuse', 1); E.flag('c_figes_dortoir', 0); E.flag('c_figes_petits', 0); E.son('resolu', PIANO.x, PIANO.z, 1);
          E.message(null, 'La dernière note résonne longtemps. Le couvercle du piano se soulève : une lourde clé de fer repose dessus.', '#ffd166');
          E.apres(2.5, E2 => E2.sousTitre('Dans le dortoir, des pas traînants… puis plus rien. Les silhouettes baissent la tête. Elles dorment.', '', 6)); return; }
        let best = 0; for (let L = Math.min(e.s.length, m.length); L > 0; L--) if (e.s.slice(-L).every((v, i) => v === m[i])) { best = L; break; }
        if (!best && e.prev >= 2) { e.ko++; E.son('c_disso', PIANO.x, PIANO.z, .8); E.bruit(PIANO.x, PIANO.z - 1, 10); E.refuser(j, 'Une fausse note. Au loin, dans le dortoir, un lit grince.'); if (e.ko % 2 === 0) E.hallucination(j, 'chuchote'); }
        e.prev = best; },
      resolue: e => !!e.ok,
      aideBot(E, bot) { return pres(E, -2, 1.5, 12, 9.5).length && E.dans(bot, -2, 1.5, 12, 9.5) ? { dire: 'Il faut rejouer la chanson de la boîte. Écoute-la bien, ou regarde la bande de carton.' } : null; } });

    // F) La buée du miroir → le code du bureau
    c.enigme({ id: 'c_miroir', nom: 'La buée du miroir', etat: { eau: 0, buee: 0, ko: 0 },
      solution: () => D.code + ' (ouvrir l’eau chaude ; le chiffre écrit à l’envers sur le 3ᵉ miroir se lit de droite à gauche)',
      interagir(E, j, cible, a) { const e = E.etat;
        if (cible.id === 'c_robinet') { e.eau = e.eau ? 0 : 1; E.flag('c_eau', e.eau);
          if (e.eau) { e.t0 = +E.t.toFixed(1); e.tb = 0; E.son('c_eau', 3.3, -9.2, 1); E.message(j, 'Le robinet crache une eau brune, puis brûlante. La buée monte vite.'); }
          else E.message(j, 'Tu refermes le robinet. Le silence revient, épais.'); return; }
        if (a.v == null) { E.message(j, 'Un clavier à quatre chiffres.'); return; }
        if (e.ok) return;
        if (String(a.v) === D.code) { e.ok = 1; E.son('bon', 8.1, -1.4, 1); E.message(null, 'Le pêne claque. La porte du bureau de la surveillante s’entrouvre.', '#ffd166'); }
        else { e.ko++; E.son('faux', 8.1, -1.4, 1); E.bruit(8.1, -1.4, 9);
          E.refuser(j, String(a.v) === D.code.split('').reverse().join('') ? 'Mauvais code… Les chiffres sont les bons, mais un miroir inverse tout.' : 'Le clavier bipe sèchement. Mauvais code.'); if (e.ko % 3 === 0) E.hallucination(j, 'chuchote'); } },
      avancer(E) { const e = E.etat; if (!e.eau) return;
        if (!e.buee && E.t - (e.t0 || 0) > 5) { e.buee = 1; E.flag('c_buee', 1); E.son('chuchote', MIROIR.x, MIROIR.z, 1);
          E.message(null, 'Dans la buée du troisième miroir, des chiffres apparaissent, tracés du bout du doigt… à l’envers.', '#c8d8ff'); E.apres(1.5, E2 => E2.hallucination(null, 'pas')); }
        if (E.t > (e.tb || 0)) { e.tb = +(E.t + 2).toFixed(1); E.son('c_eau', 3.3, -9.2, .9); E.bruit(3.3, -9.2, 9); } },
      resolue: e => !!e.ok });

    // G) Les cierges de la chapelle
    c.enigme({ id: 'c_bougies', nom: 'Les quatre cierges', etat: { l: [], ko: 0 },
      solution: () => D.ordreSym.map((s, i) => SYMB[s].g + ' ' + SYMB[s].n + ' (cierge n° ' + (D.cierges[i] + 1) + ' en partant du sud)').join(' → '),
      interagir(E, j, cible) { const e = E.etat, k = +cible.id.split('_')[2], S = SYMB[D.place[k]]; if (!S) return;
        if (e.ok) { E.message(j, 'Les quatre cierges brûlent, droits, parfaitement immobiles.'); return; }
        if (e.l.includes(k)) { E.message(j, 'Celui-ci brûle déjà.'); return; }
        if (!E.a(j, 'allumettes')) { E.refuser(j, 'Un cierge éteint, marqué ' + S.g + ' (' + S.n + '). Il te faudrait de quoi l’allumer.'); return; }
        e.l.push(k); E.son('c_allume', CIERGES_X, CIERGES_Z[k], 1);
        if (D.cierges[e.l.length - 1] !== k) { e.l = []; e.ko++; E.son('c_rafale', CIERGES_X, 0, 1.2); E.effet('c_eteint', {}); E.lumiere('c_l_cierges', 0); E.bruit(CIERGES_X, 0, 7);
          E.refuser(j, 'Un souffle glacé traverse la chapelle. Tous les cierges s’éteignent d’un coup.');
          if (e.ko % 2 === 0 && E.flag('souffle')) E.souffle(); else E.hallucination(j, e.ko % 2 ? 'chuchote' : 'visage'); return; }
        E.lumiere('c_l_cierges', 1);
        if (e.l.length === D.cierges.length) { e.ok = 1; E.son('gong', 25, 0, 1);
          E.message(null, 'Le quatrième cierge s’allume. Les flammes se redressent ensemble, immobiles. Sous l’autel, un déclic.', '#ffd166'); } },
      resolue: e => !!e.ok,
      aideBot(E, bot) { return pres(E, 10, -9, 18, 18).length && E.dans(bot, 10, -9, 18, 18) ? { dire: 'Six cierges, six symboles. Quelqu’un a forcément noté l’ordre quelque part.' } : null; } });

    // H) Le sceau de la Main : rendre la Main de cire à l'autel
    c.enigme({ id: 'c_sceau', nom: 'Le sceau de la Main', sceau: 'C', etat: {},
      solution: () => 'Poser la Main de cire (reliquaire) sur l’autel, une fois les quatre cierges allumés',
      interagir(E, j) { const e = E.etat; if (e.ok) { E.message(j, 'La Main de cire a fondu dans la pierre.'); return; }
        if (!E.resolue('c_bougies')) { E.refuser(j, 'Une empreinte de main d’enfant, creusée dans la pierre. « Quand les quatre brûleront… »'); return; }
        if (!E.a(j, 'main_cire')) { E.refuser(j, 'Les quatre cierges brûlent. L’empreinte attend une main… une main de cire, peut-être.'); return; }
        E.retirer(j, 'main_cire'); e.ok = 1; E.flag('c_final', 1); E.flag('c_seqF', +E.t.toFixed(2) || .01); },
      resolue: e => !!e.ok });
  },

  /* ===== Hôte : au début et à chaque pas ===== */
  demarrer(E) { const p = E.etatDe('c_piano'); if (p) p.n = [4, 5, 6][E.difficulte] || 5;
    if (demoAccueil()) E.porte('vers_C', { verrou: false }); },
  avancer(E) {
    for (const k in SEQ) { const t0 = E.flag(k); if (!t0) continue; let i = E.flag(k + '_i') || 0; const L = SEQ[k];
      while (i < L.length && E.t - t0 >= L[i][0]) { try { L[i][1](E); } catch (err) { console.error('Zone aileC séquence ' + k, err); } i++; E.flag(k + '_i', i); } }
    if (E.resolue('c_miroir') && !E.flag('c_seqR')) E.flag('c_seqR', +E.t.toFixed(2) || .01);
    if (E.flag('sceau_C') && !E.flag('c_obj_fin') && E.joueurs().some(j => !j.bot && E.dans(j, -30, -4.5, 6, 6))) { E.flag('c_obj_fin', 1);
      E.objectif(E.sceaux() >= 3 ? 'La grille est ouverte : descendez au sous-sol' : 'Brisez les sceaux restants de la grande grille'); }
  },

  /* ===== Client : construction des modèles de repli et animations ===== */
  preparer(R) { try { preparerC(R); } catch (err) { console.error('Zone aileC preparer', err); } },
  rendu(R, dt) { try { renduC(R, dt); } catch (err) { if (!ZR.errR) { ZR.errR = 1; console.error('Zone aileC rendu', err); } } },
});

/* ---------- Les séquences scriptées (hôte) : [délai en s, action] ; démarrées par E.flag(nom, E.t) ---------- */
const DONNEES = E => E.M.zones.find(z => z.id === ZID)?.donnees || {};
const pres2 = (E, x, z, r) => E.joueurs().filter(j => !j.bot && Math.hypot(j.x - E.g(x, z)[0], j.z - E.g(x, z)[1]) < r);
const direPres = (E, x, z, r, t, qui, d) => { for (const j of pres2(E, x, z, r)) E.sousTitre(t, qui, d, j); };
const SEQ = {
  // le dortoir : extinction des feux, « Un, deux, trois… soleil ! »
  c_seqD: [[0, E => E.son('grince', -12, 14, .8)],
    ...[0, 1, 2, 3, 4, 5].map(i => [.4 + i * .45, E => { E.lumiere('c_ld' + i, 0); E.son('clic', -12, 13 - i * 1.8, .6); }]),
    [3.4, E => direPres(E, -12, 8, 16, 'Un…', 'Voix d’enfant', 1.6)], [4.6, E => direPres(E, -12, 8, 16, 'Deux…', 'Voix d’enfant', 1.6)], [5.8, E => direPres(E, -12, 8, 16, 'Trois…', 'Voix d’enfant', 1.6)],
    [7.2, E => { direPres(E, -12, 8, 16, '**SOLEIL !**', 'Voix d’enfant', 3); E.son('rire', -12, 12, 1); if (!E.flag('c_berceuse')) E.flag('c_figes_dortoir', 1); E.effet('peur', 1); }],
    ...[5, 4, 3, 2, 1, 0].map((i, n) => [8.6 + n * .25, E => E.lumiere('c_ld' + i, 1)]),
    [10.5, E => direPres(E, -12, 8, 16, 'Elles n’étaient pas là, tout à l’heure. Ne les quitte pas des yeux.', '', 5)]],
  // le dortoir des petits : les berceaux, la berceuse fredonnée
  c_seqP: [[0, E => { const D = DONNEES(E), n = E.etatDe('c_piano')?.n || 5, [gx, gz] = E.g(-12.5, 22); E.compte('c_berceaux'); E.effet('c_melodie', { n: D.melodie.slice(0, n), x: gx, z: gz, k: 'c_hum', pas: .8, v: 1 });
      direPres(E, -12.5, 20, 14, 'Les berceaux se balancent tous ensemble. Quelqu’un fredonne, tout près.', '', 6); }],
    [7.5, E => { E.son('craque', -17.2, 24.1, 1); direPres(E, -12.5, 20, 14, 'Une poupée tombe d’un berceau.', '', 3); }],
    [8.5, E => { if (!E.flag('c_berceuse')) E.flag('c_figes_petits', 1); }]],
  // la salle de musique : le piano joue tout seul
  c_seqM: [[.3, E => { E.son('c_disso', PIANO.x, PIANO.z, .9); direPres(E, 4, 6, 12, 'Le piano a joué. Tout seul.', '', 4); }], [1.3, E => E.son('claque', PIANO.x, PIANO.z, 1)]],
  // la salle de jeux : le cheval à bascule
  c_seqJ: [[.2, E => { E.compte('c_cheval'); direPres(E, -14, -8, 14, 'Le cheval à bascule se balance. Personne ne l’a touché.', '', 4); }], [4.5, E => E.son('rire', -15.5, -13, .6)]],
  // la chapelle : la porte claque, l'orgue qui n'existe pas
  c_seqCh: [[.6, E => { if (!E.joueurs().some(j => E.dans(j, 9.3, -1.2, 1.6, 2.4))) E.porte('c_p_chapelle', { ouvert: false }); E.son('claque', 10, 0, 1.2); }],
    [1.6, E => { E.son('c_orgue', 20, 0, 1.2); direPres(E, 18, 0, 20, 'Un accord d’orgue emplit la chapelle. Il n’y a pas d’orgue ici.', '', 5); E.effet('lumieres', 2.5); }]],
  // la radio du bureau, quand la porte s'ouvre
  c_seqR: [[1, E => { E.son('radio', 9.4, -2.6, 1); direPres(E, 7, -4, 12, '… ici Sœur Marthe… s’il reste quelqu’un dans l’aile C…', 'Radio', 5); }],
    [6, E => direPres(E, 7, -4, 12, '… ne jouez pas avec eux. Ne leur tournez jamais le dos…', 'Radio', 5)],
    [11, E => { E.son('radio', 9.4, -2.6, .8); direPres(E, 7, -4, 12, '… la boîte… rejouez sa chanson au piano… ça les endort…', 'Radio', 5); }],
    [16, E => direPres(E, 7, -4, 12, '… et rendez la Main à l’autel. Que Dieu me pardonne.', 'Radio', 5)]],
  // la cassette « Séance 41 »
  c_seqK7: [[0, E => E.son('cassette', 6, -6.1, 1)],
    [1, E => direPres(E, 6, -5, 12, 'Séance quarante et un. Sujet : Lucie, ' + (DONNEES(E).age || 7) + ' ans. Il est vingt-deux heures.', 'Dr Vasseur', 5)],
    [6, E => direPres(E, 6, -5, 12, 'Lucie, tu entends la chanson ?', 'Dr Vasseur', 3.5)],
    [9.5, E => direPres(E, 6, -5, 12, '… Oui, docteur.', 'Lucie', 3)],
    [12.5, E => direPres(E, 6, -5, 12, 'Bien. Maintenant, on joue. Un… deux… trois…', 'Dr Vasseur', 4.5)],
    [17.5, E => direPres(E, 6, -5, 12, 'Soleil.', 'Dr Vasseur', 3)],
    [20.5, E => direPres(E, 6, -5, 12, '(Un long silence. Quelqu’un respire tout près du micro.)', '', 4.5)],
    [25.5, E => direPres(E, 6, -5, 12, 'Très bien. Tu ne bouges plus. Même quand je te regarde.', 'Dr Vasseur', 4.5)],
    [30.5, E => direPres(E, 6, -5, 12, 'Docteur… pourquoi les autres sont debout, derrière vous ?', 'Lucie', 5)],
    [36, E => { E.son('cassette', 6, -6.1, 1); direPres(E, 6, -5, 12, '(La bande crache, puis s’arrête net.)', '', 4); for (const j of pres2(E, 6, -5, 8)) E.hallucination(j, 'pas'); }]],
  // la Main de cire est prise
  c_seqMain: [[0, E => { E.lumiere('c_ls', 0); E.lumiere('c_lr', 0); E.son('chuchote', 26.6, 14.7, 1); direPres(E, 22, 13, 12, '« Rends-la-moi. »', '???', 4); }],
    [1.6, E => { for (const j of pres2(E, 22, 13, 12)) E.hallucination(j, 'ombre'); }],
    [4, E => { E.lumiere('c_ls', 1); E.lumiere('c_lr', 1); if (!E.flag('sceau_C')) E.objectif('Rendez la Main de cire à l’autel de la chapelle (quatre cierges allumés)'); }]],
  // la finale : le sceau se brise, le Docteur à la porte de la chapelle
  c_seqF: [[0, E => { E.son('sceau', 25.4, 0, 1.2); E.effet('secousse', 1.2); E.effet('c_final', {}); E.lumiere('c_l_cierges', 1);
      E.message(null, 'La cire fond sous tes doigts. Le sceau de la Main se brise… et toutes les flammes deviennent rouges.', '#ff6a5a');
      E.objectif('Le sceau de la Main est brisé : retournez à l’accueil, vite !'); E.porte('c_p_chapelle', { ouvert: true }); }],
    [1.5, E => { E.son('c_orgue', 18, 0, 1.4); for (let i = 0; i < 5; i++) E.lumiere('c_lc' + i, 0); for (let i = 0; i < 6; i++) E.lumiere('c_ld' + i, 0); }],
    [2.6, E => { E.docteur.activer(true); E.docteur.apparaitre(8.6, 0); const h = E.joueurs().filter(j => !j.bot); const [gx, gz] = E.g(8.6, 0);
      h.sort((a, b) => Math.hypot(a.x - gx, a.z - gz) - Math.hypot(b.x - gx, b.z - gz)); if (h[0]) E.docteur.chasser(h[0]);
      E.sousTitre('Des pas, juste derrière la porte de la chapelle. Il vous attendait.', '', 5); }],
    [3.2, E => { E.flag('c_figes_dortoir', 1); E.flag('c_figes_petits', 1); E.son('rire', 12, 0, 1); }],
    [9, E => { for (let i = 0; i < 5; i++) E.lumiere('c_lc' + i, 1); }],
    [15, E => { E.flag('souffle', 1); E.souffle(); }]],
};

/* =====================================================================================================
   Client : modèles de repli (utilisés seulement si aucun GLB du même nom n'est dans le manifest)
   ===================================================================================================== */
const MC = {};
function mt(T, c, r = .7, m = 0, e = 0, o) { const k = c + '|' + r + '|' + m + '|' + e + '|' + (o ? JSON.stringify(o) : ''); return MC[k] || (MC[k] = new T.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m, emissive: e }, o || {}))); }
function fusion(T, geos) { const arr = geos.map(g => g.index ? g.toNonIndexed() : g); let n = 0; for (const g of arr) n += g.attributes.position.count;
  const P = new Float32Array(n * 3), N = new Float32Array(n * 3), U = new Float32Array(n * 2); let o = 0;
  for (const g of arr) { const c2 = g.attributes.position.count; P.set(g.attributes.position.array, o * 3); N.set(g.attributes.normal.array, o * 3); if (g.attributes.uv) U.set(g.attributes.uv.array, o * 2); o += c2; }
  const r = new T.BufferGeometry(); r.setAttribute('position', new T.BufferAttribute(P, 3)); r.setAttribute('normal', new T.BufferAttribute(N, 3)); r.setAttribute('uv', new T.BufferAttribute(U, 2)); r.computeBoundingSphere(); return r; }
/* petit fabricant : on empile des primitives par matériau, puis une seule maille par matériau */
function Fab(T) { const L = new Map(); const api = {
  add(m, g, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, s) { if (s) g.scale(s[0], s[1], s[2]); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); g.translate(x, y, z); if (!L.has(m)) L.set(m, []); L.get(m).push(g); return api; },
  box(m, w, h, d, x, y, z, rx, ry, rz) { return api.add(m, new T.BoxGeometry(w, h, d), x, y, z, rx, ry, rz); },
  cyl(m, r1, r2, h, x, y, z, rx, ry, rz, seg = 10) { return api.add(m, new T.CylinderGeometry(r1, r2, h, seg), x, y, z, rx, ry, rz); },
  sph(m, r, x, y, z, sx = 1, sy = 1, sz = 1, seg = 12) { return api.add(m, new T.SphereGeometry(r, seg, Math.max(6, (seg * .7) | 0)), x, y, z, 0, 0, 0, [sx, sy, sz]); },
  vers(g, ombre = true) { for (const [m, gs] of L) { const me = new T.Mesh(fusion(T, gs), m); me.castShadow = ombre; me.receiveShadow = true; g.add(me); } L.clear(); return g; } }; return api; }
function texCanvas(T, w, h, f) { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
const ENFANT = '"Segoe Print","Comic Sans MS","Chalkboard SE",cursive';
const hasardDe = s => { let a = 0; for (const ch of String(s)) a = (a * 31 + ch.charCodeAt(0)) >>> 0; return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; }; };

/* un plan texturé (papier, dessin, vitrail…) posé dans le monde */
function plan(T, sc, tex, w, h, x, y, z, ry, o = {}) { const m = new T.Mesh(new T.PlaneGeometry(w, h), o.basic ? new T.MeshBasicMaterial({ map: tex, transparent: !!o.transparent, opacity: o.opacity ?? 1, depthWrite: !o.transparent, side: o.side || T.FrontSide, blending: o.add ? T.AdditiveBlending : T.NormalBlending, fog: o.fog ?? true })
  : new T.MeshStandardMaterial({ map: tex, roughness: o.rough ?? .9, transparent: !!o.transparent, opacity: o.opacity ?? 1, depthWrite: !o.transparent, side: o.side || T.FrontSide }));
  m.position.set(x, y, z); m.rotation.y = ry || 0; if (o.rx) m.rotation.x = o.rx; m.receiveShadow = true; sc.add(m); return m; }

const FALLBACK = {
  horloge_comtoise(T, g) { const b = mt(T, '#4a2e1a', .55), bf = mt(T, '#2e1b0e', .6), lai = mt(T, '#b8963e', .3, .85), F = Fab(T);
    F.box(b, .56, .26, .4, 0, .13, 0).box(b, .44, 1.3, .32, 0, .9, .02).box(bf, .3, .9, .01, 0, .95, -.145).box(b, .56, .66, .4, 0, 1.88, 0).box(bf, .6, .06, .44, 0, 2.24, 0)
      .cyl(lai, .014, .014, .05, -.13, 1.42, -.17, PI / 2).cyl(lai, .014, .014, .05, .13, 1.42, -.17, PI / 2).box(bf, .5, .09, .42, 0, .3, 0).vers(g);
    const face = texCanvas(T, 256, 256, (c2, w) => { c2.fillStyle = '#e2d7b8'; c2.beginPath(); c2.arc(128, 128, 124, 0, PI * 2); c2.fill(); c2.strokeStyle = '#3a2a1a'; c2.lineWidth = 6; c2.stroke();
      c2.fillStyle = '#1e1810'; c2.font = 'bold 28px Georgia'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; const rom = ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'];
      for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; c2.save(); c2.translate(128 + Math.sin(a) * 96, 128 - Math.cos(a) * 96); c2.font = 'bold ' + (i % 3 ? 20 : 26) + 'px Georgia'; c2.fillText(rom[i], 0, 0); c2.restore(); }
      for (let i = 0; i < 60; i++) { const a = i / 60 * PI * 2; c2.fillRect(128 + Math.sin(a) * 114 - 1, 128 - Math.cos(a) * 114 - 1, 2, 2); }
      c2.fillStyle = 'rgba(80,60,30,.35)'; c2.beginPath(); c2.arc(90, 170, 40, 0, PI * 2); c2.fill(); });
    const f = new T.Mesh(new T.CircleGeometry(.215, 32), new T.MeshStandardMaterial({ map: face, roughness: .5 })); f.position.set(0, 1.9, -.202); f.rotation.y = PI; g.add(f);
    const aig = (l, ep) => { const p = new T.Group(); p.position.set(0, 1.9, -.212); const m = new T.Mesh(new T.BoxGeometry(ep, l, .006), mt(T, '#111', .4, .5)); m.position.y = l / 2 - .02; p.add(m); g.add(p); return p; };
    g.userData.aigH = aig(.12, .022); g.userData.aigM = aig(.18, .013);
    const bal = new T.Group(); bal.position.set(0, 1.45, -.06); const tige = new T.Mesh(new T.BoxGeometry(.012, .72, .01), lai); tige.position.y = -.36; bal.add(tige);
    const disque = new T.Mesh(new T.CylinderGeometry(.075, .075, .015, 20), lai); disque.rotation.x = PI / 2; disque.position.y = -.74; bal.add(disque); g.add(bal); g.userData.bal = bal;
    const vit = new T.Mesh(new T.PlaneGeometry(.26, .78), mt(T, '#9fb0b8', .05, .2, 0, { transparent: true, opacity: .18 })); vit.position.set(0, 1.0, -.16); vit.rotation.y = PI; g.add(vit);
    for (const x of [-.07, .07]) { const p = new T.Mesh(new T.CylinderGeometry(.03, .03, .2, 10), lai); p.position.set(x, .7 + (x > 0 ? .12 : 0), .02); g.add(p); } },
  piano_droit(T, g) { const b = mt(T, '#1b100a', .32, .1), F = Fab(T), iv = mt(T, '#e6dcc2', .35), noir = mt(T, '#0b0b0b', .35);
    F.box(b, 1.47, 1.29, .42, 0, .645, .1).box(b, 1.47, .08, .3, 0, .69, -.2).box(b, .06, .76, .3, -.705, .38, -.2).box(b, .06, .76, .3, .705, .38, -.2).box(b, 1.4, .5, .02, 0, .32, -.04)
      .box(mt(T, '#2a1a10', .4), 1.36, .3, .02, 0, .98, -.112).cyl(mt(T, '#b8963e', .3, .85), .01, .01, .3, -.5, 1.05, -.16, 0, 0, PI / 2).cyl(mt(T, '#b8963e', .3, .85), .01, .01, .3, .5, 1.05, -.16, 0, 0, PI / 2);
    for (const k of [0, 1, 3, 4, 5]) F.box(noir, .09, .03, .13, -.5 + k * .2, .775, -.13);
    F.vers(g); g.userData.touches = [];
    for (let k = 0; k < 7; k++) { const t = new T.Mesh(new T.BoxGeometry(.19, .035, .22), iv); t.position.set(-.6 + k * .2, .748, -.24); t.castShadow = true; g.add(t); g.userData.touches.push(t); }
    const lab = texCanvas(T, 512, 40, (c2, w, h) => { c2.fillStyle = '#e8dcbc'; c2.fillRect(0, 0, w, h); c2.fillStyle = '#5a1010'; c2.font = 'bold 24px Georgia'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; NOTES.forEach((n, k) => c2.fillText(n, (k + .5) * w / 7, h / 2 + 1)); });
    const pl = new T.Mesh(new T.PlaneGeometry(1.4, .07), new T.MeshStandardMaterial({ map: lab, roughness: .8 })); pl.position.set(0, .86, -.124); pl.rotation.y = PI; g.add(pl);
    const cou = new T.Group(); cou.position.set(0, 1.29, .31); const cm = new T.Mesh(new T.BoxGeometry(1.47, .03, .42), b); cm.position.set(0, .015, -.21); cou.add(cm); g.add(cou); g.userData.couvercle = cou; },
  boite_musique(T, g) { const bo = mt(T, '#6a2a24', .45), lai = mt(T, '#c8a458', .3, .8), F = Fab(T);
    F.box(bo, .28, .11, .2, 0, .055, 0).box(lai, .29, .012, .21, 0, .006, 0).box(lai, .03, .03, .03, .15, .06, 0).cyl(lai, .006, .006, .06, .18, .06, 0, 0, 0, PI / 2).box(lai, .012, .05, .03, .21, .06, 0).vers(g);
    const cou = new T.Group(); cou.position.set(0, .11, .1); const c3 = new T.Mesh(new T.BoxGeometry(.285, .022, .205), bo); c3.position.set(0, .011, -.1); cou.add(c3);
    const mir = new T.Mesh(new T.PlaneGeometry(.22, .15), mt(T, '#c8d0d0', .1, 1)); mir.position.set(0, -.002, -.1); mir.rotation.x = PI / 2; cou.add(mir); g.add(cou); g.userData.couvercle = cou;
    const dan = new T.Group(); dan.position.set(0, .11, 0); const tutu = new T.Mesh(new T.ConeGeometry(.03, .025, 12), mt(T, '#f0d8e0', .6)); tutu.position.y = .045; dan.add(tutu);
    const corps = new T.Mesh(new T.CylinderGeometry(.006, .009, .05, 6), mt(T, '#f2e6dc', .5)); corps.position.y = .07; dan.add(corps); const tete = new T.Mesh(new T.SphereGeometry(.009, 8, 6), mt(T, '#f2e6dc', .5)); tete.position.y = .1; dan.add(tete);
    dan.scale.setScalar(.01); g.add(dan); g.userData.danseuse = dan; },
  cheval_bascule(T, g) { const cr = mt(T, '#d8cdb4', .75), rou = mt(T, '#8a1d18', .55), noir = mt(T, '#1a1410', .7), bois = mt(T, '#6a4a2a', .7), F = Fab(T);
    for (const z of [-.12, .12]) F.add(bois, new T.TorusGeometry(1.1, .022, 6, 24, .9), 0, 1.12, z, 0, 0, -PI / 2 - .45);
    F.box(cr, .56, .22, .2, 0, .58, 0).box(cr, .14, .3, .13, -.3, .74, 0, 0, 0, -.5).box(cr, .24, .12, .12, -.42, .88, 0, 0, 0, -.25).box(noir, .06, .2, .14, -.27, .84, 0, 0, 0, -.5)
      .box(rou, .22, .06, .22, .03, .71, 0);
    for (const [x, z] of [[-.2, -.08], [.2, -.08], [-.2, .08], [.2, .08]]) F.cyl(cr, .025, .025, .42, x, .32, z, 0, 0, x * -.8);
    F.add(noir, new T.ConeGeometry(.04, .25, 6), .33, .56, 0, 0, 0, -2.2).sph(noir, .022, -.5, .9, -.05).sph(noir, .022, -.5, .9, .05).box(bois, .04, .04, .34, -.3, .68, 0).vers(g); },
  ours(T, g) { const p = mt(T, '#6e4c30', .95), cl = mt(T, '#a88664', .9), n = mt(T, '#0c0806', .3), F = Fab(T);
    F.sph(p, .12, 0, .13, 0, 1, 1.05, .9).sph(p, .085, 0, .31, -.01).sph(p, .035, -.06, .38, 0).sph(p, .035, .06, .38, 0).sph(cl, .035, 0, .29, -.08, 1, .8, 1).sph(n, .012, 0, .3, -.11)
      .sph(n, .01, -.03, .33, -.075).sph(p, .045, -.11, .06, -.06).sph(p, .045, .11, .06, -.06).sph(p, .04, -.13, .18, 0).sph(p, .04, .13, .18, 0).box(mt(T, '#8a1d18', .8), .1, .02, .03, 0, .23, -.07).vers(g);
    const fil = new T.Mesh(new T.CylinderGeometry(.002, .002, .05, 3), mt(T, '#ddd', .9)); fil.position.set(.03, .3, -.08); fil.rotation.z = .6; g.add(fil); },
  toupie(T, g) { const F = Fab(T); F.add(mt(T, '#c8322a', .4, .2), new T.ConeGeometry(.11, .12, 16), 0, .07, 0, PI).add(mt(T, '#e8c030', .4, .2), new T.CylinderGeometry(.11, .1, .05, 16), 0, .15, 0)
      .cyl(mt(T, '#2a5aa0', .4, .3), .015, .015, .1, 0, .22, 0).box(mt(T, '#fff', .5), .225, .012, .03, 0, .155, 0).vers(g); g.rotation.z = .25; },
  train_jouet(T, g) { const r = mt(T, '#a82a22', .5), bl = mt(T, '#2a4a8a', .5), n = mt(T, '#151515', .5), F = Fab(T);
    F.box(r, .22, .1, .12, -.1, .08, 0).box(r, .09, .1, .12, .03, .14, 0).cyl(n, .025, .025, .07, -.17, .16, 0).box(bl, .18, .08, .12, .17, .07, 0);
    for (const x of [-.17, -.04, .12, .22]) for (const z of [-.065, .065]) F.cyl(n, .03, .03, .015, x, .03, z, PI / 2);
    F.vers(g); },
  cubes(T, g, R) { [['L', -.09, .06, 0, .2], ['U', .06, .06, .03, -.3], ['C', -.02, .17, .01, .5], ['I', .16, .06, -.12, .9], ['E', -.17, .06, .14, -.6]].forEach(([l, x, y, z, a]) => {
      const m = R.modele('jouet', { param: { lettre: l } }); m.scale.setScalar(.5); m.position.set(x, y - .055, z); m.rotation.y = a; g.add(m); }); },
  coffre_jouets(T, g) { const b = mt(T, '#2e4a6e', .7), j = mt(T, '#d8b040', .5), F = Fab(T);
    F.box(b, 1.0, .46, .55, 0, .23, 0).box(j, 1.02, .04, .57, 0, .05, 0).box(j, .05, .46, .56, -.47, .23, 0).box(j, .05, .46, .56, .47, .23, 0).vers(g);
    const tx = texCanvas(T, 256, 128, (c2, w, h) => { c2.fillStyle = '#2e4a6e'; c2.fillRect(0, 0, w, h); c2.fillStyle = '#e8c850'; c2.font = 'bold 30px ' + ENFANT; c2.textAlign = 'center'; c2.fillText('JOUETS', w / 2, 52);
      for (let i = 0; i < 9; i++) { c2.font = '22px serif'; c2.fillText('★', 20 + i * 27, 100 + (i % 2) * 10); } });
    const f = new T.Mesh(new T.PlaneGeometry(.8, .3), new T.MeshStandardMaterial({ map: tx, roughness: .8 })); f.position.set(0, .26, -.279); f.rotation.y = PI; g.add(f);
    const cou = new T.Group(); cou.position.set(0, .46, .275); const cm = new T.Mesh(new T.BoxGeometry(1.02, .07, .57), b); cm.position.set(0, .035, -.285); cm.castShadow = true; cou.add(cm); g.add(cou); g.userData.couvercle = cou; },
  lit_enfant(T, g) { const me = mt(T, '#d8d2c4', .5, .3), ti = mt(T, '#cfc6b0', .95), F = Fab(T);
    for (const [x, z] of [[-.37, -.71], [.37, -.71], [-.37, .71], [.37, .71]]) F.cyl(me, .02, .02, 1, x, .5, z, 0, 0, 0, 6);
    for (const x of [-.37, .37]) { F.cyl(me, .015, .015, 1.42, x, .95, 0, PI / 2, 0, 0, 6).cyl(me, .015, .015, 1.42, x, .42, 0, PI / 2, 0, 0, 6); for (let i = 1; i < 10; i++) F.cyl(me, .007, .007, .53, x, .685, -.71 + i * .142, 0, 0, 0, 4); }
    for (const z of [-.71, .71]) { F.cyl(me, .015, .015, .74, 0, .95, z, 0, 0, PI / 2, 6).cyl(me, .015, .015, .74, 0, .42, z, 0, 0, PI / 2, 6); for (let i = 1; i < 5; i++) F.cyl(me, .007, .007, .53, -.37 + i * .148, .685, z, 0, 0, 0, 4); }
    F.box(ti, .7, .08, 1.36, 0, .46, 0).box(ti, .4, .06, .22, 0, .53, -.5).box(mt(T, '#a8a090', .95), .72, .02, .7, .02, .51, .3, 0, 0, .04).vers(g); },
  bougie(T, g) { const F = Fab(T); F.cyl(mt(T, '#e8dcc0', .6, 0), .032, .035, .2, 0, .1, 0, 0, 0, 0, 12).cyl(mt(T, '#d8c8a0', .7), .04, .03, .02, 0, .2, 0).cyl(mt(T, '#111', .8), .002, .002, .02, 0, .215, 0).vers(g); },
  autel(T, g) { const p = mt(T, '#b8b0a0', .85), n = mt(T, '#cfc6b2', .95), F = Fab(T);
    F.box(p, 2.0, .9, .9, 0, .45, 0).box(p, 2.15, .1, 1.0, 0, .95, 0).box(p, 2.2, .08, 1.05, 0, .04, 0).box(n, 2.2, .01, 1.04, 0, 1.005, 0).box(n, 1.4, .5, .01, 0, .75, -.51)
      .cyl(mt(T, '#a89040', .3, .8), .05, .07, .04, -.8, 1.03, .1).cyl(mt(T, '#a89040', .3, .8), .012, .012, .4, -.8, 1.25, .1).cyl(mt(T, '#a89040', .3, .8), .05, .07, .04, .8, 1.03, .1).cyl(mt(T, '#a89040', .3, .8), .012, .012, .4, .8, 1.25, .1).vers(g);
    const tx = texCanvas(T, 128, 128, (c2) => { c2.fillStyle = 'rgba(0,0,0,0)'; c2.clearRect(0, 0, 128, 128); c2.fillStyle = 'rgba(40,20,10,.85)'; c2.beginPath(); c2.ellipse(64, 80, 26, 30, 0, 0, PI * 2); c2.fill();
      for (const [x, a, l] of [[36, -.5, 30], [50, -.15, 40], [64, 0, 44], [78, .15, 40], [94, .6, 28]]) { c2.save(); c2.translate(x, 62); c2.rotate(a); c2.fillRect(-6, -l, 12, l); c2.beginPath(); c2.arc(0, -l, 6, 0, PI * 2); c2.fill(); c2.restore(); } });
    const em = new T.Mesh(new T.PlaneGeometry(.42, .42), new T.MeshStandardMaterial({ map: tx, transparent: true, roughness: 1, depthWrite: false })); em.rotation.x = -PI / 2; em.position.set(0, 1.008, -.2); g.add(em); },
  statuette(T, g, R, o) { const p = mt(T, '#d9d2c2', .85), F = Fab(T), h = o?.h || .46, buste = o?.prendre === 'buste_mozart';
    if (buste) F.cyl(p, .07, .08, .06, 0, .03, 0, 0, 0, 0, 12).box(p, .2, .12, .1, 0, .12, 0).cyl(p, .035, .04, .06, 0, .21, 0).sph(p, .07, 0, .29, 0, 1, 1.15, 1).sph(p, .05, -.06, .3, .02).sph(p, .05, .06, .3, .02);
    else F.cyl(p, .07, .075, .04, 0, .02, 0, 0, 0, 0, 12).add(p, new T.ConeGeometry(.075, .3, 12), 0, .19, 0).sph(p, .045, 0, .37, 0).cyl(p, .02, .02, .1, 0, .26, -.04, PI / 2)
      .add(mt(T, '#c8a84a', .4, .7), new T.TorusGeometry(.055, .006, 6, 18), 0, .4, .02);
    F.vers(g); g.scale.setScalar(h / .46); },
  sceau_main(T, g) { const c3 = mt(T, '#9a1410', .35, 0, '#2a0000'), F = Fab(T);
    F.box(c3, .1, .03, .11, 0, .02, 0); [[-.045, .05, -.25], [-.02, .065, -.08], [.005, .07, 0], [.03, .062, .08], [.05, .045, .3]].forEach(([x, l, a]) => F.cyl(c3, .009, .011, l, x, .025, -.055 - l / 2, PI / 2, a, 0, 6));
    F.cyl(c3, .011, .012, .05, .065, .025, .0, PI / 2, -.9, 0, 6).cyl(mt(T, '#6a5040', .9), .02, .02, .006, 0, .003, 0, 0, 0, 0, 12).vers(g); },
  journal_intime(T, g) { const F = Fab(T); F.box(mt(T, '#6a1a3a', .7), .18, .025, .24, 0, .013, 0).box(mt(T, '#e8e0cc', .9), .17, .02, .23, .005, .013, 0).box(mt(T, '#c8a458', .3, .8), .03, .028, .01, .09, .013, 0).vers(g); },
  affiche(T, g) { const tx = texCanvas(T, 256, 360, (c2, w, h) => { c2.fillStyle = '#e4dcc4'; c2.fillRect(0, 0, w, h); c2.fillStyle = '#2a2418'; c2.font = 'bold 20px Georgia'; c2.textAlign = 'center'; c2.fillText('RÈGLEMENT', w / 2, 34); c2.font = '13px Georgia'; c2.fillText('Aile C — Pavillon des enfants', w / 2, 56);
      c2.textAlign = 'left'; for (let i = 0; i < 16; i++) { c2.fillStyle = 'rgba(40,32,20,.7)'; c2.fillRect(22, 80 + i * 16, 150 + ((i * 37) % 60), 4); } c2.fillStyle = 'rgba(90,60,20,.25)'; c2.beginPath(); c2.arc(190, 300, 40, 0, PI * 2); c2.fill(); });
    const m = new T.Mesh(new T.PlaneGeometry(.42, .58), new T.MeshStandardMaterial({ map: tx, roughness: .95 })); m.position.set(0, .31, -.03); m.rotation.y = PI; g.add(m); },
  plaque_pression(T, g, R) { const m = R.modele('plaque', {}); g.add(m); g.userData.plaque = m; },
  banc_chapelle(T, g, R) { const m = R.modele('banc', {}); m.scale.set(1.22, 1.05, 1.4); g.add(m); },
  crucifix(T, g, R) { const m = R.modele('croix', {}); m.position.y = 1.55; m.scale.setScalar(.7); m.rotation.z = .08; g.add(m); },
  radio_ancienne(T, g, R) { g.add(R.modele('radio', {})); },
  magnetophone(T, g, R) { const m = R.modele('magneto', {}); m.scale.setScalar(.75); g.add(m); },
  bureau_admin(T, g, R) { g.add(R.modele('bureau', {})); },
  fauteuil_roulant(T, g, R) { g.add(R.modele('fauteuil', {})); },
  miroir(T, g) { const F = Fab(T); F.box(mt(T, '#3a3026', .6), .62, .88, .03, 0, 1.5, -.016).vers(g); const m = new T.Mesh(new T.PlaneGeometry(.54, .8), mt(T, '#3e4444', .45, .6)); m.position.set(0, 1.5, -.034); m.rotation.y = PI; g.add(m); },
  paravent(T, g) { const me = mt(T, '#8a8a84', .4, .7), toile = mt(T, '#c8bfa4', .95, 0, 0, { side: 2 }), F = Fab(T);
    [[-.6, .25], [0, 0], [.6, -.25]].forEach(([x, a]) => { F.box(toile, .58, 1.4, .01, x, .95, 0, 0, a, 0); F.cyl(me, .012, .012, 1.75, x - .29, .875, 0, 0, 0, 0, 6).cyl(me, .012, .012, 1.75, x + .29, .875, 0, 0, 0, 0, 6); }); F.vers(g); },
  dessins_enfants(T, g) { const tx = texCanvas(T, 400, 280, (c2, w, h) => { c2.fillStyle = '#9a7a50'; c2.fillRect(0, 0, w, h); const r = hasardDe('liege');
      for (let i = 0; i < 6; i++) { const x = 15 + (i % 3) * 128, y = 15 + Math.floor(i / 3) * 132; c2.save(); c2.translate(x + 55, y + 55); c2.rotate((r() - .5) * .2); c2.fillStyle = '#ece6d2'; c2.fillRect(-55, -55, 110, 110);
        c2.lineWidth = 3; c2.strokeStyle = ['#c33', '#36c', '#2a5', '#d80', '#111', '#a3a'][i]; c2.beginPath(); c2.arc(0, -15, 12, 0, PI * 2); c2.moveTo(0, -3); c2.lineTo(0, 25); c2.moveTo(-15, 8); c2.lineTo(15, 8); c2.moveTo(0, 25); c2.lineTo(-10, 45); c2.moveTo(0, 25); c2.lineTo(10, 45); c2.stroke();
        if (i === 4) { c2.fillStyle = '#111'; c2.fillRect(-30, -50, 60, 100); c2.fillStyle = '#eee'; c2.fillRect(-12, -38, 24, 10); } c2.fillStyle = '#c00'; c2.beginPath(); c2.arc(0, -50, 3, 0, PI * 2); c2.fill(); c2.restore(); } });
    const F = Fab(T); F.box(mt(T, '#5a3a20', .7), 1.02, .72, .03, 0, 1.4, -.015).vers(g); const m = new T.Mesh(new T.PlaneGeometry(.96, .66), new T.MeshStandardMaterial({ map: tx, roughness: .95 })); m.position.set(0, 1.4, -.032); m.rotation.y = PI; g.add(m); },
  pupitre(T, g) { const me = mt(T, '#2a2a2a', .5, .7), F = Fab(T); F.cyl(me, .012, .012, 1.0, 0, .5, 0, 0, 0, 0, 6).cyl(me, .18, .18, .01, 0, .01, 0, 0, 0, 0, 12).box(me, .45, .3, .01, 0, 1.08, -.02, -.5).vers(g); },
  mannequin_soutane(T, g) { const n = mt(T, '#111012', .9), b = mt(T, '#6a5a48', .7), F = Fab(T);
    F.cyl(b, .015, .015, .5, 0, .25, 0, 0, 0, 0, 6).cyl(b, .2, .2, .02, 0, .01, 0, 0, 0, 0, 12).add(n, new T.CylinderGeometry(.16, .32, 1.05, 14), 0, .97, 0).add(n, new T.CylinderGeometry(.13, .16, .3, 14), 0, 1.6, 0)
      .box(n, .1, .5, .1, -.2, 1.35, 0, 0, 0, .15).box(n, .1, .5, .1, .2, 1.35, 0, 0, 0, -.15).box(mt(T, '#e8e8e0', .7), .08, .04, .02, 0, 1.73, -.12).cyl(b, .02, .02, .15, 0, 1.82, 0).vers(g); },
};

/* ---------- Construction côté client ---------- */
function preparerC(R) { const T = R.THREE, sc = R.scene, M = R.M, zi = M.zones.find(z => z.id === ZID); if (!zi) return; const D = zi.donnees || {};
  const G = (x, z) => R.g(ZID, x, z);
  Object.assign(ZR, { R, D, fl: [], steam: [], vapeurs: null, berceaux: [], cierges: [], vitraux: [], nCh: null, nBe: null, nbPiano: null, mbJoue: 0, balleT: -99, eteintT: -99, finalT: -99, chevalT: -99, berceauxT: -99, tic: 0, statT: 0, errR: 0 });
  // 1. remplacer les modèles de repli (boîtes) par nos modèles procéduraux, sauf si un GLB est arrivé
  const habiller = (id, nom, o) => { const g = R.obj(id); if (!g || g.userData.glb || !FALLBACK[nom]) return g; try { g.clear(); FALLBACK[nom](T, g, R, o); } catch (err) { console.warn('aileC repli ' + nom, err); } return g; };
  for (const d of M.deco) if (d.zone === ZID && FALLBACK[d.modele]) habiller(d.id, d.modele, d);
  for (const it of M.inter) if (it.zone === ZID && it.modele && FALLBACK[it.modele]) habiller(it.id, it.modele, it);
  for (const c of M.cach) if (c.zone === ZID && /^c_conf/.test(c.id)) { const g = R.obj(c.id + '_m'); if (g && !g.userData.glb) { g.clear(); confessionnal(T, g); } }
  ZR.horloge = R.obj('c_horloge_m'); ZR.piano = R.obj('c_piano_m'); ZR.boite = R.obj('c_boite'); ZR.coffre = R.obj('c_coffre_m'); ZR.cheval = R.obj('c_jouet_1');
  ZR.dalles = [R.obj('c_dalle1_m'), R.obj('c_dalle2_m')];
  BERCEAUX.forEach((_, i) => { const g = R.obj('c_berceau' + i); if (g) ZR.berceaux.push(g); });
  // 2. les cierges : pied de fer, plaque à symbole, flamme et halo (toujours les nôtres)
  const halo = texCanvas(T, 64, 64, (c2, w) => { const gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(255,220,160,1)'); gr.addColorStop(.25, 'rgba(255,170,80,.55)'); gr.addColorStop(1, 'rgba(255,120,40,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, w, w); });
  const fer = mt(T, '#1c1a18', .55, .7);
  CIERGES_Z.forEach((z, k) => { const [gx, gz] = G(CIERGES_X, z), F = Fab(T), base = 1.12 - .18;
    F.cyl(fer, .012, .016, base, 0, base / 2, 0, 0, 0, 0, 6).cyl(fer, .09, .09, .012, 0, base, 0, 0, 0, 0, 14).cyl(fer, .14, .14, .02, 0, .01, 0, 0, 0, 0, 14);
    const pied = F.vers(new T.Group()); pied.position.set(gx, 0, gz); sc.add(pied);
    const s = SYMB[D.place?.[k] ?? k], tx = texCanvas(T, 96, 96, (c2, w) => { c2.fillStyle = '#2a1e14'; c2.fillRect(0, 0, w, w); c2.strokeStyle = '#a88a40'; c2.lineWidth = 4; c2.strokeRect(4, 4, w - 8, w - 8);
      c2.fillStyle = '#d8b860'; c2.font = 'bold 60px "Segoe UI Symbol","Noto Sans Symbols",serif'; c2.textAlign = 'center'; c2.textBaseline = 'middle'; c2.fillText(s.g, w / 2, w / 2 + 3); });
    plan(T, sc, tx, .13, .13, gx - .035, .62, gz, -PI / 2, { rough: .6 });
    const fl = new T.Mesh(new T.SphereGeometry(.014, 8, 6), new T.MeshBasicMaterial({ color: '#ffd08a', fog: false })); fl.scale.set(1, 2.4, 1); fl.position.set(gx, base + .245, gz); fl.visible = false; sc.add(fl);
    const sp = new T.Sprite(new T.SpriteMaterial({ map: halo, color: '#ffb060', transparent: true, depthWrite: false, blending: T.AdditiveBlending, opacity: .9 })); sp.scale.setScalar(.3); sp.position.copy(fl.position); sp.visible = false; sc.add(sp);
    ZR.cierges.push({ fl, sp, k, ph: k * 1.7 }); });
  // 3. la Main de cire posée sur l'autel (apparaît une fois le sceau brisé)
  { const g = new T.Group(); FALLBACK.sceau_main(T, g); const [gx, gz] = G(25.3, 0); g.position.set(gx, 1.008, gz); g.rotation.y = -PI / 2; g.scale.setScalar(1.6); g.visible = false; sc.add(g); ZR.mainAutel = g; }
  // 4. les vitraux de la chapelle (et les rayons de lune)
  const vitrail = (graine, rond) => texCanvas(T, 128, rond ? 128 : 320, (c2, w, h) => { const r = hasardDe(graine); c2.fillStyle = '#050608'; c2.fillRect(0, 0, w, h);
    const cols = ['#1d3a8a', '#8a1a1a', '#c89a2a', '#2a6a3a', '#5a2a7a', '#2a5a8a'];
    // vitrail en losanges sertis de plomb (plus de mosaïque de carrés), lumière plus forte au centre
    const L = 26; for (let y = -L; y < h + L; y += L / 2) for (let x = ((y / (L / 2)) & 1 ? L / 2 : 0) - L; x < w + L; x += L) { c2.fillStyle = cols[Math.floor(r() * cols.length)]; c2.globalAlpha = .45 + r() * .5; c2.beginPath(); c2.moveTo(x, y - L / 2); c2.lineTo(x + L / 2, y); c2.lineTo(x, y + L / 2); c2.lineTo(x - L / 2, y); c2.closePath(); c2.fill(); }
    c2.globalAlpha = 1; c2.strokeStyle = '#0a0806'; c2.lineWidth = 2.5; for (let d = -h; d < w + h; d += L) { c2.beginPath(); c2.moveTo(d, 0); c2.lineTo(d + h, h); c2.stroke(); c2.beginPath(); c2.moveTo(d, h); c2.lineTo(d + h, 0); c2.stroke(); }
    { const gl = c2.createRadialGradient(w / 2, h * .4, 4, w / 2, h * .45, Math.max(w, h) * .7); gl.addColorStop(0, 'rgba(255,240,210,.25)'); gl.addColorStop(1, 'rgba(0,0,0,.55)'); c2.fillStyle = gl; c2.fillRect(0, 0, w, h); }
    if (!rond) { c2.strokeStyle = '#0a0806'; c2.lineWidth = 7; c2.strokeRect(3, 3, w - 6, h - 6); c2.beginPath(); c2.moveTo(0, h * .12); c2.quadraticCurveTo(w / 2, -h * .06, w, h * .12); c2.stroke(); }
    c2.globalAlpha = 1; c2.strokeStyle = '#000'; c2.lineWidth = 5; if (rond) { c2.beginPath(); for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; c2.moveTo(64, 64); c2.lineTo(64 + Math.cos(a) * 64, 64 + Math.sin(a) * 64); } c2.stroke(); c2.beginPath(); c2.arc(64, 64, 26, 0, PI * 2); c2.stroke(); }
    else { c2.fillStyle = '#e8d8b0'; c2.globalAlpha = .7; c2.beginPath(); c2.ellipse(w / 2, h * .32, 16, 20, 0, 0, PI * 2); c2.fill(); c2.fillRect(w / 2 - 22, h * .4, 44, h * .42); c2.globalAlpha = 1; c2.fillStyle = '#000'; c2.fillRect(w / 2 - 12, h * .3, 24, 5); } });
  for (const [x, y, z, ry, w, h, rond, gr] of [[27.83, 4.4, -4, -PI / 2, 1.1, 2.9, 0, 'v1'], [27.83, 4.4, 4, -PI / 2, 1.1, 2.9, 0, 'v2'], [27.83, 5.9, 0, -PI / 2, 2, 2, 1, 'v3'],
    [14, 4.4, 8.83, PI, 1, 2.6, 0, 'v4'], [20, 4.4, 8.83, PI, 1, 2.6, 0, 'v5'], [14, 4.4, -8.83, 0, 1, 2.6, 0, 'v6'], [20, 4.4, -8.83, 0, 1, 2.6, 0, 'v7']]) {
    const [gx, gz] = G(x, z), m = plan(T, sc, vitrail(gr, rond), w, h, gx, y, gz, ry, { basic: true, fog: false }); if (rond) { m.geometry.dispose(); m.geometry = new T.CircleGeometry(w / 2, 32); } m.material.color.setScalar(.55); ZR.vitraux.push(m); }
  const rayon = texCanvas(T, 32, 128, (c2, w, h) => { const gr = c2.createLinearGradient(0, 0, 0, h); gr.addColorStop(0, 'rgba(150,170,255,.3)'); gr.addColorStop(1, 'rgba(150,170,255,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, w, h); c2.globalCompositeOperation = 'destination-in'; const gx2 = c2.createLinearGradient(0, 0, w, 0); gx2.addColorStop(0, 'rgba(0,0,0,0)'); gx2.addColorStop(.5, 'rgba(0,0,0,1)'); gx2.addColorStop(1, 'rgba(0,0,0,0)'); c2.fillStyle = gx2; c2.fillRect(0, 0, w, h); });
  for (const z of [-4, 4]) { const [gx, gz] = G(25.6, z * .9), m = plan(T, sc, rayon, 1.1, 5.2, gx, 3.0, gz, -PI / 2, { basic: true, transparent: true, add: true, side: T.DoubleSide, opacity: .55 }); m.rotation.z = -.55; m.material.depthWrite = false; ZR.vitraux.push(m); m.userData.rayon = 1; }
  // 5. le troisième miroir : le code tracé du doigt dans la buée (lu à l'envers), et la buée elle-même
  { const code = D.code || '0000', r0 = hasardDe('buee');
    const bueeTex = (avecCode) => texCanvas(T, 256, 384, (c2, w, h) => { const r = hasardDe('buee' + (avecCode ? 1 : 0)); c2.fillStyle = 'rgba(214,222,228,.82)'; c2.fillRect(0, 0, w, h);
      for (let i = 0; i < 380; i++) { c2.fillStyle = 'rgba(240,244,248,' + (.05 + r() * .12) + ')'; c2.beginPath(); c2.arc(r() * w, r() * h, 4 + r() * 14, 0, PI * 2); c2.fill(); }
      if (!avecCode) return; c2.globalCompositeOperation = 'destination-out'; c2.save(); c2.translate(w, 0); c2.scale(-1, 1); c2.fillStyle = '#000'; c2.font = 'bold 74px ' + ENFANT; c2.textAlign = 'center'; c2.textBaseline = 'middle';
      c2.fillText(code.split('').join(' '), w / 2, h * .42); c2.restore(); c2.fillStyle = 'rgba(0,0,0,.85)'; for (let i = 0; i < 8; i++) c2.fillRect(36 + i * 26, h * .42 + 34 + (i * 13) % 18, 4, 28 + (i * 17) % 60);
      for (const [x, y] of [[48, 300], [196, 318]]) { c2.beginPath(); c2.ellipse(x, y + 12, 14, 17, 0, 0, PI * 2); c2.fill(); for (let f = 0; f < 5; f++) c2.fillRect(x - 15 + f * 7, y - 20 + (f === 0 || f === 4 ? 12 : 0), 5, 20); } });
    const plaine = bueeTex(false);
    ZR.buees = [-4.2, -2.4, -.6, 1.2].map(x => { const [bx, bz] = G(x, MIROIR.z + .04); const m = plan(T, sc, plaine, .54, .8, bx, 1.5, bz, 0, { transparent: true, opacity: 0, rough: .6 }); m.userData.code = x === MIROIR.x; return m; });
    { const [gx, gz] = G(MIROIR.x, MIROIR.z + .045); ZR.code = plan(T, sc, bueeTex(true), .54, .8, gx, 1.5, gz, 0, { transparent: true, opacity: 0, rough: .6 }); }
    const blob = texCanvas(T, 64, 64, (c2, w) => { const gr = c2.createRadialGradient(32, 32, 0, 32, 32, 32); gr.addColorStop(0, 'rgba(230,236,242,.8)'); gr.addColorStop(1, 'rgba(230,236,242,0)'); c2.fillStyle = gr; c2.fillRect(0, 0, w, w); });
    const vm = new T.SpriteMaterial({ map: blob, transparent: true, depthWrite: false, opacity: 0, color: '#dfe6ee' }); ZR.vapeurs = vm;
    for (let i = 0; i < 26; i++) { const s = new T.Sprite(vm), [sx, sz] = G(-5 + r0() * 8.6, -11.4 + r0() * 9); s.position.set(sx, .5 + r0() * 2.2, sz); s.scale.setScalar(1.2 + r0() * 1.4); s.userData.v = .1 + r0() * .25; sc.add(s); ZR.steam.push(s); } }
  // 6. les deux dessins-indices (heure et âge), dessinés pour de vrai
  { const hA = D.heure || 3, txA = texCanvas(T, 320, 240, (c2, w, h) => { c2.fillStyle = '#ece6d2'; c2.fillRect(0, 0, w, h); c2.lineWidth = 3; c2.lineCap = 'round';
      for (let i = 0; i < 4; i++) { c2.strokeStyle = '#6a4a2a'; c2.strokeRect(14 + i * 52, 170, 44, 22); c2.fillStyle = ['#c33', '#36c', '#d80', '#3a3'][i]; c2.beginPath(); c2.arc(26 + i * 52, 166, 7, 0, PI * 2); c2.fill(); }
      c2.fillStyle = '#f4f4f0'; c2.strokeStyle = '#222'; c2.fillRect(230, 70, 44, 120); c2.strokeRect(230, 70, 44, 120); c2.beginPath(); c2.arc(252, 52, 18, 0, PI * 2); c2.fillStyle = '#f4f4f0'; c2.fill(); c2.stroke();
      c2.strokeStyle = '#300'; c2.lineWidth = 2; for (let i = 0; i < 5; i++) { c2.beginPath(); c2.moveTo(242 + i * 5, 58); c2.lineTo(244 + i * 5, 64); c2.stroke(); }
      c2.lineWidth = 3; c2.strokeStyle = '#222'; c2.beginPath(); c2.arc(120, 70, 46, 0, PI * 2); c2.stroke(); c2.fillStyle = '#222'; c2.font = 'bold 16px ' + ENFANT; c2.textAlign = 'center'; c2.textBaseline = 'middle';
      for (const n of [12, 3, 6, 9]) { const a = n / 12 * PI * 2; c2.fillText(String(n), 120 + Math.sin(a) * 36, 70 - Math.cos(a) * 36); }
      const a = (hA % 12) / 12 * PI * 2; c2.strokeStyle = '#1a3a9a'; c2.lineWidth = 6; c2.beginPath(); c2.moveTo(120, 70); c2.lineTo(120 + Math.sin(a) * 24, 70 - Math.cos(a) * 24); c2.stroke();
      c2.fillStyle = '#7a1010'; c2.font = '15px ' + ENFANT; c2.textAlign = 'left'; c2.fillText('IL VIENT À CETTE HEURE-LÀ', 10, 228); });
    const [ax, az] = G(-18.83, 21.6); plan(T, sc, txA, .62, .46, ax, 1.45, az, PI / 2);
    const txB = texCanvas(T, 320, 240, (c2, w, h) => { c2.fillStyle = '#ece6d2'; c2.fillRect(0, 0, w, h); c2.lineCap = 'round'; c2.strokeStyle = '#222'; c2.lineWidth = 4; c2.beginPath(); c2.ellipse(110, 105, 70, 76, .15, 0, PI * 2); c2.stroke();
      c2.strokeStyle = '#bbb'; c2.lineWidth = 9; c2.beginPath(); c2.moveTo(110, 105); c2.lineTo(80, 70); c2.stroke(); c2.strokeStyle = '#c01010'; c2.lineWidth = 5; for (let i = 0; i < 3; i++) { c2.beginPath(); c2.moveTo(110 + i, 105); c2.lineTo(150 + i, 40 + i * 2); c2.stroke(); }
      c2.fillStyle = '#a3a'; c2.beginPath(); c2.moveTo(250, 120); c2.lineTo(230, 180); c2.lineTo(270, 180); c2.fill(); c2.strokeStyle = '#222'; c2.lineWidth = 3; c2.beginPath(); c2.arc(250, 105, 14, 0, PI * 2); c2.stroke(); c2.beginPath(); c2.moveTo(242, 180); c2.lineTo(238, 205); c2.moveTo(258, 180); c2.lineTo(262, 205); c2.stroke();
      c2.strokeStyle = '#c01010'; c2.beginPath(); c2.moveTo(205, 70); c2.lineTo(240, 92); c2.stroke(); c2.fillStyle = '#c01010'; c2.font = 'bold 18px ' + ENFANT; c2.fillText('MOI', 196, 64);
      c2.fillStyle = '#1a1a1a'; c2.font = '15px ' + ENFANT; c2.fillText('LA GRANDE AIGUILLE,', 12, 206); c2.fillText('ELLE EST SUR MON ÂGE.', 12, 226); c2.fillStyle = '#a3a'; c2.fillText('Lucie', 258, 232); });
    const [bx, bz] = G(-6.18, -3.4); plan(T, sc, txB, .62, .46, bx, 1.45, bz, -PI / 2); }
  // 7. le mobile au-dessus du berceau, le ballon du couloir, le rideau de douche
  { const g = new T.Group(), [mx, mz] = G(-12, 24.1), F = Fab(T), f = mt(T, '#888', .4, .6); g.position.set(mx, 1.75, mz);
    F.cyl(f, .004, .004, .5, 0, 0, 0, 0, 0, PI / 2).cyl(f, .004, .004, .5, 0, 0, 0, PI / 2).cyl(f, .003, .003, .9, 0, .45, 0);
    [[.25, 0, '#e8c040'], [-.25, 0, '#6080e0'], [0, .25, '#e06080'], [0, -.25, '#60c080']].forEach(([x, z, c3]) => { F.cyl(f, .002, .002, .25, x, -.12, z); F.sph(mt(T, c3, .6), .04, x, -.27, z); }); F.vers(g, false); sc.add(g); ZR.mobile = g; }
  { const b = new T.Mesh(new T.SphereGeometry(.11, 16, 12), mt(T, '#b02020', .45)); b.castShadow = true; b.visible = false; sc.add(b); ZR.balle = b; ZR.gBalle = G(-1.6, 1.2); }
  { const [cx, cz] = G(-5.35, -10.0), m = new T.Mesh(new T.PlaneGeometry(1.0, 2.0, 10, 1), mt(T, '#b8b8a8', .95, 0, 0, { side: 2, transparent: true, opacity: .93 }));
    const p = m.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 9) * .06); m.geometry.computeVertexNormals(); m.position.set(cx, 1.15, cz); sc.add(m); }
}
function confessionnal(T, g) { const b = mt(T, '#3a2414', .65), v = mt(T, '#4a1a3a', .95, 0, 0, { side: 2 }), F = Fab(T);
  F.box(b, .9, 2.2, .06, 0, 1.1, .3).box(b, .06, 2.2, .66, -.42, 1.1, 0).box(b, .06, 2.2, .66, .42, 1.1, 0).box(b, .96, .1, .7, 0, 2.25, 0).box(b, .9, .08, .66, 0, .04, 0).add(b, new T.ConeGeometry(.12, .25, 4), 0, 2.42, 0, 0, PI / 4)
    .box(mt(T, '#1a1410', .8), .25, .25, .02, .3, 1.5, -.33).vers(g);
  const r = new T.Mesh(new T.PlaneGeometry(.78, 1.8, 8, 1), v); const p = r.geometry.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 14) * .025); r.geometry.computeVertexNormals(); r.position.set(0, 1.05, -.32); g.add(r); }

/* ---------- Animations côté client ---------- */
function renduC(R, dt) { const T = R.THREE, t = maintenant(), D = ZR.D || {}; if (!ZR.R) return; const cam = R.camera, cx = cam?.position.x ?? 0, cz = cam?.position.z ?? 0, G = (x, z) => R.g(ZID, x, z);
  const lerp = (a, b, k) => a + (b - a) * Math.min(1, k);
  // l'horloge : aiguilles, balancier, tic-tac quand on est près
  const h = ZR.horloge; if (h && !h.userData.glb && h.userData.aigH) { const e = R.etat('c_horloge') || {}, hh = e.h ?? 12, mm = e.m ?? 0;
    h.userData.aigH.rotation.z = lerp(h.userData.aigH.rotation.z, ((hh % 12) + mm / 60) / 12 * PI * 2, dt * 6); h.userData.aigM.rotation.z = lerp(h.userData.aigM.rotation.z, mm / 60 * PI * 2, dt * 6);
    h.userData.bal.rotation.z = Math.sin(t * PI) * (R.resolue('c_horloge') ? .18 : .07); }
  { const [hx, hz] = G(HORL.x, HORL.z); if (Math.hypot(cx - hx, cz - hz) < 8 && t > ZR.tic) { ZR.tic = Math.floor(t) + 1; PAV.son('c_tic', hx, hz, .45); } }
  // le piano : touches enfoncées, couvercle qui s'ouvre
  const p = ZR.piano, ep = R.etat('c_piano') || {};
  if (ZR.nbPiano === null) ZR.nbPiano = ep.nb || 0; if ((ep.nb || 0) !== ZR.nbPiano) { ZR.nbPiano = ep.nb || 0; ZR.pianoK = ep.dern; ZR.pianoT = t; }
  if (p && !p.userData.glb && p.userData.touches) { p.userData.touches.forEach((m, k) => { m.position.y = .748 - (k === ZR.pianoK && t - ZR.pianoT < .25 ? .012 : 0); m.rotation.x = k === ZR.pianoK && t - ZR.pianoT < .25 ? .06 : 0; });
    p.userData.couvercle.rotation.x = lerp(p.userData.couvercle.rotation.x, R.resolue('c_piano') ? -1.0 : 0, dt * 2); }
  // la boîte à musique : couvercle et danseuse
  const b = ZR.boite; if (b && !b.userData.glb && b.userData.couvercle) { const ouv = R.resolue('c_boite'); b.userData.couvercle.rotation.x = lerp(b.userData.couvercle.rotation.x, ouv ? -1.5 : 0, dt * 3);
    const dan = b.userData.danseuse; dan.scale.setScalar(lerp(dan.scale.x, ouv ? 1 : .01, dt * 3)); if (t < ZR.mbJoue) dan.rotation.y += dt * 2.5; }
  // le coffre à jouets
  const cf = ZR.coffre; if (cf && !cf.userData.glb && cf.userData.couvercle) cf.userData.couvercle.rotation.x = lerp(cf.userData.couvercle.rotation.x, R.resolue('c_jouets') ? -1.25 : 0, dt * 2);
  // le cheval à bascule (il se balance tout seul)
  const nC = R.flag('#c_cheval') || 0; if (ZR.nCh === null) ZR.nCh = nC; if (nC !== ZR.nCh) { ZR.nCh = nC; ZR.chevalT = t; }
  if (ZR.cheval) { const k = t - ZR.chevalT, fin = t - ZR.finalT < 60; const amp = (k < 14 ? .3 * Math.exp(-k / 5) : 0) + (fin ? .12 : 0); const a = Math.sin(t * 3.2) * amp; ZR.cheval.rotation.z = a;
    if (amp > .05 && Math.sign(Math.sin(t * 3.2)) !== ZR.sgnC) { ZR.sgnC = Math.sign(Math.sin(t * 3.2)); const [x, z] = G(-15.5, -13.2); PAV.son('c_bascule', x, z, amp * 2.6); } }
  // les berceaux qui se balancent ensemble, le mobile
  const nB = R.flag('#c_berceaux') || 0; if (ZR.nBe === null) ZR.nBe = nB; if (nB !== ZR.nBe) { ZR.nBe = nB; ZR.berceauxT = t; }
  { const k = t - ZR.berceauxT, amp = k < 16 ? .09 * Math.min(1, k) * Math.exp(-k / 9) : 0; ZR.berceaux.forEach(g => { g.rotation.z = Math.sin(t * 2.1) * amp; }); if (ZR.mobile) ZR.mobile.rotation.y += dt * (amp > .01 ? 1.4 : .15); }
  // les cierges : flammes, halo, extinction brutale, rouge à la finale
  { const eb = R.etat('c_bougies') || {}, lit = new Set(R.resolue('c_bougies') ? (D.cierges || []) : (eb.l || [])), fin = R.flag('c_final'), souffle = t - ZR.eteintT < .6;
    for (const c of ZR.cierges) { const on = !!((lit.has(c.k) || fin) && !souffle); c.fl.visible = c.sp.visible = on; if (!on) continue; const f = 1 + Math.sin(t * 13 + c.ph) * .12 + Math.sin(t * 31 + c.ph * 2) * .07;
      c.fl.scale.set(1, (fin ? 3.4 : 2.4) * f, 1); c.fl.material.color.set(fin ? '#ff3a20' : '#ffd08a'); c.sp.material.color.set(fin ? '#ff2a10' : '#ffb060'); c.sp.scale.setScalar((fin ? .42 : .3) * f); } }
  if (ZR.mainAutel) ZR.mainAutel.visible = !!R.resolue('c_sceau');
  // les vitraux (respirent ; rouge sang à la finale)
  { const fin = R.flag('c_final'); for (const v of ZR.vitraux) { if (v.userData.rayon) { v.material.opacity = fin ? .15 : .45 + Math.sin(t * .4) * .1; continue; }
    const k = .5 + Math.sin(t * .3 + v.id) * .06; if (fin) v.material.color.setRGB(.9 + Math.sin(t * 4) * .1, .12, .1); else v.material.color.setScalar(k); } }
  // la buée et le code du miroir
  { const eau = R.flag('c_eau'), buee = R.flag('c_buee'), cible = eau ? 1 : buee ? .35 : 0;
    if (ZR.vapeurs) { ZR.vapeurs.opacity = lerp(ZR.vapeurs.opacity, cible * .22, dt * .5); if (ZR.vapeurs.opacity > .005) for (const s of ZR.steam) { s.position.y += s.userData.v * dt; if (s.position.y > 2.9) s.position.y = .4; } }
    for (const m of ZR.buees || []) m.material.opacity = lerp(m.material.opacity, m.userData.code && buee ? 0 : cible * .8, dt * .35);
    if (ZR.code) ZR.code.material.opacity = lerp(ZR.code.material.opacity, buee ? (eau ? .95 : .8) : 0, dt * .6); }
  // les dalles de la sacristie s'enfoncent sous un poids
  { const e = R.etat('c_plaques') || {}; ZR.dalles.forEach((g, i) => { if (!g) return; const on = i ? e.b : e.a; const tgt = on ? -.022 : 0; for (const ch of g.children) ch.position.y = lerp(ch.position.y, tgt, dt * 6); }); }
  // le ballon qui roule dans le couloir
  if (ZR.balle) { const k = t - ZR.balleT; if (k >= 0 && k < 6) { const u = Math.min(1, k / 2.2), [x0, z0] = G(-1.1, -1.6), [x1, z1] = G(-1.6, 1.15), e2 = 1 - (1 - u) ** 2;
    ZR.balle.visible = true; ZR.balle.position.set(x0 + (x1 - x0) * e2, .11 + Math.abs(Math.sin(u * PI * 3)) * .25 * (1 - u), z0 + (z1 - z0) * e2); ZR.balle.rotation.x += dt * 9 * (1 - u); } else ZR.balle.visible = false; }
  // les statuettes posées par terre (le moteur n'a pas de modèle « statuette » de repli) : on les habille
  if (t > ZR.statT) { ZR.statT = t + .5; for (const g of R.scene.children) { const n = g.userData?.nom; if ((n === 'statuette' || n === 'sceau_main') && !g.userData.glb && !g.userData.cFait && !g.userData.it) { g.userData.cFait = 1; g.clear(); FALLBACK[n](T, g, R, { h: .46 }); } } }
}
}
