'use strict';
// Lot 10 : 20 jeux « Créativité et écriture » (clés b0…). Tout est enfermé dans cette fonction : aucune variable globale.
// Tout texte écrit par un joueur passe par esc() avant d'être affiché.
(()=>{
/* ---------- Petits outils ---------- */
const P=(x,n)=>String(x??'').replace(/\s+/g,' ').trim().slice(0,n);
const pres=i=>!!S.j[i]&&!S.j[i].abs;
const B=(a,t,cl='',dis=false)=>`<button ${dis?'disabled style="opacity:1"':`data-a='${JSON.stringify(a).replace(/'/g,'&#39;')}'`} class="${cl}">${t}</button>`;
const col1=l=>`<div class="choix" style="grid-template-columns:1fr">${l.join('')}</div>`;
const grille=(n,l)=>`<div class="choix" style="grid-template-columns:repeat(${n},1fr)">${l.join('')}</div>`;
const carteC=h=>`<div class="carte centre">${h}</div>`;
const manche=(e,n)=>`<p class="centre">Manche ${e.i+1} sur ${n}</p>`;
const att=(r,l)=>{ l=l||actifs(); return `<p class="centre">${l.filter(i=>r[i]!==undefined).length} sur ${l.length} ont fini…</p>`; };
const envoye=r=>`<h2 class="centre">✅ C’est envoyé</h2>${att(r)}`;
const erreur=t=>`<p class="centre" style="color:#ff8a8a;font-weight:700">⚠️ ${esc(t)}</p>`;
const aide=t=>`<p class="aidec">${t}</p>`;
const nrm=t=>String(t??'').toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'');
const mots=x=>nrm(x).replace(/[^a-z0-9]+/g,' ').trim().split(' ').filter(Boolean);
const base=w=>nrm(w).replace(/[^a-z0-9]/g,'');
const egal=(t,b)=>t===b||t===b+'s'||t===b+'x'||t+'s'===b;
const contient=(x,w)=>{ const b=base(w); return mots(x).some(t=>egal(t,b)||b.length>=5&&t.startsWith(b)); };
const nbMots=x=>String(x).split(' ').filter(w=>/[\p{L}\p{N}]/u.test(w)).length;
const etoiles=n=>'⭐'.repeat(n)+'☆'.repeat(5-n);
const N5=t=>`<p class="centre">${t}</p><div class="notes">${[1,2,3,4,5].map(n=>B({c:n},n+'<br>🔥')).join('')}</div>`;
const tablo=(l,f)=>l.map(i=>rang(nom(i),f(i))).join('');
const moy=v=>v.length?v.reduce((a,b)=>a+b,0)/v.length:0;
const virgule=x=>(+x).toFixed(1).replace('.',',');

/* ---------- Banques ---------- */
const DICO=[['callipyge','Qui a de belles fesses.'],['ribouldingue','Grande fête où l’on s’amuse beaucoup.'],['pétrichor','Odeur de la terre juste après la pluie.'],['cacochyme','D’une santé fragile, souvent en parlant d’un vieillard.'],['billevesée','Propos creux, idée sans fondement.'],['coquecigrue','Chose absurde, baliverne (et animal imaginaire).'],['turlupiner','Tracasser, tourmenter sans arrêt.'],['ventripotent','Qui a un gros ventre.'],['faribole','Propos frivole, sans aucune valeur.'],['galimatias','Discours embrouillé et incompréhensible.'],['pusillanime','Qui manque de courage, peureux.'],['atrabilaire','D’humeur sombre et facilement irritable.'],['abscons','Très difficile à comprendre.'],['logorrhée','Flot de paroles impossible à arrêter.'],['ergastule','Prison souterraine où l’on enfermait les esclaves, dans la Rome antique.'],['pandiculation','Action de s’étirer en bâillant.'],['borborygme','Gargouillement du ventre.'],['croquignolet','Mignon, charmant (souvent avec ironie).'],['zinzolin','Couleur violet rougeâtre.'],['nyctalope','Qui voit dans l’obscurité.'],['dodeliner','Balancer doucement la tête.'],['chafouin','Qui a une mine sournoise et rusée.'],['tergiverser','Hésiter et chercher des détours pour ne pas décider.'],['esbroufe','Étalage d’airs importants pour impressionner.'],['gougnafier','Bon à rien, personne grossière.'],['margoulin','Commerçant peu honnête.'],['panégyrique','Discours qui fait l’éloge de quelqu’un.'],['psittacisme','Répétition mécanique de mots, comme un perroquet.'],['oniromancie','Art de prédire l’avenir grâce aux rêves.'],['batifoler','S’amuser, folâtrer avec légèreté.'],['clampin','Personne paresseuse qui traîne.'],['trublion','Personne qui sème le désordre, agitateur.'],['mirliton','Petite flûte faite d’un tube fermé par une membrane.'],['grigou','Personne très avare.'],['lambiner','Agir avec beaucoup de lenteur.'],['bisbille','Petite dispute pour pas grand-chose.'],['escarcelle','Grande bourse que l’on portait à la ceinture.'],['carabistouille','Bêtise, baliverne (mot belge).'],['hypocoristique','Mot qui exprime l’affection, comme « mon chou ».'],['vergogne','Honte, pudeur (on dit « sans vergogne »).']];
const CADAVRE=['Ce matin-là, le facteur est arrivé à dos de chameau.','Personne ne savait pourquoi la cantine sentait la barbe à papa.','Le jour de la rentrée, le directeur est arrivé déguisé en pingouin.','Au fond du jardin, une porte minuscule venait d’apparaître.','Mon grand-père m’a confié un secret juste avant de partir en vacances.','Le bus scolaire a pris un virage… et s’est mis à voler.','Il pleuvait des grenouilles depuis exactement trois jours.','Le chat des voisins a frappé à la porte pour demander du sel.','Dans le grenier, j’ai trouvé une valise qui ronflait.','La télé s’est allumée toute seule et m’a appelé par mon prénom.','Ce soir-là, la Lune a décidé de rester couchée.','Le professeur a ouvert son cartable et un hibou s’est envolé.','Le supermarché était vide, à part un kangourou au rayon céréales.','Ma meilleure amie s’est réveillée avec une moustache magnifique.','Le jour où internet a disparu, tout le monde s’est mis à tricoter.','Un pirate à la retraite habitait au dernier étage de mon immeuble.','Le gâteau d’anniversaire s’est mis à chanter avant qu’on souffle les bougies.','Au milieu du désert, quelqu’un avait installé un distributeur de glaces.','La statue de la place a cligné des yeux, j’en suis sûr.','Mon réveil a sonné à trois heures du matin en criant « C’est l’heure ! ».','Dans la forêt, les arbres se racontaient des potins.','Le maire a annoncé que la ville entière allait déménager.','Mon reflet dans le miroir est parti sans moi.','Le dernier train de la nuit ne s’arrêtait dans aucune gare connue.','Une baleine s’est échouée… dans la piscine municipale.','Le magicien a raté son tour et ma sœur est devenue une théière.','Chaque fois que j’éternuais, il se mettait à neiger.','Le vieux phare clignotait un message urgent en morse.','À la fête du village, le concours de citrouilles a mal tourné.','Ce matin, tous les oiseaux chantaient la même chanson à l’envers.'];
const QUATRE='parapluie crocodile fusée tartine moustache trampoline volcan chaussette pingouin mairie fantôme saucisse piscine dragon girafe bibliothèque cactus robot licorne ascenseur pizza tracteur sorcière brocoli château kangourou boussole tambour cornichon astronaute escargot frigo hamster lasagne pirate trottinette yaourt aquarium baguette citrouille hérisson karaoké lunettes momie nuage ouragan pyjama radiateur sardine tondeuse ukulélé valise wagon zèbre accordéon banquise camembert dentiste éléphant flamant gendarme hélicoptère igloo jongleur koala limace marmotte nénuphar orchestre perroquet quiche raclette saxophone toboggan vampire'.split(' ');
// [terminaison, exemples justes]
const RIMES=[['ouille','grenouille citrouille nouille fripouille patrouille andouille quenouille gargouille'],['ette','chaussette fourchette baguette trompette bicyclette omelette casquette poussette'],['eau','chapeau bateau gâteau château marteau rideau oiseau cadeau'],['ard','canard renard brouillard bavard foulard homard placard cafard'],['ule','libellule pendule capsule crépuscule virgule pilule tentacule canicule'],['ique','musique panique boutique moustique brique plastique électrique fantastique'],['oir','miroir trottoir couloir arrosoir mouchoir tiroir comptoir espoir'],['age','fromage nuage voyage plage orage garage village bricolage'],['ance','chance enfance balance ambulance confiance distance vengeance naissance'],['esse','vitesse paresse tendresse jeunesse princesse sagesse caresse adresse'],['ille','fille famille chenille bille myrtille vanille coquille brindille'],['ence','silence patience science urgence absence prudence cadence essence'],['ture','voiture confiture aventure peinture ceinture nature écriture couverture'],['elle','poubelle vaisselle échelle hirondelle ficelle mirabelle chandelle marelle'],['iere','rivière fermière lumière sorcière théière clairière poussière frontière'],['oire','histoire victoire mémoire armoire baignoire balançoire passoire nageoire'],['eur','bonheur moteur facteur aspirateur ordinateur chanteur fleur couleur'],['ade','salade promenade limonade grenade cascade parade balade marmelade'],['aine','semaine fontaine laine graine chaîne migraine douzaine porcelaine'],['ine','cuisine piscine farine tartine machine colline narine praline'],['ouche','mouche bouche douche cartouche babouche escarmouche couche souche'],['ache','vache moustache cache tache hache panache pistache cravache'],['iste','artiste dentiste piste liste touriste fleuriste pianiste cycliste'],['erie','boulangerie boucherie pâtisserie loterie galerie batterie rêverie fromagerie'],['asse','tasse classe terrasse cuirasse impasse paillasse carcasse mélasse'],['oule','poule boule foule moule houle ampoule semoule cagoule'],['ise','cerise valise chemise surprise église bise banquise friandise'],['ive','olive lessive rive salive gencive locomotive détective archive'],['ume','plume rhume légume costume enclume brume écume bitume'],['eil','soleil réveil orteil conseil sommeil appareil pareil vermeil'],['ain','pain main train bain demain grain parrain poulain'],['oupe','soupe loupe coupe troupe chaloupe croupe']];
const TITRES=['Un boulanger découvre que ses croissants peuvent prédire l’avenir.','Une mamie de 92 ans devient la meilleure joueuse de jeux vidéo du monde.','Un pigeon voyageur refuse de livrer son dernier message.','Deux voisins se déclarent la guerre à cause d’une haie mal taillée.','Un astronaute oublie ses clés… sur la Lune.','Un chat hérite de la fortune de son maître et rachète toute la ville.','Un lycée entier se réveille un matin sans aucune ombre.','Un dentiste timide devient chanteur d’opéra en secret.','Une pizza livrée à la mauvaise adresse change la vie de toute une famille.','Un robot de cuisine tombe amoureux d’un grille-pain.','Un village décide de ne plus jamais prononcer le mot « lundi ».','Une équipe de foot composée de chèvres atteint la finale du championnat.','Un garçon découvre que son ombre a une vie sociale plus riche que la sienne.','Un fantôme a peur de la maison qu’il est censé hanter.','Une prof de maths est en réalité une espionne internationale.','Un escargot veut absolument gagner une course de vitesse.','Toutes les chaussettes perdues du monde se retrouvent sur une île.','Un magicien raté fait disparaître sa propre ville par erreur.','Une fusée décolle avec, à son bord, uniquement des hamsters.','Un cuisinier ne peut plus parler qu’en recettes de cuisine.','Un détective enquête sur la disparition du dernier biscuit.','Une ado reçoit chaque nuit un message d’elle-même, venu du futur.','Un vieux phare se met soudain à jouer de la musique disco.','Un roi décrète que le rire est obligatoire de 8 h à 18 h.','Une licorne doit trouver un vrai travail pour payer son loyer.','Un ascenseur coincé entre deux étages devient l’endroit le plus branché de la ville.','Un champion de sieste est sélectionné pour les Jeux olympiques.','Un nuage décide de suivre une petite fille partout où elle va.','Une bande de mamies braque une banque… pour y déposer de l’argent.','Un dragon ouvre une crêperie et brûle toutes les crêpes.'];
const TCONTE=[['Le dragon qui avait peur du noir','🐉😨🌑'],['La princesse qui ronflait','👸😴💤'],['Le pirate qui avait le mal de mer','🏴‍☠️🚢🤢'],['Le robot qui voulait danser','🤖💃🎶'],['La sorcière qui ratait toutes ses potions','🧙‍♀️🧪💥'],['Le chat qui voulait devenir un chien','🐱➡️🐶'],['Le fantôme qui avait froid','👻🥶🧣'],['Le cuisinier qui détestait les légumes','👨‍🍳🥦🤮'],['Le roi qui avait perdu sa couronne','🤴👑❓'],['La fusée qui avait le vertige','🚀😵⬇️'],['Le vampire qui adorait l’ail','🧛❤️🧄'],['Le bonhomme de neige en vacances au soleil','⛄🏖️☀️'],['Le poisson qui voulait voler','🐟➡️🕊️'],['La licorne qui perdait ses paillettes','🦄✨😢'],['Le hibou qui ne dormait jamais','🦉🚫😴'],['Le dinosaure qui jouait du piano','🦖🎹🎵'],['L’extraterrestre perdu au supermarché','👽🛒😕'],['Le pingouin qui cherchait la plage','🐧🔎🏝️'],['La vache astronaute','🐮🚀🌕'],['Le chevalier qui avait peur des chevaux','🛡️😱🐴'],['La tortue championne de course','🐢🏁🏆'],['L’escargot qui voulait aller vite','🐌💨❗'],['Le monstre sous le lit qui avait peur des enfants','👹🛏️😱🧒'],['Le magicien qui avait perdu sa baguette','🧙🪄❓'],['La pizza qui voulait faire le tour du monde','🍕✈️🌍'],['Le cochon qui adorait la pluie','🐷🌧️😍'],['Le singe qui collectionnait les bananes','🐵🍌🍌🍌'],['L’arbre qui voulait marcher','🌳🚶❓'],['La baleine qui chantait faux','🐳🎤🙉'],['Le facteur qui livrait des rêves','📮💭✉️'],['Le zombie qui faisait du yoga','🧟🧘'],['Le lapin qui avait peur des carottes','🐰😨🥕'],['Le nuage qui pleurait de joie','☁️😂🌧️'],['Le volcan qui faisait des crêpes','🌋🥞🔥'],['La momie qui partait en vacances','🧻🧳🏖️'],['Le crocodile dentiste','🐊🦷🩺'],['L’abeille qui détestait le miel','🐝🍯🤢'],['Le footballeur qui avait deux pieds gauches','⚽🦶🦶😵'],['La grand-mère qui faisait du skate','👵🛹🔥'],['Le hérisson qui voulait des câlins','🦔🤗💔']];
const FILMS=[['Le Retour du Grille-Pain Maudit','Horreur : un appareil ménager se venge.'],['Amour et Choucroute','Comédie romantique dans une cantine alsacienne.'],['Opération Chaussette','Espionnage : retrouver la chaussette perdue du président.'],['Le Règne des Hamsters','Science-fiction : des rongeurs ont pris le pouvoir.'],['Trois Mamies et un Bolide','Action : course-poursuite en déambulateur.'],['Le Dernier Biscuit','Drame : une famille, un paquet, un seul biscuit.'],['Le Yéti d’à Côté','Comédie : il emprunte du sel et laisse des poils partout.'],['Panique au Rayon Surgelés','Thriller dans un supermarché, la nuit.'],['Le Pingouin qui Voulait Voler','Animation : un rêve impossible.'],['Valse pour Limaces','Comédie musicale très, très lente.'],['Le Fantôme du CDI','Épouvante : il hante la bibliothèque du lycée.'],['Rendez-vous sur Mars','Romance spatiale avec beaucoup de poussière rouge.'],['Le Chef et le Cornichon','Cuisine et rivalité dans un grand restaurant.'],['La Vengeance du Pigeon','Action : il n’a pas oublié le jour du sandwich.'],['Super Mamie','Super-héros : tricot et arts martiaux.'],['Le Mystère de la Cave','Policier : un bruit étrange chaque nuit à minuit.'],['Quinze Jours en Camping','Comédie : la tente, la pluie, les moustiques.'],['Robot, mon Amour','Romance : un aspirateur tombe sous le charme.'],['L’Île aux Chats','Aventure : des naufragés sur une île gouvernée par des chats.'],['Les Vampires Fatigués','Comédie gothique : ils veulent juste dormir.'],['Silence, on Ronfle','Documentaire sur les champions de la sieste.'],['Le Hamster s’Évade','Film de prison… dans une cage.'],['Le Professeur Invisible','Comédie scolaire : personne ne le voit corriger.'],['Tempête sur le Lac','Film catastrophe : un pédalo face aux éléments.'],['Les Dinosaures de la Cantine','Science-fiction : ils sont revenus pour le dessert.'],['Le Grand Concours de Crêpes','Compétition culinaire sous haute tension.'],['Minuit au Musée de la Patate','Aventure nocturne au milieu des tubercules.'],['L’Ascenseur','Huis clos : six inconnus, un ascenseur, une musique d’attente.'],['La Licorne au Chômage','Drame social : la magie ne paie plus.'],['Le Facteur de l’Espace','Science-fiction : livrer un colis sur Neptune.']];
const AVIS=[['Deux heures de ma vie que je ne reverrai jamais. Même le pop-corn s’est enfui.','J’ai dormi, et c’était le meilleur moment de la séance.','Une catastrophe. Le chat de la voisine joue mieux que l’acteur principal.'],['Quelques bonnes idées, mais noyées dans un océan d’ennui.','Bof. La musique sauve un peu les meubles, mais à peine.','J’ai souri une fois, peut-être deux. Pas plus.'],['Ni génial ni nul : parfait pour un dimanche pluvieux.','Correct, sans plus. Je ne regrette pas, je ne recommande pas.','Sympa, mais la fin traîne un peu en longueur.'],['Vraiment réussi ! Quelques longueurs, mais j’ai passé un très bon moment.','Drôle, malin et bien joué. Il manque juste un petit quelque chose.','J’ai beaucoup ri, et j’ai même versé une petite larme.'],['Un chef-d’œuvre absolu. J’ai applaudi seul dans la salle, et je recommencerais.','Parfait du début à la fin. Je veux le revoir demain, et après-demain.','Le film de ma vie. Mes enfants le connaîtront par cœur.']];
const LIPO=['Ton petit-déjeuner','Les vacances','Un chat','Ta chambre','La pluie','Un match de foot','La cantine','Un pirate','Ton week-end','La mer','Un dragon','La musique','Ton meilleur ami','La forêt','Un robot','Les devoirs','La nuit','Un gâteau','Le bus','La neige','Un anniversaire','Le cinéma','Ton téléphone','Un zoo','La plage','Un fantôme','La ville','Ton sport préféré','Un voyage','La cuisine'];
const LIPO_R=['Mon chat dort sur un tapis','Un loup brun court dans un bois','Le chien dort sous le lit','Le chat a mangé une sardine','Le chat a mangé le poisson','Le chien a mangé une pomme','Le chameau de Léa danse','Ma copine joue du piano','Le hibou vole de nuit','Un dragon vola mon gant','Papa chante faux le dimanche','Le lion a mangé le poulet','Un gros chat noir dort au soleil','Le poney de Mimi galope','Elle mange de la glace'];
// [mot secret, indice du robot]
const ENCH=[['girafe','animal jaune au cou immense'],['parapluie','on l’ouvre quand il pleut'],['pingouin','oiseau noir et blanc du froid'],['frigo','boîte froide de la cuisine'],['boussole','elle montre toujours le nord'],['volcan','montagne qui crache de la lave'],['escargot','il porte sa maison et bave'],['vampire','il boit du sang la nuit'],['pyjama','habit pour aller dormir'],['piano','instrument à touches noires et blanches'],['fusée','elle décolle vers l’espace'],['miroir','il montre ton reflet'],['citrouille','gros légume orange d’automne'],['abeille','elle fabrique le miel'],['requin','poisson aux dents terribles'],['château','maison des rois avec des tours'],['igloo','maison de glace'],['cactus','plante du désert qui pique'],['trampoline','on saute dessus au jardin'],['moustache','poils sous le nez'],['squelette','tous nos os ensemble'],['tortue','animal lent avec une carapace'],['hamac','lit suspendu entre deux arbres'],['licorne','cheval magique avec une corne'],['boulanger','il fait le pain'],['sirène','moitié femme moitié poisson'],['crayon','il écrit et se taille'],['banane','fruit jaune adoré des singes'],['loupe','verre qui grossit tout'],['télescope','on regarde les étoiles avec'],['aspirateur','il avale la poussière'],['kangourou','il saute avec une poche'],['dinosaure','géant disparu depuis très longtemps'],['fantôme','drap blanc qui fait bouh'],['nuage','blanc dans le ciel, il apporte la pluie'],['crocodile','gros reptile vert aux grandes dents'],['sablier','il mesure le temps avec du sable'],['éventail','on l’agite quand il fait chaud'],['grenouille','elle saute et fait coâ'],['marmotte','elle dort tout l’hiver en montagne']];
const FUTUR=['Dans 20 ans, ___ sera célèbre pour…','Le métier secret de ___, c’est…','Un jour, ___ recevra un prix pour…','La première chose que ___ fera en devenant milliardaire :','Dans une vie antérieure, ___ était…','Le jour où ___ deviendra président, la première loi sera…','Dans 10 ans, ___ vivra…','Le prochain record du monde de ___ :','Le titre du livre que ___ écrira un jour :','Sur Mars, la valise de ___ contiendra…','La phrase que ___ répétera toute sa vie :','Au mariage de ___, il se passera…','La grande invention de ___ sera…','Le surnom que ___ portera à 80 ans :','Le premier tatouage de ___ :','La catastrophe que ___ provoquera par accident :','Le film tourné sur la vie de ___ s’appellera…','Le plat signature de ___ dans son futur restaurant :','Demain matin, ___ se réveillera et découvrira que…','L’animal de compagnie de ___ dans 15 ans :','La vidéo de ___ qui fera le tour du monde :','Le talent caché que ___ révélera à 50 ans :','La plus grosse bêtise que ___ fera cette année :','Le rêve que ___ réalisera enfin :','La ville où ___ finira par habiter, et pourquoi :','On inaugurera une statue de ___ parce que…','Le jour où ___ rencontrera un extraterrestre, il se passera…','Le message que ___ laissera aux générations futures :','La chanson que ___ chantera en finale d’un concours télé :','Le premier mot que ___ dira en se réveillant à 100 ans :'];
const AUTEUR=['Invente le nom de ton futur groupe de musique.','Quel serait le titre de ton autobiographie ?','Décris ton super-pouvoir le plus inutile.','Invente un nouveau parfum de glace.','Quel est le slogan de ta vie ?','Invente une nouvelle fête et dis comment on la célèbre.','Quel nom donnerais-tu à ton futur dragon ?','Écris le premier message que tu enverrais à un extraterrestre.','Invente un plat qui n’existe pas.','Quel serait ton cri de guerre ?','Décris ton château idéal en une phrase.','Invente une nouvelle matière à l’école.','Quelle invention changerait ta vie ?','Écris la devise de ta famille.','Invente un sport complètement absurde.','Que dirait ton animal de compagnie (réel ou rêvé) de toi ?','Invente le nom d’une nouvelle planète.','Écris le début de ton discours de président.','Quel serait le nom de ta boutique ?','Invente une phobie bizarre.','Décris le pire cadeau possible.','Quelle règle ajouterais-tu au code de la route ?','Invente une nouvelle émotion et décris-la.','Que contient ta valise pour une île déserte ?','Écris un message pour toi dans dix ans.','Invente un nouveau mot et sa définition.','Quel serait le titre de ta série télé ?','Invente une superstition.','Quel animal serais-tu, et pourquoi ?','Écris une prédiction pour l’année prochaine.'];
const MOTAMOT=['la cantine','un dragon timide','des vacances ratées','le lundi matin','un chat astronaute','la fin du monde (en mieux)','un pirate à la retraite','la recette secrète de mamie','un concert de pigeons','un premier rendez-vous','un robot amoureux','une panne d’électricité','un voyage dans le temps','la boum du collège','un fantôme qui s’ennuie','la soupe aux cailloux','un zoo en folie','la grève des chaussettes','un mariage chez les escargots','la classe de neige','un super-héros fatigué','la fête des voisins','un sous-marin perdu','le spectacle de fin d’année','une sorcière au régime','un match de foot sous la pluie','la planète des pâtes','un hamster évadé','la dispute du siècle','un anniversaire surprise'];
const RING=['Le pire endroit pour éternuer, c’est…','Ma grand-mère a un talent caché : elle…','Le secret d’une bonne soirée pyjama, c’est…','Si les chats pouvaient parler, leur première phrase serait…','Le pire cadeau d’anniversaire, c’est…','Ce qu’il ne faut jamais dire à un dentiste :','La première chose que je ferais en devenant invisible :','La vraie raison pour laquelle les dinosaures ont disparu :','Le nouveau goût de chips que tout le monde attend :','La phrase parfaite pour rater un entretien d’embauche :','Mon voisin collectionne en secret…','Ce qui se cache vraiment dans le sac de la prof :','Le pire nom pour un bateau :','La règle numéro 1 du club secret des pigeons :','Ce que les extraterrestres pensent vraiment de nous :','Le message à ne surtout pas laisser sur un répondeur :','Le pire super-héros de l’histoire s’appelle…','La meilleure raison de quitter une fête à 21 h :','Le plat préféré d’un fantôme :','Ce que je mettrais dans une capsule temporelle :','La pire idée de parc d’attractions :','Le slogan d’un magasin qui ne vend que des cailloux :','Ce que mon chien fait quand je ne suis pas là :','La pire chose à crier dans une bibliothèque :','Le métier le plus inutile du futur :','Ce qu’on trouve dans le frigo d’un vampire :','La pire façon de déclarer sa flamme :','Le titre du prochain tube de l’été :','La chose la plus bizarre à faire dans un ascenseur :','Ce que pense un escargot qui regarde une course de voitures :'];
const PANCARTE=['Pour le droit des chaussettes à rester dépareillées','Contre la disparition des frites à la cantine','Pour une sieste obligatoire au lycée','Contre les lundis matin','Pour que les pigeons aient enfin un syndicat','Pour le retour des dinosaures (gentils)','Contre le brocoli dans les lasagnes','Pour des toboggans à la place des escaliers','Pour que le week-end dure trois jours','Contre les réveils qui sonnent trop fort','Pour le droit de manger le dessert en premier','Pour des vacances pour les poissons rouges','Contre les chaussures qui font mal','Pour que les profs passent aussi des contrôles surprises','Pour l’égalité entre les crêpes et les gaufres','Contre les épisodes qui finissent au meilleur moment','Pour le wifi gratuit dans la forêt','Pour la protection des moutons de poussière','Contre le vent qui retourne les parapluies','Pour que les chats aient le droit de vote','Pour un jour férié dédié au fromage','Contre les miettes dans le lit','Pour que la Lune reste allumée toute la nuit','Pour une piscine de chocolat dans chaque ville','Contre les chansons qui restent dans la tête','Pour les droits des nains de jardin','Contre les devoirs pendant les vacances','Pour remplacer la sonnerie de l’école par un concert','Contre l’ananas sur la pizza (ou pour, à toi de voir)','Pour que les licornes deviennent une espèce protégée'];
const BAPTEME=['Un nouveau dinosaure herbivore qui a peur des feuilles','Le premier restaurant sur la Lune','Un parfum de glace au goût de dimanche matin','Un robot qui plie les chaussettes','Une nouvelle planète couverte de guimauve','Le chien du président','Un sport où l’on joue au foot sur des trampolines','Une maladie qui fait chanter quand on est triste','Un pays imaginaire où il pleut des bonbons','Une boisson énergisante pour escargots','Une équipe de rugby composée de mamies','Un dragon végétarien','Une nouvelle danse qui fait rire tout le monde','Un groupe de rock composé de hamsters','Une voiture volante pour les grands-parents','Un super-héros qui ne sert à rien','Une couleur que personne n’a jamais vue','Un magasin qui ne vend que des objets perdus','Le chat qui garde un château','Une fête où tout le monde vient en pyjama','Un monstre très timide caché sous le lit','Une nouvelle saison, entre l’hiver et le printemps','Un fromage qui sent la rose','Une application qui traduit les miaulements','Un bateau pirate en carton','Un gâteau raté mais délicieux','Une île déserte où il y a quand même du wifi','Un parc d’attractions pour fantômes','Une montagne qui éternue','Le prochain bébé panda du zoo'];
const POEMES=[['bouteille','abeille'],['chaussette','planète'],['citrouille','grenouille'],['lune','prune'],['soleil','réveil'],['nuage','fromage'],['tortue','laitue'],['dragon','cornichon'],['château','gâteau'],['moustache','vache'],['banane','cabane'],['étoile','voile'],['pirate','tomate'],['chocolat','pyjama'],['lapin','sapin'],['poisson','blouson'],['licorne','bicorne'],['crapaud','chapeau'],['fusée','purée'],['piscine','sardine'],['jardin','requin'],['tracteur','facteur'],['éléphant','croissant'],['girafe','carafe'],['baleine','semaine'],['hibou','genou'],['vampire','sourire'],['fantôme','royaume'],['dentiste','artiste'],['sorcière','cuillère'],['escargot','vélo'],['wifi','spaghetti']];
const SUR=['Mon voisin est tellement radin que…','Il fait tellement froid ici que…','Mon chien est tellement paresseux que…','La cantine est tellement mauvaise que…','Mon frère est tellement lent que…','Ce film est tellement long que…','Ma chambre est tellement en désordre que…','Mon prof est tellement sévère que…','Il fait tellement chaud que…','Ma grand-mère conduit tellement vite que…','Mon téléphone est tellement vieux que…','Ce gâteau est tellement sucré que…','Mon chat est tellement gros que…','La file d’attente est tellement longue que…','Mon cousin est tellement fort au foot que…','Ce bus est tellement en retard que…','Ma voisine parle tellement fort que…','Mon wifi est tellement lent que…','Cette blague est tellement nulle que…','Mon oncle ronfle tellement fort que…','Ce livre est tellement ennuyeux que…','Ma sœur est tellement têtue que…','Mon village est tellement petit que…','Ce fromage sent tellement fort que…','Mon ami est tellement maladroit que…','Le lundi est tellement dur que…','Mon poisson rouge est tellement intelligent que…','Cette chanson est tellement entraînante que…','Mon lit est tellement confortable que…','Mes chaussettes sont tellement vieilles que…'];
const VALISE='chocolat crocodile papillon banane tomate girafe pantalon télévision kangourou spaghetti trompette dinosaure parapluie champignon éléphant moustache hamburger vampire pyjama tortue citron pirate bisou fromage licorne chaussette orage cornichon saucisson hibou poubelle robot gâteau tracteur sorcière baleine cactus ordinateur piscine momie guitare lapin princesse raquette fantôme carotte aspirateur pingouin vélo crêpe perroquet cinéma zombie lunettes volcan nuage caramel toboggan kiwi hérisson'.split(' ');
const CACHE_Q=['Raconte ton petit-déjeuner idéal.','Décris ta chambre en détail.','Que fais-tu un dimanche de pluie ?','Raconte ton dernier anniversaire.','Comment se passe une journée de cours parfaite ?','Décris ton voyage de rêve.','Que fais-tu en rentrant de l’école ?','Raconte ta pire journée de la semaine.','Quel est ton programme pour les vacances ?','Décris ton plat préféré et comment on le prépare.','Que ferais-tu avec un million d’euros ?','Raconte ta dernière sortie entre amis.','Décris ton prof préféré sans dire son nom.','Comment prépares-tu une fête surprise ?','Raconte un rêve que tu as fait récemment.','Décris la maison où tu aimerais vivre plus tard.','Que mets-tu dans ton sac le matin ?','Raconte ta matinée d’aujourd’hui.','Décris ton dimanche parfait.','Comment occupes-tu un long trajet en voiture ?','Raconte ton souvenir de vacances préféré.','Décris ton métier de rêve.','Que fais-tu quand tu n’arrives pas à dormir ?','Raconte comment tu as rencontré ton meilleur ami.','Décris le repas de Noël idéal.','Que fais-tu quand il neige ?','Raconte ta routine du soir.','Décris le cadeau parfait pour toi.','Que ferais-tu si tu étais invisible une journée ?','Raconte ce que tu as fait le week-end dernier.'];
const CACHE_M='hippopotame trampoline ornithorynque scaphandre accordéon catapulte moussaka tyrannosaure xylophone boomerang ventriloque gyrophare téléphérique crustacé fakir hamster parachute gondole armure pharaon wasabi chinchilla lasso mammouth harpe jacuzzi périscope iceberg cyclope kimono tuba sumo igloo bazooka cornemuse girouette tamanoir perruque saxophone yéti'.split(' ');
const CACHE_R=['Je dirais d’abord du calme, ensuite une activité spéciale ${m}, et enfin une bonne sieste au soleil.','Comme toujours, je commence par ranger un peu, je tombe sur une photo de ${m}, et je rigole tout seul.','Honnêtement, tout dépend du temps, de mon humeur et de l’ambiance : plutôt ${m} ou plutôt canapé.','Pour moi, la réponse est simple : la famille, les copains, un thème ${m} et beaucoup de musique.','Je me lève tard, je mange des tartines, je regarde un documentaire sur ${m} et je retourne me coucher.'];
const CONF=['Champion du monde de sieste','Inventeur du parapluie à frites','Dresseur de poissons rouges','Première personne à avoir traversé l’océan en baignoire','Chef d’un restaurant pour chats','Pilote de course en trottinette','Professeur de danse pour pingouins','Créateur du pyjama de soirée','Recordman du plus long éternuement','Détective spécialisé dans les chaussettes perdues','Chanteur d’opéra sous l’eau','Astronaute qui a peur du noir','Jardinier de nuages','Sculpteur de purée','Ministre des goûters','Champion olympique de cache-cache','Inventeur de la fourchette à soupe','Dompteur de moustiques','Explorateur du dessous des canapés','Coiffeur pour lions','Magicien qui ne fait disparaître que ses clés','Traducteur officiel des miaulements','Pâtissier de l’espace','Gardien du dernier rouleau de papier toilette','Champion du monde de grimaces','Créateur d’un parc d’attractions pour escargots','Pirate allergique à l’eau','Météorologue qui se trompe toujours','Vampire végétarien','Facteur sur la Lune'];

/* ---------- Réponses toutes prêtes du robot ---------- */
const R_TITRE=['Le Retour du Fils de la Vengeance 3','Panique au rayon fromages','Ça va mal finir (et ça finit mal)','Opération Tartine','Le Mystère de la Chaussette Perdue','Bip boup : le film','Trop tard pour les excuses','Les Gardiens du Frigo','Un mardi pas comme les autres','Mission : impossible à prononcer'];
const R_LIGNE=['Soudain, un pigeon a demandé l’addition.','Alors tout le monde s’est mis à danser la polka.','Mais personne n’avait prévu la pluie de spaghettis.','C’est là que le robot a avoué qu’il était un grille-pain.','Le maire a déclaré la journée officiellement bizarre.','Et depuis, plus personne ne mange de soupe le mardi.','Une voix a crié : « Qui a laissé le hamster conduire ? »','Le ciel est devenu vert fluo pendant trois secondes.'];
const R_FIN=['dans une boîte de nuit pour fourmis','pendant un mariage de pingouins','au milieu d’une réunion de chats ninjas','sur la tête d’un dentiste fatigué','devant toute la famille, la bouche pleine de soupe','quand le prof regarde justement de ton côté','à trois heures du matin, dans une bibliothèque','un truc avec beaucoup trop de paillettes'];
const R_PANC=['Libérez les chaussettes !','Non au lundi, oui au dimanche bis !','Plus de frites, moins de soucis !','On veut des câlins gratuits !','Bip boup, la révolution c’est maintenant !','Rendez-nous la sieste !','Ce qu’on veut ? Tout ! Quand ? Après le goûter !'];
const R_SUR=['…que même son ombre a démissionné.','…que la Lune a porté plainte.','…qu’on a dû appeler les pompiers, deux fois.','…que les pigeons ont organisé une réunion de crise.','…que la météo a annulé le mardi.','…qu’un scientifique en a fait sa thèse.','…que le voisin a déménagé sur Mars.','…que même internet n’a pas de réponse.','…que l’univers a fait une pause pour regarder.','…que les dinosaures sont revenus juste pour voir ça.'];
const R_FUTUR=['ouvrir un restaurant où l’on mange avec les pieds','devenir président de la Lune','décrocher le titre de champion du monde de sieste','inventer une chaussette qui ne se perd jamais','vivre avec 47 chats et un pingouin','se faire arrêter pour excès de bonne humeur','écrire un livre de cuisine sans aucune recette','apprendre à parler couramment le dauphin'];
const R_AUT=['Une cuillère en bois, sans hésiter','Le grand Zorglouf des marais','Je dirais : demain, à 15 h 12','Mon cousin, qui est un aspirateur','Des pâtes, toujours des pâtes','Un truc qui brille et qui fait bip','La réponse D, comme d’habitude','Quelque chose avec des paillettes et un dragon'];
const R_MOTS='soudain le chat mange une banane avec courage et danse sous la pluie pendant que mamie rigole très fort dans la cuisine puis tout explose'.split(' ');
const R_QUEST=['Comment vous est venue l’idée ?','Quel a été votre plus grand échec ?','Que pense votre maman de votre métier ?','Un conseil pour les débutants ?','Quel est votre petit-déjeuner de champion ?','Avez-vous déjà triché ?','Qui est votre plus grand rival ?'];
const R_REP=['Excellente question. Je ne répondrai qu’en présence de mon avocat, un lama.','Tout a commencé un mardi, sous la douche…','Je m’entraîne six heures par jour, sauf quand il pleut.','Ma maman est fière, mais elle préférerait que je sois dentiste.','Le secret, c’est la confiture. Toujours la confiture.','Je préfère ne pas en parler, c’est encore trop douloureux.'];
const R_DEF=['Petit outil pour éplucher les escargots.','Danse traditionnelle des marins bretons.','Maladie qui fait éternuer en musique.','Fromage de chèvre très coulant.','Personne qui collectionne les boutons.','Chapeau à trois cornes porté le dimanche.','Instrument pour mesurer la paresse.','Oiseau des marais au cri très aigu.'];
const syl=['bri','zou','glo','pli','fla','mou','ra','ti','gon','pim','ka','lu','zé','flor','bou','nic'];
const nomRobot=()=>{ const n=2+hasard(2); let x=''; for(let i=0;i<n;i++) x+=auPif(syl); return x[0].toUpperCase()+x.slice(1)+auPif(['','us','ix','ette','on']); };
const lipoR=L=>LIPO_R.filter(s=>!nrm(s).includes(L.toLowerCase()));

/* ---------- Moule 1 : chacun écrit, puis chacun vote pour sa préférée (pas la sienne) ---------- */
const EV=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
  init(e){ e.i=0; e.q=tirerNeuf(o.banque,o.liste.length,o.n); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.t={}; e.r={}; e.err={}; e.l=[]; e.v={}; e.pts={}; e.ordre=[]; o.tour?.(e); phase('ecrit',o.duree); },
  action(e,p,a){
   if(S.p==='ecrit'&&e.t[p]===undefined){ const x=o.lire(e,p,a); if(x===undefined) return; if(typeof x==='object'){ e.err[p]=x.err; return; } e.t[p]=x; e.ordre.push(p); delete e.err[p]; if(tous(e.t)) this.ouvrir(e); }
   else if(S.p==='vote'&&e.r[p]===undefined&&typeof a.v==='string'&&e.l.includes(a.v)&&a.v!==p){ e.r[p]=a.v; if(actifs().every(i=>e.r[i]!==undefined||!e.l.some(x=>x!==i))) this.res(e); } },
  ouvrir(e){ e.l=melange(Object.keys(e.t)); if(e.l.length<2) return this.res(e); phase('vote',o.dv||25000); },
  res(e){ e.v={}; for(const p in e.r) e.v[e.r[p]]=(e.v[e.r[p]]||0)+1; const h=Math.max(0,...Object.values(e.v)); for(const p of e.l){ e.pts[p]=(e.v[p]||0)*25+(h&&e.v[p]===h?20:0)+(o.bonus?o.bonus(e,p):0); gagner(p,e.pts[p]); } e.l.sort((a,b)=>e.pts[b]-e.pts[a]); phase('res',8000); },
  fin(e){ if(S.p==='ecrit') this.ouvrir(e); else if(S.p==='vote') this.res(e); else if(++e.i<o.n) this.tour(e); else terminer(); },
  vue(e){ const a=manche(e,o.n)+carteC(o.sujet(e));
   if(S.p==='ecrit') return {a,o:e.t[moi]!==undefined?envoye(e.t):(e.err[moi]?erreur(e.err[moi]):'')+o.saisir(e),f:o.aide?aide(o.aide):''};
   if(S.p==='vote') return {a,b:`<h2 class="centre">${e.r[moi]!==undefined?'Vote enregistré 👌':'Ta préférée ?'}</h2>${col1(e.l.map(i=>B({v:i},o.montrer(e,i)+(i===moi?' <small>(la tienne)</small>':''),e.r[moi]===i?'sel':'',i===moi||e.r[moi]!==undefined)))}`,d:e.r[moi]!==undefined?att(e.r):''};
   return {a,b:e.l.map((i,k)=>`<div class="rang gr"><span>${k===0&&e.pts[i]?'🏆 ':''}${nom(i)} · ${+(e.v[i]||0)} vote(s)</span><b>${o.montrer(e,i)} +${+e.pts[i]}</b></div>`).join('')||'<h2 class="centre">Personne n’a rien écrit ! 🐔</h2>'}; }});
const evR=gen=>(e,c,t)=>{ if(S.p==='ecrit'&&e.t[moi]===undefined) return t>(c.e??=5000+hasard(9000))?{x:gen(e)}:undefined;
  if(S.p==='vote'&&e.r[moi]===undefined&&t>(c.v??=2500+hasard(4000))){ const l=e.l.filter(i=>i!==moi); return l.length?{v:auPif(l)}:undefined; } };

/* ---------- Moule 2 : chacun écrit avec un secret, puis on passe chaque texte en revue pour deviner ---------- */
const ED=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
  init(e){ e.i=0; e.n=actifs().length>(o.seuil||5)?1:2; o.debut?.(e); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.t={}; e.err={}; e.l=[]; e.j=-1; e.r={}; e.ok={}; e.gain={}; o.tour(e); phase('ecrit',o.duree); },
  action(e,p,a){
   if(S.p==='ecrit'){ if(e.t[p]!==undefined||!o.joue(e,p)) return; const x=o.lire(e,p,a); if(x===undefined) return; if(x&&typeof x==='object'&&x.err){ e.err[p]=x.err; return; } e.t[p]=x; delete e.err[p]; if(actifs().every(i=>e.t[i]!==undefined||!o.joue(e,i))) this.ouvrir(e); }
   else if(S.p==='devine'){ const q=e.l[e.j]; if(p===q||e.ok[p]||!pres(p)) return; if(o.devine(e,p,a,q)) e.ok[p]=1; if(actifs().every(i=>i===q||e.ok[i])) this.revele(e); } },
  ouvrir(e){ e.l=melange(Object.keys(e.t)); e.j=-1; this.suite(e); },
  suite(e){ if(++e.j>=e.l.length){ if(++e.i<e.n) return this.tour(e); return terminer(); } e.r={}; e.ok={}; e.gain={}; o.avant?.(e,e.l[e.j]); phase('devine',o.dd||20000); },
  revele(e){ e.gain={}; o.compte(e,e.l[e.j]); for(const p in e.gain) gagner(p,e.gain[p]); phase('revele',o.dr||6000); },
  fin(e){ if(S.p==='ecrit') this.ouvrir(e); else if(S.p==='devine') this.revele(e); else this.suite(e); },
  vue(e){ const a=manche(e,e.n);
   if(S.p==='ecrit') return {a,b:carteC(o.joue(e,moi)?o.vEcrit(e):'<p>Tu joueras à la prochaine manche !</p>'),o:!o.joue(e,moi)?'':e.t[moi]!==undefined?envoye(e.t):(e.err[moi]?erreur(e.err[moi]):'')+o.saisir(e),f:o.aide?aide(o.aide):''};
   const q=e.l[e.j], peut=q!==moi&&!e.ok[moi];
   if(S.p==='devine') return {a:a+`<p class="centre">Texte ${e.j+1} sur ${e.l.length}${o.cache?'':' · de '+(q===moi?'toi':nom(q))}</p>`,b:o.vDevine(e,q,peut),d:q===moi?'<h2 class="centre">C’est le tien : chut 🤫</h2>':e.ok[moi]?`<p class="centre">✅ C’est noté. ${actifs().filter(i=>i!==q&&e.ok[i]).length} sur ${actifs().length-1} ont répondu</p>`:''};
   return {a,b:o.vRevele(e,q),d:Object.keys(e.gain).filter(p=>e.gain[p]).map(p=>rang(nom(p),'+'+(+e.gain[p]))).join('')||'<p class="centre">Personne ne marque cette fois.</p>'}; }});
const devR=f=>(e,c,t)=>S.p==='devine'&&e.l[e.j]!==moi&&!e.ok[moi]&&t>(c.d??=3000+hasard(5000))?f(e,e.l[e.j],c,t):undefined;

Object.assign(JEUX,{
 /* 1. Fausses définitions et vraie définition mélangées : bluff */
 b0dico:{ico:'📖',nom:'Le dico bidon',txt:'Invente une fausse définition, trouve la vraie',
  init(e){ e.i=0; e.n=5; e.q=tirerNeuf('B0DICO',DICO.length,e.n); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.t={}; e.r={}; e.l=[]; e.trouve={}; e.gain={}; phase('ecrit',60000); },
  action(e,p,a){
   if(S.p==='ecrit'&&e.t[p]===undefined&&!e.trouve[p]){ const x=P(a.x,140); if(x.length<3) return; if(base(x)===base(DICO[e.q[e.i]][1])){ e.trouve[p]=1; return; } e.t[p]=x; if(actifs().every(i=>e.t[i]!==undefined||e.trouve[i])) this.ouvrir(e); }
   else if(S.p==='vote'&&e.r[p]===undefined&&!e.trouve[p]&&Number.isInteger(a.c)&&a.c>=0&&a.c<e.l.length&&e.l[a.c]!==p){ e.r[p]=a.c; if(actifs().every(i=>e.r[i]!==undefined||e.trouve[i])) this.res(e); } },
  ouvrir(e){ e.l=melange([...Object.keys(e.t),'*']); if(e.l.length<2) return this.res(e); phase('vote',30000); },
  res(e){ e.gain={}; const g=(p,n)=>e.gain[p]=(e.gain[p]||0)+n; for(const p in e.trouve) g(p,40); for(const p in e.r){ const k=e.l[e.r[p]]; if(k==='*') g(p,40); else if(k&&k!==p) g(k,30); } for(const p in e.gain) gagner(p,e.gain[p]); phase('res',9000); },
  fin(e){ if(S.p==='ecrit') this.ouvrir(e); else if(S.p==='vote') this.res(e); else if(++e.i<e.n) this.tour(e); else terminer(); },
  def(e,k){ return k==='*'?esc(DICO[e.q[e.i]][1]):esc(e.t[k]); },
  vue(e){ const [m]=DICO[e.q[e.i]], a=manche(e,e.n)+carteC(`<p>Que veut dire…</p><h2 class="gros" style="font-size:2.2rem;letter-spacing:0">${esc(m)}</h2>`);
   if(S.p==='ecrit') return {a,o:e.trouve[moi]?'<h2 class="centre">😮 Tu connaissais la vraie définition ! +40</h2>':e.t[moi]!==undefined?envoye(e.t):saisie('Ta fausse définition, la plus crédible possible…',140),f:aide('Invente une définition qui a l’air vraie. Ensuite, trouve la vraie parmi toutes : +40 si tu la trouves, +30 chaque fois que quelqu’un croit la tienne.')};
   if(S.p==='vote') return {a,b:`<h2 class="centre">${e.trouve[moi]?'Tu connais la réponse : regarde les autres se faire piéger 😏':e.r[moi]!==undefined?'C’est noté 👌':'Laquelle est la vraie ?'}</h2>${col1(e.l.map((k,i)=>B({c:i},this.def(e,k)+(k===moi?' <small>(la tienne)</small>':''),e.r[moi]===i?'sel':'',k===moi||e.r[moi]!==undefined||!!e.trouve[moi])))}`,d:e.r[moi]!==undefined?att(e.r):''};
   return {a,b:col1(e.l.map((k,i)=>`<div class="carte" style="${k==='*'?'outline:3px solid #46d27a':''}"><b>${k==='*'?'✅ La vraie définition':'🤥 Inventée par '+nom(k)}</b><br>${this.def(e,k)}<br><small>${S.ordre.filter(p=>e.r[p]===i).map(nom).join(', ')||'personne n’y a cru'}</small></div>`)),d:Object.keys(e.gain).map(p=>rang(nom(p),'+'+(+e.gain[p]))).join('')}; }},

 /* 2. Histoires à plusieurs : chacun ne voit que la dernière ligne */
 b0cadavre:{ico:'📜',nom:'Le cadavre exquis',txt:'Chacun écrit une ligne en ne voyant que la précédente',
  init(e){ e.o=melange(actifs()); const n=e.o.length; e.R=Math.min(n>6?4:5,Math.max(3,n)); e.f=tirerNeuf('B0CADAVRE',CADAVRE.length,n).map(k=>({d:CADAVRE[k],l:[]})); e.i=0; e.r={}; this.tour(e); },
  feuille(e,p){ const k=e.o.indexOf(p); return k<0?-1:(k+e.i)%e.o.length; },
  tour(e){ if(actifs().length<2) return this.lire(e); e.t={}; phase('ecrit',50000); },
  lire(e){ e.r={}; e.v={}; e.mx=0; if(!e.f.some(f=>f.l.length)) return phase('res',5000); phase('vote',45000); },
  action(e,p,a){
   if(S.p==='ecrit'&&e.t[p]===undefined&&e.o.includes(p)){ const x=P(a.x,140); if(x.length<3) return; e.t[p]=x; e.f[this.feuille(e,p)].l.push([p,x]); if(e.o.every(i=>e.t[i]!==undefined||!pres(i))) this.fin(e); }
   else if(S.p==='vote'&&e.r[p]===undefined&&Number.isInteger(a.c)){ const f=e.f[Math.floor(a.c/100)], l=f&&f.l[a.c%100]; if(!l||l[0]===p) return; e.r[p]=a.c; if(actifs().every(i=>e.r[i]!==undefined||!this.votable(e,i))) this.fin(e); } },
  votable(e,p){ return e.f.some(f=>f.l.some(x=>x[0]!==p)); },
  fin(e){ if(S.p==='ecrit'){ if(++e.i<e.R) this.tour(e); else this.lire(e); }
   else if(S.p==='vote'){ e.v={}; for(const c of Object.values(e.r)) e.v[c]=(e.v[c]||0)+1; e.mx=Math.max(0,...Object.values(e.v)); e.f.forEach((f,k)=>f.l.forEach(([p],j)=>{ const n=e.v[k*100+j]||0; gagner(p,10+n*25+(e.mx&&n===e.mx?20:0)); })); phase('res',12000); }
   else terminer(); },
  histoire(f){ return `<i>${esc(f.d)}</i> ${f.l.map(([,x])=>esc(x)).join(' ')}`; },
  ligne(e,k,j){ const [p,x]=e.f[k].l[j], c=k*100+j; return B({c},esc(x)+(p===moi?' <small>(la tienne)</small>':''),e.r[moi]===c?'sel':'',p===moi||e.r[moi]!==undefined); },
  vue(e){
   if(S.p==='ecrit'){ const k=this.feuille(e,moi), f=e.f[k]; if(k<0) return {a:'<h2 class="centre">Tu liras les histoires à la fin !</h2>'};
    const der=f.l.length?f.l.at(-1)[1]:f.d; return {a:`<p class="centre">Ligne ${e.i+1} sur ${e.R} · histoire n°${k+1}</p>`+carteC(`<p>Tu ne vois que la dernière phrase :</p><h2>« ${esc(der)} »</h2>`),o:e.t[moi]!==undefined?envoye(e.t):saisie('La phrase suivante…',140),f:aide('Écris une seule phrase qui continue celle-ci. À la fin, on lit les histoires en entier et chacun vote pour la meilleure phrase.')}; }
   if(S.p==='vote') return {a:`<h2 class="centre">📜 Les histoires complètes !</h2><p class="centre">${e.r[moi]!==undefined?'Vote enregistré 👌':'Lis tout, puis touche <b>la meilleure phrase</b> (pas la tienne).'}</p>`,b:e.f.filter(f=>f.l.length).map(f=>{ const k=e.f.indexOf(f); return `<div class="carte"><b>Histoire n°${k+1}</b><p><i>${esc(f.d)}</i></p>${col1(f.l.map((_,j)=>this.ligne(e,k,j)))}</div>`; }).join(''),d:e.r[moi]!==undefined?att(e.r):''};
   return {a:'<h2 class="centre">Les histoires et les votes</h2>',b:e.f.filter(f=>f.l.length).map(f=>{ const k=e.f.indexOf(f); return `<div class="carte"><b>Histoire n°${k+1}</b><p>${this.histoire(f)}</p>${f.l.map(([p,x],j)=>{ const n=e.v[k*100+j]||0; return rang(`${e.mx&&n===e.mx?'🏆 ':''}${nom(p)} : « ${esc(x)} »`,n+' voix'); }).join('')}</div>`; }).join('')||'<h2 class="centre">Aucune histoire écrite ! 🐔</h2>',f:aide('Chaque phrase écrite : +10. Chaque voix reçue : +25. La phrase la plus aimée : +20.')}; }},

 /* 3. Une phrase avec 4 mots imposés : vite et bien */
 b0quatre:EV({ico:'🧩',nom:'Les mots imposés',txt:'Une phrase avec 4 mots imposés : vite, et si possible géniale',banque:'B0QUATRE_M',liste:QUATRE,n:3,duree:70000,
  tour(e){ e.w=tirerNeuf('B0QUATRE',QUATRE.length,4); },
  lire(e,p,a){ const x=P(a.x,220); if(!x) return; const m=e.w.map(k=>QUATRE[k]).filter(w=>!contient(x,w)); return m.length?{err:'Il manque : '+m.join(', ')}:x; },
  bonus:(e,p)=>[30,20,10][e.ordre.indexOf(p)]||0,
  sujet:e=>`<p>Une phrase avec ces 4 mots :</p><div class="choix" style="grid-template-columns:1fr 1fr">${e.w.map(k=>`<b class="pose" style="font-size:1.3rem">${esc(QUATRE[k])}</b>`).join('')}</div>`,
  saisir:()=>saisie('Ta phrase avec les 4 mots…',220), montrer:(e,i)=>`« ${esc(e.t[i])} »`, aide:'Les 3 premiers à finir gagnent un bonus (+30, +20, +10). Ensuite, chaque vote rapporte 25.'}),

 /* 4. Des mots qui riment : seuls les mots que personne d'autre n'a trouvés rapportent gros */
 b0rimes:{ico:'🎯',nom:'La chasse aux rimes',txt:'Un max de mots qui riment, mais que personne d’autre n’a',
  init(e){ e.i=0; e.q=tirerNeuf('B0RIMES',RIMES.length,3); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.s=RIMES[e.q[e.i]][0]; e.m={}; e.ve={}; e.ok={}; e.err={}; e.pts={}; phase('ecrit',45000); },
  action(e,p,a){
   if(S.p==='ecrit'&&pres(p)){ const x=P(a.x,30); if(!x) return; const b=base(x).replace(/[0-9]/g,''); let k=b; if(b.endsWith(e.s+'s')||b.endsWith(e.s+'x')) k=b.slice(0,-1);
    if(/\s/.test(x)) { e.err[p]='Un seul mot à la fois !'; return; }
    if(!k.endsWith(e.s)||k.length<=e.s.length){ e.err[p]=`« ${x} » ne finit pas par « ${e.s} »`; return; }
    const l=e.m[p]||(e.m[p]=[]); if(l.some(w=>w[0]===k)){ e.err[p]='Déjà dans ta liste !'; return; } if(l.length<30){ l.push([k,x.toLowerCase()]); delete e.err[p]; } }
   else if(S.p==='veto'&&pres(p)&&!e.ok[p]){ if(a.ok){ e.ok[p]=1; if(actifs().every(i=>e.ok[i])) this.res(e); return; }
    if(typeof a.w!=='string'||!this.tous(e).has(a.w)||(e.m[p]||[]).some(w=>w[0]===a.w)) return; const v=e.ve[p]||(e.ve[p]=[]), k=v.indexOf(a.w); if(k>=0) v.splice(k,1); else if(v.length<40) v.push(a.w); } },
  tous(e){ return new Set(Object.values(e.m).flat().map(w=>w[0])); },
  compte(e,w){ return Object.values(e.m).filter(l=>l.some(x=>x[0]===w)).length; },
  veto(e,w){ return Object.values(e.ve).filter(l=>l.includes(w)).length; },
  res(e){ const besoin=Math.floor((actifs().length-1)/2)+1; e.besoin=besoin; for(const p in e.m){ e.pts[p]=0; for(const [w] of e.m[p]) e.pts[p]+=this.veto(e,w)>=besoin?0:this.compte(e,w)===1?15:4; gagner(p,e.pts[p]); } phase('res',9000); },
  fin(e){ if(S.p==='ecrit'){ if(Object.keys(e.m).length) phase('veto',25000); else this.res(e); } else if(S.p==='veto') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const a=manche(e,3)+carteC(`<p>Des mots qui finissent par…</p><div class="gros">-${esc(e.s)}</div>`), mien=e.m[moi]||[];
   if(S.p==='ecrit') return {a,b:`<p class="centre">${mien.length} mot(s) : ${mien.map(w=>esc(w[1])).join(', ')||'…'}</p>`,o:(e.err[moi]?erreur(e.err[moi]):'')+saisie('Un mot, puis Entrée, puis un autre…',30),f:aide('Mot unique (personne d’autre ne l’a) : +15. Mot trouvé par plusieurs : +4. Ensuite, on peut rayer les mots bidons.')};
   const liste=(p,bt)=>`<div class="carte"><b>${nom(p)}</b>${e.pts[p]!==undefined?' · +'+(+e.pts[p]):''}<div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px">${(e.m[p]||[]).map(([w,x])=>{ const n=this.compte(e,w), v=this.veto(e,w), moiV=(e.ve[moi]||[]).includes(w), raye=S.p==='res'&&v>=e.besoin;
     const style=`padding:6px 10px;min-height:0;${n>1?'opacity:.55;':''}${raye||moiV?'text-decoration:line-through;':''}`; return bt&&p!==moi?`<button data-a='${JSON.stringify({w})}' class="${moiV?'faux':''}" style="${style}">${esc(x)}${moiV?' 🚫':''}</button>`:`<span class="jo" style="${style}">${esc(x)}${n>1?' ×'+n:''}</span>`; }).join('')||'<small>aucun mot</small>'}</div></div>`;
   if(S.p==='veto') return {a,b:`<h2 class="centre">Raye les mots bidons 🚫</h2><p class="centre">Touche un mot inventé ou qui ne rime pas. Les mots en double sont pâles.</p>${Object.keys(e.m).map(p=>liste(p,!e.ok[moi])).join('')}`,d:e.ok[moi]?att(e.ok):B({ok:1},'✅ J’ai fini de vérifier','pri large')};
   return {a,b:Object.keys(e.m).sort((x,y)=>e.pts[y]-e.pts[x]).map(p=>liste(p,false)).join('')||'<h2 class="centre">Aucun mot ! 😶</h2>',f:aide('Il y avait aussi : '+esc(RIMES[e.q[e.i]][1].split(' ').join(', ')))}; }},

 /* 5. Un résumé de film : invente le titre */
 b0titre:EV({ico:'🎬',nom:'Le titre du siècle',txt:'Un résumé de film : invente le meilleur titre',banque:'B0TITRES',liste:TITRES,n:4,duree:50000,
  lire:(e,p,a)=>{ const x=P(a.x,80); return x.length>=2?x:undefined; },
  sujet:e=>`<p>Le film raconte l’histoire suivante :</p><h2>${esc(TITRES[e.q[e.i]])}</h2>`,
  saisir:()=>saisie('Le titre de ce film…',80), montrer:(e,i)=>`🎬 <b>${esc(e.t[i])}</b>`, aide:'Chaque vote rapporte 25, et le titre le plus aimé gagne un bonus.'}),

 /* 6. Raconte ton titre secret en emojis */
 b0emoconte:ED({ico:'🧚',nom:'Le conte en emojis',txt:'Raconte ton histoire secrète en emojis, les autres devinent',duree:60000,dd:20000,
  tour(e){ const a=actifs(), k=Math.min(TCONTE.length,a.length+3), c=tirerNeuf('B0CONTE',TCONTE.length,k); e.s={}; melange(a).forEach((p,x)=>e.s[p]=c[x]); e.ch=melange(c); },
  joue:(e,p)=>e.s[p]!==undefined,
  lire(e,p,a){ const x=P(a.x,60); if(!x) return; if(/[\p{L}\p{N}]/u.test(x)) return {err:'Que des emojis ! Pas de lettres ni de chiffres.'}; if(!/\p{Extended_Pictographic}/u.test(x)) return {err:'Mets au moins un emoji.'}; return x; },
  vEcrit:e=>`<p>Ton histoire secrète :</p><h2>${TCONTE[e.s[moi]][0]}</h2><p>Raconte-la uniquement avec des emojis !</p>`,
  saisir:()=>saisie('🐉😱🔥…',60),
  devine(e,p,a,q){ if(!e.ch.includes(a.c)) return false; e.r[p]=a.c; return true; },
  vDevine:(e,q,peut)=>`<div class="carte centre"><div class="gros" style="letter-spacing:0">${esc(e.t[q])}</div></div><h2 class="centre">C’est quelle histoire ?</h2>${col1(e.ch.map(k=>B({c:k},TCONTE[k][0],e.r[moi]===k?'sel':'',!peut)))}`,
  compte(e,q){ let n=0; for(const p in e.r) if(e.r[p]===e.s[q]){ e.gain[p]=30; n++; } e.gain[q]=(e.gain[q]||0)+n*20; },
  vRevele:(e,q)=>`<div class="carte centre"><div class="gros" style="letter-spacing:0">${esc(e.t[q])}</div><p>${nom(q)} racontait :</p><h2>${TCONTE[e.s[q]][0]}</h2></div>${S.ordre.filter(p=>e.r[p]!==undefined).map(p=>rang(nom(p)+' : '+TCONTE[e.r[p]][0],e.r[p]===e.s[q]?'✅':'❌')).join('')}`,
  aide:'Bonne réponse : +30. Ton histoire devinée : +20 par joueur qui trouve.'}),

 /* 7. Une critique de film imaginaire : les autres devinent la note */
 b0critique:ED({ico:'⭐',nom:'La critique étoilée',txt:'Critique un film imaginaire, les autres devinent ta note',duree:60000,dd:18000,
  tour(e){ const a=actifs(), f=tirerNeuf('B0FILMS',FILMS.length,a.length); e.s={}; e.no={}; a.forEach((p,x)=>{ e.s[p]=f[x]; e.no[p]=1+hasard(5); }); },
  joue:(e,p)=>e.s[p]!==undefined,
  lire(e,p,a){ const x=P(a.x,200); if(!x) return; if(x.length<10) return {err:'Un peu plus long, voyons !'}; if(/\d|⭐|★|☆/.test(x)||/etoile|sur cinq|sur dix/.test(nrm(x))) return {err:'Interdit de donner un chiffre ou de parler d’étoiles !'}; return x; },
  vEcrit:e=>{ const [t,g]=FILMS[e.s[moi]]; return `<p>Tu viens de voir :</p><h2>🎬 ${t}</h2><p>${g}</p><p>Ta note secrète : <b style="font-size:1.4rem">${etoiles(e.no[moi])}</b></p><p>Écris la critique qui fera deviner cette note, sans la dire !</p>`; },
  saisir:()=>saisie('Ta critique…',200),
  devine(e,p,a,q){ if(![1,2,3,4,5].includes(a.c)) return false; e.r[p]=a.c; return true; },
  vDevine:(e,q,peut)=>{ const [t,g]=FILMS[e.s[q]]; return `<div class="carte centre"><h2>🎬 ${t}</h2><p><small>${g}</small></p><h2>« ${esc(e.t[q])} »</h2></div><p class="centre">Quelle note secrète cache cette critique ?</p>${grille(5,[1,2,3,4,5].map(n=>B({c:n},n+'<br>⭐',e.r[moi]===n?'sel':'',!peut)))}`; },
  compte(e,q){ for(const p in e.r){ const d=Math.abs(e.r[p]-e.no[q]); if(!d){ e.gain[p]=30; e.gain[q]=(e.gain[q]||0)+10; } else if(d===1) e.gain[p]=10; } },
  vRevele:(e,q)=>`<div class="carte centre"><h2>🎬 ${FILMS[e.s[q]][0]}</h2><p>La note de ${nom(q)} :</p><div class="gros" style="font-size:2rem">${etoiles(e.no[q])}</div></div>${S.ordre.filter(p=>e.r[p]!==undefined).map(p=>rang(nom(p),'⭐'.repeat(e.r[p]))).join('')}`,
  aide:'Note exacte : +30 (et +10 pour l’auteur). À une étoile près : +10.'}),

 /* 8. Le lipogramme : une lettre interdite */
 b0lipo:{ico:'🚫',nom:'Le lipogramme',txt:'Écris le plus long possible sans la lettre interdite',
  init(e){ e.i=0; e.q=tirerNeuf('B0LIPO',LIPO.length,3); e.let=melange(['A','I','O','U','E','S','T','R']).slice(0,3); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.t={}; e.err={}; e.sc={}; e.pts={}; phase('ecrit',60000); },
  action(e,p,a){ if(S.p!=='ecrit'||e.t[p]!==undefined||!pres(p)) return; const x=P(a.x,240); if(!x) return; const L=e.let[e.i].toLowerCase();
   if(mots(x).length<3){ e.err[p]='Au moins 3 mots !'; return; } const bad=x.split(' ').find(w=>nrm(w).includes(L)); if(bad){ e.err[p]=`Raté : « ${bad} » contient un ${L.toUpperCase()} !`; return; }
   e.t[p]=x; e.sc[p]=Math.min(30,new Set(mots(x).filter(w=>w.length>=2)).size); delete e.err[p]; if(tous(e.t)) this.res(e); },
  res(e){ const h=Math.max(0,...Object.values(e.sc)); for(const p in e.sc){ e.pts[p]=e.sc[p]*6+(h&&e.sc[p]===h?20:0); gagner(p,e.pts[p]); } phase('res',9000); },
  fin(e){ if(S.p==='ecrit') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const L=e.let[e.i], a=manche(e,3)+carteC(`<p>Lettre interdite</p><div class="gros" style="color:#ff6b6b">🚫 ${L}</div><p>Sujet : <b>${LIPO[e.q[e.i]]}</b></p>`);
   if(S.p==='ecrit') return {a,o:e.t[moi]!==undefined?envoye(e.t):(e.err[moi]?erreur(e.err[moi]):'')+saisie(`Ta phrase, sans aucun ${L}…`,240),f:aide(`Les lettres accentuées comptent aussi (é = E). Chaque mot différent rapporte 6 points (30 mots maximum), la phrase la plus longue gagne un bonus.`)};
   return {a,b:Object.keys(e.t).sort((x,y)=>e.pts[y]-e.pts[x]).map(p=>`<div class="rang gr"><span>${nom(p)} · ${+e.sc[p]} mot(s)</span><b>« ${esc(e.t[p])} » +${+e.pts[p]}</b></div>`).join('')||'<h2 class="centre">Personne n’a réussi ! 😅</h2>'}; }},

 /* 9. Mise sur le nombre de mots qu'il te faut pour faire deviner */
 b0enchere:ED({ico:'🔨',nom:'Le moins de mots',txt:'Mise sur le nombre de mots qu’il te faut pour faire deviner',duree:50000,dd:22000,
  tour(e){ const a=actifs(), w=tirerNeuf('B0ENCH',ENCH.length,a.length); e.s={}; e.m={}; a.forEach((p,x)=>e.s[p]=w[x]); },
  joue:(e,p)=>e.s[p]!==undefined,
  lire(e,p,a){ if(a.m!==undefined){ if(Number.isInteger(a.m)&&a.m>=1&&a.m<=8&&e.m[p]===undefined) e.m[p]=a.m; return; }
   if(e.m[p]===undefined) return {err:'Choisis d’abord ta mise !'}; const x=P(a.x,120); if(!x) return; const n=nbMots(x);
   if(n>e.m[p]) return {err:`Trop de mots : ${n} pour une mise de ${e.m[p]}`}; if(contient(x,ENCH[e.s[p]][0])) return {err:'Tu as écrit le mot secret !'}; return x; },
  vEcrit:e=>`<p>Ton mot secret :</p><h2 class="gros" style="font-size:2.2rem;letter-spacing:0">${ENCH[e.s[moi]][0]}</h2>`+(e.m[moi]===undefined?`<p>En combien de mots peux-tu le faire deviner ?</p>${grille(4,[1,2,3,4,5,6,7,8].map(n=>B({m:n},n)))}`:`<p>Ta mise : <b>${+e.m[moi]} mot(s)</b> maximum</p>`),
  saisir:e=>e.m[moi]===undefined?'':saisie(`Ton indice en ${+e.m[moi]} mot(s) max…`,120),
  avant(e){ e.f=[]; },
  devine(e,p,a,q){ const x=P(a.x,40); if(!x) return false; if(egal(base(x),base(ENCH[e.s[q]][0]))){ e.r[p]=1; return true; } e.f=[...e.f,[p,x]].slice(-6); return false; },
  vDevine:(e,q,peut)=>`<div class="carte centre"><p>Mise : ${+(e.m[q]||8)} mot(s)</p><h2>« ${esc(e.t[q])} »</h2></div>${peut?saisie('C’est quoi ?',40):''}<p>${e.f.map(([p,x])=>`<b>${nom(p)}</b> : ${esc(x)} ❌`).join('<br>')}</p>`,
  compte(e,q){ const n=Object.keys(e.r).length; for(const p in e.r) e.gain[p]=25; if(n) e.gain[q]=(9-(e.m[q]||8))*6*n; },
  vRevele:(e,q)=>`<div class="carte centre"><p>${nom(q)} faisait deviner, en ${+(e.m[q]||8)} mot(s) :</p><h2 class="gros" style="font-size:2.2rem;letter-spacing:0">${ENCH[e.s[q]][0]}</h2><p>« ${esc(e.t[q])} »</p></div>`,
  aide:'Mise basse = gros gain si on trouve : (9 − ta mise) × 6 par joueur qui trouve. Trouver un mot : +25.'}),

 /* 10. La boule de cristal : on prédit l'avenir d'un joueur, il choisit, les autres parient */
 b0futur:{ico:'🔮',nom:'La boule de cristal',txt:'Prédis l’avenir d’un ami : il choisit sa préférée, les autres parient',
  init(e){ e.o=melange(actifs()).slice(0,6); e.i=0; e.q=tirerNeuf('B0FUTUR',FUTUR.length,e.o.length); this.tour(e); },
  tour(e){ while(e.i<e.o.length&&!pres(e.o[e.i])) e.i++; if(e.i>=e.o.length||actifs().length<2) return terminer(); e.c=e.o[e.i]; e.t={}; e.r={}; e.ch=null; e.l=[]; e.auto=0; e.gain={}; phase('ecrit',50000); },
  ecr(e){ return actifs().filter(i=>i!==e.c); },
  action(e,p,a){
   if(S.p==='ecrit'&&p!==e.c&&e.t[p]===undefined){ const x=P(a.x,160); if(x.length<3) return; e.t[p]=x; if(this.ecr(e).every(i=>e.t[i]!==undefined)) this.ouvrir(e); }
   else if(S.p==='choix'&&typeof a.v==='string'&&e.l.includes(a.v)){ if(p===e.c){ if(e.ch===null) e.ch=a.v; } else if(e.r[p]===undefined&&a.v!==p) e.r[p]=a.v; if(e.ch!==null&&this.ecr(e).every(i=>e.r[i]!==undefined||!e.l.some(x=>x!==i))) this.res(e); } },
  ouvrir(e){ e.l=melange(Object.keys(e.t)); if(!e.l.length) return this.res(e); phase('choix',30000); },
  res(e){ e.gain={}; if(e.l.length&&e.ch===null){ const n={}; for(const p in e.r) n[e.r[p]]=(n[e.r[p]]||0)+1; e.ch=[...e.l].sort((a,b)=>(n[b]||0)-(n[a]||0))[0]; e.auto=1; }
   if(e.ch!==null){ if(!e.auto) e.gain[e.ch]=50; for(const p in e.r) if(e.r[p]===e.ch) e.gain[p]=(e.gain[p]||0)+20; } for(const p in e.gain) gagner(p,e.gain[p]); phase('res',8000); },
  fin(e){ if(S.p==='ecrit') this.ouvrir(e); else if(S.p==='choix') this.res(e); else { e.i++; this.tour(e); } },
  vue(e){ const q=FUTUR[e.q[e.i]].replace('___',`<b>${e.c===moi?'toi':nom(e.c)}</b>`), a=`<p class="centre">Prophétie ${e.i+1} sur ${e.o.length}</p>`+carteC(`<p>🔮 La boule de cristal voit…</p><h2>${q}</h2>`);
   if(S.p==='ecrit') return {a,o:e.c===moi?'<h2 class="centre">Les autres écrivent ton avenir… 😬</h2>':e.t[moi]!==undefined?envoye(e.t):saisie('Ta prophétie…',160),f:aide('Celui dont on parle choisit sa prophétie préférée (+50 pour l’auteur). Les autres parient sur son choix (+20 si c’est bien vu).')};
   if(S.p==='choix'){ const c=e.c===moi, fait=c?e.ch!==null:e.r[moi]!==undefined; return {a,b:`<h2 class="centre">${c?'Choisis ta prophétie préférée !':(fait?'Pari enregistré… verdict bientôt 🤞':'Laquelle sera choisie ? Parie !')}</h2>${col1(e.l.map(i=>B({v:i},'« '+esc(e.t[i])+' »'+(i===moi?' <small>(la tienne)</small>':''),(c?e.ch:e.r[moi])===i?'sel':'',fait||(!c&&i===moi))))}`}; }
   return {a,b:e.ch?carteC(`<p>${e.auto?'Pas de choix à temps : le public a tranché !':'L’élue de '+nom(e.c)+' :'}</p><h2>« ${esc(e.t[e.ch])} »</h2><p>par ${nom(e.ch)}</p>`):'<h2 class="centre">Aucune prophétie… le futur est flou 🌫️</h2>',d:Object.keys(e.gain).map(p=>rang(nom(p),'+'+(+e.gain[p]))).join('')}; }},

 /* 11. Qui a écrit ça ? */
 b0auteur:ED({ico:'🕵️',nom:'Qui a écrit ça ?',txt:'Tout le monde répond, puis devine qui a écrit quoi',duree:45000,dd:16000,cache:1,
  debut(e){ e.qs=tirerNeuf('B0AUTEUR',AUTEUR.length,2); },
  tour(e){ e.o=actifs(); e.qk=e.qs[e.i]; },
  joue:(e,p)=>e.o.includes(p),
  lire(e,p,a){ const x=P(a.x,120); return x.length>=2?x:undefined; },
  vEcrit:e=>`<h2>${AUTEUR[e.qk]}</h2><p>Astuce : écris comme quelqu’un d’autre pour brouiller les pistes 😏</p>`,
  saisir:()=>saisie('Ta réponse…',120),
  devine(e,p,a,q){ if(typeof a.v!=='string'||!e.o.includes(a.v)||a.v===p) return false; e.r[p]=a.v; return true; },
  vDevine:(e,q,peut)=>`<div class="carte centre"><p>${AUTEUR[e.qk]}</p><h2>« ${esc(e.t[q])} »</h2></div><h2 class="centre">Qui a écrit ça ?</h2>${grille(2,e.o.filter(i=>i!==moi).map(i=>B({v:i},nom(i),e.r[moi]===i?'sel':'',!peut)))}`,
  compte(e,q){ for(const p in e.r){ if(e.r[p]===q) e.gain[p]=20; else e.gain[q]=(e.gain[q]||0)+10; } },
  vRevele:(e,q)=>`<div class="carte centre"><h2>« ${esc(e.t[q])} »</h2><p>C’était…</p><h2>🕵️ ${nom(q)}</h2></div>${S.ordre.filter(p=>e.r[p]!==undefined).map(p=>rang(nom(p)+' a dit '+nom(e.r[p]),e.r[p]===q?'✅':'❌')).join('')}`,
  aide:'Bien deviné : +20. Chaque joueur que tu as trompé : +10.'}),

 /* 12. Une phrase à plusieurs, un mot chacun à son tour */
 b0motamot:{ico:'🔗',nom:'Un mot chacun',txt:'Construisez une phrase ensemble, un seul mot à la fois',
  init(e){ e.i=0; e.q=tirerNeuf('B0MOTAMOT',MOTAMOT.length,3); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.o=melange(actifs()); e.w=[]; e.k=0; e.n=0; e.r={}; e.fini=0; phase('mot',15000); },
  cur(e){ return e.o[e.k%e.o.length]; },
  avance(e){ e.n++; if(e.fini||e.w.length>=14||e.n>=22) return this.vote(e); for(let s=0;s<e.o.length;s++){ e.k++; if(pres(this.cur(e))) break; } phase('mot',15000); },
  vote(e){ e.r={}; phase('vote',15000); },
  action(e,p,a){
   if(S.p==='mot'&&p===this.cur(e)){ if(a.f){ if(e.w.length>=5){ e.fini=1; this.vote(e); } return; } const x=P(a.x,25).split(' ')[0]; if(!x||!/[\p{L}\p{N}]/u.test(x)) return; e.w.push([p,x]); if(/[.!?…]$/.test(x)&&e.w.length>=5) e.fini=1; this.avance(e); }
   else if(S.p==='vote'&&e.r[p]===undefined&&[0,1].includes(a.c)){ e.r[p]=a.c; if(tous(e.r)) this.res(e); } },
  res(e){ const oui=Object.values(e.r).filter(Boolean).length; e.bravo=oui>0&&oui*2>=Object.keys(e.r).length; for(const [p] of e.w) gagner(p,5); if(e.bravo) for(const p of new Set([...e.o,...Object.keys(e.r)])) gagner(p,25); phase('res',7000); },
  fin(e){ if(S.p==='mot') this.avance(e); else if(S.p==='vote') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
  phrase(e){ return e.w.map(([p,x])=>esc(x)).join(' ')||'…'; },
  vue(e){ const a=manche(e,3)+carteC(`<p>Sujet : <b>${MOTAMOT[e.q[e.i]]}</b></p><h2>${this.phrase(e)}${S.p==='mot'?' <span style="opacity:.5">___</span>':''}</h2><p><small>${e.w.length} mot(s) sur 14</small></p>`);
   if(S.p==='mot'){ const c=this.cur(e); return {a,o:c===moi?`<h2 class="centre">À toi ! Un seul mot</h2>${saisie('Ton mot…',25)}${e.w.length>=5?B({f:1},'🏁 Point final','large'):''}`:`<h2 class="centre">${nom(c)} cherche son mot…</h2>`,f:aide('Un mot chacun, chacun son tour. Finis ton mot par un point (ou touche « Point final ») pour terminer la phrase.')}; }
   if(S.p==='vote') return {a,b:e.r[moi]===undefined?`<h2 class="centre">Alors, cette phrase ?</h2><div class="choix">${B({c:1},'👍 Chef-d’œuvre','bon')}${B({c:0},'👎 Catastrophe','faux')}</div>`:att(e.r)};
   return {a,b:`<h2 class="centre">${e.bravo?'🎉 Adoptée ! +25 pour toute l’équipe':'🗑️ Recalée… on fera mieux'}</h2>`,d:aide('Chaque mot posé rapporte 5 points.')}; }},

 /* 13. Finis la phrase, puis duels de réponses */
 b0ring:{ico:'🥊',nom:'Le ring des phrases',txt:'Finis la phrase, puis vos réponses s’affrontent en duel',
  init(e){ e.i=0; e.q=tirerNeuf('B0RING',RING.length,3); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.t={}; e.pts={}; e.d=[]; e.k=-1; e.bye=null; phase('ecrit',45000); },
  action(e,p,a){
   if(S.p==='ecrit'&&e.t[p]===undefined){ const x=P(a.x,120); if(x.length<2) return; e.t[p]=x; if(tous(e.t)) this.ouvrir(e); }
   else if(S.p==='duel'&&e.r[p]===undefined&&[0,1].includes(a.c)&&this.votants(e).includes(p)&&e.d[e.k][a.c]!==p){ e.r[p]=a.c; if(this.votants(e).every(i=>e.r[i]!==undefined)) this.clore(e); } },
  ouvrir(e){ const l=melange(Object.keys(e.t)); e.d=[]; for(let k=0;k+1<l.length;k+=2) e.d.push([l[k],l[k+1]]); e.bye=l.length%2?l.at(-1):null; if(e.bye){ e.pts[e.bye]=20; gagner(e.bye,20); } e.k=-1; this.suivant(e); },
  suivant(e){ if(++e.k>=e.d.length) return phase('res',7000); e.r={}; e.w=null; phase('duel',15000); },
  votants(e){ const [x,y]=e.d[e.k]||[], l=actifs().filter(i=>i!==x&&i!==y); return l.length?l:actifs(); },
  clore(e){ const [x,y]=e.d[e.k], v=[0,0]; for(const p in e.r) v[e.r[p]]++; e.vv=v; e.w=v[0]===v[1]?-1:v[0]>v[1]?0:1; if(e.w<0){ for(const p of [x,y]){ e.pts[p]=(e.pts[p]||0)+20; gagner(p,20); } } else { const g=e.d[e.k][e.w]; e.pts[g]=(e.pts[g]||0)+40; gagner(g,40); } phase('verdict',4500); },
  fin(e){ if(S.p==='ecrit') this.ouvrir(e); else if(S.p==='duel') this.clore(e); else if(S.p==='verdict') this.suivant(e); else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const a=manche(e,3)+carteC(`<h2>${RING[e.q[e.i]]}</h2>`);
   if(S.p==='ecrit') return {a,o:e.t[moi]!==undefined?envoye(e.t):saisie('La suite…',120),f:aide('Ensuite, les réponses s’affrontent deux par deux. Victoire : +40, égalité : +20.')};
   if(S.p==='duel'||S.p==='verdict'){ const [x,y]=e.d[e.k], vo=this.votants(e).includes(moi), fait=e.r[moi]!==undefined||S.p==='verdict';
    return {a:a+`<p class="centre">🥊 Duel ${e.k+1} sur ${e.d.length}</p>`,b:`<div class="choix">${[x,y].map((p,c)=>B({c},`« ${esc(e.t[p])} »${S.p==='verdict'?`<br><br><b>${nom(p)} · ${+e.vv[c]} voix ${e.w===c?'🏆':''}</b>`:''}`,e.r[moi]===c?'sel':S.p==='verdict'&&e.w===c?'bon':'',fait||!vo||p===moi)).join('')}</div>`,d:S.p==='verdict'?`<h2 class="centre">${e.w<0?'🤝 Égalité !':'🏆 KO !'}</h2>`:vo&&!fait?'<p class="centre">Touche ta préférée</p>':'<p class="centre">Le public vote…</p>'}; }
   return {a,b:Object.keys(e.t).sort((x,y)=>(e.pts[y]||0)-(e.pts[x]||0)).map(p=>`<div class="rang gr"><span>${nom(p)}${p===e.bye?' · exempté':''}</span><b>« ${esc(e.t[p])} » +${+(e.pts[p]||0)}</b></div>`).join('')||'<h2 class="centre">Personne sur le ring ! 🐔</h2>'}; }},

 /* 14. La manif absurde : chacun distribue 5 cœurs */
 b0pancarte:{ico:'🪧',nom:'La manif absurde',txt:'Écris la pancarte, puis distribue tes 5 cœurs',
  init(e){ e.i=0; e.q=tirerNeuf('B0PANC',PANCARTE.length,3); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.t={}; e.don={}; e.ok={}; e.l=[]; e.h={}; phase('ecrit',40000); },
  donne(e,p){ return Object.values(e.don[p]||{}).reduce((a,b)=>a+b,0); },
  action(e,p,a){
   if(S.p==='ecrit'&&e.t[p]===undefined){ const x=P(a.x,70); if(x.length<2) return; e.t[p]=x; if(tous(e.t)) this.ouvrir(e); }
   else if(S.p==='coeurs'&&pres(p)&&!e.ok[p]){ const d=e.don[p]||(e.don[p]={});
    if(a.ok) e.ok[p]=1; else if(typeof a.d==='string'&&e.l.includes(a.d)&&a.d!==p&&this.donne(e,p)<5) d[a.d]=(d[a.d]||0)+1; else if(typeof a.u==='string'&&d[a.u]>0) d[a.u]--; else return;
    if(actifs().every(i=>e.ok[i]||this.donne(e,i)>=5||!e.l.some(x=>x!==i))) this.res(e); } },
  ouvrir(e){ e.l=melange(Object.keys(e.t)); if(e.l.length<2) return this.res(e); phase('coeurs',30000); },
  res(e){ e.h={}; for(const p in e.don) for(const q in e.don[p]) if(q!==p&&e.l.includes(q)) e.h[q]=(e.h[q]||0)+Math.max(0,Math.min(5,e.don[p][q])); for(const q of e.l) gagner(q,(e.h[q]||0)*12); e.l.sort((a,b)=>(e.h[b]||0)-(e.h[a]||0)); phase('res',8000); },
  fin(e){ if(S.p==='ecrit') this.ouvrir(e); else if(S.p==='coeurs') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
  panneau(x){ return `<div style="background:#f5e6c8;color:#2b2100;border-radius:6px;padding:12px;font-weight:800;font-size:1.15rem;text-transform:uppercase;box-shadow:0 4px 0 #8d5a35">${esc(x)}</div>`; },
  vue(e){ const a=manche(e,3)+carteC(`<p>📢 Grande manifestation</p><h2>${PANCARTE[e.q[e.i]]}</h2>`);
   if(S.p==='ecrit') return {a,o:e.t[moi]!==undefined?envoye(e.t):saisie('Ce qui est écrit sur ta pancarte…',70),f:aide('Ensuite, chacun a 5 cœurs à distribuer aux autres pancartes. Chaque cœur reçu : +12.')};
   if(S.p==='coeurs'){ const d=e.don[moi]||{}, reste=5-this.donne(e,moi), fini=e.ok[moi]||reste<=0;
    return {a,b:`<h2 class="centre">Il te reste ${'❤️'.repeat(Math.max(0,reste))||'0 cœur'}</h2>${e.l.map(p=>`<div class="carte">${this.panneau(e.t[p])}<div class="choix" style="grid-template-columns:1fr auto auto;align-items:center"><b>${'❤️'.repeat(d[p]||0)||(p===moi?'(la tienne)':'')}</b>${p===moi?'':B({u:p},'➖','',e.ok[moi]||!d[p])+B({d:p},'➕❤️','',fini)}</div></div>`).join('')}`,d:e.ok[moi]||reste<=0?att(Object.fromEntries(actifs().filter(i=>e.ok[i]||this.donne(e,i)>=5).map(i=>[i,1]))):B({ok:1},'✅ J’ai fini','pri large')}; }
   return {a,b:e.l.map((p,k)=>`<div class="carte">${k===0&&e.h[p]?'🏆 ':''}<b>${nom(p)} · ${+(e.h[p]||0)} ❤️</b>${this.panneau(e.t[p])}</div>`).join('')||'<h2 class="centre">Manif annulée, personne n’est venu 😶</h2>'}; }},

 /* 15. Le baptême : le nom le moins aimé est éliminé à chaque manche */
 b0bapteme:{ico:'🍼',nom:'Le baptême',txt:'Invente le nom parfait : le moins aimé est éliminé',
  init(e){ e.v=actifs(); e.i=0; e.q=tirerNeuf('B0BAPT',BAPTEME.length,10); e.hist=[]; this.tour(e); },
  tour(e){ e.v=e.v.filter(pres); if(e.v.length<=1||actifs().length<2||e.i>=9) return this.finale(e); e.t={}; e.r={}; e.l=[]; e.out=null; e.n={}; phase('ecrit',40000); },
  action(e,p,a){
   if(S.p==='ecrit'&&e.v.includes(p)&&e.t[p]===undefined){ const x=P(a.x,50); if(x.length<2) return; e.t[p]=x; if(e.v.filter(pres).every(i=>e.t[i]!==undefined)) this.ouvrir(e); }
   else if(S.p==='vote'&&e.r[p]===undefined&&typeof a.v==='string'&&e.l.includes(a.v)&&a.v!==p){ e.r[p]=a.v; if(actifs().every(i=>e.r[i]!==undefined||!e.l.some(x=>x!==i))) this.elim(e); } },
  ouvrir(e){ e.l=melange(Object.keys(e.t)); if(e.l.length<2) return this.elim(e); phase('vote',25000); },
  elim(e){ e.n={}; for(const p in e.r) e.n[e.r[p]]=(e.n[e.r[p]]||0)+1; for(const p of e.l) gagner(p,(e.n[p]||0)*15); const sc=p=>e.t[p]===undefined?-1:(e.n[p]||0), mn=Math.min(...e.v.map(sc)); e.out=auPif(e.v.filter(p=>sc(p)===mn)); e.v=e.v.filter(p=>p!==e.out); phase('res',7000); },
  finale(e){ e.champ=e.v.length===1?e.v[0]:null; if(e.champ) gagner(e.champ,80); phase('podium',6000); },
  fin(e){ if(S.p==='ecrit') this.ouvrir(e); else if(S.p==='vote') this.elim(e); else if(S.p==='res'){ e.i++; this.tour(e); } else terminer(); },
  vue(e){ if(S.p==='podium') return {a:`<div class="carte centre"><div class="gros">🍼</div><h2>${e.champ?'👑 '+nom(e.champ)+' est le parrain officiel ! +80':'Tout le monde a disparu… 👻'}</h2></div>`};
   const a=`<p class="centre">Manche ${e.i+1} · encore ${e.v.length} en lice</p>`+carteC(`<p>Trouve un nom pour…</p><h2>${BAPTEME[e.q[e.i]]}</h2>`);
   if(S.p==='ecrit') return {a,o:!e.v.includes(moi)?'<h2 class="centre">💀 Éliminé… mais tu voteras !</h2>':e.t[moi]!==undefined?envoye(e.t):saisie('Le nom…',50),f:aide('Tout le monde vote, même les éliminés. Chaque vote : +15. Le nom le moins aimé sort du jeu. Le dernier en lice : +80.')};
   if(S.p==='vote') return {a,b:`<h2 class="centre">${e.r[moi]!==undefined?'Vote enregistré 👌':'Ton nom préféré ?'}</h2>${col1(e.l.map(i=>B({v:i},'🍼 '+esc(e.t[i])+(i===moi?' <small>(le tien)</small>':''),e.r[moi]===i?'sel':'',i===moi||e.r[moi]!==undefined)))}`};
   return {a,b:`<h2 class="centre">${e.out?'💀 '+nom(e.out)+' est éliminé'+(e.t[e.out]?' avec « '+esc(e.t[e.out])+' »':' (rien écrit !)'):''}</h2>${e.l.map(p=>rang(nom(p)+' : '+esc(e.t[p]),+(e.n[p]||0)+' vote(s)')).join('')}`}; }},

 /* 16. Deux vers, deux rimes imposées */
 b0poeme:{ico:'🪶',nom:'Rime imposée',txt:'Deux vers qui finissent par les mots imposés',
  init(e){ e.i=0; e.n=actifs().length>5?2:3; e.q=tirerNeuf('B0POEME',POEMES.length,e.n); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.t={}; e.err={}; e.m={}; e.l=[]; e.j=-1; e.r={}; phase('ecrit',75000); },
  finit(l,w){ const m=mots(l); return m.length>=3&&egal(m.at(-1),base(w)); },
  action(e,p,a){
   if(S.p==='ecrit'&&e.t[p]===undefined&&pres(p)){ const v=Array.isArray(a.v)?a.v:typeof a.x==='string'&&a.x.includes('/')?a.x.split('/'):null; if(!v||v.length<2) return; const l=[P(v[0],100),P(v[1],100)], [A,Bw]=POEMES[e.q[e.i]];
    if(!this.finit(l[0],A)) { e.err[p]=`Le vers 1 doit faire au moins 3 mots et finir par « ${A} »`; return; } if(!this.finit(l[1],Bw)){ e.err[p]=`Le vers 2 doit faire au moins 3 mots et finir par « ${Bw} »`; return; }
    e.t[p]=l; delete e.err[p]; if(tous(e.t)) this.ouvrir(e); }
   else if(S.p==='note'&&p!==e.l[e.j]&&e.r[p]===undefined&&[1,2,3,4,5].includes(a.c)){ e.r[p]=a.c; if(actifs().every(i=>i===e.l[e.j]||e.r[i]!==undefined)) this.clore(e); } },
  ouvrir(e){ e.l=melange(Object.keys(e.t)); e.j=-1; this.suite(e); },
  suite(e){ if(++e.j>=e.l.length) return this.bilan(e); e.r={}; phase('note',16000); },
  clore(e){ e.m[e.l[e.j]]=moy(Object.values(e.r)); this.suite(e); },
  bilan(e){ const h=Math.max(0,...Object.values(e.m)); for(const p in e.m) gagner(p,Math.round(e.m[p]*12)+(h&&e.m[p]===h?15:0)); e.l.sort((a,b)=>(e.m[b]||0)-(e.m[a]||0)); phase('res',9000); },
  fin(e){ if(S.p==='ecrit') this.ouvrir(e); else if(S.p==='note') this.clore(e); else if(++e.i<e.n) this.tour(e); else terminer(); },
  vers(l){ return `<i>${esc(l[0])}<br>${esc(l[1])}</i>`; },
  vue(e){ const [A,Bw]=POEMES[e.q[e.i]], a=manche(e,e.n)+carteC(`<p>Vers 1 finit par… vers 2 finit par…</p><h2>🪶 ${A} / ${Bw}</h2>`);
   if(S.p==='ecrit') return {a,o:e.t[moi]!==undefined?envoye(e.t):(e.err[moi]?erreur(e.err[moi]):'')+`<form class="ligne" data-f="3" style="flex-direction:column"><input autocomplete="off" placeholder="Vers 1… ${A}" aria-label="Vers 1"><input autocomplete="off" placeholder="Vers 2… ${Bw}" aria-label="Vers 2"><button class="pri">Envoyer mon poème</button></form>`,f:aide('Chaque poème est noté de 1 à 5 par les autres. Note moyenne × 12, et bonus pour le meilleur.')};
   if(S.p==='note'){ const q=e.l[e.j]; return {a,t:carteC(`<p>Poème ${e.j+1} sur ${e.l.length}</p><h2>${this.vers(e.t[q])}</h2>`),n:q===moi?'<h2 class="centre">C’est le tien, prends l’air inspiré… 🎭</h2>':e.r[moi]?`<h2 class="centre">${'🔥'.repeat(+e.r[moi])}</h2>`:N5('Tu mets combien ?')}; }
   return {a,r:e.l.map((p,k)=>`<div class="rang gr"><span>${k===0&&e.m[p]?'🏆 ':''}${nom(p)} · ${virgule(e.m[p]||0)} 🔥</span><b>${this.vers(e.t[p])}</b></div>`).join('')||'<h2 class="centre">Aucun poète ce soir 🥀</h2>'}; }},

 /* 17. La surenchère : chacun en rajoute, le public juge */
 b0surenchere:{ico:'📈',nom:'La surenchère',txt:'Chacun en rajoute une couche : pas assez fort, éliminé !',
  init(e){ e.i=0; e.q=tirerNeuf('B0SUR',SUR.length,2); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.v=melange(actifs()); e.k=0; e.ch=[]; e.n=0; e.max=e.v.length*2; e.out=null; this.tourJ(e); },
  tourJ(e){ e.v=e.v.filter(pres); if(e.v.length<=1||e.n>=e.max) return this.bout(e); e.k%=e.v.length; e.x=null; e.r={}; phase('ecrit',30000); },
  juges(e){ const c=e.v[e.k], l=actifs().filter(i=>i!==c); return l; },
  action(e,p,a){
   if(S.p==='ecrit'&&p===e.v[e.k]){ const x=P(a.x,140); if(x.length<3) return; e.x=x; e.r={}; phase('juge',12000); }
   else if(S.p==='juge'&&e.r[p]===undefined&&[0,1].includes(a.c)&&this.juges(e).includes(p)){ e.r[p]=a.c; if(this.juges(e).every(i=>e.r[i]!==undefined)) this.verdict(e); } },
  verdict(e){ const v=Object.values(e.r), oui=v.filter(Boolean).length, non=v.length-oui, q=e.v[e.k]; e.ok=!!e.x&&oui>=non; e.qui=q;
   if(e.ok){ e.ch.push([q,e.x]); gagner(q,20); e.k++; } else { e.v.splice(e.k,1); e.out=q; } e.n++; phase('verdict',4500); },
  bout(e){ e.win=[...e.v]; for(const p of e.win) gagner(p,e.win.length===1?50:25); phase('res',8000); },
  fin(e){ if(S.p==='ecrit'||S.p==='juge') this.verdict(e); else if(S.p==='verdict') this.tourJ(e); else if(++e.i<2) this.tour(e); else terminer(); },
  vue(e){ const deb=SUR[e.q[e.i]], a=manche(e,2)+carteC(`<h2>${deb}</h2>${e.ch.slice(-3).map(([p,x])=>`<p>📈 <b>${nom(p)}</b> : ${esc(x)}</p>`).join('')}`);
   if(S.p==='ecrit'){ const c=e.v[e.k]; return {a:a+`<p class="centre">Encore en course : ${e.v.map(nom).join(', ')}</p>`,o:c===moi?`<h2 class="centre">À toi : fais plus fort que les autres !</h2>${saisie('…que…',140)}`:`<h2 class="centre">${nom(c)} en rajoute une couche…</h2>`,f:aide('Si le public trouve que ce n’est pas plus fort, tu sors. Chaque surenchère validée : +20. Le dernier debout : +50.')}; }
   if(S.p==='juge'){ const j=this.juges(e).includes(moi); return {a,b:carteC(`<p>${nom(e.v[e.k])} propose :</p><h2>« ${esc(e.x)} »</h2>`),d:!j?'<h2 class="centre">Le public délibère… 😬</h2>':e.r[moi]!==undefined?att(e.r,this.juges(e)):`<div class="choix">${B({c:1},'🔥 Plus fort !','bon')}${B({c:0},'😴 Pas assez','faux')}</div>`}; }
   if(S.p==='verdict') return {a,b:`<h2 class="centre">${e.ok?'🔥 Validé pour '+nom(e.qui)+' !':'💀 '+nom(e.qui)+' sort'+(e.x?' : pas assez fort':' : rien écrit à temps')}</h2>`};
   return {a,b:`<h2 class="centre">${e.win.length===1?'👑 '+nom(e.win[0])+' a le dernier mot !':e.win.length?'🤝 Encore debout : '+e.win.map(nom).join(', '):'Tout le monde a craqué !'}</h2>${e.ch.map(([p,x])=>rang(nom(p),esc(x))).join('')}`}; }},

 /* 18. Le mot-valise : retrouve les deux mots fusionnés */
 b0valise:ED({ico:'🧳',nom:'Le mot-valise',txt:'Fusionne tes deux mots en un seul, les autres les retrouvent',duree:45000,dd:22000,
  tour(e){ const a=actifs(), w=tirerNeuf('B0VALISE',VALISE.length,a.length*2); e.s={}; melange(a).forEach((p,x)=>e.s[p]=[w[2*x],w[2*x+1]]); },
  joue:(e,p)=>e.s[p]!==undefined,
  lire(e,p,a){ const x=P(a.x,24); if(!x) return; if(!/^[\p{L}’'-]{4,24}$/u.test(x)) return {err:'Un seul mot inventé, 4 lettres minimum, sans espace.'}; if(e.s[p].some(k=>base(VALISE[k])===base(x))) return {err:'Ce n’est pas une fusion, c’est un des deux mots !'}; return x; },
  vEcrit:e=>`<p>Fusionne ces deux mots en un seul :</p><h2>${e.s[moi].map(k=>VALISE[k]).join(' + ')}</h2><p>Exemple : crocodile + parapluie = « crocoplui »</p>`,
  saisir:()=>saisie('Ton mot-valise…',24),
  avant(e,q){ const pi=melange([...VALISE.keys()].filter(k=>!e.s[q].includes(k))).slice(0,6); e.cand=melange([...e.s[q],...pi]); },
  devine(e,p,a,q){ if(!Number.isInteger(a.c)||!e.cand.includes(a.c)) return false; const l=e.r[p]||(e.r[p]=[]); if(!l.includes(a.c)&&l.length<2) l.push(a.c); return l.length>=2; },
  vDevine:(e,q,peut)=>`<div class="carte centre"><p>Le mot-valise :</p><div class="gros" style="font-size:2.2rem;letter-spacing:0">${esc(e.t[q])}</div></div><h2 class="centre">Quels sont les deux mots ? (touches-en 2)</h2>${grille(2,e.cand.map(k=>B({c:k},VALISE[k],(e.r[moi]||[]).includes(k)?'sel':'',!peut||(e.r[moi]||[]).includes(k))))}`,
  compte(e,q){ for(const p in e.r){ const n=e.r[p].filter(k=>e.s[q].includes(k)).length; if(n){ e.gain[p]=n*15; e.gain[q]=(e.gain[q]||0)+n*10; } } },
  vRevele:(e,q)=>`<div class="carte centre"><div class="gros" style="font-size:2.2rem;letter-spacing:0">${esc(e.t[q])}</div><h2>= ${e.s[q].map(k=>VALISE[k]).join(' + ')}</h2></div>${S.ordre.filter(p=>e.r[p]).map(p=>rang(nom(p),e.r[p].map(k=>VALISE[k]+(e.s[q].includes(k)?' ✅':' ❌')).join(', '))).join('')}`,
  aide:'Chaque bon mot retrouvé : +15 pour toi, +10 pour l’inventeur.'}),

 /* 19. Le mot caché : glisse ton mot secret sans te faire griller */
 b0motcache:ED({ico:'🤫',nom:'Le mot caché',txt:'Glisse ton mot secret dans ta réponse sans te faire griller',duree:60000,dd:20000,
  tour(e){ const a=actifs(), w=tirerNeuf('B0CACHEM',CACHE_M.length,a.length); e.s={}; a.forEach((p,x)=>e.s[p]=w[x]); e.qk=tirerNeuf('B0CACHEQ',CACHE_Q.length,1)[0]; },
  joue:(e,p)=>e.s[p]!==undefined,
  lire(e,p,a){ const x=P(a.x,200); if(!x) return; if(nbMots(x)<6) return {err:'Au moins 6 mots, pour bien cacher le tien !'}; if(!contient(x,CACHE_M[e.s[p]])) return {err:`Ton mot « ${CACHE_M[e.s[p]]} » n’y est pas !`}; return x; },
  vEcrit:e=>`<p>Question pour tout le monde :</p><h2>${CACHE_Q[e.qk]}</h2><p>Ton mot secret à glisser dedans : <b class="pose">${CACHE_M[e.s[moi]]}</b></p>`,
  saisir:()=>saisie('Ta réponse, avec ton mot bien caché…',200),
  avant(e,q){ const vus=new Set(); e.tk=[]; for(const w of e.t[q].split(' ')){ const c=w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu,''), b=base(c); if(b.length>=3&&!vus.has(b)&&e.tk.length<40){ vus.add(b); e.tk.push(c); } } },
  devine(e,p,a,q){ if(!Number.isInteger(a.c)||a.c<0||a.c>=e.tk.length) return false; e.r[p]=a.c; return true; },
  vDevine:(e,q,peut)=>`<div class="carte centre"><p>${CACHE_Q[e.qk]}</p><h2>« ${esc(e.t[q])} »</h2></div><h2 class="centre">Quel est le mot caché ?</h2><div style="display:flex;flex-wrap:wrap;gap:6px;justify-content:center">${e.tk.map((w,k)=>B({c:k},esc(w),e.r[moi]===k?'sel':'',!peut)).join('')}</div>`,
  compte(e,q){ const w=CACHE_M[e.s[q]]; for(const p in e.r){ if(contient(e.tk[e.r[p]]||'',w)) e.gain[p]=25; else e.gain[q]=(e.gain[q]||0)+15; } },
  vRevele:(e,q)=>`<div class="carte centre"><p>Le mot caché de ${nom(q)} était</p><h2 class="gros" style="font-size:2.2rem;letter-spacing:0">${CACHE_M[e.s[q]]}</h2></div>${S.ordre.filter(p=>e.r[p]!==undefined).map(p=>rang(nom(p)+' : '+esc(e.tk[e.r[p]]),contient(e.tk[e.r[p]]||'',CACHE_M[e.s[q]])?'✅':'❌')).join('')}`,
  aide:'Trouver le mot caché : +25. Chaque joueur qui ne trouve pas le tien : +15.'}),

 /* 20. La conférence de presse : une star absurde répond aux journalistes */
 b0conf:{ico:'🎙️',nom:'La conférence de presse',txt:'Une star absurde choisit une question et y répond',
  init(e){ e.o=melange(actifs()).slice(0,5); e.i=0; e.q=tirerNeuf('B0CONF',CONF.length,e.o.length); this.tour(e); },
  tour(e){ while(e.i<e.o.length&&!pres(e.o[e.i])) e.i++; if(e.i>=e.o.length||actifs().length<2) return terminer(); e.s=e.o[e.i]; e.t={}; e.l=[]; e.ch=null; e.rep=''; e.r={}; e.m=0; phase('questions',40000); },
  jour(e){ return actifs().filter(i=>i!==e.s); },
  question(e){ return e.ch?e.t[e.ch]:'Un dernier mot pour vos fans ?'; },
  action(e,p,a){
   if(S.p==='questions'&&p!==e.s&&e.t[p]===undefined){ const x=P(a.x,120); if(x.length<3) return; e.t[p]=x; if(this.jour(e).every(i=>e.t[i]!==undefined)) this.choisir(e); }
   else if(S.p==='choix'&&p===e.s&&typeof a.v==='string'&&e.l.includes(a.v)){ e.ch=a.v; gagner(a.v,30); phase('reponse',45000); }
   else if(S.p==='reponse'&&p===e.s){ const x=P(a.x,200); if(x.length<2) return; e.rep=x; e.r={}; phase('note',15000); }
   else if(S.p==='note'&&p!==e.s&&e.r[p]===undefined&&[1,2,3,4,5].includes(a.c)){ e.r[p]=a.c; if(this.jour(e).every(i=>e.r[i]!==undefined)) this.res(e); } },
  choisir(e){ e.l=melange(Object.keys(e.t)); if(!e.l.length) return phase('reponse',45000); phase('choix',20000); },
  res(e){ e.m=moy(Object.values(e.r)); gagner(e.s,Math.round(e.m*15)); phase('res',7000); },
  fin(e){ if(S.p==='questions') this.choisir(e); else if(S.p==='choix'){ e.ch=auPif(e.l); phase('reponse',45000); } else if(S.p==='reponse'){ e.rep=''; phase('res',5000); } else if(S.p==='note') this.res(e); else { e.i++; this.tour(e); } },
  vue(e){ const st=e.s===moi, a=`<p class="centre">Conférence ${e.i+1} sur ${e.o.length}</p>`+carteC(`<p>🎙️ Conférence de presse exceptionnelle de</p><h2>${st?'toi':nom(e.s)}</h2><p><b>${CONF[e.q[e.i]]}</b></p>`);
   if(S.p==='questions') return {a,o:st?'<h2 class="centre">Les journalistes préparent leurs questions… prépare ton plus beau sourire 📸</h2>':e.t[moi]!==undefined?envoye(e.t):saisie('Ta question à la star…',120),f:aide('La star choisit une question (+30 pour le journaliste), y répond, puis les autres notent sa réponse (note moyenne × 15 pour la star).')};
   if(S.p==='choix') return {a,b:st?`<h2 class="centre">Choisis la question à laquelle tu réponds</h2>${col1(e.l.map(i=>B({v:i},'❓ '+esc(e.t[i]))))}`:`<h2 class="centre">${nom(e.s)} choisit une question…</h2>${col1(e.l.map(i=>`<div class="carte">❓ ${esc(e.t[i])}</div>`))}`};
   if(S.p==='reponse') return {a,b:carteC(`<p>Question${e.ch?' de '+nom(e.ch):''} :</p><h2>« ${esc(this.question(e))} »</h2>`),o:st?saisie('Ta réponse de star…',200):`<h2 class="centre">${nom(e.s)} réfléchit à sa réponse… 🤔</h2>`};
   if(S.p==='note') return {a,b:carteC(`<p>« ${esc(this.question(e))} »</p><h2>🎙️ ${esc(e.rep)}</h2>`),d:st?'<h2 class="centre">Les journalistes notent ta réponse… 😬</h2>':e.r[moi]?`<h2 class="centre">${'🔥'.repeat(+e.r[moi])}</h2>`:N5('Cette réponse vaut combien ?')};
   return {a,b:e.rep?carteC(`<p>« ${esc(this.question(e))} »</p><h2>🎙️ ${esc(e.rep)}</h2><p>Note moyenne : ${virgule(e.m)} 🔥</p>`):'<h2 class="centre">La star s’est enfuie sans répondre ! 🏃</h2>'}; }}
});

/* ---------- Le robot ---------- */
Object.assign(CERVEAU,{
 b0dico(e,c,t){ if(S.p==='ecrit'&&e.t[moi]===undefined&&!e.trouve[moi]) return t>(c.e??=6000+hasard(8000))?{x:auPif(R_DEF)}:undefined;
  if(S.p==='vote'&&e.r[moi]===undefined&&!e.trouve[moi]&&t>(c.v??=4000+hasard(5000))){ const l=e.l.map((k,i)=>[k,i]).filter(([k])=>k!==moi); if(!l.length) return; const v=l.find(([k])=>k==='*'); return {c:v&&chance(.45)?v[1]:auPif(l)[1]}; } },
 b0cadavre(e,c,t){ if(S.p==='ecrit'&&e.t[moi]===undefined&&e.o.includes(moi)&&t>(c.e??=5000+hasard(8000))) return {x:auPif(R_LIGNE)}; if(S.p==='vote'&&e.r[moi]===undefined&&t>(c.v??=6000+hasard(6000))){ const l=e.f.flatMap((f,k)=>f.l.map((x,j)=>[x[0],k*100+j])).filter(x=>x[0]!==moi); return l.length?{c:auPif(l)[1]}:undefined; } },
 b0quatre:evR(e=>{ const w=e.w.map(k=>QUATRE[k]); return auPif([`Liste de courses du robot : ${w[0]}, ${w[1]}, ${w[2]} et un peu de ${w[3]}.`,`Hier j’ai rêvé de ${w[0]}, puis de ${w[1]}, ensuite de ${w[2]} et enfin de ${w[3]}. Bip.`,`Mon programme du jour : ${w[0]} le matin, ${w[1]} à midi, ${w[2]} le soir, ${w[3]} la nuit.`]); }),
 b0rimes(e,c,t){ if(S.p==='ecrit'){ const l=e.m[moi]||[]; c.k??=3+hasard(4); if(l.length>=c.k||t<(c.e??=4000)) return; c.e=t+3500+hasard(3000); const w=RIMES[e.q[e.i]][1].split(' ').filter(x=>!l.some(y=>y[0]===base(x))); return w.length?{x:auPif(w)}:undefined; }
  if(S.p==='veto'&&!e.ok[moi]&&t>(c.v??=5000+hasard(6000))) return {ok:1}; },
 b0titre:evR(()=>auPif(R_TITRE)),
 b0emoconte:(e,c,t)=>{ if(S.p==='ecrit'&&e.s[moi]!==undefined&&e.t[moi]===undefined) return t>(c.e??=6000+hasard(8000))?{x:TCONTE[e.s[moi]][1]}:undefined; return devR((e,q)=>({c:chance(.55)?e.s[q]:auPif(e.ch)}))(e,c,t); },
 b0critique:(e,c,t)=>{ if(S.p==='ecrit'&&e.s[moi]!==undefined&&e.t[moi]===undefined) return t>(c.e??=7000+hasard(8000))?{x:auPif(AVIS[e.no[moi]-1])}:undefined; return devR((e,q)=>({c:chance(.45)?e.no[q]:Math.max(1,Math.min(5,e.no[q]+auPif([-1,1,-2,2])))}))(e,c,t); },
 b0lipo(e,c,t){ if(S.p!=='ecrit'||e.t[moi]!==undefined||t<(c.e??=8000+hasard(12000))) return; const l=lipoR(e.let[e.i]); return l.length?{x:auPif(l)}:undefined; },
 b0enchere:(e,c,t)=>{ if(S.p==='ecrit'&&e.s[moi]!==undefined&&e.t[moi]===undefined){ const [,ind]=ENCH[e.s[moi]]; if(e.m[moi]===undefined) return t>2500?{m:Math.min(8,nbMots(ind))}:undefined; return t>(c.e??=6000+hasard(6000))?{x:ind}:undefined; }
  if(S.p==='devine'&&e.l[e.j]!==moi&&!e.ok[moi]){ c.a??=chance(.55)?5000+hasard(10000):1e9; if(t>c.a) return {x:ENCH[e.s[e.l[e.j]]][0]}; if(t>(c.f??=4000+hasard(4000))){ c.f=t+5000+hasard(5000); return {x:auPif(ENCH)[0]}; } } },
 b0futur(e,c,t){ if(S.p==='ecrit'&&e.c!==moi&&e.t[moi]===undefined&&t>(c.e??=6000+hasard(9000))) return {x:'…'+auPif(R_FUTUR)+' !'};
  if(S.p==='choix'&&t>(c.v??=4000+hasard(6000))){ if(e.c===moi) return e.ch===null?{v:auPif(e.l)}:undefined; const l=e.l.filter(i=>i!==moi); if(e.r[moi]===undefined&&l.length) return {v:auPif(l)}; } },
 b0auteur:(e,c,t)=>{ if(S.p==='ecrit'&&e.o.includes(moi)&&e.t[moi]===undefined) return t>(c.e??=5000+hasard(8000))?{x:auPif(R_AUT)}:undefined; return devR(e=>({v:auPif(e.o.filter(i=>i!==moi))}))(e,c,t); },
 b0motamot(e,c,t){ if(S.p==='mot'&&JEUX.b0motamot.cur(e)===moi&&t>(c.e??=2500+hasard(3000))){ c.e=undefined; if(e.w.length>=8&&chance(.3)) return {f:1}; return {x:auPif(R_MOTS)}; } if(S.p==='vote'&&libreR(e)&&t>2500) return {c:chance(.7)?1:0}; },
 b0ring(e,c,t){ if(S.p==='ecrit'&&e.t[moi]===undefined&&t>(c.e??=5000+hasard(8000))) return {x:auPif(R_FIN)};
  if(S.p==='duel'&&e.r[moi]===undefined&&JEUX.b0ring.votants(e).includes(moi)&&t>(c.v??=3000+hasard(4000))){ const d=e.d[e.k]; const l=[0,1].filter(k=>d[k]!==moi); return l.length?{c:auPif(l)}:undefined; } },
 b0pancarte(e,c,t){ if(S.p==='ecrit'&&e.t[moi]===undefined&&t>(c.e??=5000+hasard(8000))) return {x:auPif(R_PANC)};
  if(S.p==='coeurs'&&!e.ok[moi]&&t>(c.v??=3000)){ c.v=t+900; const l=e.l.filter(i=>i!==moi); if(!l.length||JEUX.b0pancarte.donne(e,moi)>=5) return {ok:1}; return {d:auPif(l)}; } },
 b0bapteme(e,c,t){ if(S.p==='ecrit'&&e.v.includes(moi)&&e.t[moi]===undefined&&t>(c.e??=5000+hasard(8000))) return {x:nomRobot()};
  if(S.p==='vote'&&e.r[moi]===undefined&&t>(c.v??=3000+hasard(5000))){ const l=e.l.filter(i=>i!==moi); return l.length?{v:auPif(l)}:undefined; } },
 b0poeme(e,c,t){ if(S.p==='ecrit'&&e.t[moi]===undefined&&t>(c.e??=9000+hasard(12000))){ const [A,Bw]=POEMES[e.q[e.i]]; return {v:[auPif(['J’ai écrit sur mon bras le mot','Ce matin j’ai rêvé d’un drôle de','Mon cœur de robot bat pour un'])+' « '+A+' »',auPif(['Et mon chat a répondu :','Le grille-pain a murmuré :','Toute la ville a chanté :'])+' « '+Bw+' » !']}; }
  if(S.p==='note'&&e.l[e.j]!==moi&&libreR(e)&&t>(c.v??=3000+hasard(4000))) return {c:2+hasard(4)}; },
 b0surenchere(e,c,t){ if(S.p==='ecrit'&&e.v[e.k]===moi&&t>(c.e??=5000+hasard(7000))){ c.e=undefined; return {x:auPif(R_SUR)}; } if(S.p==='juge'&&libreR(e)&&JEUX.b0surenchere.juges(e).includes(moi)&&t>2500) return {c:chance(.7)?1:0}; },
 b0valise:(e,c,t)=>{ if(S.p==='ecrit'&&e.s[moi]!==undefined&&e.t[moi]===undefined&&t>(c.e??=5000+hasard(8000))){ const [a,b]=e.s[moi].map(k=>VALISE[k]); return {x:a.slice(0,Math.ceil(a.length/2))+b.slice(Math.floor(b.length/2))}; }
  if(S.p==='devine'&&e.l[e.j]!==moi&&!e.ok[moi]&&t>(c.d??=3000+hasard(4000))){ c.d=t+1200; const deja=e.r[moi]||[], bons=e.s[e.l[e.j]].filter(k=>!deja.includes(k)), autres=e.cand.filter(k=>!deja.includes(k)); return {c:chance(.5)&&bons.length?auPif(bons):auPif(autres)}; } },
 b0motcache:(e,c,t)=>{ if(S.p==='ecrit'&&e.s[moi]!==undefined&&e.t[moi]===undefined&&t>(c.e??=7000+hasard(9000))) return {x:auPif(CACHE_R).replace('${m}',CACHE_M[e.s[moi]])};
  return devR((e,q)=>{ const k=e.tk.findIndex(w=>contient(w,CACHE_M[e.s[q]])); return {c:k>=0&&chance(.35)?k:hasard(e.tk.length)}; })(e,c,t); },
 b0conf(e,c,t){ const st=e.s===moi;
  if(S.p==='questions'&&!st&&e.t[moi]===undefined&&t>(c.e??=5000+hasard(8000))) return {x:auPif(R_QUEST)};
  if(S.p==='choix'&&st&&t>(c.v??=3000+hasard(4000))) return {v:auPif(e.l)};
  if(S.p==='reponse'&&st&&!e.rep&&t>(c.r??=6000+hasard(6000))) return {x:auPif(R_REP)};
  if(S.p==='note'&&!st&&e.r[moi]===undefined&&t>(c.n??=2500+hasard(3000))) return {c:3+hasard(3)}; }
});
})();
