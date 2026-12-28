'use strict';
// Jeux 62 à 75 : ceux où l'on écrit puis on note, et les votes. Même modèle que jeux10.js (proposer) ; tout texte écrit par un joueur passe par esc().
const ecrireNoter=(ico,nom,txt,banque,liste,intro,aide,o={})=>proposer({ico,nom,txt,banque,liste,n:o.n||4,duree:o.duree||75000,lire:(e,p,a)=>{ const x=propre(a.x,o.max||140); return x&&(!o.valide||o.valide(e,x))?x:undefined; },
  sujet:e=>`<p>${intro}</p><h2 ${o.gros?'class="gros"':''}>${liste[e.q[e.i]]}</h2>`,saisir:e=>saisie(aide,o.max||140)+(o.note?`<p class="aidec">${o.note(e)}</p>`:''),montrer:(e,i)=>o.montrer?o.montrer(e,i):`« ${esc(e.t[i])} »`});
const initiales=x=>x.replace(/[’']/g,' ').split(/\s+/).map(m=>norme('x'+m)[1]||'').join('').toUpperCase();
/* Un vote par manche : o.q(e) = {t: question, c: choix}, o.pts(e,p) = points de p */
const voter=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
  init(e){ e.i=0; o.debut?.(e); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; o.tour?.(e); phase('vote',o.duree||20000); },
  action(e,p,a){ if(S.p!=='vote'||e.r[p]!==undefined) return; const n=o.q(e).c.length, x=Number.isInteger(a.c)&&a.c>=0&&a.c<n?a.c:norme(propre(a.x,60))&&propre(a.x,60); if(!x&&x!==0) return; e.r[p]=x; if(tous(e.r)) this.res(e); },
  res(e){ for(const p in e.r) gagner(p,o.pts(e,p)); phase('res',6000); },
  fin(e){ if(S.p==='vote') this.res(e); else if(++e.i<o.n) this.tour(e); else terminer(); },
  vue(e){ const q=o.q(e), a=`<p class="centre">${e.i+1} sur ${o.n}</p><div class="carte centre">${q.t}</div>`, f=`<p class="aidec">${o.aide}</p>`;
   if(S.p==='res') return {a,b:`<h2 class="centre">${o.bilan(e)}</h2>${S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i)+' : '+ditR(q.c,e.r[i]),'+'+o.pts(e,i))).join('')}`,f};
   return e.r[moi]===undefined?{a,b:`<div class="choix">${q.c.map((x,i)=>`<button data-a='{"c":${i}}' class="${o.coul?.[i]||''}">${x}</button>`).join('')}</div>`,o:autre(o.libre),f}:{a,b:attente(e),f}; }});
const memesR=(e,p)=>Object.values(e.r).filter(x=>pareil(x)===pareil(e.r[p])).length-1;
Object.assign(JEUX,{
 rupture:ecrireNoter('💔','La pire rupture','Largue quelqu’un, mais avec style','RUPTURES',RUPTURES,'Tu quittes quelqu’un…','C’est fini entre nous, parce que…'),
 surnom:ecrireNoter('🏷️','Le petit surnom','Trouve le surnom parfait','SURNOMS',SURNOMS,'Un petit surnom pour…','Mon petit… ma grosse…',{max:40,duree:50000,n:5}),
 courrier:ecrireNoter('💌','Le courrier du cœur','Donne le pire conseil amoureux','COURRIERS',COURRIERS,'On t’écrit :','Mon conseil…'),
 excuse:ecrireNoter('🙄','L’excuse bidon','La plus belle excuse gagne','EXCUSES',EXCUSES,'Explique-toi !','C’est pas ma faute, c’est…'),
 pub:ecrireNoter('📣','La pub pourrie','Vends-nous un truc nul','PUBS',PUBS,'Trouve le slogan pour…','Ton slogan…',{max:90}),
 legende:ecrireNoter('🖼️','Légende-moi ça','Raconte ce qui se passe ici','SCENES',SCENES,'Que se passe-t-il ?','Ta légende…',{max:110,gros:true}),
 clash:ecrireNoter('🎤','Clash en rimes','Trouve la rime qui tue','CLASHS',CLASHS,'Continue le clash, en rimant :','Ta rime…',{max:100,montrer:(e,i)=>`${CLASHS[e.q[e.i]]}<br><b class="pose">${esc(e.t[i])}</b>`,note:()=>'On clashe pour rire, pas pour blesser 😉'}),
 suite:ecrireNoter('📖','Et après ?','Invente la suite de l’histoire','SUITES',SUITES,'La suite, c’est toi !','Et là…',{max:180,duree:90000}),
 acro:ecrireNoter('🔠','Les initiales','Une phrase avec les lettres du mot','ACROS',ACROS,'Écris une phrase : un mot par lettre, dans l’ordre','Un mot par lettre…',{max:120,duree:90000,gros:true,valide:(e,x)=>initiales(x)===ACROS[e.q[e.i]],note:e=>`Exemple pour OK : « Ouistiti Kidnappé ». Il faut ${ACROS[e.q[e.i]].length} mots qui commencent par ${[...ACROS[e.q[e.i]]].join(', ')}.`}),
 swipe:voter({ico:'🔥',nom:'Le swipe',txt:'Profils absurdes : tu matches ou pas ?',n:10,libre:'Seulement si…',aide:'Même avis que les autres : +20 chacun.',coul:['bon','faux'],
  tour(e){ e.d=[SW_NOMS,SW_FAIT,SW_PLUS,SW_MOINS].map((l,k)=>tirerNeuf('SW'+k,l.length,1)[0]); },
  q:e=>({t:`<h2>${SW_NOMS[e.d[0]]}</h2><p>…${SW_FAIT[e.d[1]]}</p><p>💚 ${SW_PLUS[e.d[2]]}</p><p>🚩 mais ${SW_MOINS[e.d[3]]}</p>`,c:['❤️ Je matche','❌ Je passe']}),
  pts:(e,p)=>typeof e.r[p]==='string'?10:memesR(e,p)>0?20:0, bilan:e=>{ const v=Object.values(e.r), o=v.filter(x=>x===0).length; return !v.length?'Personne n’a swipé !':o===v.length?'💘 Tout le monde craque !':o?'😏 Ça se dispute déjà…':'🧊 Aucun match'; }}),
 mouton:voter({ico:'🐑',nom:'Le mouton noir',txt:'Choisis ce que les autres ne prendront pas',n:8,libre:'Autre chose, plus original…',aide:'Tu marques si PERSONNE n’a répondu comme toi.',
  debut(e){ e.q=tirerNeuf('MOUTONS',MOUTONS.length,8); }, q:e=>({t:`<h2>${MOUTONS[e.q[e.i]][0]}</h2>`,c:MOUTONS[e.q[e.i]].slice(1)}), pts:(e,p)=>memesR(e,p)?0:30, bilan:e=>Object.keys(e.r).some(p=>!memesR(e,p))?'🐑 Voilà les originaux !':'🐏 Un vrai troupeau !'}),
 telepa:{ico:'🧲',nom:'Télépathie amoureuse',txt:'Écrivez le même mot sans vous parler',
  init(e){ e.i=0; e.q=tirerNeuf('TELEPAS',TELEPAS.length,8); e.m=0; this.tour(e); }, tour(e){ if(actifs().length<2) return terminer(); e.r={}; phase('vote',30000); },
  action(e,p,a){ const x=propre(a.x,40); if(S.p==='vote'&&e.r[p]===undefined&&norme(x)){ e.r[p]=x; if(tous(e.r)) this.res(e); } },
  res(e){ let k=0; for(const p in e.r) if(memesR(e,p)>0){ gagner(p,60); k++; } if(k) e.m++; phase('res',5500); },
  fin(e){ if(S.p==='vote') this.res(e); else if(++e.i<8) this.tour(e); else terminer(); },
  vue(e){ const a=`<p class="centre">${e.i+1} sur 8 · connectés ${+e.m} fois</p><div class="carte centre"><h2>${TELEPAS[e.q[e.i]]}</h2></div>`; if(S.p==='vote') return {a,o:e.r[moi]===undefined?saisie('Un seul mot, le plus évident…',40):attente(e)};
   return {a,b:`<h2 class="centre">${Object.keys(e.r).some(p=>memesR(e,p)>0)?'💞 Connexion totale !':'📡 Pas de réseau entre vous…'}</h2>${S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i)+' : '+esc(e.r[i]),memesR(e,i)>0?'💘 +60':'')).join('')}`}; }},
 regard:{ico:'👀',nom:'Les yeux dans les yeux',txt:'Regardez-vous : le premier qui rit perd',
  init(e){ e.i=0; e.q=tirerNeuf('DISTRAIRE',DISTRAIRE.length,12); this.tour(e); }, tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.x=null; phase('pret',5000); },
  action(e,p,a){ if(S.p==='yeux'&&a.c===1){ e.x=p; for(const i of actifs()) if(i!==p) gagner(i,40); phase('res',4500); } },
  fin(e){ if(S.p==='pret') phase('yeux',30000); else if(S.p==='yeux'){ for(const i of actifs()) gagner(i,25); phase('res',4500); } else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const a=`<p class="centre">Manche ${e.i+1} sur 3</p>`; if(S.p==='pret') return {a,b:'<div class="gros centre">👀</div><h2 class="centre">Regardez-vous dans les yeux…</h2><p class="centre">En vrai ou en appel vidéo. Interdit de rire ou de sourire !</p>'};
   if(S.p==='res') return {a,b:`<h2 class="centre">${e.x?'😂 '+nom(e.x)+' a craqué !':'🗿 Personne n’a craqué, respect !'}</h2>`};
   const k=Math.min(3,Math.max(0,Math.floor((30000-(fin-Date.now()))/7500))); return {a,b:`<div class="carte centre"><p>👀 Ne lâche pas son regard</p><h2>${DISTRAIRE[e.q[e.i*4+k]]}</h2></div>`,c:`<button class="large faux" data-a='{"c":1}'>😂 J’ai ri, j’avoue</button>`}; }}
});
const ROBOT_DIT=['Bip boup, c’est la faute du wifi','Demande au grille-pain','J’ai redémarré, je ne sais plus','Mon petit boulon d’amour','Achetez-le, il est presque neuf !','Une chèvre arrive et mange tout','Et là, plus de batterie','Je te quitte, mais tu peux garder le chargeur','Change de pile, ça ira mieux','Même mon ventilateur a plus de souffle que toi'];
for(const k of ['rupture','surnom','courrier','excuse','pub','legende','clash','suite']) CERVEAU[k]=(e,c,t)=>S.p==='ecrit'&&e.t[moi]===undefined?t>6000?{x:auPif(ROBOT_DIT)}:undefined:noter10(e,t);
const MOTS_R=Object.fromEntries('A=Alors|B=Bernard|C=Chatouille|D=Des|E=Et|F=Fièrement|G=Gontran|H=Hier|I=Il|J=Jongle|K=Kiwi|L=Le|M=Mange|N=Neuf|O=Oursons|P=Papa|Q=Quand|R=Robot|S=Soudain|T=Tonton|U=Un|V=Vole|W=Wagon|X=Xylophone|Y=Yaourt|Z=Zèbre'.split('|').map(x=>x.split('=')));
Object.assign(CERVEAU,{
 acro(e,c,t){ if(S.p==='ecrit'&&e.t[moi]===undefined) return t>8000?{x:[...ACROS[e.q[e.i]]].map(l=>MOTS_R[l]).join(' ')}:undefined; return noter10(e,t); },
 swipe(e,c,t){ if(S.p==='vote'&&libreR(e)&&t>2500) return {c:hasard(2)}; },
 mouton(e,c,t){ if(S.p==='vote'&&libreR(e)&&t>2000) return {c:hasard(4)}; },
 telepa(e,c,t){ if(S.p==='vote'&&libreR(e)&&t>5000) return {x:auPif(['Resto','Cinéma','Parc','Bébé','Les yeux','Le sourire','Chocolat','Une rose','Fatigue','Plage','❤️ bip boup'])}; },
 regard(e,c,t){ if(S.p!=='yeux') return; c.a??=chance(.6)?6000+hasard(22000):1e9; if(t>c.a) return {c:1}; }
});
