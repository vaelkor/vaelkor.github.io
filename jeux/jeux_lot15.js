'use strict';
/* Lot 15 : vingt jeux de lettres (préfixe b5). Tout est enfermé dans cette fonction : aucune variable globale.
   Un petit dictionnaire maison (sans accents) sert à vérifier les mots ; un mot qu'il ne connaît pas passe au vote des autres joueurs. */
(()=>{
/* ---------- Outils ---------- */
const N=t=>String(t??'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z]/g,'');
const MAJ=w=>esc(String(w??'').toUpperCase());
const la=i=>!!(S.j[i]&&!S.j[i].abs);
const net=(x,n)=>String(x??'').replace(/\s+/g,' ').trim().slice(0,n);
const pif=l=>l[hasard(l.length)], ch=p=>Math.random()<p;
const h2=t=>`<h2 class="centre">${t}</h2>`, pc=t=>`<p class="centre">${t}</p>`;
const bt=(a,t,cl='',dis=false)=>`<button data-a='${JSON.stringify(a)}' class="${cl}"${dis?' disabled style="opacity:1"':''}>${t}</button>`;
const bxx=(x,t,cl='',dis=false)=>`<button data-x="${x}" class="${cl}"${dis?' disabled':''}>${t}</button>`;
const grille=(col,l,st='')=>`<div class="gx" style="grid-template-columns:repeat(${col},1fr);${st}">${l.join('')}</div>`;
const mes=(e,p,m)=>{ (e.ms??={})[p]=m; };
const monMes=e=>e.ms?.[moi]?pc(e.ms[moi]):'';
const reste=()=>S.duree?Math.max(0,Math.min(1,(S.fin-Date.now())/S.duree)):0;
const ecoule=()=>S.duree-Math.max(0,S.fin-Date.now());
const ICI={}; // ce que je compose sur mon écran avant de l'envoyer
const ABC='abcdefghijklmnopqrstuvwxyz';
const VAL={a:1,b:3,c:3,d:2,e:1,f:4,g:2,h:4,i:1,j:8,k:10,l:1,m:2,n:1,o:1,p:3,q:8,r:1,s:1,t:1,u:1,v:4,w:10,x:10,y:10,z:10};
const valeur=w=>[...w].reduce((s,c)=>s+(VAL[c]||0),0);
const tuiles=(l,v=false,vus=null)=>`<div class="b5tu">${l.map((c,i)=>`<span class="${vus&&vus.includes(i)?'vu':''}">${c===' '?'&nbsp;':esc(c.toUpperCase())}${v&&VAL[c]?`<small>${VAL[c]}</small>`:''}</span>`).join('')}</div>`;
const peut=(w,l)=>{ const c={}; for(const x of l) c[x]=(c[x]||0)+1; for(const x of w){ if(!c[x]) return false; c[x]--; } return true; };

/* ---------- Le dictionnaire maison ---------- */
const DICO=`abeille abri absent accent accident accord achat acheter acier acteur action actrice adieu admirer adorer adresse adulte affaire affiche age agent agir agneau aide aider aigle aiguille ail aile aimer aimant air ajouter alarme album alcool alerte algue aliment allee aller allumer allumette amande amener ami amie amour ampoule amuser ananas ancien ancre ane ange angle animal anneau annee anniversaire annonce antenne aout appareil appel appeler apporter apprendre arbre arc arche argent arme armoire arracher arret arreter arrivee arriver arroser art article artiste ascenseur asperge assiette atelier atlas attendre attente attention attraper aube auberge auto automne autobus autruche avaler avance avancer avenir aventure avenue averse avion avis avocat avoine avoir avril azur
bagage bague baguette baie baignoire bain baiser baisser balade balai balance balcon baleine balle ballon banane banc bande banque barbe barque barre bas base bassin bataille bateau baton battre bavard bazar beau beaute bebe bec beignet belette belier belle bercer berger besoin bete beton beurre biberon bibliotheque biche bidon bien bientot biere bijou bille billet biscuit bisou blague blaireau blanc blanche ble blesser bleu bloc blond blouson boire bois boisson boite bol bombe bon bonbon bonheur bonjour bonne bonnet bord bosse botte bouche boucher boucle boue bougie bouillir boulanger boule bouquet bourse bout bouteille boutique bouton boxe bracelet branche bras brave brebis bricoler brillant briller brique brise brosse brouillard bruit bruler brun bulle bureau bus but
cabane cabine cable cacao cachette cacher cactus cadeau cadre cafe cage cahier caillou caisse calcul calendrier calme camarade camera camion camp campagne canal canard canape canne canon canot capable capitaine capuche caramel caravane carnet carotte carre carreau cartable carte carton cascade case casque casquette casser casserole castor cave ceinture celebre cerise cerf cerveau chaise chaleur chambre chameau champ champion champignon chance changer chanson chant chanter chapeau charbon chariot charger chasse chasser chat chateau chaton chaud chauffer chaussette chaussure chef chemin cheminee chemise chene cher chercher cheval cheveu cheville chevre chien chiffre chocolat choisir choix chose chou chouette ciel cigale cinema cirque ciseau citron citrouille clair classe clavier cle client cloche clou clown cochon coffre coin col colere colle coller collier colline colonne combat commencer comprendre compter concert conduire confiture content conte continuer copain copine coq coquillage coquille corbeau corde corps costume cote coton cou couche coude couleur couloir coup coupe couper cour courage courir couronne courrier course court cousin coussin couteau couvercle couverture crabe craie crapaud cravate crayon creme crepe creuser crier crocodile croire croissant croix cuillere cuir cuisine cuisiner cuisse cygne
dame danger danse danser date dauphin debout decembre decor decouvrir defi degre dehors dejeuner delice demain demander demenager dent dentiste depart dernier derriere descendre desert dessert dessin dessiner dessous dessus detective devant devenir devoir diamant dictionnaire difficile dimanche diner dinosaure dire direction discours disque dix docteur doigt domino donner dormir dos double douce douche doux douze dragon drap drapeau droit droite dune dur durer
eau echarpe echelle eclair ecole ecouter ecran ecrire ecureuil effort eglise elephant eleve elever emission emporter encre enfant engin ennemi ensemble entendre entier entree entrer enveloppe envie envoyer epaule epee epicerie epine eponge equipe erreur escalier escargot espace espoir essai essayer etage etagere etang ete etoile etrange etranger etre etude eviter examen exemple exercice explorer
fable fabrique face facile facteur faim faire falaise famille farine fatigue faute fauteuil faux fee femme fenetre fer ferme fermer fete feu feuille fevrier ficelle fier fievre figure fil filet fille film fils fin finir flamme fleche fleur fleuve flocon flute foin foire fois folie fonce fond fontaine football force foret forme fort fou foudre fouet fougere foule four fourchette fourmi frais fraise framboise frapper frein frere frite froid fromage front frotter fruit fumee fusee fusil
gagner galette galop gant garage garcon garder gare gateau gauche gaufre gaz gazelle geant gel gelee gendarme genou gens gentil geste gilet girafe glace glisser globe gomme gorge gorille gourde gout gouter goutte grain graine grand grande grandir grange grappe gras gratter grave grenier grenouille griffe grille grimace grimper gris gros grosse grotte groupe grue guepe guerre guitare gymnase
habiller habit habiter hache haie hamster hanche haricot harpe hasard haut hauteur herbe herisson heros heure heureux hibou hier hippopotame histoire hiver homard homme hopital horloge horizon hotel huile huit humide humour hurler hutte
ici idee igloo ile image imaginer immense important insecte instant intelligent inviter
jaloux jambe jambon janvier jardin jardinier jaune jeter jeu jeudi jeune joie joli jolie jongler joue jouer jouet joueur jour journal journee joyeux judo juge juillet juin jumeau jupe jus juste
kangourou kayak ketchup kilo kimono kiosque kiwi koala karate
lac lacet laine laisser lait laitue lame lampe lancer langue lapin large larme lavabo laver lecon lecteur legume lent lettre lever levre lezard libre lien lieu lievre ligne limace limonade lion lire liste lit litre livre loin long longue loup lourd lumiere lundi lune lunette lutin
machine magasin magazine magicien magie mai maigre maillot main maire mairie maison maitre maitresse mal malade maman manche manger manteau marchand marche marcher mardi mare mari marin marmotte marron mars marteau masque match matin mauvais mechant medecin meduse melon menton mer merci mercredi mere merle message mesure metal meteo metier metro mettre meuble midi miel miette mince minuit minute miroir moineau moitie moment monde monnaie montagne monter montre montrer morceau mordre mort mot moto mou mouche mouchoir mouette mouiller moulin mourir mousse moustache moustique mouton mur mure musee musique
nager naissance nappe nation nature navet navire neige neuf nez nid noel noeud noir noire noisette noix nom nombre nord note nouveau nouvelle novembre nuage nuit numero
objet ocean octobre odeur oeil oeuf oie oignon oiseau ombre oncle ongle onze or orage orange ordinateur ordre oreille oreiller orteil os otarie ours ourson outil ouvrir ovale
page paille pain paix palais palmier panda panier panneau pantalon papa papier papillon paquet parachute parapluie parc pardon pareil parent paresseux parfum parler partir passer pate patin patte pauvre payer pays paysage peau peche pecheur peigne peindre peinture pelle pendule penser perdre pere perle perroquet personne peser petale petit petite peu peur phare photo phrase piano pied pierre pieuvre pigeon pile pilote pince pinceau pingouin pique pirate piscine piste placard place plafond plage plaine planche planete plante plat plateau plein pleurer pleuvoir plier plongeur pluie plume pneu poche poele poeme poete poids poignet poil point pointe poire poireau poisson poivre poivron pole police pomme pompier pont porc port porte porter poser position possible poste pot potager potion poubelle pouce poule poulet poupee pousser poussiere poussin prairie premier prendre prenom preparer pres presque presser pret preter prince princesse printemps prison prix probleme prochain professeur promenade propre prune puce puits pull punir punition pupitre puzzle pyjama
quai quartier quatre question queue quille quinze quiz
race racine raconter radiateur radis raisin ramasser rame rang ranger rapide raquette rare rasoir rat rateau rayon recette recevoir recreation reflet regarder regle reine remplir renard rencontre rendre renne repas repondre reponse repos requin reve reveil rever riche rideau rire riviere riz robe robinet robot rocher roi rond ronde rose roseau roue rouge rouler route ruban rue ruisseau
sable sabot sac sage saison salade sale salle salon samedi sandale sang sanglier sapin sardine sauce saucisse saumon saut sauter sauterelle sauvage savoir savon scie seau sec secret seize sel semaine sentier serpent serre serviette siege sifflet signe silence singe sirene ski soeur soif soir soleil solution sommeil sonner sorciere sorcier sortie sortir souci soupe souris sous sport stade station stylo sucre sud surprise
table tableau tablier tache taille tambour tante tapis tard tarte tas tasse taupe taxi telephone television tempete temps tenir tente terminer terrain terre tete the theatre tigre timbre tiroir tissu titre toboggan toile toit tomate tomber tonnerre tortue tot toucher toujours tour tourner tournevis tousser tracteur train traineau tranche travail travailler trefle treize trembler tresor tresse triangle tricot triste trois trompette trone trottinette trou troupeau trousse trouver tuile tulipe tunnel tuyau
uniforme univers usine utile
vacances vache vague vaisselle valise vallee vapeur vase veau vedette velo vendeur vendre vendredi venir vent ventre ver verre vert verte veste vetement viande vide vider vie vieux vieille village ville vin violet violon virage vis visage visite vite vitesse vitre vivre voile voir voisin voiture voix voler voleur volcan volet volume voyage voyager vrai vraie
wagon week yaourt yeux yoga zebre zero zoo zone zigzag
abricot acrobate addition aeroport agenda aimable album alphabet ambulance ampoule appetit aquarium araignee arbitre arcade armure arrosoir asperge assiette astronaute atome avalanche aviron
badminton balancoire bambou banquise barbecue basket batterie bavoir berceau betterave bicyclette bigoudi biscotte blaireau bocal bolide bouclier bouee bouillon boussole brioche brocoli brouette buffet bulldozer burger
cabriole cachalot cadenas cafard cagoule calamar camembert cameleon canari cantine capitale caravane carambole carillon carnaval carrosse cascadeur casino cerceau chamois chandelle chantier chapiteau chariot charrue chausson chenille chiot chorale cigogne cinquante citadelle clairiere clarinette clementine coccinelle cocotte coiffeur colibri comete commode concombre confetti coquelicot cornichon corsaire courgette crapule cravate crevette croquette cuisinier cyclone
dentifrice deguisement diplodocus dromadaire domino donjon
echalote ecran ecureuil electricite elastique emeraude empereur encyclopedie entonnoir epouvantail equerre escrime espadon etincelle eventail
facteur fanfare farandole fauve feutre flamant flaque fontaine fougere fourgon frigo frisson fusain
galaxie galet gardien gazon gendarme gilet girouette glacier glacon gobelet goeland golf gondole gorille goudron gouvernail grenade grillon guepard guirlande gymnastique
hamac hamburger harmonica helicoptere hippocampe hirondelle homard hublot hyene
iceberg igloo imprimante infirmier inventeur
jacinthe jaguar jardinage javelot jockey jongleur jumelle
kangourou karaoke koala
labyrinthe lagune lampion lanterne lavande legende libellule limonade lingot loupe luciole lutin
macaron magnolia mammouth mandarine manege mangue marelle margarine marionnette marmelade mascotte matelas mayonnaise medaille meringue meteorite microscope mimosa moineau montgolfiere moquette mosquee moufle mousquetaire muguet myrtille mystere
narine nectarine noisetier nougat
olive omelette orchestre orchidee ornithorynque otarie ouragan
pagaille palette pamplemousse pancarte pantoufle papaye paquebot paravent parking passoire pastel pasteque patineur pelican pelouse peluche pendule perruche petrole pharmacie pieuvre pique pistache pivoine planeur plongeoir pommade porcelaine potiron poulpe pourcentage prestidigitateur pyramide
quetsche quiche
radeau raffinerie ratatouille reglisse renne requin reverbere rhinoceros rivage roquette rossignol roulotte
safran salamandre saladier saxophone scaphandre scarabee scooter scorpion serrure sorbet soucoupe sous-marin spaghetti squelette statue sucette sudoku
tabouret tambourin tamis tartine telescope thermometre tipi tirelire toboggan torchon tornade toupie tournesol trampoline trapeze tricycle trompette tsunami tulipe turban tyrannosaure
ukulele vampire vautour velours ventilateur vinaigre violoncelle volant
xylophone yacht zeppelin zigzag zodiaque
aimer bouger briller brosser cacher calculer casser chanter chatouiller chuchoter coller colorier compter couper courir cracher crier croquer cuire danser decouper deguster demander dessiner deviner dormir ecouter ecrire effacer embrasser envoler espionner etonner eternuer expliquer fabriquer filmer flotter fondre fouiller frapper gagner gonfler gouter grandir grignoter grimper grogner hurler imaginer inventer jongler jouer lancer laver lecher lire manger marcher melanger mentir mesurer miauler monter mordre nager neiger nettoyer oublier ouvrir parler partager patiner peindre perdre peser plonger porter poser pousser prendre presser promener proteger raconter ramper ranger rater recopier regarder remuer reparer repondre respirer rever rigoler ronfler rougir rouler sauter siffler sonner souffler sourire surveiller tamponner tirer tomber tousser trainer trembler tricher trouver vendre verser visiter voler voter
adorable agile aigre amer amusant ancien bavard bizarre blanc brillant bruyant calme carre chaud cher clair content court creux curieux delicieux droit drole dur facile faible fatigue fier fort fragile froid gentil geant glace gourmand gros heureux immense jaloux large leger lent lisse malin minuscule moelleux mou nerveux neuf noir nul obscur pale parfait peureux petit plat poli pointu propre rapide rare riche rigolo rond rouge rusé sage sale sauvage sec serieux simple sombre souple sucre super tendre timide tranquille triste utile vide vieux vif vilain violet vivant`;
const PENDU='trampoline hippocampe escargot labyrinthe parapluie chocolat girouette kangourou dentifrice moustique xylophone pyjama chaussette grenouille ascenseur marmelade trottinette champignon cornichon dinosaure papillon pirouette tournesol cauchemar citrouille ecureuil framboise gymnastique jongleur ornithorynque perroquet toboggan zeppelin boussole aquarium scaphandre barbecue mayonnaise saxophone tyrannosaure'.split(' ');
const THEMES=[['🐾 Animaux','lapin tigre girafe zebre panda loup ours singe renard castor hibou cheval'],['🍓 Fruits','pomme poire cerise fraise banane citron mangue orange prune kiwi ananas melon'],['🍳 Cuisine','four poele louche assiette verre tasse couteau plat evier frigo nappe theiere'],['⚽ Sports','foot tennis rugby judo boxe ski golf karate voile escrime natation surf'],['🎸 Musique','piano guitare violon flute harpe tambour tuba batterie note chant orgue jazz'],['⛈️ Météo','pluie neige orage nuage soleil vent grele brume eclair tonnerre givre tempete'],['🎒 École','crayon stylo cahier gomme regle trousse eleve classe tableau colle livre craie'],['🫀 Le corps','tete bras main jambe genou coude epaule oreille doigt pied bouche cheveu'],['🌊 La mer','vague plage sable crabe requin bateau phare mouette algue dauphin coquille port']].map(([n,m])=>({n,m:m.split(' ')}));
const DEFS=[['Il mesure la température','thermometre'],['On le souffle sur un gâteau d’anniversaire','bougie'],['Animal qui porte sa maison sur son dos','escargot'],['Tremblement de la terre','seisme'],['La peur des araignées','arachnophobie'],['Personne qui écrit des livres','ecrivain'],['Instrument de musique à 88 touches','piano'],['Grand moulin moderne qui transforme le vent en électricité','eolienne'],['Petite image qu’on glisse dans un message','emoji','emoticone','smiley'],['Il protège la tête à vélo','casque'],['Instrument qui permet de voir les étoiles de près','telescope'],['Saison où les feuilles tombent','automne'],['Il éteint les incendies','pompier'],['Lieu où l’on emprunte des livres','bibliotheque'],['Le contraire de « toujours »','jamais'],['Le petit de la vache','veau'],['Plat suisse de fromage fondu où l’on trempe du pain','fondue'],['Animal à bec de canard qui pond des œufs','ornithorynque'],['Science qui étudie les étoiles et les planètes','astronomie'],['Personne qui ne mange pas de viande','vegetarien','vegetarienne','vegan','vegane'],['Planète la plus proche du Soleil','mercure'],['Il soigne les dents','dentiste'],['Mot qui se lit pareil dans les deux sens, comme « kayak »','palindrome'],['Énorme vague causée par un séisme sous la mer','tsunami','razdemaree'],['Le plus grand animal du monde','baleine','baleinebleue'],['Magasin où l’on achète des médicaments','pharmacie'],['On la porte au poignet pour lire l’heure','montre'],['Fruit jaune et courbé','banane'],['Appareil qui garde les aliments au froid','refrigerateur','frigo','frigidaire'],['Plat italien rond, avec sauce tomate et fromage','pizza'],['Pays dont la capitale est Lisbonne','portugal'],['Le fait de toujours remettre au lendemain','procrastination'],['Lézard qui change de couleur','cameleon'],['Il fait rire au cirque avec son nez rouge','clown'],['On y glisse une lettre avant de la poster','enveloppe'],['Le jour qui suit le mardi','mercredi'],['Grande étendue de sable très sèche','desert'],['Vêtement qu’on met pour dormir','pyjama'],['La femelle du cheval','jument'],['Le petit du chien','chiot'],['Langue officielle du Brésil','portugais'],['Goutte qui coule des yeux quand on pleure','larme'],['Il a des dents mais ne mord pas : il coiffe','peigne'],['Bâton blanc pour écrire au tableau','craie'],['Mammifère qui vole la nuit, la tête en bas au repos','chauvesouris'],['Capitale de l’Italie','rome']];
const SYL='cho-co-lat pa-pil-lon to-bog-gan ma-ca-ron cro-co-di-le té-lé-pho-ne hé-li-cop-tè-re an-ni-ver-sai-re or-di-na-teur hip-po-po-ta-me ki-mo-no pa-ra-pluie trot-ti-net-te ba-lan-çoi-re ca-ra-mel di-no-sau-re kan-gou-rou ba-na-ne to-ma-te pi-ra-te sa-la-de mu-si-que va-can-ces ca-ba-ne gi-ra-fe pin-gouin é-cu-reuil tor-tue sor-ciè-re a-ni-mal é-lé-phant ca-na-pé cas-quet-te ro-bot vol-can mon-ta-gne ci-trouil-le li-mo-na-de sau-cis-son po-ti-ron dé-gui-se-ment gym-nas-ti-que ma-rion-net-te pis-ta-che'.split(' ');
const CARTES=[['pizza','italie fromage tomate pate','ronde et cuite au four|on la livre en scooter|on la coupe en parts'],['vampire','sang dent nuit dracula','il dort dans un cercueil|il a peur de l’ail|il n’a pas de reflet dans le miroir'],['plage','sable mer soleil serviette','on y va en été pour bronzer|on y construit des châteaux|les vagues arrivent dessus'],['téléphone','appeler portable écran sonner','on le garde toujours dans la poche|on y envoie des textos|il faut le recharger'],['football','ballon but pied équipe','onze joueurs sur un terrain|le gardien arrête les tirs|un match dure quatre-vingt-dix minutes'],['dentiste','dent docteur carie bouche','on y va une fois par an pour un contrôle|il utilise une petite fraise qui fait du bruit|il dit ouvrez grand'],['neige','blanc froid hiver flocon','on fait des bonhommes avec|elle tombe du ciel en décembre|on peut faire du ski dessus'],['anniversaire','gâteau bougie cadeau fête','une fois par an on prend un an de plus|on chante pour toi|on souffle quelque chose'],['dragon','feu cracher ailes monstre','créature des légendes qui garde des trésors|il ressemble à un énorme lézard|les chevaliers le combattent'],['cinéma','film écran popcorn salle','on y va pour voir une histoire sur un grand mur|on achète un ticket|il faut éteindre son portable'],['pompier','feu camion incendie sauver','il porte un casque et une grande échelle|il travaille dans une caserne|il arrive avec la sirène'],['chocolat','cacao noir lait sucré','on en mange beaucoup à Pâques|ça se vend en tablette|fondant et marron'],['école','élève prof classe cours','on y va du lundi au vendredi|il y a une cour de récréation|on y apprend à lire'],['avion','voler aéroport pilote ciel','il a des ailes et des réacteurs|on y attache sa ceinture|on part en vacances loin avec'],['lune','nuit ciel croissant étoile','elle tourne autour de la Terre|des astronautes y ont marché|elle est pleine une fois par mois'],['fantôme','drap peur hanter esprit','il traverse les murs|il fait bouh|il vit dans un vieux château'],['piscine','eau nager plonger maillot','grand bassin bleu|on met un bonnet|il y a un maître nageur'],['cuisine','cuisiner four recette manger','la pièce où l’on prépare les repas|il y a un frigo et des casseroles|le royaume du chef'],['bébé','pleurer couche biberon petit','il ne sait pas encore marcher|on le promène en poussette|il fait des gazouillis'],['pirate','bateau trésor perroquet mer','il a parfois une jambe de bois|il porte un bandeau sur l’œil|il hisse un drapeau noir avec une tête de mort'],['robot','machine métal programme électrique','il obéit aux ordres|il fait bip boup|il peut aspirer la maison tout seul'],['hiver','froid neige saison décembre','on met une écharpe et des gants|les jours sont courts|juste avant le printemps'],['vacances','voyage été école repos','plus de cours pendant deux mois|on part à la mer ou à la montagne|on fait la grasse matinée'],['guitare','cordes musique jouer rock','instrument qu’on gratte|il en existe une électrique|on en joue autour du feu de camp'],['sorcière','balai magie chapeau potion','elle a un chaudron|elle vole la nuit avec un chat noir|elle a un nez crochu'],['frite','patate huile ketchup belgique','bâtonnets dorés|on les mange avec un burger|croustillantes et salées'],['réveil','matin sonner heure dormir','il fait bip bip trop tôt|on tape dessus pour qu’il se taise|il est posé sur la table de nuit'],['parapluie','pluie ouvrir mouillé ombrelle','on le sort quand le ciel est gris|il se retourne avec le vent|il a des baleines'],['zoo','animaux cage lion visiter','on y voit des girafes et des singes|il faut un billet d’entrée|les soigneurs nourrissent les bêtes'],['lunettes','yeux voir verres nez','on les pose sur les oreilles|certaines protègent du soleil|l’opticien les vend'],['chaussette','pied laine paire chaussure','elle disparaît toujours dans la machine à laver|on la met avant la basket|souvent trouée au talon'],['volcan','lave éruption montagne feu','il crache de la fumée et des cendres|le magma sort par le cratère|l’Etna en est un'],['hamburger','pain steak burger frites','sandwich rond avec de la viande hachée|avec salade, tomate et cheddar|on le mange avec les doigts'],['bibliothèque','livre lire emprunter silence','lieu calme rempli d’étagères|on y prend des romans gratuitement|il faut une carte d’abonné'],['mariage','robe bague église amour','deux personnes se disent oui|il y a une grande fête et une pièce montée|on lance le bouquet'],['cheval','galop selle équitation sabot','on le monte avec une bombe sur la tête|il mange du foin|il hennit'],['pingouin','banquise oiseau noir manchot','il marche en se dandinant|il vit dans le froid|il porte un smoking naturel'],['ordinateur','écran clavier souris internet','on l’allume pour travailler ou jouer|il a un processeur|on y installe des logiciels'],['château','roi princesse tour fort','il a des remparts et un pont-levis|les chevaliers y vivaient|il est entouré de douves'],['tempête','vent pluie orage météo','les arbres tombent|la mer est déchaînée|on reste à l’abri chez soi'],['dinosaure','préhistoire fossile disparu rex','ils vivaient il y a des millions d’années|une météorite a causé leur fin|le diplodocus en était un'],['cauchemar','rêve nuit peur dormir','on ouvre les yeux en sueur|un très mauvais songe|on a envie d’allumer la lumière']].map(([m,i,r])=>({m,i:i.split(' '),r:r.split('|')}));
const VRAIS=[['chafouin','Qui a une mine sournoise et rusée'],['hurluberlu','Personne farfelue, un peu folle'],['billevesée','Parole vide de sens, sornette'],['carabistouille','Baliverne, bêtise (on le dit beaucoup en Belgique)'],['ratiboiser','Rafler, ruiner… ou couper très court'],['emberlificoter','Embrouiller, empêtrer'],['trublion','Personne qui sème le désordre'],['bisbille','Petite dispute pour pas grand-chose'],['brimborion','Petit objet sans valeur, babiole'],['fanfreluche','Petit ornement léger sur un vêtement'],['turlupiner','Tracasser, tourmenter'],['esbroufe','Grands airs pour impressionner, bluff'],['croquignolet','Mignon, charmant (souvent pour se moquer)'],['mirobolant','Extraordinaire, trop beau pour être vrai'],['goguenard','Moqueur, narquois'],['pimbêche','Personne prétentieuse et désagréable'],['barguigner','Hésiter (« sans barguigner »)'],['pignocher','Manger du bout des dents, sans appétit'],['galipette','Culbute, roulade pour s’amuser'],['ribambelle','Longue suite de personnes ou de choses'],['tarabiscoté','Trop compliqué, trop chargé'],['calembredaine','Propos ridicule, sornette'],['peccadille','Faute sans gravité'],['pétaudière','Endroit où règne un grand désordre'],['saperlipopette','Juron gentil qui marque la surprise'],['escogriffe','Grand type dégingandé'],['faribole','Propos sans importance, baliverne'],['gringalet','Garçon petit et chétif'],['pataquès','Faute de liaison, ou situation embrouillée'],['tintamarre','Grand vacarme'],['zozoter','Prononcer les « s » comme des « z »'],['rocambolesque','Plein de rebondissements incroyables'],['farfouiller','Fouiller en mettant du désordre'],['bredouille','Qui revient sans rien avoir obtenu'],['loufoque','Extravagant, absurde'],['cucurbitacée','Famille de plantes de la citrouille et du melon'],['ornithorynque','Mammifère à bec de canard qui pond des œufs'],['mistigri','Petit nom familier du chat'],['flagorneur','Personne qui flatte bassement pour plaire'],['saugrenu','Bizarre, inattendu et un peu ridicule']];
const FAUX='brindouflet pataflouche scrognoufier virlouchette clampinoche zébroulade froustiller mirlipante gondouflage bouzilloche chafouillard glandipotte tribouillon ramoufler crapistole biscoumer larigouste farlimpette grosbidouin pétouflard moustafiller berlinguette pincoufle ratavoler zinzouflé fripounelle goulipiot embrigoulette trébuchonner tirlibouchon'.split(' ');
const INV=['La peur que son téléphone tombe à 1 % de batterie','Le moment gênant où deux personnes veulent passer du même côté','Chercher ses lunettes alors qu’on les a sur le nez','Le bruit du ventre affamé en plein contrôle','Relire dix fois un message avant de l’envoyer','Une chanson coincée dans la tête toute la journée','Le tas de vêtements sur la chaise de la chambre','Sentir qu’on va éternuer… et puis rien','Le dernier morceau de pizza que personne n’ose prendre','Faire semblant de comprendre une blague','La danse bizarre pour échapper à une guêpe','Marcher pieds nus sur un petit jouet en plastique','Rire tout seul en repensant à un truc','La personne qui met toujours la musique trop fort','Le wifi qui coupe pile au moment important','Se réveiller une minute avant le réveil','La chaussette qui a perdu sa jumelle','Répondre au salut de quelqu’un qui saluait une autre personne','Manger les céréales directement dans la boîte','La panique quand le prof dit « sortez une feuille »','La colère contre le meuble dans lequel on s’est cogné','S’endormir devant le film qu’on voulait absolument voir','Dire « j’arrive » alors qu’on n’est même pas habillé','Le pied qui cherche une marche d’escalier qui n’existe pas','Rire tellement fort qu’aucun son ne sort','Le mélange de toutes les sauces au fond de l’assiette','Chercher son téléphone alors qu’on l’a dans la main','La peur de rater son arrêt de bus','Le chat qui s’assoit pile sur le clavier','Le silence gênant quand la musique s’arrête d’un coup en soirée'];

const EXTRA=[...PENDU,...THEMES.flatMap(t=>t.m),...SYL.map(N),...CARTES.map(c=>N(c.m))];
const DL=[...new Set([...DICO.split(/\s+/).map(N),...(typeof MOTS!=='undefined'?MOTS:[]).filter(m=>!/[\s'’-]/.test(m)).map(N),...(typeof MOTS5!=='undefined'?MOTS5:[]).map(N),...EXTRA])].filter(w=>w.length>1).sort();
const DS=new Set(DL);
const connu=w=>{ w=N(w); if(w.length<2) return false; if(DS.has(w)) return true; return [[/s$/,''],[/x$/,''],[/aux$/,'al']].some(([a,b])=>a.test(w)&&DS.has(w.replace(a,b))); };
const PAR_L={}; for(const w of DL) (PAR_L[w.length]??=[]).push(w);
const POOL='eeeeeeeeeaaaaaiiiiiooooonnnnnrrrrrssssssttttttuuuullllldddcccmmmpppbbffgghvvjqxyzk';
function tirage(n){ const l=DL.filter(w=>w.length>=Math.max(4,n-3)&&w.length<=n), b=[...pif(l)]; while(b.length<n) b.push(POOL[hasard(POOL.length)]); return melange(b); }
const formables=l=>DL.filter(w=>w.length>=2&&peut(w,l));
const meilleur=(l,f=w=>w.length)=>formables(l).sort((a,b)=>f(b)-f(a))[0]||'';

/* ---------- Mots douteux : les autres votent ---------- */
function preparerDoute(e,l){ const m={}; for(const [p,w] of l) if(w&&!connu(w)){ m[w]??=[]; if(!m[w].includes(p)) m[w].push(p); } e.dt=Object.entries(m).slice(0,24).map(([w,ps])=>({m:w,ps,o:{}})); return e.dt.length>0; }
function voteDoute(e,p,a){ const d=e.dt?.[a.dv]; if(S.p!=='doute'||!Number.isInteger(a.dv)||!d||d.ps.includes(p)||![0,1].includes(a.v)) return false; d.o[p]=a.v; return e.dt.every(x=>actifs().every(i=>x.ps.includes(i)||x.o[i]!==undefined)); }
function valide(e,w){ if(!w) return false; if(connu(w)) return true; const d=e.dt?.find(x=>x.m===w); if(!d) return false; const v=Object.values(d.o); return v.filter(x=>x===0).length<=v.filter(x=>x===1).length; }
const vueDoute=e=>({a:h2('🤔 Ces mots existent ?')+pc('Mon dico ne les connaît pas : à vous de juger. Égalité = accepté.'),b:e.dt.map((d,i)=>{ const mien=d.ps.includes(moi), v=d.o[moi]; return `<div class="carte b5dt"><b>${MAJ(d.m)}</b><small>${d.ps.map(nom).join(', ')}</small>${mien?'<i>ton mot</i>':`<span>${bt({dv:i,v:1},'✅',v===1?'sel':'')} ${bt({dv:i,v:0},'❌',v===0?'sel':'')}</span>`}</div>`; }).join('')});
const robotDoute=e=>{ const i=(e.dt||[]).findIndex(d=>!d.ps.includes(moi)&&d.o[moi]===undefined); if(i>=0) return {dv:i,v:ch(.65)?1:0}; };

/* ---------- 1. Le mot le plus long ---------- */
const NL=3;
const b5long={ico:'📏',nom:'Le mot le plus long',txt:'9 lettres, 40 secondes : le plus long mot gagne',
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.l=tirage(9); e.best=meilleur(e.l); e.r={}; e.ms={}; e.dt=[]; e.w={}; phase('go',40000); },
 action(e,p,a){ if(S.p==='doute'){ if(voteDoute(e,p,a)) this.res(e); return; }
  if(S.p!=='go'||typeof a.x!=='string') return; const w=N(a.x).slice(0,20); if(w.length<2) return;
  if(!peut(w,e.l)) return mes(e,p,'❌ '+MAJ(w)+' : utilise seulement les lettres du tirage, une fois chacune');
  e.r[p]=w; mes(e,p,`✅ Enregistré : <b>${MAJ(w)}</b> (${w.length} lettres). Tu peux encore le changer.`); },
 apres(e){ if(preparerDoute(e,Object.entries(e.r))) phase('doute',15000); else this.res(e); },
 res(e){ const ok=Object.entries(e.r).filter(([,w])=>valide(e,w)), mx=Math.max(0,...ok.map(x=>x[1].length)); e.w={}; for(const [p,w] of ok){ e.w[p]=w.length*10+(w.length===mx?30:0); gagner(p,e.w[p]); } phase('res',6500); },
 fin(e){ if(S.p==='go') this.apres(e); else if(S.p==='doute') this.res(e); else if(++e.i<NL) this.tour(e); else terminer(); },
 vue(e){ const t=pc(`Manche ${e.i+1} sur ${NL}`);
  if(S.p==='doute') return {t,...vueDoute(e)};
  if(S.p==='res') return {t,a:tuiles(e.l),b:S.ordre.filter(i=>e.r[i]).sort((x,y)=>(e.w[y]||0)-(e.w[x]||0)).map(i=>rang(nom(i)+' : '+MAJ(e.r[i]),valide(e,e.r[i])?'+'+(e.w[i]||0):'❌ refusé')).join('')||h2('Personne n’a proposé de mot !'),d:e.best?pc('Le dico avait par exemple : <b>'+MAJ(e.best)+'</b>'):''};
  return {t,a:pc('Forme le mot le plus long possible avec ces lettres, chacune une seule fois. Le plus long mot de la manche gagne 30 points de bonus !')+tuiles(e.l),o:saisie('Ton mot le plus long…',20),d:monMes(e)+pc(Object.keys(e.r).length+' sur '+actifs().length+' ont un mot')}; }};

/* ---------- 2. Lettres qui valent cher ---------- */
const b5cher={ico:'💰',nom:'Lettres qui valent cher',txt:'7 lettres rien qu’à toi : le mot qui rapporte le plus gagne',
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.k={}; for(const p of actifs()) e.k[p]=tirage(7); e.r={}; e.ms={}; e.dt=[]; e.w={}; e.be={}; phase('go',45000); },
 action(e,p,a){ if(S.p==='doute'){ if(voteDoute(e,p,a)) this.res(e); return; }
  if(S.p!=='go'||!e.k[p]||typeof a.x!=='string') return; const w=N(a.x).slice(0,12); if(w.length<2) return;
  if(!peut(w,e.k[p])) return mes(e,p,'❌ '+MAJ(w)+' : tu n’as pas ces lettres');
  e.r[p]=w; mes(e,p,`✅ <b>${MAJ(w)}</b> vaut ${valeur(w)} points de lettres${w.length===7?' (+ bonus 7 lettres !)':''}`); },
 apres(e){ if(preparerDoute(e,Object.entries(e.r))) phase('doute',15000); else this.res(e); },
 res(e){ e.w={}; let mx=0; for(const [p,w] of Object.entries(e.r)) if(valide(e,w)){ e.w[p]=valeur(w)*3+(w.length===7?30:0); mx=Math.max(mx,e.w[p]); }
  for(const p in e.w){ if(e.w[p]===mx) e.w[p]+=20; gagner(p,e.w[p]); } for(const p in e.k) e.be[p]=meilleur(e.k[p],valeur); phase('res',7000); },
 fin(e){ if(S.p==='go') this.apres(e); else if(S.p==='doute') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
 vue(e){ const t=pc(`Manche ${e.i+1} sur 3 · A, E, S = 1 point… K, W, X, Y, Z = 10 !`);
  if(S.p==='doute') return {t,...vueDoute(e)};
  if(S.p==='res') return {t,b:S.ordre.filter(i=>e.k[i]).sort((x,y)=>(e.w[y]||0)-(e.w[x]||0)).map(i=>rang(nom(i)+' : '+(e.r[i]?MAJ(e.r[i]):'—')+(e.be[i]?` <small>(le dico : ${MAJ(e.be[i])})</small>`:''),e.r[i]?(valide(e,e.r[i])?'+'+(e.w[i]||0):'❌ refusé'):'0')).join('')};
  const k=e.k[moi]; if(!k) return {t,b:h2('Tu joueras à la manche suivante 😉')};
  return {t,a:h2('Tes lettres')+tuiles(k,true)+pc('Forme un mot avec tes lettres : chaque lettre rapporte les points écrits dessus (×3). Utilise les 7 : +30 !'),o:saisie('Ton mot…',12),d:monMes(e)+pc(Object.keys(e.r).length+' sur '+actifs().length+' ont un mot')}; }};

/* ---------- 3. Enchère de lettres ---------- */
const MISES=[0,1,2,3,4,5,6,8,10,12,15,20,25,30];
const b5enchere={ico:'🔨',nom:'Enchère de lettres',txt:'Achète des lettres aux enchères, puis fais le plus long mot',
 init(e){ e.o=actifs(); e.b={}; e.k={}; for(const p of e.o){ e.b[p]=30; e.k[p]=[pif('eeaaiou'),pif('eeaaiou'),pif('rrssttnnl'),pif('rrssttnnlcdmp'),pif('cdmpbgfvlrst')]; }
  e.n=Math.min(12,3+Math.ceil(e.o.length*1.5)); e.lots=Array.from({length:e.n},()=>pif('eeeaaiioursssttnnlrcmpdz')); e.i=0; e.m={}; e.ms={}; e.dt=[]; e.w={}; this.mise(e); },
 mise(e){ e.r={}; phase('mise',12000); },
 action(e,p,a){
  if(S.p==='mise'){ if(!e.k[p]||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>e.b[p]) return; e.r[p]=a.c; if(e.o.every(i=>e.r[i]!==undefined||!la(i))) this.vente(e); return; }
  if(S.p==='doute'){ if(voteDoute(e,p,a)) this.res(e); return; }
  if(S.p==='mot'&&e.k[p]&&typeof a.x==='string'){ const w=N(a.x).slice(0,20); if(w.length<2) return; if(!peut(w,e.k[p])) return mes(e,p,'❌ '+MAJ(w)+' : tu n’as pas ces lettres'); e.m[p]=w; mes(e,p,`✅ <b>${MAJ(w)}</b> enregistré (${w.length} lettres)`); } },
 vente(e){ const l=e.o.filter(i=>e.r[i]!==undefined), mx=Math.max(0,...l.map(i=>e.r[i])), g=l.filter(i=>e.r[i]===mx); e.ga=mx>0&&g.length?pif(g):null; e.px=mx; if(e.ga){ e.b[e.ga]-=mx; e.k[e.ga].push(e.lots[e.i]); } phase('vente',3500); },
 apres(e){ if(preparerDoute(e,Object.entries(e.m))) phase('doute',15000); else this.res(e); },
 res(e){ e.w={}; for(const p of e.o){ const w=e.m[p]; e.w[p]=(valide(e,w)?w.length*15:0)+e.b[p]*2; gagner(p,e.w[p]); } phase('res',8000); },
 fin(e){ if(S.p==='mise') this.vente(e); else if(S.p==='vente'){ if(++e.i<e.n) this.mise(e); else { e.ms={}; phase('mot',45000); } } else if(S.p==='mot') this.apres(e); else if(S.p==='doute') this.res(e); else terminer(); },
 vue(e){ const k=e.k[moi], bourse=S.ordre.filter(i=>e.k[i]).map(i=>rang(nom(i),'💰 '+e.b[i]+' · 🔤 '+e.k[i].length)).join('');
  if(S.p==='doute') return vueDoute(e);
  if(S.p==='res') return {a:h2('Résultat : 15 par lettre du mot + 2 par pièce gardée'),b:S.ordre.filter(i=>e.k[i]).sort((x,y)=>e.w[y]-e.w[x]).map(i=>rang(nom(i)+' : '+(e.m[i]?MAJ(e.m[i])+(valide(e,e.m[i])?'':' ❌'):'—')+' · 💰'+e.b[i],'+'+e.w[i])).join('')};
  if(!k) return {a:h2('Tu joueras à la prochaine partie'),b:bourse};
  if(S.p==='mot') return {a:h2('Fais le plus long mot avec TES lettres'),b:tuiles(k),o:saisie('Ton mot…',20),d:monMes(e)+pc('💰 Il te reste '+e.b[moi]+' pièces (2 points chacune)')};
  const lot=tuiles([e.lots[e.i]]);
  if(S.p==='vente') return {a:pc(`Lettre ${e.i+1} sur ${e.n}`)+lot,b:h2(e.ga?`🔨 Adjugé à ${nom(e.ga)} pour ${e.px} pièce(s) !`:'Personne n’en a voulu 🤷'),d:bourse};
  const m=e.r[moi], l=MISES.filter(v=>v<=e.b[moi]); if(!l.includes(e.b[moi])) l.push(e.b[moi]);
  return {a:pc(`Lettre ${e.i+1} sur ${e.n} · mise secrète, le plus offrant l’emporte`)+lot,b:pc('Tes lettres')+tuiles(k)+pc('💰 Ta bourse : <b>'+e.b[moi]+'</b>'),d:m!==undefined?h2('Mise envoyée : '+m):grille(5,l.map(v=>bt({c:v},v===e.b[moi]&&v?'Tout ('+v+')':String(v))),'--ft:1.1rem'),f:bourse}; }};

/* ---------- 4. Le pendu tournant ---------- */
const VISAGE=['😀','🙂','😐','😕','😟','😨','😱','💀'];
const b5pendu={ico:'🪢',nom:'Le pendu tournant',txt:'Chacun son tour cache un mot, les autres proposent des lettres',
 init(e){ e.o=melange(actifs()).slice(0,5); e.i=-1; e.sac=melange([...PENDU.keys()]); this.manche(e); },
 manche(e){ do e.i++; while(e.i<e.o.length&&!la(e.o[e.i])); if(e.i>=e.o.length||actifs().length<2) return terminer(); if(e.sac.length<3) e.sac=melange([...PENDU.keys()]);
  e.b=e.o[e.i]; e.ch=e.sac.splice(0,3).map(k=>PENDU[k]); e.m=''; e.g=[]; e.err=0; e.q=melange(actifs().filter(p=>p!==e.b)); e.t=0; e.x=''; e.res=''; phase('choix',15000); },
 go(e){ e.q=e.q.filter(la); if(!e.q.length) return this.perd(e); e.t=0; phase('jeu',15000); },
 suivant(e){ e.q=e.q.filter(la); if(!e.q.length) return this.perd(e); e.t=(e.t+1)%e.q.length; phase('jeu',15000); },
 trouve(e){ return [...e.m].every(c=>e.g.includes(c)); },
 gagne(e,p){ e.w=p; e.res='gagne'; phase('res',5500); },
 perd(e){ gagner(e.b,100); e.res='perd'; phase('res',5500); },
 action(e,p,a){
  if(S.p==='choix'){ if(p===e.b&&[0,1,2].includes(a.c)){ e.m=e.ch[a.c]; this.go(e); } return; }
  if(S.p!=='jeu'||p!==e.q[e.t]) return; const n=esc(S.j[p].n);
  if(Number.isInteger(a.l)&&a.l>=0&&a.l<26){ const c=ABC[a.l]; if(e.g.includes(c)) return; e.g.push(c); const k=[...e.m].filter(x=>x===c).length;
   if(k){ gagner(p,10*k); e.x=`${n} : ${c.toUpperCase()} ✅ ×${k}`; if(this.trouve(e)){ gagner(p,40); return this.gagne(e,p); } }
   else { e.err++; e.x=`${n} : ${c.toUpperCase()} ❌`; if(e.err>=7) return this.perd(e); }
   return this.suivant(e); }
  if(typeof a.x==='string'){ const w=N(a.x).slice(0,20); if(!w) return;
   if(w===e.m){ const r=[...e.m].filter(c=>!e.g.includes(c)).length; gagner(p,40+10*r); e.g=[...new Set([...e.g,...e.m])]; return this.gagne(e,p); }
   e.err=Math.min(7,e.err+2); e.x=`${n} tente ${MAJ(w)} : raté, 2 vies perdues`; if(e.err>=7) return this.perd(e); this.suivant(e); } },
 fin(e){ if(S.p==='choix'){ e.m=e.ch[0]; this.go(e); } else if(S.p==='jeu'){ e.err++; e.x=esc(S.j[e.q[e.t]]?.n||'?')+' a trop attendu ⏰'; if(e.err>=7) this.perd(e); else this.suivant(e); } else this.manche(e); },
 vue(e){ const t=pc(`Manche ${e.i+1} sur ${e.o.length} · le bourreau : ${nom(e.b)}`);
  if(S.p==='choix') return {t,b:e.b===moi?h2('Choisis le mot à faire deviner')+`<div class="choix">${e.ch.map((m,i)=>bt({c:i},MAJ(m))).join('')}</div>`:h2(nom(e.b)+' choisit un mot… 🤫')};
  const fini=S.p==='res', mot=[...e.m].map(c=>fini||e.g.includes(c)?c:'_');
  const haut=`<div class="b5big" style="font-size:3rem">${VISAGE[e.err]}</div>${pc('❤️'.repeat(7-e.err)+'🖤'.repeat(e.err))}${tuiles(mot)}`;
  if(fini) return {t,a:haut,b:h2(e.res==='gagne'?`🎉 Trouvé par ${nom(e.w)} !`:`💀 Perdu ! ${nom(e.b)} gagne 100 points`)};
  const moiJ=e.q[e.t]===moi;
  return {t,a:haut,b:pc(e.x||'&nbsp;')+h2(moiJ?'À toi : une lettre, ou le mot entier !':e.b===moi?'Tu es le bourreau, croise les doigts 🤞':'Au tour de '+nom(e.q[e.t])),
   c:grille(7,[...ABC].map((c,i)=>bt({l:i},c.toUpperCase(),e.g.includes(c)?(e.m.includes(c)?'bon':'faux'):'',!moiJ||e.g.includes(c))),'--ft:1.15rem;max-width:420px'),o:moiJ?saisie('Le mot entier (2 vies si raté)…',20):''}; }};

/* ---------- 5 et 6. Tour par tour : la chaîne et l'escalier ---------- */
function tourMots(o){ return {ico:o.ico,nom:o.nom,txt:o.txt,
 init(e){ e.o=melange(actifs()); e.v={}; for(const p of e.o) e.v[p]=o.vies; e.u=[]; e.der=''; e.n=0; e.t=-1; e.ms={}; e.h=[]; e.surv=[]; this.suivant(e); },
 vivants(e){ return e.o.filter(p=>e.v[p]>0&&la(p)); },
 suivant(e){ const v=this.vivants(e); if(v.length<2||e.n>=o.max) return this.bilan(e); let k=0; do e.t=(e.t+1)%e.o.length; while(!(e.v[e.o[e.t]]>0&&la(e.o[e.t]))&&++k<50); o.regle(e); phase('tour',o.duree(e)); },
 bilan(e){ const v=this.vivants(e); e.surv=v; for(const p of v) gagner(p,v.length===1?100:40); phase('res',6000); },
 action(e,p,a){ const q=e.o[e.t];
  if(S.p==='vote'){ if(p===e.dv.p||!la(p)||![0,1].includes(a.v)||e.dv.o[p]!==undefined) return; e.dv.o[p]=a.v; if(actifs().every(i=>i===e.dv.p||e.dv.o[i]!==undefined)) this.verdict(e); return; }
  if(S.p!=='tour'||p!==q||typeof a.x!=='string') return; const w=N(a.x).slice(0,25); if(!w) return;
  const err=o.erreur(e,w)||(e.u.includes(w)?'déjà dit dans cette partie':''); if(err) return mes(e,p,'❌ '+MAJ(w)+' : '+err);
  if(!connu(w)){ e.dv={p,m:w,o:{},reste:Math.max(5000,S.fin-Date.now())}; return phase('vote',8000); }
  this.bon(e,p,w); },
 verdict(e){ const v=Object.values(e.dv.o); if(v.filter(x=>x===0).length<=v.filter(x=>x===1).length) this.bon(e,e.dv.p,e.dv.m); else { mes(e,e.dv.p,'❌ '+MAJ(e.dv.m)+' : refusé par les autres, trouve autre chose !'); phase('tour',e.dv.reste); } },
 bon(e,p,w){ e.u.push(w); e.der=w; e.n++; gagner(p,10+2*w.length); e.h=[[p,w],...e.h].slice(0,6); e.ms={}; this.suivant(e); },
 fin(e){ if(S.p==='vote') return this.verdict(e); if(S.p==='res') return terminer(); const p=e.o[e.t]; e.v[p]=Math.max(0,e.v[p]-1); e.h=[[p,''],...e.h].slice(0,6); e.ms={}; this.suivant(e); },
 vue(e){ const vies=e.o.map(i=>rang(nom(i)+(e.o[e.t]===i&&S.p!=='res'?' 👈':''),e.v[i]>0?'❤️'.repeat(e.v[i]):'💀')).join(''), hist=e.h.map(([p,w])=>rang(nom(p),w?MAJ(w):'⏰ trop tard')).join('');
  if(S.p==='res') return {a:h2(e.surv.length===1?`🏆 ${nom(e.surv[0])} reste seul en vie !`:'Fin de la partie : bravo aux survivants !'),b:vies,d:pc(e.u.length+' mots trouvés ensemble')};
  if(S.p==='vote'){ const d=e.dv; return {a:h2(`${nom(d.p)} propose <b>${MAJ(d.m)}</b>`)+pc('Mon dico ne le connaît pas. Ce mot existe ?'),b:d.p===moi?pc('Les autres votent…'):d.o[moi]!==undefined?pc('Vote envoyé'):`<div class="choix">${bt({v:1},'✅ Il existe','bon')}${bt({v:0},'❌ N’importe quoi','faux')}</div>`,d:vies}; }
  const q=e.o[e.t], ici=q===moi;
  return {a:`<div class="carte centre"><p>${ici?'À toi !':'Au tour de '+nom(q)}</p><h2>${e.rg.txt}</h2>${e.der?`<p>Dernier mot : <b>${MAJ(e.der)}</b></p>`:''}</div>`,o:ici?saisie('Ton mot…',25):'',d:monMes(e),b:vies,f:hist?'<div class="b5hist">'+hist+'</div>':''}; }}; }
const OES={ico:'🪜',nom:'L’escalier',txt:'Chaque tour, les mots ont une lettre de plus',vies:2,max:40,
 duree:()=>25000,
 regle(e){ const v=Math.max(2,e.o.filter(p=>e.v[p]>0&&la(p)).length), n=Math.min(10,3+Math.floor(e.n/v)), c=[...'abcdefgilmnoprstv'].filter(l=>(PAR_L[n]||[]).filter(w=>w[0]===l&&!e.u.includes(w)).length>=4), l=pif(c.length?c:['p']);
  e.rg={l,n,txt:`Un mot de <b class="b5j">${n} lettres</b> qui commence par <b class="b5j">${l.toUpperCase()}</b>`}; },
 erreur:(e,w)=>w.length!==e.rg.n?`il faut exactement ${e.rg.n} lettres (tu en as ${w.length})`:w[0]!==e.rg.l?'doit commencer par '+e.rg.l.toUpperCase():''};
const robotTour=o=>(e,c,t)=>{ if(S.p==='vote'){ if(e.dv.p!==moi&&e.dv.o[moi]===undefined&&t>1500) return {v:connu(e.dv.m)||ch(.6)?1:0}; return; }
 if(S.p!=='tour'||e.o[e.t]!==moi) return; c.a??=2500+hasard(7000); c.rate??=ch(.1); if(c.rate||t<c.a) return; c.a=t+3000;
 const l=DL.filter(w=>w[0]===e.rg.l&&!o.erreur(e,w)&&!e.u.includes(w)); return l.length?{x:pif(l)}:undefined; };

/* ---------- 7. Le mot interdit ---------- */
const coupe=t=>String(t).toLowerCase().replace(/œ/g,'oe').normalize('NFD').replace(/[\u0300-\u036f]/g,'').split(/[^a-z]+/).filter(Boolean);
const racine=f=>{ const w=N(f); return w.slice(0,Math.min(w.length,5)); };
const b5interdit={ico:'🤐',nom:'Le mot interdit',txt:'Fais deviner le mot par écrit… sans les mots interdits',
 init(e){ const a=melange(actifs()).slice(0,6); e.o=a.length<3?[...a,...a]:a; e.i=-1; e.sac=melange([...CARTES.keys()]); this.tour(e); },
 tour(e){ do e.i++; while(e.i<e.o.length&&!la(e.o[e.i])); if(e.i>=e.o.length||actifs().length<2) return terminer(); e.d=e.o[e.i]; e.tr=[]; this.carte(e); phase('jeu',60000); },
 carte(e){ if(!e.sac.length) e.sac=melange([...CARTES.keys()]); e.c=e.sac.pop(); e.ind=[]; e.f=[]; e.ms={}; },
 interdit(e,t){ const cx=CARTES[e.c], r=[cx.m,...cx.i].flatMap(coupe).map(racine); return coupe(t).find(m=>r.some(x=>m.startsWith(x))); },
 action(e,p,a){ if(S.p!=='jeu') return; const cx=CARTES[e.c];
  if(p===e.d){ if(a.saute){ e.tr.push([cx.m,null]); this.carte(e); return; } if(typeof a.x!=='string') return; const t=net(a.x,80); if(!t) return; const m=this.interdit(e,t); if(m) return mes(e,p,`❌ « ${esc(m)} » est interdit ! Reformule.`); e.ind=[...e.ind,t].slice(-8); mes(e,p,''); return; }
  if(typeof a.x!=='string') return; const w=N(a.x), bon=N(cx.m); if(!w) return;
  if(w===bon||w===bon+'s'||w===bon+'x'){ gagner(p,50); gagner(e.d,30); e.tr.push([cx.m,p]); this.carte(e); }
  else e.f=[...e.f,[p,net(a.x,30)]].slice(-5); },
 fin(e){ if(S.p==='jeu') phase('res',5000); else this.tour(e); },
 vue(e){ const cx=CARTES[e.c], t=pc(`Manche ${e.i+1} sur ${e.o.length} · ${nom(e.d)} fait deviner`), tr=e.tr.map(([m,p])=>rang(MAJ(m),p?'✅ '+nom(p):'⏭️ passé')).join('');
  if(S.p==='res') return {t,a:h2(`${e.tr.filter(x=>x[1]).length} mot(s) trouvé(s) !`),b:tr};
  const ind=e.ind.length?`<div class="carte">${e.ind.map(x=>`<p>💬 ${esc(x)}</p>`).join('')}</div>`:pc('Les indices de '+nom(e.d)+' vont arriver ici…');
  if(e.d===moi) return {t,a:`<div class="carte centre"><p>Fais deviner :</p><div class="b5big" style="font-size:2.2rem">${MAJ(cx.m)}</div><p>🚫 Interdit : <b>${cx.i.map(MAJ).join(' · ')}</b></p></div>`,o:saisie('Écris un indice…',80),b:monMes(e)+`<button class="large" data-a='{"saute":1}'>⏭️ Passer ce mot</button>`,d:ind,f:tr};
  return {t,a:h2('Devine le mot que '+nom(e.d)+' fait deviner !')+ind,o:saisie('C’est quoi ?',30),d:`<p class="b5hist">${e.f.map(([p,x])=>`<b>${nom(p)}</b> : ${esc(x)}`).join('<br>')}</p>`,f:tr}; }};

/* ---------- 8. Mots mêlés ---------- */
const G=9, DIRS=[[0,1],[1,0],[1,1],[-1,1],[0,-1],[-1,0],[-1,-1],[1,-1]];
function fabriquerGrille(th){ for(let n=0;n<40;n++){ const g=Array(G*G).fill(''), w=[];
  for(const m of melange(th.m)){ if(w.length>=8) break; for(let k=0;k<250;k++){ const [dy,dx]=DIRS[hasard(w.length<4?4:8)], y=hasard(G), x=hasard(G), ey=y+dy*(m.length-1), ex=x+dx*(m.length-1); if(ey<0||ey>=G||ex<0||ex>=G) continue;
    let ok=true; for(let i=0;i<m.length;i++){ const q=(y+dy*i)*G+x+dx*i; if(g[q]&&g[q]!==m[i]){ ok=false; break; } } if(!ok) continue;
    for(let i=0;i<m.length;i++) g[(y+dy*i)*G+x+dx*i]=m[i]; w.push({m,a:y*G+x,b:ey*G+ex,d:dy*G+dx}); break; } }
  if(w.length>=6) return {g:g.map(c=>c||POOL[hasard(POOL.length)]).join(''),w}; } return {g:'',w:[]}; }
const cases=w=>Array.from({length:w.m.length},(_,i)=>w.a+w.d*i);
const b5meles={ico:'🔎',nom:'Mots mêlés',txt:'La grille cache 8 mots : le premier qui les trouve marque',
 init(e){ e.th=melange([...THEMES.keys()]).slice(0,2); e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); const r=fabriquerGrille(THEMES[e.th[e.i]]); e.g=r.g; e.w=r.w; e.tr={}; e.ms={}; phase('go',120000); },
 action(e,p,a){ if(S.p!=='go'||!Number.isInteger(a.d)||!Number.isInteger(a.f)||a.d<0||a.f<0||a.d>=G*G||a.f>=G*G) return;
  const k=e.w.findIndex((w,i)=>e.tr[i]===undefined&&(w.a===a.d&&w.b===a.f||w.a===a.f&&w.b===a.d));
  if(k<0) return mes(e,p,'❌ Pas un mot de la liste, essaie encore'); e.tr[k]=p; gagner(p,30+5*e.w[k].m.length); mes(e,p,'✅ '+MAJ(e.w[k].m)+' !');
  if(Object.keys(e.tr).length===e.w.length) phase('res',5000); },
 local(x){ const L=ICI.me?.pas===S.pas?ICI.me:ICI.me={pas:S.pas,d:-1}, q=+x; if(!(q>=0&&q<G*G)) return; if(L.d<0) L.d=q; else if(L.d===q) L.d=-1; else { agir({d:L.d,f:q}); L.d=-1; } rendre(); },
 fin(e){ if(S.p==='go') phase('res',5000); else if(++e.i<2) this.tour(e); else terminer(); },
 vue(e){ const th=THEMES[e.th[e.i]], pris=new Set(Object.keys(e.tr).flatMap(k=>cases(e.w[k]))), fini=S.p==='res', tout=fini?new Set(e.w.flatMap(cases)):pris, L=ICI.me?.pas===S.pas?ICI.me:{d:-1};
  const liste=`<div class="b5l">${e.w.map((w,i)=>e.tr[i]!==undefined?`<s>${MAJ(w.m)}</s><small>${nom(e.tr[i])}</small>`:`<b>${fini?'❌ ':''}${MAJ(w.m)}</b>`).join('')}</div>`;
  return {t:pc(`Grille ${e.i+1} sur 2 · thème ${th.n}`),a:liste,b:`<div class="b5g">${grille(G,[...e.g].map((c,i)=>bxx(i,c.toUpperCase(),tout.has(i)?'b5ok':L.d===i?'sel':'',fini)),'--ft:1.05rem;max-width:min(430px,60dvh);gap:4px')}</div>`,d:fini?'':pc('Touche la première lettre d’un mot, puis la dernière.')+monMes(e)}; }};

/* ---------- 9. La définition ---------- */
const b5defin={ico:'📖',nom:'La définition',txt:'Les lettres se dévoilent : trouve le mot avant les autres',
 init(e){ e.q=tirerNeuf('B5DEF',DEFS.length,8); e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.ms={}; e.m=DEFS[e.q[e.i]][1]; e.ord=melange([...Array(e.m.length).keys()]); phase('q',30000); },
 vus(e){ return Math.min(e.m.length-1,Math.max(0,Math.floor(ecoule()/(24000/e.m.length)))); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]||typeof a.x!=='string') return; const w=N(a.x); if(!w) return;
  if(DEFS[e.q[e.i]].slice(1).includes(w)){ const k=this.vus(e); e.r[p]=Math.round(30+70*(e.m.length-k)/e.m.length); gagner(p,e.r[p]); if(tous(e.r)) phase('rep',4000); }
  else mes(e,p,'❌ '+MAJ(w)+', non…'); },
 fin(e){ if(S.p==='q') phase('rep',4000); else if(++e.i<8) this.tour(e); else terminer(); },
 vue(e){ const d=DEFS[e.q[e.i]], rep=S.p==='rep', k=rep?e.m.length:this.vus(e), v=e.ord.slice(0,k);
  return {t:pc(`${e.i+1} sur 8 · ${e.m.length} lettres`),a:`<div class="carte centre"><h2>${d[0]}</h2></div>`,b:tuiles([...e.m].map((c,i)=>v.includes(i)?c:' '),false,rep?null:v),
   o:rep?'':e.r[moi]?h2('✅ Trouvé ! +'+e.r[moi]):saisie('Le mot…',25),d:(rep?'':monMes(e))+S.ordre.filter(i=>e.r[i]).map(i=>rang(nom(i),'✅ +'+e.r[i])).join('')}; }};

/* ---------- 11. Vrai mot ou faux mot ---------- */
const b5vraimot={ico:'🧐',nom:'Vrai mot ou mot bidon ?',txt:'Ce mot bizarre existe-t-il vraiment ?',
 init(e){ const v=tirerNeuf('B5VRAI',VRAIS.length,5).map(k=>[1,k]), f=tirerNeuf('B5FAUX',FAUX.length,5).map(k=>[0,k]); e.l=melange([...v,...f]); e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; phase('q',10000); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||![0,1].includes(a.c)) return; e.r[p]=a.c; if(a.c===e.l[e.i][0]){ e.w[p]=Math.round(40+60*reste()); gagner(p,e.w[p]); } if(tous(e.r)) phase('rep',4500); },
 fin(e){ if(S.p==='q') phase('rep',4500); else if(++e.i<e.l.length) this.tour(e); else terminer(); },
 vue(e){ const [v,k]=e.l[e.i], m=v?VRAIS[k][0]:FAUX[k], rep=S.p==='rep', mi=e.r[moi];
  return {t:pc(`${e.i+1} sur ${e.l.length}`),a:`<div class="carte centre"><p>Ce mot existe-t-il ?</p><div class="b5big" style="font-size:clamp(1.8rem,9vw,3rem)">${MAJ(m)}</div>${rep?`<h2>${v?'✅ Il existe : '+esc(VRAIS[k][1]):'❌ Mot inventé de toutes pièces !'}</h2>`:''}</div>`,
   b:`<div class="choix">${bt({c:1},'✅ Il existe',rep&&v?'bon':mi===1?(rep?'faux':'sel'):'',rep||mi!==undefined)}${bt({c:0},'❌ Bidon',rep&&!v?'bon':mi===0?(rep?'faux':'sel'):'',rep||mi!==undefined)}</div>`,
   d:rep?S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+e.w[i]:'❌')).join(''):pc(Object.keys(e.r).length+' sur '+actifs().length+' ont répondu')}; }};

/* ---------- 13. Avant ou après ? ---------- */
const b5avant={ico:'↕️',nom:'Avant ou après ?',txt:'Trouve le mot secret : il est avant ou après le tien dans le dico',
 init(e){ e.o=melange(actifs()); e.i=0; e.t=-1; e.sac=melange(DL.filter(w=>w.length>=5&&w.length<=8)).slice(0,2); this.mot(e); },
 mot(e){ e.s=e.sac[e.i]; e.lo=''; e.hi=''; e.h=[]; e.w=null; e.ms={}; this.suivant(e); },
 suivant(e){ if(actifs().length<2) return terminer(); if(e.h.length>=30) return phase('res',6000); let k=0; do e.t=(e.t+1)%e.o.length; while(!la(e.o[e.t])&&++k<30); phase('tour',20000); },
 indice(e){ const n=e.h.length, s=e.s; return n>=18?`${s.length} lettres, commence par <b>${s.slice(0,2).toUpperCase()}</b>`:n>=12?`${s.length} lettres, commence par <b>${s[0].toUpperCase()}</b>`:n>=6?`${s.length} lettres`:''; },
 action(e,p,a){ if(S.p!=='tour'||p!==e.o[e.t]||typeof a.x!=='string') return; const w=N(a.x).slice(0,25); if(w.length<2) return;
  if(w===e.s||w===e.s+'s'){ e.w=p; gagner(p,Math.max(60,150-4*e.h.length)); e.h.unshift([p,e.s,2]); return phase('res',6000); }
  if(!connu(w)) return mes(e,p,'❌ '+MAJ(w)+' n’est pas dans mon dico, essaie un autre mot'); if(e.h.some(h=>h[1]===w)) return mes(e,p,'❌ Déjà proposé');
  const apres=w<e.s; if(apres&&(!e.lo||w>e.lo)) e.lo=w; if(!apres&&(!e.hi||w<e.hi)) e.hi=w; e.h.unshift([p,w,apres?1:0]); gagner(p,5); e.ms={}; this.suivant(e); },
 fin(e){ if(S.p==='tour') this.suivant(e); else if(++e.i<e.sac.length) this.mot(e); else terminer(); },
 vue(e){ const t=pc(`Mot secret ${e.i+1} sur ${e.sac.length}`), zone=`<div class="carte centre"><p>Le mot secret est…</p><h2>${e.lo&&e.hi?`entre <b class="b5j">${MAJ(e.lo)}</b> et <b class="b5j">${MAJ(e.hi)}</b>`:e.lo?`après <b class="b5j">${MAJ(e.lo)}</b>`:e.hi?`avant <b class="b5j">${MAJ(e.hi)}</b>`:'quelque part dans le dico 📚'}</h2>${this.indice(e)?`<p>Indice : ${this.indice(e)}</p>`:''}</div>`,
   hist=e.h.slice(0,8).map(([p,w,d])=>rang(nom(p)+' : '+MAJ(w),d===2?'🎯':d?'le secret est après ⬇️':'le secret est avant ⬆️')).join('');
  if(S.p==='res') return {t,a:h2(e.w?`🎯 ${nom(e.w)} a trouvé : ${MAJ(e.s)} !`:`Personne n’a trouvé : c’était ${MAJ(e.s)}`),b:hist};
  const ici=e.o[e.t]===moi; return {t,a:zone,b:h2(ici?'À toi : propose un mot !':'Au tour de '+nom(e.o[e.t]))+pc('Chacun son tour propose un mot du dico : on vous dit si le mot secret vient avant ou après dans l’ordre alphabétique. Resserrez l’étau !'),o:ici?saisie('Un mot du dico…',25):'',d:monMes(e)+hist}; }};

/* ---------- 15. À l'envers ---------- */
const envers=w=>[...w].reverse().join('');
const prendreL=n=>pif(PAR_L[n]||PAR_L[Math.min(12,Math.max(5,n))]||DL);
const b5envers={ico:'🔁',nom:'À l’envers',txt:'Écris le mot à l’envers, de plus en plus long',
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.m=prendreL(5+e.i); e.r={}; e.ms={}; phase('q',20000); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]||typeof a.x!=='string') return; const w=N(a.x); if(!w) return; if(w===envers(e.m)){ e.r[p]=Math.round(40+60*reste()); gagner(p,e.r[p]); if(tous(e.r)) phase('rep',3000); } else mes(e,p,'❌ '+MAJ(w)+' : relis bien !'); },
 fin(e){ if(S.p==='q') phase('rep',3000); else if(++e.i<8) this.tour(e); else terminer(); },
 vue(e){ const rep=S.p==='rep'; return {t:pc(`${e.i+1} sur 8 · ${e.m.length} lettres`),a:`<div class="carte centre"><p>Écris ce mot à l’envers :</p><div class="b5big" style="font-size:clamp(1.8rem,9vw,3.2rem)">${MAJ(e.m)}</div>${rep?`<h2>➡️ ${MAJ(envers(e.m))}</h2>`:''}</div>`,
  o:rep?'':e.r[moi]?h2('✅ Bravo ! +'+e.r[moi]):saisie('À l’envers…',20),d:(rep?'':monMes(e))+S.ordre.filter(i=>e.r[i]).map(i=>rang(nom(i),'✅ +'+e.r[i])).join('')}; }};

/* ---------- 16. Lecture flash ---------- */
const PAS_F=380;
const b5flash={ico:'⚡',nom:'Lecture flash',txt:'Le mot défile lettre par lettre, très vite : retiens-le !',
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.m=prendreL(Math.min(12,5+e.i)); e.r={}; phase('voir',e.m.length*PAS_F+1800); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||typeof a.x!=='string') return; const w=N(a.x).slice(0,20); if(!w) return; e.r[p]=w; if(w===e.m) gagner(p,30+8*e.m.length); if(tous(e.r)) phase('rep',3500); },
 fin(e){ if(S.p==='voir') phase('q',15000); else if(S.p==='q') phase('rep',3500); else if(++e.i<8) this.tour(e); else terminer(); },
 vue(e){ const t=pc(`${e.i+1} sur 8 · ${e.m.length} lettres`);
  if(S.p==='voir'){ const k=Math.floor((ecoule()-1000)/PAS_F); return {t,a:`<div class="carte centre" style="min-height:170px;display:grid;place-content:center"><div class="b5big" style="font-size:clamp(4rem,22vw,7rem)">${k<0?'👀':k<e.m.length?esc(e.m[k].toUpperCase()):'❓'}</div></div>`,b:pc(k<0?'Prépare-toi…':'Lis bien !')}; }
  if(S.p==='q') return {t,a:h2('C’était quel mot ?'),o:e.r[moi]===undefined?saisie('Le mot…',20):pc('Réponse envoyée, on attend les autres…')};
  return {t,a:h2('C’était <b class="b5j">'+MAJ(e.m)+'</b>'),b:S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i)+' : '+MAJ(e.r[i]),e.r[i]===e.m?'✅ +'+(30+8*e.m.length):'❌')).join('')}; }};
setInterval(()=>{ if(S?.jeu==='b5flash'&&S.p==='voir'&&!robot) rendre(); },60);

/* ---------- 17. Syllabes en vrac ---------- */
const b5syll={ico:'🧩',nom:'Syllabes en vrac',txt:'Deux mots coupés en morceaux : recolle-les',
 init(e){ e.q=tirerNeuf('B5SYL',SYL.length,12); e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.m=[SYL[e.q[2*e.i]],SYL[e.q[2*e.i+1]]]; e.s=melange([...e.m[0].split('-'),...e.m[1].split('-')]); e.r={}; e.pr=[0,0]; e.ms={}; phase('q',35000); },
 action(e,p,a){ if(S.p!=='q'||!Array.isArray(a.m)||!a.m.length||a.m.length>e.s.length) return; const l=a.m; if(new Set(l).size!==l.length||!l.every(i=>Number.isInteger(i)&&i>=0&&i<e.s.length)) return;
  const j=l.map(i=>e.s[i]).join(''), k=[0,1].find(k=>e.m[k].replace(/-/g,'')===j&&!(e.r[p]||[]).includes(k)); if(k===undefined) return mes(e,p,'❌ Ce n’est pas un des deux mots');
  (e.r[p]??=[]).push(k); gagner(p,e.pr[k]++?35:60); mes(e,p,'✅ '+esc(j.toUpperCase())); if(actifs().every(i=>(e.r[i]||[]).length>=2)) phase('rep',4000); },
 local(x){ const L=ICI.sy?.pas===S.pas?ICI.sy:ICI.sy={pas:S.pas,l:[]}; if(x==='ok'){ if(L.l.length) agir({m:L.l}); L.l=[]; } else if(x==='del') L.l=[]; else { const i=+x; if(!(i>=0&&i<S.e.s.length)) return; const k=L.l.indexOf(i); if(k>=0) L.l.splice(k,1); else L.l.push(i); } rendre(); },
 fin(e){ if(S.p==='q') phase('rep',4000); else if(++e.i<6) this.tour(e); else terminer(); },
 vue(e){ const t=pc(`Manche ${e.i+1} sur 6`), f=e.r[moi]||[];
  if(S.p==='rep') return {t,a:h2(e.m.map(m=>esc(m.replace(/-/g,'').toUpperCase())).join(' + ')),b:S.ordre.filter(i=>e.r[i]).map(i=>rang(nom(i),'🧩 '+e.r[i].length+' sur 2')).join('')||pc('Personne n’a trouvé !')};
  if(f.length>=2) return {t,a:h2('✅ Les deux trouvés !'),b:pc(f.map(k=>esc(e.m[k].replace(/-/g,'').toUpperCase())).join(' · '))};
  const L=ICI.sy?.pas===S.pas?ICI.sy:{l:[]};
  return {t,a:`<div class="carte centre"><p>Ton mot :</p><div class="b5big" style="font-size:clamp(1.6rem,8vw,2.6rem)">${L.l.length?esc(L.l.map(i=>e.s[i]).join('').toUpperCase()):'…'}</div></div>`,
   b:`<div class="liste" style="grid-template-columns:repeat(auto-fill,minmax(90px,1fr))">${e.s.map((s,i)=>bxx(i,esc(s.toUpperCase()),L.l.includes(i)?'sel':'')).join('')}</div><div class="choix">${bxx('del','↩️ Effacer')}${bxx('ok','✅ Valider','pri')}</div>`,
   d:monMes(e)+pc(f.length?'Trouvé : '+esc(e.m[f[0]].replace(/-/g,'').toUpperCase())+' · encore un !':'Deux mots sont cachés dans ces morceaux : touche-les dans l’ordre pour recoller un mot, puis valide.')}; }};

/* ---------- 18. Mot sous contrainte ---------- */
const U=x=>esc(String(x).toUpperCase());
const CONTR=[
 {gen:()=>[pif('bcdfgmprst'),pif('eslrtn')],t:([a,b])=>`Commence par <b>${U(a)}</b> et finit par <b>${U(b)}</b>`,f:([a,b],w)=>w[0]===a&&w.at(-1)===b},
 {gen:()=>[pif('zjkxvhwyq')],t:([a])=>`Contient la lettre <b>${U(a)}</b>`,f:([a],w)=>w.includes(a)},
 {gen:()=>[6+hasard(3),pif('bcmprstfl')],t:([n,a])=>`Exactement <b>${n} lettres</b> et commence par <b>${U(a)}</b>`,f:([n,a],w)=>w.length===n&&w[0]===a},
 {gen:()=>[pif('eaio'),6+hasard(2)],t:([a,n])=>`Au moins <b>${n} lettres</b>, sans aucun <b>${U(a)}</b>`,f:([a,n],w)=>w.length>=n&&!w.includes(a)},
 {gen:()=>[pif('eaoirt')],t:([a])=>`Au moins <b>deux ${U(a)}</b>`,f:([a],w)=>[...w].filter(x=>x===a).length>=2},
 {gen:()=>[pif(['tion','ette','eur','age','ille','oir','ment','ure','eau','on','ier','ine'])],t:([s])=>`Finit par <b>${U(s)}</b>`,f:([s],w)=>w.endsWith(s)&&w.length>s.length},
 {gen:()=>[pif(['ch','tr','pr','gr','bl','cr','fr','pl','br','gl','ma','po','ca','re','de','mo'])],t:([s])=>`Commence par <b>${U(s)}</b>`,f:([s],w)=>w.startsWith(s)},
 {gen:()=>[pif(['ou','oi','an','in','on','ai','eu','au','ch','gn'])],t:([s])=>`Contient <b>${U(s)}</b> et au moins 6 lettres`,f:([s],w)=>w.includes(s)&&w.length>=6},
 {gen:()=>[pif('aeiou')],t:([a])=>`Au moins 5 lettres, et la seule voyelle est <b>${U(a)}</b>`,f:([a],w)=>w.length>=5&&w.includes(a)&&[...w].every(x=>!'aeiouy'.includes(x)||x===a)},
 {gen:()=>[pif('aeiou'),pif('rlnst')],t:([b,a])=>`Deuxième lettre <b>${U(b)}</b>, dernière lettre <b>${U(a)}</b>`,f:([b,a],w)=>w.length>=3&&w[1]===b&&w.at(-1)===a}];
const solutions=cp=>DL.filter(w=>CONTR[cp.g].f(cp.p,w));
const b5contr={ico:'🎯',nom:'Mot sous contrainte',txt:'Un défi par manche : un max de mots qui le respectent',
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.cp={g:1,p:['z']}; for(let k=0;k<60;k++){ const g=hasard(CONTR.length), p=CONTR[g].gen(), n=solutions({g,p}).length; if(n>=6&&n<500){ e.cp={g,p}; break; } } e.r={}; e.ms={}; e.dt=[]; e.w={}; e.ex=[]; phase('go',45000); },
 action(e,p,a){ if(S.p==='doute'){ if(voteDoute(e,p,a)) this.res(e); return; } if(S.p!=='go'||typeof a.x!=='string') return; const w=N(a.x).slice(0,25), l=e.r[p]??=[]; if(w.length<2) return;
  if(!CONTR[e.cp.g].f(e.cp.p,w)) return mes(e,p,'❌ '+MAJ(w)+' ne respecte pas la règle'); if(l.includes(w)) return mes(e,p,'❌ Déjà dans ta liste'); if(l.length>=25) return mes(e,p,'Liste pleine, bravo !');
  l.push(w); mes(e,p,'✅ '+MAJ(w)+(connu(w)?'':' (les autres valideront)')); },
 apres(e){ if(preparerDoute(e,Object.entries(e.r).flatMap(([p,l])=>l.map(w=>[p,w])))) phase('doute',18000); else this.res(e); },
 res(e){ const n={}; for(const l of Object.values(e.r)) for(const w of l) if(valide(e,w)) n[w]=(n[w]||0)+1; e.w={}; for(const [p,l] of Object.entries(e.r)){ e.w[p]=l.filter(w=>valide(e,w)).reduce((s,w)=>s+(n[w]===1?20:8)+w.length,0); gagner(p,e.w[p]); }
  e.ex=melange(solutions(e.cp).filter(w=>!n[w])).slice(0,4); phase('res',8000); },
 fin(e){ if(S.p==='go') this.apres(e); else if(S.p==='doute') this.res(e); else if(++e.i<4) this.tour(e); else terminer(); },
 vue(e){ const t=pc(`Manche ${e.i+1} sur 4 · mot rien qu’à toi : 20 points, mot partagé : 8`), r=`<div class="carte centre"><h2>${CONTR[e.cp.g].t(e.cp.p)}</h2></div>`;
  if(S.p==='doute') return {t,...vueDoute(e)};
  if(S.p==='res') return {t,a:r,b:S.ordre.filter(i=>e.r[i]).sort((x,y)=>(e.w[y]||0)-(e.w[x]||0)).map(i=>rang(nom(i)+' : '+e.r[i].map(w=>valide(e,w)?MAJ(w):'<s>'+MAJ(w)+'</s>').join(', '),'+'+(e.w[i]||0))).join(''),d:e.ex.length?pc('Personne n’a pensé à : '+e.ex.map(MAJ).join(', ')):''};
  const l=e.r[moi]||[]; return {t,a:r,o:saisie('Un mot…',25),d:monMes(e)+pc(l.length?'Tes mots : '+l.map(MAJ).join(', '):'Envoie autant de mots que tu veux !')}; }};

/* ---------- 19. Invente le mot ---------- */
const SYL_R=[['bla','fri','glou','zou','pata','mira','chu','scro','tchi','flu','gri','pou'],['ti','bou','fla','gnou','mi','zi','ra','clo','pi'],['ette','ade','ouille','isme','ard','ophobie','ance','tude','asse','ite']];
const b5invente={ico:'💡',nom:'Invente le mot',txt:'Le français a des trous : invente le mot qui manque',
 init(e){ e.q=tirerNeuf('B5INV',INV.length,4); e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.v={}; e.l=[]; e.w={}; phase('ecrit',50000); },
 action(e,p,a){ if(S.p==='ecrit'){ if(e.r[p]!==undefined||typeof a.x!=='string') return; const t=net(a.x,30); if(!t) return; e.r[p]=t; if(tous(e.r)) this.vote(e); return; }
  if(S.p==='vote'){ if(e.v[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.l.length||e.l[a.c]===p) return; e.v[p]=a.c; if(actifs().every(i=>e.v[i]!==undefined||!e.l.some(x=>x!==i))) this.res(e); } },
 vote(e){ e.l=melange(Object.keys(e.r)); if(e.l.length<2) return this.res(e); phase('vote',25000); },
 res(e){ e.w={}; for(const c of Object.values(e.v)){ const x=e.l[c]; e.w[x]=(e.w[x]||0)+40; } const mx=Math.max(0,...Object.values(e.w)); for(const p in e.w){ if(e.w[p]===mx) e.w[p]+=20; gagner(p,e.w[p]); } phase('res',7000); },
 fin(e){ if(S.p==='ecrit') this.vote(e); else if(S.p==='vote') this.res(e); else if(++e.i<4) this.tour(e); else terminer(); },
 vue(e){ const t=pc(`${e.i+1} sur 4`)+`<div class="carte centre"><p>Il faudrait un mot pour…</p><h2>${esc(INV[e.q[e.i]])}</h2></div>`;
  if(S.p==='ecrit') return {t,a:pc('Invente un mot qui sonne bien et qui ferait rire : les autres voteront pour le meilleur.'),o:e.r[moi]===undefined?saisie('Ton mot inventé…',30):h2('✅ Envoyé'),d:pc(Object.keys(e.r).length+' sur '+actifs().length+' ont inventé')};
  if(S.p==='vote') return {t,a:h2('Le meilleur mot ?')+pc('Vote pour le mot inventé que tu préfères (pas le tien) !'),b:`<div class="liste">${e.l.map((x,i)=>bt({c:i},MAJ(e.r[x]),e.v[moi]===i?'sel':'',x===moi||e.v[moi]!==undefined)).join('')}</div>`};
  return {t,b:Object.keys(e.r).sort((x,y)=>(e.w[y]||0)-(e.w[x]||0)).map(x=>rang(MAJ(e.r[x])+' <small>'+nom(x)+'</small>','+'+(e.w[x]||0))).join('')}; }};

/* ---------- 5. Lettre fatale (tour par tour, bluff et élimination) ---------- */
const b5fantome={ico:'👻',nom:'Lettre fatale',txt:'Ajoute une lettre au mot en cours… sans jamais le terminer',
 init(e){ e.o=melange(actifs()); e.v={}; for(const p of e.o) e.v[p]=2; e.n=0; e.x=''; e.h=[]; e.surv=[]; e.ms={}; this.manche(e,e.o[0]); },
 vivants(e){ return e.o.filter(p=>e.v[p]>0&&la(p)); },
 manche(e,p){ if(this.vivants(e).length<2||e.n>=14) return this.bilan(e); e.n++; e.f=''; e.prev=null; e.dt0=null; e.pv=''; e.dv=null; e.h=[]; e.ms={};
  e.t=Math.max(0,e.o.indexOf(p)); if(e.v[e.o[e.t]]>0&&la(e.o[e.t])) phase('tour',15000); else this.avance(e); },
 avance(e){ let k=0; do e.t=(e.t+1)%e.o.length; while(!(e.v[e.o[e.t]]>0&&la(e.o[e.t]))&&++k<30); phase('tour',15000); },
 perd(e,p,pourquoi){ e.v[p]=Math.max(0,(e.v[p]||0)-1); e.x=`💥 ${nom(p)} ${pourquoi}`; e.der=p; for(const i of this.vivants(e)) if(i!==p) gagner(i,10); phase('perdu',5000); },
 bilan(e){ const v=this.vivants(e); e.surv=v; for(const p of e.o) if(e.v[p]>0) gagner(p,40*e.v[p]+(v.length===1?80:0)); phase('res',6000); },
 action(e,p,a){
  if(S.p==='tour'){ if(p!==e.o[e.t]) return;
   if(a.d===1){ if(e.f.length>=2&&e.prev&&e.prev!==p&&la(e.prev)){ e.dt0=p; e.ms={}; phase('preuve',25000); } return; }
   if(!Number.isInteger(a.l)||a.l<0||a.l>=26) return; const c=ABC[a.l]; e.f+=c; e.prev=p; e.h=[[p,c],...e.h].slice(0,6);
   if(e.f.length>=4&&connu(e.f)) return this.perd(e,p,`a terminé le mot ${MAJ(e.f)} !`);
   if(e.f.length>=15) return this.perd(e,p,'a fait durer le mot beaucoup trop longtemps !');
   return this.avance(e); }
  if(S.p==='preuve'){ if(p!==e.prev||typeof a.x!=='string') return; const w=N(a.x).slice(0,25); if(!w) return;
   if(!w.startsWith(e.f)||w.length<=e.f.length) return mes(e,p,`❌ Ton mot doit commencer par ${MAJ(e.f)} et être plus long`);
   e.pv=w; if(connu(w)) return this.perd(e,e.dt0,`a douté à tort : ${MAJ(w)} existe bien !`);
   e.dv={o:{}}; return phase('vote',12000); }
  if(S.p==='vote'){ if(!e.dv||p===e.prev||!la(p)||![0,1].includes(a.v)||e.dv.o[p]!==undefined) return; e.dv.o[p]=a.v; if(actifs().every(i=>i===e.prev||e.dv.o[i]!==undefined)) this.verdict(e); } },
 verdict(e){ const v=Object.values(e.dv?.o||{}); if(v.filter(x=>x===1).length>=v.filter(x=>x===0).length) this.perd(e,e.dt0,`a douté à tort : ${MAJ(e.pv)} est accepté !`); else this.perd(e,e.prev,`bluffait : ${MAJ(e.pv)} est refusé !`); },
 fin(e){ if(S.p==='tour') return this.perd(e,e.o[e.t],'a trop attendu ⏰'); if(S.p==='preuve') return this.perd(e,e.prev,'n’a donné aucun mot : c’était du bluff !'); if(S.p==='vote') return this.verdict(e); if(S.p==='perdu') return this.manche(e,e.der); terminer(); },
 vue(e){ const vies=e.o.map(i=>rang(nom(i)+(S.p==='tour'&&e.o[e.t]===i?' 👈':''),e.v[i]>0?'❤️'.repeat(e.v[i]):'💀')).join('');
  if(S.p==='res') return {a:h2(e.surv.length===1?`🏆 ${nom(e.surv[0])} est le dernier survivant !`:'Fin de la partie : bravo aux survivants !'),b:vies};
  const frag=`<div class="carte centre"><p>Le mot en cours</p>${e.f?tuiles([...e.f]):'<h2>… vide : à toi la première lettre</h2>'}</div>`;
  if(S.p==='perdu') return {a:frag,b:h2(e.x),d:vies};
  if(S.p==='preuve') return {a:frag,b:h2(`🤨 ${nom(e.dt0)} doute !`)+pc(`${nom(e.prev)} doit écrire un vrai mot qui commence par <b>${MAJ(e.f)}</b>. S’il y arrive, ${nom(e.dt0)} perd une vie ; sinon, c’est lui.`),o:e.prev===moi?saisie('Ton mot qui commence par '+e.f.toUpperCase()+'…',25):'',d:monMes(e)+vies};
  if(S.p==='vote') return {a:frag,b:h2(`${nom(e.prev)} propose ${MAJ(e.pv)}`)+pc('Mon dico ne connaît pas ce mot. Il existe vraiment ? Égalité = accepté.'),c:e.prev===moi?pc('Les autres votent…'):e.dv?.o[moi]!==undefined?pc('Vote envoyé'):`<div class="choix">${bt({v:1},'✅ Il existe','bon')}${bt({v:0},'❌ Bidon','faux')}</div>`,d:vies};
  const ici=e.o[e.t]===moi, regle=pc('Chacun son tour ajoute une lettre à la fin. Celui qui termine un vrai mot de 4 lettres ou plus perd une vie. Si tu penses qu’aucun mot ne commence comme ça, dis « Je doute » : le joueur d’avant devra prouver son mot.');
  return {a:frag,b:h2(ici?'À toi : ajoute une lettre !':'Au tour de '+nom(e.o[e.t])),c:ici?grille(7,[...ABC].map((c,i)=>bt({l:i},c.toUpperCase())),'--ft:1.15rem;max-width:420px')+(e.f.length>=2&&e.prev&&e.prev!==moi?bt({d:1},'🤨 Je doute : aucun mot ne commence par '+MAJ(e.f)+' !','large faux'):''):'',d:regle+vies}; }};

/* ---------- 10. Le mot à plusieurs (coopération) ---------- */
const b5relais={ico:'🤝',nom:'Le mot à plusieurs',txt:'En équipe : chacun ses lettres secrètes, construisez ensemble le plus long mot',
 init(e){ e.o=melange(actifs()); e.i=0; e.tot=0; e.ok=[]; this.manche(e); },
 manche(e){ if(actifs().length<2) return terminer(); e.k={}; for(const p of e.o) e.k[p]=Array.from({length:4},()=>POOL[hasard(POOL.length)]); e.f=''; e.pa=0; e.x=''; e.t=e.i%e.o.length; e.dt=[]; e.res=''; e.ms={}; if(la(e.o[e.t])) phase('tour',15000); else this.avance(e); },
 avance(e){ let k=0; do e.t=(e.t+1)%e.o.length; while(!(la(e.o[e.t])&&e.k[e.o[e.t]])&&++k<30); phase('tour',15000); },
 passe(e,p,quoi){ e.pa++; e.x=nom(p)+' '+quoi; if(e.pa>=actifs().length) return this.cloture(e); this.avance(e); },
 cloture(e){ if(e.f.length>=3&&preparerDoute(e,[[e.o[e.t],e.f]])) return phase('doute',12000); this.compte(e); },
 compte(e){ const w=e.f, bon=w.length>=3&&valide(e,w); if(bon){ const g=w.length*12+(w.length>=6?30:0); e.tot+=g; e.ok.push(w); for(const p of actifs()) gagner(p,g); e.res=`🎉 ${MAJ(w)} : +${g} points pour toute l’équipe !`; } else e.res=w?`😬 ${MAJ(w)} n’est pas un mot… 0 point cette manche`:'😬 Aucune lettre posée'; phase('res',6000); },
 action(e,p,a){ if(S.p==='doute'){ if(voteDoute(e,p,a)) this.compte(e); return; }
  if(S.p!=='tour'||p!==e.o[e.t]||!e.k[p]) return;
  if(a.pas===1) return this.passe(e,p,'passe son tour');
  if(a.ok===1){ if(e.f.length<3) return; e.x=nom(p)+' valide le mot'; return this.cloture(e); }
  if(!Number.isInteger(a.l)||a.l<0||a.l>=e.k[p].length||![0,1].includes(a.c)||e.f.length>=14) return;
  const c=e.k[p][a.l]; e.f=a.c?e.f+c:c+e.f; e.k[p].splice(a.l,1); e.k[p].push(POOL[hasard(POOL.length)]); e.pa=0; gagner(p,3); e.x=`${nom(p)} pose ${c.toUpperCase()} ${a.c?'à la fin':'au début'}`; this.avance(e); },
 fin(e){ if(S.p==='tour') return this.passe(e,e.o[e.t],'a laissé passer son tour ⏰'); if(S.p==='doute') return this.compte(e); if(++e.i<4) this.manche(e); else terminer(); },
 vue(e){ const t=pc(`Manche ${e.i+1} sur 4 · score de l’équipe : <b>${e.tot}</b>`), mot=`<div class="carte centre"><p>Le mot de l’équipe</p>${e.f?tuiles([...e.f]):'<h2>… encore vide</h2>'}</div>`;
  if(S.p==='doute') return {t,...vueDoute(e)};
  if(S.p==='res') return {t,a:mot,b:h2(e.res),d:e.ok.length?pc('Vos mots : '+e.ok.map(MAJ).join(', ')):''};
  const q=e.o[e.t], ici=q===moi, k=e.k[moi], regle=pc('Tout le monde gagne ensemble ! À ton tour, pose une de tes lettres secrètes au début ou à la fin du mot. Quand c’est un vrai mot, validez-le : 12 points par lettre pour chacun. Si personne ne peut plus rien poser, la manche se termine.');
  if(!k) return {t,a:mot,b:h2('Au tour de '+nom(q)),d:regle};
  const main=k.map(c=>c.toUpperCase());
  const jeu=ici?(e.f?grille(4,[...main.map((c,i)=>bt({l:i,c:0},'⬅️ '+c)),...main.map((c,i)=>bt({l:i,c:1},c+' ➡️'))],'--ft:1.1rem;max-width:380px'):grille(4,main.map((c,i)=>bt({l:i,c:1},c)),'--ft:1.3rem;max-width:380px'))+`<div class="choix">${e.f.length>=3?bt({ok:1},'✅ C’est un mot : on valide !','bon'):''}${bt({pas:1},'⏭️ Je passe')}</div>`:pc('Tes lettres secrètes')+tuiles(k);
  return {t,a:mot,b:pc(e.x||'&nbsp;')+h2(ici?(e.f?'À toi : une lettre devant ⬅️ ou derrière ➡️':'À toi : pose la première lettre'):'Au tour de '+nom(q)),c:jeu,d:regle}; }};

/* ---------- 14. Mots-sons (rébus à lire à voix haute) ---------- */
const SONS=[['chat + peau','chapeau'],['mou + thon','mouton'],['chat + tôt','chateau'],['chat + mot','chameau'],['riz + dos','rideau'],['bas + tôt','bateau'],['gars + tôt','gateau'],['la + pain','lapin'],['ça + pain','sapin'],['l’un + dit','lundi'],['chat + thon','chaton'],['bas + lait','balai'],['pou + lait','poulet'],['bout + thon','bouton'],['mare + tôt','marteau'],['table + eau','tableau'],['pain + seau','pinceau'],['serre + veau','cerveau'],['corps + beau','corbeau'],['drap + pot','drapeau'],['rat + tôt','rateau'],['rat + dos','radeau'],['ment + tôt','manteau'],['cou + tôt','couteau'],['sous + riz','souris'],['sous + pire','soupir'],['pie + rate','pirate'],['tas + pie','tapis'],['ça + vont','savon'],['scie + tronc','citron'],['daim + don','dindon'],['cas + dos','cadeau'],['scie + rot','sirop'],['la + va + beau','lavabo'],['dos + mie + nos','domino'],['pot + tôt','poteau'],['mer + scie','merci'],['car + thon','carton'],['ça + lu','salut'],['haie + toile','etoile'],['bas + long','ballon'],['drap + gond','dragon'],['chaud + son','chausson']];
const b5sons={ico:'🔊',nom:'Mots-sons',txt:'Lis les petits mots à voix haute : quel grand mot entends-tu ?',
 init(e){ e.q=tirerNeuf('B5SONS',SONS.length,10); e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.ms={}; phase('q',20000); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]||typeof a.x!=='string') return; const w=N(a.x), m=SONS[e.q[e.i]][1]; if(!w) return;
  if(w===m||w===m+'s'||w===m+'x'){ e.r[p]=Math.round(30+70*reste()); gagner(p,e.r[p]); if(tous(e.r)) phase('rep',3500); } else mes(e,p,'❌ '+MAJ(w)+' : non, relis à voix haute !'); },
 fin(e){ if(S.p==='q') phase('rep',3500); else if(++e.i<10) this.tour(e); else terminer(); },
 vue(e){ const [s,m]=SONS[e.q[e.i]], rep=S.p==='rep', ind=!rep&&ecoule()>9000?pc(`💡 ${m.length} lettres, commence par <b>${m[0].toUpperCase()}</b>`):'';
  return {t:pc(`${e.i+1} sur 10 · dis-le à voix haute, sans t’arrêter !`),a:`<div class="carte centre"><p>Ça donne quel mot ?</p><div class="b5big" style="font-size:clamp(1.6rem,8vw,2.8rem)">🔊 ${MAJ(s)}</div>${rep?`<h2>➡️ ${MAJ(m)}</h2>`:ind}</div>`,
   o:rep?'':e.r[moi]?h2('✅ Bien entendu ! +'+e.r[moi]):saisie('Le mot que tu entends…',20),d:(rep?'':monMes(e))+S.ordre.filter(i=>e.r[i]).map(i=>rang(nom(i),'✅ +'+e.r[i])).join('')}; }};

/* ---------- 12. Le carré de lettres (plateau commun, tour par tour) ---------- */
const C5=5;
const voisins=q=>[q-C5,q+C5,q%C5?q-1:-1,q%C5<C5-1?q+1:-1].filter(x=>x>=0&&x<C5*C5);
function motsFaits(g,q){ const r=[], y=Math.floor(q/C5), x=q%C5;
 for(const [dy,dx] of [[0,1],[1,0]]){ let a=0, b=0; const at=k=>{ const yy=y+dy*k, xx=x+dx*k; return yy>=0&&yy<C5&&xx>=0&&xx<C5?g[yy*C5+xx]:''; };
  while(at(a-1)) a--; while(at(b+1)) b++;
  for(let i=a;i<=0;i++) for(let j=Math.max(0,i+2);j<=b;j++){ let w=''; for(let k=i;k<=j;k++) w+=at(k); if(connu(w)) r.push(w); } }
 return r; }
const gainCarre=l=>l.reduce((s,w)=>s+w.length*5,0);
const legalCarre=(g,q)=>q>=0&&q<C5*C5&&!g[q]&&(g.every(c=>!c)||voisins(q).some(v=>g[v]));
const b5carre={ico:'🟩',nom:'Le carré de lettres',txt:'Pose tes lettres sur le plateau commun et forme des mots dans tous les sens',
 init(e){ e.o=melange(actifs()); e.g=Array(C5*C5).fill(''); e.k={}; for(const p of e.o) e.k[p]=Array.from({length:5},()=>POOL[hasard(POOL.length)]); e.t=0; e.n=0; e.der=-1; e.x=''; e.mots=[]; e.ms={}; e.max=Math.min(24,Math.max(12,e.o.length*6)); if(la(e.o[0])) phase('tour',30000); else this.avance(e); },
 avance(e){ if(e.n>=e.max||e.g.every(c=>c)) return phase('res',7000); let k=0; do e.t=(e.t+1)%e.o.length; while(!la(e.o[e.t])&&++k<30); e.ms={}; phase('tour',30000); },
 action(e,p,a){ if(S.p!=='tour'||p!==e.o[e.t]||!e.k[p]) return; const n=nom(p);
  if(a.ech===1){ e.k[p]=Array.from({length:5},()=>POOL[hasard(POOL.length)]); e.x=n+' change toutes ses lettres'; e.n++; return this.avance(e); }
  if(!Number.isInteger(a.l)||!Number.isInteger(a.q)||a.l<0||a.l>=e.k[p].length) return; if(!legalCarre(e.g,a.q)) return mes(e,p,'❌ Case interdite : pose ta lettre sur une case vide qui touche une lettre déjà posée');
  const c=e.k[p][a.l]; e.g[a.q]=c; e.k[p].splice(a.l,1); e.k[p].push(POOL[hasard(POOL.length)]); e.der=a.q; e.n++;
  const l=motsFaits(e.g,a.q), pts=gainCarre(l); if(pts) gagner(p,pts); e.mots=[...l.map(w=>[p,w]),...e.mots].slice(0,8);
  e.x=`${n} pose ${c.toUpperCase()}`+(l.length?` : ${l.map(MAJ).join(', ')} → +${pts}`:''); this.avance(e); },
 local(x){ const L=ICI.ca?.pas===S.pas?ICI.ca:ICI.ca={pas:S.pas,l:-1}; const s=String(x);
  if(s[0]==='h'){ const i=+s.slice(1); L.l=L.l===i?-1:i; } else if(s[0]==='c'){ const q=+s.slice(1); if(L.l>=0){ agir({l:L.l,q}); L.l=-1; } } rendre(); },
 fin(e){ if(S.p==='tour'){ e.x=nom(e.o[e.t])+' a laissé passer son tour ⏰'; e.n++; return this.avance(e); } terminer(); },
 vue(e){ const q=e.o[e.t], ici=S.p==='tour'&&q===moi, L=ICI.ca?.pas===S.pas?ICI.ca:{l:-1}, k=e.k[moi];
  const plateau=grille(C5,e.g.map((c,i)=>bxx('c'+i,c?esc(c.toUpperCase()):'&nbsp;',i===e.der?'sel':c?'b5ok':ici&&L.l>=0&&legalCarre(e.g,i)?'b5li':'',!ici||!!c)),'--ft:1.5rem;max-width:min(360px,48dvh);gap:5px');
  const hist=e.mots.length?'<div class="b5hist">'+e.mots.map(([p,w])=>rang(nom(p),MAJ(w))).join('')+'</div>':'';
  if(S.p==='res') return {a:h2('Plateau terminé !'),b:`<div class="b5g">${plateau}</div>`,d:hist||pc('Aucun mot formé…')};
  const t=pc(`Coup ${Math.min(e.n+1,e.max)} sur ${e.max} · chaque mot du dico (3 lettres ou plus, de gauche à droite ou de haut en bas) rapporte 5 points par lettre`);
  const main=k?(ici?pc(L.l>=0?'Touche maintenant une case libre à côté d’une lettre':'1. Choisis une de tes lettres, 2. touche une case')+grille(5,k.map((c,i)=>bxx('h'+i,c.toUpperCase(),L.l===i?'sel':'')),'--ft:1.4rem;max-width:360px')+bt({ech:1},'🔄 Changer mes 5 lettres (je passe mon tour)','large'):pc('Tes lettres')+tuiles(k)):'';
  return {t,a:pc(e.x||'&nbsp;')+h2(ici?'À toi de poser une lettre !':'Au tour de '+nom(q)),b:`<div class="b5g">${plateau}</div>`,c:main,d:monMes(e)+hist}; }};

/* ---------- Enregistrement ---------- */
Object.assign(JEUX,{b5long,b5cher,b5enchere,b5pendu,b5fantome,b5escalier:tourMots(OES),b5interdit,b5meles,b5defin,b5relais,b5vraimot,b5carre,b5avant,b5sons,b5envers,b5flash,b5syll,b5contr,b5invente});

/* ---------- 20. Pioche et défausse (tour par tour, à main secrète) ---------- */
const b5pioche={ico:'🃏',nom:'Pioche et défausse',txt:'Chacun son tour : pioche, jette, et forme un mot de 6 lettres',
 init(e){ e.o=melange(actifs()); e.pi=melange([...'eeeeeeeeaaaaaiiiiioooonnnnnrrrrrssssstttttuuuulllldddcccmmmpppbbffggvvh']); e.m={}; for(const p of e.o) e.m[p]=e.pi.splice(0,6); e.de=[e.pi.pop()]; e.t=0; e.n=0; e.x=''; e.pr=null; e.g=null; phase('tour',25000); },
 piocher(e){ if(!e.pi.length){ e.pi=melange(e.de.slice(0,-1)); e.de=e.de.slice(-1); } return e.pi.pop()||'e'; },
 suivant(e){ if(++e.n>=e.o.length*10) return this.bilan(e); let k=0; do e.t=(e.t+1)%e.o.length; while(!la(e.o[e.t])&&++k<20); e.pr=null; phase('tour',25000); },
 bilan(e,g=null){ e.g=g; e.w={}; for(const p of e.o){ const b=meilleur(e.m[p]); e.w[p]=p===g?150:b.length*8; e.be??={}; e.be[p]=b; gagner(p,e.w[p]); } phase('res',7000); },
 action(e,p,a){ if(S.p!=='tour'||p!==e.o[e.t]||!e.m[p]) return; const n=esc(S.j[p].n);
  if(e.pr===null){ if(a.p===1){ e.pr=this.piocher(e); e.x=n+' pioche une lettre cachée'; } else if(a.p===2&&e.de.length){ e.pr=e.de.pop(); e.x=n+' prend le '+e.pr.toUpperCase()+' de la défausse'; } return; }
  if(Number.isInteger(a.j)&&a.j>=0&&a.j<=6){ const l=[...e.m[p],e.pr], j=l.splice(a.j,1)[0]; e.m[p]=l; e.de.push(j); e.x+=', jette '+j.toUpperCase(); e.pr=null; this.suivant(e); return; }
  if(typeof a.x==='string'){ const w=N(a.x); const l=[...e.m[p],e.pr]; if(w.length===6&&connu(w)){ for(let i=0;i<l.length;i++){ const r=[...l]; r.splice(i,1); if(peut(w,r)&&peut(r.join(''),[...w])){ e.m[p]=r; e.de.push(l[i]); e.mot=w; return this.bilan(e,p); } } }
   mes(e,p,'❌ '+MAJ(w)+' : il faut un mot du dico de 6 lettres avec 6 de tes 7 lettres'); } },
 fin(e){ if(S.p==='res') return terminer(); const p=e.o[e.t]; if(e.m[p]){ if(e.pr===null) e.pr=this.piocher(e); e.de.push(e.pr); e.x=esc(S.j[p]?.n||'?')+' a trop attendu ⏰'; e.pr=null; } this.suivant(e); },
 vue(e){ const q=e.o[e.t], ici=q===moi, m=e.m[moi], t=pc(`Tour ${Math.min(10,1+Math.floor(e.n/e.o.length))} sur 10 · le premier qui forme un mot de 6 lettres gagne`);
  if(S.p==='res') return {t,a:h2(e.g?`🏆 ${nom(e.g)} a formé ${MAJ(e.mot)} !`:'Fin des tours : on compte le plus long mot de chacun'),b:e.o.map(i=>rang(nom(i)+' : '+e.m[i].map(c=>c.toUpperCase()).join(' ')+(e.be?.[i]?' → '+MAJ(e.be[i]):''),'+'+(e.w[i]||0))).join('')};
  const dess=`<div class="tapis"><div><small>Pioche</small><br><b class="ens">${e.pi.length}</b></div><div><small>Défausse</small>${tuiles(e.de.length?[e.de.at(-1)]:[' '])}</div></div>`;
  if(!m) return {t,a:dess,b:h2('Au tour de '+nom(q))};
  if(!ici) return {t,a:dess+pc(e.x||'&nbsp;'),b:h2('Au tour de '+nom(q)),d:pc('Ta main')+tuiles(m)};
  if(e.pr===null) return {t,a:dess+pc(e.x||'&nbsp;'),b:h2('À toi : pioche !'),c:`<div class="choix">${bt({p:1},'🂠 Pioche cachée')}${bt({p:2},'♻️ Prendre '+(e.de.length?e.de.at(-1).toUpperCase():''),'',!e.de.length)}</div>`,d:pc('Ta main')+tuiles(m)};
  const l=[...m,e.pr]; return {t,a:dess,b:h2('Jette une lettre… ou annonce ton mot de 6 lettres !'),c:grille(7,l.map((c,i)=>bt({j:i},c.toUpperCase(),i===6?'sel':'')),'--ft:1.3rem;max-width:420px'),o:saisie('Mon mot de 6 lettres !',6),d:monMes(e)+pc('Touche une lettre pour la jeter (la nouvelle est encadrée)')}; }};
JEUX.b5pioche=b5pioche;

/* ---------- Les cerveaux du robot ---------- */
const robotFormer=(l,c,t,deb,lg)=>{ c.a??=deb+hasard(lg); if(t<c.a||c.fait) return; c.fait=1; const f=formables(l).filter(w=>w.length>=3).sort((a,b)=>b.length-a.length); if(!f.length) return; return {x:f[Math.min(f.length-1,hasard(Math.ceil(f.length/3)))]}; };
Object.assign(CERVEAU,{
 b5long(e,c,t){ if(S.p==='doute') return robotDoute(e); if(S.p==='go'&&!e.r[moi]) return robotFormer(e.l,c,t,8000,22000); },
 b5cher(e,c,t){ if(S.p==='doute') return robotDoute(e); if(S.p!=='go'||!e.k[moi]||e.r[moi]) return; c.a??=9000+hasard(20000); if(t<c.a||c.fait) return; c.fait=1; const f=formables(e.k[moi]).filter(w=>w.length>=2).sort((a,b)=>valeur(b)-valeur(a)); if(f.length) return {x:f[Math.min(f.length-1,hasard(4))]}; },
 b5enchere(e,c,t){ if(S.p==='doute') return robotDoute(e); const k=e.k[moi]; if(!k) return;
  if(S.p==='mise'&&e.r[moi]===undefined&&t>1500+hasard(3000)){ const l=e.lots[e.i], voy='aeiou'.includes(l), n=k.filter(x=>'aeiou'.includes(x)).length, envie=(voy&&n<3?5:2)+('srtnle'.includes(l)?2:0); return {c:Math.min(e.b[moi],hasard(envie+2))}; }
  if(S.p==='mot'&&!e.m[moi]) return robotFormer(k,c,t,7000,20000); },
 b5pendu(e,c,t){ if(S.p==='choix'&&e.b===moi&&t>2000) return {c:hasard(3)}; if(S.p!=='jeu'||e.q[e.t]!==moi) return; c.a??=1500+hasard(3500); if(t<c.a) return; c.a=t+2500;
  const motif=[...e.m].map(x=>e.g.includes(x)?x:'.'), cand=[...new Set([...PENDU,...DL])].filter(w=>w.length===e.m.length&&[...w].every((x,i)=>motif[i]==='.'?!e.g.includes(x):x===motif[i]));
  if(cand.length===1&&motif.filter(x=>x!=='.').length>=e.m.length/2&&ch(.75)) return {x:cand[0]};
  const lib=[...ABC].filter(x=>!e.g.includes(x)); if(!lib.length) return; let l;
  if(cand.length&&ch(.75)){ const f={}; for(const w of cand) for(const x of new Set(w)) if(lib.includes(x)) f[x]=(f[x]||0)+1; l=Object.keys(f).sort((a,b)=>f[b]-f[a])[0]; }
  l??=[...'esaitnrulodcmpvbfghjqxyzkw'].find(x=>lib.includes(x)&&ch(.7))||pif(lib); return {l:ABC.indexOf(l)}; },
 b5fantome(e,c,t){
  if(S.p==='vote'){ if(e.dv&&e.prev!==moi&&e.dv.o[moi]===undefined&&t>1500) return {v:connu(e.pv)||ch(.5)?1:0}; return; }
  if(S.p==='preuve'){ if(e.prev!==moi||c.fait) return; c.b??=3000+hasard(4000); if(t<c.b) return; c.fait=1; const l=DL.filter(w=>w.startsWith(e.f)&&w.length>e.f.length); return {x:l.length?pif(l):e.f+pif(['ette','ier','on','age'])}; }
  if(S.p!=='tour'||e.o[e.t]!==moi) return; c.a??=1500+hasard(4000); if(t<c.a) return; c.a=t+3000;
  const f=e.f, suite=DL.filter(w=>w.startsWith(f)&&w.length>f.length);
  if(f.length>=2&&e.prev&&e.prev!==moi&&!suite.length&&ch(.85)) return {d:1};
  const sur=suite.filter(w=>{ const g=f+w[f.length]; return !(g.length>=4&&connu(g)); }), m=sur.length&&ch(.85)?pif(sur):suite.length?pif(suite):null;
  return {l:ABC.indexOf(m?m[f.length]:pif([...'aeioulnrst']))}; },
 b5escalier:robotTour(OES),
 b5interdit(e,c,t){ if(S.p!=='jeu') return; const cx=CARTES[e.c]; if(c.k!==e.c){ c.k=e.c; c.t0=t; c.n=0; c.a=undefined; }
  if(e.d===moi){ if(t<c.t0+3000+c.n*9000) return; if(c.n>=cx.r.length) return t>c.t0+35000?{saute:1}:undefined; return {x:cx.r[c.n++]}; }
  if(!e.ind.length) return; c.a??=t+4000+hasard(12000); if(t<c.a) return; c.a=t+5000+hasard(8000); return ch(.3+.2*e.ind.length)?{x:cx.m}:{x:pif(CARTES).m}; },
 b5meles(e,c,t){ if(S.p!=='go') return; c.a??=7000+hasard(12000); if(t<c.a) return; c.a=t+9000+hasard(14000); const l=e.w.map((w,i)=>i).filter(i=>e.tr[i]===undefined); if(!l.length||!ch(.85)) return; const w=e.w[pif(l)]; return {d:w.a,f:w.b}; },
 b5defin(e,c,t){ if(S.p!=='q'||e.r[moi]) return; c.a??=ch(.75)?6000+hasard(20000):1e9; if(t>c.a) return {x:e.m}; },
 b5vraimot(e,c,t){ if(S.p!=='q'||e.r[moi]!==undefined) return; c.a??=2000+hasard(5000); if(t>c.a) return {c:ch(.65)?e.l[e.i][0]:hasard(2)}; },
 b5avant(e,c,t){ if(S.p!=='tour'||e.o[e.t]!==moi) return; c.a??=2000+hasard(4000); if(t<c.a) return; c.a=t+3000; const n=e.h.length, s=e.s;
  const l=DL.filter(w=>(!e.lo||w>e.lo)&&(!e.hi||w<e.hi)&&!e.h.some(h=>h[1]===w)&&(n<6||w.length===s.length)&&(n<12||w[0]===s[0])&&(n<18||w.slice(0,2)===s.slice(0,2)));
  if(!l.length) return {x:s}; if(l.length<=3) return {x:pif(l)}; return {x:l[Math.max(0,Math.min(l.length-1,Math.floor(l.length*(.5+(Math.random()-.5)*.6))))]}; },
 b5relais(e,c,t){ if(S.p==='doute') return robotDoute(e); if(S.p!=='tour'||e.o[e.t]!==moi||!e.k[moi]) return; c.a??=2000+hasard(4000); if(t<c.a) return; c.a=t+3000;
  const f=e.f, k=e.k[moi]; if(f.length>=3&&connu(f)&&(f.length>=5||ch(.5))) return {ok:1};
  let best=null, bs=-1; for(let i=0;i<k.length;i++) for(const s of f?[0,1]:[1]){ const g=s?f+k[i]:k[i]+f, n=DL.filter(w=>w.includes(g)).length; if(!n) continue; const sc=(g.length>=3&&connu(g)?5:0)+Math.log(n+1)+Math.random(); if(sc>bs){ bs=sc; best={l:i,c:s}; } }
  if(best&&ch(.9)) return best; if(f.length>=3&&connu(f)) return {ok:1}; return {pas:1}; },
 b5sons(e,c,t){ if(S.p!=='q'||e.r[moi]) return; c.a??=ch(.75)?4000+hasard(12000):1e9; if(t>c.a) return {x:SONS[e.q[e.i]][1]}; },
 b5carre(e,c,t){ if(S.p!=='tour'||e.o[e.t]!==moi||!e.k[moi]) return; c.a??=2500+hasard(5000); if(t<c.a) return; c.a=t+4000;
  const k=e.k[moi], ops=[]; for(let q=0;q<C5*C5;q++) if(legalCarre(e.g,q)) for(let i=0;i<k.length;i++){ const g=[...e.g]; g[q]=k[i]; ops.push({l:i,q,s:gainCarre(motsFaits(g,q))+Math.random()}); }
  if(!ops.length) return {ech:1}; ops.sort((a,b)=>b.s-a.s); const o=ch(.7)?ops[0]:pif(ops.slice(0,6)); if(o.s<1&&ch(.15)) return {ech:1}; return {l:o.l,q:o.q}; },
 b5envers(e,c,t){ if(S.p!=='q'||e.r[moi]) return; c.a??=ch(.8)?3000+e.m.length*600+hasard(5000):1e9; if(t>c.a) return {x:envers(e.m)}; },
 b5flash(e,c,t){ if(S.p!=='q'||e.r[moi]!==undefined||t<2500) return; return {x:ch(1-(e.m.length-5)*.08)?e.m:melange([...e.m]).join('')}; },
 b5syll(e,c,t){ if(S.p!=='q') return; const f=e.r[moi]||[]; if(f.length>=2) return; c.a??=5000+hasard(10000); if(t<c.a) return; c.a=t+5000+hasard(10000); if(!ch(.85)) return;
  const k=[0,1].find(k=>!f.includes(k)), pris=[], l=[]; for(const s of e.m[k].split('-')){ const i=e.s.findIndex((x,j)=>x===s&&!pris.includes(j)); if(i<0) return; pris.push(i); l.push(i); } return {m:l}; },
 b5contr(e,c,t){ if(S.p==='doute') return robotDoute(e); if(S.p!=='go') return; c.l??=melange(solutions(e.cp)).slice(0,2+hasard(5)); c.a??=5000+hasard(6000); if(t<c.a||!c.l.length) return; c.a=t+5000+hasard(7000); return {x:c.l.pop()}; },
 b5invente(e,c,t){ if(S.p==='ecrit'&&e.r[moi]===undefined&&t>5000) return {x:SYL_R.map(pif).join('')}; if(S.p==='vote'&&e.v[moi]===undefined&&t>3000){ const l=e.l.map((x,i)=>i).filter(i=>e.l[i]!==moi); if(l.length) return {c:pif(l)}; } },
 b5pioche(e,c,t){ if(S.p!=='tour'||e.o[e.t]!==moi||!e.m[moi]) return; c.a??=1500+hasard(2500); if(t<c.a) return; c.a=t+1500; const m=e.m[moi];
  if(e.pr===null){ const d=e.de.at(-1); return d&&formables([...m,d]).some(w=>w.length>=5)&&ch(.7)?{p:2}:{p:1}; }
  const l=[...m,e.pr], six=formables(l).filter(w=>w.length===6&&DS.has(w)); if(six.length&&ch(.8)) return {x:six[0]};
  let mi=0, sc=-1; for(let i=0;i<7;i++){ const r=[...l]; r.splice(i,1); const b=meilleur(r).length+Math.random(); if(b>sc){ sc=b; mi=i; } } return {j:mi}; }
});

document.head.insertAdjacentHTML('beforeend',`<style>
.b5tu{display:flex;flex-wrap:wrap;justify-content:center;gap:6px;margin:8px 0}
.b5tu span{position:relative;display:grid;place-content:center;min-width:2.3rem;height:2.6rem;padding:0 4px;border-radius:9px;background:var(--c2);color:var(--t);font-weight:800;font-size:1.35rem;box-shadow:0 3px 0 #0005}
.b5tu small{position:absolute;right:3px;bottom:1px;font-size:.6rem;opacity:.8}
.b5tu .vu{background:var(--j);color:#111}
.b5big{font-size:clamp(2.2rem,12vw,4.5rem);font-weight:900;text-align:center;letter-spacing:.06em;overflow-wrap:anywhere}
.b5j{color:var(--j)}
.b5dt{display:flex;align-items:center;justify-content:space-between;gap:8px;margin:6px 0;grid-template-columns:none}
.b5dt small{opacity:.7;flex:1}
.b5dt button{min-width:52px}
.b5g button{font-weight:800}
.b5g .b5ok{background:#2a9d5c;color:#fff}
.b5g .b5li{outline:2px dashed var(--j);outline-offset:-4px}
.b5l{display:flex;flex-wrap:wrap;gap:4px 12px;justify-content:center;align-items:baseline}
.b5l s{opacity:.55}.b5l small{opacity:.7;margin-left:-8px}
.b5hist{opacity:.85}
</style>`);
})();
