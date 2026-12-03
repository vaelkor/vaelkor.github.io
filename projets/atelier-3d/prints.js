// prints.js : mes réalisations imprimées en 3D (affichées dans la galerie).
//
// ➕ POUR AJOUTER UNE IMPRESSION :
//   1. Mets le fichier .stl dans le dossier « modeles/ » (binaire de préférence, idéalement moins de 1,5 Mo :
//      si c'est plus gros, exporte-le en binaire ou réduis le nombre de triangles).
//   2. Copie un bloc { ... } ci-dessous, colle-le dans la liste et change les infos :
//        id          : un identifiant court sans espace (ex. "support-casque")
//        titre       : le nom affiché
//        court       : nom très court pour les boutons du haut (ex. "Support")
//        resume      : une phrase pour la carte
//        histoire    : le texte complet (affiché quand on ouvre le modèle)
//        pieces      : la liste des fichiers STL de l'objet (une ou plusieurs pièces)
//                        stl      : chemin du fichier (depuis ce dossier)
//                        nom      : nom de la pièce (pour les dimensions)
//                        couleur  : couleur du filament ("#rrggbb")
//                        fixe     : true = garde sa couleur même si on change le filament dans la visionneuse
//                        position : [x, y, z] en mm (pour placer la pièce à côté des autres)
//                        rotation : [x, y, z] en degrés (facultatif)
//        vues        : (facultatif) d'autres façons d'afficher l'objet, ex. « Monté » (même format que pieces)
//        materiau    : "PLA", "PETG"…
//        tags        : petites étiquettes
//        annee       : quand je l'ai fait
//   Les dimensions sont calculées toutes seules à partir du fichier STL.
//   La première impression de la liste est celle qui tourne en grand en haut de la page.
"use strict";

const REALISATIONS = [

  {
    id: "canard",
    court: "Canard",
    titre: "Le canard viking",
    resume: "Un canard. Avec un casque de viking. Parce que pourquoi pas.",
    histoire: "Tout est parti d'une question très sérieuse : à quoi ressemblerait un canard de bain s'il partait à l'aventure en drakkar ? Résultat : un canard tout rond avec un casque à cornes recourbées et un air décidé. Il est modélisé entièrement en Python, juste avec des sphères et des cônes assemblés, et il s'imprime debout sans aucun support (la base est plate). Parfait pour surveiller ton bureau, effrayer tes stylos ou mener ta baignoire à la victoire.",
    pieces: [
      { stl: "modeles/canard_viking.stl", nom: "Canard viking", couleur: "#facc15" },
    ],
    materiau: "PLA",
    tags: ["Fun", "Figurine", "Sans support", "Python"],
    annee: "2026",
  },

  {
    id: "boitier",
    court: "Boîtier",
    titre: "Boîtier de trottinette électrique",
    resume: "Une boîte sur mesure pour protéger la carte mère de ma trottinette, fermée par des clips.",
    histoire: "La carte électronique de ma trottinette électrique traînait sans protection, alors je lui ai fait un boîtier sur mesure : 130 × 65 × 25 mm à l'intérieur, parois de 2 mm, coins arrondis. Le couvercle se ferme sans vis grâce à 4 clips : sur sa lèvre, des languettes souples (découpées par deux fentes) portent une petite bosse arrondie qui vient s'enclencher dans une rainure de la boîte. Clic, c'est fermé. Deux encoches ouvertes vers le haut laissent passer les câbles (une large côté connecteurs, une plus petite au bout), et une languette qui dépasse permet d'ouvrir le couvercle avec le doigt. Le couvercle s'imprime à plat, lèvre vers le haut, et la boîte sans aucun support. Tout est modélisé en Python : chaque cote est un paramètre, donc on change un chiffre et tout se recalcule.",
    pieces: [
      { stl: "modeles/boitier_base.stl", nom: "Boîte", couleur: "#a855f7", position: [0, 40, 0] },
      { stl: "modeles/boitier_couvercle.stl", nom: "Couvercle", couleur: "#a855f7", position: [0, -40, 0] },
    ],
    vues: [
      { nom: "Monté", pieces: [
        { stl: "modeles/boitier_base.stl", nom: "Boîte", couleur: "#a855f7" },
        { stl: "modeles/boitier_couvercle.stl", nom: "Couvercle", couleur: "#d8b4fe", fixe: true, rotation: [180, 0, 0], position: [0, 0, 29] },
      ] },
    ],
    materiau: "PLA",
    tags: ["Pièce utile", "Sur mesure", "Clips", "Python paramétrique"],
    annee: "2026",
  },

  {
    id: "sapin",
    court: "Sapin",
    titre: "Petit sapin emboîtable",
    resume: "Le sapin du cadeau, imprimé à plat puis planté dans le socle du cœur.",
    histoire: "Le sapin s'imprime couché, à plat sur le plateau : c'est plus rapide, plus solide et il ne faut aucun support. Il a un tenon en bas qui se plante dans une fente du socle du cœur. Une fois imprimé, il suffit de le planter dans la fente du socle.",
    pieces: [
      { stl: "modeles/sapin.stl", nom: "Sapin", couleur: "#22a35a" },
    ],
    materiau: "PLA",
    tags: ["Cadeau", "Emboîtable", "Sans support"],
    annee: "2026",
  },

  {
    id: "coeur",
    court: "Cœur",
    titre: "Cœur « Merci pour tout ! »",
    resume: "Un petit cœur de bureau avec bonnet de fête et sapin emboîtable, offert pour dire merci.",
    histoire: "Un cadeau de remerciement que j'ai dessiné pour mes profs avant les vacances de Noël : un cœur « MERCI pour tout ! » avec un bonnet de fête, posé sur un socle « Joyeux Noël », et un petit sapin qui vient s'emboîter à côté grâce à un tenon (avec 0,2 mm de jeu pour qu'il rentre pile). Au dos, « 2026 » est gravé en creux. Tout tient dans un petit sachet (environ 4 × 4 cm). Pour en faire 30 d'un coup, j'ai préparé un plateau complet de 40 × 40 cm avec 30 cœurs et 30 sapins couchés à côté : une seule impression pour toute la série.",
    pieces: [
      { stl: "modeles/coeur_bureau.stl", nom: "Cœur + socle", couleur: "#f472b6" },
      { stl: "modeles/sapin.stl", nom: "Sapin", couleur: "#22a35a", fixe: true, rotation: [90, 0, 0], position: [14.85, 1.65, 4.95] },
    ],
    materiau: "PLA",
    tags: ["Cadeau", "Série de 30", "OpenSCAD", "Texte en relief"],
    annee: "2026",
  },

];
