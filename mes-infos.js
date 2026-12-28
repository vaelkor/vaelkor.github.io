// Infos et projets du site

const MOI = {
  pseudo: "vaelkor",
  phrase: "Je crée des jeux vidéo, des sites web et des objets en 3D.",
  apropos: "Passionné de jeux vidéo, j'aime surtout les fabriquer moi-même : des mondes à explorer, des énigmes, des donjons. À côté, je fais des sites et des petits outils qui servent vraiment, à moi et aux autres.",
  competences: ["Godot", "Jeux 3D", "Sites web", "HTML / CSS / JS", "Modélisation 3D", "Graphisme"],
  // adresse coupée en deux pour que les robots spammeurs ne la trouvent pas
  contact: { nom: "vaelkor.contact", domaine: "gmail.com" },
  discord: "https://discord.gg/q27W6JvkTh",   // le lien d'invitation de mon serveur
};


const PROJETS = [

  {
    titre: "Phantom Time Puzzle 3D",
    type: "Jeu",
    statut: "En cours",
    date: "2026",
    resume: "Un grand jeu d'aventure en 3D dans un monde viking : villages, donjons, combats et énigmes.",
    description: "Mon plus gros projet. Tu explores Midgard, un immense monde ouvert viking : des villages vivants (dont Hellisborg, creusé dans la falaise), des rivières, des lacs, un volcan et un désert. Au programme : 5 donjons remplis d'énigmes, des combats et des boss, des armes légendaires, la pêche, la mine, la cuisine, des montures, un cycle jour / nuit avec des orages… Le jeu a d'abord été fait en HTML / JavaScript, puis entièrement refait avec le moteur Godot.",
    images: ["images/phantom-yggdrasil.jpg", "images/phantom-desert.jpg", "images/phantom-village.jpg"],
    emoji: "⚔️",
    outils: ["Godot 4", "GDScript", "Blender"],
    liens: [
      { texte: "Télécharger le jeu (Windows)", url: "https://github.com/vaelkor/phantom-time-puzzle-3d/releases/latest/download/Phantom-Time-Puzzle-3D-Windows.zip" },
      { texte: "Télécharger le jeu (Mac)", url: "https://github.com/vaelkor/phantom-time-puzzle-3d/releases/latest/download/Phantom-Time-Puzzle-3D-Mac.zip" },
      { texte: "Page du jeu", url: "https://github.com/vaelkor/phantom-time-puzzle-3d" },
      { texte: "Carte du monde", url: "projets/atlas-midgard/" },
      { texte: "Montage action", url: "videos/phantom-montage-action.mp4" },
      { texte: "Montage ambiance", url: "videos/phantom-montage-ambiance.mp4" },
      { texte: "Teaser (format téléphone)", url: "videos/phantom-teaser-vertical.mp4" },
    ],
    video: "videos/phantom-bande-annonce.mp4",
    affiche: "videos/phantom-bande-annonce.jpg",
    vedette: true,
  },

  {
    titre: "Monde Vivant",
    type: "Jeu",
    statut: "En cours",
    date: "2026",
    resume: "Un monde ouvert en 3D dans une ville du futur : 10 quartiers, des milliers d'habitants et 85 missions.",
    description: "Bienvenue à Vaelkoropolis, en 2500 : une ville suspendue avec des routes en hauteur, des maglevs et des voitures volantes. On se balade à pied, en voiture ou en moto volante, on entre dans plus de 900 bâtiments et on suit une histoire de 85 missions. Les habitants ont leur vie, leur travail et leurs habitudes. En option, une IA qui tourne sur le PC permet de discuter librement avec eux. C'est la version 5 : le jeu est encore en construction.",
    images: ["images/monde-vivant-ville.jpg", "images/monde-vivant-rue.jpg"],
    emoji: "🌆",
    outils: ["Godot 4", "GDScript", "Blender", "Python"],
    liens: [
      { texte: "Télécharger le jeu (Windows)", url: "https://github.com/vaelkor/monde-vivant/releases/latest/download/Monde-Vivant-Windows.zip" },
      { texte: "Page du jeu et installation", url: "https://github.com/vaelkor/monde-vivant" },
    ],
  },

  {
    titre: "Nuit blanche",
    type: "Jeu",
    statut: "Terminé",
    date: "2026",
    resume: "100 mini-jeux en ligne à plusieurs, pour les nuits où personne ne dort.",
    description: "On crée un salon, on envoie le lien, et on joue de 2 à 10, chacun sur son téléphone ou son PC, sans compte. Il y a dessine et devine, réflexe, quiz éclair, puissance 4, paires, pierre feuille ciseaux, calcul turbo, course de frappe, tu préfères, films en emojis, bataille navale, mot secret, action ou vérité, des jeux de cartes et d'autres, plus un mode marathon. Les points s'additionnent d'un jeu à l'autre.",
    images: [],
    emoji: "🌙",
    outils: ["HTML", "CSS", "JavaScript", "MQTT"],
    liens: [
      { texte: "Jouer à Nuit blanche", url: "jeux/" },
    ],
  },

  {
    titre: "Bouche-à-Crayon",
    type: "Jeu",
    statut: "Terminé",
    date: "2026",
    resume: "Le téléphone qui gribouille : un jeu de soirée en ligne entre potes, chacun sur son tel.",
    description: "Mon jeu multijoueur : on crée une partie, les potes rejoignent avec un code (ou un QR code) depuis leur téléphone ou leur PC, sans compte. Chacun écrit une phrase débile, le suivant la dessine, le suivant devine, et ainsi de suite. À la fin, on regarde chaque carnet ensemble : les dessins se redessinent trait par trait, tout le monde réagit en direct et vote pour le meilleur dessin. 13 modes de jeu (Classique, Éclair, Histoire, Dessin à relais, Rébus emoji, Animation, Yeux bandés, Un seul trait, Miroir, Chaos…), 8 thèmes de phrases ou tes propres phrases, pinceaux néon, bombe de peinture, tampons, symétrie kaléidoscope, discussion, spectateurs, et des rediffusions à exporter en GIF.",
    images: ["images/gribouille.jpg"],
    emoji: "✏️",
    outils: ["HTML / Canvas / JS", "WebRTC", "Multijoueur"],
    liens: [
      { texte: "Jouer à Bouche-à-Crayon", url: "projets/bouche-a-crayon/" },
    ],
  },

  {
    titre: "Les Allumés",
    type: "Jeu",
    statut: "Terminé",
    date: "2026",
    resume: "Baston de bonshommes bâtons en ligne : 20 armes, 7 modes, 10 arènes piégées et replay du K.O. final.",
    description: "Mon troisième jeu multijoueur : de 2 à 8 joueurs s'affrontent dans le navigateur, sur PC (clavier, souris, manette) ou sur téléphone (commandes tactiles réglables). Grappin, rayon gelant, mini trou noir, tronçonneuse, garde et parade, prises, combos et 7 modes (équipes, football, roi de la colline, gun game…) dans 10 arènes piégées, comme un train lancé à pleine vitesse ou un château sous l'orage. Avec des bots qui anticipent leurs mouvements, 18 succès qui débloquent des chapeaux et des visages, des emotes et le replay au ralenti du coup final.",
    images: ["images/allumes.jpg"],
    emoji: "🥊",
    outils: ["HTML / CSS / JS", "Canvas", "WebRTC", "Multijoueur"],
    liens: [
      { texte: "Jouer aux Allumés", url: "projets/allumes/" },
    ],
  },

  {
    titre: "Mytho",
    type: "Jeu",
    statut: "Terminé",
    date: "2026",
    resume: "Qui est l'imposteur ? Un jeu de soirée en ligne : tout le monde a le même mot… sauf un mytho.",
    description: "Mon deuxième jeu multijoueur : chacun reçoit un mot secret, sauf l'imposteur qui a un mot proche (et parfois un fantôme qui n'a rien du tout). Tour à tour, chacun donne un indice, puis on vote pour démasquer le mytho. 901 paires de mots dans 20 thèmes, dont 484 en mode Hard avec des mots ultra proches. Modes Normal, Hard, Chaos et Vocal (parfait sur Discord), option imposteur incognito, et un mode « Un seul téléphone » pour jouer en vrai sans internet. De 3 à 16 joueurs, avec scores et podium.",
    images: ["images/imposteur.jpg"],
    emoji: "🕵️",
    outils: ["HTML / CSS / JS", "WebRTC", "Multijoueur"],
    liens: [
      { texte: "Jouer à Mytho", url: "projets/imposteur/" },
    ],
  },

  {
    titre: "Studio",
    type: "Musique",
    statut: "Terminé",
    date: "2026",
    resume: "Mes 4 applis de musique réunies sur une seule page : elles s'échangent des sons et fabriquent un morceau ensemble.",
    description: "Studio met Partition Code, BeatForge, Sillon et Orchestre côte à côte, en direct, et les relie grâce au « Pont » : les applis s'envoient des colis (un son, des notes ou du code) et des câbles lumineux s'allument quand un colis passe de l'une à l'autre. Un seul bouton, « Créer Brise-Tempête », fait fabriquer un morceau de métal de 66 secondes devant toi : Partition Code joue les guitares et la basse, BeatForge la batterie, puis Sillon mixe le tout et renvoie le résultat. On suit chaque étape sur une frise, puis on écoute le morceau avec un spectre animé, on voit sa sonie (LUFS) et sa crête, et on le télécharge en WAV. La Boîte garde tous les colis échangés : on peut les écouter, voir les notes ou le code, les télécharger ou les renvoyer vers une autre appli. Lecture et stop partagés, une appli peut passer en plein écran, et sur téléphone on passe de l'une à l'autre avec des onglets. Tout reste dans le navigateur.",
    images: ["images/studio.jpg"],
    emoji: "🎛️",
    outils: ["HTML / CSS / JS", "Web Audio", "BroadcastChannel", "IndexedDB", "Canvas"],
    liens: [
      { texte: "Ouvrir Studio", url: "projets/studio/" },
    ],
  },

  {
    titre: "Trame",
    type: "Musique",
    statut: "Terminé",
    date: "2026",
    resume: "Mon studio de musique dans le navigateur : grille de pas, piano roll, playlist et table de mixage.",
    description: "Trame, c'est pour faire un morceau de A à Z. Dans la grille de pas, chaque ligne est un son : on clique sur les cases pour placer les coups. Le piano roll sert à choisir les notes et leur longueur, avec des accords en un clic, la gamme surlignée et la force de chaque note. Le morceau se construit dans la playlist : on pose ses patterns sur les pistes et on tire leur bord pour choisir combien de temps ils durent. La table de mixage règle le volume, la stéréo, la réverb, l'écho et le filtre de chaque son. Il y a plus de 80 sons rangés en 11 familles (batterie électro et acoustique, percussions, basses, synthés, nappes, claviers, guitares saturées, orchestre, vents, effets), et on peut écouter chacun avant de le choisir. Les morceaux s'enregistrent dans un fichier .trame qui se lit comme une partition : quand on l'ouvre, tout est déjà rangé et la musique démarre toute seule. Deux démos sont fournies : « Forge d'acier » (métal, 176 BPM, avec riff galopant, breakdown et solo) et « Néon » (trap). On exporte en WAV, ou en MIDI pour continuer dans FL Studio ou GarageBand.",
    images: ["images/trame.jpg"],
    emoji: "🧩",
    outils: ["HTML / CSS / JS", "Web Audio", "Canvas", "MIDI", "PWA"],
    liens: [
      { texte: "Ouvrir Trame", url: "projets/trame/" },
    ],
  },

  {
    titre: "Orchestre",
    type: "Musique",
    statut: "Terminé",
    date: "2026",
    resume: "13 instruments à jouer au clavier, à la souris ou au doigt, avec la partition qui défile.",
    description: "Piano, guitare saturée, basse, violon, batterie, flûte, trompette, synthés, marimba, harpe… Orchestre réunit 13 instruments jouables directement dans le navigateur. On s'enregistre piste par piste, on superpose ses prises, puis le mode Spectacle montre les instruments qui jouent tout seuls pendant que la partition défile dessous. Trois morceaux de démo pour commencer. Orchestre est aussi relié à Studio : on peut jouer par-dessus un morceau et y ajouter son enregistrement.",
    images: ["images/orchestre.jpg"],
    emoji: "🎹",
    outils: ["HTML / CSS / JS", "Web Audio", "PWA"],
    liens: [
      { texte: "Ouvrir Orchestre", url: "projets/orchestre/" },
    ],
  },

  {
    titre: "Sillon",
    type: "Musique",
    statut: "Terminé",
    date: "2026",
    resume: "Un vrai studio de remix dans le navigateur : multipiste, effets, Nightcore/Slowed, mashups, platines DJ et pads.",
    description: "Sillon permet de remixer ses propres morceaux directement dans le navigateur : timeline multipiste avec clips, automation et 14 effets, vitesse et tonalité indépendantes (Nightcore, Slowed + Reverb…), détection du BPM et de la tonalité, mashups automatiques et karaoké. Il y a aussi deux platines DJ avec scratch et sync, un mode Transition qui enchaîne deux morceaux comme un DJ en un clic, un mode Live coding où l'on tape des motifs (façon Strudel) qui jouent en boucle et changent en direct, une découpe en 16 pads avec séquenceur, des effets glitch et un bouton « Remix surprise ». Côté pro : vumètres avec mesure de la sonie en LUFS et de la crête vraie, limiteur sur le master, export WAV 16, 24 ou 32 bits avec normalisation automatique (−14 LUFS pour Spotify et YouTube), pistes séparées en ZIP, sauvegarde automatique, palette de commandes (Ctrl+K) avec plein de raccourcis clavier, et un clavier ou contrôleur MIDI peut piloter les pads et les réglages. Les démos sont entièrement synthétisées.",
    images: ["images/sillon.jpg"],
    emoji: "💿",
    outils: ["HTML / CSS / JS", "Web Audio", "AudioWorklet", "Web MIDI", "PWA"],
    liens: [
      { texte: "Ouvrir Sillon", url: "projets/sillon/" },
    ],
  },

  {
    titre: "Bobine",
    type: "Appli",
    statut: "Terminé",
    date: "2026",
    resume: "Un vrai logiciel de montage vidéo dans le navigateur : timeline, titres animés, transitions, effets et export MP4.",
    description: "Bobine est un studio de montage complet qui tourne entièrement dans le navigateur : timeline multipiste, 16 titres animés, sous-titres, 20 transitions et 15 looks calculés par la carte graphique, fond vert, images clés et musique calée sur le rythme. Un montage auto, des modèles TikTok/YouTube et des tutos interactifs aident à démarrer, puis l'export se fait en vrai MP4 grâce à un multiplexeur écrit à la main. C'est le grand frère de Sillon : tes remix peuvent servir de bande-son.",
    images: ["images/bobine.jpg"],
    emoji: "🎬",
    outils: ["HTML / CSS / JS", "WebGL", "WebCodecs", "PWA"],
    liens: [
      { texte: "Ouvrir Bobine", url: "projets/bobine/" },
    ],
  },

  {
    titre: "Pulsar",
    type: "Jeu",
    statut: "Terminé",
    date: "2026",
    resume: "Un jeu de rythme néon : les notes foncent vers toi, tape en rythme sur la musique.",
    description: "Les notes arrivent sur des pistes lumineuses et il faut taper pile au bon moment, au clavier, à la souris ou au doigt. Quatre de mes morceaux sont inclus, avec 4 difficultés chacun (Facile, Normal, Difficile, Expert). Les niveaux sont fabriqués automatiquement à partir du son : on peut donc importer son propre morceau et y jouer tout de suite.",
    images: ["images/pulsar.jpg"],
    emoji: "🎯",
    outils: ["HTML / CSS / JS", "Canvas", "Web Audio", "PWA"],
    liens: [
      { texte: "Jouer à Pulsar", url: "projets/pulsar/" },
    ],
  },

  {
    titre: "Gravité",
    type: "Jeu",
    statut: "Terminé",
    date: "2026",
    resume: "Crée ta galaxie : lance des planètes, fais naître des étoiles et nourris des trous noirs.",
    description: "Un bac à sable de gravité : tu lances des astéroïdes, des planètes, des étoiles et des trous noirs au lance-pierre, et la physique fait le reste. Orbites, collisions, étoiles qui naissent, supernovas qui se transforment en trous noirs… Avec des scénarios tout prêts (dont deux galaxies qui se percutent), le mode « orbite auto » pour faire de beaux systèmes solaires en un clic, et 7 défis à réussir.",
    images: ["images/gravite.jpg"],
    emoji: "🌍",
    outils: ["HTML / Canvas / JS", "Physique", "Web Audio"],
    liens: [
      { texte: "Jouer à Gravité", url: "projets/gravite/" },
    ],
  },

  {
    titre: "Graphix",
    type: "Appli",
    statut: "Terminé",
    date: "2026",
    resume: "Une calculatrice graphique de malade : courbes 2D, surfaces 3D et équations résolues étape par étape.",
    description: "La calculatrice que j'utilise pour les maths. Elle donne les résultats exacts (fractions, racines comme 2√3), trace plusieurs courbes à la fois avec les racines, les extremums et les intersections marqués automatiquement, crée des curseurs animés pour les paramètres, affiche des surfaces en 3D qu'on fait tourner au doigt, et résout les équations, inéquations et systèmes étape par étape comme un prof. Avec en plus des outils pour la 3e : conversions, pourcentages, statistiques, PGCD, Pythagore, Thalès et fractions.",
    images: ["images/calculatrice.jpg"],
    emoji: "📐",
    outils: ["HTML / CSS / JS", "WebGL", "Maths"],
    liens: [
      { texte: "Ouvrir Graphix", url: "projets/calculatrice/" },
    ],
  },

  {
    titre: "Forge",
    type: "Appli",
    statut: "Terminé",
    date: "2026",
    resume: "Mon coach sportif à la maison : 70 exercices animés, programmes sur mesure et séances guidées à la voix.",
    description: "Un coach sportif sans matériel : 70 exercices montrés par un bonhomme animé, avec les bons gestes, les erreurs à éviter et une version plus facile ou plus dure. Un quiz crée ton programme de 8 semaines selon ton objectif, ton niveau et ton sport (foot, basket, danse…), ou tu choisis un programme tout prêt (défi 100 pompes, gainage, cardio express, réveil 7 min…). Pendant la séance : gros chrono, coach qui te parle, bouton « trop dur → version facile ». Et pour suivre tes progrès : calendrier, records, badges et tests de forme. Échauffement et étirements à chaque fois, jours de repos prévus.",
    images: ["images/sport.jpg"],
    emoji: "💪",
    outils: ["HTML / CSS / JS", "Animation SVG", "PWA"],
    liens: [
      { texte: "Ouvrir Forge", url: "projets/sport/" },
    ],
  },

  {
    titre: "Maison nette",
    type: "Appli",
    statut: "Terminé",
    date: "2026",
    resume: "Les tâches de la maison partagées en famille, avec des répétitions réglables à fond.",
    description: "L'appli pour répartir le ménage à la maison, synchronisée sur tous les téléphones de la famille grâce à un simple lien (pas de compte à créer). Chaque tâche se répète exactement comme on veut : un jour sur deux, une semaine sur deux le lundi et le jeudi, le 3e jeudi du mois, le dernier jour du mois, tous les ans, 14 jours après la dernière fois où c'est fait, ou juste après une autre tâche (étendre le linge quand la lessive est faite). On peut mettre des pauses pour les vacances, une date de fin, sauter une fois, et choisir qui s'en occupe : une personne, n'importe qui, ou chacun son tour avec rotation automatique (au choix : le tour change à chaque date, ou seulement quand c'est fait). Vue du jour, de la semaine et calendrier du mois, avec un aperçu des prochaines dates pendant qu'on règle la tâche. Marche aussi hors ligne.",
    images: ["images/maison-nette.jpg"],
    emoji: "🧽",
    outils: ["HTML / CSS / JS", "Supabase", "PWA"],
    liens: [
      { texte: "Ouvrir l'appli", url: "projets/maison-nette/" },
    ],
  },

  {
    titre: "On mange quoi ce soir ?",
    type: "Appli",
    statut: "Terminé",
    date: "2026",
    resume: "206 recettes, ton frigo, le menu de la semaine, la liste de courses… et un univers gâteaux.",
    description: "L'appli pour toute la famille : 131 recettes de repas et 75 gâteaux et desserts. Coche ce que t'as dans ton frigo et elle te dit ce que tu peux cuisiner tout de suite. Tirage au sort « Surprends-moi », menu de la semaine, liste de courses rangée par rayon, portions recalculées, et un mode cuisine plein écran avec minuteurs qui sonnent, écran qui reste allumé et étapes lues à voix haute. Côté gâteaux : convertisseur de moules, remplacements d'ingrédients, unités américaines et assistant gâteau d'anniversaire.",
    images: ["images/on-mange-quoi.jpg"],
    emoji: "🍝",
    outils: ["HTML / CSS / JS", "Python", "PWA"],
    liens: [
      { texte: "Ouvrir l'appli", url: "projets/on-mange-quoi/" },
    ],
  },

  {
    titre: "BeatForge",
    type: "Musique",
    statut: "Terminé",
    date: "2026",
    resume: "Ma boîte à rythmes : crée tes propres beats au doigt, directement sur ton téléphone.",
    description: "Un vrai studio de musique dans le navigateur, avec tous les sons fabriqués en direct. 10 styles (Trap, Drill, Phonk, Amapiano, Jersey club, Reggaeton, House, Lo-fi, 8-bit, Épique viking) avec chacun sa démo, des rolls de hi-hats et des 808 qui glissent, des mélodies qui sonnent toujours juste avec arpégiateur et accords tout prêts, 8 patterns à enchaîner, des pads pour jouer au doigt, ta propre voix comme instrument, un filtre DJ qui s'enregistre, un mode concert plein écran, et l'export en fichier audio (même piste par piste). Un bouton « Inspire-moi » invente un morceau entier. Côté pro : un mixeur avec un vumètre sur chaque piste, la mesure du volume perçu (LUFS) et un limiteur sur la sortie, la force de chaque coup réglable, le swing piste par piste, les claviers et pads MIDI, l'export WAV 16/24/32 bits et en fichier MIDI, plein de raccourcis clavier, des sons à glisser-déposer et une sauvegarde automatique.",
    images: ["images/beatforge.jpg"],
    emoji: "🎵",
    outils: ["HTML / CSS / JS", "Web Audio", "Web MIDI", "PWA"],
    liens: [
      { texte: "Ouvrir BeatForge", url: "projets/beatforge/" },
    ],
  },

  {
    titre: "Partition Code",
    type: "Musique",
    statut: "Terminé",
    date: "2026",
    resume: "Écris de la musique en code (Python ou JavaScript) et elle devient une vraie partition.",
    description: "Une appli pour composer en programmant : on écrit note(\"do4\", 1), accord([\"do4\",\"mi4\",\"sol4\"], 2) ou silence(1), et on peut utiliser tout ce que le langage sait faire (boucles, fonctions, hasard). Le code devient une vraie partition gravée, avec tempo, mesure, tonalité, clé de sol ou de fa. On l'écoute avec un petit synthé (piano, orgue, guitare, basse, violon, flûte, synthé) pendant que les notes s'allument, puis on l'exporte en PDF ou en MIDI. Python tourne directement dans le navigateur, même sur téléphone.",
    images: ["images/partition-code.jpg"],
    emoji: "🎼",
    outils: ["HTML / CSS / JS", "Python (Pyodide)", "Web Audio", "PWA"],
    liens: [
      { texte: "Ouvrir l'appli", url: "projets/partition-code/" },
    ],
  },

  {
    titre: "Le Décideur",
    type: "Appli",
    statut: "Terminé",
    date: "2026",
    resume: "T'arrives pas à choisir ? La roue, la pièce, les dés ou l'oracle décident pour toi.",
    description: "L'appli pour quand personne n'arrive à se décider : une roue qui tourne avec confettis (avec des roues toutes prêtes et un lien pour la partager), pile ou face en 3D, des équipes tirées au hasard, « Qui commence ? » où tout le monde pose un doigt sur l'écran, des dés 3D et une boule magique qui répond oui ou non. S'installe sur le téléphone comme une vraie appli.",
    images: ["images/decideur.jpg"],
    emoji: "🎡",
    outils: ["HTML / CSS / JS", "Web Audio", "PWA"],
    liens: [
      { texte: "Ouvrir Le Décideur", url: "projets/decideur/" },
    ],
  },

  {
    titre: "Noctis",
    type: "Bot",
    statut: "En ligne",
    date: "2026",
    resume: "Mon bot Discord : le gardien qui ne dort jamais. Modération 24 h/24, économie, casino, jeux et plus de 270 commandes.",
    description: "Un bot Discord complet qui veille sur le serveur jour et nuit, sans modérateur humain. Il bloque le spam, les insultes (même déguisées), les arnaques, les raids et les liens douteux, avec des sanctions de plus en plus fortes et tout noté dans un salon de logs. Il anime aussi le serveur : cartes de bienvenue, XP et niveaux, question du jour, anniversaires, sondages, giveaways, quiz et jeux, économie avec métiers, banque, boutique et missions, casino, tickets, suggestions, vocaux temporaires… plus de 270 commandes en tout.",
    images: ["images/noctis.jpg"],
    emoji: "👁️",
    outils: ["Python", "discord.py"],
    liens: [],
  },

  {
    titre: "Néon",
    type: "Bot",
    statut: "En ligne",
    date: "2026",
    resume: "Mon 2e bot Discord : l'âme de la fête. Soirées, loup-garou, karaoké, tournois, Secret Santa…",
    description: "Le bot d'animation du serveur (Noctis s'occupe de la modération, Néon de l'ambiance). Événements avec inscriptions et rappels, soirées automatiques avec icebreakers, quiz, défis et « jamais je n'ai jamais », karaoké en vocal avec file d'attente et notes, loup-garou complet (voyante, sorcière, cupidon…), undercover, petit bac, bombe, roue de tirage, calendrier de l'Avent, compte à rebours du Nouvel An, Secret Santa, tournois avec arbre en image et annonces des fêtes de l'année. Tout rapporte des points de fête 🎉.",
    images: ["images/neon.jpg"],
    emoji: "🎉",
    outils: ["Python", "discord.py"],
    liens: [],
  },

  {
    titre: "Rune",
    type: "Bot",
    statut: "En ligne",
    date: "2026",
    resume: "Mon 3e bot Discord : un couteau suisse créatif aux mille pouvoirs.",
    description: "Rune fait plein de trucs différents : un compagnon virtuel à élever (dracon, loup des neiges, corbeau d'Odin…), une aventure viking avec un boss de la semaine pour tout le serveur, des échecs, des dames, de l'othello et de la bataille navale en image, et une toile de pixels que tout le serveur peint ensemble. Il aide aussi à réviser le brevet (240 QCM, flashcards, conjugaison, pomodoro en groupe) et propose météo, memes, blasons vikings, runes, défi dessin du jour et capsules temporelles. Sans clé d'API : tout est dessiné par le bot.",
    images: ["images/rune.jpg"],
    emoji: "ᚱ",
    outils: ["Python", "discord.py", "Pillow"],
    liens: [],
  },

  {
    titre: "Passe-Passe",
    type: "Site",
    statut: "En ligne",
    date: "2026",
    resume: "Envoie fichiers, photos et textes entre ton PC et ton téléphone : un scan, et c'est relié.",
    description: "Passe-Passe relie tes appareils en scannant un QR code : fichiers de toutes tailles, dossiers, photos, liens et textes passent directement de l'un à l'autre, chiffrés, sans compte ni installation. Reprise automatique si la connexion saute, vérification de chaque fichier, galerie des reçus avec téléchargement en .zip, et même plusieurs appareils dans la même salle. Rien n'est stocké sur un serveur : tout reste chez toi.",
    images: ["images/passe-passe.jpg"],
    emoji: "🪄",
    outils: ["HTML / CSS / JS", "WebRTC", "PWA"],
    liens: [
      { texte: "Ouvrir Passe-Passe", url: "projets/passe-passe/" },
    ],
  },

  {
    titre: "Atelier Théâtre",
    type: "Site",
    statut: "En ligne",
    date: "2026",
    resume: "Le site d'un atelier théâtre de collège, que la prof modifie elle-même sans toucher au code.",
    description: "Un site fait pour une prof de théâtre : spectacles avec dates, compte à rebours et ajout à l'agenda, vidéos, documents, actus et galerie photo. À l'entrée, un code ouvre l'espace élèves (planning des répétitions, scènes à apprendre) ou l'espace prof, qui permet de tout modifier depuis n'importe quel ordi : textes, dates, PDF, photos, vidéos, ordre des rubriques, thème, codes d'accès, avec corbeille et sauvegarde. Les codes sont vérifiés côté serveur et les documents élèves restent privés. (Le contenu affiché est un exemple.)",
    images: ["images/atelier-theatre.jpg"],
    emoji: "🎭",
    outils: ["HTML / CSS / JS", "Supabase", "Edge Functions"],
    liens: [
      { texte: "Ouvrir le site", url: "https://vaelkor.github.io/atelier-theatre/" },
    ],
  },

  {
    titre: "L'Atelier 3D",
    type: "Site",
    statut: "En ligne",
    date: "2026",
    resume: "J'imprime en 3D : objets utiles, pièces de rechange, cadeaux… Demande-moi ce qu'il te faut !",
    description: "Ma page d'impression 3D : mes réalisations à faire tourner en 3D (un phare en 7 pièces, des bagues, des bijoux, un porte-clés tortue, un canard viking…), un testeur qui affiche ton fichier STL en 3D avec ses dimensions et une estimation du filament et du temps d'impression (sans rien envoyer sur internet), et un formulaire pour me demander une impression. Pas de paiement en ligne : on en parle ensemble par mail.",
    images: ["images/atelier-3d-phare.jpg"],
    emoji: "🖨️",
    outils: ["WebGL", "Impression 3D", "Modélisation 3D"],
    liens: [
      { texte: "Ouvrir l'Atelier 3D", url: "projets/atelier-3d/" },
    ],
  },

  {
    titre: "Atlas de Midgard",
    type: "Site",
    statut: "Bientôt fini",
    date: "2026",
    resume: "La carte interactive du monde de Phantom Time Puzzle 3D : 175 lieux à explorer.",
    description: "Toute la carte du monde ouvert de mon jeu, dans le navigateur : villages, donjons, sanctuaires, campements, boss, grottes… 175 lieux placés exactement comme dans le jeu, avec leur histoire. Zoom, recherche, légende à filtrer. Encore à venir : les itinéraires et le bestiaire.",
    images: ["images/atlas-midgard.jpg"],
    emoji: "🗺️",
    outils: ["HTML / CSS / JS", "Python"],
    liens: [
      { texte: "Visiter l'atlas", url: "projets/atlas-midgard/" },
    ],
  },

  {
    titre: "Révisions Brevet",
    type: "Site",
    statut: "En ligne",
    date: "2026",
    resume: "Un site pour réviser tout le brevet, de la 6e à la 3e, utilisé par ma classe.",
    description: "Toutes les matières du brevet au même endroit : 515 fiches de cours, plus de 2 000 questions de quiz, des sujets type brevet avec corrigés, des schémas, un mode « à revoir », un planning et 3 775 faits de culture G. On peut l'installer comme une appli sur son téléphone. Co-fondé avec ANOUK, la première à l'avoir demandé.",
    images: ["images/revision-brevet.jpg"],
    emoji: "📚",
    outils: ["HTML / CSS / JS", "Python", "GitHub Pages"],
    liens: [
      { texte: "Ouvrir le site", url: "https://vaelkor.github.io/revision-brevet/" },
    ],
  },

  {
    titre: "Tenon",
    type: "Collab",
    statut: "En cours",
    date: "2026",
    resume: "Un jeu de construction de briques en bac à sable, avec des mondes à débloquer.",
    description: "Un jeu de construction où l'on assemble des briques pour bâtir ce qu'on veut, avec une progression par mondes. Le premier monde s'appelle « Berceau ». Projet en cours, fait avec Godot.",
    images: [],
    emoji: "🧱",
    outils: ["Godot 4", "GDScript"],
    liens: [],
  },

  {
    titre: "Concours pour l'anglais",
    type: "Graphisme",
    statut: "Terminé",
    date: "Décembre 2026",
    resume: "L'affiche A3 d'un concours de Noël pour le cours d'anglais.",
    description: "Une affiche au format A3 pour annoncer un concours de Noël organisé pour l'anglais : concours du pull le plus moche et chocolat chaud. Père Noël à lunettes, pull à renne et guirlandes lumineuses.",
    images: [],
    emoji: "🎄",
    outils: ["HTML / CSS"],
    liens: [],
  },

  {
    titre: "Phantom Time Puzzle 3D dans le navigateur",
    type: "Jeu",
    statut: "Prévu",
    resume: "Mon jeu jouable directement sur un lien, sans rien télécharger.",
    emoji: "🌐",
    outils: ["Godot 4", "Web"],
  },

  {
    titre: "Bande-annonce de Phantom Time Puzzle",
    type: "Vidéo",
    statut: "Prévu",
    resume: "Une vraie bande-annonce de mon jeu, avec les plus beaux paysages et les boss.",
    emoji: "🎬",
    outils: ["Montage vidéo"],
  },

  {
    titre: "Tenon : nouveaux mondes",
    type: "Jeu",
    statut: "Prévu",
    resume: "Après le Berceau, de nouveaux mondes à débloquer avec de nouvelles briques.",
    emoji: "🗺️",
    outils: ["Godot 4"],
  },

  {
    titre: "Un mini-jeu pour téléphone",
    type: "Jeu",
    statut: "Prévu",
    resume: "Un petit jeu d'arcade rapide, pour jouer 2 minutes entre deux cours.",
    emoji: "📱",
    outils: ["Godot 4"],
  },

  {
    titre: "Appli de vocabulaire",
    type: "Appli",
    statut: "Prévu",
    resume: "Des cartes pour apprendre l'allemand et l'anglais, qui te remontrent plus souvent les mots que tu rates.",
    emoji: "🗣️",
    outils: ["HTML / CSS / JS"],
  },

];
