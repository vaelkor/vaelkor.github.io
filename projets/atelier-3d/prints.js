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
//        nomVue      : (facultatif) nom du bouton de la première vue quand il y a des vues (sinon « Pièces à plat »)
//   Une vue peut avoir jusqu'à 8 pièces de couleurs différentes.
//        angle       : (facultatif) [rotation, inclinaison] de la vignette, ex. [-0.3, 1] pour un bijou à plat
//        materiau    : "PLA", "PETG"…
//        tags        : petites étiquettes
//        annee       : quand je l'ai fait
//   Les dimensions sont calculées toutes seules à partir du fichier STL.
//   La première impression de la liste est celle qui tourne en grand en haut de la page.
"use strict";

const REALISATIONS = [

  {
    id: "phare",
    court: "Phare",
    titre: "Phare rouge et blanc en 7 pièces",
    resume: "Un phare de 8 cm qui s'empile pièce par pièce : chaque couleur est imprimée à part.",
    histoire: "Pas besoin d'une imprimante multicolore pour avoir un phare rouge et blanc : je l'ai découpé en 7 pièces, une par couleur. En bas le socle (le rocher), puis quatre bandes qui alternent rouge et blanc, la galerie avec sa lanterne, et enfin le toit rouge avec sa petite pointe. Chaque pièce a un tenon sur le dessus qui rentre dans la suivante, donc tout s'emboîte et le phare se monte comme une tour. Il s'affine vers le haut : 35 mm de large au socle, 17 mm au toit, 8 cm de haut une fois monté. Toutes les pièces s'impriment debout sur leur base, sans support : on change juste de filament entre deux pièces. Regarde la vue « Pièces à plat » pour les voir séparées.",
    nomVue: "Monté",
    pieces: [
      { stl: "modeles/phare_a_socle_rocher.stl", nom: "Socle (rocher)", couleur: "#7a6d60", fixe: true },
      { stl: "modeles/phare_b_bande1_rouge.stl", nom: "Bande 1 (rouge)", couleur: "#e0373f" },
      { stl: "modeles/phare_c_bande2_blanc.stl", nom: "Bande 2 (blanc)", couleur: "#eeeaf4", fixe: true },
      { stl: "modeles/phare_d_bande3_rouge.stl", nom: "Bande 3 (rouge)", couleur: "#e0373f" },
      { stl: "modeles/phare_e_bande4_blanc.stl", nom: "Bande 4 (blanc)", couleur: "#eeeaf4", fixe: true },
      { stl: "modeles/phare_f_galerie_lanterne.stl", nom: "Galerie et lanterne", couleur: "#2b2833", fixe: true },
      { stl: "modeles/phare_g_toit_rouge.stl", nom: "Toit (rouge)", couleur: "#e0373f" },
    ],
    vues: [
      { nom: "Pièces à plat", pieces: [
        { stl: "modeles/phare_a_socle_rocher.stl", nom: "Socle (rocher)", couleur: "#7a6d60", fixe: true, position: [0, 0, 0] },
        { stl: "modeles/phare_b_bande1_rouge.stl", nom: "Bande 1 (rouge)", couleur: "#e0373f", position: [35, 0, -4] },
        { stl: "modeles/phare_c_bande2_blanc.stl", nom: "Bande 2 (blanc)", couleur: "#eeeaf4", fixe: true, position: [64, 0, -17] },
        { stl: "modeles/phare_d_bande3_rouge.stl", nom: "Bande 3 (rouge)", couleur: "#e0373f", position: [90, 0, -30] },
        { stl: "modeles/phare_e_bande4_blanc.stl", nom: "Bande 4 (blanc)", couleur: "#eeeaf4", fixe: true, position: [12, -36, -43] },
        { stl: "modeles/phare_f_galerie_lanterne.stl", nom: "Galerie et lanterne", couleur: "#2b2833", fixe: true, position: [39, -36, -56] },
        { stl: "modeles/phare_g_toit_rouge.stl", nom: "Toit (rouge)", couleur: "#e0373f", position: [65, -36, -68] },
      ] },
    ],
    materiau: "PLA",
    tags: ["Multicolore", "7 pièces", "Emboîtable", "Sans support"],
    annee: "2026",
  },

  {
    id: "bague-triskele",
    court: "Triskèle",
    titre: "Bague triskèle",
    resume: "Une bague taillée en facettes, comme une pierre précieuse, avec un triskèle en médaillon.",
    histoire: "Une bague taille 23 mm dont l'extérieur est taillé en facettes, un peu comme une pierre précieuse. Sur le côté, un petit médaillon rond porte un triskèle, le symbole celte à trois branches en spirale, entouré d'un bord crénelé. L'intérieur est tout lisse pour être agréable à porter toute la journée. Elle s'imprime couchée, comme on la voit ici : 8 mm de haut, avec des couches fines pour que le médaillon reste bien net. Le fichier d'origine est très détaillé (près d'un million et demi de triangles), la version affichée ici est allégée pour s'afficher vite.",
    pieces: [
      { stl: "modeles/bague_triskele.stl", nom: "Bague", couleur: "#c9a227" },
    ],
    materiau: "PLA",
    tags: ["Bijou", "Bague", "Symbole celte", "Facettes"],
    annee: "2026",
  },

  {
    id: "bagues-vaelkor-viking",
    court: "Bagues",
    titre: "Bagues « vaelkor » et viking",
    resume: "La même bague à facettes en deux versions : un croissant de lune ou le marteau de Thor.",
    histoire: "Deux versions d'une même bague taille 23 mm. L'anneau est taillé en facettes et, à l'intérieur, « VAELKOR » est écrit en relief tout autour, comme une signature. Ce qui change, c'est le médaillon sur le côté : un croissant de lune pour la version « vaelkor », et Mjöllnir, le marteau de Thor, pour la version viking. Comme la bague est la même, il suffit de changer le symbole pour en créer une nouvelle. Elles s'impriment couchées, 8,4 mm de haut. Passe de l'une à l'autre avec les boutons en haut de la visionneuse.",
    nomVue: "Lune",
    pieces: [
      { stl: "modeles/bague_vaelkor.stl", nom: "Bague « vaelkor »", couleur: "#c9a227" },
    ],
    vues: [
      { nom: "Marteau de Thor", pieces: [
        { stl: "modeles/bague_viking.stl", nom: "Bague viking", couleur: "#b8bcc6" },
      ] },
      { nom: "Les deux", pieces: [
        { stl: "modeles/bague_vaelkor.stl", nom: "Bague « vaelkor »", couleur: "#c9a227", position: [-17, 0, 0] },
        { stl: "modeles/bague_viking.stl", nom: "Bague viking", couleur: "#b8bcc6", fixe: true, position: [17, 0, 0] },
      ] },
    ],
    materiau: "PLA",
    tags: ["Bijou", "Bague", "Viking", "Texte en relief"],
    annee: "2026",
  },

  {
    id: "boucles-renard",
    court: "Renard",
    titre: "Boucles d'oreilles renard et lune",
    resume: "Deux têtes de renard dans un croissant de lune, en miroir, une pour chaque oreille.",
    histoire: "Une paire de boucles d'oreilles de 30 mm : une tête de renard sculptée en relief, nichée dans un croissant de lune décoré, avec une petite boucle en haut pour accrocher le crochet. Les deux sont en miroir, pour que les renards se fassent face quand on les porte. C'est la version 4 du modèle : le dos est complètement plat, donc elles se posent bien à plat sur le plateau et s'impriment sans support, relief vers le haut. Les poils, les oreilles et les yeux sortent couche après couche.",
    pieces: [
      { stl: "modeles/boucles_renard_lune.stl", nom: "Paire de boucles", couleur: "#f97316" },
    ],
    angle: [-0.35, 0.95],
    materiau: "PLA",
    tags: ["Bijou", "Paire", "Relief", "Dos plat"],
    annee: "2026",
  },

  {
    id: "pendentif-hibou",
    court: "Hibou",
    titre: "Pendentif hibou et lune",
    resume: "Un petit hibou aux grands yeux, assis dans un croissant de lune entouré d'étoiles.",
    histoire: "Un pendentif d'environ 4 cm de haut : un croissant de lune avec ses cratères, trois petites étoiles, et un hibou tout rond posé à l'intérieur, avec ses plumes dessinées en relief. Une boucle en haut permet d'y passer une chaîne ou un cordon. Le dos est plat, donc il s'imprime couché sur le plateau, sans support, et le hibou prend forme couche par couche.",
    pieces: [
      { stl: "modeles/pendentif_hibou_lune.stl", nom: "Pendentif", couleur: "#eeeaf4" },
    ],
    angle: [-0.35, 0.95],
    materiau: "PLA",
    tags: ["Bijou", "Pendentif", "Relief", "Sans support"],
    annee: "2026",
  },

  {
    id: "tortue",
    court: "Tortue",
    titre: "Porte-clés tortue",
    resume: "Une tortue de mer avec une grande spirale sur la carapace, à accrocher à ses clés.",
    histoire: "Un porte-clés de 5 cm en forme de tortue de mer, au style tribal : sa carapace est une grande spirale, et ses quatre nageoires sont des pointes recourbées. Le trou dans la tête sert à passer l'anneau. Elle est bombée des deux côtés, dessus comme dessous, donc elle est jolie quel que soit le côté qu'on voit (et c'est agréable à tenir) ; par contre il faut des supports sous le dessous arrondi pour l'imprimer.",
    pieces: [
      { stl: "modeles/porte_cles_tortue.stl", nom: "Porte-clés", couleur: "#22a35a" },
    ],
    angle: [-0.35, 0.95],
    materiau: "PLA",
    tags: ["Porte-clés", "Tribal", "Relief des deux côtés"],
    annee: "2026",
  },

  {
    id: "sacs-poubelle",
    court: "Sacs",
    titre: "4 mini sacs poubelle",
    resume: "Quatre petits sacs poubelle bien noués, imprimés d'un seul coup sur le même plateau.",
    histoire: "Quatre sacs poubelle miniatures, bien remplis, avec le nœud sur le dessus : chacun fait environ 3,5 cm de large et 5 cm de haut. Ils sont un peu cabossés et tous légèrement différents, pour faire plus vrai. Je les ai rangés sur un plateau de 4 pour les imprimer en une seule fois : ils tiennent debout sur leur base plate, sans support. En filament noir, c'est la déco de bureau parfaite… ou un rappel discret pour sortir les poubelles.",
    pieces: [
      { stl: "modeles/plaque_sacs_poubelle.stl", nom: "Plateau de 4 sacs", couleur: "#2b2833" },
    ],
    materiau: "PLA",
    tags: ["Fun", "Série de 4", "Sans support"],
    annee: "2026",
  },

  {
    id: "goutte",
    court: "Goutte",
    titre: "Goutte d'eau",
    resume: "Une goutte d'eau de 5 cm, toute lisse, avec sa pointe tournée vers le ciel.",
    histoire: "Une forme toute simple, mais pas si facile à réussir : une goutte d'eau de 25 mm de large et 5 cm de haut, bien ronde en bas et qui finit en pointe fine. Elle s'imprime debout sur sa petite base plate, sans support. La partie délicate, c'est la pointe : les dernières couches sont minuscules, donc il faut ralentir (ou en imprimer deux en même temps) pour que chaque couche ait le temps de refroidir.",
    pieces: [
      { stl: "modeles/goutte_eau.stl", nom: "Goutte", couleur: "#2f6fdf" },
    ],
    materiau: "PLA",
    tags: ["Déco", "Forme lisse", "Sans support"],
    annee: "2026",
  },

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

];
