'use strict';
// Lot 14 : 20 jeux « Dés et hasard ». Tout est enfermé ici : seuls JEUX et CERVEAU sont complétés.
(()=>{
/* ---------- Dés : dessin et petits outils ---------- */
if(!document.getElementById('b4style')){ const st=document.createElement('style'); st.id='b4style'; st.textContent=`
.b4des{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px;margin:8px 0}
.b4de{display:inline-grid;grid-template:repeat(3,1fr)/repeat(3,1fr);width:54px;height:54px;padding:8px;margin:3px;border:0;border-radius:13px;background:#fbfaff;box-shadow:0 3px 7px #0006;vertical-align:middle;min-height:0;transition:transform .15s}
.b4de i{display:block;margin:auto;width:9px;height:9px;border-radius:50%}.b4de i.p{background:#1d1a3a}
.b4de b{grid-area:1/1/4/4;margin:auto;color:#1d1a3a;font-size:1.4rem}
button.b4de{cursor:pointer}.b4de.b4sel{outline:4px solid var(--j);outline-offset:1px;transform:translateY(-6px)}
.b4de.b4pt{width:32px;height:32px;padding:4px;margin:1px;border-radius:8px;box-shadow:0 1px 3px #0005}.b4de.b4pt i{width:5px;height:5px}.b4de.b4pt b{font-size:.9rem}
.b4de.b4gros{width:84px;height:84px;padding:12px;border-radius:18px}.b4de.b4gros i{width:14px;height:14px}
.b4de.b4rouge{background:#ffd9de}.b4de.b4vert{background:#c9f5df}
.b4piste{height:14px;border-radius:9px;background:var(--c2);position:relative;margin:4px 0 10px}.b4piste i{position:absolute;left:0;top:0;bottom:0;border-radius:9px;background:var(--v)}
.b4gr{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;max-width:250px;margin:8px auto}.b4gr button,.b4gr span{aspect-ratio:1;display:flex;align-items:center;justify-content:center;padding:0;border-radius:12px;background:var(--c2);min-height:0}
.b4num{display:grid;grid-template-columns:repeat(5,1fr);gap:6px}.b4num button{padding:10px 0;color:#fff}
.b4mini{display:grid;grid-template-columns:repeat(3,34px);gap:2px;justify-content:center;margin:4px auto}
.b4tap{width:100%;min-height:230px;border-radius:22px;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:8px}
`; document.head.append(st); }
const PIPS=[[],[4],[2,6],[2,4,6],[0,2,6,8],[0,2,4,6,8],[0,2,3,5,6,8]];
const A=o=>`data-a='${JSON.stringify(o)}'`;
/* Un dé : v = 1 à 6 (0 = caché). o.a = action, o.x = action locale, o.sel = gardé, o.pt = petit, o.gros, o.cl = classe en plus */
const de=(v,o={})=>{ const t=o.a||o.x!==undefined?'button':'span', cl=`b4de${o.sel?' b4sel':''}${o.pt?' b4pt':''}${o.gros?' b4gros':''}${o.cl?' '+o.cl:''}`, att=o.a?A(o.a):o.x!==undefined?`data-x="${o.x}"`:'';
 const v1=Number.isInteger(v)&&v>=1&&v<=6?v:0, in1=v1?Array.from({length:9},(_,i)=>`<i${PIPS[v1].includes(i)?' class="p"':''}></i>`).join(''):'<b>?</b>';
 return `<${t} class="${cl}" ${att} aria-label="Dé ${v1||'caché'}${o.sel?', gardé':''}">${in1}</${t}>`; };
const rangee=(l,o={})=>`<div class="b4des">${(l||[]).map(v=>de(v,o)).join('')}</div>`;
const D6=()=>1+hasard(6), lance=n=>Array.from({length:n},D6), somme=l=>(l||[]).reduce((a,b)=>a+b,0);
const compte=d=>{ const c=[0,0,0,0,0,0,0]; for(const v of d) c[v]++; return c; };
const suiteMax=d=>{ const s=new Set(d); let m=0,n=0; for(let v=1;v<=6;v++){ n=s.has(v)?n+1:0; m=Math.max(m,n); } return m; };
const ici=i=>S.j[i]&&!S.j[i].abs;
const entier=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const fini=(l,r)=>l.filter(ici).every(p=>r[p]!==undefined);
const att=(l,r)=>`<p class="centre">${l.filter(p=>r[p]!==undefined).length} sur ${l.length} ont joué…</p>`;
const pl=(n,m)=>n+' '+m+(n>1?'s':'');
/* Points de classement (ex æquo = même place) */
const classer=(sc,mieux=1)=>{ const l=Object.entries(sc).sort((a,b)=>(b[1]-a[1])*mieux), r={}; for(const [p,s] of l) r[p]=place[Math.min(3,l.findIndex(x=>x[1]===s))]; return r; };
/* Sélection locale de dés à garder (une seule à la fois) */
const SEL={k:null,s:new Set()}; const sel=k=>{ if(SEL.k!==k){ SEL.k=k; SEL.s=new Set(); } return SEL.s; };
const basculer=(k,x)=>{ const i=+x; if(!entier(i,0,5)) return; const s=sel(k); s.has(i)?s.delete(i):s.add(i); rendre(); };
const garde=k=>[...sel(k)].sort();
const tableau=(l,f)=>`<div class="carte">${l.map(p=>rang(nom(p)+(p===moi?' (toi)':''),f(p))).join('')}</div>`;
/* Mains de poker aux dés (5 dés) */
const MAINS=['Rien du tout','Une paire','Double paire','Brelan','Suite','Full','Carré','Cinq pareils'];
function main5(d){ const c=compte(d), n=c.filter(Boolean).sort((a,b)=>b-a), s=[...d].sort().join('');
 const k=n[0]===5?7:n[0]===4?6:n[0]===3&&n[1]===2?5:s==='12345'||s==='23456'?4:n[0]===3?3:n[0]===2&&n[1]===2?2:n[0]===2?1:0;
 const o=[1,2,3,4,5,6].filter(v=>c[v]).sort((a,b)=>c[b]-c[a]||b-a); let t=0; for(let i=0;i<5;i++) t=t*7+(o[i]||0); return {k,v:k*1e5+t}; }
function fabrique(k){ for(let z=0;z<50;z++){ const [a,b,c,d,f]=melange([1,2,3,4,5,6]); let l;
  if(k===7) l=[a,a,a,a,a]; else if(k===6) l=[a,a,a,a,b]; else if(k===5) l=[a,a,a,b,b]; else if(k===4) l=hasard(2)?[1,2,3,4,5]:[2,3,4,5,6];
  else if(k===3) l=[a,a,a,b,c]; else if(k===2) l=[a,a,b,b,c]; else if(k===1) l=[a,a,b,c,d]; else l=[a,b,c,d,f];
  l=melange(l); if(main5(l).k===k) return l; } return [1,1,1,1,1]; }

/* ---------- Yam express ---------- */
const YAMC=[['brelan','Brelan','3 pareils : total des 5 dés',d=>Math.max(...compte(d))>=3?somme(d):0],
 ['carre','Carré','4 pareils : total des dés + 10',d=>Math.max(...compte(d))>=4?somme(d)+10:0],
 ['full','Full','3 pareils + 2 pareils : 25',d=>{ const n=compte(d).filter(Boolean).sort().join(); return n==='2,3'||n==='5'?25:0; }],
 ['petite','Petite suite','4 qui se suivent : 30',d=>suiteMax(d)>=4?30:0],
 ['grande','Grande suite','5 qui se suivent : 40',d=>suiteMax(d)>=5?40:0],
 ['yam','Yam','5 pareils : 50',d=>Math.max(...compte(d))===5?50:0],
 ['chance','Chance','Le total, sans condition',d=>somme(d)]];
const SACRIFICE=['yam','grande','carre','petite','full','brelan','chance'];

/* ---------- 421 ---------- */
const val421=d=>{ const s=[...d].sort((a,b)=>b-a), [a,b,c]=s;
 if(s.join('')==='421') return [1000,'4-2-1 !'];
 if(a===1&&b===1&&c===1) return [900,'Trois as'];
 if(a===b&&b===c) return [800+a,'Brelan de '+a];
 if(a-b===1&&b-c===1) return [700+a,'Suite '+s.join('-')];
 return [a*100+b*10+c,s.join('-')]; };

/* ---------- Roulette ---------- */
const ROUGES=[1,3,5,8,10,12], coulR=n=>n===0?'#1c7a55':ROUGES.includes(n)?'#c8334a':'#26233f';
const PARIS={R:['🔴 Rouge',n=>ROUGES.includes(n)],N:['⚫ Noir',n=>n>0&&!ROUGES.includes(n)],P:['Pair',n=>n>0&&n%2===0],I:['Impair',n=>n%2===1],B:['1 à 6',n=>n>=1&&n<=6],H:['7 à 12',n=>n>=7]};
const gainR=(c,n)=>{ if(PARIS[c]) return PARIS[c][1](n)?2:0; const m=/^n(\d+)$/.exec(c); return m&&+m[1]===n?12:0; };
const pariOk=c=>typeof c==='string'&&(!!PARIS[c]||/^n(\d|1[0-2])$/.test(c));
const nomPari=c=>PARIS[c]?PARIS[c][0]:'le '+c.slice(1);

/* ---------- Grille ---------- */
const L3=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const ligne3=l=>{ const [a,b,c]=[...l].sort((x,y)=>x-y); if(!a) return 0; if(a===c) return 40; if(b===a+1&&c===b+1) return 25; if(a===b||b===c) return 10; return 0; };
const scoreGrille=g=>L3.reduce((s,l)=>s+ligne3(l.map(i=>g[i])),0);

/* ---------- 5000 ---------- */
function score5000(d){ const c=compte(d); if(d.length===6&&c.slice(1).every(x=>x===1)) return {p:1500,n:6,g:d.map((_,i)=>i)}; let p=0, n=0; const g=[];
 for(let v=1;v<=6;v++){ let k=c[v], pris=0; while(k>=3){ p+=v===1?1000:v*100; k-=3; pris+=3; } if(v===1||v===5){ p+=k*(v===1?100:50); pris+=k; } n+=pris; let q=pris; d.forEach((x,i)=>{ if(x===v&&q>0){ g.push(i); q--; } }); }
 return {p,n,g}; }

/* ---------- Double ! (chacun sur son écran) ---------- */
const h32=a=>{ a=Math.imul(a^a>>>16,0x45d9f3b); a=Math.imul(a^a>>>16,0x45d9f3b); return (a^a>>>16)>>>0; };
const paire=(g,k)=>{ const h=h32(g*31+k*7919+12345), a=1+h%6; return [a,(h>>>8)%100<17?a:1+(h>>>16)%6]; };
/* ---------- Marché et criée ---------- */
const PTSM=[0,10,20,35,45,55,75,100], CRI_T=12000, CRI_P=40;
const PAS_D=850, LD={};
setInterval(()=>{ if(S?.jeu==='b4double'&&S.p==='go'&&!document.hidden) try{ rendre(); }catch{} },70);

Object.assign(JEUX,{
/* 1 */ b4yam:{ico:'🎲',nom:'Yam express',txt:'5 dés, 3 lancers, 7 combinaisons à remplir',
  init(e){ e.i=0; e.o=actifs(); e.f={}; for(const p of e.o) e.f[p]={}; this.tour(e); },
  tour(e){ e.d={}; e.n={}; e.r={}; for(const p of e.o) if(S.j[p]){ e.d[p]=lance(5); e.n[p]=1; } phase('jeu',75000); },
  meilleure(e,p){ const d=e.d[p], l=YAMC.filter(c=>e.f[p][c[0]]===undefined).map(c=>[c[0],c[3](d)-(c[0]==='chance'&&YAMC.some(x=>e.f[p][x[0]]===undefined&&x[0]!=='chance')?8:0)]).sort((a,b)=>b[1]-a[1]);
   if(l.length&&l[0][1]>0) return l[0][0]; return SACRIFICE.find(k=>e.f[p][k]===undefined); },
  noter(e,p,k){ const c=YAMC.find(x=>x[0]===k); if(!c||!e.d[p]||e.f[p][k]!==undefined||e.r[p]!==undefined) return; const v=c[3](e.d[p]); e.f[p][k]=v; e.r[p]=k; gagner(p,v); },
  action(e,p,a){ if(S.p!=='jeu'||!e.d[p]||e.r[p]!==undefined) return;
   if(Array.isArray(a.r)&&a.n===e.n[p]&&e.n[p]<3){ const g=new Set(a.r.filter(i=>entier(i,0,4))); e.d[p]=e.d[p].map((v,i)=>g.has(i)?v:D6()); e.n[p]++; }
   else if(typeof a.k==='string'){ this.noter(e,p,a.k); if(fini(Object.keys(e.d),e.r)) phase('res',5000); } },
  fin(e){ if(S.p==='jeu'){ for(const p in e.d) if(e.r[p]===undefined) this.noter(e,p,this.meilleure(e,p)); phase('res',5000); } else if(++e.i<7) this.tour(e); else terminer(); },
  local(x){ basculer('yam'+S.pas,x); },
  vue(e){ const d=e.d[moi], h=`<p class="centre">Manche ${e.i+1} sur 7</p>`, tot=p=>somme(Object.values(e.f[p]||{})), joue=Object.keys(e.d);
   const tab=tableau(joue,p=>(S.p==='jeu'?(e.r[p]!==undefined?'✅ ':'⏳ '):'')+tot(p));
   if(S.p==='res') return {a:h+'<h2 class="centre">La manche en résumé</h2>',b:joue.map(p=>`<div class="carte"><b>${nom(p)}</b> · ${YAMC.find(c=>c[0]===e.r[p])?.[1]||'—'} : <b>+${+(e.f[p][e.r[p]]??0)}</b>${rangee(e.d[p],{pt:1})}</div>`).join(''),c:tab};
   if(!d) return {a:h+'<h2 class="centre">Tu joueras à la prochaine partie 👀</h2>',c:tab};
   const fait=e.r[moi]!==undefined, peut=!fait&&e.n[moi]<3, k='yam'+S.pas, s=sel(k), r=3-e.n[moi];
   return {a:h+`<h2 class="centre">${fait?'✅ Noté ! On attend les autres…':'Lancer '+e.n[moi]+' sur 3'}</h2>`,
    b:`<div class="b4des">${d.map((v,i)=>peut?de(v,{x:i,sel:s.has(i)}):de(v)).join('')}</div>`+(peut?`<p class="centre"><small>Touche les dés à garder, puis relance… ou note tout de suite</small></p><button class="pri large" ${A({r:garde(k),n:e.n[moi]})}>🎲 Relancer (${pl(r,'essai')} restant${r>1?'s':''})</button>`:''),
    c:fait?'':`<h3>Où tu notes ?</h3><div class="liste">${YAMC.map(([c,n,t,f])=>{ const u=e.f[moi][c]; return u!==undefined?`<button disabled><span>${n} : ${+u} ✔<small>déjà rempli</small></span></button>`:`<button ${A({k:c})}><span>${n} → <b>+${f(d)}</b><small>${t}</small></span></button>`; }).join('')}</div>`,
    d:tab}; }},

/* 2 */ b4421:{ico:'4️⃣',nom:'Quatre-deux-un',txt:'3 dés, 3 lancers : vise le 4-2-1 !',
  init(e){ e.i=0; this.manche(e); },
  manche(e){ e.o=melange(actifs()); e.t=0; e.res={}; this.debut(e); },
  debut(e){ e.d=lance(3); e.n=1; phase('tour',ici(e.o[e.t])?25000:2500); },
  stop(e){ e.res[e.o[e.t]]={d:e.d,n:e.n}; phase('vu',2600); },
  action(e,p,a){ if(S.p!=='tour'||p!==e.o[e.t]||a.n!==e.n) return;
   if(Array.isArray(a.r)&&e.n<3){ const g=new Set(a.r.filter(i=>entier(i,0,2))); e.d=e.d.map((v,i)=>g.has(i)?v:D6()); e.n++; if(e.n>=3) this.stop(e); }
   else if(a.s) this.stop(e); },
  fin(e){ if(S.p==='tour') this.stop(e);
   else if(S.p==='vu'){ if(++e.t<e.o.length) return this.debut(e); const sc={}; for(const p in e.res) sc[p]=val421(e.res[p].d)[0]*10+(3-e.res[p].n); const pts=classer(sc); for(const p in pts) gagner(p,pts[p]); const m=Math.max(...Object.values(sc)); e.gag=Object.keys(sc).filter(p=>sc[p]===m); phase('res',5500); }
   else if(++e.i<3) this.manche(e); else terminer(); },
  local(x){ basculer('421'+S.pas,x); },
  vue(e){ const cur=e.o[e.t], j=cur===moi, h=`<p class="centre">Manche ${e.i+1} sur 3</p>`;
   const tab=tableau(e.o,p=>e.res[p]?val421(e.res[p].d)[1]+` <small>(${pl(e.res[p].n,'lancer')})</small>`:p===cur&&S.p!=='res'?'🎲 en cours':'…');
   if(S.p==='res') return {a:h+`<h2 class="centre">🏆 ${(e.gag||[]).map(nom).join(' et ')} ${e.gag?.length>1?'gagnent':'gagne'} la manche !</h2>`,b:tab};
   const lab=val421(e.d)[1], peut=j&&S.p==='tour'&&e.n<3, k='421'+S.pas, s=sel(k);
   return {a:h+`<h2 class="centre">${S.p==='vu'?nom(cur)+' garde : '+lab:j?'À toi ! Lancer '+e.n+' sur 3':'Au tour de '+nom(cur)+' · lancer '+e.n+' sur 3'}</h2>`,
    b:`<div class="b4des">${e.d.map((x,i)=>peut?de(x,{x:i,sel:s.has(i)}):de(x)).join('')}</div><p class="centre"><b>${lab}</b>${peut?'<br><small>Touche les dés à garder</small>':''}</p>`+(j&&S.p==='tour'?`<div class="choix">${peut?`<button ${A({r:garde(k),n:e.n})}>🎲 Relancer</button>`:''}<button class="pri" ${A({s:1,n:e.n})}>✋ Je m’arrête</button></div>`:''),
    c:tab,f:'<p class="aidec">Du plus fort au plus faible : 4-2-1 · trois as · trois pareils · suite · puis le plus gros nombre. À égalité, celui qui a lancé le moins gagne.</p>'}; }},

/* 3 */ b4course:{ico:'🏁',nom:'Course de dés',txt:'Tranquille, rapide ou turbo : premier à 40 !',
  init(e){ e.x={}; for(const p of actifs()) e.x[p]=0; e.i=0; e.l={}; this.tour(e); },
  tour(e){ e.r={}; phase('choix',12000); },
  action(e,p,a){ if(S.p==='choix'&&e.x[p]!==undefined&&e.r[p]===undefined&&entier(a.c,0,2)){ e.r[p]=a.c; if(fini(Object.keys(e.x),e.r)) this.res(e); } },
  res(e){ for(const p in e.x){ const c=e.r[p]??1, d=lance(c+1); let m=somme(d), t='';
    if(c===1&&d.includes(1)){ m=1; t='un 1 : calé !'; } if(c===2&&d.includes(1)){ m=-3; t='un 1 : explosion, −3'; }
    e.x[p]=Math.max(0,Math.min(40,e.x[p]+m)); e.l[p]={c,d,m,t}; }
   const cases={}; for(const p in e.x) if(e.x[p]>0&&e.x[p]<40) (cases[e.x[p]]??=[]).push(p);
   for(const k in cases) if(cases[k].length>1) for(const p of cases[k]){ e.x[p]=Math.max(0,e.x[p]-2); e.l[p].t='bouchon ! −2'; }
   phase('res',4500); },
  fin(e){ if(S.p==='choix') return this.res(e);
   if(Object.values(e.x).some(v=>v>=40)||++e.i>=12){ const pts=classer(e.x); for(const p in e.x) gagner(p,pts[p]+(e.x[p]>=40?50:0)); return terminer(); } this.tour(e); },
  vue(e){ const V=['🐢 Tranquille','🐇 Rapide','🚀 Turbo'], l=Object.keys(e.x).sort((a,b)=>e.x[b]-e.x[a]);
   const piste=l.map(p=>`<div>${nom(p)}${p===moi?' (toi)':''} · <b>${e.x[p]}</b>/40 ${S.p==='res'&&e.l[p]?`<small>${V[e.l[p].c].split(' ')[0]} ${e.l[p].d.join('+')} → ${e.l[p].m>=0?'+':''}${e.l[p].m} ${esc(e.l[p].t)}</small>`:''}</div><div class="b4piste"><i style="width:${e.x[p]/40*100}%"></i></div>`).join('');
   const h=`<p class="centre">Tour ${e.i+1} sur 12 · arrivée à 40</p>`;
   if(S.p==='res') return {a:h+'<h2 class="centre">Les dés ont parlé !</h2>',b:`<div class="carte">${piste}</div>`};
   const m=e.r[moi];
   return {a:h+`<h2 class="centre">${e.x[moi]===undefined?'Tu regardes la course 👀':m!==undefined?'C’est noté, on attend les autres…':'Comment tu avances ?'}</h2>`,
    b:e.x[moi]===undefined||m!==undefined?'':`<div class="liste">${[['1 dé, jamais de surprise'],['2 dés, mais un 1 = tu n’avances que de 1'],['3 dés, mais un 1 = tu recules de 3']].map(([t],i)=>`<button ${A({c:i})}><span>${V[i]}<small>${t}</small></span></button>`).join('')}</div>`,
    c:`<div class="carte">${piste}</div>`,f:'<p class="aidec">Bouchon : si plusieurs joueurs finissent sur la même case, ils reculent tous de 2.</p>'}; }},

/* 4 */ b4poker:{ico:'🃏',nom:'Poker de dés',txt:'Une relance, puis mise 1, 2 ou 3 sur ta main',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ e.d={}; e.rr={}; e.m={}; e.w={}; for(const p of actifs()){ e.d[p]=lance(5); e.rr[p]=0; } phase('jeu',40000); },
  action(e,p,a){ if(S.p!=='jeu'||!e.d[p]||e.m[p]!==undefined) return;
   if(Array.isArray(a.r)&&!e.rr[p]){ const g=new Set(a.r.filter(i=>entier(i,0,4))); e.d[p]=e.d[p].map((v,i)=>g.has(i)?v:D6()); e.rr[p]=1; }
   else if(entier(a.m,1,3)){ e.m[p]=a.m; if(fini(Object.keys(e.d),e.m)) this.res(e); } },
  res(e){ const l=Object.keys(e.d), sc={}; for(const p of l){ e.m[p]??=1; sc[p]=main5(e.d[p]).v; } const tri=[...l].sort((a,b)=>sc[b]-sc[a]), n=l.length;
   for(const p of l){ const k=tri.findIndex(q=>sc[q]===sc[p]), b=place[Math.min(3,k)], m=e.m[p]; e.w[p]=m===1?b:m===2?(k<Math.ceil(n/2)?b*2:0):(k===0?b*3:0); e.k=e.k||{}; e.k[p]=k; gagner(p,e.w[p]); }
   phase('res',6000); },
  fin(e){ if(S.p==='jeu') this.res(e); else if(++e.i<4) this.tour(e); else terminer(); },
  local(x){ basculer('pk'+S.pas,x); },
  vue(e){ const h=`<p class="centre">Manche ${e.i+1} sur 4</p>`, d=e.d[moi], l=Object.keys(e.d);
   if(S.p==='res') return {a:h+'<h2 class="centre">Abattez vos dés !</h2>',b:l.sort((a,b)=>main5(e.d[b]).v-main5(e.d[a]).v).map(p=>`<div class="carte"><b>${nom(p)}</b> · ${MAINS[main5(e.d[p]).k]} · mise ×${+e.m[p]} → <b>+${+e.w[p]}</b>${rangee(e.d[p],{pt:1})}</div>`).join('')};
   if(!d) return {a:h+'<h2 class="centre">Tu joueras à la prochaine manche 👀</h2>'};
   const fait=e.m[moi]!==undefined, peut=!fait&&!e.rr[moi], k='pk'+S.pas, s=sel(k);
   return {a:h+`<h2 class="centre">Ta main : ${MAINS[main5(d).k]}</h2>`,
    b:`<div class="b4des">${d.map((v,i)=>peut?de(v,{x:i,sel:s.has(i)}):de(v)).join('')}</div>`+(peut?`<p class="centre"><small>Une seule relance : touche les dés à garder</small></p><button class="large" ${A({r:garde(k)})}>🎲 Relancer les autres</button>`:''),
    c:fait?`<h2 class="centre">Mise ×${+e.m[moi]} posée ✅</h2>`+att(l,e.m):`<h3>Ta mise</h3><div class="liste">${[['×1','Tes points de place, sans risque'],['×2','Double si tu es dans la meilleure moitié, sinon 0'],['×3','Triple si tu es premier, sinon 0']].map(([a,t],i)=>`<button ${A({m:i+1})} class="${i===2?'pri':''}"><span>Miser ${a}<small>${t}</small></span></button>`).join('')}</div>`,
    f:'<p class="aidec">Du plus fort au plus faible : cinq pareils · carré · full · suite · brelan · double paire · paire</p>'}; }},

/* 5 */ b4marche:{ico:'🛒',nom:'Le marché aux dés',txt:'Chacun son tour, pioche un dé : forme la meilleure main… et prive les autres',
  init(e){ e.o=melange(actifs()); e.m={}; for(const p of e.o) e.m[p]=[]; e.i=0; e.n=0; e.der=null; this.manche(e); },
  manche(e){ e.pool=lance(e.o.length+1).sort((a,b)=>a-b); e.k=0; e.der=null; this.coup(e); },
  qui(e){ return e.o[(e.i+e.k)%e.o.length]; },
  coup(e){ phase('tour',ici(this.qui(e))?15000:1500); },
  valeur(h,v){ const l=[...h,v], m=main5(l); return PTSM[m.k]+v+(m.k===0?suiteMax(l)*4:0); },
  meilleur(e,p){ let b=0; e.pool.forEach((v,j)=>{ if(this.valeur(e.m[p],v)>this.valeur(e.m[p],e.pool[b])) b=j; }); return b; },
  prendre(e,j){ const p=this.qui(e), v=e.pool.splice(j,1)[0]; e.m[p].push(v); e.n++; e.der=[p,v];
   if(++e.k<e.o.length) return this.coup(e); phase('vu',2800); },
  action(e,p,a){ if(S.p==='tour'&&p===this.qui(e)&&a.n===e.n&&entier(a.j,0,e.pool.length-1)) this.prendre(e,a.j); },
  fin(e){ if(S.p==='tour') return this.prendre(e,this.meilleur(e,this.qui(e)));
   if(S.p==='vu'){ if(++e.i<5) return this.manche(e); e.sc={}; for(const p of e.o) e.sc[p]=PTSM[main5(e.m[p]).k]+somme(e.m[p]); const pts=classer(e.sc); for(const p of e.o) gagner(p,e.sc[p]+pts[p]); return phase('res',7000); }
   terminer(); },
  vue(e){ const lab=p=>e.m[p].length?MAINS[main5(e.m[p]).k]:'—', tab=tableau(e.o,p=>`${e.m[p].map(v=>de(v,{pt:1})).join('')} <small>${lab(p)}</small>`);
   if(S.p==='res') return {a:'<h2 class="centre">Le marché ferme !</h2>',b:[...e.o].sort((a,b)=>e.sc[b]-e.sc[a]).map(p=>`<div class="carte"><b>${nom(p)}</b> · ${lab(p)} : <b>${+e.sc[p]} points</b>${rangee(e.m[p],{pt:1})}</div>`).join('')};
   const cur=this.qui(e), j=cur===moi&&S.p==='tour', h=`<p class="centre">Tour ${e.i+1} sur 5 · ${pl(e.pool.length,'dé')} au marché</p>`, mes=e.m[moi];
   const der=e.der?`<p class="centre"><small>${nom(e.der[0])} vient de prendre un ${+e.der[1]}</small></p>`:'';
   if(S.p==='vu') return {a:h+der+`<h2 class="centre">Le dernier dé part à la poubelle 🗑️</h2>`+rangee(e.pool,{cl:'b4rouge'}),b:tab};
   return {a:h+`<h2 class="centre">${j?'À toi ! Touche le dé que tu prends':'Au tour de '+nom(cur)+' de choisir'}</h2>`+der,
    b:`<div class="b4des">${e.pool.map((v,k)=>j?de(v,{a:{j:k,n:e.n},gros:1}):de(v,{gros:1})).join('')}</div>`,
    c:mes?`<div class="carte centre"><p>Ta main : <b>${lab(moi)}</b></p>${mes.length?rangee(mes):'<p><small>pas encore de dé</small></p>'}</div>`:'',
    d:tab,f:'<p class="aidec">À chaque tour, il y a un dé de plus que de joueurs. Chacun en prend un, le dernier part à la poubelle, et le premier à choisir change à chaque tour. Après 5 tours, ta main rapporte : paire 10 · double paire 20 · brelan 35 · suite 45 · full 55 · carré 75 · cinq pareils 100, plus le total de tes dés.</p>'}; }},
/* 6 */ b4quitte:{ico:'💰',nom:'Quitte ou double',txt:'Tous ensemble : encaisse avant que le dé te ruine',
  init(e){ e.i=0; this.manche(e); },
  manche(e){ e.in=actifs(); e.c=5; e.k=1; e.out={}; e.r={}; e.de=0; e.boum=false; phase('choix',10000); },
  action(e,p,a){ if(S.p==='choix'&&e.in.includes(p)&&e.r[p]===undefined&&entier(a.c,0,1)){ e.r[p]=a.c; if(fini(e.in,e.r)) this.lancer(e); } },
  lancer(e){ for(const p of e.in) if(e.r[p]!==1){ e.out[p]=e.c; gagner(p,e.c); } e.in=e.in.filter(p=>e.r[p]===1); e.de=0; e.boum=false;
   if(e.in.length){ e.de=D6(); e.boum=e.de<=e.k; if(e.boum) for(const p of e.in) e.out[p]=0; else e.c*=2; } phase('lance',3800); },
  fin(e){ if(S.p==='choix') return this.lancer(e);
   if(e.boum||!e.in.length){ if(++e.i<3) return this.manche(e); return terminer(); } e.k++; e.r={}; phase('choix',10000); },
  vue(e){ const h=`<p class="centre">Manche ${e.i+1} sur 3</p>`, dang=`<div class="b4des">${[1,2,3,4,5,6].map(v=>de(v,{pt:1,cl:v<=e.k?'b4rouge':'b4vert'})).join('')}</div>`;
   const tab=tableau(Object.keys({...e.out,...Object.fromEntries(e.in.map(p=>[p,1]))}),p=>e.in.includes(p)&&!(S.p==='lance'&&e.boum)?'🎲 encore en jeu':e.out[p]?'💰 +'+e.out[p]:'💥 0');
   if(S.p==='lance') return {a:h+`<div class="carte centre">${e.de?de(e.de,{gros:1}):''}<h2>${!e.de?'Tout le monde a encaissé !':e.boum?'💥 BOUM ! Ceux qui restaient perdent tout':'😮‍💨 Ouf ! La cagnotte double : '+e.c}</h2></div>`,b:tab};
   const dedans=e.in.includes(moi), m=e.r[moi];
   return {a:h+`<div class="carte centre"><p>Cagnotte</p><div class="gros">💰 ${+e.c}</div><p>Le dé va être lancé : <b>${e.k>=6?'TOUT':'1'+(e.k>1?' à '+e.k:'')}</b> = boum !</p>${dang}</div>`,
    b:!dedans?'<h2 class="centre">Tu es à l’abri pour cette manche 🛋️</h2>':m!==undefined?`<h2 class="centre">${m?'Tu restes ! 😬':'Tu encaisses 💰'}</h2>`+att(e.in,e.r):`<div class="choix"><button ${A({c:1})}>🎲 Je reste<br><small>la cagnotte peut doubler</small></button><button class="pri" ${A({c:0})}>💰 J’encaisse ${+e.c}</button></div>`,
    c:tab,f:'<p class="aidec">Tout le monde décide en même temps. J’encaisse : je gagne la cagnotte et je sors de la manche. Je reste : on lance le dé ; s’il tombe dans le rouge, ceux qui sont restés perdent tout, sinon la cagnotte double. À chaque lancer, une face de plus devient rouge.</p>'}; }},

/* 7 */ b4roulette:{ico:'🎡',nom:'La roulette des points',txt:'100 jetons, 6 tours de roue : couleur, pair ou numéro ?',
  init(e){ e.j={}; for(const p of actifs()) e.j[p]=100; e.i=0; this.tour(e); },
  tour(e){ e.r={}; e.w={}; e.n=-1; e.need=this.joueurs(e); phase('mise',20000); },
  joueurs(e){ return Object.keys(e.j).filter(p=>e.j[p]>0); },
  action(e,p,a){ if(S.p!=='mise'||!(e.j[p]>0)||e.r[p]!==undefined) return; if(a.c==='X') e.r[p]={c:'X',m:0}; else if(pariOk(a.c)&&entier(a.m,1,e.j[p])){ e.r[p]={c:a.c,m:a.m}; e.j[p]-=a.m; } else return; if(fini(e.need,e.r)) this.tourner(e); },
  tourner(e){ e.n=hasard(13); for(const p in e.r){ const {c,m}=e.r[p]; if(!m) continue; const g=gainR(c,e.n)*m; e.j[p]+=g; e.w[p]=g-m; } phase('res',5000); },
  fin(e){ if(S.p==='mise') return this.tourner(e); if(++e.i<6&&this.joueurs(e).length) return this.tour(e); for(const p in e.j) gagner(p,Math.round(e.j[p]/2)); terminer(); },
  local(x){ const m=+x.slice(1); if([10,25,50,0].includes(m)){ LD.mise=m; rendre(); } },
  vue(e){ const h=`<p class="centre">Tour ${e.i+1} sur 6</p>`, mes=e.j[moi], tab=tableau(Object.keys(e.j).sort((a,b)=>e.j[b]-e.j[a]),p=>`🪙 ${+e.j[p]}`+(S.p==='res'&&e.w[p]!==undefined?` <small>(${e.w[p]>=0?'+':''}${+e.w[p]})</small>`:''));
   if(S.p==='res') return {a:h+`<div class="carte centre"><p>La roue s’arrête sur…</p><div class="gros" style="display:inline-block;min-width:1.6em;border-radius:50%;background:${coulR(e.n)};color:#fff">${+e.n}</div>${e.r[moi]&&e.r[moi].m?`<h2>${e.w[moi]>0?'Gagné ! +'+(+e.w[moi]):'Perdu… '+(+e.w[moi])}</h2>`:''}</div>`,b:tab};
   if(mes===undefined) return {a:h+'<h2 class="centre">Tu regardes la roue 👀</h2>',b:tab};
   const r=e.r[moi]; if(r) return {a:h+`<h2 class="centre">${r.m?`Tu as misé ${+r.m} sur ${nomPari(r.c)}`:'Tu passes ce tour'}</h2>`+att(e.need||[],e.r),b:tab};
   if(!(mes>0)) return {a:h+'<h2 class="centre">Plus de jetons… tu regardes 😅</h2>',b:tab};
   const ch=[10,25,50].includes(LD.mise)?LD.mise:LD.mise===0?0:10, m=ch?Math.min(ch,mes):mes;
   const B=(c,t,st='')=>`<button ${A({c,m})} style="${st}">${t}</button>`;
   return {a:h+`<h2 class="centre">Tu as 🪙 ${+mes}. Combien tu mises ?</h2><div class="choix" style="grid-template-columns:repeat(4,1fr)">${[10,25,50,0].map(v=>`<button data-x="m${v}" class="${v===ch?'sel':''}">${v?v:'Tout'}</button>`).join('')}</div>`,
    b:`<h3>Sur quoi ? (mise : ${m})</h3><div class="choix" style="grid-template-columns:repeat(3,1fr)">${Object.keys(PARIS).map(c=>B(c,PARIS[c][0]+'<br><small>×2</small>')).join('')}</div><h3>Ou un numéro (×12)</h3><div class="b4num">${Array.from({length:13},(_,n)=>B('n'+n,n,'background:'+coulR(n))).join('')}</div><button class="large" ${A({c:'X'})}>Je passe ce tour</button>`,
    c:tab}; }},

/* 8 */ b4combi:qcm({ico:'🔍',nom:'Quelle combinaison ?',txt:'5 dés : brelan, full, suite… réponds vite',n:10,duree:9000,pause:2600,gen:()=>{ const k=hasard(8), d=fabrique(k), au=melange([0,1,2,3,4,5,6,7].filter(x=>x!==k)).slice(0,3); return melQ(`<p>C’est quoi, cette main ?</p>${rangee(d)}`,MAINS[k],au.map(x=>MAINS[x])); }}),

/* 9 */ b4somme:{ico:'➕',nom:'Le total éclair',txt:'Les dés s’affichent en un éclair : combien ça fait ?',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ e.d=lance(5+e.i); e.r={}; e.w={}; phase('voir',2400+170*e.d.length); },
  action(e,p,a){ if(S.p!=='rep'||e.r[p]!==undefined||typeof a.x!=='string') return; const v=parseInt(a.x.replace(/\D/g,''),10); if(!entier(v,0,999)) return; e.r[p]={v,t:Date.now()}; if(fini(actifs(),e.r)) this.res(e); },
  res(e){ const T=somme(e.d), ex=Object.keys(e.r).filter(p=>e.r[p].v===T).sort((a,b)=>e.r[a].t-e.r[b].t);
   for(const p in e.r){ const d=Math.abs(e.r[p].v-T); e.w[p]=(d===0?100:d===1?60:d===2?35:d<=4?15:0)+(p===ex[0]?20:0); gagner(p,e.w[p]); } phase('res',4500); },
  fin(e){ if(S.p==='voir') phase('rep',12000); else if(S.p==='rep') this.res(e); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const h=`<p class="centre">Manche ${e.i+1} sur 6 · ${pl(e.d.length,'dé')}</p>`;
   if(S.p==='voir') return {a:h+'<h2 class="centre">Vite, additionne !</h2>',b:rangee(e.d)};
   if(S.p==='res') return {a:h+`<h2 class="centre">Le total était ${somme(e.d)}</h2>`+rangee(e.d,{pt:1}),b:`<div class="carte">${S.ordre.filter(p=>e.r[p]).map(p=>rang(nom(p)+' : '+(+e.r[p].v),'+'+(+e.w[p]))).join('')||'<p>Personne n’a répondu !</p>'}</div>`};
   const r=e.r[moi]; return {a:h+'<div class="carte centre"><div class="gros">🙈</div><h2>Les dés sont cachés. Le total ?</h2></div>',b:r?`<h2 class="centre">✅ Tu as dit ${+r.v}</h2>`+att(actifs(),e.r):saisie('Le total…',3,'numeric'),f:'<p class="aidec">Pile : 100 · à 1 près : 60 · à 2 près : 35 · à 4 près : 15 · le premier pile : +20</p>'}; }},

/* 10 */ b4criee:{ico:'📉',nom:'La criée',txt:'Le prix du lot baisse chaque seconde : achète avant les autres',
  init(e){ e.j={}; e.nl={}; for(const p of actifs()){ e.j[p]=40; e.nl[p]=0; } e.i=0; this.tour(e); },
  tour(e){ e.lot=lance(2+hasard(3)); e.g=null; phase('criee',CRI_T); },
  prix(){ return Math.max(1,Math.ceil(CRI_P*Math.max(0,S.fin-Date.now())/CRI_T)); },
  action(e,p,a){ if(S.p!=='criee'||e.g||e.j[p]===undefined||a.b!==1) return; const x=this.prix(); if(x>e.j[p]) return;
   e.j[p]-=x; e.nl[p]++; e.g={p,m:x}; gagner(p,somme(e.lot)*5); phase('res',5000); },
  fin(e){ if(S.p==='criee'){ e.g={}; return phase('res',4000); } if(++e.i<6) return this.tour(e); for(const p in e.j) gagner(p,e.j[p]*2); terminer(); },
  vue(e){ const h=`<p class="centre">Lot ${e.i+1} sur 6 · chaque jeton gardé vaudra 2 points</p>`, v=somme(e.lot);
   const lot=`<div class="carte centre"><p>Le lot : ${pl(e.lot.length,'dé')}</p>${rangee(e.lot)}<h2>Total ${v} → vaut ${v*5} points</h2></div>`;
   const tab=tableau(Object.keys(e.j),p=>'🪙 '+e.j[p]+(e.nl[p]?` <small>(${pl(e.nl[p],'lot')})</small>`:''));
   if(S.p==='res') return {a:h+lot,b:`<h2 class="centre">${e.g.p?`🔨 Adjugé à ${nom(e.g.p)} pour ${+e.g.m} jetons !`:'Personne n’a acheté : lot perdu 🗑️'}</h2>`,c:tab};
   const x=this.prix(), mes=e.j[moi];
   const prix=`<div class="carte centre"><p>Prix actuel</p><div class="gros">🪙 ${x}</div><div class="b4piste"><i style="width:${x/CRI_P*100}%;background:var(--j)"></i></div></div>`;
   return {a:h+lot+prix,b:mes===undefined?'<h2 class="centre">Tu regardes la criée 👀</h2>':x>mes?`<button class="large" disabled>Trop cher pour toi (tu as 🪙 ${+mes})</button>`:`<button class="pri large" ${A({b:1})}>🔨 J’achète à ${x} !<br><small>tu as 🪙 ${+mes}</small></button>`,
    c:tab,f:'<p class="aidec">Le prix part de 40 jetons et baisse. Le premier qui tape achète le lot (total des dés × 5 points) et paie le prix du moment. Attendre, c’est payer moins… mais risquer de se faire doubler. Si personne n’achète, le lot est perdu.</p>'}; }},
/* 11 */ b4reserve:{ico:'🧺',nom:'La réserve de dés',txt:'15 dés pour 5 manches : combien tu en joues ?',
  init(e){ e.s={}; for(const p of actifs()) e.s[p]=15; e.i=0; e.d={}; this.tour(e); },
  tour(e){ e.r={}; e.d={}; phase('choix',15000); },
  action(e,p,a){ if(S.p==='choix'&&e.s[p]!==undefined&&e.r[p]===undefined&&entier(a.k,0,e.s[p])){ e.r[p]=a.k; if(fini(Object.keys(e.s),e.r)) this.res(e); } },
  res(e){ const sc={}; for(const p in e.s){ const k=e.r[p]??(ici(p)?Math.min(e.s[p],e.i===4?e.s[p]:3):0); e.r[p]=k; e.s[p]-=k; e.d[p]=lance(k); sc[p]=somme(e.d[p]); }
   const l=Object.keys(sc).filter(p=>sc[p]>0).sort((a,b)=>sc[b]-sc[a]), n=Object.keys(sc).length; e.w={};
   if(l.length){ const m1=sc[l[0]]; for(const p of l) if(sc[p]===m1) e.w[p]=60; const r2=l.filter(p=>!e.w[p]); if(n>2&&r2.length){ const m2=sc[r2[0]]; for(const p of r2) if(sc[p]===m2) e.w[p]=25; } }
   for(const p in e.w) gagner(p,e.w[p]); e.sc=sc; phase('res',5000); },
  fin(e){ if(S.p==='choix') this.res(e); else if(++e.i<5) this.tour(e); else terminer(); },
  vue(e){ const h=`<p class="centre">Manche ${e.i+1} sur 5</p>`, tab=tableau(Object.keys(e.s),p=>'🧺 '+e.s[p]+' dés');
   if(S.p==='res') return {a:h+'<h2 class="centre">Le plus gros total gagne 60</h2>',b:Object.keys(e.d).sort((a,b)=>e.sc[b]-e.sc[a]).map(p=>`<div class="carte"><b>${nom(p)}</b> · ${pl(e.r[p],'dé')} → <b>${+e.sc[p]}</b> ${e.w[p]?'🏆 +'+e.w[p]:''}${e.d[p].length?rangee(e.d[p],{pt:1}):''}</div>`).join(''),c:tab};
   const mes=e.s[moi]; if(mes===undefined) return {a:h,c:tab};
   if(e.r[moi]!==undefined) return {a:h+`<h2 class="centre">Tu joues ${pl(e.r[moi],'dé')} 🤫</h2>`+att(Object.keys(e.s),e.r),c:tab};
   return {a:h+`<h2 class="centre">Il te reste ${pl(mes,'dé')}. Combien tu en lances ?</h2>`,b:`<div class="choix" style="grid-template-columns:repeat(4,1fr)">${Array.from({length:mes+1},(_,k)=>`<button ${A({k})} class="${k===mes&&k?'pri':''}">${k}</button>`).join('')}</div>`,c:tab,f:'<p class="aidec">Plus gros total : 60 points · deuxième (dès 3 joueurs) : 25. Un dé joué est perdu pour la suite !</p>'}; }},

/* 12 */ b4elimine:{ico:'🪂',nom:'Le plus petit saute',txt:'Garde ou relance tes dés : le plus petit total est éliminé',
  init(e){ e.v=actifs(); e.i=0; this.tour(e); },
  tour(e){ e.d={}; e.r={}; e.out=[]; for(const p of e.v) e.d[p]=lance(2); phase('choix',15000); },
  action(e,p,a){ if(S.p!=='choix'||!e.v.includes(p)||e.r[p]!==undefined||!entier(a.c,0,3)) return; const d=e.d[p];
   e.d[p]=a.c===1?lance(2):a.c===2?[D6(),d[1]]:a.c===3?[d[0],D6()]:d; e.r[p]=a.c; if(fini(e.v,e.r)) this.res(e); },
  res(e){ const t=p=>somme(e.d[p]), m=Math.min(...e.v.map(t)); if(!e.v.every(p=>t(p)===m)){ e.out=e.v.filter(p=>t(p)===m); e.v=e.v.filter(p=>t(p)!==m); for(const p of e.out) gagner(p,15*(e.i+1)); } phase('res',4500); },
  fin(e){ if(S.p==='choix') return this.res(e); if(e.v.length<=1||++e.i>=8){ for(const p of e.v) gagner(p,e.v.length>1?80:130); return terminer(); } this.tour(e); },
  vue(e){ const h=`<p class="centre">Manche ${e.i+1} sur 8 au plus · encore en lice : ${e.v.length}</p>`, tous=[...e.v,...e.out], st=['✋ gardé','🎲🎲 tout relancé','🎲 1er relancé','🎲 2e relancé'];
   const mini=p=>rangee(e.d[p],{pt:1}).replace('b4des','b4des" style="margin:0;justify-content:flex-end');
   const tab=tableau(e.v,p=>`${e.r[p]===undefined?'⏳':`<small>${st[e.r[p]]}</small>`} ${mini(p)} <b>${somme(e.d[p])}</b>`);
   const aide='<p class="aidec">Tout le monde voit les dés de tout le monde. Tu peux garder, relancer un seul dé ou les deux (le nouveau résultat est obligatoire). Le plus petit total saute ! Égalité générale : personne ne saute. Plus tu tiens, plus tu marques ; le dernier debout gagne 130.</p>';
   if(S.p==='res') return {a:h+`<h2 class="centre">${e.out.length?'🪂 '+e.out.map(nom).join(', ')+' saute'+(e.out.length>1?'nt':'')+' !':'Tout le monde à égalité : personne ne saute !'}</h2>`,b:tableau(tous.sort((a,b)=>somme(e.d[b])-somme(e.d[a])),p=>`${mini(p)} <b>${somme(e.d[p])}</b>${e.out.includes(p)?' 🪂':''}`)};
   if(!e.v.includes(moi)) return {a:h+'<h2 class="centre">Tu as sauté… regarde la suite 🍿</h2>',b:tab};
   const r=e.r[moi], d=e.d[moi];
   return {a:h+`<div class="carte centre"><p>${r===undefined?'Tes dés':r?'Après relance (obligé de garder)':'Tu gardes'}</p>${rangee(d,{gros:1})}<h2>Total : ${somme(d)}</h2></div>`,
    b:r!==undefined?att(e.v,e.r):`<div class="choix"><button class="pri" ${A({c:0})}>✋ Je garde ${somme(d)}</button><button ${A({c:1})}>🎲🎲 Je relance les deux</button><button ${A({c:2})}>🎲 Je relance le ${d[0]}</button><button ${A({c:3})}>🎲 Je relance le ${d[1]}</button></div>`,
    c:tab,f:aide}; }},
/* 13 */ b4coop:{ico:'🤝',nom:'Pile sur la cible',txt:'Coopération : atteignez le total pile, sans dépasser',coop:1,
  init(e){ e.but=40+hasard(21); e.c=0; e.i=0; e.l={}; e.etat=null; this.tour(e); },
  tour(e){ e.r={}; e.l={}; phase('choix',15000); },
  action(e,p,a){ if(S.p==='choix'&&e.r[p]===undefined&&entier(a.k,0,2)){ e.r[p]=a.k; if(fini(actifs(),e.r)) this.res(e); } },
  res(e){ let s=0, n=0; for(const p of actifs()){ const k=e.r[p]??0; e.l[p]=lance(k); s+=somme(e.l[p]); n+=k; } e.c+=s; e.etat=!n?'stop':e.c>e.but?'boum':e.c===e.but?'pile':null; phase('res',5000); },
  fin(e){ if(S.p==='choix') return this.res(e); if(S.p==='res'){ if(!e.etat&&++e.i<8) return this.tour(e); e.etat??='stop'; e.pts=e.etat==='boum'?0:e.etat==='pile'?150:Math.max(0,120-12*(e.but-e.c)); for(const p of actifs()) gagner(p,e.pts); return phase('fini',5500); } terminer(); },
  vue(e){ const h=`<p class="centre">Tour ${e.i+1} sur 8</p>`, jauge=`<div class="carte centre"><p>Cible : <b class="gros">${+e.but}</b></p><h2>Total actuel : ${+e.c}</h2><div class="b4piste"><i style="width:${Math.min(100,e.c/e.but*100)}%;background:${e.c>e.but?'var(--r)':'var(--v)'}"></i></div><p>Il manque <b>${Math.max(0,e.but-e.c)}</b></p></div>`;
   if(S.p==='fini') return {a:jauge,b:`<h2 class="centre">${e.etat==='boum'?'💥 Dépassé ! Personne ne marque':e.etat==='pile'?'🎯 PILE ! +150 pour tout le monde':'🛑 Arrêt à '+(+e.c)+' : +'+(+e.pts)+' pour tout le monde'}</h2>`};
   if(S.p==='res') return {a:h+jauge,b:tableau(Object.keys(e.l),p=>e.l[p].length?rangee(e.l[p],{pt:1}).replace('b4des','b4des" style="margin:0'):'0 dé'),c:e.etat==='boum'?'<h2 class="centre">💥 Ça dépasse…</h2>':e.etat==='pile'?'<h2 class="centre">🎯 Pile !</h2>':e.etat==='stop'?'<h2 class="centre">🛑 Tout le monde a passé : on s’arrête là</h2>':''};
   const m=e.r[moi];
   return {a:h+jauge,b:m!==undefined?`<h2 class="centre">Tu lances ${pl(m,'dé')}</h2>`+att(actifs(),e.r):`<div class="choix" style="grid-template-columns:repeat(3,1fr)">${[0,1,2].map(k=>`<button ${A({k})}>${k?'🎲'.repeat(k):'✋'}<br>${k?pl(k,'dé'):'Je passe'}</button>`).join('')}</div>`,
    f:'<p class="aidec">Concertez-vous à voix haute ! Pile : 150 chacun · sinon 120 − 12 par point manquant · si ça dépasse : 0. Si tout le monde passe, on s’arrête.</p>'}; }},

/* 14 */ b4loto:{ico:'🎟️',nom:'Le loto des dés',txt:'Choisis 5 totaux de 2 à 12, et prie pour qu’ils sortent',
  init(e){ e.o=actifs(); e.g={}; e.ok={}; for(const p of e.o) e.g[p]=[]; phase('choix',30000); },
  action(e,p,a){ if(S.p!=='choix'||!e.g[p]||e.ok[p]) return; const g=e.g[p];
   if(entier(a.s,2,12)){ if(a.on&&!g.includes(a.s)&&g.length<5) g.push(a.s); else if(!a.on&&g.includes(a.s)) g.splice(g.indexOf(a.s),1); }
   else if(a.ok&&g.length===5){ e.ok[p]=1; if(fini(e.o,e.ok)) this.debut(e); } },
  debut(e){ for(const p of e.o){ const g=e.g[p]; for(const s of melange([2,3,4,5,6,7,8,9,10,11,12])) if(g.length<5&&!g.includes(s)) g.push(s); g.sort((a,b)=>a-b); } e.x={}; for(const p of e.o) e.x[p]=[]; e.n=0; e.tir=[]; this.tirer(e); },
  tirer(e){ e.d=lance(2); const s=somme(e.d); e.tir.push(s); e.n++; for(const p of e.o) if(e.g[p].includes(s)&&!e.x[p].includes(s)) e.x[p].push(s);
   const w=e.o.filter(p=>e.x[p].length===5); if(w.length||e.n>=30){ e.gag=w; for(const p of e.o) gagner(p,15*e.x[p].length+(w.includes(p)?150:0)); phase('res',6000); } else phase('tir',1800); },
  fin(e){ if(S.p==='choix') this.debut(e); else if(S.p==='tir') this.tirer(e); else terminer(); },
  vue(e){ const F=[0,0,1,2,3,4,5,6,5,4,3,2,1];
   if(S.p==='choix'){ const g=e.g[moi]; if(!g) return {a:'<h2 class="centre">Les autres remplissent leur carton…</h2>'};
    if(e.ok[moi]) return {a:`<h2 class="centre">Ton carton : ${g.join(' · ')}</h2>`+att(e.o,e.ok)};
    return {a:`<h2 class="centre">Choisis 5 totaux (${g.length}/5)</h2><p class="centre"><small>Avec 2 dés, le 7 sort le plus souvent, le 2 et le 12 rarement !</small></p>`,
     b:`<div class="choix" style="grid-template-columns:repeat(4,1fr)">${[2,3,4,5,6,7,8,9,10,11,12].map(s=>`<button ${A({s,on:!g.includes(s)})} class="${g.includes(s)?'sel':''}"><b>${s}</b><br><small>${F[s]} chance${F[s]>1?'s':''} sur 36</small></button>`).join('')}</div>`,
     c:g.length===5?`<button class="pri large" ${A({ok:1})}>✅ Valider mon carton</button>`:''}; }
   const tab=tableau(e.o,p=>e.g[p].map(s=>e.x[p].includes(s)?`<s>${s}</s>`:s).join(' · ')+` <small>(${e.x[p].length}/5)</small>`), g=e.g[moi];
   return {a:`<p class="centre">Tirage ${+e.n} sur 30</p><div class="carte centre">${rangee(e.d,{gros:1})}<h2>Total : ${somme(e.d)}</h2></div>`+(S.p==='res'?`<h2 class="centre">${e.gag.length?'🎉 Carton plein : '+e.gag.map(nom).join(', '):'30 tirages, personne n’a fini !'}</h2>`:''),
    b:g?`<div class="choix" style="grid-template-columns:repeat(5,1fr)">${g.map(s=>`<button disabled style="opacity:1" class="${e.x[moi].includes(s)?'bon':''}">${s}</button>`).join('')}</div>`:'',
    c:tab,f:`<p class="aidec">Déjà sortis : ${e.tir.slice(-12).join(', ')}</p>`}; }},

/* 15 */ b4unique:{ico:'🦄',nom:'Le chiffre solitaire',txt:'Choisis de 1 à 6 : seul sur ton chiffre, tu marques',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ e.r={}; e.w={}; e.de=0; phase('choix',12000); },
  action(e,p,a){ if(S.p==='choix'&&e.r[p]===undefined&&entier(a.c,1,6)){ e.r[p]=a.c; if(fini(actifs(),e.r)) this.res(e); } },
  res(e){ e.de=D6(); const c=compte(Object.values(e.r)); for(const p in e.r){ const v=e.r[p]; e.w[p]=c[v]===1?v*10*(v===e.de?2:1):0; gagner(p,e.w[p]); } phase('res',5000); },
  fin(e){ if(S.p==='choix') this.res(e); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const h=`<p class="centre">Manche ${e.i+1} sur 6</p>`;
   if(S.p==='res') return {a:h+`<div class="carte centre"><p>Le dé bonus (×2) :</p>${de(e.de,{gros:1})}</div>`,b:`<div class="carte">${[1,2,3,4,5,6].map(v=>{ const l=Object.keys(e.r).filter(p=>e.r[p]===v); return rang(`${de(v,{pt:1})} ${l.map(nom).join(', ')||'—'}`,l.length===1?'+'+(+e.w[l[0]]):l.length?'💥 0':''); }).join('')}</div>`};
   const m=e.r[moi];
   return {a:h+'<h2 class="centre">Ton chiffre secret ?</h2><p class="centre"><small>Seul sur ton chiffre : chiffre × 10. Si le dé bonus tombe dessus : × 2. À plusieurs : 0 !</small></p>',
    b:m!==undefined?`<h2 class="centre">Tu as choisi ${m}</h2><div class="centre">${de(m,{gros:1})}</div>`+att(actifs(),e.r):`<div class="b4des">${[1,2,3,4,5,6].map(v=>de(v,{a:{c:v},gros:1})).join('')}</div>`}; }},

/* 16 */ b4compteur:{ico:'💥',nom:'Pas plus de 21',txt:'Ajoute un de tes 2 dés au compteur : pile 21 gagne, au-delà tu exploses',
  init(e){ e.o=melange(actifs()); e.t=0; e.i=0; e.c=0; e.nc=0; e.h=[]; this.coup(e); },
  coup(e){ e.d=lance(2); phase('tour',ici(e.o[e.t])?15000:2500); },
  jouer(e,k){ const p=e.o[e.t], v=e.d[k]; e.c+=v; e.nc++; e.h=[[p,v,e.c],...e.h].slice(0,5);
   if(e.c>21){ e.perd=p; e.pile=null; for(const q of e.o) if(q!==p) gagner(q,40); return phase('res',5000); }
   if(e.c===21){ e.pile=p; e.perd=null; gagner(p,80); return phase('res',5000); }
   e.t=(e.t+1)%e.o.length; this.coup(e); },
  action(e,p,a){ if(S.p==='tour'&&p===e.o[e.t]&&a.n===e.nc&&entier(a.k,0,1)) this.jouer(e,a.k); },
  fin(e){ if(S.p==='tour') return this.jouer(e,e.d[0]<=e.d[1]?0:1); if(++e.i<4){ e.c=0; e.h=[]; e.t=(e.o.indexOf(e.perd??e.pile)+1)%e.o.length; return this.coup(e); } terminer(); },
  vue(e){ const cur=e.o[e.t], j=cur===moi&&S.p==='tour', h=`<p class="centre">Manche ${e.i+1} sur 4</p>`;
   const cpt=`<div class="carte centre"><p>Compteur</p><div class="gros" style="color:${e.c>21?'var(--r)':e.c>=15?'var(--j)':'inherit'}">${+e.c}<small style="font-size:1.2rem"> / 21</small></div><div class="b4piste"><i style="width:${Math.min(100,e.c/21*100)}%"></i></div></div>`;
   const hist=e.h.length?`<p class="centre"><small>${e.h.map(([p,v,c])=>`${nom(p)} +${v} → ${c}`).join(' · ')}</small></p>`:'';
   if(S.p==='res') return {a:h+cpt,b:`<h2 class="centre">${e.pile?'🎯 '+nom(e.pile)+' tombe pile sur 21 ! +80':'💥 '+nom(e.perd)+' explose ! Les autres : +40'}</h2>`+hist};
   return {a:h+cpt+`<h2 class="centre">${j?'À toi ! Quel dé tu ajoutes ?':'Au tour de '+nom(cur)}</h2>`,
    b:j?`<div class="b4des">${e.d.map((v,k)=>de(v,{a:{k,n:e.nc},gros:1})).join('')}</div><p class="centre"><small>${e.d.map(v=>`+${v} → ${e.c+v}`).join(' ou ')}</small></p>`:rangee(e.d),c:hist,
    f:'<p class="aidec">Chacun son tour lance 2 dés et en ajoute UN au compteur. Pile 21 : +80. Au-delà de 21 : tu exploses et tous les autres gagnent 40.</p>'}; }},

/* 17 */ b4pipe:{ico:'🕵️',nom:'Le dé pipé',txt:'Un tricheur choisit ses dés en secret : démasquez-le',
  init(e){ e.o=actifs(); e.tr=e.o[hasard(e.o.length)]; e.i=0; e.h={}; for(const p of e.o) e.h[p]=[]; this.tour(e); },
  tour(e){ e.r={}; phase('lance',12000); },
  action(e,p,a){ if(!e.h[p]) return;
   if(S.p==='lance'&&e.r[p]===undefined){ let v=0; if(p===e.tr&&entier(a.f,1,6)) v=a.f; else if(a.l) v=D6(); if(!v) return; e.r[p]=v; e.h[p].push(v); if(fini(e.o,e.r)) phase('res',3200); }
   else if(S.p==='vote'&&e.v[p]===undefined&&e.o.includes(a.v)&&a.v!==p){ e.v[p]=a.v; if(fini(e.o,e.v)) this.verdict(e); } },
  verdict(e){ const n={}; for(const p in e.v) n[e.v[p]]=(n[e.v[p]]||0)+1; const nt=n[e.tr]||0; e.pris=nt>0&&Object.values(n).every(x=>x<=nt); e.nv=n;
   for(const p of e.o){ const s=somme(e.h[p])*3; if(p===e.tr) gagner(p,e.pris?0:s+100); else gagner(p,s+(e.v[p]===e.tr?50:0)); } phase('verdict',7000); },
  fin(e){ if(S.p==='lance'){ for(const p of e.o) if(e.r[p]===undefined){ e.r[p]=D6(); e.h[p].push(e.r[p]); } phase('res',3200); }
   else if(S.p==='res'){ if(++e.i<6) this.tour(e); else { e.v={}; phase('vote',25000); } }
   else if(S.p==='vote') this.verdict(e); else terminer(); },
  vue(e){ const moy=p=>e.h[p].length?(somme(e.h[p])/e.h[p].length).toFixed(1).replace('.',','):'–';
   const tab=`<div class="carte">${e.o.map(p=>rang(nom(p)+(p===moi?' (toi)':'')+` <small>moy. ${moy(p)}</small>`,e.h[p].map(v=>de(v,{pt:1})).join('')||'…')).join('')}</div>`;
   const role=e.h[moi]?(moi===e.tr?'<p class="centre">😈 <b>Tu es le tricheur !</b> Choisis tes dés… sans te faire repérer.</p>':'<p class="centre">😇 Tu joues honnêtement. Repère qui a trop de chance !</p>'):'';
   if(S.p==='verdict') return {a:`<div class="carte centre"><p>Le tricheur était…</p><h2>😈 ${nom(e.tr)}</h2><h2>${e.pris?'🚔 Démasqué !':'🏃 Il s’en tire !'}</h2></div>`,b:tableau(e.o,p=>'🗳️ '+(e.nv[p]||0)),c:tab};
   if(S.p==='vote') return {a:'<h2 class="centre">Qui a le dé pipé ?</h2>'+role,b:!e.h[moi]?'':e.v[moi]!==undefined?`<h2 class="centre">Tu accuses ${nom(e.v[moi])}</h2>`+att(e.o,e.v):`<div class="liste">${e.o.filter(p=>p!==moi).map(p=>`<button ${A({v:p})}><span>🫵 ${nom(p)}<small>moyenne ${moy(p)}</small></span></button>`).join('')}</div>`,c:tab};
   const h=`<p class="centre">Lancer ${e.i+1} sur 6, puis on vote</p>`;
   if(S.p==='res') return {a:h+role,b:tab};
   const m=e.r[moi]; if(!e.h[moi]) return {a:h,b:tab};
   return {a:h+role,b:m!==undefined?`<div class="centre">${de(m,{gros:1})}</div>`+att(e.o,e.r):moi===e.tr?`<button class="large" ${A({l:1})}>🎲 Lancer normalement</button><p class="centre">ou choisis ton résultat :</p><div class="b4des">${[1,2,3,4,5,6].map(v=>de(v,{a:{f:v}})).join('')}</div>`:`<button class="pri large" ${A({l:1})}>🎲 Lancer mon dé</button>`,c:tab,
    f:'<p class="aidec">Chaque point de dé rapporte 3. Ceux qui accusent le bon : +50. Le tricheur démasqué perd tout, sinon il gagne +100.</p>'}; }},

/* 18 */ b4double:{ico:'👯',nom:'Double !',txt:'Les dés défilent : tape dès qu’ils sont pareils',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.g=1+hasard(1e6); phase('pret',3000); },
  action(e,p,a){ if(S.p==='go'&&entier(a.s,0,60)) e.r[p]=a.s; },
  fin(e){ if(S.p==='pret') phase('go',25000); else if(S.p==='go'){ const pts=classer(Object.fromEntries(Object.entries(e.r).filter(x=>x[1]>0))); for(const p in pts) gagner(p,pts[p]); phase('res',4500); } else if(++e.i<3) this.tour(e); else terminer(); },
  local(x){ const L=LD.dbl; if(x!=='tap'||!L||L.pas!==S.pas||S.p!=='go') return; const k=L.kv, [a,b]=paire(S.e.g,k);
   if(a===b){ if(!L.vu.includes(k)){ L.vu.push(k); L.s++; L.fb='✅ +1'; } } else { L.s=Math.max(0,L.s-1); L.fb='❌ −1 (pas pareil)'; } L.fbt=performance.now(); agir({s:L.s}); rendre(); },
  vue(e){ const h=`<p class="centre">Manche ${e.i+1} sur 3</p>`;
   if(S.p==='pret') return {a:h+'<div class="gros centre">👯</div><h2 class="centre">Tape quand les deux dés sont identiques. Une erreur = −1 !</h2>'};
   if(S.p==='res') return {a:h,b:S.ordre.filter(p=>e.r[p]!==undefined).sort((a,b)=>e.r[b]-e.r[a]).map((p,k)=>rang((k?'':'🏆 ')+nom(p),pl(e.r[p],'double'))).join('')||'<h2 class="centre">Personne n’a tapé !</h2>'};
   if(LD.dbl?.pas!==S.pas) LD.dbl={pas:S.pas,t0:performance.now(),s:0,vu:[],fb:'',fbt:0,kv:0};
   const L=LD.dbl, k=Math.max(0,Math.floor((performance.now()-L.t0)/PAS_D)); L.kv=k; const [a,b]=paire(e.g,k);
   return {a:h+`<p class="centre">Score : <b>${L.s}</b></p>`,b:`<button class="b4tap" data-x="tap" aria-label="Taper"><span class="b4des">${de(a,{gros:1})}${de(b,{gros:1})}</span><span>${performance.now()-L.fbt<700?L.fb:'Tape ici !'}</span></button>`,
    c:`<div class="carte">${S.ordre.filter(p=>e.r[p]!==undefined&&p!==moi).map(p=>rang(nom(p),+e.r[p])).join('')}</div>`}; }},

/* 19 */ b4grille:{ico:'🔢',nom:'La grille des dés',txt:'Même dé pour tous : place-le bien dans ta grille 3×3',
  init(e){ e.o=actifs(); e.g={}; for(const p of e.o) e.g[p]=Array(9).fill(0); e.i=0; this.tour(e); },
  tour(e){ e.de=D6(); e.r={}; phase('pose',15000); },
  action(e,p,a){ if(S.p==='pose'&&e.g[p]&&e.r[p]===undefined&&entier(a.c,0,8)&&!e.g[p][a.c]&&a.n===e.i){ e.g[p][a.c]=e.de; e.r[p]=a.c; if(fini(e.o,e.r)) this.suite(e); } },
  suite(e){ for(const p of e.o) if(e.r[p]===undefined){ const l=e.g[p].flatMap((v,i)=>v?[]:[i]); if(l.length) e.g[p][auPif(l)]=e.de; }
   if(++e.i<9) return this.tour(e); e.s={}; for(const p of e.o){ e.s[p]=scoreGrille(e.g[p]); gagner(p,e.s[p]); } phase('res',8000); },
  fin(e){ if(S.p==='pose') this.suite(e); else terminer(); },
  vue(e){ const g=e.g[moi], mini=p=>`<div class="b4mini">${e.g[p].map(v=>v?de(v,{pt:1}):'<span class="b4de b4pt" style="opacity:.25"></span>').join('')}</div>`;
   if(S.p==='res') return {a:'<h2 class="centre">Les grilles sont pleines !</h2>',b:[...e.o].sort((a,b)=>e.s[b]-e.s[a]).map(p=>`<div class="carte centre"><b>${nom(p)}</b> : ${+e.s[p]} points${mini(p)}</div>`).join('')};
   const h=`<p class="centre">Dé ${e.i+1} sur 9 · score actuel : ${g?scoreGrille(g):'–'}</p>`;
   if(!g) return {a:h+`<div class="centre">${de(e.de,{gros:1})}</div>`};
   const fait=e.r[moi]!==undefined;
   return {a:h+`<div class="carte centre"><p>Le dé de ce tour, pour tout le monde :</p>${de(e.de,{gros:1})}</div>`,
    b:`<h3 class="centre">${fait?'Posé ✅ On attend les autres…':'Où tu le poses ?'}</h3><div class="b4gr">${g.map((v,i)=>v?`<span>${de(v)}</span>`:fait?'<span></span>':`<button ${A({c:i,n:e.i})} aria-label="Case ${i+1}">＋</button>`).join('')}</div>`,
    c:fait?att(e.o,e.r):'',f:'<p class="aidec">8 lignes comptent (3 lignes, 3 colonnes, 2 diagonales) : 3 pareils = 40 · une suite (ex. 3-4-5) = 25 · une paire = 10</p>'}; }},

/* 20 */ b4cinqmille:{ico:'🧮',nom:'Objectif 3000',txt:'6 dés : les 1, les 5 et les brelans rapportent… relance ou encaisse',
  init(e){ e.o=melange(actifs()); e.s={}; for(const p of e.o) e.s[p]=0; e.t=0; e.tours=0; e.msg=''; this.debut(e); },
  debut(e){ e.tp=0; e.rest=6; e.nr=0; e.plein=false; this.jet(e); },
  jet(e){ e.d=lance(e.rest); e.nr++; const r=score5000(e.d); e.gd=r.g; if(!r.p){ e.tp=0; e.bust=true; e.msg=nom(e.o[e.t])+' ne fait rien : tour perdu ! 💨'; return phase('aie',2800); }
   e.bust=false; e.tp+=r.p; e.rest-=r.n; e.plein=e.rest===0; if(e.plein) e.rest=6; phase('tour',ici(e.o[e.t])?20000:2000); },
  encaisser(e){ const p=e.o[e.t]; e.s[p]+=e.tp; e.msg=`${nom(p)} encaisse ${e.tp} 💰`; phase('aie',2200); },
  action(e,p,a){ if(S.p!=='tour'||p!==e.o[e.t]||a.n!==e.nr) return; if(a.r) this.jet(e); else if(a.s) this.encaisser(e); },
  fin(e){ if(S.p==='tour') return this.encaisser(e);
   if(S.p==='aie'){ const p=e.o[e.t]; e.tours++; if(e.s[p]>=3000||e.tours>=e.o.length*5){ const m=Math.max(...e.o.map(q=>e.s[q])); for(const q of e.o) gagner(q,Math.round(e.s[q]/20)+(e.s[q]===m&&m>0?50:0)); e.gag=e.o.filter(q=>e.s[q]===m); return phase('res',6000); } e.t=(e.t+1)%e.o.length; return this.debut(e); }
   terminer(); },
  vue(e){ const cur=e.o[e.t], j=cur===moi&&S.p==='tour', h=`<p class="centre">Tour ${Math.floor(e.tours/e.o.length)+1} sur 5 · premier à 3000</p>`, tab=tableau(e.o,p=>(p===cur&&S.p!=='res'?'🎲 ':'')+e.s[p]);
   if(S.p==='res') return {a:`<h2 class="centre">🏆 ${(e.gag||[]).map(nom).join(' et ')} ${e.gag?.length>1?'gagnent':'gagne'} !</h2>`,b:tab};
   const des=`<div class="b4des">${e.d.map((v,i)=>de(v,{sel:!e.bust&&e.gd.includes(i)})).join('')}</div>`;
   if(S.p==='aie') return {a:h+des+`<h2 class="centre">${e.msg}</h2>`,b:tab};
   return {a:h+`<h2 class="centre">${j?'À toi !':'Au tour de '+nom(cur)}</h2>`+des+`<div class="carte centre"><p>Points de ce tour</p><div class="gros">${+e.tp}</div><p>${e.plein?'🔥 Tous les dés ont marqué : tu peux relancer les 6 !':pl(e.rest,'dé')+' à relancer'}</p></div>`,
    b:j?`<div class="choix"><button ${A({r:1,n:e.nr})}>🎲 Relancer ${pl(e.rest,'dé')}<br><small>rien qui marque = tout perdu</small></button><button class="pri" ${A({s:1,n:e.nr})}>💰 Encaisser ${+e.tp}</button></div>`:'',
    c:tab,f:'<p class="aidec">Un 1 = 100 · un 5 = 50 · trois pareils = valeur × 100 (trois 1 = 1000) · 1-2-3-4-5-6 = 1500. Les dés qui marquent (encadrés) sont mis de côté.</p>'}; }}
});

/* ---------- Le robot ---------- */
const pres=(e,c,t,d=1500)=>t>(c.a??=d+hasard(2500));
Object.assign(CERVEAU,{
 b4yam(e,c,t){ if(S.p!=='jeu'||!e.d[moi]||e.r[moi]!==undefined||!pres(e,c,t)) return; c.a=t+1200+hasard(1500); const d=e.d[moi], f=e.f[moi], libre=YAMC.filter(x=>f[x[0]]===undefined), best=libre.map(x=>[x[0],x[3](d)]).sort((a,b)=>b[1]-a[1])[0];
  if(e.n[moi]>=3||best&&(best[1]>=30||best[0]!=='chance'&&best[1]>=25&&chance(.7))) return {k:JEUX.b4yam.meilleure(e,moi)};
  const cc=compte(d); let v=6; for(let x=6;x>=1;x--) if(cc[x]>cc[v]) v=x;
  if(cc[v]<=2&&suiteMax(d)>=3&&(f.petite===undefined||f.grande===undefined)){ const s=new Set(d); let bs=1,bl=0; for(let a=1;a<=6;a++){ let l=0; while(s.has(a+l)) l++; if(l>bl){ bl=l; bs=a; } } const keep=[]; for(let x=bs;x<bs+bl;x++) keep.push(d.indexOf(x)); return {r:keep,n:e.n[moi]}; }
  return {r:d.flatMap((x,i)=>x===v?[i]:[]),n:e.n[moi]}; },
 b4421(e,c,t){ if(S.p!=='tour'||e.o[e.t]!==moi||!pres(e,c,t,1000)) return; c.a=t+1500; const d=e.d, v=val421(d)[0]; if(v>=700||e.n>=3) return {s:1,n:e.n};
  const parts=[d.indexOf(4),d.indexOf(2),d.indexOf(1)].filter(i=>i>=0); if(parts.length>=2) return {r:parts,n:e.n};
  const cc=compte(d), pv=[1,6,5,4,3,2].find(x=>cc[x]>=2); if(pv) return {r:d.flatMap((x,i)=>x===pv?[i]:[]),n:e.n}; if(v>=640&&chance(.5)) return {s:1,n:e.n}; return {r:[d.indexOf(Math.max(...d))],n:e.n}; },
 b4course(e,c,t){ if(S.p!=='choix'||e.x[moi]===undefined||e.r[moi]!==undefined||!pres(e,c,t)) return; const o=Object.keys(e.x).filter(p=>p!==moi).map(p=>e.x[p]), ec=e.x[moi]-Math.max(0,...o);
  return {c:ec<-8?(chance(.7)?2:1):ec>8?(chance(.5)?0:1):40-e.x[moi]<=6?0:chance(.2)?2:1}; },
 b4poker(e,c,t){ if(S.p!=='jeu'||!e.d[moi]||e.m[moi]!==undefined||!pres(e,c,t)) return; c.a=t+1500; const d=e.d[moi], h=main5(d);
  if(!e.rr[moi]&&h.k<4){ const cc=compte(d); let keep=d.flatMap((x,i)=>cc[x]>=2?[i]:[]); if(!keep.length){ const s=new Set(d); const run=[2,3,4,5].filter(x=>s.has(x)); keep=run.length>=3?run.map(x=>d.indexOf(x)):[d.indexOf(Math.max(...d))]; } return {r:keep}; }
  return {m:h.k>=5?3:h.k>=3?(chance(.7)?2:1):h.k===2&&chance(.3)?2:1}; },
 b4marche(e,c,t){ const J=JEUX.b4marche; if(S.p!=='tour'||J.qui(e)!==moi||!pres(e,c,t,1200)) return; c.a=t+2000; const l=e.pool.map((v,j)=>[j,J.valeur(e.m[moi],v)+Math.random()*7]).sort((x,y)=>y[1]-x[1]); return {j:l[0][0],n:e.n}; },
 b4quitte(e,c,t){ if(S.p!=='choix'||!e.in.includes(moi)||e.r[moi]!==undefined||!pres(e,c,t)) return; return {c:e.k<=2||e.k===3&&chance(.5)||e.k===4&&chance(.15)?1:0}; },
 b4roulette(e,c,t){ if(S.p!=='mise'||!(e.j[moi]>0)||e.r[moi]||!pres(e,c,t)) return; const m=Math.min(e.j[moi],auPif([10,10,25,25,50])); return chance(.8)?{c:auPif(Object.keys(PARIS)),m}:{c:'n'+hasard(13),m:Math.min(m,10)}; },
 b4combi(e,c,t){ if(S.p!=='q'||!libreR(e)) return; c.b??=2000+hasard(4000); if(t>c.b) return {c:chance(.7)?e.c.b:hasard(e.c.c.length)}; },
 b4somme(e,c,t){ if(S.p!=='rep'||e.r[moi]!==undefined||!pres(e,c,t,2500)) return; const T=somme(e.d); return {x:String(chance(.5)?T:Math.max(0,T+auPif([-3,-2,-1,1,2,3])))}; },
 b4criee(e,c,t){ if(S.p!=='criee'||e.g||e.j[moi]===undefined) return; c.q??=.5+Math.random()*.4; const x=JEUX.b4criee.prix(); if(x<=e.j[moi]&&x<=somme(e.lot)*2.5*c.q&&chance(.5)) return {b:1}; },
 b4reserve(e,c,t){ if(S.p!=='choix'||e.s[moi]===undefined||e.r[moi]!==undefined||!pres(e,c,t)) return; const s=e.s[moi], R=5-e.i; if(R<=1) return {k:s}; return {k:Math.max(0,Math.min(s,Math.round(s/R+Math.random()*4-2)))}; },
 b4elimine(e,c,t){ if(S.p!=='choix'||!e.v.includes(moi)||e.r[moi]!==undefined||!pres(e,c,t,2500)) return; const d=e.d[moi], s=somme(d), o=e.v.filter(p=>p!==moi).map(p=>somme(e.d[p])), mo=o.length?Math.min(...o):0;
  if(s>mo||s>=9||s===mo&&s>=7&&chance(.6)) return {c:0}; const lo=d[0]<=d[1]?0:1; return {c:d[1-lo]>=4?2+lo:1}; },
 b4coop(e,c,t){ if(S.p!=='choix'||e.r[moi]!==undefined||!pres(e,c,t)) return; const reste=e.but-e.c, n=actifs().length, part=reste/(n*3.5); return {k:reste<=2?0:part>1.5?2:part>.55?(chance(.85)?1:0):chance(.25)?1:0}; },
 b4loto(e,c,t){ if(S.p!=='choix'||!e.g[moi]||e.ok[moi]||!pres(e,c,t,800)) return; c.a=t+700; const g=e.g[moi]; if(g.length>=5) return {ok:1}; c.v??=melange([[7,6,8,5,9],[7,6,8,4,9],[7,6,8,5,10],[6,7,8,9,10],[4,5,6,7,8]])[0]; const s=c.v.find(x=>!g.includes(x))??[2,3,4,5,6,7,8,9,10,11,12].find(x=>!g.includes(x)); return {s,on:true}; },
 b4unique(e,c,t){ if(S.p!=='choix'||!libreR(e)||!pres(e,c,t)) return; const x=Math.random(); return {c:x<.28?6:x<.5?5:x<.68?4:1+hasard(3)}; },
 b4compteur(e,c,t){ if(S.p!=='tour'||e.o[e.t]!==moi||!pres(e,c,t,1200)) return; c.a=t+2000; const o=[0,1].map(k=>[k,e.c+e.d[k]]); const p=o.find(x=>x[1]===21); if(p) return {k:p[0],n:e.nc};
  const ok=o.filter(x=>x[1]<21); if(!ok.length) return {k:e.d[0]<=e.d[1]?0:1,n:e.nc}; const sur=ok.filter(x=>x[1]<=14).sort((a,b)=>b[1]-a[1]); return {k:(sur[0]||auPif(ok))[0],n:e.nc}; },
 b4pipe(e,c,t){ if(!e.h[moi]) return; if(S.p==='lance'&&e.r[moi]===undefined&&pres(e,c,t)) return moi===e.tr&&chance(.6)?{f:auPif([4,5,5,6,6,6])}:{l:1};
  if(S.p==='vote'&&e.v[moi]===undefined&&pres(e,c,t,3000)){ const l=e.o.filter(p=>p!==moi).map(p=>[p,somme(e.h[p])+Math.random()*4]).sort((a,b)=>b[1]-a[1]); return {v:l[0][0]}; } },
 b4double(e,c,t){ if(S.p!=='go') return; c.q??=.6+Math.random()*.35; const n=Math.max(0,Math.floor((t-800)/PAS_D*.25*c.q)); if(n!==c.n){ c.n=n; return {s:n}; } },
 b4grille(e,c,t){ if(S.p!=='pose'||!e.g[moi]||e.r[moi]!==undefined||!pres(e,c,t,1200)) return; const g=e.g[moi], v=e.de; let mi=-1, mv=-1e9;
  for(let i=0;i<9;i++){ if(g[i]) continue; let s=Math.random()*3; for(const l of L3) if(l.includes(i)){ const o=l.filter(x=>x!==i).map(x=>g[x]).filter(Boolean); for(const w of o){ if(w===v) s+=12; else if(Math.abs(w-v)===1) s+=6; else if(Math.abs(w-v)===2&&o.length===1) s+=3; else s-=2; } if(o.length===2){ const n=[...o,v]; s+=ligne3(n)*.8; } } if(s>mv){ mv=s; mi=i; } } return {c:mi,n:e.i}; },
 b4cinqmille(e,c,t){ if(S.p!=='tour'||e.o[e.t]!==moi||!pres(e,c,t,1200)) return; c.a=t+1800; const tp=e.tp, r=e.rest; if(e.s[moi]+tp>=3000) return {s:1,n:e.nr};
  const go=e.plein||r>=5||r===4&&tp<700||r===3&&tp<400||r<=2&&tp<250; return go?{r:1,n:e.nr}:{s:1,n:e.nr}; }
});
})();
