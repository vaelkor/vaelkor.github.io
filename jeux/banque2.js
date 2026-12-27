'use strict';
// Deuxième paquet de questions, ajouté à la fin des listes de banque.js. Une ligne = une question.
const lignes=t=>t.trim().split('\n').map(x=>x.trim()).filter(Boolean), cases=t=>lignes(t).map(l=>l.split('|').map(x=>x.trim()));
QUIDE.push(...lignes(`
tomberait amoureux en deux jours
a le crush le plus improbable
fait des captures d’écran de tout
répond « je dors » alors que c’est faux
pourrait se disputer avec un GPS
oublierait son propre mariage
ferait un scandale au restaurant pour une frite froide
se vexe pour un emoji
relit dix fois un message avant de l’envoyer
invente une excuse en moins de deux secondes
a le rire le plus gênant
rit à ses propres blagues avant la fin
se croit discret alors que tout le monde a compris
tomberait dans les escaliers devant son crush
écrirait à son ex à 3 h du matin
garde des vieux messages pour s’en servir plus tard
accepte de sortir puis espère que ce soit annulé
danse le mieux… dans sa tête
finirait en pyjama à un rendez-vous important
mettrait le feu en faisant des pâtes
se ferait avoir par la pire arnaque
dirait oui à n’importe quel défi
trahirait l’autre pour une pizza
serait le pire colocataire
laisse traîner ses chaussettes partout
demande « on mange quoi ? » cinq minutes après le repas
met trois heures à se préparer
a déjà fait semblant de rire à une blague de l’autre
se perdrait dans son propre quartier
parle à son animal comme à un bébé
ferait le pire espion
serait le premier à craquer dans une téléréalité
pleurerait en perdant à un jeu de société
donne des conseils qu’il ne suit jamais
a le plus de brouillons jamais envoyés
googlise ses symptômes et croit qu’il va mourir
dirait « c’est pas moi » avec du chocolat plein la bouche
prend le plus de selfies ratés
drague le plus mal
croit encore que personne ne l’a vu tomber
deviendrait insupportable s’il était célèbre
se dispute dans les commentaires
garde rancune depuis la maternelle
ferait semblant de connaître un groupe qui n’existe pas
`));
JAMAIS.push(...lignes(`
eu un crush sur quelqu’un que je n’avouerai jamais
écrit un long message puis tout effacé
demandé à un ami d’espionner un profil pour moi
fait exprès de passer au même endroit que mon crush
souri à quelqu’un qui regardait la personne derrière moi
répondu en deux secondes puis regretté d’avoir répondu si vite
attendu exprès dix minutes avant de répondre
supprimé une photo parce qu’elle n’avait pas assez de likes
fait semblant d’aimer un truc pour plaire à quelqu’un
raconté un secret qu’on m’avait demandé de garder
dit « je suis en route » depuis mon lit
fini un paquet de gâteaux et remis la boîte vide dans le placard
utilisé la brosse à dents de quelqu’un d’autre
fait semblant de lire le règlement
googlé mon propre nom
pratiqué une dispute imaginaire devant le miroir
embrassé mon oreiller ou mon miroir pour m’entraîner
été jaloux d’un ami qui avait un nouvel ami
envoyé un vocal que j’ai réécouté dix fois
fait tomber mon téléphone sur mon visage
poussé une porte où c’était écrit « tirez »
parlé à quelqu’un avec un truc coincé entre les dents
senti un vêtement par terre pour savoir s’il était propre
dit « toi aussi » au serveur qui me souhaitait bon appétit
fait semblant de ne pas voir quelqu’un dans la rue
passé une journée entière en pyjama
regardé une vidéo de moi en me trouvant canon
menti sur le nombre d’heures passées sur mon téléphone
ignoré un appel en regardant le téléphone sonner
mangé en cachette le dessert de quelqu’un
été surpris en train de danser tout seul
pleuré dans les toilettes de l’école
envoyé une capture d’écran à la personne qui était dessus
dit du bien d’une coupe de cheveux affreuse
fait croire que j’avais lu un livre
porté des vêtements sales parce que je n’avais plus rien
juré de me coucher tôt puis vu le soleil se lever
offert un cadeau qu’on m’avait offert
eu peur de mon propre reflet
trébuché puis fait semblant de courir
inventé un amoureux ou une amoureuse
gardé un objet qui appartenait à mon crush
regretté un pseudo deux jours après
fait semblant d’être occupé pour ne pas aider
`));
BALANCE.push(...lignes(`
Quel est ton crush le plus honteux, même un personnage de dessin animé ?
Quel est le plus gros râteau de ta vie ?
Qu’est-ce que tu fais pour attirer l’attention de quelqu’un qui te plaît ?
Quel prénom te fait encore quelque chose ?
Quelle est la phrase la plus nulle que tu as dite à quelqu’un qui te plaisait ?
Quel message as-tu écrit sans jamais oser l’envoyer ?
Sur une échelle de 1 à 10, à quel point tu es jaloux ?
Quelle est la première chose que tu regardes chez quelqu’un ?
Qu’est-ce qui te fait fuir direct chez une personne ?
À qui as-tu fait croire que tu allais bien ?
Quelle est la dernière chose que tu as faite en cachette ?
De quoi as-tu honte chez toi quand quelqu’un vient ?
Quelle vérité ferais-tu tout pour que tes parents n’apprennent pas ?
Quel est le pire truc que tu as dit dans le dos de quelqu’un ?
Avec qui ici tu ne partirais jamais une semaine en vacances ?
Qu’est-ce que les autres croient de toi et qui est complètement faux ?
Quelle est la chose la plus chère que tu as cassée ?
Quel est ton plus gros moment de solitude ?
Quelle habitude dégoûtante tu ne veux pas arrêter ?
Quel ami as-tu laissé tomber et pourquoi ?
Quelle est la pire bêtise qu’un autre a prise à ta place ?
Quel est le compliment que tu attends et que personne ne te fait ?
Pour quoi serais-tu prêt à trahir ton meilleur ami ?
Qu’est-ce que tu as déjà volé, même un tout petit truc ?
Quel était ton look le plus ridicule ?
Quelle est la dernière chose qui t’a rendu fou de jalousie ?
Qu’as-tu déjà fait par vengeance ?
Quel est ton plus gros mensonge en ligne ?
Quelle question espères-tu qu’on ne te pose pas ce soir ?
Qu’est-ce que tu changerais chez toi si personne ne le remarquait ?
Quelle est la chose la plus gênante que ta famille raconte sur toi ?
Qui voudrais-tu débloquer, au fond ?
Quel est le moment où tu as fait semblant de ne pas pleurer ?
Quelle blague est allée beaucoup trop loin ?
Quel secret as-tu gardé le plus longtemps ?
Qu’est-ce que tu penses vraiment des goûts musicaux de l’autre ?
Quel est le truc que tu fais seulement quand tu es seul ?
À quoi penses-tu pour t’endormir ?
Quelle est ta plus grande fierté que tu n’oses pas dire ?
Quel moment de ta vie voudrais-tu effacer de la mémoire de tout le monde ?
`));
GAGES.push(...lignes(`
Fais une demande en mariage à l’objet le plus proche
Envoie un vocal où tu ris comme un méchant de film
Écris dans le chat la pire phrase de drague du monde
Parle de toi à la troisième personne pendant 3 minutes
Fais un défilé de mode dans ta chambre et décris-le
Lis ton dernier message avec une voix de bande-annonce
Chante « Joyeux anniversaire » comme si c’était très triste
Écris tes 3 pires défauts dans le chat
Tiens 30 secondes sans cligner des yeux, ou presque
Fais croire pendant 1 minute que tu es un chat
Explique comment faire une tartine comme si c’était une mission secrète
Écris un message d’excuses à ton lit
Raconte ta plus grosse honte en 10 mots
Fais 20 sauts sur place en comptant à l’envers
Imite un parent qui cherche ses lunettes
Laisse l’autre choisir ton pseudo pour la prochaine partie
Mets une chaussette sur chaque main jusqu’à la prochaine question
Fais une danse de victoire alors que tu viens de perdre
Écris le slogan de campagne de ton ennemi juré
Parle sans utiliser la lettre « e » pendant 1 minute
Vends ton pire défaut comme si c’était un super pouvoir
Raconte un conte de fées en 20 secondes
Fais un compliment très sérieux à ton pied gauche
Écris une critique gastronomique de l’eau du robinet
Réponds « absolument » à tout pendant 2 minutes
Invente un hymne national pour ta chambre et chante-le
Fais semblant de pleurer de joie devant une fourchette
Trouve 3 rimes avec le pseudo de l’autre
Marche comme un pingouin jusqu’à la porte et reviens
Présente la météo de ton humeur du jour
`));
VERITES.push(...lignes(`
Quel est ton plus gros râteau ?
As-tu déjà eu un crush sur un personnage de dessin animé, et lequel ?
Quel est le mensonge que tu répètes le plus souvent ?
Quelle est la chose la plus folle que tu as faite pour plaire à quelqu’un ?
Qui est la personne à qui tu n’oserais jamais mentir ?
Qu’est-ce qui te fait rougir à tous les coups ?
Quel est ton plus gros regret de l’année ?
Quelle est la chose la plus enfantine que tu fais encore ?
Qu’est-ce que tu fais en premier quand tu es tout seul à la maison ?
Quel défaut tu essaies de cacher ?
Quelle célébrité tu voudrais avoir comme meilleur ami ?
Quel est le moment où tu t’es senti le plus ridicule ?
Quelle est la dernière chose que tu as essayé de cacher sur ton téléphone ?
Qu’est-ce que tu aimerais entendre plus souvent ?
Quel est le truc le plus gentil que quelqu’un a fait pour toi ?
As-tu déjà fait semblant d’aimer quelqu’un, juste pour être poli ?
Quel souvenir te fait encore grimacer sous la douche ?
Qui, dans ta classe, tu n’as jamais compris ?
Quelle est la chose que tu ferais si personne ne te jugeait ?
Quelle est ta plus grande peur pour plus tard ?
Quel objet tu sauverais en premier si ta chambre brûlait ?
Quel conseil tu donnerais au toi d’il y a trois ans ?
Quel est le plus gros risque que tu as pris ?
Qu’est-ce que tu n’as jamais osé demander à l’autre joueur ?
Pour quoi tu te trouves vraiment doué ?
Quelle est la pire note que tu as cachée ?
Quel est ton plaisir le plus coupable ?
Quand as-tu été le plus jaloux ?
Quelle rumeur sur toi t’a fait le plus rire ?
Si tu pouvais lire les messages d’une personne, ce serait qui ?
`));
ACTIONS.push(...lignes(`
Fais une déclaration d’amour à ton frigo
Chante une phrase au choix de l’autre comme à l’opéra
Imite ton animal préféré en train de se réveiller
Raconte un film connu en 3 phrases, l’autre devine
Fais une grimace et tiens-la 15 secondes
Dis l’alphabet à l’envers, le plus loin possible
Improvise un rap de 4 lignes sur ton petit déjeuner
Marche comme un mannequin jusqu’au bout de la pièce
Parle comme un vieux pirate jusqu’à ton prochain tour
Fais rire l’autre en moins de 30 secondes
Explique ce qu’est internet à quelqu’un du Moyen Âge
Fais le bruit d’une moto qui ne démarre pas
Invente une excuse incroyable pour un devoir pas fait
Écris une phrase avec ton nez sur le clavier
Fais semblant d’être coincé dans un ascenseur
Commente ce que fait l’autre comme un match de foot
Dessine un chat les yeux fermés
Dis un virelangue trois fois sans te tromper
Pose une question bizarre à voix haute à un objet
Joue une scène où tu perds ta dernière frite
Invente un salut secret et décris-le
Fais 10 squats en racontant ta journée
Fais deviner une émotion avec seulement tes sourcils
Trouve un objet rouge, un bleu et un vert en 30 secondes
Écris une petite annonce pour vendre l’autre joueur
Parle avec la bouche fermée, l’autre doit traduire
Fais le ralenti d’un but en finale de Coupe du monde
Raconte ton rêve le plus étrange avec une voix de fantôme
Invente un pas de danse et donne-lui un nom
Fais un discours de président de ta chambre
`));
GRILL.push(...lignes(`
Ton crush : dans ta classe, oui ou non ?
Ton pire râteau ?
Tu réponds vite ou tu fais attendre ?
Premier message ou tu attends ?
Le dernier compliment reçu ?
Ton type de jaloux ?
Ce que tu regardes en premier chez quelqu’un ?
Romantique ou pas du tout ?
La pire phrase de drague que tu connais ?
Ton plus gros caprice ?
Qui ici ment le mieux ?
Dernière chose que tu as cachée ?
Le truc que tu ne prêtes jamais ?
Ton pire vocal ?
Un truc que tu regrettes cette semaine ?
Tu pardonnes vite ?
La dernière personne qui t’a énervé ?
Combien de réveils le matin ?
Ce que tu manges en cachette ?
Ton rire : discret ou sorcière ?
Le pire surnom que tu as donné ?
Tu lis les conditions d’utilisation ?
Ton excuse préférée ?
Le nom de ton futur chien ?
Un mot que tu écris toujours mal ?
Dernière danse tout seul ?
L’objet le plus inutile de ta chambre ?
Tu préfères avoir raison ou être aimé ?
Ton pire voyage ?
Le cadeau que tu rêves d’avoir ?
Ta chanson de la honte ?
Un truc que tu fais mieux que l’autre ?
Ton film doudou ?
Combien d’heures de sommeil cette nuit ?
Le dernier truc que tu as perdu ?
Tu crois aux fantômes ?
Le bruit que tu détestes ?
Ton goût de glace ?
Bisou sur la joue ou check ?
Si tu étais un légume ?
Ta plus grosse dépense inutile ?
La pire mode que tu as suivie ?
Le dernier message que tu as supprimé ?
Tu chantes sous la douche ?
Ton pouvoir de super-méchant ?
Qui appellerais-tu à 4 h du matin ?
Ton dernier « vu » sans réponse ?
Un truc que tu n’avoueras qu’ici ?
La chose la plus vieille dans ton frigo ?
Note-toi sur 10 !
`));
CONNAIS.push(...cases(`
Pour montrer à quelqu’un qu’il lui plaît ?|Je le dis en face|Je l’embête|Je like tout|Je disparais
Devant son crush ?|Je suis super à l’aise|Je bégaie|Je fais le clown|Je regarde mes pieds
Le rendez-vous parfait ?|Cinéma|Fast-food|Balade|Jeux vidéo
Jaloux ?|Jamais|Un petit peu|Beaucoup|Je mène l’enquête
Ce qui le fait craquer ?|L’humour|Le sourire|La gentillesse|La nourriture
Après un râteau ?|J’en rigole|Je mange de la glace|Je change de ville|Je retente
Son plus gros mensonge ?|« J’arrive »|« Je vais bien »|« J’ai pas vu ton message »|« C’est pas moi »
Dans un groupe de messages ?|Je parle tout le temps|Je lis sans répondre|J’envoie des mèmes|Je l’ai mis en silencieux
Si on lit son historique ?|Je n’ai rien à cacher|Je rougis|Je cours|J’efface tout avant
Pour gagner à un jeu ?|Je joue propre|Je triche un peu|Je déconcentre l’autre|Je pleure
Quand il ou elle perd ?|Bravo l’autre|C’est le jeu qui bug|Revanche direct|Je boude
Son pire moment de la journée ?|Le réveil|Après manger|La fin d’après-midi|Le coucher
Dans son sac, on trouve ?|Tout bien rangé|Des miettes|Un chargeur|Un mystère
Sa réaction à une surprise ?|Je pleure|Je crie|Je me méfie|Je fais semblant d’être surpris
Son argent part où ?|La nourriture|Les vêtements|Les jeux|Aucune idée
S’il fallait changer de prénom ?|Un truc classique|Un truc très rare|Un nom de héros|Jamais de la vie
Quel élève ?|Premier de la classe|Au fond à rigoler|Dans la lune|Absent
À table ?|Je finis tout|Je trie|Je pique dans l’autre assiette|Je prends des photos
Son style de vocal ?|3 secondes|5 minutes|Que des rires|Jamais de vocal
Quand quelqu’un ment ?|Je le vois tout de suite|Je ne vois rien|Je joue le jeu|Je le balance
Son odeur préférée ?|L’essence|La pluie|Le pain chaud|Les livres neufs
Le cadeau idéal ?|De l’argent|Un truc fait main|Une sortie|Un truc à manger
Dans la voiture ?|Je dors|Je choisis la musique|Je demande si on arrive|Je suis malade
Une journée sans personne ?|Le paradis|L’ennui total|Je range, promis|Je parle au chat
Son pire vêtement ?|Le jogging troué|Le pull de mamie|Les chaussettes dépareillées|Tout est parfait
Quand on le critique ?|J’écoute|Je réponds direct|Je fais semblant de m’en ficher|J’y pense pendant 3 semaines
S’il gagnait un voyage ?|Japon|États-Unis|Une île|Je le revends
Dans une maison hantée ?|J’entre en premier|Je me cache derrière l’autre|Je parle au fantôme|Je reste dehors
Le petit déjeuner ?|Un festin|Un truc vite fait|Rien du tout|Les restes d’hier
Le week-end, le réveil ?|Avant 8 h|Vers 10 h|À midi|C’est quoi, le matin ?
Son plus grand talent ?|Faire rire|Dormir partout|Manger vite|Se plaindre
Avec un inconnu ?|Je parle direct|J’attends qu’on me parle|Je regarde mon téléphone|Je m’enfuis
Une blague nulle ?|Je l’adore|C’est moi qui l’ai faite|Je soupire|Je ne la comprends pas
S’il devenait célèbre ?|Pour le sport|Pour la musique|Pour une bêtise|Pour un mème
La chambre ?|Impeccable|Ça va|Un champ de bataille|On ne voit plus le sol
Dans dix ans ?|Riche|En voyage|Pareil qu’aujourd’hui|Avec douze chats
`).map(([q,...c])=>[q,c]));
PREF.push(...cases(`
Que ton crush lise tes messages|Que tes parents lisent tes messages
Dire toujours la vérité|Mentir à chaque phrase
Un râteau en privé|Un râteau devant tout le monde
Tomber amoureux une seule fois|Tomber amoureux chaque semaine
Connaître la date de ta mort|Connaître la cause de ta mort
Avoir trois amis en or|Avoir mille amis moyens
Perdre ton téléphone|Perdre ton portefeuille
Rire à un enterrement|Pleurer à un anniversaire
Chanter faux devant 1 000 personnes|Danser mal devant ton crush
Ne plus jamais mentir|Ne plus jamais t’excuser
Des mains à la place des pieds|Des pieds à la place des mains
Sentir le fromage|Sentir le chien mouillé
Lire dans les pensées|Que personne ne puisse lire les tiennes
Avoir dix ans de plus|Avoir cinq ans de moins
Un ami trop honnête|Un ami trop gentil
Vivre sans douche un mois|Vivre sans brosse à dents un mois
Manger épicé tout le temps|Manger froid tout le temps
Être célèbre et seul|Être inconnu et entouré
Refaire toute ta scolarité|Passer un examen chaque semaine
Être toujours trop habillé|Être toujours en pyjama
Perdre tes souvenirs|Ne plus en créer de nouveaux
Un voisin qui chante|Un voisin qui bricole
Combattre un canard géant|Combattre cent mini-chevaux
Dormir dans une tente l’hiver|Dormir dans une voiture l’été
Rougir dès qu’on te parle|Bégayer dès que tu parles
Savoir tout faire moyennement|Être génial dans une seule chose
Que tout le monde t’aime|Que tout le monde te respecte
Boire de l’eau de mer|Manger du sable
Avoir un double paresseux|Avoir un double méchant
Vivre dans ton jeu préféré|Vivre dans ton film préféré
Pleurer du ketchup|Transpirer de la mayonnaise
Partir loin pour toujours|Ne jamais quitter ta ville
Pouvoir effacer un message chez les autres|Savoir qui parle de toi
Un tatouage choisi par ta mère|Une coiffure choisie par ton pire ennemi
Avoir la voix d’un canard|Avoir le rire d’une hyène
Mille euros maintenant|Dix euros par jour pendant un an
`));
SUJETS.push(...lignes(`
Le pire rendez-vous du monde
Ton prof en super-héros
Un légume très en colère
La voiture d’un clown
Un monstre sous le lit qui a peur
Le chapeau le plus ridicule
Un sandwich impossible à manger
Le chien le plus chic de la ville
Un alien à l’école
Une invention qui ne sert à rien
Un fantôme qui fait la vaisselle
Le lit parfait
Un poisson musclé
Le trône des toilettes royales
Une sorcière en trottinette
Un bébé dragon
La pire photo de classe
Un cactus amoureux
Le roi des paresseux
Une maison dans un fruit
Un chevalier trop petit pour son armure
Un magasin pour monstres
L’autre joueur en légume
Un chat qui dirige une entreprise
`));
SUJETS2.push(...lignes(`
Un canard donne un cours de maths
Un lion se fait couper les cheveux
Une grand-mère gagne une course de motos
Un robot tombe amoureux d’un grille-pain
Un mouton compte des humains pour s’endormir
Un éléphant se cache derrière une fleur
Une pizza s’enfuit du restaurant
Un crocodile chez le dentiste
Un zombie rate son bus
Une poule traverse la route en courant
Un extraterrestre commande des frites
Un chien promène son maître
Une sirène passe son permis de conduire
Un panda fait un régime sans bambou
Un fantôme rate son selfie
Un roi se bat avec sa couette
Une chèvre joue de la guitare sur un toit
Un escargot emménage dans un château
`));
PHRASES.push(...lignes(`
Mon téléphone a plus de vie sociale que moi
Un cactus ne fait jamais le premier pas
La chèvre du voisin connaît tous mes secrets
Quatre canards courent après un camion de frites
Je dors dans cinq minutes, encore un épisode
Ma chaussette gauche est partie sans dire au revoir
Le fantôme du grenier déteste le bruit de la machine à laver
Personne ne battra jamais mon record de sieste
Un crocodile en costume attend devant la banque
Ne réveille pas un ours qui fait un régime
Le ketchup est arrivé avant les frites
Ton réveil et moi, nous ne sommes plus amis
`));
MOTS.push(...'aubergine,pêche,moustache,sirène,licorne,trottinette,ninja,cornichon,brocoli,fourchette,poubelle,tornade,momie,squelette,raton laveur,castor,chèvre,mouton,poulpe,méduse,flamant rose,tracteur,sous-marin,hélicoptère,montgolfière,trompette,batterie,micro,télévision,manette,casque,sac à dos,cravate,pyjama,pantoufle,parachute,pop-corn,crêpe,sushi,hot-dog,ananas,fromage,barbecue,toboggan,balançoire,manège,cabane,phare,igloo,pyramide,boussole,trésor,potion,baguette magique,balai,citrouille,chauve-souris,cercueil,père Noël,lutin,renne,traîneau,feu d’artifice,médaille,podium,sifflet,arbitre,skateboard,surf,plongeur,pêcheur,cuisinier,pompier,policier,médecin,astronaute,juge,roi,ange,diable,cerveau,squelette de poisson,larme,bisou,mariage,bébé,dentiste,coiffeur,embouteillage,feu rouge,pont,tunnel,cascade,éclair,tempête,coucher de soleil,planète,comète'.split(','));
QUIZ.push(...cases(`
Quelle est la capitale du Portugal ?|Lisbonne|Porto|Madrid|Faro
Quelle est la capitale de la Turquie ?|Ankara|Istanbul|Izmir|Athènes
Quelle est la capitale du Maroc ?|Rabat|Casablanca|Marrakech|Fès
Quelle est la capitale du Brésil ?|Brasilia|Rio de Janeiro|São Paulo|Salvador
Quelle est la capitale de la Suisse ?|Berne|Genève|Zurich|Lausanne
Quelle est la capitale de l’Islande ?|Reykjavik|Oslo|Helsinki|Dublin
Dans quelle ville se trouve le Colisée ?|Rome|Athènes|Naples|Milan
Quel est le plus grand pays du monde ?|La Russie|Le Canada|La Chine|Les États-Unis
Sur quel continent se trouve l’Égypte ?|L’Afrique|L’Asie|L’Europe|L’Océanie
Quel est le plus grand animal du monde ?|La baleine bleue|L’éléphant|Le requin-baleine|La girafe
Quel animal change de couleur ?|Le caméléon|Le lézard vert|La tortue|La salamandre
Comment s’appelle la femelle du cheval ?|La jument|La biche|L’ânesse|La mule
Comment s’appelle le petit de la vache ?|Le veau|L’agneau|Le poulain|Le chevreau
Combien de bosses a un dromadaire ?|1|2|0|3
Combien d’yeux ont la plupart des araignées ?|8|2|4|6
Quel insecte fabrique le miel ?|L’abeille|La guêpe|Le bourdon noir|La fourmi
Quel animal dort la tête en bas ?|La chauve-souris|Le hibou|L’écureuil|Le lézard
Quelle planète a les anneaux les plus visibles ?|Saturne|Mars|Vénus|Mercure
Quelle planète est la plus proche du Soleil ?|Mercure|Vénus|Mars|La Terre
Combien de planètes dans le système solaire ?|8|7|9|10
Qui a été le premier humain dans l’espace ?|Youri Gagarine|Neil Armstrong|Buzz Aldrin|Thomas Pesquet
Quelle est la formule de l’eau ?|H2O|CO2|O2|NaCl
À quelle température l’eau bout-elle au niveau de la mer ?|100 °C|90 °C|120 °C|80 °C
Quel est le plus grand organe du corps humain ?|La peau|Le foie|Les poumons|L’intestin
Quel gaz est le plus présent dans l’air ?|L’azote|L’oxygène|Le dioxyde de carbone|L’hydrogène
Combien font 7 fois 8 ?|56|54|48|63
Combien de degrés dans un angle droit ?|90|45|180|60
Combien de faces a un cube ?|6|4|8|12
Quel nombre vient après 999 999 ?|Un million|Un milliard|Cent mille|Dix millions
Qui a peint « La Nuit étoilée » ?|Vincent van Gogh|Claude Monet|Pablo Picasso|Paul Cézanne
Qui a écrit « Le Petit Prince » ?|Antoine de Saint-Exupéry|Jules Verne|Victor Hugo|Marcel Pagnol
Qui a écrit « Roméo et Juliette » ?|Shakespeare|Molière|Racine|Dante
Qui a écrit « Le Malade imaginaire » ?|Molière|Racine|Corneille|Voltaire
Qui était surnommé le Roi-Soleil ?|Louis XIV|Louis XVI|Napoléon|Henri IV
En quelle année la Seconde Guerre mondiale s’est-elle terminée ?|1945|1918|1939|1950
Où Napoléon est-il né ?|En Corse|À Paris|En Italie du Sud|À Marseille
Quel peuple a construit la pyramide de Khéops ?|Les Égyptiens|Les Romains|Les Mayas|Les Grecs
Quel dieu grec lance la foudre ?|Zeus|Poséidon|Hadès|Apollon
Quel dieu nordique a un marteau ?|Thor|Loki|Odin|Zeus
Tous les combien d’années a lieu la Coupe du monde de foot ?|4 ans|2 ans|3 ans|5 ans
Combien d’anneaux sur le drapeau olympique ?|5|4|6|7
Combien de joueurs par équipe sur un terrain de basket ?|5|6|7|11
Dans quel sport fait-on un smash et un revers ?|Le tennis|Le rugby|La natation|Le judo
Combien vaut un essai au rugby à XV ?|5 points|3 points|7 points|2 points
Quel instrument a des touches noires et blanches ?|Le piano|La flûte|Le violon|La batterie
Combien de cordes a un violon ?|4|5|6|3
Quel est l’ingrédient principal du guacamole ?|L’avocat|Le concombre|Le petit pois|Le kiwi
De quel pays vient la paella ?|L’Espagne|L’Italie|Le Mexique|Le Portugal
Avec quoi fait-on le chocolat ?|Le cacao|Le café|La caroube|La noisette
De quoi est fait le tofu ?|De soja|De riz|De lait|De blé
Dans Minecraft, quelle créature explose ?|Le creeper|Le zombie|L’enderman|Le squelette
Comment s’appelle la princesse que Mario sauve ?|Peach|Zelda|Daisy|Harmonie
Dans quel jeu incarne-t-on Link ?|The Legend of Zelda|Final Fantasy|Pokémon|Metroid
Quel Pokémon est le numéro 1 du Pokédex ?|Bulbizarre|Pikachu|Salamèche|Mew
De quelle couleur est Pac-Man ?|Jaune|Rouge|Bleu|Vert
Quelle école fréquente Harry Potter ?|Poudlard|Beauxbâtons|Durmstrang|Nevermore
Comment s’appelle le chien d’Obélix ?|Idéfix|Milou|Rantanplan|Bill
Comment s’appelle le chien de Tintin ?|Milou|Idéfix|Snoopy|Pluto
Quel est le vrai prénom de Spider-Man ?|Peter|Bruce|Clark|Tony
Dans quelle ville vit Batman ?|Gotham City|Metropolis|New York|Star City
Quel animal est Simba ?|Un lion|Un tigre|Un guépard|Une panthère
Quelle langue parle-t-on en Autriche ?|L’allemand|Le hongrois|L’autrichien|Le tchèque
Que veut dire « arigato » en japonais ?|Merci|Bonjour|Au revoir|Pardon
Combien de jours compte une année bissextile ?|366|365|364|367
Combien de lettres dans l’alphabet français ?|26|24|25|28
Quel mois a le moins de jours ?|Février|Avril|Juin|Novembre
Quel est l’opposé du nord ?|Le sud|L’est|L’ouest|Le nord-ouest
Quelle mer borde Marseille ?|La Méditerranée|La Manche|L’Atlantique|La mer du Nord
Quel est le plus long fleuve de France ?|La Loire|La Seine|Le Rhône|La Garonne
Quelle ville française est connue pour ses bouchons, des petits restaurants ?|Lyon|Lille|Nantes|Nice
Dans quelle ville est la Grande Plage du festival de Cannes ?|Cannes|Nice|Biarritz|Deauville
Quel métal attire un aimant ?|Le fer|L’or|Le cuivre|L’aluminium
Quelle pierre précieuse est rouge ?|Le rubis|L’émeraude|Le saphir|La topaze bleue
Quel animal a le plus long cou ?|La girafe|L’autruche|Le lama|Le cygne
Quel est le cri du hibou ?|Il hulule|Il roucoule|Il caquète|Il glapit
Que fait le lion ?|Il rugit|Il barrit|Il brame|Il hennit
Que fait l’éléphant ?|Il barrit|Il rugit|Il meugle|Il bêle
`).filter(q=>!q[0].includes('festival de Cannes')));
EMO.push(...cases(`
🐝🎬🍯|bee movie
🧊🐿️🌰|l age de glace|age de glace
🤖🌱🚀|wall e|walle
👨‍🚀🥔🔴|seul sur mars
🦍🏙️✈️|king kong
🦈🌊😱|les dents de la mer|dents de la mer
🧪👨‍🔬💚👊|hulk
🛡️⭐🇺🇸|captain america
🔨⚡🧔|thor
🕶️💊🟢|matrix
👽🚲🌕|et|e t|et l extraterrestre
👩‍🦰🧜‍♀️🌊|la petite sirene|petite sirene
🌹👹👸|la belle et la bete|belle et la bete
👧🐇🎩🃏|alice au pays des merveilles|alice
🤥👃🪵|pinocchio
🧚‍♂️🐊🪝|peter pan
🐻🍯🎈|winnie l ourson|winnie
🐘👂🎪|dumbo
🐵🐻🌴👦|le livre de la jungle|livre de la jungle
💇‍♀️🗼👸|raiponce
😴👸🌹|la belle au bois dormant|belle au bois dormant
🐶🐶⚫⚪🧥|les 101 dalmatiens|101 dalmatiens
🐰👮‍♀️🦊|zootopie
💀🎸🌼🇲🇽|coco
👨‍👩‍👧‍👦🦸💪|les indestructibles|indestructibles
🍫🏭🎩|charlie et la chocolaterie|willy wonka
🏠🎄👦🪤|maman j ai rate l avion|maman jai rate lavion
🦕⬜🔪|jurassic world
🧟🌻🔫|plants vs zombies|plantes contre zombies
🚀🔪👀🟥|among us
🟡👻🍒|pac man|pacman
🪂🏝️🔫💃|fortnite
🧱🧱🎮⬇️|tetris
🚗⚽💥|rocket league
🗡️🧝🏰|zelda|the legend of zelda
🍌🦍🛢️|donkey kong
🏎️🍄🍌🏁|mario kart
🟥🏃🪙🧢|roblox
`).filter(x=>!['🦕⬜🔪','🟥🏃🪙🧢','🧱🧱🎮⬇️'].includes(x[0])));
COMBIEN.push(...cases(`
Combien de touches a un clavier de piano classique ?|88
Combien d’os a un adulte ?|206
En quelle année le premier homme a-t-il marché sur la Lune ?|1969
Quelle est l’altitude de l’Everest, en mètres, environ ?|8849
Quelle est l’altitude du mont Blanc, en mètres, environ ?|4806
Combien de kilomètres fait le tour de la Terre à l’équateur, environ ?|40075
Combien de cartes dans un jeu complet, sans les jokers ?|52
Combien de secondes dans une heure ?|3600
Combien d’heures dans une semaine ?|168
Combien de jours met la Lune à faire le tour de la Terre, environ ?|27
Combien d’États aux États-Unis ?|50
En quelle année a eu lieu la prise de la Bastille ?|1789
En quelle année Christophe Colomb a-t-il atteint l’Amérique ?|1492
En quelle année la tour Eiffel a-t-elle été inaugurée ?|1889
En quelle année la France a-t-elle gagné sa première Coupe du monde de foot ?|1998
Combien de points marque-t-on au maximum avec trois fléchettes ?|180
Combien de pions au total au début d’une partie d’échecs, sans les autres pièces ?|16
Combien de dominos dans un jeu classique ?|28
Combien de centimètres dans un kilomètre ?|100000
Quelle est la vitesse du son dans l’air, en km/h, environ ?|1235
Combien de dents a un requin blanc à la fois, environ ?|300
Combien pèse un éléphant d’Afrique mâle, en kilos, environ ?|6000
Combien de jours dure la grossesse d’une femme, environ ?|280
À quelle vitesse court un guépard au maximum, en km/h, environ ?|110
En quelle année est sorti le premier film « Star Wars » ?|1977
En quelle année YouTube a-t-il été créé ?|2005
En quelle année est sorti le premier « Harry Potter » au cinéma ?|2001
Combien de touches de couleur différentes sur un Rubik’s Cube, en nombre de couleurs ?|6
Combien de petites cases colorées sur un Rubik’s Cube 3×3 ?|54
Combien d’années dure un siècle et demi ?|150
`).filter(x=>!x[0].includes('touches de couleur')).map(([q,n])=>[q,+n]));
MOTS5.push(...'abeille,accent,agneau,alarme,ananas,armure,artiste,atlas,auto,avocat,badge,bague,balcon,balle,banane,bande,barque,batte,bebe,beurre,biche,bille,bison,blague,bocal,boite,bonnet,bouche,bougie,brise,brume,bruit,buche,cable,cadre,canard,castor,cerise,chaise,champ,chaud,chene,chose,citron,cobra,colle,coude,couple,crane,creme,creux,cuivre,dague,delta,diable,disque,doigt,dragon,droit,ecole,effet,encre,envie,epave,epine,essai,etage,etude,farce,fauve,femme,fievre,figue,filet,fleau,flute,foire,force,forge,foule,frere,front,fugue,fumee,furet,gamin,gants,geant,genie,girafe,glace,gorge,grele,griffe,grotte,guepe,guide,habit,heros,homme,hotel,huile,image,jambe,jeton,joker,jouet,jumeau,jungle,juste,koala,lampe,lance,lapin,larme,laser,ligne,linge,liste,livre,loupe,lutin,magie,maire,mamie,manga,masse,melon,metal,metro,micro,moine,monde,moteur,mouche,moule,navet,neige,niche,noeud,nuage,ocean,olive,ombre,oncle,opera,orage,ortie,otage,palme,panda,panne,patte,peche,pelle,perle,phare,photo,piano,piege,pirate,piste,plage,plume,poche,poele,poing,poire,pomme,porte,poule,prune,puits,radar,radio,raton,reine,repas,requin,robot,roche,ruche,ruine,sable,sabre,salle,salon,savon,scene,selle,serpe,signe,singe,soupe,sourd,stade,sucre,table,tango,tapis,tasse,tempo,tente,terre,tigre,tison,titre,torse,trace,train,tresor,tribu,tronc,truite,usine,vache,vague,valse,vampire,velours,ventre,verre,veste,vigne,ville,violon,virus,vitre,voile,volet,wagon,yacht,zebre'.split(',').filter(m=>m.length===5&&!MOTS5.includes(m)));
// Une question déjà présente dans la première liste ne revient pas deux fois
for(const l of [QUIDE,JAMAIS,BALANCE,GAGES,VERITES,ACTIONS,GRILL,CONNAIS,PREF,SUJETS,SUJETS2,PHRASES,MOTS,QUIZ,EMO,COMBIEN,MOTS5]){ const vu=new Set(), g=l.filter(x=>{ const c=String(l===EMO?x[1]:Array.isArray(x)?x[0]:x).toLowerCase(); return !vu.has(c)&&vu.add(c); }); l.splice(0,l.length,...g); }

/* Red flag, La pire drague, Cap ou pas cap (jeux9.js) */
const FLAGS=lignes(`
Répond « ok. » avec un point
Met trois jours à répondre, mais poste des stories
Garde les photos de son ex « pour les souvenirs »
Dit « je suis pas comme les autres »
Connaît par cœur ton heure de dernière connexion
Pique tes frites après avoir dit « j’ai pas faim »
Met l’ananas sur la pizza
Parle à son chat avec une voix de bébé
Rit à ses propres blagues avant de les finir
Demande ton code de téléphone
Dit bonjour à tous les chiens dans la rue
Ne s’excuse jamais, mais offre à manger
Arrive toujours en retard, toujours avec une bonne excuse
A 14 000 mails non lus
Écoute la même chanson 40 fois de suite
Ne rit jamais aux blagues des autres
Se souvient de tout ce que tu as dit il y a deux ans
Raconte les secrets des autres dès le premier jour
Applaudit quand l’avion atterrit
Met les céréales après le lait
Envoie des vocaux de sept minutes
T’appelle sans prévenir au lieu d’écrire
Pleure devant les pubs
Dort avec un doudou à tout âge
Change de personnalité quand ses potes arrivent
Se lave les mains avant chaque repas, sans exception
Dit « t’es fâché ? » toutes les dix minutes
Fait semblant de connaître tous les groupes
Te présente à toute sa famille au bout d’une semaine
Laisse son téléphone face contre table
Note tout dans un petit carnet
N’aime aucun animal
Sent ses vêtements pour savoir s’ils sont propres
Triche au Monopoly et le revendique
Te corrige ton orthographe en pleine dispute
Garde les chaussettes au lit
Fait des listes pour tout
T’interdit de parler à certaines personnes
Prend 60 photos avant de te laisser manger
Tient toujours la porte aux gens
Dit « on verra » à tout
Chante très fort et très faux, avec le sourire
A un compte secret
Se dispute avec les arbitres devant la télé
Boude, mais refuse de dire pourquoi
T’envoie des mèmes à 4 h du matin
Parle mal aux serveurs
Demande de tes nouvelles tous les jours
Ne finit jamais ses séries
Mange le Kit Kat en croquant dans les quatre barres
`);
const DRAGUES=lignes(`
Dans la file du fast-food
À la bibliothèque, en chuchotant
Pendant une alerte incendie
Au Moyen Âge, devant un château
Tu es un pirate
Tu es un robot tombé amoureux
Tu es un vampire très poli
Au rayon légumes du supermarché
Pendant un cours de maths
Tu es un vendeur de canapés
Sur la Lune, en combinaison
Avec le mot « aubergine » dedans
Avec le mot « grille-pain » dedans
Tu es coincé dans un ascenseur
Tu es un prof d’histoire
En trois mots seulement
Comme si tu commentais un match de foot
Tu es un fantôme et l’autre ne te voit pas
Dans la salle d’attente du dentiste
Tu es un chevalier qui a perdu son cheval
Comme une petite annonce
Avec une rime obligatoire
Tu es un pigeon parisien
Pendant l’apocalypse zombie
Tu es un agent secret très mauvais
Chez le vétérinaire, avec ton hamster
Comme une météo
Tu es un chef cuisinier trop fier
`);
const CAPS=lignes(`
de ne pas parler pendant les 2 prochains tours
d’envoyer un vocal où tu chantes un refrain en entier
de raconter ta plus grosse honte, là, maintenant
de dire en un mot ce que tu penses vraiment de l’autre
de faire 15 pompes sans pause
de garder une chaussette sur l’oreille jusqu’à la fin du jeu
de montrer ta pire photo de toi
de dire le prénom de ton premier crush
de parler comme un bébé pendant 2 minutes
de laisser l’autre choisir ton pseudo pour ce soir
de réciter une poésie apprise à l’école
de lire ton dernier message envoyé à voix haute
de faire la planche pendant 45 secondes
d’avouer un mensonge que tu as dit à l’autre
de faire deviner un film rien qu’en mimant
de danser sans musique pendant 30 secondes
de rester immobile comme une statue pendant 1 minute
d’imiter l’autre jusqu’à ce qu’il rigole
de dire 5 choses que tu aimes chez toi, sans hésiter
de crier « je suis une licorne » par la fenêtre, si personne ne dort
d’écrire un poème d’amour à une aubergine en 1 minute
de montrer le dernier mème enregistré sur ton téléphone
de passer 1 minute sans regarder l’écran
de raconter une blague et de ne pas rire
de donner ton temps d’écran d’aujourd’hui
de mettre tes vêtements à l’envers jusqu’à la fin
de chanter ta chanson la plus honteuse
d’appeler ton oreiller par un petit nom devant tout le monde
de parler avec un accent inventé jusqu’à ton prochain tour
de dire l’alphabet à l’envers jusqu’à M
de jouer le prochain jeu avec l’autre main
de dire ta note la plus basse de l’année
`);
