'use strict';
// Lot 07 : 20 jeux « Observation et attention ». Tout est enfermé ici : seuls JEUX et CERVEAU sont complétés.
(()=>{
/* ---------- Banques ---------- */
const ANIMAUX='🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐤 🦆 🦉 🐴 🦄 🐝 🐛 🦋 🐌 🐞 🐢 🐍 🦖 🐙 🦑 🦀 🐠 🐬 🐳 🦈 🐊 🦒 🐘 🦔 🦩 🦘 🦓 🐪'.split(' ');
const MANGER='🍎 🍐 🍊 🍋 🍌 🍉 🍇 🍓 🍒 🍑 🍍 🥝 🥕 🌽 🍄 🥑 🍆 🥦 🧀 🥐 🥨 🍕 🍔 🍟 🌭 🌮 🍩 🍪 🎂 🍦 🍭 🍫 🍿 🥚 🍗'.split(' ');
const OBJETS='⚽ 🏀 🎈 🎁 🔑 🔔 🎸 🚗 🚀 ⛵ 🌵 🌻 🌙 ⭐ 🔥 💎 👑 🎩 👓 🧦 🎃 👻 🤖 🎲 🧲 🎯 🔦 📷 ⏰ 🧸 🎺 🎮 🪐 🌈 ⚓'.split(' ');
const FAMILLES=[ANIMAUX,MANGER,OBJETS], POOL=[...ANIMAUX,...MANGER,...OBJETS];
const COULS=[['Rouge','#e63946'],['Bleu','#2b7fff'],['Vert','#2a9d5c'],['Jaune','#ffd60a'],['Violet','#9b5de5'],['Orange','#ff8c32'],['Rose','#ff7eb6'],['Turquoise','#22c4c4']];
const LETTRES='ABCDEFGHIJKLMNOPQRSTUVWXYZ';

/* ---------- Petits outils ---------- */
const tire=(l,k)=>melange(l).slice(0,k);
const A=o=>`data-a='${JSON.stringify(o)}'`;
const ici=i=>S.j[i]&&!S.j[i].abs;
const att=e=>`<p class="centre">${Object.keys(e.r).length} sur ${actifs().length} ont répondu…</p>`;
const rng=s=>()=>{ s=(s+0x6D2B79F5)|0; let t=Math.imul(s^s>>>15,1|s); t=t+Math.imul(t^t>>>7,61|t)^t; return ((t^t>>>14)>>>0)/4294967296; };
const SZ='max-width:min(400px,56dvh)';
const nombres=(v,k=4)=>{ const s=new Set([v]); let z=0; while(s.size<k&&z++<500){ const x=v+(hasard(2)?1:-1)*(1+hasard(Math.max(3,Math.round(v/4)))); if(x>0) s.add(x); } for(let x=v+1;s.size<k;x++) s.add(x); return melange([...s]); };
const mini=(cases,col,w=100)=>`<span style="display:grid;grid-template-columns:repeat(4,1fr);gap:3px;width:min(${w}px,28vw);margin:auto">${[...cases].map(v=>`<span style="display:block;aspect-ratio:1;border-radius:3px;background:${+v?col:'#8883'}"></span>`).join('')}</span>`;

/* ---------- Moteur de questions d'observation ----------
   o.gen(e) fabrique e.c = {n: nombre de choix, b: [bonnes cases], …} ; o.vue(e,B,r) dessine (B(i,html) = bouton de choix i).
   o.voir(e) = durée d'une étape « regarde bien » avant la question. o.mode : 'vitesse' (défaut), 'buzz' (ordre d'arrivée), 'serie' (bonus de série).
   o.saisie : on tape un nombre (e.c.v) au lieu de choisir. */
const res7=(e,o)=>S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),(o.saisie?esc(e.r[i])+' · ':'')+(e.w[i]?(o.saisie&&e.r[i]!==e.c.v?'🤏 +':'✅ +')+e.w[i]:'❌'))).join('')||'<p class="centre">Personne n’a répondu !</p>';
const Q7=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
 init(e){ e.i=0; e.st={}; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; e.nb=0; e.c=o.gen(e); if(o.voir) phase('voir',o.voir(e)); else phase('q',o.duree); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined) return; let ok, v;
  if(o.saisie){ v=parseInt(String(a.x??'').replace(/\D/g,'').slice(0,5),10); if(!Number.isFinite(v)) return; ok=v===e.c.v; }
  else { if(!Number.isInteger(a.c)||a.c<0||a.c>=e.c.n) return; v=a.c; ok=e.c.b.includes(a.c); }
  e.r[p]=v; const reste=Math.max(0,Math.min(1,(S.fin-Date.now())/o.duree));
  if(ok){ let w=o.mode==='buzz'?place[Math.min(3,e.nb++)]:40+60*reste; if(o.mode==='serie'){ e.st[p]=(e.st[p]||0)+1; w*=Math.min(3,.5+.5*e.st[p]); } e.w[p]=Math.round(w); gagner(p,e.w[p]); }
  else { if(o.mode==='serie') e.st[p]=0; if(o.saisie&&Math.abs(v-e.c.v)===1){ e.w[p]=15; gagner(p,15); } }
  if(tous(e.r)) phase('rep',o.pause||3500); },
 fin(e){ if(S.p==='voir') phase('q',o.duree); else if(S.p==='q'){ if(o.mode==='serie') for(const i of S.ordre) if(e.r[i]===undefined) e.st[i]=0; phase('rep',o.pause||3500); } else if(++e.i<o.n) this.tour(e); else terminer(); },
 vue(e){ const r=S.p==='rep', m=e.r[moi], off=S.p!=='q'||m!==undefined,
   B=(i,h,st='')=>`<button ${A({c:i})} ${off?'disabled':''} style="opacity:1;${st}" class="${r&&e.c.b.includes(i)?'bon plein':m===i?(r?'faux plein':'sel'):''}">${h}</button>`;
  const v=o.vue(e,B,r)||{}; let b=v.b||'';
  if(o.saisie) b=S.p==='q'?(m===undefined?saisie('Ton nombre…',4,'numeric'):`<h2 class="centre">Tu as dit ${+m}</h2>`):r?`<h2 class="centre">Réponse : ${+e.c.v}</h2>`:'';
  const serie=o.mode==='serie'&&e.st[moi]>1?` · série ×${+e.st[moi]} 🔥`:'';
  return {a:`<p class="centre">${e.i+1} sur ${o.n}${o.mode==='buzz'?' · les plus rapides gagnent plus':''}${serie}</p>${v.a||''}`,b,d:r?res7(e,o):m!==undefined?att(e):''}; }});

/* ---------- Dessins ---------- */
const C2=n=>n*(n+1)/2;
function figForme(){ const t=hasard(3), l=[]; let q,v;
 if(t<2){ const a=2+hasard(t?2:3), b=2+hasard(t?2:3), s=170/Math.max(a,b), x0=100-a*s/2, y0=100-b*s/2;
  for(let i=0;i<=a;i++) l.push([x0+i*s,y0,x0+i*s,y0+b*s]); for(let j=0;j<=b;j++) l.push([x0,y0+j*s,x0+a*s,y0+j*s]);
  if(t===0){ v=0; for(let k=1;k<=Math.min(a,b);k++) v+=(a-k+1)*(b-k+1); q='Combien de carrés en tout ?'; } else { v=C2(a)*C2(b); q='Combien de rectangles en tout ? (les carrés comptent aussi)'; } }
 else { const n=2+hasard(3), m=1+hasard(3); v=m*C2(n); q='Combien de triangles en tout ?';
  for(let j=0;j<=n;j++) l.push([100,12,12+176*j/n,188]); for(let k=1;k<=m;k++){ const y=12+176*k/m, h=88*k/m; l.push([100-h,y,100+h,y]); } }
 const svg=`<svg viewBox="0 0 200 200" style="width:min(70vw,250px);display:block;margin:8px auto" stroke="currentColor" stroke-width="3" stroke-linecap="round">${l.map(p=>`<line x1="${p[0].toFixed(1)}" y1="${p[1].toFixed(1)}" x2="${p[2].toFixed(1)}" y2="${p[3].toFixed(1)}"/>`).join('')}</svg>`;
 return {q,v,svg}; }
function figFils(k,dep){ const perm=melange([...Array(k).keys()]), fins=tire(POOL,k), Y=y=>26+y*48, X=c=>44+c*40, H=Y(k-1)+26;
 const ch=perm.map((f,i)=>{ const p=[[0,i]]; for(let c=1;c<6;c++) p.push([c,Math.random()*(k-1)]); p.push([6,f]); return 'M'+X(0)+' '+Y(i)+p.slice(1).map((q,j)=>{ const a=p[j]; return ` C${X(a[0])+20} ${Y(a[1]).toFixed(1)} ${X(q[0])-20} ${Y(q[1]).toFixed(1)} ${X(q[0])} ${Y(q[1]).toFixed(1)}`; }).join(''); });
 const svg=`<svg viewBox="0 0 330 ${H}" style="width:min(92vw,420px);display:block;margin:auto">${ch.map(d=>`<path d="${d}" fill="none" stroke="currentColor" stroke-width="3" opacity=".85"/>`).join('')}${[...Array(k).keys()].map(i=>`<text x="16" y="${Y(i)+7}" font-size="${i===dep?24:18}" font-weight="800" text-anchor="middle" style="fill:${i===dep?'var(--j)':'currentColor'}">${LETTRES[i]}</text><text x="${X(6)+22}" y="${Y(i)+8}" font-size="24" text-anchor="middle">${fins[i]}</text>`).join('')}</svg>`;
 return {svg,fins,bon:perm[dep]}; }
function horloge(h,m){ const pt=(a,r)=>[100+r*Math.sin(a*Math.PI/180),100-r*Math.cos(a*Math.PI/180)].map(v=>v.toFixed(1)), L=(a,r1,r2,w)=>{ const [x1,y1]=pt(a,r1), [x2,y2]=pt(a,r2); return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke-width="${w}"/>`; };
 return `<svg viewBox="0 0 200 200" style="width:min(68vw,240px);display:block;margin:auto" stroke="currentColor" stroke-linecap="round"><circle cx="100" cy="100" r="95" fill="none" stroke-width="4"/>${[...Array(60).keys()].map(i=>L(i*6,i%5?86:76,92,i%5?1.5:4)).join('')}<text x="100" y="40" font-size="15" text-anchor="middle" stroke="none" style="fill:currentColor">12</text>${L((h%12+m/60)*30,0,48,8)}${L(m*6,0,80,4)}<circle cx="100" cy="100" r="6" style="fill:currentColor"/></svg>`; }
const heure=(h,m)=>`${h} h ${String(m).padStart(2,'0')}`;
/* Formes pour « tourné ou retourné » */
const normF=l=>{ const r0=Math.min(...l.map(p=>p[0])), c0=Math.min(...l.map(p=>p[1])); return l.map(([r,c])=>[r-r0,c-c0]).sort((a,b)=>a[0]-b[0]||a[1]-b[1]); };
const cleF=l=>normF(l).map(p=>p.join(',')).join(';'), tourneF=l=>normF(l.map(([r,c])=>[c,-r])), miroirF=l=>normF(l.map(([r,c])=>[r,-c]));
function polyF(n){ for(let z=0;z<200;z++){ const s=[[hasard(4),hasard(4)]]; while(s.length<n){ const [r,c]=auPif(s), [dr,dc]=auPif([[0,1],[1,0],[0,-1],[-1,0]]), q=[r+dr,c+dc]; if(q[0]<0||q[0]>3||q[1]<0||q[1]>3||s.some(x=>x[0]===q[0]&&x[1]===q[1])) continue; s.push(q); }
  let x=miroirF(s), chiral=true; for(let k=0;k<4;k++){ if(cleF(x)===cleF(s)) chiral=false; x=tourneF(x); } if(chiral) return normF(s); } return [[0,0],[1,0],[2,0],[3,0],[3,1]]; }
const casesF=l=>{ const h=Math.max(...l.map(p=>p[0]))+1, w=Math.max(...l.map(p=>p[1]))+1, dr=(4-h)>>1, dc=(4-w)>>1, g=Array(16).fill(0); for(const [r,c] of l) g[(r+dr)*4+c+dc]=1; return g.join(''); };
/* Motifs pour « symétrique ? » et défilé pour « déjà vu » : tirés d'une graine, pareils pour tous */
function motifSym(g,k){ const r=rng((g*31+k*7919+1)|0), on=[]; for(let y=0;y<5;y++) for(let x=0;x<3;x++) on[y*6+x]=on[y*6+5-x]=r()<.45?1:0; const sym=r()<.5; if(!sym){ const z=Math.floor(r()*30); on[z]=1-on[z]; } return {on,sym,col:COULS[Math.floor(r()*8)][1]}; }
function suiteDV(g){ const r=rng((g*17+3)|0), pool=[...POOL]; for(let i=pool.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [pool[i],pool[j]]=[pool[j],pool[i]]; }
 const it=[], rep=[]; let p=0; for(let k=0;k<30;k++){ if(k>=3&&r()<.33){ it.push(it[k-2-Math.floor(r()*Math.min(4,k-2))]); rep.push(1); } else { it.push(pool[p++]); rep.push(0); } } return {it,rep}; }
const LOCAUX={a7symetrie:30000,a7dejavu:30000};

Object.assign(JEUX,{
/* 1 */ a7jumeaux:Q7({ico:'👯',nom:'Les jumeaux',txt:'Un emoji est en double : sois le premier à le voir',n:8,duree:20000,mode:'buzz',
  gen(e){ const n=[16,20,25,30][Math.min(3,e.i>>1)], l=tire(POOL,n-1), d=l[0], g=melange([...l,d]); return {g,n,b:g.flatMap((x,i)=>x===d?[i]:[]),col:n===16?4:n===30?6:5}; },
  vue:(e,B)=>({a:'<h2 class="centre">Un emoji est là deux fois : touche-le !</h2>',b:gx(e.c.col,e.c.g.map((x,i)=>B(i,x)),'max-width:min(440px,60dvh)')})}),
/* 2 */ a7difference:Q7({ico:'🔍',nom:'Cherche la différence',txt:'Une case a changé entre les deux grilles',n:8,duree:20000,
  gen(e){ const k=e.i<3?4:5, pal=tire(POOL,e.i<5?6:5), g=Array.from({length:k*k},()=>auPif(pal)), b=hasard(k*k), h=[...g]; h[b]=auPif(pal.filter(x=>x!==g[b])); return {g,h,k,n:k*k,b:[b]}; },
  vue:(e,B)=>({a:`<p class="centre">Le modèle :</p>${gx(e.c.k,e.c.g.map(x=>`<button disabled>${x}</button>`),'max-width:min(260px,32dvh);--ft:1.1rem;gap:3px')}`,b:`<p class="centre"><b>Touche la case qui a changé :</b></p>${gx(e.c.k,e.c.h.map((x,i)=>B(i,x)),'max-width:min(300px,36dvh);--ft:1.25rem;gap:4px')}`})}),
/* 3 */ a7formes:Q7({ico:'📐',nom:'Compte les formes',txt:'Carrés, rectangles, triangles : combien en tout ?',n:6,duree:30000,saisie:1,
  gen(){ const f=figForme(); return {...f,n:0,b:[]}; },
  vue:e=>({a:`<div class="carte centre"><h2>${e.c.q}</h2>${e.c.svg}<small>Tape ton nombre. Pile juste : gros points ; à un près : quelques points.</small></div>`})}),
/* 4 */ a7ombre:Q7({ico:'🌑',nom:'L’ombre mystère',txt:'À quel emoji appartient cette silhouette ?',n:10,duree:12000,
  gen(){ const l=tire(auPif(FAMILLES),4), c=melange(l); return {x:l[0],c,n:4,b:[c.indexOf(l[0])],f:chance(.5)?-1:1,rot:hasard(41)-20}; },
  vue:(e,B,r)=>({a:`<h2 class="centre">À qui est cette ombre ?</h2><div class="centre"><span style="display:inline-block;background:#f1ede4;border-radius:22px;padding:12px 28px"><span style="display:inline-block;font-size:6rem;line-height:1.15;filter:${r?'none':'brightness(0)'};transform:scaleX(${e.c.f}) rotate(${e.c.rot}deg)">${e.c.x}</span></span></div>`,b:`<div class="choix">${e.c.c.map((x,i)=>B(i,`<span style="font-size:2.6rem">${x}</span>`)).join('')}</div>`})}),
/* 5 */ a7miroir:Q7({ico:'🪞',nom:'Le miroir',txt:'Trouve le vrai reflet du motif',n:8,duree:15000,
  gen(){ for(;;){ const p=Array(16).fill(0); for(const i of tire([...Array(16).keys()],6+hasard(2))) p[i]=1;
   const mir=p.map((_,i)=>p[(i>>2)*4+3-(i&3)]), ver=p.map((_,i)=>p[(3-(i>>2))*4+(i&3)]), pi=[...mir], z=hasard(16); pi[z]=1-pi[z];
   const op=[mir,p,ver,pi].map(x=>x.join('')); if(new Set(op).size<4) continue; const o=melange([0,1,2,3]); return {p:p.join(''),o:o.map(k=>op[k]),n:4,b:[o.indexOf(0)],col:auPif(COULS)[1]}; } },
  vue:(e,B)=>({a:`<h2 class="centre">Quel est son reflet dans le miroir ?</h2><p class="centre">Le miroir est posé à droite du motif.</p><div class="carte" style="display:flex;justify-content:center;align-items:center;gap:16px">${mini(e.c.p,e.c.col,120)}<span style="font-size:2.4rem">🪞</span><span style="font-size:2.4rem">❓</span></div>`,b:`<div class="choix">${e.c.o.map((x,i)=>B(i,mini(x,e.c.col),'padding:10px')).join('')}</div>`})}),
/* 6 */ a7dominante:Q7({ico:'🎨',nom:'Couleur dominante',txt:'Quelle couleur est la plus présente ? Pas le temps de compter !',n:8,duree:8000,
  gen(e){ const k=e.i<4?4:5, cols=tire([...COULS.keys()],k); let cnt=null;
   for(let z=0;z<4000&&!cnt;z++){ const cu=[0,...Array.from({length:k-1},()=>1+hasard(63)).sort((a,b)=>a-b),64], c=cu.slice(1).map((v,i)=>v-cu[i]), s=[...c].sort((a,b)=>b-a); if(s.at(-1)>=5&&s[0]-s[1]>=1&&s[0]-s[1]<=3) cnt=c; }
   cnt??=melange(k===4?[19,17,15,13]:[16,14,12,12,10]); const g=melange(cnt.flatMap((n,j)=>Array(n).fill(j))).join(''); const mx=Math.max(...cnt);
   return {g,cols,n:k,b:[cnt.indexOf(mx)]}; },
  vue:(e,B)=>({a:`<h2 class="centre">Quelle couleur domine ?</h2><div style="display:grid;grid-template-columns:repeat(8,1fr);gap:2px;max-width:min(300px,40dvh);margin:auto">${[...e.c.g].map(j=>`<span style="display:block;aspect-ratio:1;border-radius:2px;background:${COULS[e.c.cols[j]][1]}"></span>`).join('')}</div>`,b:`<div class="choix">${e.c.cols.map((k,i)=>B(i,`<span style="display:inline-block;width:1.1em;height:1.1em;border-radius:50%;vertical-align:-3px;background:${COULS[k][1]}"></span> ${COULS[k][0]}`)).join('')}</div>`})}),
/* 7 */ a7absente:Q7({ico:'🔠',nom:'La lettre absente',txt:'25 lettres sur 26 : laquelle manque ?',n:8,duree:20000,
  gen(){ const m=auPif([...LETTRES]), g=melange([...LETTRES].filter(x=>x!==m)), c=melange([m,...tire(g,5)]); return {g:g.join(''),c,n:6,b:[c.indexOf(m)]}; },
  vue:(e,B)=>({a:`<h2 class="centre">Quelle lettre de l’alphabet manque ?</h2>${gx(5,[...e.c.g].map(x=>{ const k=x.charCodeAt(0); return `<button disabled style="font-weight:800;font-size:1.6rem;color:${COULS[k%8][1]}"><span style="display:inline-block;transform:rotate(${(k*37)%50-25}deg)">${x}</span></button>`; }),'max-width:min(330px,44dvh)')}`,b:`<div class="choix">${e.c.c.map((x,i)=>B(i,`<span style="font-size:2rem;font-weight:800">${x}</span>`)).join('')}</div>`})}),
/* 8 */ a7fils:Q7({ico:'🧶',nom:'Les fils emmêlés',txt:'Suis le fil des yeux jusqu’au bout',n:6,duree:20000,
  gen(e){ const k=e.i<3?4:5, dep=hasard(k), f=figFils(k,dep); return {svg:f.svg,fins:f.fins,dep,n:k,b:[f.bon]}; },
  vue:(e,B)=>({a:`<h2 class="centre">Où arrive le fil <span style="color:var(--j)">${LETTRES[e.c.dep]}</span> ?</h2><div class="carte">${e.c.svg}</div>`,b:`<div class="choix" style="grid-template-columns:repeat(${e.c.n},1fr)">${e.c.fins.map((x,i)=>B(i,`<span style="font-size:2rem">${x}</span>`,'padding:6px')).join('')}</div>`})}),
/* 9 */ a7kim:Q7({ico:'🆕',nom:'Le nouveau venu',txt:'Retiens la grille, puis trouve qui vient d’arriver',n:6,duree:12000,voir:e=>3000+e.c.avant.length*300,
  gen(e){ const k=[6,6,9,9,12,12][e.i]||12, l=tire(POOL,k+1), avant=l.slice(0,k), apres=melange([...melange(avant).slice(0,k-1),l[k]]); return {avant,apres,n:k,b:[apres.indexOf(l[k])]}; },
  vue(e,B){ const col=e.c.avant.length>9?4:3; return S.p==='voir'?{a:'<h2 class="centre">👀 Retiens bien ces emojis !</h2>',b:gx(col,e.c.avant.map(x=>`<button disabled>${x}</button>`),'max-width:min(340px,50dvh)')}:{a:'<h2 class="centre">Un emoji a été remplacé : touche le nouveau !</h2><p class="centre">Attention, tout le monde a changé de place.</p>',b:gx(col,e.c.apres.map((x,i)=>B(i,x)),'max-width:min(340px,50dvh)')}; }}),
/* 10 */ a7ouetait:Q7({ico:'📍',nom:'Où était-il ?',txt:'Retiens les cases, puis retrouve la bonne',n:6,duree:12000,voir:e=>3000+e.c.pos.length*500,
  gen(e){ const k=3+Math.min(3,e.i>>1), pos=tire([...Array(16).keys()],k), em=tire(POOL,k), t=hasard(k); return {pos,em,t,n:16,b:[pos[t]]}; },
  vue(e,B,r){ const at=i=>{ const j=e.c.pos.indexOf(i); return j<0?'':e.c.em[j]; }, l=[...Array(16).keys()];
   return S.p==='voir'?{a:'<h2 class="centre">👀 Retiens où est chaque emoji !</h2>',b:gx(4,l.map(i=>`<button disabled>${at(i)}</button>`),SZ)}:{a:`<h2 class="centre">Où était ${e.c.em[e.c.t]} ? Touche sa case.</h2>`,b:gx(4,l.map(i=>B(i,r?at(i):'')),SZ)}; }}),
/* 11 */ a7horloge:Q7({ico:'🕰️',nom:'L’heure pile',txt:'Lis l’horloge à aiguilles : les plus rapides gagnent',n:8,duree:15000,mode:'buzz',
  gen(){ const h=1+hasard(12), m=5*hasard(12), bon=heure(h,m), s=new Set([bon]), p=[heure(m/5||12,(h%12)*5),heure(h,(m+5)%60),heure(h,(m+55)%60),heure(h%12+1,m),heure(h===1?12:h-1,m),heure(h,(m+30)%60)];
   for(const x of melange(p)) if(s.size<4) s.add(x); const c=melange([...s]); return {h,m,c,n:4,b:[c.indexOf(bon)]}; },
  vue:(e,B)=>({a:`<h2 class="centre">Quelle heure indiquent les aiguilles ?</h2><div class="carte">${horloge(e.c.h,e.c.m)}</div>`,b:`<div class="choix">${e.c.c.map((x,i)=>B(i,`<span style="font-size:1.4rem">${x}</span>`)).join('')}</div>`})}),
/* 12 */ a7zoom:Q7({ico:'🔎',nom:'Gros plan',txt:'L’image dézoome : devine le plus tôt possible',n:8,duree:15000,
  gen(){ const l=tire(auPif(FAMILLES),4), c=melange(l); return {x:l[0],c,n:4,b:[c.indexOf(l[0])],ox:20+hasard(61),oy:20+hasard(61)}; },
  vue(e,B,r){ const f=S.p==='q'?Math.max(0,Math.min(1,(S.fin-Date.now())/(S.duree||1))):0, s=(1+11*f**1.6).toFixed(2);
   return {a:`<h2 class="centre">C’est quoi, en tout petit ?</h2><div style="width:min(64vw,240px);aspect-ratio:1;overflow:hidden;margin:auto;border-radius:22px;background:#f1ede4;display:grid;place-items:center"><div style="font-size:min(44vw,165px);line-height:1;transform:scale(${r?1:s});transform-origin:${e.c.ox}% ${e.c.oy}%">${e.c.x}</div></div>`,b:`<div class="choix">${e.c.c.map((x,i)=>B(i,`<span style="font-size:2.4rem">${x}</span>`)).join('')}</div>`}; }}),
/* 13 */ a7rotation:Q7({ico:'🔄',nom:'Tourné ou retourné ?',txt:'Même forme tournée, ou son reflet ? Enchaîne les séries',n:10,duree:10000,pause:2600,mode:'serie',
  gen(e){ const s=polyF(e.i<5?5:6), t=chance(.5); let x=t?s:miroirF(s); for(let k=1+hasard(3);k>0;k--) x=tourneF(x); return {s:casesF(s),x:casesF(x),n:2,b:[t?0:1],col:auPif(COULS)[1]}; },
  vue:(e,B)=>({a:`<h2 class="centre">La 2ᵉ forme est-elle juste tournée ?</h2><div class="carte" style="display:flex;justify-content:center;align-items:center;gap:18px">${mini(e.c.s,e.c.col,110)}<span style="font-size:2rem">➡️</span>${mini(e.c.x,e.c.col,110)}</div>`,b:`<div class="choix">${B(0,'🔄 Juste tournée')}${B(1,'🪞 Retournée (reflet)')}</div>`})}),
/* 14 */ a7symetrie:course1({ico:'🦋',nom:'Symétrique ?',txt:'30 secondes : juge un max de motifs',aide:'Les deux moitiés sont-elles en miroir ? Une erreur coûte 1 point.',duree:30000,min:0,max:150,dire:s=>s+' point'+(s>1?'s':''),
  vue:(e,L)=>{ L.k??=0; L.s??=0; const m=motifSym(e.g,L.k);
   return {b:`<p class="centre">La moitié gauche est-elle le reflet exact de la droite ?</p><div style="display:grid;grid-template-columns:repeat(6,1fr);gap:4px;max-width:min(300px,40dvh);margin:10px auto;padding:6px;background:linear-gradient(90deg,transparent calc(50% - 1.5px),var(--j) calc(50% - 1.5px),var(--j) calc(50% + 1.5px),transparent calc(50% + 1.5px))">${m.on.map(v=>`<span style="display:block;aspect-ratio:1;border-radius:4px;background:${v?m.col:'#8883'}"></span>`).join('')}</div><div class="choix"><button data-l="1">✅ Symétrique</button><button data-l="0">❌ Pas symétrique</button></div>`,d:`<div class="centre" style="font-size:2rem">${L.f||''} ${+L.s}</div>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini||L.k===undefined) return; const ok=(v==='1')===motifSym(e.g,L.k).sym; L.s=Math.max(0,L.s+(ok?1:-1)); L.f=ok?'✅':'❌'; L.k++; }}),
/* 15 */ a7dejavu:course1({ico:'👁️',nom:'Déjà vu !',txt:'Tape quand un emoji revient dans le défilé',aide:'Un emoji par seconde. Il est déjà passé ? Tape ! (+1, erreur −1)',duree:30000,min:0,max:40,dire:s=>s+' bien vu'+(s>1?'s':''),
  vue:(e,L)=>{ L.q??=suiteDV(e.g); L.s??=0; L.t??={}; const k=Math.floor((performance.now()-L.t0)/1000); if(k>=30) return {b:'<h2 class="centre">Terminé ! ⏳</h2>'};
   return {b:`<p class="centre">Cet emoji est déjà passé ? Tape le bouton !</p><div class="carte centre"><div style="font-size:5.5rem;line-height:1.2">${L.q.it[k]}</div><p>${k+1} / 30</p></div><button class="large pri" data-l="1" style="min-height:110px;width:100%;font-size:1.4rem">${L.t[k]?(L.t[k]>0?'✅ Bien vu !':'❌ Jamais vu !'):'👁️ Déjà vu !'}</button>`,d:`<div class="centre" style="font-size:2rem">${+L.s}</div>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini||!L.q) return; const k=Math.floor((performance.now()-L.t0)/1000); if(k<0||k>=30||L.t[k]) return; const ok=L.q.rep[k]; L.t[k]=ok?1:-1; L.s=Math.max(0,L.s+(ok?1:-1)); }}),

/* 16 : élimination */
 a7nuances:{ico:'🟩',nom:'L’œil de lynx',txt:'Trouve la teinte différente… ou tu es éliminé',
  init(e){ e.v=actifs(); e.i=0; this.tour(e); },
  tour(e){ e.v=e.v.filter(ici); if(!e.v.length||actifs().length<2) return terminer(); e.r={}; e.mort=[]; e.fini=false; e.k=Math.min(7,3+(e.i>>1)); e.b=hasard(e.k*e.k); e.h=hasard(360); e.l=38+hasard(18); e.d=Math.max(3,Math.round((22-e.i*2.4)*10)/10); phase('q',10000); },
  action(e,p,a){ if(S.p!=='q'||!e.v.includes(p)||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.k*e.k) return; e.r[p]=a.c; if(e.v.every(i=>e.r[i]!==undefined||!ici(i))) this.res(e); },
  res(e){ const ok=e.v.filter(i=>e.r[i]===e.b); for(const i of ok) gagner(i,10+5*e.i); e.mort=ok.length?e.v.filter(i=>!ok.includes(i)):[]; if(ok.length) e.v=ok; e.fini=e.v.length<=1||e.i>=11; if(e.fini) for(const i of e.v) gagner(i,80); phase('res',3500); },
  fin(e){ if(S.p==='q') return this.res(e); if(e.fini) return terminer(); e.i++; this.tour(e); },
  vue(e){ const res=S.p==='res', vivant=e.v.includes(moi), m=e.r[moi], k=e.k, col=i=>`hsl(${e.h},62%,${i===e.b?e.l+e.d:e.l}%)`;
   const cases=Array.from({length:k*k},(_,i)=>`<button ${A({c:i})} ${res||!vivant||m!==undefined?'disabled':''} style="background:${col(i)};${res&&i===e.b?'box-shadow:inset 0 0 0 4px #fff,0 0 0 3px #000;':''}${!res&&m===i?'box-shadow:inset 0 0 0 4px var(--b);':''}">${res&&m===i&&i!==e.b?'❌':''}</button>`);
   const titre=res?(e.fini?(e.v.length===1?'🏆 '+nom(e.v[0])+' a l’œil de lynx !':'🏆 Survivants : '+e.v.map(nom).join(', ')):e.mort.length?'💀 Éliminé : '+e.mort.map(nom).join(', '):'Tout le monde reste en lice !'):vivant?(m!==undefined?'Réponse envoyée…':'Une case n’a pas tout à fait la même teinte : touche-la !'):'💀 Éliminé : regarde les autres';
   return {a:`<p class="centre">Manche ${e.i+1} · encore ${e.v.length} en lice</p><h2 class="centre">${titre}</h2>`,b:gx(k,cases,'max-width:min(400px,56dvh);gap:5px')}; }},

/* 17 : chacun son tour, un farceur trafique la grille */
 a7espion:{ico:'😈',nom:'Quoi de changé ?',txt:'Chacun son tour trafique la grille, les autres cherchent',
  init(e){ const q=melange(actifs()); e.tours=q.length<3?[...q,...q]:q.slice(0,6); e.i=0; this.tour(e); },
  tour(e){ while(e.i<e.tours.length&&!ici(e.tours[e.i])) e.i++; if(e.i>=e.tours.length||actifs().length<2) return terminer(); e.f=e.tours[e.i]; e.g=tire(POOL,12); e.prop=tire(POOL.filter(x=>!e.g.includes(x)),5); e.k=-1; e.av=''; e.r={}; e.w={}; e.pf=0; phase('voir',8000); },
  changer(e,n){ e.av=e.g[e.k]; e.g=[...e.g]; e.g[e.k]=e.prop[n]; phase('cherche',15000); },
  autres:e=>actifs().filter(i=>i!==e.f),
  action(e,p,a){ if(S.p==='farce'&&p===e.f){ if(Number.isInteger(a.k)&&a.k>=0&&a.k<12) e.k=a.k; else if(Number.isInteger(a.n)&&a.n>=0&&a.n<5&&e.k>=0) this.changer(e,a.n); return; }
   if(S.p==='cherche'&&p!==e.f&&e.r[p]===undefined&&Number.isInteger(a.c)&&a.c>=0&&a.c<12){ e.r[p]=a.c; if(a.c===e.k){ e.w[p]=Math.round(40+60*Math.max(0,S.fin-Date.now())/15000); gagner(p,e.w[p]); } if(this.autres(e).every(i=>e.r[i]!==undefined)) this.res(e); } },
  res(e){ e.pf=30*this.autres(e).filter(i=>!e.w[i]).length; gagner(e.f,e.pf); phase('res',5000); },
  fin(e){ if(S.p==='voir') phase('farce',15000); else if(S.p==='farce'){ if(e.k<0) e.k=hasard(12); this.changer(e,hasard(5)); } else if(S.p==='cherche') this.res(e); else { e.i++; this.tour(e); } },
  vue(e){ const f=e.f===moi, h=`<p class="centre">Manche ${e.i+1} sur ${e.tours.length} · farceur : ${nom(e.f)} 😈</p>`, G=fn=>gx(4,e.g.map(fn),'max-width:min(360px,52dvh)'), dis=x=>`<button disabled>${x}</button>`;
   if(S.p==='voir') return {a:h+`<h2 class="centre">${f?'Les autres mémorisent… prépare ton coup 😈':'👀 Mémorise bien la grille !'}</h2>`,b:G(dis)};
   if(S.p==='farce') return f?{a:h+`<h2 class="centre">${e.k<0?'Touche la case à trafiquer':'Remplace-la par… (ou change de case)'}</h2>`,b:G((x,i)=>`<button ${A({k:i})} class="${i===e.k?'sel':''}">${x}</button>`)+(e.k>=0?`<div class="choix" style="grid-template-columns:repeat(5,1fr);margin-top:8px">${e.prop.map((x,j)=>`<button ${A({n:j})} style="font-size:1.8rem;padding:6px">${x}</button>`).join('')}</div>`:'')}
    :{a:h+`<div class="gros centre">🙈</div><h2 class="centre">Ne regarde pas ! ${nom(e.f)} trafique la grille…</h2>`};
   if(S.p==='cherche'){ const m=e.r[moi]; return {a:h+`<h2 class="centre">${f?'Ils cherchent… 😏':m!==undefined?'Réponse envoyée !':'Quelle case a changé ?'}</h2>`,b:G((x,i)=>f||m!==undefined?`<button disabled class="${i===m?'sel':''}">${x}</button>`:`<button ${A({c:i})}>${x}</button>`),d:`<p class="centre">${Object.keys(e.r).length} sur ${this.autres(e).length} ont répondu</p>`}; }
   return {a:h+`<h2 class="centre">${e.av} est devenu ${e.g[e.k]}</h2>`,b:G((x,i)=>`<button disabled class="${i===e.k?'bon':''}">${x}</button>`),d:S.ordre.filter(i=>i!==e.f&&e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+e.w[i]:'❌')).join('')+rang('😈 '+nom(e.f),'+'+e.pf)}; }},

/* 18 : bluff et vote, le faux témoin ne sait même pas qu'il l'est */
 a7temoin:{ico:'🕵️',nom:'Le faux témoin',txt:'Un joueur a vu une scène un peu différente : démasquez-le',
  init(e){ e.i=0; e.n=3; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.ac=actifs(); e.imp=auPif(e.ac); const l=tire(POOL,13), x=tire([...Array(9).keys()],2); e.vrai=l.slice(0,9); e.faux=[...e.vrai]; e.faux[x[0]]=l[9]; e.faux[x[1]]=l[10]; e.pal=melange(l); e.s={}; e.r={}; e.vo={}; e.gain={}; phase('voir',7000); },
  action(e,p,a){ if(!e.ac.includes(p)) return;
   if(S.p==='choix'&&!e.r[p]&&Number.isInteger(a.t)&&a.t>=0&&a.t<e.pal.length){ const l=e.s[p]=e.s[p]||[]; if(l.includes(a.t)) l.splice(l.indexOf(a.t),1); else l.push(a.t); if(l.length>=3){ e.r[p]=1; if(e.ac.every(i=>e.r[i]||!ici(i))) phase('vote',25000); } }
   else if(S.p==='vote'&&e.vo[p]===undefined&&Number.isInteger(a.v)&&e.ac.includes(S.ordre[a.v])){ e.vo[p]=S.ordre[a.v]; if(e.ac.every(i=>e.vo[i]!==undefined||!ici(i))) this.res(e); } },
  res(e){ const add=(i,x)=>{ e.gain[i]=(e.gain[i]||0)+x; gagner(i,x); };
   for(const i of e.ac){ const sc=i===e.imp?e.faux:e.vrai; for(const t of e.s[i]||[]) if(sc.includes(e.pal[t])) add(i,10); }
   for(const i in e.vo) if(e.vo[i]===e.imp) add(i,i===e.imp?60:50);
   const trompes=Object.keys(e.vo).filter(i=>i!==e.imp&&e.vo[i]!==e.imp).length; if(trompes) add(e.imp,30*trompes); phase('res',8000); },
  fin(e){ if(S.p==='voir') phase('choix',20000); else if(S.p==='choix') phase('vote',25000); else if(S.p==='vote') this.res(e); else if(++e.i<e.n) this.tour(e); else terminer(); },
  vue(e){ const h=`<p class="centre">Scène ${e.i+1} sur ${e.n}</p>`, sc=moi===e.imp?e.faux:e.vrai, G=(l,hl=[])=>gx(3,l.map((x,i)=>`<button disabled class="${hl.includes(i)?'faux':''}" style="font-size:2rem">${x}</button>`),'max-width:min(260px,36dvh)');
   if(S.p==='voir') return {a:h+'<h2 class="centre">👀 Mémorise la scène !</h2><p class="centre">Un témoin voit une scène un peu différente… et ce sera peut-être toi, sans le savoir.</p>',b:G(sc)};
   if(S.p==='choix'){ const l=e.s[moi]||[]; return {a:h+`<h2 class="centre">${e.r[moi]?'✅ C’est noté':'Touche 3 emojis que tu as vus'} (${l.length}/3)</h2>`,b:gx(5,e.pal.map((x,i)=>`<button ${e.r[moi]||!e.ac.includes(moi)?'disabled':A({t:i})} class="${l.includes(i)?'sel':''}">${x}</button>`),'max-width:min(420px,60dvh)'),d:`<p class="centre">${Object.keys(e.r).length} sur ${e.ac.length} ont choisi</p>`}; }
   const choix=S.ordre.filter(i=>e.s[i]?.length).map(i=>rang(nom(i),e.s[i].map(t=>e.pal[t]).join(' '))).join('');
   if(S.p==='vote'){ const v=e.vo[moi]; return {a:h+'<h2 class="centre">Qui a vu une scène différente ?</h2>'+`<div class="carte">${choix||'<p>Personne n’a rien choisi !</p>'}</div>`,b:`<div class="choix">${e.ac.map(i=>`<button ${v!==undefined||!e.ac.includes(moi)?'disabled':A({v:S.ordre.indexOf(i)})} class="${v===i?'sel':''}">${i===moi?'🙋 Moi ?':nom(i)}</button>`).join('')}</div>`,d:`<p class="centre">${Object.keys(e.vo).length} sur ${e.ac.length} ont voté</p>`}; }
   const dif=e.vrai.flatMap((x,i)=>x!==e.faux[i]?[i]:[]);
   return {a:h+`<h2 class="centre">🕵️ Le faux témoin était ${nom(e.imp)} !</h2><div style="display:flex;gap:12px;justify-content:center;flex-wrap:wrap"><div><p class="centre">La vraie scène</p>${G(e.vrai,dif)}</div><div><p class="centre">Celle du faux témoin</p>${G(e.faux,dif)}</div></div>`,b:`<div class="carte">${e.ac.map(i=>rang(nom(i)+(e.vo[i]?' → '+nom(e.vo[i])+(e.vo[i]===e.imp?' ✅':''):''),'+'+(e.gain[i]||0))).join('')}</div>`}; }},

/* 19 : pari, on mise ses jetons sur ce qu'on a vu */
 a7pari:{ico:'🪙',nom:'Pari d’œil',txt:'Observe 5 secondes, puis mise tes jetons sur ta réponse',
  MISES:[10,25,50,1e9],
  init(e){ e.i=0; e.n=6; e.j={}; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); for(const i of actifs()) e.j[i]??=100; const ty=tire(POOL,5), cnt=[1,1,1,1,1]; for(let k=0;k<11;k++) cnt[hasard(5)]++;
   e.g=melange(cnt.flatMap((n,j)=>Array(n).fill(ty[j]))); let t=hasard(4); const mx=Math.max(...cnt); if(t===3&&cnt.filter(x=>x===mx).length>1) t=0; let q,bon,au;
   if(t===0){ const T=hasard(5); q=`Combien de ${ty[T]} y avait-il ?`; bon=String(cnt[T]); const s=new Set([cnt[T]]); for(const d of melange([-2,-1,1,2,3])) if(s.size<4&&cnt[T]+d>=0) s.add(cnt[T]+d); au=[...s].slice(1).map(String); }
   else if(t===1){ const k=hasard(4); q=`Quel emoji était ${['en haut à gauche','en haut à droite','en bas à gauche','en bas à droite'][k]} ?`; bon=e.g[[0,3,12,15][k]]; au=tire(ty.filter(x=>x!==bon),3); }
   else if(t===2){ q='Lequel n’était PAS dans la grille ?'; bon=auPif(POOL.filter(x=>!ty.includes(x))); au=tire(ty,3); }
   else { q='Lequel était le plus nombreux ?'; bon=ty[cnt.indexOf(mx)]; au=tire(ty.filter(x=>x!==bon),3); }
   const c=melange([bon,...au]); e.c={q,c,b:c.indexOf(bon)}; e.m={}; e.r={}; e.gain={}; phase('voir',5000); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!S.j[p]) return; e.j[p]??=100;
   if([0,1,2,3].includes(a.m)) e.m[p]=a.m; else if(Number.isInteger(a.c)&&a.c>=0&&a.c<e.c.c.length){ e.r[p]=a.c; if(tous(e.r)) this.res(e); } },
  res(e){ for(const p in e.r){ const mise=Math.min(e.j[p],this.MISES[e.m[p]??0]), g=e.r[p]===e.c.b?(mise||10):-mise; e.j[p]=Math.max(0,e.j[p]+g); e.gain[p]=g; } phase('rep',5000); },
  fin(e){ if(S.p==='voir') phase('q',15000); else if(S.p==='q') this.res(e); else if(++e.i<e.n) this.tour(e); else { for(const p in e.j) if(S.j[p]) gagner(p,e.j[p]); terminer(); } },
  vue(e){ const h=`<p class="centre">Manche ${e.i+1} sur ${e.n} · tes jetons : <b>${+(e.j[moi]??100)}</b> 🪙</p>`, m=e.r[moi];
   if(S.p==='voir') return {a:h+'<h2 class="centre">👀 Observe bien la grille !</h2>',b:gx(4,e.g.map(x=>`<button disabled>${x}</button>`),SZ)};
   if(S.p==='q'){ const mi=e.m[moi]??0; return {a:h+`<div class="carte centre"><h2>${e.c.q}</h2></div>`,b:m!==undefined?`<h2 class="centre">Misé : ${['10','25','50','tout'][mi]} sur ${e.c.c[m]}</h2>`:`<p class="centre">1) Ta mise :</p><div class="choix" style="grid-template-columns:repeat(4,1fr)">${['10','25','50','Tout !'].map((x,k)=>`<button ${A({m:k})} class="${mi===k?'sel':''}" style="min-height:52px">${x}</button>`).join('')}</div><p class="centre">2) Ta réponse :</p><div class="choix">${e.c.c.map((x,i)=>`<button ${A({c:i})} style="font-size:1.8rem">${x}</button>`).join('')}</div>`,d:m!==undefined?att(e):''}; }
   return {a:h+`<div class="carte centre"><p>${e.c.q}</p><div class="gros">${e.c.c[e.c.b]}</div></div>`,b:gx(4,e.g.map(x=>`<button disabled class="${x===e.c.c[e.c.b]?'bon':''}">${x}</button>`),'max-width:min(260px,36dvh)'),d:S.ordre.filter(i=>e.gain[i]!==undefined).map(i=>rang(nom(i)+' · '+e.c.c[e.r[i]],(e.gain[i]>0?'✅ +':'❌ ')+e.gain[i]+' 🪙')).join('')||'<p class="centre">Personne n’a parié !</p>'}; }},

/* 20 : coopération, chacun voit un morceau de la grille et connaît une partie des trésors */
 a7collectif:{ico:'🤝',nom:'L’œil collectif',txt:'Ensemble ! Chacun voit un bout de la grille : parlez-vous',
  vis:(e,i)=>e.eq[(i+Math.floor(i/6)+e.dec)%e.eq.length], connu:(e,j)=>e.eq[(j+e.dec)%e.eq.length],
  init(e){ e.i=0; e.n=3; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.eq=melange(actifs()); e.g=tire(POOL,36); e.t=tire([...Array(36).keys()],6); e.tr={}; e.err=0; e.lk={}; e.dec=hasard(e.eq.length); e.bonus=0; phase('q',45000); },
  action(e,p,a){ if(S.p!=='q'||!e.eq.includes(p)||!Number.isInteger(a.c)||a.c<0||a.c>=36||this.vis(e,a.c)!==p||e.tr[a.c]!==undefined||(e.lk[p]||0)>Date.now()) return;
   if(e.t.includes(a.c)){ e.tr[a.c]=p; gagner(p,10); if(Object.keys(e.tr).length>=6) this.res(e); } else { e.err++; e.lk[p]=Date.now()+3000; } },
  res(e){ const n=Object.keys(e.tr).length; e.bonus=Math.max(0,n*12+(n>=6?30:0)-e.err*4); for(const i of e.eq) gagner(i,e.bonus); phase('res',5000); },
  fin(e){ if(S.p==='q') this.res(e); else if(++e.i<e.n) this.tour(e); else terminer(); },
  vue(e){ const res=S.p==='res', n=Object.keys(e.tr).length, lock=(e.lk[moi]||0)>Date.now(), mes=e.t.filter((_,j)=>this.connu(e,j)===moi);
   const cases=e.g.map((x,i)=>{ if(e.tr[i]!==undefined) return `<button disabled class="bon">${x}</button>`; if(res) return `<button disabled class="${e.t.includes(i)?'faux':''}">${x}</button>`; if(this.vis(e,i)===moi) return `<button ${lock?'disabled':A({c:i})}>${x}</button>`; return '<button disabled style="opacity:.3">🌫️</button>'; });
   const h=`<p class="centre">Manche ${e.i+1} sur ${e.n} · trésors : ${n}/6 · erreurs : ${+e.err}</p>`;
   if(res) return {a:h+`<h2 class="centre">${n>=6?'🎉 Tous trouvés !':'⏰ Temps écoulé !'} L’équipe gagne +${+e.bonus} chacun</h2>`,b:gx(6,cases,SZ)};
   return {a:h+`<div class="carte centre">Tu cherches : <span style="font-size:1.6rem">${mes.map(i=>`<span style="${e.tr[i]!==undefined?'opacity:.3':''}">${e.g[i]}</span>`).join(' ')||'rien…'}</span><br><small>Les ${6-mes.length} autres trésors, seuls les copains les connaissent. Dites-vous ce que vous cherchez ! 🗣️${lock?' · 🔒 Raté, attends 3 s':''}</small></div>`,b:gx(6,cases,SZ)}; }}
});

/* Fin du temps sur cet écran (jeux joués chacun chez soi) : on envoie son score ; et l'écran suit le défilé */
setInterval(()=>{ const d=LOCAUX[S?.jeu]; if(!d||S.p!=='go'||!S.j[moi]||robot||typeof memL==='undefined'||memL.t0===undefined||memL.k!==JEUX[S.jeu].nom+S.pas||memL.fini) return; if(performance.now()-memL.t0>=d){ memL.fini=1; agir({s:memL.s||0}); } rendre(); },100);

/* ---------- Le robot ---------- */
const cq=(p,a0,a1)=>(e,c,t)=>{ if(S.p!=='q'||!libreR(e)) return; if(c.p!==S.pas){ c.p=S.pas; c.a=a0+hasard(a1-a0); } if(t<c.a) return; return {c:chance(p)?auPif(e.c.b):hasard(e.c.n)}; };
Object.assign(CERVEAU,{
 a7jumeaux:cq(.6,4000,12000), a7difference:cq(.65,4000,11000), a7ombre:cq(.75,2000,6000), a7miroir:cq(.6,3000,9000), a7dominante:cq(.55,2500,6000),
 a7absente:cq(.55,6000,15000), a7fils:cq(.6,5000,13000), a7kim:cq(.55,2500,7000), a7ouetait:cq(.5,2500,7000), a7horloge:cq(.65,3000,9000), a7rotation:cq(.7,2000,6000),
 a7zoom(e,c,t){ if(S.p!=='q'||!libreR(e)) return; if(c.p!==S.pas){ c.p=S.pas; c.a=3000+hasard(9000); } if(t<c.a) return; return {c:chance(.35+Math.min(.55,c.a/20000))?e.c.b[0]:hasard(4)}; },
 a7formes(e,c,t){ if(S.p!=='q'||!libreR(e)) return; if(c.p!==S.pas){ c.p=S.pas; c.a=7000+hasard(14000); } if(t<c.a) return; return {x:String(chance(.55)?e.c.v:Math.max(1,e.c.v+auPif([-3,-2,-1,1,2])))}; },
 a7symetrie(e,c,t){ if(S.p==='go'&&libreR(e)&&t>30000) return {s:8+hasard(13)}; },
 a7dejavu(e,c,t){ if(S.p==='go'&&libreR(e)&&t>30000) return {s:3+hasard(6)}; },
 a7nuances(e,c,t){ if(S.p!=='q'||!e.v.includes(moi)||!libreR(e)) return; if(c.p!==S.pas){ c.p=S.pas; c.a=2000+hasard(4500); } if(t<c.a) return; return {c:chance(Math.min(.95,.3+e.d/25))?e.b:hasard(e.k*e.k)}; },
 a7espion(e,c,t){ if(S.p==='farce'&&e.f===moi&&t>2500) return e.k<0?{k:hasard(12)}:{n:hasard(5)};
  if(S.p==='cherche'&&e.f!==moi&&libreR(e)){ if(c.p!==S.pas){ c.p=S.pas; c.a=3000+hasard(7000); } if(t>c.a) return {c:chance(.6)?e.k:hasard(12)}; } },
 a7temoin(e,c,t){ if(!e.ac.includes(moi)) return; if(S.p==='choix'&&!e.r[moi]){ const sc=moi===e.imp?e.faux:e.vrai, pris=e.s[moi]||[], l=e.pal.map((_,i)=>i).filter(i=>!pris.includes(i)), bons=l.filter(i=>sc.includes(e.pal[i])); return {t:chance(.85)&&bons.length?auPif(bons):auPif(l)}; }
  if(S.p==='vote'&&e.vo[moi]===undefined&&t>3000){ const sus=e.ac.filter(i=>i!==moi&&(e.s[i]||[]).some(q=>!e.vrai.includes(e.pal[q]))), l=sus.length&&chance(.75)?sus:e.ac; return {v:S.ordre.indexOf(auPif(l))}; } },
 a7pari(e,c,t){ if(S.p!=='q'||e.r[moi]!==undefined) return; if(e.m[moi]===undefined) return {m:chance(.5)?1:hasard(4)}; if(c.p!==S.pas){ c.p=S.pas; c.a=3000+hasard(6000); } if(t>c.a) return {c:chance(.62)?e.c.b:hasard(e.c.c.length)}; },
 a7collectif(e,c,t){ if(S.p!=='q'||!e.eq.includes(moi)||(e.lk[moi]||0)>Date.now()) return; if(c.p!==S.pas){ c.p=S.pas; c.a=3000; } if(t<c.a) return; c.a=t+2500+hasard(3000); const J=JEUX.a7collectif;
  for(const j of melange([...Array(6).keys()])){ const q=e.t[j]; if(e.tr[q]===undefined&&J.vis(e,q)===moi&&chance(J.connu(e,j)===moi?.85:.35)) return {c:q}; }
  if(chance(.08)){ const v=[...Array(36).keys()].filter(i=>J.vis(e,i)===moi&&e.tr[i]===undefined); if(v.length) return {c:auPif(v)}; } }
});
})();
