'use strict';
// Lot 01 : 20 jeux « sciences et nature » (espace, corps humain, animaux, plantes, inventions). Tout est rangé dans une fonction : aucune variable globale.
(()=>{
/* ---------- Petits outils ---------- */
const hors=i=>!S.j[i]||S.j[i].abs;
const fmt=n=>Number(n).toLocaleString('fr-FR',{maximumFractionDigits:2});
const mel=(q,bon,autres,x={})=>{ const c=melange([bon,...autres]); return {q,c,b:c.indexOf(bon),...x}; };
const bouton=(a,t,cl='',st='')=>a===null?`<button disabled style="opacity:1;${st}" class="${cl}">${t}</button>`:`<button data-a='${JSON.stringify(a)}' class="${cl}" style="${st}">${t}</button>`;
const patience=(e,l)=>`<p class="centre">${l.filter(i=>e.r[i]!==undefined).length} sur ${l.length} ont répondu…</p>`;
const canon=t=>norme(String(t)).split(' ').map(w=>w.length>3?w.replace(/[sx]$/,''):w).join(' ');
const pgcd=(a,b)=>b?pgcd(b,a%b):a;
const lcg=x=>(x*48271)%2147483647;
const masse=kg=>kg>=1000?fmt(kg/1000)+' tonne'+(kg>=2000?'s':''):kg>=1?fmt(kg)+' kg':kg>=.001?fmt(kg*1000)+' g':fmt(kg*1e6)+' mg';
const annee=([,y,v])=>y<0?`vers ${fmt(-y)} av. J.-C.`:(v?'vers ':'')+y;
const accord=(n,u)=>n<2?u.replace(/^([a-zéèêàâîôûç]{3,})s(?=\s|$)/,(m,r)=>r==='foi'?m:r):u;
const titre=(a,b)=>`<p class="centre">${a}</p>${b?`<div class="carte centre">${b}</div>`:''}`;

/* ---------- Banques ---------- */
// [question, bonne réponse, 3 pièges]
const ESPACE=[
 ['Quelle planète est la plus proche du Soleil ?','Mercure','Vénus','Mars','La Terre'],
 ['Quelle est la plus grosse planète du système solaire ?','Jupiter','Saturne','Neptune','Uranus'],
 ['Quelle planète est surnommée « la planète rouge » ?','Mars','Vénus','Jupiter','Mercure'],
 ['Quelle est la planète la plus chaude ?','Vénus','Mercure','Mars','Jupiter'],
 ['Combien de planètes compte le système solaire ?','8','7','9','10'],
 ['Comment s’appelle notre galaxie ?','La Voie lactée','Andromède','Le Grand Nuage','Orion'],
 ['Le Soleil est…','une étoile','une planète','une comète','un trou noir'],
 ['Quelle planète a les anneaux les plus visibles ?','Saturne','Jupiter','Mars','Vénus'],
 ['Combien de temps met la lumière du Soleil pour arriver sur Terre ?','Environ 8 minutes','Environ 8 secondes','Environ 8 heures','Environ 8 jours'],
 ['Qui a marché le premier sur la Lune, en 1969 ?','Neil Armstrong','Youri Gagarine','Buzz Aldrin','John Glenn'],
 ['Qui a été le premier humain dans l’espace, en 1961 ?','Youri Gagarine','Neil Armstrong','Thomas Pesquet','Valentina Terechkova'],
 ['En quelle année l’humain a-t-il marché sur la Lune pour la première fois ?','1969','1959','1975','1981'],
 ['Quelle planète tourne presque « couchée » sur le côté ?','Uranus','Neptune','Saturne','Mars'],
 ['Combien de temps met la Terre pour faire le tour du Soleil ?','Environ 365 jours','24 heures','Environ 30 jours','Environ 100 jours'],
 ['Quelle est la planète la plus éloignée du Soleil ?','Neptune','Uranus','Saturne','Pluton'],
 ['Où se trouve Olympus Mons, le plus grand volcan connu du système solaire ?','Sur Mars','Sur la Terre','Sur Vénus','Sur la Lune'],
 ['De quoi le Soleil est-il surtout composé ?','D’hydrogène','De fer','D’oxygène','De carbone'],
 ['Quel est le plus gros satellite de Saturne ?','Titan','Io','Phobos','Triton'],
 ['Sur quelle planète tourne la Grande Tache rouge, une tempête géante ?','Jupiter','Mars','Saturne','Vénus'],
 ['Depuis 2006, Pluton est classée comme…','une planète naine','une étoile','une comète','un satellite de Neptune'],
 ['Que trouve-t-on entre Mars et Jupiter ?','La ceinture d’astéroïdes','Le nuage d’Oort','Une deuxième Lune','Rien du tout'],
 ['Une année-lumière, c’est…','une distance','une durée','une vitesse','une masse'],
 ['Quelle est l’étoile la plus proche de la Terre ?','Le Soleil','Proxima du Centaure','Sirius','L’étoile Polaire'],
 ['Combien de temps met la Lune pour faire le tour de la Terre ?','Environ 27 jours','24 heures','Environ 7 jours','Environ 365 jours'],
 ['Comment appelle-t-on l’explosion d’une très grosse étoile ?','Une supernova','Une naine blanche','Un quasar','Une aurore'],
 ['Quelle planète possède le plus de lunes connues ?','Saturne','La Terre','Mars','Vénus'],
 ['Quelle force nous retient au sol ?','La gravité','Le magnétisme','Le frottement','L’électricité'],
 ['Le diamètre de la Terre vaut à peu près combien de fois celui de la Lune ?','Près de 4 fois','2 fois','10 fois','50 fois'],
 ['Quel robot américain roule sur Mars depuis 2021 ?','Perseverance','Voyager','Hubble','Spoutnik'],
 ['Quel télescope spatial géant a été lancé en décembre 2021 ?','James Webb','Hubble','Galilée','Copernic'],
 ['La queue d’une comète pointe toujours…','à l’opposé du Soleil','vers le Soleil','vers la Terre','vers le bas'],
 ['Sur quelle planète un jour dure-t-il plus longtemps qu’une année ?','Vénus','Mars','Jupiter','La Terre'],
 ['Une éclipse de Soleil, c’est quand…','la Lune passe devant le Soleil','la Terre passe devant le Soleil','le Soleil s’éteint un instant','une comète cache le Soleil'],
 ['Quelle planète a une atmosphère qui contient de l’oxygène en abondance ?','La Terre','Mars','Vénus','Jupiter'],
 ['Comment s’appelle la lumière colorée qui danse dans le ciel près des pôles ?','Une aurore polaire','Un arc-en-ciel','Une étoile filante','Une nébuleuse']
];
// [affirmation, vrai ?]
const BESTIOLE=[
 ['Le cœur d’une crevette se trouve dans sa tête.',1],['Une pieuvre a trois cœurs.',1],['Le sang de la pieuvre est bleu.',1],
 ['L’autruche cache sa tête dans le sable quand elle a peur.',0],['Les dauphins dorment avec une moitié du cerveau éveillée.',1],
 ['Le koala se nourrit presque uniquement de feuilles d’eucalyptus.',1],['Sous ses poils, la peau du zèbre est noire.',1],
 ['Les chauves-souris sont aveugles.',0],['Les araignées sont des insectes.',0],['Les manchots vivent au pôle Nord.',0],
 ['Sous sa fourrure blanche, l’ours polaire a la peau noire.',1],['Un poisson rouge n’a que 3 secondes de mémoire.',0],
 ['Un flamant rose naît avec des plumes roses.',0],['Un kangourou ne peut pas marcher à reculons.',1],
 ['La girafe a autant de vertèbres dans le cou qu’un humain.',1],['Les serpents clignent des yeux.',0],
 ['Chez l’hippocampe, c’est le mâle qui porte les bébés.',1],['Une fourmi peut porter plusieurs fois son propre poids.',1],
 ['Le caméléon change de couleur uniquement pour se camoufler.',0],['Un éléphant adulte ne peut pas sauter.',1],
 ['Une abeille meurt à chaque fois qu’elle pique.',0],['Les requins sont des mammifères.',0],
 ['Une chouette peut tourner la tête à 360 degrés.',0],['Le colibri peut voler en marche arrière.',1],
 ['Une tortue peut sortir de sa carapace.',0],['Une grenouille peut boire par la peau.',1],
 ['Le guépard est l’animal terrestre le plus rapide.',1],['L’axolotl peut faire repousser ses pattes.',1],
 ['Les papillons goûtent avec leurs pattes.',1],['Un poulpe a dix bras.',0],['Les loups hurlent pour parler à la Lune.',0],
 ['Le chat ne sent pas le goût sucré.',1],['Le paresseux descend de son arbre environ une fois par semaine pour faire ses besoins.',1],
 ['Le chameau stocke de l’eau dans sa bosse.',0],['La baleine bleue est le plus gros animal vivant sur Terre.',1],
 ['Les vaches ont les mêmes taches que leur mère.',0],['Le dauphin est un poisson.',0]
];
// [titre, sens (1 = valeur croissante), [nom, valeur, affichage]]
const RANGS=[
 ['Du plus proche au plus loin du Soleil',1,[['Mercure',58,'58 millions de km'],['Vénus',108,'108 millions de km'],['La Terre',150,'150 millions de km'],['Mars',228,'228 millions de km'],['Jupiter',778,'778 millions de km'],['Saturne',1430,'1,4 milliard de km'],['Uranus',2870,'2,9 milliards de km'],['Neptune',4500,'4,5 milliards de km']]],
 ['Du plus petit au plus grand (diamètre)',1,[['Pluton',2377,'2 377 km'],['La Lune',3474,'3 474 km'],['Mercure',4879,'4 879 km'],['Mars',6779,'6 779 km'],['La Terre',12742,'12 742 km'],['Neptune',49244,'49 244 km'],['Saturne',116460,'116 460 km'],['Jupiter',139820,'139 820 km'],['Le Soleil',1392700,'1,39 million de km']]],
 ['Du plus chaud au plus froid (température moyenne)',-1,[['Vénus',464,'464 °C'],['Mercure',167,'167 °C'],['La Terre',15,'15 °C'],['Mars',-65,'−65 °C'],['Jupiter',-110,'−110 °C'],['Saturne',-140,'−140 °C'],['Neptune',-200,'−200 °C']]],
 ['Du plus proche au plus loin de la Terre',1,[['La Station spatiale internationale',400,'400 km'],['Un satellite géostationnaire',36000,'36 000 km'],['La Lune',384400,'384 400 km'],['Le Soleil',1.5e8,'150 millions de km'],['L’étoile Proxima du Centaure',4e13,'4,2 années-lumière'],['L’étoile Sirius',8.1e13,'8,6 années-lumière'],['L’étoile Bételgeuse',5e15,'environ 550 années-lumière'],['La galaxie d’Andromède',2.4e19,'2,5 millions d’années-lumière']]],
 ['Du plus petit au plus grand',1,[['Un atome',1e-10,'0,1 milliardième de mètre'],['Un virus de la grippe',1e-7,'0,1 millième de mm'],['Une bactérie',2e-6,'2 millièmes de mm'],['L’épaisseur d’un cheveu',7e-5,'0,07 mm'],['Une coccinelle',7e-3,'7 mm'],['Une souris',.08,'8 cm'],['Un humain',1.7,'1,70 m'],['Une girafe',5.5,'5,5 m'],['Une baleine bleue',25,'25 m'],['Le plus grand arbre du monde',116,'116 m'],['La tour Eiffel',330,'330 m'],['L’Everest',8849,'8 849 m']]],
 ['Du plus ancien au plus récent',1,[['Le Big Bang',-13.8e9,'il y a 13,8 milliards d’années'],['La naissance de la Terre',-4.5e9,'il y a 4,5 milliards d’années'],['Les premières traces de vie',-3.5e9,'il y a environ 3,5 milliards d’années'],['Les premiers dinosaures',-2.3e8,'il y a 230 millions d’années'],['La disparition des dinosaures',-6.6e7,'il y a 66 millions d’années'],['Les premiers Homo sapiens',-3e5,'il y a environ 300 000 ans'],['L’invention de l’écriture',-5300,'il y a environ 5 300 ans'],['La grande pyramide de Gizeh',-4500,'il y a environ 4 500 ans'],['Le premier pas sur la Lune',-57,'en 1969']]],
 ['Du plus lent au plus rapide (vitesse maximale)',1,[['L’escargot',.05,'0,05 km/h'],['Le paresseux',.25,'0,25 km/h'],['La souris',13,'13 km/h'],['L’humain (record)',45,'45 km/h'],['Le lion',80,'80 km/h'],['Le guépard',110,'110 km/h'],['Le faucon pèlerin en piqué',390,'390 km/h']]],
 ['Du moins de pattes au plus de pattes',1,[['Le serpent',0,'0 patte'],['La poule',2,'2 pattes'],['Le chat',4,'4 pattes'],['La fourmi',6,'6 pattes'],['L’araignée',8,'8 pattes'],['Le homard',10,'10 pattes'],['La scolopendre',42,'environ 42 pattes']]]
];
// [emoji, nom, masse en kg (adulte typique)]
const POIDS=[['🐋','Baleine bleue',150000],['🐘','Éléphant d’Afrique',6000],['🦛','Hippopotame',1500],['🦏','Rhinocéros blanc',2300],['🦒','Girafe',1200],['🦬','Bison',800],['🐻‍❄️','Ours polaire',450],['🦍','Gorille',160],['🦁','Lion',190],['🐅','Tigre',220],['🧍','Humain adulte',70],['🐒','Chimpanzé',50],['🐺','Loup',40],['🦫','Castor',20],['🦊','Renard roux',6],['🐈','Chat',4],['🐇','Lapin',2],['🦔','Hérisson',.8],['🐿️','Écureuil roux',.3],['🐁','Souris',.02],['🐦','Colibri',.003],['🐧','Manchot empereur',30],['🐊','Crocodile marin',500],['🐬','Grand dauphin',200],['🐳','Orque',5000],['🦈','Grand requin blanc',1000],['🦭','Morse',1200],['🐄','Vache',700],['🐎','Cheval',500],['🐼','Panda géant',100],['🦘','Kangourou roux',85],['🐨','Koala',9],['🦥','Paresseux',5],['🦅','Aigle royal',5],['🐸','Grenouille taureau',.5],['🐪','Dromadaire',500],['🐝','Abeille',.0001],['🐜','Fourmi',.000003],['🦌','Cerf',180],['🐑','Mouton',70]];
// [noms acceptés séparés par |, 5 indices du plus flou au plus précis]
const MYST=[
 ['pieuvre|poulpe','Je vis dans la mer.','Je n’ai pas un seul os.','J’ai trois cœurs.','Mon sang est bleu.','J’ai huit bras et je crache de l’encre.'],
 ['girafe','Je vis dans la savane.','Je dors très peu, parfois moins de 2 heures par jour.','Ma langue bleu-noir mesure près de 50 cm.','Comme toi, j’ai seulement 7 vertèbres dans le cou.','Je suis l’animal le plus haut du monde.'],
 ['manchot|manchot empereur','Je suis un oiseau.','Je ne vole pas, mais je nage très bien.','Je vis en Antarctique.','Le mâle garde l’œuf sur ses pattes tout l’hiver.','Je suis le plus grand des manchots.'],
 ['chauve souris','Je suis un mammifère.','Je dors la tête en bas.','Je me repère grâce à l’écho de mes cris.','Je sors surtout la nuit.','Je suis le seul mammifère qui vole vraiment.'],
 ['cameleon','Je suis un reptile.','Mes yeux bougent chacun de leur côté.','Ma langue peut être plus longue que mon corps.','Beaucoup d’entre nous vivent à Madagascar.','Je change de couleur.'],
 ['herisson','Je suis un petit mammifère.','J’hiberne tout l’hiver.','Je mange des limaces et des insectes.','Je me roule en boule quand j’ai peur.','J’ai des milliers de piquants sur le dos.'],
 ['koala','Je vis en Australie.','Je dors jusqu’à 20 heures par jour.','Mes empreintes digitales ressemblent à celles des humains.','Je suis un marsupial.','Je mange presque uniquement des feuilles d’eucalyptus.'],
 ['dauphin','Je vis dans l’eau, mais je respire de l’air.','Je dors avec une moitié du cerveau éveillée.','Je communique avec des sifflements.','Je suis un mammifère très intelligent.','J’adore sauter à côté des bateaux.'],
 ['abeille','Je suis un insecte.','Je danse pour indiquer où sont les fleurs.','Je vis avec des milliers de sœurs.','Ma reine pond jusqu’à 2 000 œufs par jour.','Je fabrique du miel.'],
 ['elephant','Je suis herbivore.','Je peux peser plus de 6 tonnes.','Je ne peux pas sauter.','Mes défenses sont en fait des dents.','J’ai une trompe.'],
 ['paresseux','Je vis dans les arbres d’Amérique du Sud.','Des algues poussent parfois dans mes poils.','Je descends au sol environ une fois par semaine.','Je suis l’un des mammifères les plus lents du monde.','Je passe ma vie accroché la tête en bas, avec mes longues griffes.'],
 ['flamant|flamant rose','Je suis un oiseau.','Je filtre l’eau avec mon bec tenu à l’envers.','Je dors souvent sur une seule patte.','À la naissance, je suis gris.','Je deviens rose grâce à ce que je mange.'],
 ['hippocampe','Je vis dans la mer.','Je nage debout.','J’enroule ma queue autour des algues.','Chez moi, c’est le papa qui porte les bébés.','Ma tête ressemble à celle d’un cheval.'],
 ['ornithorynque','Je vis en Australie.','Je suis un mammifère qui pond des œufs.','Le mâle a un ergot venimeux.','J’ai une queue de castor et des pattes palmées.','J’ai un bec de canard.'],
 ['axolotl','Je suis un amphibien.','Je vis dans les lacs près de Mexico.','Je garde mes branchies toute ma vie.','Je peux faire repousser mes pattes.','On dirait que je souris tout le temps.'],
 ['escargot','Je suis un mollusque.','Je glisse sur ma propre bave.','Mes yeux sont au bout de mes tentacules.','L’hiver, je me ferme avec un voile.','Je porte ma maison sur le dos.'],
 ['araignee','J’ai huit pattes.','Je ne suis pas un insecte.','Je fabrique de la soie.','Beaucoup d’entre nous ont huit yeux.','Je tisse une toile pour attraper mes proies.'],
 ['tortue','Je suis un reptile.','Je n’ai pas de dents mais un bec.','Certains d’entre nous vivent plus de 150 ans.','Je ne peux jamais sortir de ma maison.','Je porte une carapace.'],
 ['crocodile','Je suis un reptile.','J’avale des pierres pour m’aider à digérer.','La chaleur du nid décide si mes bébés sont mâles ou femelles.','Je peux rester des mois sans manger.','Je ressemble à l’alligator, mais mon museau est en V.'],
 ['kangourou','Je suis un marsupial.','Je ne peux pas marcher à reculons.','Ma queue me sert de cinquième patte.','Je vis en Australie.','Je me déplace en sautant.'],
 ['lion','Je suis un félin.','Je dors jusqu’à 20 heures par jour.','Je vis en groupe.','Chez nous, ce sont surtout les femelles qui chassent.','Le mâle a une grande crinière.'],
 ['panda|panda geant','Je vis en Chine.','Je suis un ours.','J’ai un « faux pouce » pour attraper ma nourriture.','Je mange environ 12 heures par jour.','Je suis noir et blanc et j’adore le bambou.'],
 ['papillon','Je suis un insecte.','Je goûte avec mes pattes.','Ma bouche est une trompe enroulée.','Avant, j’étais une chenille.','J’ai de grandes ailes colorées.'],
 ['requin','Je vis dans la mer.','Mon squelette est fait de cartilage, pas d’os.','Mes dents repoussent toute ma vie.','Je sens une goutte de sang de très loin.','On voit parfois mon aileron dépasser de l’eau.'],
 ['chouette|hibou','Je suis un oiseau de nuit.','Je vole sans faire le moindre bruit.','Je recrache des pelotes pleines d’os.','Je peux tourner la tête d’environ 270 degrés.','Je hulule.'],
 ['fourmi','Je suis un insecte.','Je communique avec des odeurs.','Je peux porter bien plus que mon poids.','Ma colonie peut compter des millions d’individus.','Je vis dans une fourmilière.'],
 ['castor','Je suis un rongeur.','Mes dents sont orange.','Ma queue est plate comme une raquette.','Je construis des huttes en bois.','Je bâtis des barrages sur les rivières.'],
 ['grenouille','Je suis un amphibien.','Je peux boire par la peau.','Je m’aide de mes yeux pour avaler.','Avant, j’étais un têtard.','Je coasse.'],
 ['zebre','Je vis en Afrique.','Ma peau est noire sous mes poils.','Je suis un cousin du cheval.','Mon motif est unique, comme une empreinte digitale.','J’ai des rayures noires et blanches.'],
 ['meduse','Je vis dans la mer.','Je n’ai ni cerveau ni cœur.','Mon corps est fait d’eau à environ 95 %.','Une de mes espèces peut rajeunir et serait presque immortelle.','Je pique avec mes tentacules.'],
 ['chameau|dromadaire','Je vis dans le désert.','Je peux boire plus de 100 litres d’eau d’un coup.','Mes très longs cils me protègent du sable.','Ma bosse contient de la graisse, pas de l’eau.','J’ai une ou deux bosses.'],
 ['loup','Je suis un mammifère.','Je vis en meute avec un couple dominant.','Je peux parcourir des dizaines de kilomètres en une nuit.','Je suis l’ancêtre du chien.','Je hurle pour appeler les miens.']
];
// Chaînes alimentaires : chacun est mangé par le suivant
const CHAINES=[
 ['🌿 Herbe','🦗 Criquet','🐸 Grenouille','🪶 Héron'],['🌿 Herbe','🐇 Lapin','🦊 Renard'],['🦠 Phytoplancton','🦐 Krill','🐋 Baleine bleue'],
 ['🥬 Feuille de chou','🐛 Chenille','🐦 Mésange','🦅 Épervier'],['🌊 Algue','🟣 Oursin','🦦 Loutre de mer'],['🌿 Herbe','🦌 Gazelle','🐆 Guépard'],
 ['🌿 Herbe','🦓 Zèbre','🦁 Lion'],['🌸 Nectar','🐝 Abeille','🐦 Guêpier'],['🌾 Graines','🐁 Mulot','🐍 Couleuvre','🦅 Buse'],
 ['🦠 Phytoplancton','🔬 Zooplancton','🐟 Hareng','🦭 Phoque','🐳 Orque'],['🌹 Rosier','🪲 Puceron','🐞 Coccinelle'],['🌳 Feuilles d’acacia','🦒 Girafe','🦁 Lion'],
 ['🍂 Lichen','🦌 Renne','🐺 Loup'],['🦠 Phytoplancton','🔬 Zooplancton','🐟 Sardine','🐟 Thon'],['🌿 Herbe','🐃 Gnou','🐊 Crocodile du Nil'],
 ['🌰 Gland','🐿️ Écureuil','🦡 Martre'],['🌿 Herbe','🦗 Sauterelle','🐭 Musaraigne','🦉 Chouette effraie']
];
const PLANTES_C=['🌿 Herbe','🦠 Phytoplancton','🥬 Feuille de chou','🌊 Algue','🌸 Nectar','🌾 Graines','🌹 Rosier','🍂 Lichen','🌰 Gland','🎋 Bambou','🥕 Carotte','🌼 Pissenlit','🍀 Trèfle'];
const HERBI_C=['🐇 Lapin','🦗 Criquet','🐛 Chenille','🦌 Gazelle','🦓 Zèbre','🦒 Girafe','🦌 Renne','🐃 Gnou','🐨 Koala','🐼 Panda géant','🐄 Vache','🐌 Escargot','🟣 Oursin','🐝 Abeille'];
const CARNI_C=['🦁 Lion','🐆 Guépard','🐳 Orque','🦈 Requin blanc','🦅 Épervier','🐊 Crocodile du Nil','🐺 Loup','🐍 Cobra','🦉 Chouette effraie','🐅 Tigre'];
// [sujet, valeur, unité, vraie réponse]
const CORPS=[
 ['Le squelette d’un adulte compte…',206,'os','206 os'],['Un bébé naît avec environ…',300,'os','environ 300 os (certains se soudent en grandissant)'],
 ['Une bouche d’adulte complète compte…',32,'dents','32 dents (avec les dents de sagesse)'],['Un enfant a au total…',20,'dents de lait','20 dents de lait'],
 ['Au repos, le cœur d’un adulte bat…',70,'fois par minute','60 à 100 fois par minute'],['Le corps d’un adulte contient…',5,'litres de sang','environ 5 litres'],
 ['La température normale du corps est de…',37,'°C','environ 37 °C'],['Le corps humain compte…',600,'muscles','environ 600 muscles'],
 ['L’intestin grêle mesure…',6.5,'mètres','6 à 7 mètres'],['La colonne vertébrale compte…',33,'vertèbres','33 vertèbres (dont certaines soudées)'],
 ['La cage thoracique compte…',24,'côtes','24 côtes (12 paires)'],['Le corps d’un adulte est fait d’eau à…',60,'%','environ 60 %'],
 ['Au repos, on respire…',15,'fois par minute','12 à 20 fois par minute'],['Une tête compte…',120000,'cheveux','100 000 à 150 000 cheveux'],
 ['Le cerveau d’un adulte pèse…',1400,'grammes','environ 1,4 kg'],['Le cerveau compte…',86,'milliards de neurones','environ 86 milliards'],
 ['Étalée, la peau d’un adulte couvre…',1.8,'m²','environ 1,8 m²'],['Une main, avec le poignet, compte…',27,'os','27 os'],
 ['Chaque cellule humaine contient…',46,'chromosomes','46 chromosomes (23 paires)'],['Un globule rouge vit…',120,'jours','environ 120 jours'],
 ['Le fémur d’un adulte mesure…',48,'cm','45 à 50 cm'],['Un ongle de la main pousse de…',3,'mm par mois','environ 3 mm par mois'],
 ['Les cheveux poussent de…',1,'cm par mois','environ 1 cm par mois'],['En une journée, le cœur bat…',100000,'fois','environ 100 000 fois'],
 ['Un ado devrait dormir…',9,'heures par nuit','8 à 10 heures'],['La bouche fabrique chaque jour…',1,'litres de salive','0,5 à 1,5 litre'],
 ['Mis bout à bout, les vaisseaux sanguins mesurent…',100000,'km','environ 100 000 km'],['Le corps humain compte…',30000,'milliards de cellules','environ 30 000 milliards'],
 ['Chaque oreille contient…',3,'osselets','3 osselets : le marteau, l’enclume et l’étrier'],['On cligne des yeux…',15,'fois par minute','15 à 20 fois par minute'],
 ['Le cerveau consomme… de l’énergie du corps',20,'%','environ 20 %'],['Le cerveau représente… du poids du corps',2,'%','environ 2 %']
];
// [invention, année (négative = avant J.-C.), approximative ?]
const FRISE=[
 ['🛞 La roue',-3500,1],['✍️ L’écriture',-3300,1],['📜 Le papier',105,1],['🧨 La poudre noire',850,1],['👓 Les lunettes de vue',1285,1],
 ['📖 L’imprimerie de Gutenberg',1450,1],['🔬 Le microscope',1590,1],['🔭 La lunette astronomique de Galilée',1609,0],['🕰️ L’horloge à pendule',1656,0],
 ['🌡️ Le thermomètre à mercure',1714,0],['⚡ Le paratonnerre',1752,0],['🚂 La machine à vapeur de Watt',1769,0],['🎈 Le premier vol en montgolfière',1783,0],
 ['💉 Le premier vaccin (contre la variole)',1796,0],['🔋 La pile électrique',1800,0],['📷 La photographie',1826,1],['📠 Le télégraphe Morse',1837,0],
 ['💥 La dynamite',1867,0],['☎️ Le téléphone',1876,0],['💡 L’ampoule électrique durable',1879,0],['🚗 L’automobile à essence',1886,0],
 ['🎬 Le cinématographe',1895,0],['✈️ Le premier vol en avion à moteur',1903,0],['📺 La télévision',1926,1],['🍄 La pénicilline',1928,0],
 ['🖥️ Le premier ordinateur électronique',1946,1],['📻 Le transistor',1947,0],['🛰️ Le premier satellite artificiel',1957,0],['🔦 Le laser',1960,0],
 ['🌐 Le premier réseau ancêtre d’Internet',1969,0],['📱 Le téléphone portable',1973,0],['💳 La carte à puce',1974,0],['🕸️ Le Web',1990,0],['✉️ Le premier SMS',1992,0]
];
// [symbole, nom, 4 indices du plus flou au plus précis]
const ELEM=[
 ['H','Hydrogène','Je suis un gaz.','Je suis l’élément le plus abondant de l’Univers.','Dans le Soleil, je fusionne pour devenir de l’hélium.','Deux comme moi et un oxygène, et voilà de l’eau.'],
 ['He','Hélium','Je suis un gaz noble.','On m’a découvert dans la lumière du Soleil avant de me trouver sur Terre.','Je suis bien plus léger que l’air.','Je fais voler les ballons et je rends la voix toute aiguë.'],
 ['O','Oxygène','Je suis un gaz.','Je forme environ 21 % de l’air.','Le feu a besoin de moi.','Tu me respires en ce moment même.'],
 ['C','Carbone','Toute la chimie du vivant est bâtie sur moi.','Le diamant, c’est moi.','La mine de ton crayon, c’est encore moi.','Avec deux oxygènes, je deviens le gaz que tu expires.'],
 ['N','Azote','Je suis un gaz sans couleur.','Je forme environ 78 % de l’air.','Les engrais sont pleins de moi.','Liquide, je suis à −196 °C.'],
 ['Fe','Fer','Je suis un métal.','Je rouille.','Le noyau de la Terre est surtout fait de moi.','L’hémoglobine de ton sang me contient.'],
 ['Au','Or','Je suis un métal.','Je ne rouille jamais.','Mon symbole vient du latin aurum.','Je suis jaune, brillant et très précieux.'],
 ['Ag','Argent','Je suis un métal précieux.','Je suis le meilleur conducteur d’électricité.','Mon symbole vient du latin argentum.','Je noircis à l’air, et on me donne en médaille à la 2e place.'],
 ['Cu','Cuivre','Je suis un métal.','Je deviens vert avec le temps.','Je suis dans presque tous les fils électriques.','Je suis rouge-orangé.'],
 ['Na','Sodium','Je suis un métal si mou qu’on me coupe au couteau.','Je réagis violemment avec l’eau.','Les vieux lampadaires orange m’utilisaient.','Avec le chlore, je forme le sel de table.'],
 ['Cl','Chlore','Je suis un gaz jaune-vert.','Je suis toxique.','On m’utilise pour désinfecter les piscines.','Avec le sodium, je forme le sel de table.'],
 ['Ca','Calcium','Je suis un métal.','Le lait en contient beaucoup.','Les coquilles d’œuf et la craie sont pleines de moi.','Tes os et tes dents sont riches en moi.'],
 ['Si','Silicium','Je suis le 2e élément le plus abondant de la croûte terrestre.','Le sable est plein de moi.','Les puces électroniques sont faites de moi.','Une célèbre vallée de Californie porte mon nom anglais.'],
 ['Ne','Néon','Je suis un gaz noble.','Je ne réagis presque avec rien.','On m’utilise dans les enseignes lumineuses.','Dans un tube, je brille en rouge-orange.'],
 ['Hg','Mercure','Je suis un métal.','Je porte le nom d’une planète.','Je suis toxique.','Je suis liquide à température ambiante.'],
 ['U','Uranium','Je suis radioactif.','Je porte le nom d’une planète.','Les centrales nucléaires m’utilisent.','Je suis l’élément numéro 92.'],
 ['Pb','Plomb','Je suis un métal lourd et mou.','On m’a retiré de l’essence et des peintures car je suis toxique.','Mon symbole vient du latin plumbum.','On me met dans les tabliers qui protègent des radios.'],
 ['Al','Aluminium','Je suis le métal le plus abondant de la croûte terrestre.','Je suis très léger.','On peut me recycler à l’infini.','Les canettes, c’est moi.'],
 ['Ti','Titane','Je suis un métal à la fois léger et très solide.','Je ne rouille pas.','Les chirurgiens m’utilisent pour les prothèses.','On fait avec moi des montres et des cadres de vélo haut de gamme.'],
 ['K','Potassium','Je suis un métal alcalin.','Mon symbole vient du latin kalium.','Je réagis avec l’eau encore plus fort que le sodium.','On dit que la banane est pleine de moi.'],
 ['S','Soufre','Je suis jaune.','On me trouve autour des volcans.','Avec l’hydrogène, je sens l’œuf pourri.','On m’utilisait pour fabriquer la poudre noire.'],
 ['P','Phosphore','Blanc, je brille dans le noir.','Mon nom veut dire « porteur de lumière » en grec.','On me trouve dans ton ADN.','Le grattoir des boîtes d’allumettes contient une forme de moi.'],
 ['I','Iode','Je suis un halogène.','Chauffé, je deviens un gaz violet.','On m’ajoute au sel de cuisine pour la thyroïde.','La « teinture d’… » pour désinfecter porte mon nom.'],
 ['F','Fluor','Je suis l’élément le plus réactif de tous.','Je suis un gaz jaune pâle.','On m’ajoute dans le dentifrice.','Je protège tes dents des caries.'],
 ['Zn','Zinc','Je suis un métal.','Je protège le fer de la rouille.','On me trouve dans des crèmes solaires blanches.','Avec le cuivre, je forme le laiton.'],
 ['Li','Lithium','Je suis le métal le plus léger.','Je flotte sur l’eau.','Je suis le 3e élément du tableau.','Les batteries de téléphone m’utilisent.'],
 ['W','Tungstène','Je suis le métal qui fond le plus tard : vers 3 400 °C.','Mon symbole vient de mon autre nom, wolfram.','Je suis très dense.','Les filaments des vieilles ampoules étaient faits de moi.'],
 ['Ar','Argon','Je suis un gaz noble.','Je forme près de 1 % de l’air.','Mon nom veut dire « paresseux » en grec.','On me met dans les doubles vitrages et certaines ampoules.'],
 ['Mg','Magnésium','Je suis un métal léger.','Je brûle avec une lumière blanche aveuglante.','Je suis au cœur de la chlorophylle.','On me trouve dans le chocolat noir et les feux d’artifice.'],
 ['Sn','Étain','Je suis un métal.','Mon symbole vient du latin stannum.','Avec le cuivre, je forme le bronze.','On m’utilise pour souder les circuits électroniques.'],
 ['Pt','Platine','Je suis un métal précieux.','Je suis encore plus rare que l’or.','On m’utilise dans les pots catalytiques.','Un disque de mon nom récompense les très gros succès musicaux.'],
 ['Ni','Nickel','Je suis un métal attiré par les aimants.','Je peux provoquer des allergies dans les bijoux.','On me mélange au fer pour l’inox.','On dit « c’est … » quand tout est parfait.']
];
// [question, valeur, unité, vraie réponse]
const ENC=[
 ['La vitesse de la lumière',300000,'km/s','environ 300 000 km/s'],['La distance moyenne entre la Terre et la Lune',384400,'km','environ 384 400 km'],
 ['L’âge de l’Univers',13.8,'milliards d’années','environ 13,8 milliards d’années'],['L’âge de la Terre',4.5,'milliards d’années','environ 4,5 milliards d’années'],
 ['La hauteur de l’Everest',8849,'m','8 849 m'],['La profondeur de la fosse des Mariannes',11000,'m','environ 11 000 m'],
 ['Le nombre d’éléments du tableau périodique',118,'éléments','118 éléments'],['Le diamètre de la Terre',12742,'km','environ 12 742 km'],
 ['La vitesse du son dans l’air',340,'m/s','environ 340 m/s'],['La durée de grossesse d’une éléphante',22,'mois','environ 22 mois'],
 ['La distance entre la Terre et le Soleil',150,'millions de km','environ 150 millions de km'],['La température du zéro absolu, le plus froid possible',-273,'°C','−273,15 °C'],
 ['La durée d’un jour sur Mars',24.6,'heures','24 h 37 min'],['La masse du cerveau humain',1400,'g','environ 1 400 g'],
 ['La vitesse de rotation de la Terre à l’équateur',1670,'km/h','environ 1 670 km/h'],['La part de la surface de la Terre couverte d’eau',71,'%','environ 71 %'],
 ['L’altitude de la Station spatiale internationale',400,'km','environ 400 km'],['La vitesse d’un faucon pèlerin en piqué',390,'km/h','environ 390 km/h'],
 ['La hauteur du plus grand arbre connu',116,'m','environ 116 m (un séquoia de Californie)'],['La température à la surface du Soleil',5500,'°C','environ 5 500 °C'],
 ['La masse d’une très grande baleine bleue',150,'tonnes','jusqu’à environ 150 tonnes'],['L’âge du plus vieil arbre vivant connu',4800,'ans','plus de 4 800 ans (un pin de Californie)'],
 ['Le nombre de vertèbres dans le cou d’une girafe',7,'vertèbres','7, comme nous !'],['La température d’ébullition de l’eau au niveau de la mer',100,'°C','100 °C'],
 ['La température à la surface de Vénus',465,'°C','environ 465 °C'],['Le diamètre de la Lune',3474,'km','environ 3 474 km'],
 ['La vitesse maximale du guépard',110,'km/h','environ 110 km/h'],['La masse d’un éléphant d’Afrique mâle',6,'tonnes','environ 6 tonnes'],
 ['Le temps que met la lumière du Soleil pour arriver sur Terre',8.3,'minutes','environ 8 min 20 s'],['Le nombre d’os du corps d’un adulte',206,'os','206 os'],
 ['La hauteur d’une girafe adulte',5,'m','environ 5 m'],['La température au centre du Soleil',15,'millions de °C','environ 15 millions de °C']
];
// [animal, verbe, verbes refusés comme pièges car aussi justes]
const CRIS=[
 ['Le chien','aboie',['grogne','hurle']],['Le chat','miaule',['feule','grogne']],['Le cheval','hennit'],['La vache','meugle'],['Le mouton','bêle',['chevrote']],
 ['La chèvre','chevrote',['bêle']],['L’âne','brait'],['Le loup','hurle',['grogne']],['Le lion','rugit',['feule','grogne']],['L’éléphant','barrit'],
 ['Le cerf','brame'],['La chouette','hulule'],['Le corbeau','croasse'],['La grenouille','coasse'],['Le serpent','siffle'],['L’abeille','bourdonne'],
 ['Le pigeon','roucoule'],['La poule','caquette'],['Le canard','cancane'],['L’oie','cacarde',['siffle']],['Le dindon','glougloute'],['La souris','couine'],
 ['Le tigre','feule',['rugit','grogne']],['Le cochon','grogne',['couine']],['La pie','jacasse'],['L’aigle','glatit',['siffle']],['Le chameau','blatère'],
 ['La hyène','ricane',['hurle']],['Le crocodile','vagit'],['La cigogne','claquette'],['Le grillon','stridule'],['Le lapin','clapit',['couine']],['Le moineau','pépie',['siffle']],['Le paon','braille']
];
const SAVANT=[
 ['Axolotl','Une salamandre du Mexique qui garde ses branchies toute sa vie'],['Tardigrade','Un minuscule animal à huit pattes qui survit même dans l’espace'],
 ['Sérendipité','Faire une découverte par hasard en cherchant autre chose'],['Borborygme','Le gargouillis des gaz dans le ventre'],
 ['Psithurisme','Le bruit du vent dans les feuilles'],['Hippopotomonstrosesquippédaliophobie','La peur des mots très longs'],
 ['Sternutation','Le fait d’éternuer'],['Mydriase','La pupille qui s’agrandit'],['Pandiculation','S’étirer en bâillant'],
 ['Glabelle','L’espace entre les deux sourcils'],['Philtrum','Le petit creux entre le nez et la lèvre du haut'],['Pétrichor','L’odeur de la terre après la pluie'],
 ['Lagomorphe','La famille des lapins et des lièvres'],['Nyctalope','Qui voit dans l’obscurité'],['Chiroptère','Le nom savant des chauves-souris'],
 ['Ophiophage','Un animal qui mange des serpents'],['Aérolithe','Une météorite en pierre tombée du ciel'],['Périgée','Le moment où la Lune est au plus près de la Terre'],
 ['Exuvie','La vieille peau laissée par un animal après sa mue'],['Biomimétisme','Copier la nature pour inventer des technologies'],
 ['Palynologie','L’étude des grains de pollen'],['Myrmécologie','L’étude des fourmis'],['Oologie','L’étude des œufs d’oiseaux'],
 ['Hallux','Le nom savant du gros orteil'],['Synesthésie','Quand un sens en réveille un autre, comme voir des couleurs en écoutant de la musique'],
 ['Albédo','La part de lumière qu’une surface renvoie'],['Nadir','Le point juste sous nos pieds, à l’opposé du zénith'],
 ['Ectotherme','Un animal qui dépend de la chaleur extérieure, comme le lézard'],['Estivation','Le long repos de certains animaux pendant l’été chaud et sec'],
 ['Phototropisme','Le fait qu’une plante pousse vers la lumière'],['Ommatidie','Une des petites facettes de l’œil d’un insecte'],['Ombilic','Le nombril']
];
const FAUX_DEF=['Une maladie qui fait pousser des plumes sur les coudes','Un instrument pour mesurer la colère des volcans','Un petit poisson qui vit dans les théières',
 'La peur des chaussettes mouillées','Une étoile qui ne brille que le mardi','Un os minuscule caché derrière le genou','Le bruit d’une plante qui a soif',
 'Une danse des abeilles pour annoncer la pluie','Un champignon qui pousse sur les vieux livres','La science des nuages en forme d’animaux',
 'Un lézard qui devient bleu quand il ment','Le frisson qu’on a en entendant une craie sur un tableau','Une comète qui fait demi-tour','Le rêve d’un chat qui chasse',
 'La partie du cerveau qui retient les mots de passe','Un oiseau qui dort en volant à l’envers','Un caillou qui flotte sur l’eau salée','La sueur des hippopotames amoureux'];
// Règne : 0 animal, 1 plante, 2 champignon
const REGNE=[['Corail',0],['Truffe',2],['Fougère',1],['Éponge de mer',0],['Cèpe',2],['Mousse des bois',1],['Anémone de mer',0],['Levure de boulanger',2],['Cactus',1],
 ['Méduse',0],['Moisissure du pain',2],['Bambou',1],['Oursin',0],['Morille',2],['Nénuphar',1],['Étoile de mer',0],['Girolle',2],['Lentille d’eau',1],['Moule',0],
 ['Amanite tue-mouches',2],['Gui',1],['Ver de terre',0],['Pénicillium',2],['Séquoia',1],['Limace',0],['Champignon de Paris',2],['Dionée attrape-mouche',1],['Tique',0],
 ['Rouille du blé',2],['Tournesol',1],['Bernard-l’ermite',0],['Shiitaké',2],['Orchidée',1],['Hippocampe',0],['Pleurote',2],['Pissenlit',1],['Axolotl',0],['Vesse-de-loup',2],
 ['Trèfle',1],['Tardigrade',0],['Oïdium',2],['Lierre',1],['Huître',0],['Prêle',1],['Krill',0],['Ortie',1],['Puceron',0],['Persil',1]];
const ZONES=['🧠 Tête','🧣 Cou','🫁 Poitrine','🍽️ Ventre','💪 Bras et main','🦵 Jambe et pied'];
const ZONE=[['Le fémur',5],['Le tibia',5],['Le péroné',5],['La rotule',5],['Le calcanéus (os du talon)',5],['Le ménisque',5],['Le tendon d’Achille',5],['Le quadriceps',5],
 ['L’humérus',4],['Le radius',4],['Le cubitus',4],['Le biceps',4],['Le triceps',4],['Le scaphoïde (os du poignet)',4],['Le foie',3],['La rate',3],['Le pancréas',3],['L’estomac',3],
 ['L’appendice',3],['Le duodénum',3],['La vésicule biliaire',3],['Les reins',3],['Le cœur',2],['Les poumons',2],['Le sternum',2],['Les côtes',2],['Le thymus',2],
 ['La thyroïde',1],['Le larynx',1],['L’atlas (1re vertèbre)',1],['La pomme d’Adam',1],['L’hypophyse',0],['Le cervelet',0],['La mandibule',0],['L’étrier (osselet)',0],
 ['La cochlée',0],['L’hippocampe (zone du cerveau)',0],['La cornée',0]];
const NATURE='🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🦉 🦇 🐺 🐗 🐴 🦄 🐝 🐛 🦋 🐌 🐞 🐜 🦂 🐢 🐍 🦎 🐙 🦑 🦀 🐠 🐬 🐳 🦈 🐊 🦓 🦒 🦘 🦔 🌵 🌲 🌴 🍄 🌻 🌷 🌹 🍁'.split(' ');
// [catégorie, réponses acceptées séparées par des virgules, synonymes par |]
const UNIQ=[
 ['🪐 Une planète du système solaire','Mercure,Vénus,Terre,Mars,Jupiter,Saturne,Uranus,Neptune'],
 ['🐬 Un mammifère marin','Baleine,Baleine bleue,Baleine à bosse|Mégaptère,Dauphin,Orque|Épaulard,Phoque,Otarie,Morse,Lamantin,Dugong,Cachalot,Narval,Béluga,Marsouin,Loutre de mer,Ours polaire,Rorqual,Lion de mer,Éléphant de mer'],
 ['🐧 Un oiseau qui ne vole pas','Autruche,Émeu,Nandou,Kiwi,Casoar,Manchot,Manchot empereur,Dodo,Kakapo,Manchot royal'],
 ['🦴 Un os du corps humain','Fémur,Tibia,Péroné|Fibula,Humérus,Radius,Cubitus|Ulna,Rotule|Patella,Sternum,Clavicule,Omoplate|Scapula,Côte,Vertèbre,Crâne,Mandibule,Maxillaire,Bassin,Coccyx,Sacrum,Phalange,Métacarpe,Métatarse,Carpe,Tarse,Calcanéus,Astragale|Talus,Étrier,Enclume,Marteau,Atlas,Axis,Hyoïde,Ilion,Ischion,Pubis,Frontal,Occipital,Pariétal,Temporal,Sphénoïde,Ethmoïde,Scaphoïde'],
 ['🫀 Un organe du corps humain','Cœur,Foie,Poumon,Rein,Estomac,Cerveau,Rate,Pancréas,Intestin,Intestin grêle,Peau,Vessie,Œsophage,Langue,Œil,Thyroïde,Côlon,Vésicule biliaire,Appendice,Utérus,Prostate,Larynx,Trachée,Thymus,Ovaire,Testicule,Oreille,Nez,Diaphragme,Cervelet'],
 ['💨 Un gaz','Oxygène,Azote,Hydrogène,Hélium,Néon,Argon,Krypton,Xénon,Radon,Chlore,Fluor,Dioxyde de carbone|CO2|Gaz carbonique,Méthane,Ozone,Vapeur d’eau,Monoxyde de carbone,Butane,Propane,Ammoniac'],
 ['🐆 Un félin','Lion,Tigre,Panthère,Léopard,Jaguar,Guépard,Lynx,Puma|Couguar,Ocelot,Chat,Caracal,Serval,Panthère des neiges|Once,Chat sauvage,Margay,Chat forestier,Panthère noire'],
 ['🐞 Un insecte','Fourmi,Abeille,Guêpe,Mouche,Moustique,Papillon,Coccinelle,Scarabée,Criquet,Sauterelle,Grillon,Libellule,Puce,Pou,Termite,Frelon,Cigale,Mante religieuse,Phasme,Cafard|Blatte,Bourdon,Hanneton,Puceron,Perce-oreille,Luciole|Ver luisant,Doryphore,Taon,Lucane|Cerf-volant,Punaise,Charançon,Mite,Chenille'],
 ['🌳 Un arbre','Chêne,Hêtre,Sapin,Pin,Bouleau,Érable,Platane,Saule,Peuplier,Frêne,Tilleul,Marronnier,Châtaignier,Noyer,Cerisier,Pommier,Poirier,Olivier,Palmier,Baobab,Séquoia,Cèdre,Épicéa,If,Orme,Acacia,Eucalyptus,Magnolia,Cyprès,Mélèze,Charme,Aulne,Noisetier,Figuier,Oranger,Citronnier,Ginkgo,Mimosa,Prunier,Pêcher'],
 ['⚙️ Un métal','Fer,Or,Argent,Cuivre,Zinc,Aluminium,Plomb,Étain,Nickel,Titane,Platine,Mercure,Sodium,Potassium,Lithium,Magnésium,Calcium,Chrome,Cobalt,Tungstène,Uranium,Manganèse'],
 ['🐍 Un reptile','Serpent,Couleuvre,Vipère,Python,Boa,Cobra,Anaconda,Lézard,Iguane,Caméléon,Gecko,Tortue,Crocodile,Alligator,Caïman,Varan,Dragon de Komodo,Orvet,Gavial,Mamba,Crotale|Serpent à sonnette,Basilic,Tuatara'],
 ['🦘 Un animal d’Australie','Kangourou,Koala,Wombat,Ornithorynque,Échidné,Émeu,Dingo,Wallaby,Casoar,Diable de Tasmanie,Kookaburra,Quokka,Phalanger,Crocodile marin,Cacatoès,Taipan'],
 ['🍎 Un fruit','Pomme,Poire,Banane,Orange,Citron,Citron vert,Fraise,Framboise,Cerise,Pêche,Abricot,Prune,Mirabelle,Raisin,Kiwi,Ananas,Mangue,Melon,Pastèque,Myrtille,Mûre,Groseille,Cassis,Figue,Grenade,Litchi,Papaye,Noix de coco,Clémentine,Mandarine,Pamplemousse,Nectarine,Kaki,Fruit de la passion|Maracuja,Goyave,Avocat,Tomate,Datte,Coing,Châtaigne,Noix,Noisette,Amande,Olive,Carambole,Physalis,Pitaya|Fruit du dragon,Airelle,Canneberge|Cranberry,Brugnon,Kumquat'],
 ['🥕 Un légume','Carotte,Poireau,Pomme de terre|Patate,Tomate,Courgette,Aubergine,Poivron,Piment,Haricot vert,Haricot,Petit pois,Chou,Chou-fleur,Chou de Bruxelles,Brocoli,Épinard,Salade|Laitue,Concombre,Cornichon,Radis,Navet,Betterave,Oignon,Ail,Échalote,Céleri,Artichaut,Asperge,Potiron,Citrouille,Courge,Butternut,Endive,Fenouil,Panais,Patate douce,Maïs,Champignon,Lentille,Pois chiche,Fève,Cresson,Mâche,Blette,Topinambour,Rutabaga,Chou rouge,Gingembre,Roquette,Avocat'],
 ['🐦 Un oiseau','Pigeon,Moineau,Merle,Mésange,Rouge-gorge,Pie,Corbeau,Corneille,Aigle,Faucon,Hibou,Chouette,Perroquet,Perruche,Canari,Poule,Coq,Canard,Oie,Cygne,Dinde|Dindon,Paon,Autruche,Manchot,Pingouin,Flamant rose|Flamant,Héron,Cigogne,Mouette,Goéland,Albatros,Pélican,Colibri,Toucan,Hirondelle,Martinet,Martin-pêcheur,Pic-vert|Pivert|Pic,Geai,Étourneau,Rossignol,Pinson,Chardonneret,Fauvette,Vautour,Condor,Buse,Épervier,Grue,Ibis,Kiwi,Émeu,Faisan,Perdrix,Caille,Tourterelle,Coucou,Bergeronnette,Roitelet,Alouette,Huppe,Grive,Bécasse,Mainate,Cacatoès,Ara,Macareux,Cormoran,Fou de Bassan,Vanneau,Kookaburra,Casoar,Nandou,Dodo,Sterne,Pintade,Loriot,Sittelle,Grand-duc,Effraie,Harfang,Spatule,Marabout,Milan,Balbuzard,Serin,Verdier,Bouvreuil,Gypaète,Pélican,Outarde,Bernache,Colvert'],
 ['🐟 Un poisson','Saumon,Thon,Truite,Sardine,Hareng,Maquereau,Morue|Cabillaud,Carpe,Brochet,Perche,Requin,Raie,Anguille,Sole,Bar|Loup de mer,Dorade|Daurade,Merlu,Colin,Poisson-clown,Poisson rouge,Espadon,Mérou,Silure,Esturgeon,Barracuda,Piranha,Hippocampe,Rouget,Turbot,Lotte|Baudroie,Anchois,Limande,Tanche,Gardon,Goujon,Poisson-lune|Môle,Murène,Rascasse,Merlan,Églefin|Haddock,Poisson-chat,Poisson-globe|Fugu,Tilapia,Bonite,Flétan,Carrelet|Plie,Mulet,Sandre,Vairon,Combattant,Guppy,Néon,Cœlacanthe,Requin-baleine,Poisson volant'],
 ['🌷 Une fleur','Rose,Tulipe,Marguerite,Coquelicot,Tournesol,Lys,Orchidée,Pâquerette,Jonquille,Narcisse,Violette,Pensée,Lavande,Muguet,Iris,Dahlia,Pivoine,Géranium,Œillet,Jacinthe,Hortensia,Bleuet,Lilas,Mimosa,Jasmin,Camélia,Glaïeul,Chrysanthème,Primevère,Bégonia,Pétunia,Magnolia,Myosotis,Perce-neige,Crocus,Anémone,Capucine,Gerbera,Lotus,Nénuphar,Edelweiss,Pissenlit,Bouton d’or,Azalée,Hibiscus,Freesia,Renoncule,Souci,Amaryllis,Cosmos,Zinnia,Rhododendron,Fuchsia,Gardénia,Clématite,Digitale,Bougainvillier'],
 ['🦓 Un mammifère d’Afrique','Lion,Éléphant,Girafe,Zèbre,Hippopotame,Rhinocéros,Gorille,Chimpanzé,Bonobo,Guépard,Léopard,Hyène,Gnou,Gazelle,Antilope,Buffle,Phacochère,Suricate,Babouin,Lycaon,Okapi,Impala,Koudou,Oryx,Mandrill,Fennec,Chacal,Oryctérope,Pangolin,Serval,Caracal,Dromadaire,Lémurien|Maki,Galago,Mangouste,Damalisque|Topi,Élan,Springbok,Dik-dik,Gerboise,Ratel,Gélada,Colobe,Aye-aye,Fossa,Hylochère,Potamochère'],
 ['🐸 Un amphibien','Grenouille,Crapaud,Rainette,Salamandre,Triton,Axolotl,Cécilie,Protée,Sonneur,Pélobate,Alyte|Crapaud accoucheur,Ouaouaron|Grenouille taureau,Dendrobate|Grenouille venimeuse,Pipa,Necture,Sirène,Euprocte,Grenouille de verre'],
 ['🐹 Un rongeur','Souris,Rat,Hamster,Écureuil,Castor,Marmotte,Cochon d’Inde|Cobaye,Gerbille,Chinchilla,Porc-épic,Mulot,Campagnol,Loir,Lérot,Capybara|Cabiai,Ragondin,Rat musqué,Gerboise,Lemming,Chien de prairie,Tamia,Octodon|Dègue,Agouti,Muscardin,Paca,Rat-taupe nu,Viscache,Mara,Polatouche|Écureuil volant,Hamster doré'],
 ['⚛️ Un élément chimique','Hydrogène,Hélium,Lithium,Béryllium,Bore,Carbone,Azote,Oxygène,Fluor,Néon,Sodium,Magnésium,Aluminium,Silicium,Phosphore,Soufre,Chlore,Argon,Potassium,Calcium,Scandium,Titane,Vanadium,Chrome,Manganèse,Fer,Cobalt,Nickel,Cuivre,Zinc,Gallium,Germanium,Arsenic,Sélénium,Brome,Krypton,Rubidium,Strontium,Yttrium,Zirconium,Niobium,Molybdène,Technétium,Ruthénium,Rhodium,Palladium,Argent,Cadmium,Indium,Étain,Antimoine,Tellure,Iode,Xénon,Césium,Baryum,Lanthane,Cérium,Néodyme,Europium,Gadolinium,Ytterbium,Hafnium,Tantale,Tungstène,Osmium,Iridium,Platine,Or,Mercure,Thallium,Plomb,Bismuth,Polonium,Astate,Radon,Francium,Radium,Actinium,Thorium,Uranium,Neptunium,Plutonium,Américium,Curium,Californium,Einsteinium,Fermium,Mendélévium,Nobélium,Oganesson'],
 ['🌙 Une lune (un satellite naturel)','Lune,Phobos,Déimos,Io,Europe,Ganymède,Callisto,Amalthée,Titan,Encelade,Mimas,Rhéa,Japet,Dioné,Téthys,Hypérion,Phœbé|Phoebé,Pan,Triton,Néréide,Protée,Miranda,Titania,Obéron,Ariel,Umbriel,Charon'],
 ['💪 Un muscle','Biceps,Triceps,Quadriceps,Deltoïde,Pectoral,Abdominaux|Abdos,Fessier|Grand fessier,Trapèze,Diaphragme,Ischio-jambiers,Adducteur,Dorsal|Grand dorsal,Langue,Couturier|Sartorius,Masséter,Soléaire,Gastrocnémien|Jumeaux|Mollet,Oblique,Psoas,Orbiculaire,Sterno-cléido-mastoïdien,Myocarde|Cœur,Rhomboïde,Grand droit,Dentelé,Tibial,Brachial,Temporal,Buccinateur,Sphincter'],
 ['🦖 Un dinosaure','Tyrannosaure|T-rex|Tyrannosaurus,Tricératops,Vélociraptor,Diplodocus,Brachiosaure,Stégosaure,Ankylosaure,Iguanodon,Spinosaure,Allosaure,Parasaurolophus,Pachycéphalosaure,Argentinosaure,Carnotaure,Giganotosaure,Apatosaure,Brontosaure,Compsognathus,Oviraptor,Gallimimus,Deinonychus,Dilophosaure,Baryonyx,Protocératops,Maiasaura,Edmontosaure,Utahraptor,Microraptor,Coelophysis,Plateosaure,Mégalosaure,Styracosaure,Archéoptéryx'],
 ['🍄 Un champignon','Cèpe|Bolet,Girolle|Chanterelle,Morille,Truffe,Amanite,Amanite tue-mouches,Champignon de Paris,Pleurote,Shiitaké,Trompette de la mort,Vesse-de-loup,Russule,Lactaire,Coulemelle|Lépiote,Pied-de-mouton,Levure,Pénicillium,Mousseron,Clitocybe,Cortinaire,Oronge,Pézize,Psilocybe,Bolet Satan,Langue de bœuf,Oreille de Judas,Polypore,Armillaire,Coprin,Hydne,Rosé des prés'],
 ['🦅 Un rapace','Aigle,Faucon,Buse,Épervier,Vautour,Condor,Milan,Busard,Hibou,Chouette,Grand-duc,Effraie,Harfang,Balbuzard,Autour,Crécerelle,Pygargue,Gypaète,Circaète,Hobereau,Émerillon,Caracara,Serpentaire|Secrétaire,Harpie,Chevêche,Faucon pèlerin,Aigle royal,Hulotte,Percnoptère'],
 ['🦀 Un crustacé','Crabe,Homard,Langouste,Crevette,Écrevisse,Langoustine,Tourteau,Araignée de mer,Krill,Cloporte,Bernard-l’ermite,Étrille,Gambas,Balane|Bernache,Daphnie,Puce de mer|Talitre,Copépode,Cigale de mer,Crabe des cocotiers,Squille|Crevette-mante,Anatife,Gammare,Artémia'],
 ['🌈 Une couleur de l’arc-en-ciel','Rouge,Orange,Jaune,Vert,Bleu,Indigo,Violet'],
 ['🌱 Une partie d’une plante','Racine,Tige,Feuille,Fleur,Pétale,Sépale,Étamine,Pistil,Pollen,Graine,Fruit,Bourgeon,Épine,Sève,Tronc,Branche,Écorce,Bulbe,Tubercule,Ovaire,Stigmate,Nectar,Rhizome,Vrille,Nervure,Pédoncule,Cotylédon,Radicelle,Aiguille,Noyau,Pépin'],
 ['🔬 Un instrument scientifique','Microscope,Télescope,Thermomètre,Baromètre,Balance,Boussole,Loupe,Pipette,Éprouvette,Bécher,Burette,Erlenmeyer,Sismographe,Anémomètre,Hygromètre,Pluviomètre,Chronomètre,Stéthoscope,Spectroscope,Oscilloscope,Voltmètre,Ampèremètre,Multimètre,Centrifugeuse,Lunette astronomique,Altimètre,Manomètre,Dynamomètre,Pied à coulisse,Compteur Geiger,Ballon à fond rond,Bec Bunsen,Sextant,Densimètre'],
 ['🧊 Un animal des pôles','Ours polaire|Ours blanc,Manchot,Manchot empereur,Phoque,Morse,Renard polaire|Renard arctique,Harfang,Orque,Narval,Béluga,Bœuf musqué,Renne|Caribou,Lièvre arctique,Loup arctique,Lemming,Otarie,Éléphant de mer,Krill,Albatros,Sterne arctique,Macareux,Léopard de mer,Hermine,Glouton,Baleine boréale,Phoque du Groenland,Morue polaire,Pétrel'],
 ['⚡ Une source d’énergie','Soleil|Solaire|Énergie solaire,Vent|Éolien|Énergie éolienne,Pétrole,Charbon,Gaz naturel|Gaz,Nucléaire|Uranium,Eau|Hydraulique|Barrage,Bois|Biomasse,Géothermie,Marées|Marémotrice,Hydrogène,Biogaz,Vagues|Houlomotrice,Muscles|Force humaine,Électricité,Essence,Diesel|Gazole,Pile|Batterie'],
 ['☁️ Un type de nuage','Cumulus,Cirrus,Stratus,Cumulonimbus,Nimbostratus,Altocumulus,Altostratus,Cirrocumulus,Cirrostratus,Stratocumulus,Nimbus,Brouillard,Lenticulaire,Mammatus,Pyrocumulus']
];
const UNIQ_C=UNIQ.map(([,l])=>{ const m=new Map(); for(const g of l.split(',')){ const alt=g.split('|'); for(const a of alt) m.set(canon(a),canon(alt[0])); } return m; });

/* ---------- Questions mélangées (pour la mise et la corde) ---------- */
const genCri=k=>{ const [a,v,no=[]]=CRIS[k], f=melange([...new Set(CRIS.map(x=>x[1]))].filter(x=>x!==v&&!no.includes(x))).slice(0,3); return mel(`<p>Quel est le bon verbe ?</p><h2>${a}…</h2>`,v,f,{rv:`${a} ${v} !`}); };
const genFrise=n=>{ let l; do l=melange(FRISE).slice(0,n); while(l.some((x,i)=>l.some((y,j)=>i!==j&&Math.abs(x[1]-y[1])<20))); const s=[...l].sort((a,b)=>a[1]-b[1]); return mel('<h2>Laquelle est la plus ancienne ?</h2>',s[0][0],s.slice(1).map(x=>x[0]),{rv:s.map(x=>`${x[0]} : <b>${annee(x)}</b>`).join('<br>')}); };
const CATS=[
 ['🚀 Espace',()=>{ const [q,b,...f]=auPif(ESPACE); return mel(`<h2>${q}</h2>`,b,f); }],
 ['⚗️ Chimie',()=>{ const k=hasard(ELEM.length); return mel(`<p>Quel élément a pour symbole</p><div class="gros">${ELEM[k][0]}</div>`,ELEM[k][1],melange(ELEM.filter((_,i)=>i!==k)).slice(0,3).map(x=>x[1])); }],
 ['🫀 Corps humain',()=>{ const [n,z]=auPif(ZONE); return mel(`<p>Où se trouve…</p><h2>${n}</h2>`,ZONES[z],melange(ZONES.filter((_,i)=>i!==z)).slice(0,3)); }],
 ['📣 Cris d’animaux',()=>genCri(hasard(CRIS.length))],
 ['💡 Inventions',()=>genFrise(4)],
 ['🦎 Vrai ou faux animaux',()=>{ const [t,v]=auPif(BESTIOLE); return {q:`<h2>${t}</h2>`,c:['✅ Vrai','❌ Faux'],b:v?0:1}; }]
];

/* ---------- Modèle de quiz : une question à la fois, pour tous (o.qui = qui a le droit de répondre) ---------- */
const quiz1=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
 init(e){ e.i=0; e.sc={}; o.debut?.(e); this.tour(e); },
 qui(e){ return o.qui?o.qui(e):actifs(); },
 tour(e){ if(actifs().length<2||o.stop?.(e)) return this.clore(e); e.r={}; e.w={}; e.ord=[]; o.avant?.(e); e.c=o.gen(e); phase('q',o.duree); },
 clore(e){ o.clore?.(e); terminer(); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!this.qui(e).includes(p)||!Number.isInteger(a.c)||a.c<0||a.c>=e.c.c.length) return; e.r[p]=a.c;
  const ok=a.c===e.c.b, reste=Math.max(0,S.fin-Date.now())/o.duree, x=o.pts?o.pts(e,p,ok,reste):ok?Math.round(40+60*reste):0; if(ok) e.ord.push(p); if(x){ e.w[p]=x; gagner(p,x); }
  if(this.qui(e).every(i=>e.r[i]!==undefined)) this.rep(e); },
 rep(e){ o.apres?.(e); phase('rep',o.pause||3500); },
 fin(e){ if(S.p==='q') this.rep(e); else if(++e.i<o.n) this.tour(e); else this.clore(e); },
 vue(e){ const {q,c,b,rv}=e.c, r=S.p==='rep', m=e.r[moi], l=this.qui(e), peut=l.includes(moi)||m!==undefined;
  const bt=c.map((x,i)=>bouton(r||m!==undefined||!peut?null:{c:i},x,r&&i===b?'bon':m===i?(r?'faux':'sel'):''));
  let d=''; if(r){ const lst=S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+e.w[i]:e.r[i]===b?'✅':'❌')).join(''); d=(rv?`<p class="centre">${rv}</p>`:'')+(lst||'<p class="centre">Personne n’a répondu !</p>'); }
  else if(!peut) d=`<p class="centre">${o.spect||'Tu regardes cette manche 👀'}</p>`; else if(m!==undefined) d=patience(e,l);
  return {a:`<p class="centre">${e.i+1} sur ${o.n}${o.haut?' · '+o.haut(e):''}</p><div class="carte centre">${q}</div>`,b:o.col?gx(o.col,bt,o.taille||''):`<div class="choix">${bt.join('')}</div>`,d}; }});
const propose=(v,haut)=>{ let r=Number((v*(haut?2+Math.random()*1.5:.25+Math.random()*.2)).toPrecision(2)); if(v>=3&&Number.isInteger(v)) r=Math.max(1,Math.round(r)); return r; };

/* ---------- Jeux en solo sur son écran ---------- */
const COMP={A:'T',T:'A',C:'G',G:'C'};
const brin=(g,n)=>{ let x=g, s=''; for(let i=0;i<n;i++){ x=lcg(x+i); s+='ATCG'[x%4]; } return s; };
const orb={ per:(i,k)=>Math.max(450,1300-220*k-120*i), larg:k=>.2-.04*k,
 cible(g,i,k){ let x=g+i*131+k*977+1; for(let n=0;n<3;n++) x=lcg(x); return .15+.7*(x%1000)/1000; },
 pos(L,i,t){ const P=this.per(i,L.f||0), u=(((t-L.ts)%P)+P)%P/P; return u<.5?u*2:2-u*2; } };
const PAS_R=(()=>{ for(const s of [7,11,13,17,19,23]) if(pgcd(s,REGNE.length)===1) return s; return 1; })();
const itemR=(e,L)=>REGNE[(e.g+L.n*PAS_R)%REGNE.length];

Object.assign(JEUX,{
 a1fusee:quiz1({ico:'🚀',nom:'Compte à rebours',txt:'Quiz de l’espace : 7 secondes par question, chaque dixième compte',n:12,duree:7000,pause:2800,
  debut(e){ e.q=tirerNeuf('A1ESPACE',ESPACE.length,12); },
  gen:e=>{ const [q,b,...f]=ESPACE[e.q[e.i]]; return mel(`<h2>${q}</h2>`,b,f); },
  pts:(e,p,ok,reste)=>ok?Math.round(30+90*reste):0, haut:()=>'⏱️ 7 s !'}),

 a1bestiole:quiz1({ico:'🦎',nom:'Vrai ou bête ?',txt:'Vrai ou faux sur les animaux : enchaîne les bonnes réponses pour multiplier tes points',n:10,duree:11000,
  debut(e){ e.q=tirerNeuf('A1BEST',BESTIOLE.length,10); },
  gen:e=>{ const [t,v]=BESTIOLE[e.q[e.i]]; return {q:`<h2>${t}</h2>`,c:['✅ Vrai','❌ Faux'],b:v?0:1,rv:v?'C’est vrai !':'C’est faux !'}; },
  pts(e,p,ok,reste){ if(!ok){ e.sc[p]=0; return 0; } e.sc[p]=Math.min(5,(e.sc[p]||0)+1); return 15*e.sc[p]+Math.round(15*reste); },
  apres(e){ for(const i of actifs()) if(e.r[i]===undefined) e.sc[i]=0; },
  haut:e=>'🔥 série ×'+(e.sc[moi]||0)}),

 a1planetes:{ico:'🪐',nom:'Range l’Univers',txt:'Planètes, étoiles, bêtes : remets 4 choses dans le bon ordre',
  init(e){ e.i=0; e.ser=tirerNeuf('A1RANGS',RANGS.length,RANGS.length); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.k=e.ser[e.i%e.ser.length]; e.it=melange(RANGS[e.k][2].map((_,i)=>i)).slice(0,4); e.s={}; e.w={}; e.r={}; phase('q',25000); },
  bon(e){ const R=RANGS[e.k]; return [0,1,2,3].sort((a,b)=>(R[2][e.it[a]][1]-R[2][e.it[b]][1])*R[1]); },
  action(e,p,a){ if(S.p!=='q'||e.w[p]!==undefined) return; const l=e.s[p]??=[]; if(a.u){ l.pop(); return; } if(!Number.isInteger(a.t)||a.t<0||a.t>3||l.includes(a.t)) return; l.push(a.t);
   if(l.length===4){ const b=this.bon(e), n=l.filter((x,i)=>x===b[i]).length; e.w[p]=n*20+(n===4?Math.round(20+40*Math.max(0,S.fin-Date.now())/25000):0); e.r[p]=1; gagner(p,e.w[p]); if(actifs().every(i=>e.w[i]!==undefined)) phase('res',6000); } },
  fin(e){ if(S.p==='q') phase('res',6000); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const R=RANGS[e.k], nomI=j=>R[2][e.it[j]][0], haut=titre(`Manche ${e.i+1} sur 6`,`<h2>${R[0]}</h2>`);
   if(S.p==='res') return {a:haut,b:`<div class="carte">${this.bon(e).map((j,n)=>rang(`${n+1}. ${nomI(j)}`,R[2][e.it[j]][2])).join('')}</div>`,d:S.ordre.filter(i=>e.s[i]).map(i=>rang(nom(i),e.w[i]!==undefined?'+'+e.w[i]:'pas fini')).join('')};
   const l=e.s[moi]||[], fini=e.w[moi]!==undefined;
   return {a:haut,b:`<p class="centre">${l.length?'Ton ordre : '+l.map((j,n)=>`<b>${n+1}.</b> ${nomI(j)}`).join(' · '):'Touche-les dans l’ordre demandé : d’abord celui qui vient en 1er'}</p><div class="choix">${[0,1,2,3].map(j=>bouton(fini||l.includes(j)?null:{t:j},nomI(j),l.includes(j)?'pale':'','min-height:80px')).join('')}</div>${!fini&&l.length?`<button class="large" data-a='{"u":1}'>↩️ Annuler le dernier</button>`:''}`,
    d:fini?`<h2 class="centre">✅ +${e.w[moi]}</h2>${patience(e,actifs())}`:''}; }},

 a1poids:{ico:'⚖️',nom:'Qui pèse le plus ?',txt:'Deux bêtes, une balance : une erreur et tu es éliminé',
  init(e){ e.v=actifs(); e.i=0; e.k=0; this.tour(e); },
  tour(e){ e.v=e.v.filter(i=>!hors(i)); if(actifs().length<2) return terminer(); if(e.v.length<2) e.v=actifs(); let a,b; do{ a=hasard(POIDS.length); b=hasard(POIDS.length); }while(a===b||Math.max(POIDS[a][2],POIDS[b][2])/Math.min(POIDS[a][2],POIDS[b][2])<2.5); e.c=[a,b]; e.b=POIDS[a][2]>POIDS[b][2]?0:1; e.r={}; e.g=0; e.mort=[]; phase('q',9000); },
  action(e,p,a){ if(S.p==='q'&&e.v.includes(p)&&e.r[p]===undefined&&[0,1].includes(a.c)){ e.r[p]=a.c; if(e.v.every(i=>e.r[i]!==undefined||hors(i))) this.res(e); } },
  res(e){ const s=e.v.filter(i=>e.r[i]===e.b); for(const i of s) gagner(i,15); e.mort=s.length?e.v.filter(i=>!s.includes(i)):[]; if(s.length) e.v=s; e.g=e.v.length===1; if(e.g){ gagner(e.v[0],80); e.k++; } phase('res',3800); },
  fin(e){ if(S.p==='q') return this.res(e); if(e.g){ if(e.k>=3) return terminer(); e.v=actifs(); } if(++e.i>=25) terminer(); else this.tour(e); },
  vue(e){ const res=S.p==='res', d=e.v.includes(moi), m=e.r[moi], lab=x=>`<span style="font-size:3rem">${x[0]}</span><br><b>${x[1]}</b>${res?'<br>'+masse(x[2]):''}`;
   return {a:`<p class="centre">Manche ${Math.min(3,e.k+(res&&e.g?0:1))} sur 3 · encore ${e.v.length} en lice</p><h2 class="centre">Qui pèse le plus lourd ?</h2><p class="centre"><small>Une erreur et tu es éliminé de la manche. Le dernier encore en lice gagne +80.</small></p>`,
    b:`<div class="choix">${e.c.map((k,n)=>bouton(!res&&d&&m===undefined?{c:n}:null,lab(POIDS[k]),res&&n===e.b?'bon':m===n?(res?'faux':'sel'):'','min-height:150px')).join('')}</div>`,
    d:res?`<h2 class="centre">${e.g?'🏆 '+nom(e.v[0])+' gagne la manche !':e.mort.length?'💀 Éliminé : '+e.mort.map(nom).join(', '):'Tout le monde reste en lice !'}</h2>`:!d?'<p class="centre">💀 Éliminé : attends la prochaine manche</p>':m!==undefined?patience(e,e.v):''}; }},

 a1indices:{ico:'🔎',nom:'L’animal mystère',txt:'Les indices tombent un par un : trouve la bête avant les autres',
  init(e){ e.q=tirerNeuf('A1MYST',MYST.length,6); e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.f=[]; phase('q',30000); },
  idx:()=>Math.max(0,Math.min(4,Math.floor((30000-Math.max(0,S.fin-Date.now()))/6000))),
  action(e,p,a){ if(S.p!=='q'||e.r[p]||typeof a.x!=='string') return; const x=canon(a.x.slice(0,40)); if(!x) return;
   if(MYST[e.q[e.i]][0].split('|').some(n=>canon(n)===x)){ e.r[p]=100-18*this.idx(); gagner(p,e.r[p]); if(tous(e.r)) phase('res',4500); } else e.f=[...e.f,[p,a.x.slice(0,30)]].slice(-5); },
  fin(e){ if(S.p==='q') phase('res',4500); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const m=MYST[e.q[e.i]], res=S.p==='res', n=res?5:this.idx()+1, nm=m[0].split('|')[0].replace(/ /g,'-');
   return {a:`<p class="centre">Animal ${e.i+1} sur 6 · indice ${Math.min(n,5)} sur 5 · ${res?'':'vaut '+(100-18*(n-1))+' pts'}</p><div class="carte">${m.slice(1,1+n).map((t,k)=>`<p>${k===n-1&&!res?'👉 ':'🔹 '}${t}</p>`).join('')}</div>`,
    b:res?`<h2 class="centre">C’était : ${nm[0].toUpperCase()+nm.slice(1)} !</h2>`:e.r[moi]?`<h2 class="centre">✅ Trouvé ! +${e.r[moi]}</h2>`:(e.f.length?'':`<p class="centre"><small>Écris le nom de l’animal. Tu peux tenter autant de fois que tu veux : plus tu trouves tôt, plus ça rapporte.</small></p>`)+saisie('C’est quel animal ?',40),
    d:res?S.ordre.filter(i=>e.r[i]).map(i=>rang(nom(i),'✅ +'+e.r[i])).join('')||'<p class="centre">Personne n’a trouvé !</p>':`<p>${e.f.map(([p,x])=>`<b>${nom(p)}</b> : ${esc(x)} ❌`).join('<br>')}</p>`}; }},

 a1chaine:{ico:'🦈',nom:'La chaîne alimentaire',txt:'Ensemble, chacun son tour : qui mange qui ? Ne cassez pas la chaîne',
  init(e){ e.o=melange(actifs()); e.t=-1; e.n=0; e.max=Math.min(20,Math.max(10,e.o.length*3)); e.ok=0; e.sac=tirerNeuf('A1CHAINE',CHAINES.length,CHAINES.length); e.ci=0; e.der=null; this.chaine(e); this.tour(e); },
  chaine(e){ e.ch=e.sac[e.ci++%e.sac.length]; e.k=0; },
  tour(e){ if(actifs().length<2||e.n>=e.max) return terminer(); for(let k=0;k<e.o.length;k++){ e.t=(e.t+1)%e.o.length; if(!hors(e.o[e.t])) break; }
   const C=CHAINES[e.ch], pool=(e.k===0?[...PLANTES_C,...CARNI_C]:[...PLANTES_C,...HERBI_C]).filter(x=>!C.includes(x)); e.c=mel('',C[e.k+1],melange([...new Set(pool)]).slice(0,3)); phase('tour',12000); },
  jouer(e,c){ const p=e.o[e.t], C=CHAINES[e.ch], ok=c===e.c.b; e.n++; e.der={p,ok,bon:e.c.c[e.c.b],pris:c>=0?e.c.c[c]:null,vu:C.slice(0,e.k+2),cur:C[e.k]};
   if(ok){ gagner(p,30); for(const i of actifs()) gagner(i,10); e.k++; if(e.k>=C.length-1){ e.der.complet=1; e.ok++; for(const i of actifs()) gagner(i,40); this.chaine(e); } } else this.chaine(e); phase('vu',3000); },
  action(e,p,a){ if(S.p==='tour'&&p===e.o[e.t]&&Number.isInteger(a.c)&&a.c>=0&&a.c<e.c.c.length) this.jouer(e,a.c); },
  fin(e){ if(S.p==='tour') this.jouer(e,-1); else this.tour(e); },
  vue(e){ const haut=`<p class="centre">Tour ${Math.min(e.n+1,e.max)} sur ${e.max} · chaînes complètes : ${e.ok} 🏅</p>`;
   if(S.p==='vu'){ const d=e.der; return {a:haut,b:`<div class="carte centre"><p>${d.vu.join(' → ')}</p><h2>${d.ok?(d.complet?'🏆 Chaîne complète ! +40 pour tous':'✅ Bien joué '+nom(d.p)+' !'):`💥 Chaîne cassée ! ${d.pris?esc(d.pris)+' ne mange pas '+d.cur:'Trop tard'}`}</h2>${d.ok?'':`<p>La bonne réponse : <b>${d.bon}</b></p>`}</div>`}; }
   const C=CHAINES[e.ch], j=e.o[e.t]===moi;
   return {a:haut,b:`<div class="carte centre"><p>${C.slice(0,e.k+1).join(' → ')} → ❓</p><h2>Qui mange : ${C[e.k]} ?</h2></div><p class="centre">${j?'👉 À toi de choisir qui le mange !':'Au tour de '+nom(e.o[e.t])}</p><p class="centre"><small>Bonne réponse : +30 pour celui qui joue, +10 pour tout le monde. Chaîne complète : +40 pour tous.</small></p><div class="choix">${e.c.c.map((x,i)=>bouton(j?{c:i}:null,x,'','min-height:70px')).join('')}</div>`}; }},

 a1corps:quiz1({ico:'🫀',nom:'Le corps en chiffres',txt:'Plus ou moins ? Les vrais chiffres de ton corps',n:10,duree:12000,pause:4200,
  debut(e){ e.q=tirerNeuf('A1CORPS',CORPS.length,10); },
  gen:e=>{ const [s,v,u,aff]=CORPS[e.q[e.i]], h=hasard(2), p=propose(v,h); return {q:`<p>${s}</p><h2>Plus ou moins de ${fmt(p)} ${accord(p,u)} ?</h2>`,c:['⬆️ Plus','⬇️ Moins'],b:h?1:0,rv:'Réponse : <b>'+aff+'</b>'}; }}),

 a1frise:quiz1({ico:'⏳',nom:'Le plus ancien',txt:'Trois inventions : laquelle est née en premier ?',n:8,duree:14000,pause:5000,gen:()=>genFrise(3)}),

 a1element:{ico:'⚗️',nom:'L’élément mystère',txt:'Quatre indices sur un élément chimique : réponds tôt pour gagner gros, un seul essai',
  init(e){ e.q=tirerNeuf('A1ELEM',ELEM.length,7); e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const k=e.q[e.i]; e.r={}; e.w={}; e.g=melange([k,...melange([...ELEM.keys()].filter(x=>x!==k)).slice(0,11)]); e.b=e.g.indexOf(k); phase('q',24000); },
  idx:()=>Math.max(0,Math.min(3,Math.floor((24000-Math.max(0,S.fin-Date.now()))/6000))),
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.g.length) return; e.r[p]=a.c; if(a.c===e.b){ e.w[p]=[100,70,45,25][this.idx()]; gagner(p,e.w[p]); } if(tous(e.r)) phase('res',4500); },
  fin(e){ if(S.p==='q') phase('res',4500); else if(++e.i<7) this.tour(e); else terminer(); },
  vue(e){ const x=ELEM[e.g[e.b]], res=S.p==='res', n=res?4:this.idx()+1, m=e.r[moi];
   return {a:`<p class="centre">${e.i+1} sur 7 · indice ${n} sur 4${res?'':' · vaut '+[100,70,45,25][n-1]+' pts'}</p><div class="carte">${x.slice(2,2+n).map((t,k)=>`<p>${k===n-1&&!res?'👉 ':'🔹 '}${t}</p>`).join('')}</div>`,
    b:gx(4,e.g.map((k,i)=>bouton(res||m!==undefined?null:{c:i},`<b style="font-size:1.5rem">${ELEM[k][0]}</b><small>${ELEM[k][1]}</small>`,res&&i===e.b?'bon':m===i?(res?'faux':'sel'):'')),'max-width:min(420px,60dvh)'),
    d:res?`<h2 class="centre">C’était ${x[1]} (${x[0]})</h2>`+S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+e.w[i]:'❌ '+ELEM[e.g[e.r[i]]][0])).join(''):m!==undefined?patience(e,actifs()):'<p class="centre"><small>Un nouvel indice toutes les 6 secondes. Un seul essai : plus tu réponds tôt, plus tu gagnes.</small></p>'}; }},

 a1encadre:{ico:'🎯',nom:'Le bon encadrement',txt:'Donne une fourchette : plus elle est serrée autour de la vraie valeur, plus tu gagnes',
  init(e){ e.q=tirerNeuf('A1ENC',ENC.length,6); e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; phase('q',35000); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!Array.isArray(a.v)||a.v.length!==2) return; const n=a.v.map(s=>parseFloat(String(s).replace(/\s/g,'').replace(',','.').replace('−','-'))); if(!n.every(Number.isFinite)||n.some(x=>Math.abs(x)>1e15)) return; e.r[p]=n[0]<=n[1]?n:[n[1],n[0]]; if(tous(e.r)) this.res(e); },
  res(e){ const v=ENC[e.q[e.i]][1], ld={}; for(const p in e.r){ const [lo,hi]=e.r[p]; if(lo<=v&&v<=hi){ const w=(hi-lo)/Math.abs(v); ld[p]=w; e.w[p]=Math.max(10,Math.round(100-25*Math.log10(1+w*20))); } else e.w[p]=0; }
   const mn=Math.min(...Object.values(ld)); for(const p in ld) if(ld[p]===mn){ e.w[p]+=30; e.top=p; } for(const p in e.w) if(e.w[p]) gagner(p,e.w[p]); phase('res',6500); },
  fin(e){ if(S.p==='q') this.res(e); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const [q,v,u,aff]=ENC[e.q[e.i]], m=e.r[moi], haut=titre(`Question ${e.i+1} sur 6`,`<p>Encadre…</p><h2>${q}</h2><p>(en ${u})</p>`);
   if(S.p==='res') return {a:haut,b:`<h2 class="centre">Réponse : ${aff}</h2>`,d:S.ordre.filter(i=>e.r[i]).map(i=>rang(`${nom(i)} : ${fmt(e.r[i][0])} à ${fmt(e.r[i][1])}`,e.w[i]?'✅ +'+e.w[i]:'❌ raté')).join('')||'<p class="centre">Personne n’a répondu !</p>'};
   return {a:haut,b:m?`<h2 class="centre">Ta fourchette : ${fmt(m[0])} à ${fmt(m[1])}</h2>${patience(e,actifs())}`:`<form class="ligne" data-f="3"><input inputmode="${v<0?'text':'decimal'}" autocomplete="off" placeholder="Au moins…" aria-label="Au moins"><input inputmode="${v<0?'text':'decimal'}" autocomplete="off" placeholder="Au plus…" aria-label="Au plus"><button class="pri">OK</button></form><p class="centre">La valeur doit être dedans. La fourchette la plus serrée gagne un bonus de 30 !</p>`}; }},

 a1cri:quiz1({ico:'📣',nom:'Qui crie comme ça ?',txt:'Le bon verbe pour chaque cri d’animal. 3 vies, pas une de plus',n:15,duree:9000,
  debut(e){ e.q=tirerNeuf('A1CRIS',CRIS.length,15); e.vie={}; for(const i of actifs()) e.vie[i]=3; },
  qui:e=>actifs().filter(i=>e.vie[i]>0),
  avant(e){ e.el=actifs().filter(i=>e.vie[i]>0); },
  gen:e=>genCri(e.q[e.i]),
  pts(e,p,ok,reste){ if(ok) return 20+Math.round(30*reste); e.vie[p]--; return 0; },
  apres(e){ for(const i of e.el||[]) if(e.r[i]===undefined&&e.vie[i]>0) e.vie[i]--; },
  stop:e=>actifs().filter(i=>e.vie[i]>0).length<=1,
  clore(e){ for(const i of actifs()) if(e.vie[i]>0) gagner(i,80); },
  haut:e=>e.vie[moi]>0?'❤️'.repeat(e.vie[moi]):'💀 éliminé', spect:'💀 Plus de vies : regarde les autres !'}),

 a1savant:{ico:'🧪',nom:'Le savant menteur',txt:'Un mot savant bizarre : invente une fausse définition et piège les autres',
  init(e){ e.q=tirerNeuf('A1SAVANT',SAVANT.length,3); e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.f={}; e.r={}; e.w={}; e.trouve={}; e.o=[]; phase('ecrit',45000); },
  peut:(e,i)=>!e.trouve[i],
  action(e,p,a){ const vrai=SAVANT[e.q[e.i]][1];
   if(S.p==='ecrit'&&e.f[p]===undefined&&!e.trouve[p]&&typeof a.x==='string'){ const x=a.x.replace(/\s+/g,' ').trim().slice(0,90); if(!x) return; if(canon(x)===canon(vrai)){ e.trouve[p]=1; e.w[p]=60; gagner(p,60); } else e.f[p]=x; if(actifs().every(i=>e.f[i]!==undefined||e.trouve[i])) this.vote(e); }
   else if(S.p==='vote'&&e.r[p]===undefined&&this.peut(e,p)&&Number.isInteger(a.c)&&a.c>=0&&a.c<e.o.length&&!e.o[a.c].a.includes(p)){ e.r[p]=a.c; if(actifs().every(i=>e.r[i]!==undefined||!this.peut(e,i))) this.res(e); } },
  vote(e){ const vrai=SAVANT[e.q[e.i]][1], l=[{t:vrai,a:[],v:1}]; for(const p in e.f){ const k=canon(e.f[p]), o=l.find(x=>canon(x.t)===k); if(o) o.a.push(p); else l.push({t:e.f[p],a:[p],v:0}); }
   for(const f of melange(FAUX_DEF)){ if(l.length>=4) break; if(!l.some(x=>canon(x.t)===canon(f))) l.push({t:f,a:[],v:0}); } e.o=melange(l); phase('vote',30000); },
  res(e){ for(const p in e.r){ const o=e.o[e.r[p]]; if(o.v){ e.w[p]=(e.w[p]||0)+60; gagner(p,60); } else for(const q of o.a){ e.w[q]=(e.w[q]||0)+40; gagner(q,40); } } phase('res',7500); },
  fin(e){ if(S.p==='ecrit') this.vote(e); else if(S.p==='vote') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const [mot]=SAVANT[e.q[e.i]], haut=titre(`Mot ${e.i+1} sur 3`,`<p>Que veut dire…</p><h2 style="overflow-wrap:anywhere">${mot}</h2>`);
   if(S.p==='ecrit') return {a:haut,b:e.trouve[moi]?'<h2 class="centre">🤓 Tu connaissais la vraie définition : +60 !</h2>':e.f[moi]!==undefined?`<p class="centre">✅ Ta fausse définition : « ${esc(e.f[moi])} »</p><p class="centre">${actifs().filter(i=>e.f[i]!==undefined||e.trouve[i]).length} sur ${actifs().length} ont écrit…</p>`:`<p class="centre">Invente une définition qui a l’air vraie : chaque joueur piégé te rapporte 40 points.</p>${saisie('Ma fausse définition…',90)}`};
   if(S.p==='vote'){ const m=e.r[moi]; return {a:haut,b:!this.peut(e,moi)?'<p class="centre">Tu connais la réponse : regarde les autres tomber dans le piège 😏</p>':`<p class="centre">${m===undefined?'Laquelle est la vraie ?':'Vote enregistré !'}</p>`,
    d:`<div class="liste">${e.o.map((o,i)=>bouton(m!==undefined||!this.peut(e,moi)||o.a.includes(moi)?null:{c:i},esc(o.t)+(o.a.includes(moi)?' <small>(la tienne)</small>':''),m===i?'sel':'')).join('')}</div>`}; }
   return {a:haut,b:`<div class="liste">${e.o.map((o,i)=>`<div class="carte ${o.v?'bon':''}"><b>${esc(o.t)}</b><small>${o.v?'✅ LA VRAIE':o.a.length?'Inventée par '+o.a.map(nom).join(', '):'Piège du labo 🧪'}${S.ordre.some(p=>e.r[p]===i)?' · choisie par '+S.ordre.filter(p=>e.r[p]===i).map(nom).join(', '):''}</small></div>`).join('')}</div>`,
    d:S.ordre.filter(i=>e.w[i]).map(i=>rang(nom(i),'+'+e.w[i])).join('')}; }},

 a1regne:course1({ico:'🍄',nom:'Animal, plante ou champignon ?',txt:'20 secondes pour classer un max d’êtres vivants (le corail ? l’éponge ?)',aide:'Classe-les vite ! Une erreur = un point en moins',duree:20000,min:0,max:200,dire:s=>s+' point'+(s>1?'s':''),
  vue:(e,L)=>{ L.s??=0; L.n??=0; const it=itemR(e,L), reste=Math.max(0,Math.ceil((20000-(performance.now()-L.t0))/1000));
   return {b:`<div class="carte centre"><h2 style="font-size:1.8rem">${it[0]}</h2></div><div class="choix" style="grid-template-columns:repeat(3,1fr)">${['🐾<br>Animal','🌱<br>Plante','🍄<br>Champignon'].map((x,i)=>`<button data-l="${i}" style="min-height:100px;touch-action:manipulation">${x}</button>`).join('')}</div>`,d:`<p class="centre">${L.flash||''} Score : <b>${L.s}</b> · ⏱️ ${reste} s</p>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini||L.t0===undefined||performance.now()-L.t0>20000) return; const it=itemR(e,L); if(+v===it[1]){ L.s++; L.flash='✅ '+it[0]+' !'; } else { L.s=Math.max(0,L.s-1); L.flash='❌ '+it[0]+' : '+['animal','plante','champignon'][it[1]]; } L.n++; }}),

 a1adn:course1({ico:'🧬',nom:'Copie l’ADN',txt:'Recopie le brin complémentaire : A avec T, C avec G. Le plus rapide gagne',aide:'A ↔ T · C ↔ G. Une erreur = +1 seconde',duree:30000,min:500,max:60000,mieux:-1,dire:s=>(s/1000).toFixed(1).replace('.',',')+' s',
  vue:(e,L)=>{ L.n??=0; L.pen??=0; const b=brin(e.g,8+2*e.i), st='font-size:1.7rem;letter-spacing:.15em;overflow-wrap:anywhere';
   return {b:`<div class="carte centre"><p>Brin à copier</p><div class="gros" style="${st}">${[...b].map((x,i)=>i===L.n?`<u>${x}</u>`:x).join('')}</div><p>Ta copie</p><div class="gros" style="${st}">${[...b].map((x,i)=>i<L.n?COMP[x]:'·').join('')}</div></div><div class="choix" style="grid-template-columns:repeat(4,1fr)">${[...'ATCG'].map(x=>`<button data-l="${x}" style="min-height:80px;font-size:1.8rem;touch-action:manipulation">${x}</button>`).join('')}</div>`,d:`<p class="centre">A ↔ T · C ↔ G${L.pen?` · pénalités : +${L.pen/1000} s`:''}</p>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini||!COMP[v]) return; const b=brin(e.g,8+2*e.i); if(v===COMP[b[L.n]]) L.n++; else L.pen+=1000; if(L.n>=b.length){ L.fini=1; L.s=Math.min(60000,Math.max(500,performance.now()-L.t0+L.pen)); agir({s:L.s}); } }}),

 a1zone:quiz1({ico:'🩻',nom:'Où c’est dans le corps ?',txt:'Os, organes, muscles : le premier qui trouve la bonne zone gagne gros',n:10,duree:10000,
  debut(e){ e.q=tirerNeuf('A1ZONE',ZONE.length,10); },
  gen:e=>{ const [n,z]=ZONE[e.q[e.i]]; return {q:`<p>Où se trouve…</p><h2>${n}</h2>`,c:ZONES,b:z}; },
  pts:(e,p,ok)=>ok?[100,60,40,25][Math.min(3,e.ord.length)]:0, haut:()=>'premier : 100 pts'}),

 a1mise:{ico:'🎰',nom:'Mise sur ton cerveau',txt:'Tu vois le thème, tu mises tes jetons, puis la question tombe',
  init(e){ e.o=actifs(); e.j={}; for(const i of e.o) e.j[i]=100; e.i=0; e.cats=melange([...CATS.keys()]); this.tour(e); },
  joueurs(e){ return e.o.filter(i=>!hors(i)); },
  tour(e){ if(actifs().length<2) return this.clore(e); e.m={}; e.r={}; e.w={}; e.cat=e.cats[e.i%e.cats.length]; e.c=null; for(const i of e.o) if(!e.j[i]) e.m[i]=0; phase('mise',12000); },
  question(e){ for(const i of e.o) e.m[i]??=Math.min(10,e.j[i]); e.c=CATS[e.cat][1](); phase('q',13000); },
  res(e){ for(const i of e.o){ const m=e.m[i]||0, ok=e.r[i]===e.c.b; e.w[i]=ok?m:-m; e.j[i]=Math.max(0,e.j[i]+e.w[i]); } phase('res',5000); },
  clore(e){ for(const i of e.o) if(e.j[i]) gagner(i,Math.min(600,e.j[i])); terminer(); },
  action(e,p,a){ if(!(p in e.j)) return;
   if(S.p==='mise'&&e.m[p]===undefined&&[10,25,50,-1].includes(a.m)){ e.m[p]=a.m<0?e.j[p]:Math.min(a.m,e.j[p]); if(this.joueurs(e).every(i=>e.m[i]!==undefined)) this.question(e); }
   else if(S.p==='q'&&e.r[p]===undefined&&Number.isInteger(a.c)&&a.c>=0&&a.c<e.c.c.length){ e.r[p]=a.c; if(this.joueurs(e).every(i=>e.r[i]!==undefined)) this.res(e); } },
  fin(e){ if(S.p==='mise') this.question(e); else if(S.p==='q') this.res(e); else if(++e.i<7) this.tour(e); else this.clore(e); },
  vue(e){ const j=e.j[moi], dans=j!==undefined, haut=`<p class="centre">Manche ${e.i+1} sur 7 · 💰 ${dans?j+' jetons':'tu regardes'}</p>`, scores=e.o.map(i=>rang(nom(i),(S.p==='res'?(e.w[i]>0?'✅ +':e.w[i]<0?'❌ −':'· ')+Math.abs(e.w[i])+' → ':'')+e.j[i]+' 💰')).join('');
   if(S.p==='mise'){ const m=e.m[moi]; return {a:haut+`<div class="carte centre"><p>Prochain thème</p><h2>${CATS[e.cat][0]}</h2></div>`,b:!dans?'':m!==undefined?`<h2 class="centre">Mise : ${m} 💰</h2>`:`<p class="centre">Combien tu mises ? Bonne réponse : tu gagnes autant que ta mise. Mauvaise réponse : tu la perds. À la fin, tes jetons deviennent des points.</p><div class="choix">${[10,25,50].map(x=>bouton(j>0?{m:x}:null,'💰 '+Math.min(x,j))).join('')}${bouton(j>0?{m:-1}:null,'🔥 Tapis ('+j+')','pri')}</div>`,d:scores}; }
   const {q,c,b}=e.c, r=S.p==='res', m=e.r[moi];
   return {a:haut+`<div class="carte centre"><p>${CATS[e.cat][0]} · ta mise : ${dans?e.m[moi]+' 💰':'—'}</p>${q}</div>`,b:`<div class="choix">${c.map((x,i)=>bouton(r||m!==undefined||!dans?null:{c:i},x,r&&i===b?'bon':m===i?(r?'faux':'sel'):'')).join('')}</div>`,d:r?scores:m!==undefined?patience(e,this.joueurs(e)):''}; }},

 a1memoire:{ico:'🦉',nom:'Mémoire du naturaliste',txt:'Mémorise la grille de bêtes et de plantes, puis retrouve qui était où',
  init(e){ e.i=0; this.tour(e); },
  taille:e=>[[9,3],[9,3],[12,4],[12,4],[16,4],[16,4]][e.i],
  tour(e){ if(actifs().length<2) return terminer(); const [n]=this.taille(e); e.g=melange(NATURE).slice(0,n); e.b=hasard(n); e.r={}; e.w={}; phase('voir',2500+n*250); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.g.length) return; e.r[p]=a.c; if(a.c===e.b){ e.w[p]=Math.round(50+50*Math.max(0,S.fin-Date.now())/10000); gagner(p,e.w[p]); } if(tous(e.r)) phase('res',3500); },
  fin(e){ if(S.p==='voir') phase('q',10000); else if(S.p==='q') phase('res',3500); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const [n,col]=this.taille(e), st='max-width:min(400px,54dvh)', m=e.r[moi], haut=`<p class="centre">Grille ${e.i+1} sur 6 · ${n} cases</p>`;
   if(S.p==='voir') return {a:haut+'<h2 class="centre">Mémorise ! 👀</h2>',b:gx(col,e.g.map(x=>bouton(null,`<i>${x}</i>`)),st)};
   if(S.p==='q') return {a:haut+`<h2 class="centre">Où était ${e.g[e.b]} ?</h2>`,b:gx(col,e.g.map((x,i)=>bouton(m!==undefined?null:{c:i},m===i?'📍':'❓',m===i?'sel':'')),st),d:m!==undefined?patience(e,actifs()):''};
   return {a:haut+`<h2 class="centre">${e.g[e.b]} était ici !</h2>`,b:gx(col,e.g.map((x,i)=>bouton(null,`<i>${x}</i>`,i===e.b?'bon':m===i?'faux':'pale')),st),d:S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+e.w[i]:'❌')).join('')}; }},

 a1unique:{ico:'💎',nom:'La réponse unique',txt:'Cite un exemple juste… que personne d’autre n’a eu l’idée de donner',
  init(e){ e.q=tirerNeuf('A1UNIQ',UNIQ.length,6); e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; e.k={}; phase('q',30000); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||typeof a.x!=='string') return; const x=a.x.replace(/\s+/g,' ').trim().slice(0,40); if(!x) return; e.r[p]=x; if(tous(e.r)) this.res(e); },
  res(e){ const M=UNIQ_C[e.q[e.i]], n={}; for(const p in e.r){ e.k[p]=M.get(canon(e.r[p]))||null; if(e.k[p]) n[e.k[p]]=(n[e.k[p]]||0)+1; } for(const p in e.k) if(e.k[p]){ e.w[p]=n[e.k[p]]===1?100:30; gagner(p,e.w[p]); } phase('res',6500); },
  fin(e){ if(S.p==='q') this.res(e); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const [t,l]=UNIQ[e.q[e.i]], haut=titre(`Manche ${e.i+1} sur 6`,`<p>Cite…</p><h2>${t}</h2>`);
   if(S.p==='res') return {a:haut,b:S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(`${nom(i)} : ${esc(e.r[i])}`,!e.k[i]?'❌ refusé':e.w[i]===100?'💎 unique +100':'👯 en double +30')).join('')||'<p class="centre">Personne n’a répondu !</p>',d:`<p class="centre"><small>Il y avait aussi : ${melange(l.split(',')).slice(0,5).map(x=>x.split('|')[0]).join(', ')}…</small></p>`};
   return {a:haut,b:e.r[moi]!==undefined?`<h2 class="centre">Ta réponse : ${esc(e.r[moi])}</h2>${patience(e,actifs())}`:`<p class="centre">Juste et unique : 100 pts. Juste mais quelqu’un a eu la même idée : 30 pts.</p>${saisie('Ma réponse…',40)}`}; }},

 a1orbite:course1({ico:'🛰️',nom:'Mise en orbite',txt:'Coupe les moteurs pile dans la zone verte : 3 fusées par manche',aide:'Touche « Coupe les moteurs » quand l’aiguille jaune passe dans la zone verte !',duree:15000,min:0,max:300,dire:s=>s+' points',
  vue:(e,L)=>{ L.f??=0; L.ts??=L.t0; const c=orb.cible(e.g,e.i,L.f), w=orb.larg(L.f);
   return {b:`<p class="centre">Fusée ${L.f+1} sur 3${L.der!==undefined?' · dernière : +'+L.der:''}</p><div style="position:relative;height:64px;background:var(--c);border-radius:14px;overflow:hidden;margin:10px 0"><b style="position:absolute;top:0;bottom:0;left:${((c-w/2)*100).toFixed(1)}%;width:${(w*100).toFixed(1)}%;background:#1c7a55"></b><b style="position:absolute;top:0;bottom:0;left:${(c*100).toFixed(1)}%;width:2px;background:#9ff0c4"></b><i id="a1aig" style="position:absolute;top:0;bottom:0;width:8px;margin-left:-4px;border-radius:4px;background:#ffd60a;left:0"></i></div><button class="large pri" data-l="1" style="min-height:120px;touch-action:manipulation"><span class="gros">🚀</span><br>Coupe les moteurs !</button>`,d:`<p class="centre">Total : <b>${L.sc||0}</b> points</p>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini||L.ts===undefined) return; const t=performance.now(), x=orb.pos(L,e.i,t), c=orb.cible(e.g,e.i,L.f), w=orb.larg(L.f), d=Math.abs(x-c);
   const p=d<=w/2?100-Math.round(d/(w/2)*30):Math.max(0,Math.round(70-(d-w/2)*250)); L.sc=(L.sc||0)+p; L.der=p; L.f++; L.ts=t; if(L.f>=3){ L.fini=1; L.s=L.sc; agir({s:L.sc}); } }}),

 a1corde:{ico:'🪢',nom:'Tir à la corde du savoir',txt:'Duel : chaque bonne réponse tire la corde de ton côté. Le public répond aussi',
  init(e){ e.d=deuxJoueurs(); e.pos=0; e.i=0; e.cats=melange([...CATS.keys()]); this.tour(e); },
  tour(e){ if(e.d.some(hors)){ const g=e.d.findIndex(i=>!hors(i)); return this.finir(e,g); } e.r={}; e.w={}; e.ti=-1; e.cat=e.cats[e.i%e.cats.length]; e.c=CATS[e.cat][1](); phase('q',12000); },
  finir(e,g){ e.g=g; if(g<0) e.d.forEach(i=>gagner(i,70)); else { gagner(e.d[g],150); gagner(e.d[1-g],30); } phase('res',5000); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.c.c.length) return; e.r[p]=a.c; const ok=a.c===e.c.b, k=e.d.indexOf(p);
   if(k<0){ if(ok){ e.w[p]=10; gagner(p,10); } return; }
   if(ok){ e.ti=k; e.pos+=k?1:-1; return phase('rep',3200); } if(e.d.every(i=>e.r[i]!==undefined)) phase('rep',3200); },
  fin(e){ if(S.p==='q') return phase('rep',3200); if(S.p==='res') return terminer(); if(Math.abs(e.pos)>=4) return this.finir(e,e.pos<0?0:1); if(++e.i>=15) return this.finir(e,e.pos?(e.pos<0?0:1):-1); this.tour(e); },
  vue(e){ const k=e.d.indexOf(moi), pos=Math.max(-4,Math.min(4,e.pos)), corde=[...Array(9).keys()].map(i=>i===4+pos?'🔴':i===4?'┃':'➖').join('');
   const haut=`<p class="centre">${nom(e.d[0])} ⬅️ contre ➡️ ${nom(e.d[1])}</p><div class="centre" style="font-size:1.25rem;white-space:nowrap">🏁${corde}🏁</div>`;
   if(S.p==='res') return {a:haut,b:`<h2 class="centre">${e.g<0?'Match nul !':'🏆 '+nom(e.d[e.g])+' remporte la corde !'}</h2>`};
   const {q,c,b,rv}=e.c, r=S.p==='rep', m=e.r[moi];
   return {a:haut+`<p class="centre">Question ${e.i+1} sur 15 · ${CATS[e.cat][0]}${k<0?' · tu es dans le public : +10 si juste':''}</p><p class="centre"><small>Le premier des deux qui répond juste tire la corde d’un cran. 4 crans d’avance et c’est gagné !</small></p><div class="carte centre">${q}</div>`,
    b:`<div class="choix">${c.map((x,i)=>bouton(r||m!==undefined?null:{c:i},x,r&&i===b?'bon':m===i?(r?'faux':'sel'):'')).join('')}</div>`,
    d:r?(rv?`<p class="centre">${rv}</p>`:'')+`<h2 class="centre">${e.ti>=0?'💪 '+nom(e.d[e.ti])+' tire la corde !':'Personne ne tire…'}</h2>`:m!==undefined?'<p class="centre">Réponse envoyée…</p>':''}; }}
});

/* Fin du temps sur cet écran (jeux en solo) : on envoie son score ; et l'aiguille de la fusée bouge */
const finSolo=()=>{ if(!S||robot||S.p!=='go'||!S.j?.[moi]||S.e.r?.[moi]!==undefined) return; const d={a1regne:20000,a1orbite:15000}[S.jeu]; if(!d) return; const L=memL; if(L.t0===undefined||L.fini||L.k!==JEUX[S.jeu].nom+S.pas) return;
 if(performance.now()-L.t0>=d){ L.fini=1; L.s=Math.round(S.jeu==='a1orbite'?L.sc||0:L.s||0); agir({s:L.s}); } };
setInterval(finSolo,150);
const anim=()=>{ const el=document.getElementById('a1aig'); if(el&&S?.jeu==='a1orbite'&&memL.k===JEUX.a1orbite.nom+S.pas&&memL.ts!==undefined&&!memL.fini) el.style.left=(orb.pos(memL,S.e.i,performance.now())*100).toFixed(2)+'%'; requestAnimationFrame(anim); };
requestAnimationFrame(anim);

/* ---------- Le robot ---------- */
const attendre=(c,t,a,b)=>{ if(c.pas!==S.pas){ c.pas=S.pas; c.a=t+a+hasard(b); } return t>=c.a; };
const qR=(k,p,a=2000,b=4000)=>(e,c,t)=>{ if(S.p!=='q'||!libreR(e)||!JEUX[k].qui(e).includes(moi)||!attendre(c,t,a,b)) return; return {c:chance(p)?e.c.b:hasard(e.c.c.length)}; };
Object.assign(CERVEAU,{
 a1fusee:qR('a1fusee',.6,1200,3500), a1bestiole:qR('a1bestiole',.7), a1corps:qR('a1corps',.7,2500,5000), a1frise:qR('a1frise',.6,3000,6000), a1cri:qR('a1cri',.75,2000,4000), a1zone:qR('a1zone',.65,1500,4500),
 a1planetes(e,c,t){ if(S.p!=='q'||e.w[moi]!==undefined) return; if(c.pas!==S.pas){ c.pas=S.pas; c.a=t+2500; c.ok=chance(.55); } if(t<c.a) return; c.a=t+900+hasard(1400); const l=e.s[moi]||[], b=JEUX.a1planetes.bon(e), reste=[0,1,2,3].filter(j=>!l.includes(j)); return {t:c.ok||chance(.6)?b[l.length]:auPif(reste)}; },
 a1poids(e,c,t){ if(S.p==='q'&&e.v.includes(moi)&&libreR(e)&&attendre(c,t,1200,3000)) return {c:chance(.78)?e.b:1-e.b}; },
 a1indices(e,c,t){ if(S.p!=='q'||e.r[moi]) return; if(c.pas!==S.pas){ c.pas=S.pas; c.a=chance(.8)?t+4000+hasard(22000):1e15; c.f=t+3000+hasard(4000); } const m=MYST[e.q[e.i]]; if(t>c.a) return {x:m[0].split('|')[0]};
  if(t>c.f){ c.f=t+6000+hasard(6000); return {x:auPif(MYST.filter(x=>x!==m))[0].split('|')[0]}; } },
 a1chaine(e,c,t){ if(S.p==='tour'&&e.o[e.t]===moi&&attendre(c,t,2000,4000)) return {c:chance(.7)?e.c.b:hasard(e.c.c.length)}; },
 a1element(e,c,t){ if(S.p!=='q'||!libreR(e)||!attendre(c,t,3000,17000)) return; return {c:chance(.35+.18*JEUX.a1element.idx())?e.b:hasard(e.g.length)}; },
 a1encadre(e,c,t){ if(S.p!=='q'||!libreR(e)||!attendre(c,t,5000,15000)) return; const v=ENC[e.q[e.i]][1], m=v*(.6+Math.random()*.8), w=Math.abs(v)*(.1+Math.random()*.9); return {v:[String(+(m-w).toPrecision(3)),String(+(m+w).toPrecision(3))]}; },
 a1savant(e,c,t){ if(S.p==='ecrit'&&e.f[moi]===undefined&&!e.trouve[moi]&&attendre(c,t,4000,15000)) return {x:auPif(FAUX_DEF)};
  if(S.p==='vote'&&libreR(e)&&!e.trouve[moi]&&attendre(c,t,3000,8000)){ const ok=[...e.o.keys()].filter(i=>!e.o[i].a.includes(moi)), v=ok.find(i=>e.o[i].v); return {c:chance(.45)&&v!==undefined?v:auPif(ok)}; } },
 a1regne(e,c,t){ if(S.p==='go'&&libreR(e)&&t>20000) return {s:6+hasard(10)}; },
 a1adn(e,c,t){ if(S.p==='go'&&libreR(e)&&attendre(c,t,7000+e.i*2500,9000)) return {s:c.a}; },
 a1orbite(e,c,t){ if(S.p==='go'&&libreR(e)&&attendre(c,t,5000,7000)) return {s:100+hasard(150)}; },
 a1mise(e,c,t){ if(!(moi in (e.j||{}))) return; if(S.p==='mise'&&e.m[moi]===undefined&&attendre(c,t,1500,3000)) return {m:auPif([10,25,25,50,50,-1])};
  if(S.p==='q'&&libreR(e)&&attendre(c,t,2500,5000)) return {c:chance(.6)?e.c.b:hasard(e.c.c.length)}; },
 a1memoire(e,c,t){ if(S.p==='q'&&libreR(e)&&attendre(c,t,1500,4000)) return {c:chance(.95-e.g.length*.035)?e.b:hasard(e.g.length)}; },
 a1unique(e,c,t){ if(S.p!=='q'||!libreR(e)||!attendre(c,t,4000,14000)) return; const l=UNIQ[e.q[e.i]][1].split(','); return {x:chance(.85)?auPif(chance(.4)?l.slice(0,5):l).split('|')[0]:'Un truc bizarre'}; },
 a1corde(e,c,t){ if(S.p==='q'&&libreR(e)&&attendre(c,t,2500,5000)) return {c:chance(.6)?e.c.b:hasard(e.c.c.length)}; }
});
})();
