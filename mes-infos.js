// =====================================================================
//  ✏️  C'EST ICI QUE TU MODIFIES TON SITE
//  (tout le reste se met à jour tout seul, pas besoin de toucher index.html)
//
//  Règles à respecter (sinon la page reste vide) :
//   - le texte est toujours entre guillemets "comme ça"
//   - chaque ligne d'un projet finit par une virgule ,
//   - chaque projet est entre accolades { ... } suivies d'une virgule
//   - pour mettre un guillemet DANS un texte, écris \"
//  Le guide complet est dans COMMENT-MODIFIER.md
// =====================================================================

const MOI = {
  pseudo: "vaelkor",
  phrase: "Je crée des jeux vidéo, des sites web et des objets en 3D.",
  apropos: "Passionné de jeux vidéo, j'aime surtout les fabriquer moi-même : des mondes à explorer, des énigmes, des donjons. À côté, je fais des sites et des petits outils qui servent vraiment, à moi et aux autres.",
  competences: ["Godot", "Jeux 3D", "Sites web", "HTML / CSS / JS", "Modélisation 3D", "Graphisme"],
};


// ---------------------------------------------------------------------
//  MES PROJETS (dans l'ordre où ils s'affichent)
//
//  titre       : le nom du projet
//  type        : "Jeu", "Site", "3D", "Graphisme"... (sert aux boutons de filtre)
//  statut      : "En cours", "Terminé", "En ligne"
//                ou "Prévu" = va dans la partie « Mes prochains projets »
//  date        : quand tu l'as fait
//  resume      : une phrase courte, affichée sur la carte
//  description : le texte complet, affiché quand on clique sur le projet
//  images      : les images (mises dans le dossier images/) ; [] si aucune
//  emoji       : affiché à la place de l'image s'il n'y en a pas
//  outils      : avec quoi tu l'as fait
//  liens       : des boutons ; [] si aucun
//  vedette     : true = mis en grand tout en haut (un seul de préférence)
// ---------------------------------------------------------------------

const PROJETS = [

  {
    titre: "Phantom Time Puzzle 3D",
    type: "Jeu",
    statut: "En cours",
    date: "2026",
    resume: "Un grand jeu d'aventure en 3D dans un monde viking : villages, donjons, combats et énigmes.",
    description: "Mon plus gros projet. Tu explores Midgard, un immense monde ouvert viking : des villages vivants (dont Hellisborg, creusé dans la falaise), des rivières, des lacs, un volcan et un désert. Au programme : 5 donjons remplis d'énigmes, des combats et des boss, des armes légendaires, la pêche, la mine, la cuisine, des montures, un cycle jour / nuit avec des orages… Le jeu a d'abord été fait en HTML / JavaScript, puis entièrement refait avec le moteur Godot.",
    images: ["images/phantom-1.jpg", "images/phantom-2.jpg"],
    emoji: "⚔️",
    outils: ["Godot 4", "GDScript", "Blender"],
    liens: [],
    vedette: true,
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
    type: "Jeu",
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
    titre: "Affiche Cringe Christmas",
    type: "Graphisme",
    statut: "Terminé",
    date: "Décembre 2026",
    resume: "L'affiche A3 du concours du pull de Noël le plus moche.",
    description: "Une affiche au format A3 pour annoncer la « Cringe Christmas Sweater Party » : concours du pull le plus moche et chocolat chaud. Père Noël à lunettes, pull à renne et guirlandes lumineuses.",
    images: ["images/affiche-noel.jpg"],
    emoji: "🎄",
    outils: ["HTML / CSS"],
    liens: [],
  },

  // ---------------- MES PROCHAINS PROJETS (statut "Prévu") ----------------

  {
    titre: "Phantom Time Puzzle 3D dans le navigateur",
    type: "Jeu",
    statut: "Prévu",
    resume: "Mon jeu jouable directement sur un lien, sans rien télécharger.",
    emoji: "🌐",
    outils: ["Godot 4", "Web"],
  },

  {
    titre: "Quiz multijoueur de la classe",
    type: "Site",
    statut: "Prévu",
    resume: "Un quiz en direct à la Kahoot : chacun rejoint avec un code sur son tel, classement en temps réel.",
    emoji: "🏆",
    outils: ["HTML / CSS / JS"],
  },

  {
    titre: "Simulateur de note du brevet",
    type: "Site",
    statut: "Prévu",
    resume: "Tu rentres tes notes, il calcule tes points sur 800 et la mention que tu peux avoir.",
    emoji: "🧮",
    outils: ["HTML / CSS / JS"],
  },

  {
    titre: "Appli de vocabulaire",
    type: "Appli",
    statut: "Prévu",
    resume: "Des cartes pour apprendre l'allemand et l'anglais, qui te remontrent plus souvent les mots que tu rates.",
    emoji: "🗣️",
    outils: ["HTML / CSS / JS"],
  },

  {
    titre: "Agenda de devoirs",
    type: "Appli",
    statut: "Prévu",
    resume: "Mes devoirs et mes contrôles au même endroit, avec un rappel la veille.",
    emoji: "📅",
    outils: ["HTML / CSS / JS"],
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

];
