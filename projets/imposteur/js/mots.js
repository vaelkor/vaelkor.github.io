/* Mytho — banque de paires de mots (liste originale).
 * Format : "motA/motB" séparés par « | ». n = paires normales (liées mais bien différentes),
 * h = paires « hard » (très proches : même catégorie, quasi-synonymes).
 * Le validateur Python (hors site) vérifie : pas de doublon, aucun mot contenu dans son partenaire, longueurs, comptes. */
(function (root) {
  'use strict';
  var IM = root.IM = root.IM || {};

  IM.THEMES = [
    { id: 'nourriture', nom: 'Bouffe', emoji: '🍕',
      n: 'pizza/hamburger|frites/purée|pâtes/riz|sushi/tacos|soupe/salade|poulet/saumon|fromage/beurre|œuf/bacon|sandwich/quiche|couscous/paella|raclette/barbecue|ketchup/moutarde|hot-dog/kebab|lasagnes/gratin|jambon/saucisson|popcorn/cacahuètes|olive/cornichon|miel/confiture|ratatouille/pot-au-feu|sel/poivre|steak/omelette|nuggets/brochette|pain/céréales',
      h: 'mayonnaise/aïoli|burrito/wrap|spaghetti/tagliatelles|raviolis/tortellinis|saucisse/merguez|cornichon/câpre|riz/semoule|frites/potatoes|emmental/gruyère|camembert/brie|croque-monsieur/panini|pizza/calzone|soupe/velouté|poulet/dinde|lentilles/pois chiches|couscous/taboulé|kebab/shawarma|patate douce/pomme de terre|thon/sardine|crevette/langoustine|moule/huître|fondue/raclette|tartiflette/gratin dauphinois|ketchup/sauce barbecue|hamburger/cheeseburger' },

    { id: 'gourmandises', nom: 'Gourmandises & boissons', emoji: '🍩',
      n: 'gâteau/glace|chocolat/bonbon|tarte/biscuit|croissant/baguette|donut/cookie|tiramisu/crème brûlée|pomme d\'amour/barbe à papa|chewing-gum/sucette|caramel/vanille|gaufre/beignet|macaron/crêpe|yaourt/compote|céréales/tartine|pain d\'épices/clafoutis|guimauve/réglisse|crumble/mousse au chocolat|brioche/pain de mie|muffin/brownie|café/thé|eau/soda|chocolat chaud/jus d\'orange|pâte à tartiner/confiture',
      h: 'crêpe/pancake|croissant/pain au chocolat|glace/sorbet|pain au chocolat/chocolatine|muffin/cupcake|churros/chichi|éclair/religieuse|chantilly/crème fouettée|milkshake/smoothie|limonade/diabolo|guimauve/marshmallow|macaron/meringue|tarte aux pommes/tarte tatin|madeleine/financier|cookie/sablé|flan/crème caramel|gaufre/crêpe|thé/tisane|café/cappuccino|chocolat noir/chocolat au lait|brownie/fondant au chocolat|brioche/pain au lait|chewing-gum/bubble-gum|bonbon/dragée' },

    { id: 'fruits', nom: 'Fruits & légumes', emoji: '🍓',
      n: 'pomme/banane|fraise/ananas|orange/kiwi|raisin/melon|pastèque/noix de coco|citron/mangue|tomate/concombre|avocat/poivron|maïs/petit pois|champignon/aubergine|citrouille/radis|poire/cerise|kiwi/litchi|carotte/haricot vert|banane/fraise|brocoli/carotte|ananas/pastèque|olive/raisin|salade/tomate|cerise/citron',
      h: 'pastèque/melon|brocoli/chou-fleur|courgette/concombre|citron/pamplemousse|orange/mandarine|clémentine/mandarine|pêche/nectarine|abricot/pêche|fraise/framboise|myrtille/cassis|noix/amande|radis/betterave|potiron/citrouille|oignon/échalote|salade/épinards|prune/mirabelle|mangue/papaye|pomme/poire|figue/datte|courgette/aubergine|framboise/mûre|haricot vert/petit pois' },

    { id: 'animaux', nom: 'Animaux', emoji: '🐾',
      n: 'chat/chien|lion/éléphant|girafe/zèbre|vache/cochon|poule/canard|requin/dauphin|serpent/lézard|abeille/papillon|cheval/mouton|ours/loup|singe/perroquet|lapin/hamster|grenouille/tortue|araignée/fourmi|pingouin/girafe|aigle/hibou|souris/écureuil|poisson rouge/escargot|kangourou/koala|baleine/pieuvre|renard/hérisson|chameau/hippopotame|crocodile/rhinocéros|panda/paresseux',
      h: 'lion/tigre|cheval/poney|cheval/âne|crocodile/alligator|dauphin/orque|phoque/otarie|pingouin/manchot|lapin/lièvre|grenouille/crapaud|hamster/cochon d\'Inde|abeille/guêpe|corbeau/corneille|guépard/léopard|jaguar/panthère|mouton/chèvre|chameau/dromadaire|souris/rat|papillon/mite|pigeon/colombe|moustique/mouche|bison/buffle|hibou/chouette|escargot/limace|calamar/pieuvre|canard/oie|crabe/homard|alpaga/lama|furet/belette|ver de terre/chenille' },

    { id: 'maison', nom: 'Objets & maison', emoji: '🛋️',
      n: 'chaise/table|lit/canapé|frigo/four|fourchette/assiette|lampe/bougie|miroir/fenêtre|clé/cadenas|parapluie/lunettes|horloge/calendrier|brosse à dents/peigne|savon/serviette|balai/aspirateur|marteau/tournevis|oreiller/tapis|douche/lavabo|bouilloire/grille-pain|poubelle/placard|réveil/télécommande|rideau/porte|seau/arrosoir|ventilateur/radiateur|valise/panier|coussin/étagère',
      h: 'cuillère/louche|canapé/fauteuil|tabouret/chaise|four/micro-ondes|frigo/congélateur|couette/couverture|oreiller/coussin|verre/tasse|bol/assiette|casserole/poêle|lavabo/évier|douche/baignoire|marteau/maillet|seau/bassine|rideau/store|tapis/moquette|lampe/veilleuse|valise/sac à dos|balai/serpillière|savon/gel douche|dentifrice/bain de bouche|horloge/montre|bouilloire/cafetière|placard/armoire|parapluie/parasol|ciseaux/cutter' },

    { id: 'sport', nom: 'Sport', emoji: '⚽',
      n: 'football/basket|tennis/golf|natation/vélo|ski/surf|boxe/escrime|rugby/handball|course à pied/saut en longueur|volley/hockey|skate/escalade|gymnastique/danse|équitation/pêche|bowling/billard|karaté/yoga|arbitre/supporter|ballon/raquette|but/panier|médaille/sifflet|stade/piscine|plongée/parachute|patin à glace/luge|ping-pong/fléchettes|catch/athlétisme',
      h: 'tennis/padel|badminton/ping-pong|football/futsal|rugby/football américain|ski/snowboard|surf/planche à voile|skate/trottinette|judo/karaté|boxe/lutte|karaté/kung-fu|volley/handball|sprint/relais|jogging/footing|gardien/défenseur|but/penalty|coupe/trophée|plongeon/plongée|escalade/alpinisme|kayak/canoë|bowling/pétanque|billard/snooker|hip-hop/breakdance|yoga/pilates|musculation/crossfit|fléchettes/tir à l\'arc|médaille d\'or/médaille d\'argent' },

    { id: 'metiers', nom: 'Métiers', emoji: '👩‍🚒',
      n: 'pompier/policier|médecin/boulanger|professeur/cuisinier|pilote/astronaute|coiffeur/dentiste|vétérinaire/fermier|facteur/plombier|architecte/peintre|journaliste/photographe|chanteur/acteur|juge/mécanicien|caissier/serveur|magicien/clown|électricien/jardinier|infirmier/maçon|soldat/espion|pêcheur/bûcheron|scientifique/détective|boucher/fleuriste|youtubeur/boulanger|pharmacien/garagiste|astronaute/plongeur',
      h: 'médecin/infirmier|boulanger/pâtissier|policier/gendarme|avocat/juge|youtubeur/streamer|facteur/livreur|dentiste/orthodontiste|vétérinaire/soigneur|acteur/cascadeur|cuisinier/traiteur|pilote/hôtesse de l\'air|architecte/ingénieur|peintre/dessinateur|bibliothécaire/libraire|coiffeur/barbier|serveur/barman|plombier/électricien|maçon/charpentier|boucher/charcutier|fermier/agriculteur|professeur/surveillant|journaliste/présentateur|photographe/caméraman|détective/espion|pompier/secouriste|clown/mime' },

    { id: 'lieux', nom: 'Lieux', emoji: '🏙️',
      n: 'plage/montagne|école/hôpital|cinéma/piscine|supermarché/boulangerie|zoo/musée|gare/stade|prison/château|bibliothèque/parc|église/mairie|restaurant/hôtel|forêt/désert|ferme/usine|campagne/ville|grotte/cabane|île/volcan|cuisine/salle de bain|chambre/grenier|aquarium/cirque|laverie/pharmacie|aéroport/fête foraine|camping/igloo',
      h: 'mer/océan|lac/étang|rivière/fleuve|montagne/colline|cinéma/théâtre|zoo/safari|musée/exposition|aéroport/héliport|supermarché/épicerie|restaurant/fast-food|hôtel/auberge|château/palais|village/ville|grotte/tunnel|forêt/jungle|désert/savane|hôpital/clinique|parc/square|cave/grenier|salon/salle à manger|piscine/parc aquatique|fête foraine/parc d\'attractions|stade/gymnase|bibliothèque/médiathèque|marché/brocante|église/cathédrale|camping/caravaning' },

    { id: 'transports', nom: 'Transports', emoji: '🚗',
      n: 'voiture/vélo|avion/bateau|train/bus|moto/tracteur|fusée/hélicoptère|trottinette/camion|métro/taxi|sous-marin/montgolfière|ambulance/camion de pompiers|calèche/limousine|péniche/téléphérique|tank/bulldozer|monocycle/tandem|planeur/jet-ski|dirigeable/radeau|quad/pédalo|char à voile/hoverboard|tramway/hélicoptère|voiture de course/tracteur|vélo/avion',
      h: 'bus/car|métro/tramway|avion/jet privé|hélicoptère/drone|voilier/catamaran|paquebot/ferry|moto/scooter|camion/fourgon|voiture de police/ambulance|caravane/camping-car|taxi/navette|jet-ski/hors-bord|bus/tramway|téléphérique/télésiège|montgolfière/dirigeable|tracteur/moissonneuse|limousine/décapotable|radeau/barque|luge/traîneau|avion/planeur|train/TGV|vélo/VTT' },

    { id: 'ecole', nom: 'École', emoji: '🎒',
      n: 'cahier/trousse|stylo/gomme|maths/histoire|récré/cantine|prof/élève|tableau/craie|cartable/casier|devoirs/vacances|bulletin/emploi du temps|règle/calculatrice|anglais/musique|géographie/sciences|colle/ciseaux|dictionnaire/atlas|gymnase/CDI|surligneur/agrafeuse|sortie scolaire/kermesse|délégué/principal|interro/récré|cours de dessin/cours de sport',
      h: 'stylo/feutre|crayon de papier/crayon de couleur|gomme/correcteur|règle/équerre|compas/rapporteur|cahier/classeur|trousse/pochette|cartable/sac à dos|contrôle/interrogation|dictée/rédaction|maths/physique|histoire/géographie|SVT/physique-chimie|anglais/espagnol|brevet/bac|collège/lycée|récré/pause déjeuner|cantine/self|bulletin/relevé de notes|devoirs/exercices|tableau/vidéoprojecteur|colle/scotch|agenda/cahier de texte|école primaire/maternelle' },

    { id: 'jeuxvideo', nom: 'Jeux vidéo', emoji: '🎮',
      n: 'manette/clavier|boss/tutoriel|sauvegarde/pause|vie/pièce|bonus/piège|épée/bouclier|course de voitures/jeu de foot|jeu de combat/jeu de puzzle|multijoueur/solo|carte/inventaire|personnage/décor|quête/boutique|joueur/développeur|échecs/puzzle|labyrinthe/plateforme|skin/arme|monde ouvert/arène|pseudo/avatar|dés/pions|écran titre/générique de fin',
      h: 'manette/joystick|lag/bug|trophée/succès|checkpoint/sauvegarde|niveau/monde|épée/sabre|arc/arbalète|skin/costume|pièce/gemme|console portable/tablette|quête/mission|coffre/butin|pixel/voxel|échecs/dames|jeu de cartes/jeu de plateau|clavier/souris|mode facile/mode difficile|tutoriel/didacticiel|battle royale/survie|pseudo/surnom|game over/défaite' },

    { id: 'ecrans', nom: 'Films & séries', emoji: '🎬',
      n: 'comédie/film d\'horreur|dessin animé/documentaire|super-héros/détective|héros/méchant|acteur/réalisateur|western/science-fiction|tapis rouge/caméra|cascade/explosion|cape/masque|sitcom/télé-réalité|princesse/pirate|avant-première/festival|plateau de tournage/coulisses|spoiler/générique|pop-corn/billet de cinéma|robot géant/dinosaure|course-poursuite/fusillade|cinéma/télé|happy end/cliffhanger|film muet/film en 3D',
      h: 'film/série|épisode/saison|sous-titres/doublage|suite/préquel|bande-annonce/teaser|dessin animé/film d\'animation|super-héros/super-vilain|réalisateur/producteur|acteur/figurant|comédie/parodie|film d\'horreur/thriller|documentaire/reportage|cascadeur/doublure|générique/bande originale|science-fiction/fantasy|télé-réalité/jeu télé|méchant/antihéros|scénario/storyboard|héros/sidekick|tapis rouge/cérémonie' },

    { id: 'musique', nom: 'Musique', emoji: '🎵',
      n: 'guitare/piano|batterie/flûte|rap/classique|concert/clip|micro/casque|violon/trompette|DJ/orchestre|chorale/fanfare|tambour/harmonica|disque/radio|refrain/solo|accordéon/xylophone|harpe/saxophone|tube/fausse note|festival/répétition|enceinte/métronome|pop/métal|chef d\'orchestre/batteur|opéra/reggae|danse/chant',
      h: 'guitare/basse|guitare/ukulélé|violon/alto|trompette/trombone|clarinette/hautbois|flûte traversière/flûte de pan|piano/synthétiseur|batterie/percussions|tambour/djembé|rap/slam|rock/punk|pop/variété|électro/techno|chanson/comptine|album/playlist|refrain/couplet|concert/festival|casque/écouteurs|karaoké/blind test|chanteur/rappeur|partition/tablature|disque/vinyle|radio/podcast|piano/orgue' },

    { id: 'nature', nom: 'Nature & météo', emoji: '🌳',
      n: 'arbre/fleur|arc-en-ciel/tornade|cactus/sapin|rose/tournesol|feuille/racine|caillou/sable|cascade/grotte|nuage/éclair|glacier/marais|hiver/été|coquillage/étoile de mer|plume/nid|lave/neige|tempête/canicule|lierre/bambou|coquelicot/palmier|soleil/pluie|montagne/rivière|vague/dune|forêt/prairie',
      h: 'pluie/averse|orage/tempête|neige/grêle|brouillard/brume|brise/vent|ouragan/tornade|rosée/givre|tronc/branche|gland/pomme de pin|herbe/gazon|rose/tulipe|marguerite/pâquerette|sapin/épicéa|chêne/hêtre|palmier/cocotier|caillou/galet|sable/gravier|rivière/ruisseau|falaise/rocher|printemps/automne|mare/flaque|glacier/iceberg|volcan/geyser|lierre/liane|mousse/lichen|coquelicot/tulipe' },

    { id: 'corps', nom: 'Corps & santé', emoji: '💪',
      n: 'main/pied|œil/oreille|nez/bouche|cheveux/barbe|genou/épaule|cœur/cerveau|dent/langue|ventre/dos|doigt/nombril|squelette/muscle|rire/éternuement|pansement/thermomètre|rhume/fracture|hoquet/bâillement|médicament/vaccin|lunettes/appareil dentaire|cicatrice/tatouage|larme/sueur|poumon/estomac|ongle/sourcil',
      h: 'genou/coude|doigt/orteil|joue/menton|lèvres/gencives|cheville/poignet|épaule/hanche|cou/nuque|mollet/cuisse|front/tempe|talon/orteil|estomac/intestin|veine/artère|os/cartilage|rhume/grippe|toux/éternuement|fièvre/frissons|bosse/bleu|pansement/plâtre|béquilles/fauteuil roulant|cheveux/poils|barbe/moustache|ampoule/cloque|écharde/piqûre' },

    { id: 'vetements', nom: 'Vêtements & accessoires', emoji: '👕',
      n: 't-shirt/pantalon|chaussure/chapeau|écharpe/lunettes de soleil|robe/costume|pyjama/maillot de bain|manteau/short|casquette/ceinture|gants/chaussettes|bottes/cravate|jupe/blouson|imperméable/tongs|bonnet/sandales|montre/collier|bague/lacets|uniforme/déguisement|baskets/kimono|pull/bermuda|cape/salopette|sac à main/parapluie|tablier/combinaison de ski',
      h: 't-shirt/débardeur|pull/sweat|hoodie/gilet|veste/blouson|manteau/doudoune|jean/jogging|short/bermuda|jupe/robe|chemise/polo|baskets/mocassins|tongs/sandales|bottes/rangers|casquette/bob|bonnet/cagoule|écharpe/foulard|gants/moufles|chaussettes/collants|pyjama/chemise de nuit|maillot de bain/bikini|collier/pendentif|boucles d\'oreilles/piercing|montre/bracelet|lunettes/lentilles|cravate/nœud papillon|ceinture/bretelles|costume/smoking|bague/bracelet' },

    { id: 'fetes', nom: 'Fêtes & soirées', emoji: '🎉',
      n: 'Noël/Halloween|anniversaire/mariage|cadeau/ballon|guirlande/masque|feu d\'artifice/bougie|déguisement/karaoké|Pâques/carnaval|œuf de Pâques/calendrier de l\'Avent|nouvel an/fête de la musique|piñata/chasse au trésor|père Noël/lapin de Pâques|invitation/surprise|boum/pique-nique|action ou vérité/cache-cache|auto-tamponneuse/grande roue|soirée pyjama/barbecue|bûche/barbe à papa|feu de camp/bal masqué|photomaton/piñata|gâteau d\'anniversaire/sapin de Noël',
      h: 'Noël/réveillon|Halloween/carnaval|confettis/serpentins|guirlande/banderole|bougie/feu de Bengale|feu d\'artifice/pétard|cadeau/surprise|invitation/faire-part|bûche/galette des rois|pique-nique/barbecue|soirée pyjama/nuit blanche|grande roue/manège|chasse au trésor/escape game|cache-cache/chat perché|œuf en chocolat/lapin en chocolat|père Noël/lutin|mariage/fiançailles|fête des pères/fête des mères|masque/maquillage|déguisement/costume' },

    { id: 'technologie', nom: 'Tech & réseaux', emoji: '💻',
      n: 'ordinateur/imprimante|clé USB/câble|wifi/batterie|appli/site web|télé/radio|écran/clavier|casque VR/montre connectée|appareil photo/console|mot de passe/émoji|selfie/notification|enceinte connectée/télécommande|chargeur/GPS|internet/électricité|calculatrice/tablette|e-mail/réseau social|virus/antenne|laser/lampe torche|robot/satellite|smartphone/imprimante 3D|vidéo/podcast',
      h: 'tablette/liseuse|ordinateur portable/ordinateur fixe|souris/pavé tactile|SMS/message vocal|e-mail/SMS|appel/visio|4G/5G|clé USB/disque dur|chargeur/batterie externe|câble/rallonge|imprimante/scanner|application/logiciel|site web/blog|mot de passe/code PIN|émoji/sticker|GIF/mème|like/commentaire|story/live|selfie/autoportrait|webcam/appareil photo|robot/cyborg|console/borne d\'arcade|abonné/follower' },

    { id: 'fantastique', nom: 'Fantastique & Vikings', emoji: '🐉',
      n: 'dragon/licorne|sorcière/sirène|vampire/elfe|zombie/fée|chevalier/pirate|château/drakkar|baguette magique/balai volant|trésor/potion|géant/nain|viking/samouraï|hache/bouclier|casque à cornes/couronne|ogre/lutin|troll/phénix|kraken/pégase|grimoire/boule de cristal|magicien/roi|princesse/sorcier|Zeus/Odin|tapis volant/lampe magique',
      h: 'dragon/wyverne|zombie/momie|sorcier/magicien|elfe/lutin|nain/gnome|troll/ogre|géant/cyclope|sirène/nymphe|licorne/pégase|griffon/hippogriffe|potion/élixir|sortilège/malédiction|baguette magique/bâton de sorcier|chevalier/paladin|château/forteresse|donjon/cachot|hache/marteau de guerre|viking/barbare|drakkar/bateau pirate|Thor/Zeus|Valhalla/Olympe|rune/hiéroglyphe|bouclier/armure|couronne/diadème|grimoire/parchemin|kraken/serpent de mer|vampire/loup-garou' },

    { id: 'espace', nom: 'Sciences & espace', emoji: '🚀',
      n: 'soleil/lune|étoile/planète|fusée/satellite|astronaute/alien|télescope/boussole|aimant/loupe|laboratoire/observatoire|expérience/invention|éclipse/aurore boréale|trou noir/étoile filante|OVNI/comète|gravité/oxygène|dinosaure/robot|atome/planète|volcan/météorite|Terre/Mars|squelette/fossile|microscope/fusée|calculatrice/sablier|chimiste/astronome',
      h: 'Mars/Vénus|Jupiter/Saturne|étoile filante/comète|comète/astéroïde|astéroïde/météorite|galaxie/nébuleuse|télescope/jumelles|astronaute/cosmonaute|fusée/navette spatiale|station spatiale/base lunaire|alien/martien|OVNI/soucoupe volante|dinosaure/mammouth|T-rex/vélociraptor|atome/molécule|éprouvette/pipette|microscope/loupe|éclipse/pleine lune|combinaison spatiale/scaphandre|rover/sonde|fossile/ambre|lune/satellite' }
  ];

  // Liste à plat : { a, b, th (index du thème), h (hard ?) }
  IM.PAIRES = [];
  IM.THEMES.forEach(function (t, ti) {
    [['n', false], ['h', true]].forEach(function (k) {
      t[k[0]].split('|').forEach(function (s) {
        var p = s.split('/');
        IM.PAIRES.push({ a: p[0].trim(), b: p[1].trim(), th: ti, h: k[1] });
      });
    });
  });

  // Mots « neutres » utilisés par les bots comme indices (jamais un mot de la banque).
  IM.INDICES_BOTS = ['rond', 'souvent', 'dehors', 'bruyant', 'couleur', 'doux', 'rapide', 'rigolo', 'vieux', 'chaud', 'froid', 'famille',
    'partager', 'week-end', 'enfance', 'facile', 'long', 'léger', 'lourd', 'rare', 'partout', 'brillant', 'pointu', 'mou', 'collant',
    'cher', 'gratuit', 'matin', 'souvenir', 'dimanche', 'pratique', 'dangereux', 'énorme',
    'minuscule', 'sucré', 'salé', 'piquant', 'mignon', 'bizarre', 'célèbre', 'ancien', 'moderne', 'magique', 'sauvage', 'tranquille'];

  IM.AVATARS = ['🕵️', '🦊', '🐼', '🐸', '🐯', '🦁', '🐷', '🐙', '🦄', '🐲', '🐵', '🐧', '🦉', '🐝', '🦖', '👽', '🤖', '🎃', '🐺', '🦇', '🐻', '🐰', '🦝', '🐨'];
  IM.AV_COULEURS = ['#a855f7', '#f472b6', '#22d3ee', '#facc15', '#4ade80', '#fb923c', '#60a5fa', '#f87171'];
})(typeof window !== 'undefined' ? window : this);
