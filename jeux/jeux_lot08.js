'use strict';
// Lot 08 : 20 jeux d'ambiance de soirée (votes et rires entre amis). Tout est dans une fonction : aucune variable globale.
(()=>{
/* ---------- Banques ---------- */
const SUPER=['s’endormirait le premier pendant une soirée pyjama','oublierait son propre anniversaire','adopterait quinze chats sur un coup de tête','deviendrait célèbre pour une raison complètement idiote','survivrait le plus longtemps sur une île déserte','se perdrait dans un supermarché','rirait au pire moment possible','répondrait à un message trois jours plus tard','mangerait la dernière part de pizza sans demander','parlerait à une plante pour lui remonter le moral',
'se ferait arnaquer par un vendeur de brosses à dents','lancerait une danse au milieu d’un mariage','enverrait un message vocal de dix minutes','se tromperait de prénom en draguant','pleurerait devant un dessin animé','serait le premier à fuir dans un film d’horreur','deviendrait président d’un club de pétanque','achèterait un truc inutile à trois heures du matin','inventerait l’excuse la plus folle pour un retard','garderait un secret… cinq minutes maximum',
'se ferait adopter par une famille de canards','transformerait une petite fête en soirée inoubliable','tomberait amoureux d’un personnage de jeu vidéo','ferait une sieste pendant un concert','se lancerait dans une carrière de chanteur sous la douche','tricherait à un jeu de société','prendrait cinquante photos du même coucher de soleil','retournerait toute la cuisine pour faire des crêpes','chercherait ses clés alors qu’elles sont dans sa poche','répondrait « hein ? » à chaque question',
'se ferait des amis dans une file d’attente','ouvrirait un restaurant de pâtes au ketchup','crierait le plus fort devant un match','lirait le dernier chapitre d’un livre en premier','changerait de coupe de cheveux tous les mois','refuserait de perdre à pierre-feuille-ciseaux','arriverait en retard à son propre mariage','se déguiserait même quand ce n’est pas demandé','mangerait un piment entier pour un pari','tomberait dans une piscine tout habillé',
'prendrait un accent bizarre sans s’en rendre compte','ferait la queue deux heures pour un beignet','adopterait l’animal de compagnie le plus étrange','survivrait à une invasion de zombies','se ferait sortir d’une bibliothèque pour bruit','resterait coincé dans un toboggan','deviendrait milliardaire grâce à une idée stupide','ferait la fête jusqu’à l’aube… puis dormirait trois jours','mettrait du fromage dans tous ses plats','enverrait un message gênant à la mauvaise personne',
'serait élu délégué sans même se présenter','ferait rire toute la classe pendant un contrôle','lancerait une chaîne de vidéos de cuisine ratée','s’inquiéterait le plus pour un rien','donnerait le meilleur conseil à trois heures du matin','connaîtrait les paroles de toutes les chansons de la soirée','se ferait voler son goûter par une mouette','ferait un discours émouvant sans l’avoir préparé','partirait vivre à la montagne avec des chèvres','dirait « encore cinq minutes » le plus souvent'];
const MAJ=[['Le meilleur moment d’une soirée ?','L’arrivée des invités','Le repas','Les jeux','Le fou rire de 2 h du matin'],['La meilleure pizza ?','Quatre fromages','Margherita','Ananas-jambon','Chorizo'],['Le super-pouvoir rêvé ?','Voler','Être invisible','Lire dans les pensées','Se téléporter'],['Le pire bruit du monde ?','La craie sur le tableau','Quelqu’un qui mâche fort','Le réveil','Un moustique la nuit'],['Les vacances parfaites ?','Plage','Montagne','Grande ville','Rester sous la couette'],
['Le meilleur goûter ?','Crêpes','Gaufres','Pain au chocolat','Fruits'],['Tu gagnes un million : tu fais quoi ?','Tout dépenser','Tout économiser','Tout donner','Acheter une île'],['L’animal le plus sympa ?','Chien','Chat','Loutre','Manchot'],['Le meilleur repas de la journée ?','Le petit-déjeuner','Le déjeuner','Le goûter','Le dîner'],['Le pire moment de la semaine ?','Lundi matin','Mercredi midi','Dimanche soir','Vendredi 17 h'],
['La meilleure saison ?','Printemps','Été','Automne','Hiver'],['Pour un film en soirée ?','Comédie','Horreur','Action','Dessin animé'],['Le meilleur dessert ?','Mousse au chocolat','Tarte aux pommes','Glace','Tiramisu'],['Quelle époque visiter ?','Les dinosaures','Les chevaliers','Les années 80','Le futur'],['Tu te réveilles en animal : lequel ?','Aigle','Dauphin','Chat','Paresseux'],
['La pire corvée ?','La vaisselle','Ranger sa chambre','Sortir les poubelles','Étendre le linge'],['Le meilleur parfum de glace ?','Vanille','Chocolat','Fraise','Pistache'],['Le meilleur endroit pour une fête ?','Une plage','Un salon','Un toit-terrasse','Une cabane'],['Tu préfères perdre…','Ton téléphone','Tes clés','Ton portefeuille','Ta voix pendant une semaine'],['La meilleure boisson ?','Jus d’orange','Chocolat chaud','Limonade','Eau'],
['Le métier le plus cool ?','Astronaute','Chef cuisinier','Vétérinaire','Créateur de vidéos'],['La pire chose à oublier en vacances ?','Le chargeur','Le maillot de bain','La brosse à dents','Les chaussettes'],['Le meilleur jour de la semaine ?','Vendredi','Samedi','Dimanche','Mercredi'],['La pire odeur ?','Les pieds','Le chou','L’œuf pourri','La poubelle'],['Le meilleur moyen de transport ?','Vélo','Train','Avion','Trottinette'],
['La meilleure sauce ?','Ketchup','Mayonnaise','Barbecue','Moutarde'],['L’heure du coucher le week-end ?','Avant minuit','Vers 1 h','Vers 3 h','Je ne dors pas'],['Le meilleur jeu de récré ?','Le loup','La balle aux prisonniers','Cache-cache','Les billes'],['Le pire légume ?','Les endives','Les choux de Bruxelles','Les épinards','Le céleri'],['Le meilleur moment de la journée ?','Le matin','Midi','Le soir','La nuit'],
['Le pire endroit pour s’endormir ?','En classe','Dans le bus','Au cinéma','À un repas de famille']];
const CADEAUX=['Une chaussette usagée (une seule)','Un abonnement d’un an au journal des pigeons','Une boîte vide joliment emballée','Ton portrait dessiné avec les pieds','Un caillou prénommé Gérard','Un pot de moutarde de 5 kilos','Une cassette de bruits de frigo','Un livre de recettes 100 % navet','Un bon pour un câlin de ton oncle','Un pull avec ta tête brodée dessus',
'Une collection de bouchons de stylo mâchouillés','Un cactus en peluche qui pique quand même','Un parapluie troué au milieu','Un aquarium sans poisson','Un poisson sans aquarium','Une brosse à dents d’occasion','Un calendrier de l’année dernière','Un tapis de souris en forme de fromage','Un sifflet pour appeler les escargots','Un kit pour élever des moustiques',
'Une lampe qui s’éteint quand on l’allume','Un mug percé','Une perruque de clown encore mouillée','Un bon d’achat de 2 euros, expiré','Une statue de toi en beurre','Un film de 4 heures sur la vie des cailloux','Un chapeau pour chien','Une demi-baguette','Un bocal d’air de la montagne','Un puzzle de 5 000 pièces toutes blanches',
'Une chanson sur toi, jouée à la flûte à bec','Une trottinette sans roues','Un coussin péteur… déjà bien utilisé','La photo encadrée du cadeau qu’on voulait t’offrir','Un abonnement à la salle de sport pour ton chat','Des lunettes de soleil pour la nuit','Un réveil qui sonne toutes les 10 minutes','Un costume de banane taille enfant','Un poème de 12 pages sur les nuages','Un gant de toilette brodé « Bisous »',
'Une tirelire déjà vide','Un sac de feuilles mortes','Une boule à neige avec un pigeon dedans','Une crème contre les mauvais jeux de mots','Un savon en forme de pied','Un œuf en plastique à couver','Un trophée « Participant à la vie »','Une pelle à tarte sans tarte','Des chaussons de randonnée','La carte au trésor de ton propre jardin',
'Un mode d’emploi pour respirer','Le plan d’une ville qui n’existe pas','Un dentier de collection','Une boîte de 300 trombones','Un hamac pour hamster','Un ticket de bus déjà composté','Un oreiller en pierre','Un bonnet avec des oreilles de vache','Une figurine de toi, en plus petit et plus triste','Un sachet de sel parfumé à la fraise'];
const OCCAS=['son anniversaire','sa remise de diplôme','son premier jour de vacances','sa crémaillère','son grand départ en voyage','la fête des voisins','Noël','la fin des examens','son nouveau travail','sa victoire au tournoi de belote',
'le grand rangement de sa chambre','son permis enfin réussi','la fin de son gros rhume','la Saint-Valentin','son retour de colonie','sa coupe de cheveux ratée','l’arrivée de son poisson rouge','son premier marathon (à pied, presque)','son passage en dernière année','sa fête de départ',
'son centième message vocal','sa journée sans téléphone','son mariage avec son canapé','la fête de la musique','son déménagement','son élection comme délégué','sa première crêpe réussie','le Nouvel An','sa sortie de l’hôpital après une entorse','son concert de flûte à bec'];
const AUTEUR=['Ton talent caché le plus inutile','Ce que tu ferais si tu étais invisible une journée','La phrase que tu dis beaucoup trop souvent','Le plat que tu pourrais manger toute ta vie','Le pire cadeau que tu aies reçu','Le rêve le plus bizarre que tu aies fait','Ce que tu emportes sur une île déserte','Le métier que tu ferais dans une autre vie','Ta peur la plus ridicule','Le surnom que tu aurais voulu avoir',
'Ton pire souvenir de cantine','Ce que tu achètes avec 1 000 euros à dépenser en une heure','Le nom que tu donnerais à ton dragon','Ta technique secrète pour t’endormir','La chose que tu ne prêterais jamais','Ton plan si les zombies arrivent demain','Le titre du film de ta vie','La dernière chose qui t’a fait rire aux larmes','Ton excuse préférée pour être en retard','Ce que tu dirais à toi-même à 5 ans',
'Le pire prénom pour un chat','Ton record le plus bizarre','Ce que tu cuisines quand tu es seul','Le pouvoir que tu voudrais pour une seule journée','Le pire job d’été possible','Ce que tu fais en premier en te réveillant','L’objet le plus étrange de ta chambre','Le défaut que tu trouves mignon chez les autres','Ta première mesure si tu étais président','Le nom de ton futur restaurant'];
const SONDAGE=['Tu as déjà fait semblant de rire à une blague que tu n’avais pas comprise ?','Tu as déjà parlé tout seul dans la rue ?','Tu as déjà mangé un truc tombé par terre ?','Tu as déjà envoyé un message à la mauvaise personne ?','Tu as déjà fait semblant d’être malade pour éviter quelque chose ?','Tu as déjà pleuré devant un film d’animation ?','Tu as déjà chanté à fond dans ta chambre en pensant que personne n’entendait ?','Tu as déjà oublié le prénom de quelqu’un juste après l’avoir entendu ?','Tu as déjà dormi plus de 12 heures d’affilée ?','Tu as déjà fait semblant de téléphoner pour éviter quelqu’un ?',
'Tu as déjà ri si fort que tu as fait un bruit bizarre ?','Tu as déjà raté ton arrêt de bus parce que tu rêvassais ?','Tu as déjà gardé un secret plus d’un an ?','Tu as déjà dansé seul devant un miroir ?','Tu as déjà mangé le dessert avant le plat ?','Tu as déjà répondu « vous aussi » à un serveur qui te souhaitait bon appétit ?','Tu as déjà eu un fou rire pendant un moment très sérieux ?','Tu as déjà inventé une excuse pour ne pas aller à une fête ?','Tu as déjà fouillé le frigo à 3 heures du matin ?','Tu as déjà offert un cadeau qu’on t’avait offert ?',
'Tu as déjà répondu au salut de quelqu’un qui saluait une autre personne ?','Tu as déjà porté un vêtement à l’envers toute une journée ?','Tu as déjà regardé une série entière en un week-end ?','Tu as déjà eu peur d’une araignée minuscule ?','Tu as déjà fait tomber ton téléphone dans l’eau ?','Tu as déjà raconté un rêve comme si c’était vrai ?','Tu as déjà été jaloux d’un chien ou d’un chat ?','Tu as déjà appris une danse entière grâce à une vidéo ?','Tu as déjà dormi en cours ?','Tu as déjà fait un vœu en soufflant sur un pissenlit ?'];
const POUVOIRS=[['Voler dans les airs','seulement à 3 cm du sol'],['Devenir invisible','uniquement quand personne ne te regarde'],['Lire dans les pensées','seulement celles des pigeons'],['Te téléporter','toujours dans la cuisine de ta grand-mère'],['Une force surhumaine','uniquement pour ouvrir des pots de confiture'],['Arrêter le temps','pendant exactement une seconde'],['Parler aux animaux','ils ne parlent que de leur repas'],['Courir à la vitesse de l’éclair','mais en marche arrière'],['Respirer sous l’eau','mais plus du tout dans l’air'],['Cracher du feu','seulement après avoir mangé de la moutarde'],
['Changer de visage','tu gardes toujours le même nez de clown'],['Voir à travers les murs','seulement ceux de ton propre placard'],['Faire pousser des plantes','uniquement des brocolis'],['Guérir les bobos','en chantant faux à pleine voix'],['Contrôler la météo','il pleut sur toi à chaque fois'],['Te cloner','tes clones sont tous de mauvaise humeur'],['Devenir un génie','seulement entre 3 h et 4 h du matin'],['Rétrécir','sans pouvoir regrandir avant le lendemain'],['Devenir géant','tes vêtements, eux, ne grandissent pas'],['Maîtriser l’électricité','tu fais sauter les plombs quand tu éternues'],
['Voyager dans le temps','seulement 5 minutes dans le passé'],['Bouger les objets par la pensée','seulement les petites cuillères'],['Ne plus jamais dormir','mais bâiller toute la journée'],['Sauter à 50 mètres','l’atterrissage n’est pas fourni'],['Devenir élastique','tu fais « boing » à chaque pas'],['Briller dans le noir','impossible de t’éteindre pour dormir'],['Prédire l’avenir','seulement la météo d’hier'],['Chanter comme une star','seulement des génériques de dessins animés'],['Parler toutes les langues','toujours avec un accent de pirate'],['Une mémoire parfaite','tu n’oublies plus jamais aucune pub']];
const UNI=[['Un fruit','🍎 Pomme','🍌 Banane','🍓 Fraise','🍊 Orange','🍇 Raisin','🥝 Kiwi'],['Un animal de la ferme','🐄 Vache','🐖 Cochon','🐔 Poule','🐑 Mouton','🐴 Cheval','🦆 Canard'],['Une couleur','🟥 Rouge','🟦 Bleu','🟩 Vert','🟨 Jaune','🟪 Violet','🟧 Orange'],['Un sport','⚽ Foot','🏀 Basket','🎾 Tennis','🏊 Natation','🥋 Judo','🏉 Rugby'],['Un instrument','🎸 Guitare','🎹 Piano','🥁 Batterie','🎻 Violon','🎺 Trompette','🎷 Saxophone'],
['Un dessert','🍨 Glace','🍰 Gâteau','🥞 Crêpe','🍪 Cookie','🍩 Beignet','🥧 Tarte'],['Un moyen de transport','🚗 Voiture','🚲 Vélo','🚆 Train','✈️ Avion','⛵ Bateau','🚌 Bus'],['Un légume','🥕 Carotte','🥦 Brocoli','🥒 Concombre','🌽 Maïs','🍆 Aubergine','🥔 Pomme de terre'],['Un animal de la savane','🦁 Lion','🦒 Girafe','🦓 Zèbre','🐘 Éléphant','🦛 Hippopotame','🦏 Rhinocéros'],['Une planète','🔴 Mars','🪐 Saturne','🟠 Jupiter','🟡 Vénus','⚫ Mercure','🔵 Neptune'],
['Un métier','🚒 Pompier','🩺 Médecin','🍳 Cuisinier','👮 Policier','📚 Professeur','🚀 Astronaute'],['Une météo','☀️ Soleil','🌧️ Pluie','❄️ Neige','⛈️ Orage','🌬️ Vent','🌫️ Brouillard'],['Un animal marin','🦈 Requin','🐬 Dauphin','🐳 Baleine','🐙 Pieuvre','🦀 Crabe','🐢 Tortue'],['Une boisson','💧 Eau','🧃 Jus de fruits','🥛 Lait','☕ Chocolat chaud','🍋 Limonade','🍵 Thé'],['Un objet de la trousse','🖊️ Stylo','📏 Règle','✏️ Crayon','🧽 Gomme','✂️ Ciseaux','🖍️ Feutre'],
['Un pays','🇫🇷 France','🇮🇹 Italie','🇪🇸 Espagne','🇯🇵 Japon','🇧🇷 Brésil','🇨🇦 Canada'],['Une pièce de la maison','🍳 Cuisine','🛋️ Salon','🛏️ Chambre','🛁 Salle de bain','📦 Grenier','🚗 Garage'],['Un chiffre de 1 à 6','⚀ 1','⚁ 2','⚂ 3','⚃ 4','⚄ 5','⚅ 6'],['Un plat','🍕 Pizza','🍔 Burger','🍝 Pâtes','🍣 Sushis','🍟 Frites','🌮 Tacos'],['Un insecte','🐝 Abeille','🐜 Fourmi','🐞 Coccinelle','🦋 Papillon','🪰 Mouche','🦟 Moustique'],
['Un vêtement','👕 T-shirt','👖 Jean','🧥 Manteau','🧢 Casquette','🧣 Écharpe','🧦 Chaussettes'],['Un oiseau','🕊️ Colombe','🦅 Aigle','🦜 Perroquet','🦉 Hibou','🐧 Manchot','🦩 Flamant rose'],['Un monstre','🧛 Vampire','🧟 Zombie','👻 Fantôme','🐺 Loup-garou','🧌 Troll','🐉 Dragon'],['Un jeu de récré','🐺 Le loup','🙈 Cache-cache','🔢 La marelle','🔮 Les billes','🪢 La corde à sauter','🧊 Chat perché'],['Un lieu de vacances','🏖️ Plage','🏔️ Montagne','⛺ Camping','🏙️ Grande ville','🌾 Campagne','🏝️ Île'],
['Une forme','⚪ Rond','⬛ Carré','🔺 Triangle','⭐ Étoile','❤️ Cœur','🔷 Losange'],['Un fromage','🧀 Camembert','🧀 Comté','🧀 Emmental','🧀 Roquefort','🧀 Brie','🧀 Chèvre'],['Une émotion','😄 Joie','😠 Colère','😱 Peur','😢 Tristesse','😲 Surprise','🤢 Dégoût'],['Un outil','🔨 Marteau','🪛 Tournevis','🪚 Scie','🔧 Clé','🪜 Échelle','📐 Équerre'],['Une fleur','🌹 Rose','🌷 Tulipe','🌻 Tournesol','🌼 Marguerite','🪻 Lavande','🌺 Hibiscus']];
const TIER=[['Les garnitures de pizza','Ananas','Champignons','Olives','Chorizo','Œuf'],['Les corvées','Vaisselle','Aspirateur','Poubelles','Lessive','Ranger sa chambre'],['Les petits-déjeuners','Céréales','Tartines','Crêpes','Œufs au plat','Rien du tout'],['Les animaux de compagnie','Chat','Chien','Hamster','Poisson rouge','Serpent'],['Les façons de se réveiller','Le réveil','Quelqu’un qui crie','Le soleil','Un chat sur la tête','Le camion poubelle'],
['Les desserts','Tiramisu','Crème brûlée','Salade de fruits','Fondant au chocolat','Riz au lait'],['Les sauces','Ketchup','Mayonnaise','Moutarde','Barbecue','Sauce piquante'],['Les transports','Trottinette','Bus','Vélo','Voiture','Téléphérique'],['Les jours de la semaine','Lundi','Mercredi','Vendredi','Samedi','Dimanche'],['Les fêtes','Noël','Halloween','Anniversaire','Nouvel An','Carnaval'],
['Les super-pouvoirs','Voler','Invisibilité','Téléportation','Super force','Lire les pensées'],['Les légumes','Brocoli','Carotte','Épinards','Haricots verts','Chou-fleur'],['Les bruits agaçants','Quelqu’un qui mâche fort','Un ronflement','La craie sur le tableau','Un moustique','Un klaxon'],['Les dimanches','Grasse matinée','Balade','Jeux vidéo','Repas de famille','Devoirs'],['Les fromages','Camembert','Comté','Roquefort','Mozzarella','Chèvre'],
['Les monstres','Vampire','Zombie','Loup-garou','Fantôme','Momie'],['Les boissons chaudes','Chocolat chaud','Thé','Café','Tisane','Lait chaud au miel'],['Les endroits pour dormir','Un lit','Un canapé','Un hamac','Une tente','La banquette arrière'],['Les jeux de plateau','Les cartes','Les dominos','Les dames','Les échecs','Les petits chevaux'],['Les fruits','Mangue','Pomme','Banane','Pastèque','Kiwi'],
['Les métiers de rêve','Astronaute','Chef cuisinier','Vétérinaire','Pilote','Archéologue'],['Les insectes','Coccinelle','Abeille','Moustique','Papillon','Cafard'],['Les matières','Maths','Français','Sport','Histoire','Musique'],['La météo','Canicule','Neige','Pluie fine','Orage','Brouillard'],['Les snacks de soirée','Chips','Pop-corn','Bonbons','Mini-pizzas','Bâtonnets de carotte'],
['Les façons de dire au revoir','La bise','Le câlin','Le check','Le signe de la main','Partir sans rien dire'],['Les pâtes','Spaghettis','Coquillettes','Lasagnes','Raviolis','Penne'],['Les vacances','Plage','Ski','Camping','Musées','Croisière'],['Les animaux marins','Requin','Dauphin','Méduse','Poulpe','Hippocampe'],['Les sports','Foot','Natation','Équitation','Ping-pong','Escalade'],
['Les bonbons','Guimauve','Réglisse','Sucette','Bonbon acidulé','Caramel mou']];
const TIERS=[['S','🤩'],['A','😀'],['B','🙂'],['C','😐'],['D','🤢']];
const QS=[['Ton plat de rêve ?','Pizza','Sushis','Raclette','Pâtes carbonara'],['Ta pire peur ?','Les araignées','Le noir','Le vide','Les clowns'],['Ton réveil idéal ?','7 h','9 h','Midi','Quand je veux'],['Si tu étais un animal ?','Chat','Loup','Paresseux','Dauphin'],['Ton super-pouvoir ?','Voler','Invisibilité','Téléportation','Lire les pensées'],
['En soirée, tu es plutôt…','Sur la piste de danse','Près du buffet','Dans la cuisine à discuter','Endormi sur le canapé'],['Ta saison préférée ?','Printemps','Été','Automne','Hiver'],['Ton dessert ?','Glace','Gâteau au chocolat','Crêpes','Fruits'],['Ton pire défaut ?','Toujours en retard','Têtu','Gourmand','Bavard'],['Le film idéal ?','Comédie','Horreur','Action','Romance'],
['Ta boisson ?','Jus d’orange','Chocolat chaud','Limonade','Eau'],['Tu ranges ta chambre…','Tous les jours','Chaque semaine','Quand on me force','Jamais'],['Ton endroit de rêve ?','Plage','Montagne','Grande ville','Forêt'],['Ton goûter ?','Pain au chocolat','Gaufres','Biscuits','Fruits'],['Sous la douche, tu…','Chantes','Réfléchis à ta vie','Te dépêches','Restes une heure'],
['Ton jour préféré ?','Vendredi','Samedi','Dimanche','Mercredi'],['Chat ou chien ?','Chat','Chien','Les deux','Aucun'],['Ton talent caché ?','Cuisine','Dessin','Danse','Imitations'],['Tes vacances ?','Farniente','Aventure','Visites','Famille'],['Ton métier rêvé, enfant ?','Pompier','Vétérinaire','Astronaute','Sportif professionnel'],
['La pire corvée pour toi ?','Vaisselle','Ranger','Poubelles','Linge'],['Ta matière préférée ?','Maths','Français','Sport','Arts plastiques'],['Tu te couches…','Avant 22 h','Vers minuit','Vers 2 h','Au lever du soleil'],['Ton jeu de récré ?','Le loup','Cache-cache','Les billes','La balle aux prisonniers'],['Ta glace ?','Vanille','Chocolat','Fraise','Pistache'],
['Avec 100 euros, tu…','Les dépenses','Les économises','Fais un cadeau','Achètes des bonbons'],['Ta musique ?','Rap','Pop','Rock','Électro'],['Au restaurant, tu prends…','Toujours la même chose','Le plat le plus bizarre','Comme le voisin','Le moins cher'],['Ton émoji favori ?','😂','❤️','👍','🙄'],['Tu es plutôt…','Du matin','Du soir','Des deux','De la sieste']];
const MIME=[['Promener un chien qui ne veut pas avancer','🐕'],['Skier sur une piste verglacée','⛷️'],['Manger une glace qui fond trop vite','🍦'],['Essayer d’attraper une mouche','🪰'],['Monter un meuble sans la notice','🪛'],['Se réveiller en retard le jour d’un examen','⏰'],['Danser sous la pluie','🌧️'],['Rater une omelette qui colle','🍳'],['Jouer de la batterie avec des casseroles','🥁'],['Marcher pieds nus sur des petites briques','🧱'],
['Changer la couche d’un bébé','👶'],['Pêcher un énorme poisson','🎣'],['Se faire piquer par une abeille','🐝'],['Chercher ses clés partout','🔑'],['Rater un selfie','🤳'],['Gonfler un ballon qui éclate','🎈'],['Ramer dans un canoë','🛶'],['Peindre un mur au rouleau','🖌️'],['Promener un chat en laisse','🐈'],['Surfer sur une énorme vague','🏄'],
['Escalader une falaise','🧗'],['Lutter contre un parapluie qui se retourne','☂️'],['Faire la vaisselle à la main','🍽️'],['Traire une vache','🐄'],['Jongler avec trois oranges','🍊'],['Enfiler un pantalon trop serré','👖'],['Ouvrir un cadeau décevant','🎁'],['Manger des spaghettis très longs','🍝'],['Faire un discours à un mariage','🎤'],['Tondre la pelouse','🌱'],
['Conduire un tracteur','🚜'],['Patiner pour la première fois','⛸️'],['Couper des oignons en pleurant','🧅'],['Attendre le bus sous la neige','🚌'],['Dompter un lion au cirque','🦁'],['Se brosser les dents à moitié endormi','🪥'],['Monter à cheval','🐴'],['Allumer un feu de camp','🔥'],['Faire du yoga','🧘'],['Marquer un panier au basket','🏀'],
['Être un robot en panne de batterie','🤖'],['Faire tourner une pâte à pizza','🍕']];
const PARI=[['Je tiens N secondes sur un pied, les yeux fermés',[5,10,15,20,30,45]],['Je fais N sauts sur place sans m’arrêter',[10,20,30,40,50,75]],['Je cite N pays en 20 secondes',[5,8,10,12,15,20]],['Je cite N animaux qui commencent par C en 30 secondes',[2,4,5,6,8,10]],['Je tiens N secondes sans cligner des yeux',[5,10,15,20,25,30]],
['Je fais N pompes d’affilée',[3,5,8,10,15,20]],['Je cite N fruits en 15 secondes',[3,5,7,9,11,13]],['Je chante N secondes d’une chanson sans me tromper de paroles',[10,15,20,30,45,60]],['Je dis N mots qui riment avec « bateau » en 20 secondes',[3,4,5,6,8,10]],['Je tiens N secondes en position de la chaise contre un mur',[10,20,30,45,60,90]],
['Je cite N prénoms qui commencent par M en 20 secondes',[3,5,6,8,10,12]],['Je fais N flexions d’affilée',[5,10,15,20,25,30]],['Je reste N secondes sans rire pendant que les autres font des grimaces',[5,10,15,20,30,40]],['Je garde une cuillère en équilibre sur mon nez pendant N secondes',[1,2,3,5,8,12]],['Je cite N couleurs en 10 secondes',[3,4,5,6,7,8]],
['Je dis N fois de suite « un chasseur sachant chasser » sans me tromper',[1,2,3,4,5,6]],['Je trouve N objets bleus dans la pièce en 20 secondes',[1,2,3,4,5,6]],['Je cite N métiers en 15 secondes',[3,5,6,8,10,12]],['Je tiens N secondes sur la pointe des pieds',[5,10,15,20,30,45]],['Je fais N tours sur moi-même puis je marche droit sur trois pas',[1,2,3,4,5,7]],
['Je cite N sports en 15 secondes',[3,5,6,8,10,12]],['Je fais N clins d’œil en 10 secondes',[3,5,8,10,15,20]],['Je raconte une histoire de N phrases sans dire « euh »',[2,3,4,5,6,8]],['Je cite N mots de plus de 10 lettres en 30 secondes',[1,2,3,4,5,6]],['Je mime N animaux que les autres reconnaissent en 30 secondes',[1,2,3,4,5,6]],
['Je cite N pays d’Afrique en 30 secondes',[2,3,5,7,9,12]],['Je cite N capitales en 20 secondes',[2,4,5,6,8,10]],['Je récite N mois de l’année à l’envers sans me tromper',[3,5,7,9,11,12]],['Je cite N légumes en 15 secondes',[3,4,5,6,8,10]],['Je tiens N secondes à cloche-pied en me touchant le nez',[5,10,15,20,30,40]]];
const PROCES=['Avoir mangé toutes les chips avant l’arrivée des invités','Avoir mis du sel dans le jus d’orange','Avoir changé le mot de passe du wifi sans prévenir','Avoir lancé la même chanson 14 fois de suite','Avoir caché la télécommande dans le frigo','Avoir réveillé tout le monde à 6 h pour faire du yoga','Avoir offert une plante en plastique en jurant qu’elle était vraie','Avoir dévoilé la fin d’une série','Avoir répondu « ok » à un message de trois pages','Avoir remis le paquet de biscuits vide dans le placard',
'Avoir dansé sur la table du salon','Avoir donné un surnom ridicule au chat des voisins','Avoir pris 200 photos floues de la soirée','Avoir triché à pierre-feuille-ciseaux','Avoir porté des chaussettes avec des sandales','Avoir chanté faux au karaoké… exprès','Avoir volé la meilleure place du canapé','Avoir mis du ketchup sur des pâtes au saumon','Avoir laissé le frigo ouvert toute la nuit','Avoir ronflé pendant le film',
'Avoir raconté la même blague pour la cinquième fois','Avoir mangé la part de gâteau d’anniversaire d’un autre','Avoir caché un réveil sous le lit d’un ami','Avoir emprunté un pull sans demander','Avoir fait croire qu’un fantôme vivait au grenier','Avoir dessiné des moustaches sur les photos de famille','Avoir rendu un livre emprunté… trois ans plus tard','Avoir appuyé sur tous les boutons de l’ascenseur','Avoir dit « j’arrive dans 5 minutes » en étant encore au lit','Avoir parlé avec un faux accent toute la soirée'];
const ING=['Banane','Brocoli','Chocolat fondu','Cornichon','Fraise','Moutarde','Lait de coco','Ketchup','Mangue','Sardine','Miel','Ail','Avocat','Glace vanille','Piment','Céleri','Myrtilles','Fromage râpé','Jus d’orange','Pop-corn',
'Chewing-gum','Menthe','Betterave','Bonbons acidulés','Chantilly','Oignon','Ananas','Lardons','Thé glacé','Cacahuètes','Kiwi','Mayonnaise','Pastèque','Épinards','Sirop de grenadine','Fromage blanc','Croquettes pour chat','Cannelle','Tomate','Caramel'];
const CLIENTS=['réveiller un dragon grincheux','consoler un fantôme triste','redonner la forme à un catcheur à la retraite','séduire un extraterrestre','endormir un bébé lion','guérir le hoquet d’une girafe','fêter l’anniversaire d’un pirate','remonter le moral d’une sorcière sans balai','préparer un marathon de tortues','impressionner un grand chef très snob',
'tenir éveillé un veilleur de nuit','faire chanter juste un chanteur d’opéra','calmer un volcan en colère','aider un espion maladroit à passer inaperçu','réchauffer un manchot frileux','rafraîchir un chameau en plein désert','faire rire un clown déprimé','donner des ailes à un cochon','réconcilier deux voisins fâchés','nourrir un robot affamé',
'faire pousser la barbe d’un nain de jardin','requinquer un vampire qui a vu le soleil','préparer un astronaute au décollage','rajeunir une momie','gagner un concours de grimaces','donner du courage avant un examen','fêter la victoire d’une équipe de curling','transformer une grenouille en prince','faire danser un ours qui hiberne','soigner un zombie enrhumé'];
const MALAISE=['Tu fais coucou à quelqu’un… qui saluait la personne derrière toi.','Tu appelles ton prof « maman » devant toute la classe.','Ton téléphone sonne à fond pendant une minute de silence.','Tu pousses de toutes tes forces une porte marquée « Tirer », devant une file d’attente.','Tu chantes à tue-tête dans la rue et quelqu’un te fixe.','Tu racontes ta meilleure blague et personne ne rit.','Tu te trompes de prénom en saluant quelqu’un.','Tu rates une marche devant tout le monde.','Ton ventre gargouille très fort pendant un contrôle silencieux.','Tu envoies un message qui parle de quelqu’un… à cette personne.',
'Tu tiens la porte à quelqu’un qui est encore très, très loin.','Tu éclates de rire au cinéma… et tu es le seul.','Tu te présentes deux fois à la même personne dans la même soirée.','Tu fais un câlin à quelqu’un qui te tendait juste la main.','Ton pantalon craque au moment où tu te baisses.','Tu réponds à une question que personne ne t’a posée.','Tu parles depuis cinq minutes dans tes écouteurs… l’appel était coupé.','Tu montres une photo et la suivante sur ton téléphone est très gênante.','Tu fais un grand discours… à la mauvaise réunion.','Tu montes dans une voiture en croyant que c’est celle de tes parents.',
'Ton ventre gargouille pendant un moment romantique.','Tu dis « bisous, je t’aime » en raccrochant… au livreur.','Tu continues à danser alors que la musique s’est arrêtée.','Tu restes coincé dans un tourniquet du métro.','Tu marches avec du papier toilette collé à ta chaussure.','Tu cries « Surprise ! » mais ce n’est pas la bonne personne qui entre.','Tu fais semblant de connaître la chanson et tu inventes les paroles.','Tu éternues en pleine bouchée, juste en face de quelqu’un.','Ton écran est projeté devant toute la classe pendant que tu fais une recherche bizarre.','Tu fais un clin d’œil à quelqu’un et ça ressemble à un tic nerveux.'];
const ESCAL=['Quelqu’un a tout filmé.','Ta mère vient d’arriver.','Ton crush est juste là.','Il y a de l’écho.','Tout le monde se tourne vers toi.','La musique s’arrête net.','Un enfant te montre du doigt.','Quelqu’un chuchote : « Mais qu’est-ce qu’il fait ? »','Tu deviens rouge tomate.','Le silence dure… dure…',
'Ta voix part dans les aigus.','Quelqu’un applaudit, très lentement.','Tu fais semblant que c’était exprès.','La vidéo tourne déjà dans le groupe de la classe.','Ton prof passe juste à ce moment-là.','Un pigeon te regarde, avec pitié.','Tu essaies de rire, ça sort comme un hoquet.','Ta grand-mère commente : « Oh là là… »','Quelqu’un te demande si ça va.','Tu recommences, en pire.',
'Les lumières se rallument d’un coup.','Un photographe passait par là.','En plus, ton téléphone tombe.','Quelqu’un t’appelle par ton prénom en entier.','Le vigile s’approche.','Ton meilleur ami dit : « Je ne le connais pas. »','Un chien se met à aboyer sur toi.','Tu transpires à grosses gouttes.','Il reste encore 20 minutes avant de pouvoir partir.','Quelqu’un crie : « Refais-le ! »'];
const COMPL=['son rire','sa façon de danser','son style','ses idées géniales','sa gentillesse','son talent caché','sa voix','sa façon de raconter les histoires','sa cuisine (même ratée)','son courage',
'son humour','sa coiffure','ses blagues nulles qu’on adore','sa façon de dire bonjour','sa patience','son énergie','ses goûts musicaux','son sens de l’orientation (ou pas)','sa façon de consoler les autres','son sourire',
'son imagination','sa façon de gagner (ou de perdre)','ses messages','son regard','sa démarche','ses talents de détective','sa façon de partager son goûter','son calme','sa créativité','sa fidélité en amitié'];
const PERSOS=[['🦒','la girafe','de la girafe'],['🐸','la grenouille','de la grenouille'],['🐻','l’ours','de l’ours'],['🐧','le manchot','du manchot'],['🦊','le renard','du renard'],['🐷','le cochon','du cochon'],['🐙','la pieuvre','de la pieuvre'],['🦉','le hibou','du hibou'],['🐢','la tortue','de la tortue'],['🦁','le lion','du lion'],['🐰','le lapin','du lapin'],['🦓','le zèbre','du zèbre'],['🐔','la poule','de la poule'],['🐭','la souris','de la souris']];
const COULS=[['rouge','🟥'],['bleu','🟦'],['vert','🟩'],['jaune','🟨'],['violet','🟪'],['orange','🟧']];
const OBJETS=[['🍌','une banane'],['🎈','un ballon'],['🎸','une guitare'],['☂️','un parapluie'],['🍕','une part de pizza'],['🏆','un trophée'],['🕯️','une bougie'],['🎤','un micro'],['🌵','un cactus'],['🥖','une baguette'],['🪀','un yoyo'],['🔦','une lampe de poche'],['🎂','un gâteau'],['🪶','une plume'],['🍍','un ananas'],['🧭','une boussole']];
const CASES=[['Qui ?','Un personnage (ex : ma tante en pyjama)'],['Avec qui ?','Avec… (ex : un pingouin)'],['Où ?','Un endroit (ex : dans un ascenseur)'],['Font quoi ?','Une action au pluriel (ex : dansent la salsa)'],['Pourquoi ?','Une raison (ex : parce que c’est mardi)']];
const MISSIONS=['survivre à une invasion de zombies','braquer la réserve de bonbons de la cantine','traverser le désert à dos de chameau','monter un groupe de musique','ouvrir un food-truck','gagner un concours de danse','partir en road trip sans GPS','rester coincé trois heures dans un ascenseur','préparer le repas de Noël pour vingt personnes','participer à une émission de cuisine',
'construire une cabane dans les arbres','réviser la veille d’un examen','faire le tour du monde en voilier','organiser une fête surprise','sortir d’un escape game en moins d’une heure','tenir une boutique de glaces tout un été','explorer une maison hantée','garder un bébé dragon pendant un week-end','chanter en duo au karaoké','courir un marathon déguisés en bananes',
'démasquer un voleur de chaussettes','fonder la première ville sur Mars','cuisiner un gâteau sans recette','gagner un quiz de culture générale','camper sous un gros orage','lancer une chaîne de vidéos','remporter un tournoi de pétanque','passer une semaine sans téléphone','repeindre toute la maison','rentrer à pied d’une soirée à 3 h du matin',
'sauver le monde avant le goûter','promener un lama dans le métro'];
/* Ce que le robot écrit */
const R_TXT=['Des frites au petit-déjeuner','Je parle aux pigeons','Un hamac dans le salon','Je collectionne les chaussettes orphelines','Bip boup, aucune idée','Le roi du canapé','Une pizza au chocolat','Je compte les moutons à l’envers','Mon grille-pain, jamais','Fuir en trottinette','Les aventures de Boulon','Rien, je dors'];
const R_COMPL=['Ton rire ferait sourire un grille-pain','Même mes circuits admirent ton style','Avec toi, la soirée a toujours du réseau','Tu brilles plus que tous mes voyants','Tu racontes mieux qu’un livre audio','Ta gentillesse mériterait une médaille'];
const R_DEF=['Objection ! J’étais en pleine mise à jour à ce moment-là.','Je suis un robot, je ne mange pas de chips… enfin, presque.','C’est un coup monté par le grille-pain.','Regardez mes bras : ils sont bien trop courts pour ça.','Je plaide coupable… d’être trop charmant.','Je ne dirai rien sans mon avocat, le tournevis.'];
const R_CASES=[['Un pirate à lunettes','Ma tante Josiane','Un hamster géant','Le directeur de l’école','Un fantôme timide','Un cow-boy en pyjama'],['un pingouin','sa grand-mère','trois poulets','un robot cuisinier','le facteur','une licorne fatiguée'],['dans un ascenseur','sur la Lune','au fond de la piscine','dans un supermarché','sur le toit de l’école','dans une baignoire'],['dansent la salsa','mangent une raclette','construisent une fusée','font un concours de grimaces','chantent à l’opéra','jouent aux billes'],['parce que la Lune est carrée','pour impressionner un pigeon','parce que c’est mardi','pour sauver le monde','parce qu’ils ont perdu un pari','parce que le wifi ne marche plus']];

/* ---------- Outils ---------- */
const pres=i=>!!S.j[i]&&!S.j[i].abs;
const tousO=(e,r,sauf)=>e.o.filter(i=>pres(i)&&i!==sauf).every(i=>r[i]!==undefined);
const nbR=r=>Object.keys(r||{}).length;
const compte=r=>{ const n={}; for(const p in r) n[r[p]]=(n[r[p]]||0)+1; return n; };
const tops=n=>{ const m=Math.max(0,...Object.values(n)); return m?Object.keys(n).filter(k=>n[k]===m):[]; };
const ja=o=>`data-a='${JSON.stringify(o).replace(/'/g,'&#39;')}'`;
const btns=(l,f,cl=()=>'',col=0)=>`<div class="choix"${col?` style="grid-template-columns:repeat(${col},1fr)"`:''}>${l.map((t,i)=>`<button ${ja(f(i))} class="${cl(i)}">${t}</button>`).join('')}</div>`;
const btnJ=(l,cle,x={})=>btns(l.map(i=>i===moi?'🙋 Moi':nom(i)),k=>({...x,[cle]:l[k]}));
const att=(n,t)=>`<p class="centre">⏳ ${n} sur ${t} ont joué…</p>`;
const tete=(e,n,t='Manche')=>`<p class="centre">${t} ${e.i+1} sur ${n}</p>`;
const boite=h=>`<div class="carte centre">${h}</div>`;
const spect='<p class="centre">Tu joueras à la prochaine manche 😉</p>';
const txt=(x,n)=>{ const s=String(x??'').replace(/\s+/g,' ').trim().slice(0,n); return s||undefined; };
const idx=(x,n)=>Number.isInteger(x)&&x>=0&&x<n;
const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
const enRond=(e,i)=>{ const l=e.o.filter(pres); return l.length?l[i%l.length]:e.o[i%e.o.length]; };

Object.assign(JEUX,{
/* 1. Prédire la majorité */
a8majorite:{ico:'🗳️',nom:'La voix du peuple',txt:'Réponds, puis devine ce que la majorité a choisi',
 init(e){ e.i=0; e.q=tirerNeuf('A8MAJ',MAJ.length,7); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.o=actifs(); e.r={}; e.p={}; e.w=[]; phase('vote',30000); },
 action(e,p,a){ if(S.p!=='vote'||!e.o.includes(p)) return;
  if(e.r[p]===undefined){ if(!idx(a.c,4)) return; e.r[p]=a.c; } else if(e.p[p]===undefined&&idx(a.m,4)) e.p[p]=a.m; else return;
  if(tousO(e,e.r)&&tousO(e,e.p)) this.res(e); },
 res(e){ e.w=tops(compte(e.r)).map(Number); for(const p in e.p) if(e.w.includes(e.p[p])) gagner(p,30); for(const p in e.r) if(e.w.includes(e.r[p])) gagner(p,10); phase('res',7000); },
 fin(e){ if(S.p==='vote') this.res(e); else if(++e.i<7) this.tour(e); else terminer(); },
 vue(e){ const q=MAJ[e.q[e.i]], op=q.slice(1), a=tete(e,7)+boite(`<h2>${q[0]}</h2>`);
  if(S.p==='res'){ const n=compte(e.r); return {a,b:`<div class="choix">${op.map((x,i)=>`<button disabled style="opacity:1" class="${e.w.includes(i)?'bon':''}">${x}<br><b>${n[i]||0} vote(s)</b><br><small>${e.o.filter(p=>e.r[p]===i).map(nom).join(', ')}</small></button>`).join('')}</div>`,
   d:e.o.filter(p=>e.p[p]!==undefined).map(p=>rang(nom(p)+' misait sur « '+op[e.p[p]]+' »',e.w.includes(e.p[p])?'✅ +30':'❌')).join('')}; }
  if(!e.o.includes(moi)) return {a,b:spect};
  if(e.r[moi]===undefined) return {a,b:'<p class="centre"><b>1. Ta réponse, en toute honnêteté</b></p>'+btns(op,i=>({c:i}))+'<p class="aidec">Ensuite, tu devineras le choix de la majorité : +30 si tu as vu juste, +10 si toi-même tu es dans la majorité.</p>'};
  if(e.p[moi]===undefined) return {a,b:`<p class="centre">Tu as dit « ${op[e.r[moi]]} ».</p><p class="centre"><b>2. Et la majorité, elle a choisi quoi ?</b></p>`+btns(op,i=>({m:i}))};
  return {a,b:att(nbR(e.p),e.o.length)}; }},

/* 2. Classement secret */
a8podium:{ico:'🏅',nom:'Classement secret',txt:'Classe tout le monde et colle au classement du groupe',
 init(e){ e.i=0; e.q=tirerNeuf('A8SUPER',SUPER.length,5); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.o=actifs(); e.r={}; e.g=[]; e.m={}; e.s={}; phase('classe',45000); },
 complet(e,p){ return (e.r[p]||[]).length===e.o.length; },
 action(e,p,a){ if(S.p!=='classe'||!e.o.includes(p)||this.complet(e,p)) return; const l=e.r[p]||[];
  if(a.z===1){ e.r[p]=[]; return; } if(!e.o.includes(a.v)||l.includes(a.v)) return; e.r[p]=[...l,a.v];
  if(e.o.filter(pres).every(i=>this.complet(e,i))) this.res(e); },
 res(e){ const ok=e.o.filter(i=>this.complet(e,i)); for(const j of e.o) e.m[j]=ok.length?ok.reduce((s,p)=>s+e.r[p].indexOf(j),0)/ok.length:0;
  e.g=[...e.o].sort((x,y)=>e.m[x]-e.m[y]);
  for(const p of ok){ let s=0; e.r[p].forEach((j,k)=>{ const d=Math.abs(k-e.g.indexOf(j)); s+=d===0?15:d===1?5:0; }); e.s[p]=s; gagner(p,s); } phase('res',8000); },
 fin(e){ if(S.p==='classe') this.res(e); else if(++e.i<5) this.tour(e); else terminer(); },
 vue(e){ const a=tete(e,5)+boite(`<p>Du plus probable au moins probable : qui de vous…</p><h2>${SUPER[e.q[e.i]]} ?</h2>`), lr=l=>l.map((j,k)=>rang(`${['🥇','🥈','🥉'][k]||(k+1)+'.'} ${nom(j)}`,'')).join('');
  if(S.p==='res') return {a,b:'<p class="centre"><b>Le classement du groupe</b></p>'+e.g.map((j,k)=>rang(`${['🥇','🥈','🥉'][k]||(k+1)+'.'} ${nom(j)}`,'place moyenne '+(e.m[j]+1).toFixed(1).replace('.',','))).join(''),
   d:'<p class="centre"><b>Les plus synchro</b></p>'+(Object.keys(e.s).sort((x,y)=>e.s[y]-e.s[x]).map(p=>rang(nom(p),'+'+e.s[p])).join('')||'<p class="centre">Personne n’a fini son classement 😅</p>')};
  if(!e.o.includes(moi)) return {a,b:spect};
  const l=e.r[moi]||[]; if(this.complet(e,moi)) return {a,b:'<p class="centre">Ton classement :</p>'+lr(l)+att(e.o.filter(i=>this.complet(e,i)).length,e.o.length)};
  return {a,b:`<p class="centre">Touche les joueurs dans l’ordre (toi compris) : place n° ${l.length+1}</p>`+lr(l)+btnJ(e.o.filter(j=>!l.includes(j)),'v')+(l.length?`<button class="large" ${ja({z:1})}>↩️ Recommencer</button>`:'')+'<p class="aidec">On fait la moyenne des classements : +15 par joueur placé pile comme le groupe, +5 à une place près.</p>'}; }},

/* 3. Le pire cadeau : chacun a une main de cadeaux, l'heureux élu choisit */
a8cadeau:{ico:'🎁',nom:'Le pire cadeau',txt:'Offre le cadeau le plus nul : l’heureux élu choisit',
 init(e){ e.i=0; e.o=melange(actifs()); e.pi=melange([...CADEAUX.keys()]); e.oc=tirerNeuf('A8OCCAS',OCCAS.length,8); e.m={}; for(const p of e.o) e.m[p]=e.pi.splice(0,4); e.n=Math.max(3,Math.min(e.o.length,8)); this.tour(e); },
 pioche(e){ if(!e.pi.length){ const pris=Object.values(e.m).flat(); e.pi=melange([...CADEAUX.keys()].filter(c=>!pris.includes(c))); } return e.pi.pop(); },
 tour(e){ if(actifs().length<2) return terminer(); e.d=enRond(e,e.i); e.r={}; e.l=[]; e.w=null; phase('offre',35000); },
 action(e,p,a){ if(S.p==='offre'&&p!==e.d&&e.m[p]&&e.r[p]===undefined&&idx(a.c,e.m[p].length)){ e.r[p]=a.c; if(tousO(e,e.r,e.d)) this.ouvrir(e); }
  else if(S.p==='choix'&&p===e.d&&idx(a.g,e.l.length)) this.choisir(e,a.g,0); },
 ouvrir(e){ e.l=melange(Object.keys(e.r).map(p=>[p,e.m[p][e.r[p]]])); for(const p in e.r){ e.m[p].splice(e.r[p],1); e.m[p].push(this.pioche(e)); } if(!e.l.length) return phase('res',4000); phase('choix',30000); },
 choisir(e,k,auto){ e.w=k; e.auto=auto; gagner(e.l[k][0],auto?25:50); phase('res',6000); },
 fin(e){ if(S.p==='offre') this.ouvrir(e); else if(S.p==='choix') this.choisir(e,hasard(e.l.length),1); else if(++e.i<e.n) this.tour(e); else terminer(); },
 vue(e){ const a=tete(e,e.n)+boite(`<p>🎉 L’occasion : ${OCCAS[e.oc[e.i%e.oc.length]]}</p><h2>${e.d===moi?'Les cadeaux sont pour toi !':'Un cadeau pour '+nom(e.d)}</h2>`);
  if(S.p==='offre'){ if(e.d===moi) return {a,b:'<p class="centre">Les autres choisissent ce qu’ils vont t’offrir… courage 😬</p>'+att(nbR(e.r),e.o.filter(pres).length-1)};
   if(!e.m[moi]) return {a,b:spect}; if(e.r[moi]!==undefined) return {a,b:`<p class="centre">Tu offres : <b>${CADEAUX[e.m[moi][e.r[moi]]]}</b> 🎁</p>`+att(nbR(e.r),e.o.filter(pres).length-1)};
   return {a,b:'<p class="centre"><b>Choisis le cadeau à offrir : le plus drôle gagne !</b></p>'+btns(e.m[moi].map(c=>'🎁 '+CADEAUX[c]),i=>({c:i}))}; }
  if(S.p==='choix') return {a,b:e.d===moi?'<p class="centre"><b>Lequel te fait le plus rire (ou pleurer) ?</b></p>'+btns(e.l.map(x=>'🎁 '+CADEAUX[x[1]]),i=>({g:i})):`<p class="centre">${nom(e.d)} déballe…</p>`+e.l.map(x=>rang('🎁 '+CADEAUX[x[1]],'❓')).join('')};
  if(e.w===null) return {a,b:'<h2 class="centre">Aucun cadeau cette fois… quels radins ! 😶</h2>'};
  return {a,b:`<h2 class="centre">🏆 « ${CADEAUX[e.l[e.w][1]]} »</h2><p class="centre">offert par ${nom(e.l[e.w][0])}${e.auto?' (choisi au hasard, faute de réponse)':''}</p>`+e.l.map((x,k)=>rang('🎁 '+CADEAUX[x[1]],nom(x[0])+(k===e.w?' +'+(e.auto?25:50):''))).join('')}; }},

/* 4. Qui a écrit ça ? */
a8auteur:{ico:'✍️',nom:'Qui a écrit ça ?',txt:'Réponds en secret, puis démasque l’auteur de chaque phrase',
 init(e){ e.i=0; e.q=tirerNeuf('A8AUTEUR',AUTEUR.length,3); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.o=actifs(); e.t={}; e.l=[]; e.j=-1; e.r={}; phase('ecrit',60000); },
 action(e,p,a){ if(!e.o.includes(p)) return;
  if(S.p==='ecrit'&&e.t[p]===undefined){ const x=txt(a.x,80); if(!x) return; e.t[p]=x; if(tousO(e,e.t)) this.ouvrir(e); }
  else if(S.p==='devine'&&p!==e.l[e.j]&&e.r[p]===undefined&&e.o.includes(a.v)&&a.v!==p){ e.r[p]=a.v; if(tousO(e,e.r,e.l[e.j])) this.reveler(e); } },
 ouvrir(e){ e.l=melange(Object.keys(e.t)); e.j=-1; this.suite(e); },
 suite(e){ if(++e.j>=e.l.length){ if(++e.i<3) return this.tour(e); return terminer(); } e.r={}; phase('devine',20000); },
 reveler(e){ const au=e.l[e.j]; let faux=0; for(const p in e.r){ if(e.r[p]===au) gagner(p,20); else faux++; } gagner(au,10*faux); phase('rev',4500); },
 fin(e){ if(S.p==='ecrit') this.ouvrir(e); else if(S.p==='devine') this.reveler(e); else this.suite(e); },
 vue(e){ const a=tete(e,3)+boite(`<h2>${AUTEUR[e.q[e.i]]}</h2>`);
  if(S.p==='ecrit') return {a,b:!e.o.includes(moi)?spect:e.t[moi]!==undefined?`<p class="centre">C’est noté : « ${esc(e.t[moi])} » 🤫</p>`+att(nbR(e.t),e.o.length):'<p class="centre">Écris ta vraie réponse… ou brouille les pistes !</p>'+saisie('Ta réponse',80)};
  const au=e.l[e.j], b=boite(`<p>Réponse ${e.j+1} sur ${e.l.length}</p><h2>« ${esc(e.t[au])} »</h2>`);
  if(S.p==='devine') return {a,b,c:au===moi?'<h2 class="centre">C’est la tienne ! Fais comme si de rien n’était 😇</h2>':!e.o.includes(moi)?spect:e.r[moi]!==undefined?att(nbR(e.r),e.o.filter(pres).length-1):'<p class="centre"><b>Qui a écrit ça ?</b></p>'+btnJ(e.o.filter(i=>i!==moi),'v')+'<p class="aidec">+20 si tu trouves l’auteur. L’auteur gagne 10 points par personne qu’il a bernée.</p>'};
  return {a,b,c:`<h2 class="centre">C’était ${nom(au)} !</h2>`+Object.keys(e.r).map(p=>rang(nom(p)+' a dit '+nom(e.r[p]),e.r[p]===au?'✅ +20':'❌')).join('')}; }},

/* 5. Sondage anonyme */
a8sondage:{ico:'📊',nom:'Sondage anonyme',txt:'Oui ou non en secret… devine combien ont dit oui',
 init(e){ e.i=0; e.q=tirerNeuf('A8SONDAGE',SONDAGE.length,8); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.o=actifs(); e.r={}; e.p={}; e.y=0; phase('vote',25000); },
 action(e,p,a){ if(S.p!=='vote'||!e.o.includes(p)) return;
  if(e.r[p]===undefined){ if(a.c!==0&&a.c!==1) return; e.r[p]=a.c; } else if(e.p[p]===undefined&&Number.isInteger(a.n)&&a.n>=0&&a.n<=e.o.length) e.p[p]=a.n; else return;
  if(tousO(e,e.r)&&tousO(e,e.p)) this.res(e); },
 res(e){ e.y=Object.values(e.r).filter(x=>x===1).length; for(const p in e.p){ const d=Math.abs(e.p[p]-e.y); if(d<2) gagner(p,d?15:40); } phase('res',6500); },
 fin(e){ if(S.p==='vote') this.res(e); else if(++e.i<8) this.tour(e); else terminer(); },
 vue(e){ const a=tete(e,8,'Question')+boite(`<p>🤫 Sondage anonyme</p><h2>${SONDAGE[e.q[e.i]]}</h2>`);
  if(S.p==='res') return {a,b:`<div class="gros centre">${e.y} / ${nbR(e.r)}</div><h2 class="centre">ont répondu oui ${e.y?'👀':'😇'}</h2>`+Object.keys(e.p).map(p=>rang(nom(p)+' pariait sur '+e.p[p],e.p[p]===e.y?'🎯 +40':Math.abs(e.p[p]-e.y)<2?'👌 +15':'❌')).join('')};
  if(!e.o.includes(moi)) return {a,b:spect};
  if(e.r[moi]===undefined) return {a,b:btns(['✅ Oui','❌ Non'],i=>({c:1-i}))+'<p class="aidec">Ta réponse n’est montrée à personne : seul le total s’affiche.</p>'};
  if(e.p[moi]===undefined) return {a,b:`<p class="centre"><b>Combien d’entre vous ont répondu oui ?</b> (toi compris, sur ${e.o.length})</p>`+btns([...Array(e.o.length+1).keys()].map(String),i=>({n:i}),()=>'',Math.min(6,e.o.length+1))+'<p class="aidec">Pile le bon nombre : +40. À un près : +15.</p>'};
  return {a,b:att(nbR(e.p),e.o.length)}; }},

/* 6. Superpouvoirs pourris : enchères puis élection */
a8pouvoir:{ico:'🦸',nom:'Superpouvoirs pourris',txt:'Enchéris sur des pouvoirs nuls, puis élisez le meilleur héros',
 init(e){ e.i=0; e.o=actifs(); e.q=tirerNeuf('A8POUVOIRS',POUVOIRS.length,6); e.bu={}; e.po={}; for(const p of e.o){ e.bu[p]=100; e.po[p]=[]; } this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w=null; e.mx=0; phase('mise',20000); },
 votants(e){ return e.o.filter(p=>pres(p)&&e.o.some(q=>q!==p&&e.po[q].length)); },
 action(e,p,a){ if(!e.o.includes(p)) return;
  if(S.p==='mise'&&e.r[p]===undefined&&Number.isInteger(a.m)&&a.m>=0&&a.m<=e.bu[p]){ e.r[p]=a.m; if(tousO(e,e.r)) this.res(e); }
  else if(S.p==='elect'&&e.r[p]===undefined&&a.v!==p&&e.o.includes(a.v)&&e.po[a.v].length){ e.r[p]=a.v; if(this.votants(e).every(i=>e.r[i]!==undefined)) this.bilan(e); } },
 res(e){ e.mx=Math.max(0,...Object.values(e.r)); const l=Object.keys(e.r).filter(p=>e.r[p]===e.mx);
  if(e.mx>0&&l.length){ e.w=auPifL(l); e.bu[e.w]-=e.mx; e.po[e.w].push(e.q[e.i]); gagner(e.w,5); } else e.w=null; phase('res',5000); },
 elect(e){ e.r={}; if(!this.votants(e).length) return this.bilan(e); phase('elect',35000); },
 bilan(e){ e.n=compte(e.r); for(const p in e.n) gagner(p,30*e.n[p]); for(const p of e.o) gagner(p,Math.floor(e.bu[p]/10)); phase('final',8000); },
 fin(e){ if(S.p==='mise') this.res(e); else if(S.p==='res'){ if(++e.i<6) this.tour(e); else this.elect(e); } else if(S.p==='elect') this.bilan(e); else terminer(); },
 vue(e){ const fiche=p=>e.po[p].map(k=>`🦸 ${POUVOIRS[k][0]} <small>(${POUVOIRS[k][1]})</small>`).join('<br>')||'<small>aucun pouvoir</small>', equipe=e.o.map(p=>`<div class="rang"><span>${nom(p)} · 💰 ${e.bu[p]}</span><b style="text-align:right">${fiche(p)}</b></div>`).join('');
  if(S.p==='mise'||S.p==='res'){ const k=e.q[e.i], a=tete(e,6,'Pouvoir')+boite(`<p>À vendre aux enchères :</p><h2>${POUVOIRS[k][0]}</h2><p>⚠️ … ${POUVOIRS[k][1]}</p>`);
   if(S.p==='res') return {a,b:e.w?`<h2 class="centre">🔨 Adjugé à ${nom(e.w)} pour ${e.mx} pièces !</h2>`:'<h2 class="centre">Personne n’en veut 🙃</h2>',c:Object.keys(e.r).map(p=>rang(nom(p),e.r[p]+' 💰')).join(''),d:equipe};
   if(!e.o.includes(moi)) return {a,b:spect,d:equipe}; if(e.r[moi]!==undefined) return {a,b:`<p class="centre">Ta mise secrète : ${e.r[moi]} 💰</p>`+att(nbR(e.r),e.o.length),d:equipe};
   const l=[...new Set([0,5,10,15,20,30,50,e.bu[moi]])].filter(x=>x<=e.bu[moi]).sort((x,y)=>x-y);
   return {a,b:`<p class="centre">Tu as <b>${e.bu[moi]} 💰</b>. Ta mise secrète (la plus haute gagne) :</p>`+btns(l.map(x=>x?x+' 💰':'Je passe'),i=>({m:l[i]}),()=>'',4),d:equipe}; }
  if(S.p==='elect'){ const a='<h2 class="centre">🗳️ Élisez le meilleur super-héros !</h2>', c=e.o.filter(q=>q!==moi&&e.po[q].length);
   return {a,b:equipe,c:!e.o.includes(moi)?'':e.r[moi]!==undefined?att(nbR(e.r),this.votants(e).length):c.length?'<p class="centre"><b>Ton vote (pas pour toi !)</b></p>'+btnJ(c,'v'):'<p class="centre">Personne d’autre n’a de pouvoir…</p>'}; }
  const n=e.n||{}; return {a:'<h2 class="centre">🏆 Les héros du jour</h2>',b:[...e.o].sort((x,y)=>(n[y]||0)-(n[x]||0)).map(p=>`<div class="rang"><span>${nom(p)} · ${n[p]||0} vote(s)</span><b style="text-align:right">${fiche(p)}</b></div>`).join(''),c:'<p class="aidec">30 points par vote, plus 1 point par tranche de 10 pièces gardées.</p>'}; }},

/* 7. Tournoi des superlatifs */
a8tournoi:{ico:'🏆',nom:'Le tournoi des superlatifs',txt:'Des duels de votes jusqu’au grand champion',
 init(e){ e.o=actifs(); e.b=melange(e.o); e.nx=[]; e.k=0; e.i=0; e.ch=null; e.d=[]; e.q=tirerNeuf('A8SUPER',SUPER.length,12); this.match(e); },
 match(e){ for(;;){ if(e.k*2>=e.b.length){ if(e.nx.length<=1){ e.ch=e.nx[0]||e.b[0]; gagner(e.ch,60); return phase('champion',7000); } e.b=e.nx; e.nx=[]; e.k=0; }
   const A=e.b[e.k*2], B=e.b[e.k*2+1]; if(B===undefined){ e.nx.push(A); e.k++; continue; } e.d=[A,B]; break; }
  e.r={}; phase('duel',20000); },
 action(e,p,a){ if(S.p!=='duel'||!pres(p)||e.r[p]!==undefined||!e.d.includes(a.v)) return; e.r[p]=a.v; if(tous(e.r)) this.res(e); },
 res(e){ const n=compte(e.r), x=n[e.d[0]]||0, y=n[e.d[1]]||0; e.w=x>y?e.d[0]:y>x?e.d[1]:auPifL(e.d); e.eg=x===y; gagner(e.w,20); for(const p in e.r) if(e.r[p]===e.w) gagner(p,5); e.nx.push(e.w); e.k++; e.i++; phase('res',4500); },
 fin(e){ if(S.p==='duel') this.res(e); else if(S.p==='res') this.match(e); else terminer(); },
 vue(e){ if(S.p==='champion') return {a:'<div class="gros centre">🏆</div>',b:`<h2 class="centre">${nom(e.ch)} est le grand champion des superlatifs !</h2>`};
  const q=SUPER[e.q[(S.p==='res'?e.i-1:e.i)%e.q.length]], a=`<p class="centre">Duel n° ${S.p==='res'?e.i:e.i+1} · encore en lice : ${[...new Set([...e.b.slice(e.k*2),...e.nx])].map(nom).join(', ')}</p>`+boite(`<p>Lequel des deux…</p><h2>${q} ?</h2>`);
  if(S.p==='res'){ const n=compte(e.r); return {a,b:`<h2 class="centre">${e.eg?'Égalité ! Le sort désigne ':'⚔️ Victoire de '}${nom(e.w)}</h2>`+e.d.map(i=>rang(nom(i),(n[i]||0)+' vote(s)')).join('')}; }
  return {a,b:e.r[moi]!==undefined?`<p class="centre">Tu as voté ${nom(e.r[moi])}</p>`+att(nbR(e.r),actifs().length):btns(e.d.map(i=>(i===moi?'🙋 Moi':nom(i))),k=>({v:e.d[k]}),()=>'gros'),c:'<p class="aidec">Tout le monde vote, même les deux duellistes. Le gagnant passe au tour suivant.</p>'}; }},

/* 8. Le complot : un traître truque le vote */
a8complot:{ico:'🕵️',nom:'Le complot',txt:'Un traître truque le vote en secret : démasquez-le',min:3,
 init(e){ e.i=0; e.q=tirerNeuf('A8SUPER',SUPER.length,4); this.tour(e); },
 tour(e){ if(actifs().length<3&&e.i) return terminer(); if(actifs().length<2) return terminer(); e.o=actifs(); e.tr=auPifL(e.o); e.ci=auPifL(e.o.filter(i=>i!==e.tr)); e.r={}; e.s={}; e.w=[]; e.ok=false; phase('vote',25000); },
 action(e,p,a){ if(!e.o.includes(p)) return;
  if(S.p==='vote'&&e.r[p]===undefined&&e.o.includes(a.v)){ e.r[p]=a.v; if(tousO(e,e.r)) this.enquete(e); }
  else if(S.p==='enquete'&&p!==e.tr&&e.s[p]===undefined&&e.o.includes(a.s)&&a.s!==p){ e.s[p]=a.s; if(tousO(e,e.s,e.tr)) this.res(e); } },
 enquete(e){ e.w=tops(compte(e.r)); e.ok=e.w.includes(e.ci); if(e.ok) gagner(e.tr,40); phase('enquete',25000); },
 res(e){ let f=0; for(const p in e.s){ if(e.s[p]===e.tr) gagner(p,25); else f++; } gagner(e.tr,10*f); phase('res',7000); },
 fin(e){ if(S.p==='vote') this.enquete(e); else if(S.p==='enquete') this.res(e); else if(++e.i<4) this.tour(e); else terminer(); },
 vue(e){ const a=tete(e,4)+boite(`<p>Qui de nous…</p><h2>${SUPER[e.q[e.i]]} ?</h2>`), n=compte(e.r), votes=e.o.map(i=>rang(nom(i)+' (a voté '+(e.r[i]?nom(e.r[i]):'—')+')',(n[i]||0)+' vote(s)')).join('');
  if(!e.o.includes(moi)) return {a,b:spect};
  if(S.p==='vote') return {a,b:e.tr===moi?boite(`<h2>🤫 Tu es le traître !</h2><p>Fais en sorte que <b>${nom(e.ci)}</b> récolte le plus de votes… sans te faire repérer.</p>`):'<p class="centre">Un traître essaie de truquer ce vote. Votez sincèrement, puis observez bien qui a voté quoi !</p><p class="aidec">Démasquer le traître : +25. Le traître gagne 40 si sa cible sort en tête, et 10 par fausse accusation.</p>',c:e.r[moi]!==undefined?att(nbR(e.r),e.o.length):btnJ(e.o,'v')};
  if(S.p==='enquete') return {a,b:votes+`<p class="centre">${e.ok?'Le complot a peut-être réussi… 😈':'Le complot semble avoir échoué 😅'}</p>`,c:e.tr===moi?'<h2 class="centre">Fais profil bas… 😇</h2>':e.s[moi]!==undefined?att(nbR(e.s),e.o.filter(pres).length-1):'<p class="centre"><b>Qui est le traître ?</b></p>'+btnJ(e.o.filter(i=>i!==moi),'s')};
  return {a,b:`<h2 class="centre">Le traître était ${nom(e.tr)} !</h2><p class="centre">Sa mission : faire élire ${nom(e.ci)}. ${e.ok?'Réussie 😈 +40':'Ratée 😅'}</p>`+Object.keys(e.s).map(p=>rang(nom(p)+' accusait '+nom(e.s[p]),e.s[p]===e.tr?'✅ +25':'❌')).join('')}; }},

/* 9. Le binôme : choix réciproques */
a8binome:{ico:'🤝',nom:'Le binôme',txt:'Choisis ton binôme en secret : s’il te choisit aussi, jackpot',
 init(e){ e.i=0; e.q=tirerNeuf('A8BINOME',MISSIONS.length,6); e.h={}; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.o=actifs(); e.r={}; e.g={}; e.pr=[]; e.st=[]; phase('choix',20000); },
 action(e,p,a){ if(S.p!=='choix'||!e.o.includes(p)||e.r[p]!==undefined||!e.o.includes(a.v)||a.v===p) return; e.r[p]=a.v; if(tousO(e,e.r)) this.res(e); },
 res(e){ e.pr=[]; for(const p in e.r){ const q=e.r[p]; if(e.r[q]===p&&p<q) e.pr.push([p,q]); }
  for(const [p,q] of e.pr){ e.g[p]=(e.g[p]||0)+30; e.g[q]=(e.g[q]||0)+30; }
  const n=compte(e.r); e.st=Object.keys(n).length&&Math.max(...Object.values(n))>=2?tops(n):[]; for(const p of e.st) e.g[p]=(e.g[p]||0)+10;
  for(const p in e.g) gagner(p,e.g[p]); e.h={...e.r}; phase('res',6500); },
 fin(e){ if(S.p==='choix') this.res(e); else if(++e.i<6) this.tour(e); else terminer(); },
 vue(e){ const a=tete(e,6)+boite(`<p>🤝 Ton binôme idéal pour…</p><h2>${MISSIONS[e.q[e.i]]}</h2>`);
  if(S.p==='res') return {a,b:(e.pr.length?e.pr.map(([p,q])=>`<h2 class="centre">💞 ${nom(p)} + ${nom(q)}</h2>`).join('')+'<p class="centre">Choix réciproque : +30 chacun !</p>':'<h2 class="centre">💔 Aucun binôme réciproque…</h2>')+(e.st.length?`<p class="centre">⭐ Le plus demandé : ${e.st.map(nom).join(', ')} (+10)</p>`:''),
   c:Object.keys(e.r).map(p=>rang(nom(p)+' a choisi',nom(e.r[p])+(e.r[e.r[p]]===p?' 💞':''))).join('')};
  if(!e.o.includes(moi)) return {a,b:spect};
  if(e.r[moi]!==undefined) return {a,b:`<p class="centre">Ton choix secret : <b>${nom(e.r[moi])}</b>… pourvu que ce soit réciproque ! 🤞</p>`+att(nbR(e.r),e.o.length)};
  const avant=Object.keys(e.h).filter(p=>e.h[p]===moi&&e.o.includes(p));
  return {a,b:'<p class="centre"><b>Avec qui tu fais équipe ?</b></p>'+btnJ(e.o.filter(i=>i!==moi),'v'),c:'<p class="aidec">Si la personne choisie te choisit aussi : +30 chacun. La personne la plus demandée gagne +10.</p>'+(avant.length?`<p class="aidec">💡 Au tour d’avant, ${avant.map(nom).join(', ')} t’avai${avant.length>1?'ent':'t'} choisi.</p>`:'')}; }},

/* 10. L'esprit de groupe : coopératif */
a8unisson:{ico:'🧠',nom:'L’esprit de groupe',txt:'Tous la même réponse sans se parler : 3 essais',
 init(e){ e.i=0; e.q=tirerNeuf('A8UNI',UNI.length,5); e.ok=0; this.tour(e); },
 tour(e){ e.e=0; e.h=null; this.essai(e); },
 essai(e){ if(actifs().length<2) return terminer(); e.o=actifs(); e.r={}; e.gg=false; phase('essai',15000); },
 action(e,p,a){ if(S.p!=='essai'||!e.o.includes(p)||e.r[p]!==undefined||!idx(a.c,6)) return; e.r[p]=a.c; if(tousO(e,e.r)) this.res(e); },
 res(e){ const v=Object.values(e.r); e.gg=v.length>=2&&new Set(v).size===1&&tousO(e,e.r); e.h=compte(e.r); if(e.gg){ for(const p of e.o) gagner(p,[60,40,20][e.e]); e.ok++; } phase('res',4000); },
 fin(e){ if(S.p==='essai') this.res(e); else if(e.gg||++e.e>=3){ if(++e.i<5) this.tour(e); else terminer(); } else this.essai(e); },
 vue(e){ const q=UNI[e.q[e.i]], op=q.slice(1), a=`<p class="centre">Thème ${e.i+1} sur 5 · essai ${e.e+1} sur 3 · réussis : ${e.ok}</p>`+boite(`<p>Choisissez tous la même chose :</p><h2>${q[0]}</h2>`), h=e.h||{}, dit=i=>e.h&&S.p==='essai'?`<br><small>${h[i]||0} au dernier essai</small>`:'';
  if(S.p==='res') return {a,b:`<h2 class="centre">${e.gg?'🎉 Tous pareil ! +'+[60,40,20][e.e]+' chacun':e.e<2?'😵 Pas encore… on réessaie !':'💀 Raté pour ce thème'}</h2>`+op.map((x,i)=>h[i]?rang(x,e.o.filter(p=>e.r[p]===i).map(nom).join(', ')):'').join('')};
  if(!e.o.includes(moi)) return {a,b:spect};
  return {a,b:btns(op.map((x,i)=>x+dit(i)),i=>({c:i}),i=>e.r[moi]===i?'sel':'',3),c:e.r[moi]!==undefined?att(nbR(e.r),e.o.length):'<p class="aidec">Pas le droit de parler ! Regardez ce que les autres ont choisi au dernier essai.</p>'}; }},

/* 11. La tier list de soirée */
a8tier:{ico:'📋',nom:'La tier list de soirée',txt:'Range 5 trucs de S à D, et pense comme le groupe',
 init(e){ e.i=0; e.q=tirerNeuf('A8TIER',TIER.length,4); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.o=actifs(); e.r={}; e.g=[]; e.s={}; phase('range',50000); },
 complet(e,p){ return !!e.r[p]&&e.r[p].every(x=>x!==null); },
 action(e,p,a){ if(S.p!=='range'||!e.o.includes(p)||!idx(a.it,5)||!idx(a.t,5)) return; const l=e.r[p]||(e.r[p]=[null,null,null,null,null]); if(l[a.it]!==null) return; l[a.it]=a.t;
  if(e.o.filter(pres).every(i=>this.complet(e,i))) this.res(e); },
 res(e){ for(let k=0;k<5;k++){ const v=Object.values(e.r).map(l=>l[k]).filter(x=>x!==null); e.g[k]=v.length?Math.round(v.reduce((s,x)=>s+x,0)/v.length):2; }
  for(const p in e.r){ let s=0; e.r[p].forEach((t,k)=>{ if(t===null) return; const d=Math.abs(t-e.g[k]); s+=d===0?12:d===1?4:0; }); e.s[p]=s; gagner(p,s); } phase('res',8000); },
 fin(e){ if(S.p==='range') this.res(e); else if(++e.i<4) this.tour(e); else terminer(); },
 vue(e){ const q=TIER[e.q[e.i]], it=q.slice(1), a=tete(e,4)+boite(`<p>Classez de S (le top) à D (beurk)</p><h2>${q[0]}</h2>`);
  if(S.p==='res') return {a,b:TIERS.map(([t,ic],n)=>`<div class="rang"><span>${ic} <b>${t}</b></span><b>${it.filter((_,k)=>e.g[k]===n).join(', ')||'—'}</b></div>`).join(''),c:'<p class="centre"><b>Les plus en phase avec le groupe</b></p>'+(Object.keys(e.s).sort((x,y)=>e.s[y]-e.s[x]).map(p=>rang(nom(p),'+'+e.s[p])).join('')||'<p class="centre">Personne n’a rangé 😴</p>')};
  if(!e.o.includes(moi)) return {a,b:spect}; const l=e.r[moi]||[];
  return {a,b:it.map((x,k)=>`<div class="carte"><p class="centre"><b>${x}</b></p>${btns(TIERS.map(([t,ic])=>ic+' '+t),n=>({it:k,t:n}),n=>l[k]===n?'sel':'',5)}</div>`).join(''),c:this.complet(e,moi)?att(e.o.filter(i=>this.complet(e,i)).length,e.o.length):'<p class="aidec">Un seul choix par ligne, pas de retour en arrière !</p>'}; }},

/* 12. Le quiz sur nous */
a8quisuis:{ico:'🔍',nom:'Le quiz sur nous',txt:'Réponds sur toi, puis devine qui a répondu quoi',
 init(e){ e.o=actifs(); e.q=tirerNeuf('A8QS',QS.length,4); e.f={}; e.it=[]; e.j=-1; e.r={}; phase('fiche',50000); },
 plein(e,p){ return (e.f[p]||[]).length===4; },
 action(e,p,a){ if(!e.o.includes(p)) return;
  if(S.p==='fiche'){ const l=e.f[p]||(e.f[p]=[]); if(l.length>=4||a.n!==l.length||!idx(a.c,4)) return; l.push(a.c); if(e.o.filter(pres).every(i=>this.plein(e,i))) this.quiz(e); }
  else if(S.p==='qui'){ const x=e.it[e.j][0]; if(p===x||e.r[p]!==undefined||!e.o.includes(a.v)||a.v===p) return; e.r[p]=a.v; if(tousO(e,e.r,x)) this.rev(e); } },
 quiz(e){ const ok=melange(e.o.filter(p=>(e.f[p]||[]).length)), l=[]; for(let k=0;k<4;k++) ok.forEach((p,n)=>{ const q=(k+n)%4; if(e.f[p][q]!==undefined) l.push([p,q]); }); e.it=l.slice(0,Math.max(4,Math.min(8,ok.length*2))); e.j=-1; this.suite(e); },
 suite(e){ if(++e.j>=e.it.length) return terminer(); e.r={}; phase('qui',20000); },
 bons(e){ const [x,k]=e.it[e.j]; return e.o.filter(q=>e.f[q]&&e.f[q][k]===e.f[x][k]); },
 rev(e){ const b=this.bons(e), x=e.it[e.j][0]; let f=0; for(const p in e.r){ if(b.includes(e.r[p])) gagner(p,25); else f++; } gagner(x,5*f); phase('rev',4500); },
 fin(e){ if(S.p==='fiche') this.quiz(e); else if(S.p==='qui') this.rev(e); else this.suite(e); },
 vue(e){ if(S.p==='fiche'){ const l=e.f[moi]||[], a='<h2 class="centre">📝 Ta fiche secrète</h2>';
   if(!e.o.includes(moi)) return {a,b:spect}; if(l.length>=4) return {a,b:'<p class="centre">Fiche remplie ! Les autres vont devoir te reconnaître 😏</p>'+att(e.o.filter(i=>this.plein(e,i)).length,e.o.length)};
   const q=QS[e.q[l.length]]; return {a,b:boite(`<p>Question ${l.length+1} sur 4</p><h2>${q[0]}</h2>`)+btns(q.slice(1),i=>({c:i,n:l.length})),c:'<p class="aidec">Réponds sincèrement. Ensuite, les autres devront deviner qui a répondu quoi : +25 par bonne réponse, et tu gagnes 5 points à chaque fois qu’on se trompe sur toi.</p>'}; }
  const [x,k]=e.it[e.j], q=QS[e.q[k]], a=`<p class="centre">Question ${e.j+1} sur ${e.it.length}</p>`+boite(`<p>Qui a répondu…</p><h2>« ${q[1+e.f[x][k]]} »</h2><p>à « ${q[0]} »</p>`);
  if(S.p==='qui') return {a,b:x===moi?'<h2 class="centre">C’est ta réponse ! Chut 🤫</h2>':!e.o.includes(moi)?spect:e.r[moi]!==undefined?att(nbR(e.r),e.o.filter(pres).length-1):btnJ(e.o.filter(i=>i!==moi),'v')};
  const b=this.bons(e); return {a,b:`<h2 class="centre">C’était ${b.map(nom).join(' et ')} !</h2>`+Object.keys(e.r).map(p=>rang(nom(p)+' a dit '+nom(e.r[p]),b.includes(e.r[p])?'✅ +25':'❌')).join('')}; }},

/* 13. Le mime express */
a8mime:{ico:'🎭',nom:'Le mime express',txt:'Mime en vrai, les autres devinent parmi 4 propositions',
 init(e){ e.i=0; e.o=melange(actifs()); e.n=Math.max(3,Math.min(e.o.length,8)); e.q=tirerNeuf('A8MIME',MIME.length,e.n); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.m=enRond(e,e.i); const v=e.q[e.i]; e.c=melange([v,...melange([...MIME.keys()].filter(k=>k!==v)).slice(0,3)]); e.b=e.c.indexOf(v); e.r={}; e.w={}; phase('mime',30000); },
 action(e,p,a){ if(S.p!=='mime'||p===e.m||!pres(p)||e.r[p]!==undefined||!idx(a.c,4)) return; e.r[p]=a.c;
  if(a.c===e.b){ e.w[p]=20+Math.round(20*Math.max(0,S.fin-Date.now())/30000); gagner(p,e.w[p]); gagner(e.m,15); }
  if(actifs().filter(i=>i!==e.m).every(i=>e.r[i]!==undefined)) phase('res',5000); },
 fin(e){ if(S.p==='mime') phase('res',5000); else if(++e.i<e.n) this.tour(e); else terminer(); },
 vue(e){ const a=tete(e,e.n,'Mime'), v=MIME[e.q[e.i]], bot=S.j[e.m]?.bot;
  if(S.p==='res') return {a,b:boite(`<p>${nom(e.m)} mimait :</p><h2>${v[1]} ${v[0]}</h2>`),c:Object.keys(e.r).map(p=>rang(nom(p)+' : '+MIME[e.c[e.r[p]]][0],e.w[p]?'✅ +'+e.w[p]:'❌')).join('')||'<p class="centre">Personne n’a trouvé 🙈</p>'};
  if(e.m===moi) return {a,b:boite(`<p>À toi ! Mime ceci en vrai, sans parler ni montrer ton écran :</p><h2>${v[1]} ${v[0]}</h2>`),c:att(nbR(e.r),actifs().length-1)};
  return {a,b:boite(bot?`<p>Le robot mime avec ses boulons…</p><div class="gros">${v[1]}</div>`:`<h2>🎭 ${nom(e.m)} mime quelque chose…</h2><p>Regarde-le bien !</p>`),c:e.r[moi]!==undefined?`<p class="centre">Ta réponse : ${MIME[e.c[e.r[moi]]][0]}</p>`:btns(e.c.map(k=>MIME[k][0]),i=>({c:i}))}; }},

/* 14. Le pari fou : enchère puis preuve en vrai */
a8pari:{ico:'🤞',nom:'Le pari fou',txt:'Enchéris sur un défi, puis prouve-le en vrai',
 init(e){ e.i=0; e.q=tirerNeuf('A8PARI',PARI.length,5); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.o=actifs(); e.r={}; e.v={}; e.d=null; e.ok=null; phase('mise',20000); },
 action(e,p,a){ if(!e.o.includes(p)) return;
  if(S.p==='mise'&&e.r[p]===undefined&&Number.isInteger(a.m)&&a.m>=-1&&a.m<6){ e.r[p]=a.m; if(tousO(e,e.r)) this.choisir(e); }
  else if(S.p==='preuve'&&p!==e.d&&e.v[p]===undefined&&(a.ok===0||a.ok===1)){ e.v[p]=a.ok; if(tousO(e,e.v,e.d)) this.res(e); } },
 choisir(e){ const mx=Math.max(-1,...Object.values(e.r)); if(mx<0){ e.d=null; return phase('res',4000); } e.d=auPifL(Object.keys(e.r).filter(p=>e.r[p]===mx)); phase('preuve',60000); },
 res(e){ if(e.d){ const o=Object.values(e.v).filter(x=>x===1).length, n=Object.values(e.v).length-o; e.ok=o>=n; if(e.ok) gagner(e.d,25+10*e.r[e.d]); else for(const p of e.o) if(p!==e.d) gagner(p,15);
   for(const p in e.v) if(e.v[p]===(e.ok?1:0)) gagner(p,5); } phase('res',6000); },
 fin(e){ if(S.p==='mise') this.choisir(e); else if(S.p==='preuve') this.res(e); else if(++e.i<5) this.tour(e); else terminer(); },
 vue(e){ const [ph,vals]=PARI[e.q[e.i]], dit=k=>ph.replace('N','<b>'+vals[k]+'</b>'), a=tete(e,5);
  if(S.p==='mise'){ const b=boite(`<p>Jusqu’où tu oses aller ?</p><h2>${ph.replace('N','…')}</h2>`); if(!e.o.includes(moi)) return {a,b,c:spect};
   return {a,b,c:e.r[moi]!==undefined?`<p class="centre">${e.r[moi]<0?'Tu passes ton tour 🐔':'Ta mise : '+vals[e.r[moi]]}</p>`+att(nbR(e.r),e.o.length):btns([...vals.map(String),'🐔 Je passe'],i=>({m:i<6?i:-1}),()=>'',4)+'<p class="aidec">La plus grosse mise doit relever le défi pour de vrai !</p>'}; }
  if(S.p==='preuve') return {a,b:boite(`<p>${nom(e.d)} a parié :</p><h2>« ${dit(e.r[e.d])} »</h2>`),c:e.d===moi?'<h2 class="centre">À toi de le prouver, maintenant ! 💪</h2><p class="centre">Les autres jugent.</p>':!e.o.includes(moi)?spect:e.v[moi]!==undefined?att(nbR(e.v),e.o.filter(pres).length-1):'<p class="centre">Votez quand le défi est terminé :</p>'+btns(['✅ Réussi','❌ Raté'],i=>({ok:1-i}))};
  if(!e.d) return {a,b:'<h2 class="centre">Tout le monde s’est dégonflé ! 🐔🐔🐔</h2>'};
  return {a,b:boite(`<h2>${e.ok?'🎉 Défi réussi !':'😂 Défi raté !'}</h2><p>${nom(e.d)} : « ${dit(e.r[e.d])} »</p>`),c:e.ok?rang(nom(e.d),'+'+(25+10*e.r[e.d])):'<p class="centre">Les autres gagnent 15 points chacun.</p>'}; }},

/* 15. Le scénario absurde : cases remplies en secret, histoires mélangées */
a8scenario:{ico:'🎬',nom:'Le scénario absurde',txt:'Remplis des cases en secret : les histoires se mélangent',
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.o=actifs(); e.w={}; e.h=[]; e.r={}; e.n={}; phase('ecrit',100000); },
 plein(e,p){ return (e.w[p]||[]).length===5; },
 action(e,p,a){ if(!e.o.includes(p)) return;
  if(S.p==='ecrit'){ const l=e.w[p]||(e.w[p]=[]); const x=txt(a.x,60); if(l.length>=5||!x) return; l.push(x); if(e.o.filter(pres).every(i=>this.plein(e,i))) this.monter(e); }
  else if(S.p==='vote'&&e.r[p]===undefined&&idx(a.c,e.h.length)){ e.r[p]=a.c; if(tousO(e,e.r)) this.res(e); } },
 monter(e){ const au=melange(e.o.filter(p=>(e.w[p]||[]).length)), n=au.length; for(const p of au) while(e.w[p].length<5) e.w[p].push(auPifL(R_CASES[e.w[p].length])); if(!n){ if(++e.i<2) return this.tour(e); return terminer(); }
  e.h=au.map((_,j)=>[0,1,2,3,4].map(k=>au[(j+k)%n])); e.r={}; phase('vote',40000); },
 histoire(e,j){ const h=e.h[j], m=k=>`<b>${esc(e.w[h[k]][k])}</b>`; return `${m(0)} et ${m(1)}, ${m(2)}, ${m(3)} ${m(4)}.`; },
 res(e){ e.n=compte(e.r); for(const j in e.n) for(const p of e.h[j]) gagner(p,4*e.n[j]); phase('res',9000); },
 fin(e){ if(S.p==='ecrit') this.monter(e); else if(S.p==='vote') this.res(e); else if(++e.i<2) this.tour(e); else terminer(); },
 vue(e){ const a=tete(e,2);
  if(S.p==='ecrit'){ if(!e.o.includes(moi)) return {a,b:spect}; const l=e.w[moi]||[];
   if(l.length>=5) return {a,b:'<p class="centre">Tes cases sont remplies ! On va tout mélanger 🌀</p>'+att(e.o.filter(i=>this.plein(e,i)).length,e.o.length)};
   return {a,b:boite(`<p>Case ${l.length+1} sur 5</p><h2>${CASES[l.length][0]}</h2>`)+(l.length?`<p class="centre"><small>${l.map(esc).join(' · ')}</small></p>`:''),c:saisie(CASES[l.length][1],60)+'<p class="aidec">Chacun remplit ses 5 cases, puis on mélange les cases de tout le monde. Une case oubliée sera remplie au hasard 🎲</p>'}; }
  if(S.p==='vote') return {a,b:'<h2 class="centre">🎬 Votez pour la meilleure histoire</h2><p class="aidec">Chaque vote rapporte 4 points à chaque auteur des cases de l’histoire.</p>',c:!e.o.includes(moi)?e.h.map((_,j)=>`<div class="carte">${this.histoire(e,j)}</div>`).join(''):e.r[moi]!==undefined?att(nbR(e.r),e.o.length):`<div class="choix" style="grid-template-columns:1fr">${e.h.map((_,j)=>`<button ${ja({c:j})}>${this.histoire(e,j)}</button>`).join('')}</div>`};
  return {a,b:'<h2 class="centre">🍿 Les histoires</h2>',c:e.h.map((_,j)=>j).sort((x,y)=>(e.n[y]||0)-(e.n[x]||0)).map(j=>`<div class="carte"><p>${this.histoire(e,j)}</p><p class="centre">${e.n[j]||0} vote(s) · par ${[...new Set(e.h[j])].map(nom).join(', ')}</p></div>`).join('')}; }},

/* 16. Le smoothie de l'enfer : draft tour par tour */
a8smoothie:{ico:'🥤',nom:'Le smoothie de l’enfer',txt:'Choisis tes ingrédients à tour de rôle, puis on vote',
 init(e){ e.i=0; e.o=melange(actifs()); e.n=e.o.length<=4?2:1; e.q=tirerNeuf('A8CLIENTS',CLIENTS.length,2); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.pool=melange([...ING.keys()]).slice(0,e.o.length*3+3); e.m={}; for(const p of e.o) e.m[p]=[]; e.t=0; e.r={}; e.c={}; this.tourPick(e); },
 qui(e){ const n=e.o.length, r=Math.floor(e.t/n), k=e.t%n; return e.o[r%2?n-1-k:k]; },
 tourPick(e){ while(e.t<e.o.length*3&&!pres(this.qui(e))){ this.prendre(e,auPifL(e.pool),1); } if(e.t>=e.o.length*3){ e.r={}; return phase('vote',35000); } phase('pick',15000); },
 prendre(e,c,silence){ e.m[this.qui(e)].push(c); e.pool.splice(e.pool.indexOf(c),1); e.t++; if(!silence) this.tourPick(e); },
 votants(e){ return e.o.filter(pres); },
 action(e,p,a){ if(S.p==='pick'&&p===this.qui(e)&&e.pool.includes(a.c)) this.prendre(e,a.c);
  else if(S.p==='vote'&&e.o.includes(p)&&e.r[p]===undefined&&a.v!==p&&e.o.includes(a.v)){ e.r[p]=a.v; if(tousO(e,e.r)) this.res(e); } },
 res(e){ e.c=compte(e.r); for(const p in e.c) gagner(p,25*e.c[p]); phase('res',8000); },
 fin(e){ if(S.p==='pick') this.prendre(e,auPifL(e.pool)); else if(S.p==='vote') this.res(e); else if(++e.i<e.n) this.tour(e); else terminer(); },
 vue(e){ const a=tete(e,e.n,'Commande')+boite(`<p>🧾 La commande du jour :</p><h2>Un smoothie pour ${CLIENTS[e.q[e.i]]}</h2>`), mix=p=>e.m[p].map(c=>ING[c]).join(' + ')||'…', tous8=e.o.map(p=>rang('🥤 '+nom(p),mix(p))).join('');
  if(S.p==='pick'){ const q=this.qui(e); return {a,b:`<h2 class="centre">${q===moi?'À toi de choisir un ingrédient !':'Au tour de '+nom(q)}</h2><p class="aidec">Chacun prend 3 ingrédients, à tour de rôle. Compose le smoothie le plus adapté (ou le plus drôle) : à la fin, on vote, et chaque vote rapporte 25 points.</p>`+(q===moi?btns(e.pool.map(c=>ING[c]),i=>({c:e.pool[i]}),()=>'',3):`<p class="centre">${e.pool.map(c=>ING[c]).join(' · ')}</p>`),c:tous8}; }
  if(S.p==='vote') return {a,b:tous8,c:!e.o.includes(moi)?spect:e.r[moi]!==undefined?att(nbR(e.r),e.o.length):'<p class="centre"><b>Quel smoothie colle le mieux à la commande ?</b> (pas le tien)</p>'+btnJ(e.o.filter(i=>i!==moi),'v')};
  return {a,b:[...e.o].sort((x,y)=>(e.c[y]||0)-(e.c[x]||0)).map(p=>rang(`🥤 ${nom(p)} · ${e.c[p]||0} vote(s)`,mix(p))).join('')}; }},

/* 17. Le compliment mystère */
a8compliment:{ico:'💐',nom:'Le compliment mystère',txt:'Écris un compliment en secret : devinez à qui il est destiné',
 init(e){ e.i=0; e.q=tirerNeuf('A8COMPL',COMPL.length,2); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.o=melange(actifs()); const n=e.o.length; e.cib={}; e.o.forEach((p,k)=>e.cib[p]=e.o[(k+1)%n]); e.t={}; e.l=[]; e.j=-1; e.r={}; phase('ecrit',60000); },
 action(e,p,a){ if(!e.o.includes(p)) return;
  if(S.p==='ecrit'&&e.t[p]===undefined){ const x=txt(a.x,120); if(!x) return; e.t[p]=x; if(tousO(e,e.t)) this.ouvrir(e); }
  else if(S.p==='devine'&&p!==e.l[e.j]&&e.r[p]===undefined&&e.o.includes(a.v)){ e.r[p]=a.v; if(tousO(e,e.r,e.l[e.j])) this.reveler(e); } },
 ouvrir(e){ e.l=melange(Object.keys(e.t)); e.j=-1; this.suite(e); },
 suite(e){ if(++e.j>=e.l.length){ if(++e.i<2) return this.tour(e); return terminer(); } e.r={}; phase('devine',20000); },
 reveler(e){ const au=e.l[e.j], c=e.cib[au]; for(const p in e.r) if(e.r[p]===c){ gagner(p,20); gagner(au,10); } phase('rev',5000); },
 fin(e){ if(S.p==='ecrit') this.ouvrir(e); else if(S.p==='devine') this.reveler(e); else this.suite(e); },
 vue(e){ const a=tete(e,2);
  if(S.p==='ecrit'){ if(!e.o.includes(moi)) return {a,b:spect}; const c=e.cib[moi];
   return {a,b:boite(`<p>Ta cible secrète : <b>${nom(c)}</b></p><h2>Fais-lui un compliment sur ${COMPL[e.q[e.i]]}</h2>`),c:e.t[moi]!==undefined?`<p class="centre">« ${esc(e.t[moi])} » 💐</p>`+att(nbR(e.t),e.o.length):saisie('Ton compliment (sans son prénom !)',120)+'<p class="aidec">Les autres devront deviner à qui il s’adresse : sois clair, mais ne dis pas le prénom.</p>'}; }
  const au=e.l[e.j], b=boite(`<p>Compliment ${e.j+1} sur ${e.l.length} · sur ${COMPL[e.q[e.i]]}</p><h2>« ${esc(e.t[au])} »</h2>`);
  if(S.p==='devine') return {a,b,c:au===moi?'<h2 class="centre">C’est le tien ! Garde ton sérieux 😌</h2>':!e.o.includes(moi)?spect:e.r[moi]!==undefined?att(nbR(e.r),e.o.filter(pres).length-1):'<p class="centre"><b>Ce compliment est pour qui ?</b></p>'+btnJ(e.o,'v')};
  return {a,b,c:`<h2 class="centre">Pour ${nom(e.cib[au])}, de la part de ${nom(au)} 💐</h2>`+Object.keys(e.r).map(p=>rang(nom(p)+' a dit '+nom(e.r[p]),e.r[p]===e.cib[au]?'✅ +20':'❌')).join('')}; }},

/* 18. Tiens le malaise : stop ou encore */
a8malaise:{ico:'😬',nom:'Tiens le malaise',txt:'La situation gênante empire : fuis juste avant l’explosion',libre:1,
 init(e){ e.i=0; e.q=tirerNeuf('A8MALAISE',MALAISE.length,4); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.o=actifs(); e.s={}; e.k=0; e.z=4+hasard(11); e.x=melange([...ESCAL.keys()]).slice(0,16); e.g={}; phase('pret',3000); },
 action(e,p,a){ if(S.p!=='m'||a.m!==e.i||a.q!==1||!e.o.includes(p)||e.s[p]!==undefined) return; e.s[p]=e.k; if(tousO(e,e.s)) this.boom(e); },
 boom(e){ const l=Object.keys(e.s), mx=Math.max(-1,...l.map(p=>e.s[p])); for(const p of l){ e.g[p]=5*e.s[p]+(e.s[p]===mx&&e.s[p]>0?15:0); if(e.g[p]) gagner(p,e.g[p]); } phase('res',6000); },
 fin(e){ if(S.p==='pret') phase('m',1500); else if(S.p==='m'){ if(++e.k>=e.z) this.boom(e); else phase('m',1500); } else if(++e.i<4) this.tour(e); else terminer(); },
 vue(e){ const a=tete(e,4)+boite(`<h2>${MALAISE[e.q[e.i]]}</h2>${e.x.slice(0,Math.min(e.k,e.z)).slice(-4).map(k=>`<p>➕ ${ESCAL[k]}</p>`).join('')}`);
  if(S.p==='pret') return {a,b:'<div class="gros centre">😬</div><h2 class="centre">Reste le plus longtemps possible dans le malaise…</h2><p class="centre">… mais fuis avant qu’il explose ! Plus tu tiens, plus tu gagnes.</p>'};
  if(S.p==='res') return {a,b:`<h2 class="centre">${e.k>=e.z?'💥 Le malaise a explosé au niveau '+e.z+' !':'🏃 Tout le monde a fui ! Il aurait explosé au niveau '+e.z+'.'}</h2>`+e.o.map(p=>rang(nom(p)+(e.s[p]!==undefined?' 🏃 parti au niveau '+e.s[p]:' 💥 resté jusqu’au bout'),e.s[p]!==undefined?'+'+(e.g[p]||0):'0')).join('')};
  const em=['🙂','😐','😬','😳','🥵','😱'][Math.min(5,Math.floor(e.k/3))], reste=e.o.filter(p=>pres(p)&&e.s[p]===undefined).length;
  return {a,b:`<div class="gros centre">${em}</div><h2 class="centre">Niveau de malaise : ${e.k}</h2><p class="centre">Encore ${reste} dans la pièce</p>`,c:!e.o.includes(moi)?spect:e.s[moi]!==undefined?`<h2 class="centre">🏃 Tu t’es enfui au niveau ${e.s[moi]}</h2>`:`<button class="large faux" ${ja({q:1,m:e.i})}>🏃 Je m’enfuis !</button>`}; }},

/* 19. Le procès express */
a8proces:{ico:'⚖️',nom:'Le procès express',txt:'Accusé d’un crime absurde : défends-toi, le jury tranche',
 init(e){ e.i=0; e.o=melange(actifs()); e.n=Math.max(3,Math.min(e.o.length,6)); e.q=tirerNeuf('A8PROCES',PROCES.length,e.n); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.ac=enRond(e,e.i); e.x=''; e.r={}; e.v=''; phase('defense',45000); },
 jures(){ return actifs(); },
 action(e,p,a){ if(S.p==='defense'&&p===e.ac){ const x=txt(a.x,160); if(x){ e.x=x; phase('jury',20000); } }
  else if(S.p==='jury'&&p!==e.ac&&pres(p)&&e.r[p]===undefined&&(a.c===0||a.c===1)){ e.r[p]=a.c; if(actifs().filter(i=>i!==e.ac).every(i=>e.r[i]!==undefined)) this.res(e); } },
 res(e){ const v=Object.values(e.r), inn=v.filter(x=>x===0).length, cou=v.length-inn; e.v=inn>=cou?0:1; gagner(e.ac,15*inn); for(const p in e.r) if(e.r[p]===e.v) gagner(p,10); phase('res',6000); },
 fin(e){ if(S.p==='defense') phase('jury',20000); else if(S.p==='jury') this.res(e); else if(++e.i<e.n) this.tour(e); else terminer(); },
 vue(e){ const a=tete(e,e.n,'Procès')+boite(`<p>⚖️ ${e.ac===moi?'Tu es accusé(e)':nom(e.ac)+' est accusé(e)'} de…</p><h2>${PROCES[e.q[e.i]]}</h2>`), def=`<div class="carte centre"><p>La défense :</p><h2>« ${e.x?esc(e.x):'… (silence gêné)'} »</h2></div>`;
  if(S.p==='defense') return {a,b:e.ac===moi?'<p class="centre"><b>Défends-toi, Maître ! Le jury lira ta plaidoirie.</b></p>'+saisie('Ta plaidoirie…',160):`<p class="centre">${nom(e.ac)} prépare sa défense… 🧑‍⚖️</p>`};
  if(S.p==='jury') return {a,b:def,c:e.ac===moi?'<h2 class="centre">Le jury délibère… 😰</h2>':e.r[moi]!==undefined?att(nbR(e.r),actifs().length-1):'<p class="centre"><b>Ton verdict, juré :</b></p>'+btns(['😇 Innocent','😈 Coupable'],i=>({c:i}))+'<p class="aidec">L’accusé gagne 15 points par vote « innocent ». Les jurés qui votent comme la majorité gagnent 10 points.</p>'};
  const v=Object.values(e.r), inn=v.filter(x=>x===0).length; return {a,b:def,c:`<h2 class="centre">${e.v?'😈 COUPABLE !':'😇 INNOCENT !'}</h2><p class="centre">${inn} innocent(s) contre ${v.length-inn} coupable(s)</p>`+Object.keys(e.r).map(p=>rang(nom(p),e.r[p]?'😈':'😇')).join('')}; }},

/* 20. Le témoin de la soirée : mémoire */
a8temoin:{ico:'👁️',nom:'Le témoin de la soirée',txt:'Mémorise les invités de la fête, puis réponds aux questions',
 init(e){ e.i=0; this.scene(e); },
 scene(e){ if(actifs().length<2) return terminer(); const ps=melange([...PERSOS.keys()]).slice(0,6), ob=melange([...OBJETS.keys()]).slice(0,6); e.s=ps.map((p,k)=>[p,hasard(COULS.length),ob[k]]); e.qs=this.questions(e.s); e.j=0; phase('scene',15000); },
 questions(s){ const nP=g=>PERSOS[g[0]][1], q=[], mq=(t,bon,aut)=>{ const c=melange([bon,...aut]); return {t,c,b:c.indexOf(bon)}; };
  for(const ty of melange([0,1,2,3,4]).slice(0,4)){ const g=auPifL(s), aut=melange(s.filter(x=>x!==g)).slice(0,3);
   if(ty===0) q.push(mq(`De quelle couleur était le chapeau ${PERSOS[g[0]][2]} ?`,COULS[g[1]][1]+' '+COULS[g[1]][0],melange(COULS.filter((_,k)=>k!==g[1])).slice(0,3).map(c=>c[1]+' '+c[0])));
   else if(ty===1) q.push(mq(`Que tenait ${nP(g)} ?`,OBJETS[g[2]].join(' '),aut.map(x=>OBJETS[x[2]].join(' '))));
   else if(ty===2) q.push(mq(`Qui tenait ${OBJETS[g[2]][1]} ?`,PERSOS[g[0]][0]+' '+cap(nP(g)),aut.map(x=>PERSOS[x[0]][0]+' '+cap(nP(x)))));
   else if(ty===3){ const n=s.filter(x=>x[1]===g[1]).length, l=new Set([n]); while(l.size<4) l.add(hasard(7)); q.push(mq(`Combien d’invités portaient un chapeau ${COULS[g[1]][0]} ?`,String(n),[...l].filter(x=>x!==n).map(String))); }
   else { const ab=auPifL([...PERSOS.keys()].filter(k=>!s.some(x=>x[0]===k))); q.push(mq('Lequel de ces invités n’était PAS à la fête ?',PERSOS[ab][0]+' '+cap(PERSOS[ab][1]),aut.map(x=>PERSOS[x[0]][0]+' '+cap(nP(x))))); } }
  return q; },
 tour(e){ e.r={}; e.w={}; phase('q',12000); },
 action(e,p,a){ if(S.p!=='q'||!pres(p)||e.r[p]!==undefined||!idx(a.c,4)) return; e.r[p]=a.c; if(a.c===e.qs[e.j].b){ e.w[p]=20+Math.round(20*Math.max(0,S.fin-Date.now())/12000); gagner(p,e.w[p]); } if(tous(e.r)) phase('rep',3500); },
 fin(e){ if(S.p==='scene') this.tour(e); else if(S.p==='q') phase('rep',3500); else if(++e.j<4) this.tour(e); else if(++e.i<2) this.scene(e); else terminer(); },
 vue(e){ const a=`<p class="centre">Fête ${e.i+1} sur 2</p>`;
  if(S.p==='scene') return {a,b:'<h2 class="centre">👁️ Mémorise bien les invités !</h2>',c:e.s.map(([p,c,o])=>`<div class="rang"><span>${PERSOS[p][0]} ${cap(PERSOS[p][1])}</span><b>${COULS[c][1]} chapeau ${COULS[c][0]} · ${OBJETS[o][0]} ${OBJETS[o][1]}</b></div>`).join('')};
  const q=e.qs[e.j], r=S.p==='rep', m=e.r[moi];
  return {a:a+`<p class="centre">Question ${e.j+1} sur 4</p>`,b:boite(`<h2>${q.t}</h2>`),c:`<div class="choix">${q.c.map((x,i)=>`<button ${r||m!==undefined?'disabled style="opacity:1"':ja({c:i})} class="${r&&i===q.b?'bon':m===i?(r?'faux':'sel'):''}">${x}</button>`).join('')}</div>`,
   d:r?Object.keys(e.r).map(p=>rang(nom(p),e.w[p]?'✅ +'+e.w[p]:'❌')).join(''):m!==undefined?att(nbR(e.r),actifs().length):''}; }}
});
function auPifL(l){ return l[hasard(l.length)]; }

/* ---------- Les cerveaux du robot ---------- */
const quand=(c,t,min,var_)=>t>(c.a??=min+hasard(var_));
const autresQue=(l,x)=>l.filter(i=>i!==moi&&i!==x);
const robM={};
Object.assign(CERVEAU,{
 a8majorite(e,c,t){ if(S.p!=='vote'||!e.o.includes(moi)) return; if(e.r[moi]===undefined) return quand(c,t,2000,4000)?{c:hasard(4)}:undefined; if(e.p[moi]===undefined&&t>(c.b??=t+1500+hasard(2500))) return {m:chance(.55)?e.r[moi]:hasard(4)}; },
 a8podium(e,c,t){ if(S.p!=='classe'||!e.o.includes(moi)) return; const l=e.r[moi]||[]; if(l.length>=e.o.length||t<(c.a??=1500)) return; c.a=t+900+hasard(1500); return {v:auPifL(e.o.filter(i=>!l.includes(i)))}; },
 a8cadeau(e,c,t){ if(S.p==='offre'&&e.d!==moi&&e.m[moi]&&e.r[moi]===undefined) return quand(c,t,2500,5000)?{c:hasard(e.m[moi].length)}:undefined; if(S.p==='choix'&&e.d===moi&&e.l.length) return quand(c,t,3000,4000)?{g:hasard(e.l.length)}:undefined; },
 a8auteur(e,c,t){ if(!e.o.includes(moi)) return; if(S.p==='ecrit'&&e.t[moi]===undefined) return quand(c,t,5000,8000)?{x:auPifL(R_TXT)}:undefined;
  if(S.p==='devine'&&e.l[e.j]!==moi&&e.r[moi]===undefined&&quand(c,t,2500,4000)) return {v:auPifL(autresQue(e.o))}; },
 a8sondage(e,c,t){ if(S.p!=='vote'||!e.o.includes(moi)) return; if(e.r[moi]===undefined) return quand(c,t,1500,3000)?{c:chance(.45)?1:0}:undefined; if(e.p[moi]===undefined&&t>(c.b??=t+1500+hasard(2000))) return {n:Math.max(0,Math.min(e.o.length,Math.round(e.o.length/2)+hasard(3)-1))}; },
 a8pouvoir(e,c,t){ if(!e.o.includes(moi)||e.r[moi]!==undefined) return; if(S.p==='mise') return quand(c,t,2000,4000)?{m:Math.min(e.bu[moi],auPifL([0,5,10,15,20,30]))}:undefined;
  if(S.p==='elect'){ const l=e.o.filter(q=>q!==moi&&e.po[q].length); if(l.length&&quand(c,t,3000,5000)) return {v:auPifL(l)}; } },
 a8tournoi(e,c,t){ if(S.p==='duel'&&e.r[moi]===undefined&&quand(c,t,2000,4000)) return {v:e.d.includes(moi)&&chance(.5)?moi:auPifL(e.d)}; },
 a8complot(e,c,t){ if(!e.o.includes(moi)) return; if(S.p==='vote'&&e.r[moi]===undefined&&quand(c,t,2500,4000)) return {v:e.tr===moi?e.ci:auPifL(e.o)};
  if(S.p==='enquete'&&e.tr!==moi&&e.s[moi]===undefined&&quand(c,t,3000,5000)){ const l=autresQue(e.o), x=l.find(p=>e.r[p]===e.ci&&chance(.5)); return {s:x||auPifL(l)}; } },
 a8binome(e,c,t){ if(S.p!=='choix'||!e.o.includes(moi)||e.r[moi]!==undefined||!quand(c,t,2500,5000)) return; const l=autresQue(e.o), fid=l.filter(p=>e.h[p]===moi);
  return {v:fid.length&&chance(.6)?auPifL(fid):e.h[moi]&&l.includes(e.h[moi])&&chance(.4)?e.h[moi]:auPifL(l)}; },
 a8unisson(e,c,t){ if(S.p!=='essai'||!e.o.includes(moi)||e.r[moi]!==undefined||!quand(c,t,1500,4000)) return; const m=e.h?tops(e.h).map(Number):[]; return {c:m.length&&chance(.8)?auPifL(m):chance(.5)?0:hasard(6)}; },
 a8tier(e,c,t){ if(S.p!=='range'||!e.o.includes(moi)) return; const l=e.r[moi]||[null,null,null,null,null], k=l.indexOf(null); if(k<0||t<(c.a??=1500)) return; c.a=t+1000+hasard(1500); return {it:k,t:auPifL([0,1,1,2,2,2,3,3,4])}; },
 a8quisuis(e,c,t){ if(!e.o.includes(moi)) return; if(S.p==='fiche'){ const l=e.f[moi]||[]; if(l.length>=4||t<(c.a??=1500)) return; c.a=t+1200+hasard(1500); return {c:hasard(4),n:l.length}; }
  if(S.p==='qui'&&e.it[e.j][0]!==moi&&e.r[moi]===undefined&&quand(c,t,2500,4000)) return {v:auPifL(autresQue(e.o))}; },
 a8mime(e,c,t){ if(S.p!=='mime'||e.m===moi||e.r[moi]!==undefined||!quand(c,t,4000,9000)) return; return {c:chance(.6)?e.b:hasard(4)}; },
 a8pari(e,c,t){ if(!e.o.includes(moi)) return; if(S.p==='mise'&&e.r[moi]===undefined) return quand(c,t,2000,4000)?{m:chance(.15)?-1:hasard(4)}:undefined;
  if(S.p==='preuve'&&e.d!==moi&&e.v[moi]===undefined&&quand(c,t,6000,8000)) return {ok:chance(.65)?1:0}; },
 a8scenario(e,c,t){ if(!e.o.includes(moi)) return; if(S.p==='ecrit'){ const l=e.w[moi]||[]; if(l.length>=5||t<(c.a??=2500)) return; c.a=t+2000+hasard(2500); return {x:auPifL(R_CASES[l.length])}; }
  if(S.p==='vote'&&e.r[moi]===undefined&&e.h.length&&quand(c,t,4000,5000)) return {c:hasard(e.h.length)}; },
 a8smoothie(e,c,t){ if(S.p==='pick'&&JEUX.a8smoothie.qui(e)===moi&&e.pool.length&&quand(c,t,1500,2500)) return {c:auPifL(e.pool)};
  if(S.p==='vote'&&e.o.includes(moi)&&e.r[moi]===undefined&&quand(c,t,3000,5000)) return {v:auPifL(autresQue(e.o))}; },
 a8compliment(e,c,t){ if(!e.o.includes(moi)) return; if(S.p==='ecrit'&&e.t[moi]===undefined) return quand(c,t,5000,8000)?{x:auPifL(R_COMPL)}:undefined;
  if(S.p==='devine'&&e.l[e.j]!==moi&&e.r[moi]===undefined&&quand(c,t,2500,4000)) return {v:auPifL(e.o.filter(i=>i!==e.l[e.j]))}; },
 a8malaise(e){ if(S.p!=='m'||!e.o.includes(moi)||e.s[moi]!==undefined) return; const k=e.i+':'+e.z; robM[k]??=2+hasard(11); if(e.k>=robM[k]) return {q:1,m:e.i}; },
 a8proces(e,c,t){ if(S.p==='defense'&&e.ac===moi&&!e.x) return quand(c,t,4000,6000)?{x:auPifL(R_DEF)}:undefined; if(S.p==='jury'&&e.ac!==moi&&e.r[moi]===undefined&&quand(c,t,3000,4000)) return {c:chance(.55)?0:1}; },
 a8temoin(e,c,t){ if(S.p!=='q'||e.r[moi]!==undefined||!quand(c,t,2500,5000)) return; return {c:chance(.6)?e.qs[e.j].b:hasard(4)}; }
});
})();
