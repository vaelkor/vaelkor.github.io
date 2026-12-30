'use strict';
// Lot 05 : 20 jeux « Réflexes et rapidité ». Tout est dans une fonction auto-appelée : aucune variable globale.
(()=>{
/* ---------- Outils ---------- */
const R=(g,k)=>{ let x=((g%2147483646)+k*7919)%2147483646+1; for(let i=0;i<3;i++) x=(x*48271)%2147483647; return x/2147483647; }; // hasard reproductible : même graine = même partie pour tous
const pick=(l,u)=>l[Math.floor(u*l.length)%l.length];
const sec=ms=>(ms/1000).toFixed(2).replace('.',',')+' s';
const bo=(v,a,b)=>Math.max(a,Math.min(b,v));
const L5=()=>locJ('a5'+S.jeu+S.pas);
const pad=(v,html,bg,x='',col='#fff')=>`<button data-p5="${v}" style="width:100%;min-height:40vh;border-radius:24px;font-size:1.8rem;line-height:1.3;background:${bg};color:${col};touch-action:manipulation;-webkit-touch-callout:none;${x}">${html}</button>`;
const manche=(e,n)=>`<p class="centre">Manche ${e.i+1} sur ${n}</p>`;
let AC=null;
function audio(){ if(robot) return null; try{ AC??=new (window.AudioContext||window.webkitAudioContext)(); if(AC.state==='suspended') AC.resume().catch(()=>{}); }catch{ AC=null; } return AC; }
function sonner(f,d=.15,type='sine',vol=.25){ const A=audio(); if(!A) return; try{ const o=A.createOscillator(), g=A.createGain(), t=A.currentTime; o.type=type; o.frequency.value=f; g.gain.setValueAtTime(vol,t); g.gain.exponentialRampToValueAtTime(.001,t+d); o.connect(g); g.connect(A.destination); o.start(t); o.stop(t+d+.05); }catch{} }
const testSon='<div class="choix" style="margin-top:12px"><button data-p5="test">🔊 Le BIP (tape !)</button><button data-p5="test2">🔈 Le boup (piège)</button></div>';

/* Jeux où chacun joue sur son écran puis envoie son score (comme course1, en plus souple). */
const solo=o=>{ const D=e=>typeof o.duree==='function'?o.duree(e):o.duree, m=o.mieux||1, vaut=o.vaut||(s=>s>0), n=o.manches||3;
 const fini=(L,s)=>{ if(L.fini) return; L.fini=1; L.s=bo(Math.round(s)||0,o.min,o.max); agir({s:L.s}); };
 return {ico:o.ico,nom:o.nom,txt:o.txt,s5:o,D,fini,son5:o.son,clavier5:o.clavier,
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.g=1+hasard(2e9); o.tour?.(e); phase('pret',o.pret||4000); },
  action(e,p,a){ if(S.p==='go'&&e.r[p]===undefined&&Number.isFinite(a.s)&&a.s>=o.min&&a.s<=o.max){ e.r[p]=Math.round(a.s); if(tous(e.r)) this.res(e); } },
  res(e){ const l=Object.entries(e.r).filter(x=>vaut(x[1])).sort((a,b)=>(b[1]-a[1])*m); l.forEach(([p,s])=>gagner(p,place[Math.min(3,l.findIndex(x=>x[1]===s))])); phase('res',4500); },
  fin(e){ if(S.p==='pret') phase('go',D(e)+(o.marge??2000)); else if(S.p==='go') this.res(e); else if(++e.i<n) this.tour(e); else terminer(); },
  vue(e){ const a=manche(e,n);
   if(S.p==='pret') return {a,b:`<div class="gros centre">${o.ico}</div><h2 class="centre">${o.aide}</h2>${o.pretX||''}`};
   if(S.p==='res') return {a,b:`<div class="carte">${S.ordre.filter(i=>e.r[i]!==undefined).sort((x,y)=>(vaut(e.r[y])-vaut(e.r[x]))||(e.r[y]-e.r[x])*m).map((i,k)=>rang((k||!vaut(e.r[i])?'':'🏆 ')+nom(i),o.dire(e.r[i]))).join('')||'<h2 class="centre">Personne n’a fini !</h2>'}</div>`};
   const L=L5(); if(L.t0===undefined){ L.t0=performance.now(); L.s=0; o.prep?.(e,L); }
   if(e.r[moi]!==undefined||L.fini) return {a,b:`<h2 class="centre">${o.dire(e.r[moi]??L.s)}</h2>${attente(e)}`};
   return {a,...o.vue(e,L,performance.now()-L.t0)}; },
  touche5(e,v,L,now){ if(S.p!=='go'||L.fini||L.t0===undefined||e.r[moi]!==undefined) return; o.touche(e,v,L,now-L.t0,s=>fini(L,s)); },
  lache5(e,L,now){ if(S.p!=='go'||!o.lache||L.fini||L.t0===undefined||e.r[moi]!==undefined) return; o.lache(e,L,now-L.t0,s=>fini(L,s)); }};
};
/* Le robot d'un jeu solo : il annonce un score crédible une fois son temps écoulé */
const soloR=(T,f)=>(e,c,t)=>{ if(S.p!=='go'||!libreR(e)) return; c.v??=f(e); if(t>(typeof T==='function'?T(e,c):T)) return {s:c.v}; };

/* ---------- Banques ---------- */
const MANGE=['🍕','🍔','🍟','🌭','🍿','🥐','🥖','🧀','🥚','🍳','🥞','🧇','🥓','🍗','🍝','🍜','🍣','🍤','🍙','🍰','🎂','🍩','🍪','🍫','🍭','🍎','🍌','🍇','🍉','🍓','🥕','🌽','🥦','🥑','🍋','🥨','🌮','🥗','🍦','🍑'];
const PASMANGE=['🧦','👟','🔑','📱','💡','🔨','🧸','🎈','⚽','🪑','🧲','🧽','🪥','🧻','📎','✏️','🧱','🪨','🕯️','💍','🎸','🚗','🧯','🪣','🔋','🧴','👓','🎩','🧤','📚','⏰','🛁','🪀','🧨','📦','🔧'];
const LEURRES=['Attrape-le !','Pas moi !','Attrape-toi !','Laisse-moi !','Attrape-lui !','Atrape-moi !','Lâche-moi !','Attrape-nous !'];
const CARTES5=['🐙','🦑','🐸','🐢','🍩','🥯','🎃','🍊','🐝','🦄'];
const NOTES=[523,587,659,784,880,1047];

/* ---------- Calendriers tirés de la graine ---------- */
const feux=g=>{ const l=[[0,2]]; let t=1000,k=0; while(t<17000){ l.push([t,0]); t+=700+R(g,k++)*1600; if(R(g,k++)<.6){ l.push([t,1]); t+=350+R(g,k++)*250; } l.push([t,2]); t+=600+R(g,k++)*1500; } return l; };
const feuA=(l,t)=>{ let c=2; for(const [d,x] of l){ if(d>t) break; c=x; } return c; };
const actif=(l,t)=>l.findIndex(([s,d])=>t>=s&&t<s+d);
const cibles5=g=>{ const l=[]; let t=600; for(let k=0;k<14;k++){ const d=1500-k*45; l.push([t,d,10+R(g,k*2)*80,10+R(g,k*2+1)*78]); t+=d+250; } return l; };
const pluie=g=>{ const l=[]; let t=900,k=0; while(t<31000){ const st=Math.max(110,240-k*3), a=Math.floor(R(g,k*3)*3); l.push([t,a,st]); if(k>8&&R(g,k*3+1)<.3) l.push([t,(a+1+Math.floor(R(g,k*3+2)*2))%3,st]); t+=Math.max(270,760-k*14); k++; } return l; };
const aliment=(g,k)=>{ const ok=R(g,k*2)<.5; return [ok,pick(ok?MANGE:PASMANGE,R(g,k*2+1))]; };
const fleche=(g,k)=>[Math.floor(R(g,k*2)*4),R(g,k*2+1)<.35];
const posCase=(g,k,j,cols,rows)=>{ const ids=[...Array(cols*rows).keys()].sort((a,b)=>R(g,k*40+a)-R(g,k*40+b)), c=ids[j]; return [(c%cols+.5)/cols*100+(R(g,k*40+30+j)-.5)*8,(Math.floor(c/cols)+.5)/rows*100+(R(g,k*40+35+j)-.5)*8]; };

Object.assign(JEUX,{
/* 1 */
a5feux:solo({ico:'🚦',nom:'Feu vert, feu rouge',txt:'Tape à fond au vert… et jamais au rouge',aide:'Vert : tape à fond ! Orange : stop. Rouge : chaque tap coûte 5 points !',duree:15000,min:-400,max:300,dire:s=>'🚦 '+s+' pts',clavier:{Space:'1'},
 prep(e,L){ L.l=feux(e.g); },
 touche(e,v,L,t){ const c=feuA(L.l,t); L.s+=c===0?1:c===2?-5:0; L.f=[c,t]; },
 vue(e,L,t){ const c=feuA(L.l,t); return {b:pad('1',['🟢 TAPE !','🟠 Stop…','🔴 PAS TOUCHE'][c],['#1f9d67','#d98a00','#b8323f'][c]),d:`<div class="gros centre">${L.s}</div><p class="centre">${L.f&&L.f[0]===2&&t-L.f[1]<500?'😱 −5 !':'&nbsp;'}</p>`}; }}),
/* 2 */
a5jongle:solo({ico:'🤹',nom:'Le jongleur',txt:'Garde les balles en l’air, il en arrive de plus en plus',aide:'Touche une balle quand elle redescend pour la relancer. Une balle au sol : −1 vie. 3 vies, 30 secondes !',duree:30000,min:0,max:400,dire:s=>'🤹 '+s+' jongles',
 prep(e,L){ L.b=[]; L.lt=0; L.vies=3; },
 tick(e,L,t,ok){ const dt=Math.min(.1,(t-L.lt)/1000), n=t<800?0:t<11000?1:t<21000?2:3; L.lt=t;
  while(L.b.length<n) L.b.push({x:20+Math.random()*60,y:8,vx:(Math.random()-.5)*20,vy:0});
  for(const b of L.b){ b.vy+=55*dt; b.x+=b.vx*dt; b.y+=b.vy*dt; if(b.x<7){ b.x=7; b.vx=Math.abs(b.vx); } if(b.x>93){ b.x=93; b.vx=-Math.abs(b.vx); } if(b.y<6){ b.y=6; b.vy=Math.abs(b.vy)*.4; }
   if(b.y>=94){ L.vies--; L.boum=[t,b.x]; Object.assign(b,{x:20+Math.random()*60,y:8,vx:0,vy:0}); } }
  if(L.vies<=0) ok(L.s); },
 bout:(e,L)=>L.s,
 touche(e,v,L,t){ const m=/^b([0-2])$/.exec(v), b=m&&L.b[+m[1]]; if(!b||b.vy<0) return; b.vy=-(62+Math.random()*12); b.vx=(Math.random()-.5)*45; L.s++; L.fb=t; },
 vue(e,L,t){ const h=L.b.map((b,i)=>`<button data-p5="b${i}" aria-label="Balle ${i+1}" style="left:${b.x.toFixed(1)}%;top:${b.y.toFixed(1)}%;translate:-50% -50%;width:68px;max-width:none;height:68px;font-size:3rem;line-height:1">${['🏐','🎾','🏀'][i]}</button>`).join('')+(L.boum&&t-L.boum[0]<600?`<b style="position:absolute;left:${L.boum[1].toFixed(1)}%;bottom:4px;translate:-50% 0;font-size:2rem;pointer-events:none">💥</b>`:'');
  return {b:`<div class="terrain" style="touch-action:manipulation">${h||'<h2 class="centre" style="padding-top:20vh">Prépare-toi…</h2>'}</div>`,d:`<p class="centre"><b style="font-size:1.6rem">${L.s}</b> jongles · ${'❤️'.repeat(Math.max(0,L.vies))||'💀'}</p>`}; }}),
/* 3 */
a5equilibre:solo({ico:'🤸',nom:'L’équilibriste',txt:'Garde le funambule au centre du fil malgré le vent',aide:'Le funambule penche tout seul et le vent souffle : tape ⬅️ ou ➡️ pour le ramener dans la zone verte. Reste-y le plus longtemps possible !',duree:20000,min:0,max:100,dire:s=>'🤸 '+s+' % du temps au centre',clavier:{ArrowLeft:'g',ArrowRight:'d'},
 prep(e,L){ L.x=0; L.v=0; L.g=0; L.ng=0; L.lt=0; L.in=0; L.chute=-1e9; L.nch=0; },
 tick(e,L,t){ const dt=Math.min(.1,(t-L.lt)/1000); L.lt=t; if(t-L.chute<1500){ L.x=0; L.v=0; return; }
  if(t>=L.ng){ L.g=(Math.random()-.5)*(65+t/1000*6.5); L.ng=t+600; }
  L.v=(L.v+(L.x*2+L.g)*dt)*.99; L.x+=L.v*dt; if(Math.abs(L.x)<25) L.in+=dt*1000; if(Math.abs(L.x)>=100){ L.chute=t; L.nch++; } },
 bout:(e,L)=>Math.round(L.in/200),
 touche(e,v,L,t){ if(t-L.chute<1500) return; if(v==='g') L.v-=22; else if(v==='d') L.v+=22; },
 vue(e,L,t){ const ch=t-L.chute<1500, pos=(L.x+100)/2;
  return {b:`<div style="position:relative;height:120px;border-radius:18px;background:var(--c);overflow:hidden"><i style="position:absolute;left:37.5%;width:25%;top:0;bottom:0;background:#1f9d6755;border-inline:2px solid #1f9d67"></i><i style="position:absolute;left:0;right:0;bottom:24px;height:3px;background:#c9a26b"></i><span style="position:absolute;left:${pos.toFixed(1)}%;bottom:26px;translate:-50% 0;font-size:3.4rem;line-height:1;rotate:${(L.x*.5).toFixed(1)}deg;transform-origin:50% 100%">${ch?'😵':'🤸'}</span><span style="position:absolute;top:6px;${L.g>0?'left:8px':'right:8px'};font-size:1.4rem;opacity:${Math.min(1,Math.abs(L.g)/60).toFixed(2)}">${L.g>0?'💨➡️':'⬅️💨'}</span></div><p class="centre">${ch?'Patatras ! Il remonte sur le fil…':Math.abs(L.x)<25?'✅ Dans la zone verte':'⚠️ Ramène-le au centre !'}</p><div class="choix"><button data-p5="g" aria-label="Pousser à gauche" style="min-height:26vh;font-size:2.6rem">⬅️</button><button data-p5="d" aria-label="Pousser à droite" style="min-height:26vh;font-size:2.6rem">➡️</button></div>`,d:`<p class="centre">Au centre : ${Math.round(L.in/200)} % · chutes : ${L.nch}</p>`}; }}),
/* 4 */
a5fond:solo({ico:'🎯',nom:'La cible qui fond',txt:'Touche chaque cible avant qu’elle disparaisse',aide:'Plus tu touches vite, plus ça rapporte. Tape à côté : −10 !',duree:21100,min:-400,max:1400,dire:s=>'🎯 '+s+' pts',
 prep(e,L){ L.l=cibles5(e.g); L.pris={}; },
 touche(e,v,L,t){ if(v==='vide'){ L.s-=10; L.fb=['−10',t,50,50]; return; } const k=actif(L.l,t); if(k<0||v!=='c'+k||L.pris[k]) return; const [s,d,x,y]=L.l[k], p=Math.max(5,Math.round(100*(1-(t-s)/d))); L.s+=p; L.pris[k]=1; L.fb=['+'+p,t,x,y]; },
 vue(e,L,t){ const k=actif(L.l,t); let h='';
  if(k>=0&&!L.pris[k]){ const [s,d,x,y]=L.l[k], z=Math.round(26+90*(1-(t-s)/d)); h=`<button data-p5="c${k}" aria-label="Cible" style="left:${x}%;top:${y}%;translate:-50% -50%;width:${z}px;max-width:none;height:${z}px;font-size:${Math.round(z*.85)}px;line-height:1">🎯</button>`; }
  if(L.fb&&t-L.fb[1]<500) h+=`<b style="position:absolute;left:${L.fb[2]}%;top:${L.fb[3]}%;translate:-50% -50%;font-size:1.5rem;color:var(--j);pointer-events:none">${L.fb[0]}</b>`;
  return {b:`<div class="terrain" data-p5="vide" style="touch-action:manipulation">${h}</div>`,d:`<div class="gros centre">${L.s}</div>`}; }}),
/* 5 */
a5metronome:solo({ico:'🥁',nom:'Le métronome',txt:'4 coups pour l’oreille, puis garde le rythme sans aide',aide:'Écoute et regarde 4 coups… puis continue à taper au même rythme, 8 fois, sans aide !',son:1,pretX:'<div class="choix" style="margin-top:12px;grid-template-columns:1fr"><button data-p5="test">🔊 Tester le son</button></div>',
 duree:e=>1000+12*e.x+500,min:0,max:1500,mieux:-1,vaut:s=>s<400,clavier:{Space:'tap'},
 dire:s=>s>=400?'🙉 Hors rythme…':'🥁 '+s+' ms d’écart en moyenne',
 tour(e){ e.x=450+hasard(31)*10; },
 prep(e,L){ L.taps=[]; L.sb=0; },
 tick(e,L,t){ while(L.sb<4&&t>=1000+L.sb*e.x){ sonner(L.sb?880:1175,.09,'square',.12); L.sb++; } },
 bout(e,L){ const deb=1000+3.5*e.x, tp=L.taps.filter(x=>x>=deb); let tot=0; for(let j=4;j<12;j++){ const b=1000+j*e.x; tot+=Math.min(400,...tp.map(x=>Math.abs(x-b))); } return tot/8+Math.max(0,tp.length-8)*60; },
 touche(e,v,L,t){ if(L.taps.length<60) L.taps.push(t); },
 vue(e,L,t){ const j=Math.floor((t-1000)/e.x), lum=j>=0&&j<4&&t-1000-j*e.x<150, n=L.taps.filter(x=>x>=1000+3.5*e.x).length;
  return {b:pad('tap',`<span style="font-size:5rem">${lum?'🔴':'⚫'}</span><br>${t<1000?'Prêt…':j<4?'Écoute : '+(j+1):'À toi ! Continue le rythme'}`,lum?'#7c2f45':'#2a2350'),d:`<p class="centre">${j>=4?'Tapes : '+Math.min(n,8)+' sur 8':'Retiens le tempo…'}</p>`}; }}),
/* 6 */
a5tri:solo({ico:'🍽️',nom:'Ça se mange ?',txt:'Trie à toute vitesse ce qui se mange et ce qui ne se mange pas',aide:'Ça se mange ou pas ? Réponds vite, une erreur te bloque un instant !',duree:25000,min:-100,max:200,dire:s=>'🍽️ '+s+' pts',clavier:{ArrowLeft:'o',ArrowRight:'n'},
 prep(e,L){ L.n=0; L.bloc=0; },
 touche(e,v,L,t){ if(t<L.bloc||(v!=='o'&&v!=='n')) return; const [ok]=aliment(e.g,L.n); if((v==='o')===ok) L.s++; else { L.s--; L.bloc=t+700; } L.n++; },
 vue(e,L,t){ const [,x]=aliment(e.g,L.n), b=t<L.bloc?'disabled':''; return {b:`<div class="carte centre" style="font-size:5.5rem;line-height:1.2">${x}</div><div class="choix" style="margin-top:10px"><button data-p5="o" ${b} style="min-height:96px;background:#1c7a55;color:#fff">😋 Ça se mange</button><button data-p5="n" ${b} style="min-height:96px;background:#7c2f45;color:#fff">🚫 Pas du tout</button></div>`,d:`<p class="centre">${b?'Raté ! Petite pause…':'Score : '+L.s}</p>`}; }}),
/* 7 */
a5attrape:solo({ico:'🏃',nom:'Attrape-moi !',txt:'Le bon bouton saute partout, les faux te piègent',aide:'Touche seulement le bouton « Attrape-moi ! ». Les autres te coûtent 2 points.',duree:15000,min:-80,max:90,dire:s=>'🏃 '+s+' attrapés',
 prep(e,L){ L.k=0; L.dep=0; },
 tick(e,L,t){ if(t-L.dep>Math.max(480,1150-L.s*45)){ L.k++; L.dep=t; } },
 touche(e,v,L,t){ if(v==='moi'){ L.s++; L.fb=['+1',t]; } else if(v[0]==='l'){ L.s-=2; L.fb=['−2 😈',t]; } else return; L.k++; L.dep=t; },
 vue(e,L,t){ const nl=Math.min(4,1+Math.floor(Math.max(0,L.s)/3)), b=(v,x,j)=>{ const [px,py]=posCase(e.g,L.k,j,3,4); return `<button data-p5="${v}" style="left:${px}%;top:${py}%;translate:-50% -50%;width:auto;max-width:none;aspect-ratio:auto;padding:9px 11px;font-size:.95rem;white-space:nowrap;background:var(--j);color:#2b2100">${x}</button>`; };
  return {b:`<div class="terrain">${b('moi','Attrape-moi !',0)}${Array.from({length:nl},(_,j)=>b('l'+j,pick(LEURRES,R(e.g,L.k*9+j)),j+1)).join('')}</div>`,d:`<div class="gros centre">${L.s}</div><p class="centre">${L.fb&&t-L.fb[1]<500?L.fb[0]:'&nbsp;'}</p>`}; }}),
/* 8 */
a5bip:solo({ico:'👂',nom:'Oreilles de lynx',txt:'Monte le son : tape au BIP aigu, pas au boup grave',aide:'Monte le son ! Tape dès le BIP aigu. Le boup grave est un piège.',son:1,pretX:testSon,duree:9000,min:0,max:2000,mieux:-1,vaut:s=>s<2000,clavier:{Space:'tap'},
 dire:s=>s>=2000?'😅 Raté (trop tôt ou trop tard)':'👂 '+s+' ms',
 tour(e){ e.x=2000+hasard(4500); e.l=Array.from({length:hasard(3)},()=>700+hasard(Math.max(1,e.x-1400))).sort((a,b)=>a-b); },
 bout:()=>2000,
 prep(e,L){ L.jl=0; },
 tick(e,L,t,ok){ while(L.jl<e.l.length&&t>=e.l[L.jl]){ sonner(196,.3,'square',.13); L.jl++; } if(L.jx===undefined&&t>=e.x){ sonner(1320,.2,'sine',.4); L.jx=t; } if(L.jx!==undefined&&t-L.jx>2000) ok(2000); },
 touche(e,v,L,t,ok){ ok(L.jx===undefined?2000:t-L.jx); },
 vue(){ return {b:pad('tap','👂<br><small style="font-size:1rem">Écoute… tape au BIP aigu</small>','#14122e')}; }}),
/* 9 */
a5cameleon:solo({ico:'🦎',nom:'Le caméléon',txt:'Une case change de couleur tout doucement : repère-la',aide:'Une des 25 cases va changer lentement de couleur. Touche-la dès que tu la vois ! Erreur : +1,5 s',duree:14000,min:0,max:30000,mieux:-1,vaut:s=>s<15000,
 dire:s=>s>=15000?'🦎 Pas trouvé…':'🦎 Trouvé en '+sec(s),
 tour(e){ e.k=hasard(25); e.h=hasard(360); e.d=1200+hasard(2500); },
 bout:()=>15000,
 prep(e,L){ L.pen=0; },
 touche(e,v,L,t,ok){ if(v==='c'+e.k&&t>=e.d) ok(t-e.d+L.pen); else { L.pen+=1500; L.fb=t; } },
 vue(e,L,t){ return {b:gx(5,Array.from({length:25},(_,i)=>{ const dt=i===e.k?Math.max(0,t-e.d)/1000:0; return `<button data-p5="c${i}" aria-label="Case ${i+1}" style="background:hsl(${(e.h+dt*12)%360} 65% ${55+dt*1.5}%)"></button>`; }),'max-width:min(420px,56dvh);gap:6px'),d:`<p class="centre">${L.fb&&t-L.fb<700?'❌ Pas celle-là ! +1,5 s':'Pénalités : '+sec(L.pen)}</p>`}; }}),
/* 10 */
a5fleches:solo({ico:'🧭',nom:'Flèches folles',txt:'Flèche bleue : même sens. Rouge : sens inverse !',aide:'🔵 Flèche bleue : tape dans son sens. 🔴 Flèche rouge : tape dans le sens INVERSE !',duree:20000,min:-100,max:150,dire:s=>'🧭 '+s+' pts',clavier:{ArrowUp:'0',ArrowRight:'1',ArrowDown:'2',ArrowLeft:'3'},
 prep(e,L){ L.n=0; L.bloc=0; },
 touche(e,v,L,t){ if(t<L.bloc||!['0','1','2','3'].includes(v)) return; const [d,inv]=fleche(e.g,L.n); if(+v===(inv?(d+2)%4:d)) L.s++; else { L.s--; L.bloc=t+600; } L.n++; },
 vue(e,L,t){ const [d,inv]=fleche(e.g,L.n), b=t<L.bloc?'disabled':'', f=i=>`<button data-p5="${i}" ${b} aria-label="${['Haut','Droite','Bas','Gauche'][i]}" style="--ft:2rem">${'↑→↓←'[i]}</button>`, v='<i></i>';
  return {b:`<div class="centre"><span style="display:inline-grid;place-items:center;width:140px;height:140px;border-radius:50%;background:${inv?'#c0392b':'#2b7fff'};color:#fff;font-size:5.5rem;font-weight:800">${'↑→↓←'[d]}</span></div>${gx(3,[v,f(0),v,f(3),v,f(1),v,f(2),v],'max-width:280px')}`,d:`<p class="centre">${b?'Raté ! Petite pause…':'Score : '+L.s+' · 🔵 même sens · 🔴 inverse'}</p>`}; }}),
/* 11 */
a5esquive:solo({ico:'☄️',nom:'Pluie de météores',txt:'Change de couloir et esquive, ça tombe de plus en plus vite',aide:'Touche un couloir (ou ⬅️ ➡️) pour esquiver. 3 vies, tiens 30 secondes !',duree:30000,manches:2,min:0,max:33000,dire:s=>s>=30000?'🏁 Survécu ! '+'❤️'.repeat(Math.round((s-30000)/1000)):'☄️ Tenu '+sec(s),clavier:{ArrowLeft:'g',ArrowRight:'d'},
 prep(e,L){ L.l=pluie(e.g); L.v=1; L.vies=3; L.vu={}; L.boum=-1e9; },
 tick(e,L,t,ok){ L.l.forEach(([s,l,st],k)=>{ if(!L.vu[k]&&t>=s+5*st){ L.vu[k]=1; if(l===L.v){ L.vies--; L.boum=t; } } }); if(L.vies<=0) ok(t); },
 bout:(e,L)=>30000+L.vies*1000,
 touche(e,v,L){ if(v==='g') L.v=Math.max(0,L.v-1); else if(v==='d') L.v=Math.min(2,L.v+1); else if(/^v[012]$/.test(v)) L.v=+v[1]; },
 vue(e,L,t){ const o={}; for(const [s,l,st] of L.l){ if(t<s) break; const r=Math.floor((t-s)/st); if(r<=5) o[r*3+l]=1; }
  const c=Array.from({length:18},(_,i)=>{ const r=Math.floor(i/3), l=i%3; return `<button data-p5="v${l}" aria-label="Couloir ${l+1}" style="aspect-ratio:auto;min-height:44px;background:${r===5?'var(--c2)':'var(--c)'}">${r===5&&l===L.v?(t-L.boum<450?'💥':'🛸'):o[i]?'☄️':''}</button>`; });
  return {b:`${gx(3,c,'max-width:360px;gap:4px')}<div class="choix" style="max-width:360px;margin:auto"><button data-p5="g" style="font-size:1.8rem">⬅️</button><button data-p5="d" style="font-size:1.8rem">➡️</button></div>`,d:`<p class="centre">${'❤️'.repeat(Math.max(0,L.vies))||'💀'} · ${sec(t)}</p>`}; }}),
/* 12 */
a5lache:solo({ico:'🎈',nom:'Lâche tout !',txt:'Garde le doigt appuyé et lâche pile dans la zone verte',aide:'Maintiens appuyé : la jauge monte de plus en plus vite. Lâche dans la zone verte ! Trop tard : ça éclate.',duree:9000,min:0,max:100,dire:s=>s?'🎈 '+s+' / 100':'💥 Éclaté (ou jamais lâché) !',clavier:{Space:'tiens'},
 tour(e){ e.x=50+hasard(36); e.v=1400+hasard(1200); },
 prep(e,L){ L.h=undefined; },
 bout:()=>0,
 niv:(e,d)=>100*Math.pow(Math.max(0,d)/e.v,1.4),
 tick(e,L,t,ok){ if(L.h!==undefined&&JEUX.a5lache.s5.niv(e,t-L.h)>100) ok(0); },
 touche(e,v,L,t){ if(v==='tiens'&&L.h===undefined) L.h=t; },
 lache(e,L,t,ok){ if(L.h===undefined) return; const p=JEUX.a5lache.s5.niv(e,t-L.h); ok(p>100?0:Math.max(1,Math.round(100-Math.abs(p-e.x-5)*5))); },
 vue(e,L,t){ const p=L.h===undefined?0:Math.min(100,JEUX.a5lache.s5.niv(e,t-L.h));
  return {b:`<div style="position:relative;height:44px;border-radius:12px;background:var(--c);overflow:hidden"><i style="position:absolute;left:${e.x}%;width:10%;top:0;bottom:0;background:#1f9d6799;border-inline:2px solid #1f9d67"></i><i style="position:absolute;left:0;top:0;bottom:0;width:${p}%;background:var(--j);opacity:.7"></i></div><div class="centre" style="font-size:${(2+p/22).toFixed(2)}rem;height:7.5rem;display:grid;place-items:center">🎈</div>${pad('tiens',L.h===undefined?'👇 Maintiens appuyé':'Tiens… tiens…','#6a4bc4','min-height:26vh')}`}; }}),
/* 13 */
a5tir:solo({ico:'🦆',nom:'Tir forain',txt:'8 balles : tire quand le canard passe au milieu',aide:'Le canard fait des allers-retours de plus en plus vite. Tire quand il croise la ligne rouge !',duree:20000,min:0,max:800,dire:s=>'🦆 '+s+' pts',clavier:{Space:'tir'},
 prep(e,L){ L.ph=R(e.g,1); L.lt=0; L.n=0; L.cd=0; },
 x:L=>{ const f=((L.ph||0)%1+1)%1; return 4+92*(f<.5?f*2:2-f*2); },
 tick(e,L,t){ L.ph+=(t-L.lt)/Math.max(650,1700-L.n*130); L.lt=t; },
 bout:(e,L)=>L.s,
 touche(e,v,L,t,ok){ if(t<L.cd) return; const p=Math.max(0,Math.round(100-Math.abs(JEUX.a5tir.s5.x(L)-50)*5)); L.s+=p; L.n++; L.cd=t+300; L.fb=[p,t]; if(L.n>=8) ok(L.s); },
 vue(e,L,t){ const f=((L.ph||0)%1+1)%1;
  return {b:`<div style="position:relative;height:120px;border-radius:18px;background:var(--c);overflow:hidden"><i style="position:absolute;left:50%;top:0;bottom:0;width:3px;margin-left:-1.5px;background:var(--r)"></i><span style="position:absolute;left:${JEUX.a5tir.s5.x(L).toFixed(1)}%;top:50%;translate:-50% -50%;font-size:3.2rem;${f<.5?'scale:-1 1':''}">🦆</span></div><p class="centre">${L.fb&&t-L.fb[1]<600?(L.fb[0]>=80?'🎯 +':'+')+L.fb[0]:'&nbsp;'}</p>${pad('tir','💥 TIR !','#b8323f','min-height:26vh')}`,d:`<p class="centre">🎯 ${L.s} pts · balles : ${'🔸'.repeat(Math.max(0,8-L.n))}</p>`}; }}),

/* 14 : la bombe à retardement, version courage */
a5dernier:{ico:'💣',nom:'Le dernier qui tape',txt:'Tape le plus tard possible… mais avant que ça pète',anim5:1,
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.x=3000+hasard(7000); phase('go',12000); },
 action(e,p,a){ if(S.p!=='go'||a.m!==e.i||e.r[p]!==undefined||!Number.isFinite(a.ms)||a.ms<0||a.ms>=e.x) return; e.r[p]=Math.round(a.ms); if(tous(e.r)) this.res(e); },
 res(e){ Object.entries(e.r).sort((a,b)=>b[1]-a[1]).forEach(([p],k)=>gagner(p,place[Math.min(3,k)])); phase('res',4500); },
 fin(e){ if(S.p==='go') this.res(e); else if(++e.i<4) this.tour(e); else terminer(); },
 touche5(e,v,L,now){ if(S.p!=='go'||L.t0===undefined||L.ms!==undefined||e.r[moi]!==undefined) return; const t=now-L.t0; if(t>=e.x) return; L.ms=t; agir({m:e.i,ms:Math.round(t)}); },
 vue(e){ const a=manche(e,4);
  if(S.p==='res') return {a,b:`<div class="carte"><h2 class="centre">💥 Boum à ${sec(e.x)}</h2>${S.ordre.filter(i=>e.r[i]!==undefined||!S.j[i].abs).sort((x,y)=>(e.r[y]??-1)-(e.r[x]??-1)).map((i,k)=>rang((k||e.r[i]===undefined?'':'🏆 ')+nom(i),e.r[i]!==undefined?'tapé à '+sec(e.r[i]):'💥 trop tard')).join('')}</div>`};
  const L=L5(); L.t0??=performance.now(); const t=performance.now()-L.t0, boum=t>=e.x, mien=e.r[moi]??L.ms;
  return {a,b:pad('tap',boum?'💥 BOUM !':mien!==undefined?'😮‍💨 Tapé à '+sec(mien):`<span style="font-size:4.5rem">🧨</span><br>${sec(t)}`,boum?'#b8323f':mien!==undefined?'#1c7a55':'#3b2a5c'),d:`<p class="centre">${Object.keys(e.r).length} sur ${actifs().length} ont tapé · le dernier à taper avant l’explosion gagne</p>`}; }},

/* 15 : enchère hollandaise */
a5enchere:{ico:'💎',nom:'L’enchère qui fond',txt:'Le prix chute à vue d’œil : le premier qui tape achète',anim5:1,
 init(e){ e.i=0; e.my=tirer(6,2); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.w=null; e.m=e.my.includes(e.i); e.v=e.m?hasard(101):20+hasard(71); phase('vu',2800); },
 prix:ms=>Math.max(0,Math.round(100-ms/60)),
 action(e,p,a){ if(S.p!=='go'||a.m!==e.i||e.w||!S.j[p]||!Number.isFinite(a.ms)) return; const ms=bo(a.ms,0,Math.max(0,Date.now()-e.h+300)); e.w=p; e.px=this.prix(ms); e.gain=e.v-e.px; if(e.gain>=0) gagner(p,e.gain*2); else for(const q of actifs()) if(q!==p) gagner(q,15); phase('res',4500); },
 fin(e){ if(S.p==='vu'){ e.h=Date.now(); phase('go',7500); } else if(S.p==='go') phase('res',3500); else if(++e.i<6) this.tour(e); else terminer(); },
 touche5(e,v,L,now){ if(S.p!=='go'||L.t0===undefined||L.env||e.w) return; L.env=1; agir({m:e.i,ms:Math.round(now-L.t0)}); },
 vue(e){ const a=`<p class="centre">Lot ${e.i+1} sur 6</p>`, lot=e.m?'❓ Coffre mystère : il vaut entre 0 et 100':'💎 Il vaut '+e.v+' points';
  if(S.p==='vu') return {a,b:`<div class="carte centre"><div class="gros">${e.m?'❓':'💎'}</div><h2>${lot}</h2><p>Le prix part de 100 et fond. Le premier qui tape achète : il gagne la différence ×2. Acheter trop cher ? Les autres gagnent 15 !</p></div>`};
  if(S.p==='res') return {a,b:`<div class="carte centre">${e.w?`<h2>🛒 ${nom(e.w)} achète à ${+e.px}</h2><p>Le lot valait ${+e.v}</p><h2>${e.gain>=0?'🤑 +'+e.gain*2+' pour '+nom(e.w):'🤡 Trop cher ! +15 pour tous les autres'}</h2>`:`<h2>Personne n’a acheté…</h2><p>Le lot valait ${+e.v}</p>`}</div>`};
  const L=L5(); L.t0??=performance.now(); const p=this.prix(performance.now()-L.t0);
  return {a,b:`<p class="centre">${lot}</p><div class="gros centre" style="font-variant-numeric:tabular-nums">${p} 💰</div>${pad('achat',e.w?'🛒 '+nom(e.w)+' a acheté !':L.env?'⏳ Envoyé…':'🛒 J’ACHÈTE !','#1c7a55','min-height:32vh')}`}; }},

/* 16 : coopération */
a5chaine:{ico:'🔗',nom:'La chaîne humaine',txt:'Tous ensemble : tapez chacun votre tour, le plus vite possible',
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.o=melange(actifs()); e.k=-1; this.avance(e); e.deb=0; e.der=0; e.ts=[]; e.pen=0; e.tot=0; e.oups=null; phase('pret',3500); },
 avance(e){ e.k++; while(e.k<e.o.length&&!present(e.o[e.k])) e.k++; },
 action(e,p,a){ if(S.p!=='go'||a.m!==e.i||!Number.isInteger(a.k)) return; const n=Date.now();
  if(p===e.o[e.k]&&a.k===e.k){ if(!e.deb) e.deb=n; else e.ts.push([p,n-e.der]); e.der=n; this.avance(e); if(e.k>=e.o.length) this.res(e,n); }
  else if(e.deb&&e.o.includes(p)){ e.pen+=500; e.oups=[p,e.pen]; } },
 res(e,n){ e.tot=n-e.deb+e.pen; const moy=e.tot/Math.max(1,e.o.length-1); e.pts=Math.max(10,Math.round(150-moy/8)); for(const p of e.o) gagner(p,e.pts); e.vite=[...e.ts].sort((a,b)=>a[1]-b[1])[0]||null; if(e.vite) gagner(e.vite[0],25); phase('res',5000); },
 fin(e){ if(S.p==='pret') phase('go',25000); else if(S.p==='go'){ e.tot=-1; phase('res',4000); } else if(++e.i<3) this.tour(e); else terminer(); },
 touche5(e,v,L,now){ if(S.p!=='go'||e.k>=e.o.length) return; if(e.o[e.k]===moi){ if(L.k===e.k) return; L.k=e.k; } else { if(now-(L.tp||0)<400) return; L.tp=now; } agir({m:e.i,k:e.k}); },
 vue(e){ const a=manche(e,3), fil=e.o.map((p,k)=>`<span class="jo ${p===moi?'moi':''}" style="${k===e.k&&S.p==='go'?'background:#1f9d67;color:#fff':''}">${k<e.k?'✅':k===e.k?'👉':''} ${nom(p)}</span>`).join(' → ');
  if(S.p==='pret') return {a,b:`<div class="carte centre"><h2>Ordre de passage</h2><p style="line-height:2.2">${fil}</p><p>Le premier lance le chrono, chacun tape dès que c’est son tour. Taper hors de son tour : +0,5 s pour l’équipe !</p></div>`};
  if(S.p==='res') return {a,b:`<div class="carte centre">${e.tot<0?'<h2>⛓️ Trop lent… la chaîne a cassé !</h2>':`<h2>🔗 Chaîne bouclée en ${sec(e.tot)}</h2><p>dont ${sec(e.pen)} de pénalités</p><h2>+${+e.pts} pour toute l’équipe</h2>${e.vite?`<p>⚡ Relais le plus rapide : ${nom(e.vite[0])} (${sec(e.vite[1])}) +25</p>`:''}`}</div>`};
  const L=L5(); L.t0??=performance.now(); const toi=e.o[e.k]===moi, apres=e.o[e.k+1]===moi;
  return {a,b:`<p class="centre" style="line-height:2.2">${fil}</p>${pad('tap',toi?'⚡ À TOI ! TAPE !':apres?'🫣 Tu es le prochain…':'⏳ Attends ton tour',toi?'#1f9d67':'#3b2a5c','min-height:34vh')}`,d:`<p class="centre">${e.oups?'😬 '+nom(e.oups[0])+' a tapé hors tour ! Pénalités : '+sec(e.oups[1]):e.deb?'Le chrono tourne !':'Le premier lance le chrono'}</p>`}; }},

/* 17 : le jeu de cartes express */
a5clac:{ico:'🖐️',nom:'Clac !',txt:'Deux cartes pareilles à la suite ? Tape le premier !',libre:true,
 init(e){ e.n=0; e.c=null; e.bloc={}; e.nb={}; this.carte(e); },
 carte(e){ e.p=e.c; e.n++; e.c=e.p&&hasard(100)<32?e.p:auPif(CARTES5.filter(x=>x!==e.p)); e.w=null; e.oups=null; phase('carte',Math.max(850,1400-e.n*20)); },
 action(e,p,a){ if(S.p!=='carte'||a.k!==e.n||e.w||(e.bloc[p]||0)>=e.n||!S.j[p]) return; if(e.c===e.p){ e.w=p; e.nb[p]=(e.nb[p]||0)+1; gagner(p,30); } else { e.bloc[p]=e.n+3; e.oups=p; } },
 fin(e){ if(S.p==='carte'){ if(e.n>=28) phase('res',5000); else this.carte(e); } else terminer(); },
 touche5(e,v,L){ if(S.p!=='carte'||L.env) return; L.env=1; agir({k:e.n}); },
 vue(e){ if(S.p==='res') return {a:`<div class="carte"><h2 class="centre">🖐️ Fin des cartes !</h2>${S.ordre.filter(i=>!S.j[i].abs||e.nb[i]).sort((x,y)=>(e.nb[y]||0)-(e.nb[x]||0)).map(i=>rang(nom(i),(e.nb[i]||0)+' clac')).join('')}</div>`};
  const gel=(e.bloc[moi]||0)>=e.n;
  return {a:`<p class="centre">Carte ${e.n} sur 28 · avant : <span style="font-size:1.8rem">${e.p||'—'}</span></p><div class="carte centre" style="font-size:6rem;line-height:1.2">${e.c}</div>`,b:pad('clac',e.w?'🖐️ '+nom(e.w)+' a fait clac !':gel?'🥶 Bloqué…':'🖐️ CLAC !',e.w?'#1c7a55':gel?'#4a4770':'#b8323f','min-height:24vh'),d:`<p class="centre">${e.oups?'🙈 '+nom(e.oups)+' a fait clac pour rien : bloqué 3 cartes':'Clac seulement si la carte est la même que la précédente !'}</p>`}; }},

/* 18 : élimination */
a5chaises:{ico:'🪑',nom:'Les chaises vides',txt:'La musique s’arrête : une chaise de moins que de joueurs !',anim5:1,son5:1,
 init(e){ e.v=actifs(); e.i=0; e.roi=null; this.tour(e); },
 tour(e){ e.v=e.v.filter(present); if(e.v.length<2){ if(e.v[0]){ gagner(e.v[0],60); e.roi=e.v[0]; } return phase('fin',4500); } e.i++; e.s={}; e.a={}; e.trop={}; e.mort=[]; e.ch=e.v.length-1; e.pos=melange([...Array(12).keys()]).slice(0,e.ch); phase('attente',2500+hasard(5000)); },
 action(e,p,a){ if(a.m!==e.i||!e.v.includes(p)||!Number.isInteger(a.c)) return;
  if(S.p==='attente'){ e.trop[p]=1; return; }
  if(S.p!=='chaises'||e.trop[p]||e.a[p]!==undefined||a.c<0||a.c>=e.ch||e.s[a.c]!==undefined) return;
  e.s[a.c]=p; e.a[p]=a.c; if(Object.keys(e.s).length>=e.ch||e.v.every(q=>e.a[q]!==undefined||e.trop[q]||!present(q))) this.res(e); },
 res(e){ e.mort=e.v.filter(p=>e.a[p]===undefined); e.v=e.v.filter(p=>e.a[p]!==undefined); for(const p of e.v) gagner(p,15); phase('res',3200); },
 fin(e){ if(S.p==='attente') phase('chaises',5000); else if(S.p==='chaises') this.res(e); else if(S.p==='res') this.tour(e); else terminer(); },
 tick5(e,L,now){ if(S.p==='attente'&&AC?.state==='running'&&now>(L.nt||0)){ L.nt=now+280; sonner(auPif(NOTES),.25,'triangle',.07); } },
 vue(e){ const dans=e.v.includes(moi), a=`<p class="centre">Tour ${+e.i} · ${e.v.map(nom).join(', ')||'personne'} en lice</p>`;
  if(S.p==='fin') return {b:`<div class="carte centre"><div class="gros">👑</div><h2>${e.roi?nom(e.roi)+' garde la dernière chaise !':'Tout le monde est resté debout…'}</h2></div>`};
  if(S.p==='res') return {a,b:`<div class="carte centre"><h2>${e.mort.length?'💀 Debout : '+e.mort.map(nom).join(', '):'Tout le monde est assis !'}</h2><p>+15 pour chaque joueur assis</p></div>`};
  if(S.p==='attente') return {a,b:`<div class="carte centre"><div class="gros">${['💃🎵🕺','🕺🎶💃'][Math.floor(performance.now()/400)%2]}</div><h2>La musique joue… attends qu’elle s’arrête !</h2><p>S’asseoir trop tôt = rester debout ce tour-ci</p></div>${dans?(e.trop[moi]?'<h2 class="centre">😬 Faux départ ! Tu restes debout</h2>':`<button data-a='{"c":0,"m":${+e.i}}' style="width:100%;margin-top:10px">🪑 Je m’assois</button>`):'<h2 class="centre">👀 Tu regardes les autres</h2>'}`};
  return {a,b:`<h2 class="centre">${!dans?'👀 Spectateur':e.trop[moi]?'😬 Faux départ…':e.a[moi]!==undefined?'✅ Assis !':'🪑 VITE, ASSIEDS-TOI !'}</h2><div class="terrain">${e.pos.map((c,i)=>{ const x=(c%4+.5)*25, y=(Math.floor(c/4)+.5)*33.3, o=e.s[i]; return `<button ${o!==undefined||!dans||e.trop[moi]||e.a[moi]!==undefined?'disabled':`data-a='{"c":${i},"m":${+e.i}}'`} aria-label="Chaise ${i+1}" style="left:${x}%;top:${y}%;translate:-50% -50%;width:auto;max-width:none;aspect-ratio:auto;font-size:2.6rem;line-height:1;opacity:1">🪑${o!==undefined?`<small style="display:block;font-size:.75rem">${nom(o)}</small>`:''}</button>`; }).join('')}</div>`}; }},

/* 19 : par équipes */
a5corde:{ico:'🪢',nom:'Tir à la corde',txt:'Deux équipes : tapez comme des fous pour tirer la corde',anim5:1,
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); const l=melange(actifs()); e.eq={}; l.forEach((p,k)=>e.eq[p]=k%2); e.n={}; e.d=0; e.w=-1; e.top=null; phase('pret',3500); },
 ecart(e){ const m=[0,1].map(k=>{ const l=Object.keys(e.eq).filter(p=>e.eq[p]===k); return l.reduce((s,p)=>s+(e.n[p]||0),0)/Math.max(1,l.length); }); return m[0]-m[1]; },
 action(e,p,a){ if(S.p!=='go'||e.eq[p]===undefined||!Number.isInteger(a.n)||a.n<=(e.n[p]||0)) return; e.n[p]=Math.min(a.n,Math.round((Date.now()-e.h)/55)+5); e.d=this.ecart(e); if(Math.abs(e.d)>=35) this.res(e); },
 res(e){ e.w=e.d>0?0:e.d<0?1:-1; for(const p in e.eq) if(e.eq[p]===e.w) gagner(p,70); const t=Object.keys(e.n).sort((a,b)=>e.n[b]-e.n[a])[0]; if(t){ gagner(t,20); e.top=t; } phase('res',5000); },
 fin(e){ if(S.p==='pret'){ e.h=Date.now(); phase('go',20000); } else if(S.p==='go') this.res(e); else if(++e.i<2) this.tour(e); else terminer(); },
 touche5(e,v,L){ if(S.p==='go'&&e.eq[moi]!==undefined&&L.t0!==undefined) L.n=(L.n||0)+1; },
 tick5(e,L,now){ if(S.p==='go'&&L.n>(L.env||0)&&now-(L.te||0)>250){ L.env=L.n; L.te=now; agir({n:L.n}); } },
 vue(e){ const a=manche(e,2), eqs=[0,1].map(k=>Object.keys(e.eq).filter(p=>e.eq[p]===k).map(nom).join(', ')), mon=e.eq[moi];
  const corde=`<div style="position:relative;height:64px;margin:8px 0"><i style="position:absolute;left:0;right:0;top:29px;height:6px;background:#c9a26b;border-radius:3px"></i><i style="position:absolute;left:8%;top:6px;bottom:6px;width:4px;background:#2b7fff"></i><i style="position:absolute;right:8%;top:6px;bottom:6px;width:4px;background:#c0392b"></i><span style="position:absolute;left:${(50-bo(e.d/35,-1,1)*42).toFixed(1)}%;top:32px;translate:-50% -50%;font-size:2.2rem">🎀</span></div><div class="choix"><p>🔵 ${eqs[0]}</p><p style="text-align:right">🔴 ${eqs[1]}</p></div>`;
  if(S.p==='pret') return {a,b:`<div class="carte centre"><h2>${mon===undefined?'👀 Tu regardes':'Tu es dans l’équipe '+(mon?'🔴 rouge':'🔵 bleue')}</h2><p>Tape le plus vite possible pour tirer le ruban de ton côté !</p></div>${corde}`};
  if(S.p==='res') return {a,b:`<div class="carte centre"><h2>${e.w<0?'Égalité parfaite !':'🏆 L’équipe '+(e.w?'🔴 rouge':'🔵 bleue')+' gagne ! +70'}</h2>${e.top?`<p>💪 Plus gros tireur : ${nom(e.top)} (${+e.n[e.top]} taps) +20</p>`:''}</div>${corde}`};
  const L=L5(); L.t0??=performance.now();
  return {a,b:corde+(mon===undefined?'<h2 class="centre">👀 Tu regardes</h2>':pad('tire',`💪 TIRE !<br><small>${L.n||0}</small>`,mon?'#b8323f':'#2b6fd6','min-height:34vh'))}; }},

/* 20 : bonneteau */
a5chapeaux:{ico:'🎩',nom:'Où est le lapin ?',txt:'Suis le bon chapeau pendant que tout se mélange',anim5:1,
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; e.nc=e.i<2?3:4; e.b=hasard(e.nc); e.v=Math.max(260,600-e.i*100); e.sw=[]; for(let k=0;k<4+e.i*2;k++){ const a=hasard(e.nc); let b=hasard(e.nc-1); if(b>=a) b++; e.sw.push([a,b]); } phase('voir',2000); },
 places(e,k){ const pos=[...Array(e.nc).keys()]; for(const [a,b] of e.sw.slice(0,k)){ const i=pos.indexOf(a), j=pos.indexOf(b); pos[i]=b; pos[j]=a; } return pos; },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.nc) return; e.r[p]=a.c; if(a.c===this.places(e,e.sw.length)[e.b]){ e.w[p]=Math.round(40+40*Math.max(0,S.fin-Date.now())/8000); gagner(p,e.w[p]); } if(tous(e.r)) phase('rep',3500); },
 fin(e){ if(S.p==='voir') phase('melange',e.sw.length*e.v+500); else if(S.p==='melange') phase('q',8000); else if(S.p==='q') phase('rep',3500); else if(++e.i<4) this.tour(e); else terminer(); },
 vue(e){ const a=`<p class="centre">Manche ${e.i+1} sur 4 · ${e.sw.length} mélanges</p>`, X=s=>((s+.5)/e.nc*100).toFixed(2)+'%', n=e.sw.length, fin=this.places(e,n)[e.b];
  const chap=(x,y,h='',lapin=false)=>`<span style="position:absolute;left:${x};top:${y}px;translate:-50% 0;font-size:3.6rem;line-height:1;text-align:center">${h||'🎩'}${lapin?'<br><span style="font-size:2.4rem">🐰</span>':''}</span>`, scene=h=>`<div style="position:relative;height:150px;background:var(--c);border-radius:18px;overflow:hidden">${h}</div>`;
  if(S.p==='voir') return {a,b:scene([...Array(e.nc).keys()].map(s=>chap(X(s),4,'',s===e.b)).join(''))+'<h2 class="centre">Regarde bien où est le lapin…</h2>'};
  if(S.p==='melange'){ const L=L5(); L.t0??=performance.now(); const t=performance.now()-L.t0-250, k=bo(Math.floor(t/e.v),0,n), f=k<n?bo((t-k*e.v)/e.v,0,1):0, pos=this.places(e,k), sw=e.sw[k];
   return {a,b:scene(pos.map(s=>{ let x=s, y=40; if(sw&&(s===sw[0]||s===sw[1])){ const o=s===sw[0]?sw[1]:sw[0]; x=s+(o-s)*f; y=40+Math.sin(Math.PI*f)*(s===sw[0]?-32:32); } return chap(((x+.5)/e.nc*100).toFixed(2)+'%',y); }).join(''))+'<h2 class="centre">Ça mélange ! 👀</h2>'}; }
  if(S.p==='q'){ const m=e.r[moi]; return {a,b:`<h2 class="centre">Où est le lapin ?</h2><div class="choix" style="grid-template-columns:repeat(${e.nc},1fr)">${[...Array(e.nc).keys()].map(s=>`<button data-a='{"c":${s}}' ${m!==undefined?'disabled style="opacity:1"':''} class="${m===s?'sel':''}" style="font-size:3.2rem;min-height:110px">🎩</button>`).join('')}</div>`,d:m!==undefined?attente(e):''}; }
  return {a,b:scene([...Array(e.nc).keys()].map(s=>chap(X(s),4,'',s===fin)).join('')),d:S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+(+e.w[i]):'❌')).join('')||'<p class="centre">Personne n’a répondu !</p>'}; }}
});

/* ---------- Commandes : appui immédiat (pointerdown), relâché, clavier ---------- */
const J5=()=>S?.jeu&&S.jeu.startsWith('a5')&&S.p!=='salon'&&S.p!=='bilan'?JEUX[S.jeu]:null;
document.addEventListener('pointerdown',ev=>{ const J=J5(); if(!J) return; if(J.son5) audio(); const b=ev.target.closest?.('[data-p5]'); if(!b||b.disabled||!J.touche5) return; ev.preventDefault();
 if(b.dataset.p5==='test') return sonner(1320,.2,'sine',.4); if(b.dataset.p5==='test2') return sonner(196,.3,'square',.13);
 J.touche5(S.e,b.dataset.p5,L5(),performance.now()); rendre(); });
for(const t of ['pointerup','pointercancel']) document.addEventListener(t,()=>{ const J=J5(); if(J?.lache5){ J.lache5(S.e,L5(),performance.now()); rendre(); } });
document.addEventListener('contextmenu',ev=>{ if(J5()&&ev.target.closest?.('[data-p5]')) ev.preventDefault(); });
const clavier=(ev,bas)=>{ const J=J5(); if(!J?.clavier5||ev.ctrlKey||ev.altKey||ev.metaKey||ev.target.closest?.('input,textarea,dialog')) return; const v=J.clavier5[ev.code]; if(v===undefined) return; ev.preventDefault(); if(ev.repeat) return;
 if(bas){ if(J.son5) audio(); J.touche5(S.e,v,L5(),performance.now()); } else J.lache5?.(S.e,L5(),performance.now()); rendre(); };
document.addEventListener('keydown',ev=>clavier(ev,true)); document.addEventListener('keyup',ev=>clavier(ev,false));
/* L'horloge locale : chrono des jeux solo, envoi du score à la fin du temps, animations */
setInterval(()=>{ const J=J5(); if(!J||robot||!S.j[moi]) return; const now=performance.now();
 if(J.s5){ if(S.p!=='go') return; const L=L5(); if(L.t0!==undefined&&!L.fini&&S.e.r[moi]===undefined){ const t=now-L.t0; J.s5.tick?.(S.e,L,t,s=>J.fini(L,s)); if(!L.fini&&t>=J.D(S.e)) J.fini(L,J.s5.bout?J.s5.bout(S.e,L,t):L.s); } rendre(); }
 else if(J.anim5){ J.tick5?.(S.e,L5(),now); rendre(); } },40);

/* ---------- Le robot ---------- */
Object.assign(CERVEAU,{
 a5feux:soloR(15000,()=>chance(.2)?hasard(20):30+hasard(35)),
 a5jongle:soloR((e,c)=>Math.min(30000,4000+c.v*250),()=>12+hasard(45)),
 a5equilibre:soloR(20000,()=>30+hasard(55)),
 a5fond:soloR(21100,()=>450+hasard(500)),
 a5metronome:soloR(e=>1000+12*e.x+500,()=>50+hasard(170)),
 a5tri:soloR(25000,()=>12+hasard(14)),
 a5attrape:soloR(15000,()=>6+hasard(10)),
 a5bip:soloR((e,c)=>e.x+Math.min(c.v,1900),()=>chance(.15)?2000:250+hasard(260)),
 a5cameleon:soloR((e,c)=>e.d+Math.min(c.v,12000),()=>900+hasard(2600)),
 a5fleches:soloR(20000,()=>10+hasard(14)),
 a5esquive:soloR((e,c)=>Math.min(c.v,30000),()=>chance(.4)?30000+1000*(1+hasard(3)):5000+hasard(24000)),
 a5lache:soloR(2500,()=>chance(.15)?0:40+hasard(56)),
 a5tir:soloR(9000,()=>250+hasard(350)),
 a5dernier(e,c,t){ if(S.p!=='go'||!libreR(e)) return; c.ms??=1500+hasard(7500); if(t>c.ms&&c.ms<e.x) return {m:e.i,ms:Math.round(c.ms)}; },
 a5enchere(e,c,t){ if(S.p!=='go'||e.w) return; c.marge??=5+hasard(22); if(JEUX.a5enchere.prix(t)<=(e.m?48:e.v)-c.marge) return {m:e.i,ms:Math.round(t)}; },
 a5chaine(e,c,t){ if(S.p!=='go'||e.o[e.k]!==moi) return; if(c.k!==e.k){ c.k=e.k; c.w=t+150+hasard(400); } if(t>c.w) return {m:e.i,k:e.k}; },
 a5clac(e,c,t){ if(S.p!=='carte'||e.w||(e.bloc[moi]||0)>=e.n||c.n===e.n) return; if(e.c===e.p||chance(.01)){ c.n=e.n; return {k:e.n}; } },
 a5chaises(e){ if(S.p!=='chaises'||!e.v.includes(moi)||e.trop[moi]||e.a[moi]!==undefined) return; const l=[...Array(e.ch).keys()].filter(i=>e.s[i]===undefined); if(l.length) return {c:auPif(l),m:e.i}; },
 a5corde(e,c,t){ if(S.p==='go'&&e.eq[moi]!==undefined) return {n:Math.floor(t/140)+1}; },
 a5chapeaux(e,c,t){ if(S.p!=='q'||!libreR(e)) return; c.a??=900+hasard(2500); if(t>c.a) return {c:chance(.88-e.i*.14)?JEUX.a5chapeaux.places(e,e.sw.length)[e.b]:hasard(e.nc)}; }
});
})();
