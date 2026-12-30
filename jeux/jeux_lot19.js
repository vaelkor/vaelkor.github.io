'use strict';
// Lot 19 : 20 jeux « Musique et sons ». Tous les sons sont fabriqués en direct avec la Web Audio API (aucun fichier).
// Chaque appareil joue lui-même les sons décrits dans l'état partagé. Tout est dans une fonction auto-appelée : aucune variable globale.
(()=>{
/* =====================================================================
   Le synthé
   ===================================================================== */
let AC=null, OUT=null, NOISE=null;
function ac(){ if(robot) return null; try{ if(!AC){ const C=window.AudioContext||window.webkitAudioContext; if(!C) return null; AC=new C(); OUT=AC.createDynamicsCompressor(); const g=AC.createGain(); g.gain.value=.9; OUT.connect(g); g.connect(AC.destination);
   const n=AC.sampleRate, b=AC.createBuffer(1,n,n), d=b.getChannelData(0); for(let i=0;i<n;i++) d[i]=Math.random()*2-1; NOISE=b; }
  if(AC.state==='suspended') AC.resume().catch(()=>{}); }catch{ AC=null; } return AC; }
const hz=m=>440*2**((m-69)/12);
const G=(dest,v=1)=>{ const g=AC.createGain(); g.gain.value=v; g.connect(dest); return g; };
const O=(type,f,t,stop,dest)=>{ const o=AC.createOscillator(); o.type=type; o.frequency.setValueAtTime(f,t); o.connect(dest); o.start(t); o.stop(stop); return o; };
const Nz=(t,stop,dest)=>{ const n=AC.createBufferSource(); n.buffer=NOISE; n.loop=true; n.connect(dest); n.start(t); n.stop(stop); return n; };
const F=(type,f,dest,q=1)=>{ const b=AC.createBiquadFilter(); b.type=type; b.frequency.value=f; b.Q.value=q; b.connect(dest); return b; };
// enveloppe percussive (monte en a, retombe en d) et enveloppe tenue (monte, tient jusqu'à t+d, s'éteint en r)
const perc=(g,t,v,a,d)=>{ g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+a); g.gain.exponentialRampToValueAtTime(.0001,t+a+d); };
const tenue=(g,t,v,a,d,r=.08)=>{ const h=Math.max(a,d); g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(.0002,v),t+a); g.gain.setValueAtTime(Math.max(.0002,v),t+h); g.gain.exponentialRampToValueAtTime(.0001,t+h+r); };
const vib=(o,t,stop,r,amt)=>{ const l=AC.createOscillator(), g=AC.createGain(); l.frequency.value=r; g.gain.value=amt; l.connect(g); g.connect(o.frequency); l.start(t); l.stop(stop); };
/* Les instruments : (fréquence, début, durée, volume) */
const INS={
 pur(f,t,d,v){ const g=G(OUT); tenue(g,t,v*.6,.015,d,.06); O('sine',f,t,t+d+.12,g); },
 piano(f,t,d,v){ const g=G(OUT); perc(g,t,v,.004,.35+d*1.1); O('triangle',f,t,t+d*1.2+.5,g); const h=G(OUT); perc(h,t,v*.3,.003,.25); O('sine',f*2,t,t+.4,h); },
 orgue(f,t,d,v){ const g=G(OUT); tenue(g,t,v*.5,.02,d,.06); for(const [k,a] of [[1,.6],[2,.32],[3,.18],[4,.1]]) O('sine',f*k,t,t+d+.15,G(g,a)); },
 flute(f,t,d,v){ const g=G(OUT); tenue(g,t,v*.7,.08,d,.1); const o=O('sine',f,t,t+d+.2,g); vib(o,t,t+d+.2,5,f*.006); O('sine',f*2,t,t+d+.2,G(g,.08)); const s=G(OUT); perc(s,t,v*.06,.02,.15); Nz(t,t+.25,F('bandpass',Math.min(8000,f*3),s,1.5)); },
 cloche(f,t,d,v){ for(const [k,a,dd] of [[1,.5,2.2],[2.76,.28,1.3],[5.4,.16,.7],[8.93,.08,.35]]){ const g=G(OUT); perc(g,t,v*a,.002,dd); O('sine',f*k,t,t+dd+.1,g); } },
 basse(f,t,d,v){ const g=G(OUT); perc(g,t,v*.9,.005,.25+d); const fl=F('lowpass',900,g,6); fl.frequency.setValueAtTime(1400,t); fl.frequency.exponentialRampToValueAtTime(250,t+.3+d); O('sawtooth',f,t,t+d+.4,fl); },
 violon(f,t,d,v){ const g=G(OUT); tenue(g,t,v*.45,.14,d,.15); const o=O('sawtooth',f,t,t+d+.3,F('lowpass',2600,g,1)); vib(o,t,t+d+.3,6,f*.008); },
 trompette(f,t,d,v){ const g=G(OUT); tenue(g,t,v*.45,.03,d,.07); const fl=F('lowpass',500,g,2); fl.frequency.setValueAtTime(500,t); fl.frequency.exponentialRampToValueAtTime(3200,t+.06); fl.frequency.exponentialRampToValueAtTime(1800,t+.25); O('sawtooth',f,t,t+d+.15,fl); },
 xylo(f,t,d,v){ const g=G(OUT); perc(g,t,v*.8,.002,.28); O('sine',f,t,t+.35,g); const h=G(OUT); perc(h,t,v*.25,.001,.06); O('sine',f*3.93,t,t+.1,h); },
 bit8(f,t,d,v){ const g=G(OUT); tenue(g,t,v*.18,.003,d*.9,.02); O('square',f,t,t+d+.05,g); },
 harpe(f,t,d,v){ const g=G(OUT); perc(g,t,v*.7,.003,1.3); const fl=F('lowpass',3000,g,1); fl.frequency.setValueAtTime(3500,t); fl.frequency.exponentialRampToValueAtTime(500,t+1); O('triangle',f,t,t+1.4,fl); O('sawtooth',f,t,t+1.4,G(fl,.25)); }
};
/* Percussions et bruitages : (début, volume) */
const PERC={
 kick(t,v){ const g=G(OUT); perc(g,t,v,.002,.32); const o=O('sine',150,t,t+.4,g); o.frequency.exponentialRampToValueAtTime(42,t+.14); },
 caisse(t,v){ const g=G(OUT); perc(g,t,v*.7,.002,.17); Nz(t,t+.22,F('highpass',1300,g)); const h=G(OUT); perc(h,t,v*.4,.002,.09); O('triangle',190,t,t+.12,h); },
 charley(t,v){ const g=G(OUT); perc(g,t,v*.35,.001,.045); Nz(t,t+.08,F('highpass',7500,g)); },
 clap(t,v){ const g=G(OUT); g.gain.setValueAtTime(.0001,t); for(const k of [0,.011,.022]){ g.gain.setValueAtTime(v*.8,t+k); g.gain.exponentialRampToValueAtTime(v*.15,t+k+.01); } g.gain.exponentialRampToValueAtTime(.0001,t+.2); Nz(t,t+.24,F('bandpass',1500,g,.9)); },
 laser(t,v){ const g=G(OUT); perc(g,t,v*.25,.003,.3); const o=O('square',1800,t,t+.35,g); o.frequency.exponentialRampToValueAtTime(120,t+.3); },
 sirene(t,v){ const g=G(OUT); tenue(g,t,v*.3,.02,.8,.1); const o=O('sine',500,t,t+1,g); o.frequency.linearRampToValueAtTime(1100,t+.4); o.frequency.linearRampToValueAtTime(500,t+.8); },
 goutte(t,v){ const g=G(OUT); perc(g,t,v*.6,.002,.12); const o=O('sine',600,t,t+.2,g); o.frequency.exponentialRampToValueAtTime(1700,t+.08); },
 ressort(t,v){ const g=G(OUT); perc(g,t,v*.4,.005,.6); const o=O('triangle',220,t,t+.7,g); vib(o,t,t+.7,14,90); o.frequency.exponentialRampToValueAtTime(700,t+.6); },
 klaxon(t,v){ const g=G(OUT); tenue(g,t,v*.18,.01,.45,.05); O('square',392,t,t+.55,g); O('square',466,t,t+.55,g); },
 pop(t,v){ const g=G(OUT); perc(g,t,v*.7,.001,.07); const o=O('sine',900,t,t+.1,g); o.frequency.exponentialRampToValueAtTime(200,t+.06); },
 buzz(t,v){ const g=G(OUT); tenue(g,t,v*.15,.005,.3,.05); O('sawtooth',110,t,t+.4,g); O('sawtooth',116,t,t+.4,g); },
 ding(t,v){ INS.xylo(hz(84),t,.2,v); INS.xylo(hz(91),t+.09,.2,v); },
 gong(t,v){ INS.cloche(hz(48),t,1,v); }
};
/* Une partition = liste de [début (s), instrument ou percussion, note MIDI (décimales permises), durée (s), volume] */
function jouer(l,att=.06){ const A=ac(); if(!A||!Array.isArray(l)) return; const t0=A.currentTime+att; for(const [t,k,m,d,v] of l){ try{ if(INS[k]) INS[k](hz(m),t0+t,d||.3,v??.5); else if(PERC[k]) PERC[k](t0+t,v??.6); }catch{} } }
const longueur=l=>l.reduce((m,[t,k,_,d])=>Math.max(m,t+(INS[k]?(d||.3)+.3:.5)),0);
let HL=null, AUTO='', EVN='';
/* Joue une partition et retient quand allumer chaque pastille ([début, durée, numéro]) */
function ecouter(l,m){ jouer(l); HL={t0:performance.now()+70,m:m||[]}; }
const allume=i=>{ if(!HL) return false; const t=(performance.now()-HL.t0)/1000; return HL.m.some(([a,d,k])=>k===i&&t>=a&&t<a+d); };
/* Jouer une seule fois par étape (la vue est redessinée souvent) */
function auto(cle,fn,ms=350){ if(AUTO===cle) return; AUTO=cle; setTimeout(()=>{ if(AUTO===cle) try{ fn(); }catch{} },ms); }
/* Un son déclenché par un joueur (e.ev = {n, k, p, ok}) : chaque appareil le joue une fois */
function evSon(e,fn){ const v=e.ev; if(!v||!v.n) return; const k=e.id+':'+v.n; if(EVN===k) return; EVN=k; try{ fn(v,v.p===moi); }catch{} }

/* =====================================================================
   Petits outils
   ===================================================================== */
const la=i=>S.j[i]&&!S.j[i].abs;
const bo=(v,a,b)=>Math.max(a,Math.min(b,v));
const rng=g=>{ g=(Math.abs(Math.floor(g))%2147483646)+1; return ()=>(g=(g*48271)%2147483647)/2147483647; };
const alea=(r,a,b)=>a+Math.floor(r()*(b-a+1));
const melR=(l,r)=>{ l=[...l]; for(let i=l.length-1;i>0;i--){ const j=Math.floor(r()*(i+1)); [l[i],l[j]]=[l[j],l[i]]; } return l; };
const man=(e,n)=>`<p class="centre">Manche ${e.i+1} sur ${n}</p>`;
const grille=(col,l,st='')=>`<div style="display:grid;grid-template-columns:repeat(${col},minmax(0,1fr));gap:8px;${st}">${l.join('')}</div>`;
const bA=(a,t,o={})=>`<button data-a='${JSON.stringify(a)}' ${o.b9?`data-b9="${o.b9}"`:''} ${o.off?'disabled':''} class="${o.cl||''}" style="${o.st||''}" ${o.lab?`aria-label="${o.lab}"`:''}>${t}</button>`;
const bL=(v,t,o={})=>`<button data-b9="${v}" ${o.off?'disabled':''} class="${o.cl||''}" style="${o.st||''}" ${o.lab?`aria-label="${o.lab}"`:''}>${t}</button>`;
const rej=(t='🔁 Réécouter')=>bL('rej',t,{cl:'large'});
let LB={}; const L9=()=>{ const k=S.jeu+':'+S.pas; return LB.k===k?LB:(LB={k}); };
const pastilles=l=>`<div style="display:flex;justify-content:center;gap:8px;flex-wrap:wrap;margin-top:12px">${l.map((x,i)=>{ const on=allume(i); return `<span style="display:inline-grid;place-items:center;width:46px;height:46px;border-radius:50%;font-weight:750;font-size:1.15rem;background:${on?'var(--j)':'var(--c2)'};color:${on?'#2b2100':'inherit'};transform:scale(${on?1.18:1})">${x}</span>`; }).join('')}</div>`;
/* Le clavier de 6 notes (gamme pentatonique : tout sonne bien) */
const TOUCHES=[[60,'Do','#ff6b81'],[62,'Ré','#ff9f43'],[64,'Mi','#ffd166'],[67,'Sol','#3ddc97'],[69,'La','#6cc5ff'],[72,'Do aigu','#c3a6ff']];
const touche=(i,attr,off)=>{ const [,n,c]=TOUCHES[i]; return `<button ${attr} ${off?'disabled':''} style="background:${c};color:#17153a;min-height:min(118px,20vh);padding:4px 0;font-size:.85rem;font-weight:750;touch-action:manipulation;${off?'opacity:.45':''}" aria-label="${n}">${n}</button>`; };
const clavier=(attr,off,l=[0,1,2,3,4,5])=>grille(Math.min(6,l.length),l.map(i=>touche(i,attr(i),off)),'gap:5px');
const kA=i=>`data-a='{"k":${i}}' data-b9="k${i}"`, kL=i=>`data-b9="k${i}"`;
const note=(i,v=.55)=>jouer([[0,'piano',TOUCHES[i][0],.35,v]],.01);
const melo=(l,ins='piano',pas=.45)=>l.map((k,i)=>[i*pas,ins,TOUCHES[k][0],pas*.8,.55]);
const pointsK=l=>`<div style="font-size:1.6rem;min-height:1.6em;letter-spacing:.1em">${l.map(k=>`<span style="color:${TOUCHES[k][2]}">●</span>`).join('')||'&nbsp;'}</div>`;
const INSTRUS=[['piano','🎹 Piano'],['orgue','⛪ Orgue'],['flute','🌬️ Flûte'],['cloche','🔔 Cloche'],['basse','🎸 Basse'],['violon','🎻 Violon'],['trompette','🎺 Trompette'],['xylo','🥢 Xylophone'],['bit8','👾 Console 8 bits'],['harpe','✨ Harpe']];
const nomI=k=>(INSTRUS.find(x=>x[0]===k)||['','?'])[1];
const LET=['A','B','C','D','E','F','G','H'];
const egal=a=>a?'<span style="color:var(--v)">✅</span>':'<span style="color:var(--r)">❌</span>';

/* =====================================================================
   Modèle 1 : on écoute, puis on répond à une question (même son pour tous)
   o = {n manches, duree de réponse, gen(e,i) -> {c: libellés, b: bonne réponse, l: partition, m: pastilles}, q(e) texte, buzz, col, bouton}
   ===================================================================== */
const ecouteQ=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
 init(e){ e.i=0; e.id=hasard(1e9); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; e.c=o.gen(e,e.i); phase('ecoute',Math.round(longueur(e.c.l)*1000)+900); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.c.c.length) return; e.r[p]=a.c;
  if(a.c===e.c.b){ e.w[p]=o.buzz?place[Math.min(3,Object.keys(e.w).length)]:Math.round(40+60*Math.max(0,S.fin-Date.now())/o.duree); gagner(p,e.w[p]); }
  if(tous(e.r)) phase('rep',3800); },
 fin(e){ if(S.p==='ecoute') phase('q',o.duree); else if(S.p==='q') phase('rep',3800); else if(++e.i<o.n) this.tour(e); else terminer(); },
 b9(e,v){ if(S.p==='ecoute'||!e.c) return; if(v==='rej') ecouter(e.c.l,e.c.m); else o.b9?.(e,v); },
 vue(e){ const c=e.c, a=man(e,o.n); if(!c) return {a}; const ec=S.p==='ecoute', r=S.p==='rep', m=e.r[moi];
  if(ec) auto(e.id+':'+S.pas,()=>ecouter(c.l,c.m));
  const bt=c.c.map((x,i)=>{ const b=`<button data-a='{"c":${i}}' ${ec||r||m!==undefined?'disabled style="opacity:1"':''} class="${r&&i===c.b?'bon':m===i?(r?'faux':'sel'):''}">${x}</button>`; return o.bouton?o.bouton(e,i,b):b; });
  return {a,b:`<div class="carte centre">${o.q(e)}${c.m?pastilles(c.c):''}</div>`,c:o.col?grille(o.col,bt):`<div class="choix">${bt.join('')}</div>`,
   d:ec?'<p class="centre">🎧 Écoute bien… (monte le son !)</p>':r?(S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+e.w[i]:'❌ '+c.c[e.r[i]])).join('')||'<p class="centre">Personne n’a répondu !</p>')+rej():(m!==undefined?attente(e):'')+rej()}; }});
const robotQ=(p0,dp,a0=1500)=>(e,c,t)=>{ if(S.p!=='q'||!libreR(e)||!e.c) return; c.a??=a0+hasard(3500); if(t>c.a) return {c:chance(Math.max(.25,p0-dp*e.i))?e.c.b:hasard(e.c.c.length)}; };

/* =====================================================================
   Modèle 2 : chacun joue sur son écran puis envoie son score (comme course1)
   ===================================================================== */
const solo=o=>{ const D=e=>typeof o.duree==='function'?o.duree(e):o.duree, n=o.n||3, m=o.mieux||1;
 return {ico:o.ico,nom:o.nom,txt:o.txt,solo9:o,D,touches9:o.touches,dessin9:o.dessin,
  finir(L,s){ if(L.fini) return; L.fini=1; L.s=bo(Math.round(s)||0,o.min,o.max); agir({s:L.s}); },
  init(e){ e.i=0; e.id=hasard(1e9); this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.g=1+hasard(2e9); o.tour?.(e); phase('pret',o.pret||3500); },
  action(e,p,a){ if(S.p==='go'&&e.r[p]===undefined&&Number.isFinite(a.s)&&a.s>=o.min&&a.s<=o.max){ e.r[p]=Math.round(a.s); if(tous(e.r)) this.res(e); } },
  res(e){ const l=Object.entries(e.r).sort((a,b)=>(b[1]-a[1])*m); l.forEach(([p,s])=>gagner(p,place[Math.min(3,l.findIndex(x=>x[1]===s))])); phase('res',5000); },
  fin(e){ if(S.p==='pret') phase('go',D(e)+2500); else if(S.p==='go') this.res(e); else if(++e.i<n) this.tour(e); else terminer(); },
  vue(e){ const a=man(e,n);
   if(S.p==='pret') return {a,b:`<div class="gros centre">${o.ico}</div><h2 class="centre">${o.aide}</h2><p class="centre">🔊 Monte le son ! ${bL('test','Tester le son')}</p>`};
   if(S.p==='res') return {a,b:`<div class="carte">${S.ordre.filter(i=>e.r[i]!==undefined).sort((x,y)=>(e.r[y]-e.r[x])*m).map((i,k)=>rang((k?'':'🏆 ')+nom(i),o.dire(e.r[i]))).join('')||'<h2 class="centre">Personne n’a fini !</h2>'}</div>`};
   if(S.p!=='go') return {a};
   const L=L9(); if(L.t0===undefined){ L.t0=performance.now(); L.s=0; try{ o.prep?.(e,L); }catch{} }
   if(e.r[moi]!==undefined||L.fini) return {a,b:`<h2 class="centre">${o.dire(e.r[moi]??L.s)}</h2>${attente(e)}`};
   return {a,...o.vue(e,L,performance.now()-L.t0)}; },
  b9(e,v,L,now,ev,b){ if(v==='test') return jouer([[0,'ding']]); if(S.p!=='go'||L.fini||L.t0===undefined||e.r[moi]!==undefined) return; o.touche(e,v,L,now-L.t0,s=>this.finir(L,s),ev,b); }};
};
const soloR=(T,f)=>(e,c,t)=>{ if(S.p!=='go'||!libreR(e)) return; c.v??=f(e); if(t>(typeof T==='function'?T(e):T)) return {s:c.v}; };

/* =====================================================================
   Données
   ===================================================================== */
const PISTES=[['kick','Grosse caisse','🥁'],['caisse','Caisse claire','🪘'],['charley','Charley','✨'],['clap','Clap','👏']], TEMPOS=[90,110,130];
const beatSon=(g,t,boucles=2)=>{ const ps=60/(TEMPOS[t]||110)/2, l=[]; for(let b=0;b<boucles;b++) for(let s=0;s<8;s++) for(let r=0;r<4;r++) if(g[r]>>s&1) l.push([(b*8+s)*ps,PISTES[r][0],0,0,.8]); if(!l.length) l.push([0,'pop',0,0,.4]); return l; };
const PROGS=[[[48,[60,64,67]],[43,[59,62,67]],[45,[60,64,69]],[41,[60,65,69]]],[[45,[57,60,64]],[41,[57,60,65]],[48,[55,60,64]],[43,[55,59,62]]],[[48,[60,64,67]],[45,[60,64,69]],[41,[60,65,69]],[43,[59,62,67]]],[[50,[62,65,69]],[43,[59,62,67]],[48,[60,64,67]],[45,[57,60,64]]]];
const LANE=['#ff6b81','#ffd166','#6cc5ff'];
const INS_T=['piano','flute','trompette','orgue','cloche','violon','xylo','bit8'];
const QT=e=>[['Ça finit…',['⬆️ Plus haut qu’au début','⬇️ Plus bas qu’au début']],['La note la plus aiguë arrive…',['⏮️ Au début','⏺️ Au milieu','⏭️ À la fin']],['Quel instrument ?',(e.ins||[]).map(nomI)]];
const QTC=e=>[['⬆️','⬇️'],['début','milieu','fin'],(e.ins||[]).map(k=>nomI(k).split(' ')[0])];

/* =====================================================================
   Les 20 jeux
   ===================================================================== */
Object.assign(JEUX,{
/* 1 — buzzer */
b9aigu:ecouteQ({ico:'🐦',nom:'La plus aiguë',txt:'Quelle note est la plus aiguë ? Le plus rapide marque le plus, mais une erreur et tu es bloqué',n:8,duree:12000,buzz:1,
 q:()=>'<h2>Quelle note est la plus aiguë ?</h2><p>1er : 100 pts, 2e : 60… Une erreur et tu es bloqué !</p>',
 gen(e,i){ const n=i<3?3:4, gap=[5,4,3,3,2,2,1,1][i]??1, top=62+hasard(16), l=[top,top-gap]; while(l.length<n){ const x=top-gap-1-hasard(10); if(!l.includes(x)) l.push(x); }
  const o=melange(l), ins=auPif(['piano','flute','xylo','orgue','harpe','bit8']); return {c:o.map((_,k)=>LET[k]),b:o.indexOf(top),l:o.map((m,k)=>[k*.8,ins,m,.5,.55]),m:o.map((m,k)=>[k*.8,.55,k])}; }}),
/* 2 — compter */
b9bips:{ico:'🔔',nom:'Compte les bips',txt:'Compte les bips aigus… et ignore les boups graves qui s’incrustent',
 init(e){ e.i=0; e.id=hasard(1e9); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; const n=5+e.i*2+hasard(4), f=e.i?Math.min(8,1+e.i+hasard(3)):0, gap=Math.max(.13,.3-e.i*.03); let t=0;
  e.l=melange([...Array(n).fill(1),...Array(f).fill(0)]).map(b=>{ const ev=b?[t,'xylo',84+hasard(8),.1,.5]:[t,'bit8',50+hasard(4),.12,.7]; t+=gap*(.7+Math.random()*.7); return ev; }); e.n=n; phase('ecoute',Math.round(t*1000)+1500); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined) return; const x=parseInt(String(a.x??'').replace(/\D/g,'').slice(0,3),10); if(!(x>=0&&x<=99)) return; e.r[p]=x; const d=Math.abs(x-e.n); e.w[p]=d===0?100:d===1?50:d===2?20:0; if(e.w[p]) gagner(p,e.w[p]); if(tous(e.r)) phase('rep',4200); },
 fin(e){ if(S.p==='ecoute') phase('q',15000); else if(S.p==='q') phase('rep',4200); else if(++e.i<6) this.tour(e); else terminer(); },
 b9(e,v){ if(v==='rej'&&S.p==='rep') jouer(e.l); },
 vue(e){ const a=man(e,6); if(S.p==='ecoute'){ auto(e.id+':'+S.pas,()=>jouer(e.l)); return {a,b:'<div class="gros centre">👂</div><h2 class="centre">Compte les BIPS aigus !</h2><p class="centre">Les boups graves ne comptent pas.</p>'}; }
  if(S.p==='q') return {a,b:'<h2 class="centre">Combien de bips aigus ?</h2><p class="centre">Pile : 100 pts · à 1 près : 50 · à 2 près : 20</p>',o:e.r[moi]===undefined?saisie('Nombre de bips',3,'numeric'):attente(e)};
  return {a,b:`<div class="carte centre"><p>Il y avait</p><div class="gros">${+e.n}</div><p>bips aigus</p></div>${rej('🔁 Réécouter pour vérifier')}`,d:S.ordre.filter(i=>e.r[i]!==undefined).sort((x,y)=>Math.abs(e.r[x]-e.n)-Math.abs(e.r[y]-e.n)).map(i=>rang(nom(i)+' : '+(+e.r[i]),e.w[i]?'✅ +'+e.w[i]:'❌')).join('')||'<p class="centre">Personne n’a répondu !</p>'}; }},
/* 3 — durée */
b9long:ecouteQ({ico:'⏳',nom:'Le son le plus long',txt:'Quatre sons, des hauteurs qui trompent : lequel dure le plus longtemps ?',n:8,duree:12000,
 q:()=>'<h2>Quel son dure le plus longtemps ?</h2><p>Attention, l’écart fond à chaque manche.</p>',
 gen(e,i){ const delta=[.4,.32,.25,.2,.16,.12,.1,.08][i]??.08, ds=[0,0,0].map(()=>.35+Math.random()*.55), mx=Math.max(...ds)+delta, l=melange([...ds,mx]), ins=auPif(['orgue','flute','bit8','trompette','pur']); let t=0; const ev=[], mk=[];
  l.forEach((d,k)=>{ ev.push([t,ins,55+hasard(20),d,.5]); mk.push([t,.3,k]); t+=d+.55; }); return {c:['A','B','C','D'],b:l.indexOf(mx),l:ev,m:mk}; }}),
/* 4 — pari */
b9accord:{ico:'🎭',nom:'Joyeux ou triste ?',txt:'Accord majeur (joyeux) ou mineur (triste) ? Mise tes jetons sur ton oreille',
 init(e){ e.i=0; e.id=hasard(1e9); e.k={}; for(const i of actifs()) e.k[i]=100; this.tour(e); },
 tour(e){ if(actifs().length<2) return this.bilan(e); e.r={}; const maj=chance(.5), f=50+hasard(12), ch=[0,maj?4:3,7].map(x=>f+x), i=e.i, ins=i<3?'piano':i<6?'harpe':auPif(['orgue','violon','piano','trompette']);
  const v=i>=6?(hasard(2)?[ch[1],ch[2],ch[0]+12]:[ch[2]-12,ch[0],ch[1]]):ch; let l;
  if(i>=3&&i<6) l=[...v.map((m,k)=>[k*.3,ins,m,1.2,.45]),...v.map(m=>[1.9,ins,m,1.2,.4])]; else l=[...v.map(m=>[0,ins,m,1.3,.4]),...v.map(m=>[1.8,ins,m,1.3,.4])];
  e.c={maj,l}; phase('ecoute',Math.round(longueur(l)*1000)+700); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||![0,1].includes(a.c)||![10,25,50].includes(a.m)) return; e.k[p]??=100; e.r[p]={c:a.c,m:Math.min(a.m,e.k[p])}; if(tous(e.r)) this.res(e); },
 res(e){ for(const p in e.r){ const r=e.r[p]; r.ok=(r.c===0)===e.c.maj; e.k[p]=Math.max(0,(e.k[p]??100)+(r.ok?r.m:-r.m)); } phase('rep',4000); },
 bilan(e){ for(const p in e.k) gagner(p,e.k[p]); terminer(); },
 fin(e){ if(S.p==='ecoute') phase('q',12000); else if(S.p==='q') this.res(e); else if(++e.i<8) this.tour(e); else this.bilan(e); },
 b9(e,v){ if(v==='rej'&&e.c&&S.p!=='ecoute') jouer(e.c.l); },
 vue(e){ const a=man(e,8)+`<p class="centre">💰 Tes jetons : <b>${+(e.k[moi]??100)}</b></p>`, m=e.r[moi];
  if(S.p==='ecoute'){ auto(e.id+':'+S.pas,()=>jouer(e.c.l)); return {a,b:'<div class="gros centre">🎹</div><h2 class="centre">Écoute l’accord…</h2>'}; }
  if(S.p==='q'){ if(m) return {a,b:`<h2 class="centre">${m.c?'😢 Triste':'😀 Joyeux'}, mise ${+m.m}</h2>${attente(e)}`,d:rej()};
   const ligne=(c,t)=>`<div class="carte centre"><h2>${t}</h2>${grille(3,[10,25,50].map(x=>bA({c,m:x},'Mise '+x)))}</div>`;
   return {a:a+'<p class="centre">Choisis ta réponse ET ta mise : juste, tu gagnes ta mise ; faux, tu la perds.</p>',b:ligne(0,'😀 Joyeux (majeur)')+ligne(1,'😢 Triste (mineur)'),d:rej()}; }
  return {a,b:`<div class="carte centre"><p>C’était un accord</p><h2>${e.c.maj?'😀 majeur, joyeux':'😢 mineur, triste'}</h2></div>`,d:S.ordre.filter(i=>e.r[i]).map(i=>rang(nom(i),(e.r[i].ok?'✅ +':'❌ −')+e.r[i].m+' → 💰'+(+e.k[i]))).join('')+rej()}; }},
/* 5 — timbre */
b9instru:ecouteQ({ico:'🎻',nom:'L’instrument mystère',txt:'Un air joué par un instrument synthétisé : compare les sons et trouve lequel',n:8,duree:20000,
 q:()=>'<h2>Quel instrument joue ?</h2><p>Touche 🔊 pour entendre chaque instrument.</p>',
 gen(e,i){ const k=melange(INSTRUS.map(x=>x[0])).slice(0,4), b=hasard(4), d=[0,2,4,5,7,9,12], base=60+hasard(5), mel=[...Array(5)].map(()=>base+auPif(d)), sh=k[b]==='basse'?-24:0;
  return {c:k.map(nomI),k,b,l:mel.map((m,j)=>[j*.4,k[b],m+sh,.33,.55])}; },
 bouton:(e,i,b)=>`<div style="display:grid;grid-template-columns:52px minmax(0,1fr);gap:6px">${bL('p'+i,'🔊',{lab:'Écouter '+nomI(e.c.k[i]),st:'padding:0'})}${b}</div>`,
 b9(e,v){ const i=+String(v).slice(1); if(v[0]!=='p'||!(i>=0&&i<4)) return; const k=e.c.k[i], sh=k==='basse'?-24:0; jouer([65,69,72].map((m,j)=>[j*.3,k,m+sh,.28,.55])); }}),
/* 6 — tempo intérieur */
b9fantome:solo({ico:'👻',nom:'Le métronome fantôme',txt:'Le métronome compte puis se tait : garde le tempo dans ta tête et tape pile sur le temps demandé',aide:'Le métronome joue 8 temps puis se tait. Continue de compter dans ta tête et tape UNE seule fois, pile sur le temps demandé !',n:3,min:0,max:5000,mieux:-1,touches:{Space:'tap'},
 tour(e){ const r=rng(e.g); e.bpm=alea(r,70,130); e.cible=[12,16,20][e.i]||16; },
 beat:e=>60000/e.bpm, vise:e=>1500+(e.cible-1)*60000/e.bpm,
 duree:e=>Math.round(1500+(e.cible-1)*60000/e.bpm)+4000,
 dire:s=>s>=5000?'👻 Pas tapé à temps…':s<=20?'🎯 '+s+' ms : métronome humain !':'👻 À '+s+' ms du bon temps',
 prep(e,L){ const b=60/e.bpm; jouer([...Array(8).keys()].map(k=>[k*b,'xylo',k%4?84:91,.08,k%4?.5:.7]),1.5); },
 touche(e,v,L,t,ok){ if(v!=='tap') return; const T=JEUX.b9fantome.solo9.vise(e); jouer([[0,'ding']],Math.max(.005,(T-t)/1000)); ok(Math.abs(t-T)); },
 vue(e,L,t){ const b=60000/e.bpm, k=Math.floor((t-1500)/b)+1;
  return {b:`<div class="carte centre"><p>Tempo : ${+e.bpm} battements par minute</p><h2>Tape sur le temps n°${+e.cible}</h2><p>(les 8 bips sont les temps 1 à 8)</p><div class="gros">${t<1500?'🎧':k<=8?k:'🤫'}</div><p>${t<1500?'Prêt ? Le métronome arrive…':k<=8?'Le métronome compte…':'Silence ! Continue de compter dans ta tête…'}</p></div>`,
   c:bL('tap','<span class="gros">👻</span><br>Tape !',{cl:'large pri',st:'min-height:180px;touch-action:manipulation'})}; }}),
/* 7 — rythme */
b9rythme:solo({ico:'👏',nom:'Copie le rythme',txt:'Écoute le rythme de claps, puis tape-le exactement pareil, à la milliseconde près',aide:'Écoute le rythme, puis tape-le sur le gros bouton (ou Espace).',n:3,min:0,max:100,touches:{Space:'tap'},
 tour(e){ const r=rng(e.g), n=[5,6,7][e.i]||7; e.p=[0,...melR([...Array(15).keys()].map(x=>x+1),r).slice(0,n-1)].sort((a,b)=>a-b); e.bpm=alea(r,96,120); },
 duree:30000, dire:s=>'👏 '+s+' % de justesse',
 prep(e,L){ L.tp=[]; L.rej=3; auto(e.id+':'+S.pas,()=>jouer(e.p.map(s=>[s*30/e.bpm,'clap',0,0,.8])),700); },
 touche(e,v,L,t,ok){ const ps=30000/e.bpm; if(v==='rej'){ if(L.rej>0){ L.rej--; L.tp=[]; jouer(e.p.map(s=>[s*ps/1000,'clap',0,0,.8])); } return; } if(v==='eff'){ L.tp=[]; return; } if(v!=='tap') return;
  jouer([[0,'clap',0,0,.8]],.005); L.tp.push(t); if(L.tp.length<e.p.length) return; let er=0; for(let j=1;j<e.p.length;j++) er+=Math.abs((L.tp[j]-L.tp[j-1])-(e.p[j]-e.p[j-1])*ps); ok(Math.max(0,100-er/(e.p.length-1)/4)); },
 vue:(e,L)=>({b:`<div class="carte centre"><p>${L.tp.length} / ${e.p.length} claps</p><div style="font-size:1.5rem">${'👏'.repeat(L.tp.length)||'&nbsp;'}</div></div>`,c:bL('tap','<span class="gros">👏</span>',{cl:'large pri',st:'min-height:200px;touch-action:manipulation'}),d:`<div class="choix">${bL('rej','🔁 Réécouter ('+L.rej+')',{off:!L.rej})}${bL('eff','↩️ Recommencer')}</div>`})}),
/* 8 — contre la montre */
b9monte:solo({ico:'📈',nom:'Ça monte ou ça descend ?',txt:'30 secondes : deux notes, ça monte ou ça descend ? L’écart rétrécit à chaque bonne réponse',aide:'Deux notes : la 2e est-elle plus aiguë ou plus grave ? (flèches ↑ ↓)',n:2,min:0,max:200,touches:{ArrowUp:'h',ArrowDown:'b',KeyR:'r'},
 duree:30000, dire:s=>'📈 '+s+' bonnes réponses',
 paire(e,L){ const r=rng(e.g+L.n*7919), b=55+r()*20, iv=Math.max(.15,5*.85**L.s), up=r()<.5; return [b,b+(up?iv:-iv),up,iv]; },
 son(e,L,att=.06){ const [a,b]=this.paire(e,L); jouer([[0,'pur',a,.35,.55],[.5,'pur',b,.35,.55]],att); },
 prep(e,L){ L.n=0; L.lock=0; auto(e.id+':'+S.pas,()=>this.son(e,L),500); },
 touche(e,v,L,t){ if(v==='r') return this.son(e,L); if((v!=='h'&&v!=='b')||t<L.lock) return; const up=this.paire(e,L)[2]; if((v==='h')===up){ L.s++; L.ok=t; } else { jouer([[0,'buzz']],.005); L.lock=t+900; L.rate=t; } L.n++; this.son(e,L,L.lock>t?1:.3); },
 vue(e,L,t){ const iv=this.paire(e,L)[3]; return {b:`<div class="gros centre">${L.s}</div><p class="centre">${L.rate&&t-L.rate<900?'❌ Raté ! Petite pause…':L.ok&&t-L.ok<400?'✅':'Écart : '+iv.toFixed(2).replace('.',',')+(iv>=2?' demi-tons':' demi-ton')}</p>`,c:`<div class="choix">${bL('h','⬆️ Ça monte',{st:'min-height:110px;font-size:1.3rem'})}${bL('b','⬇️ Ça descend',{st:'min-height:110px;font-size:1.3rem'})}</div>`,d:bL('r','🔁 Réécouter la paire',{cl:'large'})}; }}),
/* 9 — détective */
b9faussenote:ecouteQ({ico:'🔍',nom:'La fausse note',txt:'La mélodie passe deux fois : la 2e fois, une note est fausse. Laquelle ?',n:6,duree:15000,col:4,
 q:()=>'<h2>Quelle note est fausse la 2<sup>e</sup> fois ?</h2>',
 gen(e,i){ const SC=[57,59,60,62,64,65,67,69,71,72,74,76], ins=auPif(['piano','harpe','xylo','flute','violon']); let x=3+hasard(5); const m=[SC[x]]; while(m.length<8){ x=bo(x+auPif([-2,-1,-1,1,1,2]),0,SC.length-1); if(SC[x]!==m.at(-1)) m.push(SC[x]); }
  const p=1+hasard(7), f=[...m], d=[-1,1].filter(k=>!SC.includes(m[p]+k)); f[p]=m[p]+(d.length?auPif(d):1); const ps=i<3?.42:.34, L2=8*ps+1;
  return {c:['1','2','3','4','5','6','7','8'],b:p,l:[...m.map((n,k)=>[k*ps,ins,n,ps*.85,.5]),...f.map((n,k)=>[L2+k*ps,ins,n,ps*.85,.5])],m:f.map((n,k)=>[L2+k*ps,ps*.9,k])}; }}),
/* 10 — élimination */
b9oreille:{ico:'🎯',nom:'L’oreille absolue',txt:'Trois notes pareilles, une un poil fausse : trompe-toi et tu es éliminé',
 init(e){ e.v=actifs(); e.i=0; e.id=hasard(1e9); e.mort=[]; this.tour(e); },
 tour(e){ e.v=e.v.filter(la); if(!e.v.length||actifs().length<2) return terminer(); e.r={}; const c=[100,70,50,35,25,18,12,8,5,3][e.i]??3, f=58+hasard(14), b=hasard(4), ins=e.i%2?'orgue':'pur';
  e.c={b,cents:c,l:[0,1,2,3].map(k=>[k*.85,ins,f+(k===b?(chance(.5)?1:-1)*c/100:0),.6,.5]),m:[0,1,2,3].map(k=>[k*.85,.6,k])}; phase('ecoute',4300); },
 action(e,p,a){ if(S.p!=='q'||!e.v.includes(p)||e.r[p]!==undefined||![0,1,2,3].includes(a.c)) return; e.r[p]=a.c; if(e.v.every(i=>e.r[i]!==undefined||!la(i))) this.res(e); },
 res(e){ const bons=e.v.filter(i=>e.r[i]===e.c.b); e.mort=bons.length?e.v.filter(i=>!bons.includes(i)):[]; if(bons.length) e.v=bons; for(const i of e.v) gagner(i,20); e.fini=e.v.length<=1||e.i>=9; if(e.fini) for(const i of e.v) gagner(i,e.v.length===1?80:40); phase('rep',4000); },
 fin(e){ if(S.p==='ecoute') phase('q',10000); else if(S.p==='q') this.res(e); else if(e.fini) terminer(); else { e.i++; this.tour(e); } },
 b9(e,v){ if(v==='rej'&&e.c&&S.p!=='ecoute') ecouter(e.c.l,e.c.m); },
 vue(e){ const c=e.c; if(!c) return {a:''}; const a=`<p class="centre">Manche ${e.i+1} · encore ${e.v.length} en jeu · écart : ${c.cents} % d’un demi-ton</p>`, ec=S.p==='ecoute', r=S.p==='rep', vivant=e.v.includes(moi), m=e.r[moi];
  if(ec) auto(e.id+':'+S.pas,()=>ecouter(c.l,c.m));
  const bt=LET.slice(0,4).map((x,i)=>`<button data-a='{"c":${i}}' ${ec||r||m!==undefined||!vivant?'disabled style="opacity:1"':''} class="${r&&i===c.b?'bon':m===i?(r?'faux':'sel'):''}">${x}</button>`);
  return {a,b:`<div class="carte centre"><h2>Laquelle n’est pas comme les autres ?</h2>${pastilles(LET.slice(0,4))}</div>`,c:grille(4,bt),
   d:r?`<h2 class="centre">${e.fini?(e.v.length===1?'🏆 '+nom(e.v[0])+' a l’oreille absolue !':'🏆 Survivants : '+e.v.map(nom).join(', ')):e.mort.length?'💀 Éliminé : '+e.mort.map(nom).join(', '):'Tout le monde reste en jeu !'}</h2>`+rej():!vivant?'<h2 class="centre">💀 Éliminé… écoute quand même !</h2>':ec?'<p class="centre">🎧 Écoute…</p>':(m!==undefined?'<p class="centre">Réponse envoyée…</p>':'')+rej()}; }},
/* 11 — création + vote */
b9beat:{ico:'🎛️',nom:'Battle de beats',txt:'Compose ta boucle de batterie, écoutez-les toutes, votez pour la meilleure',
 init(e){ e.id=hasard(1e9); e.b={}; phase('compo',75000); },
 action(e,p,a){ if(S.p==='compo'&&!e.b[p]&&Array.isArray(a.g)&&a.g.length===4&&a.g.every(x=>Number.isInteger(x)&&x>=0&&x<256)&&[0,1,2].includes(a.t)){ e.b[p]={g:a.g.slice(),t:a.t}; if(tous(e.b)) this.ecoute(e); }
  else if(S.p==='vote'&&e.vo[p]===undefined&&Number.isInteger(a.v)&&a.v>=0&&a.v<e.o.length&&e.o[a.v]!==p){ e.vo[p]=a.v; if(tous(e.vo)) this.res(e); } },
 lg:e=>Math.round(16*30000/TEMPOS[e.b[e.o[e.k]].t])+1500,
 ecoute(e){ e.o=melange(Object.keys(e.b).filter(p=>S.j[p])); e.vo={}; if(e.o.length<2){ for(const p of e.o) gagner(p,40); e.seul=1; return phase('res',5000); } e.k=0; phase('ecoute',this.lg(e)); },
 res(e){ e.nv={}; for(const p in e.vo){ const a=e.o[e.vo[p]]; e.nv[a]=(e.nv[a]||0)+1; gagner(a,40); gagner(p,10); } phase('res',8000); },
 fin(e){ if(S.p==='compo') this.ecoute(e); else if(S.p==='ecoute'){ if(++e.k<e.o.length) phase('ecoute',this.lg(e)); else phase('vote',25000); } else if(S.p==='vote') this.res(e); else terminer(); },
 b9(e,v,L){ if(S.p==='compo'&&!e.b[moi]){ L.g??=[0,0,0,0]; L.t??=1;
   if(/^g\d\d$/.test(v)){ const r=+v[1], s=+v[2]; L.g[r]^=1<<s; if(L.g[r]>>s&1) jouer([[0,PISTES[r][0],0,0,.8]],.005); }
   else if(v==='play') jouer(beatSon(L.g,L.t)); else if(v==='vide') L.g=[0,0,0,0];
   else if(v==='pif') L.g=[17|hasard(256)&hasard(256),68|(hasard(256)&hasard(256)&hasard(256)),hasard(256)|85,hasard(256)&hasard(256)&136];
   else if(/^t\d$/.test(v)) L.t=bo(+v[1],0,2); else if(v==='send') agir({g:L.g,t:L.t}); return; }
  if(v==='rej'&&S.p==='ecoute'){ const b=e.b[e.o[e.k]]; if(b) jouer(beatSon(b.g,b.t)); }
  if(/^b\d+$/.test(v)&&(S.p==='vote'||S.p==='res')){ const b=e.b[e.o[+v.slice(1)]]; if(b) jouer(beatSon(b.g,b.t)); } },
 vue(e){ if(S.p==='compo'){ if(e.b[moi]) return {a:'<h2 class="centre">🎛️ Beat envoyé !</h2>',b:`<p class="centre">${Object.keys(e.b).length} sur ${actifs().length} ont fini…</p>`};
   const L=L9(); L.g??=[0,0,0,0]; L.t??=1;
   const lignes=PISTES.map(([k,n,i],r)=>`<div style="display:grid;grid-template-columns:44px repeat(8,minmax(0,1fr));gap:4px;margin-bottom:4px"><span style="display:grid;place-items:center;font-size:1.4rem" title="${n}">${i}</span>${[...Array(8).keys()].map(s=>bL('g'+r+s,'',{lab:n+' temps '+(s+1),st:`padding:0;min-height:44px;${L.g[r]>>s&1?'background:var(--j)':s%2?'':'background:var(--c)'}`})).join('')}</div>`).join('');
   return {a:'<h2 class="centre">🎛️ Compose ta boucle !</h2><p class="centre">Allume les cases : 🥁 grosse caisse, 🪘 caisse claire, ✨ charley, 👏 clap.</p>',b:`<div class="carte">${lignes}</div>`,
    c:`<div class="choix" style="grid-template-columns:repeat(3,1fr)">${TEMPOS.map((x,k)=>bL('t'+k,x+' bpm',{cl:L.t===k?'sel':''})).join('')}</div><div class="choix" style="grid-template-columns:repeat(3,1fr);margin-top:8px">${bL('play','▶️ Écouter')}${bL('pif','🎲 Au pif')}${bL('vide','🗑️ Vider')}</div>`,d:bL('send','✅ Envoyer mon beat',{cl:'large pri'})}; }
  if(S.p==='ecoute'){ const b=e.b[e.o[e.k]]; auto(e.id+':'+S.pas,()=>jouer(beatSon(b.g,b.t))); return {a:`<h2 class="centre">🎧 Beat n°${e.k+1} sur ${e.o.length}</h2>`,b:`<div class="gros centre">🔊</div><p class="centre">${TEMPOS[b.t]} bpm · qui a fait ça ?</p>`,d:rej()}; }
  if(S.p==='vote'){ const m=e.vo[moi]; return {a:'<h2 class="centre">🗳️ Vote pour ton beat préféré</h2><p class="centre">(pas le tien !) 🔊 pour réécouter</p>',b:e.o.map((p,k)=>`<div style="display:grid;grid-template-columns:52px minmax(0,1fr);gap:6px;margin-bottom:6px">${bL('b'+k,'🔊',{st:'padding:0'})}${bA({v:k},'Beat n°'+(k+1)+(p===moi?' (le tien)':''),{off:p===moi||m!==undefined,cl:m===k?'sel':''})}</div>`).join(''),d:m!==undefined?`<p class="centre">${Object.keys(e.vo).length} sur ${actifs().length} ont voté…</p>`:''}; }
  if(e.seul) return {a:'<h2 class="centre">Pas assez de beats pour une battle !</h2>'};
  return {a:'<h2 class="centre">🏆 Résultats</h2>',b:`<div class="carte">${[...e.o.keys()].sort((x,y)=>(e.nv[e.o[y]]||0)-(e.nv[e.o[x]]||0)).map(k=>rang(`${bL('b'+k,'🔊',{st:'padding:4px 10px'})} Beat n°${k+1} : ${nom(e.o[k])}`,(e.nv[e.o[k]]||0)+' 🗳️')).join('')}</div>`}; }},
/* 12 — jeu de rythme */
b9piste:solo({ico:'🌠',nom:'La piste lumineuse',txt:'Les notes tombent : tape pile sur la ligne et la chanson se joue avec toi',aide:'Tape la bonne colonne (ou F, G, H) quand la note touche la ligne blanche !',n:3,min:0,max:200,
 touches:{KeyF:'l0',KeyG:'l1',KeyH:'l2',ArrowLeft:'l0',ArrowDown:'l1',ArrowRight:'l2'},
 tour(e){ const r=rng(e.g); e.bpm=alea(r,90,104)+e.i*8; e.pg=alea(r,0,PROGS.length-1); const d=.36+e.i*.1, l=[]; for(let s=8;s<64;s++) if(r()<(s%2?d*.6:d)) l.push([s,alea(r,0,2)]); e.n=l; },
 duree:e=>Math.round(2100+64*30000/e.bpm+1200),
 dire:s=>'🌠 '+s+' pts',
 tps:(e,s)=>2100+s*30000/e.bpm,
 prep(e,L){ L.h={}; L.f=[]; const pg=PROGS[e.pg]||PROGS[0], ps=30/e.bpm, l=[]; for(let s=0;s<64;s++){ const [b,tri]=pg[Math.floor(s/8)%4], k=s%8; l.push([s*ps,'charley',0,0,.5]); if(k===0||k===4) l.push([s*ps,'kick',0,0,.9]); if(k===2||k===6) l.push([s*ps,'caisse',0,0,.55]);
   if(k===0||k===3||k===4||k===6) l.push([s*ps,'basse',b,ps*1.4,.6]); if(k===0) for(const m of tri) l.push([s*ps,'orgue',m,ps*7.5,.12]); } jouer(l,2.1); },
 touche(e,v,L,t,ok,ev,b){ let k=+String(v).slice(1); if(v==='toile'&&b&&ev){ const r=b.getBoundingClientRect(); k=Math.floor((ev.clientX-r.left)/r.width*3); } else if(v[0]!=='l') return; if(!(k>=0&&k<3)) return; L.f[k]=t;
  let j=-1, dm=171; e.n.forEach(([s,x],q)=>{ if(x!==k||L.h[q]) return; const d=Math.abs(this.tps(e,s)-t); if(d<dm){ dm=d; j=q; } });
  if(j<0){ L.fb=['raté',t]; return; } const pts=dm<70?3:dm<120?2:1; L.h[j]=pts; L.s+=pts; L.fb=[['','Bien','Super','Parfait !'][pts],t]; const pg=PROGS[e.pg]||PROGS[0], tri=pg[Math.floor(e.n[j][0]/8)%4][1]; jouer([[0,'piano',tri[k]+12,.3,.6]],.005); },
 dessin(e){ if(S.p!=='go') return; const cv=$('b9toile'); if(!cv) return; const L=L9(); if(L.t0===undefined) return; const x=cv.getContext('2d'), W=cv.width, H=cv.height, t=performance.now()-L.t0, Y=H-70, V=.26, cw=W/3, o=JEUX.b9piste.solo9;
  x.fillStyle='#0c0a20'; x.fillRect(0,0,W,H); for(let k=0;k<3;k++){ x.fillStyle=k%2?'#17143f':'#110f30'; x.fillRect(k*cw,0,cw,H); const f=L.f?.[k]; if(f!==undefined&&t-f<130){ x.fillStyle=LANE[k]+'44'; x.fillRect(k*cw,0,cw,H); } }
  x.fillStyle='#ffffffdd'; x.fillRect(0,Y-2,W,4);
  e.n.forEach(([s,v],j)=>{ if(L.h?.[j]) return; const T=o.tps(e,s), y=Y-(T-t)*V; if(y<-40||y>H+40) return; x.fillStyle=t>T+170?'#4a4570':LANE[v]; x.beginPath(); if(x.roundRect) x.roundRect(v*cw+10,y-13,cw-20,26,10); else x.rect(v*cw+10,y-13,cw-20,26); x.fill(); });
  if(L.fb&&t-L.fb[1]<450&&L.fb[0]){ x.fillStyle='#fff'; x.font='bold 30px sans-serif'; x.textAlign='center'; x.fillText(L.fb[0],W/2,H/2); } },
 vue:(e,L)=>({b:'<canvas id="b9toile" width="360" height="480" data-b9="toile" style="display:block;width:100%;max-width:400px;margin:auto;border-radius:16px;touch-action:none"></canvas>',c:`<div style="max-width:400px;margin:auto">${grille(3,[0,1,2].map(k=>bL('l'+k,['F','G','H'][k],{st:`background:${LANE[k]};color:#17153a;min-height:70px;touch-action:manipulation`})),'gap:6px')}</div>`,d:`<div class="gros centre">${L.s}</div>`})}),
/* 13 — précision */
b9accordeur:solo({ico:'🎚️',nom:'L’accordeur',txt:'Glisse le curseur jusqu’à ce que ton son soit pile à la hauteur de la note de référence',aide:'Écoute la référence, puis glisse le curseur jusqu’à ce que ton son soit identique.',n:3,min:0,max:2400,mieux:-1,
 tour(e){ const r=rng(e.g); e.f=alea(r,55,69); e.ins=['pur','flute','orgue'][e.i%3]; },
 duree:35000, dire:s=>s===0?'🎯 Pile, parfait !':s<=5?'🎯 Presque parfait : '+s+' centième(s) de demi-ton':'🎚️ Écart : '+s+' centièmes de demi-ton',
 mien:(e,L)=>e.f+(L.v+L.off)/100,
 prep(e,L){ L.off=(chance(.5)?1:-1)*(250+hasard(650)); L.v=0; auto(e.id+':'+S.pas,()=>jouer([[0,e.ins,e.f,1,.5]]),600); },
 touche(e,v,L,t,ok,ev,b){ const mien=e.f+(L.v+L.off)/100;
  if(v==='ref') jouer([[0,e.ins,e.f,1,.5]]); else if(v==='moi') jouer([[0,e.ins,mien,1,.5]]); else if(v==='deux') jouer([[0,e.ins,e.f,.8,.5],[1,e.ins,mien,.8,.5]]);
  else if(v==='v'&&b){ L.v=bo(+b.value||0,-1200,1200); if(t-(L.dt??-1e9)>150){ L.dt=t; jouer([[0,e.ins,e.f+(L.v+L.off)/100,.22,.45]],.01); } }
  else if(v==='ok') ok(Math.abs(L.v+L.off)); },
 bout:(e,L)=>Math.abs((L.v||0)+(L.off||0)),
 vue:(e,L)=>({b:`<div class="carte centre"><p>Grave ⟵ ton son ⟶ aigu</p><input type="range" id="b9curseur" min="-1200" max="1200" step="1" value="0" aria-label="Hauteur de ton son" style="width:100%;accent-color:var(--j);padding:0;margin:18px 0;height:40px"></div>`,c:`<div class="choix" style="grid-template-columns:repeat(3,1fr)">${bL('ref','🔊 Référence')}${bL('moi','🎚️ Mon son')}${bL('deux','🔁 Les deux')}</div>`,d:bL('ok','✅ C’est pareil !',{cl:'large pri'})})}),
/* 14 — bluff */
b9bouchee:{ico:'🙉',nom:'L’oreille bouchée',txt:'Un joueur n’entend que des clics : il bluffe, les autres le démasquent (idéal à 3 et plus)',
 init(e){ e.i=0; e.id=hasard(1e9); e.l=melange(actifs()); e.nb=Math.min(3,e.l.length); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); let tr=e.l[e.i%e.l.length]; if(!la(tr)) tr=auPif(actifs()); e.t=tr; let m;
  do{ m=[...Array(6)].map(()=>57+hasard(20)); }while(Math.abs(m[5]-m[0])<3||m.filter(x=>x===Math.max(...m)).length>1);
  e.m=m; e.ins=melange(INS_T).slice(0,3); e.bi=hasard(3); e.sol=[m[5]>m[0]?0:1,Math.floor(m.indexOf(Math.max(...m))/2),e.bi]; e.a={}; e.vo={}; phase('ecoute',9000); },
 son:(e,clics)=>clics?e.m.map((x,k)=>[k*.5,'pop',0,0,.7]):e.m.map((x,k)=>[k*.5,e.ins[e.bi],x,.42,.55]),
 action(e,p,a){ if(S.p==='q'&&Number.isInteger(a.q)&&a.q>=0&&a.q<3&&Number.isInteger(a.c)&&a.c>=0&&a.c<QT(e)[a.q][1].length){ e.a[p]??=[null,null,null]; e.a[p][a.q]=a.c; if(actifs().every(i=>e.a[i]&&e.a[i].every(x=>x!==null))) phase('vote',35000); }
  else if(S.p==='vote'&&e.vo[p]===undefined&&typeof a.v==='string'&&a.v!==p&&actifs().includes(a.v)){ e.vo[p]=a.v; if(tous(e.vo)) this.res(e); } },
 res(e){ const n={}; for(const p in e.vo) n[e.vo[p]]=(n[e.vo[p]]||0)+1; const mx=Math.max(0,...Object.values(n)); e.pris=mx>0&&n[e.t]===mx&&Object.values(n).filter(x=>x===mx).length===1; e.nv=n;
  for(const p in e.a) if(p!==e.t) e.a[p].forEach((x,j)=>{ if(x===e.sol[j]) gagner(p,15); });
  for(const p in e.vo) if(p!==e.t&&e.vo[p]===e.t) gagner(p,40);
  if(!e.pris) gagner(e.t,100); gagner(e.t,10*Object.keys(e.vo).filter(p=>p!==e.t&&e.vo[p]!==e.t).length); phase('res',7000); },
 fin(e){ if(S.p==='ecoute') phase('q',30000); else if(S.p==='q') phase('vote',35000); else if(S.p==='vote') this.res(e); else if(++e.i<e.nb) this.tour(e); else terminer(); },
 b9(e,v){ if(v==='rej') jouer(this.son(e,moi===e.t&&S.p!=='res')); },
 vue(e){ const a=`<p class="centre">Manche ${e.i+1} sur ${e.nb}</p>`, tr=moi===e.t, Q=QT(e);
  if(S.p==='ecoute'){ auto(e.id+':'+S.pas,()=>jouer(this.son(e,tr)),500); return {a,b:tr?'<div class="carte centre"><div class="gros">🙉</div><h2>C’est toi l’oreille bouchée !</h2><p>Tu n’entends que des clics. Écoute les téléphones des autres et bluffe pour ne pas te faire griller.</p></div>':'<div class="carte centre"><div class="gros">🎧</div><h2>Écoute bien la mélodie…</h2><p>Un joueur n’entend que des clics. Il va bluffer !</p></div>',d:rej()}; }
  if(S.p==='q'){ const m=e.a[moi]||[]; return {a:a+(tr?'<p class="centre">🙉 Tu es l’oreille bouchée : bluffe !</p>':''),b:Q.map(([q,l],j)=>`<div class="carte"><h3 style="margin-top:0">${q}</h3>${grille(l.length===2?2:3,l.map((x,k)=>bA({q:j,c:k},x,{cl:m[j]===k?'sel':''})))}</div>`).join(''),d:(m.length&&m.every(x=>x!==null)?'<p class="centre">✅ Réponses envoyées (tu peux encore changer)</p>':'')+rej()}; }
  const C=QTC(e), tab=S.ordre.filter(p=>e.a[p]).map(p=>rang(nom(p)+(S.p==='res'&&p===e.t?' 🙉':''),e.a[p].map((x,j)=>x===null?'—':C[j][x]+(S.p==='res'&&p!==e.t?(x===e.sol[j]?'✅':'❌'):'')).join(' · '))).join('');
  if(S.p==='vote'){ const m=e.vo[moi]; return {a:a+'<h2 class="centre">🗳️ Qui a l’oreille bouchée ?</h2>',b:`<div class="carte">${tab||'<p>Personne n’a répondu…</p>'}</div>`,c:grille(2,actifs().filter(p=>p!==moi).map(p=>bA({v:p},nom(p),{off:m!==undefined,cl:m===p?'sel':''}))),d:m!==undefined?`<p class="centre">${Object.keys(e.vo).length} sur ${actifs().length} ont voté…</p>`:''}; }
  return {a,b:`<div class="carte centre"><h2>${e.pris?'🎯 Démasqué : ':'😎 Pas grillé : '}${nom(e.t)} 🙉</h2><p>Les bonnes réponses : ${C.map((l,j)=>l[e.sol[j]]).join(' · ')}</p></div><div class="carte">${tab}</div>`,d:rej('🔁 Réécouter la vraie mélodie')}; }},
/* 15 — enchère */
b9pari:{ico:'💸',nom:'Le pari de l’oreille',txt:'Enchéris sur le nombre de notes que tu retiens… puis rejoue-les devant tout le monde',
 init(e){ e.i=0; e.id=hasard(1e9); e.ev={n:0}; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.b={}; e.ord=[]; e.qui=null; e.ok=null; phase('enchere',12000); },
 choisir(e){ const l=e.ord.filter(la); if(!l.length){ e.qui=auPif(actifs()); e.n=4; } else { const mx=Math.max(...l.map(p=>e.b[p])); e.qui=l.find(p=>e.b[p]===mx); e.n=mx; }
  const m=[hasard(6)]; while(m.length<e.n){ const k=hasard(6); if(k!==m.at(-1)) m.push(k); } e.m=m; e.pos=0; phase('ecoute',e.n*450+1600); },
 rate(e){ e.ok=0; for(const i of actifs()) if(i!==e.qui) gagner(i,25); phase('res',4500); },
 action(e,p,a){ if(S.p==='enchere'&&e.b[p]===undefined&&Number.isInteger(a.m)&&a.m>=3&&a.m<=10){ e.b[p]=a.m; e.ord.push(p); if(tous(e.b)) this.choisir(e); }
  else if(S.p==='go'&&p===e.qui&&Number.isInteger(a.k)&&a.k>=0&&a.k<6){ const ok=a.k===e.m[e.pos]; e.ev={n:e.ev.n+1,k:a.k,p,ok}; if(!ok) return this.rate(e); if(++e.pos>=e.n){ e.ok=1; gagner(p,e.n*15); phase('res',4500); } } },
 fin(e){ if(S.p==='enchere') this.choisir(e); else if(S.p==='ecoute') phase('go',e.n*1300+8000); else if(S.p==='go') this.rate(e); else if(++e.i<3) this.tour(e); else terminer(); },
 b9(e,v){ const k=+String(v).slice(1); if(v[0]==='k'&&k>=0&&k<6&&S.p==='go'&&e.qui===moi) note(k); },
 vue(e){ const a=man(e,3); evSon(e,(v,mien)=>{ if(!mien) note(v.k); if(!v.ok) jouer([[.25,'buzz']]); });
  if(S.p==='enchere'){ const m=e.b[moi]; return {a,b:'<h2 class="centre">Combien de notes peux-tu retenir ?</h2><p class="centre">Le plus gros pari relève le défi : réussi = 15 pts par note. Raté = les autres gagnent 25 pts.</p>',c:grille(4,[3,4,5,6,7,8,9,10].map(x=>bA({m:x},x+' notes',{off:m!==undefined,cl:m===x?'sel':''}))),d:`<p class="centre">${e.ord.map(p=>nom(p)+' : '+(+e.b[p])).join(' · ')||'Personne n’a parié…'}</p>`}; }
  const qui=`${nom(e.qui)} a parié <b>${+e.n}</b> notes`;
  if(S.p==='ecoute'){ auto(e.id+':'+S.pas,()=>jouer(melo(e.m))); return {a,b:`<h2 class="centre">${qui} !</h2><div class="gros centre">👂</div><p class="centre">${e.qui===moi?'Retiens bien…':'Écoute aussi, pour vérifier…'}</p>`}; }
  if(S.p==='go'){ const mien=e.qui===moi; return {a,b:`<h2 class="centre">${mien?'À toi : rejoue la mélodie !':qui+'… 🤞'}</h2><div class="carte centre"><p>${e.pos} / ${e.n}</p>${pointsK(e.m.slice(0,e.pos))}</div>`,c:clavier(mien?kA:kL,!mien)}; }
  return {a,b:`<h2 class="centre">${e.ok?'🏆 Réussi ! +'+e.n*15+' pour '+nom(e.qui):'💥 Raté ! Les autres gagnent 25 pts'}</h2><div class="carte centre"><p>La mélodie</p>${pointsK(e.m)}</div>`,d:rej('🔁 Réécouter la mélodie')}; }},
/* 16 — coopération */
b9orchestre:{ico:'🎼',nom:'L’orchestre humain',txt:'Coop : chacun a ses notes, rejouez la mélodie ensemble sans fausse note',
 init(e){ e.i=0; e.id=hasard(1e9); e.ev={n:0}; this.tour(e); },
 tour(e){ const a=actifs(); if(a.length<2) return terminer(); const ks=melange([0,1,2,3,4,5]); e.own={}; for(const p of a) e.own[p]=[]; ks.forEach((k,j)=>e.own[a[j%a.length]].push(k)); a.slice(6).forEach((p,j)=>e.own[p].push(ks[j%6]));
  const n=5+e.i, m=[hasard(6)]; while(m.length<n){ const k=hasard(6); if(k!==m.at(-1)) m.push(k); } e.m=m; e.pos=0; e.err=0; e.ok=null; phase('ecoute',n*500+1800); },
 action(e,p,a){ if(S.p!=='jeu'||!Number.isInteger(a.k)||!e.own[p]?.includes(a.k)) return; const ok=a.k===e.m[e.pos]; e.ev={n:e.ev.n+1,k:a.k,p,ok};
  if(ok){ gagner(p,8); if(++e.pos>=e.m.length){ e.ok=1; for(const i of actifs()) gagner(i,40); phase('res',4500); } } else if(++e.err>=4){ e.ok=0; phase('res',4500); } },
 fin(e){ if(S.p==='ecoute') phase('jeu',40000); else if(S.p==='jeu'){ e.ok=0; phase('res',4500); } else if(++e.i<4) this.tour(e); else terminer(); },
 b9(e,v){ const k=+String(v).slice(1); if(v==='rej'&&e.m) return jouer(melo(e.m,'piano',.5)); if(v[0]==='k'&&k>=0&&k<6&&S.p==='jeu'&&e.own[moi]?.includes(k)) note(k); },
 vue(e){ const a=man(e,4); evSon(e,(v,mien)=>{ if(!mien) note(v.k); if(!v.ok) jouer([[.2,'buzz']]); }); const mes=e.own[moi]||[];
  const leg=`<div class="carte">${S.ordre.filter(p=>e.own[p]).map(p=>rang(nom(p),e.own[p].map(k=>`<span style="color:${TOUCHES[k][2]}">● ${TOUCHES[k][1]}</span>`).join(' '))).join('')}</div>`;
  if(S.p==='ecoute'){ auto(e.id+':'+S.pas,()=>jouer(melo(e.m,'piano',.5))); return {a,b:`<h2 class="centre">🎧 Écoutez la mélodie (${e.m.length} notes)</h2><p class="centre">Retenez qui doit jouer quand !</p>`,c:leg}; }
  if(S.p==='jeu') return {a,b:`<div class="carte centre"><h2>♪ ${e.pos} / ${e.m.length}</h2>${pointsK(e.m.slice(0,e.pos))}<p>Fausses notes : ${'❌'.repeat(e.err)}${'🤍'.repeat(Math.max(0,4-e.err))}</p></div>`,c:mes.length?`<p class="centre">Tes notes :</p>${clavier(kA,false,mes)}`:'<p class="centre">Tu n’as pas de note cette fois, encourage les autres !</p>',d:rej('🔁 Réécouter (sur ton téléphone)')+leg};
  return {a,b:`<h2 class="centre">${e.ok?'🎉 Bravo l’orchestre ! +40 pour tout le monde':'💥 La mélodie s’est effondrée…'}</h2><div class="carte centre">${pointsK(e.m)}</div>`,d:rej('🔁 Réécouter la mélodie')}; }},
/* 17 — accords */
b9combien:ecouteQ({ico:'🎶',nom:'Combien de notes ?',txt:'Plusieurs notes jouées en même temps : combien en entends-tu ?',n:8,duree:12000,col:5,
 q:()=>'<h2>Combien de notes jouées en même temps ?</h2>',
 gen(e,i){ const k=1+hasard(i<3?4:5), gm=i<4?5:3, l=[]; let n=0; while(l.length<k&&n++<800){ const x=48+hasard(37); if(l.every(y=>Math.abs(x-y)>=gm&&Math.abs(x-y)%12!==0)) l.push(x); }
  const ins=i<4?'pur':auPif(['pur','orgue','flute']), ev=[]; for(const t of [0,2.2]) for(const m of l) ev.push([t,ins,m,1.5,.32]); return {c:['1','2','3','4','5'],b:l.length-1,l:ev}; }}),
/* 18 — tri */
b9gamme:solo({ico:'🪜',nom:'Du grave à l’aigu',txt:'Cinq sons cachés : écoute-les et range-les du plus grave au plus aigu',aide:'Touche 🔊 pour écouter, puis ➕ pour ranger du plus GRAVE au plus AIGU.',n:3,min:0,max:200,
 tour(e){ const r=rng(e.g), gap=[3,2,1][e.i]??1; let l, n=0; do{ l=[...Array(5)].map(()=>alea(r,55,79)); }while(n++<2000&&l.some((x,i)=>l.some((y,j)=>i!==j&&Math.abs(x-y)<gap))); e.m=l; },
 duree:45000, dire:s=>'🪜 '+s+' pts',
 prep(e,L){ L.o=[]; },
 touche(e,v,L,t,ok){ const i=+String(v).slice(1); if(v==='eff'){ L.o.pop(); return; } if(!(i>=0&&i<5)) return; jouer([[0,'piano',e.m[i],.5,.6]],.01);
  if(v[0]==='p'&&!L.o.includes(i)){ L.o.push(i); if(L.o.length===5){ const bon=[0,1,2,3,4].sort((a,b)=>e.m[a]-e.m[b]); let n=0; L.o.forEach((x,j)=>{ if(e.m[x]===e.m[bon[j]]) n++; }); ok(n*20+(n===5?Math.floor(Math.max(0,45000-t)/1000):0)); } } },
 vue:(e,L)=>({b:`<div class="carte centre"><p>Grave ⟶ aigu</p><div style="font-size:1.4rem;min-height:1.6em">${L.o.map(i=>LET[i]).join(' → ')||'…'}</div></div>`,c:grille(5,[0,1,2,3,4].map(i=>`<div style="display:grid;gap:6px">${bL('e'+i,'🔊 '+LET[i],{st:'padding:10px 0'})}${bL('p'+i,'➕',{off:L.o.includes(i),st:'padding:10px 0'})}</div>`),'gap:6px'),d:bL('eff','↩️ Enlever le dernier',{cl:'large'})})}),
/* 19 — tour par tour, élimination */
b9chaine:{ico:'⛓️',nom:'La chaîne musicale',txt:'Chacun son tour : rejoue toute la chaîne de notes et ajoute la tienne. Une erreur, dehors !',
 init(e){ e.id=hasard(1e9); e.v=melange(actifs()); e.t=0; e.ch=[]; e.pos=0; e.ev={n:0}; e.info=''; e.gag=null; phase('tour',this.d(e)); },
 d:e=>7000+e.ch.length*1100,
 suivant(e,mort){ const p=e.v[e.t]; if(mort){ e.v.splice(e.t,1); e.info=`💀 ${S.j[p]?.n||'?'} s’est trompé, éliminé !`; } else { e.t++; } e.v=e.v.filter(i=>S.j[i]); if(e.v.length) e.t%=e.v.length; e.pos=0;
  if(e.v.length<=1){ if(e.v[0]){ e.gag=e.v[0]; gagner(e.v[0],100); } return phase('res',5000); } if(e.ch.length>=20){ for(const i of e.v) gagner(i,60); return phase('res',5000); } phase('entre',2200); },
 action(e,p,a){ if(S.p!=='tour'||p!==e.v[e.t]||!Number.isInteger(a.k)||a.k<0||a.k>5) return; const n=e.ev.n+1;
  if(e.pos<e.ch.length){ if(a.k===e.ch[e.pos]){ e.pos++; gagner(p,10); e.ev={n,k:a.k,p,ok:1}; } else { e.ev={n,k:a.k,p,ok:0}; this.suivant(e,true); } }
  else { e.ch.push(a.k); gagner(p,15); e.ev={n,k:a.k,p,ok:1}; e.info=`✅ ${S.j[p]?.n||'?'} a ajouté une note : la chaîne fait ${e.ch.length} notes`; this.suivant(e,false); } },
 fin(e){ if(S.p==='tour'){ e.ev={n:e.ev.n+1,k:0,p:'',ok:0,muet:1}; this.suivant(e,true); } else if(S.p==='entre') phase('tour',this.d(e)); else terminer(); },
 b9(e,v){ const k=+String(v).slice(1); if(v[0]==='k'&&k>=0&&k<6&&S.p==='tour'&&e.v[e.t]===moi) note(k); },
 vue(e){ evSon(e,(v,mien)=>{ if(!mien&&!v.muet) note(v.k); if(!v.ok) jouer([[.2,'buzz']]); }); const qui=e.v[e.t], mien=qui===moi&&S.p==='tour';
  const a=`<p class="centre">⛓️ Chaîne : <b>${e.ch.length}</b> note(s) · en jeu : ${e.v.map(nom).join(', ')}</p>`;
  if(S.p==='res') return {a,b:`<h2 class="centre">${e.gag?'🏆 '+nom(e.gag)+' a la meilleure mémoire !':'🏆 Chaîne de 20 notes, bravo aux survivants !'}</h2><p class="centre">${esc(e.info)}</p>`};
  if(S.p==='entre') return {a,b:`<h2 class="centre">${esc(e.info)}</h2><p class="centre">Au tour de ${nom(qui)}…</p>`};
  return {a,b:`<h2 class="centre">${mien?(e.pos<e.ch.length?'À toi ! Rejoue la chaîne : note '+(e.pos+1)+' sur '+e.ch.length:'Bravo ! Ajoute UNE nouvelle note'):nom(qui)+' joue… ('+e.pos+' / '+e.ch.length+')'}</h2>`,c:clavier(mien?kA:kL,!mien)}; }},
/* 20 — élimination à l'oreille */
b9chaises:{ico:'🪑',nom:'Chaises musicales',txt:'Quand la musique s’arrête, assieds-toi vite ! Le plus lent, ou le trop pressé, est éliminé',
 init(e){ e.id=hasard(1e9); e.v=actifs(); e.i=0; e.out=[]; this.tour(e); },
 tour(e){ e.v=e.v.filter(la); if(e.v.length<=1||actifs().length<2||e.i>=12) return this.bilan(e); e.r={}; e.out=[]; e.g=1+hasard(2e9); e.bpm=112+hasard(30); e.k=2+hasard(3); phase('musique',2000+hasard(2500)); },
 // la musique dure plusieurs petites phases (sans barre de temps) : impossible de deviner quand elle s'arrête
 action(e,p,a){ if(!e.v.includes(p)||e.r[p]!==undefined||a.s!==1) return;
  if(S.p==='musique'){ e.r[p]=-1; return; }
  if(S.p==='stop'){ e.r[p]=Number.isFinite(a.ms)&&a.ms>=0&&a.ms<4000?Math.round(a.ms):Math.max(0,Date.now()-e.ts); if(e.v.every(i=>e.r[i]!==undefined||!la(i))) this.res(e); } },
 res(e){ const ok=e.v.filter(i=>e.r[i]>=0), rate=e.v.filter(i=>!(e.r[i]>=0)); let out=rate.length?rate:[ok.slice().sort((a,b)=>e.r[b]-e.r[a])[0]];
  if(out.length>=e.v.length) out=[]; e.out=out; e.v=e.v.filter(i=>!out.includes(i)); for(const i of e.v) gagner(i,15); phase('res',5000); },
 bilan(e){ if(e.v.length===1) gagner(e.v[0],60); terminer(); },
 fin(e){ if(S.p==='musique'){ if(--e.k>0) phase('musique',2000+hasard(2500)); else { e.ts=Date.now(); phase('stop',3500); } } else if(S.p==='stop') this.res(e); else { e.i++; this.tour(e); } },
 b9(e,v,L){ if(v==='sit'&&S.p==='stop'&&L.t0!==undefined&&!L.env&&e.r[moi]===undefined){ L.env=1; agir({s:1,ms:performance.now()-L.t0}); } },
 vue(e){ const a=`<p class="centre">Manche ${e.i+1} · encore en jeu : ${e.v.map(nom).join(', ')}</p>`, vivant=e.v.includes(moi), m=e.r[moi];
  if(S.p==='res'){ const ok=e.v.concat(e.out).filter(i=>e.r[i]>=0).sort((x,y)=>e.r[x]-e.r[y]);
   return {a,b:`<h2 class="centre">${e.out.length?'💀 Éliminé : '+e.out.map(nom).join(', '):'😅 Tout le monde s’est raté : on rejoue la manche !'}</h2><div class="carte">${ok.map(i=>rang(nom(i),'🪑 '+(+e.r[i])+' ms')).join('')}${e.v.concat(e.out).filter(i=>e.r[i]===-1).map(i=>rang(nom(i),'🙈 trop tôt !')).join('')}${e.v.concat(e.out).filter(i=>e.r[i]===undefined).map(i=>rang(nom(i),'😴 resté debout')).join('')}</div>`}; }
  if(!vivant) return {a,b:'<div class="gros centre">💀</div><h2 class="centre">Tu es éliminé… danse quand même !</h2>'};
  if(S.p==='stop'){ const L=L9(); L.t0??=performance.now(); }
  if(m===-1) return {a,b:'<div class="gros centre">🙈</div><h2 class="centre">Trop tôt ! La musique jouait encore…</h2><p class="centre">Tu seras éliminé à la fin de la manche.</p>'};
  if(m!==undefined) return {a,b:'<div class="gros centre">🪑</div><h2 class="centre">Assis ! Ouf…</h2>'};
  // même écran pendant la musique et après l'arrêt : seules tes oreilles te préviennent
  return {a,b:'<div class="carte centre"><h2>🎶 Danse… et écoute !</h2><p>Dès que la musique s’arrête VRAIMENT, touche le gros bouton. Attention aux fausses pauses : trop tôt, tu es éliminé !</p></div>',
   c:`<button data-a='{"s":1}' data-b9="sit" class="large pri" style="min-height:200px;touch-action:manipulation"><span class="gros">🪑</span><br>Je m’assieds !</button>`}; }}
});

/* =====================================================================
   Commandes : appui immédiat, curseur, clavier, horloge locale, dessin
   ===================================================================== */
// Le son doit être débloqué par un geste (iPhone surtout) : premier toucher n'importe où, et à chaque toucher si le navigateur l'a mis en pause
document.addEventListener('pointerdown',()=>{ if(!robot&&(!AC||AC.state==='suspended')) ac(); },true);
const J9=()=>S?.jeu?.startsWith?.('b9')&&S.p!=='salon'&&S.p!=='bilan'?JEUX[S.jeu]:null;
document.addEventListener('pointerdown',ev=>{ const J=J9(); if(!J) return; ac(); const b=ev.target.closest?.('[data-b9]'); if(!b||b.disabled||!J.b9) return;
 if(b.dataset.a){ try{ J.b9(S.e,b.dataset.b9,L9(),performance.now(),ev,b); }catch{} return; } // le clic enverra l'action : on ne redessine pas sous le doigt
 ev.preventDefault(); try{ J.b9(S.e,b.dataset.b9,L9(),performance.now(),ev,b); }catch{} rendre(); });
document.addEventListener('input',ev=>{ if(ev.target?.id!=='b9curseur') return; const J=J9(); try{ J?.b9?.(S.e,'v',L9(),performance.now(),ev,ev.target); }catch{} });
document.addEventListener('keydown',ev=>{ const J=J9(); if(!J?.touches9||ev.ctrlKey||ev.altKey||ev.metaKey||ev.repeat||ev.target.closest?.('input,textarea,dialog')) return; const v=J.touches9[ev.code]; if(v===undefined) return; ev.preventDefault(); ac(); try{ J.b9(S.e,v,L9(),performance.now()); }catch{} rendre(); });
setInterval(()=>{ const J=J9(); if(!J||robot||!S.j[moi]||!J.solo9||S.p!=='go') return; const L=L9(); if(L.t0===undefined||L.fini||S.e.r?.[moi]!==undefined) return; const t=performance.now()-L.t0;
 if(t>=J.D(S.e)){ J.finir(L,J.solo9.bout?J.solo9.bout(S.e,L,t):(L.s||0)); rendre(); } },60);
// Chaises musicales : la musique est jouée par petits morceaux tant que la phase « musique » dure, et coupée net dès qu'elle s'arrête
const partChaises=e=>{ const r=rng(e.g), ps=30/e.bpm, pg=PROGS[alea(r,0,PROGS.length-1)], l=[], trous=[];
 for(let q=0;q<3;q++) trous.push(alea(r,10+q*24,26+q*24)); // fausses pauses d'environ un demi-temps à un temps
 const lg=alea(r,2,4);
 for(let s=0;s<160;s++){ if(trous.some(x=>s>=x&&s<x+lg)) continue; const [b,tri]=pg[Math.floor(s/8)%4], k=s%8, t=s*ps;
  l.push([t,'charley',0,0,.45]); if(k===0||k===4) l.push([t,'kick',0,0,.9]); if(k===2||k===6) l.push([t,'caisse',0,0,.5]);
  if(k===0||k===3||k===6) l.push([t,'basse',b,ps*1.3,.55]); if(r()<.55) l.push([t,'xylo',tri[alea(r,0,2)]+12+(r()<.3?12:0),ps,.45]); }
 return l; };
let MUS={k:''};
setInterval(()=>{ if(robot) return; const on=S?.jeu==='b9chaises'&&S.p==='musique'&&S.e?.g&&S.e.v?.includes(moi);
 if(!on){ if(MUS.bus){ try{ MUS.bus.gain.cancelScheduledValues(0); MUS.bus.gain.setValueAtTime(0,AC.currentTime); }catch{} MUS.bus=null; } if(S?.jeu!=='b9chaises'||S.p==='salon'||S.p==='bilan') MUS.k=''; return; }
 const A=ac(); if(!A||A.state!=='running') return; const k=S.e.id+':'+S.e.i;
 if(MUS.k!==k){ MUS={k,t0:A.currentTime+.08,n:0,l:partChaises(S.e)}; }
 if(!MUS.bus){ MUS.bus=G(OUT,1); MUS.n=Math.max(MUS.n,MUS.l.findIndex(x=>MUS.t0+x[0]>=A.currentTime)); if(MUS.n<0) MUS.n=MUS.l.length; }
 const hor=A.currentTime+.3, garde=OUT; OUT=MUS.bus;
 try{ while(MUS.n<MUS.l.length&&MUS.t0+MUS.l[MUS.n][0]<hor){ const [t,kk,m,d,v]=MUS.l[MUS.n++], T=Math.max(A.currentTime,MUS.t0+t); try{ if(INS[kk]) INS[kk](hz(m),T,d,v); else PERC[kk](T,v); }catch{} } } finally{ OUT=garde; } },70);
if(!robot) (function boucle(){ requestAnimationFrame(boucle); const J=J9(); if(J?.dessin9) try{ J.dessin9(S.e); }catch{} })();

/* =====================================================================
   Le robot
   ===================================================================== */
Object.assign(CERVEAU,{
 b9aigu:robotQ(.8,.06,1200),
 b9long:robotQ(.8,.06),
 b9faussenote:robotQ(.75,.08,2000),
 b9combien:robotQ(.75,.06),
 b9instru:robotQ(.7,.03,3000),
 b9bips(e,c,t){ if(S.p!=='q'||!libreR(e)) return; c.a??=2500+hasard(5000); if(t>c.a) return {x:String(Math.max(0,e.n+auPif([0,0,0,1,-1,1,-1,2,-2,3])))}; },
 b9oreille(e,c,t){ if(S.p!=='q'||!e.v.includes(moi)||!libreR(e)) return; c.a??=1500+hasard(4000); if(t>c.a) return {c:chance(Math.min(.97,.5+e.c.cents/100))?e.c.b:hasard(4)}; },
 b9accord(e,c,t){ if(S.p!=='q'||!libreR(e)) return; c.a??=1500+hasard(4000); if(t>c.a){ const ok=chance(.78); return {c:ok===e.c.maj?0:1,m:auPif([10,25,25,50])}; } },
 b9fantome:soloR(e=>JEUX.b9fantome.solo9.vise(e)+hasard(400),()=>chance(.15)?5+hasard(30):40+hasard(320)),
 b9rythme:soloR(9000,()=>35+hasard(55)),
 b9monte:soloR(30000,()=>7+hasard(10)),
 b9piste:soloR(e=>JEUX.b9piste.D(e),e=>Math.round(e.n.length*3*(.4+Math.random()*.45))),
 b9accordeur:soloR(14000,()=>3+hasard(90)),
 b9gamme:soloR(16000,()=>chance(.45)?100+hasard(25):20*(1+hasard(4))),
 b9beat(e,c,t){ if(S.p==='compo'&&!e.b[moi]&&t>6000) return {g:[17|(hasard(256)&hasard(256)),68|(hasard(256)&hasard(256)&hasard(256)),hasard(256)|85,hasard(256)&hasard(256)&136],t:hasard(3)};
  if(S.p==='vote'&&e.vo[moi]===undefined&&t>4000){ const l=[...e.o.keys()].filter(k=>e.o[k]!==moi); if(l.length) return {v:auPif(l)}; } },
 b9bouchee(e,c,t){ if(S.p==='q'&&t>2500){ const m=e.a[moi]||[null,null,null], j=m.findIndex(x=>x===null); if(j<0||t<(c.q??0)) return; c.q=t+900+hasard(1500); const n=QT(e)[j][1].length; return {q:j,c:moi!==e.t&&chance(.85)?e.sol[j]:hasard(n)}; }
  if(S.p==='vote'&&e.vo[moi]===undefined&&t>5000){ const l=actifs().filter(p=>p!==moi); if(!l.length) return; if(moi===e.t) return {v:auPif(l)};
   const maj=[0,1,2].map(j=>{ const n={}; for(const p in e.a) if(e.a[p][j]!==null) n[e.a[p][j]]=(n[e.a[p][j]]||0)+1; return +Object.keys(n).sort((a,b)=>n[b]-n[a])[0]; });
   const ecart=p=>(e.a[p]||[null,null,null]).reduce((s,x,j)=>s+(x===null||x!==maj[j]?1:0),0)+Math.random()*1.2; return {v:l.sort((a,b)=>ecart(b)-ecart(a))[0]}; } },
 b9pari(e,c,t){ if(S.p==='enchere'&&e.b[moi]===undefined&&t>1500) return {m:3+hasard(4)}; if(S.p==='go'&&e.qui===moi&&t>1200) return {k:chance(.95-e.n*.015)?e.m[e.pos]:hasard(6)}; },
 b9orchestre(e,c,t){ if(S.p!=='jeu'||!e.own[moi]?.length) return; const k=e.m[e.pos]; if(!e.own[moi].includes(k)) return; if(c.n!==e.ev.n){ c.n=e.ev.n; c.w=t+400+hasard(900); } if(t>c.w) return {k:chance(.92)?k:auPif(e.own[moi])}; },
 b9chaine(e,c,t){ if(S.p!=='tour'||e.v[e.t]!==moi||t<1500) return; if(e.pos<e.ch.length) return {k:chance(.97-e.ch.length*.012)?e.ch[e.pos]:hasard(6)}; return {k:hasard(6)}; },
 b9chaises(e,c,t){ if(!e.v?.includes(moi)||e.r[moi]!==undefined) return; if(S.p==='musique'){ c.f??=chance(.04)?600+hasard(2000):-1; if(c.f>0&&t>c.f) return {s:1}; return; }
  if(S.p==='stop'){ c.ms??=320+hasard(650); if(t>c.ms) return {s:1,ms:c.ms}; } }
});
})();
