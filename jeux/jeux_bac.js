'use strict';
/* Petit bac. Les réponses restent chez l'hôte (hors de l'état S) jusqu'à la fin de la saisie : les autres ne voient que le nombre de cases remplies.
   Étapes : lettre → ecrit → stop (10 s) → ramasse (chacun envoie sa version finale) → vote → score. */
(()=>{
const LETTRES='ABCDEFGHIJLMNOPRSTV', MANCHES=3, MAX=24, PTS={u:12,d:6,m:6,v:0,l:0,r:0};
/* Une catégorie : émoji, nom, réponses connues du jeu (pour le robot, et incontestables à deux) */
const CATS=[
['👤','Prénom','Adam,Alice,Arthur,Amina,Bastien,Baptiste,Bilal,Brigitte,Camille,Chloé,Clément,Charlotte,David,Diane,Dylan,Emma,Enzo,Éléonore,Fatima,Florian,Fanny,Gabriel,Gaëlle,Guillaume,Hugo,Hélène,Hamza,Inès,Isabelle,Ibrahim,Jules,Jade,Julie,Louis,Léa,Lucas,Lina,Manon,Mathis,Mohamed,Marie,Nathan,Nina,Noémie,Océane,Olivier,Oscar,Paul,Pauline,Pierre,Raphaël,Romane,Rose,Sarah,Samuel,Sofia,Thomas,Théo,Tina,Victor,Valentine,Vincent'],
['🐾','Animal','Aigle,Abeille,Autruche,Baleine,Biche,Bison,Chat,Chien,Cheval,Crocodile,Dauphin,Dindon,Dromadaire,Éléphant,Escargot,Écureuil,Fourmi,Faucon,Flamant rose,Girafe,Grenouille,Gorille,Hamster,Hibou,Hérisson,Iguane,Ibis,Isard,Jaguar,Jument,Lion,Loup,Lapin,Mouton,Méduse,Marmotte,Narval,Naja,Ours,Otarie,Orque,Panda,Poule,Pingouin,Renard,Requin,Rat,Serpent,Singe,Souris,Tortue,Tigre,Taupe,Vache,Vautour,Vipère'],
['🌍','Pays ou ville','Allemagne,Algérie,Amsterdam,Belgique,Brésil,Bordeaux,Canada,Chine,Casablanca,Danemark,Dakar,Dijon,Espagne,Égypte,Écosse,France,Finlande,Florence,Grèce,Grenoble,Genève,Hongrie,Haïti,Helsinki,Italie,Islande,Inde,Japon,Jamaïque,Jordanie,Lyon,Lille,Londres,Maroc,Marseille,Mexique,Nantes,Nice,Norvège,Oslo,Orléans,Ottawa,Paris,Portugal,Pologne,Rome,Rennes,Russie,Suisse,Sénégal,Strasbourg,Tunisie,Toulouse,Tokyo,Turquie,Venise,Vietnam,Varsovie,Le Havre,Le Mans,La Rochelle'],
['🥕','Fruit ou légume','Ananas,Abricot,Artichaut,Aubergine,Avocat,Banane,Betterave,Brocoli,Carotte,Cerise,Citron,Courgette,Datte,Endive,Épinard,Échalote,Fraise,Framboise,Figue,Fenouil,Groseille,Grenade,Goyave,Haricot,Haricot vert,Igname,Jujube,Laitue,Litchi,Lentille,Mangue,Melon,Mandarine,Navet,Nectarine,Noix,Orange,Oignon,Olive,Pomme,Poire,Pastèque,Poireau,Radis,Raisin,Rhubarbe,Salade,Salsifis,Tomate,Topinambour'],
['👩‍🚒','Métier','Acteur,Architecte,Avocat,Boulanger,Boucher,Bijoutier,Coiffeur,Cuisinier,Chanteur,Dentiste,Danseur,Douanier,Électricien,Écrivain,Éboueur,Facteur,Fleuriste,Fermier,Garagiste,Gendarme,Guide,Horloger,Hôtesse,Humoriste,Infirmier,Informaticien,Ingénieur,Jardinier,Journaliste,Juge,Libraire,Livreur,Menuisier,Maçon,Médecin,Notaire,Nourrice,Opticien,Ouvrier,Ostéopathe,Pompier,Policier,Plombier,Professeur,Réalisateur,Restaurateur,Secrétaire,Serveur,Styliste,Tailleur,Traducteur,Vétérinaire,Vendeur,Vigile'],
['🔧','Objet','Assiette,Agrafeuse,Aiguille,Ballon,Bouteille,Bougie,Ciseaux,Clé,Cahier,Casque,Dé,Drapeau,Disque,Échelle,Éponge,Écran,Fourchette,Ficelle,Fauteuil,Gomme,Guitare,Gourde,Horloge,Hache,Haltère,Interrupteur,Imprimante,Jumelles,Jouet,Jeton,Lampe,Livre,Lunettes,Marteau,Miroir,Montre,Nappe,Napperon,Ordinateur,Ouvre-boîte,Oreiller,Parapluie,Pinceau,Perceuse,Règle,Réveil,Rideau,Stylo,Sac,Savon,Téléphone,Table,Tournevis,Vase,Valise,Vélo'],
['🏷️','Marque','Adidas,Apple,Audi,Asus,Burger King,BMW,Bic,Coca-Cola,Citroën,Carrefour,Danone,Dior,Decathlon,Dacia,Evian,Eastpak,Électrolux,Ferrari,Fanta,Ford,Google,Gucci,Garnier,Haribo,H&M,Honda,Huawei,Ikea,Instagram,Intel,Jeep,Jennyfer,Lego,Lidl,Lacoste,L’Oréal,McDonald’s,Microsoft,Mercedes,Nike,Nintendo,Nutella,Netflix,Orangina,Oreo,Orange,Peugeot,Playmobil,Puma,Pepsi,Renault,Ray-Ban,Samsung,Sony,Sephora,Spotify,Tesla,Toyota,TikTok,Volvic,Volkswagen,Vans'],
['🦸','Personnage de film ou de jeu','Astérix,Aladdin,Ariel,Batman,Bowser,Buzz l’Éclair,Blanche-Neige,Cendrillon,Chewbacca,Captain America,Dark Vador,Donkey Kong,Dumbo,Dora,Elsa,E.T.,Ezio,Flash,Frodon,Fiona,Gandalf,Groot,Goku,Garfield,Harry Potter,Hulk,Hermione,Iron Man,Indiana Jones,Idéfix,Jack Sparrow,James Bond,Joker,Jasmine,Luigi,Lara Croft,Luke Skywalker,Link,Mario,Mickey,Mulan,Minion,Nemo,Naruto,Neo,Obélix,Olaf,Obi-Wan Kenobi,Pikachu,Peach,Pac-Man,Picsou,Rapunzel,Rayman,Robin,Ratatouille,Shrek,Sonic,Spider-Man,Simba,Thor,Tintin,Toad,Tarzan,Vaiana,Voldemort,Venom'],
['🛏️','Truc dans une chambre','Armoire,Affiche,Ampoule,Bureau,Bibliothèque,Bazar,Couette,Coussin,Chaise,Commode,Drap,Doudou,Déodorant,Étagère,Enceinte,Écran,Fenêtre,Fauteuil,Figurine,Guirlande,Guitare,Glace,Habit,Horloge,Housse,Interrupteur,Imprimante,Jouet,Jean,Jeu,Lit,Lampe,Livre,Matelas,Miroir,Manette,Moquette,Nounours,Ordinateur,Oreiller,Ourson,Peluche,Poster,Placard,Porte,Réveil,Rideau,Radio,Sommier,Sac,Stylo,Tapis,Table de nuit,Tiroir,Trousse,Veilleuse,Vêtement,Volet'],
['🍕','Truc qui se mange','Andouillette,Ananas,Amande,Aligot,Burger,Brioche,Biscuit,Beurre,Crêpe,Croissant,Couscous,Chocolat,Dinde,Donut,Datte,Éclair,Escalope,Endive,Frites,Fromage,Fondue,Flan,Gâteau,Gaufre,Gratin,Glace,Hamburger,Hot-dog,Hachis parmentier,Houmous,Île flottante,Igname,Jambon,Lasagnes,Lardon,Lentille,Madeleine,Miel,Macaron,Merguez,Nouilles,Nougat,Nems,Omelette,Œuf,Olive,Oignon,Pizza,Pâtes,Pain,Poulet,Raclette,Riz,Raviolis,Ratatouille,Sushi,Saucisson,Soupe,Sandwich,Tacos,Tarte,Tartiflette,Tiramisu,Viande,Velouté,Vol-au-vent'],
['🎒','Truc à l’école','Ardoise,Agenda,Affiche,Bureau,Bulletin,Bibliothèque,Cartable,Cahier,Craie,Cantine,Cour,Devoir,Directeur,Dictionnaire,Dictée,Élève,Équerre,Examen,Feutre,Feuille,Fenêtre,Gomme,Gymnase,Géographie,Histoire,Horloge,Heure de colle,Infirmerie,Interrogation,Imprimante,Journal,Livre,Leçon,Lycéen,Maths,Maîtresse,Manuel,Musique,Note,Ordinateur,Orthographe,Professeur,Préau,Punition,Règle,Récréation,Rapporteur,Stylo,Surveillant,Sonnerie,Sac,Tableau,Trousse,Table,Télécommande,Vacances,Vestiaire,Vidéoprojecteur'],
['⚽','Sport ou loisir','Athlétisme,Aviron,Alpinisme,Badminton,Basket,Boxe,Bowling,Cyclisme,Course,Couture,Cinéma,Danse,Dessin,Dames,Escalade,Équitation,Échecs,Escrime,Football,Fléchettes,Footing,Golf,Gymnastique,Guitare,Handball,Hockey,Haltérophilie,Hip-hop,Judo,Jogging,Jardinage,Jonglage,Lecture,Lutte,Luge,Lancer du poids,Marche,Musculation,Musique,Natation,Origami,Orientation,Pétanque,Pêche,Patinage,Peinture,Ping-pong,Rugby,Randonnée,Roller,Ski,Surf,Skateboard,Squash,Tennis,Tir à l’arc,Théâtre,Taekwondo,Volley,Voile,Vélo'],
['👕','Vêtement ou accessoire','Anorak,Anneau,Alliance,Bonnet,Botte,Blouson,Bracelet,Chaussette,Chemise,Casquette,Ceinture,Doudoune,Débardeur,Déguisement,Écharpe,Espadrille,Éventail,Foulard,Fuseau,Gant,Gilet,Gourmette,Habit,Haut-de-forme,Imperméable,Jean,Jupe,Jogging,Legging,Lunettes,Lacet,Manteau,Maillot,Montre,Moufle,Nœud papillon,Pantalon,Pull,Pyjama,Polo,Robe,Ruban,Sandale,Short,Survêtement,Sac,T-shirt,Tongs,Tablier,Talons,Veste,Voile,Visière'],
['🎬','Film, série ou dessin animé','Avatar,Aladdin,Astérix,Alien,Batman,Bambi,Blanche-Neige,Barbie,Cars,Cendrillon,Coco,Camping,Dumbo,Dragons,Dune,Dragon Ball,E.T.,Encanto,Friends,Frozen,Fantômas,Gladiator,Godzilla,Garfield,Harry Potter,Hercule,Hunger Games,Intouchables,Indiana Jones,Inception,Iron Man,Jurassic Park,Jumanji,Joker,La La Land,Les Choristes,Lilo et Stitch,Lucy,Matrix,Mulan,Madagascar,Miraculous,Moi moche et méchant,Naruto,Narnia,Ninjago,One Piece,Oggy et les Cafards,OSS 117,Pinocchio,Pokémon,Peter Pan,Paddington,Ratatouille,Raiponce,Rocky,Rio,Shrek,Star Wars,Spider-Man,Stranger Things,Scooby-Doo,Titanic,Toy Story,Taxi,Tarzan,Tintin,Vaiana,Vice-versa,Venom'],
['🎮','Jeu vidéo ou de société','Among Us,Animal Crossing,Assassin’s Creed,Azul,Brawl Stars,Bataille navale,Belote,Clash Royale,Cluedo,Call of Duty,Candy Crush,Catan,Dames,Dominos,Dixit,Dobble,Échecs,Elden Ring,Fortnite,FIFA,Fall Guys,Final Fantasy,GTA,Gran Turismo,God of War,Geometry Dash,Hollow Knight,Hearthstone,Half-Life,Hotel,Inside,It Takes Two,Jungle Speed,Just Dance,Jenga,League of Legends,Loup-garou,Luigi’s Mansion,Lego Star Wars,Minecraft,Mario Kart,Monopoly,Mille bornes,Mikado,Nintendogs,Need for Speed,Overwatch,Othello,Overcooked,Pac-Man,Pokémon,Pong,Pictionary,Portal,Roblox,Rocket League,Rayman,Risk,Scrabble,Splatoon,Subway Surfers,Sonic,Skyrim,Tetris,Trivial Pursuit,Time’s Up,The Last of Us,Tarot,Valorant,Virtua Tennis'],
['🎤','Chanteur, chanteuse ou groupe','Adele,Angèle,Aya Nakamura,Ariana Grande,Beyoncé,Bigflo et Oli,Booba,Billie Eilish,Bruno Mars,Coldplay,Céline Dion,Clara Luciani,Daft Punk,Drake,Dua Lipa,Dadju,David Guetta,Eminem,Ed Sheeran,Édith Piaf,Francis Cabrel,Florent Pagny,Gims,Gorillaz,Grand Corps Malade,Hoshi,Harry Styles,Indochine,Imagine Dragons,Imen Es,Jul,Johnny Hallyday,Justin Bieber,Jean-Jacques Goldman,Lady Gaga,Louane,Lomepal,Linkin Park,Michael Jackson,Madonna,Mylène Farmer,Muse,Ninho,Nekfeu,Nirvana,Niska,Orelsan,Oasis,One Direction,PNL,Pharrell Williams,Pink Floyd,Rihanna,Renaud,Rosalía,Radiohead,Soprano,Stromae,Shakira,SCH,Sia,Taylor Swift,Tayc,Téléphone,The Weeknd,Vianney,Vitaa,Vanessa Paradis'],
['🏖️','Truc à la plage','Algue,Ancre,Anémone,Ballon,Bouée,Bateau,Baigneur,Coquillage,Crabe,Crème solaire,Chapeau,Château de sable,Dune,Dauphin,Digue,Eau,Étoile de mer,Écume,Épuisette,Filet,Frisbee,Falaise,Glace,Glacière,Galet,Goéland,Huître,Hamac,Île,Jet-ski,Jouet,Jumelles,Lunettes,Lunettes de soleil,Maillot de bain,Mer,Méduse,Mouette,Moule,Nageur,Nuage,Oiseau,Oursin,Océan,Parasol,Pelle,Palmier,Poisson,Phare,Râteau,Rocher,Requin,Raquette,Sable,Seau,Serviette,Soleil,Surf,Tongs,Transat,Tuba,Vague,Vent,Volley,Voilier'],
['🍳','Truc dans une cuisine','Assiette,Allumette,Aimant,Bol,Bouilloire,Balance,Bouteille,Couteau,Cuillère,Casserole,Cafetière,Congélateur,Dessous-de-plat,Dénoyauteur,Évier,Éponge,Entonnoir,Économe,Four,Fourchette,Frigo,Fouet,Grille-pain,Gant,Gobelet,Hotte,Huile,Horloge,Jatte,Jus,Louche,Lave-vaisselle,Lait,Micro-ondes,Moule,Mixeur,Marmite,Nappe,Napperon,Ouvre-boîte,Oignon,Poêle,Placard,Passoire,Plat,Poubelle,Robinet,Râpe,Réfrigérateur,Rouleau à pâtisserie,Saladier,Sel,Spatule,Sucre,Tasse,Table,Tablier,Torchon,Tire-bouchon,Verre,Vaisselle,Vinaigre'],
['👻','Truc qui fait peur','Araignée,Avion,Abîme,Alligator,Bruit,Bagarre,Bombe,Cauchemar,Clown,Crocodile,Cimetière,Dentiste,Diable,Démon,Dragon,Examen,Éclair,Extraterrestre,Explosion,Fantôme,Feu,Falaise,Foudre,Grotte,Guêpe,Guerre,Hauteur,Hôpital,Hurlement,Inconnu,Incendie,Insecte,Inondation,Jugement,Loup,Loup-garou,Labyrinthe,Monstre,Momie,Mygale,Mort,Noir,Nuit,Noyade,Ogre,Orage,Obscurité,Ombre,Ouragan,Piqûre,Prison,Pieuvre,Requin,Rat,Ravin,Robot,Serpent,Sorcière,Squelette,Souris,Scorpion,Tonnerre,Tempête,Tornade,Tsunami,Tombe,Vampire,Vide,Volcan,Vipère,Voleur'],
['🏃','Verbe','Aimer,Aller,Acheter,Apprendre,Boire,Bouger,Bâiller,Bricoler,Courir,Chanter,Crier,Cuisiner,Dormir,Danser,Dessiner,Donner,Écrire,Écouter,Éternuer,Entrer,Faire,Finir,Fermer,Fuir,Gagner,Grandir,Grimper,Glisser,Habiter,Hurler,Hésiter,Imaginer,Imiter,Inviter,Inventer,Jouer,Jeter,Jongler,Jardiner,Lire,Laver,Lancer,Lever,Manger,Marcher,Mentir,Monter,Nager,Nettoyer,Naître,Nourrir,Ouvrir,Oublier,Offrir,Oser,Parler,Partir,Pleurer,Prendre,Rire,Ronfler,Rêver,Rouler,Sauter,Sourire,Savoir,Sortir,Tomber,Travailler,Tricher,Tousser,Voler,Venir,Voir,Vendre'],
['🦶','Partie du corps','Abdomen,Aisselle,Articulation,Avant-bras,Artère,Bras,Bouche,Barbe,Bassin,Cou,Cheville,Coude,Cerveau,Cheveux,Cuisse,Dent,Doigt,Dos,Épaule,Estomac,Front,Foie,Fémur,Genou,Gorge,Gencive,Hanche,Humérus,Intestin,Iris,Index,Jambe,Joue,Langue,Lèvre,Larynx,Main,Mollet,Menton,Moustache,Muscle,Mâchoire,Nez,Nuque,Nombril,Narine,Nerf,Œil,Oreille,Orteil,Ongle,Os,Pied,Pouce,Poignet,Peau,Paupière,Poumon,Rein,Rotule,Rate,Sourcil,Squelette,Sang,Tête,Talon,Tibia,Torse,Thorax,Ventre,Veine,Vertèbre,Visage'],
['😎','Trait de caractère','Aimable,Agréable,Ambitieux,Autoritaire,Bavard,Brave,Bruyant,Boudeur,Bizarre,Courageux,Calme,Curieux,Capricieux,Créatif,Drôle,Doux,Distrait,Dynamique,Dormeur,Égoïste,Énervé,Enthousiaste,Effronté,Fier,Fidèle,Farceur,Fou,Franc,Gentil,Généreux,Gourmand,Grincheux,Honnête,Heureux,Hypocrite,Hésitant,Impatient,Intelligent,Impulsif,Inventif,Jaloux,Joyeux,Juste,Jovial,Loyal,Lent,Lunatique,Malin,Méchant,Maladroit,Menteur,Modeste,Moqueur,Naïf,Nerveux,Négligent,Nostalgique,Optimiste,Organisé,Orgueilleux,Original,Obéissant,Patient,Paresseux,Peureux,Poli,Prudent,Râleur,Rêveur,Rigolo,Rusé,Radin,Romantique,Serviable,Sincère,Sympa,Sensible,Susceptible,Têtu,Timide,Tranquille,Tolérant,Travailleur,Vantard,Vif,Vaniteux,Volontaire']
].map(([ico,nom,l])=>({ico,nom,l:l.split(',')}));

/* ---------- Comparer les réponses : sans accents, ni article de tête, ni pluriel ---------- */
const brut=t=>String(t).toLowerCase().replace(/œ/g,'oe').replace(/æ/g,'ae').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^a-z0-9]+/g,' ').trim();
const cle=t=>brut(t).replace(/^((de )?(la|l)|le|les|un|une|des|du|mon|ma|mes) (?=.)/,'');
const sing=t=>cle(t).replace(/(?<=..)[sx]$/,'');
const EXC=['le havre','le mans','la rochelle','l oreal','la la land','le caire','le creusot','la reunion','la baule','la poste','la redoute']; // l'article fait partie du nom
const connus=CATS.map(c=>new Set(c.l.map(sing)));
const parLettre=(c,l)=>CATS[c].l.filter(m=>cle(m)[0]===l.toLowerCase());
const connu=(c,x)=>connus[c].has(sing(x));
const commence=(x,l)=>{ l=l.toLowerCase(); const k=cle(x); return k.replace(/ /g,'').length>1&&k[0]===l||EXC.includes(brut(x))&&brut(x)[0]===l; };
const propre=v=>Array.isArray(v)?v.slice(0,6).map(x=>typeof x==='string'?x.replace(/\s+/g,' ').trim().slice(0,MAX):''):[];

/* ---------- Côté hôte ---------- */
let depot={cle:'',r:{}}; // réponses reçues, jamais mises dans S avant la fin
const cleDe=e=>e.id+':'+e.i, depotDe=e=>{ if(depot.cle!==cleDe(e)) depot={cle:cleDe(e),r:{}}; return depot.r; };
const joue=(e,p)=>Object.hasOwn(e.a||{},p), complet=(e,v)=>e.c.every((_,i)=>commence(v[i]||'',e.l));
const juges=(e,p)=>Object.keys(e.a).filter(q=>q!==p&&S.j[q]&&!S.j[q].abs);
/* v vide, l mauvaise lettre, r refusée, m contestée à deux (moitié), d identique à un autre, u unique */
function verdict(e,c,p){
  const x=e.a[p][c]; if(!x) return 'v'; if(!commence(x,e.l)) return 'l'; const k=sing(x), j=juges(e,p), n=votes(e,c,p);
  if(j.length===1){ if(n&&!connu(e.c[c],x)) return 'm'; } else if(n*2>j.length) return 'r';
  return Object.keys(e.a).some(q=>q!==p&&commence(e.a[q][c]||'',e.l)&&sing(e.a[q][c])===k)?'d':'u'; }
/* Deux réponses identiques sont jugées ensemble */
function votes(e,c,p){ const k=sing(e.a[p][c]||''), v=new Set(); for(const q in e.a) if(e.a[q][c]&&sing(e.a[q][c])===k) for(const z of e.x[c+'|'+q]||[]) v.add(z); return juges(e,p).filter(q=>v.has(q)).length; }
function contestable(e,c,p,q){ if(p===q||!joue(e,p)||!joue(e,q)) return false; const x=e.a[p][c]; if(!x||!commence(x,e.l)||e.a[q][c]&&sing(e.a[q][c])===sing(x)) return false; return juges(e,p).length>1||!connu(e.c[c],x); }

JEUX.bac={ico:'📝',nom:'Petit bac',txt:'Une lettre, un prénom, un animal… le plus vite possible',long:1,libre:true,
 init(e){ e.id=hasard(1e9); e.ls=tirer(LETTRES.length,MANCHES).map(i=>LETTRES[i]); e.i=0; e.vues=[]; this.tour(e); },
 tour(e){ e.l=e.ls[e.i]; const ok=melange(CATS.keys()).filter(c=>parLettre(c,e.l).length>1), n=5+hasard(2); e.c=[...ok.filter(c=>!e.vues.includes(c)),...ok.filter(c=>e.vues.includes(c))].slice(0,n); e.vues.push(...e.c);
  e.n={}; e.ok={}; e.re={}; e.a={}; e.x={}; e.k={}; e.qui=null; depotDe(e); phase('lettre',3400); },
 action(e,p,a){ if(a.g!==e.id||a.m!==e.i||!S.j[p]) return; const d=depotDe(e);
  if(Array.isArray(a.v)&&/^(ecrit|stop|ramasse)$/.test(S.p)){ if(!(e.ok[p]&&d[p])){ d[p]=e.c.map((_,i)=>propre(a.v)[i]||''); e.n[p]=d[p].filter(Boolean).length; }
   if(a.fini===1&&S.p!=='ramasse'&&!e.ok[p]&&complet(e,d[p])){ e.ok[p]=1; if(tous(e.ok)) this.ramasser(e); else if(S.p==='ecrit'){ e.qui=p; phase('stop',Math.max(1000,Math.min(10000,S.fin-Date.now()))); } }
   else if(a.der===1&&S.p==='ramasse'){ if(e.h!==moi) this.ramasser(e); else { e.re[p]=1; if(tous(e.re)) this.reveler(e); } } }
  else if(S.p==='vote'&&Array.isArray(a.x)){ const [c,q,oui]=a.x; if(!Number.isInteger(c)||!(c>=0&&c<e.c.length)||typeof q!=='string'||!contestable(e,c,q,p)) return; const k=c+'|'+q, l=(e.x[k]||[]).filter(z=>z!==p); if(oui) l.push(p); if(l.length) e.x[k]=l; else delete e.x[k]; }
  else if(a.ok===S.p&&(S.p==='vote'||S.p==='score')&&!e.ok[p]){ e.ok[p]=1; if(tous(e.ok)) this.fin(e); } },
 ramasser(e){ e.h=moi; e.re={}; phase('ramasse',2500); },
 reveler(e){ const d=depotDe(e); e.a={}; e.ok={}; e.x={}; for(const p of S.ordre) if(d[p]||!S.j[p].abs) e.a[p]=d[p]||e.c.map(()=>''); phase('vote',Math.min(60000,30000+5000*Object.keys(e.a).length)); },
 noter(e){ e.k={}; e.ok={}; for(const p in e.a){ e.k[p]=e.c.map((_,c)=>verdict(e,c,p)).join(''); gagner(p,total(e,p)); } phase('score',14000); },
 fin(e){ if(S.p==='lettre') phase('ecrit',90000); else if(S.p==='ecrit'||S.p==='stop') this.ramasser(e); else if(S.p==='ramasse'){ if(e.h!==moi) this.ramasser(e); else this.reveler(e); }
  else if(S.p==='vote') this.noter(e); else if(++e.i<MANCHES) this.tour(e); else terminer(); },
 vue(e){ return vue(e); }};
const total=(e,p)=>[...(e.k[p]||'')].reduce((s,k)=>s+(PTS[k]||0),0);

/* ---------- Côté joueur : ce que je tape est gardé ici, envoyé tout seul, et retrouvé après un rechargement ---------- */
let mes={cle:''}, champs={cle:'',html:''}, avis={}, dernier=null;
function miens(){ const e=S.e, k=cleDe(e); if(mes.cle!==k){ let v; try{ const g=JSON.parse(mem.g('nbBac')); if(g?.cle===k) v=propre(g.v); }catch{} mes={cle:k,v:e.c.map((_,i)=>v?.[i]||''),env:'',t:0,hote:S.hote,der:-1,fini:0}; avis={}; if(!mes.v.some(Boolean)) mes.env=JSON.stringify(mes.v); } return mes; }
const colis=(e,o)=>agir({g:e.id,m:e.i,...o});
const saisit=()=>S?.jeu==='bac'&&(S.p==='ecrit'||S.p==='stop')&&!S.e.ok[moi]&&!miens().fini;
function garde(){ mem.s('nbBac',JSON.stringify({cle:mes.cle,v:mes.v})); }
function marquer(){ const e=S.e; mes.v.forEach((x,i)=>{ const d=$('bac-l'+i); if(!d) return; const k=x.trim()?commence(x,e.l)?'ok':'non':''; if(d.dataset.etat!==k){ d.dataset.etat=k; d.querySelector('em').textContent=k==='ok'?'✓':k?'pas '+e.l:''; } }); }
function stopper(){ if(!saisit()||!complet(S.e,mes.v)) return; mes.fini=1; mes.env=JSON.stringify(mes.v); colis(S.e,{v:mes.v,fini:1}); rendre(); }
setInterval(()=>{ if(S?.jeu!=='bac'||!S.e?.c||!S.j[moi]) return; const e=S.e;
  if(S.p==='ecrit'||S.p==='stop'){ const m=miens(), j=JSON.stringify(m.v), t=Date.now(); marquer(); if((j!==m.env||S.hote!==m.hote)&&t-m.t>900){ m.env=j; m.t=t; m.hote=S.hote; colis(e,{v:m.v,...(m.fini?{fini:1}:{})}); } }
  else if(S.p==='ramasse'){ const m=miens(); if(m.der!==S.pas){ m.der=S.pas; colis(e,{v:m.v,der:1}); } }
  if(dernier&&document.activeElement===document.body){ const b=[...document.querySelectorAll('[data-bac]')].find(b=>b.dataset.bac===dernier); if(b&&!b.disabled) b.focus(); } },150);
$('scene').addEventListener('input',ev=>{ const i=ev.target.dataset.bacchamp; if(i===undefined||!saisit()) return; mes.v[+i]=ev.target.value.slice(0,MAX); garde(); marquer(); rendre(); });
$('scene').addEventListener('keydown',ev=>{ const i=ev.target.dataset?.bacchamp; if(i===undefined||ev.key!=='Enter'||ev.isComposing) return; ev.preventDefault();
  const n=mes.v.length; for(let k=1;k<n;k++){ const j=(+i+k)%n; if(!commence(mes.v[j],S.e.l)) return $('bac-c'+j)?.focus(); } if(complet(S.e,mes.v)) document.querySelector('[data-bac=stop]')?.focus(); });
$('scene').addEventListener('click',ev=>{ const b=ev.target.closest('[data-bac]'); if(!b||b.disabled||S?.jeu!=='bac') return; const e=S.e, q=b.dataset.bac; dernier=ev.detail===0?q:null;
  if(q==='stop') return stopper();
  if(q==='ok'){ if(!e.ok[moi]){ avis.ok=S.pas; colis(e,{ok:S.p}); } return rendre(); }
  const [c,...r]=q.split('|'), p=r.join('|'), oui=!conteste(e,+c,p); avis[q]=[S.pas,oui]; colis(e,{x:[+c,p,oui?1:0]}); rendre(); });
document.addEventListener('pointerdown',()=>dernier=null);

/* ---------- Affichage ---------- */
const chezHote=(e,c,p)=>!!e.x[c+'|'+p]?.includes(moi);
function conteste(e,c,p){ const k=c+'|'+p, a=avis[k], h=chezHote(e,c,p); if(a?.[0]===S.pas&&a[1]!==h&&!estHote()) return a[1]; return h; }
const titre=(e,c)=>CATS[c]?CATS[c].ico+' '+CATS[c].nom:'?', pts=n=>n+' pt'+(n>1?'s':'');
function vue(e){ const manche=`Manche ${+e.i+1} sur ${MANCHES}`, L=esc(e.l);
  if(S.p==='lettre') return {bact:`<div class="centre"><p>${manche}</p><div class="bac-lettre" aria-label="Lettre ${L}">${L}</div><h2>Prépare-toi !</h2></div>`,baci:`<div class="bac-puces">${e.c.map(c=>`<span>${titre(e,c)}</span>`).join('')}</div>`};
  if(S.p==='ecrit'||S.p==='stop'){ const m=miens(), fige=!!(e.ok[moi]||m.fini), s=Math.max(0,Math.ceil((fin-Date.now())/1000)), stop=S.p==='stop';
   const k=m.cle+(fige?'f':''); if(champs.cle!==k||!$('z-bacg')) champs={cle:k,html:fige?`<div class="carte">${e.c.map((c,i)=>rang(titre(e,c),esc(m.v[i]))).join('')}</div>`:e.c.map((c,i)=>`<div class="bac-ligne" id="bac-l${i}"><label for="bac-c${i}">${titre(e,c)}</label><input id="bac-c${i}" data-bacchamp="${i}" maxlength="${MAX}" value="${esc(m.v[i])}" autocomplete="off" autocorrect="off" spellcheck="false" enterkeyhint="next" placeholder="${L}…"><em></em></div>`).join('')};
   const pret=!fige&&complet(e,m.v);
   return {bact:`<div class="bac-tete${stop?' bac-vite':''}"><b class="bac-petite" aria-label="Lettre ${L}">${L}</b><span>${stop?(e.qui===moi?'Tu as dit stop !':nom(e.qui)+' a dit stop !'):manche}</span><b class="bac-temps" role="timer">${s} s</b></div>`,z:'',bacg:champs.html,
    bacs:fige?'<h2 class="centre">✅ C’est envoyé ! On attend les autres.</h2>':`<button class="pri large" data-bac="stop" ${pret?'':'disabled'}>${stop?'✅ J’ai fini':'✋ Stop !'}</button><p class="centre bac-note">${pret?'Tout est rempli, vas-y !':'Remplis toutes les cases avec un mot en '+L+(stop?'. Ce que tu as écrit compte même si tu n’as pas fini.':' pour dire stop.')}</p>`,
    baci:`<div class="bac-puces">${S.ordre.filter(p=>p!==moi).map(p=>`<span>${nom(p)} ${e.ok[p]?'✅':(+e.n[p]||0)+'/'+e.c.length}</span>`).join('')}</div>`}; }
  if(S.p==='ramasse') return {bact:'<div class="centre"><div class="gros">✋</div><h2>Stop, on ramasse les copies !</h2></div>'};
  const vote=S.p==='vote', gens=S.ordre.filter(p=>joue(e,p)), duo=gens.filter(p=>!S.j[p].abs).length<3, v={};
  v.bact=vote?`<h2>On vérifie : lettre ${L}</h2><p class="bac-note">${duo?'À deux, une réponse contestée ne vaut plus que la moitié, et un mot connu du jeu (✓) ne se conteste pas.':'Une réponse est refusée si plus de la moitié des autres la contestent.'}</p>`
   :`<div class="carte"><h2>${manche}, lettre ${L}</h2>${[...gens].sort((a,b)=>total(e,b)-total(e,a)).map(p=>rang(nom(p),'+'+total(e,p))).join('')}</div>`;
  v.z='';
  e.c.forEach((cat,c)=>{ const rien=gens.filter(p=>!e.a[p][c]); v['bacv'+c]=`<div class="carte bac-cat"><h3>${titre(e,cat)}</h3>${gens.filter(p=>e.a[p][c]).map(p=>{ const x=e.a[p][c], k=vote?verdict(e,c,p):e.k[p]?.[c]||'v', moy=conteste(e,c,p), n=votes(e,c,p), peut=vote&&contestable(e,c,p,moi), j=juges(e,p).length;
    const note=k==='l'?'pas en '+L:vote?(n?j>1?`contestée par ${n} sur ${j}`:'contestée : moitié des points':j<2&&connu(cat,x)?'✓ connu du jeu':''):{r:'refusée',m:'contestée',d:'en double',u:'unique'}[k]||'';
    return `<div class="bac-rep"><div><small>${p===moi?'Toi':nom(p)}</small><span class="${k==='l'||k==='r'?'bac-barre':''}">${esc(x)}</span>${note?`<small>${note}</small>`:''}</div>${vote?peut?`<button data-bac="${esc(c+'|'+p)}" aria-pressed="${moy}" aria-label="Contester ${esc(x)}, réponse de ${nom(p)}" class="${moy?'faux':''}">${moy?'Contestée':'Contester'}</button>`:'':`<b>${pts(PTS[k]||0)}</b>`}</div>`; }).join('')}${rien.length?`<p class="bac-note">Rien : ${rien.map(p=>p===moi?'toi':nom(p)).join(', ')}</p>`:''}</div>`; });
  const fait=e.ok[moi]||avis.ok===S.pas; v.bacs=`<button class="pri large" data-bac="ok" ${fait?'disabled':''}>${fait?'On attend les autres…':vote?'👍 C’est vérifié':+e.i+1<MANCHES?'Manche suivante':'Voir le résultat'}</button>`;
  return v; }

const st=document.createElement('style'); st.textContent=`
#z-bact:has(.bac-tete){position:sticky;top:0;z-index:1;background:var(--f);padding:4px 0}
.bac-tete{display:flex;align-items:center;gap:12px;background:var(--c);border-radius:16px;padding:6px 14px 6px 6px}.bac-tete span{flex:1;min-width:0}.bac-petite{flex:none;width:46px;height:46px;display:grid;place-items:center;border-radius:12px;background:var(--j);color:#2b2100;font-size:1.8rem;line-height:1}.bac-temps{font-size:1.3rem;font-variant-numeric:tabular-nums;white-space:nowrap}.bac-vite{background:#7c2f45}
.bac-lettre{width:150px;height:150px;margin:14px auto;display:grid;place-items:center;border-radius:32px;background:var(--j);color:#2b2100;font-size:6.5rem;font-weight:800;line-height:1;animation:bac-tombe .5s ease-out}@keyframes bac-tombe{from{transform:rotate(-25deg) scale(.3);opacity:0}}
.bac-puces{display:flex;flex-wrap:wrap;gap:7px;justify-content:center}.bac-puces span{background:var(--c);border-radius:99px;padding:6px 13px;font-size:.93rem}
.bac-ligne{position:relative;display:grid;grid-template-columns:minmax(0,2fr) minmax(0,3fr);gap:10px;align-items:center;margin-bottom:8px}.bac-ligne label{font-size:.93rem;line-height:1.2;font-weight:600}.bac-ligne input{height:48px;padding:8px 62px 8px 12px}.bac-ligne em{position:absolute;right:12px;font-style:normal;font-size:.85rem;font-weight:700;pointer-events:none;color:var(--v)}.bac-ligne[data-etat=ok] input{border-color:var(--v)}.bac-ligne[data-etat=non] input{border-color:var(--r)}.bac-ligne[data-etat=non] em{color:var(--r)}
.bac-note{font-size:.88rem;margin-top:6px}.bac-cat{padding:12px 14px}.bac-cat h3{font-size:1.02rem;margin-bottom:4px}
.bac-rep{display:flex;align-items:center;justify-content:space-between;gap:10px;min-height:54px;padding:5px 0;border-top:1px solid var(--c2)}.bac-rep>div{min-width:0}.bac-rep small{display:block;color:var(--g);font-size:.8rem;line-height:1.25}.bac-rep span{font-weight:650}.bac-rep button{flex:none;min-height:44px;padding:8px 13px;font-size:.88rem}.bac-rep button.faux{background:#7c2f45}.bac-rep b{flex:none}.bac-barre{text-decoration:line-through;opacity:.65}
@media(prefers-reduced-motion:reduce){.bac-lettre{animation:none}}`; document.head.append(st);

/* ---------- Robot : une case toutes les 5 à 10 secondes, il en sèche une ou deux ; il ne conteste que le n'importe quoi ---------- */
const charabia=x=>{ const k=brut(x).replace(/ /g,''); return /(.)\1\1/.test(k)||!/[aeiouy]/.test(k)&&k.length>3||/[^aeiouy0-9]{6}/.test(k); };
CERVEAU.bac=(e,c,t)=>{
  if(S.p==='ecrit'||S.p==='stop'){ const m=miens(); if(e.ok[moi]||m.fini) return; m.plan??=(()=>{ let d=3000; const seche=hasard(e.c.length); return melange(e.c.keys()).map(i=>[i,d+=5000+hasard(6000),(i===seche&&chance(.85))||chance(.12)?'':auPif(parLettre(e.c[i],e.l))||'']); })();
   if(S.p==='ecrit') m.base=t; const T=S.p==='stop'?(m.base||0)+t:t; for(const [i,d,x] of m.plan) if(T>d&&x&&!m.v[i]) m.v[i]=x; // l'envoi se fait tout seul, comme pour un joueur
   if(complet(e,m.v)&&T>m.plan.at(-1)[1]+1500) stopper(); return; }
  if(e.ok[moi]) return;
  if(S.p==='vote'){ if(t<2500) return; for(const p in e.a) for(let i=0;i<e.c.length;i++) if(contestable(e,i,p,moi)&&charabia(e.a[p][i])&&!chezHote(e,i,p)) return {g:e.id,m:e.i,x:[i,p,1]}; if(t>5000) return {g:e.id,m:e.i,ok:'vote'}; }
  if(S.p==='score'&&t>3000) return {g:e.id,m:e.i,ok:'score'}; };
})();
