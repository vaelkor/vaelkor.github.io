'use strict';
/* Troisième paquet : les phrases de jeux10.js, puis de quoi rallonger les jeux piquants. Une par ligne, ajouter à la fin. */
/* Phrases à trous : ___ = la carte posée */
const TROUS=lignes(`
Mon crush m’a quitté à cause de ___.
Le secret d’un couple qui dure : ___.
Au premier rendez-vous, ne parle jamais de ___.
Pour me séduire, il suffit de ___.
Dans mon téléphone, on trouverait surtout ___.
Mon ex est parti avec ___.
La nuit, je rêve de ___.
Ma mère a ouvert la porte et a vu ___.
Mon plus gros red flag, c’est ___.
J’ai rougi quand on m’a parlé de ___.
« Je te quitte. — Pourquoi ? — ___. »
Ma bio pour draguer : « Passionné par ___ ».
Le prof m’a confisqué ___.
Pour la Saint-Valentin, je veux ___.
Ce qui me fait craquer chez quelqu’un : ___.
On s’est embrouillés à cause de ___.
Mon talent caché : ___.
J’ai menti à tout le monde à propos de ___.
Sous mon lit, il y a ___.
Le jour de mon mariage, il y aura ___.
Mon historique de recherche : ___.
Le nouveau parfum à la mode sent ___.
J’ai envoyé par erreur à ma grand-mère ___.
Ce qui tue l’ambiance en soirée : ___.
Mon crush ne sait pas encore pour ___.
Le film romantique de l’année : « L’amour et ___ ».
À 3 h du matin, je pense à ___.
Je suis jaloux de ___.
Dans dix ans, je vivrai avec ___.
Mon message vocal de 7 minutes parlait de ___.
La police m’a arrêté pour ___.
Mon animal totem, c’est ___.
Le pire cadeau d’anniversaire : ___.
Je pardonne tout, sauf ___.
Mon plan pour devenir riche : ___.
J’ai perdu un pari, maintenant je dois supporter ___.
À la cantine aujourd’hui : ___.
Ma technique pour oublier quelqu’un : ___.
Le nouveau superhéros a un pouvoir : ___.
En vacances, j’ai ramené ___.
Je me suis fait ghoster juste après ___.
La science vient de prouver que l’amour, c’est ___.
Mon colocataire idéal : quelqu’un avec ___.
Le mot de passe de mon cœur : ___.
On m’a pris en photo avec ___.
Sur une île déserte, j’emporte ___.
Mon thérapeute démissionne à cause de ___.
Le slogan de ma vie : « Toujours plus de ___ ».
J’ai pleuré pendant une heure à cause de ___.
Ce que mes potes disent de moi dans mon dos : « Attention à ___ ».
Ma première dispute de couple : ___.
La nouvelle épreuve des Jeux olympiques : ___.
Pour s’excuser, il m’a offert ___.
Le fond d’écran de mon crush : ___.
Les extraterrestres repartiront à cause de ___.
Le bouton rouge déclenche ___.
Chez moi, il est interdit de prononcer : ___.
Mon prochain tatouage représentera ___.
Le groupe WhatsApp de la famille explose à cause de ___.
Avant de dormir, je fais un bisou à ___.
`);
const CARTES=lignes(`
un câlin beaucoup trop long
une aubergine géante
une pêche qui parle
l’haleine de raclette
un « vu » à 3 h du matin
mes chaussettes de la semaine dernière
un bisou raté sur le nez
ma playlist de rupture
une moustache dessinée au feutre
un crush sur la mauvaise personne
la photo de classe de CM2
un slow avec un aspirateur
le parfum de mon ex
un déguisement de homard
les pieds froids
un message envoyé au mauvais groupe
une chèvre très jalouse
trois kilos de chantilly
un poème écrit par un robot
le regard de travers de mamie
une danse gênante
du fromage dans les poches
un pyjama licorne
un silence de quatorze secondes
un clin d’œil à une statue
ma tête au réveil
des paillettes partout
un râteau en public
un sanglier amoureux
la voix que je prends au téléphone
un selfie sous le menton
une demande en mariage au fast-food
le chien du voisin
un pet au mauvais moment
des abdos dessinés au marqueur
une sieste de neuf heures
un canard en plastique
le like d’une photo de 2019
une crise de fou rire à un enterrement
ma collection de cailloux
un bol de nouilles froides
une perruque blonde
un flamant rose gonflable
le numéro de ton frère
une lettre d’amour pleine de fautes
des crocs vertes avec des chaussettes
un karaoké à 4 h du matin
un pigeon qui me juge
une odeur de brûlé
un cornichon solitaire
mon double maléfique
la peur des tomates
un massage donné par un kangourou
mes 247 alarmes du matin
un ex qui revient en trottinette
la danse des canards
un baiser de cinéma, mais avec un appareil dentaire
des regards beaucoup trop insistants
un cactus nommé Kevin
le vocal que je n’assume pas
du dentifrice sur le t-shirt
une capture d’écran compromettante
un lama en costume
un surnom ridicule
des frites partagées
une chanson d’amour au kazoo
un mollet musclé
une demande d’ami de ton père
un slip porte-bonheur
la dernière part de pizza
un horoscope mensonger
un ballon de baudruche qui se dégonfle
une goutte de sueur
des mains moites
un énorme coup de soleil
une photo de mes pieds
un crocodile câlin
la gêne absolue
un mariage à Las Vegas
le doudou que j’ai encore
un tutoriel de drague
un yaourt périmé
un accent du Sud exagéré
une tisane pour deux
un concours de regards
du déo pour trois jours
un hamster cascadeur
une porte ouverte sans frapper
mes recherches privées
le rire de ma tante
un pull offert par mon ex
le prof de sport en collant
une énorme perle de bave
un rendez-vous dans une laverie
un drone espion
des sourcils ratés
un hérisson à caresser
le silence après « je t’aime »
une fausse excuse
un tonton qui danse
un cœur dessiné dans la purée
une raie coincée sous un ongle
un maillot de bain trop petit
la batterie à 1 %
un collier de saucisses
une sirène syndiquée
un bain de compote
un karma très rapide
des bisous de dinosaure
un énorme mensonge
un tricot en poils de chat
l’amour, mais en promo
un fantôme romantique
des ronflements de tracteur
un journal intime ouvert
une boule à neige géante
mon imagination débordante
un frisson dans le dos
ta sœur
moi, mais en mieux coiffé
une glace qui fond
un vieux chewing-gum
un stalker en patins à roulettes
un menu enfant
un hoquet sans fin
une course en talons
la honte de ma vie
un rat nommé Roméo
un parapluie pour deux
des mots doux en allemand
une omelette surprise
un micro resté allumé
un strabisme charmeur
le wifi du voisin
un abonnement à la tristesse
une cape et rien à cacher
le bouton « bloquer »
un coup de foudre en caisse automatique
un pique-nique dans une flaque
`);
/* Le message qui tue : tu reçois ça, réponds */
const TEXTOS=lignes(`
Ton crush t’écrit : « Faut qu’on parle. »
Ton ex t’écrit à 2 h du matin : « Tu dors ? »
Ton crush t’écrit : « On m’a dit que je te plaisais… »
Un inconnu t’écrit : « C’est toi la personne en jaune dans le bus ? »
Ton crush t’écrit : « Pourquoi tu as liké ma photo de 2019 ? »
Ta mère t’écrit : « C’est qui, ce “bébé” dans ton téléphone ? »
Ton crush t’écrit : « T’es libre samedi ? »
Ton ex t’écrit : « Tu me manques. Enfin, surtout ton chien. »
Ton crush t’écrit : « J’ai rêvé de toi cette nuit. »
Ton meilleur ami t’écrit : « J’ai tout dit à ton crush. »
Ton crush t’écrit : « Tu es comme un frère ou une sœur pour moi. »
Ton prof t’écrit : « Je crois que ce message ne m’était pas destiné. »
Ton crush t’écrit : « Je suis en bas de chez toi. »
Ton ex t’écrit : « Je peux récupérer mon pull ? »
Ton crush t’écrit : « Décris-toi en trois mots. »
Un numéro masqué t’écrit : « Je sais ce que tu as fait hier. »
Ton crush t’écrit : « Haha. »
Ton crush t’écrit : « Tu embrasses comment ? »
Ta grand-mère t’écrit : « Alors, les amours ? »
Ton crush t’écrit : « Je t’ai vu tomber devant le lycée. »
Ton crush t’écrit : « Tu préfères moi ou la pizza ? »
Ton ex t’écrit : « Joyeux anniversaire ! » Ce n’est pas ton anniversaire.
Ton crush t’écrit : « Désolé, mauvais numéro. »
Ton crush t’écrit : « Devine qui est célibataire ? »
Ton père t’écrit : « J’ai croisé ton crush, on a bien discuté. »
Ton crush t’écrit : « Tu fais quoi dans la vie, à part me plaire ? »
Ton crush t’écrit : « Envoie un vocal, je veux entendre ta voix. »
Ton crush t’écrit : « C’était toi, l’odeur dans l’ascenseur ? »
Ton rival t’écrit : « Laisse tomber, c’est moi qui lui plais. »
Ton crush t’écrit : « On fait un jeu : dis-moi un secret. »
Ton crush t’écrit : « Pourquoi tu me fixais ? »
Ton ex t’écrit : « J’ai changé. »
Ton crush t’écrit : « Tu veux rencontrer mes parents ? » Vous vous parlez depuis hier.
Ton crush t’écrit : « On reste amis ? »
Ton crush t’écrit : « Fais-moi rire ou je te bloque. »
Le chat de ton crush t’écrit : « Miaou. »
`);
/* Le thermomètre : à quel point, de 0 à 10 */
const THERMO=lignes(`
es-tu jaloux ou jalouse ?
embrasses-tu bien, selon toi ?
es-tu romantique ?
stalkes-tu les profils des gens ?
es-tu dragueur ou dragueuse ?
as-tu confiance en toi ?
tombes-tu vite amoureux ou amoureuse ?
es-tu rancunier ou rancunière ?
penses-tu à quelqu’un en ce moment ?
es-tu doué(e) pour mentir ?
aimes-tu les câlins ?
as-tu peur du râteau ?
es-tu collant(e) en couple ?
danses-tu bien ?
es-tu capable de faire le premier pas ?
rougis-tu facilement ?
regardes-tu si on a vu ta story ?
te trouves-tu drôle ?
pleures-tu devant les films ?
es-tu bizarre quand tu es amoureux ou amoureuse ?
aimes-tu qu’on te taquine ?
sais-tu garder un secret ?
es-tu un red flag ?
aimes-tu les potins ?
as-tu envie d’un rendez-vous ce week-end ?
es-tu fidèle à tes snacks préférés ?
fais-tu semblant d’être occupé(e) ?
te regardes-tu dans les vitrines ?
crois-tu au coup de foudre ?
es-tu insupportable quand tu as faim ?
serais-tu prêt(e) à chanter une chanson d’amour en public ?
relis-tu tes messages après les avoir envoyés ?
es-tu mauvais perdant ou mauvaise perdante ?
trouves-tu les gens d’ici mignons ?
sens-tu bon, là, maintenant ?
as-tu déjà imaginé ton mariage ?
aimes-tu les surnoms mignons ?
supporterais-tu ton propre caractère en couple ?
as-tu des secrets dans ton téléphone ?
es-tu timide avec les gens qui te plaisent ?
aimes-tu qu’on te regarde ?
pardonnes-tu facilement ?
ferais-tu une folie par amour ?
te fais-tu des films dans ta tête ?
es-tu difficile à draguer ?
`);
/* Compatibles ? : question | 4 choix */
const COMPAT=cases(`
Le premier rendez-vous ?|Cinéma|Fête foraine|Balade de nuit|Jeux vidéo
Le bisou parfait ?|Sous la pluie|Au cinéma|Devant un coucher de soleil|Par surprise
Le pire défaut chez l’autre ?|Radin|Jaloux|Toujours en retard|Collé au téléphone
Le petit surnom ?|Bébé|Mon cœur|Un nom d’animal|Surtout pas de surnom
On se parle combien ?|Toute la journée|Le soir|Quand on y pense|Surtout en vrai
En cas de dispute ?|On règle ça tout de suite|On boude|On envoie un mème|On crie puis on rit
Le cadeau idéal ?|Un truc fait main|Un bijou|À manger|Une surprise folle
Le film du soir ?|Horreur sous un plaid|Comédie|Romantique|Action
Ce qu’on regarde en premier ?|Les yeux|Le sourire|Le style|Les cheveux
On mange quoi ?|Pizza|Sushi|Burger|Un truc cuisiné ensemble
Les vacances à deux ?|Plage|Montagne|Grande ville|Rester au lit
Qui fait le premier pas ?|Moi|L’autre|Les deux en même temps|Un pote s’en charge
Quand on est amoureux…|On le crie partout|On garde le secret|On nie|On écrit des poèmes
La danse ?|Un slow collé|N’importe comment|Une choré préparée|Je tiens les manteaux
Le dimanche ?|Grasse matinée|Sport|Série|Aventure
Mot de passe du téléphone ?|On se le donne|Jamais de la vie|Seulement si on demande|Pas besoin
Un ex écrit…|On bloque|On répond poliment|On montre à l’autre|On enquête
L’animal du couple ?|Chat|Chien|Reptile|Une chèvre
On se tient la main ?|Tout le temps|Seulement seuls|En hiver|C’est gênant
Le vêtement qu’on vole à l’autre ?|Le sweat|Les chaussettes|La casquette|Rien, c’est sacré
La photo de couple ?|Mignonne|Ridicule|Jamais postée|Une toutes les heures
Le compliment qui marche ?|Tu es drôle|Tu es beau ou belle|Tu es intelligent|Tu sens bon
Le pire rendez-vous ?|Chez la grand-mère|À la déchetterie|Au contrôle de maths|Avec les parents
En soirée on est…|Sur la piste|Au buffet|Dans un coin à deux|Déjà rentrés
Pour se faire pardonner ?|Un câlin|À manger|Un long message|Une blague nulle
La jalousie, c’est…|Mignon|Un red flag|Normal un peu|Mon sport préféré
Le message du matin ?|Bonjour + cœur|Un vocal|Un mème|Pas avant midi
Vivre où ?|En ville|À la campagne|Au bord de la mer|Dans un van
Le superpouvoir du couple ?|Lire dans les pensées|Se téléporter|Arrêter le temps|Devenir invisibles
Le mariage ?|Géant|Tout petit|À Las Vegas|Jamais
On partage le dessert ?|Oui, une cuillère chacun|Non, chacun le sien|Je mange le tien|On en prend trois
Ce qui fait craquer ?|L’humour|Le mystère|La gentillesse|La confiance
La chanson à deux ?|Une triste|Un truc qui bouge|Un générique de dessin animé|On chante faux exprès
Sous la couette ?|Je prends toute la place|Je vole la couette|Je dors comme une pierre|Je parle en dormant
Une surprise ?|J’adore|Je déteste|Seulement si c’est à manger|Je devine toujours tout
L’autre a un truc entre les dents…|Je le dis tout de suite|Je ris|Je prends une photo|Je ne dis rien
`);
/* Vrai ou mytho : raconte… */
const MYTHOS=lignes(`
la fois où tu as eu le plus honte devant quelqu’un qui te plaisait
ton pire râteau
la fois où un parent est entré au mauvais moment
un message envoyé à la mauvaise personne
ton premier bisou (ou ce qui s’en rapproche)
la chose la plus folle que tu as faite par amour
la fois où tu as failli te faire prendre
un truc que tu as volé ou « emprunté »
le mensonge le plus gros que tu as réussi à faire avaler
ta rencontre avec une célébrité
la fois où tu es tombé en public
un rêve très bizarre avec quelqu’un d’ici
un secret que ta famille ne connaît pas
ton pire rendez-vous
la fois où tu as espionné quelqu’un
la chose la plus dégoûtante que tu as mangée
un talent que personne ne connaît
la fois où tu as pleuré pour un truc ridicule
la pire coupe de cheveux de ta vie
la fois où tu t’es enfui
une déclaration d’amour que tu as reçue
un truc interdit que tu as fait à l’école
la fois où un animal t’a humilié
le cadeau le plus gênant que tu as reçu
une fois où tu as fait semblant d’être malade
ce que tu as fait avec le téléphone de quelqu’un
la fois où tu as stalké trop loin
un surnom que tu avais petit
la nuit la plus bizarre de ta vie
un pari que tu as perdu
`);
/* Les dés du destin */
const DES_Q=lignes(`
Fais une déclaration d’amour
Fais un compliment sincère
Avoue un petit secret
Chante un refrain d’amour
Drague
Raconte ton dernier râteau
Fais ton plus beau regard de séduction
Imite quelqu’un de connu qui est amoureux
Fais une demande en mariage
Explique pourquoi on devrait t’épouser
Lis ton dernier message envoyé
Donne un surnom mignon
Fais une scène de jalousie
Raconte ton rendez-vous idéal
Fais une rupture dramatique
Présente tes excuses
Dis ce que tu as remarqué en premier chez l’autre
Fais ton rire le plus séduisant
Dis trois qualités
Invente un poème
`);
const DES_A=lignes(`
à l’autre joueur
à ton oreiller
à un objet à ta gauche
à ton crush imaginaire
à ta chaussure
à une chèvre invisible
à ton futur mari ou ta future femme
au plafond
à ton téléphone
à toi dans un miroir
à un public de 10 000 personnes
au frigo
`);
const DES_C=lignes(`
en chuchotant
en chantant
avec une voix de robot
avec une voix très grave
sans sourire une seule fois
comme un commentateur de foot
en pleurant presque
au ralenti
avec l’accent de ton choix
en faisant des squats
en moins de 10 secondes
les yeux fermés
comme si tu avais la bouche pleine
comme un méchant de film
sans utiliser la lettre « e » (bon courage)
comme si c’était top secret
en ajoutant « miaou » à chaque phrase
avec beaucoup trop d’émotion
`);
/* Le rencard : situation | bon choix | choix bizarre | catastrophe (mélangés à l'écran) */
const RENCARDS=cases(`
Le rendez-vous commence, vous arrivez en même temps.|Un grand sourire et un compliment|Un check de l’épaule|Demander « t’es qui déjà ? »
Il pleut à verse, un seul parapluie.|Se serrer dessous|Danser sous la pluie|Garder le parapluie pour soi
Le serveur demande « Vous êtes en couple ? »|« Pas encore ! »|« C’est ma cousine »|« Beurk, non »
Un énorme morceau de salade entre les dents de l’autre.|Le dire discrètement|S’en mettre aussi par solidarité|Prendre une photo et la poster
L’addition arrive.|Partager|La jouer à pierre-feuille-ciseaux|Partir aux toilettes et ne jamais revenir
Ton ex entre dans le restaurant.|Rester à fond sur son rencard|Se cacher sous la table|L’inviter à s’asseoir
Un silence s’installe.|Poser une question sur ses passions|Faire un bruit de grillon|Sortir son téléphone et jouer
Au cinéma, le film fait très peur.|Proposer sa main|Crier plus fort que l’actrice|Raconter la fin
Il reste une seule frite.|La couper en deux|L’épouser|La lécher pour la réserver
L’autre raconte une blague nulle.|Rire de bon cœur|En raconter une pire|Expliquer pourquoi ce n’est pas drôle
Un musicien vient jouer à votre table.|Écouter en se regardant|Chanter avec lui, très faux|Lui demander le mode silencieux
Tu renverses ton verre sur l’autre.|S’excuser et aider|Se renverser le sien dessus aussi|Dire « ça te va mieux »
Ta mère t’appelle.|Rappeler plus tard|Mettre le haut-parleur|Lui passer ton rencard
Un chien vole ton dessert.|En partager un à deux|Poursuivre le chien|Accuser ton rencard
Grande roue, arrêt tout en haut.|Regarder la vue ensemble|Faire coucou aux pigeons|Secouer la cabine
Une abeille attaque.|Protéger son rencard|Lui parler calmement|Utiliser son rencard comme bouclier
L’autre a exactement le même t-shirt que toi.|« On est faits pour s’entendre »|Prétendre être jumeaux|Exiger qu’il se change
On vous propose un karaoké.|Un duo d’amour|Un générique de dessin animé|Critiquer toutes les voix
L’autre a froid.|Prêter sa veste|Proposer de courir autour du parc|Dire « moi ça va »
Tu as oublié son prénom.|L’avouer avec humour|L’appeler « champion » toute la soirée|Tenter Jean-Michel
Un petit creux à minuit.|Un kebab sur un banc|Cuisiner avec ce qui traîne dans ses poches|Manger devant l’autre sans partager
Autotamponneuses !|Faire équipe|Faire des bruits de moteur|Viser seulement son rencard
Il ou elle te demande ton plus gros défaut.|Répondre honnêtement|« Je suis trop beau »|Sortir une liste des siens
Le bus de retour part dans 2 minutes.|Rater le bus exprès|Courir en se tenant la main au ralenti|Partir sans dire au revoir
Vous croisez tes potes, qui sifflent.|Présenter ton rencard fièrement|Siffler aussi|Faire semblant de ne pas le connaître
C’est le moment de se dire au revoir.|« On se revoit quand ? »|Une poignée de main de 40 secondes|« Je te mets 6 sur 10 »
Tu gagnes une énorme peluche à la fête foraine.|La lui offrir|Lui donner un nom ensemble et l’adopter|Lui faire payer
L’autre a peur dans la maison hantée.|Passer devant|Avoir encore plus peur|Se cacher pour lui faire peur
Le lendemain, tu lui écris…|« J’ai passé une super soirée »|Un mème de chèvre|« C’est qui ? »
L’autre te montre une photo de son chat.|« Il est trop mignon ! »|Imiter le chat|« Je préfère les chiens »
`);
/* De quoi rallonger les jeux déjà là */
QUIDE.push(...lignes(`
ferait semblant d’aimer le foot pour plaire
garderait un ticket de cinéma pendant dix ans
s’endormirait pendant un rendez-vous
tomberait amoureux de son voisin
pleurerait à son propre mariage
draguerait avec une blague de papa
oublierait la Saint-Valentin
dirait « je t’aime » trop tôt
dirait « merci » quand on lui dit « je t’aime »
enverrait un message à son ex à 3 h du matin
se ferait démasquer en deux secondes en mentant
finirait avec le meilleur ami de son crush
ferait une crise de jalousie à cause d’un like
relirait dix fois un message avant de l’envoyer
partirait vivre à l’autre bout du monde par amour
aurait un compte secret
rougirait en premier si on se regardait dans les yeux
répondrait à un inconnu trop mignon
tomberait dans l’escalier devant son crush
inventerait un crush pour qu’on lui fiche la paix
`));
JAMAIS.push(...lignes(`
fait semblant de ne pas voir quelqu’un dans la rue
répété une conversation devant le miroir
changé de tenue trois fois avant de voir quelqu’un
liké une vieille photo par accident
dit à quelqu’un qu’il me plaisait
reçu une déclaration que je n’attendais pas
fait croire que j’étais déjà en couple
eu deux crushs en même temps
gardé un objet de quelqu’un qui me plaisait
rougi à cause d’un message
menti sur mon âge
supprimé une photo parce qu’elle n’avait pas assez de likes
pris un fou rire au pire moment
fait un détour pour croiser quelqu’un
donné un faux numéro
lu un message par-dessus une épaule
écrit un poème ou une chanson pour quelqu’un
eu le cœur brisé par quelqu’un qui ne le savait même pas
regardé le profil de l’ex de mon crush
raconté un secret que je devais garder
`));
BALANCE.push(...lignes(`
Qui ici ferait le pire petit ami ou la pire petite amie, et pourquoi ?
Quel message regrettes-tu le plus d’avoir envoyé ?
Quel compliment te fait fondre à chaque fois ?
Quelle est la dernière personne que tu as stalkée ?
Qu’est-ce qui te fait perdre tous tes moyens ?
Ton ex te décrirait comment en trois mots ?
Quel est le truc le plus bizarre qui te fait craquer chez quelqu’un ?
As-tu déjà menti pour éviter un rendez-vous ? Raconte.
Quelle rumeur sur toi était vraie ?
Quel est le plus gros mensonge que tu as dit à ton crush ?
Tu préfères qu’on te drague comment ?
Quelle photo de ton téléphone ne montrerais-tu à personne ? Décris-la.
Quelle est ta plus grosse honte amoureuse ?
De qui étais-tu amoureux en primaire ?
Quel petit défaut te fait fuir direct ?
`));
GAGES.push(...lignes(`
Écris dans le chat une petite annonce pour te trouver l’amour
Parle avec une voix de velours jusqu’au prochain jeu
Fais un défilé de mode de 20 secondes
Dis un compliment à chaque joueur, sans rire
Imite un paon qui veut séduire
Chante ton dernier message reçu
Fais une scène de rupture avec une chaise
Raconte ta journée comme un film romantique
Choisis un surnom gênant : on t’appelle comme ça pendant 3 jeux
Fais ton plus beau regard de braise pendant 10 secondes
Écris un poème de quatre vers sur l’autre joueur
Dis « je suis irrésistible » dix fois, de plus en plus fort
`));
VERITES.push(...lignes(`
Est-ce que quelqu’un te plaît en ce moment ?
Quelle est la première chose que tu remarques chez quelqu’un ?
Quel est ton plus grand complexe ridicule ?
As-tu déjà été amoureux d’un ami ou d’une amie ?
Quel mensonge as-tu dit cette semaine ?
Quelle est la plus belle chose qu’on t’a dite ?
Quel est ton pire souvenir de soirée ?
Quel surnom détestes-tu ?
As-tu déjà pleuré à cause d’un message ?
Qu’est-ce que tu changerais chez toi en une seconde ?
Quel est ton plaisir honteux ?
Avec quel personnage de film partirais-tu en vacances ?
`));
ACTIONS.push(...lignes(`
Fais une déclaration d’amour à un légume
Tiens 20 secondes sans sourire pendant que l’autre te parle
Fais la pub de toi-même comme si on te vendait à la télé
Danse un slow avec un coussin
Dis l’alphabet d’une voix séduisante
Mime ton pire rendez-vous
Fais un clin d’œil à chaque phrase pendant 2 minutes
Invente une chanson d’amour sur le prénom de l’autre
Imite l’autre quand il ou elle tombe amoureux
Écris un message d’amour dans le chat, uniquement en émojis
`));
GRILL.push(...lignes(`
Ton dernier crush ?
Tu embrasses au premier rendez-vous ?
Ton surnom gênant ?
Le pire défaut de l’autre ici ?
Ta dernière excuse bidon ?
Beau ou drôle ?
Ta plus longue histoire ?
Le prénom que tu ne supportes plus ?
Un ex, tu bloques ?
Ta plus grosse honte cette année ?
Tu ronfles ?
Combien de temps devant le miroir le matin ?
Ton type, en trois mots ?
Tu pardonnes une trahison ?
La dernière fois que tu as rougi ?
Tu dragues mieux par message ou en vrai ?
Jaloux, de 0 à 10 ?
Ton pire cadeau reçu ?
Tu as déjà dit « je t’aime » sans le penser ?
Le dernier mensonge à tes parents ?
`));
CONNAIS.push(...cases(`
Pour me faire craquer ?|Me faire rire|M’écouter|M’étonner|Me nourrir
Si on me drague, je…|Rougis|Drague aussi|Ne remarque rien|Pars en courant
Ma pire réaction quand je suis vexé(e) ?|Je boude|Je fais une blague|Je le dis en face|Je disparais
Mon message le plus fréquent ?|« mdr »|« j’arrive »|« ok »|« t’es où ? »
Dans un film romantique, je serais…|Le grand amour|Le meilleur ami drôle|Le rival|Le figurant qui mange
Quand quelqu’un me plaît, je le dis…|Tout de suite|Au bout d’un mois|À mes potes seulement|Jamais
Ce qui m’énerve le plus ?|Les retards|Les « vu »|Les mensonges|Les gens qui mâchent fort
Ma soirée parfaite ?|Dehors avec du monde|À deux|Tout seul tranquille|En ligne toute la nuit
`).map(([q,...c])=>[q,c]));
PREF.push(...cases(`
Un rencard avec tes parents à la table d’à côté|Un rencard avec ton ex comme serveur
Rougir à chaque mensonge|Éternuer à chaque compliment
Que ton crush lise ton historique|Que tes potes lisent tes messages à ton crush
Être trop collant|Être trop distant
Un amour secret toute ta vie|Dix petites histoires sans suite
Un bisou qui sent l’oignon|Un câlin qui sent les pieds
Draguer seulement en chantant|Draguer seulement en mimant
Oublier le prénom de ton crush|Que ton crush oublie le tien
Un slow sur une chanson de bébé|Un premier bisou devant toute la classe
Tomber amoureux d’un fantôme|Tomber amoureux d’un robot
Recevoir 100 messages par jour|N’en recevoir aucun pendant un mois
Dire tout ce que tu penses|Entendre tout ce qu’on pense de toi
`));
FLAGS.push(...lignes(`
Se souvient de ce que tu as dit il y a trois mois
A donné un nom à sa voiture ou à son vélo
Rit à ses propres blagues avant la fin
Demande ton signe astrologique au bout de deux minutes
Répond à tes vocaux par « flemme d’écouter »
T’envoie une photo de chaque chien croisé
Arrive toujours avec un truc à manger
Parle à la troisième personne
Ne rend jamais les stylos
Connaît le prénom de tous tes ex
Mange la pizza avec des couverts
Dit « on verra » à tout
T’appelle « mon pote »
A 14 000 mails non lus
Est meilleur ami avec sa grand-mère
Poste ta photo sans te demander
T’attend quand tu refais tes lacets
Met un minuteur pour les câlins
Applaudit quand l’avion atterrit
Te laisse le dernier morceau
`));
DRAGUES.push(...lignes(`
Chez le dentiste, la bouche ouverte
Dans un ascenseur bloqué
Au rayon fromage du supermarché
En plein contrôle de maths
À un enterrement de poisson rouge
Pendant une partie de cache-cache
Dans une file d’attente de trois heures
Au téléphone avec le service client
Dans un manoir hanté
À une compétition d’échecs
En moonwalk dans un couloir d’hôpital
À un rendez-vous parents-profs
`));
CAPS.push(...lignes(`
de montrer ta dernière photo prise
de laisser l’autre choisir ta photo de profil pendant une heure
de dire le prénom de ton dernier crush
de chanter une chanson d’amour en regardant l’autre
de garder un surnom ridicule toute la soirée
de raconter ton pire rendez-vous en détail
de rester une minute entière sans regarder ton téléphone
de faire un compliment sincère à chacun
d’avouer ton dernier mensonge
de laisser l’autre écrire ton statut pendant dix minutes
de danser 20 secondes sans musique
d’imiter ton crush
`));
for(const l of [QUIDE,JAMAIS,BALANCE,GAGES,VERITES,ACTIONS,GRILL,CONNAIS,PREF,FLAGS,DRAGUES,CAPS]){ const vu=new Set(), g=l.filter(x=>{ const c=String(Array.isArray(x)?x[0]:x).toLowerCase(); return !vu.has(c)&&vu.add(c); }); l.splice(0,l.length,...g); }
