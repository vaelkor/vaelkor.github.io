'use strict';
/* ================================================================================================
   PAVILLON 13 : horreur coopérative à énigmes, 1 à 4 joueurs, vue à la première personne (three.js).
   Hôpital psychiatrique de Saint-Aubert, fermé en 1987. Brisez les 3 sceaux, descendez, fuyez.

   Organisation (comme Couvre-feu) :
   - L'hôte simule tout le monde W (joueurs, bots, Docteur, patients figés, Souffle, portes, énigmes)
     et envoie ~7 fois par seconde un paquet court (champ h du message 't'), plus l'état du monde
     (portes, objets, énigmes, inventaires : champ st) quand il change.
   - Chaque joueur bouge son propre personnage et envoie sa position + son regard.
   - Les actions ponctuelles (ouvrir, prendre, taper un code…) passent par agir() (fiable, accusées).
   - Le décor vient des ZONES (fichiers jeux/jeux_pavillon_<id>.js) qui appellent PAV.zone({...}).
     Voir C:\projets\pavillon\API.md. Une zone de démo (accueil minimal) est fournie ici.
   - three.js r188 est hébergé dans jeux/pavillon/lib/ et chargé par import() au lancement seulement.
   ================================================================================================ */
(()=>{
const K='pavillon', H=Math.hypot, PI=Math.PI, TAU=PI*2, borne=(v,a,b)=>Math.max(a,Math.min(b,v)), alea=(a,b)=>a+Math.random()*(b-a);
const r2=v=>Math.round(v*100)/100, r1=v=>Math.round(v*10)/10, angle=a=>{ a=(a+PI)%TAU; if(a<0) a+=TAU; return a-PI; };
const ICI=(document.currentScript&&document.currentScript.src)||location.href, BASE=new URL('pavillon/',ICI).href;
const PARAMS=new URLSearchParams(location.search), TRICHE=PARAMS.get('triche')==='1';
const tactile=()=>matchMedia('(pointer:coarse)').matches;
const lsG=(k,d)=>{ try{ const v=localStorage.getItem(k); return v===null?d:v; }catch{ return d; } }, lsS=(k,v)=>{ try{ localStorage.setItem(k,v); }catch{} };

/* ---------- Hasard reproductible (même graine = mêmes codes chez tout le monde) ---------- */
function hacher(s){ let h=2166136261>>>0; for(const c of String(s)){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; }
function rngDe(graine){ let a=(graine>>>0)||1; const f=()=>{ a|=0; a=a+0x6D2B79F5|0; let t=Math.imul(a^a>>>15,1|a); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
 f.ent=(x,y)=>x+Math.floor(f()*(y-x+1)); f.choix=l=>l[Math.floor(f()*l.length)]; f.melange=l=>{ l=[...l]; for(let i=l.length-1;i>0;i--){ const j=Math.floor(f()*(i+1)); [l[i],l[j]]=[l[j],l[i]]; } return l; };
 f.code=(n,alpha='0123456789')=>Array.from({length:n},()=>alpha[Math.floor(f()*alpha.length)]).join(''); f.entre=(x,y)=>x+f()*(y-x); return f; }

/* ---------- Les règles ---------- */
const DIFS=[
 {n:'Facile',ico:'🕯️',txt:'Le Docteur est lent et dur d’oreille. Les morts se réveillent à l’accueil.',vitDoc:2.5,ouie:.65,vue:11,fouille:.2,degats:.65,saigne:60,souffle:[230,330],sm:.55,renait:40,figVit:2.1,piles:540,pv:1},
 {n:'Normal',ico:'🩸',txt:'Le Docteur entend tout ce qui court. Un joueur à terre a 35 s pour être relevé.',vitDoc:3.2,ouie:1,vue:15,fouille:.5,degats:1,saigne:35,souffle:[160,250],sm:1,renait:0,figVit:3,piles:360,pv:1},
 {n:'Cauchemar',ico:'💀',txt:'Il fouille les cachettes, le Souffle revient souvent, la nuit ne pardonne rien.',vitDoc:3.8,ouie:1.4,vue:20,fouille:.8,degats:1.45,saigne:20,souffle:[110,170],sm:1.5,renait:0,figVit:3.8,piles:250,pv:1}];
const VIT={marche:2.5,court:4.6,acc:1.25,rampe:.45}, RAYON=.27, OEIL=1.62, PORTEE=2.4;
const COULEURS=['#e0a030','#4fa3e0','#e05a6a','#6cc070','#b07ae0','#e0d040'];
const NOMS_BOTS=['Robin','Camille','Sacha','Alex'];

/* Objets d'inventaire connus (les zones en ajoutent avec PAV.objetDef). Un id inconnu "cle_xxx" prend l'icône de "cle". */
const OBJETS={lampe:{n:'Lampe torche',ico:'🔦',d:'F pour l’allumer. Les piles s’usent.'},piles:{n:'Piles',ico:'🔋',d:'Utiliser : recharge la lampe.',use:1},uv:{n:'Lampe UV',ico:'🟣',d:'R pour l’allumer : révèle les écritures invisibles.'},
 pied:{n:'Pied-de-biche',ico:'🪛',d:'Force les planches et les caisses clouées.'},fusible:{n:'Fusible',ico:'🔌',d:'Pour un boîtier électrique.'},cassette:{n:'Cassette',ico:'📼',d:'À écouter dans un magnétophone.'},
 cle:{n:'Clé',ico:'🗝️',d:'Ouvre une porte quelque part.'},badge:{n:'Badge',ico:'🪪',d:''},seringue:{n:'Seringue',ico:'💉',d:'Utiliser : soigne un peu.',use:1},calmant:{n:'Calmants',ico:'💊',d:'Utiliser : rend de la santé mentale.',use:1},
 dossier:{n:'Dossier',ico:'📁',d:''},photo:{n:'Photo',ico:'🖼️',d:''},poupee:{n:'Poupée',ico:'🧸',d:''},engrenage:{n:'Engrenage',ico:'⚙️',d:''},bougie:{n:'Bougie',ico:'🕯️',d:''},manivelle:{n:'Manivelle',ico:'🔩',d:''}};
const defObjet=id=>OBJETS[id]||OBJETS[String(id).split('_')[0]]||{n:String(id),ico:'❔',d:''};
const nomObjet=id=>OBJETS[id]?.n||(OBJETS[String(id).split('_')[0]]?OBJETS[String(id).split('_')[0]].n:String(id));

/* ---------- Les zones ---------- */
const ZONES={}, ORDRE_Z=[];
/* Emplacement réservé de chaque zone (centre = origine de ses coordonnées locales). Voir API.md. */
const ORIGINES={accueil:[0,0],aileA:[-50,0],aileB:[0,50],aileC:[50,0],soussol:[0,-80]};
let carteCache=null;
const PAV={version:1,ZONES,ORIGINES,DIFS,OBJETS,TRICHE,PI,TAU,
 zone(def){ if(!def||!def.id) throw new Error('PAV.zone : il faut un id'); if(ZONES[def.id]&&!ZONES[def.id].demo&&def.demo) return def; ZONES[def.id]=def; if(!ORDRE_Z.includes(def.id)) ORDRE_Z.push(def.id); carteCache=null; return def; },
 objetDef(id,o){ OBJETS[id]={n:o.n||o.nom||id,ico:o.ico||'❔',d:o.d||o.desc||'',use:o.use||o.utiliser?1:0,utiliser:o.utiliser||null,modele:o.modele||null}; },
 rng:rngDe, hacher};
window.PAV=PAV;
(window.PAV_EN_ATTENTE||[]).forEach(d=>PAV.zone(d));

/* ---------- Le plan : construit pareil chez tout le monde à partir de la graine ----------
   M = {boites, portes, inter, lum, deco, decals, trig, patr, figes, cach, pass, reperes, zones, enigmes, ...} en coordonnées GLOBALES. */
const EP=.15; // épaisseur des murs (à l'intérieur du rectangle de la salle)
function nouvelleCarte(){ return {boites:[],portes:[],inter:[],lum:[],deco:[],decals:[],trig:[],patr:[],figes:[],cach:[],pass:[],reperes:{},zones:[],enigmes:{},liste:[],depart:null,ids:{}}; }
function ctxZone(M,Z,graine){
 const [ox,oz]=Z.origine||ORIGINES[Z.id]||[0,0], zid=Z.id, rng=rngDe(hacher(graine+':'+zid));
 const zinfo={id:zid,nom:Z.nom||zid,ox,oz,x0:1e9,z0:1e9,x1:-1e9,z1:-1e9,amb:Object.assign({brouillard:.075,coul:'#07080c',ciel:'#0b0d12',lum:.05,son:'hopital'},Z.ambiance||{}),depart:null,def:Z};
 M.zones.push(zinfo);
 const etend=(x0,z0,x1,z1)=>{ zinfo.x0=Math.min(zinfo.x0,x0); zinfo.z0=Math.min(zinfo.z0,z0); zinfo.x1=Math.max(zinfo.x1,x1); zinfo.z1=Math.max(zinfo.z1,z1); };
 const nid=(p,id)=>{ const v=id||p+'_'+zid+'_'+(M.ids[p+zid]=(M.ids[p+zid]||0)+1); return v; };
 const C={id:zid,rng,donnees:{},ox,oz,EP,
  g:(x,z)=>[x+ox,z+oz], local:(x,z)=>[x-ox,z-oz],
  /* une boîte pleine : coin (x,z) = minimum, w le long de x, d le long de z */
  boite(x,z,w,d,o={}){ const y0=o.y||0, h=o.h??1, b={x0:x+ox,z0:z+oz,x1:x+ox+w,z1:z+oz+d,y0,y1:y0+h,mat:o.mat||'beton',col:o.col??true,opaque:o.opaque??(h>1.3&&!o.verre),k:o.k||'s',zone:zid,id:o.id||null,verre:!!o.verre,ombre:o.ombre??true,faces:o.faces||null};
   M.boites.push(b); if(b.k!=='f'&&b.k!=='c') etend(b.x0,b.z0,b.x1,b.z1); return b; },
  sol(x,z,w,d,mat='carrelage',y=0){ etend(x+ox,z+oz,x+ox+w,z+oz+d); return C.boite(x,z,w,d,{y:y-.05,h:.05,mat,col:false,opaque:false,k:'f'}); },
  plafond(x,z,w,d,mat='dalles',h=3){ return C.boite(x,z,w,d,{y:h,h:.05,mat,col:false,opaque:false,k:'c'}); },
  /* un mur droit de (x1,z1) à (x2,z2) (horizontal ou vertical), centré sur la ligne */
  mur(x1,z1,x2,z2,o={}){ const ep=o.ep??EP, h=o.h??3; if(Math.abs(z1-z2)<1e-6) return C.boite(Math.min(x1,x2),z1-ep/2,Math.abs(x2-x1),ep,{h,mat:o.mat||'mur_hopital',y:o.y||0,k:'m'}); return C.boite(x1-ep/2,Math.min(z1,z2),ep,Math.abs(z2-z1),{h,mat:o.mat||'mur_hopital',y:o.y||0,k:'m'}); },
  vitre(x1,z1,x2,z2,o={}){ const h=o.h??1.2, y=o.y??1; const hz=Math.abs(z1-z2)<1e-6, ep=.04, b=hz?C.boite(Math.min(x1,x2),z1-ep/2,Math.abs(x2-x1),ep,{y,h,mat:'verre',verre:true,opaque:false,col:true,k:'v'}):C.boite(x1-ep/2,Math.min(z1,z2),ep,Math.abs(z2-z1),{y,h,mat:'verre',verre:true,opaque:false,col:true,k:'v'}); return b; },
  /* une salle : sol, plafond, 4 murs (dans le rectangle), ouvertures et portes sur les côtés n (z max), s (z min), e (x max), o (x min).
     ouvertures:[{cote:'n',a:2,l:1.2,h:2.2}]  a = position du milieu de l'ouverture, mesurée depuis le coin min de ce côté.
     portes:[{cote,a,id,l,verrou,...}] = ouverture + porte posée sur la limite de la salle. */
  salle(x,z,w,d,o={}){ const h=o.h??3, ep=o.ep??EP, sid=nid('salle',o.id), mm=o.mur||'mur_hopital';
   C.sol(x,z,w,d,o.sol||'carrelage'); if(o.plafond!==false) C.plafond(x,z,w,d,o.plafond||'dalles',h);
   const trous={n:[],s:[],e:[],o:[]}; for(const t of o.ouvertures||[]) trous[t.cote]?.push({a:t.a,l:t.l??1.2,h:t.h??2.2});
   for(const p of o.portes||[]){ const l=p.l??1.1; trous[p.cote]?.push({a:p.a,l:l+.1,h:(p.h??2.15)+.05});
    const px=p.cote==='n'||p.cote==='s'?x+p.a:p.cote==='e'?x+w:x, pz=p.cote==='e'||p.cote==='o'?z+p.a:p.cote==='n'?z+d:z;
    C.porte(Object.assign({},p,{x:px,z:pz,axe:p.cote==='n'||p.cote==='s'?'x':'z',l})); }
   const cote=(c,L,f)=>{ const l=trous[c].sort((a,b)=>a.a-b.a); let u=0; for(const t of l){ const a0=t.a-t.l/2, a1=t.a+t.l/2; if(a0>u) f(u,a0,0,h); if(t.h<h) f(a0,a1,t.h,h); u=Math.max(u,a1); } if(u<L) f(u,L,0,h); };
   cote('s',w,(a,b,y0,y1)=>Object.assign(C.boite(x+a,z,b-a,ep,{y:y0,h:y1-y0,mat:mm,k:'m'}),{_s:sid,_c:'s'}));
   cote('n',w,(a,b,y0,y1)=>Object.assign(C.boite(x+a,z+d-ep,b-a,ep,{y:y0,h:y1-y0,mat:mm,k:'m'}),{_s:sid,_c:'n'}));
   cote('o',d,(a,b,y0,y1)=>Object.assign(C.boite(x,z+a,ep,b-a,{y:y0,h:y1-y0,mat:mm,k:'m'}),{_s:sid,_c:'o'}));
   cote('e',d,(a,b,y0,y1)=>Object.assign(C.boite(x+w-ep,z+a,ep,b-a,{y:y0,h:y1-y0,mat:mm,k:'m'}),{_s:sid,_c:'e'}));
   for(const c of o.sansMur||[]) M.boites=M.boites.filter(b=>!(b.zone===zid&&b.k==='m'&&b._s===sid&&b._c===c));
   if(o.lumiere!==false){ const pts=o.lumieres||[[x+w/2,z+d/2]]; for(const [lx,lz] of pts) C.lumiere(Object.assign({x:lx,z:lz,y:h-.06},typeof o.lumiere==='object'?o.lumiere:{})); }
   return {id:sid,x,z,w,d,h,cx:x+w/2,cz:z+d/2}; },
  /* un couloir droit entre deux points (alignés), de largeur l, ouvert aux deux bouts */
  couloir(x1,z1,x2,z2,l=2.4,o={}){ const hz=Math.abs(z1-z2)<1e-6, L=hz?Math.abs(x2-x1):Math.abs(z2-z1), n=Math.max(1,Math.round(L/7)), x=hz?Math.min(x1,x2):x1-l/2, z=hz?z1-l/2:Math.min(z1,z2), hh=o.h??3, bouts=o.bouts||(hz?['o','e']:['s','n']);
   const ouv=bouts.map(c=>({cote:c,a:l/2,l,h:hh})), lum=Array.from({length:n},(_,i)=>hz?[x+(i+.5)*L/n,z1]:[x1,z+(i+.5)*L/n]);
   return C.salle(x,z,hz?L:l,hz?l:L,Object.assign({lumieres:lum,sol:'lino'},o,{ouvertures:[...ouv,...(o.ouvertures||[])]})); },
  /* une porte : (x,z) = milieu, axe 'x' = la porte s'étend le long de x (dans un mur nord/sud).
     verrou : {cle:'cle_x'} | {code:'1234'} | {enigme:'id'} | {flag:'nom'} | {flags:['a','b']} | {pied:1} | {bloque:1} ; texte = message si fermée */
  porte(o){ const id=nid('porte',o.id), p={id,i:M.portes.length,x:o.x+ox,z:o.z+oz,axe:o.axe||'x',l:o.l??1.1,h:o.h??2.15,verrou:o.verrou||null,texte:o.texte||'',type:o.type||'bois',mat:o.mat||(o.type==='grille'?'metal':o.type==='metal'?'porte_metal':'porte_bois'),ouvert:!!o.ouvert,sens:o.sens||1,zone:zid,docteur:o.docteur??true,bruit:o.bruit??7,sceaux:o.sceaux||null,auto:o.auto||null};
   M.portes.push(p); return p; },
  lumiere(o={}){ const id=nid('lum',o.id), l={id,i:M.lum.length,x:(o.x??0)+ox,y:o.y??2.9,z:(o.z??0)+oz,coul:o.coul||'#d9e4ff',int:o.int??1,portee:o.portee??8,clig:o.clig??(rng()<.25?rng()*.6:0),flag:o.flag||Z.courant||null,type:o.type||'neon',zone:zid,on:o.on??true,ombre:!!o.ombre};
   M.lum.push(l); return l; },
  /* décor : modèle GLB par nom (repli : boîte colorée ou modèle procédural du moteur) */
  deco(o){ const id=nid('deco',o.id), d={id,modele:o.modele||'boite',x:(o.x??0)+ox,y:o.y||0,z:(o.z??0)+oz,rot:o.rot||0,w:o.w,h:o.h,d:o.d,coul:o.coul,mat:o.mat,ech:o.ech||1,zone:zid,param:o.param||{},cache:o.cache||null};
   M.deco.push(d); const t=TAILLES[d.modele]||[.6,.8,.6]; d.w??=t[0]; d.h??=t[1]; d.d??=t[2];
   if(o.col){ const c=Math.abs(Math.cos(d.rot))>.7, ww=c?d.w:d.d, dd=c?d.d:d.w; C.boite(d.x-ox-ww/2,d.z-oz-dd/2,ww,dd,{h:d.h,y:d.y,mat:'invisible',k:'i',opaque:o.opaque??d.h>1.4}); }
   return d; },
  /* tout ce qu'on peut viser et utiliser avec E. ui : 'note' | 'clavier' | 'cadran' | 'choix' | 'texte' | null */
  interactif(o){ const id=nid('inter',o.id), t=TAILLES[o.modele]||[.4,.4,.4], it={id,i:M.inter.length,x:(o.x??0)+ox,y:o.y??1,z:(o.z??0)+oz,w:o.w??t[0],h:o.hh??o.h??t[1],d:o.d??t[2],texte:o.texte||'Examiner',enigme:o.enigme||null,ui:o.ui||null,opts:o.opts||{},
    titre:o.titre||'',contenu:o.contenu??o.texteNote??'',uv:!!o.uv,prendre:o.prendre||null,modele:o.modele||null,rot:o.rot||0,coul:o.coul,param:o.param||{},maintenir:!!o.maintenir,action:o.action||null,cache:o.cache||null,zone:zid,k:o.k||'i',besoin:o.besoin||null,groupe:o.groupe||null,visible:o.visible??true,lu:o.lu||null};
   M.inter.push(it); return it; },
  /* un objet à ramasser (va dans l'inventaire) */
  objet(o){ return C.interactif(Object.assign({texte:'Prendre : '+nomObjet(o.item||o.prendre),modele:o.modele||modeleObjet(o.item||o.prendre)},o,{prendre:o.item||o.prendre,y:o.y??.9,k:'o'})); },
  /* une note / un dossier : titre + contenu (texte, \n pour aller à la ligne) */
  note(o){ return C.interactif(Object.assign({texte:'Lire',modele:o.modele||'papier',ui:'note',y:o.y??.85},o)); },
  cachette(o){ const id=nid('cach',o.id), t=o.type||'casier', c={id,i:M.cach.length,type:t,x:o.x+ox,z:o.z+oz,rot:o.rot||0,zone:zid,sortie:o.sortie?[o.sortie[0]+ox,o.sortie[1]+oz]:null};
   if(!c.sortie){ const f=t==='lit'?1.05:.75; c.sortie=[c.x-Math.sin(c.rot)*f,c.z-Math.cos(c.rot)*f]; }
   M.cach.push(c); C.deco({modele:t==='lit'?'lit':'casier',x:o.x,z:o.z,rot:c.rot,col:true,opaque:false,id:id+'_m'});
   C.interactif({id:id+'_i',x:o.x,z:o.z,y:t==='lit'?.45:1.1,w:t==='lit'?1:.6,hh:t==='lit'?.6:1.8,d:t==='lit'?1:.6,texte:t==='lit'?'Se cacher sous le lit':'Se cacher dans le casier',k:'c',cache:c.i});
   return c; },
  /* écriture ou tache sur un mur / le sol. face = 'n'|'s'|'e'|'o' (vers où elle regarde) | 'sol' | 'plafond'. uv:true = visible seulement à la lampe UV */
  decal(o){ const id=nid('decal',o.id), d={id,x:(o.x??0)+ox,y:o.y??1.5,z:(o.z??0)+oz,face:o.face||'s',w:o.w??1,h:o.h??1,tex:o.tex||null,texte:o.texte??null,coul:o.coul||(o.uv?'#c8a0ff':'#7a0a0a'),uv:!!o.uv,police:o.police||null,taille:o.taille||0,rot:o.rot||0,zone:zid,flag:o.flag||null};
   M.decals.push(d); return d; },
  ecriture(o){ return C.decal(Object.assign({w:o.w??Math.max(.6,String(o.texte).length*.18),h:o.h??.45},o)); },
  /* zone de sol : quand(E,j) appelé chez l'hôte à l'entrée d'un joueur */
  declencheur(o){ const id=nid('trig',o.id), t={id,i:M.trig.length,x0:o.x+ox,z0:o.z+oz,x1:o.x+ox+(o.w??2),z1:o.z+oz+(o.d??2),quand:o.quand||null,sortie:o.sortie||null,une:o.une_fois??o.une??true,zone:zid,bots:!!o.bots};
   M.trig.push(t); return t; },
  patrouille(pts){ for(const [x,z] of pts) M.patr.push({x:x+ox,z:z+oz,zone:zid}); },
  fige(o){ const f={id:nid('fige',o.id),x:o.x+ox,z:o.z+oz,rot:o.rot||0,zone:zid,flag:o.flag||null,portee:o.portee??22}; M.figes.push(f); return f; },
  /* passage : escalier, ascenseur, trappe → téléporte (avec fondu). groupe:true = tout le monde doit être là */
  passage(o){ const id=nid('pass',o.id), p={id,i:M.pass.length,x:o.x+ox,z:o.z+oz,vers:[o.vers[0]+(o.versZone?0:ox),o.vers[1]+(o.versZone?0:oz),o.vers[2]||0],texte:o.texte||'Passer',verrou:o.verrou||null,groupe:!!o.groupe,rayon:o.rayon??3,zone:zid,msg:o.msg||''};
   if(o.versZone){ const oo=ZONES[o.versZone]?.origine||ORIGINES[o.versZone]||[0,0]; p.vers[0]+=oo[0]; p.vers[1]+=oo[1]; }
   M.pass.push(p); C.interactif({id:id+'_i',x:o.x,z:o.z,y:o.y??1.2,w:o.w??1.2,hh:o.hh??2,d:o.d??1.2,texte:p.texte,k:'p',param:{pass:p.i},modele:o.modele||null,rot:o.rot||0});
   return p; },
  repere(nom,x,z,a=0){ M.reperes[nom]=[x+ox,z+oz,a,zid]; },
  depart(x,z,a=0){ zinfo.depart=[x+ox,z+oz,a]; M.reperes['depart_'+zid]=[x+ox,z+oz,a,zid]; },
  ambiance(o){ Object.assign(zinfo.amb,o); },
  /* une énigme : {id, nom, sceau:'A', etat:{...} | etatInitial(rng), interagir(E,j,cible,action), avancer(E,dt), rendu(etat,R,dt), resolue(etat), solution(etat), aideBot(E,bot)} */
  enigme(e){ if(!e.id) throw new Error('enigme sans id'); e.zone=zid; e.ox=ox; e.oz=oz; M.enigmes[e.id]=e; M.liste.push(e.id); return e; },
  /* appelé chaque tick chez l'hôte : avancer(E,dt) ; et chaque image chez tous : rendu(R,dt) */
  script(o){ (M.scripts||(M.scripts=[])).push(Object.assign({zone:zid,ox,oz},o)); }
 };
 return C; }
const TAILLES={lit:[.95,.75,2.05],casier:[.55,1.9,.5],bureau:[1.4,.78,.7],chaise:[.45,.9,.45],armoire:[1,2,.55],etagere:[1.2,2,.4],fauteuil:[.7,1,.9],brancard:[.7,.9,2],horloge:[.4,.4,.08],radio:[.4,.25,.2],magneto:[.45,.2,.32],papier:[.25,.03,.32],dossier:[.25,.05,.32],cle:[.12,.03,.05],fusible:[.08,.12,.08],levier:[.3,.6,.25],boitier:[.6,.8,.2],clavier:[.18,.26,.06],cassette:[.11,.02,.07],piles:[.06,.1,.06],pied:[.7,.04,.06],uv:[.06,.06,.25],lampe:[.06,.06,.22],poupee:[.2,.35,.15],croix:[.5,.8,.05],banc:[1.8,.5,.45],caisse:[.8,.8,.8],cadre:[.6,.8,.04],dessin:[.4,.3,.01],baignoire:[.8,.6,1.7],lavabo:[.55,.9,.45],boite:[.6,.6,.6],grille_porte:[2,2.5,.1],sceau:[.35,.35,.06],plaque:[1,.04,1],vitrine:[1,1.8,.5],comptoir:[2.5,1.1,.7],chariot:[.6,.9,.45],plante:[.4,1.2,.4],seringue:[.2,.02,.02],calmant:[.06,.09,.06],engrenage:[.18,.04,.18],tableau:[1.6,1,.05],piano:[1.5,1.2,.6],jouet:[.25,.25,.25],ascenseur:[1.6,2.4,.2],tuyau:[.15,.15,2],chaudiere:[1.6,2.2,1.6]};
const modeleObjet=it=>{ const b=String(it).split('_')[0]; if(OBJETS[it]?.modele) return OBJETS[it].modele; return {lampe:'lampe',piles:'piles',uv:'uv',pied:'pied',fusible:'fusible',cassette:'cassette',cle:'cle',seringue:'seringue',calmant:'calmant',dossier:'dossier',photo:'papier',poupee:'poupee',engrenage:'engrenage',manivelle:'pied',bougie:'piles',badge:'cassette'}[b]||'boite'; };

/* Construit le plan complet (toutes les zones) pour une graine. Mis en cache. */
function carte(graine){ if(carteCache&&carteCache.graine===graine) return carteCache; const M=nouvelleCarte(); M.graine=graine;
 if(!ZONES.accueil) PAV.zone(ZONE_DEMO);
 for(const id of ORDRE_Z){ const Z=ZONES[id]; const C=ctxZone(M,Z,graine); try{ Z.construire?.(C); }catch(e){ console.error('Zone '+id,e); M.erreurs=(M.erreurs||[]).concat('Zone '+id+' : '+e.message); }
  for(const e of Z.enigmes||[]){ if(!M.enigmes[e.id]) C.enigme(e); } M.zones.at(-1).donnees=C.donnees; }
 const za=M.zones.find(z=>z.id==='accueil')||M.zones[0]; M.depart=(za&&za.depart)||[0,0,0];
 for(const z of M.zones){ if(z.x0>z.x1){ z.x0=z.ox-5; z.x1=z.ox+5; z.z0=z.oz-5; z.z1=z.oz+5; } }
 preparerCollisions(M); sortiesCachettes(M); carteCache=M; return M; }
/* la sortie d'une cachette doit être libre (un lit collé au mur renvoyait le joueur coincé entre le mur et le lit) */
function sortiesCachettes(M){ const ok=(x,z)=>libre(M,null,x,z,RAYON+.02);
 for(const c of M.cach){ if(ok(c.sortie[0],c.sortie[1])) continue; const dx=c.sortie[0]-c.x, dz=c.sortie[1]-c.z, d=H(dx,dz)||1, ux=dx/d, uz=dz/d; let best=null;
  for(const k of [d+.15,d+.3,d+.5,d+.75]) if(!best&&ok(c.x+ux*k,c.z+uz*k)) best=[c.x+ux*k,c.z+uz*k];
  for(const k of [d,d+.2,d+.45]) if(!best&&ok(c.x-ux*k,c.z-uz*k)) best=[c.x-ux*k,c.z-uz*k];
  for(let r=.8;!best&&r<=1.8;r+=.25) for(let a=0;a<16&&!best;a++){ const x=c.x+Math.cos(a/16*TAU)*r, z=c.z+Math.sin(a/16*TAU)*r; if(ok(x,z)&&vue(M,null,c.x,c.z,x,z)) best=[x,z]; }
  if(best) c.sortie=[r2(best[0]),r2(best[1])]; } }
const zoneDe=(M,x,z)=>{ let b=null; for(const q of M.zones) if(x>=q.x0-.5&&x<=q.x1+.5&&z>=q.z0-.5&&z<=q.z1+.5){ if(!b||(q.x1-q.x0)*(q.z1-q.z0)<(b.x1-b.x0)*(b.z1-b.z0)) b=q; } return b; };

/* ---------- Collisions (cercle contre boîtes) et grille de navigation (0,5 m) ---------- */
const HC=4, NC=.4;
function preparerCollisions(M){ let x0=1e9,z0=1e9,x1=-1e9,z1=-1e9;
 for(const b of M.boites){ x0=Math.min(x0,b.x0); z0=Math.min(z0,b.z0); x1=Math.max(x1,b.x1); z1=Math.max(z1,b.z1); }
 for(const p of M.portes){ x0=Math.min(x0,p.x-2); z0=Math.min(z0,p.z-2); x1=Math.max(x1,p.x+2); z1=Math.max(z1,p.z+2); }
 if(x0>x1){ x0=-10; z0=-10; x1=10; z1=10; } x0-=2; z0-=2; x1+=2; z1+=2; M.bx=[x0,z0,x1,z1];
 /* boîtes des portes (fermées = bloquent) */
 for(const p of M.portes){ const ep=p.type==='grille'?.12:.1; p.b=p.axe==='x'?{x0:p.x-p.l/2,x1:p.x+p.l/2,z0:p.z-ep/2,z1:p.z+ep/2,y0:0,y1:p.h,porte:p.i}:{x0:p.x-ep/2,x1:p.x+ep/2,z0:p.z-p.l/2,z1:p.z+p.l/2,y0:0,y1:p.h,porte:p.i}; }
 /* hachage spatial pour les collisions des joueurs */
 const hw=Math.ceil((x1-x0)/HC)+1, hh=Math.ceil((z1-z0)/HC)+1, hs=Array.from({length:hw*hh},()=>[]);
 const pose=b=>{ for(let i=Math.floor((b.x0-x0)/HC);i<=Math.floor((b.x1-x0)/HC);i++) for(let k=Math.floor((b.z0-z0)/HC);k<=Math.floor((b.z1-z0)/HC);k++) if(i>=0&&k>=0&&i<hw&&k<hh) hs[k*hw+i].push(b); };
 for(const b of M.boites) if(b.col&&b.y0<1.5&&b.y1>.3) pose(b); for(const p of M.portes) pose(p.b);
 M.hs={w:hw,h:hh,c:hs};
 /* grille : bit 1 = on ne passe pas, bit 2 = la vue ne passe pas ; P = numéro de porte + 1 */
 const gw=Math.ceil((x1-x0)/NC), gh=Math.ceil((z1-z0)/NC), G={w:gw,h:gh,x0,z0,c:new Uint8Array(gw*gh),P:new Int16Array(gw*gh)};
 const ras=(b,inf,f)=>{ const i0=Math.max(0,Math.floor((b.x0-inf-x0)/NC)), i1=Math.min(gw-1,Math.floor((b.x1+inf-x0-1e-6)/NC)), k0=Math.max(0,Math.floor((b.z0-inf-z0)/NC)), k1=Math.min(gh-1,Math.floor((b.z1+inf-z0-1e-6)/NC)); for(let k=k0;k<=k1;k++) for(let i=i0;i<=i1;i++) f(k*gw+i); };
 for(const b of M.boites){ if(!b.col||b.y0>=1.5||b.y1<=.3) continue; ras(b,.12,o=>G.c[o]|=1); if(b.opaque) ras(b,-.05,o=>G.c[o]|=2); }
 for(const p of M.portes) ras(p.b,.15,o=>{ if(!(G.c[o]&1)||G.P[o]) G.P[o]=p.i+1; });
 for(const p of M.portes) ras(p.b,.0,o=>{ G.P[o]=p.i+1; G.c[o]&=~1; });
 /* le sol : seules les cases avec un sol sont praticables pour les monstres */
 const sol=new Uint8Array(gw*gh); for(const b of M.boites) if(b.k==='f') ras(b,-.01,o=>sol[o]=1); G.sol=sol;
 M.G=G; }
const celG=(G,x,z)=>{ const i=Math.floor((x-G.x0)/NC), k=Math.floor((z-G.z0)/NC); return i<0||k<0||i>=G.w||k>=G.h?-1:k*G.w+i; };
const centreG=(G,o)=>[G.x0+(o%G.w+.5)*NC,G.z0+(Math.floor(o/G.w)+.5)*NC];
const porteOuverte=(st,M,i)=>{ const q=st?.po?.[i]; return q?!!q[0]:!!M.portes[i].ouvert; };
const porteVerrou=(st,M,i)=>{ const q=st?.po?.[i]; return q?!!q[1]:!!M.portes[i].verrou; };
function autour(M,x,z){ const H2=M.hs, i=Math.floor((x-M.bx[0])/HC), k=Math.floor((z-M.bx[1])/HC); return i<0||k<0||i>=H2.w||k>=H2.h?[]:(H2.c[k*H2.w+i]||[]); }
const bloque=(M,st,b)=>b.porte===undefined?true:!porteOuverte(st,M,b.porte);
/* repousse un cercle hors des boîtes */
function resoudre(M,st,x,z,r){ for(let it=0;it<4;it++){ let bouge=false; const vus=new Set();
  for(let dx=-1;dx<=1;dx+=2) for(let dz=-1;dz<=1;dz+=2) for(const b of autour(M,x+dx*r,z+dz*r)){ if(vus.has(b)) continue; vus.add(b); if(!bloque(M,st,b)) continue;
   const cx=borne(x,b.x0,b.x1), cz=borne(z,b.z0,b.z1), ex=x-cx, ez=z-cz, d=H(ex,ez); if(d>=r) continue;
   if(d>1e-5){ x=cx+ex/d*r; z=cz+ez/d*r; } else { const o=[[b.x0-r-x,0],[b.x1+r-x,0],[0,b.z0-r-z],[0,b.z1+r-z]].sort((p,q)=>H(...p)-H(...q))[0]; x+=o[0]; z+=o[1]; } bouge=true; }
  if(!bouge) break; } return [x,z]; }
function deplacer(M,st,x,z,dx,dz,r=RAYON){ const n=Math.max(1,Math.ceil(H(dx,dz)/.15)); for(let i=0;i<n;i++){ [x,z]=resoudre(M,st,x+dx/n,z+dz/n,r); } return [x,z]; }
function libre(M,st,x,z,r=RAYON*.8){ for(const b of autour(M,x,z)) if(bloque(M,st,b)&&x>b.x0-r&&x<b.x1+r&&z>b.z0-r&&z<b.z1+r) return false; const G=M.G, o=celG(G,x,z); return o>=0&&!!G.sol[o]; }
/* ligne de vue : les murs et les portes fermées l'arrêtent */
function vue(M,st,x1,z1,x2,z2){ const G=M.G, d=H(x2-x1,z2-z1), n=Math.ceil(d/.25); for(let s=1;s<n;s++){ const t=s/n, o=celG(G,x1+(x2-x1)*t,z1+(z2-z1)*t); if(o<0) return false; if(G.c[o]&2) return false; const p=G.P[o]; if(p&&!porteOuverte(st,M,p-1)&&M.portes[p-1].type!=='grille') return false; } return true; }
/* on peut marcher tout droit de A à B (pour lisser les chemins) */
function droit(M,st,x1,z1,x2,z2,quiOuvre){ const G=M.G, d=H(x2-x1,z2-z1), n=Math.ceil(d/.25); for(let s=1;s<=n;s++){ const t=s/n, o=celG(G,x1+(x2-x1)*t,z1+(z2-z1)*t); if(o<0||(G.c[o]&1)||!G.sol[o]) return false; const p=G.P[o]; if(p&&!porteOuverte(st,M,p-1)) return false; } return true; }
/* A* sur la grille. ouvre(p) = ce marcheur peut-il passer la porte fermée p ? */
function chemin(M,st,x1,z1,x2,z2,ouvre,max=24000){ const G=M.G, w=G.w; let a=celG(G,x1,z1), b=celG(G,x2,z2); if(a<0||b<0) return null;
 const passe=o=>{ if(G.c[o]&1||!G.sol[o]) return false; const p=G.P[o]; if(p&&!porteOuverte(st,M,p-1)) return ouvre?ouvre(p-1):false; return true; };
 if(!passe(b)){ let best=-1,bd=9; for(let dk=-3;dk<=3;dk++) for(let di=-3;di<=3;di++){ const o=b+dk*w+di; if(o>=0&&o<G.c.length&&passe(o)&&H(di,dk)<bd){ bd=H(di,dk); best=o; } } if(best<0) return null; b=best; }
 const g=new Map(), de=new Map(), tas=[[0,a]], bx=b%w, bz=Math.floor(b/w), hh=o=>{ const dx=Math.abs(o%w-bx), dz=Math.abs(Math.floor(o/w)-bz); return Math.max(dx,dz)+.414*Math.min(dx,dz); };
 g.set(a,0); let n=0;
 const pousse=(f,o)=>{ tas.push([f,o]); let i=tas.length-1; while(i>0){ const p=(i-1)>>1; if(tas[p][0]<=tas[i][0]) break; [tas[p],tas[i]]=[tas[i],tas[p]]; i=p; } };
 const tire=()=>{ const r=tas[0], l=tas.pop(); if(tas.length){ tas[0]=l; let i=0; for(;;){ const a2=2*i+1, b2=a2+1; let m=i; if(a2<tas.length&&tas[a2][0]<tas[m][0]) m=a2; if(b2<tas.length&&tas[b2][0]<tas[m][0]) m=b2; if(m===i) break; [tas[m],tas[i]]=[tas[i],tas[m]]; i=m; } } return r; };
 while(tas.length&&n++<max){ const [,o]=tire(); if(o===b) break; const go=g.get(o), ox=o%w;
  for(const [di,dk,c] of [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.414],[1,-1,1.414],[-1,1,1.414],[-1,-1,1.414]]){ if(ox+di<0||ox+di>=w) continue; const q=o+dk*w+di; if(q<0||q>=G.c.length||!passe(q)) continue; if(di&&dk&&(!passe(o+di)||!passe(o+dk*w))) continue;
   const ng=go+c; if(ng<(g.get(q)??1e9)){ g.set(q,ng); de.set(q,o); pousse(ng+hh(q),q); } } }
 if(!g.has(b)) return null; const l=[]; for(let o=b;o!==a;o=de.get(o)){ l.push(centreG(G,o)); if(l.length>4000) break; } l.reverse();
 /* lissage : on saute les points quand on peut aller droit */
 const r=[]; let px=x1,pz=z1,i=0; while(i<l.length){ let j=i; while(j+1<l.length&&j-i<8&&droit(M,st,px,pz,l[j+1][0],l[j+1][1])) j++; r.push(l[j]); [px,pz]=l[j]; i=j+1; } return r; }
/* une case praticable au hasard près de (x,z) */
function caseLibre(M,st,x,z,rmin,rmax,essais=40){ for(let k=0;k<essais;k++){ const a=Math.random()*TAU, d=alea(rmin,rmax), px=x+Math.cos(a)*d, pz=z+Math.sin(a)*d; if(libre(M,st,px,pz,.35)) return [px,pz]; } return null; }

/* ================================================================================================
   LE MONDE (chez l'hôte)
   ================================================================================================ */
let W=null;
const estBot=id=>String(id).startsWith('b:')||!!S?.j?.[id]?.bot;
const ETATS_DOC=['off','patrouille','enquete','poursuite','recherche','recul','fouille'];
function chg(){ if(W) W.sv++; }
function ev(type,...a){ if(!W) return; W.ev.push([W.evn++,W.t,type,...a]); if(W.ev.length>80) W.ev.splice(0,W.ev.length-80); }
const joueurs=()=>W.ids.map(i=>W.j[i]);
const debout=()=>joueurs().filter(j=>j.et===0&&!j.parti);
const lumAllumee=(M,st,l)=>(st.lu?.[l.id]??(l.on?1:0))&&(!l.flag||!!st.f?.[l.flag]);
function lumiereProche(M,st,x,z){ for(const l of M.lum){ const r=l.portee*.5*l.int**.5; if(Math.abs(l.x-x)<r&&Math.abs(l.z-z)<r&&H(l.x-x,l.z-z)<r&&lumAllumee(M,st,l)) return true; } return false; }
const porteParId=(M,id)=>typeof id==='number'?M.portes[id]:M.portes.find(p=>p.id===id);
const interParId=(M,id)=>typeof id==='number'?M.inter[id]:M.inter.find(p=>p.id===id);
const zoneInfo=(M,id)=>M.zones.find(z=>z.id===id);

function departJoueurs(M,e){ const r=(e.zoneDep&&M.reperes['depart_'+e.zoneDep])||M.reperes[e.zoneDep]||M.depart; return r; }
function creerMonde(e){ const M=carte(e.seed), D=DIFS[e.d]||DIFS[1];
 const w=W={cle:e.seed,t:0,d:e.d,ids:e.ids.slice(),j:{},sv:1,st:{po:{},ob:{},lu:{},e:{},r:{},f:{},inv:{},ca:{},sol:[],tf:{},obj:'',n:0},ev:[],evn:1,bruits:[],tm:[],fini:null,morts:0,tdef:0,err:[],trig:{},
  doc:{x:0,z:0,a:0,et:'off',ch:null,tch:0,cible:null,pp:null,tperdu:0,pause:0,loin:0,recul:0,fc:-1,tr:0,vx:0,vz:0,frappe:0,vuT:-9},
  fg:M.figes.map(f=>({x:f.x,z:f.z,a:f.rot,x0:f.x,z0:f.z,ch:null,tch:0,vx:0,vz:0,pose:0})),
  so:{et:0,t:null,fin:0}};
 M.portes.forEach(p=>w.st.po[p.i]=[p.ouvert?1:0,p.verrou?1:0]);
 M.inter.forEach(it=>{ if(it.prendre||it.visible===false) w.st.ob[it.i]=it.visible===false?0:1; });
 for(const id of M.liste){ const en=M.enigmes[id]; let et; try{ et=en.etatInitial?en.etatInitial(rngDe(hacher(e.seed+':e:'+id)),zoneInfo(M,en.zone)?.donnees||{}):JSON.parse(JSON.stringify(en.etat||{})); }catch(err){ et={}; erreur('etatInitial '+id,err); } w.st.e[id]=et??{}; }
 const [sx,sz,sa]=departJoueurs(M,e);
 w.ids.forEach((id,k)=>{ const ang=k/w.ids.length*TAU, p=caseLibre(M,w.st,sx+Math.cos(ang)*.8,sz+Math.sin(ang)*.8,0,.4,12)||[sx,sz];
  w.j[id]={id,k,bot:estBot(id),x:p[0],z:p[1],a:sa,p:0,et:0,pv:100,sm:100,lampe:1,uv:0,court:0,acc:0,ca:-1,tient:-1,rel:-1,relp:0,piles:100,tp:1,bas:0,tmort:0,morts:0,vx:0,vz:0,end:1,bt:{},ox:p[0],oz:p[1],vit:0,dans:{}};
  w.st.inv[id]=['lampe']; if(TRICHE&&e.tricheObj) w.st.inv[id].push('uv','pied'); });
 for(const z of M.zones){ const Z=z.def; if(Z.demarrer) appelZ(z,'demarrer'); }
 for(const s of M.scripts||[]) if(s.demarrer) appelS(s,'demarrer');
 return w; }
function erreur(o,err){ console.error('[pavillon] '+o,err); if(W) W.err.push(o+' : '+(err?.message||err)); window.PAV_ERREURS=(window.PAV_ERREURS||[]).concat(o+' : '+(err?.message||err)); }

/* ---------- E : ce que les énigmes et les zones peuvent faire chez l'hôte. Coordonnées LOCALES à la zone. ---------- */
const EB={
 get W(){ return W; }, get M(){ return carte(W.cle); }, get t(){ return W.t; }, get difficulte(){ return W.d; }, get D(){ return DIFS[W.d]; },
 g(x,z){ return [x+this.ox,z+this.oz]; }, local(x,z){ return [x-this.ox,z-this.oz]; },
 resoudre(id){ const k=id||this.id, M=this.M; if(!k||W.st.r[k]) return; W.st.r[k]=1; chg(); const en=M.enigmes[k]; ev('resolu',k,en?.nom||''); if(en?.sceau) this.sceau(en.sceau); if(en?.surResolution) appelE(en,'surResolution'); },
 estResolue(id){ return !!W.st.r[id||this.id]; }, resolue(id){ return !!W.st.r[id||this.id]; },
 etatDe(id){ return W.st.e[id]; },
 flag(n,v){ if(v===undefined) return W.st.f[n]; if(W.st.f[n]!==v){ W.st.f[n]=v; chg(); ev('flag',n,v); } return v; },
 sceau(L){ if(W.st.f['sceau_'+L]) return; W.st.f['sceau_'+L]=1; chg(); ev('sceau',L,['A','B','C'].filter(l=>W.st.f['sceau_'+l]).length); },
 sceaux(){ return ['A','B','C'].filter(l=>W.st.f['sceau_'+l]).length; },
 message(j,t,c){ ev('msg',j?j.k:-1,String(t),c||''); },
 refuser(j,t){ ev('non',j?j.k:-1,String(t||'Rien ne se passe.')); },
 sousTitre(t,qui,duree,j){ ev('st',j?j.k:-1,String(t),qui||'',duree||4); },
 son(nom,x,z,v){ const p=x==null?null:[x+this.ox,z+this.oz]; ev('son',nom,p?r1(p[0]):null,p?r1(p[1]):null,v??1); },
 bruit(x,z,r){ W.bruits.push({x:x+this.ox,z:z+this.oz,r:r||8,t:W.t}); },
 effet(type,data,j){ ev('fx',j?j.k:-1,type,data??null); },
 donner(j,it){ const l=W.st.inv[j.id]; if(!l) return false; l.push(it); chg(); ev('don',j.k,it); return true; },
 retirer(j,it){ const l=W.st.inv[j.id], i=l?l.indexOf(it):-1; if(i<0) return false; l.splice(i,1); chg(); return true; },
 a(j,it){ return !!W.st.inv[j.id]?.includes(it); },
 quiA(it){ return joueurs().find(j=>W.st.inv[j.id]?.includes(it))||null; },
 porte(id,o={}){ const p=porteParId(this.M,id); if(!p) return; const q=W.st.po[p.i]; if(o.verrou!==undefined) q[1]=o.verrou?1:0; if(o.ouvert!==undefined&&q[0]!==(o.ouvert?1:0)){ q[0]=o.ouvert?1:0; ev('porte',p.i,q[0]); } chg(); },
 porteOuverte(id){ const p=porteParId(this.M,id); return p?!!W.st.po[p.i][0]:false; },
 lumiere(id,on){ W.st.lu[id]=on?1:0; chg(); },
 objet(id,vis){ const it=interParId(this.M,id); if(it){ W.st.ob[it.i]=vis?1:0; chg(); } },
 visible(id){ const it=interParId(this.M,id); return it?W.st.ob[it.i]!==0:false; },
 poser(item,x,z){ W.st.sol.push([++W.st.n,item,r2(x+this.ox),r2(z+this.oz)]); chg(); },
 teleporter(j,x,z,a){ teleporter(j,x+this.ox,z+this.oz,a??j.a); },
 joueurs(){ return debout(); }, tous(){ return joueurs(); }, humains(){ return joueurs().filter(j=>!j.bot&&!j.parti); },
 dans(j,x,z,w,d){ const X=j.x-this.ox, Z=j.z-this.oz; return X>=x&&X<=x+w&&Z>=z&&Z<=z+d; },
 presents(trig){ const t=this.M.trig.find(q=>q.id===trig); if(!t) return []; return debout().filter(j=>j.ca<0&&j.x>=t.x0&&j.x<=t.x1&&j.z>=t.z0&&j.z<=t.z1); },
 tenants(id){ const it=interParId(this.M,id); return it?debout().filter(j=>j.tient===it.i):[]; },
 proche(j,id,r=2.6){ const it=interParId(this.M,id); return !!it&&H(it.x-j.x,it.z-j.z)<r; },
 get docteur(){ const d=W.doc, ox=this.ox, oz=this.oz; return {
   activer(on=true){ W.st.f.docteur=on?1:0; chg(); }, actif(){ return !!W.st.f.docteur; },
   alerter(x,z){ if(d.et==='off') return; d.et='enquete'; d.pp=[x+ox,z+oz]; d.ch=null; },
   apparaitre(x,z){ d.x=x+ox; d.z=z+oz; d.ch=null; if(d.et==='off'&&W.st.f.docteur) d.et='patrouille'; },
   chasser(j){ if(!W.st.f.docteur) return; d.et='poursuite'; d.cible=j.id; d.pp=[j.x,j.z]; d.tperdu=0; },
   etat(){ return d.et; }, position(){ return [d.x-ox,d.z-oz]; } }; },
 souffle(){ if(W.so.et===0){ W.so.t=W.t; } },
 jumpscare(j,type){ ev('js',j?j.k:-1,type||'docteur'); },
 hallucination(j,type){ ev('hal',j?j.k:-1,type||''); },
 blesser(j,pv,sm){ j.pv-=pv||0; j.sm=borne(j.sm-(sm||0),0,100); if(j.pv<=0) tomber(j); },
 soigner(j,pv,sm){ j.pv=borne(j.pv+(pv||0),0,100); j.sm=borne(j.sm+(sm||0),0,100); },
 victoire(){ if(!W.fini) W.fini='victoire'; }, defaite(t){ if(!W.fini){ W.fini='defaite'; W.raison=t||''; } },
 apres(s,fn){ W.tm.push({t:W.t+s,fn,E:this}); },
 objectif(t){ if(W.st.obj!==t){ W.st.obj=t; chg(); ev('obj',t); } },
 compte(n,v){ W.st.f['#'+n]=(W.st.f['#'+n]||0)+(v??1); chg(); return W.st.f['#'+n]; },
 hasard(){ return Math.random(); }
};
function contexteE(en){ const E=Object.create(EB); E.id=en?.id||null; E.en=en; E.ox=en?.ox||0; E.oz=en?.oz||0; E.etat=en?W.st.e[en.id]:null; return E; }
function contexteZ(z){ const E=Object.create(EB); E.id=null; E.ox=z?.ox||0; E.oz=z?.oz||0; E.zone=z?.id; E.donnees=z?.donnees||{}; return E; }
function appelE(en,fn,...a){ if(!en||typeof en[fn]!=='function') return; const E=contexteE(en), av=JSON.stringify(E.etat); let r;
 try{ r=en[fn](E,...a); }catch(err){ erreur(fn+' '+en.id,err); }
 if(W.st.e[en.id]!==E.etat){ W.st.e[en.id]=E.etat; } const ap=JSON.stringify(W.st.e[en.id]); if(ap!==av) chg();
 if(!W.st.r[en.id]&&en.resolue){ let ok=false; try{ ok=en.resolue(W.st.e[en.id]); }catch{} if(ok) E.resoudre(); } return r; }
function appelZ(z,fn,...a){ const Z=z.def; if(typeof Z[fn]!=='function') return; const E=contexteZ(z); try{ return Z[fn](E,...a); }catch(err){ erreur(fn+' zone '+z.id,err); } }
function appelS(s,fn,...a){ const E=Object.create(EB); E.ox=s.ox; E.oz=s.oz; E.zone=s.zone; try{ return s[fn](E,...a); }catch(err){ erreur(fn+' script '+s.zone,err); } }

/* ---------- Ce qui arrive aux joueurs ---------- */
function teleporter(j,x,z,a){ if(j.ca>=0) sortirCachette(j,true); j.x=x; j.z=z; if(a!==undefined) j.a=a; j.tp++; j.vx=j.vz=0; j.ox=x; j.oz=z; ev('tp',j.k); }
function tomber(j){ if(j.et!==0) return; if(j.ca>=0) sortirCachette(j,true); j.et=1; j.bas=W.t; j.relp=0; j.pv=0; j.tient=-1; j.rel=-1; ev('terre',j.k); }
function mourir(j){ j.et=2; j.tmort=W.t; W.morts++; j.morts++; const M=carte(W.cle); for(const it of W.st.inv[j.id]||[]) if(it!=='lampe') W.st.sol.push([++W.st.n,it,...posSol(M,j,j.x+alea(-.4,.4),j.z+alea(-.4,.4))]); W.st.inv[j.id]=['lampe']; chg(); ev('mort',j.k); }
function relever(j){ j.et=0; j.pv=45; j.sm=Math.max(j.sm,35); j.relp=0; ev('releve',j.k); }
function renaitre(j){ const M=carte(W.cle), [x,z,a]=M.depart; j.et=0; j.pv=70; j.sm=70; teleporter(j,x,z,a); ev('renait',j.k); }
function entrerCachette(j,c){ if(W.st.ca[c]!==undefined&&W.st.ca[c]!==j.k) return false; if(j.ca>=0) return false; j.ca=c; W.st.ca[c]=j.k; chg(); ev('cache',j.k,c); return true; }
function sortirCachette(j,force){ const M=carte(W.cle), c=M.cach[j.ca]; if(!c){ j.ca=-1; return; } delete W.st.ca[j.ca]; j.ca=-1; j.x=c.sortie[0]; j.z=c.sortie[1]; j.tp++; chg(); ev('sort',j.k,c.i); }
const bruit=(x,z,r)=>W.bruits.push({x,z,r,t:W.t});
/* où poser un objet par terre : jamais dans un mur ni derrière (sinon il serait perdu pour de bon) */
function posSol(M,j,x,z){ return libre(M,W.st,x,z,.12)&&vue(M,W.st,j.x,j.z,x,z)?[r2(x),r2(z)]:[r2(j.x),r2(j.z)]; }

/* ---------- Les actions des joueurs ---------- */
function verrouOk(M,j,v){ const st=W.st, has=it=>st.inv[j.id]?.includes(it);
 if(!v) return true; if(v.cle) return has(v.cle); if(v.enigme) return !!st.r[v.enigme]; if(v.flag) return !!st.f[v.flag]; if(v.flags) return v.flags.every(f=>st.f[f]); if(v.objet) return has(v.objet); return false; }
function messageVerrou(v,p){ if(p?.texte) return p.texte; if(!v) return 'C’est fermé.'; if(v.cle) return 'Fermé à clé. Il faut : '+nomObjet(v.cle)+'.'; if(v.pied) return 'Des planches clouées en travers. Un pied-de-biche ferait l’affaire.'; if(v.code) return 'Un cadenas à code.'; if(v.flags&&v.flags.some(f=>f.startsWith('sceau_'))) return 'La grille est scellée. Trois sceaux de cire rouge la retiennent.'; if(v.flag==='courant') return 'Pas de courant.'; return 'Bloqué.'; }
function actionPorte(M,j,a){ const p=M.portes[a.i]; if(!p||H(p.x-j.x,p.z-j.z)>3) return; const q=W.st.po[p.i], v=p.verrou, E=contexteZ(zoneInfo(M,p.zone));
 if(q[1]){
  if(v?.code){ if(a.v==null){ ev('non',j.k,messageVerrou(v,p)); return; } if(String(a.v)===String(v.code)){ q[1]=0; q[0]=1; chg(); ev('code',j.k,1); ev('porte',p.i,1); bruit(p.x,p.z,p.bruit); return; } ev('code',j.k,0); bruit(p.x,p.z,4); return; }
  if(v?.pied){ if(W.st.inv[j.id]?.includes('pied')){ q[1]=0; q[0]=1; chg(); ev('son','craque',p.x,p.z,1); ev('porte',p.i,1); bruit(p.x,p.z,14); ev('msg',j.k,'Les planches cèdent dans un craquement.',''); return; } ev('non',j.k,messageVerrou(v,p)); return; }
  if(v&&verrouOk(M,j,v)&&!v.bloque){ q[1]=0; if(v.cle&&v.consomme) E.retirer(j,v.cle); q[0]=1; chg(); ev('porte',p.i,1); ev('msg',j.k,v.cle?'Déverrouillé avec : '+nomObjet(v.cle)+'.':'Ça s’ouvre.',''); bruit(p.x,p.z,p.bruit); return; }
  ev('non',j.k,messageVerrou(v,p)); ev('son','verrou',p.x,p.z,.8); bruit(p.x,p.z,3); return; }
 if(q[0]&&joueurs().some(o=>o.et!==2&&o.ca<0&&Math.abs(o.x-p.x)<(p.axe==='x'?p.l/2+.2:.45)&&Math.abs(o.z-p.z)<(p.axe==='x'?.45:p.l/2+.2))) return;
 if(q[0]&&H(W.doc.x-p.x,W.doc.z-p.z)<1&&W.doc.et!=='off') return;
 q[0]=q[0]?0:1; chg(); ev('porte',p.i,q[0]); bruit(p.x,p.z,(j.court?1.2:.75)*p.bruit); }
function actionInter(M,j,a){ const it=M.inter[a.i]; if(!it||H(it.x-j.x,it.z-j.z)>3.2) return; if(W.st.ob[it.i]===0) return; const zi=zoneInfo(M,it.zone);
 if(it.k==='c'){ entrerCachette(j,it.cache); return; }
 if(it.k==='p'){ const p=M.pass[it.param.pass]; if(!p) return;
  if(p.verrou&&!verrouOk(M,j,p.verrou)){ ev('non',j.k,p.verrou.texte||messageVerrou(p.verrou)); return; }
  const qui=debout().filter(o=>!o.bot), loin=qui.filter(o=>H(o.x-p.x,o.z-p.z)>p.rayon);
  if(p.groupe&&loin.length){ ev('non',j.k,'Il faut que tout le monde soit là ('+(qui.length-loin.length)+'/'+qui.length+').'); return; }
  const lst=p.groupe?debout():[j]; lst.forEach((o,n)=>{ const ang=n/lst.length*TAU, c=caseLibre(M,W.st,p.vers[0]+Math.cos(ang)*.7,p.vers[1]+Math.sin(ang)*.7,0,.3,10)||[p.vers[0],p.vers[1]]; teleporter(o,c[0],c[1],p.vers[2]); ev('fondu',o.k); });
  if(p.msg) ev('msg',-1,p.msg,''); return; }
 if(it.prendre){ W.st.ob[it.i]=0; W.st.inv[j.id].push(it.prendre); chg(); ev('pris',j.k,it.prendre); if(it.enigme) appelE(M.enigmes[it.enigme],'interagir',j,it,{type:'prendre',v:a.v,it:a.it}); if(it.action) try{ it.action(contexteZ(zi),j,it,{type:'prendre'}); }catch(err){ erreur('action '+it.id,err); } return; }
 if(it.action){ try{ it.action(contexteZ(zi),j,it,{v:a.v,it:a.it,type:a.t||'e'}); }catch(err){ erreur('action '+it.id,err); } }
 if(it.lu&&a.v==='lu'){ try{ it.lu(contexteZ(zi),j,it); }catch(err){ erreur('lu '+it.id,err); } }
 if(it.enigme){ const en=M.enigmes[it.enigme]; if(en) appelE(en,'interagir',j,it,{v:a.v,it:a.it,type:a.t||(a.v==='lu'?'lu':'e')}); } }
function utiliser(j,it){ const l=W.st.inv[j.id]; if(!l?.includes(it)) return; const D=DIFS[W.d];
 if(it==='piles'){ if(j.piles>95){ ev('non',j.k,'La lampe est déjà pleine.'); return; } j.piles=100; l.splice(l.indexOf(it),1); chg(); ev('msg',j.k,'Piles neuves.',''); ev('son','clic',j.x,j.z,.6); return; }
 if(it==='seringue'){ j.pv=Math.min(100,j.pv+40); l.splice(l.indexOf(it),1); chg(); ev('msg',j.k,'Ça pique… mais ça va mieux.',''); return; }
 if(it==='calmant'){ j.sm=Math.min(100,j.sm+45); l.splice(l.indexOf(it),1); chg(); ev('msg',j.k,'Les murs arrêtent de bouger.',''); return; }
 const o=OBJETS[it]||OBJETS[String(it).split('_')[0]]; if(o?.utiliser){ try{ o.utiliser(contexteZ(null),j,it); }catch(err){ erreur('utiliser '+it,err); } return; }
 ev('non',j.k,'Il faut l’utiliser sur quelque chose (vise et appuie sur E).'); }
function agirHote(id,a){ const j=W?.j[id]; if(!j) return; const M=carte(W.cle);
 if(a.k2==='tr') return triche(M,j,a);
 if(j.et===2) return;
 if(a.k2==='ping'&&Number.isFinite(a.x)&&Number.isFinite(a.z)&&Number.isFinite(a.y)){ if((j.tping||0)>W.t) return; j.tping=W.t+1.2; ev('ping',j.k,Math.round(a.x*10),Math.round(a.z*10),Math.round(borne(a.y,0,3)*10),[0,1,2,3].includes(a.g)?a.g:0); return; }
 if(a.k2==='sort'){ if(j.ca>=0) sortirCachette(j); return; }
 if(j.et!==0) return;
 if(a.k2==='po'&&Number.isInteger(a.i)) return actionPorte(M,j,a);
 if(a.k2==='in'&&Number.isInteger(a.i)) return actionInter(M,j,a);
 if(a.k2==='use'&&typeof a.it==='string') return utiliser(j,a.it);
 if(a.k2==='lache'&&typeof a.it==='string'){ const l=W.st.inv[j.id], i=l.indexOf(a.it); if(i<0||a.it==='lampe') return; l.splice(i,1); W.st.sol.push([++W.st.n,a.it,...posSol(M,j,j.x-Math.sin(j.a)*.6,j.z-Math.cos(j.a)*.6)]); chg(); bruit(j.x,j.z,5); ev('son','pose',j.x,j.z,.7); return; }
 if(a.k2==='ps'&&Number.isInteger(a.n)){ const i=W.st.sol.findIndex(q=>q[0]===a.n); if(i<0) return; const q=W.st.sol[i]; if(H(q[2]-j.x,q[3]-j.z)>2.6) return; W.st.sol.splice(i,1); W.st.inv[j.id].push(q[1]); chg(); ev('pris',j.k,q[1]); return; }
 if(a.k2==='don'&&Number.isInteger(a.k)&&typeof a.it==='string'){ const o=W.j[W.ids[a.k]]; if(!o||o===j||o.et===2||H(o.x-j.x,o.z-j.z)>2.8) return; const l=W.st.inv[j.id], i=l.indexOf(a.it); if(i<0||a.it==='lampe') return; l.splice(i,1); W.st.inv[o.id].push(a.it); chg(); ev('donne',j.k,o.k,a.it); return; } }
function triche(M,j,a){ if(!TRICHE) return; const E=contexteZ(null);
 if(a.q==='tp'&&Array.isArray(a.p)) teleporter(j,+a.p[0],+a.p[1],+a.p[2]||0);
 else if(a.q==='inv') j.invincible=!j.invincible;
 else if(a.q==='res'&&M.enigmes[a.e]) E.resoudre(a.e);
 else if(a.q==='flag') E.flag(a.f,a.v);
 else if(a.q==='souffle') { W.st.f.souffle=1; W.so.et=0; W.so.t=W.t; }
 else if(a.q==='doc'){ W.st.f.docteur=W.st.f.docteur?0:1; chg(); }
 else if(a.q==='docici'){ W.st.f.docteur=1; W.doc.x=j.x-Math.sin(j.a)*6; W.doc.z=j.z-Math.cos(j.a)*6; W.doc.et='patrouille'; W.doc.ch=null; }
 else if(a.q==='objets'){ for(const it of M.inter) if(it.prendre&&W.st.ob[it.i]!==0&&!W.st.inv[j.id].includes(it.prendre)) W.st.inv[j.id].push(it.prendre); chg(); }
 else if(a.q==='donne'&&typeof a.it==='string'){ W.st.inv[j.id].push(a.it); chg(); }
 else if(a.q==='sceaux'){ for(const l of 'ABC') E.sceau(l); }
 else if(a.q==='gagne') E.victoire();
 else if(a.q==='js') ev('js',j.k,a.t||'docteur');
 else if(a.q==='hal') ev('hal',j.k,a.t||'');
 else if(a.q==='blesse'){ j.pv=5; j.sm=10; }
 else if(a.q==='terre') tomber(j); }

/* ---------- Le Docteur ---------- */
function ouvrePorteIA(M,i){ const p=M.portes[i]; return p.docteur!==false&&!porteVerrou(W.st,M,i)&&p.type!=='grille'; }
function marcher(M,o,bx,bz,vit,dt,ouvre,collision){ const st=W.st;
 if(o.pause>0){ o.pause-=dt; o.vx=o.vz=0; return false; }
 if(!o.ch||W.t>o.tch||H(bx-(o.cbx??1e9),bz-(o.cbz??1e9))>1.2){ o.ch=droit(M,st,o.x,o.z,bx,bz)?[[bx,bz]]:chemin(M,st,o.x,o.z,bx,bz,ouvre); o.tch=W.t+(o.ch&&o.ch.length>1?.9:.35); o.cbx=bx; o.cbz=bz; if(!o.ch){ o.tch=W.t+1.2; o.ch=[]; } }
 if(!o.ch.length){ o.vx=o.vz=0; return H(bx-o.x,bz-o.z)<.6; }
 const [tx,tz]=o.ch[0], dx=tx-o.x, dz=tz-o.z, d=H(dx,dz);
 if(d<.2){ o.ch.shift(); return !o.ch.length&&H(bx-o.x,bz-o.z)<.6; }
 const s=Math.min(d,vit*dt), nx=o.x+dx/d*s, nz=o.z+dz/d*s;
 const c=celG(M.G,nx+dx/d*.3,nz+dz/d*.3), p=c>=0?M.G.P[c]:0;
 if(p&&!porteOuverte(st,M,p-1)){ if(ouvre&&ouvre(p-1)){ st.po[p-1][0]=1; chg(); ev('porte',p-1,1); bruit(M.portes[p-1].x,M.portes[p-1].z,5); o.pause=.55; } else { o.ch=null; o.tch=0; } o.vx=o.vz=0; return false; }
 if(collision){ const r=resoudre(M,st,nx,nz,.24); o.x=r[0]; o.z=r[1]; } else { o.x=nx; o.z=nz; }
 o.vx=dx/d*vit; o.vz=dz/d*vit; const ca=Math.atan2(-o.vx,-o.vz); o.a=angle(o.a+angle(ca-o.a)*Math.min(1,dt*8)); return false; }
function voitJoueur(M,d,j,D){ const dist=H(j.x-d.x,j.z-d.z), portee=D.vue*(j.lampe&&j.piles>0?1.4:1)*(j.acc?.55:1)*(lumiereProche(M,W.st,j.x,j.z)?1.25:1); if(dist>portee) return false;
 if(dist>2.2){ const fx=-Math.sin(d.a), fz=-Math.cos(d.a); if((fx*(j.x-d.x)+fz*(j.z-d.z))/dist<.4) return false; } return vue(M,W.st,d.x,d.z,j.x,j.z); }
function pointLoin(M,dmin,dmax){ const vis=debout(); if(!vis.length) return null; const cible=vis[Math.floor(Math.random()*vis.length)], zc=zoneDe(M,cible.x,cible.z);
 const l=M.patr.filter(p=>{ const dd=H(p.x-cible.x,p.z-cible.z); return dd>=dmin&&dd<=dmax&&!vis.some(j=>H(p.x-j.x,p.z-j.z)<dmin||vue(M,W.st,j.x,j.z,p.x,p.z)); });
 const l2=l.filter(p=>p.zone===zc?.id); const L=l2.length?l2:l; if(L.length) { const p=L[Math.floor(Math.random()*L.length)]; return [p.x,p.z]; }
 for(let k=0;k<30;k++){ const c=caseLibre(M,W.st,cible.x,cible.z,dmin,dmax,5); if(c&&!vis.some(j=>vue(M,W.st,j.x,j.z,c[0],c[1]))) return c; } return null; }
function majDocteur(M,dt){ const d=W.doc, D=DIFS[W.d], st=W.st;
 if(!st.f.docteur){ d.et='off'; return; }
 if(d.et==='off'){ const p=pointLoin(M,14,30); if(!p) return; d.x=p[0]; d.z=p[1]; d.et='patrouille'; d.ch=null; d.pt=null; }
 d.frappe-=dt;
 const cand=debout().filter(j=>j.ca<0&&!j.invincible);
 let vu=null, vd=1e9; if(d.et!=='recul') for(const j of cand){ if(voitJoueur(M,d,j,D)){ const q=H(j.x-d.x,j.z-d.z); if(q<vd){ vd=q; vu=j; } } }
 if(vu){ if(d.et!=='poursuite'){ ev('chasse',vu.k); d.ch=null; } d.et='poursuite'; d.cible=vu.id; d.pp=[vu.x,vu.z]; d.tperdu=0; d.vuT=W.t; }
 if(!vu&&d.et!=='poursuite'&&d.et!=='recul'&&d.et!=='fouille') for(const b of W.bruits){ if(b.lu) continue; b.lu=1; if(H(b.x-d.x,b.z-d.z)<b.r*D.ouie){ d.et='enquete'; d.pp=[b.x,b.z]; d.ch=null; d.tr=0; } }
 let near=1e9; for(const j of debout()) near=Math.min(near,H(j.x-d.x,j.z-d.z));
 /* anti-blocage : point de patrouille inaccessible (porte verrouillée…) ou Docteur coincé → on en choisit un autre */
 if((d.et==='patrouille'||d.et==='recul')&&d.pt){ const bouge=H(d.x-(d.bx0??d.x+9),d.z-(d.bz0??0))>.4; if(bouge||d.pause>0){ d.bx0=d.x; d.bz0=d.z; d.bloque=0; } else { d.bloque=(d.bloque||0)+dt; if(d.bloque>(d.ch&&!d.ch.length?1.5:5)){ d.bloque=0; d.bx0=d.x; d.bz0=d.z; d.pt=choisirPatrouille(M,d,d.et==='recul'); d.ch=null; } } }
 if(d.et==='patrouille'){ if(!d.pt||marcher(M,d,d.pt[0],d.pt[1],1.35,dt,i=>ouvrePorteIA(M,i))){ d.pt=choisirPatrouille(M,d); d.ch=null; }
  if(near>30){ d.loin+=dt; if(d.loin>22){ d.loin=0; const p=pointLoin(M,13,26); if(p){ d.x=p[0]; d.z=p[1]; d.ch=null; d.pt=null; } } } else d.loin=0; }
 else if(d.et==='enquete'){ if(marcher(M,d,d.pp[0],d.pp[1],2.1,dt,i=>ouvrePorteIA(M,i))||!d.ch){ d.et='recherche'; d.tr=7+3*D.fouille; d.fc=-1; d.ch=null; } }
 else if(d.et==='poursuite'){ const j=W.j[d.cible];
  if(!j||j.et!==0||j.invincible){ d.et='recherche'; d.tr=6; d.fc=-1; d.ch=null; }
  else if(j.ca>=0){ if(W.t-d.vuT<1.6){ d.et='fouille'; d.fc=j.ca; d.ch=null; d.sure=1; } else { d.et='recherche'; d.tr=8; d.fc=-1; d.ch=null; } }
  else { if(!vu){ d.tperdu+=dt; if(d.tperdu>3.2){ d.et='recherche'; d.tr=8+4*D.fouille; d.fc=-1; d.ch=null; } }
   const tx=vu?j.x:d.pp[0], tz=vu?j.z:d.pp[1]; if(vu&&vd<7&&droit(M,st,d.x,d.z,j.x,j.z)) d.ch=[[tx,tz]], d.tch=W.t+.25, d.cbx=tx, d.cbz=tz;
   marcher(M,d,tx,tz,D.vitDoc*(vd<3?1.08:1),dt,i=>ouvrePorteIA(M,i));
   if(vu&&vd<1.15&&d.frappe<=0) frapper(M,j); } }
 else if(d.et==='recherche'){ d.tr-=dt;
  if(d.fc<0&&!d.ch?.length){ const l=M.cach.filter(c=>H(c.x-d.pp[0],c.z-d.pp[1])<9&&!(d.vus||[]).includes(c.i)); if(l.length&&Math.random()<D.fouille+.15){ const c=l.sort((a,b)=>H(a.x-d.x,a.z-d.z)-H(b.x-d.x,b.z-d.z))[0]; d.fc=c.i; d.et='fouille'; d.sure=0; d.ch=null; } else { const c=caseLibre(M,st,d.pp[0],d.pp[1],1,5,8); if(c) d.pp2=c; } }
  if(d.et==='recherche'){ const p=d.pp2||d.pp; if(marcher(M,d,p[0],p[1],1.7,dt,i=>ouvrePorteIA(M,i))) d.pp2=null; }
  if(d.tr<=0){ d.et='patrouille'; d.pt=null; d.ch=null; d.vus=[]; } }
 else if(d.et==='fouille'){ const c=M.cach[d.fc]; if(!c){ d.et='recherche'; d.tr=4; return; }
  if(marcher(M,d,c.sortie[0],c.sortie[1],d.sure?D.vitDoc:1.8,dt,i=>ouvrePorteIA(M,i))){ d.vus=(d.vus||[]).concat(c.i); ev('fouille',c.i); d.pause=1.1; const k=st.ca[c.i];
   if(k!==undefined&&(d.sure||Math.random()<D.fouille+.25)){ const j=W.j[W.ids[k]]; sortirCachette(j,true); ev('js',j.k,'docteur'); frapper(M,j,true); }
   else { d.et='recherche'; d.tr=Math.max(d.tr,3); d.fc=-1; } d.ch=null; } }
 else if(d.et==='recul'){ d.recul-=dt; if(!d.pt||marcher(M,d,d.pt[0],d.pt[1],1.6,dt,i=>ouvrePorteIA(M,i))) d.pt=choisirPatrouille(M,d,true); if(d.recul<=0){ d.et='patrouille'; d.pt=null; } } }
function choisirPatrouille(M,d,loin){ const vis=debout(); const zones=new Set(vis.map(j=>zoneDe(M,j.x,j.z)?.id));
 let l=M.patr.filter(p=>zones.has(p.zone)&&H(p.x-d.x,p.z-d.z)>4); if(loin) l=l.filter(p=>vis.every(j=>H(p.x-j.x,p.z-j.z)>12)); if(!l.length) l=M.patr.filter(p=>H(p.x-d.x,p.z-d.z)>4);
 if(l.length){ const p=l[Math.floor(Math.random()*l.length)]; return [p.x,p.z]; }
 const c=vis.length?caseLibre(M,W.st,vis[0].x,vis[0].z,loin?14:5,loin?24:16):null; return c||[d.x+alea(-4,4),d.z+alea(-4,4)]; }
function frapper(M,j,deCachette){ const d=W.doc; d.frappe=2.5; ev('frappe',j.k); ev('js',j.k,'docteur'); if(DIFS[W.d].pv&&W.d===0&&j.pv>60&&!deCachette){ j.pv=25; ev('msg',j.k,'Le scalpel t’a entaillé… Cours !','#ff6b6b'); } else tomber(j); d.et='recul'; d.recul=9; d.pt=choisirPatrouille(M,d,true); d.ch=null; bruit(j.x,j.z,12); }

/* ---------- Les patients figés : ils n'avancent que quand personne ne les regarde ---------- */
function regarde(M,j,x,z){ if(j.et!==0||j.ca>=0||j.parti) return false; const dx=x-j.x, dz=z-j.z, d=H(dx,dz); if(d>26) return false; if(d<.7) return true; const fx=-Math.sin(j.a), fz=-Math.cos(j.a); if((fx*dx+fz*dz)/d<.72) return false; return vue(M,W.st,j.x,j.z,x,z); }
function majFiges(M,dt){ const D=DIFS[W.d], st=W.st;
 W.fg.forEach((g,i)=>{ const f=M.figes[i]; if(f.flag&&!st.f[f.flag]){ return; }
  const cand=debout().filter(j=>j.ca<0&&!j.invincible); let c=null, cd=1e9; for(const j of cand){ const q=H(j.x-g.x,j.z-g.z); if(q<cd&&q<f.portee){ cd=q; c=j; } } if(!c){ g.vx=g.vz=0; return; }
  if(joueurs().some(j=>regarde(M,j,g.x,g.z))){ g.vx=g.vz=0; g.ch=null; return; }
  g.pose=(g.pose+1)%7; marcher(M,g,c.x,c.z,D.figVit,dt,null);
  if(cd<.85){ c.pv-=28*D.degats; c.sm=Math.max(0,c.sm-22); ev('fige',c.k,i); ev('js',c.k,'fige'); bruit(c.x,c.z,6); if(c.pv<=0) tomber(c); g.x=g.x0; g.z=g.z0; g.ch=null; } }); }

/* ---------- Le Souffle : les lumières vacillent, un grondement monte… cachez-vous ---------- */
function majSouffle(M,dt){ const so=W.so, D=DIFS[W.d]; if(!W.st.f.souffle){ so.t=null; if(so.et) so.et=0; return; }
 if(so.t===null) so.t=W.t+alea(D.souffle[0]*.45,D.souffle[1]*.45);
 if(so.et===0&&W.t>=so.t){ so.et=1; so.fin=W.t+5; ev('souffle',1); }
 else if(so.et===1&&W.t>=so.fin){ so.et=2; so.fin=W.t+1.4; ev('souffle',2);
  for(const j of debout()){ if(j.ca>=0||j.invincible) continue; if(W.d===0&&j.acc&&!j.lampe) continue; j.pv-=36*D.degats; j.sm=Math.max(0,j.sm-20); ev('souffle_t',j.k); if(j.pv<=0) tomber(j); } }
 else if(so.et===2&&W.t>=so.fin){ so.et=0; so.t=W.t+alea(...D.souffle); ev('souffle',0); } }

/* ---------- Les bots (compagnons) ---------- */
function cachetteLibre(M,x,z,r){ let b=null,bd=r; for(const c of M.cach){ if(W.st.ca[c.i]!==undefined) continue; const d=H(c.sortie[0]-x,c.sortie[1]-z); if(d<bd&&vue(M,W.st,x,z,c.sortie[0],c.sortie[1])){ bd=d; b=c; } } return b; }
function meneur(j){ let b=null,bd=1e9; for(const o of debout()){ if(o.bot||o===j) continue; const d=H(o.x-j.x,o.z-j.z); if(d<bd){ bd=d; b=o; } } return b; }
function majBot(M,j,dt){ const b=j.bt, st=W.st, D=DIFS[W.d]; j.lampe=1; j.piles=100; j.rel=-1; j.tient=-1; j.court=0; if(j.et!==0) return;
 const docD=W.doc.et!=='off'?H(W.doc.x-j.x,W.doc.z-j.z):1e9, menace=W.doc.et==='poursuite'&&W.doc.cible===j.id;
 if(j.ca>=0){ if(W.so.et===0&&W.t>(b.sortir||0)&&!(docD<9&&W.doc.et!=='patrouille')) sortirCachette(j); return; }
 let but=null, vit=VIT.marche;
 if(W.so.et===1||(menace&&docD<7)){ const c=cachetteLibre(M,j.x,j.z,W.so.et===1?16:7); if(c){ but=c.sortie; vit=VIT.court; if(H(c.sortie[0]-j.x,c.sortie[1]-j.z)<.8){ entrerCachette(j,c.i); b.sortir=W.t+(W.so.et?2:9); return; } } else if(menace){ const m=meneur(j); const fx=j.x-(W.doc.x-j.x), fz=j.z-(W.doc.z-j.z); const c2=caseLibre(M,st,fx,fz,0,3,6); but=c2||(m?[m.x,m.z]:null); vit=VIT.court; } }
 if(!but){ const bas=joueurs().filter(o=>o.et===1).sort((p,q)=>H(p.x-j.x,p.z-j.z)-H(q.x-j.x,q.z-j.z))[0];
  if(bas&&H(bas.x-j.x,bas.z-j.z)<45&&!(docD<5)){ if(H(bas.x-j.x,bas.z-j.z)<1.3){ j.rel=bas.k; j.vx=j.vz=0; return; } but=[bas.x,bas.z]; vit=VIT.court; } }
 if(!but&&W.t>(b.aideT||0)){ b.aideT=W.t+1; b.aide=null; const z=zoneDe(M,j.x,j.z); for(const id of M.liste){ const en=M.enigmes[id]; if(st.r[id]||!en.aideBot||(z&&en.zone!==z.id)) continue; const r=appelE(en,'aideBot',j); if(r){ b.aide={...r,ox:en.ox,oz:en.oz}; break; } } }
 if(!but&&b.aide){ const a=b.aide; if(a.dire&&W.t>(b.dit?.[a.dire]||0)){ (b.dit||(b.dit={}))[a.dire]=W.t+25; ev('st',-1,a.dire,S.e.noms?.[j.id]||'Bot',5); }
  if(a.tenir){ const it=interParId(M,a.tenir); if(it){ if(H(it.x-j.x,it.z-j.z)<1.3){ j.tient=it.i; j.vx=j.vz=0; j.a=Math.atan2(-(it.x-j.x),-(it.z-j.z)); return; } but=[it.x,it.z]; } }
  else if(a.aller){ but=[a.aller[0]+a.ox,a.aller[1]+a.oz]; if(H(but[0]-j.x,but[1]-j.z)<.25){ j.vx=j.vz=0; return; } } }
 if(!but){ const m=meneur(j); if(m){ const d=H(m.x-j.x,m.z-j.z); if(d>26&&!joueurs().some(o=>!o.bot&&o.et===0&&vue(M,st,o.x,o.z,j.x,j.z))){ const c=caseLibre(M,st,m.x,m.z,1.2,3,10); if(c) teleporter(j,c[0],c[1],m.a); return; } if(d>2.4) { but=[m.x,m.z]; vit=d>7?VIT.court:VIT.marche; } } }
 if(but){ marcher(M,j,but[0],but[1],vit,dt,i=>!porteVerrou(st,M,i)&&M.portes[i].type!=='grille',true); j.court=vit>VIT.marche?1:0; if(j.court) b.bruit=(b.bruit||0)+dt; }
 else { j.vx=j.vz=0; const m=meneur(j); if(m) j.a=angle(j.a+angle(Math.atan2(-(m.x-j.x),-(m.z-j.z))-j.a)*Math.min(1,dt*3)); } }

/* ---------- Un pas de simulation ---------- */
function avancer(dt){ const M=carte(W.cle), D=DIFS[W.d], st=W.st; if(W.fini) return; W.t+=dt;
 for(let i=W.tm.length-1;i>=0;i--) if(W.t>=W.tm[i].t){ const t=W.tm.splice(i,1)[0]; try{ t.fn(t.E); }catch(err){ erreur('apres',err); } }
 for(const j of joueurs()){ j._rel=0;
  /* un joueur qui a quitté la page (absent du salon) : ses objets tombent par terre et il ne compte plus (portes « tout le monde ensemble », fin, Docteur) */
  const ab=!j.bot&&typeof S!=='undefined'&&S?.j&&(!S.j[j.id]||!!S.j[j.id].abs);
  if(ab&&!j.parti){ j.parti=1; j.tient=-1; j.rel=-1; if(j.ca>=0) sortirCachette(j,true); const l=W.st.inv[j.id]||[]; for(const it of l) if(it!=='lampe') W.st.sol.push([++W.st.n,it,...posSol(carte(W.cle),j,j.x+alea(-.4,.4),j.z+alea(-.4,.4))]); W.st.inv[j.id]=['lampe']; chg(); ev('msg',-1,(S.e?.noms?.[j.id]||'Un joueur')+' a quitté la partie : ses objets sont restés par terre.','#ffb36b'); }
  else if(!ab&&j.parti){ j.parti=0; j.tp++; } }
 for(const j of joueurs()){ if(j.parti) continue;
  if(j.bot) majBot(M,j,dt);
  if(j.et===0){
   const mv=H(j.x-j.ox,j.z-j.oz)/dt; j.vit=j.vit*.8+Math.min(8,mv)*.2; if(!j.bot){ j.vx=(j.x-j.ox)/dt; j.vz=(j.z-j.oz)/dt; } j.ox=j.x; j.oz=j.z;
   if(j.court&&j.vit>3.2&&W.t>(j.tbruit||0)){ j.tbruit=W.t+.4; bruit(j.x,j.z,11); } else if(!j.acc&&j.vit>1.5&&W.t>(j.tbruit||0)){ j.tbruit=W.t+.6; bruit(j.x,j.z,3.2); }
   const lampe=j.lampe&&j.piles>0; if(lampe&&!j.bot&&j.ca<0){ j.piles=Math.max(0,j.piles-dt*100/D.piles); if(j.piles<=0){ j.lampe=0; ev('piles',j.k); } }
   const ecl=lumiereProche(M,st,j.x,j.z);
   if(j.ca>=0) j.sm-=dt*.12*D.sm; else if(ecl) j.sm+=dt*.55; else if(lampe) j.sm-=dt*.05*D.sm; else j.sm-=dt*.85*D.sm;
   if(W.doc.et!=='off'&&j.ca<0&&regarde(M,j,W.doc.x,W.doc.z)&&H(W.doc.x-j.x,W.doc.z-j.z)<15) j.sm-=dt*4*D.sm;
   j.sm=borne(j.sm,0,100); if(j.sm<=0&&!j.invincible) j.pv-=dt*1.2*D.degats; if(W.d===0&&j.pv<70) j.pv+=dt*.25;
   if(j.invincible){ j.pv=100; j.sm=Math.max(j.sm,50); }
   if(j.pv<=0){ tomber(j); continue; }
   if(j.rel>=0){ const o=W.j[W.ids[j.rel]]; if(o&&o.et===1&&H(o.x-j.x,o.z-j.z)<1.9){ o._rel=1; o.relp+=dt; if(o.relp>=4) relever(o); } }
   for(const t of M.trig){ const ins=j.ca<0&&j.x>=t.x0&&j.x<=t.x1&&j.z>=t.z0&&j.z<=t.z1, avant=!!j.dans[t.i]; if(ins===avant) continue; j.dans[t.i]=ins;
    if(j.bot&&!t.bots) continue; if(ins&&t.quand&&!(t.une&&st.tf[t.id])){ if(t.une){ st.tf[t.id]=1; chg(); } try{ t.quand(contexteZ(zoneInfo(M,t.zone)),j); }catch(err){ erreur('declencheur '+t.id,err); } }
    if(!ins&&t.sortie){ try{ t.sortie(contexteZ(zoneInfo(M,t.zone)),j); }catch(err){ erreur('declencheur '+t.id,err); } } } }
  else if(j.et===1){ if(W.t-j.bas>D.saigne&&!j.invincible) mourir(j); }
  else if(j.et===2&&D.renait&&W.t-j.tmort>D.renait&&debout().length) renaitre(j); }
 for(const j of joueurs()) if(j.et===1&&!j._rel) j.relp=Math.max(0,j.relp-dt*2);
 majDocteur(M,dt); majFiges(M,dt); majSouffle(M,dt);
 for(const p of M.portes){ const q=st.po[p.i]; if(q[1]&&p.verrou&&!p.verrou.code&&!p.verrou.pied&&!p.verrou.cle&&!p.verrou.bloque&&!p.verrou.objet&&verrouOk(M,{id:''},p.verrou)){ q[1]=0; if(p.auto!=='non'){ q[0]=1; ev('porte',p.i,1); } chg(); if(p.sceaux) ev('grille',p.i); } }
 for(const id of M.liste){ const en=M.enigmes[id]; if(en.avancer) appelE(en,'avancer',dt); }
 for(const z of M.zones) if(z.def.avancer) appelZ(z,'avancer',dt);
 for(const s of M.scripts||[]) if(s.avancer) appelS(s,'avancer',dt);
 W.bruits=W.bruits.filter(b=>b.t>W.t-1.5);
 if(!debout().length){ W.tdef+=dt; if(W.tdef>4&&!(DIFS[W.d].renait&&joueurs().some(j=>j.et===2)&&joueurs().some(j=>j.et===1))) { W.fini='defaite'; W.raison='Plus personne ne tient debout.'; } } else W.tdef=0;
 if(!joueurs().some(j=>!j.bot)&&W.t>5){ W.fini='defaite'; W.raison='Plus aucun joueur.'; }
 /* tous les humains sont morts (sans réveil possible) : les robots seuls ne peuvent pas finir la partie */
 else if(!W.fini&&!DIFS[W.d].renait&&!joueurs().some(j=>!j.bot&&!j.parti&&j.et<2)){ W.tdefH=(W.tdefH||0)+dt; if(W.tdefH>3){ W.fini='defaite'; W.raison='Personne n’est sorti vivant du Pavillon 13.'; } } else W.tdefH=0; }

/* ---------- Ce que l'hôte envoie ---------- */
function paquet(){ const d=W.doc;
 return {t:r1(W.t),sv:W.sv,f:W.fini?(W.fini==='victoire'?1:2):0,
  j:W.ids.map(id=>{ const j=W.j[id]; return [r2(j.x),r2(j.z),r2(j.a),r2(j.p),j.et,Math.round(j.pv),Math.round(j.sm),(j.lampe?1:0)|(j.uv?2:0)|(j.court?4:0)|(j.acc?8:0)|(j.invincible?16:0),j.ca,Math.round(j.piles),j.tp,Math.round(j.relp*10),j.et===1?Math.ceil(DIFS[W.d].saigne-(W.t-j.bas)):j.et===2&&DIFS[W.d].renait?Math.ceil(DIFS[W.d].renait-(W.t-j.tmort)):0,j.tient,j.rel,j.morts]; }),
  d:[r1(d.x),r1(d.z),r2(d.a),ETATS_DOC.indexOf(d.et),Math.round(H(d.vx||0,d.vz||0)*10),d.cible?W.ids.indexOf(d.cible):-1],
  g:W.fg.map(g=>[r1(g.x),r1(g.z),r2(g.a),g.vx||g.vz?1:0,g.pose]),
  so:[W.so.et,W.so.et?Math.ceil((W.so.fin-W.t)*10):0],
  ev:W.ev.filter(e=>e[1]>W.t-4).map(e=>[e[0],...e.slice(2)])}; }
/* Je deviens l'hôte en pleine partie : je reconstruis le monde depuis le dernier paquet + le dernier état reçus */
function reprendre(e,h,st){ creerMonde(e); W.t=h.t; W.evn=(h.ev.at(-1)?.[0]||0)+1000; if(st) W.st=JSON.parse(JSON.stringify(st)); W.sv=(h.sv||1)+50;
 h.j.forEach((q,k)=>{ const j=W.j[W.ids[k]]; if(!j) return; Object.assign(j,{x:q[0],z:q[1],a:q[2],p:q[3],et:q[4],pv:q[5],sm:q[6],lampe:q[7]&1,uv:(q[7]>>1)&1,ca:q[8],piles:q[9],tp:q[10]+5,relp:q[11]/10,ox:q[0],oz:q[1],morts:q[15]||0}); W.morts+=j.morts; if(j.et===1) j.bas=W.t-(DIFS[W.d].saigne-q[12]); if(j.et===2) j.tmort=W.t-(DIFS[W.d].renait-q[12]); });
 const d=W.doc; Object.assign(d,{x:h.d[0],z:h.d[1],a:h.d[2],et:ETATS_DOC[h.d[3]]||'patrouille',ch:null,pt:null}); if(d.et==='poursuite'||d.et==='fouille'){ d.et='recherche'; d.pp=[d.x,d.z]; d.tr=5; d.fc=-1; }
 h.g.forEach((q,i)=>{ const g=W.fg[i]; if(g){ g.x=q[0]; g.z=q[1]; g.a=q[2]; } }); W.so.et=h.so[0]; W.so.fin=W.t+h.so[1]/10; }

/* ================================================================================================
   CÔTÉ JOUEUR : ce que je reçois, ce que je fais
   ================================================================================================ */
let V=null, seq=Date.now();
function preparerV(e){ if(V?.cle===e.seed) return V; V={cle:e.seed,h:null,d:null,st:null,sv:0,moi:null,vus:new Set(),env:0,sel:0,ui:null,msgs:[],sts:[],cible:null,tp:0,peur:0,sec:0,rouge:0,fondu:1,lampe:1,uv:0,accT:0,courT:0,end:1,essouffle:0,tient:-1,rel:-1,eTenu:false,spec:0,autres:{},hudT:0,html:{},jsT:0,hal:[],halT:alea(20,40),err:[]}; return V; }
const monIndex=()=>S.e.ids?S.e.ids.indexOf(moi):-1;
const nomK=k=>esc(S.e.noms?.[S.e.ids?.[k]]||'?');
function decoder(h){ const ids=S.e.ids||[];
 return {t:h.t,f:h.f,sv:h.sv,j:h.j.map((q,k)=>({id:ids[k],k,x:q[0],z:q[1],a:q[2],p:q[3],et:q[4],pv:q[5],sm:q[6],lampe:q[7]&1,uv:(q[7]>>1)&1,court:(q[7]>>2)&1,acc:(q[7]>>3)&1,inv:(q[7]>>4)&1,ca:q[8],piles:q[9],tp:q[10],relp:q[11]/10,cpt:q[12],tient:q[13],rel:q[14],bot:estBot(ids[k]||'b:')})),
  d:{x:h.d[0],z:h.d[1],a:h.d[2],et:ETATS_DOC[h.d[3]]||'off',v:h.d[4]/10,cible:h.d[5]},g:h.g.map(q=>({x:q[0],z:q[1],a:q[2],bouge:q[3],pose:q[4]})),so:{et:h.so[0],reste:h.so[1]/10},ev:h.ev}; }
function appliquer(h,st){ if(!V) return; V.h=h; V.recu=performance.now(); if(st){ V.st=st; V.sv=h.sv; } V.d=decoder(h); const q=V.d.j[monIndex()];
 if(q){ if(!V.moi){ V.moi={x:q.x,z:q.z,a:q.a,p:0,vx:0,vz:0,bob:0,h:OEIL}; V.tp=q.tp; }
  if(q.tp!==V.tp){ V.moi.x=q.x; V.moi.z=q.z; V.moi.a=q.a; V.moi.vx=V.moi.vz=0; V.tp=q.tp; } }
 /* arrivé en cours de partie (pas dans l'équipe) : spectateur, la caméra suit les autres */
 else if(!V.moi&&V.d.j.length){ const o=V.d.j[0]; V.moi={x:o.x,z:o.z,a:o.a,p:0,vx:0,vz:0,bob:0,h:OEIL,spect:1}; }
 for(const e of V.d.ev) if(!V.vus.has(e[0])){ V.vus.add(e[0]); try{ evenement(e); }catch(err){ console.error(err); } } }
function recevoirPV(m){ if(!V||m.p!==S.pas) return;
 if(m.h&&m.de===S.hote&&!estHote()){ if(m.n<=(V.hn||0)&&V.hd===m.de) return; V.hn=m.n; V.hd=m.de; appliquer(m.h,m.st||null); }
 if(estHote()&&W&&Array.isArray(m.e)&&m.e.length>=8&&m.e.every(Number.isFinite)){ const j=W.j[m.de]; if(!j||j.bot) return; const M=carte(W.cle);
  if(m.e[7]===j.tp&&j.et<=1&&j.ca<0&&H(m.e[0]-j.x,m.e[1]-j.z)<4&&libre(M,W.st,m.e[0],m.e[1],.05)){ j.x=m.e[0]; j.z=m.e[1]; }
  j.a=m.e[2]; j.p=m.e[3]; const f=m.e[4]; j.lampe=(f&1)&&j.piles>0?1:0; j.uv=(f>>1)&1&&W.st.inv[j.id]?.includes('uv')?1:0; j.court=(f>>2)&1; j.acc=(f>>3)&1; j.tient=m.e[5]|0; j.rel=m.e[6]|0; } }
if(typeof recevoirTR==='function'){ const av=recevoirTR; recevoirTR=m=>S?.jeu===K?recevoirPV(m):av(m); }
const flagsMoi=()=>(V.lampe&&!V.uv?1:0)|(V.uv?2:0)|(V.court?4:0)|(V.acc?8:0);
function envoiPos(t){ if(!V?.d) return; const h=estHote()&&W, m=V.moi, q=V.d.j[monIndex()], actif=!!(q&&q.et<2&&m);
 const bouge=actif&&(H(m.vx,m.vz)>.15||Math.abs(angle(m.a-(V.ea??0)))>.03||Math.abs(m.p-(V.ep??0))>.03||V.tient>=0||V.rel>=0);
 if(t-V.env<(h?140:bouge?100:450)) return; V.env=t; if(m){ V.ea=m.a; V.ep=m.p; }
 const g={ty:'t',p:S.pas,n:++seq,e:actif?[r2(m.x),r2(m.z),r2(m.a),r2(m.p),flagsMoi(),V.tient,V.rel,V.tp]:null};
 if(h){ g.h=paquet(); if(W.sv!==V.svEnv||t-(V.stT||0)>2500){ g.st=W.st; V.svEnv=W.sv; V.stT=t; } }
 if(!g.e&&!g.h) return; envoyer(g); }
const action=a=>agir(a);

/* ---------- Messages à l'écran ---------- */
function dire(t,c='#f2efe6',d=3400){ if(!V) return; V.msgs.push({t,c,f:performance.now()+d}); if(V.msgs.length>4) V.msgs.shift(); }
function sousTitre(t,qui,d=4){ if(!V) return; V.sts.push({t,qui,f:performance.now()+d*1000}); if(V.sts.length>3) V.sts.shift(); }
function posSon(x,z){ return x==null?null:[x,z]; }
function evenement(e){ const [,ty,a,b,c,d]=e, k=monIndex(), mien=a===k||a===-1, M=carte(V.cle);
 if(ty==='ping'){ const g=e[6]||0; ajouterPing(b/10,d/10,c/10,g,a); SON.joue('clic'); if(a!==k) sousTitre(PINGS[g]||PINGS[0],nomK(a),2.5); return; }
 if(ty==='msg'){ if(mien) dire(b,c||undefined); }
 else if(ty==='non'){ if(a===k){ dire(b,'#ffb3b3',2600); SON.joue('non'); } }
 else if(ty==='st'){ if(mien) { sousTitre(b,c,d); if(!c||/chuchot|\?\?\?|voix/i.test(c)) SON.joue('chuchote',null,null,.5); } }
 else if(ty==='son'){ SON.joue(a,b,c,d); }
 else if(ty==='fx'){ if(mien) effet(b,c); }
 else if(ty==='don'||ty==='pris'){ if(a===k){ const o=defObjet(b); dire((ty==='pris'?'Ramassé : ':'Obtenu : ')+o.ico+' '+nomObjet(b),'#ffe08a',2400); SON.joue('pris'); const l=V.st?.inv?.[moi]; if(l) V.sel=Math.max(0,l.length-1); } }
 else if(ty==='donne'){ if(b===k){ dire(nomK(a)+' te donne '+defObjet(c).ico+' '+nomObjet(c),'#ffe08a'); SON.joue('pris'); } else if(a===k) dire('Donné à '+nomK(b),'#ddd',1800); }
 else if(ty==='porte'){ const p=M.portes[a]; if(p) SON.joue(p.type==='grille'?'grille':b?'porte':'porteF',p.x,p.z,1); }
 else if(ty==='code'){ if(a===k){ if(b){ SON.joue('bon'); dire('Le cadenas s’ouvre.','#9be7b0',2000); } else { SON.joue('faux'); dire('Mauvais code.','#ffb3b3',2000); } } }
 else if(ty==='resolu'){ dire('✔ Énigme résolue'+(b?' : '+b:''),'#9be7b0',3500); SON.joue('resolu'); }
 else if(ty==='sceau'){ dire('🔴 Le sceau de l’aile '+a+' se brise… ('+b+'/3)','#ff7b6b',5500); SON.joue('sceau'); V.sec=Math.max(V.sec,.8); }
 else if(ty==='grille'){ dire('La grande grille de l’accueil s’ouvre dans un hurlement de métal…','#ffd166',5500); SON.joue('grille',M.portes[a]?.x,M.portes[a]?.z,1.4); V.sec=Math.max(V.sec,.5); }
 else if(ty==='flag'){ if(a==='courant'&&b){ dire('⚡ Le courant revient…','#ffe08a',3500); SON.joue('courant'); } }
 else if(ty==='chasse'){ if(a===k){ SON.joue('alerte'); V.peur=Math.max(V.peur,1); dire('IL T’A VU. COURS !','#ff3b3b',2200); } }
 else if(ty==='frappe'){ if(R) R.docAtt=performance.now(); const j=V.d.j[a]; SON.joue('frappe',j?.x,j?.z,1); if(a===k){ V.rouge=1; V.sec=1; } }
 else if(ty==='js'){ if(a===k) jumpscare(b); }
 else if(ty==='hal'){ if(mien) hallucination(b); }
 else if(ty==='terre'){ if(a===k) dire('Tu es à terre ! Un coéquipier doit te relever.','#ff6b6b',4500); else { dire(nomK(a)+' est à terre ! Vise-le et maintiens E pour le relever.','#ffb36b',4500); SON.joue('cri',V.d.j[a]?.x,V.d.j[a]?.z,.7); } }
 else if(ty==='mort'){ if(a===k){ dire('Tu es mort… Tu regardes les autres (E : changer de joueur).','#ff4040',6000); SON.joue('mort'); } else dire(nomK(a)+' est mort.','#ff8080',4000); }
 else if(ty==='releve'){ if(a===k) dire('On t’a relevé. Tiens bon.','#9be7b0'); else dire(nomK(a)+' est relevé·e.','#9be7b0',2200); }
 else if(ty==='renait'){ if(a===k){ dire('Tu te réveilles à l’accueil, le crâne en feu…','#c8d8ff',4500); V.fondu=1; } }
 else if(ty==='cache'||ty==='sort'){ const c2=M.cach[b]; SON.joue(c2?.type==='lit'?'tissu':'casier',c2?.x,c2?.z,.7); }
 else if(ty==='fouille'){ const c2=M.cach[a]; SON.joue('casier',c2?.x,c2?.z,1.3); }
 else if(ty==='souffle'){ if(a===1){ dire('Les lumières vacillent… Un grondement monte. CACHE-TOI !','#ff3b3b',4800); SON.joue('souffle'); } else if(a===2){ SON.joue('souffleF'); V.sec=Math.max(V.sec,.6); } }
 else if(ty==='souffle_t'){ if(a===k){ V.rouge=1; V.sec=1; dire('Le Souffle te traverse… tu as froid jusqu’aux os.','#c8d8ff',3500); } }
 else if(ty==='fige'){ if(a===k){ V.rouge=1; V.sec=.8; } }
 else if(ty==='piles'){ if(a===k){ dire('Les piles sont mortes… Trouve-en d’autres.','#ffb3b3',3500); SON.joue('clic'); } }
 else if(ty==='fondu'){ if(a===k) V.fondu=1; }
 else if(ty==='obj'){ dire('Objectif : '+a,'#d6c7ff',4200); }
 else if(ty==='tp'){} }

/* ---------- Commandes ---------- */
const touche={}, joy={id:null,x:0,y:0,dx:0,dy:0}, regard={id:null,x:0,y:0};
let sensi=+lsG('pv-sensi','1')||1;
const enJeu=()=>S?.jeu===K&&S.p==='course'&&V&&R?.pret;
const monJ=()=>V?.d?.j[monIndex()];
const inv=()=>V?.st?.inv?.[moi]||[];
const objetSel=()=>{ const l=inv(); const o=l[borne(V.sel,0,l.length-1)]; return o&&o!=='lampe'?o:null; };
addEventListener('keydown',e=>{ if(!enJeu()||/INPUT|TEXTAREA|SELECT/.test(document.activeElement?.tagName)) return; const c=e.code;
 if(V.ui){ if(uiTouche(e)) e.preventDefault(); return; }
 if(['Tab','Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','KeyE','KeyF','KeyR','KeyC','KeyG','KeyH','F1'].includes(c)||/^Digit\d$/.test(c)) e.preventDefault();
 touche[c]=1; if(e.repeat) return; SON.init();
 if(c==='KeyE') appuyerE(); else if(c==='KeyF') basculerLampe(); else if(c==='KeyR') basculerUV(); else if(c==='Tab'||c==='KeyI') ouvrirUI('inv'); else if(c==='KeyG') lacher(); else if(c==='KeyH'||c==='F1') ouvrirUI('aide'); else if(c==='KeyJ') ouvrirUI('carnet'); else if(c==='KeyM') ouvrirUI('plan'); else if(c==='KeyV') pinger();
 else if(c==='KeyC') V.accT=V.accT?0:1; else if(c==='Space'&&monJ()?.ca>=0) action({k2:'sort'}); else if(c==='KeyT'&&TRICHE) ouvrirUI('triche');
 else if(/^Digit[1-9]$/.test(c)){ const n=+c.slice(5)-1; if(n<inv().length) V.sel=n; } });
addEventListener('keyup',e=>{ touche[e.code]=0; if(e.code==='KeyE'&&V){ V.eTenu=false; } });
addEventListener('blur',()=>{ for(const k in touche) touche[k]=0; if(V) V.eTenu=false; joy.id=null; joy.dx=joy.dy=0; });
document.addEventListener('pointerlockchange',()=>{ if(R) R.verrou=document.pointerLockElement===R?.ren?.domElement; });
document.addEventListener('mousemove',e=>{ if(!R?.verrou||!V?.moi||V.ui) return; tourner(e.movementX*.0022*sensi,e.movementY*.0022*sensi); });
function tourner(dx,dy){ const m=V.moi, q=monJ(); if(!m) return; m.a=angle(m.a-dx); m.p=borne(m.p-dy,-1.35,1.3); if(q?.ca>=0){ const c=carte(V.cle).cach[q.ca]; if(c){ const d=angle(m.a-c.rot); if(Math.abs(d)>.9) m.a=angle(c.rot+Math.sign(d)*.9); m.p=borne(m.p,c.type==='lit'?-.2:-.5,.35); } } }
function selSuivant(s){ const n=inv().length; if(n) V.sel=((V.sel+s)%n+n)%n; }
function basculerLampe(){ const q=monJ(); if(V.uv){ V.uv=0; V.lampe=1; } else V.lampe=V.lampe?0:1; if(q&&q.piles<=0&&V.lampe) dire('Plus de piles…','#ffb3b3',1500); SON.joue('clic'); }
function basculerUV(){ if(!inv().includes('uv')){ dire('Tu n’as pas de lampe UV.','#bbb',1500); return; } V.uv=V.uv?0:1; SON.joue('clic'); if(V.uv) dire('Lampe UV allumée : cherche les écritures cachées.','#d6b3ff',2000); }
function lacher(){ const o=objetSel(); if(!o){ dire('Choisis d’abord un objet (molette ou 1 à 9).','#bbb',1600); return; } action({k2:'lache',it:o}); }
function appuyerE(){ const q=monJ(); if(!q){ if(V?.moi?.spect) V.spec++; return; } SON.init();
 if(q.et===2){ V.spec++; return; } if(q.ca>=0){ action({k2:'sort'}); return; }
 V.eTenu=true; const c=V.cible; if(!c) return; const M=carte(V.cle);
 if(c.k==='po'){ const p=M.portes[c.i]; if(porteVerrou(V.st,M,c.i)&&p.verrou?.code){ ouvrirUI('clavier',{porte:c.i,n:String(p.verrou.code).length,titre:p.verrou.titre||'Cadenas à code'}); return; } action({k2:'po',i:c.i}); return; }
 if(c.k==='s'){ action({k2:'ps',n:c.n}); return; }
 if(c.k==='ami'){ const o=objetSel(); if(o) action({k2:'don',k:c.j,it:o}); else dire('Choisis un objet pour le donner.','#bbb',1600); return; }
 if(c.k==='bas') return;
 if(c.k==='i'){ const it=M.inter[c.i]; if(it.maintenir) return; const ui=it.ui;
  if(ui==='note'){ V.carnet??=[]; if(!V.carnet.includes(it.i)) V.carnet.push(it.i); ouvrirUI('note',{it:it.i}); action({k2:'in',i:it.i,v:'lu'}); return; }
  if(ui&&ui!=='aucune'){ ouvrirUI(ui,{it:it.i}); return; }
  action({k2:'in',i:it.i,it:objetSel()}); } }
function majTenir(){ const c=V.cible, q=monJ(); V.tient=-1; V.rel=-1; if(V.forceTient!=null){ V.tient=V.forceTient; return; } if(!V.eTenu||!c||!q||q.et!==0||q.ca>=0) return; const M=carte(V.cle);
 if(c.k==='i'&&M.inter[c.i]?.maintenir) V.tient=c.i; else if(c.k==='bas') V.rel=c.j; }

/* viser : rayon depuis l'œil contre les boîtes des choses utilisables */
function rayBoite(ox,oy,oz,dx,dy,dz,x0,y0,z0,x1,y1,z1){ let tmin=0,tmax=1e9; for(const [o,d,a,b] of [[ox,dx,x0,x1],[oy,dy,y0,y1],[oz,dz,z0,z1]]){ if(Math.abs(d)<1e-8){ if(o<a||o>b) return null; } else { let t1=(a-o)/d, t2=(b-o)/d; if(t1>t2) [t1,t2]=[t2,t1]; tmin=Math.max(tmin,t1); tmax=Math.min(tmax,t2); if(tmin>tmax) return null; } } return tmin; }
function viser(){ const M=carte(V.cle), m=V.moi, q=monJ(); V.cible=null; if(!m||!q||q.et!==0||q.ca>=0||V.ui) return; const st=V.st||{};
 const oy=m.h, cp=Math.cos(m.p), fx=-Math.sin(m.a)*cp, fy=Math.sin(m.p), fz=-Math.cos(m.a)*cp; let best=null, bt=9;
 const test=(cx,cy,cz,w,h,d,info,max=PORTEE)=>{ if(Math.abs(cx-m.x)>4||Math.abs(cz-m.z)>4) return; const t=rayBoite(m.x,oy,m.z,fx,fy,fz,cx-w/2,cy-h/2,cz-d/2,cx+w/2,cy+h/2,cz+d/2); if(t!==null&&t<max&&t<bt){ bt=t; best=info; } };
 for(const it of M.inter){ if(st.ob?.[it.i]===0) continue; if(it.uv&&!V.uv) continue; const rot=Math.abs(Math.sin(it.rot||0))>.7; test(it.x,it.y,it.z,Math.max(rot?it.d:it.w,.3),Math.max(it.h,.25),Math.max(rot?it.w:it.d,.3),{k:'i',i:it.i}); }
 for(const p of M.portes) test(p.x,p.h/2,p.z,p.axe==='x'?p.l:.4,p.h,p.axe==='x'?.4:p.l,{k:'po',i:p.i},2.8);
 for(const s of st.sol||[]) test(s[2],.12,s[3],.45,.35,.45,{k:'s',n:s[0],it:s[1]});
 for(const j of V.d.j){ if(j.k===q.k||j.et===2) continue; const R2=V.autres[j.k]; const x=R2?.x??j.x, z=R2?.z??j.z; if(j.et===1) test(x,.3,z,1.1,.7,1.1,{k:'bas',j:j.k},2.4); else if(j.ca<0) test(x,1,z,.6,1.8,.6,{k:'ami',j:j.k},2.4); }
 if(best&&best.k!=='po'){ const px=m.x+fx*(bt-.3), pz=m.z+fz*(bt-.3); if(bt>.5&&!vue(M,st,m.x,m.z,px,pz)) best=null; }
 V.cible=best; }
function texteCible(){ const c=V.cible; if(!c) return ''; const M=carte(V.cle), st=V.st||{}, o=objetSel(), avec=o?` <small>avec ${defObjet(o).ico} ${esc(nomObjet(o))}</small>`:'';
 if(c.k==='po'){ const p=M.portes[c.i]; if(porteVerrou(st,M,c.i)) return '🔒 '+esc(p.verrou?.code?'Cadenas à code : E pour taper':p.verrou?.pied&&inv().includes('pied')?'E : forcer avec le pied-de-biche':p.verrou?.cle&&inv().includes(p.verrou.cle)?'E : déverrouiller ('+nomObjet(p.verrou.cle)+')':messageVerrou(p.verrou,p)); return (porteOuverte(st,M,c.i)?'Fermer':'Ouvrir')+(p.type==='grille'?' la grille':' la porte'); }
 if(c.k==='s') return 'Ramasser : '+defObjet(c.it).ico+' '+esc(nomObjet(c.it));
 if(c.k==='bas'){ const j=V.d.j[c.j]; return 'Maintiens E : relever '+nomK(c.j)+(j?.relp?' <b>'+Math.round(j.relp/4*100)+' %</b>':''); }
 if(c.k==='ami') return o?'Donner '+defObjet(o).ico+' à '+nomK(c.j):'';
 const it=M.inter[c.i]; if(it.k==='c'){ const occ=st.ca?.[it.cache]; return occ!==undefined?'Occupé ('+nomK(occ)+')':esc(it.texte); }
 if(it.maintenir){ const n=V.d.j.filter(j=>j.tient===it.i).length; return 'Maintiens E : '+esc(it.texte)+(n?' <b>('+n+')</b>':''); }
 return esc(it.texte)+(it.ui||it.k==='p'||it.prendre?'':avec); }

/* ---------- Mon déplacement ---------- */
function bougerMoi(dt){ const M=carte(V.cle), m=V.moi, q=monJ(); if(!q||!m) return;
 if(q.et===2){ return; }
 if(q.ca>=0){ const c=M.cach[q.ca]; if(c){ m.x+=(c.x-m.x)*Math.min(1,dt*10); m.z+=(c.z-m.z)*Math.min(1,dt*10); m.h+=((c.type==='lit'?.3:1.5)-m.h)*Math.min(1,dt*8); } m.vx=m.vz=0; V.court=0; V.acc=0; return; }
 let av=0, la=0; if(!V.ui){ av=(touche.KeyW||touche.ArrowUp?1:0)-(touche.KeyS||touche.ArrowDown?1:0); la=(touche.KeyD||touche.ArrowRight?1:0)-(touche.KeyA||touche.ArrowLeft?1:0);
  if(joy.id!==null){ const l=H(joy.dx,joy.dy); if(l>8){ const n=Math.max(l,48); la=joy.dx/n; av=-joy.dy/n; } } }
 const acc=q.et===0&&(touche.ControlLeft||touche.ControlRight||V.accT);
 let court=q.et===0&&!acc&&(touche.ShiftLeft||touche.ShiftRight||V.courT)&&av>.3;
 if(court&&V.end>0&&!V.essouffle){ V.end=Math.max(0,V.end-dt/(6.5)); if(V.end<=0){ V.essouffle=1; SON.joue('souffleCourt'); } } else { V.end=Math.min(1,V.end+dt/9); if(V.end>.35) V.essouffle=0; }
 if(V.essouffle) court=false;
 const vit=q.et===1?VIT.rampe:acc?VIT.acc:court?VIT.court:VIT.marche, n=H(av,la), k=n>1?1/n:1;
 const fx=-Math.sin(m.a), fz=-Math.cos(m.a), rx=Math.cos(m.a), rz=-Math.sin(m.a), wx=(fx*av+rx*la)*k*vit, wz=(fz*av+rz*la)*k*vit;
 const kk=Math.min(1,dt*(n?9:12)); m.vx+=(wx-m.vx)*kk; m.vz+=(wz-m.vz)*kk;
 [m.x,m.z]=deplacer(M,V.st,m.x,m.z,m.vx*dt,m.vz*dt);
 const sp=H(m.vx,m.vz); V.court=court&&sp>1?1:0; V.acc=acc?1:0;
 const bob0=m.bob; m.bob+=dt*sp*(court?2.6:2.3); if(Math.floor(bob0/PI)!==Math.floor(m.bob/PI)&&sp>.6) SON.pas(court?1:acc?.25:.55,zoneDe(M,m.x,m.z),m.x,m.z);
 const ht=q.et===1?.38:acc?1.02:OEIL; m.h+=(ht-m.h)*Math.min(1,dt*9); }

/* ================================================================================================
   L'ÉCRAN : interface par-dessus la 3D (HUD, inventaire, notes, claviers, aide, triche, tactile)
   ================================================================================================ */
const PV={el:null};
const fmt=t=>esc(t).replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/__(.+?)__/g,'<u>$1</u>').replace(/\n/g,'<br>');
function construireEcran(){ const el=document.createElement('div'); el.className='pv'; el.id='pv';
 el.innerHTML=`<div class="pv-3d" id="pv-3d"></div><div class="pv-ov pv-rouge" id="pv-rouge"></div><canvas class="pv-ov" id="pv-js"></canvas><div class="pv-ov pv-noir" id="pv-noir"></div>
 <div class="pv-viseur" id="pv-viseur"></div><div class="pv-info" id="pv-info"></div>
 <div class="pv-haut"><div class="pv-barres" id="pv-barres"></div><div class="pv-obj" id="pv-obj"></div><div class="pv-coin"><button data-pv="plein" title="Plein écran" aria-label="Plein écran">⛶</button><button data-pv="son" title="Son" aria-label="Couper le son">🔊</button><button data-pv="options" title="Réglages" aria-label="Réglages">⚙️</button><button data-pv="carnet" title="Carnet (J)" aria-label="Carnet">📓</button><button data-pv="plan" title="Plan (M)" aria-label="Plan">🗺️</button><button data-pv="ping" title="Montrer cet endroit à l’équipe (V)" aria-label="Ping">📍</button><button data-pv="aide" title="Commandes" aria-label="Commandes">❔</button>${TRICHE?'<button data-pv="triche" title="Triche" aria-label="Triche">🧪</button>':''}</div></div>
 <div class="pv-eq" id="pv-eq"></div><div class="pv-msgs" id="pv-msgs"></div><div class="pv-st" id="pv-st"></div><div class="pv-inv" id="pv-inv"></div>
 <div class="pv-tact" id="pv-tact" ${tactile()?'':'hidden'}><div class="pv-joy" id="pv-joy"><i></i></div>
  <div class="pv-bt"><button data-pv="bE" class="gros">✋</button><button data-pv="bL">🔦</button><button data-pv="bU">🟣</button><button data-pv="bC">🏃</button><button data-pv="bA">🧎</button><button data-pv="bI">🎒</button></div></div>
 <div class="pv-clic" id="pv-clic" hidden>Clique pour jouer<small>souris = regarder · ZQSD = marcher · E = utiliser · H = aide</small></div>
 <div class="pv-modal" id="pv-modal" hidden></div><div class="pv-voile" id="pv-voile"><div><h2>PAVILLON 13</h2><p id="pv-charge">Chargement…</p></div></div>`;
 el.addEventListener('pointerdown',()=>SON.init(),true);
 el.addEventListener('click',e=>{ const b=e.target.closest('[data-pv]'); if(!b) return; const k=b.dataset.pv; SON.init();
  /* téléphone : le « clic » qui suit le toucher qui vient d'ouvrir une fenêtre tombe sur un bouton de cette fenêtre (chiffre fantôme) */
  if(V?.ui&&b.closest('#pv-modal')&&performance.now()-(UI.t0||0)<450) return;
  if(k==='plein') pleinEcran(); else if(k==='son') b.textContent=SON.basculer()?'🔊':'🔇'; else if(k==='aide'||k==='options'||k==='triche'||k==='carnet'||k==='plan') ouvrirUI(k); else if(k==='ping') pinger(); else if(k.startsWith('cn:')) ouvrirUI('note',{it:+k.slice(3),duCarnet:1});
  else if(k==='ferme') fermerUI(); else if(k==='bL') basculerLampe(); else if(k==='bU') basculerUV(); else if(k==='bC'){ V.courT=V.courT?0:1; b.classList.toggle('on',!!V.courT); } else if(k==='bA'){ V.accT=V.accT?0:1; b.classList.toggle('on',!!V.accT); } else if(k==='bI') ouvrirUI('inv');
  else if(k.startsWith('sel:')){ V.sel=+k.slice(4); }
  else uiClic(k,b); });
 const bE=el.querySelector('[data-pv="bE"]'); bE.addEventListener('pointerdown',e=>{ e.preventDefault(); e.stopPropagation(); appuyerE(); }); bE.addEventListener('pointerup',()=>V.eTenu=false); bE.addEventListener('pointercancel',()=>V.eTenu=false);
 const t=el.querySelector('#pv-tact');
 t.addEventListener('pointerdown',e=>{ if(e.target.closest('button')) return; e.preventDefault(); const r=t.getBoundingClientRect(); SON.init();
  if(e.clientX-r.left<r.width*.42&&joy.id===null){ Object.assign(joy,{id:e.pointerId,x:e.clientX,y:e.clientY,dx:0,dy:0}); const j=el.querySelector('#pv-joy'); j.style.left=(e.clientX-r.left-50)+'px'; j.style.top=(e.clientY-r.top-50)+'px'; j.classList.add('on'); }
  else if(regard.id===null) Object.assign(regard,{id:e.pointerId,x:e.clientX,y:e.clientY,t:performance.now(),x0:e.clientX,y0:e.clientY});
  try{ t.setPointerCapture(e.pointerId); }catch{} });
 t.addEventListener('pointermove',e=>{ if(e.pointerId===joy.id){ joy.dx=e.clientX-joy.x; joy.dy=e.clientY-joy.y; const d=H(joy.dx,joy.dy); if(d>50){ joy.dx*=50/d; joy.dy*=50/d; } const i=el.querySelector('#pv-joy i'); i.style.transform=`translate(${joy.dx}px,${joy.dy}px)`; }
  else if(e.pointerId===regard.id){ tourner((e.clientX-regard.x)*.0052*sensi,(e.clientY-regard.y)*.0052*sensi); regard.x=e.clientX; regard.y=e.clientY; } });
 const fin=e=>{ if(e.pointerId===joy.id){ joy.id=null; joy.dx=joy.dy=0; const j=el.querySelector('#pv-joy'); j.classList.remove('on'); j.querySelector('i').style.transform=''; } if(e.pointerId===regard.id){ if(performance.now()-regard.t<250&&H(e.clientX-regard.x0,e.clientY-regard.y0)<10){ appuyerE(); setTimeout(()=>V&&(V.eTenu=false),120); } regard.id=null; } };
 t.addEventListener('pointerup',fin); t.addEventListener('pointercancel',fin);
 el.querySelector('#pv-3d').addEventListener('click',()=>{ if(tactile()||V?.ui) return; if(!R?.verrou){ try{ const p=R?.ren?.domElement.requestPointerLock?.(); p?.catch?.(()=>{}); }catch{} } else appuyerE(); });
 el.querySelector('#pv-3d').addEventListener('mousedown',e=>{ if(e.button===2&&R?.verrou){ basculerLampe(); } else if(e.button===1&&R?.verrou){ e.preventDefault(); pinger(); } });
 el.querySelector('#pv-3d').addEventListener('mouseup',()=>{ if(V) V.eTenu=false; });
 el.querySelector('#pv-3d').addEventListener('contextmenu',e=>e.preventDefault());
 el.querySelector('#pv-3d').addEventListener('wheel',e=>{ if(!V||V.ui) return; e.preventDefault(); selSuivant(e.deltaY>0?1:-1); },{passive:false});
 return el; }
function pleinEcran(){ const el=PV.el, on=!el.classList.contains('plein'); el.classList.toggle('plein',on); document.body.classList.toggle('pv-plein-body',on);
 if(on){ try{ document.documentElement.requestFullscreen?.({navigationUI:'hide'})?.catch?.(()=>{}); }catch{} } else if(document.fullscreenElement) document.exitFullscreen().catch(()=>{}); }
document.addEventListener('fullscreenchange',()=>{ if(!document.fullscreenElement&&PV.el?.classList.contains('plein')){ PV.el.classList.remove('plein'); document.body.classList.remove('pv-plein-body'); } });

/* ---------- Fenêtres (notes, claviers, inventaire…) ---------- */
let UI={};
function ouvrirUI(type,o={}){ if(!V) return; V.ui=type; UI={type,...o,saisie:'',roues:null,t0:performance.now()}; if(document.pointerLockElement) document.exitPointerLock?.(); V.eTenu=false; dessinerUI(); SON.joue(type==='note'?'papier':'clic'); }
function fermerUI(){ if(!V) return; V.ui=null; UI={}; const m=$('pv-modal'); if(m){ m.hidden=true; m.innerHTML=''; } if(!tactile()&&R?.ren&&!R.verrou){ try{ R.ren.domElement.requestPointerLock?.()?.catch?.(()=>{}); }catch{} } }
function envoyerUI(v){ if(UI.porte!==undefined) action({k2:'po',i:UI.porte,v:String(v)}); else if(UI.it!==undefined) action({k2:'in',i:UI.it,v,it:objetSel()}); }
function dessinerUI(){ const m=$('pv-modal'); if(!m||!V.ui) return; const M=carte(V.cle), it=UI.it!==undefined?M.inter[UI.it]:null, o=it?.opts||{}; let h='';
 if(V.ui==='note'){ const style=o.style||(it?.modele==='dessin'?'dessin':it?.modele==='dossier'?'dossier':'papier'); const contenu=typeof it.contenu==='function'?it.contenu(V.st?.e?.[it.enigme]||{},V.st||{}):it.contenu;
  h=`<div class="pv-papier pv-${esc(style)}">${it.titre?`<h3>${fmt(it.titre)}</h3>`:''}<div class="pv-txt">${fmt(contenu)}</div>${UI.duCarnet?'<button data-pv="carnet">↩ Carnet</button> ':''}<button data-pv="ferme" class="pri">Fermer <small>(E)</small></button></div>`; }
 else if(V.ui==='plan'){ h=`<div class="pv-boite pv-plan"><h3>🗺️ Plan griffonné</h3><p>Ce que ton équipe a déjà exploré (le plan se remplit en marchant).</p><canvas id="pv-plan" width="10" height="10"></canvas><p class="pv-plan-l"><b style="color:#d62828">●</b> toi · <b style="color:#2f6fd6">●</b> équipe · <b style="color:#964628">■</b> portes</p><button data-pv="ferme" class="pri">Fermer <small>(M)</small></button></div>`; }
 else if(V.ui==='carnet'){ const l=(V.carnet||[]).map(i=>M.inter[i]).filter(Boolean); h=`<div class="pv-boite pv-carnet"><h3>📓 Carnet</h3>${l.length?`<p>Les notes que tu as lues. Touche-en une pour la relire.</p><div class="pv-cn">${l.map(x=>`<button data-pv="cn:${x.i}">${fmt(x.titre||x.texte||'Note')}</button>`).join('')}</div>`:'<p>Tu n’as encore lu aucune note. Fouille les bureaux, les dossiers, les murs…</p>'}<button data-pv="ferme" class="pri">Fermer <small>(J)</small></button></div>`; }
 else if(V.ui==='clavier'){ const n=UI.n||o.n||4; h=`<div class="pv-boite pv-clav"><h3>${esc(UI.titre||o.titre||it?.texte||'Code')}</h3>${o.indice?`<p>${fmt(o.indice)}</p>`:''}<div class="pv-ecran">${esc(UI.saisie.padEnd(n,'·'))}</div><div class="pv-touches">${[1,2,3,4,5,6,7,8,9,'⌫',0,'OK'].map(c=>`<button data-pv="k:${c}" class="${c==='OK'?'pri':''}">${c}</button>`).join('')}</div><button data-pv="ferme">Annuler</button></div>`; }
 else if(V.ui==='cadran'){ const sy=o.symboles||['☾','✝','◆','✋','☀','👁'], n=o.n||3; UI.roues??=Array(n).fill(0); h=`<div class="pv-boite"><h3>${esc(o.titre||it?.texte||'Cadenas')}</h3>${o.indice?`<p>${fmt(o.indice)}</p>`:''}<div class="pv-roues">${UI.roues.map((v,i)=>`<div><button data-pv="r:${i}:1">▲</button><b>${esc(sy[v])}</b><button data-pv="r:${i}:-1">▼</button></div>`).join('')}</div><button data-pv="valide" class="pri">Valider</button> <button data-pv="ferme">Annuler</button></div>`; }
 else if(V.ui==='choix'){ const l=o.options||[]; h=`<div class="pv-boite"><h3>${esc(o.titre||it?.texte||'')}</h3>${o.indice?`<p>${fmt(o.indice)}</p>`:''}<div class="pv-choix">${l.map((c,i)=>`<button data-pv="c:${i}">${esc(c)}</button>`).join('')}</div><button data-pv="ferme">Annuler</button></div>`; }
 else if(V.ui==='texte'){ h=`<div class="pv-boite"><h3>${esc(o.titre||it?.texte||'')}</h3>${o.indice?`<p>${fmt(o.indice)}</p>`:''}<form data-pvf="1"><input id="pv-saisie" autocomplete="off" maxlength="40" placeholder="${esc(o.placeholder||'Écris ici…')}"><button class="pri">OK</button></form><button data-pv="ferme">Annuler</button></div>`; }
 else if(V.ui==='inv'){ const l=inv(); h=`<div class="pv-boite pv-sac"><h3>🎒 Inventaire</h3>${l.length?`<div class="pv-grille">${l.map((x,i)=>{ const d=defObjet(x); return `<button data-pv="sel:${i}" class="${i===V.sel?'on':''}"><i>${d.ico}</i>${esc(nomObjet(x))}</button>`; }).join('')}</div>`:'<p>Rien.</p>'}
  ${l[V.sel]?`<p class="pv-desc"><b>${esc(nomObjet(l[V.sel]))}</b> : ${esc(defObjet(l[V.sel]).d||'')}</p><div class="pv-ligne">${defObjet(l[V.sel]).use||OBJETS[l[V.sel]]?.utiliser?'<button data-pv="utiliser" class="pri">Utiliser</button>':''}${l[V.sel]!=='lampe'?'<button data-pv="lacher">Poser par terre</button>':''}</div>`:''}<p class="pv-petit">Choisis un objet, puis vise une chose et appuie sur E pour l’utiliser dessus.</p><button data-pv="ferme">Fermer <small>(Tab)</small></button></div>`; }
 else if(V.ui==='aide'){ h=`<div class="pv-boite pv-aide"><h3>Commandes</h3><table>${[['ZQSD / WASD / flèches','marcher'],['Souris','regarder (clique pour capturer la souris, Échap pour la libérer)'],['Maj','courir (fait du bruit !)'],['Ctrl ou C','s’accroupir (silencieux)'],['E / clic gauche','utiliser, ouvrir, ramasser, lire ; maintenir pour relever un ami ou tenir un levier'],['F / clic droit','allumer / éteindre la lampe'],['R','lampe UV (si tu l’as)'],['Tab ou I','inventaire'],['J','carnet : relire les notes déjà lues'],['M','plan : les endroits déjà explorés'],['V ou clic molette','ping : montrer ce que tu regardes à l’équipe'],['Molette ou 1 à 9','choisir l’objet en main'],['G','poser l’objet en main par terre'],['Espace','sortir d’une cachette']].map(([a,b])=>`<tr><td><kbd>${a}</kbd></td><td>${b}</td></tr>`).join('')}</table>
  <p><b>Sur téléphone :</b> pouce gauche = marcher, glisser à droite = regarder, toucher = utiliser, boutons à droite.</p><p><b>Survivre :</b> le Docteur entend ceux qui courent et voit les lampes. Cachez-vous dans les casiers ou sous les lits. Quand les lumières vacillent et que ça gronde, CACHEZ-VOUS. Ne quittez pas des yeux les patients figés. Le noir ronge la santé mentale.</p><button data-pv="ferme" class="pri">Compris</button></div>`; }
 else if(V.ui==='options'){ const q=lsG('pv-qual','auto'); h=`<div class="pv-boite"><h3>Réglages</h3><p>Qualité graphique</p><div class="pv-ligne">${[['auto','Auto'],['0','Bas'],['1','Moyen'],['2','Haut']].map(([v,t])=>`<button data-pv="q:${v}" class="${q===v?'pri':''}">${t}</button>`).join('')}</div><p class="pv-petit">Actuellement : ${['Bas','Moyen','Haut'][R?.qual??1]}${R?.fps?' · '+Math.round(R.fps)+' images/s':''}</p>
  <p>Sensibilité de la souris : <b>${sensi.toFixed(1)}</b></p><div class="pv-ligne"><button data-pv="s:-">−</button><button data-pv="s:+">+</button></div><p>Luminosité</p><div class="pv-ligne"><button data-pv="l:-">−</button><b>${(+lsG('pv-lum','1')).toFixed(1)}</b><button data-pv="l:+">+</button></div><button data-pv="ferme" class="pri">OK</button></div>`; }
 else if(V.ui==='triche'){ h=vueTriche(M); }
 m.innerHTML=h; m.hidden=false; if(V.ui==='plan') dessinerPlan(M); const s=m.querySelector('#pv-saisie'); if(s) setTimeout(()=>s.focus(),30);
 const f=m.querySelector('form[data-pvf]'); if(f) f.onsubmit=e=>{ e.preventDefault(); const v=f.querySelector('input').value.trim(); if(v){ envoyerUI(v); fermerUI(); } }; }
function uiClic(k,b){ if(!V.ui) return; const M=carte(V.cle);
 if(k.startsWith('k:')){ const c=k.slice(2), n=UI.n||M.inter[UI.it]?.opts?.n||4; if(c==='⌫') UI.saisie=UI.saisie.slice(0,-1); else if(c==='OK'){ if(UI.saisie){ envoyerUI(UI.saisie); fermerUI(); return; } } else if(UI.saisie.length<n){ UI.saisie+=c; SON.joue('bip'); } dessinerUI(); }
 else if(k.startsWith('r:')){ const [,i,s]=k.split(':'), sy=M.inter[UI.it]?.opts?.symboles||['☾','✝','◆','✋','☀','👁']; UI.roues[+i]=(UI.roues[+i]+(+s)+sy.length)%sy.length; SON.joue('clic'); dessinerUI(); }
 else if(k==='valide'){ const sy=M.inter[UI.it]?.opts?.symboles||['☾','✝','◆','✋','☀','👁']; envoyerUI(UI.roues.map(v=>sy[v]).join('')); fermerUI(); }
 else if(k.startsWith('c:')){ envoyerUI(+k.slice(2)); fermerUI(); }
 else if(k==='utiliser'){ const o=inv()[V.sel]; if(o) action({k2:'use',it:o}); fermerUI(); }
 else if(k==='lacher'){ const o=inv()[V.sel]; if(o&&o!=='lampe') action({k2:'lache',it:o}); fermerUI(); }
 else if(k.startsWith('q:')){ lsS('pv-qual',k.slice(2)); if(R) R.auto=k.slice(2)==='auto', R.auto||regler(+k.slice(2)); dessinerUI(); }
 else if(k.startsWith('s:')){ sensi=borne(sensi+(k[2]==='+'?.1:-.1),.2,3); lsS('pv-sensi',sensi); dessinerUI(); }
 else if(k.startsWith('l:')){ lsS('pv-lum',borne(+lsG('pv-lum','1')+(k[2]==='+'?.1:-.1),.5,2)); dessinerUI(); }
 else if(k.startsWith('t:')) clicTriche(k.slice(2)); }
function uiTouche(e){ const c=e.code; if(c==='Escape'||(c==='Tab'&&V.ui==='inv')||(c==='KeyI'&&V.ui==='inv')||(c==='KeyE'&&(V.ui==='note'||V.ui==='aide'||V.ui==='carnet'))||(c==='KeyJ'&&V.ui==='carnet')||(c==='KeyM'&&V.ui==='plan')||(c==='KeyH'&&V.ui==='aide')||(c==='KeyT'&&V.ui==='triche')){ fermerUI(); return true; }
 if(V.ui==='clavier'){ const n=UI.n||carte(V.cle).inter[UI.it]?.opts?.n||4; if(/^(Digit|Numpad)\d$/.test(c)){ if(UI.saisie.length<n){ UI.saisie+=c.slice(-1); SON.joue('bip'); dessinerUI(); } return true; } if(c==='Backspace'){ UI.saisie=UI.saisie.slice(0,-1); dessinerUI(); return true; } if(c==='Enter'||c==='NumpadEnter'){ if(UI.saisie){ envoyerUI(UI.saisie); fermerUI(); } return true; } }
 if(V.ui==='inv'&&/^Digit[1-9]$/.test(c)){ V.sel=Math.min(inv().length-1,+c.slice(5)-1); dessinerUI(); return true; }
 return c==='Tab'; }

/* ---------- Triche (tests) : ?triche=1 ---------- */
function vueTriche(M){ const st=V.st||{};
 return `<div class="pv-boite pv-triche"><h3>🧪 Triche</h3><div class="pv-ligne"><button data-pv="t:inv">Invincible</button><button data-pv="t:objets">Tous les objets</button><button data-pv="t:uv">+ UV</button><button data-pv="t:pied">+ pied-de-biche</button><button data-pv="t:sceaux">3 sceaux</button><button data-pv="t:souffle">Souffle</button><button data-pv="t:doc">Docteur on/off</button><button data-pv="t:docici">Docteur ici</button><button data-pv="t:js">Jumpscare</button><button data-pv="t:hal">Hallucination</button><button data-pv="t:terre">À terre</button><button data-pv="t:gagne">Victoire</button></div>
 <h4>Aller à</h4><div class="pv-ligne">${Object.entries(M.reperes).map(([n,p])=>`<button data-pv="t:tp:${esc(n)}">${esc(n)}</button>`).join('')}</div>
 <h4>Énigmes (${M.liste.filter(i=>st.r?.[i]).length}/${M.liste.length})</h4><table class="pv-sol">${M.liste.map(id=>{ const en=M.enigmes[id]; let s=''; try{ s=en.solution?String(en.solution(st.e?.[id]||{},zoneInfo(M,en.zone)?.donnees||{})):''; }catch(err){ s='(erreur)'; } return `<tr><td>${st.r?.[id]?'✔':'·'}</td><td><b>${esc(en.nom||id)}</b><br><small>${esc(id)} · ${esc(en.zone)}${en.sceau?' · sceau '+esc(en.sceau):''}</small></td><td>${esc(s)}</td><td><button data-pv="t:res:${esc(id)}">Résoudre</button></td></tr>`; }).join('')}</table>
 <h4>Portes à code</h4><p class="pv-petit">${M.portes.filter(p=>p.verrou?.code).map(p=>esc(p.id)+' = '+esc(p.verrou.code)).join(' · ')||'aucune'}</p>
 ${(W?.err?.length||M.erreurs?.length)?`<h4>Erreurs</h4><pre>${esc([...(M.erreurs||[]),...(W?.err||[])].slice(-12).join('\n'))}</pre>`:''}<button data-pv="ferme" class="pri">Fermer</button></div>`; }
function clicTriche(k){ const M=carte(V.cle);
 if(k.startsWith('tp:')){ const p=M.reperes[k.slice(3)]; if(p){ action({k2:'tr',q:'tp',p:[p[0],p[1],p[2]]}); fermerUI(); } return; }
 if(k.startsWith('res:')){ action({k2:'tr',q:'res',e:k.slice(4)}); setTimeout(dessinerUI,300); return; }
 if(k==='uv'||k==='pied'){ action({k2:'tr',q:'donne',it:k}); return; }
 action({k2:'tr',q:k,t:k==='hal'?['sang','ecriture','ombre','chuchote','pas'][Math.floor(Math.random()*5)]:undefined}); if(['js','hal','terre','souffle','docici'].includes(k)) fermerUI(); }

/* ---------- Le HUD (mis à jour ~10 fois par seconde, seulement ce qui change) ---------- */
function poser(id,h){ if(V.html[id]===h) return; V.html[id]=h; const e=$(id); if(e) e.innerHTML=h; }
function hud(t){ const q=monJ(), d=V.d; if(d&&!q&&V.moi?.spect){ poser('pv-info',`<b>👁️ Tu regardes la partie</b> : tu joueras à la prochaine ! Tu suis ${nomK(V.specK??0)}.${d.j.some(j=>j.et<2)?' E : changer':''}`); const clic=$('pv-clic'); if(clic) clic.hidden=true; return; } if(!q||!d) return; const st=V.st||{}, M=carte(V.cle);
 const barre=(v,c,ico)=>`<div class="pv-b"><i>${ico}</i><span><em style="width:${borne(v,0,100)}%;background:${c}"></em></span></div>`;
 poser('pv-barres',barre(q.pv,'#c33','❤️')+barre(q.sm,'#86c','🧠')+barre(q.piles,'#dc4','🔋')+(V.end<.99?barre(V.end*100,V.essouffle?'#844':'#6a8','💨'):''));
 const n=['A','B','C'].filter(l=>st.f?.['sceau_'+l]).length, res=M.liste.filter(i=>st.r?.[i]).length;
 poser('pv-obj',`<b>${esc(st.obj||(n<3?'Brisez les trois sceaux de la grande grille':'Descendez au sous-sol'))}</b><small>Sceaux ${'🔴'.repeat(3-n)}${'⚫'.repeat(n)} · Énigmes ${res}/${M.liste.length}</small>`);
 poser('pv-eq',d.j.filter(j=>j.k!==q.k).map(j=>`<div class="${j.et?'mal':''}"><i style="background:${COULEURS[j.k%COULEURS.length]}"></i>${nomK(j.k)}${j.bot?' 🤖':''} ${j.et===2?'💀'+(j.cpt?' '+j.cpt+' s':''):j.et===1?'🩸 '+j.cpt+' s':j.ca>=0?'🫥':''}<span><em style="width:${j.pv}%"></em></span></div>`).join(''));
 const l=inv(); if(V.sel>=l.length) V.sel=Math.max(0,l.length-1);
 poser('pv-inv',l.map((x,i)=>`<button data-pv="sel:${i}" class="${i===V.sel?'on':''}" title="${esc(nomObjet(x))}">${defObjet(x).ico}<small>${i+1}</small></button>`).join(''));
 let info=''; if(q.et===2) info=`<b>💀 Tu es mort.</b> Tu regardes ${nomK(V.specK??0)}. ${d.j.some(j=>j.et<2&&j.k!==q.k)?'E : changer':''}${q.cpt?' · réveil dans '+q.cpt+' s':''}`; else if(q.et===1) info=`<b>🩸 À terre</b> : un ami doit te relever (${q.cpt} s)${q.relp?' · '+Math.round(q.relp/4*100)+' %':''}`; else if(q.ca>=0) info='Caché. <b>E</b> ou <b>Espace</b> pour sortir'+(d.d.et!=='off'&&H(d.d.x-q.x,d.d.z-q.z)<6?' · <b style="color:#f66">Ne bouge pas…</b>':''); else { const tc=texteCible(); if(tc) info=(tactile()?'':'<kbd>E</kbd> ')+tc; }
 if(d.so.et===1&&q.ca<0&&q.et===0) info=`<b style="color:#ff5050">CACHE-TOI ! ${Math.ceil(d.so.reste)}</b>`+(info?'<br>'+info:'');
 poser('pv-info',info); $('pv-viseur')?.classList.toggle('on',!!V.cible);
 const now=performance.now(); V.msgs=V.msgs.filter(m=>m.f>now); V.sts=V.sts.filter(m=>m.f>now);
 poser('pv-msgs',V.msgs.map(m=>`<div style="color:${esc(m.c)}">${fmt(m.t)}</div>`).join(''));
 poser('pv-st',V.sts.map(m=>`<div>${m.qui?`<b>${esc(m.qui)} :</b> `:''}<i>${fmt(m.t)}</i></div>`).join(''));
 const clic=$('pv-clic'); if(clic) clic.hidden=tactile()||!!R?.verrou||!!V.ui||q.et===2||!!PARAMS.get('auto'); }

/* ================================================================================================
   LE RENDU 3D (three.js r188, chargé à la demande depuis jeux/pavillon/lib/)
   ================================================================================================ */
let R=null, THREE=null, GLTF=null, SKU=null, MANIFEST={}, charge3D=null;
function charger3D(){ if(charge3D) return charge3D; charge3D=(async()=>{ const T=await import(BASE+'lib/three.module.min.js');
  try{ GLTF=(await import(BASE+'lib/GLTFLoader.js')).GLTFLoader; }catch(err){ console.warn('[pavillon] GLTFLoader',err); }
  try{ SKU=await import(BASE+'lib/SkeletonUtils.js'); }catch(err){ console.warn('[pavillon] SkeletonUtils',err); }
  try{ const r=await fetch(BASE+'manifest.json',{cache:'no-cache'}); if(r.ok) MANIFEST=await r.json(); }catch{} MANIFEST.modeles??={}; MANIFEST.textures??={}; MANIFEST.sons??={}; THREE=T; return T; })(); charge3D.catch(err=>{ console.error(err); charge3D=null; }); return charge3D; }
PAV.charger3D=charger3D; PAV._ui=(t,o)=>ouvrirUI(t,o);

/* ---------- Bruit et textures procédurales (repli quand il n'y a pas d'image dans pavillon/textures/) ---------- */
function grilleBruit(n,graine){ const r=rngDe(graine), g=new Float32Array(n*n); for(let i=0;i<n*n;i++) g[i]=r();
 return (x,y)=>{ x=((x%n)+n)%n; y=((y%n)+n)%n; const i=x|0, j=y|0, fx=x-i, fy=y-j, i1=(i+1)%n, j1=(j+1)%n, u=fx*fx*(3-2*fx), v=fy*fy*(3-2*fy), a=g[j*n+i], b=g[j*n+i1], c=g[j1*n+i], d=g[j1*n+i1]; return a+(b-a)*u+(c-a)*v+(a-b-c+d)*u*v; }; }
function fbm(f,x,y,o=4){ let s=0,a=.5,m=1,t=0; for(let i=0;i<o;i++){ s+=a*f(x*m,y*m); t+=a; a*=.5; m*=2; } return s/t; }
const hx=c=>{ const v=parseInt(c.slice(1),16); return [(v>>16)/255,((v>>8)&255)/255,(v&255)/255]; };
const mix3=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t];
const hash2=(a,b)=>{ const s=Math.sin(a*127.1+b*311.7)*43758.5453; return s-Math.floor(s); };
/* chaque texture : t = taille d'un motif en mètres [largeur, hauteur], r = rugosité, m = métal, n = force du relief, px(u,v,B) -> [r,g,b,hauteur,rugosité] (v = 0 en bas) */
const TEX={
 carrelage:{t:[1.2,1.2],n:2,px(u,v,B){ const nx=u*4, ny=v*4, ix=Math.floor(nx), iy=Math.floor(ny), fx=nx-ix, fy=ny-iy, j=Math.min(fx,fy,1-fx,1-fy), jo=j<.035, h0=hash2(ix,iy), sale=fbm(B.a,u*6,v*6), tache=fbm(B.b,u*3+9,v*3);
  let c=mix3(hx('#d2d1c4'),hx('#b9b49e'),h0*.6+sale*.5); if(h0>.92) c=mix3(c,hx('#8d8a76'),.5); c=mix3(c,hx('#4a3c2c'),Math.max(0,tache-.58)*2.2);
  if(jo) return [...mix3(hx('#5d594d'),hx('#2c2820'),sale),0,.95]; const cr=Math.abs(fbm(B.c,u*9,v*9)-.5)<.012&&h0>.6; if(cr) c=mix3(c,hx('#3a352a'),.8); return [...c,cr?.3:Math.min(1,j*18),.32+sale*.35+(tache>.6?.2:0)]; }},
 damier:{t:[1.2,1.2],n:2.2,px(u,v,B){ const ix=Math.floor(u*6), iy=Math.floor(v*6), fx=u*6-ix, fy=v*6-iy, j=Math.min(fx,fy,1-fx,1-fy), s=fbm(B.a,u*5,v*5), h=hash2(ix,iy), cr=B.b(u*90,v*90); let c=(ix+iy)%2?hx('#22231f'):mix3(hx('#a8a493'),hx('#8f8a76'),h); c=mix3(c,hx('#4a3c2a'),Math.min(.8,Math.max(0,s-.48)*2)); if(h>.93&&cr>.6) c=mix3(c,hx('#141310'),.6); return j<.035?[.13,.12,.1,0,.95]:[...c,1-(h>.93?.4:0),.35+s*.45]; }},
 lino:{t:[2,2],n:.6,px(u,v,B){ const s=fbm(B.a,u*8,v*8), sp=B.b(u*90,v*90), use=fbm(B.c,u*2,v*2); let c=mix3(hx('#4c6656'),hx('#5f7a66'),s); if(sp>.82) c=mix3(c,hx('#aeb8a0'),.5); if(sp<.15) c=mix3(c,hx('#2b3a30'),.5); c=mix3(c,hx('#8b8f74'),Math.max(0,use-.6)*1.5); return [...c,s*.3,.5+use*.3]; }},
 beton:{t:[3,3],n:1.4,px(u,v,B){ const s=fbm(B.a,u*6,v*6,5), p=B.b(u*120,v*120), t=fbm(B.c,u*2,v*2); let c=mix3(hx('#5d5c58'),hx('#8a8780'),s); c=mix3(c,hx('#2f2a24'),Math.max(0,t-.6)*1.8); if(p<.08) c=mix3(c,hx('#3a3936'),.6); return [...c,s*.7+(p<.08?-.3:0),.88]; }},
 mur_hopital:{t:[3,3],n:1.2,px(u,v,B){ const y=v*3, pe=fbm(B.a,u*13,v*13,5)*.7+fbm(B.c,u*3,v*3)*.3, coule=fbm(B.b,u*18,v*1.1,4), sale=fbm(B.c,u*5,v*5), tache=fbm(B.b,u*4+3,v*4), bas=y<1.15, bande=y>=1.15&&y<1.22;
  let c=bas?mix3(hx('#3f5a4a'),hx('#57705e'),sale):bande?hx('#2e271d'):mix3(hx('#a99f80'),hx('#8f8669'),sale); let h=.6, r=.6;
  if(pe>.66){ c=mix3(hx('#6e6656'),hx('#4f4a3e'),fbm(B.a,u*40,v*40)); h=.2; r=.95; } else if(pe>.635){ c=mix3(c,hx('#d0c8ae'),.35); h=.85; }
  c=mix3(c,hx('#2a2014'),Math.max(0,coule-.5)*1.6*(1-v*.4)); c=mix3(c,hx('#3a2a18'),Math.max(0,tache-.6)*1.8); c=mix3(c,hx('#1e1a14'),Math.max(0,.45-y)*1.4); return [...c,h,r]; }},
 platre:{t:[3,3],n:1,px(u,v,B){ const s=fbm(B.a,u*5,v*5,5), t=fbm(B.b,u*3,v*1.5); let c=mix3(hx('#b9b098'),hx('#cfc7ad'),s); c=mix3(c,hx('#5c4a30'),Math.max(0,t-.6)*1.6); return [...c,s*.5,.8]; }},
 papier_peint:{t:[1.5,3],n:.8,px(u,v,B){ const raie=Math.floor(u*10)%2, m=Math.sin(u*TAU*5)*Math.sin(v*TAU*10), t=fbm(B.a,u*3,v*1.5), dech=fbm(B.b,u*6,v*6);
  let c=raie?hx('#b39a8a'):hx('#a68b7c'); if(m>.75) c=mix3(c,hx('#7d5f58'),.6); c=mix3(c,hx('#4e3a26'),Math.max(0,t-.55)*1.7); if(dech>.66) c=mix3(hx('#8a8070'),hx('#6a6050'),fbm(B.c,u*20,v*20)); return [...c,dech>.66?.2:.6,.8]; }},
 carrelage_mur:{t:[1.2,1.2],n:1.5,px(u,v,B){ const ix=Math.floor(u*8), iy=Math.floor(v*8), fx=u*8-ix, fy=v*8-iy, j=Math.min(fx,fy,1-fx,1-fy), s=fbm(B.a,u*6,v*6), ro=fbm(B.b,u*5,v*2); let c=mix3(hx('#dfe0d8'),hx('#c3c4b6'),hash2(ix,iy)*.7); c=mix3(c,hx('#7a5434'),Math.max(0,ro-.6)*1.8*(1-v)); return j<.05?[...mix3(hx('#77736a'),hx('#3c3a34'),s),0,.95]:[...c,1,.18+s*.2]; }},
 dalles:{t:[1.2,1.2],n:1.2,px(u,v,B){ const fx=(u*2)%1, fy=(v*2)%1, j=Math.min(fx,fy,1-fx,1-fy), s=fbm(B.a,u*14,v*14), t=fbm(B.b,u*3,v*3), ix=Math.floor(u*2), iy=Math.floor(v*2), trou=hash2(ix+B.k,iy)>.93;
  if(j<.02) return [.32,.31,.29,1,.5]; if(trou) return [.03,.03,.03,0,1]; let c=mix3(hx('#b8b2a0'),hx('#cbc6b4'),s); c=mix3(c,hx('#6b5233'),Math.max(0,t-.58)*1.8); return [...c,.6+s*.3,.92]; }},
 parquet:{t:[2,2],n:1,px(u,v,B){ const l=Math.floor(v*12), off=hash2(l,3)*1, x=(u*2+off)%1, pl=Math.floor((u*2+off))%4, j=Math.min((v*12)%1,1-(v*12)%1)<.05||x<.01; const g=B.a(u*4+l*7,v*60)*.6+B.b(u*20,v*200)*.4; let c=mix3(hx('#5a3b22'),hx('#7d5532'),g*.8+hash2(l,pl)*.3); c=mix3(c,hx('#2a1d12'),Math.max(0,fbm(B.c,u*3,v*3)-.55)*1.5); return j?[.12,.08,.05,0,.9]:[...c,.6+g*.3,.65]; }},
 bois:{t:[1,1],n:.8,px(u,v,B){ const g=B.a(u*3,v*40)*.7+B.b(u*10,v*90)*.3; const c=mix3(hx('#4a3020'),hx('#6e4a2e'),g); return [...c,g,.7]; }},
 metal:{t:[1,1],m:.75,n:.4,px(u,v,B){ const g=B.a(u*2,v*200)*.5+fbm(B.b,u*6,v*6)*.5, ro=fbm(B.c,u*4,v*4); let c=mix3(hx('#6d7276'),hx('#9aa0a4'),g); c=mix3(c,hx('#6a3e22'),Math.max(0,ro-.62)*2); return [...c,g*.3,.38+g*.2+Math.max(0,ro-.62)*1.5]; }},
 metal_peint:{t:[1,1],m:.4,n:.8,px(u,v,B){ const s=fbm(B.a,u*5,v*5), ro=fbm(B.b,u*7,v*7), r2=B.c(u*40,v*3); let c=mix3(hx('#4d5a5e'),hx('#5c6a6e'),s); if(ro>.66) c=mix3(hx('#7a4424'),hx('#4a2a18'),r2); return [...c,ro>.66?.2:.7,ro>.66?.9:.5]; }},
 rouille:{t:[1.5,1.5],m:.4,n:1.5,px(u,v,B){ const s=fbm(B.a,u*8,v*8,5), t=fbm(B.b,u*3,v*3); const c=mix3(mix3(hx('#5b2e16'),hx('#9a5a2a'),s),hx('#3a3a38'),Math.max(0,t-.6)*2); return [...c,s,.85]; }},
 porte_bois:{t:[1.1,2.15],n:1.6,px(u,v,B){ const x=u, y=v, pan=(x>.14&&x<.86)&&((y>.08&&y<.45)||(y>.55&&y<.92)), bord=pan&&(Math.min(x-.14,.86-x,Math.abs(y-.08),Math.abs(y-.45),Math.abs(y-.55),Math.abs(y-.92))<.02), s=fbm(B.a,x*4,y*8), e=fbm(B.b,x*10,y*10);
  let c=mix3(hx('#5e6d5e'),hx('#748372'),s); if(e>.64) c=mix3(hx('#4e3a28'),hx('#2e2218'),fbm(B.c,x*30,y*30)); c=mix3(c,hx('#2a2116'),Math.max(0,.2-y)*2.6); c=mix3(c,hx('#3a3020'),Math.max(0,B.a(x*60,y*2)-.6)*.9); if(x>.8&&y>.42&&y<.6) c=mix3(c,hx('#2a241c'),.45); return [...c,bord?.2:pan?.45:.7,e>.64?.88:.64]; }},
 porte_metal:{t:[1.1,2.15],m:.22,n:1,px(u,v,B){ const s=fbm(B.a,u*4,v*8), riv=((Math.abs((u*10)%1-.5)<.08&&Math.abs((v*20)%1-.5)<.08)&&(u<.1||u>.9||v<.05||v>.95)), ro=fbm(B.b,u*6,v*6); let c=mix3(hx('#2f3a40'),hx('#414d54'),s); c=mix3(c,hx('#5e3018'),Math.min(.9,Math.max(0,ro-.55)*2.2)); c=mix3(c,hx('#1a1612'),Math.max(0,.25-v)*1.6); return [...c,riv?1:.5,.66+Math.max(0,ro-.55)*.8]; }},
 brique:{t:[1.6,1.6],n:2.4,px(u,v,B){ const l=Math.floor(v*16), x=u*8+(l%2)*.5, bx=Math.floor(x), fx=x-bx, fy=v*16-l, j=fx<.06||fy<.12, s=fbm(B.a,u*6,v*6), h=hash2(bx,l); let c=mix3(hx('#3e2219'),hx('#6a3424'),h*.55+s*.45); if(h>.86) c=mix3(c,hx('#2a1d17'),.6); c=mix3(c,hx('#1b1512'),Math.min(1,Math.max(0,fbm(B.b,u*2.5,v*2.5)-.42)*2.2)); const sal=Math.max(0,fbm(B.a,u*4+7,v*9)-.62)*1.8; c=mix3(c,hx('#8a8576'),Math.min(.45,sal)); return j?[...mix3(hx('#3b3630'),hx('#1f1b17'),s),0,.97]:[...c,.86,.9]; }},
 moquette:{t:[2,2],n:.5,px(u,v,B){ const s=fbm(B.a,u*10,v*10), p=B.b(u*200,v*200); const c=mix3(hx('#3d1416'),hx('#5c2224'),s*.6+p*.4); return [...mix3(c,hx('#2a1e14'),Math.max(0,fbm(B.c,u*3,v*3)-.55)*1.5),p,.98]; }},
 terre:{t:[3,3],n:2,px(u,v,B){ const s=fbm(B.a,u*6,v*6,5), p=B.b(u*60,v*60); return [...mix3(hx('#2c241b'),hx('#4a3c2c'),s*.7+p*.3),s+p*.3,.95]; }},
 tissu:{t:[1,1],n:1.2,px(u,v,B){ const s=fbm(B.a,u*6,v*6), t=fbm(B.b,u*3,v*3), q=4, du=Math.abs(((u+v)*q)%1-.5), dv=Math.abs(((u-v+4)*q)%1-.5), cap=Math.min(du,dv), bt=Math.hypot(du-.5,dv-.5)<.06||Math.hypot(du,dv)<.06; let c=mix3(hx('#a9a596'),hx('#c3bfae'),s); c=mix3(c,hx('#6d5e3e'),Math.max(0,t-.5)*1.5); const sg=fbm(B.c,u*4,v*4); if(sg>.72) c=mix3(c,hx('#4a1a10'),Math.min(.6,(sg-.72)*4)); c=mix3(c,hx('#4a4538'),Math.max(0,.12-cap)*3.5); return [...c,(bt?.1:.35+cap*.9)+s*.15,.95]; }},
 blouse:{t:[1,1],n:.6,px(u,v,B){ const s=fbm(B.a,u*6,v*6), t=fbm(B.b,u*4,v*4), sg=fbm(B.c,u*8,v*8); let c=mix3(hx('#948f80'),hx('#b1ac9c'),s); c=mix3(c,hx('#5a4a2c'),Math.max(0,t-.42)*1.6*(1.2-v)); if(sg>.6) c=mix3(c,hx('#4a0808'),Math.min(1,(sg-.63)*8)); return [...c,s*.4,.9]; }},
 papier:{t:[1,1],n:.2,px(u,v,B){ const s=fbm(B.a,u*4,v*4); return [...mix3(hx('#cdc3a6'),hx('#e0d8bf'),s),s,.95]; }},
 cuir:{t:[1,1],n:.8,px(u,v,B){ const s=fbm(B.a,u*20,v*20); return [...mix3(hx('#2e1d14'),hx('#4a3020'),s),s,.6]; }}
};
const ALIAS={sol:'carrelage',mur:'mur_hopital',plafond:'dalles',porte:'porte_bois',acier:'metal',fer:'metal',grille:'metal'};
function texCanvas(nom,taille){ const def=TEX[nom]; const N=taille, k=hacher(nom), B={a:grilleBruit(16,k),b:grilleBruit(32,k+1),c:grilleBruit(24,k+2),k:k%97};
 const cc=document.createElement('canvas'); cc.width=cc.height=N; const cx=cc.getContext('2d'), id=cx.createImageData(N,N), hgt=new Float32Array(N*N), ro=document.createElement('canvas'); ro.width=ro.height=N; const rx=ro.getContext('2d'), rd=rx.createImageData(N,N);
 for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const p=def.px((x+.5)/N,1-(y+.5)/N,B), o=(y*N+x)*4; id.data[o]=Math.min(255,p[0]*255); id.data[o+1]=Math.min(255,p[1]*255); id.data[o+2]=Math.min(255,p[2]*255); id.data[o+3]=255; hgt[y*N+x]=p[3]; const r=Math.min(255,(p[4]??def.r??.8)*255); rd.data[o]=r; rd.data[o+1]=r; rd.data[o+2]=r; rd.data[o+3]=255; }
 cx.putImageData(id,0,0); rx.putImageData(rd,0,0);
 const nc=document.createElement('canvas'); nc.width=nc.height=N; const nx=nc.getContext('2d'), nd=nx.createImageData(N,N), f=(def.n??1)*N/256;
 for(let y=0;y<N;y++) for(let x=0;x<N;x++){ const g=(a,b)=>hgt[((b+N)%N)*N+((a+N)%N)], dx=(g(x+1,y)-g(x-1,y))*f, dy=(g(x,y+1)-g(x,y-1))*f, l=Math.hypot(dx,dy,1), o=(y*N+x)*4; nd.data[o]=(-dx/l*.5+.5)*255; nd.data[o+1]=(dy/l*.5+.5)*255; nd.data[o+2]=(1/l*.5+.5)*255; nd.data[o+3]=255; }
 nx.putImageData(nd,0,0); return {c:cc,n:nc,r:ro}; }
const MATS={}, texChargeur=()=>R.texL||(R.texL=new THREE.TextureLoader());
function mat(nom){ nom=ALIAS[nom]||nom||'beton'; if(MATS[nom]!==undefined) return MATS[nom]; const T=THREE; let m;
 if(nom==='invisible') m=null;
 else if(nom==='verre') m=new T.MeshStandardMaterial({color:0x8899aa,roughness:.04,metalness:.2,transparent:true,opacity:.16,depthWrite:false});
 else if(nom[0]==='#') m=new T.MeshStandardMaterial({color:nom,roughness:.75,metalness:0});
 else { const man=MANIFEST.textures[nom], def=TEX[nom];
  if(man){ const L=texChargeur(), rep=man.t||def?.t||[2,2], dos=R.qual===0&&man.bas?man.bas:'', prep=(f,srgb)=>{ if(!f) return null; const t=L.load(BASE+'textures/'+dos+f); t.wrapS=T.RepeatWrapping; t.wrapT=man.mur?T.ClampToEdgeWrapping:T.RepeatWrapping; t.repeat.set(1/rep[0],1/rep[1]); t.anisotropy=R.qual?4:1; if(srgb) t.colorSpace=T.SRGBColorSpace; return t; };
   m=new T.MeshStandardMaterial({map:prep(man.map||man.f,true),normalMap:prep(man.normal),roughnessMap:prep(man.rough),roughness:man.r??1,metalness:man.m??def?.m??0}); }
  else if(def){ const c=texCanvas(nom,R.qual===0?256:512), rep=def.t, prep=(cv,srgb)=>{ const t=new T.CanvasTexture(cv); t.wrapS=t.wrapT=T.RepeatWrapping; t.repeat.set(1/rep[0],1/rep[1]); t.anisotropy=R.qual?4:1; if(srgb) t.colorSpace=T.SRGBColorSpace; return t; };
   m=new T.MeshStandardMaterial({map:prep(c.c,true),normalMap:prep(c.n),roughnessMap:prep(c.r),roughness:1,metalness:def.m||0}); m.normalScale.set(1,1); }
  else { const h=hacher(nom); m=new T.MeshStandardMaterial({color:new T.Color().setHSL((h%360)/360,.15,.35),roughness:.8}); } }
 MATS[nom]=m; return m; }
/* matériau dont la texture couvre la pièce entière une fois (portes, cadres…) */
function matUnique(nom){ const k=nom+'#1'; if(MATS[k]) return MATS[k]; const b=mat(nom); if(!b) return null; const m=b.clone(); for(const p of ['map','normalMap','roughnessMap']) if(b[p]){ m[p]=b[p].clone(); m[p].repeat.set(1,1); m[p].needsUpdate=true; } MATS[k]=m; return m; }

/* ---------- Géométrie fusionnée par matériau et par morceau de 16 m ---------- */
function boiteGeo(T,b,uvMonde=true){ const w=b.x1-b.x0, h=b.y1-b.y0, d=b.z1-b.z0, g=new T.BoxGeometry(w,h,d); g.translate(b.x0+w/2,b.y0+h/2,b.z0+d/2);
 if(uvMonde){ const p=g.attributes.position, n=g.attributes.normal, uv=g.attributes.uv; for(let i=0;i<p.count;i++){ const nx=n.getX(i), ny=n.getY(i), x=p.getX(i), y=p.getY(i), z=p.getZ(i); if(Math.abs(nx)>.5) uv.setXY(i,nx>0?-z:z,y); else if(Math.abs(ny)>.5) uv.setXY(i,x,ny>0?-z:z); else uv.setXY(i,n.getZ(i)>0?x:-x,y); } }
 return g; }
function fusionner(T,geos){ let nv=0, ni=0; for(const g of geos){ nv+=g.attributes.position.count; ni+=g.index?g.index.count:g.attributes.position.count; }
 const P=new Float32Array(nv*3), N=new Float32Array(nv*3), U=new Float32Array(nv*2), I=nv>65535?new Uint32Array(ni):new Uint16Array(ni); let ov=0, oi=0;
 for(const g of geos){ const c=g.attributes.position.count; P.set(g.attributes.position.array,ov*3); N.set(g.attributes.normal.array,ov*3); if(g.attributes.uv) U.set(g.attributes.uv.array,ov*2);
  if(g.index){ const a=g.index.array; for(let i=0;i<a.length;i++) I[oi+i]=a[i]+ov; oi+=a.length; } else { for(let i=0;i<c;i++) I[oi+i]=ov+i; oi+=c; } ov+=c; g.dispose(); }
 const r=new T.BufferGeometry(); r.setAttribute('position',new T.BufferAttribute(P,3)); r.setAttribute('normal',new T.BufferAttribute(N,3)); r.setAttribute('uv',new T.BufferAttribute(U,2)); r.setIndex(new T.BufferAttribute(I,1)); r.computeBoundingSphere(); r.computeBoundingBox(); return r; }

/* ---------- Modèles : GLB du manifest, sinon modèle procédural, sinon boîte ---------- */
const GLBF={}, PRE={total:0,fait:0};
function chargerFichierGLB(f){ if(GLBF[f]) return GLBF[f]; const p=GLBF[f]={ok:false,scene:null,anims:[],attente:[]}; if(!GLTF){ p.echec=true; return p; } PRE.total++;
 const fin=()=>{ PRE.fait++; const l=p.attente; p.attente=[]; for(const fn of l) try{ fn(); }catch(err){ console.warn(err); } };
 new GLTF().load(BASE+'modeles/'+f,g=>{ p.scene=g.scene; p.anims=g.animations||[]; p.ok=true; p.scene.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; const m=o.material; if(m&&m.transparent) m.depthWrite=false; } }); fin(); },undefined,err=>{ console.warn('[pavillon] modèle '+f,err); p.echec=true; fin(); }); return p; }
function chargerGLB(nom){ const man=MANIFEST.modeles?.[nom]; if(!man||!GLTF) return null; return chargerFichierGLB(man.f||nom+'.glb'); }
/* préchargement : créatures + zone de départ d'abord (bloquant), le reste ensuite (remplacé dès qu'il arrive) */
function prechargerAssets(M){ const t0=performance.now(), vus=new Set(), bloq=[], reste=[], ajoute=(n,l)=>{ const man=MANIFEST.modeles?.[n]; if(!man||vus.has(man.f)) return; vus.add(man.f); l.push(chargerGLB(n)); };
 for(const n of ['docteur','patient','souffle','joueur_jaune','joueur_bleu','joueur_rouge','joueur_vert','lampe_torche','lampe_uv']) ajoute(n,bloq);
 const dep=zoneDe(M,M.depart?.[0]??0,M.depart?.[1]??0)?.id||'accueil', ordre=[dep,...M.zones.map(z=>z.id).filter(i=>i!==dep)];
 for(const zid of ordre){ const l=zid===dep?bloq:reste; for(const d of M.deco) if(d.zone===zid) ajoute(d.modele,l); for(const it of M.inter) if(it.zone===zid&&it.modele) ajoute(it.modele,l); }
 for(const n of Object.keys(OBJETS)) ajoute(modeleObjet(n),reste);
 for(const n of Object.keys(MANIFEST.modeles||{})) ajoute(n,reste);
 const fini=l=>l.every(p=>!p||p.ok||p.echec);
 return { pret:()=>fini(bloq)||performance.now()-t0>30000, prog:()=>{ const l=bloq.filter(Boolean); return l.length?l.filter(p=>p.ok||p.echec).length/l.length:1; }, tout:()=>fini(bloq)&&fini(reste) }; }
function adapterGLB(c,man,o){ const e=(man.ech||1)*(o.ech&&o.inter?1:1); c.rotation.y=man.rot??PI; c.scale.setScalar(e); c.position.y=man.y||0;
 if(man.adapte&&man.dim&&!o.inter&&(o.w||o.h||o.d)){ const q=Math.abs(Math.sin(man.rot||0))>.5, gw=q?man.dim[2]:man.dim[0], gd=q?man.dim[0]:man.dim[2], r=[]; if(o.w) r.push(o.w/gw); if(o.d) r.push(o.d/gd); if(o.h) r.push(o.h/man.dim[1]);
  const k=borne(Math.min(...r),.55,1.8); if(Math.abs(k-1)>.04) c.scale.multiplyScalar(k); } }
function modele(nom,o={}){ const T=THREE, g=new T.Group(); g.userData.nom=nom; const p=chargerGLB(nom), man=MANIFEST.modeles?.[nom];
 const poserGLB=()=>{ if(!p.ok) return; if(g.userData.v0!==undefined&&g.children[0]!==g.userData.v0) return; /* une zone a déjà habillé l'objet : on n'y touche plus */
  g.clear(); const c=man.creature&&SKU?SKU.clone(p.scene):p.scene.clone(true); adapterGLB(c,man,o); g.add(c); g.userData.glb=true; g.userData.v0=c; c.traverse(m=>{ if(m.isMesh){ m.castShadow=o.ombre!==false; m.receiveShadow=true; } }); };
 const proc=PROC[nom]; if(proc) { try{ proc(T,g,o); }catch(err){ console.warn(err); } } else { const t=TAILLES[nom]||[o.w||.6,o.h||.6,o.d||.6], m=new T.Mesh(new T.BoxGeometry(o.w||t[0],o.h||t[1],o.d||t[2]),o.mat?mat(o.mat):new T.MeshStandardMaterial({color:o.coul||'#6b6358',roughness:.8})); m.position.y=(o.h||t[1])/2; g.add(m); }
 g.traverse(c=>{ if(c.isMesh){ c.castShadow=o.ombre!==false; c.receiveShadow=true; } }); g.userData.v0=g.children[0]||null;
 if(p&&!man.creature){ if(p.ok) poserGLB(); else if(!p.echec) p.attente.push(poserGLB); }
 return g; }
/* créatures animées (GLB avec squelette) : clone + AnimationMixer */
function creature(nom){ const T=THREE, p=chargerGLB(nom), man=MANIFEST.modeles?.[nom]; if(!p||!p.ok||!SKU) return null;
 const g=new T.Group(), c=SKU.clone(p.scene); c.rotation.y=man.rot??PI; g.add(c); const mixer=new T.AnimationMixer(c), acts={}; for(const a of p.anims) acts[a.name]=mixer.clipAction(a);
 c.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; if(o.isSkinnedMesh){ try{ o.computeBoundingSphere(); o.boundingSphere.radius*=1.6; }catch{ o.frustumCulled=false; } } } }); g.userData={glb:true,mixer,acts,c,cur:null,nom}; return g; }
function jouerAnim(g,nom,o={}){ const u=g?.userData; if(!u?.acts) return null; const a=u.acts[nom]; if(!a) return null; if(o.vit!==undefined) a.timeScale=o.vit; if(u.cur===nom&&!o.force) return a;
 const prev=u.cur?u.acts[u.cur]:null; a.reset(); a.enabled=true; a.setEffectiveWeight(1); a.setLoop(o.boucle===false?THREE.LoopOnce:THREE.LoopRepeat,Infinity); a.clampWhenFinished=o.boucle===false; a.play();
 if(prev&&prev!==a) prev.crossFadeTo(a,o.fondu??.25,false); u.cur=nom; return a; }
const MP={}; const mp=(c,r=.7,m=0,e)=>{ const k=c+r+m+(e||''); return MP[k]||(MP[k]=new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m,emissive:e||0x000000})); };
const bx=(T,g,w,h,d,x,y,z,m,ry=0)=>{ const o=new T.Mesh(new T.BoxGeometry(w,h,d),m); o.position.set(x,y,z); o.rotation.y=ry; g.add(o); return o; };
const cy=(T,g,r1,r2,h,x,y,z,m,s=10,rx=0,rz=0)=>{ const o=new T.Mesh(new T.CylinderGeometry(r1,r2,h,s),m); o.position.set(x,y,z); o.rotation.x=rx; o.rotation.z=rz; g.add(o); return o; };
function canvasTex(w,h,f){ const c=document.createElement('canvas'); c.width=w; c.height=h; f(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.colorSpace=THREE.SRGBColorSpace; t.anisotropy=4; return t; }
const PROC={
 lit(T,g){ const me=mat('metal'), ti=mat('tissu'); for(const [x,z] of [[-.42,-.95],[.42,-.95],[-.42,.95],[.42,.95]]) cy(T,g,.02,.02,.5,x,.25,z,me,6); bx(T,g,.9,.05,2,0,.48,0,me); const mt=bx(T,g,.86,.16,1.94,0,.58,0,ti); mt.rotation.z=.01;
  bx(T,g,.6,.1,.32,0,.71,-.78,ti); cy(T,g,.02,.02,.9,0,.95,-.98,me,6,0,PI/2); cy(T,g,.02,.02,.7,-.42,.85,-.98,me,6); cy(T,g,.02,.02,.7,.42,.85,-.98,me,6); const dr=bx(T,g,.95,.02,1.3,.05,.67,.25,ti); dr.rotation.z=-.06; bx(T,g,.02,.35,1.2,.48,.5,.25,ti); },
 casier(T,g){ const m=mat('metal_peint'), f=mp('#0c0d0e',.9); bx(T,g,.55,1.9,.5,0,.95,0,m); bx(T,g,.5,1.8,.02,0,.95,-.255,m); for(let i=0;i<6;i++) bx(T,g,.3,.02,.03,0,1.6-i*.05,-.265,f); bx(T,g,.03,.12,.04,.18,1.05,-.27,mat('metal')); },
 bureau(T,g){ const b=mat('bois'); bx(T,g,1.4,.05,.7,0,.76,0,b); bx(T,g,.05,.74,.66,-.66,.37,0,b); bx(T,g,.42,.74,.66,.47,.37,0,b); for(let i=0;i<3;i++) bx(T,g,.38,.2,.02,.47,.6-i*.23,-.335,mp('#4a3020',.6)); },
 chaise(T,g){ const b=mat('bois'), me=mat('metal'); bx(T,g,.44,.04,.42,0,.46,0,b); bx(T,g,.42,.4,.03,0,.72,.2,b); for(const [x,z] of [[-.19,-.18],[.19,-.18],[-.19,.18],[.19,.18]]) cy(T,g,.015,.015,.46,x,.23,z,me,6); },
 armoire(T,g){ const b=mat('bois'); bx(T,g,1,2,.55,0,1,0,b); bx(T,g,.008,1.85,.01,0,1,-.28,mp('#140d08')); bx(T,g,.03,.15,.04,-.06,1.05,-.29,mat('metal')); bx(T,g,.03,.15,.04,.06,1.05,-.29,mat('metal')); },
 etagere(T,g){ const me=mat('metal_peint'); for(const x of [-.58,.58]) bx(T,g,.04,2,.4,x,1,0,me); for(let i=0;i<5;i++){ bx(T,g,1.2,.03,.4,0,.1+i*.45,0,me); const r=rngDe(i*17+3); for(let k=0;k<4;k++) if(r()<.7) bx(T,g,.12+r()*.2,.12+r()*.22,.28,-.45+k*.3,.1+i*.45+.12,0,mp(['#6b5a3c','#3d4a3a','#5a3a30','#8a8270'][k%4],.9)); } },
 fauteuil(T,g){ const me=mat('metal'), cu=mat('cuir'); bx(T,g,.5,.08,.45,0,.5,0,cu); bx(T,g,.5,.5,.06,0,.8,.24,cu); for(const x of [-.32,.32]){ const r=new T.Mesh(new T.TorusGeometry(.3,.02,6,20),me); r.position.set(x,.32,.05); r.rotation.y=PI/2; g.add(r); } for(const x of [-.18,.18]) cy(T,g,.06,.06,.04,x,.07,-.3,mp('#111'),8,0,PI/2); },
 brancard(T,g){ const me=mat('metal'); bx(T,g,.65,.04,1.95,0,.82,0,me); bx(T,g,.6,.08,1.9,0,.88,0,mat('tissu')); for(const [x,z] of [[-.28,-.9],[.28,-.9],[-.28,.9],[.28,.9]]){ cy(T,g,.015,.015,.8,x,.42,z,me,6); cy(T,g,.05,.05,.03,x,.05,z,mp('#111'),8,0,PI/2); } },
 horloge(T,g,o){ const h=String(o.param?.heure||'3:40').split(':').map(Number), tx=canvasTex(256,256,(c,w)=>{ c.fillStyle='#d8d0b8'; c.beginPath(); c.arc(128,128,124,0,TAU); c.fill(); c.strokeStyle='#222'; c.lineWidth=8; c.stroke(); c.fillStyle='#222'; c.font='bold 30px Georgia'; c.textAlign='center'; c.textBaseline='middle'; for(let i=1;i<=12;i++){ const a=i/12*TAU; c.fillText(String(i),128+Math.sin(a)*98,128-Math.cos(a)*98); }
  const ai=(v,l,ep)=>{ c.lineWidth=ep; c.beginPath(); c.moveTo(128,128); c.lineTo(128+Math.sin(v)*l,128-Math.cos(v)*l); c.stroke(); }; ai(((h[0]%12)+(h[1]||0)/60)/12*TAU,58,10); ai((h[1]||0)/60*TAU,90,6); c.fillStyle='rgba(80,60,30,.35)'; c.beginPath(); c.arc(170,80,50,0,TAU); c.fill(); });
  const f=new T.Mesh(new T.CircleGeometry(.19,32),new T.MeshStandardMaterial({map:tx,roughness:.5})); f.position.set(0,.2,-.045); f.rotation.y=PI; g.add(f); const b=new T.Mesh(new T.TorusGeometry(.2,.02,8,32),mat('bois')); b.position.set(0,.2,-.04); g.add(b); cy(T,g,.2,.2,.07,0,.2,0,mat('bois'),24,PI/2); },
 radio(T,g){ bx(T,g,.4,.25,.2,0,.125,0,mat('bois')); bx(T,g,.2,.15,.01,-.06,.13,-.101,mp('#2a2620',.95)); cy(T,g,.03,.03,.03,.12,.16,-.11,mp('#bfb090',.4,.5),12,PI/2); cy(T,g,.03,.03,.03,.12,.08,-.11,mp('#bfb090',.4,.5),12,PI/2); cy(T,g,.003,.003,.5,.15,.45,.05,mat('metal'),4,0,.3); },
 magneto(T,g){ bx(T,g,.45,.12,.32,0,.06,0,mp('#2b2b2e',.5,.3)); for(const x of [-.1,.1]) cy(T,g,.06,.06,.02,x,.13,0,mp('#9a9a9a',.4,.6),16); for(let i=0;i<5;i++) bx(T,g,.04,.02,.03,-.16+i*.08,.13,.12,mp('#111',.6)); },
 papier(T,g,o){ const m=new T.Mesh(new T.PlaneGeometry(.22,.3),new T.MeshStandardMaterial({map:texPapier(o),roughness:.95,side:2})); m.rotation.x=-PI/2; m.rotation.z=(o.rot2??.3); m.position.y=.005; g.add(m); },
 dossier(T,g,o){ bx(T,g,.25,.025,.33,0,.013,0,mp('#b59a62',.9)); const m=new T.Mesh(new T.PlaneGeometry(.2,.27),new T.MeshStandardMaterial({map:texPapier(o),roughness:.95})); m.rotation.x=-PI/2; m.position.set(.01,.027,0); g.add(m); bx(T,g,.25,.003,.06,0,.03,-.12,mp('#a33',.8)); },
 dessin(T,g,o){ const m=new T.Mesh(new T.PlaneGeometry(.4,.3),new T.MeshStandardMaterial({map:texDessin(o),roughness:.95,side:2})); m.position.y=.15; m.rotation.y=PI; g.add(m); },
 cle(T,g){ const m=mp('#b89a4a',.35,.9); const a=new T.Mesh(new T.TorusGeometry(.025,.008,6,14),m); a.position.set(-.04,.01,0); a.rotation.x=PI/2; g.add(a); bx(T,g,.08,.008,.012,.02,.01,0,m); bx(T,g,.008,.008,.025,.055,.01,.012,m); },
 fusible(T,g){ cy(T,g,.025,.025,.08,0,.06,0,mp('#d8c890',.2,0),10); cy(T,g,.03,.03,.02,0,.01,0,mat('metal'),10); cy(T,g,.03,.03,.02,0,.11,0,mat('metal'),10); },
 levier(T,g){ bx(T,g,.25,.35,.12,0,.18,0,mat('metal_peint')); const piv=new T.Group(); piv.position.set(0,.3,-.07); g.add(piv); cy(T,piv,.015,.015,.45,0,.2,0,mat('metal'),8); const p=new T.Mesh(new T.SphereGeometry(.04,10,8),mp('#8a1a14',.5)); p.position.y=.44; piv.add(p); piv.rotation.x=.6; g.userData.bras=piv; },
 boitier(T,g){ bx(T,g,.6,.8,.2,0,.4,0,mat('metal_peint')); bx(T,g,.56,.76,.02,0,.4,-.105,mp('#59666b',.6,.3)); const tx=canvasTex(128,64,(c)=>{ c.fillStyle='#e8c020'; c.fillRect(0,0,128,64); c.fillStyle='#111'; c.beginPath(); c.moveTo(64,6); c.lineTo(120,58); c.lineTo(8,58); c.fill(); c.fillStyle='#e8c020'; c.font='bold 36px sans-serif'; c.textAlign='center'; c.fillText('⚡',64,52); }); const m=new T.Mesh(new T.PlaneGeometry(.16,.08),new T.MeshBasicMaterial({map:tx})); m.position.set(0,.68,-.117); m.rotation.y=PI; g.add(m); },
 clavier(T,g){ bx(T,g,.18,.26,.05,0,.13,0,mp('#3a3e40',.4,.6)); const tx=canvasTex(128,180,(c)=>{ c.fillStyle='#1d2022'; c.fillRect(0,0,128,180); c.fillStyle='#4a8a50'; c.fillRect(14,10,100,26); for(let i=0;i<12;i++){ c.fillStyle='#9aa0a0'; c.fillRect(14+(i%3)*36,46+Math.floor(i/3)*32,28,24); c.fillStyle='#111'; c.font='bold 18px monospace'; c.fillText('123456789*0#'[i],22+(i%3)*36,64+Math.floor(i/3)*32); } }); const m=new T.Mesh(new T.PlaneGeometry(.16,.24),new T.MeshStandardMaterial({map:tx,roughness:.5,emissive:0x0a140a,emissiveMap:tx})); m.position.set(0,.13,-.026); m.rotation.y=PI; g.add(m); },
 cassette(T,g){ bx(T,g,.11,.017,.07,0,.009,0,mp('#1a1a1a',.4)); bx(T,g,.08,.018,.035,0,.01,0,mp('#d8d0b0',.8)); },
 piles(T,g){ for(const x of [-.02,.02]){ cy(T,g,.016,.016,.09,x,.045,0,mp('#c8a020',.4,.4),10); cy(T,g,.016,.016,.03,x,.075,0,mp('#222',.4,.4),10); } },
 pied(T,g){ const m=mp('#a01d14',.45,.6); bx(T,g,.62,.025,.025,0,.015,0,m); const c=bx(T,g,.1,.025,.025,.33,.03,0,m); c.rotation.z=.8; },
 uv(T,g){ cy(T,g,.025,.025,.22,0,.025,0,mp('#3a2a50',.4,.3),12,0,PI/2); cy(T,g,.034,.03,.04,.12,.025,0,mp('#7a40ff',.2,0,0x3010a0),12,0,PI/2); },
 lampe(T,g){ cy(T,g,.022,.022,.2,0,.022,0,mp('#222',.4,.6),12,0,PI/2); cy(T,g,.032,.024,.05,.11,.022,0,mp('#555',.3,.8),12,0,PI/2); },
 seringue(T,g){ cy(T,g,.008,.008,.12,0,.01,0,mp('#ccd8dd',.1),8,0,PI/2); cy(T,g,.001,.001,.05,.08,.01,0,mat('metal'),4,0,PI/2); },
 calmant(T,g){ cy(T,g,.025,.025,.07,0,.035,0,mp('#a0581c',.2),12); cy(T,g,.027,.027,.02,0,.075,0,mp('#eee',.5),12); },
 engrenage(T,g){ const m=mat('metal'); const r=new T.Mesh(new T.TorusGeometry(.06,.02,6,18),m); r.rotation.x=PI/2; r.position.y=.02; g.add(r); for(let i=0;i<10;i++){ const a=i/10*TAU; bx(T,g,.03,.03,.03,Math.cos(a)*.085,.02,Math.sin(a)*.085,m,a); } },
 poupee(T,g){ const t=mat('tissu'); const r=new T.Mesh(new T.ConeGeometry(.09,.2,10),mp('#6a2a3a',.9)); r.position.y=.1; g.add(r); const h=new T.Mesh(new T.SphereGeometry(.065,14,10),mp('#d8c4b0',.5)); h.position.y=.26; g.add(h); for(const x of [-.022,.022]){ const e=new T.Mesh(new T.SphereGeometry(.012,8,6),mp('#050505',.2)); e.position.set(x,.27,-.055); g.add(e); } const che=new T.Mesh(new T.SphereGeometry(.07,10,8,0,TAU,0,1.4),mp('#3a2412',.9)); che.position.y=.27; g.add(che); },
 croix(T,g){ const b=mat('bois'); bx(T,g,.06,.8,.04,0,.4,0,b); bx(T,g,.4,.06,.04,0,.58,0,b); },
 banc(T,g){ const b=mat('bois'); bx(T,g,1.8,.05,.4,0,.45,0,b); bx(T,g,1.8,.35,.04,0,.75,.2,b); for(const x of [-.8,.8]) bx(T,g,.05,.45,.38,x,.22,0,b); },
 caisse(T,g){ const b=mat('bois'); bx(T,g,.8,.8,.8,0,.4,0,b); for(const y of [.1,.7]) for(const z of [-.41,.41]) bx(T,g,.82,.08,.02,0,y,z,mp('#3a2614',.9)); },
 cadre(T,g,o){ bx(T,g,.62,.82,.04,0,.41,0,mat('bois')); const tx=canvasTex(128,170,(c,w,h)=>{ const gr=c.createLinearGradient(0,0,0,h); gr.addColorStop(0,'#3a3328'); gr.addColorStop(1,'#14110c'); c.fillStyle=gr; c.fillRect(0,0,w,h); c.fillStyle='#c8b8a0'; c.beginPath(); c.ellipse(64,70,26,34,0,0,TAU); c.fill(); c.fillStyle='#2a2018'; c.fillRect(30,110,68,60); c.fillStyle='#000'; c.fillRect(48,62,10,6); c.fillRect(70,62,10,6); if(o.param?.raye){ c.strokeStyle='#600'; c.lineWidth=6; c.beginPath(); c.moveTo(30,50); c.lineTo(100,90); c.stroke(); } }); const m=new T.Mesh(new T.PlaneGeometry(.52,.72),new T.MeshStandardMaterial({map:tx,roughness:.6})); m.position.set(0,.41,-.022); m.rotation.y=PI; g.add(m); },
 baignoire(T,g){ const m=mp('#c8c4b4',.25); bx(T,g,.8,.6,1.7,0,.3,0,m); bx(T,g,.62,.1,1.5,0,.56,0,mp('#3a3020',.4)); },
 lavabo(T,g){ const m=mp('#cfcbbd',.25); bx(T,g,.55,.18,.45,0,.82,0,m); cy(T,g,.08,.1,.72,0,.36,.05,m,10); cy(T,g,.01,.01,.15,0,.95,.18,mat('metal'),6); },
 plaque(T,g){ bx(T,g,1,.04,1,0,.02,0,mat('metal')); const tx=canvasTex(64,64,c=>{ c.fillStyle='#6a6a60'; c.fillRect(0,0,64,64); c.strokeStyle='#222'; c.lineWidth=3; for(let i=8;i<64;i+=12){ c.beginPath(); c.moveTo(i,0); c.lineTo(i,64); c.stroke(); } }); const m=new T.Mesh(new T.PlaneGeometry(.9,.9),new T.MeshStandardMaterial({map:tx,metalness:.6,roughness:.4})); m.rotation.x=-PI/2; m.position.y=.042; g.add(m); g.userData.plaque=m; },
 vitrine(T,g){ bx(T,g,1,.9,.5,0,.45,0,mat('bois')); bx(T,g,1,.9,.5,0,1.35,0,mat('verre')); bx(T,g,1.02,.04,.52,0,1.8,0,mat('bois')); },
 comptoir(T,g){ const b=mat('bois'); bx(T,g,2.5,1.05,.6,0,.53,0,b); bx(T,g,2.6,.05,.7,0,1.08,0,mp('#3a2a1e',.4)); bx(T,g,2.4,.7,.02,0,.45,-.31,mp('#2a1c12',.8)); },
 chariot(T,g){ const me=mat('metal'); for(const y of [.2,.5,.85]) bx(T,g,.58,.02,.42,0,y,0,me); for(const [x,z] of [[-.27,-.19],[.27,-.19],[-.27,.19],[.27,.19]]) cy(T,g,.012,.012,.85,x,.43,z,me,6); bx(T,g,.15,.1,.1,-.1,.92,0,mp('#8a9aa0',.3)); cy(T,g,.02,.02,.12,.15,.92,.05,mp('#a0581c',.2),8); },
 plante(T,g){ cy(T,g,.15,.11,.28,0,.14,0,mp('#6a3a22',.9),12); for(let i=0;i<5;i++){ const t=cy(T,g,.006,.01,.8,Math.cos(i)*.05,.6,Math.sin(i)*.05,mp('#3a2c1a',.9),5); t.rotation.z=Math.cos(i*2)*.3; t.rotation.x=Math.sin(i*2)*.3; } },
 tableau(T,g,o){ bx(T,g,1.6,1,.04,0,.5,0,mat('bois')); const tx=canvasTex(320,200,(c,w,h)=>{ c.fillStyle='#1d2a22'; c.fillRect(0,0,w,h); c.fillStyle='rgba(220,220,210,.8)'; c.font='26px "Segoe Print","Comic Sans MS",cursive'; String(o.param?.texte||'').split('\n').forEach((l,i)=>c.fillText(l,16,40+i*32)); c.fillStyle='rgba(255,255,255,.06)'; for(let i=0;i<40;i++) c.fillRect(Math.random()*w,Math.random()*h,40,8); }); const m=new T.Mesh(new T.PlaneGeometry(1.5,.9),new T.MeshStandardMaterial({map:tx,roughness:.9})); m.position.set(0,.5,-.022); m.rotation.y=PI; g.add(m); },
 piano(T,g){ const b=mp('#1a100a',.35); bx(T,g,1.5,1.2,.6,0,.6,0,b); bx(T,g,1.4,.04,.2,0,.75,-.38,mp('#e8e0c8',.4)); for(let i=0;i<14;i++) bx(T,g,.04,.03,.1,-.6+i*.1,.78,-.36,mp('#0a0a0a',.4)); },
 jouet(T,g,o){ const tx=canvasTex(64,64,c=>{ c.fillStyle=['#c33','#36c','#3a3','#cc3'][hacher(o.param?.lettre||'A')%4]; c.fillRect(0,0,64,64); c.fillStyle='#fff'; c.font='bold 44px sans-serif'; c.textAlign='center'; c.textBaseline='middle'; c.fillText(o.param?.lettre||'A',32,34); }); const m=new T.Mesh(new T.BoxGeometry(.22,.22,.22),new T.MeshStandardMaterial({map:tx,roughness:.6})); m.position.y=.11; g.add(m); },
 ascenseur(T,g){ const me=mat('metal'); bx(T,g,1.7,2.5,.1,0,1.25,0,mp('#3a3a38',.5,.6)); bx(T,g,.74,2.2,.04,-.38,1.1,-.06,me); bx(T,g,.74,2.2,.04,.38,1.1,-.06,me); bx(T,g,.2,.1,.02,0,2.35,-.07,mp('#300',.5,0,0x400000)); },
 chaudiere(T,g){ const r=mat('rouille'); cy(T,g,.8,.8,2,0,1,0,r,20); cy(T,g,.82,.82,.08,0,2,0,mat('metal'),20); cy(T,g,.82,.82,.08,0,.3,0,mat('metal'),20); bx(T,g,.4,.4,.05,0,.9,-.8,mp('#1a0a04',.6,0,0x301004)); cy(T,g,.12,.12,1.5,.4,2.6,0,r,10); },
 tuyau(T,g){ cy(T,g,.07,.07,2,0,.07,0,mat('rouille'),10,PI/2); },
 sceau(T,g){ const m=new T.Mesh(new T.CylinderGeometry(.16,.17,.05,20),mp('#8a0c0c',.45,0,0x300000)); m.rotation.x=PI/2; m.position.y=.16; g.add(m); g.userData.sceau=m; },
 boite(T,g,o){ const t=[o.w||.6,o.h||.6,o.d||.6]; bx(T,g,t[0],t[1],t[2],0,t[1]/2,0,o.mat?mat(o.mat):mp(o.coul||'#5a5248',.8)); },
 neon(T,g){ bx(T,g,.22,.05,1.25,0,-.02,0,mat('metal_peint')); }
};
function texPapier(o){ const k='pap'+(o.param?.lignes??1)+(o.coul||''); if(MATS[k]) return MATS[k]; return MATS[k]=canvasTex(128,176,(c,w,h)=>{ c.fillStyle=o.coul||'#d9cfb2'; c.fillRect(0,0,w,h); c.fillStyle='rgba(90,60,20,.25)'; c.beginPath(); c.arc(90,130,30,0,TAU); c.fill(); c.fillStyle='#333'; for(let i=0;i<14;i++) c.fillRect(12,18+i*10,60+Math.random()*44,2); c.fillStyle='#822'; c.fillRect(80,10,36,12); }); }
function texDessin(o){ const graine=hacher(o.param?.dessin||o.id||'d'), r=rngDe(graine); return canvasTex(200,150,(c,w,h)=>{ c.fillStyle='#e8e2cf'; c.fillRect(0,0,w,h); c.lineWidth=3; c.lineCap='round';
 const trait=(col,f)=>{ c.strokeStyle=col; c.beginPath(); f(); c.stroke(); }; trait('#2a5',()=>{ c.moveTo(0,130); for(let x=0;x<w;x+=10) c.lineTo(x,128+r()*6); }); trait('#e90',()=>c.arc(170,25,15,0,TAU));
 const n=o.param?.nb??(2+Math.floor(r()*3)); for(let i=0;i<n;i++){ const x=30+i*40, col=i===n-1&&o.param?.monstre!==false?'#111':['#c33','#36c','#a3a','#d80'][i%4]; trait(col,()=>{ c.arc(x,70,10,0,TAU); c.moveTo(x,80); c.lineTo(x,108); c.moveTo(x-12,90); c.lineTo(x+12,90); c.moveTo(x,108); c.lineTo(x-8,125); c.moveTo(x,108); c.lineTo(x+8,125); }); }
 if(o.param?.texte){ c.fillStyle='#333'; c.font='16px "Comic Sans MS",cursive'; c.fillText(o.param.texte,10,20); } }); }

/* ---------- Le Docteur, les patients figés, les autres joueurs ---------- */
function texMasque(){ return canvasTex(512,256,(c,w,h)=>{ c.fillStyle='#8a7a6a'; c.fillRect(0,0,w,h); const fx=w*.75, fy=h*.5;
 c.fillStyle='#9fb3ae'; c.beginPath(); c.ellipse(fx,fy+18,92,70,0,0,TAU); c.fill(); for(let i=0;i<6;i++){ c.strokeStyle='rgba(60,80,76,.6)'; c.lineWidth=3; c.beginPath(); c.moveTo(fx-80,fy-10+i*16); c.quadraticCurveTo(fx,fy-4+i*16,fx+80,fy-10+i*16); c.stroke(); }
 c.fillStyle='rgba(90,10,10,.75)'; for(let i=0;i<40;i++){ c.beginPath(); c.arc(fx-60+Math.random()*120,fy+10+Math.random()*60,1+Math.random()*4,0,TAU); c.fill(); } c.fillRect(fx-8,fy+40,6,40);
 c.strokeStyle='#120c08'; c.lineWidth=5; for(let i=-4;i<=4;i++){ c.beginPath(); c.moveTo(fx+i*14-6,fy+22); c.lineTo(fx+i*14+6,fy+40); c.stroke(); } c.beginPath(); c.moveTo(fx-66,fy+31); c.lineTo(fx+66,fy+31); c.stroke();
 for(const s of [-1,1]){ c.fillStyle='#050302'; c.beginPath(); c.ellipse(fx+s*34,fy-22,17,11,0,0,TAU); c.fill(); c.fillStyle='#d8d0b0'; c.beginPath(); c.arc(fx+s*34+3,fy-23,3,0,TAU); c.fill(); }
 c.fillStyle='#3a2a20'; c.fillRect(0,0,w,40); c.fillStyle='#bfb8a0'; c.fillRect(fx-110,10,220,28); }); }
function docteurGLB(T){ const g=creature('docteur'); if(!g) return null; const u=g.userData; jouerAnim(g,'repos');
 const tete=u.c.getObjectByName('tete'); if(tete){ u.c.updateMatrixWorld(true); const om=new T.MeshBasicMaterial({color:0xff2a10,fog:false}); for(const sx of [-.038,.038]){ const o=new T.Mesh(new T.SphereGeometry(.012,8,6),om); const p=new T.Vector3(sx,2.05,.115); u.c.localToWorld(p); tete.worldToLocal(p); o.position.copy(p); tete.add(o); const hal=new T.Sprite(new T.SpriteMaterial({map:halo(),color:0xff2a10,blending:T.AdditiveBlending,depthWrite:false,fog:false,transparent:true,opacity:.85})); hal.scale.setScalar(.1); hal.position.copy(p); tete.add(hal); } }
 /* blouse et peau ternies : il ne doit pas « briller » sous la lampe, il sort de l'ombre */
 g.traverse(o=>{ if(o.isMesh&&o.material&&!o.material.isMeshBasicMaterial&&!o.material.isSpriteMaterial){ o.material=o.material.clone(); if(o.material.color) o.material.color.multiplyScalar(.58); o.material.roughness=Math.max(o.material.roughness??1,.88); o.material.metalness=Math.min(o.material.metalness??0,.1); } });
 u.tete=tete||new T.Object3D(); return g; }
/* ---------- Saleté au sol : papiers, crasse, gravats (décor purement visuel, identique chez tous) ---------- */
function debris(T,M){ const r=rngDe(hacher('debris:'+M.liste.length+':'+M.boites.length)), Q=QUAL[R.qual]||QUAL[1], dens=R.qual===0?.5:1;
 const sols=M.boites.filter(b=>b.k==='f'&&!/terre|herbe|gravier|eau/.test(b.mat||'')&&(b.x1-b.x0)*(b.z1-b.z0)>2.5);
 const papT=canvasTex(64,88,(c,w,h)=>{ c.fillStyle='#cfc6aa'; c.fillRect(0,0,w,h); const g=c.createLinearGradient(0,0,w,h); g.addColorStop(0,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(60,40,10,.35)'); c.fillStyle=g; c.fillRect(0,0,w,h); c.fillStyle='rgba(40,40,50,.55)'; for(let i=0;i<11;i++) c.fillRect(7,10+i*6.5,30+Math.random()*22,1.4); c.fillStyle='rgba(90,60,20,.3)'; c.beginPath(); c.arc(44,64,13,0,TAU); c.fill(); c.strokeStyle='rgba(0,0,0,.18)'; c.beginPath(); c.moveTo(0,h*.45); c.lineTo(w,h*.52); c.stroke(); });
 const salT=canvasTex(128,128,(c,w,h)=>{ for(let i=0;i<22;i++){ const x=64+(Math.random()-.5)*60, y=64+(Math.random()-.5)*60, rr=10+Math.random()*34, g=c.createRadialGradient(x,y,0,x,y,rr); g.addColorStop(0,'rgba(28,20,12,.32)'); g.addColorStop(1,'rgba(28,20,12,0)'); c.fillStyle=g; c.fillRect(0,0,w,h); } c.fillStyle='rgba(20,15,10,.5)'; for(let i=0;i<70;i++){ c.beginPath(); c.arc(64+(Math.random()-.5)*90,64+(Math.random()-.5)*90,.6+Math.random()*1.6,0,TAU); c.fill(); } });
 const graT=canvasTex(64,64,(c,w,h)=>{ for(let i=0;i<26;i++){ const x=32+(Math.random()-.5)*44, y=32+(Math.random()-.5)*44, s2=1.5+Math.random()*5; c.fillStyle=`rgba(${120+Math.random()*60|0},${110+Math.random()*50|0},${95+Math.random()*40|0},.95)`; c.beginPath(); c.moveTo(x,y-s2); c.lineTo(x+s2,y+s2*.3); c.lineTo(x-s2*.6,y+s2); c.fill(); } });
 const lots=[{tex:papT,n:1/7,s:[.21,.29],var:.25,op:1,y:.004},{tex:salT,n:1/9,s:[1.6,1.6],var:.9,op:1,y:.002},{tex:graT,n:1/16,s:[.55,.55],var:.6,op:1,y:.006}];
 for(const L of lots){ const pts=[]; for(const b of sols){ const a=(b.x1-b.x0)*(b.z1-b.z0), n=Math.min(60,Math.round(a*L.n*dens+r()*.8)); for(let i=0;i<n;i++){ const x=b.x0+.35+r()*(b.x1-b.x0-.7), z=b.z0+.35+r()*(b.z1-b.z0-.7); pts.push([x,b.y1+L.y+i*.0004,z,r()*TAU,1-L.var/2+r()*L.var]); } }
  if(!pts.length) continue; const geo=new T.PlaneGeometry(L.s[0],L.s[1]); geo.rotateX(-PI/2);
  const m=new T.MeshStandardMaterial({map:L.tex,transparent:true,depthWrite:false,roughness:.95,polygonOffset:true,polygonOffsetFactor:-2,alphaTest:L.tex===graT?.3:0});
  const im=new T.InstancedMesh(geo,m,pts.length), o=new T.Object3D(); pts.forEach((p,i)=>{ o.position.set(p[0],p[1],p[2]); o.rotation.set(0,p[3],0); o.scale.set(p[4],1,p[4]); o.updateMatrix(); im.setMatrixAt(i,o.matrix); });
  im.receiveShadow=true; im.renderOrder=1; im.frustumCulled=false; R.scene.add(im); } }
let _halo=null; function halo(){ return _halo||(_halo=canvasTex(64,64,(c,w,h)=>{ const g=c.createRadialGradient(32,32,0,32,32,32); g.addColorStop(0,'rgba(255,255,255,1)'); g.addColorStop(.25,'rgba(255,255,255,.5)'); g.addColorStop(1,'rgba(255,255,255,0)'); c.fillStyle=g; c.fillRect(0,0,w,h); })); }
function modeleDocteur(T){ const g=new T.Group(), bl=mat('blouse'), noir=mp('#141312',.9), peau=mp('#9d9284',.75);
 const hanche=(x)=>{ const p=new T.Group(); p.position.set(x,1.02,0); g.add(p); const j=new T.Mesh(new T.CylinderGeometry(.075,.055,1.02,8),noir); j.position.y=-.51; p.add(j); const pi=new T.Mesh(new T.BoxGeometry(.11,.06,.26),mp('#0a0808',.6)); pi.position.set(0,-1,-.06); p.add(pi); return p; };
 const hl=hanche(-.12), hr=hanche(.12);
 const prof=[[.3,.34],[.29,.6],[.25,.95],[.22,1.25],[.23,1.48],[.27,1.66],[.18,1.79],[.05,1.85]].map(([r,y])=>new T.Vector2(r,y)); const co=new T.Mesh(new T.LatheGeometry(prof,16),bl); co.scale.z=.62; co.rotation.x=.07; g.add(co);
 const epaule=(x)=>{ const p=new T.Group(); p.position.set(x,1.7,0); g.add(p); const b=new T.Mesh(new T.CylinderGeometry(.06,.045,.62,8),bl); b.position.y=-.31; p.add(b); const coude=new T.Group(); coude.position.y=-.62; p.add(coude); const a=new T.Mesh(new T.CylinderGeometry(.045,.035,.5,8),peau); a.position.y=-.25; coude.add(a); const m=new T.Mesh(new T.BoxGeometry(.07,.16,.035),peau); m.position.y=-.55; coude.add(m); for(let i=0;i<3;i++){ const d=new T.Mesh(new T.CylinderGeometry(.008,.006,.12,4),peau); d.position.set(-.025+i*.025,-.68,0); coude.add(d); } p.userData.coude=coude; return p; };
 const bl2=epaule(-.33), br=epaule(.33);
 const sc=new T.Group(); sc.position.set(0,-.62,0); br.userData.coude.add(sc); const lame=new T.Mesh(new T.BoxGeometry(.012,.14,.004),mp('#d0d8dc',.15,1)); lame.position.y=-.1; sc.add(lame); const man=new T.Mesh(new T.BoxGeometry(.016,.1,.01),mp('#888',.3,.8)); man.position.y=-.01; sc.add(man); sc.rotation.x=-1.2;
 const cou=new T.Mesh(new T.CylinderGeometry(.05,.06,.16,8),peau); cou.position.y=1.9; g.add(cou);
 const tete=new T.Group(); tete.position.set(0,2.0,-.09); g.add(tete); const tm=new T.Mesh(new T.SphereGeometry(.14,24,16),new T.MeshStandardMaterial({map:texMasque(),roughness:.8})); tm.scale.set(1,1.18,1.02); tete.add(tm);
 const bonnet=new T.Mesh(new T.SphereGeometry(.147,20,10,0,TAU,0,1.25),mp('#8fa7a2',.9)); bonnet.position.y=.03; bonnet.scale.y=1.1; tete.add(bonnet);
 for(const s of [-1,1]){ const o=new T.Mesh(new T.SphereGeometry(.011,8,6),new T.MeshBasicMaterial({color:0xff3018})); o.position.set(s*.045,.035,-.13); tete.add(o); }
 g.userData={hl,hr,bl:bl2,br,tete,sc}; g.traverse(c=>{ if(c.isMesh){ c.castShadow=true; c.receiveShadow=true; } }); return g; }
function figeGLB(T,k){ const g=creature('patient'); if(!g) return null; jouerAnim(g,'pose_'+(1+k%6),{boucle:false}); g.userData.tete=new T.Object3D(); g.userData.pose=-1; return g; }
function modeleFige(T,k){ const g=new T.Group(), cam=mat('tissu'), peau=mp('#b5aa9a',.7), sangle=mp('#2a2018',.8);
 for(const x of [-.09,.09]){ const j=new T.Mesh(new T.CylinderGeometry(.05,.04,.8,8),peau); j.position.set(x,.4,0); g.add(j); }
 const prof=[[.22,.78],[.25,1],[.29,1.2],[.31,1.38],[.26,1.5],[.12,1.56]].map(([r,y])=>new T.Vector2(r,y)); const c=new T.Mesh(new T.LatheGeometry(prof,14),cam); c.scale.z=.75; g.add(c);
 const bras=new T.Mesh(new T.CapsuleGeometry(.07,.42,4,8),cam); bras.rotation.z=PI/2; bras.position.set(0,1.22,-.2); g.add(bras);
 for(const y of [.95,1.22,1.4]){ const s=new T.Mesh(new T.TorusGeometry(.3,.018,4,20),sangle); s.rotation.x=PI/2; s.position.y=y; s.scale.set(1,.78,1); g.add(s); }
 const tete=new T.Group(); tete.position.y=1.68; g.add(tete); const tx=canvasTex(256,128,(cx,w,h)=>{ cx.fillStyle='#b8ad9c'; cx.fillRect(0,0,w,h); const fx=w*.75; for(const s of [-1,1]){ const gr=cx.createRadialGradient(fx+s*18,58,1,fx+s*18,58,16); gr.addColorStop(0,'#000'); gr.addColorStop(1,'rgba(40,20,20,0)'); cx.fillStyle=gr; cx.beginPath(); cx.arc(fx+s*18,58,16,0,TAU); cx.fill(); } cx.fillStyle='#1a0505'; cx.beginPath(); cx.ellipse(fx,92,10,16,0,0,TAU); cx.fill(); cx.fillStyle='rgba(80,30,20,.4)'; for(let i=0;i<30;i++) cx.fillRect(Math.random()*w,Math.random()*h,2,6); });
 const tm=new T.Mesh(new T.SphereGeometry(.12,20,14),new T.MeshStandardMaterial({map:tx,roughness:.65})); tm.scale.set(1,1.2,1.05); tete.add(tm);
 g.userData={tete}; g.traverse(o=>{ if(o.isMesh){ o.castShadow=true; o.receiveShadow=true; } }); return g; }
function texFaisceau(){ return MATS['faisceau']||(MATS['faisceau']=canvasTex(16,128,(c,w,h)=>{ const g=c.createLinearGradient(0,0,0,h); g.addColorStop(0,'#000'); g.addColorStop(.55,'#222'); g.addColorStop(.92,'#888'); g.addColorStop(1,'#fff'); c.fillStyle=g; c.fillRect(0,0,w,h); })); }
function etiquette(T,t,coul){ const tx=canvasTex(256,64,(c,w,h)=>{ c.font='bold 30px system-ui'; c.textAlign='center'; c.textBaseline='middle'; c.lineWidth=6; c.strokeStyle='rgba(0,0,0,.8)'; c.strokeText(t,w/2,h/2); c.fillStyle=coul; c.fillText(t,w/2,h/2); }); const s=new T.Sprite(new T.SpriteMaterial({map:tx,depthTest:true,transparent:true,fog:false})); s.scale.set(.9,.22,1); return s; }
const PEAUX=['joueur_jaune','joueur_bleu','joueur_rouge','joueur_vert','joueur_bleu','joueur_jaune'];
function modeleJoueur(T,k,nom,bot){ const gl=creature(PEAUX[k%PEAUX.length]); if(gl){ const g=gl, col=COULEURS[k%COULEURS.length]; jouerAnim(g,'repos');
  const lampe=new T.Group(); lampe.position.set(.2,1.2,-.25); g.add(lampe); const cone=new T.Mesh(new T.ConeGeometry(1.3,7,20,1,true),new T.MeshBasicMaterial({color:0xfff0d0,alphaMap:texFaisceau(),transparent:true,opacity:.09,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:true})); cone.rotation.x=-PI/2; cone.position.z=-3.55; lampe.add(cone);
  const lt=modele('lampe_torche',{inter:1}); lt.rotation.y=PI; lampe.add(lt);
  const e=etiquette(T,nom+(bot?' 🤖':''),col); e.position.y=2.0; g.add(e); Object.assign(g.userData,{corps:new T.Object3D(),cone,lampe,etiq:e,av:1,px:0,pz:0,vit:0}); return g; }
 const g=new T.Group(), col=COULEURS[k%COULEURS.length], m=mp(col,.6), peau=mp('#c8a88a',.6);
 const corps=new T.Mesh(new T.CapsuleGeometry(.22,.75,4,12),m); corps.position.y=.72; g.add(corps); const t=new T.Mesh(new T.SphereGeometry(.15,16,12),peau); t.position.y=1.47; g.add(t);
 const cap=new T.Mesh(new T.SphereGeometry(.155,14,8,0,TAU,0,1.4),mp('#222',.8)); cap.position.y=1.49; g.add(cap); const vis=new T.Mesh(new T.BoxGeometry(.18,.05,.04),mp('#111',.3)); vis.position.set(0,1.5,-.14); g.add(vis);
 const lampe=new T.Group(); lampe.position.set(.22,1.15,-.2); g.add(lampe); cy(T,lampe,.025,.025,.18,0,0,0,mp('#222',.4,.6),8,PI/2);
 const cone=new T.Mesh(new T.ConeGeometry(1.3,7,20,1,true),new T.MeshBasicMaterial({color:0xfff0d0,alphaMap:texFaisceau(),transparent:true,opacity:.09,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,fog:true})); cone.rotation.x=-PI/2; cone.position.z=-3.55; lampe.add(cone);
 const e=etiquette(T,nom+(bot?' 🤖':''),col); e.position.y=1.95; g.add(e);
 g.userData={corps,cone,lampe,etiq:e}; g.traverse(o=>{ if(o.isMesh&&o!==cone){ o.castShadow=true; } }); return g; }

/* lampe tenue en première personne : vrais modèles (lampe torche / lampe UV) */
function mainGLB(){ R.emits=[]; for(const [nom,cle] of [['lampe_torche','mainL'],['lampe_uv','mainU']]){ const p=chargerGLB(nom); if(!p?.ok) continue; const c=p.scene.clone(true);
  c.traverse(o=>{ if(o.isMesh){ o.castShadow=false; o.receiveShadow=false; o.material=o.material.clone(); o.material.fog=false; if(/emit/i.test(o.material.name||'')||o.material.emissiveMap||(o.material.emissive&&o.material.emissive.getHex()>0)) R.emits.push([o.material,cle]); } }); R.main.add(c); R[cle]=c; }
 if(R.mainL){ for(const o of R.main.children) if(o!==R.mainL&&o!==R.mainU&&o!==R.lent) o.visible=false; R.lent.position.z=-.1205; R.lent.scale.setScalar(1.25); if(R.mainU) R.mainU.visible=false; } }
/* ---------- Taches, écritures (et hallucinations) ---------- */
function texDecal(d){ const k='dec:'+(d.tex||'')+':'+(d.texte??'')+':'+d.coul+':'+(d.police||''); if(MATS[k]) return MATS[k]; const r=rngDe(hacher(k+d.id));
 const tx=d.texte!=null?canvasTex(512,Math.max(64,Math.round(512*d.h/d.w)),(c,w,h)=>{ const lignes=String(d.texte).split('\n'), fs=Math.min(h/lignes.length*.78,w/Math.max(...lignes.map(l=>l.length))*1.55); c.font=`${d.police||'bold'} ${fs}px ${d.police?'':'"Segoe Print","Comic Sans MS","Brush Script MT",cursive'}`; c.textAlign='center'; c.textBaseline='middle'; c.fillStyle=d.coul;
   lignes.forEach((l,i)=>{ const y=h/2+(i-(lignes.length-1)/2)*fs*1.05; c.save(); c.translate(w/2,y); c.rotate((r()-.5)*.06); c.fillText(l,0,0); c.restore(); if(!d.uv&&d.coul[1]<'9') for(let q=0;q<l.length*1.2;q++){ const x=w/2+(r()-.5)*fs*l.length*.5, ly=y+fs*.3; c.fillRect(x,ly,2+r()*3,r()*fs*1.4); } }); })
  :canvasTex(256,256,(c,w,h)=>{ const t=d.tex||'sang'; c.fillStyle=d.coul;
   /* sang organique : éclaboussures irrégulières, teintes sombres, coulures arrondies, traînées de mains */
   const hx6=String(d.coul||'#6a0505').replace('#',''), bc=hx6.length===3?[...hx6].map(q=>parseInt(q+q,16)):[0,2,4].map(q=>parseInt(hx6.slice(q,q+2),16)), teinte=k2=>`rgb(${Math.min(255,bc[0]*k2)|0},${Math.min(255,bc[1]*k2)|0},${Math.min(255,bc[2]*k2)|0})`;
   const tache=(x,y,rr,a)=>{ const g=c.createRadialGradient(x,y,0,x,y,rr); g.addColorStop(0,teinte(.8)); g.addColorStop(.7,teinte(1.05)); g.addColorStop(1,teinte(1.15).replace('rgb','rgba').replace(')',',0)')); c.globalAlpha=a; c.fillStyle=g; c.beginPath(); for(let q=0;q<=14;q++){ const an=q/14*TAU, k3=rr*(.75+r()*.35); c.lineTo(x+Math.cos(an)*k3,y+Math.sin(an)*k3); } c.fill(); };
   const coulure=(x,y,l,wd)=>{ c.globalAlpha=.75+r()*.2; c.strokeStyle=teinte(.85+r()*.3); c.lineCap='round'; c.lineWidth=wd; c.beginPath(); c.moveTo(x,y); let yy=y; for(let q=0;q<5;q++){ yy+=l/5; c.lineTo(x+(r()-.5)*2,yy); } c.stroke(); c.fillStyle=c.strokeStyle; c.beginPath(); c.arc(x,yy,wd*.9,0,TAU); c.fill(); };
   if(t==='sang'||t==='tache'){ const n=t==='sang'?1:0; tache(128,118,t==='sang'?52:38,.92); for(let i=0;i<(n?40:14);i++){ const an=r()*TAU, dd=30+r()*90*(n?1:.6); tache(128+Math.cos(an)*dd,118+Math.sin(an)*dd*.8,2+r()*(n?10:6)*(1-dd/140),.6+r()*.4); }
     if(n) for(let i=0;i<7;i++) coulure(80+r()*96,130+r()*20,30+r()*90,2+r()*5); }
   else if(t==='main'){ for(let n2=0;n2<2;n2++){ const ox=78+n2*96+(r()-.5)*10, oy=70+n2*34, ag=(r()-.5)*.4; c.save(); c.translate(ox,oy); c.rotate(ag);
      /* paume + doigts, puis la main glisse vers le bas en laissant une traînée */
      for(let gl=0;gl<3;gl++){ const dy=gl*14, a=gl?.28:.9; c.globalAlpha=a; c.fillStyle=teinte(gl?1:.85); c.beginPath(); c.ellipse(0,46+dy,21,25,0,0,TAU); c.fill(); c.strokeStyle=c.fillStyle; c.lineCap='round';
       [[-17,26,13,.5],[-8,4,17,.12],[1,0,19,0],[10,4,17,-.1],[18,12,14,-.25]].forEach(([fx,fy,fl,fa])=>{ c.lineWidth=9-(fx<-15?0:1); c.beginPath(); c.moveTo(fx*.8,30+dy); c.lineTo(fx+Math.sin(fa)*-fl,fy+dy-fl*.4); c.stroke(); }); }
      c.globalAlpha=.4; c.fillStyle=teinte(1); c.fillRect(-16,62,32,40+r()*40); c.restore(); coulure(ox+(r()-.5)*20,oy+100,40+r()*70,2+r()*3); coulure(ox+(r()-.5)*24,oy+90,20+r()*50,2); } }
   else if(t==='griffes'){ c.lineCap='round'; for(let i=0;i<4;i++){ const x0=56+i*36+(r()-.5)*8; for(let e=0;e<2;e++){ c.globalAlpha=e?.35:.85; c.strokeStyle=teinte(e?1.1:.8); c.lineWidth=e?9:3+r()*2; c.beginPath(); c.moveTo(x0,28+i*4); c.bezierCurveTo(x0+14,90,x0-6,160,x0-14+i*2,226-i*6); c.stroke(); } } }
   else if(t==='marques'){ c.strokeStyle=d.coul; c.lineWidth=5; for(let i=0;i<(d.param||13);i++){ const x=20+(i%5)*12+Math.floor(i/5)*80; if(i%5===4){ c.beginPath(); c.moveTo(x-52,60); c.lineTo(x+6,30); c.stroke(); } else { c.beginPath(); c.moveTo(x,20); c.lineTo(x+4,80); c.stroke(); } } }
   else { c.globalAlpha=.7; c.fillRect(20,20,216,216); } });
 return MATS[k]=tx; }
function meshDecal(T,d){ const m=new T.Mesh(new T.PlaneGeometry(d.w,d.h),new T.MeshStandardMaterial({map:texDecal(d),transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-4,roughness:.6,emissive:d.uv?new T.Color(d.coul):0x000000,emissiveMap:d.uv?texDecal(d):null,emissiveIntensity:0,opacity:d.uv?0:1}));
 const e=.012, f=d.face; m.position.set(d.x+(f==='e'?e:f==='o'?-e:0),d.y+(f==='sol'?e:f==='plafond'?-e:0),d.z+(f==='n'?e:f==='s'?-e:0));
 if(f==='n') m.rotation.y=0; else if(f==='s') m.rotation.y=PI; else if(f==='e') m.rotation.y=PI/2; else if(f==='o') m.rotation.y=-PI/2; else if(f==='sol'){ m.rotation.x=-PI/2; m.rotation.z=d.rot; } else if(f==='plafond') m.rotation.x=PI/2;
 if(f!=='sol'&&f!=='plafond') m.rotation.z=d.rot||0; m.renderOrder=2; m.receiveShadow=true; m.userData.d=d; return m; }

/* ---------- Mise en place : moteur de rendu, post-traitement, scène ---------- */
const QUAL=[{pr:.55,ombre:0,pool:3,autres:0,ms:0,tex:256},{pr:.8,ombre:512,pool:5,autres:1,ms:0,tex:512},{pr:1,ombre:1024,pool:7,autres:2,ms:4,tex:512}];
function cookie(){ return canvasTex(256,256,(c,w,h)=>{ const g=c.createRadialGradient(128,128,2,128,128,128); g.addColorStop(0,'#fffaf0'); g.addColorStop(.12,'#fbf3e4'); g.addColorStop(.3,'#d8d0c2'); g.addColorStop(.46,'#8a847a'); g.addColorStop(.62,'#4a4640'); g.addColorStop(.82,'#1e1c1a'); g.addColorStop(1,'#000'); c.fillStyle=g; c.fillRect(0,0,w,h); c.globalAlpha=.05; for(let i=0;i<70;i++){ c.fillStyle=i%2?'#000':'#fff'; c.beginPath(); c.arc(128+(Math.random()-.5)*150,128+(Math.random()-.5)*150,3+Math.random()*14,0,TAU); c.fill(); } c.globalAlpha=.12; c.strokeStyle='#fff'; c.lineWidth=3; c.beginPath(); c.arc(128,128,34,0,TAU); c.stroke(); }); }
const POST_VS='varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.,1.); }';
const POST_FS=`uniform sampler2D tD; uniform float uT,uGrain,uVig,uAb,uRouge,uDesat,uOnde,uExpo,uNoir,uFlash; uniform vec2 uRes; varying vec2 vUv;
float h(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
vec3 aces(vec3 x){ return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.); }
void main(){ vec2 uv=vUv; vec2 c=uv-.5; float r=length(c);
 uv+=vec2(sin(uv.y*17.+uT*2.3),cos(uv.x*13.+uT*1.9))*.0045*uOnde;
 float ab=uAb*(.25+r*1.8); vec3 col=vec3(texture2D(tD,uv+c*ab).r,texture2D(tD,uv).g,texture2D(tD,uv-c*ab).b);
 col*=uExpo; col=aces(col);
 float g=dot(col,vec3(.299,.587,.114)); col=mix(col,vec3(g)*vec3(1.04,.98,.9),uDesat);
 col*=1.-smoothstep(.3,.92,r*uVig)*.88;
 col=mix(col,vec3(.42,0.,0.)*(.35+r),clamp(uRouge*(.3+r*1.1),0.,1.));
 col=mix(col,vec3(0.),uNoir); col+=vec3(uFlash);
 col=pow(max(col,0.),vec3(1./2.2));
 col+=(h(uv*uRes+fract(uT*7.13)*91.)-.5)*uGrain;
 gl_FragColor=vec4(col,1.); }`;
function initR(){ const T=THREE, host=$('pv-3d'); const ren=new T.WebGLRenderer({antialias:false,powerPreference:'high-performance',preserveDrawingBuffer:!!PARAMS.get('capture')});
 ren.setPixelRatio(1); ren.shadowMap.enabled=true; ren.shadowMap.type=T.PCFShadowMap; ren.domElement.className='pv-canvas'; host.append(ren.domElement);
 const scene=new T.Scene(); scene.background=new T.Color(0x010102); scene.fog=new T.FogExp2(0x07080c,.075);
 const cam=new T.PerspectiveCamera(72,1,.05,70); cam.rotation.order='YXZ'; scene.add(cam);
 const hemi=new T.HemisphereLight(0x5a6480,0x18120c,.1); scene.add(hemi);
 const torche=new T.SpotLight(0xffecd6,0,28,.68,.9,1.45); torche.position.set(.17,-.16,.05); torche.target.position.set(0,-.04,-1); cam.add(torche); cam.add(torche.target);
 torche.shadow.camera.near=.2; torche.shadow.camera.far=22; torche.shadow.bias=-.0005; torche.shadow.normalBias=.035; torche.map=cookie();
 const rebond=new T.PointLight(0xffe2c4,0,7,1.8); rebond.castShadow=false; cam.add(rebond); const uvl=new T.SpotLight(0x7f45ff,0,11,.42,.6,1.5); uvl.position.copy(torche.position); uvl.target.position.set(0,-.04,-1); cam.add(uvl); cam.add(uvl.target);
 const main=new T.Group(); main.position.set(.26,-.29,-.46); main.scale.setScalar(.75); cam.add(main); cy(T,main,.024,.022,.22,0,0,0,mp('#1c1c1c',.4,.6),12,PI/2); const verre=cy(T,main,.034,.026,.05,0,0,-.13,mp('#3a3a3a',.3,.8),12,PI/2); const lent=new T.Mesh(new T.CircleGeometry(.024,16),new T.MeshBasicMaterial({color:0xfff4e0})); lent.position.z=-.157; main.add(lent);
 main.traverse(o=>{ if(o.isMesh){ o.castShadow=false; o.material=o.material.clone(); o.material.fog=false; } });
 const rt=new T.WebGLRenderTarget(4,4,{type:T.HalfFloatType,depthBuffer:true});
 const pm=new T.ShaderMaterial({vertexShader:POST_VS,fragmentShader:POST_FS,depthTest:false,depthWrite:false,uniforms:{tD:{value:rt.texture},uT:{value:0},uGrain:{value:.06},uVig:{value:1},uAb:{value:.002},uRouge:{value:0},uDesat:{value:0},uOnde:{value:0},uExpo:{value:1},uNoir:{value:0},uFlash:{value:0},uRes:{value:new T.Vector2(1,1)}}});
 const ps=new T.Scene(), pc=new T.OrthographicCamera(-1,1,1,-1,0,1); const quad=new T.Mesh(new T.PlaneGeometry(2,2),pm); quad.frustumCulled=false; ps.add(quad);
 const qv=lsG('pv-qual','auto'), auto=qv==='auto';
 R={T,ren,scene,cam,hemi,torche,rebond,uvl,main,lent,rt,pm,ps,pc,pool:[],poolS:[],pret:false,auto,qual:auto?(tactile()?0:1):+qv,fps:60,ft:[],tq:0,bloqueHaut:false,verrou:false,obj:{},portes:[],fix:[],decals:[],av:{},sol:new Map(),fg:[],doc:null,la:0,lp:0,w:0,h:0,fr:0,hal:[]};
 regler(R.qual,true); }
/* téléphone (qualité basse) : moins de lumières calculées par pixel et rien au-delà du brouillard */
function lumTel(){ if(!R?.scene) return; const bas=R.qual===0; if(!R.lumZ||performance.now()-R.lumZt>5000){ R.lumZt=performance.now(); R.lumZ=[]; R.scene.traverse(l=>{ if(l.isLight&&!l.isHemisphereLight&&!R.pool.includes(l)&&!R.poolS.includes(l)&&![R.torche,R.rebond,R.uvl,R.jsL].includes(l)) R.lumZ.push(l); }); } for(const l of R.lumZ){ if(bas){ if(l.visible){ l.visible=false; l.userData.q0=1; } } else if(l.userData.q0){ l.visible=true; l.userData.q0=0; } }
 if(R.jsL) R.jsL.visible=!bas; const f=bas?24:70; if(R.cam&&R.cam.far!==f){ R.cam.far=f; R.cam.updateProjectionMatrix(); } }
function regler(q,init){ if(!R) return; q=borne(q|0,0,2); const T=THREE, Q=QUAL[q], av=R.qual; R.qual=q;
 R.torche.castShadow=Q.ombre>0; if(Q.ombre){ R.torche.shadow.mapSize.set(Q.ombre,Q.ombre); if(R.torche.shadow.map){ R.torche.shadow.map.dispose(); R.torche.shadow.map=null; } } R.ren.shadowMap.type=q===2?T.PCFSoftShadowMap:T.PCFShadowMap;
 for(const l of R.pool) R.scene.remove(l); R.pool=[]; for(let i=0;i<Q.pool;i++){ const l=new T.PointLight(0xffffff,0,8,2); l.castShadow=false; R.scene.add(l); R.pool.push(l); }
 for(const l of R.poolS) R.scene.remove(l); R.poolS=[]; for(let i=0;i<Q.autres;i++){ const l=new T.SpotLight(0xffecd6,0,18,.5,.6,1.6); l.castShadow=false; R.scene.add(l); R.scene.add(l.target); R.poolS.push(l); }
 R.rt.dispose(); R.rt=new T.WebGLRenderTarget(4,4,{type:q?T.HalfFloatType:T.UnsignedByteType,depthBuffer:true,samples:Q.ms}); R.pm.uniforms.tD.value=R.rt.texture; R.w=0;
 lumTel(); if(!init&&av!==q) R.scene.traverse(o=>{ if(o.material){ (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>m.needsUpdate=true); } }); }
function voile(t,sous){ const v=$('pv-voile'); if(!v) return; v.classList.remove('parti'); const p=$('pv-charge'); if(p) p.innerHTML=t+(sous?'<small>'+sous+'</small>':''); }
function construireScene(M){ const T=THREE, sc=R.scene; R.cle=V.cle;
 /* le décor fixe, fusionné */
 const grp={}; for(const b of M.boites){ if(b.mat==='invisible'||b.k==='i') continue; const key=b.mat+'|'+Math.floor((b.x0+b.x1)/32)+'|'+Math.floor((b.z0+b.z1)/32)+'|'+(b.k==='f'||b.k==='c'?b.k:'m'); (grp[key]||(grp[key]=[])).push(boiteGeo(T,b)); }
 for(const p of M.portes){ const fr=p.type==='grille'?'metal':'bois', ep=.18, l=p.l/2+.05; const add=(x0,z0,x1,z1,y0,y1)=>{ const key=fr+'|cadre'; (grp[key]||(grp[key]=[])).push(boiteGeo(T,{x0,z0,x1,z1,y0,y1})); };
  if(p.axe==='x'){ add(p.x-l-.06,p.z-ep/2,p.x-l,p.z+ep/2,0,p.h+.06); add(p.x+l,p.z-ep/2,p.x+l+.06,p.z+ep/2,0,p.h+.06); add(p.x-l-.06,p.z-ep/2,p.x+l+.06,p.z+ep/2,p.h,p.h+.07); }
  else { add(p.x-ep/2,p.z-l-.06,p.x+ep/2,p.z-l,0,p.h+.06); add(p.x-ep/2,p.z+l,p.x+ep/2,p.z+l+.06,0,p.h+.06); add(p.x-ep/2,p.z-l-.06,p.x+ep/2,p.z+l+.06,p.h,p.h+.07); } }
 for(const k in grp){ const [nm,,,kind]=k.split('|'), vnm=kind==='m'&&MANIFEST.textures[nm+'~mur']?nm+'~mur':kind==='c'&&MANIFEST.textures[nm+'~plafond']?nm+'~plafond':nm, m=new T.Mesh(fusionner(T,grp[k]),mat(vnm)); m.castShadow=kind==='m'; m.receiveShadow=true; m.matrixAutoUpdate=false; m.updateMatrix(); sc.add(m); if(m.material?.transparent) m.renderOrder=3; }
 try{ debris(T,M); }catch(err){ console.warn('[pavillon] debris',err); }
 /* les portes */
 for(const p of M.portes){ const g=new T.Group(); g.position.set(p.x,0,p.z); if(p.axe==='z') g.rotation.y=PI/2; const piv=new T.Group(); piv.position.set(-p.l/2,0,0); g.add(piv);
  if(p.type==='grille'){ const me=mat('metal'), barres=[]; for(let x=.06;x<p.l;x+=.13) barres.push(new T.CylinderGeometry(.018,.018,p.h,6).translate(x,p.h/2,0)); for(const y of [.12,p.h*.5,p.h-.1]) barres.push(new T.BoxGeometry(p.l,.05,.04).translate(p.l/2,y,0)); const gm=new T.Mesh(fusionner(T,barres),me); gm.castShadow=true; piv.add(gm);
   if(p.sceaux){ g.userData.sceaux=p.sceaux.map((f,i)=>{ const s=modele('sceau'); s.position.set(p.l/2+(i-1)*.42,1.05,-.05); s.rotation.y=PI; piv.add(s); const s2=modele('sceau'); s2.position.set(p.l/2+(i-1)*.42,1.05,.05); piv.add(s2); return [f,s,s2]; }); } }
  else { const pan=new T.Mesh(new T.BoxGeometry(p.l-.03,p.h-.02,.05),matUnique(p.mat)); pan.position.set(p.l/2,p.h/2,0); pan.castShadow=true; pan.receiveShadow=true; piv.add(pan); const me=mp('#a89a70',.3,.8);
   for(const z of [-.04,.04]){ const pg=new T.Mesh(new T.BoxGeometry(.12,.025,.03),me); pg.position.set(p.l-.12,1.02,z); piv.add(pg); }
   if(p.type==='metal'){ const vit=new T.Mesh(new T.PlaneGeometry(.3,.3),mat('verre')); vit.position.set(p.l/2,1.5,.03); piv.add(vit); } }
  sc.add(g); R.portes[p.i]={g,piv,p,ang:porteOuverte(V.st,M,p.i)?1:0}; }
 /* lumières : luminaires visibles (la lumière vient d'un petit lot de lampes réutilisées) */
 for(const l of M.lum){ const c=new T.Color(l.coul); let mm=null;
  if(l.type!=='aucun'){ mm=new T.MeshBasicMaterial({color:c.clone()}); const g=new T.Group(); g.position.set(l.x,l.y,l.z);
   /* plafond au-dessus : les néons trop bas sont suspendus par deux câbles (plus de tubes qui flottent) */
   let pf=99; for(const b of M.boites){ if(b.k==='c'&&l.x>=b.x0&&l.x<=b.x1&&l.z>=b.z0&&l.z<=b.z1&&b.y0>l.y-.05&&b.y0<pf) pf=b.y0; }
   const ecart=pf<20?pf-l.y:0;
   if(ecart>.12&&ecart<6){ const cm=mp('#151515',.8,.3); if(l.type==='neon'){ for(const zz of [-.5,.5]) cy(T,g,.006,.006,ecart,0,ecart/2,zz,cm,4); } else if(l.type==='applique'){ g.position.y=Math.min(l.y,pf-.06); } else cy(T,g,.004,.004,ecart,0,ecart/2,0,cm,4); }
   if(l.type==='neon'){ const b=new T.Mesh(new T.BoxGeometry(.26,.06,1.25),mp('#2b2e2c',.6,.4)); b.position.y=.02; g.add(b); const tb=new T.Mesh(new T.CylinderGeometry(.022,.022,1.15,8),mm); tb.rotation.x=PI/2; tb.position.y=-.03; g.add(tb); }
   else if(l.type==='ampoule'){ const cord=cy(T,g,.004,.004,.5,0,.25,0,mp('#111'),4); const s=new T.Mesh(new T.SphereGeometry(.05,10,8),mm); g.add(s); const ab=new T.Mesh(new T.ConeGeometry(.2,.14,14,1,true),mp('#3a3e3a',.5,.5)); ab.position.y=.07; ab.material.side=T.DoubleSide; g.add(ab); }
   else { const s=new T.Mesh(new T.BoxGeometry(.14,.1,.08),mm); g.add(s); }
   sc.add(g); }
  R.fix[l.i]={mm,c,l,lv:0}; }
 /* décor et choses utilisables */ R.cull=[];
 for(const d of M.deco){ const g=modele(d.modele,d); g.position.set(d.x,d.y,d.z); g.rotation.y=d.rot; if(d.ech!==1) g.scale.setScalar(d.ech); sc.add(g); R.obj[d.id]=g; R.cull.push(g); }
 for(const it of M.inter){ if(!it.modele) continue; const g=modele(it.modele,Object.assign({},it,{inter:1})); g.position.set(it.x,it.y-it.h/2,it.z); g.rotation.y=it.rot; sc.add(g); R.obj[it.id]=g; g.userData.it=it; }
 for(const d of M.decals){ const m=meshDecal(T,d); sc.add(m); R.decals.push(m); }
 /* Le Docteur, les patients */
 R.doc=docteurGLB(T)||modeleDocteur(T); R.doc.visible=false; sc.add(R.doc);
 R.cull=R.cull||[]; R.fg=M.figes.map((f,i)=>{ const g=figeGLB(T,i)||modeleFige(T,i); R.cull.push(g); g.position.set(f.x,0,f.z); g.rotation.y=f.rot; sc.add(g); return g; });
 R.ombre=modeleDocteur(T); R.ombre.traverse(o=>{ if(o.isMesh){ o.material=new T.MeshBasicMaterial({color:0x000000,fog:true}); o.castShadow=false; } }); R.ombre.visible=false; sc.add(R.ombre);
 R.souf=creature('souffle'); if(R.souf){ const u=R.souf.userData; u.mats=[]; u.c.traverse(o=>{ if(o.isMesh){ o.material=o.material.clone(); o.material.transparent=true; o.material.depthWrite=false; o.material.side=T.DoubleSide; o.castShadow=false; u.mats.push(o.material); } }); R.souf.visible=false; sc.add(R.souf); }
 js3D(T);
 mainGLB();
 /* les rendus des zones et énigmes peuvent préparer leurs propres objets */
 R.ctx=ctxRendu(M); for(const z of M.zones) try{ z.def.preparer?.(R.ctx); }catch(err){ erreur('preparer '+z.id,err); } for(const id of M.liste) try{ M.enigmes[id].preparer?.(R.ctx); }catch(err){ erreur('preparer '+id,err); }
 R.pret=true; }
/* R côté zone : de quoi animer ses objets dans rendu(etat,R,dt) */
function ctxRendu(M){ return {get THREE(){ return THREE; }, get scene(){ return R.scene; }, get camera(){ return R.cam; }, get t(){ return performance.now()/1000; }, M,
 obj:id=>R.obj[id]||null, objet:id=>R.obj[id]||null, lumiere:id=>{ const l=M.lum.find(q=>q.id===id); return l?R.fix[l.i]:null; }, mat:n=>mat(n), modele:(n,o)=>modele(n,o||{}),
 etat:id=>V.st?.e?.[id], resolue:id=>!!V.st?.r?.[id], flag:n=>V.st?.f?.[n], moi:()=>V.moi, joueurs:()=>V.d?.j||[],
 g:(z,x,zz)=>{ const zi=zoneInfo(M,z); return zi?[x+zi.ox,zz+zi.oz]:[x,zz]; }, son:(n,x,z,v)=>SON.joue(n,x,z,v), dire:(t,c)=>dire(t,c), sousTitre:(t,q,d)=>sousTitre(t,q,d), effet:(t,d)=>effet(t,d), hallucination:t=>hallucination(t)}; }

/* ---------- Effets ---------- */
const EFFETS={};
PAV.effet=(nom,f)=>{ EFFETS[nom]=f; };
function effet(type,data){ if(EFFETS[type]){ try{ EFFETS[type](R?.ctx,data); }catch(err){ console.error(err); } return; }
 if(type==='secousse') V.sec=Math.max(V.sec,data??.8); else if(type==='flash') V.flash=data??.8; else if(type==='noir') V.fondu=Math.max(V.fondu,data??1); else if(type==='rouge') V.rouge=Math.max(V.rouge,data??.8); else if(type==='lumieres') V.panne=performance.now()+(data??2)*1000; else if(type==='peur') V.peur=Math.max(V.peur,data??1); }
function jumpscare(type){ if(V.jsT&&performance.now()-V.jsT<2500) return; V.jsT=performance.now(); V.js={type:type||'docteur',t0:performance.now()}; SON.joue('jumpscare'); V.rouge=Math.max(V.rouge,.6); V.sec=1.3; V.peur=1.6; if(navigator.vibrate&&navigator.userActivation?.hasBeenActive) try{ navigator.vibrate([90,40,160]); }catch{} }
/* jumpscares en vraie 3D : la créature surgit devant la caméra (GLB animé), le dessin 2D ne garde que l'éclair rouge */
function js3D(T){ R.js3={}; const mk=(type,g,clip,y,z,e)=>{ if(!g) return; g.visible=false; g.traverse(o=>{ if(o.isMesh){ o.castShadow=false; o.receiveShadow=false; o.frustumCulled=false; } }); g.userData.js={clip,y,z,e}; R.cam.add(g); R.js3[type]=g; };
 try{ mk('docteur',docteurGLB(T),'attaque',-1.96,-1.32,0); mk('fige',creature('patient'),'bras_tendus',-1.6,-.55,1); mk('souffle',creature('souffle'),'hurle',-2.15,-.8,1);
  R.jsL=new T.PointLight(0xffd8b8,0,3,2); R.jsL.position.set(.12,-.5,-.18); R.cam.add(R.jsL); }catch(err){ console.warn('[pavillon] js3D',err); } }
function majJS3(t,dt){ if(!R.js3) return; const js=V.js, k=js?(t-js.t0)/950:2;
 for(const ty in R.js3){ const g=R.js3[ty], u=g.userData, on=js&&k<=1&&(js.type===ty||(ty==='docteur'&&js.type!=='fige'&&js.type!=='souffle'));
  if(!on){ if(g.visible){ g.visible=false; u.joue=0; } continue; }
  u.tete3=u.tete3||u.c?.getObjectByName('tete')||u.c?.getObjectByName('head')||null; if(u.tete3&&!u.qRepos) u.qRepos=u.tete3.quaternion.clone();
  if(!u.joue){ u.joue=1; g.visible=true; jouerAnim(g,u.js.clip,{boucle:false,force:true,fondu:0,vit:ty==='docteur'?.45:1}); u.mixer?.update(.12); }
  u.mixer?.update(dt); g.rotation.set(0,PI,0); const tr=(1-k)*.014;
  /* on recale la créature pour que sa tête arrive pile dans le champ, quelle que soit l'animation */
  const fin=ty==='fige'?.82:ty==='souffle'?.62:.56, cible=new THREE.Vector3(0,ty==='fige'?.02:-.06,-(fin+.5-Math.min(1,k*4.5)*.5));
  if(u.tete3){ g.updateMatrixWorld(true); const v=new THREE.Vector3(); u.tete3.getWorldPosition(v); R.cam.worldToLocal(v); g.position.add(cible.sub(v)); }
  else g.position.set(0,u.js.y,u.js.z);
  g.position.x+=(Math.random()-.5)*tr; g.position.y+=(Math.random()-.5)*tr; }
 if(R.jsL){ const on=js&&k<=1&&R.js3[js.type==='fige'||js.type==='souffle'?js.type:'docteur']; R.jsL.intensity=on?(Math.random()<.25?.3:2.4)*(1-k*.5):0; R.jsL.color.setHex(js?.type==='souffle'?0x8fa0ff:0xff9a70); if(on) R.torche.intensity*=.12; } }
function dessinerJS(t){ const c=$('pv-js'); if(!c) return; const js=V.js; if(!js){ if(c.style.display!=='none') c.style.display='none'; return; } const k=(t-js.t0)/950; if(k>1){ V.js=null; c.style.display='none'; return; }
 c.style.display='block'; const w=c.width=Math.min(900,c.clientWidth||800), h=c.height=Math.round(w*(c.clientHeight||600)/(c.clientWidth||800)), x=c.getContext('2d'); x.fillStyle=`rgba(0,0,0,${(R?.js3?.[js.type==='fige'||js.type==='souffle'?js.type:'docteur']?(k<.06?.9:.0):.85*(1-k*k))})`; x.fillRect(0,0,w,h);
 const s=Math.min(w,h)*(.5+k*.9)*(1+Math.sin(t*.09)*.03), cx=w/2+(Math.random()-.5)*30*(1-k), cy2=h/2+(Math.random()-.5)*30*(1-k); x.save(); x.translate(cx,cy2); x.scale(s/400,s/400); x.globalAlpha=k<.12?k/.12:1-Math.max(0,k-.75)/.25;
 const doc=js.type!=='fige'&&js.type!=='souffle', en3D=!!R?.js3?.[doc?'docteur':js.type];
 if(!en3D){ const base=doc?['#c9c6b8','#6d6a5e','#1a1814']:js.type==='souffle'?['#8d97a4','#3d4450','#0a0c10']:['#cfc2aa','#6e604c','#18120c'], g=x.createRadialGradient(-30,-70,10,0,0,230); g.addColorStop(0,base[0]); g.addColorStop(.6,base[1]); g.addColorStop(1,base[2]);
   x.fillStyle=g; x.beginPath(); for(let i=0;i<=40;i++){ const a=i/40*TAU, r=1+Math.sin(a*5+js.t0)*.03+Math.sin(a*11)*.015; x.lineTo(Math.cos(a)*150*r,Math.sin(a)*195*r); } x.fill();
   x.save(); x.clip(); x.globalCompositeOperation='multiply'; let sd=js.t0|0; const rr=()=>((sd=(sd*16807)%2147483647)/2147483647);
   for(let i=0;i<70;i++){ x.fillStyle=`rgba(${60+rr()*40|0},${40+rr()*20|0},${20+rr()*10|0},${.08+rr()*.18})`; x.beginPath(); x.ellipse((rr()-.5)*300,(rr()-.5)*380,6+rr()*40,4+rr()*26,rr()*3,0,TAU); x.fill(); }
   x.strokeStyle='rgba(30,10,5,.5)'; x.lineWidth=1.5; for(let i=0;i<14;i++){ x.beginPath(); let px=(rr()-.5)*260, py=(rr()-.5)*340; x.moveTo(px,py); for(let k2=0;k2<6;k2++){ px+=(rr()-.5)*40; py+=rr()*30; x.lineTo(px,py); } x.stroke(); }
   x.restore(); }
 if(en3D){} else if(doc){ x.fillStyle='#a3a294'; x.beginPath(); x.ellipse(0,60,135,110,0,0,PI); x.fill(); x.strokeStyle='#120c08'; x.lineWidth=11; for(let i=-5;i<=5;i++){ x.beginPath(); x.moveTo(i*22-10,40); x.lineTo(i*22+10,80); x.stroke(); } x.beginPath(); x.moveTo(-120,60); x.lineTo(120,60); x.stroke(); x.fillStyle='rgba(80,0,0,.75)'; for(let i=0;i<50;i++){ x.beginPath(); x.arc((Math.random()-.5)*220,40+Math.random()*120,2+Math.random()*9,0,TAU); x.fill(); } }
 else { x.fillStyle='#0a0000'; x.beginPath(); x.ellipse(0,85,38+k*20,70+k*30,0,0,TAU); x.fill(); }
 if(!en3D) for(const sx of [-1,1]){ const g=x.createRadialGradient(sx*55,-40,2,sx*55,-40,48); g.addColorStop(0,doc?'#ffe8c0':'#000'); g.addColorStop(.12,doc?'#3a0000':'#000'); g.addColorStop(1,'rgba(0,0,0,0)'); x.fillStyle='#000'; x.beginPath(); x.ellipse(sx*55,-40,40,30,0,0,TAU); x.fill(); x.fillStyle=g; x.beginPath(); x.arc(sx*55,-40,48,0,TAU); x.fill(); }
 x.restore(); x.fillStyle=`rgba(160,0,0,${.25*(1-k)})`; x.fillRect(0,0,w,h);
 for(let i=0;i<10;i++){ const y=Math.random()*h; x.fillStyle=`rgba(${Math.random()<.5?0:120},0,0,${.25*(1-k)})`; x.fillRect(0,y,w,2+Math.random()*7); }
 x.globalCompositeOperation='destination-over'; }
const HAL_TEXTES=['IL TE VOIT','NE TE RETOURNE PAS','RESTE','13','TU ES DÉJÀ MORT','RENDS-MOI MES YEUX','ILS MENTENT','LE DOCTEUR SOIGNE','SORTEZ','JE SUIS DERRIÈRE TOI'];
const VOIX_DOC={poursuite:['Ne cours pas… tu vas abîmer tes jambes.','C’est l’heure de ta piqûre !','Reviens… le traitement n’est pas fini.','Tu cours exactement comme le numéro 12.','Plus tu cours, plus ton cœur bat. J’adore ce bruit.'],
 recherche:['Je sais que tu es là… je t’entends respirer.','Sors, sors… on ne fait pas attendre le docteur.','Un… deux… trois… le docteur arrive.','Tu ne peux pas te cacher éternellement.','Les casiers, c’est là que je range mes préférés…'],
 fouille:['Toc toc… il y a quelqu’un ?','Je crois que j’ai trouvé un nouveau patient…','Chuuut… ne bouge surtout pas.']};
const CHUCHOTEMENTS=['… reste avec nous…','… il arrive…','… pourquoi tu cours ?','… on t’attendait…','… le treize… le treize…','… ferme les yeux…','… Docteur… pas encore…','… ils ne te croiront pas…'];
function murDevant(){ const M=carte(V.cle), m=V.moi, fx=-Math.sin(m.a), fz=-Math.cos(m.a); for(let d=.3;d<7;d+=.15){ const x=m.x+fx*d, z=m.z+fz*d, o=celG(M.G,x,z); if(o<0) return null; if(M.G.c[o]&2){ const f=Math.abs(fx)>Math.abs(fz)?(fx>0?'o':'e'):(fz>0?'s':'n'); return {x:x-fx*.22,z:z-fz*.22,f,d}; } } return null; }
function hallucination(type){ if(!R?.pret||!V.moi) return; const T=THREE, l=['sang','ecriture','ombre','chuchote','pas','visage','murs','rire','porte','lampe','nom','faux','telephone','interphone','berceuse'];
 if(!type||!l.includes(type)) type=l[Math.floor(Math.random()*l.length)]; const m=V.moi;
 if(type==='sang'||type==='ecriture'){ const w=murDevant(); if(!w){ hallucination('chuchote'); return; } const d={id:'hal'+Math.random(),x:w.x,y:1.3+Math.random()*.4,z:w.z,face:w.f,w:type==='sang'?1.3:2.2,h:type==='sang'?1.3:.7,tex:type==='sang'?['sang','main','griffes'][Math.floor(Math.random()*3)]:null,texte:type==='ecriture'?HAL_TEXTES[Math.floor(Math.random()*HAL_TEXTES.length)]:null,coul:'#6a0505',rot:0};
  const me=meshDecal(T,d); me.material.opacity=0; R.scene.add(me); R.hal.push({m:me,t0:performance.now(),dur:6000}); SON.joue('chuchote',null,null,.4); }
 else if(type==='ombre'){ const M=carte(V.cle), fx=-Math.sin(m.a), fz=-Math.cos(m.a); for(let d=13;d>5;d-=1){ const x=m.x+fx*d, z=m.z+fz*d; if(libre(M,V.st,x,z,.3)&&vue(M,V.st,m.x,m.z,x,z)){ R.ombre.position.set(x,0,z); R.ombre.rotation.y=m.a+PI; R.ombre.visible=true; R.ombreT=performance.now()+2600; break; } } }
 else if(type==='chuchote') { sousTitre(CHUCHOTEMENTS[Math.floor(Math.random()*CHUCHOTEMENTS.length)],'???',3.5); SON.joue('chuchote'); }
 else if(type==='pas') SON.joue('pasDerriere');
 else if(type==='visage'){ V.js={type:'fige',t0:performance.now()-650}; SON.joue('souffleCourt'); }
 else if(type==='murs'){ V.onde=performance.now()+6000; SON.joue('grondement',null,null,.4); }
 else if(type==='rire') SON.joue('rire');
 else if(type==='porte') SON.joue('claque',m.x+Math.sin(m.a)*6,m.z+Math.cos(m.a)*6,1);
 else if(type==='lampe'){ V.lampeHS=performance.now()+1400+Math.random()*1200; SON.joue('souffleCourt',null,null,.5); setTimeout(()=>{ if(V&&Math.random()<.5) SON.joue('pasDerriere'); },900); }
 else if(type==='telephone'||type==='interphone'||type==='berceuse') hal2(type,m);
 else if(type==='nom'){ const n=(S.e?.noms?.[moi]||'').split(' ')[0]; if(!n){ hallucination('chuchote'); return; } sousTitre(['… '+n+'… '+n+'…','… on te voit, '+n+'…','… '+n+', retourne-toi…','… reste avec nous, '+n+'…'][Math.floor(Math.random()*4)],'???',3.5); SON.joue('chuchote'); }
 else if(type==='faux'){ const a=(S.e?.ids||[]).filter(i=>i!==moi&&S.e.noms?.[i]); if(!a.length){ hallucination('rire'); return; } const n=S.e.noms[a[Math.floor(Math.random()*a.length)]]; sousTitre(['Viens vite ! Par ici, j’ai trouvé la sortie !','Attends-moi… je suis juste derrière toi.','Ouvre ! C’est moi !','Pourquoi tu me laisses seul ?'][Math.floor(Math.random()*4)],n,3.5); setTimeout(()=>{ if(V) sousTitre('… ce n’était pas sa voix.','',2.5); },3600); } }

function hal2(type,m){ const rd=a=>a[Math.floor(Math.random()*a.length)], fx=-Math.sin(m.a), fz=-Math.cos(m.a);
 if(type==='telephone'){ const sx=m.x-fx*5+fz*3, sz=m.z-fz*5-fx*3; SON.joue('telephone',sx,sz,1); setTimeout(()=>{ if(!V) return; SON.joue('radio',sx,sz,.5); sousTitre(rd(['Allô ? Ta chambre est prête. Le treize t’attend.','Allô… Je te vois. Tu portes encore ta lampe ?','… tu as raté ton rendez-vous. Ne raccroche pas.','Ici l’accueil. Votre famille ne viendra pas.']),'Téléphone',4.2); },4300); }
 else if(type==='interphone'){ SON.joue('gong',null,null,.5); setTimeout(()=>{ if(!V) return; SON.joue('radio',null,null,.6); sousTitre(rd(['Patient numéro 13, présentez-vous au bloc opératoire.','Le docteur Vasseur est attendu… auprès de vous.','Rappel : les visites sont terminées. Pour toujours.','Code rouge, aile B. Ne cherchez pas la sortie.']),'Interphone',4.5); },1300); }
 else if(type==='berceuse'){ const sx=m.x-fx*7, sz=m.z-fz*7; SON.joue('boite_musique',sx,sz,.8); SON.joue('balancoire',sx+1,sz,.6); setTimeout(()=>{ if(!V) return; SON.joue('rire',sx,sz,.7); sousTitre(rd(['On joue à cache-cache ? Tu es le chat.','Pourquoi tu ne viens jamais jouer avec moi ?','Chut… si tu chantes, il vient.','Un, deux, trois… le docteur est là.']),'Petite voix',3.6); },2600); } }
/* ---------- Une image ---------- */
function niveauLum(l,t,so,panne){ let v=1; const s=Math.floor(t*14), n=hash2(s,l.i*13.1);
 if(l.clig>0){ if(n<l.clig*.42) v=.06; if(l.clig>.5&&Math.sin(t*.6+l.i*1.7)<-.85) v*=.15; } v*=.95+.05*Math.sin(t*95+l.i);
 if(so.et===1){ const k=1-so.reste/5; if(hash2(s*3+1,l.i)<.3+k*.55) v*=.04; } else if(so.et===2) v=0;
 if(panne&&hash2(s,l.i*.7)<.7) v*=.03; return v; }
/* ---------- Plan griffonné : ce qu'on a déjà exploré ---------- */
function explorer(M,m){ const G=M.G; if(!G) return; if(!V.vu||V.vu.length!==G.c.length||V.vuCle!==V.cle){ V.vu=new Uint8Array(G.c.length); V.vuCle=V.cle; V.vuO=-1; }
 const i=Math.floor((m.x-G.x0)/NC), k=Math.floor((m.z-G.z0)/NC), o=k*G.w+i; if(o===V.vuO) return; V.vuO=o; const r=7;
 for(let dk=-r;dk<=r;dk++) for(let di=-r;di<=r;di++){ if(di*di+dk*dk>r*r) continue; const ii=i+di, kk=k+dk; if(ii>=0&&kk>=0&&ii<G.w&&kk<G.h) V.vu[kk*G.w+ii]=1; } }
function dessinerPlan(M){ const c=$('pv-plan'), G=M.G; if(!c||!G||!V.vu) return; const vu=V.vu; let i0=1e9,k0=1e9,i1=-1,k1=-1;
 for(let k=0;k<G.h;k++) for(let i=0;i<G.w;i++) if(vu[k*G.w+i]){ if(i<i0) i0=i; if(i>i1) i1=i; if(k<k0) k0=k; if(k>k1) k1=k; }
 if(i1<0) return; i0=Math.max(0,i0-3); k0=Math.max(0,k0-3); i1=Math.min(G.w-1,i1+3); k1=Math.min(G.h-1,k1+3); const W0=i1-i0+1, H0=k1-k0+1;
 const im=new ImageData(W0,H0), D=im.data; for(let k=k0;k<=k1;k++) for(let i=i0;i<=i1;i++){ const o=k*G.w+i, p=((k-k0)*W0+(i-i0))*4; let col=[233,225,204,0];
  if(vu[o]){ if(G.P[o]) col=[150,70,40,255]; else if(G.c[o]&1) col=[48,40,32,255]; else if(G.sol[o]) col=[205,192,160,255]; }
  D[p]=col[0]; D[p+1]=col[1]; D[p+2]=col[2]; D[p+3]=col[3]; }
 const tmp=document.createElement('canvas'); tmp.width=W0; tmp.height=H0; tmp.getContext('2d').putImageData(im,0,0);
 const maxW=Math.min(560,innerWidth*.86), maxH=Math.min(400,innerHeight*.58), sc=Math.min(maxW/W0,maxH/H0), dpr=Math.min(2,devicePixelRatio||1);
 c.style.width=Math.round(W0*sc)+'px'; c.style.height=Math.round(H0*sc)+'px'; c.width=Math.round(W0*sc*dpr); c.height=Math.round(H0*sc*dpr);
 const x=c.getContext('2d'); x.scale(dpr,dpr); x.fillStyle='#e9e1cc'; x.fillRect(0,0,W0*sc,H0*sc); x.imageSmoothingEnabled=false; x.drawImage(tmp,0,0,W0*sc,H0*sc);
 const P=(wx,wz)=>[((wx-G.x0)/NC-i0)*sc,((wz-G.z0)/NC-k0)*sc], vuA=(wx,wz)=>{ const i=Math.floor((wx-G.x0)/NC), k=Math.floor((wz-G.z0)/NC); return i>=0&&k>=0&&i<G.w&&k<G.h&&vu[k*G.w+i]; };
 x.textAlign='center'; x.textBaseline='middle'; x.font='italic 700 13px Georgia,serif'; x.fillStyle='#5a4630';
 for(const z of M.zones){ const cx=(z.x0+z.x1)/2, cz=(z.z0+z.z1)/2; if(vuA(cx,cz)||[[z.x0+2,z.z0+2],[z.x1-2,z.z1-2]].some(([a,b])=>vuA(a,b))){ const [px,pz]=P(cx,cz); x.fillText(z.nom,px,pz); } }
 const d=V.d, k=monIndex(); (d?.j||[]).forEach((j,n)=>{ if(n===k||j.x==null||j.et===2) return; const [px,pz]=P(j.x,j.z); x.fillStyle='#2f6fd6'; x.beginPath(); x.arc(px,pz,5,0,7); x.fill(); x.font='700 11px system-ui'; x.fillStyle='#1d3d7a'; x.fillText(nomK(n),px,pz-11); });
 for(const pg of R?.pings||[]){ const [px,pz]=P(pg.x,pg.z); x.font='16px system-ui'; x.fillText('📍',px,pz-6); }
 const m=V.moi; if(m){ const [px,pz]=P(m.x,m.z); x.fillStyle='#d62828'; x.strokeStyle='#fff'; x.lineWidth=2; x.beginPath(); x.arc(px,pz,6,0,7); x.fill(); x.stroke(); }
 x.strokeStyle='#8a7350'; x.lineWidth=2; x.strokeRect(1,1,W0*sc-2,H0*sc-2); }
/* ---------- Pings : montrer un endroit à l'équipe ---------- */
function pinger(){ const M=carte(V.cle), m=V.moi, q=monJ(), G=M.G; if(!m||!q||q.et===2||V.ui||!G) return;
 const cp=Math.cos(m.p), fx=-Math.sin(m.a)*cp, fy=Math.sin(m.p), fz=-Math.cos(m.a)*cp; let x=m.x, y=m.h, z=m.z;
 for(let s=0;s<48;s++){ const nx=x+fx*.25, ny=y+fy*.25, nz=z+fz*.25, i=Math.floor((nx-G.x0)/NC), k=Math.floor((nz-G.z0)/NC); if(ny<=0||ny>=2.9||i<0||k<0||i>=G.w||k>=G.h||(G.c[k*G.w+i]&2)) break; x=nx; y=ny; z=nz; }
 const c=V.cible, g=c?.k==='i'?1:c?.k==='po'?2:c?.k==='s'?3:0; action({k2:'ping',x,z,y:Math.max(0,y),g}); }
const PINGS=['📍 Ici !','🔎 Regardez ça !','🚪 Cette porte !','🎒 Un objet !'];
function ajouterPing(x,y,z,g,k){ if(!R?.pret) return; const T=THREE; R.pings??=[]; const col=k===monIndex()?0xffd34a:[0x4fa3ff,0x7dffb0,0xff7de0,0xffa64f][k%4];
 const grp=new T.Group(), mat=new T.MeshBasicMaterial({color:col,transparent:true,opacity:.55,depthTest:false,depthWrite:false});
 const rayon=new T.Mesh(new T.CylinderGeometry(.035,.035,3,6,1,true),mat); rayon.position.y=1.5; grp.add(rayon);
 const anneau=new T.Mesh(new T.RingGeometry(.22,.32,24),mat.clone()); anneau.rotation.x=-Math.PI/2; anneau.position.y=.03; grp.add(anneau);
 const boule=new T.Mesh(new T.SphereGeometry(.09,10,8),mat.clone()); boule.position.y=Math.max(.15,y); grp.add(boule);
 grp.position.set(x,0,z); grp.renderOrder=999; grp.traverse(o=>o.renderOrder=999); R.scene.add(grp); R.pings.push({grp,t0:performance.now(),x,z,k});
 while(R.pings.length>8){ const o=R.pings.shift(); R.scene.remove(o.grp); o.grp.traverse(m=>{ m.geometry?.dispose(); m.material?.dispose(); }); } }
function majPings(t){ if(!R?.pings) return; for(let i=R.pings.length-1;i>=0;i--){ const p=R.pings[i], a=(t-p.t0)/1000; if(a>8){ R.scene.remove(p.grp); p.grp.traverse(m=>{ m.geometry?.dispose(); m.material?.dispose(); }); R.pings.splice(i,1); continue; }
  const f=a<7?1:8-a, s=1+.35*Math.sin(a*6); p.grp.children[1].scale.set(s,s,s); p.grp.children.forEach((o,n)=>o.material.opacity=(n===0?.45:.8)*f); } }
function frame(t,dt){ const T=THREE, M=carte(V.cle), d=V.d, st=V.st||{}, q=monJ(), m=V.moi; if(!d||!m) return; explorer(M,m); majPings(t);
 /* taille */
 const el=R.ren.domElement, w=el.clientWidth||800, h=el.clientHeight||450, Q=QUAL[R.qual];
 if(w!==R.w||h!==R.h){ R.w=w; R.h=h; R.ren.setSize(w,h,false); R.rt.setSize(Math.max(2,Math.round(w*Q.pr*Math.min(2,devicePixelRatio||1))),Math.max(2,Math.round(h*Q.pr*Math.min(2,devicePixelRatio||1)))); R.cam.aspect=w/h; R.cam.updateProjectionMatrix(); R.pm.uniforms.uRes.value.set(R.rt.width,R.rt.height); }
 /* qualité automatique */
 R.fps=R.fps*.95+(1/Math.max(dt,.001))*.05; R.tq+=dt; if(R.auto&&R.tq>3.5){ R.tq=0; if(R.fps<34&&R.qual>0){ regler(R.qual-1); R.bloqueHaut=true; } else if(R.fps>58&&R.qual<2&&!R.bloqueHaut&&R.qual<1){ regler(R.qual+1); } }
 /* caméra : moi, ou le joueur que je regarde si je suis mort */
 let cx=m.x, cz=m.z, ch=m.h, ca=m.a, cp=m.p, roll=0; const moiK=monIndex();
 if(!q||q.et===2){ const l=d.j.filter(j=>j.et<2&&j.k!==moiK); if(l.length){ const s=l[((V.spec%l.length)+l.length)%l.length]; V.specK=s.k; const o=V.autres[s.k]||s; cx=o.x; cz=o.z; ch=s.ca>=0?1.4:s.et===1?.4:OEIL; ca=o.a??s.a; cp=s.p; } }
 if(q?.et===1){ roll=.35+Math.sin(t/900)*.05; }
 const bob=H(m.vx,m.vz)>.3&&q?.et===0?Math.sin(m.bob)*.035:0, bobx=H(m.vx,m.vz)>.3?Math.cos(m.bob*.5)*.025:0;
 V.sec=Math.max(0,V.sec-dt*1.6); const sk=V.sec*V.sec*.06;
 R.cam.position.set(cx+Math.cos(ca)*bobx+(Math.random()-.5)*sk,ch+bob+(Math.random()-.5)*sk,cz-Math.sin(ca)*bobx); R.cam.rotation.set(cp+(Math.random()-.5)*sk*.5,ca,roll);
 /* lampe : suit le regard avec un petit retard */
 R.la+=angle(ca-R.la)*Math.min(1,dt*13); R.lp+=(cp-R.lp)*Math.min(1,dt*13); const dy=angle(R.la-ca), dp=R.lp-cp;
 const tgt=[-Math.sin(dy)+bobx*.6,Math.sin(dp)-.04+bob*.5,-Math.cos(dy)]; R.torche.target.position.set(...tgt); R.uvl.target.position.set(...tgt); R.main.rotation.set(dp*.8,dy*.8,0); R.main.position.set(.26+bobx*.4,-.29+bob*.6,-.46);
 const vivant=q&&q.et<2, piles=q?q.piles:100, allume=vivant&&V.lampe&&!V.uv&&piles>0&&q.ca<0&&!(V.lampeHS>performance.now()), faible=piles<15?(hash2(Math.floor(t/60),1)<.35?.25:1):1;
 if(!(t-(V.tMur||0)<120)){ V.tMur=t; const mw=V.moi&&V.ui==null?murDevant():null; V.dMur=mw?mw.d:9; } const proche=borne(((V.dMur??9)/3.4)**1.9,.11,1);
 R.torche.intensity=allume?30*faible*proche*(q.et===1?.6:1):0; { const dr=Math.min(V.dMur??9,6); R.rebond.position.set(0,-.05,-Math.max(.4,dr*.55)); R.rebond.intensity=allume?(.3+dr*.2)*faible:(V.uv&&vivant?.08:0); R.rebond.color.setHex(V.uv?0x6a40ff:0xffe2c4); } R.uvl.intensity=vivant&&V.uv&&q.ca<0?9:0; R.main.visible=vivant&&q.ca<0&&q.et===0; if(R.mainL){ const uvm=!!(V.uv&&R.mainU); R.mainL.visible=!uvm; if(R.mainU) R.mainU.visible=uvm; for(const [mm,cl] of R.emits) mm.emissiveIntensity=cl==='mainU'?(V.uv&&vivant?2:0):(allume?3:0); R.lent.visible=!uvm||!!V.uv; } R.lent.material.color.setScalar(allume?1:V.uv&&vivant?.3:.05); if(V.uv) R.lent.material.color.setRGB(.5,.25,1);
 /* ambiance de la zone */
 const z=zoneDe(M,cx,cz), A=z?.amb||{brouillard:.075,coul:'#07080c',lum:.05}, lumU=+lsG('pv-lum','1'), so=d.so;
 const fogD=A.brouillard*(so.et?1.35:1)*(V.hallu?1.2:1); R.scene.fog.density+=(fogD-R.scene.fog.density)*Math.min(1,dt*2); const fc=new T.Color(A.coul); R.scene.fog.color.lerp(fc,Math.min(1,dt*2)); R.scene.background.copy(R.scene.fog.color).multiplyScalar(.4);
 R.hemi.intensity+=((A.lum??.05)*1.1*lumU-R.hemi.intensity)*Math.min(1,dt*2);
 /* luminaires et lot de lampes */
 const panne=V.panne&&t<V.panne;
 for(const f of R.fix){ const on=lumAllumee(M,st,f.l), lv=on?niveauLum(f.l,t/1000,so,panne):0; f.lv=lv; if(f.mm) f.mm.color.copy(f.c).multiplyScalar(.03+lv*1.8); }
 if(R.fr++%3===0){ R.cand=R.fix.filter(f=>f.lv>.04&&Math.abs(f.l.x-cx)<30&&Math.abs(f.l.z-cz)<30).sort((a,b)=>H(a.l.x-cx,a.l.z-cz)-H(b.l.x-cx,b.l.z-cz)).slice(0,R.pool.length); }
 R.pool.forEach((pl,i)=>{ const f=R.cand?.[i]; if(!f){ pl.intensity=0; return; } pl.position.set(f.l.x,f.l.y-.25,f.l.z); pl.color.set(f.l.coul); pl.distance=f.l.portee*1.4; pl.intensity=f.l.int*f.lv*2.6*lumU; });
 /* portes */
 for(const pr of R.portes){ if(!pr) continue; const o=porteOuverte(st,M,pr.p.i)?1:0; pr.ang+=(o-pr.ang)*Math.min(1,dt*(pr.p.type==='grille'?1.2:5));
  if(pr.p.type==='grille') pr.piv.position.y=pr.ang*(pr.p.h-.15); else pr.piv.rotation.y=-pr.ang*1.55*(pr.p.sens||1);
  if(pr.g.userData.sceaux) for(const [f,s1,s2] of pr.g.userData.sceaux){ const br=!!st.f?.[f]; for(const s of [s1,s2]){ const sm=s.userData.sceau||s.children[0]; if(sm&&sm.material){ if(!sm.userData.m0){ sm.material=sm.material.clone(); sm.userData.m0=1; } sm.material.emissive.setRGB(br?0:.25+Math.sin(t/300)*.08,0,0); sm.material.color.set(br?'#1a1212':'#8a0c0c'); sm.scale.setScalar(br?.85:1); } } } }
 /* décor lointain caché (le brouillard l'avale de toute façon) : moins d'appels de dessin */
 if(performance.now()-(R.lumT||0)>1000){ R.lumT=performance.now(); lumTel(); } if(R.fr%9===0&&R.cull){ const dmax=[24,30,34][R.qual]; for(const g of R.cull){ const loin=H(g.position.x-cx,g.position.z-cz)>dmax; const u=g.userData; if(loin){ if(!u.loin){ u.loin=1; u.visAv=g.visible; } else if(g.visible) u.visAv=true; g.visible=false; } else if(u.loin){ u.loin=0; g.visible=u.visAv!==false; } } }
 /* objets cachés / montrés */
 for(const it of M.inter){ const g=R.obj[it.id]; if(g) g.visible=st.ob?.[it.i]!==0; }
 /* objets posés par terre */
 const vus=new Set(); for(const s of st.sol||[]){ vus.add(s[0]); if(!R.sol.has(s[0])){ const g=modele(modeleObjet(s[1]),{}); g.position.set(s[2],0,s[3]); g.rotation.y=hash2(s[0],2)*TAU; R.scene.add(g); R.sol.set(s[0],g); } } for(const [n,g] of R.sol) if(!vus.has(n)){ R.scene.remove(g); R.sol.delete(n); }
 /* les autres joueurs */
 const autresTorches=[];
 for(const j of d.j){ const o=V.autres[j.k]||(V.autres[j.k]={x:j.x,z:j.z,a:j.a}); o.x+=(j.x-o.x)*Math.min(1,dt*10); o.z+=(j.z-o.z)*Math.min(1,dt*10); o.a+=angle(j.a-o.a)*Math.min(1,dt*10); if(H(j.x-o.x,j.z-o.z)>4){ o.x=j.x; o.z=j.z; }
  if(j.k===moiK) continue; let g=R.av[j.k]; if(!g){ g=R.av[j.k]=modeleJoueur(T,j.k,S.e.noms?.[j.id]||'?',j.bot); R.scene.add(g); }
  const vis=j.et<2&&j.ca<0&&!(q?.et===2&&V.specK===j.k)&&H(o.x-cx,o.z-cz)>.55; g.visible=vis; if(!vis) continue; g.position.set(o.x,j.et===1?.25:0,o.z); g.rotation.set(j.et===1?-PI/2:0,o.a,0); g.userData.lampe.rotation.x=j.p*.9; g.userData.cone.visible=!!j.lampe&&j.et===0&&H(o.x-cx,o.z-cz)>2.2; if(j.lampe&&j.et===0) autresTorches.push([j,o]);
  if(g.userData.av){ const u=g.userData; g.position.y=0; g.rotation.set(0,o.a,0); const sp=H(o.x-u.px,o.z-u.pz)/Math.max(dt,.001); u.px=o.x; u.pz=o.z; u.vit+=(Math.min(sp,8)-u.vit)*Math.min(1,dt*6);
   const an=j.et===1?'a_terre':j.acc?(u.vit>.3?'accroupi_marche':'accroupi'):u.vit>3.3?'course':u.vit>.35?'marche':'repos'; jouerAnim(g,an,{vit:an==='marche'?borne(u.vit/1.5,.6,1.7):1}); u.mixer.update(dt); u.lampe.position.y=j.acc?.85:1.2; }
  g.userData.corps.position.y=.72+(j.acc?-.25:0); g.userData.etiq.visible=H(o.x-cx,o.z-cz)<14; }
 autresTorches.sort((a,b)=>H(a[1].x-cx,a[1].z-cz)-H(b[1].x-cx,b[1].z-cz)); R.poolS.forEach((l,i)=>{ const a=autresTorches[i]; if(!a){ l.intensity=0; return; } const [j,o]=a; l.position.set(o.x+Math.cos(o.a)*.22,1.2,o.z-Math.sin(o.a)*.22); const cp2=Math.cos(j.p); l.target.position.set(o.x-Math.sin(o.a)*cp2*4,1.2+Math.sin(j.p)*4,o.z-Math.cos(o.a)*cp2*4); l.intensity=16; });
 /* le Docteur */
 const dd=d.d, doc=R.doc; doc.visible=dd.et!=='off';
 if(doc.visible&&vivant&&(dd.et==='poursuite'||dd.et==='recherche'||dd.et==='fouille')){ const dist=H(dd.x-cx,dd.z-cz); V.docVoixT=(V.docVoixT??4)-dt; if(dist<13&&V.docVoixT<=0){ V.docVoixT=alea(9,17); const L=VOIX_DOC[dd.et]; let n=Math.floor(Math.random()*L.length); if(n===V.docVoixN) n=(n+1)%L.length; V.docVoixN=n; sousTitre(L[n],'Dr Vasseur',3.2); SON.joue(dd.et==='poursuite'?'rire':'chuchote',dd.x,dd.z,.8); } } if(doc.visible){ const u=doc.userData; if(!R.dp||H(dd.x-R.dp.x,dd.z-R.dp.z)>5) R.dp={x:dd.x,z:dd.z,a:dd.a,ph:0}; const p=R.dp; p.x+=(dd.x-p.x)*Math.min(1,dt*8); p.z+=(dd.z-p.z)*Math.min(1,dt*8); p.a+=angle(dd.a-p.a)*Math.min(1,dt*7);
  doc.position.set(p.x,0,p.z); doc.rotation.y=p.a; { const fp=R.fp||(R.fp={l:[],x:p.x,z:p.z,c:0,geo:new T.PlaneGeometry(.13,.3)}); if(H(p.x-fp.x,p.z-fp.z)>.75){ fp.x=p.x; fp.z=p.z; fp.c^=1; let o=fp.l.length<36?null:fp.l.shift(); if(!o){ o=new T.Mesh(fp.geo,new T.MeshStandardMaterial({color:0x3a0204,roughness:.3,transparent:true,depthWrite:false})); o.rotation.x=-PI/2; o.renderOrder=1; R.scene.add(o); } const sd=fp.c?1:-1; o.position.set(p.x+Math.cos(p.a)*.12*sd,.012,p.z-Math.sin(p.a)*.12*sd); o.rotation.z=p.a; o.userData.t0=t; fp.l.push(o); } for(const o of fp.l) o.material.opacity=Math.max(0,.85*(1-(t-o.userData.t0)/30000)); } const v=dd.v; p.ph+=dt*v*2.6; const sw=Math.sin(p.ph)*Math.min(1,v/1.5)*.55, chasse=dd.et==='poursuite';
  if(u.mixer){ const att=R.docAtt&&performance.now()-R.docAtt<1250, an=att?'attaque':dd.et==='fouille'?'arracher_casier':chasse?'course':v>.3?'marche_lente':dd.et==='recherche'||dd.et==='enquete'?'recherche':'repos';
   jouerAnim(doc,an,{vit:an==='course'?borne(v/3.4,.7,1.4):an==='marche_lente'?borne(v/1.25,.6,1.8):1,boucle:an!=='attaque',fondu:an==='attaque'?.08:.3}); u.mixer.update(dt); }
  else { u.hl.rotation.x=sw; u.hr.rotation.x=-sw; u.bl.rotation.x=chasse?-1.25+sw*.2:-sw*.6; u.br.rotation.x=chasse?-1.1-sw*.2:sw*.6; u.bl.userData.coude.rotation.x=chasse?-.3:-.15; u.br.userData.coude.rotation.x=chasse?-.5:-.2;
  u.tete.rotation.z=Math.sin(t/700)*.08+(hash2(Math.floor(t/400),5)>.9?.35:0); u.tete.rotation.x=chasse?.15:.3; doc.position.y=Math.abs(Math.sin(p.ph))*.03; }
  const dist=H(p.x-cx,p.z-cz); if(v>.3&&Math.floor(p.ph/PI)!==Math.floor((p.ph-dt*v*2.6)/PI)) SON.joue('pasDoc',p.x,p.z,1); V.docD=dist; } else V.docD=99;
 /* patients figés */
 d.g.forEach((g,i)=>{ const o=R.fg[i]; if(!o) return; const avant=o.position.x+o.position.z; o.position.set(g.x,0,g.z); o.rotation.y=g.a; if(o.userData.mixer&&o.userData.pose!==g.pose){ o.userData.pose=g.pose; jouerAnim(o,g.pose%7===6?'bras_tendus':'pose_'+(1+g.pose%6),{boucle:false,fondu:0}); o.userData.mixer.update(.05); } o.userData.tete.rotation.set(.25+(g.pose%3)*.12,0,(g.pose%2?-.35:.3)); if(Math.abs(avant-(g.x+g.z))>.3&&H(g.x-cx,g.z-cz)<12&&Math.random()<.3) SON.joue('fige_bouge',g.x,g.z,.5); });
 if(R.souf){ const S2=R.souf, u=S2.userData; if(so.et===2&&!u.on&&q?.ca<0){ u.on=1; u.t0=t; S2.position.set(cx-Math.sin(ca)*SOUF_D,0,cz-Math.cos(ca)*SOUF_D); S2.rotation.y=ca+SOUF_R; S2.visible=true; jouerAnim(S2,'passage',{boucle:false,force:true}); }
  if(u.on){ const k=(t-u.t0)/1000, op=k<.5?k/.5:k>2.3?Math.max(0,(3-k)/.7):1; for(const mm of u.mats) mm.opacity=op*.62; u.mixer.update(dt); if(k>3.05){ u.on=0; S2.visible=false; } } }
 /* les rats : de temps en temps, un rat file au ras du sol près du joueur (purement décoratif, chez chaque client) */
 if(q&&q.et===0){ if(!R.rat&&R.fr%30===0){ R.rat=creature('rat'); if(R.rat){ R.rat.visible=false; R.rat.scale.setScalar(1.3); R.scene.add(R.rat); R.ratT=t+alea(15,35)*1000; } }
  const rt=R.rat; if(rt){ const u=rt.userData; if(!u.on&&t>R.ratT){ R.ratT=t+alea(25,70)*1000; const a0=ca+alea(-.45,.45), d0=alea(2.8,5), x1=cx-Math.sin(a0)*d0, z1=cz-Math.cos(a0)*d0, dir=ca+PI/2*(Math.random()<.5?1:-1), x2=x1-Math.sin(dir)*3.5, z2=z1-Math.cos(dir)*3.5;
    if(vue(M,V.st,cx,cz,x1,z1)&&vue(M,V.st,x1,z1,x2,z2)){ u.on=1; u.t0=t; u.a=[x1,z1,x2,z2]; rt.rotation.y=dir; rt.visible=true; jouerAnim(rt,'course'); SON.joue('craque',x1,z1,.35); } else R.ratT=t+2500; }
   if(u.on){ const k=(t-u.t0)/1600; if(k>=1){ u.on=0; rt.visible=false; } else { rt.position.set(u.a[0]+(u.a[2]-u.a[0])*k,0,u.a[1]+(u.a[3]-u.a[1])*k); u.mixer.update(dt); } } } }
 /* écritures à la lampe UV */
 const fx=-Math.sin(ca)*Math.cos(cp), fy=Math.sin(cp), fz=-Math.cos(ca)*Math.cos(cp);
 for(const me of R.decals){ const dc=me.userData.d; if(dc.flag) me.visible=!!st.f?.[dc.flag]; if(!dc.uv) continue; let k=0; if(V.uv&&vivant&&q.ca<0){ const vx=dc.x-cx, vy=dc.y-ch, vz=dc.z-cz, dist=H(vx,vy,vz); if(dist<7.5){ const dot=(vx*fx+vy*fy+vz*fz)/dist; k=borne((dot-.86)/.1,0,1)*borne((7.5-dist)/2,0,1); } } me.material.opacity+=(k-me.material.opacity)*Math.min(1,dt*8); me.material.emissiveIntensity=me.material.opacity*1.6; me.visible=me.material.opacity>.01; }
 /* hallucinations */
 for(let i=R.hal.length-1;i>=0;i--){ const h2=R.hal[i], k=(t-h2.t0)/h2.dur; h2.m.material.opacity=k<.15?k/.15:k>.75?Math.max(0,(1-k)/.25):1; if(k>=1){ R.scene.remove(h2.m); R.hal.splice(i,1); } }
 if(R.ombre.visible&&(t>R.ombreT||H(R.ombre.position.x-cx,R.ombre.position.z-cz)<5)){ R.ombre.visible=false; SON.joue('souffleCourt'); }
 if(q&&q.et===0&&q.sm<55){ V.halT-=dt*(1+(55-q.sm)/18); if(V.halT<=0){ V.halT=alea(14,34)*(q.sm<25?.6:1); hallucination(); } }
 /* zones et énigmes : leurs propres animations */
 for(const id of M.liste){ const en=M.enigmes[id]; if(en.rendu) try{ en.rendu(st.e?.[id]||{},R.ctx,dt); }catch(err){ if(!en._err){ en._err=1; erreur('rendu '+id,err); } } }
 for(const zz of M.zones) if(zz.def.rendu) try{ zz.def.rendu(R.ctx,dt); }catch(err){ if(!zz._err){ zz._err=1; erreur('rendu zone '+zz.id,err); } }
 for(const s of M.scripts||[]) if(s.rendu) try{ s.rendu(R.ctx,dt); }catch(err){}
 /* sons d'ambiance, cœur, poursuite */
 SON.ambiance(A.son,so.et,q?.sm??100); pontSon(M,z,so,q,dd,cx,ch,cz,ca,cp,dt); const chasse=dd.et==='poursuite'&&(dd.cible===moiK||V.docD<14); SON.coeur(V.docD<16&&q?.et!==2?1-V.docD/16:0,chasse,dt);
 /* post-traitement */
 const sm=q?q.sm:100, U=R.pm.uniforms; V.rouge=Math.max(0,V.rouge-dt*.7); V.fondu=Math.max(0,V.fondu-dt*.8); V.flash=Math.max(0,(V.flash||0)-dt*2); V.peur=Math.max(0,V.peur-dt*.4);
 U.uT.value=t/1000%1000; U.uGrain.value=.045+(100-sm)/100*.07+V.peur*.03; U.uVig.value=1.05+(100-sm)/100*.45+(q?.ca>=0?.5:0)+(q?.et===1?.4:0); U.uAb.value=.0016+(100-sm)/100*.006+V.rouge*.01+V.peur*.003;
 U.uRouge.value=V.rouge*.9+(q?.et===1?.35+Math.sin(t/300)*.1:0)+(q&&q.pv<30&&q.et===0?(30-q.pv)/30*.25:0); U.uDesat.value=(100-sm)/100*.55+(q?.et===1?.6:0)+(!q||q.et===2?.85:0); U.uOnde.value=(sm<35?(35-sm)/35*.8:0)+(V.onde&&t<V.onde?1:0); U.uExpo.value=1.0*lumU; U.uNoir.value=Math.min(1,V.fondu); U.uFlash.value=V.flash||0;
 majJS3(t,dt); R.ren.setRenderTarget(R.rt); R.ren.render(R.scene,R.cam); R.ren.setRenderTarget(null); R.ren.render(R.ps,R.pc);
 dessinerJS(t); if(t-V.hudT>100){ V.hudT=t; hud(t); } }

/* ---------- La boucle ---------- */
let enCours=false, derT=0;
function boucle(){ if(S?.jeu!==K||!['pret','course'].includes(S.p)||robot){ enCours=false; quitter(); return; } requestAnimationFrame(boucle); const t=performance.now(), dt=Math.min(.1,(t-derT)/1000); derT=t; try{ pas(t,dt); }catch(err){ if(!V?.errB){ if(V) V.errB=1; erreur('boucle',err); } } }
function pas(t,dt){ const e=S.e; if(!e.seed) return; preparerV(e);
 if(S.p==='course'){
  if(estHote()){ if(!W||W.cle!==e.seed){ if(V.h&&V.h.t>0) reprendre(e,V.h,V.st); else creerMonde(e); }
   const j=W.j[moi]; if(j&&V.moi){ if(j.et<=1&&j.ca<0&&V.tp===j.tp){ j.x=V.moi.x; j.z=V.moi.z; } j.a=V.moi.a; j.p=V.moi.p; const f=flagsMoi(); j.lampe=(f&1)&&j.piles>0?1:0; j.uv=(f>>1)&1&&W.st.inv[moi]?.includes('uv')?1:0; j.court=(f>>2)&1; j.acc=(f>>3)&1; j.tient=V.tient; j.rel=V.rel; }
   for(let r=dt;r>1e-4;r-=.05) avancer(Math.min(.05,r)); appliquer(paquet(),W.st);
   if(W.fini&&S.p==='course'){ finir(); return; } }
  else if(W) W=null;
  if(V.d){ viser(); majTenir(); bougerMoi(dt); envoiPos(t); } }
 if(!robot) dessiner(t,dt); }
setInterval(()=>{ if(S?.jeu===K&&S.p==='course'&&estHote()&&performance.now()-derT>400){ const t=performance.now(); try{ pas(t,Math.min(1,(t-derT)/1000)); }catch(err){} derT=t; } },250);
function assetsPrets(intro){ if(!V.cle) return false; if(!R.pre) R.pre=prechargerAssets(carte(V.cle)); if(R.pre.pret()) return true; const pc=Math.round(R.pre.prog()*100);
 voile(intro?INTRO:'Chargement de l’hôpital…','Chargement des modèles 3D… '+pc+' %<span style="display:block;width:220px;max-width:70vw;height:6px;margin:8px auto 0;background:#2a1414;border-radius:3px;overflow:hidden"><i style="display:block;height:100%;width:'+pc+'%;background:#b02a20"></i></span>'); return false; }
function dessiner(t,dt){ const host=$('pv-hote'); if(!host) return; if(!PV.el) PV.el=construireEcran(); if(PV.el.parentNode!==host) host.append(PV.el);
 const intro=S.p==='pret';
 if(!THREE){ charger3D(); voile(intro?INTRO:'Chargement de l’hôpital…'); return; }
 if(R&&R.cle&&V.cle&&R.cle!==V.cle){ try{ R.ren.dispose(); R.ren.domElement.remove(); }catch{} R=null; }
 if(!R){ try{ initR(); }catch(err){ voile('Impossible de lancer la 3D sur cet appareil.',String(err.message||err)); return; } }
 if(intro||!V.d||!V.moi||!V.st){ voile(INTRO,S.p==='pret'?'Les portes se referment derrière vous…':'On attend l’hôte…'); if(!R.pret&&V.cle&&!R.etape){ R.etape=1; return; } if(!R.pret&&R.etape===1&&assetsPrets(true)){ try{ construireScene(carte(V.cle)); }catch(err){ erreur('scene',err); } } return; }
 if(!R.pret||R.cle!==V.cle){ if(!R.etape){ R.etape=1; voile('Les couloirs prennent forme…'); return; } if(!assetsPrets(false)) return; construireScene(carte(V.cle)); return; }
 const v=$('pv-voile'); if(v&&!v.classList.contains('parti')){ v.classList.add('parti'); V.fondu=1; }
 frame(t,dt); }
function quitter(){ if(document.pointerLockElement) document.exitPointerLock?.(); SON.silence(); try{ const r=S?.e?.res, P=PS(); if(P&&r&&r.v&&S.p==='res') P.musique(r.v==='victoire'?'victoire':'defaite'); }catch{} liberer3D(); }
/* on quitte la 3D (écran de fin, retour au salon) : on rend la mémoire de la carte graphique (géométries, matériaux,
   textures, cibles de rendu, contexte WebGL). Les matériaux en cache (MATS) et les GLB chargés restent en mémoire
   et sont simplement renvoyés à la carte graphique à la partie suivante. */
function liberer3D(){ if(!R) return; const r=R; R=null;
 try{ const vus=new Set(), lib=x=>{ if(x&&!vus.has(x)){ vus.add(x); try{ x.dispose(); }catch{} } };
  for(const sc of [r.scene,r.ps]) sc?.traverse(o=>{ lib(o.geometry); for(const m of o.material?(Array.isArray(o.material)?o.material:[o.material]):[]){ for(const k in m){ if(m[k]?.isTexture) lib(m[k]); } lib(m); } if(o.isLight&&o.shadow?.map) lib(o.shadow.map); });
  lib(r.rt); r.ren.renderLists?.dispose?.(); r.ren.dispose(); r.ren.forceContextLoss?.(); r.ren.domElement.remove(); }catch(err){ console.warn('[pavillon] libération 3D',err); }
 if(PV.el){ PV.el.classList.remove('plein'); document.body.classList.remove('pv-plein-body'); } }
const INTRO='<b>Saint-Aubert, 1987.</b> L’hôpital psychiatrique a fermé ses portes après « l’incident du Pavillon 13 ».<br>Cette nuit, vous êtes entrés. Les portes se sont refermées derrière vous.';

/* ================================================================================================
   LE SON : tout est fabriqué sur place (WebAudio). Un fichier pavillon/sons/<nom>.ogg|mp3 déclaré
   dans le manifest remplace le son procédural du même nom.
   ================================================================================================ */
const SONS={}, SONS_Z={};
const PS=()=>{ const P=window.PAVSON; try{ return P&&P.pret()?P:null; }catch{ return null; } };
const SOUF_D=1.4, SOUF_R=0;
const PONT_SONS={porte:'porte_grince',porteF:'porte_ouvre',claque:'porte_claque',verrou:'porte_verrouillee',grille:'porte_metal',casier:'casier_ouvrir',pris:'ramasse',papier:'papier',goutte:'goutte',craque:'craquement',fige_bouge:'patient_fige',
 chuchote:'chuchotements',rire:'rire_enfant',pasDoc:'pas_docteur',jumpscare:'cri',cri:'cri',sceau:'sceau',frappe:'degats',souffle:{n:'souffle',o:{duree:5}},radio:'radio',cassette:'cassette',boite_musique:'boite_musique',
 bon:'digicode_bon',faux:'digicode_faux',clic:'interrupteur',grince:'porte_grince',courant:'generateur',alerte:'grognement',gong:'cloche_lointaine',pose:'plaque',telephone:'telephone',balancoire:'balancoire'};
const AMB_MOTS=[[/archive|dossier|visionnage/,'archives'],[/morgue/,'morgue'],[/bloc|repaire|ster|radio|cabine/,'bloc'],[/chapelle|sacristie/,'chapelle'],[/jeux|musique/,'salle_jeux'],[/dortoir|petits|bains|bureau|couloir$/,null],
 [/chauff|vanne|soute|groupe/,'chaufferie'],[/cuve|cage|paillasse|observation|machine|treuil/,'labo'],[/tunnel|depot/,'tunnel'],[/aube/,'dehors'],[/hall|reception|attente|lustre|galerie|admissions/,'hall']];
const AMB_ZONE={accueil:'hall',aileA:'couloir',aileB:'couloir',aileC:'dortoirs',soussol:'sous_sol'};
function solSous(M,x,z){ if(x==null) return 'lino'; let m=null; for(const b of M.boites) if(b.k==='f'&&x>=b.x0&&x<=b.x1&&z>=b.z0&&z<=b.z1){ m=b.mat; break; }
 return /parquet|bois|moquette|tissu/.test(m||'')?'bois':/carrelage|damier/.test(m||'')?'carrelage':/beton|terre|brique|dur/.test(m||'')?'beton':'lino'; }
function pontSon(M,z,so,q,dd,cx,cy2,cz,ca,cp,dt){ const P=PS(); if(!P) return; try{
 P.ecoute([cx,cy2,cz],[-Math.sin(ca)*Math.cos(cp),Math.sin(cp),-Math.cos(ca)*Math.cos(cp)]);
 V.ambT=(V.ambT||0)-dt; if(V.ambT<=0){ V.ambT=1; let best=null, bd=14; for(const [n,p] of Object.entries(M.reperes)){ const d2=H(p[0]-cx,p[1]-cz); if(d2<bd){ bd=d2; best=n; } }
  let amb=null; if(best) for(const [re,a] of AMB_MOTS) if(re.test(best)){ amb=a; break; } if(V.st?.f?.ss_aube) amb='dehors'; V.ambN=amb||AMB_ZONE[z?.id]||'couloir'; P.reverb(V.ambN==='chapelle'?1:V.ambN==='hall'?.7:V.ambN==='archives'?.3:.5); }
 P.ambiance(V.ambN);
 const st=V.st||{}, chasse=dd.et==='poursuite'&&V.docD<24;
 P.musique(st.f?.ss_chasse&&!st.f?.ss_aube?'final':chasse?'poursuite':(so.et||(dd.et!=='off'&&V.docD<16)||(q&&q.sm<40))?'tension':'calme');
 P.peur(q&&q.et<2?borne(V.docD<20?1-V.docD/20:0,0,1)+(so.et===1?.4:0):0); P.folie(q&&q.et<2?borne((100-q.sm)/100,0,1):0); P.etouffe(!!(q&&q.ca>=0)); }catch(err){ if(!V.errS){ V.errS=1; console.warn('[pavillon] son',err); } } }
const SON={x:null,g:null,on:true,b:null,amb:null,bufs:{},
 init(){ try{ const P=window.PAVSON; if(P&&!P.pret()){ P.init(); P.qualite(R?.qual===0?'bas':R?.qual===2?'haut':'moyen'); P.couper(!this.on); } }catch{} if(this.x){ if(this.x.state==='suspended') this.x.resume().catch(()=>{}); return; } try{ const x=this.x=new (window.AudioContext||window.webkitAudioContext)(); const comp=x.createDynamicsCompressor(); comp.threshold.value=-14; comp.ratio.value=4; comp.connect(x.destination); this.g=x.createGain(); this.g.gain.value=this.on?.85:0; this.g.connect(comp);
  const n=x.sampleRate*2, b=this.b=x.createBuffer(1,n,x.sampleRate), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; this.preparerAmb(); this.chargerFichiers(); }catch(err){ this.x=null; } },
 ok(){ return !!(this.x&&this.on&&this.x.state==='running'); },
 chargerFichiers(){ for(const [nom,f] of Object.entries(MANIFEST.sons||{})) fetch(BASE+'sons/'+f).then(r=>r.ok?r.arrayBuffer():null).then(a=>a&&this.x.decodeAudioData(a)).then(b=>{ if(b) this.bufs[nom]=b; }).catch(()=>{}); },
 env(g,t,a,d,v){ g.gain.setValueAtTime(.0001,t); g.gain.linearRampToValueAtTime(Math.max(.0002,v),t+a); g.gain.exponentialRampToValueAtTime(.0001,t+a+d); },
 bruit(t,d,f,q,v,type='lowpass',sortie,a=.005){ const x=this.x, s=x.createBufferSource(); s.buffer=this.b; s.loop=true; const fl=x.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q; const g=x.createGain(); this.env(g,t,a,d,v); s.connect(fl); fl.connect(g); g.connect(sortie||this.g); s.start(t,Math.random()); s.stop(t+a+d+.2); return fl; },
 osc(t,d,f0,f1,type,v,a=.005,sortie){ const x=this.x, o=x.createOscillator(), g=x.createGain(); o.type=type; o.frequency.setValueAtTime(f0,t); o.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+a+d); this.env(g,t,a,d,v); o.connect(g); g.connect(sortie||this.g); o.start(t); o.stop(t+a+d+.1); return o; },
 /* placement : volume selon la distance, gauche/droite selon l'angle */
 place(x,z,v){ const c=R?.cam, m=V?.moi; const px=c?c.position.x:m?.x??0, pz=c?c.position.z:m?.z??0, a=c?c.rotation.y:m?.a??0, d=H(x-px,z-pz); let vol=v/(1+d*d*.025); if(d>34) return {v:0};
  if(V&&carteCache&&d>1.5&&!vue(carteCache,V.st,px,pz,x,z)) vol*=.45; const p=this.x.createStereoPanner(); const ang=Math.atan2(x-px,z-pz), rel=angle(ang-(a+PI)); p.pan.value=borne(Math.sin(rel)*.85,-1,1); const g=this.x.createGain(); g.gain.value=1; p.connect(g); g.connect(this.g); return {v:vol,dest:p}; },
 joue(nom,x,z,v=1){ const P=PS(); if(P&&nom&&!SONS_Z[nom]&&!this.bufs[nom]&&PONT_SONS[nom]){ if(!this.on) return; const n2=PONT_SONS[nom], o={vol:v}; if(x!=null) o.pos=[x,1.3,z]; try{ if(typeof n2==='object') P.son(n2.n,Object.assign(o,n2.o)); else P.son(n2,o); }catch{} return; } if(nom==='fige_bouge') nom='craque'; if(!this.ok()||!nom) return; const p=x!=null&&x!==undefined?this.place(x,z,v):{v,dest:this.g}; if(p.v<.015) return; const t=this.x.currentTime;
  if(this.bufs[nom]){ const s=this.x.createBufferSource(); s.buffer=this.bufs[nom]; const g=this.x.createGain(); g.gain.value=p.v; s.connect(g); g.connect(p.dest||this.g); s.start(t); return; }
  const f=SONS_Z[nom]||SONS[nom]; if(f) try{ f(this,t,p.v,p.dest||this.g); }catch(err){ console.warn(err); } },
 pas(force,zone,x,z){ const P=PS(); if(P){ if(this.on) try{ P.son('pas',{sol:V?.st?.f?.ss_eau&&zone?.id==='soussol'?'eau':solSous(carte(V.cle),x,z),course:force>=1,vol:.5+force*.6}); }catch{} return; } if(!this.ok()) return; const t=this.x.currentTime, sol=zone?.amb?.sol||'dur'; this.osc(t,.09,90,45,'sine',.12*force); this.bruit(t,.06,sol==='terre'?500:1400,1.2,.14*force,'bandpass'); },
 /* ambiance continue : grave qui respire, néons qui grésillent, gouttes, coups lointains */
 preparerAmb(){ const x=this.x; this.amb=x.createGain(); this.amb.gain.value=0; this.amb.connect(this.g);
  for(const [f,v] of [[38,.05],[41.3,.04],[57,.015],[113,.006]]){ const o=x.createOscillator(); o.frequency.value=f; o.type=f>100?'sawtooth':'sine'; const g=x.createGain(); g.gain.value=v; o.connect(g); g.connect(this.amb); o.start(); }
  const s=x.createBufferSource(); s.buffer=this.b; s.loop=true; const fl=x.createBiquadFilter(); fl.type='lowpass'; fl.frequency.value=220; const g=x.createGain(); g.gain.value=.06; s.connect(fl); fl.connect(g); g.connect(this.amb); s.start();
  const lfo=x.createOscillator(); lfo.frequency.value=.05; const lg=x.createGain(); lg.gain.value=120; lfo.connect(lg); lg.connect(fl.frequency); lfo.start();
  this.gr=x.createGain(); this.gr.gain.value=0; this.gr.connect(this.g); const o2=x.createOscillator(); o2.type='sawtooth'; o2.frequency.value=31; const f2=x.createBiquadFilter(); f2.type='lowpass'; f2.frequency.value=90; o2.connect(f2); f2.connect(this.gr); o2.start(); this.grO=o2;
  this.ch=x.createGain(); this.ch.gain.value=0; this.ch.connect(this.g); for(const f of [55,58.3]){ const o=x.createOscillator(); o.type='sawtooth'; o.frequency.value=f; const ff=x.createBiquadFilter(); ff.type='lowpass'; ff.frequency.value=300; o.connect(ff); ff.connect(this.ch); o.start(); } },
 ambiance(nom,souffle,sm){ if(!this.ok()) return; const t=this.x.currentTime, P=PS(); this.amb.gain.setTargetAtTime(P?0:.8,t,1.5); this.gr.gain.setTargetAtTime(souffle===1?.35:souffle===2?.6:0,t,souffle?.6:.3); this.grO.frequency.setTargetAtTime(souffle===1?44:31,t,2);
  this.tA=(this.tA||0)-1/60; if(this.tA<=0&&!P){ this.tA=2+Math.random()*7; const r=Math.random(), m=V?.moi; const px=m?m.x+alea(-12,12):0, pz=m?m.z+alea(-12,12):0;
   if(r<.3) this.joue('goutte',px,pz,.5); else if(r<.42) this.joue('claque',px,pz,.35); else if(r<.52) this.joue('grince',px,pz,.4); else if(r<.6&&sm<60) this.joue('chuchote',px,pz,.4); else if(r<.68) this.joue('craque',px,pz,.4); else if(r<.72) this.joue('pleur',px,pz,.25); } },
 coeur(k,chasse,dt){ if(!this.ok()) return; if(PS()){ this.ch.gain.setTargetAtTime(0,this.x.currentTime,.5); return; } const t=this.x.currentTime; this.ch.gain.setTargetAtTime(chasse?.09:0,t,chasse?.3:1.5); this.tc=(this.tc||0)-dt; if(k>.05&&this.tc<=0){ this.tc=1/(1+k*1.6); this.osc(t,.12,62,38,'sine',.25*k); this.osc(t+.22,.14,54,34,'sine',.18*k); } },
 silence(){ try{ window.PAVSON?.silence(1.2); }catch{} if(!this.x) return; const t=this.x.currentTime; this.amb?.gain.setTargetAtTime(0,t,.3); this.gr?.gain.setTargetAtTime(0,t,.3); this.ch?.gain.setTargetAtTime(0,t,.3); },
 basculer(){ this.on=!this.on; try{ window.PAVSON?.couper(!this.on); }catch{} if(this.g) this.g.gain.value=this.on?.85:0; return this.on; } };
PAV.son=(nom,x,z,v)=>SON.joue(nom,x,z,v);
PAV.sonDef=(nom,f)=>{ SONS_Z[nom]=f; };
Object.assign(SONS,{
 non:(A,t,v,o)=>{ A.osc(t,.15,170,120,'square',.06*v,.005,o); A.osc(t+.12,.2,120,90,'square',.06*v,.005,o); },
 bip:(A,t,v,o)=>A.osc(t,.07,1300,1300,'square',.04*v,.003,o),
 bon:(A,t,v,o)=>{ A.osc(t,.12,880,880,'square',.05*v,.003,o); A.osc(t+.12,.25,1320,1320,'square',.05*v,.003,o); },
 faux:(A,t,v,o)=>{ A.osc(t,.35,200,180,'sawtooth',.08*v,.003,o); },
 clic:(A,t,v,o)=>{ A.osc(t,.03,2200,1200,'square',.05*v,.002,o); A.bruit(t,.03,3000,1,.08*v,'highpass',o); },
 pris:(A,t,v,o)=>{ A.bruit(t,.12,1200,1,.15*v,'bandpass',o); A.osc(t+.05,.2,520,780,'sine',.06*v,.01,o); },
 pose:(A,t,v,o)=>{ A.osc(t,.1,160,80,'sine',.2*v,.003,o); A.bruit(t,.08,900,1,.2*v,'lowpass',o); },
 papier:(A,t,v,o)=>{ for(let i=0;i<4;i++) A.bruit(t+i*.05,.08,2500+Math.random()*2000,.8,.08*v,'bandpass',o); },
 porte:(A,t,v,o)=>{ const f=A.osc(t,.9,190+Math.random()*60,120,'sawtooth',.035*v,.15,o); A.bruit(t,.9,700,6,.12*v,'bandpass',o,.2); },
 porteF:(A,t,v,o)=>{ A.osc(t,.5,160,110,'sawtooth',.03*v,.1,o); A.bruit(t+.45,.25,400,1,.5*v,'lowpass',o); A.osc(t+.45,.25,80,40,'sine',.3*v,.003,o); },
 claque:(A,t,v,o)=>{ A.bruit(t,.35,350,1,.7*v,'lowpass',o); A.osc(t,.3,70,35,'sine',.4*v,.003,o); },
 grille:(A,t,v,o)=>{ for(let i=0;i<8;i++) A.osc(t+i*.18,.5,300+Math.random()*500,200+Math.random()*300,'sawtooth',.03*v,.02,o); A.bruit(t,2,600,8,.25*v,'bandpass',o,.3); A.osc(t+1.5,.6,60,30,'sine',.4*v,.003,o); },
 verrou:(A,t,v,o)=>{ for(let i=0;i<3;i++){ A.bruit(t+i*.09,.05,2200,2,.25*v,'bandpass',o); } },
 craque:(A,t,v,o)=>{ for(let i=0;i<5;i++) A.bruit(t+i*.03+Math.random()*.05,.04,1500+Math.random()*2500,3,.25*v,'bandpass',o); A.osc(t,.4,140,90,'sawtooth',.03*v,.05,o); },
 grince:(A,t,v,o)=>{ const ff=A.osc(t,1.4,420,380,'sawtooth',.02*v,.4,o); },
 goutte:(A,t,v,o)=>{ A.osc(t,.12,1400+Math.random()*600,500,'sine',.06*v,.002,o); },
 pleur:(A,t,v,o)=>{ for(let i=0;i<3;i++) A.osc(t+i*.5,.45,620-i*30,480,'triangle',.02*v,.15,o); },
 resolu:(A,t,v,o)=>{ [0,4,7,12].forEach((n,i)=>A.osc(t+i*.11,.9,262*2**(n/12),262*2**(n/12),'triangle',.07*v,.01,o)); },
 sceau:(A,t,v,o)=>{ A.osc(t,3,55,50,'sine',.5*v,.01,o); A.osc(t,2.5,110,98,'triangle',.15*v,.01,o); A.bruit(t,1.6,250,1,.5*v,'lowpass',o); for(let i=0;i<6;i++) A.bruit(t+.3+i*.08,.1,3000,1,.15*v,'highpass',o); },
 courant:(A,t,v,o)=>{ A.osc(t,1.2,40,120,'sawtooth',.06*v,.2,o); for(let i=0;i<5;i++) A.bruit(t+.6+i*.07,.05,4000,1,.1*v,'highpass',o); },
 alerte:(A,t,v,o)=>{ A.osc(t,.8,300,900,'sawtooth',.06*v,.01,o); A.bruit(t,.7,2500,.8,.3*v,'bandpass',o); A.osc(t,.8,40,30,'sine',.5*v,.003,o); },
 frappe:(A,t,v,o)=>{ A.bruit(t,.15,4000,1,.4*v,'highpass',o); A.bruit(t+.05,.3,300,1,.8*v,'lowpass',o); A.osc(t,.4,90,30,'sine',.5*v,.003,o); },
 cri:(A,t,v,o)=>{ for(const [f,k] of [[620,1],[930,.6],[410,.8]]) A.osc(t,1,f,f*.5,'sawtooth',.06*v*k,.04,o); A.bruit(t,.9,2400,.7,.3*v,'bandpass',o); },
 jumpscare:(A,t,v,o)=>{ for(const [f,k] of [[700,1],[1050,.7],[480,.9],[1600,.4]]) A.osc(t,1.1,f,f*.45,'sawtooth',.09*v*k,.01,o); A.bruit(t,1.1,3000,.5,.7*v,'bandpass',o); A.bruit(t,.4,200,1,.9*v,'lowpass',o); A.osc(t,.6,55,30,'sine',.8*v,.003,o); },
 mort:(A,t,v,o)=>{ A.osc(t,3,110,40,'sawtooth',.1*v,.05,o); A.osc(t,3,116,42,'sawtooth',.08*v,.05,o); A.bruit(t,2.5,300,1,.4*v,'lowpass',o); },
 tissu:(A,t,v,o)=>{ A.bruit(t,.35,900,.7,.2*v,'bandpass',o,.08); },
 casier:(A,t,v,o)=>{ A.bruit(t,.25,1800,4,.35*v,'bandpass',o); A.osc(t,.3,240,160,'square',.03*v,.01,o); A.bruit(t+.2,.15,500,1,.4*v,'lowpass',o); },
 souffle:(A,t,v,o)=>{ const f=A.bruit(t,5,120,1,.6*v,'lowpass',o,4); f.frequency.exponentialRampToValueAtTime(900,t+5); A.osc(t,5,30,60,'sawtooth',.12*v,4,o); },
 souffleF:(A,t,v,o)=>{ const f=A.bruit(t,1.6,3000,.6,.9*v,'bandpass',o,.05); f.frequency.exponentialRampToValueAtTime(300,t+1.5); A.osc(t,1.5,200,40,'sawtooth',.15*v,.02,o); },
 souffleCourt:(A,t,v,o)=>{ const f=A.bruit(t,1.2,400,1,.35*v,'bandpass',o,.3); f.frequency.exponentialRampToValueAtTime(2400,t+1); },
 chuchote:(A,t,v,o)=>{ for(let i=0;i<10;i++) A.bruit(t+i*.11+Math.random()*.06,.08,1600+Math.random()*1800,5,.22*v,'bandpass',o); },
 pasDerriere:(A,t,v,o)=>{ for(let i=0;i<4;i++){ A.osc(t+i*.45,.1,80,40,'sine',.2*v,.003,o); A.bruit(t+i*.45,.07,1100,1,.12*v,'bandpass',o); } },
 pasDoc:(A,t,v,o)=>{ A.osc(t,.16,60,30,'sine',.5*v,.003,o); A.bruit(t,.1,700,1,.3*v,'bandpass',o); },
 rire:(A,t,v,o)=>{ for(let k=0;k<7;k++) A.osc(t+k*.15,.11,460-k*25,340-k*20,'triangle',.05*v,.01,o); },
 grondement:(A,t,v,o)=>{ A.bruit(t,3,90,1,.6*v,'lowpass',o,1); },
 radio:(A,t,v,o)=>{ A.bruit(t,1.8,2000,.5,.25*v,'bandpass',o,.05); for(let i=0;i<6;i++) A.osc(t+.3+i*.2,.15,300+Math.random()*300,250,'square',.015*v,.02,o); },
 cassette:(A,t,v,o)=>{ A.bruit(t,.2,1500,2,.3*v,'bandpass',o); A.bruit(t+.2,3,5000,.5,.04*v,'highpass',o); },
 gong:(A,t,v,o)=>{ A.osc(t,4,98,96,'sine',.4*v,.005,o); A.osc(t,3,196,194,'sine',.15*v,.005,o); A.osc(t,2,293,290,'sine',.06*v,.005,o); },
 boite_musique:(A,t,v,o)=>{ [76,79,83,81,79,76,74,76].forEach((n,i)=>{ const f=440*2**((n-69)/12); A.osc(t+i*.38,1.2,f,f,'sine',.06*v,.005,o); A.osc(t+i*.38,.4,f*2,f*2,'sine',.02*v,.005,o); }); }
});

/* ================================================================================================
   LE JEU DANS NUIT BLANCHE
   ================================================================================================ */
function finir(){ const e=S.e, M=carte(W.cle), res=M.liste.filter(i=>W.st.r[i]).length, mult=[1,1.4,2][W.d]||1;
 e.res={v:W.fini,t:Math.round(W.t),res,tot:M.liste.length,morts:W.morts,raison:W.raison||'',d:W.d,sceaux:['A','B','C'].filter(l=>W.st.f['sceau_'+l]).length,j:W.ids.map(id=>[id,W.j[id].morts,W.j[id].et])};
 for(const id of W.ids){ if(!S.j[id]) continue; const j=W.j[id]; let p=(W.fini==='victoire'?320:50)+res*12+e.res.sceaux*25; if(j.et===2) p*=.7; gagner(id,p*mult); }
 phase('res',22000); diffuser(); }
if(typeof CODES!=='undefined') CODES[K]=Object.fromEntries([1,2,3,4,5,6,7,8,9,0].map(i=>['Digit'+i,'x']));
if(typeof PILOTE!=='undefined') PILOTE[K]=()=>{};
JEUX[K]={ico:'🏥',nom:'Pavillon 13',txt:'Hôpital psychiatrique abandonné : énigmes et horreur en 3D, 1 à 4 en coop',long:1,equipe:1,libre:1,
 init(e){ Object.assign(e,{reg:{d:1,b:actifs().filter(i=>!S.j[i]?.bot).length>1?0:1},ids:null,noms:{},seed:0,res:null,zoneDep:null}); phase('reglage',0); },
 action(e,p,a){ if(S.p==='reglage'){ if(p===S.hote&&a.k2==='reg'){ if([0,1,2].includes(a.d)) e.reg.d=a.d; if(Number.isInteger(a.b)) e.reg.b=borne(a.b,0,3); } else if(p===S.hote&&a.k2==='go') this.lancer(e); return; }
  if(S.p!=='course'||!W) return; agirHote(p,a); },
 lancer(e){ const act=actifs(), hum=act.filter(i=>!S.j[i]?.bot).slice(0,4), rob=act.filter(i=>S.j[i]?.bot); e.ids=[...hum]; for(const r of rob) if(e.ids.length<4) e.ids.push(r);
  const n=Math.min(4,Math.max(e.ids.length,hum.length+(e.reg.b|0))), noms=melange(NOMS_BOTS); let b=0; e.noms={}; while(e.ids.length<n){ const id='b:'+b; e.ids.push(id); e.noms[id]=noms[b%noms.length]; b++; }
  for(const i of e.ids) if(!e.noms[i]) e.noms[i]=S.j[i]?.n||'?'; e.d=e.reg.d; e.seed=1+hasard(1e9); e.res=null; W=null; phase('pret',7000); },
 fin(e){ if(S.p==='pret') phase('course',0); else if(S.p==='res') terminer(); },
 vue(e){ if(S.p==='reglage') return vueReglage(e); if(S.p==='res'){ quitter(); if(PV.el?.classList.contains('plein')) pleinEcran(); return vueRes(e); }
  if(!robot&&!enCours){ enCours=true; derT=performance.now(); requestAnimationFrame(boucle); charger3D(); } return {v:'<div id="pv-hote" class="pv-hote"></div>'}; }};
function vueReglage(e){ const hote=S.hote===moi, r=e.reg, hum=actifs().filter(i=>!S.j[i]?.bot).length, rob=actifs().filter(i=>S.j[i]?.bot).length;
 const b=(on,a,t,dis)=>`<button class="${on?'pri':''}" ${hote&&!dis?`data-a='${JSON.stringify(a)}'`:'disabled'}>${t}</button>`, tot=Math.min(4,Math.max(hum+rob,hum+r.b));
 charger3D(); const manque=['accueil','aileA','aileB','aileC','soussol'].filter(z=>!ZONES[z]||ZONES[z].demo);
 return {a:`<div class="carte pv-reg"><h2>🏥 Pavillon 13</h2><p class="pv-intro">${INTRO}<br>Le Pavillon 13 cachait les expériences du <b>Dr Vasseur</b>. Brisez les <b>trois sceaux</b> de la grande grille (un par aile), descendez au sous-sol… et fuyez par le tunnel de la chaufferie.</p>
 <h3>Difficulté</h3><div class="pv-choix3">${DIFS.map((d,i)=>b(r.d===i,{k2:'reg',d:i},`${d.ico} ${d.n}<small>${d.txt}</small>`)).join('')}</div>
 <h3>Équipe : ${tot} joueur${tot>1?'s':''} <small>(${hum} humain${hum>1?'s':''}${tot-hum>0?', '+(tot-hum)+' compagnon'+(tot-hum>1?'s':'')+' robot'+(tot-hum>1?'s':''):''})</small></h3>
 <div class="pv-ligne2">${[0,1,2,3].map(n=>b(r.b===n,{k2:'reg',b:n},n?'+'+n+' 🤖':'Pas de robot',hum+n>4&&n>0)).join('')}</div>
 <p class="pv-petit">Les compagnons robots vous suivent, vous relèvent, se cachent et tiennent les leviers. Ils ne résolvent pas les énigmes à votre place.</p>
 <p class="pv-petit">🎧 Mettez un casque. 🖱️ PC : souris + ZQSD, E pour utiliser. 📱 Téléphone : pouce gauche pour marcher, glisser à droite pour regarder.</p>
 ${manque.length?`<p class="pv-petit" style="color:#ff8a7a">⚠️ Une partie de l’hôpital n’a pas été chargée (${esc(manque.join(', '))}). Recharge la page avant de jouer.</p>`:''}
 ${hote?`<button class="pri large" data-a='{"k2":"go"}' ${manque.length?'disabled':''}>🚪 Entrer dans l’hôpital</button>`:'<p class="centre">L’hôte choisit la difficulté…</p>'}</div>`}; }
function recordPV(r,ok,mm){ const cle='pv_rec_'+(r.d??1), id=[r.v,r.t,r.res,r.morts].join('/'); let b={}; try{ b=JSON.parse(localStorage.getItem(cle)||'{}'); }catch{}
 if(recordPV.vu!==id){ recordPV.vu=id; const av=JSON.stringify(b); recordPV.msg='';
  if(ok){ b.v=(b.v||0)+1; if(!b.t||r.t<b.t){ recordPV.msg=b.t?'🏆 Nouveau record ! Avant : '+mm(b.t):'🏆 Première évasion enregistrée !'; b.t=r.t; } }
  else if((r.res||0)>(b.e||0)){ recordPV.msg=b.e?'📈 Nouveau record d’énigmes ! Avant : '+b.e:''; b.e=r.res||0; }
  if(JSON.stringify(b)!==av) try{ localStorage.setItem(cle,JSON.stringify(b)); }catch{} }
 const l=[]; if(b.t) l.push('meilleur temps <b>'+mm(b.t)+'</b>'); if(b.v) l.push('<b>'+b.v+'</b> évasion'+(b.v>1?'s':'')); if(b.e&&!b.t) l.push('record <b>'+b.e+'</b> énigmes');
 return `<div class="pv-rec">${recordPV.msg?`<div class="pv-rec-n">${recordPV.msg}</div>`:''}${l.length?`<div>Tes records en ${DIFS[r.d]?.ico||''} ${DIFS[r.d]?.n||''} : ${l.join(' · ')}</div>`:''}</div>`; }
function vueRes(e){ const r=e.res||{}, ok=r.v==='victoire', mm=s=>Math.floor(s/60)+' min '+String(s%60).padStart(2,'0');
 return {a:`<div class="carte pv-res ${ok?'gagne':'perdu'}"><h2>${ok?'🌅 Vous êtes sortis de Saint-Aubert':'🩸 Saint-Aubert vous a gardés'}</h2>${r.raison&&!ok?`<p>${esc(r.raison)}</p>`:''}
 <div class="pv-stats"><div><b>${mm(r.t||0)}</b>temps</div><div><b>${r.res||0}/${r.tot||0}</b>énigmes</div><div><b>${r.sceaux||0}/3</b>sceaux</div><div><b>${r.morts||0}</b>mort${(r.morts||0)>1?'s':''}</div><div><b>${DIFS[r.d]?.ico||''} ${DIFS[r.d]?.n||''}</b>difficulté</div></div>${recordPV(r,ok,mm)}
 ${(r.j||[]).map(([id,m,et])=>`<div class="rang"><span>${esc(e.noms?.[id]||S.j[id]?.n||'?')}${estBot(id)?' 🤖':''}</span><b>${et===2?'💀':'🙂'} ${m?m+' mort'+(m>1?'s':''):'jamais mort'} · +${Math.round(S.g[id]||0)}</b></div>`).join('')}</div>`}; }

/* ---------- La feuille de style ---------- */
{ const st=document.createElement('style'); st.textContent=`
.pv-hote{width:100%}.pv-plan canvas{display:block;margin:8px auto;border-radius:6px;box-shadow:0 2px 12px #0008}.pv-plan-l{text-align:center;font-size:13px;opacity:.85}.pv-cn{display:flex;flex-direction:column;gap:6px;max-height:50vh;overflow:auto;margin:8px 0}.pv-cn button{text-align:left}.pv-rec{margin:10px 0;text-align:center;opacity:.9;line-height:1.7}.pv-rec-n{font-size:1.15em;font-weight:700;color:#ffd166;text-shadow:0 0 12px rgba(255,180,60,.5)}.pv{position:relative;width:100%;height:min(78vh,720px);min-height:340px;background:#000;border-radius:14px;overflow:hidden;user-select:none;-webkit-user-select:none;touch-action:none;font-family:system-ui,sans-serif;color:#eee}
.pv.plein{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;max-height:none;border-radius:0;z-index:9000}body.pv-plein-body{overflow:hidden}
.pv-3d,.pv-canvas{position:absolute;inset:0;width:100%;height:100%;display:block}.pv-ov{position:absolute;inset:0;pointer-events:none;width:100%;height:100%}#pv-js{display:none}.pv-rouge{display:none}
.pv-viseur{position:absolute;left:50%;top:50%;width:6px;height:6px;margin:-3px;border-radius:50%;background:#fff8;box-shadow:0 0 4px #000;pointer-events:none;transition:transform .15s}.pv-viseur.on{transform:scale(2.2);background:#ffe8a8cc}
.pv-info{position:absolute;left:50%;top:58%;transform:translateX(-50%);text-align:center;font-size:15px;text-shadow:0 1px 3px #000,0 0 8px #000;pointer-events:none;max-width:80%}.pv-info kbd{background:#fff2;border:1px solid #fff5;border-radius:4px;padding:0 6px;font:inherit;font-weight:700}.pv-info small{opacity:.8}
.pv-haut{position:absolute;top:8px;left:8px;right:8px;display:flex;gap:10px;align-items:flex-start;pointer-events:none}.pv-barres{display:grid;gap:3px;width:150px}.pv-b{display:flex;gap:5px;align-items:center;font-size:12px}.pv-b span{flex:1;height:7px;background:#0008;border-radius:4px;overflow:hidden;border:1px solid #fff2}.pv-b em{display:block;height:100%;transition:width .3s}
.pv-obj{flex:1;text-align:center;font:600 14px Georgia,serif;text-shadow:0 1px 4px #000;color:#e8dcc0}.pv-obj small{display:block;font:12px system-ui;opacity:.75;margin-top:2px}
.pv-coin{display:flex;gap:4px;pointer-events:auto}.pv-coin button,.pv-inv button,.pv-bt button{background:#0009;border:1px solid #fff3;color:#fff;border-radius:9px;min-width:34px;height:34px;padding:0 6px;font-size:16px;cursor:pointer}
.pv-eq{position:absolute;top:84px;left:8px;display:grid;gap:4px;font-size:12px;pointer-events:none}.pv-eq div{background:#0007;padding:3px 7px;border-radius:7px;display:flex;align-items:center;gap:5px}.pv-eq i{width:9px;height:9px;border-radius:50%;display:inline-block}.pv-eq span{width:40px;height:4px;background:#fff2;border-radius:2px;overflow:hidden}.pv-eq em{display:block;height:100%;background:#c33}.pv-eq .mal{color:#f99}
.pv-msgs{position:absolute;top:26%;left:0;right:0;text-align:center;display:grid;gap:6px;pointer-events:none;font:600 clamp(15px,2.3vw,21px) Georgia,serif;text-shadow:0 2px 6px #000,0 0 12px #000;padding:0 16px}
.pv-st{position:absolute;bottom:64px;left:10%;right:10%;text-align:center;display:grid;gap:4px;pointer-events:none;font-size:15px}.pv-st div{background:#000a;padding:4px 10px;border-radius:6px;justify-self:center;color:#ddd}.pv-st b{color:#c9b8ff}
.pv-inv{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);display:flex;gap:4px}.pv-inv button{position:relative;width:42px;height:42px;font-size:20px}.pv-inv button.on{border-color:#ffd166;box-shadow:0 0 8px #ffd16688}.pv-inv small{position:absolute;right:3px;bottom:1px;font-size:9px;opacity:.6}
.pv-tact{position:absolute;inset:0}.pv-joy{position:absolute;left:30px;bottom:30px;width:100px;height:100px;border-radius:50%;border:2px solid #fff3;opacity:.35;pointer-events:none}.pv-joy.on{opacity:.8}.pv-joy i{position:absolute;left:30px;top:30px;width:40px;height:40px;border-radius:50%;background:#fff5}
.pv-bt{position:absolute;right:10px;bottom:60px;display:grid;grid-template-columns:repeat(2,52px);gap:8px}.pv-bt button{width:52px;height:52px;font-size:22px;border-radius:50%}.pv-bt button.gros{grid-column:span 2;width:100%;height:60px;border-radius:30px;font-size:26px}.pv-bt button.on{background:#ffd16655}
.pv-clic{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%);background:#000c;padding:14px 22px;border-radius:12px;text-align:center;font-weight:700;pointer-events:none;border:1px solid #fff2}.pv-clic small{display:block;font-weight:400;opacity:.75;margin-top:4px}
.pv-modal{position:absolute;inset:0;display:grid;place-items:center;background:#000b;z-index:5;padding:14px;overflow:auto}.pv-modal[hidden]{display:none}
.pv-boite{background:#16161a;border:1px solid #fff2;border-radius:14px;padding:16px 18px;max-width:520px;width:100%;max-height:92%;overflow:auto}.pv-boite h3{margin:0 0 10px;font-family:Georgia,serif}.pv-boite h4{margin:12px 0 6px}.pv-boite button{margin:3px}.pv-boite p{margin:6px 0}
.pv-papier{background:#d9cfb2;color:#2a2418;border-radius:3px;padding:22px 26px;max-width:520px;width:100%;box-shadow:0 8px 40px #000;font:16px/1.5 Georgia,serif;max-height:92%;overflow:auto;transform:rotate(-.6deg)}.pv-papier h3{margin:0 0 10px;font-size:19px}.pv-papier .pv-txt{white-space:normal}
.pv-dossier{background:#e6dcc0;font-family:"Courier New",monospace;border-top:22px solid #b59a62}.pv-dessin{background:#f0ead8;font-family:"Comic Sans MS","Segoe Print",cursive;color:#3a2a6a}.pv-journal{background:#cbbf9f;font-family:"Segoe Print","Brush Script MT",cursive}.pv-mur{background:#3a2420;color:#e8c8b8;font-family:"Segoe Print",cursive}.pv-ecran{background:#0b1a0e;color:#7dff8a;font:26px monospace;letter-spacing:.3em;text-align:center;padding:8px;border-radius:6px;margin:8px 0}
.pv-papier button{margin-top:14px}.pv-touches{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin:8px 0}.pv-touches button{height:48px;font-size:20px;margin:0}
.pv-roues{display:flex;gap:12px;justify-content:center;margin:10px 0}.pv-roues div{display:grid;gap:4px;text-align:center}.pv-roues b{font-size:30px;background:#000;border-radius:8px;padding:6px 12px}.pv-choix{display:grid;gap:6px;margin:8px 0}
.pv-grille{display:grid;grid-template-columns:repeat(auto-fill,minmax(90px,1fr));gap:6px}.pv-grille button{display:grid;gap:2px;padding:6px;font-size:12px;margin:0}.pv-grille i{font-size:24px;font-style:normal}.pv-grille .on{border-color:#ffd166}.pv-desc{font-size:14px}.pv-petit{font-size:12px;opacity:.7}.pv-ligne{display:flex;flex-wrap:wrap;gap:4px}
.pv-aide table{border-collapse:collapse;font-size:14px}.pv-aide td{padding:3px 6px;vertical-align:top}.pv-aide kbd{background:#fff2;border-radius:4px;padding:1px 5px;font:inherit;font-size:12px;white-space:nowrap}
.pv-triche{max-width:760px}.pv-sol{font-size:12px;border-collapse:collapse;width:100%}.pv-sol td{border-top:1px solid #fff1;padding:3px}.pv-triche pre{font-size:11px;white-space:pre-wrap;color:#f99}
.pv-voile{position:absolute;inset:0;display:grid;place-items:center;text-align:center;background:radial-gradient(#140c0c,#000 70%);transition:opacity 1.6s;z-index:4;padding:20px}.pv-voile.parti{opacity:0;pointer-events:none}.pv-voile h2{font:700 clamp(30px,7vw,58px) Georgia,serif;letter-spacing:.18em;color:#b8a888;text-shadow:0 0 30px #600;margin:0 0 14px}.pv-voile p{max-width:560px;margin:auto;line-height:1.6;color:#bbb;font-family:Georgia,serif}.pv-voile small{display:block;margin-top:12px;opacity:.7;animation:pvClig 2s infinite}
@keyframes pvClig{50%{opacity:.25}}
.pv-reg h3{margin:16px 0 8px}.pv-intro{font-family:Georgia,serif;line-height:1.55}.pv-choix3{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}.pv-choix3 button{display:grid;gap:4px;padding:10px 8px}.pv-choix3 small{font-size:11px;opacity:.8;font-weight:400}.pv-ligne2{display:flex;gap:6px;flex-wrap:wrap}.pv-reg .large{width:100%;margin-top:14px;font-size:18px}
@media(max-width:560px){.pv-choix3{grid-template-columns:1fr}}
.pv-res h2{font-family:Georgia,serif}.pv-stats{display:grid;grid-template-columns:repeat(auto-fit,minmax(90px,1fr));gap:8px;margin:12px 0}.pv-stats div{background:#0003;border-radius:10px;padding:8px;text-align:center;font-size:12px}.pv-stats b{display:block;font-size:18px}
@media(prefers-reduced-motion:reduce){.pv-voile small{animation:none}}
/* ---- direction artistique : panneaux, clavier, roues, menus, fin ---- */
.pv-modal{background:radial-gradient(ellipse at center,#0a0606cc,#000e 75%);backdrop-filter:blur(2px)}
.pv-boite{background:linear-gradient(180deg,#1d1817,#0f0c0c 70%);border:1px solid #6b2b2266;border-radius:6px;box-shadow:0 24px 70px #000,inset 0 0 0 1px #ffffff08,inset 0 0 60px #00000080;color:#e6dccb;position:relative}
.pv-boite::before{content:'';position:absolute;inset:0;pointer-events:none;border-radius:inherit;opacity:.08;background:repeating-radial-gradient(circle at 30% 20%,#fff 0 1px,transparent 1px 3px)}
.pv-boite h3{font:700 19px Georgia,serif;letter-spacing:.06em;color:#f0e2c4;border-bottom:1px solid #7a2a2255;padding-bottom:8px;text-shadow:0 1px 0 #000}
.pv-boite button{background:linear-gradient(#2a2321,#1a1514);border:1px solid #ffffff1c;color:#eadfcc;border-radius:5px;padding:6px 12px;font-weight:600;box-shadow:0 2px 0 #000a;transition:filter .12s,transform .06s}
.pv-boite button:hover{filter:brightness(1.3)}.pv-boite button:active{transform:translateY(1px)}
.pv-boite button.pri,.pv-papier button{background:linear-gradient(#8a2a1e,#5a160f);border-color:#c0503a77;color:#fff1e0}
.pv-ecran{background:#06120a;color:#8dff9a;text-shadow:0 0 8px #3dff5a99;border:3px solid #050505;box-shadow:inset 0 0 18px #000,0 0 0 1px #3a3a3a;background-image:repeating-linear-gradient(0deg,#0000 0 2px,#0003 2px 3px);font-family:"Courier New",monospace}
.pv-touches{background:linear-gradient(#3a3835,#24221f);padding:10px;border-radius:6px;box-shadow:inset 0 1px 0 #fff2,inset 0 -2px 6px #000a,0 4px 12px #000}
.pv-touches button{background:radial-gradient(circle at 40% 30%,#5a5753,#2b2926 70%);border:1px solid #000;border-radius:50%/40%;color:#e8e2d6;font:700 21px "Courier New",monospace;box-shadow:0 3px 0 #0b0a09,inset 0 1px 0 #fff3;height:50px}
.pv-touches button:last-child{background:radial-gradient(circle at 40% 30%,#a8402e,#5c160e 70%)}
.pv-roues b{background:linear-gradient(#0c0a08,#25201a 50%,#0c0a08);border:2px solid #8a7040;color:#f2d79a;text-shadow:0 0 6px #000;box-shadow:inset 0 6px 8px #000c,inset 0 -6px 8px #000c,0 0 0 2px #000}
.pv-roues button{border-radius:50%!important;width:34px;height:34px;padding:0!important;background:linear-gradient(#5a4a2a,#2e2414)!important;border-color:#a8894a66!important}
.pv-grille button{background:linear-gradient(#262020,#161212);border:1px solid #ffffff14;border-radius:6px;min-height:70px;align-content:center}
.pv-grille button.on{border-color:#ffd166;box-shadow:0 0 12px #ffd16655,inset 0 0 12px #ffd16622}
.pv-grille i{filter:drop-shadow(0 2px 2px #000)}
.pv-aide kbd{background:#3a2a24;border:1px solid #ffffff22;color:#ffe9c8;box-shadow:0 2px 0 #000}
.pv-voile{background:radial-gradient(ellipse at 50% 60%,#00000000,#000 78%),url(${BASE}affiche.webp) center/cover no-repeat,#000}
.pv-voile::after{content:'';position:absolute;inset:0;background:linear-gradient(#000a,#0006 40%,#000d);pointer-events:none}
.pv-voile>div{position:relative;z-index:1}
.pv-voile h2{letter-spacing:.32em;color:#d9c9a3;text-shadow:0 0 24px #8a0000,0 2px 0 #000,0 0 2px #000;animation:pvVac 7s infinite}
@keyframes pvVac{0%,91%,100%{opacity:1}92%{opacity:.35}93%{opacity:1}95%{opacity:.6}96%{opacity:1}}
.pv-reg,.pv-res{position:relative;overflow:hidden;border:1px solid #6b2b2244;background:linear-gradient(180deg,#000000d0,#0d0909f2 38%,#0d0909),url(${BASE}affiche.webp) center 30%/cover no-repeat,#0d0909!important;color:#e9dfcd}
.pv-reg h2,.pv-res h2{font:700 clamp(26px,5vw,44px) Georgia,serif;letter-spacing:.22em;text-transform:uppercase;color:#e2d2ae;text-shadow:0 0 22px #9a0a00,0 2px 0 #000;margin:28px 0 10px;text-align:center}
.pv-reg .pv-intro{max-width:760px;margin:0 auto 10px;text-align:center;font-size:16px;color:#d8ccb8;text-shadow:0 1px 3px #000}
.pv-reg h3{font:700 15px Georgia,serif;letter-spacing:.12em;text-transform:uppercase;color:#c9b089}
.pv-reg button{background:linear-gradient(#241d1b,#141010);border:1px solid #ffffff1e;color:#eadfcc}
.pv-reg button.pri{background:linear-gradient(#8f2a1c,#561109);border-color:#d0604a88;box-shadow:0 0 18px #8a1a0a55}
.pv-reg .large{font:700 19px Georgia,serif;letter-spacing:.1em;padding:14px}
.pv-res.gagne{background:linear-gradient(180deg,#2a1a1ad0,#140e0ef2 45%,#0d0909),radial-gradient(ellipse at 50% 0%,#ffb27a55,#0000 60%),#0d0909!important}
.pv-res.perdu{background:linear-gradient(180deg,#3a0606d8,#120606f2 45%,#0a0505),url(${BASE}affiche.webp) center 30%/cover no-repeat,#0a0505!important}
.pv-res.perdu h2{color:#e6b0a0;text-shadow:0 0 26px #ff1a00,0 2px 0 #000}
.pv-stats div{background:#00000070;border:1px solid #ffffff10;border-radius:6px}.pv-stats b{font:700 20px Georgia,serif;color:#f2e2c0}
.pv-res .rang{padding:6px 4px;border-top:1px solid #ffffff10}
@media(prefers-reduced-motion:reduce){.pv-voile h2{animation:none}}`; document.head.append(st); }

/* ================================================================================================
   ZONE DE DÉMO : l'accueil minimal (hall + grille à 3 sceaux + 3 petites énigmes).
   Remplacée dès qu'un fichier jeux/jeux_pavillon_accueil.js enregistre la zone 'accueil'.
   ================================================================================================ */
const ZONE_DEMO={id:'accueil',nom:'Accueil (démo)',demo:true,ambiance:{brouillard:.06,coul:'#08090c',lum:.04,son:'hopital'},
 construire(c){ const r=c.rng, code=r.code(4), D=c.donnees; D.code=code; D.chambre=code.slice(0,2);
  /* le hall */
  c.salle(-8,-10,16,14,{h:4.5,sol:'damier',mur:'mur_hopital',plafond:'dalles',lumiere:{flag:'courant',int:1.3,portee:11},lumieres:[[-4,-6],[4,-6],[-4,0],[4,0]],
   ouvertures:[{cote:'o',a:7,l:2.2,h:2.6},{cote:'e',a:7,l:2.2,h:2.6}],
   portes:[{cote:'s',a:8,id:'entree',type:'metal',l:1.6,verrou:{bloque:1},texte:'Les portes se sont refermées derrière vous. Verrouillées… de l’extérieur.'},{cote:'n',a:8,id:'grille',type:'grille',l:2.4,h:2.6,verrou:{flags:['sceau_A','sceau_B','sceau_C']},sceaux:['sceau_A','sceau_B','sceau_C']}]});
  c.lumiere({x:-1.6,z:-9.7,y:2.6,coul:'#ff3a2a',int:.9,portee:7,type:'applique',clig:.35});
  c.deco({modele:'comptoir',x:0,z:-3,col:true}); c.deco({modele:'chaise',x:-.6,z:-2.2,rot:PI}); c.deco({modele:'plante',x:-7.2,z:-9.2}); c.deco({modele:'plante',x:7.2,z:-9.2}); c.deco({modele:'banc',x:-6.5,z:-6,rot:PI/2,col:true}); c.deco({modele:'fauteuil',x:5.5,z:-7.5,rot:.6,col:true}); c.deco({modele:'horloge',x:3,y:2.6,z:3.82,param:{heure:'3:13'}});
  c.note({id:'registre',x:.4,y:1.13,z:-3,w:.4,d:.4,modele:'dossier',titre:'Registre des admissions — 1987',opts:{style:'dossier'},contenu:`12 mars : 3 admissions, aile C.\n14 mars : transfert de 4 patients vers le **Pavillon 13**, sur ordre du Dr Vasseur.\n…\nPatient n° 13 : chambre **${D.chambre}**. Ne pas ouvrir la nuit.\n\n(Au crayon, dans la marge : « l’armoire de l’infirmerie, la suite est écrite là où on ne voit rien »)`});
  c.decal({x:-3,y:1.6,z:3.84,face:'s',w:2.4,h:1.2,texte:'SORTEZ',coul:'#5a0606'}); c.decal({x:6,y:.01,z:-4,face:'sol',w:1.6,h:1.6,tex:'sang',coul:'#3e0404'});
  for(const [x,z] of [[-7.4,1.5],[7.4,-1.2]]) c.cachette({type:'casier',x,z:z+1.5,rot:x<0?-PI/2:PI/2});
  /* le boîtier électrique (énigme du courant) */
  c.interactif({id:'boitier',x:7.8,y:1.5,z:1.5,modele:'boitier',rot:PI/2,w:.3,hh:.8,d:.6,texte:'Boîtier électrique',enigme:'courant'});
  /* couloir ouest → vers l'aile A (fermé dans la démo) */
  c.couloir(-20,-3,-8,-3,2.4,{bouts:['e'],sol:'lino',ouvertures:[{cote:'s',a:7,l:1.2,h:2.2},{cote:'n',a:7,l:1.2,h:2.2}],portes:[{cote:'o',a:1.2,id:'vers_A',verrou:{bloque:1},texte:'Aile A — Administration. (La zone n’est pas encore construite.)'}],lumiere:{clig:.5}});
  c.salle(-17,-10,8,5.8,{sol:'carrelage',mur:'carrelage_mur',portes:[{cote:'n',a:4,id:'p_infirmerie'}],lumiere:{clig:.7,coul:'#e8f0ff'}});
  c.deco({modele:'lit',x:-15,z:-7.5,rot:0}); c.cachette({type:'lit',x:-11,z:-7.6,rot:0}); c.deco({modele:'chariot',x:-13,z:-9.3}); c.deco({modele:'lavabo',x:-16.6,z:-5.2,rot:-PI/2});
  c.deco({modele:'armoire',x:-9.5,z:-8,rot:PI/2,col:true}); c.interactif({id:'armoire_code',x:-9.81,y:1.2,z:-8,w:.2,hh:.4,d:.4,modele:'clavier',rot:PI/2,texte:'Clavier de l’armoire à pharmacie',ui:'clavier',enigme:'registre',opts:{n:4,titre:'Armoire à pharmacie',indice:'Quatre chiffres. Le registre en donne deux…'}});
  c.ecriture({x:-16.84,y:1.4,z:-8.6,face:'e',texte:'… '+code.slice(2)+' …',uv:true,w:1.3,h:.6});
  c.decal({x:-12,y:1.8,z:-9.84,face:'n',w:1,h:1,tex:'main'});
  c.objet({item:'piles',x:-13.1,y:.91,z:-9.3}); c.objet({item:'calmant',x:-12.8,y:.9,z:-9.25});
  /* vestiaire : casiers, lampe UV, fusible */
  c.salle(-17,-1.8,8,5,{sol:'lino',mur:'mur_hopital',portes:[{cote:'s',a:4,id:'p_vestiaire'}],lumiere:{clig:.2}});
  for(let i=0;i<4;i++) c.cachette({type:'casier',x:-16.2+i*.62,z:2.75,rot:0}); c.deco({modele:'banc',x:-13,z:1,col:true}); c.deco({modele:'etagere',x:-9.5,z:0,rot:PI/2,col:true});
  c.objet({item:'uv',x:-13.3,y:.53,z:1}); c.objet({item:'fusible',x:-9.6,y:1.0,z:.4});
  /* couloir est → salle d'attente (leviers) et vers l'aile C (fermé dans la démo) */
  c.couloir(8,-3,20,-3,2.4,{bouts:['o'],sol:'lino',ouvertures:[{cote:'n',a:5,l:1.2,h:2.2}],portes:[{cote:'e',a:1.2,id:'vers_C',verrou:{bloque:1},texte:'Aile C — Dortoirs. (La zone n’est pas encore construite.)'}],lumiere:{clig:.8}});
  c.salle(9,-1.8,10,6,{sol:'parquet',mur:'papier_peint',portes:[{cote:'s',a:4,id:'p_attente'}],lumiere:{clig:.3,coul:'#ffe6c0',type:'ampoule'}});
  c.interactif({id:'levier_g',x:10.5,y:1.3,z:4.0,modele:'levier',rot:0,texte:'Tirer le levier gauche',maintenir:true,enigme:'leviers'}); c.interactif({id:'levier_d',x:17.5,y:1.3,z:4.0,modele:'levier',rot:0,texte:'Tirer le levier droit',maintenir:true,enigme:'leviers'});
  c.ecriture({x:14,y:2.2,z:4.04,face:'s',texte:'ENSEMBLE',coul:'#3a0a0a',w:2,h:.5});
  c.deco({modele:'bureau',x:14,z:1.2,col:true}); c.interactif({id:'radio',x:14,y:.93,z:1.2,modele:'radio',texte:'Allumer la radio',action:(E,j)=>{ E.son('radio',14,1.2,1); E.sousTitre('… ici Saint-Aubert… surtout… ne descendez pas…','Radio',5); }});
  c.deco({modele:'chaise',x:12,z:1,rot:.4}); c.deco({modele:'chaise',x:16,z:0,rot:-.8}); c.deco({modele:'cadre',x:18.8,y:1.2,z:1,rot:PI/2,param:{raye:1}});
  c.fige({x:19,z:-3.2,rot:-PI/2,flag:'figes'}); c.declencheur({id:'t_est',x:9,z:-4.2,w:3,d:2.4,quand:(E,j)=>{ E.flag('figes',1); E.sousTitre('… ne le quitte pas des yeux…','???',4); }});
  /* le palier derrière la grille : l'escalier du sous-sol */
  c.salle(-3,4,6,6,{sol:'beton',mur:'beton',ouvertures:[{cote:'s',a:3,l:2.5,h:2.7}],lumiere:{coul:'#ff5040',clig:.5,int:.8}});
  c.interactif({id:'escalier',x:0,y:1,z:9,w:2,hh:2,d:1,texte:'Descendre au sous-sol',action:(E)=>{ if(ZONES.soussol&&!ZONES.soussol.demo) return; E.message(null,'Vous descendez dans le noir… (fin de la démo)','#9be7b0'); E.victoire(); }});
  c.deco({modele:'caisse',x:2,z:6,col:true});
  c.patrouille([[0,-6],[-6,-8],[6,-8],[0,2],[-14,-3],[-13,-7],[-13,1],[14,-3],[14,2],[-18,-3],[18,-3]]);
  c.depart(0,-8.6,PI); c.repere('hall',0,-6,PI); c.repere('infirmerie',-13,-6,0); c.repere('vestiaire',-13,0,PI); c.repere('attente',14,1,PI); c.repere('palier',0,6,PI);
  /* les énigmes */
  c.enigme({id:'registre',nom:'L’armoire de l’infirmerie',sceau:'A',etat:{essais:0},solution:()=>code,
   interagir(E,j,cible,a){ if(a.v==null) return; if(String(a.v)===code){ E.etat.ok=1; E.son('bon',-9.7,-8); E.message(null,'L’armoire s’ouvre. Derrière les flacons, un sceau de cire rouge… qui se brise.','#ffd166'); E.donner(j,'seringue'); }
    else { E.etat.essais++; E.refuser(j,'Le clavier bipe sèchement. Mauvais code.'); E.bruit(-9.7,-8,9); if(E.etat.essais%3===0) E.hallucination(j,'chuchote'); } }, resolue:e=>!!e.ok});
  c.enigme({id:'leviers',nom:'Les deux leviers',sceau:'B',etat:{t:0,ok:0},solution:()=>'tenir les deux leviers en même temps 1,5 s',
   avancer(E,dt){ if(E.etat.ok) return; const g=E.tenants('levier_g').length, d=E.tenants('levier_d').length; if(g&&d){ E.etat.t=+(E.etat.t+dt).toFixed(3); if(E.etat.t>=1.5){ E.etat.ok=1; E.son('gong',14,4); E.message(null,'Un déclic dans le mur… un sceau se brise quelque part.','#ffd166'); } } else E.etat.t=0; },
   interagir(E,j){ E.message(j,'Le levier est lourd. Il faut le maintenir (E)…'); },
   resolue:e=>!!e.ok,
   aideBot(E,bot){ const g=E.tenants('levier_g').filter(x=>!x.bot).length, d=E.tenants('levier_d').filter(x=>!x.bot).length; if(g&&!d) return {tenir:'levier_d'}; if(d&&!g) return {tenir:'levier_g'}; if(E.joueurs().some(x=>!x.bot&&E.dans(x,9,-1.8,10,6))) return {dire:'Ces deux leviers… tiens-en un, je prends l’autre.'}; return null; },
   rendu(etat,R){ for(const id of ['levier_g','levier_d']){ const o=R.obj(id); const it=R.M.inter.find(q=>q.id===id); const tenu=R.joueurs().some(j=>j.tient===it.i); if(o?.userData.bras){ const b=o.userData.bras; b.rotation.x+=((tenu||etat.ok?-.7:.6)-b.rotation.x)*.15; } } }});
  c.enigme({id:'courant',nom:'Le courant',sceau:'C',etat:{},solution:()=>'fusible (vestiaire) dans le boîtier du hall',
   interagir(E,j,cible,a){ if(E.etat.ok) { E.message(j,'Le boîtier ronronne.'); return; } if(a.it==='fusible'){ E.retirer(j,'fusible'); E.etat.ok=1; E.flag('courant',1); E.son('courant',7.8,1.5); }
    else if(E.a(j,'fusible')) E.message(j,'Prends le fusible en main (molette ou 1-9), puis E.'); else E.refuser(j,'Le boîtier électrique. Un fusible manque.'); }, resolue:e=>!!e.ok});
 },
 demarrer(E){ E.objectif('Trouvez comment briser les trois sceaux de la grille'); E.apres(18,E2=>{ E2.docteur.activer(true); E2.sousTitre('Des pas lourds… quelque part dans les couloirs.','',4); }); E.apres(75,E2=>E2.flag('souffle',1)); },
 avancer(E){ if(E.sceaux()===3&&!E.flag('grille_vue')){ E.flag('grille_vue',1); E.objectif('La grille est ouverte : descendez au sous-sol'); } }};

/* ---------- Pour les tests ---------- */
Object.assign(JEUX[K],{vu:()=>({W,V,R,M:V?carte(V.cle):null,PV}),_reprise:()=>{ const h=paquet(), st=JSON.parse(JSON.stringify(W.st)), av={t:W.t,doc:[W.doc.x,W.doc.z,W.doc.et],j:W.ids.map(i=>[W.j[i].x,W.j[i].z,W.j[i].pv]),r:Object.keys(W.st.r)}; W=null; reprendre(S.e,h,st); return {av,ap:{t:W.t,doc:[W.doc.x,W.doc.z,W.doc.et],j:W.ids.map(i=>[W.j[i].x,W.j[i].z,W.j[i].pv]),r:Object.keys(W.st.r)},taille:JSON.stringify(h).length}; },essai:s=>{ if(W) for(let r=s;r>0;r-=.05) avancer(.05); },carte,PAV});
})();
