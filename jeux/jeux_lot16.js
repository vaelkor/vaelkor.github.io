'use strict';
// Lot 16 : 20 jeux « Clavier et frappe rapide » (clés b6…). Tout est dans une fonction auto-appelée : aucune variable globale.
(()=>{
/* ---------- Outils ---------- */
const R=(g,k)=>{ let x=((g%2147483646)+k*7919)%2147483646+1; for(let i=0;i<3;i++) x=(x*48271)%2147483647; return x/2147483647; }; // même graine = même suite pour tous
const pick=(l,u)=>l[Math.floor(u*l.length)%l.length];
const melG=(g,l)=>{ l=[...l]; for(let i=l.length-1;i>0;i--){ const j=Math.floor(R(g,i+101)*(i+1)); [l[i],l[j]]=[l[j],l[i]]; } return l; };
const plat=t=>String(t??'').replace(/œ/g,'oe').replace(/Œ/g,'OE').replace(/æ/g,'ae').replace(/Æ/g,'AE').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[’‘`´]/g,"'");
const net=t=>plat(t).toLowerCase().replace(/[^a-z0-9]/g,'');
const motsDe=t=>plat(t).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const propre6=(x,n)=>String(x??'').replace(/\s+/g,' ').trim().slice(0,n);
const sec=ms=>(ms/1000).toFixed(1).replace('.',',')+' s';
const bo=(v,a,b)=>Math.max(a,Math.min(b,v));
const pl=(n,m)=>n+' '+m+(n>1?'s':'');
const manche=(e,n)=>`<p class="centre">Manche ${e.i+1} sur ${n}</p>`;
const L6=()=>locJ('b6'+S.jeu+S.pas);
const zone=(ph='Tape ici…')=>`<input id="b6in" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="${ph}" aria-label="${ph}" style="font-size:1.35rem">`;
const saisie6=(t,max=120)=>`<form class="ligne" data-f="1"><input id="rep" maxlength="${max}" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="send" placeholder="${t}" aria-label="${t}"><button class="pri">OK</button></form>`;
/* Combien de caractères du début sont justes (sans tenir compte des accents ni des majuscules) */
const debut=(cible,x)=>{ const a=plat(x).toLowerCase(), b=plat(cible).toLowerCase(); let n=0; while(n<a.length&&n<b.length&&a[n]===b[n]) n++; return n; };
const montre=(cible,x)=>{ const n=debut(cible,x||''), err=n<plat(x||'').length; return `<b>${esc(cible.slice(0,n))}</b>${err?`<u>${esc(cible.slice(n,n+1))}</u>${esc(cible.slice(n+1))}`:esc(cible.slice(n))}`; };
const brouille=s=>{ const a=[...String(s)]; if(a.length<2) return s+'x'; const i=hasard(a.length-1); if(Math.random()<.5) [a[i],a[i+1]]=[a[i+1],a[i]]; else a.splice(i,1); return a.join(''); };
const vider=()=>{ const i=document.getElementById('b6in'); if(i) i.value=''; };

/* ---------- Banques ---------- */
const MOTS6=['abeille','avion','ananas','arbre','armoire','assiette','baleine','ballon','banane','bateau','biscuit','bougie','bouteille','brosse','cactus','camion','canard','carotte','cerise','chaise','chameau','chapeau','chaussette','chocolat','citron','clavier','cochon','coussin','crayon','croissant','dauphin','dragon','drapeau','écureuil','éléphant','échelle','enveloppe','escargot','étoile','fantôme','fenêtre','fourchette','fromage','fusée','gâteau','girafe','glace','gorille','guitare','hamster','hibou','horloge','hamac','igloo','iguane','imprimante','jardin','jongleur','journal','jambon','kangourou','kayak','ketchup','kiwi','koala','lampe','lapin','licorne','livre','loup','lunettes','mouton','marteau','montagne','moustache','nuage','navet','nougat','narval','orange','ordinateur','oreiller','otarie','ours','panda','parapluie','pantalon','papillon','perroquet','piano','pingouin','pizza','poisson','pomme','poubelle','quille','quiche','radis','raquette','renard','requin','robot','salade','sandwich','sapin','serpent','sorcier','soupe','table','tambour','tapis','tomate','tortue','trottinette','tracteur','valise','vampire','vache','vélo','volcan','wagon','wapiti','xylophone','yaourt','yoyo','zèbre','zombie','cornichon','crocodile','fraise','framboise','grenouille','moustique','pyjama','saucisse','tartine','tournevis','lasagne','pastèque','citrouille','chaton','chouette','coccinelle','dinosaure','gaufre','hérisson','limace','manchot','nounours','olive','patate','raclette','sardine','toboggan','usine','univers','uniforme','vinaigre','yéti','zigzag','écharpe','éponge','éclair','école','énigme'];
const COURTS6=['chat','chien','lune','pomme','sucre','pluie','neige','table','porte','livre','fleur','pain','lait','ours','loup','vache','poule','train','avion','sable','plage','roue','tigre','zèbre','robot','pizza','frite','glace','soupe','momie','ninja','pirate','radis','salon','tapis','balai','bulle','cadre','danse','farine','gomme','hibou','igloo','jouet','kiwi','lapin','melon','nuage','olive','panda','quiche','renard','singe','tomate','usine','valse','wagon','yoyo','biche','crabe','dodo','fusée','galet','hache','jupe','koala','limace','mouche','noix','orage','prune','râteau','sirop','tasse','vague','zoo'];
const LONGS6=['chocolat','parapluie','crocodile','papillon','ordinateur','trottinette','kangourou','pingouin','perroquet','dinosaure','citrouille','grenouille','hippopotame','coccinelle','fourchette','enveloppe','xylophone','escargot','moustache','croissant','pantalon','tracteur','cornichon','mayonnaise','framboise','toboggan','imprimante','dentifrice','bouteille','chaussette','montagne','hérisson','licorne','raclette','tournevis','saucisse','moustique','écureuil','éléphant','horloge','guitare','aspirateur','télévision','baignoire','calculatrice','champignon','sandwich','trampoline','marionnette'];
const EXTRA6=['xénon','xérès','yacht','yack','western','kebab','karaté','judo','ukulélé','quartier','quinoa','hélicoptère','huître','tulipe','épée','été','ail','abricot','gilet','noisette','ruban','sirène','tonnerre','violon','miel','fil','sel','bol','nez','riz','gaz','thé','lit','mur','sac','ski','zoo','yeux','œuf','oignon','sœur','genou','cheval','tunnel','hôpital','oiseau','carton','fusil','lilas','radar','rideau','robe','rire','soleil','tasse','vent'];
const DICO6=new Set([...MOTS6,...COURTS6,...LONGS6,...EXTRA6].map(net));
const PARLETTRE=[...new Set([...MOTS6,...COURTS6,...LONGS6,...EXTRA6])].reduce((o,w)=>((o[net(w)[0]]??=[]).push(w),o),{});
const PHR6=['Le chat dort sur le clavier.','Mon frigo fait du karaoké la nuit.','Une poule a volé mon vélo.','Le wifi tombe toujours au pire moment.','Trois pizzas pour deux, c’est logique.','Mon chien parle mieux que moi.','La licorne a raté son bus.','Il pleut des frites sur la ville.','Ne marche pas sur mes chaussettes.','Le pingouin porte des lunettes.','Ma tortue fait du roller.','Le robot a peur des aspirateurs.','Ce gâteau chante quand on le coupe.','Ma grand-mère joue mieux que toi.','Le fantôme a perdu son drap.','On mange des crêpes au petit matin.','La girafe cherche ses clés.','Mon téléphone a besoin de vacances.','Le dragon éternue des confettis.','Un hamster pilote la fusée.','Le prof a oublié son pantalon.','Les escargots font la course.','Mon oreiller ronfle plus que moi.','La lune a mis son pyjama.','Un requin vend des glaces.','Le cactus veut un câlin.','Ma soupe est devenue bleue.','Le zèbre a perdu ses rayures.','Mon voisin danse avec son balai.','Le clavier a mangé la lettre Q.','Une vache fait du surf en Bretagne.','Les chaussettes disparaissent seules.','Le hibou révise ses leçons.','Mon crayon refuse d’écrire.','La pastèque roule vers la mer.','Un koala dort dans mon sac.','Le canapé a avalé la télécommande.','Mon poisson rouge fait la tête.','La banane a glissé sur un humain.','Le yaourt complote contre moi.'];
const EXPR6=['Bonne nuit les copains','La pizza est froide','Je veux un câlin','Qui a mangé le gâteau','Mon chat est un ninja','Range ta chambre','Le bus est en retard','Vive les vacances','J’ai perdu ma chaussette','Le roi des patates','On se voit demain','Pas de devoirs ce soir','Il fait trop chaud','Mon frère ronfle','Le lapin court vite','Passe-moi le sel','Je suis en pyjama','Où sont mes clés','Le dragon dort','Encore cinq minutes','Danse avec les poules','La glace a fondu','Ton sac est ouvert','Allez on joue','Le wifi est mort','Une banane volante','Les frites sont cuites','Mon vélo est rouge','La nuit est longue','Silence on tourne','Qui veut des crêpes','Ferme la fenêtre','Le loup a faim','Rendez-vous au parc','Mon robot chante','Trop fort ce jeu'];
const EMO6=[['🍕','pizza'],['🐘','éléphant'],['🚀','fusée'],['🌋','volcan'],['🐧','pingouin','manchot'],['🦒','girafe'],['🍌','banane'],['🎸','guitare'],['🦈','requin'],['🏰','château'],['👓','lunettes'],['🎄','sapin'],['🐌','escargot'],['✈️','avion'],['🎂','gâteau'],['👑','couronne'],['🌵','cactus'],['🐊','crocodile'],['🍟','frites','frite'],['🦋','papillon'],['⏰','réveil'],['🐍','serpent'],['🧦','chaussette','chaussettes'],['🔑','clé','clef'],['🦖','dinosaure','dino','tyrannosaure'],['⭐','étoile'],['🐙','pieuvre','poulpe'],['🍓','fraise'],['🥕','carotte'],['🍋','citron'],['🐢','tortue'],['🦉','hibou','chouette'],['🐸','grenouille'],['🚲','vélo','bicyclette'],['☂️','parapluie'],['🎈','ballon'],['🕯️','bougie'],['🧀','fromage'],['🍩','donut','beignet'],['🐝','abeille'],['🦊','renard'],['🐼','panda'],['🌈','arc-en-ciel'],['🍉','pastèque'],['🥐','croissant'],['🎹','piano','clavier'],['🐑','mouton','brebis'],['🦀','crabe'],['🍄','champignon'],['🐔','poule'],['🌙','lune'],['💡','ampoule'],['🐰','lapin'],['🧲','aimant'],['🥚','œuf'],['🍔','hamburger','burger'],['🐷','cochon']];
const TEXTO6=['Je suis en retard, garde-moi une part de pizza s’il te plaît','Est-ce que tu peux me rappeler quand tu as fini tes devoirs','Pourquoi tu ne réponds jamais quand je t’envoie un message','Je crois que j’ai oublié mes clés à l’intérieur de la maison','Demain on se retrouve devant le cinéma à quatorze heures','Ma mère dit que je dois rentrer avant le dîner ce soir','J’ai vu un chien qui ressemblait exactement à notre prof','Tu viens à la fête samedi ou tu restes encore chez toi','Je n’ai plus de batterie, je t’appelle quand je rentre','Quelqu’un a mangé tous les gâteaux et ce n’est pas moi','Je suis coincé dans le bus, il y a des bouchons partout','Est-ce que tu as compris quelque chose au cours de maths','Mon chat vient de faire tomber mon téléphone dans l’évier','On joue ce soir ? Je vous attends tous dans le salon','J’ai trop faim, quelqu’un veut partager des frites avec moi','Rappelle-moi de ne plus jamais manger de piment avant de dormir','Je ne trouve plus mes chaussures, tu les as vues quelque part','Le prof a annulé le contrôle, c’est le plus beau jour de ma vie','Il pleut tellement que mon parapluie est parti tout seul','Ce soir c’est pizza, film et dodo, ne me dérangez pas','Ta sœur a encore pris ma veste sans me demander la permission','Je t’envoie la photo dès que mon téléphone arrête de planter','Tu peux m’acheter du pain en rentrant s’il te plaît, merci','Je suis devant chez toi depuis dix minutes, ouvre la porte','Le bus est parti sans moi, je vais arriver très en retard','Je viens de voir le dernier épisode et je suis sous le choc','Qui a laissé le lait hors du frigo toute la nuit encore','On se retrouve à la piscine demain matin vers dix heures','J’ai gagné la partie, vous me devez tous une crêpe','Mon réveil n’a pas sonné, dites au prof que je suis malade'];
const COOP6=['la pizza du lundi','un chat sur le toit','le robot danse','trois crêpes au sucre','vive la nuit blanche','on gagne ensemble','le loup et la lune','une glace à la vanille','mon vélo est rapide','les frites sont chaudes','un dragon tout mignon','le bus de minuit','la plage en hiver','un hibou dans la nuit','la cabane secrète','le gâteau au chocolat','deux pandas qui dorment','la soupe aux cailloux','un pingouin en short','le roi des chaussettes','la fusée de papier','le clavier magique','une tortue pressée','le jardin de mamie','un yaourt géant','le zèbre du zoo','des bulles partout','un ninja en pyjama','le pirate du canapé','une banane qui rit'];
const DEPART6=['Hier','Ce matin','Mon chat','Un jour','Le prof','Ma voisine','Un pirate','Le robot','Cette nuit','Mon cousin'];

/* ---------- Nombres en toutes lettres (v : 0 = France, 1 = Belgique, 2 = Suisse) ---------- */
const UN6=['zéro','un','deux','trois','quatre','cinq','six','sept','huit','neuf','dix','onze','douze','treize','quatorze','quinze','seize'];
function dizaines(n,v){ if(n<=16) return UN6[n]; if(n<20) return 'dix-'+UN6[n-10]; const d=Math.floor(n/10), u=n%10;
 if(!v&&(d===7||d===9)) return (d===7?'soixante':'quatre-vingt')+(n===71?' et ':'-')+dizaines(n-(d===7?60:80),v);
 if(d===8&&v<2) return u?'quatre-vingt-'+UN6[u]:'quatre-vingts';
 const D=['','','vingt','trente','quarante','cinquante','soixante','septante','huitante','nonante'][d]; return u===0?D:u===1?D+' et un':D+'-'+UN6[u]; }
function centaines(n,v){ const c=Math.floor(n/100), r=n%100; let s=c?(c>1?UN6[c]+(r?' cent':' cents'):'cent'):''; if(r) s+=(s?' ':'')+dizaines(r,v); return s; }
function nombreFr(n,v=0){ if(!n) return 'zéro'; const m=Math.floor(n/1000), r=n%1000; return [m?(m>1?UN6[m]+' ':'')+'mille':'',r?centaines(r,v):''].filter(Boolean).join(' '); }
const PIEGES_N=[17,18,19,21,31,41,51,61,70,71,72,75,77,79,80,81,85,88,90,91,96,99];

/* ---------- Mots de passe et bouts de code ---------- */
const MAJ6='ABCDEFGHJKMNPQRSTUVWXYZ', MIN6='abcdefghjkmnpqrstuvwxyz', CHI6='23456789', SYM6='#!?@%&*+=-_$';
const unDe=s=>s[hasard(s.length)];
function motDePasse(n){ const l=[unDe(MAJ6),unDe(MIN6),unDe(CHI6),unDe(SYM6)]; while(l.length<n) l.push(unDe(auPif([MAJ6,MIN6,MIN6,CHI6,SYM6]))); return melange(l).join(''); }
function boutDeCode(){ const v=unDe('abcdxyz'), w=unDe('mnpqrst'), d=2+hasard(8), d2=2+hasard(8);
 return auPif([`${v}=${d}*(${w}+${d2});`,`si(${v}<${d}){${w}--;}`,`#${[...Array(6)].map(()=>unDe('0123456789ABCDEF')).join('')}`,`${v}[${d}]+=${w}%${d2};`,`tant(${v}>=${d}){${v}-=${d2};}`,`${unDe(MAJ6)}${d}-${d2}${unDe(MIN6)}@${hasard(90)+10}`]); }

/* ---------- Abréviations du robot (Texto) ---------- */
const ABR6=[['s\'il te plaît','stp'],['quelqu\'un','qqn'],['quelque chose','qqch'],['pourquoi','pk'],['aujourd\'hui','ajd'],['beaucoup','bcp'],['toujours','tjr'],['maintenant','mtn'],['demain','2m1'],['est-ce que','esk'],['je suis','jsui'],['c\'est','c'],['quand','qd'],['rien','ri1'],['bien','bi1'],['quoi','koi'],['merci','mrc'],['vous','vs'],['nous','ns'],['tout','tt'],['tous','ts'],['avec','avc'],['pour','pr'],['dans','ds'],['mais','mé'],['que','ke'],['qui','ki'],['les','lé'],['des','dé'],['et','&'],['ce soir','ce soar']];
function abrege(t,n){ let s=' '+plat(t).toLowerCase().replace(/[?!.,]/g,' ')+' '; for(const [a,b] of ABR6) s=s.split(' '+plat(a)+' ').join(' '+b+' ');
 s=s.trim().split(/\s+/).map(w=>w.length>4?w[0]+w.slice(1).replace(/[aeiouy]/g,''):w).join(' '); return s.slice(0,n).trim(); }

/* =====================================================================
   Jeux « chacun sur son écran » : on tape en local, puis on envoie son score à l'hôte.
   o.tape(e,L,valeur,t,finir) : réagit à la frappe (renvoie une chaîne pour remplacer le champ).
   o.tic(e,L,t,finir) : appelé 10 fois par seconde. o.touche(e,L,v,t,finir) : boutons data-l.
   ===================================================================== */
const solo=o=>{ const n=o.manches||3, m=o.mieux||1, vaut=o.vaut||(s=>s>0), D=o.duree;
 return {ico:o.ico,nom:o.nom,txt:o.txt,b6s:o,
  finir(L,s){ if(L.fini) return; L.fini=1; L.s=bo(Math.round(s)||0,o.min,o.max); agir({s:L.s}); },
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.g=1+hasard(2e9); phase('pret',3000); },
  action(e,p,a){ if(S.p==='go'&&e.r[p]===undefined&&Number.isFinite(a.s)&&a.s>=o.min&&a.s<=o.max){ e.r[p]=Math.round(a.s); if(tous(e.r)) this.res(e); } },
  res(e){ const l=Object.entries(e.r).filter(x=>vaut(x[1])).sort((a,b)=>(b[1]-a[1])*m); l.forEach(([p,s])=>gagner(p,place[Math.min(3,l.findIndex(x=>x[1]===s))])); phase('res',4500); },
  fin(e){ if(S.p==='pret') phase('go',D+2500); else if(S.p==='go') this.res(e); else if(++e.i<n) this.tour(e); else terminer(); },
  classement(e){ return S.ordre.filter(i=>e.r[i]!==undefined).sort((x,y)=>(vaut(e.r[y])-vaut(e.r[x]))||(e.r[y]-e.r[x])*m).map((i,k)=>rang((k||!vaut(e.r[i])?'':'🏆 ')+nom(i),o.dire(e.r[i]))).join('')||'<h2 class="centre">Personne n’a fini !</h2>'; },
  vue(e){ const a=manche(e,n);
   if(S.p==='pret') return {a,b:`<div class="gros centre">${o.ico}</div><h2 class="centre">${o.aide}</h2>`};
   if(S.p==='res') return {a,b:`<div class="carte">${this.classement(e)}</div>`};
   if(S.p!=='go') return {a};
   const L=L6(); if(L.t0===undefined){ L.t0=performance.now(); L.s=0; L.x=''; o.prep?.(e,L); }
   if(e.r[moi]!==undefined||L.fini) return {a,b:`<h2 class="centre">${o.dire(e.r[moi]??L.s)}</h2>${attente(e)}`};
   const t=performance.now()-L.t0; return {a,...o.vue(e,L,t,Math.max(0,Math.ceil((D-t)/1000)))}; },
  b6tape(e,inp){ if(S.p!=='go'||!o.tape) return; const L=L6(); if(L.fini||L.t0===undefined||e.r[moi]!==undefined) return; L.x=inp.value; const r=o.tape(e,L,inp.value,performance.now()-L.t0,s=>this.finir(L,s)); if(typeof r==='string'){ inp.value=r; L.x=r; } },
  b6tic(e){ if(S.p!=='go') return; const L=L6(); if(L.fini||L.t0===undefined||e.r[moi]!==undefined) return; const t=performance.now()-L.t0; if(t>=D) return this.finir(L,o.bout?o.bout(e,L):L.s); o.tic?.(e,L,t,s=>this.finir(L,s)); },
  b6entree(e){ this.touche(e,'entree',L6()); },
  touche(e,v,L){ if(S.p!=='go'||!o.touche||L.k!=='b6'+S.jeu+S.pas||L.fini||L.t0===undefined||e.r[moi]!==undefined) return; o.touche(e,L,String(v),performance.now()-L.t0,s=>this.finir(L,s)); }};
};
/* Le robot d'un jeu solo : il annonce un score crédible au bout d'un moment */
const soloR=(T,f)=>(e,c,t)=>{ if(S.p!=='go'||!libreR(e)) return; c.v??=f(e); c.T??=typeof T==='function'?T(c.v):T; if(t>c.T) return {s:c.v}; };

/* =====================================================================
   Courses à réponse écrite, vérifiées par l'hôte. o.gen(e) fabrique e.c (données simples),
   o.ok(c,x) dit si c'est juste, o.sol(c) la bonne réponse (pour le robot), o.q(c,fini) l'affichage.
   ===================================================================== */
const course6=o=>({ico:o.ico,nom:o.nom,txt:o.txt,sol:o.sol,
 init(e){ e.i=0; o.debut?.(e); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.x={}; e.t={}; e.c=o.gen(e); if(o.voir) phase('voir',o.voir(e)); else if(o.attente) phase('attente',o.attente(e)); else phase('q',o.duree); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||typeof a.x!=='string'||!a.x.trim()) return; const x=a.x.slice(0,600).trim();
  if(o.score){ const v=Math.round(o.score(e,x)); e.r[p]=v; e.t[p]=x.slice(0,90); if(v>0) gagner(p,v); }
  else if(o.ok(e.c,x)){ const k=Object.values(e.r).length; e.r[p]=o.place?place[Math.min(3,k)]:Math.round(30+70*Math.max(0,S.fin-Date.now())/o.duree)+(k?0:20); gagner(p,e.r[p]); }
  else { e.x[p]=(e.x[p]||0)+1; return; }
  if(tous(e.r)) phase('rep',o.pause||4500); },
 fin(e){ if(S.p==='voir'||S.p==='attente') phase('q',o.duree); else if(S.p==='q') phase('rep',o.pause||4500); else if(++e.i<o.n) this.tour(e); else terminer(); },
 vue(e){ const a=manche(e,o.n), c=e.c;
  if(S.p==='voir') return {a,b:o.voirV(c)};
  if(S.p==='attente') return {a,b:`<div class="gros centre">${o.ico}</div><h2 class="centre">${o.consigne||'Prêt ? Ça tombe dans un instant… 👀'}</h2>`};
  const r=S.p==='rep', m=e.r[moi], v={a,b:o.q(c,r)};
  if(r){ v.d=`<div class="carte">${o.rep?`<p class="centre">Réponse : <b>${o.rep(c)}</b></p>`:''}${S.ordre.filter(i=>!S.j[i].abs||e.r[i]!==undefined).map(i=>rang(nom(i)+(o.score&&e.t[i]?' : '+esc(e.t[i]):''),e.r[i]>0?'✅ +'+(+e.r[i]):e.r[i]===0?'❌ +0':'—')).join('')}</div>`; return v; }
  if(m===undefined){ v.o=saisie6(o.aide,o.max||120); if(e.x[moi]) v.f=`<p class="centre">❌ Pas tout à fait… (${+e.x[moi]}) Réessaie !</p>`; }
  else v.o=`<h2 class="centre">${m>0?'✅ Bravo ! +'+(+m):'📨 Réponse envoyée'}</h2>`;
  const ok=S.ordre.filter(i=>e.r[i]>0); v.d=!o.score&&ok.length?`<p class="centre">✅ ${ok.map(nom).join(', ')}</p>`:attente(e); return v; }});
/* Le robot d'une course : il hésite, se trompe parfois, puis tape la bonne réponse */
const courseR=(k,p,t0,dt)=>(e,c,t)=>{ if(S.p!=='q'||!libreR(e)) return; c.a??=t0+hasard(dt); c.ok??=chance(p); if(t<c.a) return; c.a=t+3500+hasard(4000); const s=JEUX[k].sol(e.c); if(c.ok) return {x:s}; c.ok=chance(p); return {x:brouille(s)}; };

const casse6=(t,s)=>[...t].map((ch,i)=>R(s,i)<.5?ch.toUpperCase():ch.toLowerCase()).join('');
const sqv=w=>net(w).replace(/[aeiouy]/g,'');
const motFile=(e,k)=>pick(MOTS6,R(e.g,k)), lap=k=>Math.max(1700,5200-k*170);
/* Ressemblance entre deux textes (distance d'édition), de 0 à 1 */
const pareil=(cible,x)=>{ const a=plat(cible).toLowerCase().replace(/\s+/g,' ').trim(), b=plat(x).toLowerCase().replace(/\s+/g,' ').trim().slice(0,200); if(!b) return 0;
 let l=[...Array(b.length+1).keys()]; for(let i=1;i<=a.length;i++){ const n=[i]; for(let j=1;j<=b.length;j++) n[j]=Math.min(l[j]+1,n[j-1]+1,l[j-1]+(a[i-1]===b[j-1]?0:1)); l=n; }
 return Math.max(0,1-l[b.length]/Math.max(a.length,1)); };
const noteAveugle=(p,x,t)=>{ const j=Math.round(pareil(p,x)*100); return j*100+(j>=50?bo(Math.floor((40000-t)/1000),0,40):0); };
const lettresFou=(e,k)=>melG(e.g+k*31,'abcdefghijklmnopqrstuvwxyz'.split(''));

/* =====================================================================
   Les jeux
   ===================================================================== */
const ench=solo({ico:'💰',nom:'L’enchère du clavier',txt:'Parie sur ton nombre de mots… puis tiens ta promesse',aide:'Tape un max de mots en 20 secondes. Atteins ta mise !',manches:2,duree:20000,min:0,max:60,dire:s=>pl(s,'mot'),
 prep(e,L){ L.w=0; },
 tape(e,L,x){ const w=pick(COURTS6,R(e.g,L.w)); if(net(x)===net(w)){ L.s++; L.w++; return ''; } },
 vue(e,L,t,r){ const w=pick(COURTS6,R(e.g,L.w)); return {b:`<p class="centre">🎯 Ta mise : <b>${+(e.m[moi]||0)}</b> · tapés : <b>${L.s}</b> · ⏱ ${r} s</p><div class="carte centre phrase" style="font-size:2rem">${montre(w,L.x)}</div>`,o:zone('Tape le mot…')}; }});

Object.assign(JEUX,{
 /* 1 */
 b6defile:solo({ico:'🏃',nom:'Le mot qui file',txt:'Tape chaque mot avant qu’il s’échappe : 3 vies',aide:'Les mots traversent l’écran, de plus en plus vite. Tape-les avant qu’ils sortent !',manches:2,duree:45000,min:0,max:90,dire:s=>pl(s,'mot'),
  prep(e,L){ L.w=0; L.d=0; L.v=3; },
  tape(e,L,x,t){ if(net(x)===net(motFile(e,L.w))){ L.s++; L.w++; L.d=t; return ''; } },
  tic(e,L,t,f){ if(t-L.d>lap(L.w)){ L.v--; L.w++; L.d=t; L.x=''; vider(); if(L.v<=0) f(L.s); } },
  vue(e,L,t,r){ const w=motFile(e,L.w), p=bo((t-L.d)/lap(L.w),0,1), q=((1-p)*100).toFixed(1);
   return {b:`<p class="centre">${'❤️'.repeat(Math.max(0,L.v))}${'🖤'.repeat(3-Math.max(0,L.v))} · ${pl(L.s,'mot')} · ⏱ ${r} s</p><div class="carte" style="position:relative;height:4.4rem;overflow:hidden;padding:0"><span class="phrase" style="position:absolute;top:1rem;white-space:nowrap;left:${q}%;transform:translateX(-${q}%);font-size:1.9rem;font-weight:700">${montre(w,L.x)}</span></div>`,o:zone('Tape le mot…')}; }}),
 /* 2 */
 b6envers:course6({ico:'🔄',nom:'Phrase à l’envers',txt:'La phrase est écrite à l’envers : remets-la à l’endroit',n:6,duree:35000,aide:'La phrase à l’endroit…',max:80,
  debut(e){ e.q=tirerNeuf('B6ENVERS',EXPR6.length,6); }, gen:e=>({k:e.q[e.i]}),
  q:c=>`<div class="carte centre phrase" style="font-size:1.6rem">${esc([...EXPR6[c.k]].reverse().join(''))}</div><p class="centre">🔄 Lis de droite à gauche, puis tape-la dans le bon sens</p>`,
  ok:(c,x)=>net(x)===net(EXPR6[c.k]), sol:c=>EXPR6[c.k], rep:c=>esc(EXPR6[c.k])}),
 /* 3 */
 b6relais:{ico:'🏁',nom:'Relais de frappe',txt:'Rouges contre bleus : chaque mot tapé fait avancer ton équipe',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ const a=melange(actifs()); if(a.length<2) return terminer(); e.eq={}; a.forEach((p,k)=>e.eq[p]=k%2); e.n={}; e.tt={}; e.g=1+hasard(2e9); const t=[0,1].map(k=>a.filter(p=>e.eq[p]===k).length); e.but=t.map(x=>7*x); e.gagne=-1; phase('pret',4000); },
  tot(e,k){ return Object.keys(e.eq).filter(p=>e.eq[p]===k).reduce((s,p)=>s+(e.n[p]||0),0); },
  action(e,p,a){ if(S.p!=='go'||e.eq[p]===undefined||a.m!==1||Date.now()-(e.tt[p]||0)<300) return; e.tt[p]=Date.now(); e.n[p]=(e.n[p]||0)+1; const k=e.eq[p]; if(this.tot(e,k)>=e.but[k]) this.res(e,k); },
  res(e,k){ if(k===undefined){ const r=[0,1].map(q=>this.tot(e,q)/e.but[q]); k=r[0]===r[1]?-1:r[0]>r[1]?0:1; } e.gagne=k; for(const p in e.eq){ if(e.eq[p]===k) gagner(p,60); gagner(p,3*(e.n[p]||0)); } phase('res',6000); },
  fin(e){ if(S.p==='pret') phase('go',70000); else if(S.p==='go') this.res(e); else if(++e.i<2) this.tour(e); else terminer(); },
  mot(e,k){ return pick(COURTS6,R(e.g+S.ordre.indexOf(moi)*7777,k)); },
  barres(e){ return [0,1].map(k=>{ const t=this.tot(e,k); return `<p>${k?'🔵':'🔴'} ${Object.keys(e.eq).filter(p=>e.eq[p]===k).map(nom).join(', ')} : <b>${t}/${e.but[k]}</b></p><div class="barre"><i style="width:${bo(t/e.but[k]*100,0,100)}%;background:${k?'#3b82f6':'#ef4444'}"></i></div>`; }).join(''); },
  vue(e){ const a=manche(e,2), eq=e.eq[moi], moiEq=eq===undefined?'<p class="centre">Tu regardes cette manche.</p>':`<h2 class="centre">Ton équipe : ${eq?'🔵 les Bleus':'🔴 les Rouges'}</h2>`;
   if(S.p==='pret') return {a,b:moiEq+'<p class="centre">Tape les mots qui s’affichent, le plus vite possible. La première équipe au bout gagne !</p>',c:`<div class="carte">${this.barres(e)}</div>`};
   if(S.p==='res') return {a,b:`<h2 class="centre">${e.gagne<0?'Égalité parfaite !':e.gagne?'🔵 Les Bleus gagnent !':'🔴 Les Rouges gagnent !'}</h2>`,c:`<div class="carte">${this.barres(e)}${S.ordre.filter(p=>e.eq[p]!==undefined).map(p=>rang(nom(p),pl(e.n[p]||0,'mot'))).join('')}</div>`};
   if(eq===undefined) return {a,b:moiEq,c:`<div class="carte">${this.barres(e)}</div>`};
   const L=L6(); L.w??=0; L.x??=''; return {a,b:`${moiEq}<div class="carte centre phrase" style="font-size:2rem">${montre(this.mot(e,L.w),L.x)}</div>`,o:zone('Tape le mot…'),c:`<div class="carte">${this.barres(e)}</div>`}; },
  b6tape(e,inp){ if(S.p!=='go'||e.eq[moi]===undefined) return; const L=L6(); L.w??=0; L.x=inp.value; if(net(inp.value)===net(this.mot(e,L.w))){ L.w++; inp.value=L.x=''; agir({m:1}); } }},
 /* 4 */
 b6lettres:course6({ico:'🔢',nom:'Nombres en lettres',txt:'Écris le nombre en toutes lettres, sans faute',n:6,duree:32000,aide:'En toutes lettres…',max:120,
  gen:e=>{ const T=auPif(PIEGES_N); let n; if(e.i<1) n=T; else if(e.i<3) n=(1+hasard(9))*100+(chance(.25)?0:chance(.6)?T:hasard(100)); else n=(1+hasard(9))*1000+hasard(10)*100+(chance(.65)?T:hasard(100)); return {n}; },
  q:c=>`<div class="gros centre">${+c.n}</div><p class="centre">✍️ Écris ce nombre en toutes lettres (tirets et accents facultatifs, mais attention aux « s » !)</p>`,
  ok:(c,x)=>[0,1,2].some(v=>net(nombreFr(c.n,v))===net(x)), sol:c=>nombreFr(c.n), rep:c=>esc(nombreFr(c.n))}),
 /* 5 */
 b6sansfaute:solo({ico:'🎯',nom:'Sans faute ou rien',txt:'Recopie la phrase : une seule faute et tout s’efface',aide:'Recopie la phrase. À la moindre faute… tout s’efface !',manches:3,duree:40000,min:0,max:42000,mieux:-1,dire:s=>s>0?'⏱ '+sec(s):'💥 Pas fini',
  prep(e,L){ L.p=pick(PHR6,R(e.g,1)); L.b=0; },
  tape(e,L,x,t,f){ const n=debut(L.p,x); if(n<plat(x).length){ L.b++; return ''; } if(n>=L.p.length) f(t); },
  bout:()=>0,
  vue(e,L,t,r){ return {b:`<p class="centre">💥 Remises à zéro : <b>${L.b}</b> · ⏱ ${r} s (majuscules et accents facultatifs)</p><div class="carte phrase">${montre(L.p,L.x)}</div>`,o:zone('Recopie sans faute…')}; }}),
 /* 6 */
 b6rallonge:{ico:'🧵',nom:'La phrase à rallonge',txt:'Retape toute la phrase de mémoire et ajoute un mot. Une faute : dehors !',
  init(e){ e.v=melange(actifs()); e.t=0; e.ph=auPif(DEPART6).split(' '); e.dm=e.ph.join(' '); e.der=null; e.perdu=null; e.tape=''; phase('vu',4000); },
  cur(e){ return e.v[e.t%e.v.length]; },
  duree(e){ return Math.min(90000,12000+2200*e.ph.length); },
  action(e,p,a){ if(S.p!=='tour'||p!==this.cur(e)||typeof a.x!=='string') return; const x=a.x.slice(0,600), exp=motsDe(e.ph.join(' ')), g=motsDe(x), ch=x.trim().split(/\s+/).at(-1)||'';
   const ok=g.length>exp.length&&g.length<=exp.length+2&&exp.every((w,i)=>g[i]===w)&&net(ch)===g.slice(exp.length).join('')&&net(ch).length>=2;
   if(ok){ const w=ch.replace(/[^\p{L}\p{N}'’-]/gu,'').slice(0,24); e.ph.push(w); e.dm=w; e.der=p; gagner(p,10+2*e.ph.length); e.t=(e.t+1)%e.v.length; if(e.ph.length>=30) return this.fini(e); phase('vu',3000); }
   else this.elimine(e,p,x); },
  elimine(e,p,x){ e.perdu=p; e.tape=String(x||'').slice(0,300); const k=e.v.indexOf(p); e.v.splice(k,1); if(e.t>=e.v.length) e.t=0; if(e.v.length===1) gagner(e.v[0],40); phase('out',6000); },
  fini(e){ for(const p of e.v) gagner(p,e.v.length===1?80:50); terminer(); },
  fin(e){ if(S.p==='vu') phase('tour',this.duree(e)); else if(S.p==='tour') this.elimine(e,this.cur(e),''); else if(e.v.length<2) this.fini(e); else phase('tour',this.duree(e)); },
  vue(e){ const enJeu=S.ordre.map(i=>rang(nom(i),e.v.includes(i)?'✍️ en jeu':'💀')).join(''), cur=this.cur(e), n=e.ph.length, dehors=!e.v.includes(moi);
   if(S.p==='vu') return {a:`<div class="carte centre"><p>${e.der?nom(e.der)+' a ajouté':'La phrase commence par'}</p><div class="gros" style="font-size:2.3rem;letter-spacing:0">« ${esc(e.dm)} »</div><p>La phrase fait ${pl(n,'mot')}. Retiens-la bien !</p></div>`,d:`<div class="carte">${enJeu}</div>`};
   if(S.p==='out') return {a:`<div class="carte centre"><h2>💀 ${nom(e.perdu)} est éliminé !</h2><p>La phrase était :</p><p class="phrase">${esc(e.ph.join(' '))}</p><p>${nom(e.perdu)} a tapé : <i>${esc(e.tape)||'(rien du tout)'}</i></p></div>`,d:`<div class="carte">${enJeu}</div>`};
   if(cur===moi) return {a:`<h2 class="centre">À toi ! Retape les ${n} mots dans l’ordre, puis ajoute UN mot à la fin</h2><p class="centre">Accents et majuscules facultatifs. Une erreur et tu sors !</p>`,o:saisie6('Toute la phrase + ton mot…',600),d:`<div class="carte">${enJeu}</div>`};
   return {a:`<h2 class="centre">${nom(cur)} retape la phrase de ${pl(n,'mot')}… 🤞</h2>${dehors?`<div class="carte phrase centre">${esc(e.ph.join(' '))}</div>`:'<p class="centre">Révise-la dans ta tête, ton tour arrive !</p>'}`,d:`<div class="carte">${enJeu}</div>`}; }},
 /* 7 */
 b6emomots:solo({ico:'😺',nom:'Émojis en mots',txt:'Un émoji s’affiche : tape son nom, vite, et enchaîne',aide:'Tape le nom de chaque émoji (un seul mot, au singulier). Le plus de mots gagne !',manches:2,duree:35000,min:0,max:80,dire:s=>pl(s,'émoji'),
  prep(e,L){ L.o=melG(e.g,[...EMO6.keys()]); L.w=0; L.d=0; },
  tape(e,L,x,t){ const q=EMO6[L.o[L.w%L.o.length]]; if(q.slice(1).some(m=>net(m)===net(x))){ L.s++; L.w++; L.d=t; return ''; } },
  touche(e,L,v,t){ if(v==='passe'){ L.w++; L.d=t; L.x=''; vider(); } },
  vue(e,L,t,r){ const q=EMO6[L.o[L.w%L.o.length]], m=q[1], aide=t-L.d>5000?`<p class="centre">💡 ${esc(m[0].toUpperCase())}${'_'.repeat(Math.max(0,net(m).length-1))} (${net(m).length} lettres)</p>`:'';
   return {b:`<p class="centre">✅ ${L.s} · ⏱ ${r} s</p><div class="gros centre">${q[0]}</div>${aide}`,o:zone('C’est quoi ?'),c:`<button class="large" data-l="passe">⏭️ Passer</button>`}; }}),
 /* 8 */
 b6aveugle:solo({ico:'🙈',nom:'À l’aveugle',txt:'Recopie la phrase sans voir ce que tu tapes',aide:'Recopie la phrase… mais ton texte reste invisible ! Puis appuie sur « J’ai fini » (ou Entrée).',manches:3,duree:40000,min:0,max:10040,dire:s=>s>0?Math.floor(s/100)+' % juste'+(s%100?' · +'+s%100+' s d’avance':''):'🙈 Rien de juste',
  prep(e,L){ L.p=pick(PHR6,R(e.g,2)); },
  tape(){},
  touche(e,L,v,t,f){ if(v==='fini'||v==='entree') f(noteAveugle(L.p,L.x,t)); },
  bout:(e,L)=>noteAveugle(L.p,L.x,40000),
  vue(e,L,t,r){ const n=plat(L.x||'').length;
   return {b:`<p class="centre">⏱ ${r} s · 📝 ${pl(n,'signe')} tapé${n>1?'s':''} sur ${plat(L.p).length}</p><div class="carte phrase centre">${esc(L.p)}</div><p class="centre">Accents et majuscules facultatifs. Plus c’est juste, plus tu marques !</p>`,
    o:`<input id="b6in" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="Tape à l’aveugle…" aria-label="Tape à l’aveugle" style="font-size:1.35rem;color:transparent;caret-color:#3b82f6;text-shadow:none">`,
    c:`<button class="large pri" data-l="fini">✅ J’ai fini</button>`}; }}),
 /* 9 */
 b6code:course6({ico:'💻',nom:'Recopie le code',txt:'Mots de passe et bouts de code : chaque signe compte',n:6,duree:40000,aide:'Recopie exactement…',max:60,
  gen:e=>({t:e.i%2?boutDeCode():motDePasse(6+e.i)}),
  q:c=>`<div class="carte centre" style="font:700 1.7rem ui-monospace,Consolas,monospace;letter-spacing:.1em;user-select:none;-webkit-user-select:none;word-break:break-all">${esc(c.t)}</div><p class="centre">Majuscules, chiffres et symboles : tout doit être identique</p>`,
  ok:(c,x)=>x===c.t, sol:c=>c.t}),
 /* 10 */
 b6chaine:{ico:'⛓️',nom:'Chaîne de mots',txt:'Ton mot commence par la dernière lettre du précédent. 2 vies',
  init(e){ e.v=melange(actifs()); e.vies={}; for(const p of e.v) e.vies[p]=2; e.t=0; e.l=auPif('bcdfgmprst'.split('')); e.u=[]; e.h=[]; e.ka=null; e.k=[]; e.n=0; e.info=''; e.err=null; phase('tour',this.duree(e)); },
  duree(e){ return Math.max(6000,14000-e.n*300); },
  suivant(e){ e.n++; e.err=null; if(e.v.length<2||e.n>=70) return this.fini(e); phase('tour',this.duree(e)); },
  retire(e,p){ const cur=e.v[e.t], k=e.v.indexOf(p); if(k<0) return; e.v.splice(k,1); if(p===cur){ if(e.t>=e.v.length) e.t=0; } else e.t=Math.max(0,e.v.indexOf(cur)); if(e.v.length===1) gagner(e.v[0],0); },
  perd(e,p,pourquoi){ e.vies[p]=Math.max(0,(e.vies[p]||0)-1); e.info=`${nom(p)} ${pourquoi} : −1 ❤️`+(e.vies[p]?'':' … éliminé ! 💀'); if(!e.vies[p]) this.retire(e,p); },
  action(e,p,a){ if(S.p!=='tour') return;
   if(a.k===1){ if(!e.ka||p===e.ka||!e.v.includes(p)||e.k.includes(p)||e.v.length<3) return; e.k.push(p); const autres=e.v.filter(i=>i!==e.ka).length; if(e.k.length>=Math.floor(autres/2)+1){ const der=e.h.at(-1); if(der) der[2]=1; gagner(e.ka,-10); const ka=e.ka; e.ka=null; e.k=[]; this.perd(e,ka,'a inventé un mot'); if(e.v.length<2) this.fini(e); } return; }
   if(p!==e.v[e.t]||typeof a.x!=='string') return; const o=propre6(a.x,30), w=net(o);
   const pb=!/^[a-z]{3,25}$/.test(w)?'Il faut un vrai mot d’au moins 3 lettres':w[0]!==e.l?'Ça doit commencer par '+e.l.toUpperCase():!/[aeiouy]/.test(w)||/(.)\1\1/.test(w)?'Ça ne ressemble pas à un mot…':e.u.includes(w)?'Déjà utilisé !':'';
   if(pb){ e.err=[p,pb]; return; }
   e.u.push(w); e.h.push([p,o,0]); if(e.h.length>8) e.h.shift(); gagner(p,10); e.ka=p; e.k=[]; e.l=w.at(-1); e.info=''; e.t=(e.t+1)%e.v.length; this.suivant(e); },
  fin(e){ if(S.p!=='tour') return; const p=e.v[e.t]; e.ka=null; e.k=[]; const avant=e.v.length; this.perd(e,p,'n’a rien trouvé à temps'); if(e.v.length===avant) e.t=(e.t+1)%e.v.length; this.suivant(e); },
  fini(e){ if(e.v.length) for(const p of e.v) gagner(p,e.v.length===1?80:40); terminer(); },
  vue(e){ const cur=e.v[e.t], m=cur===moi, der=e.h.at(-1);
   const v={a:`<div class="carte centre"><p>${m?'👉 À TOI !':'Au tour de '+nom(cur)}</p><p>Un mot qui commence par</p><div class="gros">${esc(e.l.toUpperCase())}</div></div>`};
   if(e.info) v.i=`<p class="centre">${e.info}</p>`;
   if(m) v.o=saisie6('Un mot en '+e.l.toUpperCase()+'…',30); if(m&&e.err&&e.err[0]===moi) v.f=`<p class="centre">❌ ${esc(e.err[1])}</p>`;
   if(e.ka&&e.ka!==moi&&e.v.includes(moi)&&e.v.length>=3&&!e.k.includes(moi)&&der) v.c=`<button class="large faux" data-a='{"k":1}'>🚫 « ${esc(der[1])} », ça n’existe pas !</button>`;
   else if(e.k.length) v.c=`<p class="centre">🚫 ${pl(e.k.length,'contestation')}…</p>`;
   v.h=`<div class="carte">${e.h.slice(-6).map(([p,w,k])=>rang(nom(p),k?'🚫 <s>'+esc(w)+'</s>':esc(w))).join('')||'<p class="centre">Premier mot de la chaîne !</p>'}</div>`;
   v.d=`<p class="centre">${S.ordre.map(i=>nom(i)+' '+(e.vies[i]?'❤️'.repeat(e.vies[i]):'💀')).join(' · ')}</p>`; return v; }},
 /* 11 */
 b6clavfou:solo({ico:'🔀',nom:'Clavier en vrac',txt:'Les touches changent de place à chaque mot',aide:'Le clavier est mélangé, et il change à chaque mot ! Touche les lettres dans l’ordre.',manches:2,duree:40000,min:0,max:60,dire:s=>pl(s,'mot'),
  prep(e,L){ L.w=0; L.n=0; L.f=-9999; },
  touche(e,L,v,t){ const w=net(pick(COURTS6,R(e.g,L.w))); if(v===w[L.n]){ if(++L.n>=w.length){ L.s++; L.w++; L.n=0; } } else if(/^[a-z]$/.test(v)) L.f=t; },
  vue(e,L,t,r){ const m=pick(COURTS6,R(e.g,L.w)), w=net(m).toUpperCase();
   return {b:`<p class="centre">${t-L.f<500?'❌ Pas cette lettre !':'✅ '+pl(L.s,'mot')} · ⏱ ${r} s</p><div class="gros centre" style="font-size:2.4rem"><span style="color:var(--v)">${w.slice(0,L.n)}</span>${w.slice(L.n)}</div>`,
    c:gx(7,lettresFou(e,L.w).map(l=>`<button data-l="${l}" style="font-size:1.3rem;min-height:50px;touch-action:manipulation">${l.toUpperCase()}</button>`),'max-width:520px;margin:auto;gap:6px')}; }}),
 /* 12 */
 b6degaine:course6({ico:'🤠',nom:'Dégaine le mot',txt:'Le mot tombe sans prévenir : le premier à le taper gagne',consigne:'Garde les doigts prêts ! Dès que le mot tombe, tape-le : le premier gagne le plus. 🤠',n:8,duree:15000,place:true,aide:'Vite !',max:60,pause:3500,
  attente:()=>1800+hasard(4200),
  gen:e=>({t:e.i<4?auPif(LONGS6):auPif(MOTS6)+' '+auPif(COURTS6)}),
  q:c=>`<div class="carte centre phrase" style="font-size:2.1rem">${esc(c.t)}</div><p class="centre">🤠 Tape-le, vite ! (accents et majuscules facultatifs)</p>`,
  ok:(c,x)=>net(x)===net(c.t), sol:c=>c.t, rep:c=>esc(c.t)}),
 /* 13 */
 b6voyelles:course6({ico:'🅰️',nom:'Sans voyelles',txt:'Les voyelles ont fui : retrouve le mot complet',n:8,duree:25000,aide:'Le mot complet…',max:30,
  debut(e){ e.q=tirerNeuf('B6VOY',LONGS6.length,8); }, gen:e=>({k:e.q[e.i]}),
  q:c=>`<div class="gros centre" style="letter-spacing:.3em;font-size:2.4rem;word-break:break-all">${sqv(LONGS6[c.k]).toUpperCase()}</div><p class="centre">${net(LONGS6[c.k]).length} lettres · remets les voyelles (a, e, i, o, u, y) au bon endroit</p>`,
  ok:(c,x)=>{ const w=net(LONGS6[c.k]), a=net(x); return a===w||a.length===w.length&&sqv(a)===sqv(w)&&DICO6.has(a); }, sol:c=>LONGS6[c.k], rep:c=>esc(LONGS6[c.k])}),
 /* 14 */
 b6enchere:{...ench,
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.m={}; e.w={}; e.g=1+hasard(2e9); phase('mise',15000); },
  action(e,p,a){ if(S.p==='mise'){ if(e.m[p]===undefined&&Number.isInteger(a.m)&&a.m>=3&&a.m<=18){ e.m[p]=a.m; if(tous(e.m)) phase('pret',3000); } return; } ench.action.call(this,e,p,a); },
  res(e){ let best=0; for(const p of S.ordre){ const s=e.r[p]||0, b=e.m[p]||5; e.w[p]=s>=b?b*10:0; if(e.w[p]&&b>best) best=b; } for(const p of S.ordre) if(e.w[p]){ if((e.m[p]||5)===best) e.w[p]+=30; gagner(p,e.w[p]); } phase('res',6000); },
  fin(e){ if(S.p==='mise'){ for(const p of actifs()) e.m[p]??=5; phase('pret',3000); } else ench.fin.call(this,e); },
  vue(e){ const a=manche(e,2);
   if(S.p==='mise') return {a,b:'<h2 class="centre">Combien de mots tu tapes en 20 secondes ?</h2><p class="centre">Si tu tiens ta mise : mise × 10 points (+30 pour la plus grosse mise tenue). Sinon : zéro !</p>',
    c:e.m[moi]===undefined?gx(4,[...Array(16).keys()].map(k=>`<button data-a='{"m":${k+3}}' style="min-height:56px;font-size:1.3rem">${k+3}</button>`),'max-width:420px;margin:auto'):`<h2 class="centre">Ta mise : ${+e.m[moi]} 🤞</h2><p class="centre">${Object.keys(e.m).length} sur ${actifs().length} ont misé…</p>`,d:e.m[moi]===undefined?'<p class="centre">Pas de mise à la fin du temps ? Ce sera 5.</p>':''};
   if(S.p==='res') return {a,b:`<div class="carte">${S.ordre.filter(i=>e.m[i]!==undefined||e.r[i]!==undefined).map(i=>rang(nom(i)+` · mise ${+(e.m[i]||5)} · tapé ${+(e.r[i]||0)}`,e.w[i]?'✅ +'+(+e.w[i]):'❌ 0')).join('')}</div>`};
   return ench.vue.call(this,e); }},
 /* 15 */
 b6flash:course6({ico:'📸',nom:'Flash',txt:'Les mots s’affichent un instant : retape-les dans l’ordre',n:6,duree:25000,aide:'Les mots, dans l’ordre…',max:150,
  voir:e=>900+450*e.c.m.length,
  gen:e=>{ const k=[2,3,3,4,4,5][e.i]||5, l=melange([...MOTS6,...COURTS6]).filter((w,i,t)=>t.findIndex(z=>net(z)===net(w))===i).slice(0,k); return {m:l}; },
  voirV:c=>`<div class="carte centre phrase" style="font-size:2rem">${c.m.map(esc).join(' ')}</div><p class="centre">📸 Retiens !</p>`,
  q:(c,r)=>r?`<div class="carte centre phrase" style="font-size:1.6rem">${c.m.map(esc).join(' ')}</div>`:`<div class="gros centre">🙈</div><h2 class="centre">Retape les ${c.m.length} mots, dans l’ordre !</h2>`,
  score(e,x){ const g=motsDe(x), m=e.c.m.map(net); let k=0; m.forEach((w,i)=>{ if(g[i]===w) k++; }); return k*10+(k===m.length?20+5*e.i:0); },
  sol:c=>c.m.join(' ')}),
 /* 16 */
 b6casse:course6({ico:'🔠',nom:'La casse folle',txt:'mAjUsCuLeS et minuscules : recopie-les exactement',n:4,duree:45000,aide:'Recopie avec la bonne casse…',max:80,
  debut(e){ e.q=tirerNeuf('B6CASSE',PHR6.length,4); }, gen:e=>({t:casse6(PHR6[e.q[e.i]],1+hasard(1e9))}),
  q:c=>`<div class="carte centre phrase" style="font-size:1.45rem;letter-spacing:.04em">${esc(c.t)}</div><p class="centre">Chaque majuscule compte ! (accents facultatifs)</p>`,
  ok:(c,x)=>plat(x).replace(/\s+/g,' ')===plat(c.t).replace(/\s+/g,' '), sol:c=>c.t}),
 /* 17 */
 b6tri:course6({ico:'🔤',nom:'Tri express',txt:'Tape les mots dans l’ordre alphabétique',n:6,duree:35000,aide:'Les mots de A à Z, séparés par des espaces…',max:150,
  gen:e=>{ const k=[4,4,5,5,6,6][e.i]||5, l=melange(MOTS6).filter((w,i,t)=>t.findIndex(z=>net(z)===net(w))===i).slice(0,k); return {m:l}; },
  q:c=>`<div class="carte centre" style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center;font-size:1.35rem;font-weight:700">${c.m.map(w=>`<span style="background:var(--c2);border-radius:10px;padding:6px 10px">${esc(w)}</span>`).join('')}</div><p class="centre">🔤 Du premier au dernier dans le dictionnaire</p>`,
  ok:(c,x)=>motsDe(x).join(' ')===c.m.map(net).sort().join(' '), sol:c=>[...c.m].sort((a,b)=>net(a)<net(b)?-1:1).join(' '), rep:c=>[...c.m].sort((a,b)=>net(a)<net(b)?-1:1).map(esc).join(' · ')}),
 /* 18 */
 b6mains:{ico:'🤝',nom:'À plusieurs mains',txt:'Ensemble : chacun ne tape que SES lettres de la phrase',
  init(e){ e.i=0; e.q=tirerNeuf('B6MAINS',COOP6.length,3); this.tour(e); },
  tour(e){ const a=melange(actifs()); if(a.length<2) return terminer(); e.o=a; e.ph=COOP6[e.q[e.i]]; let n=0; e.own=[...e.ph].map(ch=>/[a-z0-9]/i.test(plat(ch))?a[n++%a.length]:null); e.k=0; this.avance(e); e.err=0; e.der=null; e.pts=0; e.ok=false; phase('pret',3500); },
  avance(e){ while(e.k<e.ph.length&&!e.own[e.k]) e.k++; },
  action(e,p,a){ if(S.p!=='go'||typeof a.c!=='string'||!a.c.length||a.c.length>2||!e.o.includes(p)) return; const c=plat(a.c).toLowerCase();
   if(!/^[a-z0-9]$/.test(c)) return; if(e.own[e.k]!==p){ e.err++; e.der=[p,'pas ton tour !']; return; }
   if(c!==plat(e.ph[e.k]).toLowerCase()){ e.err++; e.der=[p,'« '+c+' » au lieu de « '+plat(e.ph[e.k]).toLowerCase()+' »']; return; }
   e.k++; this.avance(e); e.der=null; if(e.k>=e.ph.length){ e.ok=true; e.pts=bo(Math.round(110-e.err*4-(Date.now()-e.t0)/1000),15,100); for(const q of e.o) gagner(q,e.pts); phase('res',5000); } },
  fin(e){ if(S.p==='pret'){ e.t0=Date.now(); phase('go',50000); } else if(S.p==='go'){ const n=e.own.filter(Boolean).length, f=e.own.slice(0,e.k).filter(Boolean).length; e.pts=Math.round(30*f/n); for(const q of e.o) gagner(q,e.pts); phase('res',5000); } else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const C=['#ef4444','#3b82f6','#22c55e','#eab308','#a855f7','#f97316','#14b8a6','#ec4899','#84cc16','#6366f1'], col=p=>C[Math.max(0,e.o.indexOf(p))%10], a=manche(e,3);
   const ph=[...e.ph].map((ch,i)=>i<e.k?`<b>${esc(ch)}</b>`:!e.own[i]?esc(ch):i===e.k?`<u style="font-size:1.35em;color:${col(e.own[i])}">${esc(ch)}</u>`:`<span style="color:${col(e.own[i])}">${esc(ch)}</span>`).join('');
   const leg=`<p class="centre">${e.o.map(p=>`<span style="color:${col(p)}">■</span> ${nom(p)}`).join(' · ')}</p>`;
   if(S.p==='pret') return {a,b:`<h2 class="centre">Chaque lettre a sa couleur : tape seulement les tiennes, au bon moment !</h2><div class="carte centre phrase" style="font-size:1.7rem;letter-spacing:.06em">${ph}</div>${leg}`};
   if(S.p==='res') return {a,b:`<h2 class="centre">${e.ok?'🎉 Phrase finie ensemble !':'⏱ Temps écoulé…'}</h2><p class="centre">Erreurs : ${+e.err} · chacun gagne <b>${+e.pts}</b> points</p><div class="carte centre phrase">${esc(e.ph)}</div>`};
   const qui=e.own[e.k], att=qui===moi?`<h2 class="centre">👉 À TOI : tape « ${esc(plat(e.ph[e.k]).toLowerCase())} »</h2>`:`<h2 class="centre">C’est à ${nom(qui)} (« ${esc(plat(e.ph[e.k]||'').toLowerCase())} »)</h2>`;
   return {a,b:`<div class="carte centre phrase" style="font-size:1.7rem;letter-spacing:.06em">${ph}</div>${leg}`,c:att,...(e.o.includes(moi)?{o:zone('Tes lettres ici…')}:{}),d:`<p class="centre">❌ Erreurs : ${+e.err}${e.der?' · '+nom(e.der[0])+' : '+esc(e.der[1]):''}</p>`}; },
  b6tape(e,inp){ const ch=[...inp.value].pop(); inp.value=''; if(S.p==='go'&&ch&&ch.trim()) agir({c:ch}); }},
 /* 19 */
 b6texto:{ico:'📱',nom:'Le texto abrégé',txt:'Écris la phrase en mode SMS, le plus court et le plus drôle',
  init(e){ e.i=0; e.q=tirerNeuf('B6TEXTO',TEXTO6.length,3); this.tour(e); },
  max(e){ return Math.floor(TEXTO6[e.q[e.i]].length*.6); },
  tour(e){ if(actifs().length<2) return terminer(); e.t={}; e.r={}; e.l=[]; e.trop={}; phase('ecrit',55000); },
  action(e,p,a){
   if(S.p==='ecrit'&&e.t[p]===undefined&&typeof a.x==='string'){ const x=propre6(a.x,200); if(x.length>this.max(e)){ e.trop[p]=x.length; return; } if(net(x).length<2) return; e.t[p]=x; if(tous(e.t)) this.vote(e); }
   else if(S.p==='vote'&&e.r[p]===undefined&&Number.isInteger(a.v)&&a.v>=0&&a.v<e.l.length&&e.l[a.v]!==p){ e.r[p]=a.v; if(tous(e.r)) this.res(e); } },
  vote(e){ e.l=melange(Object.keys(e.t)); e.r={}; if(e.l.length<2) return this.res(e); phase('vote',30000); },
  res(e){ e.vx={}; for(const p in e.r) e.vx[e.l[e.r[p]]]=(e.vx[e.l[e.r[p]]]||0)+1; const court=Math.min(...Object.values(e.t).map(x=>x.length)); e.court=Object.keys(e.t).filter(p=>e.t[p].length===court); for(const p in e.t) gagner(p,30*(e.vx[p]||0)+(e.court.includes(p)?20:0)); phase('res',7000); },
  fin(e){ if(S.p==='ecrit') this.vote(e); else if(S.p==='vote') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const a=`${manche(e,3)}<div class="carte centre"><p>📨 Le message à abréger :</p><h2>${esc(TEXTO6[e.q[e.i]])}</h2></div>`, n=this.max(e);
   if(S.p==='ecrit') return e.t[moi]!==undefined?{a,b:`<p class="centre">Ton texto : <b>${esc(e.t[moi])}</b></p>${attente({r:e.t})}`}:{a,b:`<p class="centre">Écris-le en mode texto : <b>${n} caractères maximum</b>. Le plus drôle (et lisible) gagne les votes !</p>`,o:saisie6('Ton texto…',n),...(e.trop[moi]?{f:`<p class="centre">❌ Trop long (${+e.trop[moi]}/${n}) !</p>`}:{})};
   if(S.p==='vote') return {a,b:'<h2 class="centre">Le meilleur texto ?</h2>',c:`<div style="display:grid;gap:10px">${e.l.map((p,i)=>`<button data-a='{"v":${i}}' ${p===moi||e.r[moi]!==undefined?'disabled style="opacity:1"':''} class="${e.r[moi]===i?'sel':''}">${esc(e.t[p])}${p===moi?' <small>(le tien)</small>':''}</button>`).join('')}</div>`,d:attente(e)};
   return {a,b:`<div class="carte">${e.l.map(p=>rang(`${nom(p)} : ${esc(e.t[p])}`,`${'🗳️'.repeat(e.vx?.[p]||0)||'0'}${e.court?.includes(p)?' ✂️ +20':''}`)).join('')||'<p class="centre">Personne n’a écrit…</p>'}</div>`}; }},
 /* 20 */
 b6dernier:{ico:'🪑',nom:'Le dernier clavier',txt:'À chaque mot, le plus lent est éliminé',
  init(e){ e.v=melange(actifs()); e.i=0; e.out=[]; this.tour(e); },
  tour(e){ e.v=e.v.filter(i=>S.j[i]&&!S.j[i].abs); if(e.v.length<2||e.i>=10) return this.fini(e); e.r={}; e.x={}; const k=e.i<3?1:e.i<6?2:3; e.c={t:Array.from({length:k},()=>auPif(k>1?COURTS6:MOTS6)).join(' ')}; e.t0=Date.now(); phase('q',20000+e.i*2500); },
  action(e,p,a){ if(S.p!=='q'||!e.v.includes(p)||e.r[p]!==undefined||typeof a.x!=='string') return; if(net(a.x.slice(0,200))===net(e.c.t)){ e.r[p]=Date.now()-e.t0; if(e.v.every(i=>e.r[i]!==undefined)) this.coupe(e); } else e.x[p]=(e.x[p]||0)+1; },
  coupe(e){ let out=e.v.filter(i=>e.r[i]===undefined); if(!out.length) out=[e.v.reduce((a,b)=>e.r[b]>e.r[a]?b:a)]; if(out.length===e.v.length) out=[]; e.out=out; e.v=e.v.filter(i=>!out.includes(i)); for(const i of e.v) gagner(i,15); phase('rep',4500); },
  fin(e){ if(S.p==='q') this.coupe(e); else { e.i++; this.tour(e); } },
  fini(e){ for(const i of e.v) gagner(i,e.v.length===1?80:40); terminer(); },
  vue(e){ const a=`<p class="centre">Mot ${e.i+1} · encore ${e.v.length} en jeu</p>`, vivant=e.v.includes(moi);
   if(S.p==='rep') return {a,b:`<h2 class="centre">${e.out.length?'💀 Éliminé : '+e.out.map(nom).join(', '):'Personne n’a trouvé : on rejoue !'}</h2>`,d:`<div class="carte">${S.ordre.filter(i=>e.r[i]!==undefined).sort((x,y)=>e.r[x]-e.r[y]).map(i=>rang(nom(i),sec(e.r[i]))).join('')}</div>`};
   return {a:a+'<p class="centre">⌨️ Tape ce qui est écrit puis OK. Le plus lent, ou celui qui n’a pas fini, est éliminé !</p>',b:`<div class="carte centre phrase" style="font-size:2rem">${esc(e.c.t)}</div>`,o:!vivant?'<h2 class="centre">💀 Tu es éliminé, regarde les autres !</h2>':e.r[moi]!==undefined?`<h2 class="centre">✅ ${sec(e.r[moi])}</h2>`:saisie6('Tape-le, vite !',80),...(vivant&&e.x[moi]&&e.r[moi]===undefined?{f:'<p class="centre">❌ Faute de frappe, recommence !</p>'}:{}),d:`<p class="centre">${S.ordre.map(i=>nom(i)+' '+(!e.v.includes(i)?'💀':e.r[i]!==undefined?'✅':'⌨️')).join(' · ')}</p>`}; }}
});

/* ---------- Le robot ---------- */
Object.assign(CERVEAU,{
 b6defile:soloR(44000,()=>8+hasard(13)),
 b6envers:courseR('b6envers',.7,7000,12000),
 b6relais(e,c,t){ if(S.p!=='go'||e.eq[moi]===undefined) return; c.a??=1800+hasard(800); if(t>c.a){ c.a=t+2100+hasard(1500); return {m:1}; } },
 b6lettres:courseR('b6lettres',.6,6000,10000),
 b6sansfaute:soloR(v=>v||40000,()=>chance(.75)?9000+hasard(20000):0),
 b6rallonge(e,c,t){ if(S.p!=='tour'||JEUX.b6rallonge.cur(e)!==moi) return; const n=e.ph.length; c.a??=2500+n*450; c.ok??=chance(Math.max(.3,.97-.035*n)); if(t<c.a||c.fait) return; c.fait=1; const j=hasard(n), ph=c.ok?e.ph:e.ph.filter((_,i)=>i!==j); return {x:ph.join(' ')+' '+auPif(COURTS6)}; },
 b6emomots:soloR(34000,()=>6+hasard(10)),
 b6aveugle:soloR(()=>14000+hasard(18000),()=>(72+hasard(27))*100+hasard(12)),
 b6code:courseR('b6code',.65,8000,14000),
 b6chaine(e,c,t){ if(S.p!=='tour') return;
  if(e.v[e.t]===moi){ c.a??=1500+hasard(3500); c.ok??=chance(.9); if(t<c.a||!c.ok||c.fait) return; c.fait=1; const l=(PARLETTRE[e.l]||[]).filter(w=>!e.u.includes(net(w))&&net(w).length>=3); return l.length?{x:auPif(l)}:undefined; }
  if(e.ka&&e.ka!==moi&&!e.k.includes(moi)&&e.v.length>=3&&!c.vu){ c.vu=1; const d=e.h.at(-1); if(d&&!DICO6.has(net(d[1]))&&chance(.35)) return {k:1}; } },
 b6clavfou:soloR(39000,()=>4+hasard(6)),
 b6degaine:courseR('b6degaine',.85,1800,2800),
 b6voyelles:courseR('b6voyelles',.6,5000,12000),
 b6enchere(e,c,t){ if(S.p==='mise'&&e.m[moi]===undefined) return {m:5+hasard(5)}; if(S.p!=='go'||!libreR(e)) return; c.v??=Math.max(0,(e.m[moi]||6)-2+hasard(5)); if(t>19500) return {s:c.v}; },
 b6flash(e,c,t){ if(S.p!=='q'||!libreR(e)) return; c.a??=3000+hasard(5000); if(t>c.a) return {x:e.c.m.map(w=>chance(.88-.05*e.i)?w:auPif(COURTS6)).join(' ')}; },
 b6casse:courseR('b6casse',.55,12000,16000),
 b6tri:courseR('b6tri',.65,8000,12000),
 b6mains(e,c,t){ if(S.p!=='go'||e.own[e.k]!==moi) return; if(c.k!==e.k){ c.k=e.k; c.a=t+350+hasard(700); } if(t<c.a) return; c.a=t+900; return {c:chance(.93)?plat(e.ph[e.k]).toLowerCase():'z'}; },
 b6texto(e,c,t){ if(S.p==='ecrit'&&e.t[moi]===undefined&&t>5000+(c.d??=hasard(8000))) return {x:abrege(TEXTO6[e.q[e.i]],JEUX.b6texto.max(e))};
  if(S.p==='vote'&&libreR(e)&&t>3500){ const l=e.l.map((p,i)=>p===moi?-1:i).filter(i=>i>=0); if(l.length) return {v:auPif(l)}; } },
 b6dernier(e,c,t){ if(S.p!=='q'||!e.v.includes(moi)||e.r[moi]!==undefined) return; c.a??=2500+hasard(5000)+e.i*400; c.ok??=chance(.85); if(t<c.a) return; c.a=t+3000; const s=e.c.t; if(c.ok) return {x:s}; c.ok=chance(.85); return {x:brouille(s)}; }
});

/* ---------- Frappe en direct et horloge locale ---------- */
document.addEventListener('input',ev=>{ if(ev.target.id!=='b6in'||!S?.jeu) return; const J=JEUX[S.jeu]; if(!J?.b6tape) return; J.b6tape(S.e,ev.target); rendre(); });
document.addEventListener('keydown',ev=>{ if(ev.target.id!=='b6in'||ev.key!=='Enter') return; ev.preventDefault(); const J=S?.jeu&&JEUX[S.jeu]; if(J?.b6entree){ J.b6entree(S.e); rendre(); } });
setInterval(()=>{ if(!S?.jeu||robot||!S.j?.[moi]||S.p!=='go') return; const J=JEUX[S.jeu]; if(!J?.b6tic) return; J.b6tic(S.e); rendre(); },100);
})();
