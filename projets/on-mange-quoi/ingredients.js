/* On mange quoi ce soir ? · dictionnaire des ingrédients et ustensiles
   Format ingrédient : id ; Nom ; Pluriel (vide = auto) ; emoji ; rayon ; drapeaux
   Drapeaux : b = basique, t = toujours dispo (eau), v = viande/poisson/gélatine (pas végé),
              a = produit animal (pas vegan), g = contient du gluten, e = se compte en entiers */
window.OMQ = window.OMQ || {};

OMQ.RAYONS = [
  ['legumes', 'Fruits & légumes', '🥕'],
  ['viande', 'Viandes & poissons', '🥩'],
  ['cremerie', 'Crèmerie & œufs', '🧀'],
  ['boulangerie', 'Pain & boulangerie', '🥖'],
  ['feculents', 'Pâtes, riz & féculents', '🍝'],
  ['epicerie', 'Épicerie & conserves', '🥫'],
  ['sucre', 'Pâtisserie & sucré', '🍫'],
  ['epices', 'Épices, herbes & condiments', '🧂'],
  ['surgeles', 'Surgelés', '🧊'],
  ['autre', 'Autres', '🛒']
];

OMQ.ING_TXT = `
oignon;Oignon;;🧅;legumes;
oignon-rouge;Oignon rouge;Oignons rouges;🧅;legumes;
echalote;Échalote;;🧅;legumes;
ail;Ail;Ail;🧄;legumes;
carotte;Carotte;;🥕;legumes;
pomme-de-terre;Pomme de terre;Pommes de terre;🥔;legumes;
patate-douce;Patate douce;Patates douces;🍠;legumes;
courgette;Courgette;;🥒;legumes;
aubergine;Aubergine;;🍆;legumes;
poivron;Poivron;;🫑;legumes;
tomate;Tomate;;🍅;legumes;
tomate-cerise;Tomate cerise;Tomates cerises;🍅;legumes;
concombre;Concombre;;🥒;legumes;
salade;Salade (laitue, batavia…);Salades;🥬;legumes;
roquette;Roquette;Roquette;🥬;legumes;
mache;Mâche;Mâche;🥬;legumes;
epinards;Épinards (frais ou surgelés);Épinards;🥬;legumes;
champignon;Champignon de Paris;Champignons de Paris;🍄;legumes;
poireau;Poireau;;🥬;legumes;
celeri;Branche de céleri;Branches de céleri;🥬;legumes;
brocoli;Brocoli;;🥦;legumes;
chou-fleur;Chou-fleur;Choux-fleurs;🥦;legumes;
chou;Chou blanc ou vert;Choux;🥬;legumes;
haricots-verts;Haricots verts;Haricots verts;🫛;legumes;
avocat;Avocat;;🥑;legumes;
citron;Citron;;🍋;legumes;
citron-vert;Citron vert;Citrons verts;🍋;legumes;
orange;Orange;;🍊;legumes;
pomme;Pomme;;🍎;legumes;
poire;Poire;;🍐;legumes;
banane;Banane;;🍌;legumes;
fraise;Fraise;;🍓;legumes;
framboise;Framboise;;🫐;legumes;
myrtille;Myrtille;;🫐;legumes;
peche;Pêche;;🍑;legumes;
abricot;Abricot;;🍑;legumes;
cerise;Cerise;;🍒;legumes;
ananas;Ananas;;🍍;legumes;
mangue;Mangue;;🥭;legumes;
kiwi;Kiwi;;🥝;legumes;
raisin;Raisin;Raisin;🍇;legumes;
melon;Melon;;🍈;legumes;
potiron;Potiron ou butternut;Potirons;🎃;legumes;
navet;Navet;;🥔;legumes;
radis;Radis;Radis;🌶️;legumes;
betterave;Betterave cuite;Betteraves cuites;🫐;legumes;
fenouil;Fenouil;;🥬;legumes;
endive;Endive;;🥬;legumes;
gingembre;Gingembre frais;Gingembre frais;🫚;legumes;
persil;Persil;Persil;🌿;legumes;
coriandre;Coriandre fraîche;Coriandre fraîche;🌿;legumes;
ciboulette;Ciboulette;Ciboulette;🌿;legumes;
basilic;Basilic frais;Basilic frais;🌿;legumes;
menthe;Menthe fraîche;Menthe fraîche;🌿;legumes;
aneth;Aneth;Aneth;🌿;legumes;
poulet-blanc;Blanc de poulet;Blancs de poulet;🍗;viande;ve
poulet-cuisse;Cuisse de poulet;Cuisses de poulet;🍗;viande;ve
poulet-entier;Poulet entier (fermier);Poulets entiers;🐔;viande;ve
boeuf-hache;Bœuf haché;Bœuf haché;🥩;viande;v
steak-hache;Steak haché;Steaks hachés;🍔;viande;ve
boeuf-mijoter;Bœuf à mijoter (paleron, macreuse);Bœuf à mijoter;🥩;viande;v
boeuf-rumsteck;Rumsteck (ou bavette);Rumsteck;🥩;viande;v
veau;Veau à blanquette (épaule, tendron);Veau;🥩;viande;v
agneau;Épaule d'agneau;Épaules d'agneau;🍖;viande;ve
porc-filet;Filet mignon de porc;Filets mignons de porc;🥩;viande;ve
porc-echine;Échine de porc (en morceaux);Échine de porc;🥩;viande;v
cote-porc;Côte de porc;Côtes de porc;🍖;viande;ve
saucisse;Saucisse de Toulouse;Saucisses de Toulouse;🌭;viande;ve
saucisse-knack;Saucisse de Strasbourg;Saucisses de Strasbourg;🌭;viande;ve
chair-saucisse;Chair à saucisse;Chair à saucisse;🥩;viande;v
lardons;Lardons;Lardons;🥓;viande;v
jambon;Jambon blanc;Jambon blanc;🍖;viande;v
jambon-cru;Jambon cru;Jambon cru;🍖;viande;v
chorizo;Chorizo;Chorizo;🌭;viande;v
dinde-escalope;Escalope de dinde;Escalopes de dinde;🍗;viande;ve
merguez;Merguez;Merguez;🌭;viande;ve
magret;Magret de canard;Magrets de canard;🦆;viande;ve
saumon;Pavé de saumon;Pavés de saumon;🐟;viande;ve
saumon-fume;Saumon fumé;Saumon fumé;🐟;viande;v
cabillaud;Dos de cabillaud (ou colin);Dos de cabillaud;🐟;viande;ve
crevettes;Crevettes décortiquées;Crevettes décortiquées;🦐;viande;v
moules;Moules de bouchot;Moules;🦪;viande;v
oeuf;Œuf;Œufs;🥚;cremerie;abe
beurre;Beurre;Beurre;🧈;cremerie;ab
beurre-demi-sel;Beurre demi-sel;Beurre demi-sel;🧈;cremerie;a
lait;Lait;Lait;🥛;cremerie;ab
creme;Crème fraîche épaisse;Crème fraîche;🥛;cremerie;a
creme-liquide;Crème liquide entière (30 %);Crème liquide;🥛;cremerie;a
creme-vegetale;Crème végétale (soja ou avoine);Crème végétale;🥛;cremerie;
lait-vegetal;Boisson végétale (avoine, soja…);Boisson végétale;🥛;cremerie;
yaourt;Yaourt nature;Yaourts nature;🥛;cremerie;ae
yaourt-grec;Yaourt à la grecque;Yaourts à la grecque;🥛;cremerie;a
fromage-blanc;Fromage blanc;Fromage blanc;🥛;cremerie;a
fromage-frais;Fromage frais à tartiner (type Philadelphia);Fromage frais;🧀;cremerie;a
mascarpone;Mascarpone;Mascarpone;🧀;cremerie;a
ricotta;Ricotta;Ricotta;🧀;cremerie;a
mozzarella;Mozzarella;Mozzarella;🧀;cremerie;a
emmental;Emmental râpé;Emmental râpé;🧀;cremerie;a
comte;Comté;Comté;🧀;cremerie;a
parmesan;Parmesan;Parmesan;🧀;cremerie;a
chevre;Bûche de chèvre;Bûches de chèvre;🧀;cremerie;a
feta;Feta;Feta;🧀;cremerie;a
reblochon;Reblochon;Reblochons;🧀;cremerie;ae
cheddar;Cheddar (tranches);Cheddar;🧀;cremerie;a
bleu;Bleu (roquefort, fourme…);Bleu;🧀;cremerie;a
tofu;Tofu ferme;Tofu ferme;🧈;cremerie;
pate-feuilletee;Pâte feuilletée;Pâtes feuilletées;🥐;cremerie;ge
pate-brisee;Pâte brisée;Pâtes brisées;🥧;cremerie;ge
pate-sablee;Pâte sablée;Pâtes sablées;🥧;cremerie;ge
pate-pizza;Pâte à pizza;Pâtes à pizza;🍕;cremerie;ge
pain;Baguette;Baguettes;🥖;boulangerie;g
pain-mie;Pain de mie;Pain de mie;🍞;boulangerie;g
pain-burger;Pain à burger;Pains à burger;🍔;boulangerie;ge
pain-hotdog;Pain à hot-dog;Pains à hot-dog;🌭;boulangerie;ge
pain-campagne;Pain de campagne;Pain de campagne;🍞;boulangerie;g
brioche;Brioche;Brioche;🍞;boulangerie;ag
tortillas;Galette de blé (tortilla);Galettes de blé;🌯;boulangerie;ge
spaghetti;Spaghetti;Spaghetti;🍝;feculents;g
pates;Pâtes courtes (penne, fusilli…);Pâtes courtes;🍝;feculents;g
coquillettes;Coquillettes;Coquillettes;🍝;feculents;g
tagliatelles;Tagliatelles;Tagliatelles;🍝;feculents;g
lasagnes;Feuilles de lasagne;Feuilles de lasagne;🍝;feculents;g
riz;Riz long (basmati, thaï…);Riz;🍚;feculents;
riz-risotto;Riz rond à risotto (arborio);Riz à risotto;🍚;feculents;
riz-rond;Riz rond (dessert);Riz rond;🍚;feculents;
semoule;Semoule fine (couscous);Semoule;🍚;feculents;g
boulgour;Boulgour;Boulgour;🍚;feculents;g
quinoa;Quinoa;Quinoa;🍚;feculents;
lentilles;Lentilles vertes;Lentilles vertes;🫘;feculents;
lentilles-corail;Lentilles corail;Lentilles corail;🫘;feculents;
nouilles;Nouilles chinoises (blé);Nouilles chinoises;🍜;feculents;g
nouilles-riz;Nouilles de riz;Nouilles de riz;🍜;feculents;
gnocchis;Gnocchis;Gnocchis;🥟;feculents;g
polenta;Polenta précuite;Polenta;🌽;feculents;
farine;Farine de blé;Farine;🌾;sucre;bg
farine-sarrasin;Farine de sarrasin;Farine de sarrasin;🌾;sucre;
maizena;Fécule de maïs (Maïzena);Maïzena;🌽;sucre;
chapelure;Chapelure;Chapelure;🍞;epicerie;g
huile;Huile neutre (tournesol, colza);Huile;🌻;epicerie;b
huile-olive;Huile d'olive;Huile d'olive;🫒;epicerie;b
concentre-tomate;Concentré de tomate;Concentré de tomate;🥫;epicerie;
tomates-pelees;Tomates pelées (boîte);Tomates pelées;🥫;epicerie;
coulis-tomate;Coulis de tomate (passata);Coulis de tomate;🥫;epicerie;
lait-coco;Lait de coco;Lait de coco;🥥;epicerie;
bouillon-legumes;Cube de bouillon de légumes;Cubes de bouillon de légumes;🧊;epicerie;ge
bouillon-volaille;Cube de bouillon de volaille;Cubes de bouillon de volaille;🧊;epicerie;vge
pois-chiches;Pois chiches (boîte);Pois chiches;🫘;epicerie;
haricots-rouges;Haricots rouges (boîte);Haricots rouges;🫘;epicerie;
haricots-blancs;Haricots blancs (boîte);Haricots blancs;🫘;epicerie;
mais;Maïs (boîte);Maïs;🌽;epicerie;
olives;Olives noires;Olives noires;🫒;epicerie;
thon;Thon au naturel (boîte);Thon au naturel;🐟;epicerie;v
anchois;Filet d'anchois;Filets d'anchois;🐟;epicerie;v
pesto;Pesto au basilic;Pesto;🌿;epicerie;a
pignons;Pignons de pin;Pignons de pin;🌰;epicerie;
noix;Cerneaux de noix;Cerneaux de noix;🌰;epicerie;
cacahuetes;Cacahuètes non salées;Cacahuètes;🥜;epicerie;
beurre-cacahuete;Beurre de cacahuète;Beurre de cacahuète;🥜;epicerie;
tahini;Tahini (crème de sésame);Tahini;🥜;epicerie;
sesame;Graines de sésame;Graines de sésame;🌰;epicerie;
vin-blanc;Vin blanc sec;Vin blanc;🍷;epicerie;
vin-rouge;Vin rouge;Vin rouge;🍷;epicerie;
cafe;Café fort (expresso);Café;☕;epicerie;
eau;Eau;Eau;💧;epicerie;t
sucre;Sucre en poudre;Sucre;🍬;sucre;b
cassonade;Cassonade (sucre roux);Cassonade;🍬;sucre;
sucre-glace;Sucre glace;Sucre glace;🍬;sucre;
sucre-vanille;Sucre vanillé;Sucre vanillé;🍬;sucre;
vanille;Gousse de vanille;Gousses de vanille;🌿;sucre;
extrait-vanille;Extrait de vanille;Extrait de vanille;🌿;sucre;
levure;Levure chimique;Levure chimique;🧁;sucre;
levure-boulanger;Levure de boulanger sèche;Levure de boulanger;🧁;sucre;
bicarbonate;Bicarbonate alimentaire;Bicarbonate;🧂;sucre;
chocolat-noir;Chocolat noir pâtissier;Chocolat noir;🍫;sucre;
chocolat-lait;Chocolat au lait;Chocolat au lait;🍫;sucre;a
chocolat-blanc;Chocolat blanc;Chocolat blanc;🍫;sucre;a
pepites;Pépites de chocolat;Pépites de chocolat;🍫;sucre;
cacao;Cacao en poudre non sucré;Cacao;🍫;sucre;
pate-tartiner;Pâte à tartiner chocolat-noisette;Pâte à tartiner;🍫;sucre;a
confiture;Confiture;Confiture;🍯;sucre;
compote;Compote de pommes;Compote;🍎;sucre;
miel;Miel;Miel;🍯;sucre;a
sirop-erable;Sirop d'érable;Sirop d'érable;🍁;sucre;
caramel-beurre-sale;Caramel au beurre salé (pot);Caramel au beurre salé;🍮;sucre;a
lait-concentre;Lait concentré sucré;Lait concentré sucré;🥛;sucre;a
amandes-poudre;Poudre d'amande;Poudre d'amande;🌰;sucre;
amandes;Amandes effilées;Amandes effilées;🌰;sucre;
noisettes;Noisettes;Noisettes;🌰;sucre;
noix-coco;Noix de coco râpée;Noix de coco râpée;🥥;sucre;
raisins-secs;Raisins secs;Raisins secs;🍇;sucre;
flocons-avoine;Flocons d'avoine;Flocons d'avoine;🌾;sucre;g
cornflakes;Pétales de maïs (cornflakes);Cornflakes;🥣;sucre;
biscuits;Biscuits secs (petits-beurre);Biscuits secs;🍪;sucre;ag
speculoos;Spéculoos;Spéculoos;🍪;sucre;g
boudoirs;Biscuit cuillère;Biscuits cuillère;🍪;sucre;age
gelatine;Feuille de gélatine;Feuilles de gélatine;🫧;sucre;v
agar;Agar-agar;Agar-agar;🌿;sucre;
fleur-oranger;Eau de fleur d'oranger;Eau de fleur d'oranger;🌼;sucre;
rhum;Rhum ambré (facultatif);Rhum;🥃;sucre;
bonbons;Bonbons colorés (Smarties…);Bonbons;🍬;sucre;a
vermicelles;Vermicelles colorés;Vermicelles colorés;✨;sucre;
colorant;Colorant alimentaire;Colorants alimentaires;🎨;sucre;
sel;Sel;Sel;🧂;epices;b
poivre;Poivre;Poivre;🧂;epices;b
fleur-sel;Fleur de sel;Fleur de sel;🧂;epices;
paprika;Paprika;Paprika;🌶️;epices;
cumin;Cumin;Cumin;🌶️;epices;
curry;Curry en poudre;Curry;🌶️;epices;
curcuma;Curcuma;Curcuma;🌶️;epices;
ras-el-hanout;Ras el hanout;Ras el hanout;🌶️;epices;
cannelle;Cannelle en poudre;Cannelle;🌰;epices;
muscade;Noix de muscade;Muscade;🌰;epices;
herbes-provence;Herbes de Provence;Herbes de Provence;🌿;epices;
thym;Thym;Thym;🌿;epices;
laurier;Feuille de laurier;Feuilles de laurier;🍃;epices;
romarin;Romarin;Romarin;🌿;epices;
origan;Origan séché;Origan;🌿;epices;
piment;Piment (Espelette ou flocons);Piment;🌶️;epices;
gingembre-poudre;Gingembre en poudre;Gingembre en poudre;🫚;epices;
moutarde;Moutarde de Dijon;Moutarde;🟡;epices;
moutarde-ancienne;Moutarde à l'ancienne;Moutarde à l'ancienne;🟡;epices;
vinaigre;Vinaigre de vin;Vinaigre;🫙;epices;
vinaigre-balsamique;Vinaigre balsamique;Vinaigre balsamique;🫙;epices;
sauce-soja;Sauce soja;Sauce soja;🍶;epices;g
nuoc-mam;Sauce nuoc-mâm;Nuoc-mâm;🍶;epices;v
pate-curry;Pâte de curry rouge;Pâte de curry rouge;🌶️;epices;
mayonnaise;Mayonnaise;Mayonnaise;🥚;epices;a
ketchup;Ketchup;Ketchup;🍅;epices;
cornichons;Cornichons;Cornichons;🥒;epices;
capres;Câpres;Câpres;🫒;epices;
petits-pois;Petits pois;Petits pois;🫛;surgeles;
fruits-rouges;Fruits rouges surgelés;Fruits rouges;🍓;surgeles;
glace-vanille;Glace vanille;Glace vanille;🍨;surgeles;a
`;

/* Ustensiles : id ; Nom ; emoji */
OMQ.UT_TXT = `
four;Four;🔥
poele;Poêle;🍳
casserole;Casserole;🥘
faitout;Faitout (grande marmite);🍲
cocotte;Cocotte;🍲
wok;Wok (ou grande poêle);🥘
saladier;Saladier;🥣
fouet;Fouet;🥄
batteur;Batteur électrique;🌀
mixeur;Mixeur ou blender;🌀
plat-four;Plat à gratin;🍽️
plaque;Plaque de four + papier cuisson;🍽️
moule;Moule (voir taille);🍰
moule-muffins;Moule à muffins;🧁
ramequins;Ramequins;🍮
verrines;Verrines ou petits pots;🥛
rape;Râpe;🧀
rouleau;Rouleau à pâtisserie;🪵
passoire;Passoire;🥣
gaufrier;Gaufrier;🧇
poele-crepes;Poêle à crêpes;🍳
poche;Poche à douille;🍦
panier-vapeur;Panier vapeur;♨️
thermometre;Thermomètre de cuisson;🌡️
film;Film alimentaire;🎞️
`;

/* Catégories de recettes par univers */
OMQ.CATS = {
  plats: [
    ['plat', 'Viandes & mijotés', '🍲'],
    ['pates', 'Pâtes, riz & céréales', '🍝'],
    ['poisson', 'Poissons & fruits de mer', '🐟'],
    ['legumes', 'Végé & légumes', '🥦'],
    ['soupe', 'Soupes & veloutés', '🥣'],
    ['salade', 'Salades & bowls', '🥗'],
    ['entree', 'Entrées & apéro', '🥚'],
    ['tarte', 'Quiches, tartes & pizzas', '🍕'],
    ['sandwich', 'Sur le pouce', '🍔'],
    ['monde', 'Plats du monde', '🌍']
  ],
  gateaux: [
    ['gateau', 'Gâteaux', '🍰'],
    ['tarte', 'Tartes', '🥧'],
    ['biscuit', 'Cookies & biscuits', '🍪'],
    ['crepe', 'Crêpes & gaufres', '🥞'],
    ['creme', 'Mousses & crèmes', '🍮'],
    ['fruit', 'Desserts aux fruits', '🍓'],
    ['anniv', "Gâteaux d'anniversaire", '🎂'],
    ['gouter', 'Goûters', '🧁']
  ]
};

/* Étiquettes manuelles autorisées (les autres sont calculées) */
OMQ.TAGS_MANUELS = ['batch', 'enfants', 'fete', 'leger', 'reconfort', 'piquenique'];
OMQ.TAGS_LABELS = {
  vege: ['Végétarien', '🌱'], vegan: ['Vegan', '🌿'], sg: ['Sans gluten', '🚫🌾'],
  sansfour: ['Sans four', '🍳'], express: ['Express < 20 min', '⚡'], batch: ['Batch cooking', '📦'],
  enfants: ['Les enfants adorent', '🧒'], fete: ['Fête', '🎉'], leger: ['Léger', '🪶'],
  reconfort: ['Réconfort', '🛋️'], piquenique: ['Pique-nique', '🧺'], monde: ['Du monde', '🌍']
};
