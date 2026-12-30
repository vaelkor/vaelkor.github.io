/* ================================================================================================
   PAVILLON 13 — AILE A : ADMINISTRATION / ARCHIVES (zone 'aileA', origine (-50, 0), jonction en x=30 local).
   Antichambre, secrétariat, salle du conseil, bureau du directeur, couloir des bureaux, toilettes,
   salle des dossiers, archives (labyrinthe d'étagères + patient figé), passage secret, salle de visionnage,
   chambre d'isolement n° 13.
   Énigmes (toutes aléatoires) : le ruban de la machine à écrire · le répondeur · le classement des dossiers ·
   le coffre du directeur · le projecteur et le volet (phases de lune) · la vitre (COOP) · le sceau de la Lune (sceau A).
   Les modèles de repli (machine_ecrire, coffre_mural…) viennent de window.PAV13 (fichier jeux_pavillon_accueil.js).
   ================================================================================================ */
{ const PI = Math.PI;

PAV.objetDef('cle_archives', { n: 'Clé des Archives', ico: '🗝️', d: 'Une clé plate en fer. Étiquette : « ARCHIVES — AILE A ».' });
PAV.objetDef('carrousel', { n: 'Carrousel de diapositives', ico: '🎞️', d: 'Un carrousel circulaire de 12 diapositives. Étiquette : « Protocole LUNE — séances ». Pour un projecteur.' });
PAV.objetDef('cassette_vasseur2', { n: 'Cassette « V-7 »', ico: '📼', d: 'Étiquette : « Journal — bande 7 ». À écouter sur le magnétophone de la réception (hall).' });
PAV.objetDef('sceau_lune', { n: 'Éclat du sceau de la Lune', ico: '🌙', d: 'Un éclat de cire rouge frappé d’un croissant. Il est tiède, comme une chose vivante.' });

const MOIS = ['janvier', 'février', 'mars', 'avril', 'mai', 'juin', 'juillet', 'août', 'septembre', 'octobre', 'novembre', 'décembre'];
const REV = s => Array.from(s).reverse().join('');

PAV.zone({
  id: 'aileA', nom: 'Aile A — Administration et Archives',
  ambiance: { brouillard: .065, coul: '#06070a', lum: .032, son: 'hopital' },

  construire(c) {
    const r = c.rng, D = c.donnees, ent = n => Math.floor(r() * n), pad = n => String(n).padStart(2, '0'), P13 = window.PAV13;
    const PH = P13 ? P13.PHASES : ['🌑', '🌒', '🌓', '🌔', '🌕', '🌖', '🌗', '🌘'], NPH = P13 ? P13.NOMS_PHASES : PH;

    /* ===================== données aléatoires de la partie ===================== */
    D.mot = r.choix(['MORPHEE', 'SELENE', 'NOCTURNE', 'LETHARGIE', 'SOMNAMBULE', 'PENOMBRE', 'LUNAISON', 'CREPUSCULE', 'HYPNOS', 'INSOMNIE']);
    D.anniv = { j: 1 + ent(28), m: ent(12) }; D.codeRep = pad(D.anniv.j) + pad(D.anniv.m + 1);
    const NOMS = ['Lucien Morel', 'Odile Ferrant', 'Marthe Vidal', 'Henri Castagne', 'Simone Ribière', 'Gaston Lebrun', 'Yvette Charrier', 'Armand Delorme', 'Louise Bérard', 'Émile Tessier', 'Paulette Ginoux', 'Raymond Aubry', 'Berthe Lafargue', 'Fernand Rouquette'];
    const DIAG = ['insomnie chronique', 'mélancolie profonde', 'somnambulisme', 'terreurs nocturnes', 'catatonie', 'hallucinations visuelles', 'mutisme', 'délire de persécution', 'fugues répétées', 'agitation nocturne'];
    const OBS = ['Fixe la lune pendant des heures, sans ciller.', 'Prétend entendre quelqu’un respirer dans les murs.', 'Ne cligne plus des yeux depuis le 3 mars.', 'Dessine sans cesse une grille et trois cercles rouges.', 'Se réveille debout, le front contre le mur.', 'A cessé de parler le 12 mars. Sourit quand on éteint.', 'Supplie qu’on ne le regarde pas dormir.', 'Compte jusqu’à treize, puis recommence.', 'Bouge quand l’infirmière tourne le dos. Confirmé.', 'Demande chaque soir « quand est-ce qu’on descend ».'];
    const noms = r.melange(NOMS).slice(0, 9), chambres = r.melange(Array.from({ length: 250 }, (_, i) => 101 + i)).slice(0, 9), jours = r.melange(Array.from({ length: 28 }, (_, i) => i + 1)).slice(0, 9);
    const diags = r.melange(DIAG), obs = r.melange(OBS), rouges = r.melange([0, 1, 2, 3, 4, 5, 6, 7, 8]).slice(0, 5);
    D.dossiers = noms.map((n, i) => ({ nom: n, ch: chambres[i], j: jours[i], m: ent(12), a: 1979 + ent(8), diag: diags[i % diags.length], obs: obs[i % obs.length], rouge: rouges.includes(i) }));
    const plats = D.dossiers.map((d, i) => i).filter(i => !D.dossiers[i].rouge); D.favoris = r.melange(plats).slice(0, 3);
    D.coffre = D.favoris.map(i => pad(D.dossiers[i].j)).join('');
    D.ordre = rouges.slice().sort((a, b) => D.dossiers[a].ch - D.dossiers[b].ch);
    D.lune = r.melange([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, 4);
    const TYPES = ['lune', 'vous', 'blanche', 'texte1', 'texte2', 'c0', 'c1', 'c2', 'c3', 'c4', 'c5', 'c6'];
    let ord; do { ord = r.melange(TYPES); } while (ord.indexOf('lune') < 2 || ord[0] === 'blanche'); D.diapos = ord;
    const txtDossier = (d) => `Chambre **${d.ch}** · admis(e) le **${d.j}${d.j === 1 ? 'er' : ''} ${MOIS[d.m]} ${d.a}**\nDiagnostic : ${d.diag}.\nObservation : ${d.obs}\n${d.rouge ? '**Tampon rouge : « TRANSFÉRÉ — PAVILLON 13 »**' : 'Aucun tampon.'}`;
    D.dossiers.forEach((d, i) => PAV.objetDef('dossier_p' + i, { n: 'Dossier — ' + d.nom + (d.rouge ? ' (tampon rouge)' : ''), ico: d.rouge ? '📕' : '📁',
      d: `Chambre ${d.ch} · admis(e) le ${d.j} ${MOIS[d.m]} ${d.a} · ${d.diag}.${d.rouge ? ' Tampon rouge : TRANSFÉRÉ — PAVILLON 13.' : ' Pas de tampon.'}`,
      utiliser: (E, j) => E.message(j, `${d.nom} — chambre ${d.ch}, admis(e) le ${d.j} ${MOIS[d.m]} ${d.a}. ${d.obs}${d.rouge ? ' [TAMPON ROUGE : PAVILLON 13]' : ''}`, d.rouge ? '#ffb3a0' : '#e8dcc0') }));

    /* ===================== COULOIR D'ENTRÉE (jonction avec l'accueil en x=30) ===================== */
    c.couloir(22, 0, 30, 0, 2.4, { bouts: ['e'], sol: 'lino', mur: 'mur_hopital', lumiere: { clig: .55, int: .7 },
      portes: [{ cote: 'o', a: 1.2, id: 'a_p_admin', type: 'bois', l: 1.6, h: 2.3, verrou: { cle: 'cle_administration' }, texte: 'ADMINISTRATION — réservé au personnel. Fermé à clé.' }] });
    c.decal({ x: 22.17, y: 2.55, z: 0, face: 'e', w: 2, h: .35, texte: 'ADMINISTRATION', coul: '#241e18' });
    c.decal({ x: 26, y: .012, z: .2, face: 'sol', w: 1, h: 2.4, tex: 'sang', coul: '#360404' });

    /* ===================== ANTICHAMBRE ===================== */
    c.salle(10, -5, 12, 10, { h: 3.6, sol: 'damier', mur: 'papier_peint', plafond: 'dalles',
      ouvertures: [{ cote: 'e', a: 5, l: 1.8, h: 2.4 }, { cote: 'o', a: 5, l: 2.4, h: 2.6 }, { cote: 'n', a: 6, l: 1.2, h: 2.2 }],
      portes: [{ cote: 's', a: 6, id: 'a_p_archives', type: 'metal', verrou: { cle: 'cle_archives' }, texte: 'ARCHIVES — accès réglementé. Fermé à clé.' }],
      lumieres: [[16, 0]], lumiere: { id: 'a_l_anti', type: 'ampoule', coul: '#ffd8a0', int: .7, portee: 9, clig: .45 } });
    c.deco({ modele: 'banc', x: 12.8, z: -4.4, rot: 0, col: true }); c.deco({ modele: 'banc', x: 19.3, z: -4.4, rot: 0, col: true });
    c.deco({ modele: 'cadre', x: 12.5, y: 1.25, z: 4.83, rot: 0, ech: 1.35 }); c.decal({ x: 12.5, y: 1, z: 4.84, face: 's', w: 1.1, h: .14, texte: 'Dr A. Vasseur, directeur', coul: '#2a2014' });
    c.deco({ modele: 'vitrine', x: 20.9, z: 3.9, rot: PI / 2, col: true }); c.deco({ modele: 'plante', x: 21.3, z: -4.3 }); c.deco({ modele: 'plante', x: 10.7, z: 4.3 });
    c.deco({ modele: 'buste', x: 19.5, z: 2.5, w: .4, h: 1.7, d: .4, col: true });
    c.note({ id: 'a_note_service', x: 10.17, y: 1.5, z: -3, w: .1, hh: .5, d: .4, modele: null, rot: -PI / 2, texte: 'Lire la note épinglée', titre: 'Note de service n° 47', opts: { style: 'papier' },
      contenu: 'À compter de ce jour, **l’accès au Pavillon 13 est strictement interdit** à tout le personnel, y compris de nuit.\n\nLes dossiers des patients transférés portent un **tampon rouge**. Ils doivent être **classés par numéro de chambre** dans le meuble de la salle des dossiers. Personne d’autre que le directeur n’a à les lire.\n\nToute infraction entraînera un licenciement immédiat.\n\n— La Direction, 14 mars 1987' });
    c.decal({ x: 10.16, y: 1.4, z: 2.6, face: 'e', w: 1, h: 1.2, tex: 'griffes', coul: '#22160f' });

    /* ===================== SECRÉTARIAT ===================== */
    c.salle(10, 5, 12, 9, { h: 3.2, sol: 'parquet', mur: 'papier_peint', ouvertures: [{ cote: 'n', a: 6, l: 1.2, h: 2.2 }],
      portes: [{ cote: 's', a: 6, id: 'a_p_secr' }, { cote: 'o', a: 4.5, id: 'a_p_directeur', l: 1.2, verrou: { enigme: 'a_ruban' }, docteur: false, texte: 'BUREAU DU DIRECTEUR. Une serrure à lettres bloque la poignée (à côté de la porte).' }],
      lumieres: [[16, 9.5]], lumiere: { id: 'a_l_secr', type: 'ampoule', coul: '#ffd29a', int: .6, portee: 8, clig: .5 } });
    c.deco({ modele: 'bureau_admin', x: 13.5, z: 8.2, rot: 0, w: 1.4, h: .78, d: .7, col: true }); c.deco({ modele: 'chaise', x: 13.5, z: 7.4, rot: PI });
    c.deco({ modele: 'bureau_admin', x: 18.5, z: 8.2, rot: 0, w: 1.4, h: .78, d: .7, col: true }); c.deco({ modele: 'chaise', x: 18.5, z: 7.4, rot: PI + .5 });
    c.interactif({ id: 'a_machine', x: 13.5, y: .9, z: 8.15, w: .44, hh: .25, d: .34, modele: 'machine_ecrire', rot: 0, texte: 'Examiner la machine à écrire', ui: 'note', titre: 'La machine à écrire de Mme Aubrac', opts: { style: 'papier' }, enigme: 'a_ruban',
      contenu: (e, st) => 'Une feuille est restée engagée dans le rouleau : « Monsieur le Directeur, veuillez trouver ci-joint… » La phrase s’arrête là.\n\nLe **ruban encreur**, usé jusqu’à la trame, garde l’empreinte en creux des dernières lettres frappées — **à l’envers**, de droite à gauche :\n\n**…  ' + REV('Cordialement. H. Aubrac') + '   ·   ' + REV('Nouveau mot de passe : ' + D.mot) + '   ·   ' + REV('Monsieur le Directeur') + '  …**' +
        (st?.f?.a_machine_seule ? '\n\nSous la phrase interrompue, quelqu’un a frappé de nouvelles lettres depuis votre arrivée :\n__IL SAIT QUE VOUS ÊTES LÀ__' : '') });
    c.note({ id: 'a_note_aubrac', x: 12.95, y: .8, z: 8.4, modele: 'papier', titre: 'Lettre d’Hélène à sa sœur (brouillon)', opts: { style: 'journal' },
      contenu: 'Ma chère Jeanne,\n\nJe crois que je deviens folle, moi aussi. Le docteur me dicte son **nouveau mot de passe** chaque lundi. Je le tape à la machine pour ne pas l’oublier, puis je brûle la feuille, comme il l’exige.\n\nMais il ne sait pas que **le ruban garde tout** — à l’envers, comme dans un miroir.\n\nJ’ai vu les dossiers. Les enfants de la Lune, il les appelle. Si je ne t’écris plus, va voir la police. Ne viens pas ici.\n\nHélène' });
    c.interactif({ id: 'a_serrure', x: 10.2, y: 1.15, z: 8.55, w: .2, hh: .2, d: .14, modele: 'cadenas', rot: -PI / 2, texte: 'Serrure à lettres (porte du Directeur)', ui: 'texte', enigme: 'a_ruban',
      opts: { titre: 'Serrure à molettes de lettres', indice: 'Le mot de passe du docteur Vasseur.', placeholder: 'Le mot…' } });
    c.interactif({ id: 'a_tel_secr', x: 18.15, y: .86, z: 8.05, w: .25, hh: .16, d: .22, modele: 'telephone_cadran', rot: 0, texte: 'Décrocher le téléphone', enigme: 'a_repondeur' });
    c.interactif({ id: 'a_repondeur', x: 18.85, y: .82, z: 8.1, w: .26, hh: .08, d: .18, modele: 'boite', coul: '#2b2b2b', texte: 'Répondeur (code à 4 chiffres)', ui: 'clavier', enigme: 'a_repondeur',
      opts: { n: 4, titre: 'Répondeur téléphonique', indice: 'Un voyant rouge clignote : **1 message**. Code d’accès à 4 chiffres.' } });
    c.note({ id: 'a_postit', x: 19.3, y: .795, z: 8.35, modele: 'papier', texte: 'Lire le pense-bête', titre: 'Pense-bête collé sur le répondeur', opts: { style: 'papier' },
      contenu: 'Code du répondeur : **mon anniversaire**, le jour puis le mois (4 chiffres).\n\nJe n’arrive jamais à m’en souvenir, alors que toute l’équipe me le souhaite chaque année !\n— H.' });
    for (let i = 0; i < 3; i++) c.deco({ modele: 'classeur_tiroirs', x: 21.5, z: 6 + i * .6, rot: PI / 2, w: .5, h: 1.35, d: .6, col: true });
    c.deco({ modele: 'portemanteau', x: 11, z: 13.2, rot: -PI / 2 }); c.deco({ modele: 'plante', x: 21.3, z: 13.3 });
    c.cachette({ type: 'casier', x: 21.55, z: 11.8, rot: PI / 2 });
    c.ecriture({ x: 16, y: 2.2, z: 13.84, face: 's', texte: 'ELLE A TOUT ENTENDU', uv: true, w: 2.4, h: .4 });
    c.declencheur({ id: 'a_t_secr', x: 11, z: 6, w: 10, d: 7, quand: (E, j) => { E.apres(3.5, E2 => { E2.flag('a_machine_seule', 1); E2.son('machine', 13.5, 8.2, 1.2); E2.bruit(13.5, 8.2, 7); E2.sousTitre('Tac… tac-tac… tac. Derrière vous, la machine à écrire tape toute seule.', '', 5); }); } });

    /* ===================== SALLE DU CONSEIL ===================== */
    c.salle(10, 14, 12, 10, { h: 3.2, sol: 'parquet', mur: 'papier_peint', portes: [{ cote: 's', a: 6, id: 'a_p_conseil' }],
      lumieres: [[16, 19]], lumiere: { id: 'a_l_conseil', type: 'ampoule', coul: '#ffcf90', int: .45, portee: 8, clig: .6 } });
    c.deco({ modele: 'table_longue', x: 16, z: 19.5, rot: 0, w: 6, h: .8, d: 1.5, col: true });
    let ic = 0; for (let k = 0; k < 6; k++) { c.deco({ id: 'a_chaise_' + (ic++), modele: 'chaise', x: 13.5 + k, z: 18.3, rot: PI }); c.deco({ id: 'a_chaise_' + (ic++), modele: 'chaise', x: 13.5 + k, z: 20.7, rot: 0 }); }
    c.deco({ id: 'a_chaise_' + (ic++), modele: 'chaise', x: 19.6, z: 19.5, rot: PI / 2 }); D.nChaises = ic;
    c.note({ id: 'a_carte', x: 15.2, y: .82, z: 19.6, modele: 'papier', texte: 'Lire la carte', titre: 'Carte d’anniversaire', opts: { style: 'journal' },
      contenu: () => `**Joyeux anniversaire, Hélène !**\n\nToute l’équipe de l’administration t’embrasse. On a caché le gâteau dans le bureau du conseil, chut !\n\n(Ton **${D.anniv.j}${D.anniv.j === 1 ? 'er' : ''} ${MOIS[D.anniv.m]}**, on ne l’oublie jamais, nous !)\n\nSignatures : Marie-Thé, Josette, Bernard, le petit Michel…\n\nEt tout en bas, à l’encre rouge, d’une écriture très droite : __« Bon anniversaire. Je sais où vous habitez. — A. V. »__` });
    c.deco({ modele: 'boite', x: 21.2, z: 16, w: .6, h: 1, d: .6, coul: '#3a2a1c' });
    c.cachette({ type: 'casier', x: 10.45, z: 23.3, rot: -PI / 2 });
    c.declencheur({ id: 'a_t_conseil', x: 11, z: 15, w: 10, d: 8, quand: (E, j) => { E.apres(2.5, E2 => { E2.flag('a_chaises', 1); E2.son('grince', 16, 19.5, 1.2); E2.son('craque', 14, 19.5, .8); E2.effet('peur', 1); }); } });

    /* ===================== BUREAU DU DIRECTEUR ===================== */
    c.salle(-4, 4, 14, 12, { h: 3.4, sol: 'parquet', mur: 'papier_peint', ouvertures: [{ cote: 'e', a: 5.5, l: 1.3, h: 2.25 }],
      lumieres: [[3, 10]], lumiere: { id: 'a_l_dir', type: 'ampoule', coul: '#ffcf8a', int: .5, portee: 8, clig: .25 } });
    c.boite(-.5, 7, 7, 6, { y: .002, h: .01, mat: 'moquette', col: false });
    c.deco({ modele: 'bureau_admin', x: 3, z: 10.6, rot: 0, w: 1.4, h: .78, d: .7, col: true }); c.deco({ modele: 'chaise', x: 3, z: 11.4, rot: 0 });
    c.deco({ modele: 'chaise', x: 2.4, z: 9.6, rot: PI + .2 }); c.deco({ modele: 'chaise', x: 3.7, z: 9.6, rot: PI - .2 });
    c.lumiere({ id: 'a_l_lampe_dir', x: 3.6, y: 1.12, z: 10.45, type: 'ampoule', coul: '#b8ffb0', int: .42, portee: 4.5, clig: .15 });
    c.objet({ item: 'cle_archives', x: 2.45, y: .8, z: 10.5 });
    c.note({ id: 'a_agenda', x: 3.5, y: .8, z: 10.5, modele: 'dossier', texte: 'Lire l’agenda', titre: 'Agenda du Dr A. Vasseur — mars 1987', opts: { style: 'dossier' },
      contenu: '**3 mars** — Commission départementale. Ne rien montrer.\n**12 mars** — Phase croissante. Doubler les séances d’immobilité.\n**30 mars** — Les trois enfants de la Lune descendent. Hélène m’a apporté leurs dossiers, l’un après l’autre ; je les lui ai fait ranger aux archives.\nLeurs photos sont au coffre. **Combinaison : leurs jours d’admission, deux chiffres chacun, dans l’ordre où elle me les a apportés.**\n**31 mars** — Hélène a téléphoné à quelqu’un, depuis son bureau. S’en occuper.\n**1er avril** — Pleine lune. Tout ouvrir.' });
    c.note({ id: 'a_lettre_ministere', x: 2.2, y: .8, z: 10.75, modele: 'papier', titre: 'Courrier du ministère de la Santé', opts: { style: 'papier' },
      contenu: 'Monsieur le Directeur,\n\nÀ la suite des signalements répétés concernant le « Pavillon 13 », dont aucun plan officiel ne fait mention, une inspection aura lieu le **2 avril 1987**.\n\nNous vous prions de tenir à disposition la liste complète des patients transférés, ainsi que leurs familles.\n\n(En travers de la lettre, au stylo, d’une écriture calme : « Ils ne trouveront personne. »)' });
    c.interactif({ id: 'a_coffre', x: 6.5, y: 1.35, z: 15.82, w: .6, hh: .6, d: .12, modele: 'coffre_mural', rot: 0, texte: 'Le coffre-fort mural (6 chiffres)', ui: 'clavier', enigme: 'a_coffre',
      opts: { n: 6, titre: 'Coffre-fort du directeur', indice: 'Une molette à six chiffres.' } });
    c.deco({ modele: 'cadre', x: 5.3, y: 1.15, z: 15.83, rot: 0, ech: 1.1 });
    c.ecriture({ x: 6.5, y: 2.2, z: 15.84, face: 's', texte: 'IL ÉCOUTE AUX PORTES', uv: true, w: 2.2, h: .35 });
    for (const z of [5.4, 6.6, 7.8, 12.2, 13.4, 14.6]) c.deco({ modele: 'etagere', x: -3.6, z, rot: -PI / 2, col: true });
    c.deco({ modele: 'globe', x: 8.2, z: 6, w: .5, h: 1.2, d: .5, col: true }); c.deco({ modele: 'plante', x: 9.3, z: 15.3 }); c.deco({ modele: 'horloge', x: -3.81, y: 2, z: 10, rot: -PI / 2, param: { heure: '3:13' } });
    c.note({ id: 'a_photo', x: 8.2, y: 1.25, z: 15.8, w: .3, hh: .3, d: .1, modele: null, texte: 'Regarder la photographie encadrée', titre: 'Photographie', opts: { style: 'papier' },
      contenu: () => `Trois enfants en chemise d’hôpital, alignés devant la grille du hall. Leurs yeux ont été percés à l’épingle.\n\nAu dos : « **Mes enfants de la Lune.** ${D.favoris.map(i => D.dossiers[i].nom.split(' ')[0]).sort().join(', ')}. »\n\n(Les prénoms sont dans l’ordre alphabétique. Pas dans le bon ordre.)` });
    c.cachette({ type: 'casier', x: 9.45, z: 5.2, rot: PI / 2 });

    /* ===================== COULOIR DES BUREAUX + TOILETTES ===================== */
    c.couloir(-14, 0, 10, 0, 2.4, { bouts: ['e'], sol: 'lino', ouvertures: [{ cote: 's', a: 5, l: 1.2, h: 2.2 }], portes: [{ cote: 'o', a: 1.2, id: 'a_p_toilettes' }], lumiere: { clig: .7, int: .65 } });
    c.deco({ modele: 'brancard', x: 4, z: .65, rot: PI / 2, w: .7, h: .9, d: 2, col: true }); c.deco({ modele: 'fauteuil_roulant', x: -4.5, z: -.5, rot: 2.2, w: .7, h: 1, d: .9, col: true });
    c.deco({ modele: 'potence_perfusion', x: 6.3, z: .8 }); c.decal({ x: -1, y: .012, z: 0, face: 'sol', w: 4, h: .6, tex: 'marques', coul: '#2e0606' });
    c.ecriture({ x: -9, y: 1.6, z: 1.04, face: 's', texte: 'LES MORTS SONT CLASSÉS PAR CHAMBRE', uv: true, w: 3.2, h: .35 });
    c.decal({ x: -9, y: 2.45, z: -1.04, face: 'n', w: 1.6, h: .3, texte: 'SALLE DES DOSSIERS', coul: '#241e18' });
    c.salle(-22, -2.5, 8, 5, { h: 3, sol: 'carrelage', mur: 'carrelage_mur', ouvertures: [{ cote: 'e', a: 2.5, l: 1.2, h: 2.2 }], lumiere: { id: 'a_l_toil', type: 'neon', clig: .85, int: .55, coul: '#dfe8ff' } });
    for (const x of [-20.5, -19.2, -17.9]) c.deco({ modele: 'lavabo', x, z: 2.1, rot: PI, col: true });
    c.deco({ modele: 'miroir', x: -19.2, y: 1.15, z: 2.33, rot: 0, w: .8, h: 1, d: .03 });
    c.decal({ x: -19.2, y: 1.65, z: 2.3, face: 's', w: .7, h: .35, texte: 'DERRIÈRE TOI', coul: '#7a0a0a', flag: 'a_miroir' });
    for (const x of [-21.85, -20.4, -18.9]) c.boite(x, -2.35, .06, 1.5, { h: 2, mat: 'metal_peint' });
    c.cachette({ type: 'casier', x: -15, z: -2, rot: 0, sortie: [-15, -1.1] });
    c.declencheur({ id: 'a_t_miroir', x: -20.6, z: .6, w: 2.8, d: 1.3, quand: (E, j) => { E.flag('a_miroir', 1); E.son('goutte', -19.2, 2, 1.3); E.effet('lumieres', 1.4); E.apres(.5, E2 => { E2.hallucination(j, 'visage'); E2.son('souffleCourt', -19.2, 1, 1); }); } });

    /* ===================== SALLE DES DOSSIERS (le meuble de classement) ===================== */
    c.salle(-14, -14, 12, 12.8, { h: 3.2, sol: 'lino', mur: 'mur_hopital',
      portes: [{ cote: 'n', a: 5, id: 'a_p_dossiers' }, { cote: 'e', a: 4, id: 'a_p_do_ar', type: 'metal', verrou: { cle: 'cle_archives' }, texte: 'Porte de service des archives. Fermée à clé.' },
        { cote: 's', a: 6, id: 'a_p_secret', type: 'bois', verrou: { enigme: 'a_classement' }, docteur: false, texte: 'Une étagère est vissée devant ce mur… Un courant d’air froid passe dessous.' }],
      lumieres: [[-8, -7.5]], lumiere: { id: 'a_l_dossiers', type: 'neon', clig: .55, int: .75 } });
    c.deco({ id: 'a_meuble', modele: 'meuble_classement', x: -13.55, z: -8, rot: -PI / 2, w: 2.6, h: 1.45, d: .6, col: true });
    for (let i = 0; i < 5; i++) c.interactif({ id: 'a_tiroir_' + i, x: -13.15, y: 1.0, z: -8 - 1.04 + i * .52, w: .46, hh: .34, d: .2, rot: -PI / 2, texte: 'Tiroir ' + ['I', 'II', 'III', 'IV', 'V'][i] + ' du meuble de classement', enigme: 'a_classement' });
    c.note({ id: 'a_consigne', x: -13.5, y: 1.47, z: -9.3, modele: 'papier', texte: 'Lire la consigne', titre: 'Consigne de classement', opts: { style: 'papier' },
      contenu: 'DOSSIERS DU PAVILLON 13 (tampon rouge uniquement)\n\nClasser par **numéro de chambre**, du plus petit au plus grand :\n**Tiroir I = le plus petit numéro, tiroir V = le plus grand.**\n\nUn dossier par tiroir. Le meuble se verrouille quand le classement est correct.\n\n— Dr A. Vasseur' });
    c.deco({ modele: 'bureau', x: -8, z: -4.5, rot: 0, col: true }); c.deco({ modele: 'chaise', x: -8, z: -5.3, rot: PI }); c.deco({ modele: 'bureau', x: -5, z: -9, rot: PI / 2, col: true });
    c.deco({ modele: 'boite', x: -5, y: .78, z: -9, w: .4, h: .35, d: .45, coul: '#24282a' });
    for (const x of [-12.4, -11, -5.6, -4.2]) c.deco({ modele: 'etagere', x, z: -13.55, rot: PI, col: true });
    c.deco({ id: 'a_etagere_secrete', modele: 'etagere', x: -8, z: -13.55, rot: PI });
    c.deco({ modele: 'caisse', x: -3, z: -12.8, col: true }); c.deco({ modele: 'caisse', x: -2.9, z: -11.9, y: 0, col: true });
    c.cachette({ type: 'casier', x: -2.45, z: -3, rot: PI / 2 });
    c.decal({ x: -13.84, y: 2.2, z: -8, face: 'e', w: 2.6, h: .35, texte: 'CLASSEMENT — PAVILLON 13', coul: '#3a0a06' });

    /* ===================== ARCHIVES (labyrinthe d'étagères) ===================== */
    c.salle(-2, -26, 24, 21, { h: 4.2, sol: 'beton', mur: 'beton', plafond: 'beton', ouvertures: [{ cote: 'n', a: 18, l: 1.2, h: 2.2 }, { cote: 'o', a: 16, l: 1.2, h: 2.2 }, { cote: 'o', a: 3, l: 1.2, h: 2.2 }],
      lumieres: [[6.7, -10], [16.2, -18.5]], lumiere: { id: 'a_l_archives', type: 'ampoule', coul: '#ffc884', int: .5, portee: 7, clig: .7 } });
    const PIECES = []; // segments d'étagères [x0, z0, x1, z1]
    for (const xc of [1.0, 3.3, 5.6, 7.9, 10.2, 12.5, 14.6]) { const plein = xc === 3.3 || xc === 10.2; const z0 = xc === 7.9 ? -24.0 : -25.85;
      if (plein) PIECES.push([xc - .25, z0, xc + .25, -11.6]); else { PIECES.push([xc - .25, z0, xc + .25, -18.4]); PIECES.push([xc - .25, -16.9, xc + .25, -11.6]); } }
    for (const zc of [-13.2, -16.8, -20.4, -24.0]) PIECES.push([17.6, zc - .25, 21.85, zc + .25]);
    const COULS = ['papier', '#6f5a3e', '#4d4434', '#8a7550'];
    for (const [x0, z0, x1, z1] of PIECES) { const ns = (x1 - x0) < (z1 - z0), L = ns ? z1 - z0 : x1 - x0;
      c.boite(x0, z0, x1 - x0, z1 - z0, { h: 2.3, mat: 'invisible', opaque: true });
      const n = Math.max(1, Math.round(L / 1.05)), pas = L / n;
      for (let i = 0; i <= n; i++) for (const s of [0, 1]) { const a = ns ? [s ? x1 - .05 : x0, z0 + Math.min(i * pas, L - .05)] : [x0 + Math.min(i * pas, L - .05), s ? z1 - .05 : z0]; c.boite(a[0], a[1], .05, .05, { h: 2.3, mat: 'metal_peint', col: false }); }
      for (const y of [.08, .53, .98, 1.43, 1.88]) { c.boite(x0, z0, x1 - x0, z1 - z0, { y, h: .025, mat: 'metal_peint', col: false });
        if (y > 1.8 && r() < .5) continue; let u = .05; while (u < L - .25) { const lw = .18 + r() * .4, hh = .18 + r() * .22; if (r() < .82) { const m = COULS[ent(COULS.length)];
          if (ns) c.boite(x0 + .04, z0 + u, (x1 - x0) - .08, Math.min(lw, L - u - .05), { y: y + .025, h: hh, mat: m, col: false }); else c.boite(x0 + u, z0 + .04, Math.min(lw, L - u - .05), (z1 - z0) - .08, { y: y + .025, h: hh, mat: m, col: false }); }
          u += lw + .03 + (r() < .15 ? .3 : 0); } } }
    /* cartons effondrés qui bouchent une allée transversale (le labyrinthe) */
    c.deco({ modele: 'caisse', x: 6.75, z: -17.65, col: true }); c.deco({ modele: 'gravats', x: 6.75, z: -17.65, w: 1.6, h: .4, d: 1.2, param: { n: 10 } });
    c.deco({ modele: 'caisse', x: 13.55, z: -17.65, rot: .4, col: true });
    for (let i = 0; i < 7; i++) c.deco({ modele: 'classeur_tiroirs', x: .5 + i * .6, z: -5.5, rot: 0, w: .5, h: 1.35, d: .6, col: true });
    c.deco({ modele: 'bureau', x: 8.5, z: -6, rot: 0, col: true }); c.deco({ modele: 'chaise', x: 8.5, z: -6.7, rot: PI });
    c.deco({ modele: 'boite', x: 11.4, z: -5.7, w: .8, h: .6, d: .6, coul: '#6f5a3e' }); c.deco({ modele: 'boite', x: 12.3, z: -5.8, w: .6, h: .45, d: .5, coul: '#4d4434' });
    /* les 9 dossiers, éparpillés dans les allées */
    const SPOTS = [[1.32, 1.0, -22.5], [2.98, .55, -14.5], [5.92, 1.0, -24.6], [7.58, .03, -13.2], [10.52, 1.45, -20.2], [12.18, .55, -15.6], [14.92, 1.0, -22.2], [19.5, 1.0, -13.6], [20.5, .03, -18.6], [19.2, 1.0, -21.95], [-1.3, .03, -15.2], [8.6, .03, -25.1], [4.45, .03, -17.6], [8.5, .8, -6.05], [11.1, .03, -21.3], [16.2, .03, -24.9]];
    const sp = r.melange(SPOTS); D.dossiers.forEach((d, i) => { const [x, y, z] = sp[i]; c.objet({ id: 'a_dossier_' + i, item: 'dossier_p' + i, x, y, z, modele: 'dossier', texte: 'Prendre le dossier de ' + d.nom }); });
    c.note({ id: 'a_dossier_13bis', x: sp[10][0], y: sp[10][1], z: sp[10][2] + (sp[10][1] < .1 ? .45 : 0), modele: 'dossier', texte: 'Un dossier sans nom', titre: 'Dossier n° 13-bis', opts: { style: 'dossier' },
      contenu: (e, st) => { const n = Object.keys(st?.inv || {}).length || 4, d = new Date(); return `ADMISSION DE NUIT — PAVILLON 13\n\nDate : **${d.getDate()} ${MOIS[d.getMonth()]}** (cette nuit).\nNombre de patients : **${n}**.\nMotif : entrés de leur plein gré.\n\nChambres préparées. Sangles vérifiées. Le docteur les recevra lui-même.\n\n__Ne pas les laisser remonter.__`; } });
    c.note({ id: 'a_rapport', x: 8.3, y: .8, z: -6.1, modele: 'papier', titre: 'Rapport d’incident — nuit du 1er au 2 avril 1987', opts: { style: 'papier' },
      contenu: '23 h 40 : coupure de courant générale. Les groupes de secours ne démarrent pas.\n00 h 13 : le surveillant signale « des patients debout dans les couloirs, immobiles ». Il n’y avait plus de patients dans ces ailes depuis le 30 mars.\n00 h 31 : le téléphone de l’accueil sonne. Le surveillant décroche. La communication dure quatre minutes. Il ne dit rien.\n01 h 02 : plus de nouvelles du surveillant, ni du Dr Vasseur.\n\nAu matin, la grande grille du hall était fermée par trois sceaux de cire. **Personne ne sait qui les a posés.**' });
    c.interactif({ id: 'a_digicode', x: -1.79, y: 1.35, z: -21.75, w: .18, hh: .26, d: .08, modele: 'digicode', rot: -PI / 2, texte: 'Digicode de la chambre d’isolement n° 13', ui: 'clavier', enigme: 'a_vitre',
      opts: { n: 4, titre: 'Chambre d’isolement n° 13', indice: 'Le code s’affiche **à l’intérieur** de la chambre, sur un tableau à volets qui change tout seul. Il faut quelqu’un pour le lire… de l’autre côté.' } });
    c.decal({ x: -1.84, y: 2.45, z: -23, face: 'e', w: 1.6, h: .3, texte: 'ISOLEMENT — 13', coul: '#3a0a06' });
    c.ecriture({ x: -1.84, y: 1.5, z: -24.5, face: 'e', texte: 'QUELQU’UN DOIT REGARDER', uv: true, w: 2.4, h: .35 });
    c.fige({ id: 'a_fige_archives', x: 4.45, z: -24.6, rot: 0, flag: 'a_figes_archives', portee: 14 });
    c.fige({ id: 'a_fige_archives2', x: 19.7, z: -25.2, rot: PI / 2, flag: 'a_figes_archives2', portee: 11 });
    c.cachette({ type: 'casier', x: -1.55, z: -17.4, rot: -PI / 2 }); c.cachette({ type: 'casier', x: 21.55, z: -11.2, rot: PI / 2 }); c.cachette({ type: 'casier', x: 9.0, z: -25.55, rot: PI }); c.cachette({ type: 'casier', x: 21.55, z: -7, rot: PI / 2 });
    c.declencheur({ id: 'a_t_archives', x: -1.8, z: -11.5, w: 23.6, d: 6.3, quand: (E, j) => { E.flag('a_figes_archives', 1); if (E.difficulte >= 2) E.flag('a_figes_archives2', 1);
      E.sousTitre('L’odeur de papier moisi… et, quelque part entre les étagères, une respiration qui n’est pas la vôtre.', '', 5, j); } });
    c.declencheur({ id: 'a_t_carton', x: 5.9, z: -22, w: 1.7, d: 3, quand: (E, j) => { E.son('pose', 6.7, -24.5, 1.4); E.son('papier', 6.7, -24.5, 1.2); E.bruit(6.7, -24.5, 8); E.effet('peur', .8, j);
      const f = E.donnees.favoris; E.apres(1.2, E2 => E2.sousTitre('(Un chuchotement, tout près de votre oreille :) « …' + f.map(i => E2.donnees.dossiers[i].nom.split(' ')[0]).join('… ') + '… »', '???', 5, j)); } });

    /* ===================== PASSAGE SECRET + SALLE DE VISIONNAGE + CHAMBRE 13 ===================== */
    c.couloir(-8, -20, -8, -14, 1.6, { sol: 'beton', mur: 'brique', plafond: 'beton', h: 2.6, lumiere: false });
    c.lumiere({ id: 'a_l_secret', x: -8, y: 2.4, z: -17, type: 'ampoule', coul: '#ffb070', int: .35, portee: 4, clig: .8 });
    c.decal({ x: -7.37, y: 1.3, z: -17, face: 'o', w: 1, h: 1.3, tex: 'main', coul: '#3a0404' });
    c.salle(-26, -28, 20, 8, { h: 3.6, sol: 'moquette', mur: 'papier_peint', plafond: 'dalles', ouvertures: [{ cote: 'n', a: 18, l: 1.6, h: 2.3 }, { cote: 'e', a: 4, l: 1.8, h: 2.3 }], lumiere: false });
    c.lumiere({ id: 'a_l_visio', x: -16, y: 3.4, z: -24, type: 'ampoule', coul: '#ff9a6a', int: .3, portee: 9, clig: .85 });
    c.boite(-6.15, -24.9, .3, 1.8, { h: 1, mat: 'mur_hopital' }); c.vitre(-6, -24.9, -6, -23.1, { y: 1, h: 1.3 });
    for (const xr of [-21.5, -19.5, -17.5, -15.5]) for (const z of [-26.6, -25.7, -24.8, -23.2, -22.3, -21.4]) c.deco({ modele: 'chaise', x: xr, z, rot: PI / 2 + (r() - .5) * .3, col: true });
    c.deco({ modele: 'boite', x: -11, z: -24, w: .6, h: 1, d: .6, coul: '#2a2420', col: true });
    c.interactif({ id: 'a_projo', x: -11, y: 1.08, z: -24, w: .3, hh: .16, d: .36, modele: 'projecteur_diapos', rot: PI / 2, texte: 'Le projecteur de diapositives', enigme: 'a_projecteur' });
    c.interactif({ id: 'a_volet_cadran', x: -6.3, y: 1.3, z: -25.45, w: .18, hh: .22, d: .1, modele: 'cadenas', rot: PI / 2, texte: 'Le cadenas du volet d’observation', ui: 'cadran', enigme: 'a_projecteur',
      opts: { n: 4, symboles: PH, titre: 'Volet d’observation — quatre phases de lune', indice: 'La séquence d’éveil du protocole Lune.' } });
    c.note({ id: 'a_note_volet', x: -6.25, y: 1.65, z: -22.6, w: .1, hh: .3, d: .3, modele: null, rot: PI / 2, texte: 'Lire l’étiquette', titre: 'Étiquette sur le volet', opts: { style: 'papier' },
      contenu: 'VOLET D’OBSERVATION — CHAMBRE 13\n\nNe s’ouvre que sur la **séquence d’éveil** du protocole Lune (quatre phases, dans l’ordre de la planche).\n\nLes planches sont dans le carrousel. Le carrousel est **au coffre**.\n\n— Dr A. V.' });
    c.cachette({ type: 'casier', x: -11, z: -20.4, rot: 0 });
    c.note({ id: 'a_registre_projo', x: -11.2, y: 1.01, z: -23.6, modele: 'papier', titre: 'Registre des séances', opts: { style: 'journal' },
      contenu: 'Séance 41 — les sujets regardent l’écran pendant six heures. Aucun ne cligne des yeux.\nSéance 42 — l’un d’eux s’est levé quand j’ai changé de planche. Je ne l’ai pas vu se lever. Il était simplement debout, devant l’écran.\nSéance 43 — **il y avait un sujet de trop dans la salle.** Je les ai comptés trois fois.' });
    /* chambre d'isolement n° 13 */
    c.salle(-6, -28, 4, 8, { h: 3, sol: 'carrelage', mur: 'tissu', ouvertures: [{ cote: 'o', a: 4, l: 1.8, h: 2.3 }],
      portes: [{ cote: 'e', a: 5, id: 'a_p_cellule', type: 'metal', verrou: { enigme: 'a_vitre' }, docteur: false, texte: 'Chambre d’isolement n° 13. Porte blindée — digicode à côté.' }],
      lumiere: { id: 'a_l_cellule', type: 'ampoule', coul: '#ff4a38', int: .7, portee: 6, clig: .3 } });
    c.interactif({ id: 'a_reliquaire', x: -4, y: .65, z: -27.3, w: .55, hh: 1.3, d: .55, modele: 'sceau_lune', rot: PI, texte: 'Briser le sceau de la Lune', enigme: 'a_lune' });
    c.deco({ modele: 'fauteuil', x: -3, z: -21.2, rot: PI * .8 });
    c.fige({ id: 'a_fige_cellule', x: -4.6, z: -21.0, rot: PI, flag: 'a_fige_cel', portee: 18 });
    c.decal({ x: -5.84, y: 1.6, z: -27, face: 'e', w: 1.4, h: .5, texte: 'LA LUNE ME REGARDE', coul: '#4a0606' });
    c.decal({ x: -4, y: 2.2, z: -27.84, face: 'n', w: 2.4, h: 1.2, tex: 'griffes', coul: '#2a0505' });

    /* ===================== patrouille du Docteur, repères ===================== */
    c.patrouille([[26, 0], [16, 0], [16, 9.5], [16, 19], [3, 8], [5, 0], [-9, 0], [-8, -7.5], [16, -9], [6.7, -10], [16.2, -20], [-0.6, -20], [19.5, -18.6], [-12, -24]]);
    c.repere('a_entree', 27, 0, PI / 2); c.repere('a_antichambre', 16, -2, 0); c.repere('a_secretariat', 16, 10, PI); c.repere('a_conseil', 16, 16, PI); c.repere('a_directeur', 6, 10, PI / 2);
    c.repere('a_couloir', 0, 0, PI / 2); c.repere('a_toilettes', -17, 0, PI / 2); c.repere('a_dossiers', -9, -6, PI); c.repere('a_archives', 16.2, -8, 0); c.repere('a_digicode', -.6, -21.7, PI / 2);
    c.repere('a_visionnage', -12.5, -24, PI / 2); c.repere('a_vitre', -7.2, -24, -PI / 2); c.repere('a_cellule', -4, -24, PI);

    /* ===================== LES ÉNIGMES ===================== */
    /* 1) le ruban encreur → serrure à lettres du bureau du directeur */
    c.enigme({ id: 'a_ruban', nom: 'Le ruban de la machine à écrire', etat: { ok: 0, essais: 0 },
      solution: () => 'Le ruban montre « ' + REV(D.mot) + ' » à l’envers → mot de passe ' + D.mot + ' (serrure à côté de la porte du directeur)',
      interagir(E, j, cible, a) { if (cible.id !== 'a_serrure' || a.v == null || a.v === 'lu') return; const e = E.etat; if (e.ok) { E.message(j, 'La serrure est déjà ouverte.'); return; }
        if (window.PAV13 ? window.PAV13.norm(a.v) === D.mot : String(a.v).toUpperCase() === D.mot) { e.ok = 1; E.son('verrou', 10.2, 9.5, 1); E.son('bon', 10.2, 8.5, .8); E.message(null, 'Les molettes s’alignent : ' + D.mot + '. La serrure du bureau du directeur cède.', '#ffd166'); }
        else { e.essais++; E.refuser(j, 'Les molettes refusent de tourner plus loin.'); E.son('non', 10.2, 8.5, .8); E.bruit(10.2, 8.5, 6); } },
      resolue: e => !!e.ok });
    /* 2) le répondeur → les trois noms, dans l'ordre */
    const LIGNES_REP = [[0, '(Bip.) Vous avez un nouveau message. Mardi trente et un mars, vingt-trois heures cinquante-deux.', 'Répondeur'],
      [4.5, '(Une voix de femme, essoufflée, qui chuchote :) C’est Hélène… Hélène Aubrac. J’appelle de mon bureau.', 'Mme Aubrac'],
      [10, () => 'Ce soir, le docteur m’a fait sortir trois dossiers. D’abord ' + D.dossiers[D.favoris[0]].nom + ', puis ' + D.dossiers[D.favoris[1]].nom + ', et enfin ' + D.dossiers[D.favoris[2]].nom + '.', 'Mme Aubrac'],
      [17.5, 'Ses « enfants de la Lune », il dit. Il les a regardés toute la soirée, puis il m’a fait ranger leurs dossiers aux archives.', 'Mme Aubrac'],
      [24, 'Son coffre… la combinaison, ce sont leurs jours d’admission, dans cet ordre. Il trouve ça poétique.', 'Mme Aubrac'],
      [30, 'Il dit qu’il va les faire descendre. Mais il n’y a rien, en bas. Rien que la chaufferie…', 'Mme Aubrac'],
      [35, '(Des pas, de l’autre côté de la porte. Elle retient son souffle.) … Il est là. Il est dans le couloir.', 'Mme Aubrac'],
      [40, '(Un long grincement. Le combiné qu’on repose, très doucement.) Fin des messages.', 'Répondeur']];
    c.enigme({ id: 'a_repondeur', nom: 'Le répondeur de Mme Aubrac', etat: { ok: 0, t0: -1, l: 0, sonne: 0, tr: 0, essais: 0 },
      solution: () => 'Carte d’anniversaire (salle du conseil) : ' + D.anniv.j + ' ' + MOIS[D.anniv.m] + ' → code ' + D.codeRep + ' → le message cite ' + D.favoris.map(i => D.dossiers[i].nom).join(', puis '),
      avancer(E, dt) { const e = E.etat;
        if (e.t0 >= 0) { const k = E.t - e.t0; while (e.l < LIGNES_REP.length && k >= LIGNES_REP[e.l][0]) { const [, t, q] = LIGNES_REP[e.l]; E.sousTitre(typeof t === 'function' ? t() : t, q, 6.5); e.l++; } if (e.l >= LIGNES_REP.length && k > 44) { e.t0 = -1; e.l = 0;
          E.message(null, 'Noté : ' + D.favoris.map(i => D.dossiers[i].nom).join(' → ') + '. (Leurs jours d’admission, dans cet ordre.)', '#e8dcc0'); } }
        /* frayeur : le téléphone du secrétariat sonne quand on a ouvert le bureau du directeur */
        if (!e.sonne && E.porteOuverte('a_p_directeur')) { e.sonne = 1; e.tr = 0; e.fin = E.t + 13; }
        if (e.sonne === 1) { e.tr -= dt; if (e.tr <= 0) { e.tr = 3.3; E.son('sonnerie', 18.15, 8.05, 1.3); } if (E.t > e.fin) e.sonne = 2; } },
      interagir(E, j, cible, a) { const e = E.etat;
        if (cible.id === 'a_tel_secr') { if (e.sonne === 1) { e.sonne = 2; E.son('clic', 18.15, 8.05, 1); E.sousTitre('(Une respiration. Puis votre propre voix, en écho, avec un temps de retard :) « …allô ? »', '', 5, j); E.apres(4, E2 => E2.hallucination(j, 'rire')); return; }
          E.message(j, 'Pas de tonalité. Juste un souffle très lointain, comme une pièce vide qui respire.'); return; }
        if (a.v == null || a.v === 'lu') return;
        if (e.ok) { if (e.t0 < 0) { e.t0 = E.t; e.l = 0; E.son('cassette', 18.85, 8.1, 1); } return; }
        if (String(a.v) === D.codeRep) { e.ok = 1; e.t0 = E.t; e.l = 0; E.son('bip', 18.85, 8.1, 1); E.son('cassette', 18.85, 8.1, 1); }
        else { e.essais++; E.refuser(j, 'Le répondeur bipe : code incorrect.'); E.son('non', 18.85, 8.1, .8); } },
      resolue: e => !!e.ok });
    /* 3) le classement des dossiers rouges → passage secret */
    const XM = -13.15, zT = i => -8 - 1.04 + i * .52;
    c.enigme({ id: 'a_classement', nom: 'Le classement du Pavillon 13', etat: { s: [-1, -1, -1, -1, -1], ok: 0, rej: 0 },
      solution: () => 'Tiroirs I→V : ' + D.ordre.map(i => D.dossiers[i].nom + ' (ch. ' + D.dossiers[i].ch + ')').join(' · '),
      interagir(E, j, cible, a) { const e = E.etat, k = +String(cible.id).split('_').pop(); if (!(k >= 0 && k < 5)) return;
        if (e.ok) { E.message(j, 'Le meuble est verrouillé. Les dossiers sont à leur place.'); return; }
        const it = a.it && String(a.it).startsWith('dossier_p') ? a.it : null;
        if (it) { const i = +it.slice(9); if (e.s[k] >= 0) { E.refuser(j, 'Ce tiroir contient déjà un dossier.'); return; }
          if (!D.dossiers[i]?.rouge) { E.refuser(j, 'Ce dossier n’a pas le tampon rouge du Pavillon 13. Il n’a rien à faire ici.'); return; }
          E.retirer(j, it); e.s[k] = i; E.son('tiroir', XM, zT(k), 1);
          if (e.s.every(v => v >= 0)) { const ch = e.s.map(v => D.dossiers[v].ch); if (ch.every((v, n) => n === 0 || v > ch[n - 1])) { e.ok = 1; E.son('verrou', XM, -8, 1); E.apres(.8, E2 => { E2.son('grince', -8, -13.5, 1.4); E2.bruit(-8, -13.5, 10); }); E.message(null, 'Les cinq tiroirs se verrouillent d’un coup. Derrière vous, une étagère glisse sur le carrelage dans un long grincement…', '#ffd166'); }
            else { e.rej++; const l = e.s.slice(); e.s = [-1, -1, -1, -1, -1]; E.son('claque', XM, -8, 1.3); E.bruit(XM, -8, 12); E.effet('secousse', .5);
              l.forEach((v, n) => E.poser('dossier_p' + v, -12.2 + (n % 3) * .45, -9.2 + Math.floor(n / 3) * .9 + n * .12));
              E.message(null, 'Les tiroirs claquent tous en même temps et recrachent les dossiers sur le sol. Mauvais ordre.', '#ffb3b3'); if (e.rej % 2 === 1) E.hallucination(j, 'rire'); } }
          else E.message(j, 'Tiroir ' + ['I', 'II', 'III', 'IV', 'V'][k] + ' : ' + D.dossiers[i].nom + ' (chambre ' + D.dossiers[i].ch + ').');
          return; }
        if (e.s[k] >= 0) { const i = e.s[k]; e.s[k] = -1; E.donner(j, 'dossier_p' + i); E.son('tiroir', XM, zT(k), .8); E.message(j, 'Tu reprends le dossier de ' + D.dossiers[i].nom + '.'); return; }
        E.message(j, 'Tiroir ' + ['I', 'II', 'III', 'IV', 'V'][k] + ' : vide. Prends en main un dossier à tampon rouge (molette ou 1-9), puis E.'); },
      resolue: e => !!e.ok });
    /* 4) le coffre du directeur */
    c.enigme({ id: 'a_coffre', nom: 'Le coffre du docteur Vasseur', etat: { ok: 0, essais: 0 },
      solution: () => D.favoris.map(i => D.dossiers[i].nom + ' (admis le ' + D.dossiers[i].j + ')').join(', ') + ' → ' + D.coffre,
      interagir(E, j, cible, a) { const e = E.etat; if (a.v == null || a.v === 'lu') return; if (e.ok) { E.message(j, 'Le coffre est vide maintenant.'); return; }
        if (String(a.v) === D.coffre) { e.ok = 1; E.son('verrou', 6.5, 15.7, 1); E.son('grince', 6.5, 15.7, .8); E.donner(j, 'carrousel'); E.donner(j, 'cassette_vasseur2');
          E.message(null, 'La molette tourne, le coffre s’ouvre. Dedans : un carrousel de diapositives, une cassette… et trois photos d’enfants, les yeux percés.', '#ffd166'); E.objectif('Trouvez où projeter les diapositives du protocole Lune'); }
        else { e.essais++; E.refuser(j, 'La poignée résiste. Mauvaise combinaison.'); E.son('non', 6.5, 15.7, .7); E.bruit(6.5, 15.7, 5); if (e.essais === 4) E.hallucination(j, 'chuchote'); } },
      resolue: e => !!e.ok });
    /* 5) le projecteur + le volet (phases de lune) */
    c.enigme({ id: 'a_projecteur', nom: 'Le protocole Lune', etat: { ins: 0, d: 0, ok: 0, vu: [] },
      solution: () => 'Carrousel dans le projecteur, planche ' + (D.diapos.indexOf('lune') + 1) + ' : ' + D.lune.map(k => PH[k] + ' ' + NPH[k]).join(', ') + ' → cadenas du volet',
      interagir(E, j, cible, a) { const e = E.etat;
        if (cible.id === 'a_projo') { if (!e.ins) { if (a.it === 'carrousel') { E.retirer(j, 'carrousel'); e.ins = 1; e.d = 0; E.son('diapo', -11, -24, 1.2); E.message(null, 'Le carrousel s’enclenche. Le ventilateur se met à ronronner ; un rectangle de lumière tremble sur l’écran.', '#ffd166'); }
            else E.message(j, E.a(j, 'carrousel') ? 'Prends le carrousel en main (molette ou 1-9), puis E.' : 'Le projecteur est vide : il manque le carrousel de diapositives.'); return; }
          e.d = (e.d + 1) % D.diapos.length; E.son('diapo', -11, -24, 1); const ty = D.diapos[e.d];
          if (!e.vu.includes(ty)) { e.vu.push(ty); if (ty === 'blanche') { E.son('souffleCourt', -20, -24, 1.2); E.apres(.4, E2 => E2.hallucination(null, 'chuchote')); }
            if (ty === 'texte1') E.apres(.8, E2 => E2.hallucination(null, 'pas')); if (ty === 'vous') E.effet('peur', 1); }
          return; }
        if (cible.id === 'a_volet_cadran') { if (a.v == null || a.v === 'lu') return; if (e.ok) { E.message(j, 'Le volet est déjà levé.'); return; }
          const v = window.PAV13 ? window.PAV13.symboles(a.v, PH) : String(a.v).split(',').map(Number);
          if (v.length === 4 && v.every((x, n) => x === D.lune[n])) { e.ok = 1; E.son('verrou', -6.2, -24, 1); E.son('grille', -6.2, -24, .8); E.message(null, 'Le cadenas s’ouvre. Le volet d’acier remonte lentement… derrière la vitre, la chambre d’isolement n° 13.', '#ffd166'); E.objectif('Un joueur lit le code à travers la vitre, un autre le tape au digicode (archives)'); }
          else { E.refuser(j, 'Le cadenas ne bouge pas.'); E.son('non', -6.2, -24, .8); E.bruit(-6.2, -24, 6); } } },
      resolue: e => !!e.ok });
    /* 6) la vitre (COOP) : le code change tout seul ; on le lit dans la salle de visionnage, on le tape aux archives */
    c.enigme({ id: 'a_vitre', nom: 'Ce que voit la vitre', etatInitial: rng => ({ code: rng.code(4), t: 0, ok: 0, bot: 0, n: 0 }),
      solution: e => 'Code affiché dans la chambre 13 (change toutes les ~' + 15 + ' s, ~26 s en solo) : en ce moment ' + (e?.code || '????'),
      avancer(E, dt) { const e = E.etat; if (e.ok || !E.resolue('a_projecteur')) return;
        const per = (E.humains().length >= 2 ? 15 : 26) + [7, 0, -4][E.difficulte];
        e.t = +(e.t + dt).toFixed(2); if (e.t >= per) { e.t = 0; e.n++; e.code = String(Math.floor(E.hasard() * 10000)).padStart(4, '0'); E.son('volets', -2.3, -25.3, 1); }
        /* un robot peut taper le code que lui dicte un humain posté à la vitre */
        const fen = E.humains().some(h => E.dans(h, -9.2, -26, 3.2, 4)), bot = E.joueurs().find(b => b.bot && E.proche(b, 'a_digicode', 1.7));
        if (fen && bot) { e.bot = +(e.bot + dt).toFixed(2); if (e.bot > 2.5) { e.ok = 1; E.sousTitre('« ' + e.code.split('').join(' – ') + '… c’est bon, je l’ai tapé ! »', 'Robot', 4); E.son('bon', -1.8, -21.7, 1); this._ouvert(E); } } else e.bot = 0; },
      _ouvert(E) { E.son('verrou', -2, -23, 1.2); E.message(null, 'Le digicode clignote vert. La porte blindée de la chambre 13 se déverrouille dans un claquement sourd.', '#ffd166'); E.objectif('Entrez dans la chambre 13 et brisez le sceau de la Lune'); },
      interagir(E, j, cible, a) { const e = E.etat; if (a.v == null || a.v === 'lu') return; if (e.ok) { E.message(j, 'La porte est déjà ouverte.'); return; }
        if (!E.resolue('a_projecteur')) { E.refuser(j, 'Le digicode bipe, mais rien ne se passe. Quelque chose, dans la chambre, est encore caché derrière un volet.'); return; }
        if (String(a.v) === e.code) { e.ok = 1; E.son('bon', -1.8, -21.7, 1); this._ouvert(E); }
        else { E.refuser(j, 'Code refusé. Une sonnerie stridente déchire le silence des archives.'); E.son('alerte', -1.8, -21.7, 1); E.bruit(-1.8, -21.7, 16); } },
      aideBot(E, bot) { const e = E.etat; if (e.ok || !E.resolue('a_projecteur')) return null;
        const hDigi = E.humains().some(h => E.proche(h, 'a_digicode', 2.6)), hFen = E.humains().some(h => E.dans(h, -9.2, -26, 3.2, 4));
        if (hDigi) { if (E.dans(bot, -8.6, -25.2, 2.4, 2.4)) return { dire: 'Je vois le tableau ! ' + e.code.split('').join(' – ') + ' !' }; return { aller: [-7.2, -24] }; }
        if (hFen) return { aller: [-1.2, -21.7] };
        return { dire: 'Il faut quelqu’un à la vitre de la salle de visionnage et quelqu’un au digicode des archives.' }; },
      resolue: e => !!e.ok });
    /* 7) le sceau de la Lune (sceau A) */
    c.enigme({ id: 'a_lune', nom: 'Le sceau de la Lune', sceau: 'A', etat: { ok: 0 },
      solution: () => 'Ouvrir la chambre 13 puis utiliser le reliquaire',
      interagir(E, j, cible) { const e = E.etat; if (e.ok) { E.message(j, 'La cire est brisée. Il ne reste qu’un reliquaire vide.'); return; }
        e.ok = 1; E.donner(j, 'sceau_lune'); E.son('sceau', -4, -27.3, 1.5); E.son('cri', -4.6, -21, 1); E.effet('lumieres', 4); E.effet('secousse', 1); E.flag('a_fige_cel', 1);
        E.message(null, 'Le sceau de la Lune se fend entre vos doigts. Très loin, dans le hall, un disque de cire tombe de la grande grille.', '#ffd166');
        E.objectif('Le sceau de la Lune est brisé. Sortez des archives, vite !');
        if (!E.docteur.actif()) E.docteur.activer(true); E.docteur.apparaitre(16.2, -8); E.apres(.5, E2 => E2.docteur.alerter(-1.2, -22.5));
        E.apres(2, E2 => E2.sousTitre('Quelque chose a bougé, dans le coin de la chambre. Et des pas lourds viennent de l’entrée des archives.', '', 5)); },
      resolue: e => !!e.ok });
  },

  demarrer(E) { },

  avancer(E, dt) {
    /* première entrée dans l'aile A */
    if (!E.flag('a_entree') && E.humains().some(j => E.dans(j, 10, -5, 12, 10))) { E.flag('a_entree', 1); E.objectif('Aile A : fouillez l’administration — trouvez comment entrer dans le bureau du directeur'); }
    if (E.flag('a_entree') === 1 && E.resolue('a_ruban')) { E.flag('a_entree', 2); E.objectif('Le bureau du directeur est ouvert. Que cachait le docteur ?'); }
  },

  /* ------------------------------ client : décor animé ------------------------------ */
  preparer(R) {
    const T = R.THREE, P = window.PAV13, A = this._a = {}, G = (x, z) => R.g('aileA', x, z);
    if (P) P.remplacer(R, ['aileA']);
    const D = R.M.zones.find(z => z.id === 'aileA')?.donnees || {}; A.D = D;
    const tex = (w, h, f) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.userData = { canvas: c }; return t; };
    /* l'écran de projection */
    const [ex, ez] = G(-25.8, -24); A.ecranTex = tex(512, 300, (c, w, h) => { c.fillStyle = '#0b0b0b'; c.fillRect(0, 0, w, h); });
    A.ecran = new T.Mesh(new T.PlaneGeometry(5, 2.9), new T.MeshStandardMaterial({ map: A.ecranTex, roughness: .9, emissive: 0xffffff, emissiveMap: A.ecranTex, emissiveIntensity: 0 }));
    A.ecran.position.set(ex, 1.95, ez); A.ecran.rotation.y = PI / 2; R.scene.add(A.ecran);
    const cad = new T.MeshStandardMaterial({ color: 0x151515, roughness: .6 }); for (const [w, h, dy, dz] of [[5.2, .08, 1.47, 0], [5.2, .08, -1.47, 0], [.08, 3, 0, 2.6], [.08, 3, 0, -2.6]]) { const b = new T.Mesh(new T.BoxGeometry(.05, h, w > 1 ? w : .08), cad); b.position.set(ex + .01, 1.95 + dy, ez + dz); R.scene.add(b); }
    /* la lumière du projecteur */
    const [px, pz] = G(-11.25, -24); A.spot = new T.SpotLight(0xfff0d8, 0, 17, .2, .5, 1); A.spot.position.set(px, 1.12, pz); A.spot.target.position.set(ex, 1.95, ez); R.scene.add(A.spot); R.scene.add(A.spot.target);
    A.faisceau = new T.Mesh(new T.ConeGeometry(1.5, 14.4, 16, 1, true), new T.MeshBasicMaterial({ color: 0xfff0d0, transparent: true, opacity: .045, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }));
    A.faisceau.position.set((px + ex) / 2, 1.5, pz); A.faisceau.rotation.z = -PI / 2; A.faisceau.rotation.x = 0; A.faisceau.visible = false; R.scene.add(A.faisceau);
    A.fantome = P ? P.silhouette(T, '#030303') : new T.Group(); const [fx, fz] = G(-23.6, -24); A.fantome.position.set(fx, 0, fz); A.fantome.visible = false; R.scene.add(A.fantome);
    /* le volet d'acier devant la vitre */
    const [vx, vz] = G(-6.24, -24); A.volet = new T.Mesh(new T.BoxGeometry(.05, 1.32, 1.86), new T.MeshStandardMaterial({ color: 0x4a4e50, roughness: .45, metalness: .8 })); A.volet.position.set(vx, 1.66, vz); A.volet.castShadow = true; R.scene.add(A.volet);
    for (let i = 0; i < 6; i++) { const l = new T.Mesh(new T.BoxGeometry(.06, .02, 1.86), new T.MeshStandardMaterial({ color: 0x2a2c2e, roughness: .5, metalness: .7 })); l.position.set(-.01, -.55 + i * .22, 0); A.volet.add(l); }
    /* le tableau à volets (le code), dans la chambre 13, face à la vitre */
    const [bx, bz] = G(-2.17, -25.3); A.tabTex = tex(384, 160, (c, w, h) => { c.fillStyle = '#101010'; c.fillRect(0, 0, w, h); });
    A.tab = new T.Mesh(new T.PlaneGeometry(1.1, .46), new T.MeshStandardMaterial({ map: A.tabTex, roughness: .6, emissive: 0xffffff, emissiveMap: A.tabTex, emissiveIntensity: .35 })); A.tab.position.set(bx, 1.7, bz); A.tab.rotation.y = -PI / 2; R.scene.add(A.tab);
    const cadre = new T.Mesh(new T.BoxGeometry(.06, .56, 1.2), new T.MeshStandardMaterial({ color: 0x222222, roughness: .5, metalness: .5 })); cadre.position.set(bx + .035, 1.7, bz); R.scene.add(cadre);
    /* fenêtres (lune) du bureau du directeur et de la salle du conseil */
    const vit = new T.MeshBasicMaterial({ color: 0x34465e }), bar = new T.MeshStandardMaterial({ color: 0x111111, roughness: .6 });
    const fenetre = (x, z, ry) => { const [gx, gz] = G(x, z); const g = new T.Group(); g.position.set(gx, 1.9, gz); g.rotation.y = ry; R.scene.add(g); const v = new T.Mesh(new T.PlaneGeometry(1.2, 1.5), vit); g.add(v); for (const k of [-.4, 0, .4]) { const b = new T.Mesh(new T.BoxGeometry(.04, 1.5, .04), bar); b.position.x = k; g.add(b); } const b2 = new T.Mesh(new T.BoxGeometry(1.2, .04, .04), bar); g.add(b2);
      const s = new T.SpotLight(0x7c96c8, 1.6, 9, .55, .8, 1.3); s.position.set(gx, 2.4, gz); const dir = new T.Vector3(0, -1.6, 1).applyAxisAngle(new T.Vector3(0, 1, 0), ry); s.target.position.set(gx + dir.x * 3, .1, gz + dir.z * 3); R.scene.add(s); R.scene.add(s.target); };
    fenetre(-3.83, 8.5, PI / 2); fenetre(16, 23.83, PI);
    /* chaises de la salle du conseil (pour l'événement) */
    A.chaises = []; for (let i = 0; i < (D.nChaises || 13); i++) { const o = R.obj('a_chaise_' + i); if (o) A.chaises.push({ o, a0: o.rotation.y }); }
    A.meuble = R.obj('a_meuble'); A.etagere = R.obj('a_etagere_secrete'); if (A.etagere) A.etagere.userData.x0 = A.etagere.position.x;
    A.coffre = R.obj('a_coffre'); A.projo = R.obj('a_projo'); A.reliq = R.obj('a_reliquaire'); A.machine = R.obj('a_machine');
    A.reflet = P ? P.silhouette(T, '#060606', .85) : new T.Group(); A.reflet.visible = false; R.scene.add(A.reflet);
  },

  rendu(R, dt) {
    const A = this._a; if (!A) return; const P = window.PAV13, t = R.t, D = A.D;
    const dep = f => P ? P.depuis(R, f) : (R.flag(f) ? 0 : -1);
    /* la machine à écrire qui tape toute seule */
    const ms = dep('a_machine_seule'); if (A.machine) { if (A.machine.userData.x0 === undefined) A.machine.userData.x0 = A.machine.position.x; A.machine.position.x = A.machine.userData.x0 + (ms >= 0 && ms < 2.5 ? Math.sin(t * 60) * .004 : 0); }
    /* les chaises du conseil se tournent vers la porte */
    const ch = dep('a_chaises'); if (ch >= 0) { const [dx, dz] = R.g('aileA', 16, 14); for (const c of A.chaises) { const cible = Math.atan2(-(dx - c.o.position.x), -(dz - c.o.position.z)) + PI; c.o.rotation.y = ch < .05 ? c.a0 : cible; } }
    /* le meuble de classement : tiroirs pleins / ouverts, étagère secrète qui glisse */
    const ec = R.etat('a_classement'); if (A.meuble && ec) for (let i = 0; i < 5; i++) { const tr = A.meuble.getObjectByName('t' + i); if (!tr) continue; const plein = ec.s?.[i] >= 0 || !!ec.ok; const cz = plein && !ec.ok ? -.47 : -.29; tr.position.z += (cz - tr.position.z) * Math.min(1, dt * 8); const d = tr.getObjectByName('dossier'); if (d) d.visible = plein; }
    if (A.etagere && R.resolue('a_classement')) A.etagere.position.x += ((A.etagere.userData.x0 + 1.25) - A.etagere.position.x) * Math.min(1, dt * .9);
    /* le coffre s'ouvre */
    if (A.coffre && R.resolue('a_coffre')) { const p = A.coffre.getObjectByName('porte'); if (p) p.rotation.y += (-1.9 - p.rotation.y) * Math.min(1, dt * 2); }
    /* le projecteur et l'écran */
    const ep = R.etat('a_projecteur') || {}; const car = A.projo?.getObjectByName('carrousel'); if (car) { car.visible = !!ep.ins; if (ep.ins) car.rotation.y += ((-(ep.d || 0) / 12 * PI * 2) - car.rotation.y) * Math.min(1, dt * 6); }
    if (A.spot) { const on = !!ep.ins; A.spot.intensity = on ? 7 + Math.sin(t * 50) * .25 : 0; A.faisceau.visible = on; A.ecran.material.emissiveIntensity = on ? .55 : 0; }
    const cle = ep.ins ? 'd' + ep.d + '_' + (R.joueurs().length) : 'off'; if (A.ecranCle !== cle) { A.ecranCle = cle; A.dDepuis = t; this._diapo(A.ecranTex, ep.ins ? D.diapos?.[ep.d] : null, R); }
    const ty = ep.ins ? D.diapos?.[ep.d] : null; if (A.fantome) A.fantome.visible = ty === 'blanche' && t - A.dDepuis > .25 && t - A.dDepuis < 1.6;
    /* le volet remonte */
    if (A.volet) { const cible = R.resolue('a_projecteur') ? 3.05 : 1.66; A.volet.position.y += (cible - A.volet.position.y) * Math.min(1, dt * .8); }
    /* le tableau à volets : affiche le code courant */
    const ev = R.etat('a_vitre') || {}; const code = ev.ok ? '----' : (ev.code || '0000'); if (A.tabCode !== code) { const anc = A.tabCode; A.tabCode = code; A.tabT = t; A.tabAnc = anc || code; }
    if (A.tabTex) { const k = Math.min(1, (t - (A.tabT || 0)) / .5); if (k < 1 || !A.tabFait) { A.tabFait = k >= 1; const c = A.tabTex.userData.canvas.getContext('2d'), w = 384, h = 160; c.fillStyle = '#0c0c0c'; c.fillRect(0, 0, w, h);
      for (let i = 0; i < 4; i++) { const x = 14 + i * 92; c.fillStyle = '#1c1c1c'; c.fillRect(x, 14, 80, 132); const ch2 = k < 1 && Math.random() < .7 ? String(Math.floor(Math.random() * 10)) : code[i]; c.fillStyle = ev.ok ? '#3a6a3a' : '#f2ead6'; c.font = 'bold 110px "Courier New", monospace'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch2, x + 40, 84); c.fillStyle = '#000'; c.fillRect(x, 79, 80, 3); }
      A.tabTex.needsUpdate = true; } }
    /* le reliquaire : bougies, cire brisée */
    if (A.reliq) { const br = R.resolue('a_lune'); const ci = A.reliq.getObjectByName('cire'); if (ci) { ci.visible = !br; } A.reliq.traverse(o => { if (o.name === 'flamme') { o.visible = !br || Math.random() < .02; o.scale.setScalar(.8 + Math.random() * .4); } }); }
    /* le reflet derrière soi, dans le miroir des toilettes */
    const mi = dep('a_miroir'), moi = R.moi(); if (A.reflet) { const on = mi >= 0 && mi < .9 && moi; A.reflet.visible = !!on; if (on) { A.reflet.position.set(moi.x + Math.sin(moi.a) * 1.1, 0, moi.z + Math.cos(moi.a) * 1.1); A.reflet.rotation.y = moi.a; } }
  },

  /* dessine une diapositive dans la texture de l'écran */
  _diapo(tx, ty, R) { const cv = tx.userData.canvas, c = cv.getContext('2d'), w = cv.width, h = cv.height, P = window.PAV13, D = this._a.D;
    const fond = (col) => { c.fillStyle = col; c.fillRect(0, 0, w, h); const g = c.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * .7); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,.55)'); c.fillStyle = g; c.fillRect(0, 0, w, h); };
    const titre = (t, y = 34, col = '#1a1410', s = 24) => { c.fillStyle = col; c.font = 'bold ' + s + 'px Georgia, serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, w / 2, y); };
    const bonhomme = (x, y, s, col) => { c.fillStyle = col; c.beginPath(); c.arc(x, y - 52 * s, 13 * s, 0, 2 * PI); c.fill(); c.fillRect(x - 15 * s, y - 38 * s, 30 * s, 50 * s); c.fillRect(x - 12 * s, y + 10 * s, 9 * s, 30 * s); c.fillRect(x + 3 * s, y + 10 * s, 9 * s, 30 * s); };
    if (!ty) { c.fillStyle = '#070707'; c.fillRect(0, 0, w, h); tx.needsUpdate = true; return; }
    if (ty === 'lune') { fond('#d9cfae'); titre('PROTOCOLE LUNE — séquence d’éveil'); for (let i = 0; i < 4; i++) { const x = 80 + i * 117; if (P) P.lune(c, x, 150, 42, D.lune[i]); c.fillStyle = '#3a2a20'; c.font = '20px Georgia'; c.textAlign = 'center'; c.fillText(String(i + 1), x, 214); if (i < 3) { c.fillText('→', x + 58, 150); } } titre('Planche ' + ((D.diapos || []).indexOf('lune') + 1) + '. À reproduire sur le volet d’observation.', 262, '#5a1a10', 17); }
    else if (ty === 'vous') { fond('#cfc6a8'); titre('ADMISSIONS DE CETTE NUIT'); const n = Math.max(1, R.joueurs().length) + 1; for (let i = 0; i < n; i++) bonhomme(w / 2 + (i - (n - 1) / 2) * 70, 190, 1.1, i === n - 1 ? '#000' : '#3a3026'); titre('Un de trop. Comptez-vous.', 270, '#6a0a0a', 18); }
    else if (ty === 'blanche') { c.fillStyle = '#f4f1e8'; c.fillRect(0, 0, w, h); }
    else if (ty === 'texte1') { fond('#141010'); titre('NE REGARDEZ PAS DERRIÈRE VOUS', h / 2, '#e8dcc8', 28); }
    else if (ty === 'texte2') { fond('#141010'); titre('IL Y A QUELQU’UN DE PLUS DANS LA SALLE', h / 2, '#e8dcc8', 22); }
    else { const k = +ty.slice(1); const L = [['Sujet 9 — quatorzième nuit sans sommeil.', 'lit'], ['Séance d’immobilité : 6 h 12 min. Aucun clignement.', 'oeil'], ['« Le plafond respire », affirme le sujet 4.', 'plafond'], ['Sujet 4 : se déplace uniquement quand on ne le regarde pas.', 'fige'], ['Chambre 13. Température relevée : 4 °C.', 'porte'], ['Ils ne dorment plus. Ils attendent.', 'groupe'], ['Autoportrait du docteur, 1986.', 'masque']][k] || ['…', 'oeil'];
      fond('#d4cab0'); titre(L[0], 270, '#2a1a12', 17); c.strokeStyle = '#2a2018'; c.fillStyle = '#2a2018'; c.lineWidth = 4;
      if (L[1] === 'lit') { c.strokeRect(120, 120, 270, 70); bonhomme(255, 140, .7, '#2a2018'); }
      else if (L[1] === 'oeil') { c.beginPath(); c.ellipse(256, 130, 120, 55, 0, 0, 2 * PI); c.stroke(); c.beginPath(); c.arc(256, 130, 38, 0, 2 * PI); c.fill(); c.fillStyle = '#d4cab0'; c.beginPath(); c.arc(266, 120, 8, 0, 2 * PI); c.fill(); }
      else if (L[1] === 'plafond') { for (let i = 0; i < 6; i++) { c.beginPath(); c.moveTo(60, 70 + i * 26); c.bezierCurveTo(200, 50 + i * 30, 320, 100 + i * 20, 450, 70 + i * 26); c.stroke(); } }
      else if (L[1] === 'fige') { bonhomme(150, 200, 1.2, '#2a2018'); bonhomme(260, 200, 1.2, '#2a2018'); bonhomme(330, 200, 1.4, '#000'); c.font = '18px Georgia'; c.fillText('t = 0 s', 150, 70); c.fillText('t = 1 s', 330, 70); }
      else if (L[1] === 'porte') { c.strokeRect(196, 60, 120, 180); c.font = 'bold 50px Georgia'; c.textAlign = 'center'; c.fillText('13', 256, 150); }
      else if (L[1] === 'groupe') { for (let i = 0; i < 7; i++) bonhomme(80 + i * 58, 210, .9, '#2a2018'); }
      else { c.beginPath(); c.ellipse(256, 140, 75, 95, 0, 0, 2 * PI); c.fill(); c.fillStyle = '#9fb3ae'; c.fillRect(196, 150, 120, 60); c.strokeStyle = '#111'; for (let i = -3; i <= 3; i++) { c.beginPath(); c.moveTo(256 + i * 16 - 5, 172); c.lineTo(256 + i * 16 + 5, 188); c.stroke(); } c.fillStyle = '#d8d0b0'; c.beginPath(); c.arc(228, 115, 6, 0, 2 * PI); c.arc(284, 115, 6, 0, 2 * PI); c.fill(); } }
    tx.needsUpdate = true; },
});
}
