/* Sillon — tutos : visite de bienvenue, un tuto par mode, recettes, astuces « ? », glossaire, page Tutos */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h;
  const T = SL.Tutos = { cur: null };
  const LS = 'sillon-tutos';

  /* ---------- progression (localStorage, facultatif) ---------- */
  function charger() { try { return JSON.parse(localStorage.getItem(LS)) || {}; } catch (e) { return {}; } }
  function sauver() { try { localStorage.setItem(LS, JSON.stringify(T.state)); } catch (e) { } }
  T.state = charger(); if (!T.state.done) T.state.done = {};

  /* ---------- petits outils pour écrire les étapes ---------- */
  const $ = s => document.querySelector(s);
  const texte = (sel, txt) => () => SL.$$(sel).find(e => e.textContent.includes(txt) && e.getClientRects().length);
  const parent = (sel, up) => () => { const e = $(sel); return e && e.closest(up); };
  const regle = () => { const z = $('.tl-zone'); if (!z || !z.getClientRects().length) return null; const r = z.getBoundingClientRect(); return { x: r.left, y: r.top, w: Math.min(r.width, 900), h: 30, rect: true, el: z }; };
  const nPistes = () => SL.P.tracks.length;
  const nRes = v => SL.$$('#v-' + v + ' .res').length;
  const sigFx = () => JSON.stringify([SL.P.master.fx, SL.P.tracks.map(t => t.fx)]);
  const sigMute = () => JSON.stringify(SL.P.tracks.map(t => t.mute));
  const nClips = () => SL.P.tracks.reduce((a, t) => a + t.clips.length, 0);
  const nFxClips = () => { const t = SL.P.tracks.find(t => t.nom === 'FX transitions'); return t ? t.clips.length : 0; };
  const nSeq = () => SL.Sampler.seq.reduce((a, r) => a + r.filter(Boolean).length, 0);
  const choisirSon = () => { const a = Array.from(SL.src.values()); const s = a.find(s => s.meta.origine === 'import') || a.find(s => s.meta.mix) || a[0]; return s ? { src: s.id } : undefined; };
  const sonBatterie = () => { const a = Array.from(SL.src.values()); const s = a.find(s => s.meta.origine === 'import') || a.find(s => s.meta.demo && s.meta.demo.stem === 0) || a[0]; return s ? { src: s.id } : undefined; };
  async function demo() { if (!SL.P.tracks.some(t => t.clips.length)) await SL.loadDemo('A'); }
  async function transition() { await demo(); const T = SL.Transition; if (!(SL.src.get(T.idA) && SL.src.get(T.idB))) await T.loadDemo(); for (let k = 0; k < 80 && !T.plan; k++) await SL.wait(150); }
  async function platines() { await demo(); for (let k = 0; k < 60 && !(SL.DJ.decks[0].src && SL.DJ.decks[1].src && SL.DJ.decks[1].bpm); k++) { if (k === 2 && !SL.DJ.decks[0].src) SL.DJ.autoLoad(true); await SL.wait(150); } }
  async function decoupe() { for (let k = 0; k < 40 && SL.Sampler.slices.length < 4; k++) await SL.wait(150); }
  const jouer = { cible: '#tPlay', titre: 'Écoute le résultat', texte: 'Appuie sur ▶ (ou Espace) pour écouter.', ok: () => SL.E.playing, act: 'click' };
  const muet = { vue: 'studio', cible: '.th .mini.m', titre: 'Compare avec l\'original', texte: 'Le bouton M rend une piste muette : coupe l\'original pour n\'entendre que ta nouvelle version.', snap: sigMute, ok: s => sigMute() !== s, act: 'click' };

  /* =====================================================================
     LES TUTOS
     ===================================================================== */
  const TUTOS = [
    { id: 'bienvenue', type: 'visite', ico: '👋', nom: 'Visite de bienvenue', desc: 'Les 5 gestes de base en 30 secondes.', steps: [
      { vue: 'studio', prep: demo, cible: '#tPlay', titre: 'Lance la musique', texte: 'Bienvenue dans Sillon ! Appuie sur ▶ (ou la barre Espace) pour écouter la démo. Tout le son est fabriqué par l\'appli.', ok: () => SL.E.playing, act: 'click' },
      { cible: '.th .mini.m', titre: 'Coupe une piste', texte: 'Chaque ligne est une piste : batterie, basse, voix… Le bouton M la rend muette. Essaie !', snap: sigMute, ok: s => sigMute() !== s, act: 'click' },
      { cible: '.th .mini.fx', titre: 'Ouvre les effets', texte: 'Le bouton FX d\'une piste ouvre ses effets.', ok: () => SL.vue === 'effets', act: 'click' },
      { vue: 'effets', cible: texte('.fx-head .btn', 'Ajouter'), titre: 'Ajoute un effet', texte: 'Choisis un effet dans la liste, par exemple « Réverbération ». Ensuite tu pourras tourner ses boutons.', snap: sigFx, ok: s => sigFx() !== s, act: 'menu' },
      { cible: '#btnSurprise', titre: 'Remix surprise', texte: 'Le dé 🎲 invente un remix complet au hasard. Pas convaincu ? Ctrl+Z (ou ↶) pour revenir.', snap: () => SL.nSurprise || 0, ok: s => (SL.nSurprise || 0) > s, act: 'click' },
      { cible: '#btnExport', titre: 'Exporte ton remix', texte: 'Quand ça te plaît, « Exporter » crée un fichier WAV à garder ou partager.', ok: () => !!$('.modal'), act: 'click' }],
      fin: 'Tu connais l\'essentiel ! Il y a un tuto pour chaque mode et des recettes toutes prêtes dans l\'onglet « Tutos ».' },

    /* ---------- un tuto par mode ---------- */
    { id: 'vue-studio', type: 'vue', vue: 'studio', ico: '🎚', nom: 'Studio multipiste', desc: 'Clips, coupes, boucle, automation.', prep: demo, steps: [
      { vue: 'studio', cible: '.tl-zone', titre: 'La timeline', texte: 'Le temps avance de gauche à droite. Chaque rectangle coloré est un clip (un bout de son) et les numéros en haut sont les mesures.' },
      { cible: '.tl-zone', titre: 'Sélectionne un clip', texte: 'Clique sur un clip : il s\'entoure de blanc et ses réglages s\'affichent dans l\'Inspecteur, en bas.', ok: () => SL.Studio.sel.size > 0, act: 'clip' },
      { prep: async () => { if (SL.E.pos() < 0.5) SL.E.seek(SL.bar() * 2); }, cible: '#inspect', titre: 'Coupe-le en deux', texte: 'Appuie sur S (ou « Couper ») : le clip est coupé à la tête de lecture, le trait rose.', snap: nClips, ok: s => nClips() > s, act: { key: 's' } },
      { cible: '#undo', titre: 'Annuler', texte: 'Une erreur ? Cette flèche (ou Ctrl+Z) annule la dernière action. Essaie.', snap: () => SL.nUndo || 0, ok: s => (SL.nUndo || 0) > s, act: 'click' },
      { prep: async () => { SL.P.loop.on = false; SL.Studio.redraw(); }, cible: regle, titre: 'Crée une boucle', texte: 'Glisse sur la règle (la bande des numéros) pour choisir une zone qui se répète en boucle.', snap: () => JSON.stringify(SL.P.loop), ok: s => SL.P.loop.on && JSON.stringify(SL.P.loop) !== s, act: 'regle' },
      { cible: '.th .mini.a', titre: 'L\'automation', texte: 'Le bouton A ouvre une ligne où tu dessines des points : le volume ou le filtre bougent tout seuls pendant la lecture.', snap: () => SL.P.tracks.filter(t => t.auto.show).length, ok: s => SL.P.tracks.filter(t => t.auto.show).length !== s, act: 'click' },
      Object.assign({}, jouer, { texte: 'Lance la lecture : la boucle tourne en rond. La touche L coupe ou remet la boucle.' }),
      { cible: texte('.st-bar .btn', 'Importer'), titre: 'Tes propres sons', texte: 'Importe tes mp3, wav, m4a… (ou glisse-les sur la page). Ils restent sur ton appareil, rien n\'est envoyé.' }] },
    { id: 'vue-effets', type: 'vue', vue: 'effets', ico: '🎛', nom: 'Effets', desc: 'Préréglages, boutons, ordre de la chaîne.', prep: demo, steps: [
      { vue: 'effets', cible: '.fx-cibles', titre: 'Choisis une piste', texte: 'Chaque piste a ses propres effets. « Master » agit sur tout le morceau. Clique sur une autre piste.', snap: () => SL.Effets.cible, ok: s => SL.Effets.cible !== s, act: { click: '.fx-ci:nth-child(2)' } },
      { cible: texte('.fx-head .btn', 'Préréglages'), titre: 'Un préréglage', texte: 'Plusieurs effets d\'un coup, déjà réglés : Radio vintage, Lo-fi, Écho dub… Choisis-en un.', snap: sigFx, ok: s => sigFx() !== s, act: 'menu' },
      { cible: '.fx-card[data-id] .knob', titre: 'Tourne un bouton', texte: 'Glisse vers le haut ou le bas sur un bouton (ou utilise la molette). Double-clic = valeur par défaut.', snap: sigFx, ok: s => sigFx() !== s, act: 'knob' },
      { cible: '.fx-card[data-id] .pwr', titre: 'Avec ou sans', texte: 'Le bouton ⏻ éteint l\'effet : pratique pour comparer.', snap: sigFx, ok: s => sigFx() !== s, act: 'click' },
      { cible: '.fx-card[data-id] .grip', titre: 'L\'ordre compte', texte: 'Le son traverse les effets de gauche à droite. Attrape la poignée ⋮⋮ pour changer leur ordre.' },
      { cible: '.fx-ci.master', titre: 'Le master', texte: 'Le Master, c\'est la sortie finale : un effet ici s\'applique à tout le morceau.', ok: () => SL.Effets.cible === 'master', act: 'click' }] },
    { id: 'vue-vitesse', type: 'vue', vue: 'vitesse', ico: '⏩', nom: 'Vitesse & tonalité', desc: 'Nightcore, ralenti, changement de hauteur.', prep: demo, steps: [
      { vue: 'vitesse', ctx: choisirSon, cible: '#v-vitesse .pick', titre: 'Choisis un son', texte: 'Prends un de tes sons importés, ou le mix de la démo.' },
      { cible: '#v-vitesse .preset[data-p="nightcore"]', titre: 'Essaie « Nightcore »', texte: 'Un clic : plus rapide et plus aigu, comme un vinyle accéléré. Le résultat se joue tout seul.', snap: () => nRes('vitesse'), ok: s => nRes('vitesse') > s, act: 'click' },
      { cible: '#v-vitesse .res .btn.plein', titre: 'Mets-le dans le studio', texte: '« ＋ Nouvelle piste » ajoute ce résultat à ton projet.', snap: nPistes, ok: s => nPistes() > s, act: 'click' },
      { cible: '#v-vitesse .slider', titre: 'Réglage fin', texte: 'Ce curseur change le tempo SANS changer la hauteur (c\'est l\'étirement temporel).', snap: () => SL.Outils.vitesseState.tempo, ok: s => SL.Outils.vitesseState.tempo !== s, act: 'range' },
      { cible: '#v-vitesse .tog', titre: 'Mode vinyle', texte: 'Activé, la vitesse et la hauteur bougent ensemble, comme quand on accélère un disque.', snap: () => SL.Outils.vitesseState.linked, ok: s => SL.Outils.vitesseState.linked !== s, act: 'click' }] },
    { id: 'vue-analyse', type: 'vue', vue: 'analyse', ico: '📈', nom: 'BPM & tonalité', desc: 'Trouver le tempo et la tonalité d\'un morceau.', prep: demo, steps: [
      { vue: 'analyse', ctx: choisirSon, cible: '#v-analyse .pick', titre: 'Choisis un morceau', texte: 'L\'analyse marche sur n\'importe quel son de ta bibliothèque.' },
      { cible: texte('#v-analyse .btn', 'Analyser'), titre: 'Lance l\'analyse', texte: 'Sillon écoute le morceau et trouve son tempo (BPM) et sa tonalité.', snap: () => SL.Outils.nAna || 0, ok: s => (SL.Outils.nAna || 0) > s, act: 'click' },
      { cible: parent('#anaBpm', '.panel'), titre: 'Le tempo', texte: 'BPM = battements par minute. Si le résultat est le double ou la moitié du vrai tempo, corrige avec ÷2 ou ×2.' },
      { cible: parent('#anaKey', '.panel'), titre: 'La tonalité', texte: 'C\'est la « couleur » des notes. Le code Camelot (ex. 8A) aide à trouver des morceaux qui vont bien ensemble : même numéro, ou ±1.' },
      { cible: texte('#v-analyse .btn', 'Caler sur le projet'), titre: 'Caler sur le projet', texte: 'Ce bouton étire le son pour qu\'il ait pile le tempo du projet, sans changer sa hauteur.' }] },
    { id: 'vue-mashup', type: 'vue', vue: 'mashup', ico: '⚗', nom: 'Mashup', desc: 'Mélanger deux morceaux qui n\'ont rien à voir.', prep: demo, steps: [
      { vue: 'mashup', cible: texte('#v-mashup .btn', 'Charger les 2 démos'), titre: 'Deux morceaux', texte: 'Choisis A et B dans les listes, ou charge les deux démos pour essayer.', ok: () => Array.from(SL.src.values()).filter(s => s.meta.mix).length >= 2, act: 'click' },
      { cible: '#v-mashup .mu-grid', titre: 'Quelle partie ?', texte: 'Le grand classique : l\'instrumental de A avec la voix de B. Change « Partie » si tu veux autre chose.' },
      { cible: '#v-mashup .compat', titre: 'Ça va ensemble ?', texte: 'Sillon calcule le tempo final et vérifie si les tonalités s\'accordent (★). Garde « Transposer B » activé.' },
      { cible: texte('#v-mashup .btn', 'Créer le mashup'), titre: 'Crée-le !', texte: 'Sillon sépare, étire, transpose et cale les deux morceaux, puis t\'emmène dans le studio.', snap: () => SL.Mashup.nCreate || 0, ok: s => (SL.Mashup.nCreate || 0) > s, act: 'click' },
      jouer] },
    { id: 'vue-dj', type: 'vue', vue: 'dj', ico: '🎧', nom: 'Platines DJ', desc: 'Sync, crossfader, scratch, boucles, enregistrement.', prep: platines, steps: [
      { vue: 'dj', cible: '.dj-deck.dA .dk-btn.play', titre: 'Lance la platine A', texte: 'Chaque platine joue un morceau. Appuie sur ▶.', ok: () => SL.DJ.decks[0].play, act: 'click' },
      { cible: '.dj-deck.dB .dk-btn.play', titre: 'Lance la platine B', texte: 'Les deux jouent en même temps… mais pas au même tempo : ça sonne faux.', ok: () => SL.DJ.decks[1].play, act: 'click' },
      { cible: '.dj-deck.dB .dk-btn.sync', titre: 'SYNC', texte: 'SYNC accélère ou ralentit B pour qu\'il batte au même rythme que A.', snap: () => SL.DJ.nSync || 0, ok: s => (SL.DJ.nSync || 0) > s, act: 'click' },
      { cible: '.xf', titre: 'Le crossfader', texte: 'Glisse-le de A vers B pour passer d\'un morceau à l\'autre en douceur.', snap: () => SL.DJ.xf, ok: s => Math.abs(SL.DJ.xf - s) > 0.15, act: 'xf' },
      { cible: '.dj-deck.dA .dk-jog', titre: 'Scratch !', texte: 'Attrape la platine et fais-la tourner d\'avant en arrière. Le bord extérieur pousse doucement le tempo.', snap: () => SL.DJ.nJog || 0, ok: s => (SL.DJ.nJog || 0) > s, act: 'jog' },
      { cible: '.dj-deck.dA .lps', titre: 'Les boucles', texte: 'Un chiffre = une boucle de N temps. Reclique dessus pour en sortir.', snap: () => JSON.stringify(SL.DJ.decks.map(d => d.loop)), ok: s => JSON.stringify(SL.DJ.decks.map(d => d.loop)) !== s, act: { click: '.dj-deck.dA .lp:nth-child(3)' } },
      { cible: '.dj-mixer', titre: 'La table de mixage', texte: 'KILL coupe complètement les graves, médiums ou aigus. Le bouton Filtre étouffe (à gauche) ou amincit (à droite) le son.' },
      { cible: '#djRec', titre: 'Enregistre ton mix', texte: 'Clique pour enregistrer, reclique pour arrêter : le mix arrive dans ta bibliothèque.', snap: () => SL.DJ.lastRec, ok: s => !!SL.DJ.rec || SL.DJ.lastRec !== s, act: 'click' }] },
    { id: 'vue-transition', type: 'vue', vue: 'transition', ico: '🔀', nom: 'Transition DJ', desc: 'Passer d\'un morceau à l\'autre sans casser le rythme.', prep: transition, steps: [
      { vue: 'transition', cible: '#v-transition .mu-grid', titre: 'A puis B', texte: 'A, c\'est le morceau qui joue. B, celui qui arrive. Tes morceaux importés apparaissent dans les listes ; ici c\'est la démo.' },
      { cible: '#v-transition .tr-a', titre: 'Où quitter A ?', texte: 'Sillon a choisi la fin d\'une phrase, juste avant un petit silence (la bande jaune). Essaie « Point suivant ›» ou clique sur la forme d\'onde.', snap: () => SL.Transition.exit, ok: s => SL.Transition.exit !== s, act: 'click' },
      { cible: '#v-transition .tr-b', titre: 'Où faire entrer B ?', texte: 'Les petits triangles sont des « hits » : un gros coup juste après un silence. B démarre pile dessus, là où la mesure suivante de A aurait commencé.' },
      { cible: '#v-transition .tr-time', titre: 'La transition', texte: 'En haut A, en dessous B, et en couleur les effets : filtre, écho, réverb inversée, montée, impact. Le trait rose, c\'est le hit.' },
      { cible: '#trEcoute', titre: 'Écoute !', texte: '« Écouter la transition » joue 8 secondes avant et 8 secondes après le hit.', snap: () => SL.Transition.nEcoute || 0, ok: s => (SL.Transition.nEcoute || 0) > s, act: 'click' },
      { cible: '#v-transition .tr-styles .seg', titre: 'Change de style', texte: '« Drop » coupe A en beauté et fait exploser B. « Fondu long » mélange les deux pendant 16 mesures. « Coupure sèche » passe d\'un coup.', snap: () => SL.Transition.o.style, ok: s => SL.Transition.o.style !== s, act: 'click' },
      { cible: '#v-transition .tr-fx', titre: 'Dose les effets', texte: 'Chaque effet a un interrupteur et un curseur d\'intensité. Ils sont tous calés sur le tempo de A. « Remplir automatiquement » remet tout comme au début.' },
      { cible: texte('#v-transition .btn', 'Créer dans le studio'), titre: 'Garde-la', texte: 'Sillon pose A, la transition et B sur 3 pistes du studio. Ensuite « Exporter » en fait un fichier WAV.', snap: () => SL.Transition.nCreate, ok: s => SL.Transition.nCreate > s, act: 'click' },
      Object.assign({}, jouer, { texte: 'La tête de lecture est 8 secondes avant le hit : appuie sur ▶ !' })] },    { id: 'vue-decoupe', type: 'vue', vue: 'decoupe', ico: '🥁', nom: 'Découpe & pads', desc: 'Jouer un son en morceaux, faire une séquence.', prep: demo, steps: [
      { vue: 'decoupe', ctx: sonBatterie, prep: decoupe, cible: '#v-decoupe .pick', titre: 'Choisis un son', texte: 'Une batterie ou un morceau entier, ça marche.' },
      { cible: '.sp-wave', titre: 'La découpe', texte: 'Sillon a coupé le son en 16 morceaux, là où ça tape. Tu peux glisser les traits blancs pour ajuster.' },
      { cible: '.pads', titre: 'Joue !', texte: 'Tape 3 fois sur les pads… ou utilise le clavier : 1 2 3 4 / A Z E R / Q S D F / W X C V.', snap: () => SL.Sampler.nHits || 0, ok: s => (SL.Sampler.nHits || 0) >= s + 3, act: 'pads' },
      { cible: '.seq', titre: 'Programme un rythme', texte: 'Allume des cases : chaque ligne est un pad, chaque colonne un pas (1/16 de mesure).', snap: nSeq, ok: s => nSeq() !== s, act: { click: '.seq .st' } },
      { cible: '#seqPlay', titre: 'Écoute la séquence', texte: 'Lance-la : tu peux continuer à allumer des cases pendant qu\'elle tourne.', ok: () => SL.Sampler.playing, act: 'click' },
      { cible: texte('#v-decoupe .btn', 'vers le studio'), titre: 'Envoie au studio', texte: 'La séquence devient un vrai son, posé sur une nouvelle piste.', snap: nPistes, ok: s => nPistes() > s, act: 'click' }] },
    { id: 'vue-karaoke', type: 'vue', vue: 'karaoke', ico: '🎤', nom: 'Karaoké & séparation', desc: 'Enlever la voix, isoler les basses ou la batterie.', prep: demo, steps: [
      { vue: 'karaoke', ctx: choisirSon, cible: '.avert', titre: 'À savoir', texte: 'La séparation est approximative : elle marche mieux quand la voix est bien au centre d\'un morceau stéréo.' },
      { cible: '#v-karaoke .pick', titre: 'Choisis un morceau', texte: 'Un morceau complet en stéréo (pas un fichier mono).' },
      { cible: '#v-karaoke .preset', titre: 'Version instrumentale', texte: 'Retire ce qui est au centre du mix — le plus souvent la voix.', snap: () => nRes('karaoke'), ok: s => nRes('karaoke') > s, act: 'click' },
      { cible: '#v-karaoke .res .btn.plein', titre: 'Au studio', texte: 'Ajoute le résultat sur une nouvelle piste pour le comparer avec l\'original.', snap: nPistes, ok: s => nPistes() > s, act: 'click' }] },
    { id: 'vue-glitch', type: 'vue', vue: 'glitch', ico: '▚', nom: 'Glitch & transitions', desc: 'Bégaiements, cassette, scratch, montées.', prep: demo, steps: [
      { vue: 'glitch', ctx: () => { const c = SL.P.tracks[0] && SL.P.tracks[0].clips[0]; return c ? { clip: c.id } : undefined; }, cible: '#v-glitch .pick', titre: 'Quel son ?', texte: 'Les effets glitch s\'appliquent au clip sélectionné dans le studio, ou à un son de la bibliothèque.' },
      { cible: '#v-glitch > .presets .preset', titre: 'Stutter', texte: 'Le son « bégaie » à la fin de chaque bloc de 4 mesures, comme avant un drop.', snap: () => nRes('glitch'), ok: s => nRes('glitch') > s, act: 'click' },
      { cible: () => texte('#v-glitch .res .btn', 'Remplacer')() || $('#v-glitch .res .btn.plein'), titre: 'Utilise-le', texte: '« Remplacer le clip » met la version glitchée à la place de l\'original (Ctrl+Z pour revenir).', snap: () => JSON.stringify(SL.P.tracks.map(t => t.clips.map(c => c.src))), ok: s => JSON.stringify(SL.P.tracks.map(t => t.clips.map(c => c.src))) !== s, act: 'click' },
      { cible: texte('#v-glitch .preset', 'Montée (riser) 4'), titre: 'Prépare un drop', texte: 'Une montée de 4 mesures se pose juste avant la tête de lecture, sur une piste « FX transitions ».', snap: nFxClips, ok: s => nFxClips() > s, act: 'click' },
      { cible: '.surprise-box', titre: 'En panne d\'idées ?', texte: 'Le remix surprise invente un arrangement complet. Relance-le autant que tu veux.' }] },
    { id: 'vue-visuel', type: 'vue', vue: 'visuel', ico: '🌈', nom: 'Visualiseur', desc: 'Des images qui bougent avec la musique.', prep: demo, steps: [
      { vue: 'visuel', cible: '#v-visuel .viz-ctl .tplay', titre: 'Lance la musique', texte: 'Le visualiseur réagit à tout ce qui sort de Sillon.', ok: () => SL.E.playing, act: 'click' },
      { cible: '#v-visuel .seg', titre: 'Change de style', texte: 'Barres, onde, cercle, spectrogramme ou galaxie : essaie-les !', snap: () => SL.Visu.mode, ok: s => SL.Visu.mode !== s, act: { click: '#v-visuel .seg button[data-v="cercle"]' } },
      { cible: texte('#v-visuel .btn', 'Plein écran'), titre: 'Plein écran', texte: 'Parfait pour une soirée. Double-clic sur l\'image marche aussi, Échap pour sortir.' }] },
    { id: 'vue-projet', type: 'vue', vue: 'projet', ico: '💾', nom: 'Projet & export', desc: 'Sauvegarder, exporter, emporter son projet.', prep: demo, steps: [
      { vue: 'projet', cible: '#v-projet .sel.grand', titre: 'Donne un nom', texte: 'Il sert pour la sauvegarde et pour les fichiers exportés.' },
      { cible: texte('#v-projet .btn', 'Sauvegarder'), titre: 'Sauvegarde', texte: 'Ton projet, sons compris, est gardé dans ce navigateur. Raccourci : Ctrl+S.', snap: () => SL.Projet.nSave || 0, ok: s => (SL.Projet.nSave || 0) > s, act: 'click' },
      { cible: '#v-projet .big-b', titre: 'Exporte en WAV', texte: 'Le mix complet devient un fichier audio que tu peux écouter partout.', snap: () => SL.Projet.nWav || 0, ok: s => (SL.Projet.nWav || 0) > s, act: 'click' },
      { cible: texte('#v-projet .btn', 'Fichier .sillon'), titre: 'Emporte ton projet', texte: 'Le fichier .sillon contient tout : tu peux le rouvrir sur un autre ordinateur avec « Ouvrir un fichier ».' }] },

    /* ---------- recettes ---------- */
    { id: 'r-nightcore', type: 'recette', ico: '⚡', nom: 'Faire un Nightcore', desc: 'Plus rapide, plus aigu, plus d\'énergie.', prep: demo, steps: [
      { vue: 'vitesse', ctx: choisirSon, cible: '#v-vitesse .pick', titre: 'Ton morceau', texte: 'Choisis ton morceau dans la liste (ou garde la démo).' },
      { cible: '#v-vitesse .preset[data-p="nightcore"]', titre: 'Nightcore !', texte: 'Clique sur « Nightcore » : ×1,25, comme un vinyle accéléré.', snap: () => nRes('vitesse'), ok: s => nRes('vitesse') > s, act: 'click' },
      { cible: '#v-vitesse .res .btn.plein', titre: 'Dans le studio', texte: 'Ajoute le résultat sur une nouvelle piste.', snap: nPistes, ok: s => nPistes() > s, act: 'click' },
      muet, jouer] },
    { id: 'r-slowed', type: 'recette', ico: '🌙', nom: 'Slowed + Reverb', desc: 'Ralenti, plus grave, avec une grosse réverb.', prep: demo, steps: [
      { vue: 'vitesse', ctx: choisirSon, cible: '#v-vitesse .pick', titre: 'Ton morceau', texte: 'Choisis le morceau à ralentir.' },
      { cible: '#v-vitesse .preset[data-p="slowed"]', titre: 'Slowed + Reverb', texte: 'Clique : le morceau passe à ×0,82, plus grave.', snap: () => nRes('vitesse'), ok: s => nRes('vitesse') > s, act: 'click' },
      { cible: '#v-vitesse .res .btn.plein', titre: 'Ajoute la réverb', texte: '« ＋ Nouvelle piste » pose le son ET ajoute une grosse réverbération sur la piste.', snap: nPistes, ok: s => nPistes() > s, act: 'click' },
      muet, jouer] },
    { id: 'r-mashup', type: 'recette', ico: '⚗', nom: 'Mashup de deux sons', desc: 'La voix d\'un morceau sur l\'instru d\'un autre.', prep: demo, steps: [
      { vue: 'mashup', cible: texte('#v-mashup .btn', 'Charger les 2 démos'), titre: 'Deux morceaux', texte: 'Choisis A et B (tes imports apparaissent dans les listes) ou charge les 2 démos.', ok: () => Array.from(SL.src.values()).filter(s => s.meta.mix).length >= 2, act: 'click' },
      { cible: texte('#v-mashup .btn', 'Créer le mashup'), titre: 'Mélange', texte: 'Instrumental de A + voix de B, au même tempo et dans la même tonalité. Clique sur « Créer le mashup ».', snap: () => SL.Mashup.nCreate || 0, ok: s => (SL.Mashup.nCreate || 0) > s, act: 'click' },
      jouer] },
    { id: 'r-transition', type: 'recette', ico: '🔀', nom: 'Enchaîner deux morceaux', desc: 'Une transition de DJ propre, en un clic.', prep: transition, steps: [
      { vue: 'transition', cible: '#v-transition .mu-grid', titre: 'Tes deux morceaux', texte: 'Choisis A (celui qui joue) et B (celui qui arrive). Sans fichier à toi, la démo est déjà chargée.' },
      { cible: texte('#v-transition .btn', 'Remplir automatiquement'), titre: 'Un clic', texte: 'Sillon choisit le moment de sortie, le hit d\'entrée et les effets.', snap: () => SL.Transition.nAuto, ok: s => SL.Transition.nAuto > s, act: 'click' },
      { cible: '#trEcoute', titre: 'Écoute', texte: 'Écoute le passage de A vers B.', snap: () => SL.Transition.nEcoute || 0, ok: s => (SL.Transition.nEcoute || 0) > s, act: 'click' },
      { cible: texte('#v-transition .btn', 'Créer dans le studio'), titre: 'Dans le studio', texte: 'Pose la transition dans le studio pour l\'exporter.', snap: () => SL.Transition.nCreate, ok: s => SL.Transition.nCreate > s, act: 'click' },
      Object.assign({}, jouer, { texte: 'Appuie sur ▶ : ça démarre 8 secondes avant le hit.' })] },    { id: 'r-drop', type: 'recette', ico: '💥', nom: 'Faire un drop', desc: 'Une montée qui explose sur un impact.', prep: demo, steps: [
      { vue: 'studio', cible: regle, titre: 'Choisis le moment', texte: 'Clique sur la règle vers la mesure 9 : c\'est là que ça va exploser.', snap: () => SL.E.pos(), ok: s => Math.abs(SL.E.pos() - s) > 0.05 && SL.E.pos() > 0.5, act: 'regleClic' },
      { vue: 'glitch', cible: texte('#v-glitch .preset', 'Montée (riser) 4'), titre: 'La montée', texte: 'Ajoute une montée de 4 mesures : elle finira pile sur ta tête de lecture.', snap: nFxClips, ok: s => nFxClips() > s, act: 'click' },
      { cible: texte('#v-glitch .preset', 'Impact'), titre: 'L\'impact', texte: 'Puis l\'impact, qui tombe sur le drop.', snap: nFxClips, ok: s => nFxClips() > s, act: 'click' },
      { vue: 'studio', cible: '.tl-zone', titre: 'Regarde', texte: 'Sur la piste « FX transitions » : la montée finit là où l\'impact commence. Astuce : ajoute un Stutter (onglet Glitch) juste avant !' },
      Object.assign({}, jouer, { prep: async () => { SL.E.seek(Math.max(0, SL.E.pos() - SL.bar() * 5)); }, texte: 'La tête de lecture a reculé de 5 mesures : appuie sur ▶ et attends le drop !' })] },
    { id: 'r-karaoke', type: 'recette', ico: '🎤', nom: 'Version karaoké', desc: 'Enlever la voix pour chanter dessus.', prep: demo, steps: [
      { vue: 'karaoke', ctx: choisirSon, cible: '#v-karaoke .pick', titre: 'Ton morceau', texte: 'Choisis un morceau complet en stéréo.' },
      { cible: '#v-karaoke .preset', titre: 'Enlève la voix', texte: 'Clique sur « Instrumental ».', snap: () => nRes('karaoke'), ok: s => nRes('karaoke') > s, act: 'click' },
      { cible: '#v-karaoke .res .btn.plein', titre: 'Dans le studio', texte: 'Ajoute la version instrumentale sur une nouvelle piste.', snap: nPistes, ok: s => nPistes() > s, act: 'click' },
      muet, Object.assign({}, jouer, { texte: 'Écoute… et chante ! (la voix peut rester un peu en fond : c\'est une approximation)' })] },
    { id: 'r-dj', type: 'recette', ico: '🎧', nom: 'Faire un mix DJ', desc: 'Enchaîner deux morceaux et enregistrer.', prep: platines, steps: [
      { vue: 'dj', prep: async () => { const x = SL.DJ.xfEl; if (x) { x.value = 0; x.dispatchEvent(new Event('input')); } }, cible: '.dj-deck.dA .dk-btn.play', titre: 'Morceau A', texte: 'Le crossfader est tout à gauche : seul A s\'entend. Lance la platine A.', ok: () => SL.DJ.decks[0].play, act: 'click' },
      { cible: '#djRec', titre: 'Enregistre', texte: 'Lance l\'enregistrement du mix.', ok: () => !!SL.DJ.rec, act: 'click' },
      { cible: '.dj-deck.dB .dk-btn.sync', titre: 'Cale B sur A', texte: 'SYNC met la platine B au tempo de A.', snap: () => SL.DJ.nSync || 0, ok: s => (SL.DJ.nSync || 0) > s, act: 'click' },
      { cible: '.dj-deck.dB .dk-btn.play', titre: 'Lance B', texte: 'Lance B : il est déjà calé sur le rythme.', ok: () => SL.DJ.decks[1].play, act: 'click' },
      { cible: '.xf', titre: 'Fondu', texte: 'Glisse doucement le crossfader de A vers B.', snap: () => SL.DJ.xf, ok: s => SL.DJ.xf - s > 0.3, act: 'xf' },
      { cible: '#djRec', titre: 'Coupe l\'enregistrement', texte: 'Reclique : ton mix est dans la bibliothèque et sur une nouvelle piste du studio.', snap: () => SL.DJ.lastRec, ok: s => !SL.DJ.rec && SL.DJ.lastRec !== s, act: 'click' }] },
    { id: 'r-pads', type: 'recette', ico: '🥁', nom: 'Rejouer un son en pads', desc: 'Découper un morceau et le rejouer à ta façon.', prep: demo, steps: [
      { vue: 'decoupe', ctx: choisirSon, prep: decoupe, cible: texte('#v-decoupe .seg button', 'Grille'), titre: 'Découpe sur les temps', texte: '« Grille » met un temps du morceau sur chaque pad : idéal pour un morceau entier.', snap: () => SL.Sampler.mode, ok: s => SL.Sampler.mode === 'grille' && s !== 'grille', act: 'click' },
      { cible: '.pads', titre: 'Joue', texte: 'Tape 4 pads dans l\'ordre que tu veux (ou au clavier).', snap: () => SL.Sampler.nHits || 0, ok: s => (SL.Sampler.nHits || 0) >= s + 4, act: 'pads' },
      { cible: texte('#v-decoupe .btn', 'Aléatoire'), titre: 'Une idée de rythme', texte: '« Aléatoire » remplit la grille du séquenceur. Modifie ensuite les cases à ton goût.', snap: () => JSON.stringify(SL.Sampler.seq), ok: s => JSON.stringify(SL.Sampler.seq) !== s && nSeq() > 0, act: 'click' },
      { cible: '#seqPlay', titre: 'Écoute', texte: 'Lance la séquence.', ok: () => SL.Sampler.playing, act: 'click' },
      { cible: texte('#v-decoupe .btn', 'vers le studio'), titre: 'Garde-la', texte: 'Envoie la séquence dans le studio.', snap: nPistes, ok: s => nPistes() > s, act: 'click' }] }
  ];
  T.list = TUTOS;

  /* =====================================================================
     MOTEUR : projecteur + bulle
     ===================================================================== */
  let spot, bulle, raf = 0, timer = 0;
  function ui() {
    if (spot) return;
    spot = h('div', { class: 'tuto-spot', hidden: true, 'aria-hidden': 'true' });
    bulle = h('div', { class: 'tuto-bulle', role: 'dialog', 'aria-modal': 'false', 'aria-labelledby': 'tutoTitre' });
    document.body.append(spot, bulle);
  }
  function cibleEl(st) {
    if (!st || !st.cible) return null;
    let r = typeof st.cible === 'string' ? $(st.cible) : st.cible();
    if (!r) return null;
    if (r.rect) return r;
    if (!r.getClientRects || !r.getClientRects().length) return null;
    const b = r.getBoundingClientRect(); if (b.width < 1 || b.height < 1) return null;
    return r;
  }
  function rectOf(t) { if (!t) return null; if (t.rect) return t; const b = t.getBoundingClientRect(); return { x: b.left, y: b.top, w: b.width, h: b.height }; }
  T.targetRect = () => T.cur ? rectOf(cibleEl(T.cur.tu.steps[T.cur.i])) : null;

  T.start = async function (id) {
    const tu = TUTOS.find(x => x.id === id); if (!tu) return;
    T.stop(true);
    document.querySelectorAll('.astuce-pop').forEach(p => p.remove());
    ui();
    if (id === 'bienvenue') { T.state.vu = true; sauver(); }
    const c = T.cur = { tu, i: -1, busy: true };
    try { await SL.E.init(); if (tu.prep) await tu.prep(); } catch (e) { console.error(e); }
    if (T.cur !== c) return;
    await go(0);
    clearInterval(timer); timer = setInterval(tick, 200);
    cancelAnimationFrame(raf); raf = requestAnimationFrame(place);
  };
  async function go(i) {
    const c = T.cur; if (!c) return;
    if (i >= c.tu.steps.length) return fin();
    c.i = i; c.busy = true; c.ok = false;
    const st = c.tu.steps[i];
    try {
      if (st.vue && (SL.vue !== st.vue || st.ctx)) SL.go(st.vue, st.ctx ? st.ctx() : undefined);
      if (st.prep) await st.prep();
    } catch (e) { console.error(e); }
    if (T.cur !== c) return;
    await SL.wait(60);
    c.snap = st.snap ? st.snap() : null;
    c.dejaFait = false;
    try { c.dejaFait = !!(st.ok && st.ok(c.snap)); } catch (e) { }
    render();
    let el = cibleEl(st); if (el && el.rect) el = el.el;
    if (el && el.scrollIntoView) {
      const b = el.getBoundingClientRect(), haut = innerWidth < 760 ? 150 : 60;
      if (b.top < haut || b.bottom > innerHeight - 90 || b.left < 0 || b.right > innerWidth) el.scrollIntoView({ block: b.height > innerHeight * 0.6 ? 'start' : 'center', inline: 'center' });
    }
    c.busy = false;
  }
  function tick() {
    const c = T.cur; if (!c || c.busy || c.ok || c.fini) return;
    const st = c.tu.steps[c.i]; if (!st || !st.ok) return;
    let v = false; try { v = !!st.ok(c.snap); } catch (e) { v = false; }
    if (!v) { c.dejaFait = false; return; }
    if (c.dejaFait) return; // déjà vrai en arrivant : on attend « Suivant »
    c.ok = true;
    bulle.classList.add('reussi');
    const ok = bulle.querySelector('.tb-faire'); if (ok) ok.textContent = '✓ Bien joué !';
    setTimeout(() => { if (T.cur === c) { bulle.classList.remove('reussi'); go(c.i + 1); } }, 750);
  }
  function render() {
    const c = T.cur, st = c.tu.steps[c.i], n = c.tu.steps.length;
    bulle.textContent = '';
    bulle.classList.remove('fin');
    const points = h('div', { class: 'tb-pts', 'aria-hidden': 'true' }, c.tu.steps.map((_, k) => h('i', { class: k < c.i ? 'fait' : k === c.i ? 'ici' : '' })));
    bulle.append(
      h('div', { class: 'tb-h' }, h('span', null, c.tu.ico + ' ' + c.tu.nom), h('span', { class: 'sp' }), h('small', null, (c.i + 1) + ' / ' + n), h('button', { class: 'ib', 'aria-label': 'Quitter le tuto (Échap)', title: 'Quitter (Échap)', onclick: () => T.stop() }, '✕')),
      points,
      h('h4', { id: 'tutoTitre' }, st.titre),
      h('p', { 'aria-live': 'polite' }, st.texte),
      st.ok ? h('div', { class: 'tb-faire' }, c.dejaFait ? '✓ C\'est déjà fait — clique « Suivant »' : (cibleEl(st) ? '👉 À toi : utilise l\'élément en surbrillance' : '👉 À toi de jouer')) : '',
      h('div', { class: 'tb-b' },
        c.i > 0 ? h('button', { class: 'btn', onclick: () => go(c.i - 1) }, '‹ Retour') : h('button', { class: 'btn', onclick: () => T.stop() }, 'Passer'),
        h('span', { class: 'sp' }),
        h('button', { class: 'btn ' + (st.ok && !c.dejaFait ? '' : 'plein'), 'data-suivant': '1', onclick: () => go(c.i + 1) }, c.i === n - 1 ? 'Terminer ✓' : 'Suivant ›')));
    place(true);
  }
  function place(once) {
    if (!T.cur || !bulle) return;
    if (once !== true) raf = requestAnimationFrame(place);
    const c = T.cur;
    const t = c.fini ? null : cibleEl(c.tu.steps[c.i]);
    const r = rectOf(t);
    const vw = innerWidth, vh = innerHeight, mob = vw < 760;
    if (r) {
      const p = 6, x = Math.max(2, r.x - p), y = Math.max(2, r.y - p), w = Math.min(vw - x - 2, r.w + p * 2), hh = Math.min(vh - y - 2, r.h + p * 2);
      spot.hidden = false;
      spot.style.transform = `translate(${x}px,${y}px)`; spot.style.width = w + 'px'; spot.style.height = hh + 'px';
    } else spot.hidden = true;
    const bw = bulle.offsetWidth, bh = bulle.offsetHeight, basMob = mob ? 84 : 16;
    let bx, by;
    if (!r) { bx = (vw - bw) / 2; by = vh - bh - basMob - (mob ? 0 : 20); }
    else {
      const dessous = vh - basMob - (r.y + r.h) - 14, dessus = r.y - 14;
      if (dessous >= bh) by = r.y + r.h + 14;
      else if (dessus >= bh) by = r.y - bh - 14;
      else by = vh - bh - basMob;
      bx = r.x + r.w / 2 - bw / 2;
    }
    bx = SL.clamp(bx, 8, vw - bw - 8); by = SL.clamp(by, 8, vh - bh - 8);
    bulle.style.transform = `translate(${Math.round(bx)}px,${Math.round(by)}px)`;
  }
  function fin() {
    const c = T.cur; if (!c) return;
    c.fini = true;
    T.state.done[c.tu.id] = Date.now(); sauver();
    spot.hidden = true;
    bulle.textContent = '';
    bulle.classList.add('fin');
    bulle.append(
      h('div', { class: 'tb-h' }, h('span', null, c.tu.ico + ' ' + c.tu.nom), h('span', { class: 'sp' }), h('button', { class: 'ib', 'aria-label': 'Fermer', onclick: () => T.stop() }, '✕')),
      h('div', { class: 'tb-bravo' }, '🎉'),
      h('h4', { id: 'tutoTitre' }, c.tu.type === 'recette' ? 'Recette réussie !' : 'Tuto terminé !'),
      h('p', { 'aria-live': 'polite' }, c.tu.fin || 'Bravo ! Tu peux refaire ce tuto quand tu veux depuis l\'onglet « Tutos ».'),
      h('div', { class: 'tb-b' }, h('button', { class: 'btn', onclick: () => { T.stop(); SL.go('tutos'); } }, '📚 Autres tutos'), h('span', { class: 'sp' }), h('button', { class: 'btn plein', onclick: () => T.stop() }, 'Fermer')));
    place(true);
    if (document.body.classList.contains('vue-tutos')) T.renderHub();
    const me = c; setTimeout(() => { if (T.cur === me) T.stop(); }, 6000);
  }
  T.stop = function (silent) {
    clearInterval(timer); cancelAnimationFrame(raf);
    T.cur = null;
    if (spot) spot.hidden = true;
    if (bulle) { bulle.textContent = ''; bulle.style.transform = 'translate(-9999px,-9999px)'; }
    if (!silent && document.body.classList.contains('vue-tutos')) T.renderHub();
  };
  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    if (document.querySelector('.astuce-pop')) { e.stopPropagation(); fermerPops(); return; }
    if (T.cur && !document.querySelector('.modal,.ctx-menu')) { e.stopPropagation(); e.preventDefault(); T.stop(); }
  }, true);
  window.addEventListener('resize', () => { if (T.cur) place(true); });

  /* ---------- première visite ---------- */
  T.maybeWelcome = function () {
    if (T.state.vu || /[?&]test=1/.test(location.search)) return;
    setTimeout(() => { if (!T.cur && !T.state.vu) T.start('bienvenue'); }, 700);
  };

  /* =====================================================================
     GLOSSAIRE
     ===================================================================== */
  const GLOSS = [
    ['bpm', 'BPM', 'Battements par minute : la vitesse d\'un morceau. 60 = lent, 120 = pop/house, 170 = drum & bass.'],
    ['mesure', 'Mesure / temps', 'Un temps, c\'est un « boum » quand tu tapes du pied. Une mesure regroupe en général 4 temps.'],
    ['piste', 'Piste', 'Une ligne du studio. Chaque piste a son volume, son pan, ses effets et peut être muette (M) ou en solo (S).'],
    ['clip', 'Clip', 'Un bout de son posé sur une piste. On peut le déplacer, le couper, le dupliquer ou le boucler.'],
    ['solo', 'Solo', 'Le bouton S : on n\'entend plus que cette piste (et les autres en solo).'],
    ['stem', 'Stem', 'Une piste séparée d\'un morceau : juste la batterie, juste la basse, juste la voix… L\'export « stems » donne un fichier par piste.'],
    ['grille', 'Grille (magnétisme)', 'Les clips s\'aimantent sur les mesures ou les temps quand tu les déplaces. « Libre » ou Maj = au millimètre.'],
    ['boucle', 'Boucle', 'Une zone qui se répète. Dans le studio : glisse sur la règle. Sur les platines : boutons ½ à 8 temps.'],
    ['automation', 'Automation', 'Des points dessinés qui font bouger un réglage tout seul pendant la lecture (volume, filtre, mix d\'effet).'],
    ['mix', 'Mix (sec / humide)', 'Le dosage d\'un effet : 0 % = le son d\'origine, 100 % = seulement le son avec effet.'],
    ['eq', 'EQ (égaliseur)', 'Monte ou baisse les graves, les médiums ou les aigus.'],
    ['kill', 'KILL', 'Sur la table de mixage : coupe complètement une bande (graves, médiums ou aigus). Classique pour échanger les basses entre deux morceaux.'],
    ['reverb', 'Réverbération', 'L\'écho d\'une grande salle : rend le son lointain, spacieux, rêveur.'],
    ['delay', 'Delay / écho', 'Le son se répète en rythme. En « ping-pong », il rebondit entre gauche et droite.'],
    ['sidechain', 'Sidechain (pompe)', 'Le volume baisse à chaque temps puis remonte : l\'effet « qui respire » de la musique électro.'],
    ['bitcrusher', 'Bitcrusher', 'Dégrade le son comme une vieille console de jeux.'],
    ['filtre', 'Filtre', 'Passe-bas : étouffe le son (on garde les graves). Passe-haut : l\'amincit (on garde les aigus).'],
    ['tonalite', 'Tonalité', 'La « couleur » des notes d\'un morceau, par exemple La mineur. Deux morceaux dans la même tonalité sonnent bien ensemble.'],
    ['camelot', 'Code Camelot', 'Une roue de 12 numéros (A = mineur, B = majeur). Même numéro ou ±1 : les morceaux s\'accordent bien pour un mix.'],
    ['transposer', 'Transposer', 'Monter ou baisser toutes les notes de quelques demi-tons sans changer le tempo.'],
    ['time-stretch', 'Étirement temporel', 'Changer la vitesse sans changer la hauteur (et inversement). Sillon utilise l\'algorithme WSOLA.'],
    ['nightcore', 'Nightcore / Slowed', 'Nightcore : accéléré et plus aigu. Slowed + Reverb : ralenti, plus grave, avec beaucoup de réverb.'],
    ['mashup', 'Mashup', 'Mélange de deux morceaux, souvent la voix de l\'un sur l\'instrumental de l\'autre.'],
    ['cue', 'CUE / hot cue', 'Un repère dans le morceau. CUE : point de départ. Hot cues 1 à 4 : on saute directement à ces endroits.'],
    ['sync', 'SYNC', 'Cale le tempo (et les temps) d\'une platine sur l\'autre.'],
    ['pitch', 'Pitch', 'Sur une platine : le curseur qui accélère ou ralentit le morceau.'],
    ['jog', 'Jog / scratch', 'La platine qui tourne : on l\'attrape pour scratcher (avant-arrière).'],
    ['crossfader', 'Crossfader', 'Le curseur horizontal qui passe du morceau A au morceau B.'],
    ['transitoire', 'Transitoire', 'Le tout début d\'un son, quand ça « tape » (coup de batterie…). La découpe automatique coupe là.'],
    ['sequenceur', 'Séquenceur', 'Une grille de cases : chaque colonne est un pas, chaque ligne un pad. Les cases allumées sont jouées en boucle.'],
    ['stutter', 'Stutter', 'Le son « bégaie » : un petit bout répété très vite.'],
    ['riser', 'Riser / montée', 'Un son qui monte pour créer de la tension avant un drop.'],
    ['drop', 'Drop', 'Le moment où tout revient d\'un coup après une montée.'],
    ['transition', 'Transition', 'Le passage d\'un morceau au suivant. Le DJ cale les tempos pour que le rythme ne s\'arrête jamais.'],
    ['break', 'Break', 'Un petit silence (ou presque) dans un morceau, souvent juste avant que tout revienne.'],
    ['hit', 'Hit', 'Un gros coup (batterie, basse…) qui arrive d\'un coup, souvent juste après un break. Parfait pour faire entrer un morceau.'],
    ['reverse-reverb', 'Réverb inversée', 'Un son passé dans une réverb puis joué à l\'envers : il « aspire » et monte jusqu\'au coup qui suit.'],
    ['passe-haut', 'Filtre passe-haut', 'Il enlève les graves. En le faisant monter, les basses s\'en vont petit à petit.'],
    ['karaoke', 'Séparation (karaoké)', 'Isoler ou retirer une partie d\'un mix. Ici c\'est une approximation par filtrage, pas une IA.'],
    ['wav', 'WAV', 'Un format audio sans perte, lisible partout. Le WebM est plus léger mais compressé.'],
    ['metronome', 'Métronome', 'Un « tic » sur chaque temps pour suivre le tempo.']
  ];
  T.gloss = GLOSS;

  /* ---------- astuces « ? » sur les réglages délicats ---------- */
  function fermerPops() { document.querySelectorAll('.astuce-pop').forEach(p => p.remove()); document.querySelectorAll('.astuce-q[aria-expanded="true"]').forEach(b => b.setAttribute('aria-expanded', 'false')); }
  SL.hint = function (txt, termes) {
    const b = h('button', { class: 'astuce-q', type: 'button', 'aria-label': 'Aide : ' + txt, 'aria-expanded': 'false', title: txt }, '?');
    b.addEventListener('click', e => {
      e.stopPropagation();
      const was = b.getAttribute('aria-expanded') === 'true';
      fermerPops(); if (was) return;
      b.setAttribute('aria-expanded', 'true');
      const pop = h('div', { class: 'astuce-pop', role: 'tooltip' }, h('p', null, txt),
        termes && termes.length ? h('div', { class: 'ap-g' }, h('small', null, 'Glossaire :'), termes.map(k => { const g = GLOSS.find(x => x[0] === k); return g ? h('button', { class: 'mini', onclick: () => { fermerPops(); T.glossaire(k); } }, g[1]) : null; })) : null);
      document.body.appendChild(pop);
      const r = b.getBoundingClientRect(), pw = pop.offsetWidth, ph = pop.offsetHeight;
      let x = SL.clamp(r.left + r.width / 2 - pw / 2, 8, innerWidth - pw - 8), y = r.bottom + 8;
      if (y + ph > innerHeight - 8) y = Math.max(8, r.top - ph - 8);
      pop.style.left = x + 'px'; pop.style.top = y + 'px';
      const out = ev => { if (!pop.contains(ev.target) && ev.target !== b) { fermerPops(); document.removeEventListener('pointerdown', out, true); } };
      setTimeout(() => document.addEventListener('pointerdown', out, true), 0);
    });
    return b;
  };
  function poser(sel, txt, termes, mode) {
    const el = typeof sel === 'string' ? $(sel) : sel; if (!el) return;
    const q = SL.hint(txt, termes);
    if (mode === 'dans') el.appendChild(q); else el.after(q);
  }
  function astuces() {
    const snap = $('#snapSel'); poser(snap && snap.closest('.sel'), 'Grille : quand tu déplaces un clip, il s\'aimante sur les temps. « Libre » (ou la touche Maj) pour placer au millimètre.', ['grille', 'mesure']);
    poser('.tl-corner span', 'M = muet · S = solo · FX = effets de la piste · A = automation · ⋯ = renommer, dupliquer, supprimer… Double-clic sur un nom pour le changer.', ['piste', 'solo', 'automation']);
    poser('#fxFlux', 'Le son traverse les effets de gauche à droite. « Mix » règle le dosage de chaque effet.', ['mix', 'sidechain', 'reverb'], 'dans');
    const vin = SL.$$('#v-vitesse .tog').find(e => /vinyle/.test(e.textContent)); poser(vin, 'Désactivé : la vitesse et la hauteur sont réglées séparément (étirement temporel). Activé : elles bougent ensemble, comme un disque.', ['time-stretch', 'nightcore']);
    const an = SL.$$('#v-analyse .btn').find(e => /Analyser/.test(e.textContent)); poser(an, 'Le BPM est trouvé en repérant les attaques qui reviennent régulièrement ; la tonalité en comptant quelles notes reviennent le plus.', ['bpm', 'tonalite', 'camelot']);
    const tr = SL.$$('#v-mashup .tog').find(e => /Transposer/.test(e.textContent)); poser(tr, 'B est monté ou descendu de quelques demi-tons pour être dans la même tonalité que A : les notes ne se « frottent » plus.', ['transposer', 'camelot']);
    poser('#v-transition .tr-styles .panel-h h3', 'Drop : A s\'arrête net avec un écho, un petit silence, puis B explose sur un hit. Fondu long : A et B jouent ensemble et échangent leurs basses. Coupure sèche : on passe d\'un coup.', ['transition', 'break', 'hit', 'reverse-reverb', 'passe-haut'], 'dans');
    poser('.mx-t', 'KILL coupe une bande de fréquences. Le Filtre : à gauche étouffe (passe-bas), à droite amincit (passe-haut). Gain = volume d\'entrée.', ['kill', 'eq', 'filtre'], 'dans');
    poser('#v-dj .vue-h h2', 'CUE pose un repère (ou y revient). SYNC cale le tempo sur l\'autre platine. Le curseur vertical (pitch) accélère ou ralentit. Les pads FX marchent tant que tu appuies.', ['cue', 'sync', 'pitch', 'jog', 'crossfader']);
    poser('#v-decoupe .pick ~ .rangee .seg', 'Transitoires : coupe là où ça tape (batterie). Grille : un temps par pad (morceau entier). Égales : 16 parts identiques.', ['transitoire', 'sequenceur']);
    const it = SL.$$('#v-karaoke .slider').find(e => /Intensité/.test(e.textContent)); poser(it && it.querySelector('span'), 'Plus c\'est fort, plus la partie est retirée… mais plus le son peut devenir bizarre. Baisse si tu entends des « bulles ».', ['karaoke', 'stem'], 'dans');
    const ou = SL.$$('#v-glitch .sel').find(e => /Où/.test(e.textContent)); poser(ou, 'Les effets sont calés sur le tempo : ils s\'appliquent à la fin de chaque bloc de N mesures, ou à tout le clip.', ['stutter', 'riser', 'drop']);
    const ex = SL.$$('#v-projet .panel-h h3').find(e => /Exporter/.test(e.textContent)); poser(ex, 'WAV = qualité parfaite. Stems = un fichier par piste (pour un autre logiciel). WebM = plus léger, enregistré en temps réel.', ['wav', 'stem'], 'dans');
  }

  /* =====================================================================
     PAGE « TUTOS »
     ===================================================================== */
  let hub;
  function boutonsTuto() {
    const mk = (id, cls) => h('button', { class: 'btn tuto-chip' + (cls ? ' ' + cls : ''), title: 'Tuto interactif de ce mode', onclick: () => T.start(id) }, '🎓 Tuto');
    const sb = $('.st-bar'); if (sb) sb.insertBefore(mk('vue-studio'), sb.querySelector('.sp'));
    const fh = $('.fx-head'); if (fh) fh.insertBefore(mk('vue-effets'), fh.querySelector('.sp').nextSibling);
    for (const v of ['vitesse', 'analyse', 'mashup', 'dj', 'transition', 'decoupe', 'karaoke', 'glitch', 'visuel', 'projet']) {
      const vh = $('#v-' + v + ' .vue-h'); if (!vh) continue;
      const b = mk('vue-' + v); const h2 = vh.querySelector('h2');
      if (h2 && h2.nextSibling) vh.insertBefore(b, h2.nextSibling); else vh.appendChild(b);
      const nx = b.nextSibling; if (nx && nx.classList && nx.classList.contains('astuce-q')) vh.insertBefore(nx, b);
    }
  }
  function carte(tu) {
    const fait = !!T.state.done[tu.id];
    return h('button', { class: 'tuto-carte' + (fait ? ' fait' : '') + (tu.type === 'visite' ? ' visite' : ''), onclick: () => T.start(tu.id), 'aria-label': tu.nom + (fait ? ' (terminé)' : '') },
      h('span', { class: 'tc-ico', 'aria-hidden': 'true' }, tu.ico),
      h('span', { class: 'tc-t' }, h('b', null, tu.nom), h('small', null, tu.desc + ' · ' + tu.steps.length + ' étapes')),
      h('span', { class: 'tc-ok', 'aria-hidden': 'true' }, fait ? '✓' : '▶'));
  }
  T.renderHub = function () {
    if (!hub) return;
    const tot = TUTOS.length, n = TUTOS.filter(t => T.state.done[t.id]).length;
    hub.textContent = '';
    const filtre = h('input', { type: 'search', class: 'champ', placeholder: 'Chercher un mot (BPM, stem, cue…)', 'aria-label': 'Chercher dans le glossaire' });
    const dl = h('dl', { class: 'gloss' });
    const remplir = () => {
      const q = filtre.value.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
      dl.textContent = '';
      for (const [k, t, d] of GLOSS) {
        const txt = (t + ' ' + d).toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
        if (q && !txt.includes(q)) continue;
        dl.append(h('div', { class: 'g-it', id: 'g-' + k }, h('dt', null, t), h('dd', null, d)));
      }
      if (!dl.children.length) dl.append(h('p', { class: 'vide-petit' }, 'Aucun mot trouvé.'));
    };
    filtre.addEventListener('input', remplir);
    hub.append(
      h('div', { class: 'vue-h' }, h('h2', null, 'Tutos'), h('p', null, 'Des tutos interactifs : l\'élément à utiliser s\'allume, et ça avance tout seul quand tu as fait le geste. Échap pour quitter à tout moment.')),
      h('div', { class: 'panel tuto-prog' },
        h('div', null, h('b', null, n + ' / ' + tot), h('span', null, ' tutos terminés')),
        h('div', { class: 'conf' }, h('i', { style: { width: Math.round(n / tot * 100) + '%' } })),
        h('button', { class: 'mini', onclick: async () => { if (await SL.confirm('Recommencer à zéro ?', 'Les coches des tutos seront effacées.', 'Effacer')) { T.state.done = {}; sauver(); T.renderHub(); } } }, 'Remettre à zéro')),
      carte(TUTOS[0]),
      h('h3', { class: 'tuto-sec' }, '🍳 Recettes express'), h('p', { class: 'petit' }, 'Un objectif, quelques clics, sur ton propre morceau (ou la démo s\'il n\'y en a pas).'),
      h('div', { class: 'tuto-grille' }, TUTOS.filter(t => t.type === 'recette').map(carte)),
      h('h3', { class: 'tuto-sec' }, '🎓 Un tuto par mode'),
      h('div', { class: 'tuto-grille' }, TUTOS.filter(t => t.type === 'vue').map(carte)),
      h('h3', { class: 'tuto-sec', id: 'glossaire' }, '📖 Petit glossaire'),
      h('div', { class: 'panel' }, filtre, dl));
    remplir();
  };
  T.glossaire = function (k) {
    SL.go('tutos');
    setTimeout(() => { const e = document.getElementById('g-' + k); if (e) { e.scrollIntoView({ block: 'center' }); e.classList.add('flash'); setTimeout(() => e.classList.remove('flash'), 1600); } }, 60);
  };

  T.init = function () {
    hub = $('#v-tutos');
    boutonsTuto();
    astuces();
    T.renderHub();
  };
})();
