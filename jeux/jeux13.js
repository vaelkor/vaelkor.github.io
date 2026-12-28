'use strict';
// Jeux 87 à 100 (et un de plus) : questions rapides, réflexes et mémoire. qcm = une question fabriquée par l'hôte dans e.c : {q, c: choix, b: bonne réponse, col}.
const qcm=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
  init(e){ e.i=0; o.debut?.(e); this.tour(e); }, tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; e.c=o.gen(e); phase('q',o.duree); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.c.c.length) return; e.r[p]=a.c; if(a.c===e.c.b){ e.w[p]=Math.round(40+60*Math.max(0,S.fin-Date.now())/o.duree); gagner(p,e.w[p]); } if(tous(e.r)) phase('rep',o.pause||3200); },
  fin(e){ if(S.p==='q') phase('rep',o.pause||3200); else if(++e.i<o.n) this.tour(e); else terminer(); },
  vue(e){ const {q,c,b,col}=e.c, r=S.p==='rep', m=e.r[moi], bt=c.map((x,i)=>`<button data-a='{"c":${i}}' ${r||m!==undefined?'disabled style="opacity:1"':''} class="${r&&i===b?'bon plein':m===i?(r?'faux plein':'sel'):''}">${x}</button>`);
   return {a:`<p class="centre">${e.i+1} sur ${o.n}</p><div class="carte centre">${q}</div>`,b:col?gx(col,bt,o.taille||''):`<div class="choix">${bt.join('')}</div>`,d:r?S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+(+e.w[i]):'❌')).join('')||'<p class="centre">Personne n’a répondu !</p>':m!==undefined?attente(e):''}; }});
/* Bonne réponse + pièges, mélangés */
const melQ=(q,bon,autres,x={})=>{ const c=melange([bon,...autres]); return {q,c,b:c.indexOf(bon),...x}; };
const pieges=(l,k,col,n)=>melange([...l.keys()].filter(i=>i!==k)).slice(0,n).map(i=>l[i][col]);
const TEINTES=[['ROUGE','#ff5a5a'],['BLEU','#5aa9ff'],['VERT','#46d27a'],['JAUNE','#ffd60a'],['ROSE','#ff8ad8'],['ORANGE','#ff9f43']];
const JUMEAUX=[['😀','😃'],['🙂','🙃'],['🌕','🌝'],['🐶','🐺'],['🍎','🍅'],['🕐','🕑'],['🐭','🐹'],['😗','😙'],['🔒','🔓'],['🍋','🍐'],['👍','👎'],['🐵','🙈'],['⭐','🌟'],['📕','📙'],['🦊','🐱'],['🍪','🥮']];
const FOULE=['🐐','🍕','👻','🦆','🍑','🐸','🎈','🍩'];
const SUITES_N=[()=>{ const a=1+hasard(20), k=2+hasard(9); return [0,1,2,3,4].map(i=>a+k*i); },()=>{ const k=2+hasard(6), a=60+hasard(40); return [0,1,2,3,4].map(i=>a-k*i); },()=>{ const a=1+hasard(5); return [0,1,2,3,4].map(i=>a*2**i); },()=>{ const a=1+hasard(6); return [0,1,2,3,4].map(i=>(a+i)**2); },()=>{ const l=[1+hasard(4),2+hasard(5)]; while(l.length<5) l.push(l.at(-1)+l.at(-2)); return l; },()=>{ const l=[1+hasard(9)], d=1+hasard(3); for(let i=0;i<4;i++) l.push(l.at(-1)+d+i); return l; }];
/* Jeux où chacun joue sur son écran, puis annonce son résultat. o.mieux = -1 si le plus petit gagne */
const course1=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
  init(e){ e.i=0; this.tour(e); }, tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.g=1+hasard(1e6); phase('pret',3000); },
  action(e,p,a){ if(S.p==='go'&&e.r[p]===undefined&&Number.isFinite(a.s)&&a.s>=o.min&&a.s<=o.max){ e.r[p]=Math.round(a.s); if(tous(e.r)) this.res(e); } },
  res(e){ Object.entries(e.r).sort((a,b)=>(b[1]-a[1])*(o.mieux||1)).forEach(([p,s],i,l)=>{ const k=l.findIndex(x=>x[1]===s); if(s>0) gagner(p,place[Math.min(3,k)]); }); phase('res',5000); },
  fin(e){ if(S.p==='pret') phase('go',o.duree+(o.marge??1500)); else if(S.p==='go') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const a=`<p class="centre">Manche ${e.i+1} sur 3</p>`; if(S.p==='pret') return {a,b:`<div class="gros centre">${o.ico}</div><h2 class="centre">${o.aide}</h2>`};
   if(S.p==='res') return {a,b:S.ordre.filter(i=>e.r[i]!==undefined).sort((x,y)=>(e.r[y]-e.r[x])*(o.mieux||1)).map((i,k)=>rang((k?'':'🏆 ')+nom(i),o.dire(e.r[i]))).join('')||'<h2 class="centre">Personne n’a fini !</h2>'};
   const L=locJ(o.nom+S.pas); L.t0??=performance.now(); return {a,...(e.r[moi]!==undefined||L.fini?{b:`<h2 class="centre">✅ ${o.dire(e.r[moi]??L.s)}</h2>`}:o.vue(e,L))}; },
  touche:o.touche});
const grilleOrdre=g=>{ const l=[...Array(16).keys()].map(i=>i+1); for(let i=15;i;i--){ g=(g*48271)%2147483647; const j=g%(i+1); [l[i],l[j]]=[l[j],l[i]]; } return l; };
const trouTaupe=(g,k)=>{ let x=g+k*7919; for(let i=0;i<4;i++) x=(x*48271)%2147483647; return x%9; };
const PAS_T=750;
Object.assign(JEUX,{
 vraifaux:qcm({ico:'⚖️',nom:'Vrai ou faux',txt:'10 affirmations bizarres',n:10,duree:12000,debut(e){ e.q=tirerNeuf('VRAIFAUX',VRAIFAUX.length,10); },gen:e=>{ const [t,v]=VRAIFAUX[e.q[e.i]]; return {q:`<h2>${t}</h2>`,c:['✅ Vrai','❌ Faux'],b:+v?0:1}; }}),
 capitales:qcm({ico:'🌍',nom:'Les capitales',txt:'Trouve la bonne ville',n:10,duree:12000,debut(e){ e.q=tirerNeuf('CAPITALES',CAPITALES.length,10); },gen:e=>{ const k=e.q[e.i]; return melQ(`<p>La capitale de ce pays ?</p><h2>${CAPITALES[k][0]}</h2>`,CAPITALES[k][1],pieges(CAPITALES,k,1,3)); }}),
 ortho:qcm({ico:'✏️',nom:'Ça s’écrit comment ?',txt:'Trouve le mot sans faute',n:10,duree:10000,debut(e){ e.q=tirerNeuf('ORTHO',ORTHO.length,10); },gen:e=>melQ('<h2>Lequel est bien écrit ?</h2>',ORTHO[e.q[e.i]][0],ORTHO[e.q[e.i]].slice(1))}),
 proverbes:qcm({ico:'🦉',nom:'Finis le proverbe',txt:'Mamie sera fière de toi',n:10,duree:14000,debut(e){ e.q=tirerNeuf('PROVERBES',PROVERBES.length,10); },gen:e=>{ const k=e.q[e.i]; return melQ(`<h2>${PROVERBES[k][0]}</h2>`,PROVERBES[k][1],pieges(PROVERBES,k,1,3)); }}),
 couleurs:qcm({ico:'🌈',nom:'La couleur piège',txt:'Quelle couleur ? Ne lis pas le mot !',n:12,duree:6000,pause:1800,gen:()=>{ const [m,c,...x]=melange(TEINTES); return melQ(`<p>De quelle couleur c’est écrit ?</p><div class="gros" style="color:${c[1]}">${m[0]}</div>`,c[0],[m[0],x[0][0],x[1][0]]); }}),
 foule:qcm({ico:'🔢',nom:'Combien il y en a ?',txt:'Compte vite dans la foule',n:8,duree:12000,gen:()=>{ const [a,b,c]=melange(FOULE), n=5+hasard(9), l=melange([...Array(n).fill(a),...Array(30-n).fill(0).map(()=>hasard(2)?b:c)]), p=melange([-3,-2,-1,1,2,3]).slice(0,3).map(d=>n+d); return melQ(`<p>Combien de ${a} ?</p><div style="font-size:1.6rem;line-height:1.5;max-width:15em;margin:auto">${l.join(' ')}</div>`,n,p); }}),
 intrus:qcm({ico:'🕵️',nom:'L’intrus',txt:'Un seul est différent, trouve-le',n:8,duree:15000,taille:'max-width:min(400px,54dvh)',gen:()=>{ const [x,y]=melange(melange(JUMEAUX)[0]), b=hasard(36); return {q:'<h2>Où est l’intrus ?</h2>',c:Array.from({length:36},(_,i)=>i===b?y:x),b,col:6}; }}),
 logique:qcm({ico:'🧮',nom:'La suite logique',txt:'Quel nombre vient après ?',n:8,duree:20000,gen:()=>{ const l=melange(SUITES_N)[0](), v=l[4], c=new Set(); while(c.size<3){ const x=v+hasard(13)-6; if(x!==v&&x>=0) c.add(x); } return melQ(`<h2 class="gros">${l.slice(0,4).join(' · ')} · ?</h2>`,v,[...c]); }}),
 grand:qcm({ico:'🐘',nom:'Le plus grand',txt:'Quel calcul donne le plus ?',n:10,duree:10000,gen:()=>{ const l=[]; while(l.length<4){ const q=calcul(1+hasard(1e9)); if(!l.some(x=>x.v===q.v||x.t===q.t)) l.push(q); } l.sort((a,b)=>b.v-a.v); return melQ('<h2>Lequel est le plus grand ?</h2>',l[0].t,l.slice(1).map(x=>x.t)); }}),
 anagramme:{ico:'🔤',nom:'Lettres mélangées',txt:'Remets le mot dans l’ordre',
  init(e){ e.q=tirerNeuf('ANAGR',MOTS5.length,8); e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; const m=norme(MOTS5[e.q[e.i]]); do e.l=melange([...m]).join(''); while(e.l===m); phase('q',30000); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]) return; const x=norme(propre(a.x,12)); if([...x].sort().join('')!==[...e.l].sort().join('')||!MOTS5.some(m=>norme(m)===x)) return; e.r[p]=Math.round(50+50*Math.max(0,S.fin-Date.now())/30000); gagner(p,e.r[p]); if(tous(e.r)) phase('res',3500); },
  fin(e){ if(S.p==='q') phase('res',3500); else if(++e.i<8) this.tour(e); else terminer(); },
  vue(e){ return {a:`<p class="centre">${e.i+1} sur 8</p><div class="gros centre" style="letter-spacing:.25em">${S.p==='res'?esc(MOTS5[e.q[e.i]]).toUpperCase():e.l.toUpperCase()}</div>`,o:S.p==='q'?(e.r[moi]?`<h2 class="centre">✅ Trouvé ! +${+e.r[moi]}</h2>`:saisie('Le mot…',12)):'',d:S.ordre.filter(i=>e.r[i]).map(i=>rang(nom(i),'✅ +'+(+e.r[i]))).join('')}; }},
 chiffres:{ico:'💾',nom:'Mémoire d’éléphant',txt:'Retiens un nombre de plus en plus long',
  init(e){ e.i=0; this.tour(e); }, tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.n=1+hasard(9)+Array.from({length:3+e.i},()=>hasard(10)).join(''); phase('voir',2200+e.i*450); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined) return; const x=propre(a.x,16).replace(/\D/g,''); if(!x) return; e.r[p]=x; if(x===e.n) gagner(p,20+10*e.i); if(tous(e.r)) phase('res',3500); },
  fin(e){ if(S.p==='voir') phase('q',15000); else if(S.p==='q') phase('res',3500); else if(++e.i<7) this.tour(e); else terminer(); },
  vue(e){ const a=`<p class="centre">${e.i+1} sur 7 · ${e.n.length} chiffres</p>`; return S.p==='voir'?{a,b:`<div class="gros centre" style="letter-spacing:.12em">${e.n}</div><p class="centre">Retiens-le !</p>`}:S.p==='q'?{a,o:e.r[moi]===undefined?saisie('C’était quoi ?',16,'numeric'):attente(e)}:{a,b:`<div class="gros centre">${e.n}</div>`,d:S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i)+' : '+esc(e.r[i]),e.r[i]===e.n?'✅ +'+(20+10*e.i):'❌')).join('')}; }},
 pileface:{ico:'🪙',nom:'Pile ou face',txt:'Une erreur et tu es éliminé',
  init(e){ e.v=actifs(); e.i=0; e.k=0; this.tour(e); }, tour(e){ e.v=e.v.filter(present); if(actifs().length<2) return terminer(); e.r={}; phase('q',10000); },
  action(e,p,a){ if(S.p==='q'&&e.v.includes(p)&&e.r[p]===undefined&&[0,1].includes(a.c)){ e.r[p]=a.c; if(e.v.every(i=>e.r[i]!==undefined||!present(i))) this.res(e); } },
  res(e){ e.p=hasard(2); const s=e.v.filter(i=>e.r[i]===e.p); for(const i of s) gagner(i,10); e.mort=s.length?e.v.filter(i=>!s.includes(i)):[]; if(s.length) e.v=s; e.g=e.v.length===1; if(e.g){ gagner(e.v[0],50); e.k++; } phase('res',3500); },
  fin(e){ if(S.p==='q') return this.res(e); if(e.g){ if(e.k>=3) return terminer(); e.v=actifs(); } if(++e.i>=30) terminer(); else this.tour(e); },
  vue(e){ const res=S.p==='res', d=e.v.includes(moi); return {a:`<p class="centre">Manche ${Math.min(3,e.k+(res&&e.g?0:1))} sur 3 · encore ${e.v.length} en jeu</p><div class="gros centre">${res?(e.p?'👑 Face':'🪙 Pile'):'🪙'}</div>`,b:res?`<h2 class="centre">${e.g?'🏆 '+nom(e.v[0])+' survit !':e.mort.length?'💀 Éliminé : '+e.mort.map(nom).join(', '):'Tout le monde reste en jeu !'}</h2>`:!d?'<h2 class="centre">💀 Éliminé, attends la prochaine manche</h2>':e.r[moi]===undefined?`<div class="choix">${bx({c:0},'🪙 Pile')}${bx({c:1},'👑 Face')}</div>`:attente(e)}; }},
 ordre:course1({ico:'🔟',nom:'De 1 à 16',txt:'Touche les nombres dans l’ordre, vite !',aide:'Touche 1, 2, 3… jusqu’à 16 !',duree:60000,min:1500,max:62000,mieux:-1,dire:s=>(s/1000).toFixed(2).replace('.',',')+' s',
  vue:(e,L)=>{ L.n??=1; return {b:gx(4,grilleOrdre(e.g).map(x=>`<button data-l="${x}" class="${x<L.n?'pale ouv':''}">${x<L.n?'✓':x}</button>`),'max-width:min(400px,58dvh)'),d:`<p class="centre">Cherche le ${L.n}</p>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini||+v!==L.n) return; if(++L.n>16){ L.fini=1; L.s=performance.now()-L.t0; agir({s:L.s}); } }}),
 mitraille:course1({ico:'👆',nom:'Mitraille',txt:'Tape le plus de fois en 8 secondes',aide:'Prépare ton doigt…',duree:8000,min:0,max:160,dire:s=>s+' coups',
  vue:(e,L)=>{ L.s??=0; return {b:`<button class="large pri" data-l="1" style="min-height:220px;touch-action:manipulation"><span class="gros">👆</span></button>`,d:`<div class="gros centre">${L.s}</div>`}; },
  touche(e,v,L){ if(S.p==='go'&&!L.fini) L.s++; }}),
 taupe:course1({ico:'🔨',nom:'Tape-taupe',txt:'Tape les taupes, pas la bombe',aide:'Une taupe : +1. Une bombe : −2 !',duree:20000,min:0,max:40,dire:s=>s+' taupes',
  vue:(e,L)=>{ L.s??=0; L.d??=-1; const k=Math.floor((performance.now()-L.t0)/PAS_T), q=trouTaupe(e.g,k), b=trouTaupe(e.g+13,k); return {b:gx(3,Array.from({length:9},(_,i)=>`<button data-l="${i}">${i===q&&L.d!==k?'<i>🐹</i>':i===b&&i!==q?'<i>💣</i>':''}</button>`),'max-width:min(360px,54dvh);touch-action:manipulation'),d:`<div class="gros centre">${L.s}</div>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini) return; const k=Math.floor((performance.now()-L.t0)/PAS_T), q=trouTaupe(e.g,k); if(+v===q&&L.d!==k){ L.d=k; L.s++; } else if(+v!==q&&+v===trouTaupe(e.g+13,k)) L.s=Math.max(0,L.s-2); }})
});
/* Fin du temps sur cet écran : on annonce son score ; et la taupe bouge */
setInterval(()=>{ const d={mitraille:8000,taupe:20000}[S?.jeu]; if(!d||S.p!=='go'||robot||!S.j[moi]||memL.t0===undefined||!memL.k?.endsWith(String(S.pas))||memL.fini) return; if(performance.now()-memL.t0>=d){ memL.fini=1; agir({s:memL.s||0}); } rendre(); },90);
for(const k of ['vraifaux','capitales','ortho','proverbes','couleurs','foule','intrus','logique','grand']) CERVEAU[k]=(e,c,t)=>{ if(S.p!=='q'||!libreR(e)) return; c.a??=2200+hasard(3500); if(t>c.a) return {c:chance(.65)?e.c.b:hasard(e.c.c.length)}; };
Object.assign(CERVEAU,{
 anagramme(e,c,t){ if(S.p!=='q'||e.r[moi]) return; c.a??=chance(.65)?9000+hasard(15000):1e9; if(t>c.a) return {x:MOTS5[e.q[e.i]]}; },
 chiffres(e,c,t){ if(S.p==='q'&&libreR(e)&&t>3000) return {x:chance(1-e.i*.1)?e.n:String(hasard(1e6))}; },
 pileface(e,c,t){ if(S.p==='q'&&e.v.includes(moi)&&libreR(e)&&t>1200) return {c:hasard(2)}; },
 ordre(e,c,t){ if(S.p!=='go'||!libreR(e)) return; c.a??=13000+hasard(9000); if(t>c.a) return {s:c.a}; },
 mitraille(e,c,t){ if(S.p==='go'&&libreR(e)&&t>8000) return {s:38+hasard(20)}; },
 taupe(e,c,t){ if(S.p==='go'&&libreR(e)&&t>20000) return {s:12+hasard(9)}; }
});
