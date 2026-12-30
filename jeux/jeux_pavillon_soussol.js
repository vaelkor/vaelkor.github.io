'use strict';
/* ================================================================================================
   PAVILLON 13 — zone « soussol » : escalier, chaufferie, soute à charbon, galeries inondées,
   groupe électrogène, laboratoire secret du Dr Vasseur (cuves, cages, paillasse, bureau, cellule 13),
   salle des machines, tunnel de la chaufferie, course-poursuite finale et sortie à l'aube.
   API : C:\projets\pavillon\API.md. Fichier chargé APRÈS jeux/jeux_pavillon.js.
   Coordonnées LOCALES (origine (0,-80) globale, rectangle réservé x[-40,40] z[-30,30]) ; x = est, z = nord.
   Arrivée : repère « ss_arrivee » = (0, 23.5) local, regard vers le sud. L'accueil doit y mener par
   c.passage({..., versZone:'soussol', vers:[0,23.5,0], groupe:true}). Avec l'accueil de démo, la zone pose
   elle-même ce passage sur l'escalier du palier.
   ================================================================================================ */
{
const PI=Math.PI, TAU=PI*2, H=Math.hypot, SS='soussol';
const borne=(v,a,b)=>Math.max(a,Math.min(b,v)), r2=v=>Math.round(v*100)/100;
const VD0=(PAV.DIFS||[]).map(d=>d.vitDoc);
const ROM=['I','II','III','IV'];
const COULEURS=[{n:'ambre',c:'#d0861a'},{n:'vert',c:'#3fae4e'},{n:'bleu',c:'#2f62d8'},{n:'rouge',c:'#b51f2c'}];
const REACTIFS=['Lait de pavot','Sel d’oubli','Eau du Léthé','Sang de lune'];
const CIRCUITS=[{n:'rouge',c:'#9a1c18'},{n:'bleu',c:'#1d3f86'},{n:'vert',c:'#1d6a3a'}];
const SUJETS=[
 {nom:'Hélène Morin',age:'34 ans',motif:'terreurs nocturnes',dose:'3 ml',phrase:'Ne bouge plus dès qu’on la regarde. Se déplace quand l’équipe a le dos tourné. On la retrouve chaque matin collée à la vitre.'},
 {nom:'Paul Achard',age:'51 ans',motif:'crises d’angoisse',dose:'5 ml',phrase:'N’a plus peur de rien. N’a plus rien du tout. Il a cessé de parler le soir même.'},
 {nom:'Odile Ferrand',age:'27 ans',motif:'phobie du noir',dose:'4 ml',phrase:'A demandé qu’on éteigne la lumière. Pour la première fois. Elle souriait.'},
 {nom:'Jean Lemaire',age:'13 ans',motif:'cauchemars',dose:'2 ml',phrase:'Le plus jeune. Le plus réceptif. Il répète « treize » quand on entre, jamais quand on sort.'}];
const JOURS=['3 février','7 février','11 février','16 février','19 février','23 février','27 février','2 mars','5 mars','9 mars','11 mars'];
/* les réservoirs d'eau (local) : pas bruyants */
const EAU=[[-10,13,-6,15.6],[-9.2,-6.8,-6.8,13],[-20,-9.2,16,-6.8],[-16,2,-9.2,9],[1,-29.6,4,-14.5]];
const dansEau=(x,z)=>EAU.some(([a,b,c,d])=>x>=a&&x<=c&&z>=b&&z<=d);
/* sous-zones (local) pour l'ambiance */
const AIRES={palier:[-3,21.2,3,29],chaufferie:[-38,4,-20,23.5],soute:[-38,-6,-28,4],labo:[16,-26.6,38,8],tunnel:[-38,-29.6,38,-14.5],depot:[-20,-14.5,-8,-9.6],aube:[24,12,40,30],galerie:[-20,-9.2,16,15.6]};
const dansAire=(n,x,z)=>{ const a=AIRES[n]; return x>=a[0]&&x<=a[2]&&z>=a[1]&&z<=a[3]; };
/* le tunnel de fuite : polyligne locale (pour savoir qui est le plus en retard) */
const ROUTE=[[33,-24],[33,-28.1],[20,-28.1],[2.5,-28.1],[2.5,-16],[-12,-16],[-29.5,-16],[-29.5,-28.1],[-36.8,-28.1]];
const ROUTE_L=[0]; for(let i=1;i<ROUTE.length;i++) ROUTE_L.push(ROUTE_L[i-1]+H(ROUTE[i][0]-ROUTE[i-1][0],ROUTE[i][1]-ROUTE[i-1][1]));
function surRoute(x,z){ let best=null; for(let i=1;i<ROUTE.length;i++){ const [ax,az]=ROUTE[i-1], [bx,bz]=ROUTE[i], dx=bx-ax, dz=bz-az, L2=dx*dx+dz*dz, k=borne(((x-ax)*dx+(z-az)*dz)/L2,0,1), px=ax+dx*k, pz=az+dz*k, d=H(x-px,z-pz); if(!best||d<best.d) best={d,s:ROUTE_L[i-1]+k*Math.sqrt(L2)}; } return best; }
function pointRoute(s){ s=borne(s,0,ROUTE_L.at(-1)); for(let i=1;i<ROUTE.length;i++) if(s<=ROUTE_L[i]){ const k=(s-ROUTE_L[i-1])/(ROUTE_L[i]-ROUTE_L[i-1]); return [ROUTE[i-1][0]+(ROUTE[i][0]-ROUTE[i-1][0])*k,ROUTE[i-1][1]+(ROUTE[i][1]-ROUTE[i-1][1])*k]; } return ROUTE.at(-1); }
const PATR=[[-24,10],[-36,13],[-34,21],[-24,21],[-29,8],[-15,20],[0,20],[10,20],[17,18],[-33,-1],[-8,8],[-8,-2],[-16,-8],[0,-8],[12,-8],[-3,3],[-12,5],[22,-8],[22,2],[32,-9],[32,2],[19,-20],[33,-20]];
/* lumières blanches du labo (éteintes pendant la poursuite / la panne du coffre) */
const BLANCHES_LABO=['ss_l_cu0','ss_l_cu1','ss_l_cu2','ss_l_cu3','ss_l_cg0','ss_l_cg1','ss_l_pa0','ss_l_pa1','ss_l_pa2','ss_l_pa3','ss_l_scia','ss_l_bu','ss_l_ob','ss_l_ce'];
const BLANCHES_MA=['ss_l_ma0','ss_l_ma1'];
/* allumage progressif des galeries quand le groupe démarre */
const ALLUMAGE=['ss_l_ge','ss_l_g1_2','ss_l_g1_1','ss_l_g1_0','ss_l_g2_1','ss_l_g2_0','ss_l_g2_2','ss_l_g2_3','ss_l_g2_4'];

/* ---------- Objets propres au sous-sol ---------- */
PAV.objetDef('jerrican',{n:'Jerrican de gasoil',ico:'⛽',d:'Lourd, à moitié plein. Ça sent le gasoil rance. Pour un moteur.',modele:'radio'});
PAV.objetDef('cale',{n:'Cale en bois',ico:'🪵',d:'Un coin de bois gonflé d’eau. De quoi bloquer un levier… un moment.',modele:'pied'});
PAV.objetDef('cassette_lucien',{n:'Cassette « pour les nouveaux »',ico:'📼',d:'Étiquette : « L. Brard — procédure G-2 ». À écouter dans un magnétophone.',modele:'cassette'});
PAV.objetDef('acide',{n:'Solution de rupture',ico:'🧪',d:'Noire, fumante. Le verre de la fiole est tiède. Ronge le métal.',modele:'calmant'});
PAV.objetDef('manivelle',{n:'Manivelle',ico:'🔩',d:'Une lourde manivelle en fonte, à embout carré. Pour un treuil.',modele:'pied'});

/* ================================================================================================
   LES TEXTES (notes, cassettes)
   ================================================================================================ */
const T_AVIS='**AVIS AU PERSONNEL**\n\nL’accès au sous-sol est réservé au personnel du Pavillon 13 et au service de chauffe.\nToute personne surprise dans les galeries sans autorisation écrite du **Dr É. Vasseur** sera immédiatement suspendue.\n\nLes portes du sous-sol se verrouillent automatiquement à 22 h.\n\n__La direction, le 2 février 1987__\n\n(En dessous, gravé au couteau dans la peinture : « ON NE REMONTE PAS ».)';
const T_JULIEN='**Carnet de Julien — 21 octobre 2003**\n\nOn est entrés à quatre par le toit de l’aile C. Marc voulait absolument voir « le labo du Pavillon 13 ». Il dit que tout est encore là-dessous : les cuves, les dossiers, tout.\n\nLes portes se sont refermées derrière nous. Toutes. Personne ne les a touchées.\n\nJ’écris dans le vestiaire. Marc et Inès sont partis vers la chaufferie. Sam ne parle plus depuis qu’on a vu la silhouette en camisole au fond du couloir. Elle ne bougeait pas. Je me suis retourné pour rallumer ma lampe, et elle était plus près.\n\nSi quelqu’un trouve ce carnet : ne la quittez pas des yeux.';
const T_ARMAND='**Carnet d’Armand Kessler, chauffagiste**\n\n__Les vannes.__ Trois circuits : rouge, bleu, vert. Chaque manomètre a sa zone rouge, peinte à la main : c’est là qu’il faut l’aiguille. Les trois en même temps, sinon le sas reste bloqué et la vapeur crache devant la soute.\n\nAttention : les circuits se parlent. Quand tu ouvres une vanne, son aiguille monte, mais elle pousse ou tire aussi celle d’un autre circuit. Ne règle pas une vanne après l’autre comme un idiot : règle-les ensemble, cran par cran, et regarde les trois cadrans.\n\nAu-dessus de 12 bars, la soupape crache. Et quand ça crache, ça s’entend jusqu’au labo. **Il** entend.\n\n__Mardi.__ Les infirmiers de Vasseur sont encore descendus à trois heures du matin avec des « draps à brûler ». Des draps, ça ne pèse pas ce poids-là. Ça ne crie pas non plus quand on ouvre le four.';
const T_LIVRAISON='**Bon de livraison — Charbons Delorme**\n\n12 mars 1987. Quatre tonnes d’anthracite.\nLivré par la galerie du tunnel, comme d’habitude.\n\nMention manuscrite du livreur :\n« Le gardien n’était pas là. La grille du tunnel était levée, avec les deux manivelles encore dessus. Je les ai rapportées dans la salle des machines. Quelqu’un pleurait derrière la porte du laboratoire. Je ne reviendrai pas. »';
const T_RESERVE='**Réserve — inventaire du 1er mars 1987**\n\nSangles de contention : 40\nCamisoles (taille adulte) : 12 — (taille enfant) : 3\nSérum physiologique : 60 flacons\nComposé L-13 : ██████ (voir Dr Vasseur)\n\nNote de service :\n« Les sujets non conformes seront conduits à la chaufferie par le couloir de service. Ne rien consigner. Ne rien signer. — É. V. »';
const T_MARC='**Page arrachée d’un carnet — Marc, 2003**\n\nLe labo est derrière la porte blindée, au bout de la galerie. Pas de courant, pas d’ouverture : il faut relancer le groupe électrogène.\n\nLa sortie, c’est le vieux tunnel du charbon, sous la salle des machines. La grille se lève avec DEUX manivelles, une de chaque côté, tournées en même temps. Vasseur en a enfermé une dans une cage, et l’autre dans son coffre. Le salaud.\n\nLa porte de la salle des machines a un code qui change tout le temps. Il s’affiche dans la cellule 13, derrière la vitre. Un qui lit, un qui tape.\n\nInès ne répond plus. J’entends de l’eau bouger derrière moi.';
const T_MACHINES='**Salle des machines — grille du tunnel**\n\nLa grille du tunnel de la chaufferie se lève par DEUX treuils à manivelle, situés de part et d’autre.\nLes deux manivelles doivent être tournées **en même temps**. Une seule ne fait que tendre la chaîne.\n\nManivelles amovibles : à ranger sous clé après usage.\n\nRappel : au bout du tunnel, la grille de sortie ne reste levée que tant que l’on tient son treuil.';
const T_JOURNAL='**Journal du Dr Émile Vasseur** (extraits)\n\n__3 février 1987.__ Le composé L-13, que j’appelle Léthé puisqu’on y boit l’oubli, abolit la peur. Pas seulement la peur : le sujet oublie ce qui le pousse à fuir. Il reste docile, immobile, parfait.\n\n__19 février.__ Effet inattendu : les sujets se figent dès qu’on les observe, et se déplacent lorsqu’on détourne le regard. Comme des enfants qui jouent à « un, deux, trois, soleil ». Je n’ai pas d’explication.\n\n__2 mars.__ Les sujets non conformes ont été conduits à la chaufferie. Armand pose trop de questions. Depuis, quand les lumières baissent, quelque chose souffle dans les conduits. Les infirmiers l’appellent le Souffle. Ils ne descendent plus.\n\n__11 mars.__ J’ai accroché les portraits des quatre sujets ici, dans le désordre : je ne supporte plus de les voir dans l’ordre. Sur chacun, j’ai peint un chiffre à l’encre du protocole, celle qu’on ne voit qu’aux ultraviolets. Rangés dans l’ordre où ils se sont tus, ces chiffres ouvrent mon coffre. Ainsi je n’oublierai jamais qui s’est tu le premier.\n\n__13 mars.__ Ce soir, je m’injecte la dose complète. Si le Léthé est sûr, je n’aurai plus peur de ce que j’ai fait.';
const T_POSTIT='**Coffre — rappel**\n\nQuatre chiffres. Un par visage.\nL’ordre : celui de leur silence. Les dates sont sur les fiches des cuves.\n\n— É. V.';
const VASSEUR=['Enregistrement du 13 mars 1987, vingt-trois heures. Dose complète de L-13, injectée il y a une heure.',
 'Je n’ai pas peur. C’est… remarquable. Je n’ai plus peur de rien. Ni de la chaufferie, ni de ce que j’y ai envoyé.',
 'J’ai cousu le masque à même la peau. L’odeur du four ne passait plus à travers le tissu. Je n’ai rien senti.',
 'Les sujets attendent leurs soins. Ils attendent toujours leurs soins. Le protocole ne doit pas s’arrêter.',
 'Si vous écoutez cette bande, c’est que vous êtes entrés dans mon service.',
 'Alors vous êtes mes patients, maintenant. Ne courez pas. Je vais vous soigner.'];

/* ================================================================================================
   LA ZONE
   ================================================================================================ */
PAV.zone({ id:SS, nom:'Sous-sol — chaufferie et laboratoire', origine:[0,-80],
 ambiance:{brouillard:.07,coul:'#0b0a09',lum:.03,son:'soussol',sol:'dur'},
 construire(c){ const r=c.rng, D=c.donnees, ent=(a,b)=>r.ent(a,b);
  /* ---------------- tirages (mêmes chez tous : graine de la partie) ---------------- */
  /* casier de Lucien : l'heure de la pendule arrêtée */
  const hh=ent(1,12), mn=ent(0,59); D.heure=hh+':'+String(mn).padStart(2,'0'); D.codeCasier=String(hh).padStart(2,'0')+String(mn).padStart(2,'0');
  /* vannes : matrice d'influence + solution unique */
  for(let essai=0;essai<40;essai++){ const Mv=[[0,0,0],[0,0,0],[0,0,0]]; for(let v=0;v<3;v++){ Mv[v][v]=r.choix([2,3]); const o=(v+ent(1,2))%3; Mv[o][v]+=r.choix([1,-1]); }
   const sol=[ent(0,5),ent(0,5),ent(0,5)], cible=[ent(4,9),ent(4,9),ent(4,9)], base=cible.map((T,g)=>T-Mv[g].reduce((s,m,v)=>s+m*sol[v],0));
   let n=0; for(let a=0;a<6;a++) for(let b=0;b<6;b++) for(let k=0;k<6;k++){ const p=[a,b,k]; if([0,1,2].every(g=>base[g]+Mv[g].reduce((s,m,v)=>s+m*p[v],0)===cible[g])) n++; }
   let ini=[ent(0,5),ent(0,5),ent(0,5)]; if(ini.every((x,i)=>x===sol[i])) ini[0]=(sol[0]+3)%6;
   Object.assign(D,{vM:Mv,vSol:sol,vT:cible,vB:base,vIni:ini}); if(n===1) break; }
  /* groupe électrogène : ordre des interrupteurs */
  D.ordreGE=r.melange([0,1,2,3]);
  D.periodeGE=[10,7,5.5];
  /* formule : nom de réactif -> couleur, et la recette */
  D.coulDe=r.melange([0,1,2,3]); D.etapes=r.melange([0,1,2,3]).map(n=>[n,ent(1,3)]);
  D.seqF=[]; for(const [n,k] of D.etapes) for(let i=0;i<k;i++) D.seqF.push(D.coulDe[n]);
  /* coffre : chiffres des portraits + dates du silence */
  const jours=r.melange(JOURS.map((_,i)=>i)).slice(0,4); D.sujets=SUJETS.map((s,i)=>({...s,chiffre:ent(0,9),jour:jours[i]}));
  D.codeCoffre=D.sujets.map((s,i)=>i).sort((a,b)=>D.sujets[a].jour-D.sujets[b].jour).map(i=>D.sujets[i].chiffre).join('');
  D.cuveDe=r.melange([0,1,2,3,4,5]).slice(0,4); D.cuvePeur=D.cuveDe[ent(0,3)]; D.portrait=r.melange([0,1,2,3]);
  D.periodeVitre=[40,30,22];
  const M2=(n,k)=>k+' mesure'+(k>1?'s':'')+' de '+REACTIFS[n];

  /* ---------------- PALIER (arrivée par l'escalier) ---------------- */
  c.salle(-3,21.2,6,7.8,{h:5,sol:'beton',mur:'beton',plafond:'beton',lumiere:false,ouvertures:[{cote:'s',a:3,l:2,h:2.5}]});
  for(let i=0;i<8;i++) c.boite(-1.3,25+i*.5,2.6,4-i*.5,{h:(i+1)*.3,mat:'beton'});
  c.boite(-1.3,28.6,2.6,.25,{y:2.4,h:.08,mat:'metal'});
  c.lumiere({id:'ss_l_palier',x:0,y:4.7,z:24,type:'ampoule',coul:'#ffcf94',int:.9,portee:9,clig:.25});
  c.lumiere({id:'ss_l_palier2',x:2.7,y:2.3,z:22.4,type:'applique',coul:'#ff3a26',int:.45,portee:5,clig:.1});
  c.deco({modele:'caisse',x:2.2,z:22.2,col:true}); c.note({id:'ss_n_avis',x:2.2,y:.83,z:22.2,titre:'Avis au personnel',contenu:T_AVIS});
  c.decal({x:-2.84,y:1.4,z:23.5,face:'e',w:1.6,h:.5,texte:'ON NE REMONTE PAS',coul:'#4a0606'});
  c.decal({x:0,y:.01,z:22.5,face:'sol',w:1.4,h:1.4,tex:'tache',coul:'#1a1208'});
  c.repere('ss_arrivee',0,23.5,0);
  c.declencheur({id:'ss_t_arrivee',x:-3,z:21.2,w:6,d:6,quand:(E,j)=>arrivee(E,j)});
  /* si l'accueil est celui de la démo, on pose nous-mêmes la descente sur son escalier (palier démo : z=9 global) */
  const acc=PAV.ZONES.accueil;
  if(!acc||acc.demo) c.passage({id:'ss_descente',x:0,z:88.55,y:1,w:2.4,hh:2.2,d:1.7,vers:[0,23.5,0],texte:'Descendre au sous-sol',groupe:true,rayon:6,
   verrou:{flags:['sceau_A','sceau_B','sceau_C'],texte:'La grille est encore scellée.'},msg:'Treize marches. Le froid monte à chaque pas.'});

  /* ---------------- COULOIR DE SERVICE (nord) ---------------- */
  c.couloir(-20,20,14,20,2.4,{sol:'lino',mur:'mur_hopital',plafond:'beton',h:2.9,lumiere:false,ouvertures:[{cote:'n',a:20,l:2,h:2.5}],
   portes:[{cote:'s',a:12,id:'ss_sas',type:'metal',verrou:{enigme:'ss_vannes'},texte:'Sas hydraulique. La pression du réseau le maintient fermé. Le manomètre de la porte indique 11 bars.',docteur:true}]});
  [-16,-8,1,9].forEach((x,i)=>c.lumiere({id:'ss_l_cn'+i,x,y:2.84,z:20,type:'neon',coul:'#bcd0e8',int:.6,portee:7,clig:i===1?.75:.4}));
  c.decal({x:-2,y:1.5,z:21.04,face:'s',w:3,h:.6,texte:'IL N’Y AVAIT PAS QUE DES DRAPS',coul:'#4a0505'});
  c.decal({x:6,y:.01,z:19.6,face:'sol',w:2.2,h:.6,tex:'marques',coul:'#2a1a12'});
  c.deco({modele:'brancard',x:-13,z:19.4,rot:PI/2+.1,col:true}); c.deco({modele:'fauteuil',x:11.5,z:20.6,rot:-1.2});
  c.deco({modele:'chariot',x:4,z:20.7});
  c.ecriture({x:-17.5,y:1.6,z:18.96,face:'n',texte:'LA CHAUFFERIE RESPIRE',uv:true,w:2.2,h:.4});
  c.repere('ss_couloir',0,20,PI/2);

  /* ---------------- VESTIAIRE DU PERSONNEL ---------------- */
  c.salle(14,15,7,8,{h:2.8,sol:'carrelage',mur:'carrelage_mur',lumiere:false,portes:[{cote:'o',a:5,id:'ss_p_vest'}]});
  c.lumiere({id:'ss_l_vest',x:17.5,y:2.7,z:19,type:'ampoule',coul:'#ffdcae',int:.75,portee:7,clig:.35});
  for(let i=0;i<6;i++) c.deco({modele:'casier',x:15.1+i*.62,z:22.6,rot:0,col:true});
  c.deco({modele:'casier',x:19.62,z:22.6,rot:0,col:true,id:'ss_casier7'});
  c.deco({modele:'banc',x:17.6,z:20.4,col:true});
  c.deco({modele:'horloge',x:17,y:2,z:15.18,rot:PI,param:{heure:D.heure}});
  c.interactif({id:'ss_cadenas7',x:19.62,y:1.1,z:22.3,w:.22,hh:.25,d:.12,texte:'Cadenas du casier n° 7 (L. Brard)',ui:'clavier',enigme:'ss_casier',opts:{n:4,titre:'Cadenas du casier n° 7',indice:'Quatre chiffres.'}});
  c.note({id:'ss_n_mot',x:16.4,y:.53,z:20.4,titre:'Mot scotché sur le casier n° 7',contenu:'Lucien,\n\nTon cadenas est ENCORE réglé sur l’heure de la pendule du vestiaire, celle qui s’est arrêtée la nuit de ton accident. Quatre chiffres : l’heure, puis les minutes. N’importe qui peut l’ouvrir.\n\nChange-le, bon sang. Et rends-moi ma lampe à ultraviolets.\n\n— Armand'});
  c.objet({id:'ss_uv_casier',item:'uv',x:19.62,y:.55,z:21.8,visible:false});
  c.objet({id:'ss_piles_casier',item:'piles',x:19.2,y:.55,z:21.8,visible:false});
  c.note({id:'ss_n_julien',x:15.4,y:.04,z:16.2,modele:'dossier',titre:'Carnet de Julien',contenu:T_JULIEN,opts:{style:'journal'}});
  c.objet({item:'calmant',x:20.2,y:.53,z:20.4});
  c.cachette({type:'casier',x:20.6,z:16.4,rot:PI/2}); c.cachette({type:'casier',x:20.6,z:17.05,rot:PI/2});
  c.interactif({id:'ss_radio_vest',x:15,y:.95,z:16.2,modele:'radio',texte:'Une vieille radio',action:(E,j)=>{ E.son('radio',15,16.2,1); E.sousTitre('… ici l’équipe de nuit… il reste quelqu’un en bas… ne prenez pas le tunnel sans les deux… les deux…','Radio',6,j); }});
  c.deco({modele:'boite',x:15,z:16.2,w:.5,h:.7,d:.4,coul:'#3a2c20',col:true});
  c.repere('ss_vestiaire',17.5,18,PI/2);

  /* ---------------- CHAUFFERIE ---------------- */
  c.salle(-38,4,18,19.5,{h:6,sol:'beton',mur:'brique',plafond:'beton',lumiere:false,
   portes:[{cote:'e',a:16,id:'ss_p_chauff',type:'metal'},{cote:'s',a:5,id:'ss_p_soute',type:'metal',verrou:{enigme:'ss_vannes'},texte:'Un jet de vapeur brûlante siffle devant la porte de la soute. Impossible de passer sans régler la pression.'}]});
  [[-34,8],[-24,8],[-34,19],[-24,19]].forEach(([x,z],i)=>c.lumiere({id:'ss_l_ch'+i,x,y:4.6,z,type:'ampoule',coul:'#ffc184',int:.85,portee:11,clig:i===2?.55:.25}));
  c.lumiere({id:'ss_l_four',x:-29.5,y:.9,z:11.6,type:'aucun',coul:'#ff6a1e',int:.9,portee:6,clig:0});
  c.boite(-32.5,12.5,6,5,{h:4.6,mat:'invisible'});               /* la chaudière (visuel dans preparer) */
  c.boite(-37.85,8.2,.75,4,{h:.92,mat:'bois'});                  /* établi */
  c.note({id:'ss_n_armand',x:-37.45,y:.95,z:9.4,modele:'dossier',titre:'Carnet d’Armand Kessler',contenu:T_ARMAND,opts:{style:'journal'}});
  c.objet({item:'piles',x:-37.5,y:1,z:11.4});
  for(let v=0;v<3;v++){ const vx=-27+v*2.5;
   c.interactif({id:'ss_vanne'+v,x:vx,y:1.25,z:4.5,w:.6,hh:.6,d:.4,texte:'Vanne du circuit '+CIRCUITS[v].n,ui:'choix',enigme:'ss_vannes',opts:{titre:'Vanne du circuit '+CIRCUITS[v].n,options:['Ouvrir d’un cran ⟳','Fermer d’un cran ⟲'],indice:'Regarde le manomètre au-dessus : l’aiguille doit tomber dans la zone rouge.'}}); }
  c.cachette({type:'casier',x:-20.4,z:7.2,rot:PI/2}); c.cachette({type:'casier',x:-20.4,z:7.85,rot:PI/2});
  c.cachette({type:'lit',x:-37.3,z:21,rot:0});
  c.deco({modele:'chariot',x:-36.6,z:5.4,rot:.4}); c.deco({modele:'caisse',x:-21,z:22.6,col:true}); c.deco({modele:'caisse',x:-21.9,z:22.6,col:true,rot:.2});
  c.boite(-37.85,14.4,2.2,3.2,{h:.9,mat:'#141210'});             /* tas de charbon */
  c.decal({x:-29.5,y:.72,z:12.47,face:'s',w:.34,h:.34,tex:'main',coul:'#2a0d04',flag:'ss_main_four'});
  c.decal({x:-29.5,y:3.2,z:23.34,face:'s',w:4,h:.8,texte:'ILS BRÛLAIENT LES DRAPS',coul:'#3a0505'});
  c.ecriture({x:-23,y:2.2,z:4.16,face:'n',texte:'LES 3 AIGUILLES DANS LE ROUGE',uv:true,w:2.6,h:.4});
  c.declencheur({id:'ss_t_four',x:-32,z:9.6,w:5,d:2.8,quand:(E,j)=>frayeurFour(E,j)});
  c.repere('ss_chaufferie',-24,12,PI/2); c.repere('ss_vannes',-24.5,6,0);

  /* ---------------- SOUTE À CHARBON ---------------- */
  c.salle(-38,-6,10,10,{h:3.4,sol:'terre',mur:'brique',plafond:'beton',lumiere:false,ouvertures:[{cote:'n',a:5,l:1.2,h:2.2}]});
  c.lumiere({id:'ss_l_soute',x:-33,y:3.3,z:-1,type:'ampoule',coul:'#ffad6a',int:.7,portee:8,clig:.2});
  c.boite(-37.85,-5.85,4.5,4.2,{h:1.4,mat:'#100e0c'}); c.boite(-33,-5.85,3,2.2,{h:.8,mat:'#100e0c'});
  c.objet({id:'ss_jerrican',item:'jerrican',x:-31.2,y:.2,z:-4.6,modele:'boite',w:.3,hh:.4,d:.16,coul:'#8a1a10',action:(E,j)=>frayeurSoute(E,j)});
  c.note({id:'ss_n_livraison',x:-29.2,y:.04,z:2.6,titre:'Bon de livraison',contenu:T_LIVRAISON});
  c.cachette({type:'casier',x:-28.4,z:-2.6,rot:PI/2});
  c.fige({x:-36.6,z:-1.2,rot:-PI/2,flag:'ss_fig_charbon'});
  c.deco({modele:'chariot',x:-30.5,z:1.8,rot:1.1});
  c.ecriture({x:-28.16,y:1.7,z:.5,face:'o',texte:'IL NOUS A COMPTÉS',uv:true,w:2,h:.4});
  c.repere('ss_soute',-33,1,0);

  /* ---------------- SAS ---------------- */
  c.salle(-10,13,4,5.8,{h:2.8,sol:'carrelage',mur:'carrelage_mur',plafond:'dalles',lumiere:false,sansMur:['n'],ouvertures:[{cote:'s',a:2,l:1.6,h:2.3}]});
  c.lumiere({id:'ss_l_sas',x:-8,y:2.6,z:16,type:'applique',coul:'#ff4630',int:.5,portee:6,clig:.15});
  c.deco({modele:'banc',x:-9.6,z:16,rot:PI/2,col:true});
  c.decal({x:-6.16,y:1.6,z:16,face:'o',w:1.6,h:.5,texte:'DÉCONTAMINATION',coul:'#c8c0a0'});
  c.repere('ss_sas',-8,15.5,0);

  /* ---------------- GALERIES INONDÉES ---------------- */
  c.couloir(-8,-6.8,-8,13,2.4,{sol:'beton',mur:'carrelage_mur',plafond:'beton',h:2.8,lumiere:false,
   ouvertures:[{cote:'o',a:12.3,l:1.4,h:2.2}],portes:[{cote:'e',a:11.3,id:'ss_p_ge',type:'metal'}]});
  c.couloir(-20,-8,16,-8,2.4,{sol:'beton',mur:'carrelage_mur',plafond:'beton',h:2.8,lumiere:false,bouts:['e'],ouvertures:[{cote:'n',a:12,l:2.4,h:2.8}]});
  [[-8,9],[-8,3],[-8,-3]].forEach(([x,z],i)=>c.lumiere({id:'ss_l_g1_'+i,x,y:2.74,z,type:'neon',coul:'#d6e4ff',int:.8,portee:8,clig:.3,flag:'ss_courant',on:false}));
  [[-17,-8],[-10,-8],[-2,-8],[6,-8],[13,-8]].forEach(([x,z],i)=>c.lumiere({id:'ss_l_g2_'+i,x,y:2.74,z,type:'neon',coul:'#d6e4ff',int:.8,portee:8,clig:i===1?.7:.3,flag:'ss_courant',on:false}));
  c.lumiere({id:'ss_l_g1_r',x:-6.9,y:2.3,z:4,type:'applique',coul:'#ff3420',int:.4,portee:6,clig:.05});
  c.lumiere({id:'ss_l_g2_r',x:4,y:2.3,z:-6.9,type:'applique',coul:'#ff3420',int:.4,portee:6,clig:.08});
  c.deco({id:'ss_fauteuil',modele:'fauteuil',x:-19,z:-8.3,rot:PI/2});
  c.objet({item:'cale',x:-19.3,y:.1,z:-7.4,modele:'boite',w:.24,hh:.08,d:.12,coul:'#6e5030'});
  c.note({id:'ss_n_marc',x:-18.8,y:.95,z:-8.7,titre:'Page arrachée (Marc, 2003)',contenu:T_MARC,opts:{style:'journal'},lu:(E,j)=>{ if(!E.flag('ss_marc_lu')){ E.flag('ss_marc_lu',1); E.sousTitre('… Marc… il est encore là, Marc…','???',4,j); E.son('chuchote',-18.8,-8.7,.8); } }});
  c.deco({modele:'caisse',x:-18.8,z:-8.7,ech:.85,col:true});
  c.decal({x:-2,y:1.5,z:-6.96,face:'s',w:3.2,h:.6,texte:'VOUS ÊTES EN RETARD POUR VOS SOINS',coul:'#560606',flag:'ss_courant'});
  c.decal({x:9,y:.03,z:-8,face:'sol',w:1.5,h:1.5,tex:'sang',coul:'#2a0404'});
  c.ecriture({x:-19.84,y:1.5,z:-8,face:'e',texte:'MARC ?',uv:true,w:1.2,h:.45});
  c.fige({x:-14.5,z:-7.4,rot:-PI/2,flag:'ss_fig_eau'}); c.fige({x:14.6,z:-8.6,rot:PI/2,flag:'ss_fig_eau'});
  c.declencheur({id:'ss_t_galerie',x:-9.2,z:-9.2,w:2.4,d:3.4,quand:(E,j)=>frayeurGalerie(E,j)});
  c.repere('ss_galerie',-8,-5,0);

  /* ---------------- RÉSERVE ---------------- */
  c.salle(-16,2,6.8,7,{h:2.8,sol:'beton',mur:'mur_hopital',plafond:'dalles',lumiere:false,sansMur:['e']});
  c.lumiere({id:'ss_l_re',x:-12.6,y:2.7,z:5.5,type:'ampoule',coul:'#ffd8a0',int:.55,portee:7,clig:.55});
  c.deco({modele:'etagere',x:-13.4,z:8.6,rot:0,col:true}); c.deco({modele:'etagere',x:-11.1,z:8.6,rot:0,col:true}); c.deco({modele:'etagere',x:-15.6,z:3.6,rot:-PI/2,col:true});
  c.objet({id:'ss_k7',item:'cassette_lucien',x:-11.1,y:1.03,z:8.5});
  c.objet({item:'seringue',x:-13.4,y:.58,z:8.5});
  c.note({id:'ss_n_reserve',x:-12.4,y:.04,z:3,modele:'dossier',titre:'Inventaire de la réserve',contenu:T_RESERVE,opts:{style:'dossier'}});
  c.cachette({type:'lit',x:-15.3,z:6.9,rot:0});
  c.repere('ss_reserve',-12,5,-PI/2);

  /* ---------------- GROUPE ÉLECTROGÈNE ---------------- */
  c.salle(-6.8,1,8,7,{h:3.2,sol:'beton',mur:'beton',plafond:'beton',lumiere:false,sansMur:['o']});
  c.lumiere({id:'ss_l_ge',x:-2.8,y:3.1,z:3.4,type:'neon',coul:'#e0e8ff',int:.9,portee:9,clig:.25,flag:'ss_courant',on:false});
  c.lumiere({id:'ss_l_ge_s',x:-6.5,y:2.4,z:6.8,type:'applique',coul:'#ff5a2a',int:.45,portee:6,clig:.45});
  c.boite(-4,4.55,3,1.3,{h:1.4,mat:'invisible'});
  c.boite(-6.65,5.6,.75,2.1,{h:.9,mat:'bois'});
  c.interactif({id:'ss_ge_reservoir',x:-1.6,y:1.52,z:5.2,w:.4,hh:.25,d:.4,texte:'Bouchon du réservoir',enigme:'ss_groupe'});
  for(let k=0;k<4;k++) c.interactif({id:'ss_ge_i'+k,x:-5.5+k*.55,y:1.45,z:1.27,w:.3,hh:.4,d:.2,texte:'Interrupteur '+ROM[k],enigme:'ss_groupe'});
  c.interactif({id:'ss_ge_lanceur',x:-4.25,y:.95,z:5.2,w:.35,hh:.35,d:.4,texte:'Tirer le lanceur',maintenir:true,enigme:'ss_groupe'});
  c.interactif({id:'ss_ge_starter',x:-1.35,y:1.05,z:4.42,w:.3,hh:.5,d:.2,texte:'Tenir le starter tiré',maintenir:true,enigme:'ss_groupe'});
  c.interactif({id:'ss_ge_cale',x:-.8,y:.62,z:4.42,w:.3,hh:.25,d:.2,texte:'Coincer le starter avec une cale',enigme:'ss_groupe'});
  c.interactif({id:'ss_magneto',x:-6.3,y:1,z:6.4,modele:'magneto',rot:-PI/2,texte:'Magnétophone à bandes',enigme:'ss_groupe'});
  c.note({id:'ss_n_k7',x:-6.3,y:.94,z:7.15,modele:'dossier',titre:'Jaquette de la cassette',visible:false,opts:{style:'papier'},
   contenu:'**Cassette « pour les nouveaux » — transcription au dos**\n\n« Le troisième, c’est l’interrupteur **'+ROM[D.ordreGE[2]]+'**. Le quatrième et dernier, le **'+ROM[D.ordreGE[3]]+'**. Pas l’inverse, sinon tout saute. Après, il faut être deux : un qui tient le starter, l’autre qui tire le lanceur. Seul, on peut caler le starter avec un bout de bois, mais ça ne tient pas longtemps. »'});
  c.interactif({id:'ss_n_ge',x:-3,y:1.6,z:7.82,modele:'tableau',w:1.6,hh:1,d:.06,texte:'Lire la procédure',ui:'note',titre:'Procédure de démarrage',param:{texte:'PROCÉDURE G-2\n0. Faire le plein\n1. Interr. '+ROM[D.ordreGE[0]]+'   2. Interr. '+ROM[D.ordreGE[1]]+'\n3. ████  4. ████\n5. Starter + lanceur'},
   contenu:'**PROCÉDURE DE DÉMARRAGE — GROUPE ÉLECTROGÈNE G-2**\n\n0. Faire le plein de gasoil (bouchon sur le dessus).\n1. Armer l’interrupteur **'+ROM[D.ordreGE[0]]+'**.\n2. Armer l’interrupteur **'+ROM[D.ordreGE[1]]+'**.\n3. A█████ l’int███████ ██\n4. ██████████████\n5. Un agent tient le STARTER tiré pendant qu’un second tire le LANCEUR.\n\n⚠ Une erreur dans l’ordre fait sauter le tableau.\n\n(La moitié basse de la feuille a pris l’eau. Quelqu’un a écrit au crayon : « Lucien a tout enregistré sur une cassette, pour les nouveaux. Elle traîne dans la réserve. »)'});
  c.cachette({type:'casier',x:.8,z:7.2,rot:PI/2});
  c.repere('ss_groupe',-3,2.6,PI);

  /* ---------------- LABO : SALLE DES CUVES ---------------- */
  c.salle(16,-14,12,12,{h:4,sol:'carrelage',mur:'carrelage_mur',plafond:'dalles',lumiere:false,portes:[
   {cote:'o',a:6,id:'ss_p_labo',type:'metal',verrou:{flag:'ss_courant'},texte:'Porte blindée du laboratoire. Une serrure électrique : sans courant, elle ne bougera pas.'},
   {cote:'n',a:6,id:'ss_p_cages',type:'metal'},{cote:'e',a:6,id:'ss_p_pa'},{cote:'s',a:3,id:'ss_p_obs'},
   {cote:'s',a:9,id:'ss_p_cellule',type:'metal',verrou:{bloque:1},texte:'Cellule d’isolement n° 13. Verrouillée. Quelque chose respire derrière.',docteur:false}]});
  [[19,-11],[25,-11],[19,-5],[25,-5]].forEach(([x,z],i)=>c.lumiere({id:'ss_l_cu'+i,x,y:3.94,z,type:'neon',coul:'#d6ffe4',int:.75,portee:9,clig:i===3?.5:.2,flag:'ss_courant'}));
  c.lumiere({id:'ss_l_cu_r',x:16.3,y:3,z:-3,type:'applique',coul:'#ff2a1a',int:.9,portee:10,clig:.3,flag:'ss_alarme'});
  const CUVES=[[19,-11],[22,-11],[25,-11],[19,-5],[22,-5],[25,-5]];
  CUVES.forEach(([x,z])=>c.boite(x-.6,z-.6,1.2,1.2,{h:2.7,mat:'invisible',opaque:false}));
  D.sujets.forEach((s,i)=>{ const k=D.cuveDe[i], [x,z]=CUVES[k], f=z<-8?1:-1, zz=z+f*.95;
   c.deco({modele:'boite',x,z:zz,w:.36,h:.9,d:.3,coul:'#3a3c3a',col:true});
   c.note({id:'ss_fiche'+i,x,y:.93,z:zz,modele:'dossier',titre:'Cuve n° '+(k+1),opts:{style:'dossier'},
    contenu:'**Cuve n° '+(k+1)+' — Sujet 13-0'+(i+1)+'**\n\nNom : '+s.nom+'\nÂge : '+s.age+'\nAdmis(e) pour : '+s.motif+'\nDose de Léthé : '+s.dose+'\n\nDernière observation : **'+JOURS[s.jour]+' 1987**.\n« '+s.phrase+' »\n\nStatut : immobile sous observation. Conservation.'}); });
  c.declencheur({id:'ss_t_cuve',x:CUVES[D.cuvePeur][0]-1.3,z:-8.9,w:2.6,d:1.8,quand:(E,j)=>frayeurCuve(E,j)});
  c.ecriture({x:27.84,y:2.4,z:-8,face:'o',texte:'ILS NOUS REGARDENT DORMIR',uv:true,w:3,h:.45});
  c.interactif({id:'ss_legende',x:21.5,y:1.6,z:-13.82,modele:'tableau',rot:PI,w:1.6,hh:1,d:.06,texte:'Étiquetage des réactifs',ui:'note',titre:'Étiquetage des réactifs',
   param:{texte:REACTIFS.map((n,i)=>n+' : '+COULEURS[D.coulDe[i]].n).join('\n')},
   contenu:'**ÉTIQUETAGE DES RÉACTIFS — PROTOCOLE LÉTHÉ**\n\n(Les étiquettes des flacons ont été arrachées. Seule la couleur permet de les reconnaître.)\n\n'+REACTIFS.map((n,i)=>'• '+n+' : flacon **'+COULEURS[D.coulDe[i]].n+'**').join('\n')});
  c.cachette({type:'casier',x:16.4,z:-12.6,rot:-PI/2});
  c.repere('ss_cuves',17.5,-8,-PI/2);

  /* ---------------- LABO : LES CAGES ---------------- */
  c.salle(16,-2,12,10,{h:3.2,sol:'beton',mur:'carrelage_mur',plafond:'dalles',lumiere:false,ouvertures:[{cote:'s',a:6,l:1.2,h:2.2}]});
  [[19,2],[25,2]].forEach(([x,z],i)=>c.lumiere({id:'ss_l_cg'+i,x,y:3.14,z,type:'neon',coul:'#e4eedd',int:.7,portee:8,clig:.45,flag:'ss_courant'}));
  c.lumiere({id:'ss_l_cg_r',x:27.7,y:2.6,z:-1,type:'applique',coul:'#ff2a1a',int:.7,portee:8,clig:.3,flag:'ss_alarme'});
  D.cages=[]; for(let k=0;k<5;k++){ const x0=16.15+k*2.34, cx=x0+1.17; D.cages.push(cx);
   c.boite(x0,5.15,.62,.1,{h:2.4,mat:'invisible',opaque:false}); c.boite(x0+1.72,5.15,.62,.1,{h:2.4,mat:'invisible',opaque:false});
   if(k>0) c.boite(x0-.03,5.2,.06,2.65,{h:2.4,mat:'invisible',opaque:false});
   c.porte({id:'ss_cage_'+k,x:cx,z:5.2,axe:'x',l:1,h:2.1,type:'grille',verrou:{bloque:1},texte:k===2?'Un cadenas épais, soudé par la rouille. Aucune clé n’y entrera plus.':'La cage est fermée.',docteur:false}); }
  c.interactif({id:'ss_cadenas',x:D.cages[2]+.42,y:1.05,z:5.05,w:.18,hh:.22,d:.12,texte:'Cadenas rouillé de la cage',action:(E,j)=>cadenasCage(E,j)});
  c.objet({id:'ss_manivelle_cage',item:'manivelle',x:D.cages[2],y:.06,z:6.6});
  [0,1,4].forEach(k=>c.fige({x:D.cages[k],z:6.9,rot:0,flag:'ss_fig_cages',portee:20}));
  c.cachette({type:'lit',x:27.3,z:.4,rot:0});
  c.decal({x:22,y:2.7,z:7.84,face:'s',w:4,h:.5,texte:'CONSERVATION',coul:'#c8c8b8'});
  c.ecriture({x:16.16,y:1.4,z:1.5,face:'e',texte:'ILS SONT DÉJÀ DEHORS',uv:true,w:2.4,h:.4});
  c.repere('ss_cages',22,1,PI);

  /* ---------------- LABO : LA PAILLASSE ---------------- */
  c.salle(28,-14,10,12,{h:4,sol:'carrelage',mur:'carrelage_mur',plafond:'dalles',lumiere:false,ouvertures:[{cote:'o',a:6,l:1.2,h:2.2}],portes:[
   {cote:'n',a:5,id:'ss_p_bureau'},
   {cote:'s',a:5,id:'ss_p_controle',type:'metal',verrou:{enigme:'ss_vitre'},texte:'Salle des machines — accès contrôlé. Un digicode, à côté de la porte.'}]});
  [[31,-11],[35,-11],[31,-5],[35,-5]].forEach(([x,z],i)=>c.lumiere({id:'ss_l_pa'+i,x,y:3.94,z,type:'neon',coul:'#eef4ff',int:.75,portee:9,clig:.2,flag:'ss_courant'}));
  c.lumiere({id:'ss_l_scia',x:31.6,y:2.7,z:-8,type:'aucun',coul:'#fff3dc',int:1.2,portee:7,clig:.08,flag:'ss_courant'});
  c.lumiere({id:'ss_l_pa_r',x:37.7,y:3,z:-3,type:'applique',coul:'#ff2a1a',int:.9,portee:10,clig:.3,flag:'ss_alarme'});
  c.boite(36.4,-12.5,1.45,8,{h:.92,mat:'carrelage_mur'});
  for(let k=0;k<4;k++) c.interactif({id:'ss_flacon'+k,x:36.95,y:1.1,z:-11.6+k*.75,w:.22,hh:.34,d:.22,texte:'Flacon '+COULEURS[k].n+' : verser une mesure',enigme:'ss_formule'});
  c.interactif({id:'ss_cornue',x:36.95,y:1.15,z:-7.4,w:.45,hh:.45,d:.45,texte:'La cornue',ui:'choix',enigme:'ss_formule',opts:{titre:'La cornue',options:['Chauffer le mélange','Vider la cornue'],indice:'On verse les réactifs avec les flacons, puis on chauffe.'}});
  c.note({id:'ss_n_protocole',x:37.2,y:.95,z:-5.8,modele:'dossier',titre:'Protocole Léthé',opts:{style:'dossier'},
   contenu:'**Protocole Léthé — solution dite « de rupture »**\n\nPour dissoudre les cadenas des cages en cas d’urgence (la clé est perdue depuis l’incident de février).\n\nVerser dans la cornue, strictement dans cet ordre :\n1. '+M2(...D.etapes[0])+'\n2. '+M2(...D.etapes[1])+'\n3. '+M2(...D.etapes[2])+'\n4. La dernière étape est écrite à l’encre du protocole, au mur, au-dessus de la paillasse.\n\nPuis chauffer. En cas d’erreur, vider la cornue et tout recommencer.\n\n— É. V.'});
  c.ecriture({x:37.84,y:2.15,z:-9.6,face:'o',texte:'4. '+D.etapes[3][1]+' × '+REACTIFS[D.etapes[3][0]].toUpperCase(),uv:true,w:2.8,h:.45});
  c.deco({modele:'table_operation',x:31.6,z:-8,w:.8,h:.9,d:2,coul:'#7b8082',col:true});
  c.deco({modele:'tableau',x:35.6,y:1.2,z:-2.18,rot:0,param:{texte:'LÉTHÉ — phase III\nsujets : 4\npeur : 0\nretour : 0\nÉ. V. : 13/03'}});
  c.deco({modele:'chariot',x:29,z:-12.6,rot:.3}); c.deco({modele:'armoire',x:29,z:-2.6,rot:0,col:true});
  c.interactif({id:'ss_clavier_ctrl',x:34.1,y:1.35,z:-13.78,modele:'clavier',rot:PI,texte:'Digicode de la salle des machines',ui:'clavier',enigme:'ss_vitre',opts:{n:4,titre:'Salle des machines',indice:'Le code change sans cesse. Il s’affiche dans la cellule 13.'}});
  c.cachette({type:'casier',x:28.4,z:-4.4,rot:-PI/2});
  c.repere('ss_paillasse',34.5,-8,-PI/2);

  /* ---------------- LABO : LE BUREAU DU DR VASSEUR ---------------- */
  c.salle(28,-2,10,10,{h:3.2,sol:'parquet',mur:'papier_peint',plafond:'dalles',lumiere:false,ouvertures:[{cote:'s',a:5,l:1.2,h:2.2}]});
  c.lumiere({id:'ss_l_bu',x:33,y:3.1,z:3,type:'ampoule',coul:'#ffd59a',int:.8,portee:9,clig:.25,flag:'ss_courant'});
  c.deco({modele:'bureau',x:33.5,z:4.6,rot:PI,col:true}); c.deco({modele:'chaise',x:33.5,z:5.5,rot:PI});
  c.deco({modele:'etagere',x:33,z:7.6,rot:0,col:true}); c.deco({modele:'etagere',x:35.4,z:7.6,rot:0,col:true}); c.deco({modele:'fauteuil',x:30.2,z:6.6,rot:2.4,col:true});
  c.note({id:'ss_n_journal',x:33.2,y:.82,z:4.6,modele:'dossier',titre:'Journal du Dr Vasseur',contenu:T_JOURNAL,opts:{style:'journal'}});
  c.note({id:'ss_n_postit',x:34,y:.81,z:4.35,titre:'Note épinglée',contenu:T_POSTIT});
  c.boite(37.25,2.55,.6,.9,{h:1.55,mat:'invisible'});
  c.interactif({id:'ss_coffre',x:37.15,y:1.25,z:3,w:.25,hh:.55,d:.7,texte:'Le coffre du Dr Vasseur',ui:'clavier',enigme:'ss_coffre',opts:{n:4,titre:'Coffre du Dr Vasseur',indice:'Quatre chiffres.'}});
  c.objet({id:'ss_manivelle_coffre',item:'manivelle',x:37.42,y:1.1,z:3,visible:false});
  c.note({id:'ss_n_bande',x:36.6,y:.82,z:4.6,modele:'dossier',titre:'Transcription de la bande',visible:false,opts:{style:'dossier'},contenu:'**Bande trouvée dans le coffre — 13 mars 1987**\n\n« '+VASSEUR.join(' »\n\n« ')+' »'});
  D.sujets.forEach((s,i)=>{ const z=-.2+D.portrait[i]*1.95;
   c.deco({modele:'cadre',x:28.18,y:1.05,z,rot:-PI/2,param:{raye:i===3}});
   c.decal({x:28.16,y:.9,z,face:'e',w:.62,h:.13,texte:s.nom,coul:'#c9a85a',police:'bold'});
   c.ecriture({x:28.19,y:1.72,z:z+.18,face:'e',texte:String(s.chiffre),uv:true,w:.3,h:.3}); });
  c.interactif({id:'ss_gramophone',x:30.6,y:.9,z:7.5,modele:'radio',texte:'Un vieux poste',action:(E,j)=>{ E.son('boite_musique',30.6,7.5,.8); E.sousTitre('(Une berceuse, très lente. Elle s’arrête au milieu d’une note.)','',4,j); }});
  c.deco({modele:'boite',x:30.6,z:7.5,w:.6,h:.65,d:.45,coul:'#2a1a10',col:true});
  c.cachette({type:'casier',x:37.6,z:7.2,rot:PI/2});
  c.repere('ss_bureau',33,1,PI);

  /* ---------------- LABO : OBSERVATION + CELLULE 13 ---------------- */
  c.salle(16,-26.6,6,12.6,{h:3,sol:'lino',mur:'carrelage_mur',plafond:'dalles',lumiere:false,sansMur:['e'],ouvertures:[{cote:'n',a:3,l:1.2,h:2.2}]});
  c.salle(22,-26.6,6,12.6,{h:3,sol:'carrelage',mur:'platre',plafond:'dalles',lumiere:false,sansMur:['o'],ouvertures:[{cote:'n',a:3,l:1.2,h:2.2}]});
  c.mur(22,-26.6,22,-22.5,{h:3}); c.mur(22,-17.5,22,-14,{h:3}); c.mur(22,-22.5,22,-17.5,{h:1}); c.mur(22,-22.5,22,-17.5,{h:.8,y:2.2});
  c.vitre(22,-22.5,22,-17.5,{y:1,h:1.2});
  c.lumiere({id:'ss_l_ob',x:18.5,y:2.94,z:-23,type:'neon',coul:'#dde6ff',int:.55,portee:7,clig:.4,flag:'ss_courant'});
  c.lumiere({id:'ss_l_ce',x:25,y:2.94,z:-20,type:'neon',coul:'#b8ffc8',int:.45,portee:7,clig:.6,flag:'ss_courant'});
  c.deco({modele:'bureau',x:20.7,z:-20,rot:-PI/2,col:true}); c.deco({modele:'chaise',x:20,z:-20,rot:-PI/2});
  c.note({id:'ss_n_obs',x:20.7,y:.82,z:-19.4,modele:'dossier',titre:'Registre d’observation',opts:{style:'dossier'},
   contenu:(e,st)=>'**Registre d’observation — cellule 13**\n\nLe sujet de la cellule 13 ne se déplace que lorsqu’il n’est pas observé. Une présence permanente derrière la vitre est donc exigée.\n\nPar sécurité, le code de la salle des machines est **régénéré automatiquement** et affiché sur l’écran de la cellule. Il change toutes les '+((st?.e?.ss_vitre?.per)||30)+' secondes.\n\nConsigne : on ne descend jamais seul dans la salle des machines. L’un regarde, l’autre tape.\n\n(Dernière ligne, d’une autre écriture : « Il a regardé dans l’autre sens. Vers nous. »)'});
  c.deco({modele:'lit',x:26.8,z:-25,rot:0,col:true});
  c.cachette({type:'casier',x:16.4,z:-25.2,rot:-PI/2});
  c.repere('ss_observation',19,-20,-PI/2);

  /* ---------------- SALLE DES MACHINES ---------------- */
  c.salle(28,-26.6,10,12.6,{h:4.5,sol:'beton',mur:'beton',plafond:'beton',lumiere:false,ouvertures:[{cote:'n',a:5,l:1.2,h:2.2}],
   portes:[{cote:'s',a:5,id:'ss_grille_tunnel',type:'grille',l:2.4,h:2.6,verrou:{enigme:'ss_manivelles'},texte:'La grille du tunnel. Deux treuils à manivelle, un de chaque côté.',docteur:false}]});
  BLANCHES_MA.forEach((id,i)=>c.lumiere({id,x:30.5+i*5,y:4.44,z:-20,type:'neon',coul:'#e8eeff',int:.75,portee:10,clig:.3,flag:'ss_courant'}));
  c.lumiere({id:'ss_l_ma_r',x:33,y:3.6,z:-14.3,type:'applique',coul:'#ff2a1a',int:1,portee:11,clig:.25,flag:'ss_alarme'});
  c.interactif({id:'ss_socle_g',x:30.6,y:1.1,z:-26.2,w:.4,hh:.4,d:.3,texte:'Treuil gauche : un axe carré, sans manivelle',enigme:'ss_manivelles'});
  c.interactif({id:'ss_socle_d',x:35.4,y:1.1,z:-26.2,w:.4,hh:.4,d:.3,texte:'Treuil droit : un axe carré, sans manivelle',enigme:'ss_manivelles'});
  c.interactif({id:'ss_crank_g',x:30.6,y:1.1,z:-26.1,w:.5,hh:.6,d:.4,texte:'Tourner la manivelle gauche',maintenir:true,enigme:'ss_manivelles',visible:false});
  c.interactif({id:'ss_crank_d',x:35.4,y:1.1,z:-26.1,w:.5,hh:.6,d:.4,texte:'Tourner la manivelle droite',maintenir:true,enigme:'ss_manivelles',visible:false});
  c.boite(29.8,-26.45,1.6,.5,{h:.7,mat:'metal_peint'}); c.boite(34.6,-26.45,1.6,.5,{h:.7,mat:'metal_peint'});
  c.deco({modele:'bureau',x:36.6,z:-17,rot:PI/2,col:true});
  c.note({id:'ss_n_machines',x:36.6,y:.82,z:-17,modele:'dossier',titre:'Consignes de la salle des machines',contenu:T_MACHINES,opts:{style:'dossier'}});
  c.cachette({type:'casier',x:37.6,z:-15.3,rot:PI/2});
  c.deco({modele:'caisse',x:29,z:-15.2,col:true});
  c.repere('ss_machines',33,-21,0);

  /* ---------------- LE TUNNEL DE LA CHAUFFERIE (fuite) ---------------- */
  const tun={sol:'beton',mur:'brique',plafond:'beton',h:3.1,lumiere:false};
  c.couloir(4,-28.1,38,-28.1,3,Object.assign({},tun,{bouts:['o'],ouvertures:[{cote:'n',a:29,l:2.6,h:2.7}]}));
  c.salle(1,-29.6,3,15.1,Object.assign({},tun,{ouvertures:[{cote:'e',a:1.5,l:2.7,h:2.8},{cote:'o',a:13.6,l:2.7,h:2.8}]}));
  c.couloir(-28,-16,1,-16,3,Object.assign({},tun,{ouvertures:[{cote:'n',a:10,l:1.4,h:2.2},{cote:'n',a:18,l:1.4,h:2.2}]}));
  c.salle(-31,-29.6,3,15.1,Object.assign({},tun,{ouvertures:[{cote:'e',a:13.6,l:2.7,h:2.8},{cote:'o',a:1.5,l:2.7,h:2.8}]}));
  c.couloir(-38,-28.1,-31,-28.1,3,Object.assign({},tun,{bouts:['e']}));
  c.salle(-20,-14.5,12,4.9,{h:2.8,sol:'beton',mur:'mur_hopital',plafond:'dalles',lumiere:false,ouvertures:[{cote:'s',a:2,l:1.4,h:2.2},{cote:'s',a:10,l:1.4,h:2.2}]});
  /* lumières d'alarme (rouges) et quelques blanches mourantes */
  [[36,-28.1],[29,-28.1],[22,-28.1],[15,-28.1],[8,-28.1],[2.5,-26],[2.5,-20],[-3,-16],[-10,-16],[-17,-16],[-24,-16],[-29.5,-20],[-29.5,-26],[-34,-28.1]].forEach(([x,z],i)=>
   c.lumiere({id:'ss_l_t'+i,x,y:3.02,z,type:'applique',coul:'#ff2412',int:.85,portee:8,clig:.18,flag:'ss_alarme'}));
  [[12,-28.1],[-6,-16],[-29.5,-23]].forEach(([x,z],i)=>c.lumiere({id:'ss_l_tb'+i,x,y:3.04,z,type:'neon',coul:'#f0f4ff',int:.8,portee:8,clig:.8,flag:'ss_alarme'}));
  [[-17,-12],[-11,-12]].forEach(([x,z],i)=>c.lumiere({id:'ss_l_de'+i,x,y:2.74,z,type:'ampoule',coul:'#ff6a3a',int:.5,portee:6,clig:.6,flag:'ss_alarme'}));
  c.lumiere({id:'ss_l_jour',x:-37.4,y:2,z:-28.1,type:'aucun',coul:'#ffd7ae',int:1.3,portee:9,clig:0,flag:'ss_alarme'});
  /* obstacles : caisses, tuyaux tombés, brancard */
  c.deco({modele:'caisse',x:29.4,z:-27.25,col:true}); c.deco({modele:'caisse',x:30.6,z:-27.3,col:true,rot:.15});
  c.boite(24.2,-29.45,1.6,1,{h:.55,mat:'rouille'}); c.deco({modele:'caisse',x:18.6,z:-27.2,col:true,rot:.4});
  c.boite(12.4,-29.45,1.5,1.05,{h:1,mat:'bois'}); c.deco({modele:'brancard',x:7.6,z:-27.4,rot:PI/2+.25,col:true});
  c.deco({modele:'brancard',x:2.7,z:-21,rot:.3,col:true}); c.boite(-2.5,-17.35,1.4,1,{h:.6,mat:'rouille'}); c.deco({modele:'caisse',x:-22,z:-15.25,col:true});
  c.deco({modele:'caisse',x:-29.8,z:-25.2,col:true,rot:.5});
  c.porte({id:'ss_coupefeu',x:-14,z:-16,axe:'z',l:2.7,h:2.4,type:'metal',ouvert:true,verrou:{bloque:1},texte:'La porte coupe-feu s’est refermée : bloquée. Passez par le dépôt !',docteur:false});
  c.porte({id:'ss_sortie',x:-34.5,z:-28.1,axe:'z',l:2.7,h:2.6,type:'grille',verrou:{bloque:1},texte:'La grille de sortie. Elle ne se lève qu’en tenant le treuil.',docteur:false});
  c.interactif({id:'ss_treuil',x:-33.2,y:1.15,z:-26.85,modele:'levier',rot:PI,texte:'Tenir le treuil de la grille',maintenir:true});
  c.declencheur({id:'ss_t_sortie',x:-38,z:-29.45,w:2.75,d:2.7,une_fois:false,bots:true,quand:(E,j)=>sortie(E,j)});
  c.declencheur({id:'ss_t_eb1',x:24,z:-29.5,w:1.4,d:2.8,quand:(E,j)=>eboulement(E,j)});
  c.declencheur({id:'ss_t_cf',x:-6,z:-17.4,w:3,d:2.8,quand:(E,j)=>coupeFeu(E,j)});
  c.fige({x:-19.2,z:-10.2,rot:PI*.75,flag:'ss_fig_tunnel',portee:2.2}); c.fige({x:-15.8,z:-10.1,rot:PI,flag:'ss_fig_tunnel',portee:2});
  c.deco({modele:'etagere',x:-14,z:-10.2,rot:0,col:true}); c.deco({modele:'caisse',x:-16,z:-13.4,col:true}); c.deco({modele:'caisse',x:-12.2,z:-13.6,col:true,rot:.3});
  c.cachette({type:'casier',x:-19.6,z:-10.4,rot:-PI/2}); c.cachette({type:'casier',x:-28.4,z:-21,rot:PI/2});
  [['NE TE RETOURNE PAS',-29.5,-18.9,'e',-30.84],['IL COURT PLUS VITE QUE TOI',12,-26.76,'s'],['RESTE AVEC NOUS',-20,-14.66,'s'],['SORTEZ',-36,-26.76,'s']].forEach(([t,x,z,f,xx])=>
   c.decal({x:xx??x,y:1.7,z,face:f,w:Math.max(1.2,t.length*.17),h:.5,texte:t,coul:'#6a0606',flag:'ss_alarme'}));
  c.decal({x:-14,y:.02,z:-16,face:'sol',w:2,h:2,tex:'sang',coul:'#300404',flag:'ss_alarme'});
  c.repere('ss_tunnel',20,-28.1,PI/2); c.repere('ss_depot',-14,-12,PI/2); c.repere('ss_treuil',-32.4,-28,PI/2);

  /* ---------------- DEHORS : LA COUR DU CHARBON, À L'AUBE ---------------- */
  c.sol(24,12,16,18,'terre');
  c.boite(24,12,6.5,.3,{h:4.6,mat:'brique'}); c.boite(33.5,12,6.5,.3,{h:4.6,mat:'brique'}); c.boite(24,29.7,16,.3,{h:1.1,mat:'brique'}); c.boite(24,12.3,.3,17.4,{h:4.6,mat:'brique'}); c.boite(39.7,12.3,.3,17.4,{h:1.2,mat:'brique'});
  c.salle(30.5,12.3,3,3.7,{h:3,sol:'beton',mur:'beton',plafond:'beton',lumiere:false,sansMur:['n']});
  c.porte({id:'ss_bouche',x:32,z:16,axe:'x',l:2.7,h:2.6,type:'grille',verrou:{bloque:1},texte:'La grille du tunnel. Fermée. Et c’est très bien comme ça.',docteur:false});
  c.lumiere({id:'ss_l_aube',x:33,y:7,z:23,type:'aucun',coul:'#ffd2a8',int:2.2,portee:30,clig:0,flag:'ss_aube'});
  c.deco({modele:'caisse',x:26,z:27.8,col:true}); c.deco({modele:'caisse',x:26.9,z:28.2,col:true,rot:.4}); c.deco({modele:'chariot',x:37.5,z:14.5,rot:.8});
  c.repere('ss_aube',32,21,PI);

  /* ---------------- le Docteur : points de patrouille ---------------- */
  c.patrouille(PATR);

  /* ================================================================================================
     LES ÉNIGMES
     ================================================================================================ */
  /* 1. Le casier de Lucien (pendule arrêtée) */
  c.enigme({id:'ss_casier',nom:'Le casier de Lucien',etat:{},
   solution:()=>D.codeCasier+' (la pendule du vestiaire est arrêtée sur '+D.heure+')',
   interagir(E,j,cible,a){ if(E.etat.ok){ E.message(j,'Le casier est ouvert.'); return; } if(a.v==null) return;
    if(String(a.v)===D.codeCasier){ E.etat.ok=1; E.son('verrou',19.6,22.3,1); E.objet('ss_uv_casier',true); E.objet('ss_piles_casier',true); E.objet('ss_cadenas7',false);
     E.message(null,'Le cadenas tombe. Dans le casier de Lucien : une lampe à ultraviolets et des piles neuves.','#ffd166'); }
    else { E.etat.n=(E.etat.n||0)+1; E.refuser(j,'Le cadenas ne bouge pas.'); E.bruit(19.6,22.3,5); } },
   resolue:e=>!!e.ok});

  /* 2. Les vannes de la chaudière */
  const pression=pos=>[0,1,2].map(g=>D.vB[g]+D.vM[g].reduce((s,m,v)=>s+m*pos[v],0));
  D.pression=pression;
  c.enigme({id:'ss_vannes',nom:'Les vannes de la chaudière',etat:{pos:D.vIni.slice(),t:0},
   solution:()=>CIRCUITS.map((k,i)=>k.n+' '+D.vSol[i]).join(', ')+' (crans d’ouverture ; cibles '+D.vT.join('/')+' bars)',
   interagir(E,j,cible,a){ if(E.etat.ok){ E.message(j,'La chaudière ronronne. Les trois aiguilles restent dans le rouge.'); return; }
    if(a.v==null) return; const v=+String(cible.id).slice(-1), p=E.etat.pos, np=borne(p[v]+(+a.v===0?1:-1),0,5);
    if(np===p[v]){ E.refuser(j,+a.v===0?'La vanne est ouverte à fond.':'La vanne est fermée à fond.'); return; }
    p[v]=np; const vx=-27+v*2.5; E.son('grince',vx,4.5,.7); E.son('ss_vapeur',vx,4.6,.35);
    const pr=pression(p); pr.forEach((x,g)=>{ if(x>12){ const gx=-27+g*2.5; E.son('ss_vapeur',gx,4.6,1.4); E.son('alerte',gx,4.6,.4); E.bruit(gx,4.6,16);
      for(const o of E.joueurs()) if(H(o.x-E.ox-gx,o.z-E.oz-4.6)<3) E.blesser(o,8,4);
      E.message(null,'La soupape du circuit '+CIRCUITS[g].n+' crache un jet de vapeur brûlante ! (au-dessus de 12 bars)','#ff9b6b'); } }); },
   avancer(E,dt){ if(E.etat.ok) return; const pr=pression(E.etat.pos);
    if(pr.every((x,g)=>x===D.vT[g])){ E.etat.t+=dt; if(E.etat.t>=1){ E.etat.ok=1; E.son('ss_vapeur',-29.5,12,1.6); E.son('gong',-8,18.8,.8); E.effet('secousse',.5);
      E.message(null,'Les trois aiguilles se figent dans le rouge. La chaudière soupire… et, au loin, un sas se déverrouille.','#ffd166');
      E.objectif('Le sas est ouvert : trouvez de quoi relancer le groupe électrogène'); } }
    else E.etat.t=0; },
   resolue:e=>!!e.ok});

  /* 3. Le groupe électrogène (carburant, ordre des interrupteurs, starter + lanceur) */
  c.enigme({id:'ss_groupe',nom:'Le groupe électrogène',etat:{carb:0,seq:[],k7:0,cale:0,t:0,tf:0,ok:0},
   solution:()=>'jerrican (soute) dans le réservoir ; interrupteurs '+D.ordreGE.map(k=>ROM[k]).join(' → ')+' ; tenir le starter (ou le caler) ET tirer le lanceur 2,5 s',
   interagir(E,j,cible,a){ const e=E.etat, id=cible.id;
    if(id==='ss_magneto'){ if(!e.k7){ if(!E.a(j,'cassette_lucien')){ E.refuser(j,'Un magnétophone à bandes. Il n’y a pas de cassette dedans.'); return; } E.retirer(j,'cassette_lucien'); e.k7=1; E.objet('ss_n_k7',true); }
     cassetteLucien(E,j,D); return; }
    if(e.ok){ E.message(j,'Le groupe tourne. Le sous-sol a du courant.'); return; }
    if(id==='ss_ge_reservoir'){ if(e.carb){ E.message(j,'Le réservoir est plein.'); return; } if(!E.a(j,'jerrican')){ E.refuser(j,'Le réservoir est vide. Il faudrait du gasoil.'); return; }
     E.retirer(j,'jerrican'); e.carb=1; E.son('goutte',-1.6,5.2,1); E.son('ss_glouglou',-1.6,5.2,1); E.message(j,'Tu vides le jerrican dans le réservoir. L’odeur te prend à la gorge.','#ffd166'); return; }
    if(id.startsWith('ss_ge_i')){ const k=+id.slice(-1); if(e.seq.includes(k)){ E.message(j,'L’interrupteur '+ROM[k]+' est déjà armé.'); return; }
     if(D.ordreGE[e.seq.length]===k){ e.seq.push(k); E.son('clic',-4.7,1.3,1); E.son('ss_metal',-4.7,1.3,.25); if(e.seq.length===4) E.message(null,'Les quatre voyants du tableau s’allument.','#ffd166'); return; }
     e.seq=[]; E.son('ss_etincelle',-4.7,1.3,1.2); E.bruit(-4.7,1.3,12); E.blesser(j,10,8); E.effet('flash',.5,j); E.refuser(j,'Une gerbe d’étincelles ! Mauvais ordre : le tableau a sauté, tout est désarmé.'); return; }
    if(id==='ss_ge_cale'){ if(E.t<e.cale){ E.message(j,'La cale tient encore… pour l’instant.'); return; }
     if(!E.a(j,'cale')&&!E.a(j,'pied')){ E.refuser(j,'Il faudrait quelque chose pour coincer le starter : une cale, un pied-de-biche…'); return; }
     e.cale=r2(E.t+D.periodeGE[E.difficulte]); E.son('craque',-.8,4.4,.8); E.message(j,'Tu coinces le starter. Ça vibre : ça ne tiendra pas longtemps. Le lanceur, vite !','#ffd166'); return; } },
   avancer(E,dt){ const e=E.etat; if(e.ok) return; const L=E.tenants('ss_ge_lanceur'), S=E.tenants('ss_ge_starter').length>0||E.t<e.cale;
    if(e.cale&&E.t>=e.cale&&e.cale>0){ e.cale=0; E.son('pose',-.8,4.4,1); E.message(null,'La cale saute avec un claquement sec.',''); }
    if(!L.length){ if(e.t) e.t=0; if(e.tf) e.tf=0; e.mL=0; return; }
    if(E.t>=(e.br||0)){ e.br=r2(E.t+.7); E.son('ss_lanceur',-4.25,5.2,1); E.bruit(-4.25,5.2,17); }
    if(!e.carb){ if(!e.mL){ e.mL=1; E.message(L[0],'Le lanceur tourne dans le vide : pas une goutte de carburant.'); } return; }
    if(e.seq.length<4){ if(!e.mL){ e.mL=1; E.message(L[0],'Le moteur ne répond pas : le tableau n’est pas armé.'); } return; }
    if(S){ e.t+=dt; if(e.t>=2.5){ e.ok=1; } }
    else { e.tf+=dt; if(e.tf>=1.6){ e.tf=0; E.son('ss_toux',-2.5,5.2,1); E.message(null,'Le moteur tousse, crache… et cale. Il faut tenir le starter tiré en même temps !','#ffb36b'); } } },
   aideBot(E,bot){ const e=E.etat; if(e.ok||!e.carb||e.seq.length<4) return null; const hl=E.tenants('ss_ge_lanceur').some(x=>!x.bot), hs=E.tenants('ss_ge_starter').some(x=>!x.bot);
    if(hl&&!hs) return {tenir:'ss_ge_starter'}; if(hs&&!hl) return {tenir:'ss_ge_lanceur'};
    if(E.joueurs().some(x=>!x.bot&&E.dans(x,-6.8,1,8,7))) return {tenir:'ss_ge_starter',dire:'Je tiens le starter ! Tire le lanceur !'}; return null; },
   resolue:e=>!!e.ok});

  /* 4. La formule (réactifs à verser dans l'ordre) → solution de rupture (cadenas de la cage) */
  c.enigme({id:'ss_formule',nom:'La solution de rupture',etat:{seq:[],n:0},
   solution:()=>D.etapes.map(([n,k])=>k+'× '+COULEURS[D.coulDe[n]].n).join(', ')+' puis chauffer',
   interagir(E,j,cible,a){ const e=E.etat, id=cible.id;
    if(e.ok&&id!=='ss_cornue'){ E.message(j,'Inutile : la solution est prête.'); return; }
    if(id.startsWith('ss_flacon')){ const k=+id.slice(-1); if(e.seq.length>=14){ E.refuser(j,'La cornue est pleine. Vide-la.'); return; } e.seq.push(k); E.son('goutte',36.9,-7.4,1); E.message(j,'Une mesure de liquide '+COULEURS[k].n+' (total : '+e.seq.length+').','#cfe8ff'); return; }
    if(id==='ss_cornue'){ if(a.v==null) return; if(e.ok){ E.message(j,'La cornue est vide et encore tiède.'); return; }
     if(+a.v===1){ e.seq=[]; E.son('pose',36.9,-7.4,1); E.message(j,'Tu vides la cornue dans l’évier.'); return; }
     if(!e.seq.length){ E.refuser(j,'La cornue est vide.'); return; }
     if(e.seq.length===D.seqF.length&&e.seq.every((x,i)=>x===D.seqF[i])){ e.ok=1; e.seq=[]; E.donner(j,'acide'); E.son('ss_bulles',36.9,-7.4,1.2);
      E.message(null,'Le mélange vire au noir et se met à fumer. La solution de rupture est prête.','#ffd166'); return; }
     e.seq=[]; e.n++; E.son('ss_bulles',36.9,-7.4,1); E.son('souffleCourt',36.9,-7.4,1); E.bruit(36.9,-7.4,10);
     for(const o of E.joueurs()) if(E.dans(o,28,-14,10,12)){ E.blesser(o,6,20); E.hallucination(o,'sang'); }
     E.message(null,'Le mélange vire au vert bilieux et crache une fumée âcre ! Mauvaise formule.','#ff9b6b'); } },
   resolue:e=>!!e.ok});

  /* 5. Le coffre du Dr Vasseur (portraits à l'UV + dates des fiches) */
  c.enigme({id:'ss_coffre',nom:'Le coffre du Dr Vasseur',etat:{n:0},
   solution:()=>D.codeCoffre+' ('+D.sujets.slice().sort((a,b)=>a.jour-b.jour).map(s=>s.nom.split(' ')[0]+' '+s.chiffre).join(', ')+')',
   interagir(E,j,cible,a){ const e=E.etat; if(e.ok) return; if(a.v==null) return;
    if(String(a.v)===D.codeCoffre){ e.ok=1; E.objet('ss_coffre',false); E.objet('ss_manivelle_coffre',true); E.objet('ss_n_bande',true); E.son('verrou',37.2,3,1); E.son('ss_metal',37.2,3,.8);
     E.message(null,'Le coffre s’ouvre. Une manivelle en fonte… et une bande magnétique qui se met à tourner toute seule.','#ffd166'); frayeurCoffre(E,j); }
    else { e.n++; E.refuser(j,'La molette claque. Mauvais code.'); E.bruit(37.2,3,6); if(e.n%3===0) E.hallucination(j,'chuchote'); } },
   resolue:e=>!!e.ok});

  /* 6. La vitre de la cellule 13 (un lit le code, l'autre le tape) */
  c.enigme({id:'ss_vitre',nom:'Le code de la cellule 13',etat:{code:'',prochain:0,per:30,n:0},
   solution:e=>'code actuel : '+(e.code||'?')+' (change toutes les '+(e.per||30)+' s, affiché derrière la vitre de la cellule 13)',
   interagir(E,j,cible,a){ const e=E.etat; if(e.ok||a.v==null) return;
    if(!E.flag('ss_courant')){ E.refuser(j,'Le digicode est éteint.'); return; }
    if(String(a.v)===e.code){ e.ok=1; E.son('bon',34.1,-13.8,1); E.message(null,'Le digicode émet un long bip. La porte de la salle des machines se déverrouille.','#ffd166'); E.objectif('Trouvez les deux manivelles et ouvrez la grille du tunnel'); return; }
    e.n++; E.refuser(j,'ERREUR. L’écran de la cellule se brouille : nouveau code.'); E.son('alerte',34.1,-13.8,.5); E.bruit(34.1,-13.8,10); e.prochain=0; },
   avancer(E,dt){ const e=E.etat; if(e.ok) return; e.per=D.periodeVitre[E.difficulte]??30;
    if(!e.code||E.t>=e.prochain){ let nv; do nv=String(Math.floor(Math.random()*10000)).padStart(4,'0'); while(nv===e.code); e.code=nv; e.prochain=r2(E.t+e.per); e.k=(e.k||0)+1; } },
   aideBot(E,bot){ if(E.etat.ok||!E.flag('ss_courant')) return null; if(E.joueurs().some(x=>!x.bot&&E.dans(x,28,-14,10,12))) return {dire:'Il faut que quelqu’un lise le code derrière la vitre pendant que l’autre le tape !'}; return null; },
   resolue:e=>!!e.ok});

  /* 7. Les deux manivelles (final coopératif) */
  c.enigme({id:'ss_manivelles',nom:'La grille du tunnel',etat:{g:0,d:0,p:0},
   solution:()=>'une manivelle dans chaque treuil (cage + coffre), puis les tourner EN MÊME TEMPS (seul : très lentement)',
   interagir(E,j,cible,a){ const e=E.etat, id=cible.id; if(e.ok) return;
    if(id==='ss_socle_g'||id==='ss_socle_d'){ const s=id.slice(-1); if(e[s]) return; if(!E.a(j,'manivelle')){ E.refuser(j,'Un axe carré, nu. Il manque une manivelle.'); return; }
     E.retirer(j,'manivelle'); e[s]=1; E.objet(id,false); E.objet('ss_crank_'+s,true); E.son('ss_metal',s==='g'?30.6:35.4,-26.2,1);
     E.message(null,e.g&&e.d?'Les deux manivelles sont en place. Maintenant : ensemble !':'La manivelle s’emboîte avec un claquement. Il en faut une autre, de l’autre côté.','#ffd166'); } },
   avancer(E,dt){ const e=E.etat; if(e.ok) return; const g=E.tenants('ss_crank_g').length>0, d=E.tenants('ss_crank_d').length>0, av=e.p;
    if(e.g&&e.d&&g&&d) e.p=Math.min(1,e.p+dt/5); else if(e.g&&e.d&&(g||d)){ e.p=Math.min(1,e.p+dt/26); e.ts=(e.ts||0)+dt; if(!e.mS&&e.ts>3){ e.mS=1; E.message(null,'Seul, le cliquet n’accroche qu’un cran sur deux… la grille monte à peine. À deux, ce serait bien plus rapide.','#ffb36b'); } }
    else { e.p=Math.max(0,e.p-dt/14); e.ts=0; }
    if((g||d)&&E.t>=(e.br||0)){ e.br=r2(E.t+.8); E.son('ss_cliquet',33,-25.8,1); E.bruit(33,-25.8,14); }
    if(e.p>=1) e.ok=1; },
   aideBot(E,bot){ const e=E.etat; if(e.ok||!(e.g&&e.d)) return null; const hg=E.tenants('ss_crank_g').some(x=>!x.bot), hd=E.tenants('ss_crank_d').some(x=>!x.bot);
    if(hg&&!hd) return {tenir:'ss_crank_d'}; if(hd&&!hg) return {tenir:'ss_crank_g'}; if(E.joueurs().some(x=>!x.bot&&E.dans(x,28,-26.6,10,12.6))) return {tenir:'ss_crank_d',dire:'Je prends la droite. Tourne en même temps que moi !'}; return null; },
   resolue:e=>!!e.ok});
 },
 demarrer(E){ const Dif=E.D; if(VD0[E.difficulte]!=null) Dif.vitDoc=VD0[E.difficulte]; ST.w=null; },
 avancer(E,dt){ scriptHote(E,dt); },
 preparer(R){ visuels(R); },
 rendu(R,dt){ animer(R,dt); }
});

/* ================================================================================================
   CÔTÉ HÔTE : événements scriptés, rythme, poursuite, sortie
   ================================================================================================ */
const ST={w:null,eau:{},tr:{held:0,lache:-99,br:0},def:0};
const sauves=E=>E.flag('ss_sauves')||[];
function dedans(E,j){ const X=j.x-E.ox, Z=j.z-E.oz; return X>=-40&&X<=40&&Z>=-30&&Z<=30; }
function tous_en_bas(E){ return E.joueurs().filter(j=>!j.bot).every(j=>dedans(E,j)); }

function arrivee(E,j){ if(E.flag('ss_entre')) return; E.flag('ss_entre',E.t);
 E.objectif('Explorez le sous-sol : trouvez comment ouvrir le sas');
 const calme=[75,50,32][E.difficulte]??50;
 if(tous_en_bas(E)&&E.docteur.etat()!=='poursuite'){ E.docteur.activer(false); E.flag('ss_calme',r2(E.t+calme)); } else E.flag('ss_calme',r2(E.t+calme));
 E.apres(2.6,E2=>{ E2.son('claque',0,28.7,1.4); E2.effet('ss_porte_haut',1); E2.effet('secousse',.4); });
 E.apres(3.6,E2=>{ E2.lumiere('ss_l_palier',0); E2.son('ss_ampoule',0,24,1); E2.effet('flash',.35); E2.sousTitre('… treize marches… on vous a comptés…','???',4.5); });
 E.apres(11,E2=>E2.lumiere('ss_l_palier',1)); }
function retourDocteur(E){ E.flag('ss_docrev',1); if(!tous_en_bas(E)&&E.docteur.actif()) return; E.docteur.activer(true);
 const pl=E.joueurs(); let best=null, cands=[];
 for(const [x,z] of PATR){ const d=Math.min(...pl.map(j=>H(j.x-E.ox-x,j.z-E.oz-z)),99); if(d>=14&&d<=34) cands.push([x,z]); if(!best||d>best[2]) best=[x,z,d]; }
 const p=cands.length?cands[Math.floor(Math.random()*cands.length)]:best; if(p) E.docteur.apparaitre(p[0],p[1]);
 E.sousTitre('Une porte claque, très loin dans le sous-sol. Puis des pas. Lents. Réguliers.','',5); if(p) E.son('claque',p[0],p[1],1.5); }
function frayeurFour(E,j){ const x=-29.5, z=12.5;
 E.son('ss_four',x,z,1.2); E.effet('ss_four',1);
 [0,.45,.9,1.5].forEach((t,i)=>E.apres(t+.3,E2=>{ E2.son('frappe',x,z,i===3?1.3:.8); if(i===3){ E2.flag('ss_main_four',1); E2.effet('secousse',.5,j); E2.sousTitre('Quelque chose frappe contre la porte du four. De l’intérieur.','',4,j); } }));
 E.blesser(j,0,8); }
function frayeurSoute(E,j){ if(E.flag('ss_fig_charbon')) return; E.lumiere('ss_l_soute',0); E.son('ss_effondre',-36,-3,.7); E.son('souffleCourt',-33,2,1);
 E.flag('ss_fig_charbon',1); E.sousTitre('Le tas de charbon a bougé. Ce n’était pas du charbon.','',4.5,j); E.hallucination(j,'pas');
 E.objectif('Un jerrican de gasoil : il faut maintenant le groupe électrogène, derrière le sas');
 E.apres(22,E2=>E2.lumiere('ss_l_soute',1)); }
function frayeurGalerie(E,j){ E.flag('ss_fig_eau',1); E.effet('ss_fauteuil',1); E.son('grince',-16,-8,1);
 E.apres(2.2,E2=>{ E2.son('ss_eau',j.x-E2.ox+1.2,j.z-E2.oz+1.5,1.3); E2.son('pasDerriere',j.x-E2.ox,j.z-E2.oz+2,1); E2.effet('secousse',.35,j); E2.sousTitre('Quelque chose t’a frôlé la cheville, sous l’eau.','',4,j); }); }
function frayeurCuve(E,j){ const k=E.donnees.cuvePeur, x=[19,22,25,19,22,25][k], z=k<3?-11:-5;
 E.flag('ss_cuve_fele',1); E.effet('ss_cuve',k); E.son('frappe',x,z,1.4); E.son('ss_verre',x,z,1.2); E.son('ss_bulles',x,z,1); E.jumpscare(j,'fige'); E.blesser(j,0,12); }
function frayeurCoffre(E,j){ const ids=BLANCHES_LABO;
 E.apres(.8,E2=>{ ids.forEach(id=>E2.lumiere(id,0)); E2.son('courant',33,0,.8); E2.effet('ss_noirlabo',1); });
 VASSEUR.forEach((t,i)=>E.apres(1.6+i*5.2,E2=>E2.sousTitre(t,'Dr Vasseur (bande)',5)));
 E.apres(5.5,E2=>{ for(const k of [0,1,4]) E2.porte('ss_cage_'+k,{ouvert:true}); E2.son('grille',22,5,1.2); E2.son('rire',22,6,.8); E2.flag('ss_fig_cages',1); });
 E.apres(7.5,E2=>{ ids.forEach(id=>E2.lumiere(id,1)); E2.effet('flash',.25); E2.message(null,'La lumière revient. Les cages sont ouvertes.','#ff9b9b'); });
 if(E.docteur.actif()) E.apres(10,E2=>E2.docteur.alerter(33,1)); }
function cassetteLucien(E,j,D){ const qui='Lucien (cassette)';
 const L=['Bon. Lucien Brard, électricien. Cassette pour les nouveaux, parce que personne ne lit les feuilles.',
  'Le groupe G-2. Le plein d’abord. Ensuite le tableau : les deux premiers interrupteurs, c’est écrit dessus.',
  'Le troisième, c’est l’interrupteur '+ROM[D.ordreGE[2]]+'. Le quatrième et dernier, le '+ROM[D.ordreGE[3]]+'. Pas l’inverse, sinon tout saute.',
  'Après, il faut être deux : un qui tient le starter, l’autre qui tire le lanceur. Seul, on peut caler le starter avec un bout de bois, mais ça ne tient pas.',
  '… Et si vous entendez marcher dans les galeries pendant que le moteur tousse, ne vous retournez pas. Ce n’est pas un agent.',
  'Il ne fait pas de bruit quand il marche. Seulement quand il s’arrête.'];
 E.son('cassette',-6.3,6.4,1); L.forEach((t,i)=>E.apres(.6+i*4.6,E2=>E2.sousTitre(t,qui,4.8))); }
function cadenasCage(E,j){ if(E.porteOuverte('ss_cage_2')){ E.message(j,'La cage est ouverte.'); return; }
 if(!E.a(j,'acide')){ E.refuser(j,'Un cadenas soudé par la rouille. Ni clé ni pied-de-biche n’en viendront à bout. Il faudrait le dissoudre.'); return; }
 E.retirer(j,'acide'); E.objet('ss_cadenas',false); E.flag('ss_cage2',1); E.porte('ss_cage_2',{ouvert:true}); E.son('ss_bulles',23.85,5.1,1); E.son('grille',23.85,5.2,1);
 E.message(null,'La solution ronge le cadenas en sifflant. Il tombe en morceaux, et la grille de la cage remonte.','#ffd166'); }

/* allumage du sous-sol quand le groupe démarre */
function allumer(E){ E.flag('ss_courant',1); E.flag('ss_allume',E.t); E.son('ss_moteur',-2.5,5.2,1.4); E.son('courant',-2.5,5.2,1); E.effet('secousse',.4);
 E.message(null,'Le groupe démarre dans un vacarme de pistons. Les néons des galeries s’allument, un par un…','#ffe08a');
 E.objectif('Le laboratoire a du courant : percez les secrets du Dr Vasseur'); E.bruit(-2.5,5.2,30); }
function allumage(E){ const t0=E.flag('ss_allume'), n=Math.floor((E.t-t0)/.45), deja=E.flag('ss_allume_n')||0;
 for(let i=deja;i<Math.min(ALLUMAGE.length,n+1);i++){ E.lumiere(ALLUMAGE[i],1); }
 if(n+1>deja) E.flag('ss_allume_n',Math.min(ALLUMAGE.length,n+1));
 if(n>=ALLUMAGE.length+1){ E.flag('ss_allume_fin',1);
  const d=E.W.doc; if(!['poursuite','fouille'].includes(d.et)){ E.docteur.activer(true); E.docteur.apparaitre(13.6,-8); d.a=PI/2; d.pause=5; d.pt=null; d.et='patrouille';
   E.son('pasDoc',13.6,-8,1.3); E.sousTitre('Tout au bout de la galerie, sous le dernier néon, quelqu’un attend.','',5); } } }

/* la course-poursuite */
function debutChasse(E){ const Dif=E.D; E.flag('ss_chasse',E.t); E.flag('ss_alarme',1); E.flag('souffle',0); E.flag('ss_fig_eau',0); E.flag('ss_fig_charbon',0);
 [...BLANCHES_LABO,...BLANCHES_MA].forEach(id=>E.lumiere(id,0));
 E.objectif('FUYEZ ! Suivez le tunnel jusqu’à la sortie'); E.son('ss_alarme',33,-20,1.3); E.son('cri',33,-8,1.2); E.effet('secousse',1); E.effet('rouge',.6);
 E.message(null,'La grille se lève dans un fracas de chaînes… et un hurlement monte du laboratoire.','#ff6b6b');
 E.docteur.activer(true); E.docteur.apparaitre(33,-11); const c=cibleChasse(E); if(c) E.docteur.chasser(c);
 E.sousTitre('NE COUREZ PAS. JE VAIS VOUS SOIGNER.','Le Docteur',4); }
function cibleChasse(E){ const ss=sauves(E); let c=null, cs=1e9; for(const j of E.joueurs()){ if(ss.includes(j.id)||j.ca>=0||j.invincible) continue; const q=surRoute(j.x-E.ox,j.z-E.oz), s=q&&q.d<4?q.s:-5; const k=s+(j.bot?6:0); if(k<cs){ cs=k; c=j; } } return c; }
function poursuite(E,dt){ const W=E.W, d=W.doc, Dif=E.D, k=E.difficulte, t=E.t;
 if(!E.docteur.actif()) E.docteur.activer(true);
 const c=cibleChasse(E);
 if(c){ const dist=H(c.x-d.x,c.z-d.z), kk=borne(k,0,2);
  /* élastique : tout près, il va à peine moins vite qu'un joueur qui marche (plus vite en Cauchemar) ; loin, il fond sur vous */
  Dif.vitDoc=dist>12?[4,4.4,4.8][kk]:dist>6?[2.7,3,3.4][kk]:[1.9,2.2,2.5][kk];
  if(d.et==='recul') d.recul=Math.min(d.recul,[4,3,2.2][k]??3);
  if(d.et!=='recul'&&d.et!=='fouille'){ if(d.et!=='poursuite'){ d.et='poursuite'; d.ch=null; } d.cible=c.id; d.pp=[c.x,c.z]; d.tperdu=0; d.vuT=W.t; }
  /* trop loin et hors de vue : il « prend un raccourci » */
  if(dist>24&&t>=(ST.sautT||0)){ const q=surRoute(c.x-E.ox,c.z-E.oz); if(q&&q.d<4){ const vus=E.joueurs().some(j=>H(j.x-d.x,j.z-d.z)<18);
    if(!vus){ const p=pointRoute(q.s-11); d.x=p[0]+E.ox; d.z=p[1]+E.oz; d.ch=null; ST.sautT=t+6; E.son('claque',p[0],p[1],1); } } } }
 /* le treuil de la grille de sortie */
 const tr=ST.tr, tient=E.tenants('ss_treuil').length>0, lache=[3.2,2.6,2][k]??2.6;
 if(tient){ tr.held+=dt; if(tr.held>=1.2&&!E.porteOuverte('ss_sortie')){ E.porte('ss_sortie',{ouvert:true}); E.son('grille',-34.5,-28.1,1.2); E.message(null,'La grille de sortie se lève ! Passez, vite !','#ffd166'); } tr.lache=t;
  if(t>=tr.br){ tr.br=t+.6; E.son('ss_cliquet',-33.2,-26.9,1); E.bruit(-33.2,-26.9,12); } }
 else { tr.held=Math.max(0,tr.held-dt*2); if(E.porteOuverte('ss_sortie')&&t-tr.lache>lache){ E.porte('ss_sortie',{ouvert:false}); E.son('claque',-34.5,-28.1,1.4); } }
 /* éboulement n°1 : chute différée */
 const eb=E.flag('ss_eb1'); if(eb&&!E.flag('ss_eb1_ok')&&t>=eb){ E.flag('ss_eb1_ok',1); E.son('ss_effondre',30,-28,1.6); E.effet('secousse',1);
  for(const j of E.joueurs()) if(E.dans(j,28.3,-29.6,3.4,3)){ E.blesser(j,32,10); E.message(j,'Des blocs de béton s’écrasent sur toi !','#ff6b6b'); } }
 /* la sortie : quand plus aucun humain debout n'est à l'intérieur */
 const ss=sauves(E), humSauves=E.humains().filter(j=>ss.includes(j.id)), dedansDebout=E.humains().filter(j=>j.et===0&&!ss.includes(j.id));
 if(humSauves.length&&!dedansDebout.length) debutAube(E);
 if(!humSauves.length&&!dedansDebout.length&&!E.D.renait){ ST.def+=dt; if(ST.def>10) E.defaite('Le Docteur vous a rattrapés dans le tunnel.'); } else ST.def=0; }
function eboulement(E,j){ if(!E.flag('ss_chasse')||E.flag('ss_eb1')) return; E.flag('ss_eb1',r2(E.t+.9)); E.effet('ss_eboul',1); E.son('grondement',30,-28,1.4); E.son('craque',30,-27,1.2);
 E.message(null,'Le plafond craque au-dessus de la grille !','#ffb36b'); }
function coupeFeu(E,j){ if(!E.flag('ss_chasse')||E.flag('ss_cf')) return; E.flag('ss_cf',1); E.flag('ss_fig_tunnel',1);
 E.apres(.6,E2=>{ E2.porte('ss_coupefeu',{ouvert:false}); E2.son('claque',-14,-16,1.6); E2.son('ss_metal',-14,-16,1.2); E2.effet('secousse',.6);
  E2.message(null,'Une porte coupe-feu claque devant vous ! Passez par le dépôt, à droite !','#ff9b6b'); }); }
function sortie(E,j){ if(!E.flag('ss_chasse')||E.flag('ss_aube')) return; const ss=sauves(E); if(ss.includes(j.id)) return;
 E.flag('ss_sauves',[...ss,j.id]); const n=ss.length; E.teleporter(j,29.5+(n%4)*1.6,20.5+Math.floor(n/4),PI); E.effet('noir',1,j);
 if(!j.bot){ E.message(j,'Tu es dehors. L’air froid te brûle les poumons.','#ffe2b0'); E.sousTitre('Le ciel pâlit. Les autres… où sont les autres ?','',4,j); } }
function debutAube(E){ if(E.flag('ss_aube')) return; E.flag('ss_aube',E.t); E.porte('ss_sortie',{ouvert:false}); E.flag('souffle',0); E.flag('figes',0);
 ['ss_fig_tunnel','ss_fig_cages','ss_fig_eau','ss_fig_charbon'].forEach(f=>E.flag(f,0));
 const ss=sauves(E); let n=ss.length; for(const j of E.tous()) if(j.et<2&&!ss.includes(j.id)){ E.teleporter(j,29.5+(n%4)*1.6,20.5+Math.floor(n/4),PI); n++; }
 for(const j of E.tous()) if(j.et<2){ j.et=0; j.pv=Math.max(j.pv,60); j.relp=0; }
 E.objectif('Vous êtes dehors. Ne vous retournez pas.'); E.message(null,'Vous êtes dehors. Vivants.','#ffe2b0');
 placerDocAube(E); }
function placerDocAube(E){ const d=E.W.doc; E.docteur.activer(true); d.x=32+E.ox; d.z=13.5+E.oz; d.a=PI; d.et='recul'; d.recul=99; d.pause=99; d.ch=null; d.pt=null; d.vx=d.vz=0; }

function scriptHote(E,dt){ const W=E.W; if(ST.w!==W){ ST.w=W; ST.eau={}; ST.tr={held:0,lache:-99,br:0}; ST.def=0; ST.sautT=0; }
 const t=E.t, Dif=E.D, chasse=E.flag('ss_chasse'), aube=E.flag('ss_aube');
 if((!chasse||aube)&&VD0[W.d]!=null&&Dif.vitDoc!==VD0[W.d]) Dif.vitDoc=VD0[W.d];
 /* (Facile) un joueur mort qui se réveille à l'accueil est ramené en bas */
 if(E.flag('ss_entre')){ const rev=E.flag('ss_rev')||{}; let chg=false;
  for(const j of E.tous()){ if((j.morts||0)>(rev[j.id]||0)&&j.et===0){ rev[j.id]=j.morts; chg=true; if(!dedans(E,j)&&!aube){ if(chasse) E.teleporter(j,33,-21,0); else E.teleporter(j,0,23.5,0); E.message(j,'Tu te réveilles au pied d’un escalier, le crâne en feu…','#c8d8ff'); } } }
  if(chg) E.flag('ss_rev',{...rev}); }
 /* le calme du début, puis le retour du Docteur */
 const calme=E.flag('ss_calme'); if(calme&&!E.flag('ss_docrev')&&t>=calme) retourDocteur(E);
 /* l'eau : chaque pas s'entend */
 for(const j of E.joueurs()){ if(j.ca>=0) continue; const X=j.x-E.ox, Z=j.z-E.oz; if(!dansEau(X,Z)||j.vit<1.3||j.acc) continue; if(t>=(ST.eau[j.id]||0)){ ST.eau[j.id]=t+.55; E.bruit(X,Z,j.court?15:8); } }
 /* le courant */
 if(E.resolue('ss_groupe')&&!E.flag('ss_courant')) allumer(E);
 if(E.flag('ss_allume')&&!E.flag('ss_allume_fin')) allumage(E);
 /* la fuite */
 if(E.resolue('ss_manivelles')&&!chasse) debutChasse(E);
 if(chasse&&!aube) poursuite(E,dt);
 if(aube){ placerDocAube(E); if(t>=aube+12.5&&!E.flag('ss_fin')){ E.flag('ss_fin',1); E.victoire(); } } }

/* ================================================================================================
   LES SONS DU SOUS-SOL (synthétisés)
   ================================================================================================ */
PAV.sonDef('ss_vapeur',(A,t,v,o)=>{ A.bruit(t,1.1,4200,.6,.32*v,'highpass',o,.04); A.bruit(t,.9,1800,1,.12*v,'bandpass',o,.02); });
PAV.sonDef('ss_eau',(A,t,v,o)=>{ A.bruit(t,.18,900+Math.random()*500,1.2,.22*v,'bandpass',o,.01); A.osc(t+.02,.12,320+Math.random()*120,140,'sine',.05*v,.005,o); A.bruit(t+.08,.25,2600,2,.06*v,'bandpass',o,.02); });
PAV.sonDef('ss_moteur',(A,t,v,o)=>{ A.osc(t,1.15,46,44,'sawtooth',.06*v,.08,o); A.osc(t,1.15,92,90,'square',.012*v,.08,o); A.bruit(t,1.15,260,1,.14*v,'lowpass',o,.08); for(let i=0;i<8;i++) A.bruit(t+i*.14,.05,1400,3,.05*v,'bandpass',o,.003); });
PAV.sonDef('ss_lanceur',(A,t,v,o)=>{ const f=A.bruit(t,.45,300,2,.35*v,'bandpass',o,.02); f.frequency.exponentialRampToValueAtTime(2600,t+.4); A.osc(t+.3,.3,70,40,'sawtooth',.12*v,.01,o); });
PAV.sonDef('ss_toux',(A,t,v,o)=>{ for(let i=0;i<4;i++){ A.osc(t+i*.18,.14,60,35,'sawtooth',.2*v,.005,o); A.bruit(t+i*.18,.12,500,1,.3*v,'lowpass',o,.005); } });
PAV.sonDef('ss_etincelle',(A,t,v,o)=>{ for(let i=0;i<14;i++) A.bruit(t+Math.random()*.5,.03,5000+Math.random()*3000,2,.3*v,'highpass',o,.001); A.osc(t,.4,120,60,'square',.08*v,.003,o); });
PAV.sonDef('ss_alarme',(A,t,v,o)=>{ for(let i=0;i<2;i++){ A.osc(t+i*.75,.6,620,620,'square',.035*v,.02,o); A.osc(t+i*.75+.35,.35,480,480,'square',.035*v,.02,o); } });
PAV.sonDef('ss_effondre',(A,t,v,o)=>{ A.bruit(t,2.2,120,1,.9*v,'lowpass',o,.05); A.osc(t,1.2,45,25,'sine',.6*v,.01,o); for(let i=0;i<16;i++) A.bruit(t+.15+Math.random()*1.4,.08,800+Math.random()*2500,2,.25*v,'bandpass',o,.003); });
PAV.sonDef('ss_metal',(A,t,v,o)=>{ for(const [f,k] of [[180,1],[397,.6],[642,.4],[1210,.2]]) A.osc(t,1.6*k+.3,f,f*.98,'sine',.12*v*k,.002,o); A.bruit(t,.08,2000,1,.3*v,'bandpass',o,.001); });
PAV.sonDef('ss_cliquet',(A,t,v,o)=>{ for(let i=0;i<4;i++){ A.bruit(t+i*.12,.03,3200,4,.25*v,'bandpass',o,.001); A.osc(t+i*.12,.05,900,500,'square',.03*v,.001,o); } });
PAV.sonDef('ss_bulles',(A,t,v,o)=>{ for(let i=0;i<12;i++){ const f=300+Math.random()*700; A.osc(t+i*.09+Math.random()*.05,.08,f,f*2.2,'sine',.05*v,.005,o); } });
PAV.sonDef('ss_glouglou',(A,t,v,o)=>{ for(let i=0;i<9;i++){ const f=180+Math.random()*120; A.osc(t+i*.22,.16,f,f*1.8,'sine',.08*v,.01,o); } });
PAV.sonDef('ss_verre',(A,t,v,o)=>{ A.bruit(t,.5,6000,1,.4*v,'highpass',o,.002); for(let i=0;i<6;i++) A.osc(t+Math.random()*.2,.4,2400+Math.random()*3000,1800,'sine',.03*v,.002,o); });
PAV.sonDef('ss_ampoule',(A,t,v,o)=>{ A.bruit(t,.06,3000,1,.6*v,'highpass',o,.001); for(let i=0;i<5;i++) A.osc(t+.06+i*.07,.15,3000+Math.random()*2500,2500,'sine',.03*v,.002,o); });
PAV.sonDef('ss_four',(A,t,v,o)=>{ const f=A.bruit(t,2.6,200,1,.7*v,'lowpass',o,.4); f.frequency.exponentialRampToValueAtTime(900,t+1.2); A.osc(t,2.4,38,55,'sawtooth',.08*v,.3,o); });
PAV.sonDef('ss_oiseau',(A,t,v,o)=>{ const n=2+Math.floor(Math.random()*4), f0=2400+Math.random()*1800; for(let i=0;i<n;i++) A.osc(t+i*.13,.09,f0*(1+Math.random()*.25),f0*1.4,'sine',.025*v,.01,o); });
PAV.sonDef('ss_vent',(A,t,v,o)=>{ const f=A.bruit(t,4,500,.5,.08*v,'bandpass',o,1.5); f.frequency.linearRampToValueAtTime(900,t+3); });

/* ================================================================================================
   CÔTÉ JOUEUR : décors fabriqués en three.js (chaudière, vannes, eau, cuves, cages…) et animations
   ================================================================================================ */
let CL=null;
PAV.effet('ss_porte_haut',()=>{ if(CL) CL.porteT=performance.now(); });
PAV.effet('ss_four',()=>{ if(CL) CL.fourT=performance.now(); });
PAV.effet('ss_fauteuil',()=>{ if(CL) CL.fautT=performance.now(); });
PAV.effet('ss_cuve',(R,k)=>{ if(CL){ CL.cuveT=performance.now(); CL.cuveK=k; } });
PAV.effet('ss_eboul',()=>{ if(CL&&!CL.ebT) CL.ebT=performance.now(); });
PAV.effet('ss_noirlabo',()=>{ if(CL) CL.noirT=performance.now(); });

function visuels(R){ const T=R.THREE, zi=R.M.zones.find(z=>z.id===SS); if(!zi) return; const D=zi.donnees||{};
 const root=new T.Group(); root.position.set(zi.ox,0,zi.oz); R.scene.add(root);
 CL={T,R,D,root,ox:zi.ox,oz:zi.oz,bob:0,sonT:{},vannes:[],aiguilles:[],ge:{},flacons:[],cuves:[],ebl:[],tw:0};
 const std=(c,r=.7,m=0,e=0,ei=1)=>new T.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:e,emissiveIntensity:ei});
 const B=(w,h,d,x,y,z,m,p=root)=>{ const o=new T.Mesh(new T.BoxGeometry(w,h,d),m); o.position.set(x,y,z); p.add(o); return o; };
 const C=(r1,r2,h,x,y,z,m,seg=14,p=root)=>{ const o=new T.Mesh(new T.CylinderGeometry(r1,r2,h,seg),m); o.position.set(x,y,z); p.add(o); return o; };
 const tex=(w,h,f)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); const t=new T.CanvasTexture(c); t.colorSpace=T.SRGBColorSpace; t.anisotropy=4; return t; };
 const rouille=R.mat('rouille')||std('#6a3a20',.85,.4), metal=R.mat('metal')||std('#8a9095',.4,.8), brique=R.mat('brique')||std('#6a3a2a',.9), beton=R.mat('beton')||std('#5a5a56',.9);
 const noir=std('#0d0c0b',.9), laiton=std('#a8873e',.35,.85);

 /* ---------- tuyaux (InstancedMesh) ---------- */
 const tubes=[]; const tube=(a,b,r)=>tubes.push([a,b,r]);
 for(const [y,z,r] of [[5.55,10,.16],[5.2,18,.12],[5.65,14.5,.22]]) tube([-37.9,y,z],[-20.1,y,z],r);
 for(const x of [-36,-30,-23]) tube([x,5.7,4.2],[x,5.7,23.3],.09);
 tube([-28,4.8,15],[-28,5.95,15],.34); tube([-31,4.5,13],[-31,5.95,13],.12); tube([-26.5,3,15],[-22.5,3,15],.14); tube([-22.5,3,15],[-22.5,3,4.5],.14); tube([-22.5,.4,4.45],[-22.5,3,4.45],.14);
 for(let v=0;v<3;v++){ const x=-27+v*2.5; tube([x,.25,4.42],[x,5.9,4.42],.075); }
 tube([-28,.45,4.42],[-21.6,.45,4.42],.1); tube([-37.9,2.6,4.35],[-33.8,2.6,4.35],.08);
 tube([-20,2.7,21.05],[14,2.7,21.05],.07); tube([-20,2.55,21.05],[14,2.55,21.05],.05);
 tube([-9.05,2.55,-6.8],[-9.05,2.55,13],.08); tube([-20,2.6,-9.05],[16,2.6,-9.05],.09); tube([-20,2.4,-9.05],[16,2.4,-9.05],.05);
 tube([4,2.85,-29.45],[38,2.85,-29.45],.12); tube([4,2.6,-29.45],[38,2.6,-29.45],.06); tube([-28,2.8,-17.35],[1,2.8,-17.35],.1); tube([-38,2.8,-29.45],[-31,2.8,-29.45],.1);
 tube([1.15,2.8,-29.6],[1.15,2.8,-14.5],.09); tube([-30.85,2.8,-29.6],[-30.85,2.8,-14.5],.09);
 tube([16.2,3.7,-13.8],[27.8,3.7,-13.8],.06); tube([28.2,3.7,-13.8],[37.8,3.7,-13.8],.06);
 { const geo=new T.CylinderGeometry(1,1,1,10), im=new T.InstancedMesh(geo,rouille,tubes.length), m4=new T.Matrix4(), q=new T.Quaternion(), up=new T.Vector3(0,1,0);
  tubes.forEach(([a,b,r],i)=>{ const A=new T.Vector3(...a), Bv=new T.Vector3(...b), dir=Bv.clone().sub(A), L=dir.length(); q.setFromUnitVectors(up,dir.normalize()); m4.compose(A.clone().add(Bv).multiplyScalar(.5),q,new T.Vector3(r,L,r)); im.setMatrixAt(i,m4); });
  im.receiveShadow=true; root.add(im); }

 /* ---------- la chaudière ---------- */
 { const g=new T.Group(); g.position.set(-29.5,0,15); root.add(g);
  B(6,1.3,5,0,.65,0,brique,g).receiveShadow=true;
  const corps=new T.Mesh(new T.CylinderGeometry(2.05,2.05,5.6,28),rouille); corps.rotation.z=PI/2; corps.position.y=3.2; corps.castShadow=true; corps.receiveShadow=true; g.add(corps);
  for(const x of [-2.4,-1.2,0,1.2,2.4]){ const b=new T.Mesh(new T.CylinderGeometry(2.1,2.1,.12,28),metal); b.rotation.z=PI/2; b.position.set(x,3.2,0); g.add(b); }
  for(const s of [-1,1]){ const f=new T.Mesh(new T.CylinderGeometry(2.08,2.08,.08,28),std('#2a1a12',.6,.6)); f.rotation.z=PI/2; f.position.set(s*2.84,3.2,0); g.add(f);
   for(let i=0;i<16;i++){ const a=i/16*TAU; C(.04,.04,.06,s*2.9,3.2+Math.sin(a)*1.85,Math.cos(a)*1.85,metal,6,g).rotation.z=PI/2; } }
  /* porte du four (face sud) */
  const pf=B(1.1,.85,.08,0,.6,-2.53,std('#1d1612',.6,.7),g); const gr=B(.8,.3,.02,0,.38,-2.58,std('#ff5a10',.6,0,'#ff4a08',1.6),g); CL.grilleFeu=gr;
  const hub=new T.Mesh(new T.CircleGeometry(.17,20),std('#ffb060',.4,0,'#ff6a10',1.2)); hub.position.set(0,.75,-2.58); hub.rotation.y=PI; g.add(hub); CL.hublot=hub;
  B(.9,.05,.05,0,1.05,-2.6,laiton,g);
  /* manomètres de la chaudière */
  for(const x of [-1.6,1.6]){ const m=new T.Mesh(new T.CircleGeometry(.18,24),std('#d8d0b8',.5)); m.position.set(x,3.6,-2.07); m.rotation.y=PI; g.add(m); }
  CL.chaudiere=g; }

 /* ---------- vannes et manomètres ---------- */
 for(let v=0;v<3;v++){ const x=-27+v*2.5, col=CIRCUITS[v].c, gg=new T.Group(); gg.position.set(x,1.25,4.62); root.add(gg);
  const pm=std(col,.55,.35); const roue=new T.Group(); gg.add(roue);
  const tor=new T.Mesh(new T.TorusGeometry(.22,.028,8,28),pm); roue.add(tor); for(let s=0;s<4;s++){ const sp=B(.42,.03,.03,0,0,0,pm,roue); sp.rotation.z=s*PI/4; }
  C(.05,.05,.12,0,0,-.06,metal,10,roue).rotation.x=PI/2; C(.07,.07,.3,0,0,-.16,metal,10,gg).rotation.x=PI/2;
  CL.vannes.push(roue);
  /* cadran */
  const T0=D.vT?.[v]??6, dial=tex(256,256,(c,w,h)=>{ c.fillStyle='#e6dfc8'; c.beginPath(); c.arc(128,128,124,0,TAU); c.fill(); const ang=val=>(-135+val/12*270-90)*PI/180;
   c.strokeStyle='#b0161a'; c.lineWidth=26; c.beginPath(); c.arc(128,128,92,ang(T0-.5),ang(T0+.5)); c.stroke();
   c.strokeStyle='#222'; c.lineWidth=3; c.beginPath(); c.arc(128,128,104,ang(0),ang(12)); c.stroke();
   c.fillStyle='#1a1a1a'; c.font='bold 22px Georgia'; c.textAlign='center'; c.textBaseline='middle';
   for(let i=0;i<=12;i++){ const a=ang(i); c.lineWidth=i%3?2:4; c.beginPath(); c.moveTo(128+Math.cos(a)*104,128+Math.sin(a)*104); c.lineTo(128+Math.cos(a)*(i%3?94:88),128+Math.sin(a)*(i%3?94:88)); c.stroke(); if(i%3===0) c.fillText(String(i),128+Math.cos(a)*70,128+Math.sin(a)*70); }
   c.font='bold 18px Georgia'; c.fillText('BARS',128,170); c.fillStyle=col; c.fillRect(78,192,100,22); c.fillStyle='#fff'; c.font='bold 15px sans-serif'; c.fillText(CIRCUITS[v].n.toUpperCase(),128,204);
   c.fillStyle='rgba(80,60,20,.25)'; c.beginPath(); c.arc(170,80,50,0,TAU); c.fill(); });
  const cad=new T.Mesh(new T.CircleGeometry(.23,32),new T.MeshStandardMaterial({map:dial,roughness:.4,emissive:'#3a3428',emissiveIntensity:.35})); cad.position.set(x,2.2,4.33); root.add(cad);
  const bez=new T.Mesh(new T.TorusGeometry(.235,.02,8,32),laiton); bez.position.set(x,2.2,4.33); root.add(bez);
  const piv=new T.Group(); piv.position.set(x,2.2,4.35); root.add(piv); const aig=B(.014,.19,.008,0,.08,0,std('#111',.4),piv); C(.02,.02,.02,0,0,.005,std('#111'),8,piv).rotation.x=PI/2;
  CL.aiguilles.push({piv,val:0}); }
 /* jet de vapeur devant la soute + fuites */
 { const sprite=tex(64,64,(c)=>{ const g=c.createRadialGradient(32,32,2,32,32,30); g.addColorStop(0,'rgba(255,255,255,.9)'); g.addColorStop(.5,'rgba(220,220,220,.35)'); g.addColorStop(1,'rgba(200,200,200,0)'); c.fillStyle=g; c.fillRect(0,0,64,64); });
  const mk=(n,src,taille,op)=>{ const g=new T.BufferGeometry(), p=new Float32Array(n*3), vie=new Float32Array(n); for(let i=0;i<n;i++){ vie[i]=Math.random(); } g.setAttribute('position',new T.BufferAttribute(p,3));
   const m=new T.PointsMaterial({size:taille,map:sprite,transparent:true,depthWrite:false,opacity:op,color:'#d8d4cc',sizeAttenuation:true}); const pts=new T.Points(g,m); pts.frustumCulled=false; root.add(pts); return {pts,p,vie,src,n}; };
  CL.vapeur=[mk(70,{x:-33,y:1.3,z:4.6,dx:.9,dy:.2,dz:.7,v:2.6},.7,.32),mk(40,{x:-30,y:5.5,z:14.5,dx:.1,dy:-.6,dz:.1,v:.6},1.1,.18),mk(40,{x:-24,y:5.3,z:18,dx:.2,dy:-.4,dz:.1,v:.5},1,.15),mk(50,{x:6,y:2.6,z:-9,dx:.1,dy:-.5,dz:.3,v:.5},.9,.16)];
  CL.sprite=sprite; }

 /* ---------- l'eau ---------- */
 { const N=128, data=new Uint8Array(N*N*4); for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const h=(u,v)=>Math.sin(u*TAU*3+Math.sin(v*TAU*2)*1.3)*.5+Math.sin(v*TAU*5+u*TAU)*.3+Math.sin((u+v)*TAU*7)*.15;
   const u=x/N, v=y/N, e=1/N, dx=(h(u+e,v)-h(u-e,v))*6, dy=(h(u,v+e)-h(u,v-e))*6, l=Math.hypot(dx,dy,1); const i=(y*N+x)*4; data[i]=(-dx/l*.5+.5)*255; data[i+1]=(-dy/l*.5+.5)*255; data[i+2]=(1/l*.5+.5)*255; data[i+3]=255; }
  const nm=new T.DataTexture(data,N,N); nm.wrapS=nm.wrapT=T.RepeatWrapping; nm.needsUpdate=true; nm.repeat.set(1,1);
  const me=new T.MeshStandardMaterial({color:'#17211c',roughness:.06,metalness:.55,transparent:true,opacity:.82,normalMap:nm,normalScale:new T.Vector2(.35,.35),depthWrite:false});
  CL.eau=me; CL.eauN=nm;
  for(const [a,b,c2,d] of EAU){ const w=c2-a, dd=d-b, m=new T.Mesh(new T.PlaneGeometry(w,dd),me); m.rotation.x=-PI/2; m.position.set(a+w/2,.07,b+dd/2); m.renderOrder=1; root.add(m); } }

 /* ---------- le groupe électrogène ---------- */
 { const g=new T.Group(); g.position.set(-2.5,0,5.2); root.add(g); const vert=std('#3c4a3e',.55,.45), sombre=std('#1c1e1c',.6,.5);
  B(3,.18,1.3,0,.09,0,sombre,g); const bloc=B(2.2,1,1.1,-.25,.68,0,vert,g); bloc.castShadow=true; B(.7,.9,1.2,1.2,.62,0,std('#2a3a5a',.5,.4),g);
  C(.32,.32,1.6,-.1,1.42,0,std('#6a5a2a',.5,.5),18,g).rotation.z=PI/2; C(.09,.09,.08,.9,1.6,0,laiton,10,g);
  for(let i=0;i<6;i++) B(.04,.5,1,-1.1+i*.16,.75,0,sombre,g);
  C(.06,.06,1.5,-.9,1.9,.3,rouille,10,g); C(.06,.06,1.4,-.9,2.6,1.0,rouille,10,g).rotation.x=PI/2;
  /* poignée du lanceur */
  const lan=new T.Group(); lan.position.set(-1.75,.95,0); g.add(lan); B(.08,.05,.25,0,0,0,std('#111',.6),lan); C(.006,.006,.3,.12,0,0,std('#888',.5),4,lan).rotation.z=PI/2; CL.ge.lanceur=lan;
  /* starter */
  const st=new T.Group(); st.position.set(1.15,1.05,-.78); g.add(st); B(.12,.2,.1,0,0,0,sombre,st); const bras=new T.Group(); bras.position.set(0,0,-.05); st.add(bras); C(.012,.012,.32,0,.14,0,metal,6,bras); const bout=new T.Mesh(new T.SphereGeometry(.035,8,6),std('#a01a14',.5)); bout.position.y=.3; bras.add(bout); bras.rotation.x=.5; CL.ge.starter=bras;
  CL.ge.cale=B(.16,.06,.08,1.4,.66,-.78,std('#6e5030',.8),g); CL.ge.cale.visible=false;
  CL.ge.g=g; CL.ge.bloc=bloc;
  /* tableau : 4 interrupteurs + voyants */
  const tb=new T.Group(); tb.position.set(-4.68,1.45,1.18); root.add(tb); B(2.6,1,.1,0,0,0,std('#4a5458',.6,.4),tb);
  CL.ge.inter=[]; CL.ge.voy=[]; for(let k=0;k<4;k++){ const x=-.82+k*.55, base=B(.14,.22,.04,x,0,.06,sombre,tb); const lev=new T.Group(); lev.position.set(x,0,.09); tb.add(lev); B(.03,.16,.03,0,.07,0,metal,lev); lev.rotation.x=.7; CL.ge.inter.push(lev);
   const vo=new T.Mesh(new T.SphereGeometry(.035,10,8),std('#3a0a0a',.4,0,'#000000')); vo.position.set(x,.3,.07); tb.add(vo); CL.ge.voy.push(vo);
   const lab=new T.Mesh(new T.PlaneGeometry(.2,.1),new T.MeshBasicMaterial({map:tex(64,32,(c)=>{ c.fillStyle='#ddd5b8'; c.fillRect(0,0,64,32); c.fillStyle='#111'; c.font='bold 22px Georgia'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(ROM[k],32,17); })})); lab.position.set(x,-.25,.06); tb.add(lab); }
  /* lumière de fumée d'échappement */
  CL.ge.fumee=null; }

 /* ---------- les cuves ---------- */
 { const verre=new T.MeshStandardMaterial({color:'#bfe8d8',roughness:.05,metalness:.1,transparent:true,opacity:.22,depthWrite:false}), liq=new T.MeshStandardMaterial({color:'#2f7a52',roughness:.2,transparent:true,opacity:.55,emissive:'#0d4a2a',emissiveIntensity:.9,depthWrite:false}), corps=std('#9a8f7c',.6,0,'#141a10',.4);
  const pos=[[19,-11],[22,-11],[25,-11],[19,-5],[22,-5],[25,-5]];
  pos.forEach(([x,z],k)=>{ const g=new T.Group(); g.position.set(x,0,z); root.add(g); C(.62,.66,.35,0,.17,0,metal,24,g); C(.62,.6,.3,0,2.7,0,metal,24,g); C(.08,.08,.6,.3,3.1,0,rouille,8,g);
   const l=C(.53,.53,2.15,0,1.43,0,liq,24,g); l.renderOrder=2; const vr=C(.56,.56,2.3,0,1.45,0,verre,24,g); vr.renderOrder=3;
   let b=null; if(k!==1&&k!==5){ b=new T.Group(); b.position.y=1.45; g.add(b); const tr=new T.Mesh(new T.CapsuleGeometry(.17,.55,4,10),corps); b.add(tr); const te=new T.Mesh(new T.SphereGeometry(.13,12,10),corps); te.position.y=.5; b.add(te);
    for(const s of [-1,1]){ const br=new T.Mesh(new T.CapsuleGeometry(.05,.45,3,6),corps); br.position.set(s*.22,.05,0); br.rotation.z=s*.25; b.add(br); const jb=new T.Mesh(new T.CapsuleGeometry(.06,.5,3,6),corps); jb.position.set(s*.09,-.6,0); b.add(jb); }
    b.rotation.y=(k*1.7)%TAU; }
   else { l.scale.y=.25; l.position.y=.55; }
   CL.cuves.push({g,b,k,ph:k*1.3}); });
  /* bulles */
  const n=90, gb=new T.BufferGeometry(), p=new Float32Array(n*3); gb.setAttribute('position',new T.BufferAttribute(p,3)); const pts=new T.Points(gb,new T.PointsMaterial({size:.05,color:'#c8ffe0',transparent:true,opacity:.6,depthWrite:false})); pts.frustumCulled=false; root.add(pts);
  CL.bulles={pts,p,n,pos:pos.filter((_,k)=>k!==1&&k!==5),vie:Array.from({length:n},()=>Math.random())};
  /* fêlure de la cuve de la frayeur */
  const kp=D.cuvePeur??0, [fx,fz]=pos[kp], f=fz<-8?1:-1;
  const fel=new T.Mesh(new T.PlaneGeometry(.8,1.1),new T.MeshBasicMaterial({map:tex(128,180,(c,w,h)=>{ c.strokeStyle='rgba(235,255,245,.9)'; c.lineWidth=2; for(let i=0;i<9;i++){ c.beginPath(); let x=64,y=80; c.moveTo(x,y); for(let s=0;s<6;s++){ x+=(Math.random()-.5)*40; y+=(Math.random()-.5)*50; c.lineTo(x,y); } c.stroke(); } c.fillStyle='rgba(90,10,10,.8)'; c.beginPath(); c.ellipse(64,86,16,20,0,0,TAU); c.fill(); }),transparent:true,depthWrite:false}));
  fel.position.set(fx,1.6,fz+f*.57); if(f<0) fel.rotation.y=PI; fel.visible=false; root.add(fel); CL.felure=fel; }

 /* ---------- barreaux des cages ---------- */
 { const bars=[]; for(let k=0;k<5;k++){ const x0=16.15+k*2.34; for(let x=x0+.06;x<x0+2.3;x+=.13){ if(Math.abs(x-(x0+1.17))<.52) continue; bars.push([x,5.2]); } if(k>0) for(let z=5.3;z<7.8;z+=.16) bars.push([x0,z]); }
  const geo=new T.CylinderGeometry(.014,.014,2.4,6), im=new T.InstancedMesh(geo,metal,bars.length), m4=new T.Matrix4(); bars.forEach(([x,z],i)=>{ m4.makeTranslation(x,1.2,z); im.setMatrixAt(i,m4); }); root.add(im);
  for(let k=0;k<5;k++){ const x0=16.15+k*2.34; B(2.34,.06,.06,x0+1.17,2.42,5.2,metal); B(2.34,.06,.06,x0+1.17,.05,5.2,metal); B(.06,.06,2.65,x0,2.42,6.52,metal); }
  const cad=B(.12,.16,.06,(D.cages?.[2]??23.85)+.42,1.05,5.12,std('#5a3018',.8,.5)); CL.cadenas=cad; }

 /* ---------- la paillasse : flacons et cornue ---------- */
 { for(let k=0;k<4;k++){ const g=new T.Group(); g.position.set(36.95,.92,-11.6+k*.75); root.add(g); const lm=new T.MeshStandardMaterial({color:COULEURS[k].c,roughness:.15,transparent:true,opacity:.85,emissive:COULEURS[k].c,emissiveIntensity:.25});
   C(.07,.08,.2,0,.1,0,lm,14,g); C(.025,.06,.08,0,.24,0,new T.MeshStandardMaterial({color:'#ddeeff',roughness:.05,transparent:true,opacity:.35}),12,g); C(.028,.028,.03,0,.3,0,std('#3a2a1a',.8),8,g); CL.flacons.push(g); }
  const g=new T.Group(); g.position.set(36.95,.92,-7.4); root.add(g); C(.12,.15,.04,0,.02,0,metal,12,g); C(.01,.01,.16,0,.1,0,metal,6,g);
  const flamme=new T.Mesh(new T.ConeGeometry(.03,.09,10),new T.MeshBasicMaterial({color:'#4a8aff',transparent:true,opacity:.7})); flamme.position.y=.12; g.add(flamme); flamme.visible=false; CL.flamme=flamme;
  const ball=new T.Mesh(new T.SphereGeometry(.15,20,16),new T.MeshStandardMaterial({color:'#e0f0ff',roughness:.05,transparent:true,opacity:.28,depthWrite:false})); ball.position.y=.32; g.add(ball); C(.03,.04,.25,0,.55,0,ball.material,10,g);
  const liq=new T.Mesh(new T.SphereGeometry(.13,18,12,0,TAU,PI*.45,PI*.55),new T.MeshStandardMaterial({color:'#6a6a6a',roughness:.2,emissive:'#202020',transparent:true,opacity:.9})); liq.position.y=.32; g.add(liq); CL.cornue=liq;
  /* hotte */
  B(1.5,.5,1.2,37.15,2.6,-9.5,std('#8a9090',.5,.6)); }

 /* ---------- le coffre ---------- */
 { const g=new T.Group(); g.position.set(37.55,0,3); root.add(g); const acier=std('#2e3436',.4,.8); B(.6,1.55,.9,0,.775,0,acier,g).castShadow=true;
  const porte=new T.Group(); porte.position.set(-.31,.8,-.42); g.add(porte); B(.04,1.4,.82,0,0,.41,std('#3a4246',.35,.85),porte); const mol=C(.09,.09,.05,-.04,.45,.41,laiton,20,porte); mol.rotation.z=PI/2; C(.02,.02,.2,-.05,.1,.41,laiton,8,porte).rotation.x=PI/2;
  CL.coffre=porte; B(.02,1.3,.8,-.28,.8,0,std('#0a0a0a',.9),g); B(.5,.04,.8,-.02,.75,0,acier,g); }

 /* ---------- l'écran de la cellule 13 et son occupant ---------- */
 { const cv=document.createElement('canvas'); cv.width=512; cv.height=256; const t=new T.CanvasTexture(cv); t.colorSpace=T.SRGBColorSpace;
  const ec=new T.Mesh(new T.PlaneGeometry(2.2,1.1),new T.MeshBasicMaterial({map:t,fog:false})); ec.position.set(27.82,1.7,-20); ec.rotation.y=-PI/2; root.add(ec); B(.08,1.22,2.32,27.9,1.7,-20,std('#1a1c1c',.5,.6));
  CL.ecran={cv,t,mesh:ec,code:null,k:-1,t0:0};
  const pat=new T.Group(); root.add(pat); const cam=std('#b9b2a0',.85), peau=std('#a89c8a',.7);
  const tr=new T.Mesh(new T.CapsuleGeometry(.2,.65,4,10),cam); tr.position.y=1.05; pat.add(tr); const te=new T.Mesh(new T.SphereGeometry(.14,14,12),peau); te.position.y=1.62; pat.add(te); const ch=new T.Mesh(new T.SphereGeometry(.15,12,10,0,TAU,0,1.6),std('#1a120c',.9)); ch.position.y=1.65; pat.add(ch);
  for(const s of [-1,1]){ const j=new T.Mesh(new T.CapsuleGeometry(.07,.6,3,6),cam); j.position.set(s*.1,.38,0); pat.add(j); }
  B(.5,.06,.08,0,1.15,-.18,std('#2a2018',.8),pat);
  CL.pat={g:pat,te,i:0,cache:0,pos:[[26.6,-24.4,PI*.2],[25.2,-15.4,PI],[26.2,-20.8,-PI/2],[24,-22.6,-PI/2.6],[23.1,-18.6,-PI/2],[22.38,-20.1,-PI/2]]};
  pat.position.set(26.6,0,-24.4); pat.rotation.y=PI*.2;
  const buee=new T.Mesh(new T.PlaneGeometry(1.2,.6),new T.MeshBasicMaterial({map:tex(256,128,(c,w,h)=>{ c.fillStyle='rgba(220,230,235,.18)'; c.fillRect(0,0,w,h); c.fillStyle='rgba(40,30,30,.75)'; c.font='bold 34px "Segoe Print",cursive'; c.textAlign='center'; c.fillText('REGARDE-MOI',w/2,h/2+10); for(let i=0;i<14;i++) c.fillRect(30+Math.random()*190,h/2+14,2,8+Math.random()*30); }),transparent:true,depthWrite:false,opacity:0}));
  buee.position.set(22.03,1.6,-20.1); buee.rotation.y=-PI/2; root.add(buee); CL.buee=buee; }

 /* ---------- la salle des machines : treuils, chaîne, contrepoids ---------- */
 { CL.treuils=[]; for(const x of [30.6,35.4]){ const g=new T.Group(); g.position.set(x,1.1,-26.05); root.add(g); const roue=new T.Mesh(new T.TorusGeometry(.32,.05,8,24),std('#3a3a36',.5,.7)); roue.position.z=-.05; g.add(roue); for(let s=0;s<3;s++){ B(.62,.05,.05,0,0,-.05,std('#3a3a36',.5,.7),g).rotation.z=s*PI/3; }
   const man=new T.Group(); man.position.z=.08; g.add(man); B(.05,.36,.05,0,.18,0,std('#2a2a28',.5,.8),man); C(.035,.035,.18,0,.36,.08,std('#5a2a18',.7),8,man).rotation.x=PI/2; man.visible=false; CL.treuils.push({g,roue,man});
   C(.03,.03,3.2,x,2.75,-26.25,std('#555',.5,.8),6); }
  const cp=B(.5,.7,.3,33,3.6,-25.9,std('#2a2a2a',.6,.6)); CL.contrepoids=cp; C(.02,.02,4,33,2.3,-25.9,std('#666',.4,.8),6); }

 /* ---------- éboulement du tunnel ---------- */
 { const rr=PAV.rng(77); for(let i=0;i<16;i++){ const s=.25+rr()*.45, m=B(s,s*.7,s*.9,28.6+rr()*2.8,3.2,-27.9+rr()*1.1,beton); m.rotation.set(rr()*3,rr()*3,rr()*3); m.castShadow=true; m.visible=false;
   CL.ebl.push({m,y1:.95+rr()*.5,vy:0,dl:rr()*.35,r:[rr()*.08,rr()*.08]}); }
  const poutre=B(3.2,.25,.3,30,3.1,-27.4,rouille); poutre.visible=false; CL.ebl.push({m:poutre,y1:1.05,vy:0,dl:.1,r:[0,0],poutre:1}); }

 /* ---------- portes « décor » : la porte du haut de l'escalier ---------- */
 { const g=new T.Group(); g.position.set(-.55,2.4,28.9); root.add(g); const p=B(1.1,2.05,.06,.55,1.02,0,R.mat('porte_metal')||std('#4a4c4a',.5,.6),g); CL.porteHaut=g;
  B(1.3,.1,.12,0,3.5,28.92,beton); }

 /* ---------- gyrophares (alarme) ---------- */
 { CL.gyros=[]; const gm=new T.MeshBasicMaterial({color:'#ff2010',transparent:true,opacity:.85}); for(const [x,z,y] of [[36,-26.8,2.7],[15,-26.8,2.7],[2.5,-18,2.7],[-17,-14.7,2.7],[-29.5,-24,2.7],[33,-14.3,3.9],[22,-2.2,3.1]]){ const g=new T.Group(); g.position.set(x,y,z); root.add(g); C(.08,.1,.12,0,0,0,std('#222',.5),10,g); const cone=new T.Mesh(new T.ConeGeometry(.6,1.8,16,1,true),new T.MeshBasicMaterial({color:'#ff2010',transparent:true,opacity:.08,depthWrite:false,side:T.DoubleSide})); cone.rotation.z=PI/2; cone.position.x=.9; const rot=new T.Group(); rot.add(cone); g.add(rot); const ampo=new T.Mesh(new T.SphereGeometry(.07,10,8),gm); ampo.position.y=.08; g.add(ampo); g.visible=false; CL.gyros.push({g,rot,x,z,y}); } }

 /* ---------- dehors : ciel d'aube, arbres, bouche du tunnel ---------- */
 { const ciel=tex(1024,512,(c,w,h)=>{ const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,'#1c2440'); g.addColorStop(.3,'#4a4a6a'); g.addColorStop(.43,'#c27a6a'); g.addColorStop(.49,'#ffc48a'); g.addColorStop(.52,'#3a2a24'); g.addColorStop(1,'#0e0c0a'); c.fillStyle=g; c.fillRect(0,0,w,h);
   const sx=w*.62, sy=h*.49, sg=c.createRadialGradient(sx,sy,2,sx,sy,170); sg.addColorStop(0,'rgba(255,240,200,1)'); sg.addColorStop(.08,'rgba(255,210,150,.8)'); sg.addColorStop(1,'rgba(255,160,100,0)'); c.fillStyle=sg; c.fillRect(0,0,w,h);
   c.fillStyle='rgba(255,200,170,.12)'; for(let i=0;i<9;i++){ c.beginPath(); c.ellipse(Math.random()*w,h*(.32+Math.random()*.1),80+Math.random()*160,6+Math.random()*8,0,0,TAU); c.fill(); }
   c.fillStyle='#0a0908'; c.beginPath(); c.moveTo(0,h*.52); for(let x=0;x<=w;x+=6){ const pin=(Math.sin(x*.37)+Math.sin(x*.11)*1.6)*.5; c.lineTo(x,h*(.5-.015-Math.max(0,pin)*.02-((x/6)%3===0?.012:0))); } c.lineTo(w,h); c.lineTo(0,h); c.fill();
   c.fillStyle='#0d0b0a'; c.fillRect(w*.08,h*.43,w*.1,h*.09); c.fillRect(w*.115,h*.405,w*.03,h*.03); for(let i=0;i<6;i++){ c.fillStyle='rgba(255,190,120,.0)'; } });
  const dome=new T.Mesh(new T.SphereGeometry(58,32,16),new T.MeshBasicMaterial({map:ciel,side:T.BackSide,fog:false,depthWrite:true})); dome.renderOrder=-5; dome.visible=false; R.scene.add(dome); CL.dome=dome;
  const tronc=std('#1a120c',.9), feuil=std('#0e1611',.9), feuil2=std('#121a12',.95); const rr=PAV.rng(1313);
  const arbres=[]; for(let i=0;i<64;i++){ let x,z; const s=i%4; if(s===0){ x=22+rr()*22; z=31+rr()*7; } else if(s===1){ x=41+rr()*6; z=10+rr()*24; } else if(s===2){ x=22+rr()*22; z=31+rr()*12; } else { x=36+rr()*10; z=8+rr()*4; } arbres.push([x,z,7+rr()*6]); }
  for(const [x,z,hh] of arbres){ const g=new T.Group(); g.position.set(x,0,z); root.add(g); C(.12,.2,hh*.4,0,hh*.2,0,tronc,6,g); const nt=6; for(let k=0;k<nt;k++){ const rk=(1.95-k*.28)*(.85+rr()*.3), geo=new T.ConeGeometry(rk,hh*.3,8,2,false); const pa=geo.attributes.position; for(let q=0;q<pa.count;q++){ const py=pa.getY(q); if(py<hh*.14){ pa.setX(q,pa.getX(q)*(.8+rr()*.45)); pa.setZ(q,pa.getZ(q)*(.8+rr()*.45)); pa.setY(q,py-rr()*.35); } } geo.computeVertexNormals(); const cn=new T.Mesh(geo,k%2?feuil:feuil2); cn.position.y=hh*(.3+k*.115); cn.rotation.y=rr()*6.28; g.add(cn); } g.rotation.z=(rr()-.5)*.06; g.scale.setScalar(.9+rr()*.25); g.visible=false; (CL.arbres||(CL.arbres=[])).push(g); }
  B(3.6,.5,4.2,32,3.25,14.1,beton); B(.4,3,.4,30.3,1.5,16.1,beton); B(.4,3,.4,33.7,1.5,16.1,beton); B(4,.4,.5,32,3.2,16.1,beton); }

 /* ---------- lumière d'appoint (une seule, réutilisée : four, cuves, gyrophare, soleil) ---------- */
 CL.lux=new T.PointLight('#ff6a20',0,9,1.6); CL.lux.castShadow=false; R.scene.add(CL.lux);
 CL.hemi=R.scene.children.find(o=>o.isHemisphereLight)||null; if(CL.hemi) CL.hemi0={c:CL.hemi.color.clone(),g:CL.hemi.groundColor.clone()};
 /* la porte de la grille du tunnel (pour la faire monter avec la progression des manivelles) */
 const pg=R.M.portes.find(p=>p.id==='ss_grille_tunnel'); if(pg) CL.grilleT=R.scene.children.find(o=>o.isGroup&&Math.abs(o.position.x-pg.x)<1e-3&&Math.abs(o.position.z-pg.z)<1e-3&&o.position.y===0&&o.children.length===1)||null;
 CL.pret=true; }

/* -------- une image -------- */
function animer(R,dt){ if(!CL||!CL.pret) return; const T=CL.T, now=performance.now(), t=now/1000, D=CL.D, cam=R.camera, m=R.moi(); if(!cam) return;
 const cx=cam.position.x-CL.ox, cz=cam.position.z-CL.oz, fl=n=>R.flag(n);
 const ici=n=>dansAire(n,cx,cz), alarme=fl('ss_alarme')&&!fl('ss_aube');
 /* ---- ambiance par sous-zone ---- */
 const sc=R.scene; let fogD=null, fogC=null;
 if(ici('aube')){ fogD=.034; fogC='#5a4a48'; } else if(ici('chaufferie')){ fogD=.095; fogC='#1d1712'; } else if(ici('soute')){ fogD=.11; fogC='#120d0a'; } else if(alarme&&(ici('tunnel')||ici('labo')||ici('depot'))){ fogD=.075; fogC='#1e0505'; } else if(ici('labo')){ fogD=.055; fogC='#0a0e0c'; } else if(ici('galerie')){ fogD=.075; fogC='#080b0b'; }
 if(fogD!=null){ CL.fogD=(CL.fogD??sc.fog.density)+(fogD-(CL.fogD??sc.fog.density))*Math.min(1,dt*2); sc.fog.density=CL.fogD; const fc=new T.Color(fogC); CL.fogC=(CL.fogC||sc.fog.color.clone()).lerp(fc,Math.min(1,dt*2)); sc.fog.color.copy(CL.fogC); sc.background.copy(CL.fogC).multiplyScalar(.4); }
 else { CL.fogD=null; CL.fogC=null; }
 const dehors=ici('aube'); CL.dome.visible=dehors; if(dehors) CL.dome.position.copy(cam.position); if(CL.arbres&&CL.arbresVis!==dehors){ CL.arbresVis=dehors; CL.arbres.forEach(a=>a.visible=dehors); }
 if(CL.hemi){ if(dehors){ CL.hemi.color.set('#ffd8c0'); CL.hemi.groundColor.set('#3a3030'); CL.hemi.intensity=fl('ss_aube')?1.25:.8; CL.hemiMod=1; } else if(CL.hemiMod){ CL.hemiMod=0; CL.hemi.color.copy(CL.hemi0.c); CL.hemi.groundColor.copy(CL.hemi0.g); } }
 /* ---- la lumière d'appoint ---- */
 const L=CL.lux; let lx=null;
 if(dehors){ lx={p:[40,14,36],c:'#ffc89a',i:fl('ss_aube')?5:2.5,d:60,dc:1}; }
 else if(ici('chaufferie')){ const fl0=CL.fourT?Math.max(0,1-(now-CL.fourT)/2600):0; lx={p:[-29.5,.9,12],c:'#ff6418',i:1.3+Math.sin(t*7)*.25+Math.sin(t*13.3)*.15+fl0*4,d:8+fl0*4,dc:1.6}; }
 else if(alarme&&(ici('tunnel')||ici('labo')||ici('depot'))){ let b=null,bd=1e9; for(const g of CL.gyros){ const d=H(g.x-cx,g.z-cz); if(d<bd){ bd=d; b=g; } } if(b){ const a=t*5; lx={p:[b.x+Math.cos(a)*.6,b.y-.3,b.z+Math.sin(a)*.6],c:'#ff1a0a',i:2.2*(.55+.45*Math.abs(Math.sin(a))),d:13,dc:1.4}; } }
 else if(ici('labo')&&fl('ss_courant')&&cz>-14&&cx<28){ lx={p:[22,1.4,-8],c:'#3aff90',i:.55+Math.sin(t*1.3)*.08,d:7,dc:1.6}; }
 if(lx){ L.position.set(lx.p[0]+CL.ox,lx.p[1],lx.p[2]+CL.oz); L.color.set(lx.c); L.intensity=lx.i; L.distance=lx.d; L.decay=lx.dc; } else L.intensity=0;
 if(CL.grilleFeu){ const k=.9+Math.sin(t*9)*.3+(CL.fourT?Math.max(0,1-(now-CL.fourT)/2600)*2:0); CL.grilleFeu.material.emissiveIntensity=k*1.4; CL.hublot.material.emissiveIntensity=k; }
 /* ---- vapeur ---- */
 const vapOk=!R.resolue('ss_vannes');
 CL.vapeur.forEach((V,iv)=>{ const s=V.src, on=iv===0?vapOk:true; for(let i=0;i<V.n;i++){ V.vie[i]+=dt*s.v*(.6+((i*37)%10)/25); if(V.vie[i]>1){ V.vie[i]-=1; } const k=V.vie[i], h=((i*7919)%1000)/1000, h2=((i*104729)%1000)/1000;
   V.p[i*3]=s.x+(h-.5)*.25+s.dx*k*(1+h)+(Math.sin(t*1.3+i)*.15)*k; V.p[i*3+1]=s.y+s.dy*k*(1+h2)+k*k*.5; V.p[i*3+2]=s.z+(h2-.5)*.25+s.dz*k*(1+h2); if(!on) V.p[i*3+1]=-50; }
  V.pts.geometry.attributes.position.needsUpdate=true; V.pts.material.opacity=(iv===0?.34:.16)*(on?1:0); });
 /* ---- vannes et aiguilles ---- */
 const ev=R.etat('ss_vannes'); if(ev&&D.pression){ const pr=D.pression(ev.pos||[0,0,0]); for(let v=0;v<3;v++){ const ro=CL.vannes[v]; const tgt=-(ev.pos[v]||0)*PI/3; ro.rotation.z+=(tgt-ro.rotation.z)*Math.min(1,dt*6); const a=CL.aiguilles[v], val=borne(pr[v],-.3,12.6)+(pr[v]>12?Math.sin(t*40)*.15:0); a.val+=(val-a.val)*Math.min(1,dt*3); a.piv.rotation.z=-(-135+a.val/12*270)*PI/180;
   const it=R.M.inter.find(q=>q.id==='ss_vanne'+v); if(it) it.texte='Vanne du circuit '+CIRCUITS[v].n+' — ouverture '+(ev.pos[v]||0)+'/5 · '+Math.max(0,pr[v])+' bars'; } }
 /* ---- l'eau ---- */
 CL.eauN.offset.set(t*.03,t*.017);
 if(m&&dansEau(m.x-CL.ox,m.z-CL.oz)){ const sp=H(m.vx||0,m.vz||0); if(sp>.6&&Math.floor((m.bob||0)/PI)!==Math.floor(CL.bob/PI)) PAV.son('ss_eau',null,null,sp>3?1:.6); }
 CL.bob=m?.bob||0;
 /* ---- groupe électrogène ---- */
 const eg=R.etat('ss_groupe')||{}, ge=CL.ge, tient=id=>{ const it=R.M.inter.find(q=>q.id===id); return it&&R.joueurs().some(j=>j.tient===it.i); };
 ge.inter.forEach((lev,k)=>{ const on=(eg.seq||[]).includes(k)||!!eg.ok; lev.rotation.x+=((on?-.7:.7)-lev.rotation.x)*Math.min(1,dt*10); ge.voy[k].material.emissive.set(on?'#ff3a1a':'#000000'); ge.voy[k].material.emissiveIntensity=on?2:0; });
 const lanc=tient('ss_ge_lanceur'); ge.lanceur.position.x=-1.75-(lanc?(.25+Math.abs(Math.sin(t*6))*.35):0);
 const star=tient('ss_ge_starter')||(eg.cale&&!eg.ok); ge.starter.rotation.x+=((star?-.6:.5)-ge.starter.rotation.x)*Math.min(1,dt*10); ge.cale.visible=!!eg.cale&&!eg.ok;
 const tourne=R.resolue('ss_groupe'); ge.g.position.set(-2.5+(tourne||(lanc&&eg.carb)?(Math.random()-.5)*.012:0),0,5.2);
 if(tourne&&H(cx+2.5,cz-5.2)<32&&now>(CL.sonT.mot||0)){ CL.sonT.mot=now+1000; PAV.son('ss_moteur',-2.5+CL.ox,5.2+CL.oz,.8); }
 /* ---- cuves ---- */
 for(const c of CL.cuves){ if(!c.b) continue; c.b.position.y=1.45+Math.sin(t*.7+c.ph)*.04; c.b.rotation.z=Math.sin(t*.5+c.ph)*.05;
  if(CL.cuveT&&c.k===CL.cuveK){ const k=(now-CL.cuveT)/1000; if(k<1.6){ const f=(c.g.position.z<-8?1:-1); c.b.position.z=f*Math.min(.32,k*2.5)*(k<.9?1:Math.max(0,(1.6-k)/.7)); c.b.rotation.x=f*.3*Math.min(1,k*3); } } }
 CL.felure.visible=!!fl('ss_cuve_fele');
 { const B2=CL.bulles; for(let i=0;i<B2.n;i++){ B2.vie[i]+=dt*(.25+(i%7)*.04); if(B2.vie[i]>1) B2.vie[i]-=1; const [x,z]=B2.pos[i%B2.pos.length], a=i*2.4; B2.p[i*3]=x+Math.cos(a)*.3*((i%5)/5); B2.p[i*3+1]=.4+B2.vie[i]*2.1; B2.p[i*3+2]=z+Math.sin(a)*.3*((i%3)/3); } B2.pts.geometry.attributes.position.needsUpdate=true; }
 /* ---- cornue ---- */
 const ef=R.etat('ss_formule')||{}, sq=ef.seq||[]; if(CL.cornue){ if(sq.length){ const c=new T.Color(0,0,0); for(const k of sq) c.add(new T.Color(COULEURS[k].c)); c.multiplyScalar(1/sq.length); CL.cornue.material.color.copy(c); CL.cornue.material.emissive.copy(c).multiplyScalar(.3); CL.cornue.visible=true; CL.cornue.scale.setScalar(.6+Math.min(1,sq.length/12)*.45); } else CL.cornue.visible=false; CL.flamme.visible=sq.length>0; CL.flamme.scale.y=1+Math.sin(t*30)*.15; }
 CL.cadenas.visible=!fl('ss_cage2');
 /* ---- coffre ---- */
 if(R.resolue('ss_coffre')) CL.coffre.rotation.y+=(-1.9-CL.coffre.rotation.y)*Math.min(1,dt*1.5);
 /* ---- écran de la cellule ---- */
 { const e=R.etat('ss_vitre')||{}, E2=CL.ecran, on=!!fl('ss_courant')&&!e.ok; if(e.k!==E2.k){ E2.k=e.k; E2.t0=now; }
  if(now-(E2.dess||0)>220){ E2.dess=now; const c=E2.cv.getContext('2d'), w=512, h=256; c.fillStyle=on?'#020a04':'#000'; c.fillRect(0,0,w,h);
   if(on){ c.fillStyle='#2aff6a'; c.font='bold 26px monospace'; c.textAlign='center'; c.fillText('CELLULE 13 — CODE D’ACCÈS',w/2,40); c.font='bold 120px monospace'; c.fillStyle=Math.random()<.04?'#0a4a1a':'#4aff8a'; c.fillText((e.code||'----').split('').join(' '),w/2,170);
    const reste=borne(1-(now-E2.t0)/1000/(e.per||30),0,1); c.fillStyle='#0a3a14'; c.fillRect(40,205,w-80,18); c.fillStyle=reste<.2?'#ff4a2a':'#2aff6a'; c.fillRect(40,205,(w-80)*reste,18);
    c.fillStyle='rgba(0,0,0,.25)'; for(let y=0;y<h;y+=4) c.fillRect(0,y,w,2); }
   else if(e.ok){ c.fillStyle='#2aff6a'; c.font='bold 40px monospace'; c.textAlign='center'; c.fillText('ACCÈS ACCORDÉ',w/2,140); }
   E2.t.needsUpdate=true; } }
 /* ---- le patient de la cellule : il bouge quand on ne le regarde pas ---- */
 { const P=CL.pat, g=P.g, fx=-Math.sin(cam.rotation.y), fz=-Math.cos(cam.rotation.y), wx=g.position.x, wz=g.position.z, dx=wx-cx, dz=wz-cz, d=H(dx,dz), voit=d<14&&(fx*dx+fz*dz)/d>.55&&cx<22.2&&cz<-14&&cz>-26.6;
  if(voit){ P.cache=0; } else { P.cache+=dt; if(P.cache>1.4&&P.i<P.pos.length-1&&cx<28&&cz<-12&&cz>-27){ P.i++; P.cache=0; const [x,z,a]=P.pos[P.i]; g.position.set(x,0,z); g.rotation.y=a; if(d<9) PAV.son('craque',x+CL.ox,z+CL.oz,.4); } }
  P.te.rotation.z=Math.sin(t*.4)*.2+(P.i>=P.pos.length-1?.4:0); CL.buee.material.opacity+=((P.i>=P.pos.length-1?.85:0)-CL.buee.material.opacity)*Math.min(1,dt*.5); }
 /* ---- treuils et grille du tunnel ---- */
 { const em=R.etat('ss_manivelles')||{}; CL.treuils.forEach((tr,i)=>{ const s=i?'d':'g'; tr.man.visible=!!em[s]; const on=tient('ss_crank_'+s); if(on){ tr.man.rotation.z-=dt*4; tr.roue.rotation.z-=dt*2; } });
  const p=R.resolue('ss_manivelles')?1:(em.p||0); CL.contrepoids.position.y=3.6-p*2.6;
  if(CL.grilleT&&!R.resolue('ss_manivelles')){ const piv=CL.grilleT.children[0]; if(piv) piv.position.y=p*1.1+(p>0&&p<1?Math.sin(t*30)*.01:0); } }
 /* ---- l'éboulement ---- */
 if(CL.ebT||fl('ss_eb1_ok')){ const k=CL.ebT?(now-CL.ebT)/1000-.85:9; for(const b of CL.ebl){ if(k<b.dl){ b.m.visible=false; continue; } b.m.visible=true; if(!CL.ebT||k>3){ b.m.position.y=b.y1; continue; } if(b.m.position.y>b.y1){ b.vy-=dt*14; b.m.position.y=Math.max(b.y1,b.m.position.y+b.vy*dt); b.m.rotation.x+=b.r[0]; b.m.rotation.z+=b.r[1]; } } }
 /* ---- le fauteuil roulant qui traverse la galerie ---- */
 if(CL.fautT){ const o=R.obj('ss_fauteuil'), k=(now-CL.fautT)/1000; if(o&&k<4.5){ const u=Math.min(1,k/4); o.position.x=CL.ox-19+u*8.5; o.position.z=CL.oz-8.3+Math.sin(u*PI)*.4; o.rotation.y=PI/2+Math.sin(k*2)*.08; if(Math.floor(k*4)!==Math.floor((k-dt)*4)&&k<4) PAV.son('grince',o.position.x,o.position.z,.35); } }
 /* ---- la porte du haut de l'escalier ---- */
 if(CL.porteT){ const k=(now-CL.porteT)/1000; CL.porteHaut.rotation.y=k<.25?-.5*(1-k/.25):k<.6?Math.sin(k*40)*.03*(1-k):0; }
 /* ---- gyrophares ---- */
 for(const g of CL.gyros){ g.g.visible=!!alarme; if(alarme) g.rot.rotation.y=t*5; }
 /* ---- sons d'ambiance ---- */
 if(alarme&&(ici('tunnel')||ici('labo')||ici('depot'))&&now>(CL.sonT.al||0)){ CL.sonT.al=now+1500; PAV.son('ss_alarme',null,null,.45); }
 if(ici('chaufferie')&&now>(CL.sonT.ch||0)){ CL.sonT.ch=now+3500+Math.random()*3000; PAV.son(Math.random()<.5?'ss_vapeur':'grondement',CL.ox-29.5+(Math.random()-.5)*6,CL.oz+15,.35); }
 if(dehors&&now>(CL.sonT.oi||0)){ CL.sonT.oi=now+1200+Math.random()*2600; PAV.son('ss_oiseau',cam.position.x+(Math.random()-.5)*30,cam.position.z+10+Math.random()*15,.8); if(Math.random()<.2) PAV.son('ss_vent',null,null,.6); }
 /* ---- la cinématique de l'aube ---- */
 aube(R,dt,now); }

function aube(R,dt,now){ const fa=R.flag('ss_aube'); const pv=document.getElementById('pv');
 if(!fa){ if(CL.ov){ CL.ov.remove(); CL.ov=null; } CL.aubeT=0; return; }
 if(!CL.aubeT) CL.aubeT=now; const k=(now-CL.aubeT)/1000, cam=R.camera;
 if(!CL.ov&&pv){ const d=document.createElement('div'); d.style.cssText='position:absolute;inset:0;pointer-events:none;z-index:3;font-family:Georgia,serif;color:#f3e2c4;text-align:center';
  d.innerHTML='<div data-b="h" style="position:absolute;left:0;right:0;top:0;height:0;background:#000;transition:height 1.2s"></div><div data-b="b" style="position:absolute;left:0;right:0;bottom:0;height:0;background:#000;transition:height 1.2s"></div><div data-b="n" style="position:absolute;inset:0;background:#000;opacity:0;transition:opacity 1.6s"></div><div data-b="t" style="position:absolute;left:0;right:0;top:38%;opacity:0;transition:opacity 1.6s;text-shadow:0 0 18px #000"><div style="font-size:clamp(28px,6vw,54px);letter-spacing:.3em">L’AUBE</div><div style="margin-top:10px;font-size:clamp(14px,2.2vw,19px);opacity:.85">Il est 6 h 13. Saint-Aubert vous a laissés partir.</div><div style="margin-top:6px;font-size:clamp(12px,1.8vw,15px);opacity:.6">Pour cette fois.</div></div>';
  pv.appendChild(d); CL.ov=d; requestAnimationFrame(()=>{ d.querySelector('[data-b=h]').style.height='7%'; d.querySelector('[data-b=b]').style.height='7%'; }); }
 if(CL.ov){ if(k>9.6&&!CL.ovN){ CL.ovN=1; CL.ov.querySelector('[data-b=n]').style.opacity='1'; CL.ov.querySelector('[data-b=t]').style.opacity='1'; } }
 if(k>1&&k<1.1&&!CL.st1){ CL.st1=1; R.sousTitre('Le ciel pâlit au-dessus des pins. Derrière vous, la grille du tunnel s’est refermée.','',5); }
 if(k>5.5&&!CL.st2){ CL.st2=1; R.sousTitre('Quelque chose vous regarde partir.','',4); PAV.son('souffleCourt',CL.ox+32,CL.oz+13.5,.8); }
 /* la caméra se tourne vers la bouche du tunnel : il est là, derrière les barreaux */
 if(k>5.8&&cam){ const s=Math.min(1,(k-5.8)/1.8), u=s*s*(3-2*s), tx=32+CL.ox, tz=13.5+CL.oz, ta=Math.atan2(-(tx-cam.position.x),-(tz-cam.position.z)); let d=ta-cam.rotation.y; d=Math.atan2(Math.sin(d),Math.cos(d)); cam.rotation.y+=d*u; cam.rotation.x+=(.06-cam.rotation.x)*u; } }
}
