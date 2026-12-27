'use strict';
/* 🎡 La roue : elle choisit le jeu, et le dernier du classement prend un gage.
   Tout vit dans S.roue : n = numéro du tirage, on = elle tourne, t/g/d = cases, gagnante, décalage, de = qui l'a lancée,
   der = derniers jeux joués, jok = jokers utilisés, js = joueurs de la partie, p = la partie vient de la roue, ga = le gage. */
(()=>{
const TOURNE=4200, TOTAL=5900, PLUS=30, MOINS=20, COLLECTIF_PLUS=20, COLLECTIF_MOINS=10, DERNIERS=10;
const COULEURS=['#ffd166','#ff6b81','#6cc5ff','#3ddc97','#a48bff','#ff9f5a','#5c8dff','#ef7fd2'];
const sobre=matchMedia('(prefers-reduced-motion:reduce)');

const DEFIS=[
'Raconte ton dernier repas dans le chat comme si c’était un film d’horreur',
'Écris une phrase de 10 mots dont aucun ne contient la lettre E',
'Décris ta chaise dans le chat comme un agent immobilier qui veut la vendre très cher',
'Écris tes trois prochains messages uniquement en émojis',
'Résume un film connu en 6 mots, les autres doivent le trouver',
'Invente le nom, le cri de guerre et le point faible d’un super-héros nul',
'Écris la météo de ta chambre comme à la télé, avec un avis de tempête de chaussettes',
'Écris le nom des autres joueurs à l’envers, sans copier-coller',
'Donne un prénom à ton chargeur et présente-le officiellement aux autres',
'Écris une petite annonce pour adopter un caillou',
'Finis tes 5 prochains messages par « , mon capitaine »',
'Invente un proverbe très sage sur les raviolis',
'Tape une phrase entière les yeux fermés et envoie-la sans corriger',
'Écris la règle numéro 1 d’un club ultra secret de pingouins',
'Regarde le plafond pendant 20 secondes, puis écris ce que tu as « découvert »',
'Trouve 5 objets rouges sans bouger de ta place et fais-en la liste',
'Écris un communiqué de presse pour annoncer ta défaite',
'Explique internet à un chevalier du Moyen Âge en deux phrases',
'Invente une excuse de retard avec un lama, un ascenseur et du fromage',
'Joue la suite en tenant ton téléphone ou ta souris de l’autre main pendant 1 minute',
'Fais une révérence royale à ton écran, puis écris « c’est fait, majesté »',
'Écris le menu d’un restaurant qui ne sert que du beurre',
'Invente un nouveau jour de la semaine et dis à quoi il sert',
'Écris une critique de cinéma sur ta journée, avec une note sur 5',
'Applaudis en silence pendant 15 secondes, avec beaucoup d’émotion',
'Écris 6 mots qui riment avec « bouton »',
'Compte de 20 à 0 dans le chat en un seul message, et en moins de 30 secondes',
'Invente le slogan d’une marque de lits pour poissons',
'Écris une lettre de démission à ta couette, elle est trop collante',
'Donne ton classement officiel des trois meilleurs bruits de porte',
'Raconte une blague nulle dans le chat. Si personne ne réagit, raconte la suite',
'Écris un message en ne tapant qu’avec ton petit doigt',
'Décris un éléphant sans dire gris, gros, trompe ni animal',
'Invente une appli complètement inutile et vends-la en une phrase',
'Écris les 5 commandements du parfait dormeur',
'Marche comme un astronaute sur la Lune pendant 15 secondes, sans un bruit',
'Écris le début d’un roman qui commence par « Le yaourt savait tout. »',
'Pose une question philosophique à ton coussin et écris sa réponse',
'Parle de toi à la troisième personne dans tes 3 prochains messages',
'Invente une fête nationale pour demain et son plat traditionnel',
'Écris une phrase où tous les mots commencent par la même lettre, 6 mots minimum',
'Dessine un chat dans le chat, avec seulement des lettres et des signes',
'Donne trois utilisations surprenantes d’une cuillère en bois',
'Écris un avertissement de sécurité pour l’utilisation d’un oreiller',
'Félicite chaque joueur dans le chat comme si c’était un athlète olympique',
'Reste totalement immobile pendant 20 secondes. Oui, le nez aussi',
'Écris le journal intime d’une télécommande perdue dans un canapé',
'Invente un sort de magie qui ne sert qu’à trouver des chaussettes',
'Écris un texto d’un dinosaure qui voit arriver la météorite',
'Fais semblant de jouer du violon pendant 15 secondes, très triste',
'Traduis « j’ai faim » dans une langue que tu viens d’inventer',
'Présente ton pouce comme un candidat à une élection, avec son programme',
'Écris une phrase sans aucune voyelle. Les autres doivent la comprendre',
'Trouve l’objet le plus inutile autour de toi et défends-le en deux phrases',
'Écris la notice d’une cuillère en 4 étapes, comme un meuble en kit',
'Invente ton nom de pirate, celui de ton bateau et ce qu’il transporte',
'Écris une alerte info de dernière minute sur un bouton de chemise',
'Tiens un objet en équilibre sur ta tête pendant 15 secondes. Un truc mou, hein',
'Fais deviner un animal aux autres avec 3 indices, tous un peu bizarres',
'Écris un message en remplaçant chaque « a » par « ouh »',
'Invente un sport olympique qui se pratique au lit et ses règles',
'Écris le mot « spaghetti » 5 fois sans faute, le plus vite possible',
'Raconte l’histoire du Petit Chaperon rouge en exactement 15 mots',
'Fais le robot au ralenti pendant 15 secondes, sans un bruit',
'Écris une carte postale depuis le dessous de ton lit',
'Invente deux règles absurdes pour un pays dont tu es le roi ou la reine',
'Fais l’interview d’un moustique : une question, une réponse',
'Écris la bande-annonce d’un film qui s’appelle « Le Retour du Parapluie »',
'Donne une note sur 10 à trois objets de la pièce, avec tes raisons',
'Salue chaque joueur dans le chat, chacun dans une langue différente',
'Écris la plainte officielle d’un escargot contre la limitation de vitesse',
'Dis merci à chacun de tes dix doigts, dans ta tête, avec sérieux',
'Invente une recette avec trois ingrédients qui ne vont pas ensemble. Ne la cuisine pas !',
'Écris une phrase digne d’un vieux sage, puis ajoute « et voilà pourquoi j’ai perdu »',
'Trouve un mot de 10 lettres ou plus et utilise-le dans une phrase sur un canard',
'Écris l’horoscope des autres joueurs pour les dix prochaines minutes',
'Fais un clin d’œil à ton écran de cinq façons différentes, puis choisis la meilleure',
'Écris le compte rendu d’une réunion entre une fourchette et un couteau',
'Imagine que la lune te répond au téléphone : écris sa première phrase',
'Écris un petit dialogue de rupture entre un stylo et son capuchon',
'Donne ton excuse la plus élégante pour cette défaite, avec le mot « crépuscule »',
'Invente un métier du futur et son pire jour de travail',
'Plie une feuille ou un mouchoir en « œuvre d’art » et écris son titre',
'Écris 5 noms possibles pour un poisson rouge très prétentieux',
'Dessine un cercle en l’air avec une main et un carré avec l’autre, puis raconte le désastre',
'Écris les pensées secrètes de ton réveil, là, maintenant',
'Réponds à la prochaine question du chat uniquement par une autre question',
'Écris un haïku sur le wifi : trois lignes, beaucoup de douleur',
'Commence ton prochain message par « Selon mes calculs » et finis par « donc patate »',
'Explique pourquoi le chiffre 7 est clairement le plus louche'
];
const ENSEMBLE=[
'Écrivez une histoire à plusieurs dans le chat : trois mots chacun, trois tours',
'Trouvez ensemble un nom d’équipe avec un légume dedans',
'Comptez jusqu’à 10 dans le chat, chacun un nombre, sans vous mettre d’accord. Deux en même temps : on recommence',
'Inventez votre cri de guerre et écrivez-le tous, en silence',
'Envoyez tous le même émoji en même temps. Aucun indice permis',
'Chacun écrit l’excuse de l’équipe en une phrase. Gardez la plus ridicule',
'Faites tous un salut silencieux digne d’une fin de spectacle',
'Écrivez une chanson de 4 lignes sur votre partie, une ligne chacun à votre tour'
];
const ROBOT=[
'Gage accepté. Exécution… Erreur 404 : dignité introuvable',
'J’ai perdu exprès. C’était un test. Vous avez réussi le test',
'Mon gage : compter jusqu’à un milliard. C’est fait',
'Je me punis tout seul : dix minutes sans blague. Bip. C’est déjà trop long',
'Je vais aller réfléchir dans un coin… de la mémoire',
'Ma défaite est due à une miette dans mon processeur',
'Je demande une revanche. Et une mise à jour. Surtout une mise à jour',
'Gage reçu : danser. Je clignote. C’est ma danse',
'J’appelle mon avocat, c’est une calculatrice',
'Bravo, humain. Ton nom est noté sur ma liste. Une liste de courses, promis',
'Je ne pleure pas, c’est mon liquide de refroidissement',
'J’ai perdu ? Impossible, je viens de redémarrer juste avant'
];

const st=document.createElement('style'); st.textContent=`
.roue-go{display:flex;align-items:center;justify-content:center;gap:12px;width:100%;min-height:68px;font-size:1.25rem;text-align:left;color:#2b2100;background:linear-gradient(100deg,#ffd166,#ff9f5a)}
.roue-go i{font-style:normal;font-size:2.2rem;line-height:1}.roue-go small{display:block;font-size:.85rem;font-weight:500;line-height:1.3}
.roue-cadre{position:relative;width:min(100%,330px,50dvh);margin:4px auto 0;padding-top:12px}
.roue-cadre svg{display:block;width:100%;height:auto;will-change:transform}
.roue-fleche{position:absolute;z-index:1;top:0;left:50%;margin-left:-15px;border:15px solid #0000;border-top:28px solid #fff;border-bottom:0;filter:drop-shadow(0 3px 3px #0008)}
.roue-noms{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:10px}.roue-noms span{background:var(--c);border-radius:10px;padding:6px 9px;font-size:.88rem;line-height:1.25;border-left:5px solid var(--q);min-width:0}
.roue-noms .roue-non{opacity:.35}.roue-noms .roue-oui{box-shadow:0 0 0 3px var(--j)}
.roue-dit{min-height:3.6rem;display:grid;align-content:center}
.roue-dos{display:grid;place-items:center;gap:4px;width:100%;min-height:150px;border:3px dashed #ffffff80;border-radius:20px;background:repeating-linear-gradient(45deg,#7a4fd0 0 12px,#6541b5 12px 24px);font-size:1.1rem}.roue-dos i{font-style:normal;font-size:3rem;line-height:1.1}
.roue-gage{display:grid;gap:10px;border:3px solid var(--j)}.roue-gage p{color:var(--t)}
.roue-ouvre{animation:roue-ouvre .45s ease-out}@keyframes roue-ouvre{from{transform:perspective(700px) rotateY(88deg)}}
.roue-deux{display:grid;gap:10px}
@media(prefers-reduced-motion:reduce){.roue-ouvre{animation:none}}`; document.head.append(st);

/* ---------- Côté hôte ---------- */
const etat=()=>S.roue??={n:0,on:0,der:[],jok:{},vg:[],p:0,ga:null};
const tourne=()=>S?.p==='salon'&&!!S.roue?.on;
const humains=()=>actifs().filter(i=>!S.j[i].bot);
const coop=k=>k==='survie'||!!JEUX[k]?.coop;
let viaRoue=0;

function cases(){ const n=actifs().length, seul=humains().length<2, der=S.roue.der;
  const bons=Object.keys(JEUX).filter(k=>!(JEUX[k].min>n)&&(!seul||CERVEAU[k]||PILOTE[k])), neufs=bons.filter(k=>!der.includes(k));
  // s'il n'y a pas assez de jeux nouveaux, on complète par les plus anciens
  return melange([...melange(neufs),...der.filter(k=>bons.includes(k)).reverse()].slice(0,8)); }
function demarrer(id){ const r=etat(), t=cases(); if(t.length<2) return;
  Object.assign(r,{n:r.n+1,on:1,t,g:hasard(t.length),d:Math.round((Math.random()-.5)*70)/100,de:id,p:0,ga:null,js:null,rate:0}); S.jeu=null; phase('salon',TOTAL); }
function arreter(){ const r=S.roue; if(r) Object.assign(r,{on:0,p:0,ga:null}); }

function partir(){ const r=S.roue, k=r.t[r.g]; r.on=0; S.fin=0;
  if(actifs().length<2||!JEUX[k]||JEUX[k].min>actifs().length){ r.rate=1; phase('salon'); return; }
  viaRoue=1; try{ lancer(k); }finally{ viaRoue=0; } }
setInterval(()=>{ if(estHote()&&tourne()&&(!S.fin||Date.now()>=S.fin)){ partir(); diffuser(); } },100);

/* Toute partie, d'où qu'elle vienne, passe ici : on note le jeu, et on oublie la roue et le gage d'avant */
const avLancer=lancer; lancer=(...a)=>{ const k=a[0]; if(!JEUX[k]||actifs().length<2) return avLancer(...a);
  const r=etat(); Object.assign(r,{on:0,ga:null,rate:0,p:viaRoue&&!S.mara?1:0,js:null}); r.der=[k,...r.der.filter(x=>x!==k)].slice(0,DERNIERS);
  if(r.p) r.js=actifs(); const x=avLancer(...a);
  // un duel : seuls les deux qui jouent risquent le gage
  if(r.p&&S.e) for(const c of ['d','q','o']){ const l=S.e[c]; if(Array.isArray(l)&&l.length>1&&l.every(i=>typeof i==='string'&&S.j[i])){ r.js=[...new Set(l)]; break; } }
  return x; };

const avTerminer=terminer; terminer=(...a)=>{ const x=avTerminer(...a), r=S.roue; if(r?.p&&S.p==='bilan'){ r.p=0; if(!S.mara) r.ga=choisirGage(r); } return x; };
function choisirGage(r){
  if(coop(S.jeu)) return {m:'tous',k:hasard(ENSEMBLE.length)};
  const pts=i=>+S.g[i]||0, l=(r.js||[]).filter(i=>S.j[i]&&!S.j[i].abs); if(l.length<2||l.every(i=>!pts(i))) return {m:'rien'};
  const bas=Math.min(...l.map(pts)), q=melange(l.filter(i=>pts(i)===bas))[0]; if(S.j[q].bot) return {m:'robot',q,k:hasard(ROBOT.length)};
  let k; do k=hasard(DEFIS.length); while(r.vg.includes(k)); r.vg=[k,...r.vg].slice(0,40); return {m:'un',q,k}; }

const peutJuger=(g,p)=>!S.j[p]?.bot&&(g.m==='tous'||p!==g.q||humains().every(i=>i===g.q));
function points(i,x){ if(S.j[i]) S.j[i].pts=Math.max(0,(+S.j[i].pts||0)+x); }
const avTraiter=traiter; traiter=(id,a)=>{
  if(typeof a?.k==='string'&&a.k.startsWith('roue')){
    if(a.pas!==S.pas||!S.j[id]) return;
    if(a.k==='roueGo'){ if(!tourne()&&(S.p==='salon'||S.p==='bilan')&&!S.mara&&actifs().length>1) demarrer(id); return; }
    const g=S.p==='bilan'&&S.roue?.ga; if(!g||(g.m!=='un'&&g.m!=='tous')||g.f!==undefined||S.j[id].bot) return;
    if(a.k==='roueCarte') g.o=1;
    else if(!g.o) return;
    else if(a.k==='roueJoker'){ if(g.m==='un'&&id===g.q&&!S.roue.jok[id]){ S.roue.jok[id]=1; g.f=2; } }
    else if(a.k==='roueJuge'&&(a.v===0||a.v===1)&&peutJuger(g,id)){ g.f=a.v; g.de=id; if(g.m==='un') points(g.q,a.v?PLUS:-MOINS); else for(const i of actifs()) points(i,a.v?COLLECTIF_PLUS:-COLLECTIF_MOINS); }
    return; }
  if(tourne()&&(a?.k==='lancer'||a?.k==='marathon')) return;
  avTraiter(id,a); if(a?.k==='menu') arreter(); };

/* ---------- Affichage ---------- */
let vu={n:-1,fin:0}, image=0;
/* L'heure d'arrêt est retenue au premier affichage : les messages de l'hôte ne font pas sauter la roue */
function ecoule(){ const c=S.roue.n+S.hote; if(vu.n!==c) vu={n:c,fin:fin||Date.now()}; return TOTAL-(vu.fin-Date.now()); }
const but=r=>360*6-(r.g+r.d)*360/r.t.length;
function angleRoue(r,ms){ const x=Math.max(0,Math.min(1,ms/TOURNE)); return sobre.matches?(x<1?0:but(r)):but(r)*(1-(1-x)**3.4); }
function placer(){ const d=$('roue-disque'); if(!d||!tourne()) return false; const ms=ecoule(); d.style.transform=`rotate(${angleRoue(S.roue,ms).toFixed(2)}deg)`; return ms<TOURNE; }
function animer(){ image=placer()?requestAnimationFrame(animer):0; }
function dessinRoue(r){ const n=r.t.length, p=(a,q)=>[(q*Math.sin(a)).toFixed(2),(-q*Math.cos(a)).toFixed(2)].join(' '), u=2*Math.PI/n;
  return `<div class="roue-cadre"><div class="roue-fleche"></div><svg id="roue-disque" data-n="${+r.n}" viewBox="-104 -104 208 208" role="img" aria-label="La roue des jeux"><circle r="103" fill="#f7f4ff"/>${r.t.map((k,i)=>`<path d="M0 0L${p((i-.5)*u,98)}A98 98 0 0 1 ${p((i+.5)*u,98)}Z" fill="${COULEURS[i%8]}" stroke="#17153a" stroke-width="1.5"/><text transform="rotate(${i*360/n}) translate(0 -66)" text-anchor="middle" dominant-baseline="central" font-size="30">${JEUX[k]?.ico??'❔'}</text>`).join('')}<circle r="17" fill="#17153a" stroke="#f7f4ff" stroke-width="4"/><text text-anchor="middle" dominant-baseline="central" font-size="16">🎡</text></svg></div>`; }

const avMenu=vueMenu; vueMenu=()=>{ const r=S.roue;
  if(tourne()){ const fini=ecoule()>=TOURNE, j=JEUX[r.t[r.g]];
    return {roue:dessinRoue(r),roueb:`<div class="centre roue-dit" role="status">${fini?`<h2>${j?.ico} ${j?.nom} !</h2><p>C’est parti dans un instant…</p>`:`<h2>🎡 La roue tourne…</h2><p>Lancée par ${nom(r.de)}. Le dernier prend un gage !</p>`}</div>`,
      rouec:`<div class="roue-noms">${r.t.map((k,i)=>`<span style="--q:${COULEURS[i%8]}" class="${fini?(i===r.g?'roue-oui':'roue-non'):''}">${JEUX[k]?.ico} ${JEUX[k]?.nom}</span>`).join('')}</div>`}; }
  const v=avMenu(); if(actifs().length<2) return v;
  return {roue:`${r?.rate?'<p class="centre">Il manquait du monde pour ce jeu, relance la roue !</p>':''}<button class="roue-go" data-roue="roueGo"><i>🎡</i><span>La roue<small>Elle choisit le jeu, et le dernier prend un gage</small></span></button>`,...v}; };

function vueGage(r){ const g=r.ga; if(!g) return '';
  if(g.m==='rien') return '<div class="carte centre"><h2>😇 Pas de gage</h2><p>Personne n’a mérité ça, la roue est gentille ce soir.</p></div>';
  if(g.m==='robot') return `<div class="carte centre roue-gage"><h2>${nom(g.q)} a perdu !</h2><p>« ${ROBOT[g.k]??ROBOT[0]} »</p></div>`;
  const tous=g.m==='tous', mien=g.q===moi, pour=tous?'toute l’équipe':mien?'toi':nom(g.q);
  if(!g.o) return `<button class="roue-dos" data-roue="roueCarte"><i>🃏</i><span>Un gage pour ${pour} !</span><small>${mien?'Retourne ta carte':'Touche la carte pour la retourner'}</small></button>`;
  const carte=`<div class="carte centre roue-gage ${g.f===undefined?'roue-ouvre':''}"><p>🎭 Gage pour ${pour}</p><h2>${(tous?ENSEMBLE:DEFIS)[g.k]??''}</h2></div>`;
  if(g.f!==undefined) return carte+`<h2 class="centre" style="margin-top:12px">${g.f===2?`🃏 ${mien?'Tu poses ton joker':nom(g.q)+' pose son joker'}, gage annulé !`:tous?(g.f?`👏 Bravo l’équipe, +${COLLECTIF_PLUS} chacun !`:`🐔 Toute l’équipe se défile, −${COLLECTIF_MOINS} chacun !`):g.f?`👏 Gage réussi, +${PLUS} pour ${pour} !`:`🐔 Gage raté, −${MOINS} pour ${pour} !`}</h2>`;
  const juge=peutJuger(g,moi), seul=juge&&mien;
  return carte+`<div class="roue-deux" style="margin-top:12px">${juge?`<div class="choix"><button class="bon" data-roue="roueJuge" data-v="1">C’est fait ✅</button><button class="faux" data-roue="roueJuge" data-v="0">${tous?'On se défile 🐔':seul?'Je me défile 🐔':'Il s’est défilé 🐔'}</button></div>${seul?'<p class="centre">Le robot te croit sur parole.</p>':''}`:'<p class="centre">À toi ! Les autres valident quand c’est fait.</p>'}${mien&&!tous?(r.jok[moi]?'<p class="centre">Ton joker de la soirée est déjà utilisé.</p>':'<button class="large" data-roue="roueJoker">🃏 Joker, je refuse (un seul par soirée)</button>'):''}</div>`; }
const avBilan=vueBilan; vueBilan=()=>{ const v=avBilan(); if(S.mara) return v; const g=S.roue?vueGage(S.roue):'', z={}; if(g) z.roue=g;
  // le gage se place juste sous le classement, avant les boutons pour rejouer
  const l=Object.entries(v), n=l.findIndex(([k])=>k==='a')+1; return Object.fromEntries([...l.slice(0,n),...Object.entries(z),...l.slice(n),...(actifs().length>1?[['rouego','<button class="large" data-roue="roueGo">🎡 Tourner la roue</button>']]:[])]); };

const avRendre=rendre; rendre=(...a)=>{ avRendre(...a); if(!tourne()) return; $('menu').hidden=false; if(!image) animer(); };

/* ---------- Boutons ---------- */
document.addEventListener('click',e=>{ if(!S||!e.target.closest) return;
  // pendant que ça tourne, « Menu » arrête la roue tout de suite, sans question
  if(e.target.closest('#menu')&&tourne()){ e.preventDefault(); e.stopImmediatePropagation(); agir({k:'menu'}); return; }
  const b=e.target.closest('#scene [data-roue]'); if(!b||b.disabled) return; b.disabled=true; setTimeout(()=>b.disabled=false,1500);
  const a={k:b.dataset.roue}; if(b.dataset.v) a.v=+b.dataset.v; agir(a); rendre(); },true);
})();
