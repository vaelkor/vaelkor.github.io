'use strict';
/* Quatrième paquet : phrases à trous triées (jeux10.js) et textes des jeux 62 à 100 (jeux11.js, jeux13.js). Une par ligne, ajouter à la fin. */
/* Phrases à trous : phrase | sorte de carte. F = faire quelque chose, P = quelqu'un ou un animal, O = un objet, R = une raison, une situation */
const TROUS=cases(`
Pour me séduire, il suffit de ___.|F
Au premier rendez-vous, il ne faut jamais ___.|F
Ma technique pour oublier quelqu’un : ___.|F
Mon talent caché : ___.|F
La nuit, je rêve de ___.|F
Mon crush m’a surpris en train de ___.|F
La nouvelle épreuve des Jeux olympiques : ___.|F
Mon plan pour devenir riche : ___.|F
Le secret d’un couple qui dure : ___ ensemble.|F
Pour me faire pardonner, je suis prêt à ___.|F
J’ai perdu un pari, je dois maintenant ___ tous les jours.|F
Le prof m’a demandé d’arrêter de ___.|F
Ma mère m’a interdit de ___.|F
Mon cadeau de Saint-Valentin : un bon pour ___.|F
À 3 h du matin, j’adore ___.|F
Le nouveau superhéros a un seul pouvoir : ___.|F
Pour impressionner mon crush, j’ai appris à ___.|F
En soirée, je finis toujours par ___.|F
Mon ex passe ses journées à ___.|F
Avant de dormir, il faut toujours ___.|F
Mon ex est parti avec ___.|P
Dans dix ans, je vivrai avec ___.|P
Je suis jaloux de ___.|P
Ma mère a ouvert la porte et a vu ___ dans mon lit.|P
Mon futur mariage sera célébré par ___.|P
Mon coloc idéal : ___.|P
Mon crush me préfère ___.|P
Au restaurant, la table d’à côté était occupée par ___.|P
Celui qui me console quand je pleure : ___.|P
J’ai embrassé par erreur ___.|P
Mon garde du corps, c’est ___.|P
On m’a pris en photo avec ___.|P
Mon prochain rencard sera avec ___.|P
Mon premier amour : ___.|P
La personne qui lit mes messages en cachette : ___.|P
Mon animal totem, c’est ___.|P
Le témoin de mon mariage sera ___.|P
Dans mon téléphone, « Mon cœur » c’est ___.|P
Sous mon lit, il y a ___.|O
Dans mon sac, on trouve toujours ___.|O
Le prof m’a confisqué ___.|O
Pour la Saint-Valentin, je veux ___.|O
Le pire cadeau d’anniversaire : ___.|O
Pour s’excuser, il m’a offert ___.|O
Sur une île déserte, j’emporte ___.|O
À la place d’une bague, on m’a offert ___.|O
Mon prochain tatouage représentera ___.|O
Mon ex veut récupérer ___.|O
Le nouveau parfum à la mode sent ___.|O
Ma photo de profil : moi avec ___.|O
Mon porte-bonheur : ___.|O
Au premier rendez-vous, j’ai offert ___.|O
En vacances, j’ai ramené ___.|O
J’ai échangé mon cœur contre ___.|O
Le menu de mon mariage : ___.|O
On ne me séparera jamais de ___.|O
On s’est quittés à cause de ___.|R
Mon plus gros red flag, c’est ___.|R
Ce qui tue l’ambiance en soirée : ___.|R
J’ai rougi à cause de ___.|R
Au premier rendez-vous, ne parle jamais de ___.|R
Le groupe de la famille explose à cause de ___.|R
Ce qui me fait craquer chez quelqu’un : ___.|R
« Je te quitte. — Pourquoi ? — ___. »|R
On m’a renvoyé du cours à cause de ___.|R
Je pardonne tout, sauf ___.|R
Mon crush ne sait pas encore pour ___.|R
Notre première dispute : ___.|R
J’ai pleuré pendant une heure à cause de ___.|R
Mon message vocal de sept minutes parlait de ___.|R
J’ai menti à tout le monde à propos de ___.|R
Mon psy démissionne à cause de ___.|R
Le film romantique de l’année : « L’amour et ___ ».|R
Mes potes se moquent encore de ___.|R
`);
const CARTES={F:lignes(`
offrir une pizza froide
danser un slow avec un aspirateur
rire à mes blagues nulles
marcher sur un Lego en silence
chanter faux sous ma fenêtre
porter des crocs avec des chaussettes
envoyer un vocal de neuf minutes
faire un câlin beaucoup trop long
parler à une plante verte
liker une photo de 2019
manger un kebab en costume
faire un clin d’œil à une statue
imiter le cri de la chèvre
dormir neuf heures d’affilée
pleurer devant une pub
courir après un pigeon
écrire un poème plein de fautes
regarder quelqu’un dormir
dire « je t’aime » à un inconnu
faire la danse des canards
sentir la raclette
répondre « ok » à une déclaration
tomber dans l’escalier avec style
voler la dernière part de pizza
jouer du kazoo à minuit
draguer le serveur, puis sa mère
faire semblant de lire un livre
porter un pyjama licorne en public
crier « maman » au cinéma
embrasser un miroir
raconter la fin du film
rater un bisou et toucher le nez
ronfler en rythme
gagner un concours de regards
faire des abdos au marqueur
appeler son ex par erreur
partager ses frites sans râler
marcher trois heures sous la pluie
laisser quelqu’un en « vu »
faire un massage à un kangourou
défiler en talons dans la boue
apprendre l’allemand pour rien
rougir comme une tomate
porter le même slip porte-bonheur
`),P:lignes(`
une chèvre très jalouse
le prof de sport en collant
mamie et son regard de travers
un tonton qui danse
un robot amoureux
le chien du voisin
un pigeon qui me juge
un lama en costume
mon double maléfique
un sanglier amoureux
le livreur de pizza
un crocodile câlin
une sirène syndiquée
un fantôme romantique
un hamster cascadeur
moi, mais en mieux coiffé
ton grand frère
un stalker en patins à roulettes
un rat nommé Roméo
un cactus nommé Kevin
le facteur
un clown triste
la prof de maths
un vampire végétarien
mon dentiste
un Viking sensible
la dame de la cantine
un bébé avec une moustache
un sosie raté de mon crush
trois canards en réunion
un mannequin en plastique
le père Noël en vacances
un pirate allergique à l’eau
ma meilleure amie déguisée en homard
le gagnant du concours de rots
un extraterrestre timide
un coach de vie sans emploi
un kangourou masseur
le DJ du mariage de ma cousine
un influenceur sans abonnés
un chat qui fait la tête
un chevalier en trottinette
`),O:lignes(`
une aubergine géante
une pêche bien mûre
du fromage qui coule
une perruque blonde
un flamant rose gonflable
un canard en plastique
des chaussettes de la semaine dernière
un pyjama licorne
trois kilos de chantilly
un bol de nouilles froides
un slip porte-bonheur
un maillot de bain trop petit
un collier de saucisses
un vieux chewing-gum
un journal intime ouvert
une lettre d’amour pleine de fautes
un parapluie pour deux
un cornichon solitaire
un appareil dentaire
un déguisement de homard
une boule à neige géante
un kazoo
un menu enfant
un yaourt périmé
des paillettes pour dix ans
un pull qui gratte
une brosse à dents déjà utilisée
une raclette à emporter
la photo de classe de CM2
le doudou que j’ai encore
un drone espion
un rouleau de papier toilette parfumé
une fausse moustache
un gâteau en forme de cœur brisé
un bracelet en bonbons
une bougie à l’odeur de pieds
un ticket de caisse de 2014
le chargeur de quelqu’un d’autre
une écharpe de quatre mètres tricotée par mamie
une omelette surprise
un ballon qui se dégonfle
du déo pour trois jours
`),R:lignes(`
une haleine de raclette
un « vu » à 3 h du matin
un bisou raté sur le nez
un message envoyé au mauvais groupe
la jalousie d’une chèvre
un pet au mauvais moment
un râteau en public
des mains moites
un silence de quatorze secondes
une demande en mariage au fast-food
un accent du Sud exagéré
une capture d’écran compromettante
un surnom ridicule
des pieds froids
mes recherches privées
le like d’une photo de 2019
un énorme coup de soleil
des regards beaucoup trop insistants
une danse gênante
un micro resté allumé
le wifi coupé
un vocal que je n’assume pas
la dernière part de pizza
des ronflements de tracteur
une fausse excuse
un strabisme charmeur
des sourcils ratés
la taille de mes orteils
ma collection de cailloux
un mollet très musclé
une crise de fou rire à un enterrement
un ex qui revient en trottinette
un crush sur la mauvaise personne
la batterie à 1 %
une porte ouverte sans frapper
un silence après « je t’aime »
un slow collé à un inconnu
un rire de cochon
un compte secret
une odeur de brûlé
un horoscope mensonger
une photo de mes pieds
`)};
/* Jeux où l'on écrit, puis on note */
const EXCUSES=lignes(`
Tu arrives au cours avec 2 heures de retard.
Ton chien n’a pas mangé ton devoir. Alors, il est où ?
Tu as oublié l’anniversaire de ta mère.
On te trouve dans le frigo à 3 h du matin.
Tu as 14 stylos volés dans ta trousse.
Tu es en pyjama à la remise des bulletins.
Le vase de mamie est en mille morceaux.
Tu n’as pas répondu depuis neuf jours, mais tu postais des stories.
On te surprend en train de parler à une chaise.
Tu as mangé le gâteau d’anniversaire avant la fête.
Le GPS dit que tu étais au parc aquatique, pas chez le médecin.
Tu as 2 sur 20 en « présence ».
Il y a une chèvre dans le salon.
Tu as liké une photo de 2016 à 4 h du matin.
Tu portes le t-shirt de ton frère. Il l’a cherché une semaine.
La police te trouve déguisé en homard sur un toit.
Tu t’es endormi pendant le film que tu avais choisi.
Le voisin a retrouvé ta chaussure dans son arbre.
Tu as rendu une copie blanche, avec un dessin de canard.
Tu as dit « à demain » et disparu trois mois.
`);
const PUBS=lignes(`
Un parapluie avec des trous
Du savon à l’odeur de pieds
Un réveil qui sonne quand il veut
Des chaussettes vendues à l’unité
Un oreiller en béton
Une voiture sans freins, mais très jolie
De l’eau en poudre
Un miroir qui ment
Un livre aux pages blanches
Un sandwich à l’air
Des lunettes de soleil pour la nuit
Un téléphone qui ne fait que raccrocher
Un chat télécommandé, sans piles
Un dentifrice goût raclette
Un GPS qui se vexe
Une échelle à une seule marche
Des tongs pour la neige
Un coach pour apprendre à dormir
Un canapé debout
Une brosse à cheveux pour chauves
`);
const SCENES=lignes(`
🐐 🚔 💨 🍕
👵 🛹 🔥
🐧 🧊 📱 😭
🦆 👑 🦆 🦆 🦆
🤵 👰 🏃 💨
🐱 👀 🐟 🔒
🧑‍🚀 🍝 🌍
🦖 🛒 🥦 😡
👻 🛁 🎤
🐌 🏁 🏆
🧛 🪥 😬
🐶 🚗 👮
🧜 🚲 ❓
🐻 🎂 😱 🏃
🤖 💔 🍞
🐔 🔍 🥚
🎅 🏖️ 🍹 🦌
🧟 💐 🚪
🐘 🪑 💥
🦸 🧦 🕳️
`);
const CLASHS=lignes(`
Tu te crois frais, tu te crois beau,
T’as un flow de mamie en retard,
Ton style est resté en 2010,
Quand tu danses, même le DJ s’en va,
Tu parles fort, mais tu fais rien,
T’as deux potes, et l’un c’est ton chat,
Ton haleine a fait fuir un dragon,
Tu cours tellement lentement,
Je suis le roi de la soirée,
Ton parfum sent le vieux fromage,
Quand tu chantes, il commence à pleuvoir,
Ton téléphone a honte de toi,
J’ai plus de style dans mon petit doigt,
Tu te vantes d’être une star,
Ta coiffure a perdu son combat,
Ton meilleur score, je le fais en dormant,
`);
const SUITES=lignes(`
Il était une fois un prince qui sentait très fort le poisson. Un jour…
La porte s’ouvre. C’est ton prof… en maillot de bain. Il dit…
Le vaisseau atterrit dans le jardin. L’extraterrestre descend et demande…
Tu te réveilles dans le corps de ton voisin. La première chose que tu fais…
Le lion s’approche, ouvre la gueule, et…
Tout le monde applaudit, jusqu’au moment où ton pantalon…
Au fond de la grotte, il y avait un coffre. Dans le coffre…
Le président prend la parole à la télé et annonce…
Mamie a gagné au loto. Elle a tout de suite acheté…
Le chat se met à parler. Son premier mot…
Tu trouves une lampe magique, le génie sort et soupire…
En plein milieu du mariage, quelqu’un crie…
L’ascenseur s’arrête. La lumière s’éteint. Une voix murmure…
Le robot aspirateur s’est enfui. Trois jours plus tard…
Tu ouvres ton casier et tu découvres…
Le dernier dinosaure du monde frappe à ta porte pour…
Le magicien coupe la dame en deux, et là…
Il ne reste qu’un seul biscuit sur la planète. Alors…
`);
const ACROS=lignes(`
PIZZA
CHAT
AMOUR
MAMIE
FROMAGE
PIGEON
LUNDI
BISOU
CRUSH
ROBOT
CHEVRE
SLIP
FRITE
VACHE
PROF
DODO
MOCHE
NUIT
LAMA
TONTON
VELO
CANARD
DRAGUE
TACOS
`);
/* Le mouton noir : question | 4 choix. On gagne en étant peu à choisir la même chose */
const MOUTONS=cases(`
Une couleur ?|Bleu|Rouge|Vert|Jaune
Un animal ?|Chat|Chien|Chèvre|Requin
Un parfum de glace ?|Vanille|Chocolat|Fraise|Pistache
Un chiffre ?|3|7|8|1
Un repas ?|Pizza|Burger|Sushi|Raclette
Une saison ?|Été|Hiver|Printemps|Automne
Un superpouvoir ?|Voler|Être invisible|Lire les pensées|Se téléporter
Un métier ?|Astronaute|Boulanger|Espion|Clown
Un jour ?|Lundi|Mercredi|Vendredi|Dimanche
Un pays ?|Japon|Italie|Brésil|Islande
Une planète ?|Mars|Saturne|Jupiter|Vénus
Un sport ?|Foot|Natation|Basket|Curling
Un bonbon ?|Ourson|Réglisse|Sucette|Chewing-gum
Un instrument ?|Guitare|Piano|Batterie|Triangle
Une boisson ?|Eau|Cola|Jus d’orange|Lait
Un monstre ?|Vampire|Zombie|Loup-garou|Momie
Un objet à sauver du feu ?|Téléphone|Doudou|Console|Photos
Une matière ?|Maths|Sport|Histoire|Dessin
Un moment ?|Matin|Midi|Soir|Pleine nuit
Un véhicule ?|Moto|Fusée|Trottinette|Bateau
Un légume ?|Carotte|Brocoli|Aubergine|Haricot
Un vêtement ?|Sweat|Chaussettes|Casquette|Pyjama
Un bruit ?|Pluie|Craie qui grince|Ronflement|Vagues
Un émoji ?|😂|❤️|🔥|💀
`);
/* Piquants */
const RUPTURES=lignes(`
par message, en moins de six mots
avec un mot sur le frigo
au micro du supermarché
en pleine partie de jeu vidéo
comme un présentateur météo
avec uniquement des noms de fromages
comme un pirate
par une petite annonce
au milieu d’un manège
comme un commentateur de foot
en restant hyper poli
comme un robot du service client
en chantant
à travers ton chat
comme dans une série beaucoup trop dramatique
avec une carte de vœux
par avion publicitaire
comme si tu présentais un exposé
`);
const SURNOMS=lignes(`
quelqu’un qui prend toute la couette
quelqu’un qui embrasse comme un aspirateur
quelqu’un qui ronfle, mais qu’on aime
quelqu’un qui rougit pour rien
quelqu’un de jaloux de ton chien
quelqu’un qui sent toujours bon
quelqu’un qui drague tout le monde
quelqu’un de collant comme du scotch
quelqu’un qui répond trois jours après
quelqu’un de beaucoup trop beau
quelqu’un qui a toujours les mains froides
quelqu’un qui fait la tête pour un rien
quelqu’un qui te vole tes frites
quelqu’un qui parle en dormant
quelqu’un qui se regarde dans chaque vitrine
quelqu’un qui pleure devant les dessins animés
quelqu’un qui fait des blagues au pire moment
quelqu’un qui dit « bébé » à tout le monde
`);
const COURRIERS=lignes(`
« Mon crush m’a souri, mais il regardait le chien derrière moi. Que faire ? »
« Mon copain appelle sa console “mon amour”. Dois-je m’inquiéter ? »
« J’ai dit “je t’aime” et on m’a répondu “merci bien”. »
« Ma copine veut rencontrer mes parents. Je leur ai dit qu’elle était espionne. »
« Je suis amoureux de la voix du GPS. »
« Il met de l’ananas sur la pizza. Est-ce que je le quitte ? »
« J’ai liké sa photo de 2015. Dois-je changer de pays ? »
« Mon rencard est venu avec sa mère. Elle, je l’aime bien. »
« Mon ex sort avec mon coiffeur, et j’ai rendez-vous demain. »
« Je rougis tellement qu’on m’a pris pour un extincteur. »
« Il dit qu’il n’est “pas prêt”, depuis quatre ans. »
« Ma copine garde une photo de son ex… dans le frigo. »
« Je fais semblant d’aimer le foot depuis huit mois, et j’ai été nommé capitaine. »
« Il écrit “sa va”. Est-ce que l’amour peut tout pardonner ? »
« On a le même parfum. Sa mère aussi. »
« J’ai deux crushs, et ils viennent de se mettre ensemble. »
« Mon chat déteste mon copain. Lequel je garde ? »
« Elle m’a embrassé, puis elle a éternué. Est-ce un signe ? »
`);
const SW_NOMS=lignes(`
Jean-Kevin
Cassandra
Gontran
Loulou
Maxence du 3e étage
Brenda
Igor
Clémentine
Tonio
Marie-Pizza
Hector
Fleur
Bob
Séraphine
Dylan-Édouard
Ginette
`), SW_FAIT=lignes(`
dompte des hamsters
vend des glaces en hiver
est champion de sieste
joue du triangle dans un groupe de metal
répare des trottinettes au clair de lune
donne des cours de drague aux pigeons
teste des canapés
est mannequin pour chaussettes
écrit des poèmes sur la raclette
fait des châteaux de sable professionnels
est garde du corps d’un chat
crie le nom des trains à la gare
collectionne les tickets de caisse
est magicien, mais rate tous ses tours
`), SW_PLUS=lignes(`
cuisine divinement bien
a un sourire à tomber
écoute vraiment quand tu parles
sent la vanille
te laisse toujours la dernière frite
danse comme un dieu
te fait rire aux larmes
a trois chiots
connaît tous tes films préférés
porte tes sacs sans râler
écrit des lettres d’amour
fait des massages de pieds
`), SW_MOINS=lignes(`
te présente à sa mère au bout de dix minutes
parle de son ex toutes les quatre phrases
dort avec ses chaussures
rit à tous les enterrements
appelle ça « un resto » quand c’est un kebab dans sa voiture
répond à tes messages par des vocaux de huit minutes
a prénommé son oreiller comme toi
se lave « quand il pleut »
applaudit après chaque bisou
note tes tenues sur dix
poste une story de toi qui dors
chante du matin au soir, faux
te vole tes chargeurs
parle à ta place au restaurant
`);
const TELEPAS=lignes(`
Un truc qu’on fait à un premier rendez-vous
Un endroit pour un premier bisou
Un petit surnom d’amoureux
Une excuse pour annuler un rencard
Un cadeau de Saint-Valentin
Une partie du corps qu’on remarque en premier
Un truc qui fait rougir
Un aliment romantique
Une chanson ou un chanteur d’amour
Un signe que quelqu’un te kiffe
Un truc qu’on cache à son crush
Un couple célèbre (réel ou de film)
Une odeur qui fait craquer
Une raison de rompre
Un émoji pour draguer
Un endroit où on tombe amoureux
Un truc qu’on fait quand on est jaloux
Une qualité chez un amoureux
Un défaut insupportable
Un film d’amour
Une fleur
Un truc à faire à deux sous la pluie
Un mot tendre
Un vêtement qui rend beau
`);
const DISTRAIRE=lignes(`
Imagine l’autre avec une moustache de morse…
Pense à une chèvre en jupe.
Quelqu’un a pété. C’est toi ?
Imagine l’autre en train de draguer un cactus.
Interdit de sourire. Même un tout petit peu.
Pense à ton prof qui danse un slow.
L’autre a un truc entre les dents. Ou pas.
Rapproche-toi de cinq centimètres.
Lève un seul sourcil.
Fais un clin d’œil lent. Très lent.
Imagine un pigeon qui dit « bonjour mon cœur ».
Pense au dernier râteau de l’autre.
Souffle comme un taureau.
Murmure « raclette » d’une voix séduisante.
`);
/* Vrai ou faux : phrase | 1 vrai, 0 faux */
const VRAIFAUX=cases(`
Une pieuvre a trois cœurs.|1
La Grande Muraille de Chine se voit à l’œil nu depuis la Lune.|0
Le miel peut se conserver des années sans pourrir.|1
Les poissons rouges ont une mémoire de trois secondes.|0
Une journée sur Vénus dure plus longtemps qu’une année sur Vénus.|1
Le crocodile est un poisson.|0
La banane est une baie, au sens des botanistes.|1
Les chauves-souris sont aveugles.|0
Le cœur d’une crevette est dans sa tête.|1
La tour Eiffel grandit un peu quand il fait chaud.|1
Les caméléons changent de couleur uniquement pour se cacher.|0
Le Sahara est le plus grand désert du monde, glaces comprises.|0
Un flamant rose peut dormir debout sur une seule patte.|1
L’Australie est plus large que la Lune.|1
Napoléon mesurait 1 m 40.|0
Les bébés ont plus d’os que les adultes.|1
Le soleil est une planète.|0
Le corps humain adulte a 206 os en général.|1
Les autruches mettent la tête dans le sable quand elles ont peur.|0
Il y a des volcans sur Mars.|1
Le requin est un mammifère.|0
Le dauphin est un mammifère.|1
Un carré est un rectangle.|1
La foudre ne tombe jamais deux fois au même endroit.|0
Les araignées sont des insectes.|0
La Russie est le plus grand pays du monde.|1
Le chocolat vient d’une fève.|1
Le koala est un ours.|0
La Lune produit sa propre lumière.|0
Les Jeux olympiques modernes ont commencé à Athènes en 1896.|1
Un kilo de plumes est plus léger qu’un kilo de plomb.|0
L’escargot a des dents.|1
Le Pacifique est le plus grand océan.|1
Le verre est fabriqué avec du sable.|1
Le guépard est l’animal terrestre le plus rapide.|1
La tomate est un fruit, au sens des botanistes.|1
Les ongles poussent plus vite aux pieds qu’aux mains.|0
Mercure est la planète la plus proche du Soleil.|1
Il faut huit minutes environ à la lumière du Soleil pour arriver sur Terre.|1
La capitale de l’Australie est Sydney.|0
Le pingouin et le manchot sont le même oiseau.|0
Les manchots vivent au pôle Nord.|0
Un triangle a des angles dont la somme fait 180 degrés.|1
Les plantes ont besoin de lumière pour la photosynthèse.|1
Le sang des humains est bleu dans les veines.|0
Le bambou est une herbe.|1
Mozart a inventé le piano.|0
L’hippocampe mâle porte les bébés.|1
Le Mont-Blanc est plus haut que l’Everest.|0
`);
const CAPITALES=cases(`
Espagne|Madrid
Italie|Rome
Allemagne|Berlin
Portugal|Lisbonne
Belgique|Bruxelles
Royaume-Uni|Londres
Irlande|Dublin
Grèce|Athènes
Pologne|Varsovie
Autriche|Vienne
Hongrie|Budapest
République tchèque|Prague
Danemark|Copenhague
Suède|Stockholm
Norvège|Oslo
Finlande|Helsinki
Islande|Reykjavik
Pays-Bas|Amsterdam
Suisse|Berne
Roumanie|Bucarest
Bulgarie|Sofia
Croatie|Zagreb
Serbie|Belgrade
Ukraine|Kiev
Russie|Moscou
Turquie|Ankara
Égypte|Le Caire
Maroc|Rabat
Algérie|Alger
Tunisie|Tunis
Sénégal|Dakar
Kenya|Nairobi
Madagascar|Antananarivo
Canada|Ottawa
États-Unis|Washington
Mexique|Mexico
Cuba|La Havane
Brésil|Brasilia
Argentine|Buenos Aires
Chili|Santiago
Pérou|Lima
Colombie|Bogota
Japon|Tokyo
Chine|Pékin
Corée du Sud|Séoul
Inde|New Delhi
Thaïlande|Bangkok
Vietnam|Hanoï
Australie|Canberra
Nouvelle-Zélande|Wellington
Liban|Beyrouth
Iran|Téhéran
Irak|Bagdad
`);
/* Comment ça s'écrit : bonne orthographe | deux fautes */
const ORTHO=cases(`
apercevoir|appercevoir|apersevoir
appeler|apeler|appeller
parmi|parmis|parmit
malgré|malgrés|malgrer
langage|language|langaje
accueil|acceuil|acueil
bizarre|bizare|bizzare
aujourd’hui|aujourdhui|aujourd’huit
développer|dévelloper|déveloper
quand même|quant même|comme même
connexion|connection|connextion
professeur|proffesseur|profeseur
rythme|rytme|rithme
orthographe|ortographe|orthografe
mourir|mourrir|mourire
courir|courrir|courire
notamment|nottament|notament
apparemment|apparament|apparement
évidemment|évidament|évidement
fréquemment|fréquament|fréquement
dilemme|dilemne|dillemme
étymologie|éthymologie|étimologie
hypothèse|hypotèse|hipothèse
symétrie|symmétrie|simétrie
cauchemar|cauchemard|cochemar
abricot|habricot|abriquot
carotte|carrotte|carote
ambulance|embulance|ambullance
trafic|traffic|traphic
gaufre|gauffre|goffre
hameçon|amesson|hamesson
exagérer|éxagérer|exagerrer
mille euros|milles euros|mil euro
des chevaux|des cheveaux|des chevals
des bijoux|des bijous|des bijouxs
il a mangé|il a manger|il à mangé
ils croient|ils croivent|ils croyent
je voudrais|je voudrait|je voudré
c’est-à-dire|c’est a dire|sait-à-dire
tranquille|tranquile|tranquil
embarrassé|embarassé|embarracé
occurrence|occurence|ocurrence
`);
/* Proverbes et expressions : début | fin */
const PROVERBES=cases(`
Qui vole un œuf…|vole un bœuf
Pierre qui roule…|n’amasse pas mousse
Quand le chat n’est pas là…|les souris dansent
Tel est pris…|qui croyait prendre
Après la pluie…|le beau temps
Mieux vaut tard…|que jamais
L’habit…|ne fait pas le moine
Loin des yeux…|loin du cœur
Qui sème le vent…|récolte la tempête
Petit à petit…|l’oiseau fait son nid
Il ne faut pas vendre la peau de l’ours…|avant de l’avoir tué
Une hirondelle…|ne fait pas le printemps
Tout ce qui brille…|n’est pas or
Les murs…|ont des oreilles
La nuit…|porte conseil
Chat échaudé…|craint l’eau froide
Qui ne tente rien…|n’a rien
Rira bien…|qui rira le dernier
Les bons comptes…|font les bons amis
L’argent…|ne fait pas le bonheur
Il n’y a pas de fumée…|sans feu
Un tiens vaut mieux…|que deux tu l’auras
La parole est d’argent…|mais le silence est d’or
Tout vient à point…|à qui sait attendre
À cheval donné…|on ne regarde pas les dents
Les cordonniers…|sont les plus mal chaussés
Qui dort…|dîne
Œil pour œil…|dent pour dent
Jamais deux…|sans trois
C’est en forgeant…|qu’on devient forgeron
Aide-toi…|le ciel t’aidera
L’union…|fait la force
Avoir un chat…|dans la gorge
Poser…|un lapin
Avoir les yeux plus gros…|que le ventre
Mettre la charrue…|avant les bœufs
Chercher une aiguille…|dans une botte de foin
Donner sa langue…|au chat
Tomber dans…|les pommes
`);
