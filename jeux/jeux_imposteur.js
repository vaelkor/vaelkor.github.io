'use strict';
/* L’imposteur : un joueur (deux à partir de 7) n’a pas le même mot que les autres, et personne ne sait si c’est lui.
   Ce fichier fait aussi respecter la propriété `min` (nombre de joueurs minimum) pour tous les jeux qui en ont une. */
(()=>{
/* mot A | mot B | indices communs | indices de A | indices de B (les indices servent au robot) */
const PAIRES=`pizza|burger|gras,livraison,fromage|Italie,ronde|steak,pain
crêpe|gaufre|sucre,pâte,goûter|Bretagne,plate|Belgique,carreaux
frites|chips|sel,patate,croustillant|cantine,ketchup|paquet,apéro
sushi|kebab|midi,emporter,sauce|Japon,poisson|broche,viande
glace|yaourt|froid,dessert,vanille|cornet,été|petit pot,frigo
chocolat|caramel|sucré,fondant,marron|cacao,Pâques|collant,beurre salé
bonbon|chewing-gum|sucre,poche,parfum|Halloween,caries|mâcher,bulle
croissant|pain au chocolat|boulangerie,matin,feuilleté|lune,beurre|barres,goûter
pâtes|riz|cuisson,eau,assiette|Italie,sauce tomate|Asie,grains
ketchup|mayonnaise|sauce,frites,tube|rouge,tomate|jaune,œuf
fraise|cerise|rouge,fruit,confiture|jardin,chantilly|noyau,arbre
citron|orange|jus,agrume,vitamines|jaune,acide|quartiers,Noël
banane|ananas|tropical,fruit,jaune|singe,peau|piquant,couronne
pastèque|melon|été,fruit,frais|pépins,vert|jambon,sucré
carotte|concombre|légume,long,jardin|lapin,orange|vert,salade
miel|confiture|tartine,sucré,pot|abeille,doré|fruits,mamie
lait|jus de fruits|verre,matin,frais|vache,blanc|vitamines,presser
popcorn|barbe à papa|fête,sucré,léger|cinéma,maïs|foire,rose
raclette|fondue|fromage,hiver,montagne|poêlon,patates|pain,pique
soupe|purée|cuillère,chaud,légumes|bol,liquide|patates,cantine
chat|lapin|poils,doux,maison|griffes,ronron|carotte,oreilles
chien|loup|poils,crocs,pattes|laisse,fidèle|forêt,meute
lion|tigre|félin,savane,dangereux|crinière,roi|rayures,Asie
requin|dauphin|océan,nageoire,nage|dents,peur|intelligent,saut
baleine|pieuvre|mer,profondeur,grosse|énorme,jet|tentacules,encre
vache|mouton|ferme,herbe,troupeau|lait,taches|laine,sommeil
poule|canard|plumes,ferme,bec|œufs,grain|mare,palmes
cheval|zèbre|sabots,galop,crinière|selle,course|rayures,Afrique
éléphant|girafe|savane,zoo,grand|trompe,gris|cou,feuilles
singe|panda|zoo,arbre,mignon|grimace,banane|bambou,Chine
serpent|crocodile|écailles,reptile,danger|venin,ramper|mâchoires,rivière
abeille|moustique|vole,pique,bruit|ruche,fleurs|sang,nuit
papillon|libellule|ailes,insecte,vole|chenille,couleurs|mare,fine
araignée|scorpion|pattes,peur,petit|toile,plafond|désert,pinces
hérisson|porc-épic|piquants,animal,nuit|jardin,boule|gros,longs pics
tortue|escargot|lent,carapace,maison|cent ans,mer|salade,bave
aigle|hibou|plumes,rapace,vole|montagne,chasse|nuit,sage
pingouin|ours polaire|froid,blanc,glace|smoking,marche drôle|énorme,fourrure
grenouille|crapaud|mare,saute,pattes|verte,prince|verrues,moche
hamster|souris|petit,rongeur,queue|cage,roue|fromage,chat
football|handball|but,équipe,ballon|pied,onze|main,gymnase
basket|volley|ballon,saut,filet|panier,dribble|sable,smash
tennis|ping-pong|balle,filet,échange|court,Roland-Garros|table,petite
judo|boxe|combat,adversaire,sport|kimono,ceinture|gants,ring
ski|snowboard|neige,montagne,descente|bâtons,deux|planche,figures
skateboard|trottinette|roulettes,rue,équilibre|figures,planche|guidon,électrique
natation|plongée|eau,maillot,souffle|couloirs,crawl|bouteille,profond
escalade|parkour|grimper,vertige,muscles|corde,mur|toits,sauts
rugby|football américain|ballon ovale,plaquage,costaud|mêlée,Toulouse|casque,États-Unis
danse|gymnastique|souplesse,musique,spectacle|soirée,rythme|poutre,roulade
vélo|moto|deux roues,casque,guidon|pédales,mollets|moteur,bruyant
voiture|bus|route,roues,moteur|volant,garage|arrêt,chauffeur
train|métro|rails,voyage,wagons|gare,campagne|souterrain,Paris
avion|hélicoptère|ciel,pilote,vole|aéroport,ailes|hélice,sauvetage
bateau|sous-marin|mer,capitaine,naviguer|voile,port|périscope,profondeur
fusée|soucoupe volante|espace,décollage,étoiles|astronaute,lune|extraterrestre,ronde
camion|tracteur|gros,moteur,roues|autoroute,livraison|champ,ferme
ambulance|camion de pompiers|sirène,urgence,vite|hôpital,blessé|échelle,rouge
Paris|Londres|capitale,métro,touristes|tour,France|pluie,reine
plage|piscine|baignade,maillot,été|sable,vagues|chlore,plongeoir
montagne|volcan|sommet,haut,roche|randonnée,neige|lave,éruption
forêt|jungle|arbres,animaux,vert|champignons,cabane|lianes,Tarzan
désert|savane|chaud,sec,Afrique|dunes,chameau|lions,hautes herbes
cinéma|théâtre|spectacle,fauteuils,acteurs|écran,popcorn|scène,rideau
collège|lycée|cours,profs,cantine|sixième,brevet|bac,seconde
bibliothèque|librairie|livres,calme,rayons|emprunter,silence|acheter,nouveautés
hôpital|pharmacie|santé,malade,blouse|chirurgien,lits|médicaments,croix verte
zoo|cirque|animaux,sortie,enfants|cages,visite|clown,chapiteau
hôtel|camping|vacances,dormir,nuit|chambre,réception|tente,moustiques
château|prison|murs,garde,tour|roi,princesse|barreaux,évasion
supermarché|marché|courses,acheter,légumes|chariot,caisse|dehors,producteur
boulangerie|pâtisserie|vitrine,gourmand,farine|baguette,croissant|gâteaux,crème
parc d’attractions|fête foraine|manège,sensations,file|journée entière,grand huit|barbe à papa,autos tamponneuses
ascenseur|escalier|étages,immeuble,monter|boutons,coincé|marches,fatigant
grotte|cave|sombre,humide,froid|chauve-souris,préhistoire|sous-sol,maison
Minecraft|Roblox|cubes,jeu,construire|creeper,pioche|avatar,serveurs
Fortnite|Call of Duty|tirer,manette,équipe|danses,bus volant|guerre,militaire
Mario|Sonic|jeu vidéo,rapide,saute|plombier,moustache|bleu,anneaux
Pokémon|Digimon|créatures,dessin animé,évolution|Pikachu,balle|numérique,Japon
FIFA|Rocket League|ballon,buts,manette|cartes,joueurs|voitures,boost
Among Us|Loup-garou|mensonge,vote,suspect|vaisseau,missions|village,cartes
Tetris|Candy Crush|puzzle,couleurs,lignes|blocs,ancien|bonbons,téléphone
Zelda|Skyrim|épée,aventure,monstres|princesse,triforce|dragons,neige
YouTube|TikTok|vidéos,abonnés,écran|longues,pub|danse,scroller
Netflix|Disney+|séries,abonnement,soirée|rouge,saison|Mickey,château
Snapchat|Instagram|photos,amis,filtres|fantôme,flammes|abonnés,stories
Discord|WhatsApp|messages,appels,groupe|serveurs,gamers|vert,famille
Google|Wikipédia|chercher,internet,réponses|moteur,logo coloré|encyclopédie,articles
téléphone|tablette|écran,tactile,batterie|appeler,poche|grande,dessiner
ordinateur|console|écran,jeux,brancher|clavier,souris|manette,télé
casque audio|enceinte|musique,son,volume|oreilles,isolé|fort,soirée
télévision|radio|allumer,infos,chaîne|écran,canapé|voix,voiture
appareil photo|miroir|image,visage,reflet|souvenirs,flash|salle de bain,coiffure
montre|réveil|heure,aiguilles,temps|poignet,bracelet|sonnerie,matin
Harry Potter|Le Seigneur des anneaux|magie,saga,sorcier|lunettes,baguette|bague,elfes
Star Wars|Avatar|espace,saga,effets spéciaux|sabre,Jedi|bleus,forêt
Spider-Man|Batman|masque,super-héros,nuit|toile,araignée|cape,riche
Superman|Iron Man|vole,super-héros,fort|cape,kryptonite|armure,technologie
Hulk|Shrek|vert,costaud,gros|colère,muscles|âne,marais
La Reine des neiges|Raiponce|princesse,Disney,chansons|froid,Elsa|cheveux,tour
Le Roi lion|Madagascar|animaux,film,savane|Simba,père|pingouins,zoo
Toy Story|Cars|Pixar,amitié,enfance|jouets,cow-boy|course,moteurs
Astérix|Lucky Luke|bande dessinée,héros,humour|potion,gaulois|cow-boy,ombre
Tintin|Spirou|bande dessinée,aventure,reporter|chien,capitaine|groom,rouge
One Piece|Naruto|manga,pouvoirs,longue série|pirates,chapeau|ninja,renard
Dragon Ball|One Punch Man|manga,combat,puissant|boules,blond|chauve,cape
Jurassic Park|King Kong|géant,île,monstre|dinosaures,clôture|gorille,immeuble
Titanic|Pirates des Caraïbes|bateau,mer,film|iceberg,amour|trésor,Jack Sparrow
Les Simpson|Bob l’éponge|jaune,dessin animé,drôle|famille,donuts|ananas,mer
Mickey|Bugs Bunny|oreilles,dessin animé,célèbre|souris,Disney|carotte,lapin
Mbappé|Messi|foot,buteur,star|vitesse,Bondy|Argentine,gaucher
pirate|viking|bateau,pillage,barbe|trésor,jambe de bois|casque,Nord
chevalier|samouraï|épée,armure,honneur|château,tournoi|Japon,katana
vampire|zombie|mort,peur,mord|sang,ail|lent,cerveau
fantôme|squelette|peur,Halloween,mort|drap,transparent|os,crâne
sorcière|fée|magie,baguette,conte|balai,chaudron|ailes,gentille
dragon|dinosaure|écailles,géant,griffes|feu,légende|disparu,fossile
licorne|sirène|légende,fille,imaginaire|corne,arc-en-ciel|queue,mer
robot|extraterrestre|futur,bizarre,science-fiction|métal,programmé|vert,soucoupe
Père Noël|lapin de Pâques|cadeaux,enfants,fête|rennes,hiver|œufs,chocolat
clown|magicien|spectacle,cirque,public|nez rouge,maquillage|chapeau,cartes
pompier|policier|uniforme,sirène,courage|feu,échelle|menottes,enquête
médecin|dentiste|rendez-vous,blouse,soigner|ordonnance,stéthoscope|bouche,fraise
professeur|surveillant|collège,autorité,adulte|cours,notes|couloir,colle
coiffeur|maquilleur|beauté,salon,tête|ciseaux,cheveux|pinceau,couleurs
boulanger|cuisinier|toque,four,nourriture|pain,lève-tôt|casserole,restaurant
facteur|livreur|colis,sonner,tournée|lettres,jaune|repas,scooter
astronaute|pilote|casque,combinaison,courage|lune,apesanteur|avion,cockpit
détective|espion|secret,enquête,discret|loupe,indices|gadgets,mission
youtubeur|influenceur|abonnés,internet,caméra|chaîne,montage|placements,mode
Noël|anniversaire|cadeaux,fête,famille|sapin,décembre|bougies,âge
Halloween|carnaval|déguisement,masque,bonbons|citrouille,octobre|confettis,défilé
été|vacances|repos,soleil,liberté|chaleur,saison|valise,sans école
neige|pluie|hiver,tombe,météo|blanche,bonhomme|parapluie,flaques
orage|tempête|bruit,ciel,danger|éclair,tonnerre|vent,arbres couchés
soleil|lune|ciel,ronde,lumière|chaud,bronzer|nuit,croissant
arc-en-ciel|feu d’artifice|couleurs,ciel,joli|pluie,sept|bruit,quatorze juillet
nuage|brouillard|gris,humide,flou|ciel,coton|route,phares
rivière|lac|eau douce,poissons,barque|courant,pont|calme,rond
parapluie|parasol|ouvrir,abri,manche|gouttes,mouillé|plage,ombre
stylo|crayon|trousse,écrire,cours|encre,bleu|mine,gomme
cahier|classeur|école,feuilles,cartable|agrafes,lignes|anneaux,intercalaires
gomme|taille-crayon|trousse,petit,école|effacer,blanche|copeaux,lame
sac à dos|valise|voyage,remplir,lourd|épaules,collège|roulettes,avion
lit|canapé|confort,sieste,coussins|couette,nuit|salon,télé
douche|bain|eau,savon,propre|rapide,debout|mousse,canard
brosse à dents|peigne|salle de bain,matin,manche|dentifrice,bouche|cheveux,nœuds
fourchette|cuillère|table,métal,manger|piquer,dents|soupe,ronde
frigo|four|cuisine,porte,appareil|froid,restes|chaud,gâteau
aspirateur|balai|ménage,poussière,sol|bruyant,électrique|sorcière,manche
chaussettes|gants|paire,froid,laine|pieds,trouées|mains,doigts
baskets|tongs|pieds,paire,marcher|lacets,sport|plage,été
casquette|bonnet|tête,cheveux,mode|visière,soleil|laine,hiver
pull|manteau|chaud,hiver,manches|laine,tricot|dehors,capuche
lunettes|jumelles|yeux,voir,verres|nez,opticien|loin,oiseaux
collier|bracelet|bijou,perles,cadeau|cou,pendentif|poignet,brésilien
guitare|violon|cordes,musique,bois|accords,feu de camp|archet,orchestre
piano|accordéon|touches,mélodie,musique|queue,pianiste|souffler,bal
batterie|tambour|rythme,taper,bruyant|baguettes,cymbales|défilé,seul
rap|rock|musique,concert,scène|paroles,rimes|guitare,batteur
trompette|flûte|souffler,musique,instrument|cuivre,fort|collège,douce
échecs|dames|plateau,pions,réfléchir|roi,mat|noir et blanc,sauter
Monopoly|Uno|famille,dispute,jeu|argent,maisons|cartes,couleurs
cache-cache|chat perché|récré,courir,enfants|compter,trouver|toucher,monter
bowling|billard|boules,salle,viser|quilles,chaussures|queue,table
trampoline|château gonflable|sauter,enfants,rebond|ressorts,filet|air,anniversaire
toboggan|balançoire|parc,enfants,jeu|glisser,échelle|cordes,pousser
cerf-volant|drone|vole,vent,ciel|ficelle,plage|caméra,télécommande
peluche|poupée|enfant,jouet,câlin|ours,douce|habits,coiffer
Lego|puzzle|pièces,patience,construire|briques,pieds nus|image,mille
bougie|lampe|lumière,soir,allumer|cire,flamme|ampoule,interrupteur
clé|cadenas|fermer,métal,sécurité|serrure,perdre|code,vélo
marteau|tournevis|outil,bricolage,manche|clou,taper|vis,tourner
rose|tulipe|fleur,bouquet,printemps|épines,amour|Pays-Bas,bulbe
sapin|palmier|arbre,grand,tronc|Noël,aiguilles|île,noix de coco`.split('\n').map(l=>{ const [a,b,c,x,y]=l.split('|'); return {m:[a,b],c:c.split(','),s:[x.split(','),y.split(',')]}; });

const N=3, MANCHES=3, T={mot:7000,indice:45000,debat:60000,vote:35000,chance:30000,res:12000,annule:6000,stop:5000};
const ici=i=>S.j[i]&&!S.j[i].abs, maj=t=>t[0].toUpperCase()+t.slice(1);
const cle=t=>norme(t).replace(/ /g,'').replace(/(.{2})[sx]$/,'$1');

/* Le secret de la manche voyage brouillé dans l’état : illisible d’un coup d’œil dans la console */
const brouille=(t,g)=>[...t].map(c=>{ g=g*48271%2147483647; return String.fromCharCode(32+(c.charCodeAt()-32^g%64)); }).join('');
let lu={};
function secret(e){ if(lu.s!==e.s||lu.g!==e.g){ const [p,c,...im]=brouille(e.s,e.g).split('.').map(Number); lu={s:e.s,g:e.g,p,c,im}; } return lu; }
const estImp=(e,k)=>secret(e).im.includes(k), motDe=(e,k)=>{ const s=secret(e); return PAIRES[s.p].m[s.im.includes(k)?1-s.c:s.c]; };

const RAISONS=['','Ton indice contient ton mot, cherche autre chose !','Cet indice a déjà été donné, trouve autre chose !','Un ou deux mots, pas plus !','Écris un vrai mot 🙂'];
function refus(e,x,mot){ const n=norme(x), mots=n.split(' '), colle=n.replace(/ /g,''); if(!n) return 4;
 if(x.trim().replace(/^(?:(?:le|la|les|un|une|des|du|de)\s+|l['’]\s*)/i,'').split(/\s+/).length>2||mots.length>4) return 3;
 const r=[cle(mot),...norme(mot).split(' ').filter(m=>m.length>3).map(cle)];
 if(r.some(m=>cle(x)===m||(m.length>4?colle.includes(m):mots.some(w=>cle(w)===m||m.length>3&&w.startsWith(m))))) return 1;
 return e.l.flat().some(y=>y&&cle(y)===cle(x))?2:0; }
/* Une faute de frappe est pardonnée quand l’imposteur devine */
function proche(a,b){ if(a===b) return true; if(b.length<5||Math.abs(a.length-b.length)>1) return false; let i=0; while(i<a.length&&a[i]===b[i]) i++; return [[1,1],[1,0],[0,1]].some(([u,v])=>a.slice(i+u)===b.slice(i+v)); }

let vues=[]; // paires déjà jouées depuis que cette page est ouverte
JEUX.imposteur={ico:'🕵️',nom:'L’imposteur',txt:'Un joueur n’a pas le même mot : démasquez-le',min:N,long:1,
 init(e){ e.i=0; e.h=[]; this.tour(e); },
 tour(e){ const a=melange(actifs()), n=a.length; if(n<N) return phase('stop',T.stop); const nb=n>6?2:1;
  // Des imposteurs différents, sauf si ça rendait le dernier facile à deviner par élimination
  const neufs=a.filter(i=>!e.h.includes(i)), im=(neufs.length>nb?neufs:a).slice(0,nb);
  if(vues.length>PAIRES.length-10) vues=[]; let p; do p=hasard(PAIRES.length); while(vues.includes(p)); vues.push(p);
  e.o=melange(a); e.g=1+hasard(2e9); e.s=brouille([p,hasard(2),...im.map(i=>e.o.indexOf(i))].join('.'),e.g);
  e.l=e.o.map(()=>[]); e.t=0; e.r={}; e.no=null; e.d=-1; e.x=''; e.ok=0; phase('mot',T.mot); },
 qui:e=>e.t%e.o.length,
 suivant(e,x){ e.l[this.qui(e)][Math.floor(e.t/e.o.length)]=x; e.no=null; e.t++; this.avance(e); },
 avance(e){ const n=e.o.length; while(e.t<2*n&&!ici(e.o[this.qui(e)])){ e.l[this.qui(e)][Math.floor(e.t/n)]=null; e.t++; } if(e.t<2*n) phase('indice',T.indice); else { e.r={}; phase('debat',T.debat); } },
 complet:e=>e.o.every(i=>e.r[i]!==undefined||!ici(i)),
 vote(e){ e.r={}; phase('vote',T.vote); },
 depouille(e){ if(!secret(e).im.some(k=>ici(e.o[k]))) return phase('annule',T.annule);
  const v=e.o.map((_,k)=>Object.values(e.r).filter(x=>x===k).length), m=Math.max(...v); e.d=m&&v.filter(x=>x===m).length===1?v.indexOf(m):-1;
  if(e.d>=0&&estImp(e,e.d)) phase('chance',T.chance); else this.res(e); },
 res(e){ const {im}=secret(e); e.o.forEach((i,k)=>{ if(im.includes(k)){ if(k!==e.d) gagner(i,100); else if(e.ok) gagner(i,50); } else if(im.includes(e.r[i])) gagner(i,60); }); e.h.push(...im.map(k=>e.o[k])); phase('res',T.res); },
 action(e,p,a){ const k=e.o.indexOf(p); if(k<0) return;
  if(S.p==='indice'&&k===this.qui(e)&&typeof a.x==='string'){ const x=a.x.trim().slice(0,5000), c=refus(e,x,motDe(e,k)); if(c) e.no=[k,c]; else this.suivant(e,x); }
  else if(S.p==='debat'&&a.ok){ e.r[p]=1; if(this.complet(e)) this.vote(e); }
  else if(S.p==='vote'&&e.r[p]===undefined&&Number.isInteger(a.v)&&a.v>=0&&a.v<e.o.length&&a.v!==k){ e.r[p]=a.v; if(this.complet(e)) this.depouille(e); }
  else if(S.p==='chance'&&k===e.d&&typeof a.x==='string'&&norme(a.x)){ e.x=a.x.trim().slice(0,5000); const g=cle(e.x), s=secret(e); e.ok=g!==cle(motDe(e,k))&&proche(g,cle(PAIRES[s.p].m[s.c]))?1:0; this.res(e); } },
 fin(e){ if(S.p==='mot') this.avance(e); else if(S.p==='indice') this.suivant(e,null); else if(S.p==='debat') this.vote(e); else if(S.p==='vote') this.depouille(e); else if(S.p==='chance') this.res(e);
  else if(S.p==='annule') this.tour(e); else if(S.p==='res'&&++e.i<MANCHES) this.tour(e); else terminer(); },
 vue(e){
  if(S.p==='stop') return {a:'<div class="gros centre">👋</div><h2 class="centre">Vous n’êtes plus assez nombreux</h2><p class="centre">Il faut être au moins 3 pour démasquer quelqu’un.</p>'};
  if(S.p==='annule') return {a:'<div class="gros centre">🏃</div><h2 class="centre">Manche annulée</h2><p class="centre">Un joueur important est parti. On recommence avec un autre mot…</p>'};
  const k=e.o.indexOf(moi), tete=`<p class="centre">Manche ${e.i+1} sur ${MANCHES}</p>`, deux=secret(e).im.length>1;
  const dits=i=>(e.l[i]||[]).map(x=>x?esc(x):'<i>rien</i>').join(' · '), carte=k<0?'<p class="centre">Tu regardes, tu joueras à la prochaine manche.</p>':`<div class="carte centre imposteur-mot"><p>Ton mot</p><h2>${maj(motDe(e,k))}</h2></div>`;
  const liste=`<div class="carte">${e.o.map((i,n)=>`<div class="rang gr"><span>${S.p==='indice'&&n===this.qui(e)?'✏️ ':''}${nom(i)}</span><b>${dits(n)||'…'}</b></div>`).join('')}</div>`;
  if(S.p==='mot') return {a:tete+`<h2 class="centre">🕵️ ${deux?'Deux imposteurs sont parmi vous':'Un imposteur est parmi vous'}</h2>`,m:carte,b:`<p class="centre">${deux?'Ils ont':'Il a'} un mot un peu différent… et c’est peut-être toi ! Donne des indices assez clairs pour qu’on te croie, mais pas trop.</p>`};
  if(S.p==='indice'){ const q=this.qui(e), m=q===k; return {a:tete+`<h2 class="centre">${m?'À toi ! Un indice sur ton mot':nom(e.o[q])+' cherche un indice…'}</h2><p class="centre">Tour ${e.t<e.o.length?1:2} sur 2</p>`,m:carte,...(m?{o:saisie('Un ou deux mots…',24),n:`<p class="centre imposteur-non" role="status">${e.no&&e.no[0]===k?RAISONS[+e.no[1]]||'':''}</p>`}:{}),b:liste}; }
  if(S.p==='debat') return {a:tete+'<h2 class="centre">Alors, qui est louche ?</h2><p class="centre">Discutez dans le chat avant de voter.</p>',m:carte,b:liste,d:`<div class="choix"><button data-imposteur="chat">💬 Ouvrir le chat</button>${k<0?'':`<button class="pri" ${e.r[moi]?'disabled':'data-a=\'{"ok":1}\''}>${e.r[moi]?'On attend…':'🗳️ Prêt à voter'}</button>`}</div><p class="centre">${e.o.filter(i=>e.r[i]).length} sur ${e.o.filter(ici).length} prêts</p>`};
  if(S.p==='vote'){ const f=e.r[moi]; return {a:tete+`<h2 class="centre">🗳️ ${k<0?'Le vote est en cours':f===undefined?'Qui est l’imposteur ?':'A voté !'}</h2>`,m:carte,b:`<div class="imposteur-votes">${e.o.map((i,n)=>n===k?'':`<button ${k<0||f!==undefined?'disabled':`data-a='{"v":${n}}'`} class="${f===n?'sel plein':''}"><b>${nom(i)}</b><small>${dits(n)||'…'}</small></button>`).join('')}</div>`,d:`<p class="centre">${e.o.filter(i=>e.r[i]!==undefined).length} sur ${e.o.filter(ici).length} ont voté</p>`}; }
  if(S.p==='chance') return k===e.d?{a:tete+'<h2 class="centre">😱 Démasqué ! L’imposteur, c’était toi</h2><p class="centre">Dernière chance : devine le mot des autres.</p>',m:carte,o:saisie('Le mot des autres…'),b:liste}:{a:tete+`<h2 class="centre">🎯 ${nom(e.o[e.d])} est démasqué !</h2><p class="centre">Dernière chance : il lui reste un essai pour deviner votre mot…</p>`,b:liste};
  const s=secret(e), P=PAIRES[s.p], noms=s.im.map(n=>nom(e.o[n])).join(' et ');
  return {a:tete+`<h2 class="centre">${e.d<0?'🤷 Personne n’est démasqué !':s.im.includes(e.d)?`🎯 ${nom(e.o[e.d])} est démasqué !`:`😬 ${nom(e.o[e.d])} était innocent !`}</h2><p class="centre">${s.im.length>1?'Les imposteurs :':'L’imposteur :'} <b class="imposteur-nom">${noms}</b></p>`,
   m:`<div class="choix imposteur-duo"><div class="carte centre"><p>Mot des autres</p><h2>${maj(P.m[s.c])}</h2></div><div class="carte centre"><p>Mot de l’imposteur</p><h2>${maj(P.m[1-s.c])}</h2></div></div>`,
   n:s.im.includes(e.d)?`<p class="centre">${e.x?`${nom(e.o[e.d])} a tenté « ${esc(e.x)} » : ${e.ok?'✅ bien vu, +50':'❌ raté'}`:nom(e.o[e.d])+' n’a rien tenté.'}</p>`:'',
   b:`<div class="carte">${e.o.map((i,n)=>{ const v=e.r[i], im=s.im.includes(n); return rang(`${im?'🕵️ ':''}${nom(i)} <small>${v===undefined?'n’a pas voté':'→ '+nom(e.o[v])}</small>`,im?(n!==e.d?'+100':e.ok?'+50':'0'):s.im.includes(v)?'+60':'0'); }).join('')}</div>`}; }};

/* L’hôte surveille les départs : l’état ne bouge pas tout seul quand quelqu’un s’en va */
let manque=0;
setInterval(()=>{ if(!estHote()||S.jeu!=='imposteur'||!['mot','indice','debat','vote','chance'].includes(S.p)){ manque=0; return; } const e=S.e, J=JEUX.imposteur, pas=S.pas;
 if(S.p==='chance'){ if(!ici(e.o[e.d])) J.res(e); }
 else if(e.o.filter(ici).length<N||!secret(e).im.some(k=>ici(e.o[k]))){ manque||=Date.now(); if(Date.now()-manque>12000){ manque=0; phase(actifs().length<N?'stop':'annule',T.annule); } } // un écran verrouillé quelques secondes ne casse pas la manche
 else { manque=0; if(S.p==='indice'&&!ici(e.o[J.qui(e)])) J.suivant(e,null); else if(S.p==='debat'&&J.complet(e)) J.vote(e); else if(S.p==='vote'&&J.complet(e)) J.depouille(e); }
 if(S.pas!==pas) diffuser(); },1000);
$('scene').addEventListener('click',ev=>{ if(ev.target.closest('[data-imposteur="chat"]')) chat(true); });

/* ---------- Le robot : il ne regarde que son mot à lui ---------- */
CERVEAU.imposteur=(e,c,t)=>{ const k=e.o?.indexOf(moi)??-1; if(k<0) return; const mot=motDe(e,k), P=PAIRES[secret(e).p], w=P.m.indexOf(mot);
 if(S.p==='indice'&&JEUX.imposteur.qui(e)===k&&t>(c.a??=3500+hasard(4000))){ const bon=l=>l.filter(x=>!refus(e,x,mot)), a=bon(P.c), b=bon(P.s[w]), l=a.length&&(chance(.6)||!b.length)?a:b; return {x:auPif(l.length?l:bon(['classique','connu','j’adore','pas mal','facile','souvent','partout','bof','mystère','logique','évident','sympa','rigolo']))}; }
 if(S.p==='debat'&&!e.r[moi]&&t>5000) return {ok:1};
 if(S.p==='vote'&&e.r[moi]===undefined&&t>(c.a??=3500+hasard(4000))){ const dans=(l,x)=>l.some(y=>cle(y)===cle(x)), note=n=>Math.random()+e.l[n].reduce((s,x)=>s+(!x?.4:dans(P.s[1-w],x)?2:dans([...P.c,...P.s[w]],x)?-1:0),0); return {v:e.o.map((_,n)=>[n,note(n)]).filter(x=>x[0]!==k).sort((a,b)=>b[1]-a[1])[0][0]}; }
 if(S.p==='chance'&&e.d===k&&t>5000) return {x:chance(.4)?P.m[1-w]:auPif(PAIRES).m[0]}; };

/* ---------- Nombre minimum de joueurs, pour tout jeu qui a `min` ---------- */
const min=k=>Object.hasOwn(JEUX,k)&&JEUX[k].min||2, assez=k=>actifs().length>=min(k);
{ const av=lancer; lancer=k=>{ if(assez(k)) av(k); }; }
{ const av=auHasard; auHasard=()=>{ for(let n=0;n<60;n++){ const k=av(); if(k&&assez(k)) return k; } const l=Object.keys(JEUX).filter(k=>k!==S.jeu&&!JEUX[k].long&&assez(k)); return l[hasard(l.length)]; }; }
/* « Au hasard » est tiré par la page de celui qui clique : on retire si le jeu demande plus de monde */
let auSort=false, minNet; document.addEventListener('click',ev=>{ if(ev.target.closest?.('[data-h]')){ auSort=true; setTimeout(()=>auSort=false,0); } },true);
{ const av=agir; agir=a=>{ if(S&&a?.k==='lancer'&&!assez(a.j)&&actifs().length>1){ if(auSort){ const l=Object.keys(JEUX).filter(k=>k!==S.jeu&&assez(k)); a={...a,j:l[hasard(l.length)]}; }
  else { const m=`Il faut être au moins ${min(a.j)} pour ce jeu.`; $('net').textContent=m; clearTimeout(minNet); minNet=setTimeout(()=>{ if($('net').textContent===m) $('net').textContent=''; },3500); return; } } return av(a); }; }
const griser=v=>{ const l=Object.keys(JEUX).filter(k=>!assez(k)&&JEUX[k].min>2); if(!l.length) return v; v={...v}; for(const z in v) if(typeof v[z]==='string') for(const k of l) v[z]=v[z].replace(new RegExp(`(<button[^>]*data-j="${k}")([^>]*)>([\\s\\S]*?)</button>`,'g'),(_,a,b,c)=>`${a}${/\sdisabled/.test(a+b)?b:b+' disabled'}>${c}<span class="imposteur-min">à ${JEUX[k].min} minimum</span></button>`); return v; };
{ const av=vueMenu; vueMenu=()=>griser(av()); }
{ const av=vueBilan; vueBilan=()=>griser(av()); }

const st=document.createElement('style'); st.textContent=`.imposteur-mot{padding:12px;box-shadow:inset 0 0 0 2px var(--j)}.imposteur-mot h2{font-size:1.8rem;color:var(--j)}.imposteur-non{color:var(--r);min-height:1.4em}.imposteur-nom{color:var(--j)}
.imposteur-votes{display:grid;gap:8px}.imposteur-votes button{display:grid;gap:2px;text-align:left;min-height:56px;background:var(--c)}.imposteur-votes small{color:var(--g);font-weight:400}
.imposteur-duo .carte{padding:12px 8px;min-width:0}.imposteur-duo h2{font-size:1.2rem}.imposteur-min{display:block;justify-self:start;margin-top:4px;padding:1px 9px;border-radius:99px;background:var(--j);color:#2b2100;font-size:.8rem}.choix .imposteur-min{width:fit-content;margin:4px auto 0}button:disabled:has(.imposteur-min){opacity:.65}`; document.head.append(st);
})();
