/* Pavillon 13 — le son, fabriqué sur place (WebAudio 100 % procédural : aucun fichier, aucune API).
   Exposé en window.PAVSON. Voir C:\projets\pavillon\SON.md pour l'API complète. */
(function(){
'use strict';
const AC=window.AudioContext||window.webkitAudioContext;
const R=Math.random, rnd=(a,b)=>a+R()*(b-a), choix=t=>t[Math.floor(R()*t.length)], clamp=(v,a,b)=>v<a?a:v>b?b:v;
const mtof=m=>440*Math.pow(2,(m-69)/12);

/* ---------- Réglages (gardés dans le navigateur) ---------- */
const REG={vol:.9,on:true,sfx:1,amb:.8,mus:.55,qualite:'haut'};
try{ Object.assign(REG,JSON.parse(localStorage.getItem('pav-son')||'{}')); }catch{}
const garder=()=>{ try{ localStorage.setItem('pav-son',JSON.stringify(REG)); }catch{} };
const MAXV={bas:28,moyen:48,haut:72};

/* ---------- Le moteur (un par contexte : le vrai, ou un contexte hors-ligne pour les tests) ---------- */
let E=null;
function tamponBruit(x,sec,sorte){ const n=Math.floor(x.sampleRate*sec), b=x.createBuffer(1,n,x.sampleRate), d=b.getChannelData(0);
 let b0=0,b1=0,b2=0,b3=0,b4=0,b5=0,b6=0,last=0;
 for(let i=0;i<n;i++){ const w=R()*2-1;
  if(sorte==='rose'){ b0=.99886*b0+w*.0555179; b1=.99332*b1+w*.0750759; b2=.969*b2+w*.153852; b3=.8665*b3+w*.3104856; b4=.55*b4+w*.5329522; b5=-.7616*b5-w*.016898; d[i]=(b0+b1+b2+b3+b4+b5+b6+w*.5362)*.11; b6=w*.115926; }
  else if(sorte==='brun'){ last=(last+.02*w)/1.02; d[i]=last*3.5; }
  else d[i]=w; }
 return b; }
function impulsion(x,sec,dec){ const n=Math.floor(x.sampleRate*sec), b=x.createBuffer(2,n,x.sampleRate);
 for(let c=0;c<2;c++){ const d=b.getChannelData(c); for(let i=0;i<n;i++){ const k=i/n; d[i]=(R()*2-1)*Math.pow(1-k,dec)*(i<x.sampleRate*.08?.5+.5*(R()<.02?1:0):1); } }
 return b; }
function moteur(x,hors){
 const e={x,hors,voix:0,ambL:[],ambNom:null,musL:[],musNom:null,bouL:[],peur:0,folie:0,coeurT:0,respT:0,chuchT:0,rireT:0,minuteur:null};
 const G=v=>{ const g=x.createGain(); g.gain.value=v; return g; };
 e.comp=x.createDynamicsCompressor(); e.comp.threshold.value=-12; e.comp.knee.value=10; e.comp.ratio.value=5; e.comp.attack.value=.003; e.comp.release.value=.25;
 e.etouf=x.createBiquadFilter(); e.etouf.type='lowpass'; e.etouf.frequency.value=20000; e.etouf.Q.value=.5;
 e.maitre=G(REG.on?REG.vol:0); e.maitre.connect(e.etouf); e.etouf.connect(e.comp); e.comp.connect(x.destination);
 e.sfx=G(REG.sfx); e.sfx.connect(e.maitre); e.ambB=G(REG.amb); e.ambB.connect(e.maitre); e.musB=G(REG.mus); e.musB.connect(e.maitre);
 e.rev=x.createConvolver(); e.rev.buffer=impulsion(x,3.2,2.6); e.revIn=G(1); e.revG=G(REG.qualite==='bas'?0:.5); e.revIn.connect(e.rev); e.rev.connect(e.revG); e.revG.connect(e.maitre);
 e.blanc=tamponBruit(x,2.5,'blanc'); e.rose=tamponBruit(x,2.5,'rose'); e.brun=tamponBruit(x,2.5,'brun');
 e.acou=x.createOscillator(); e.acou.frequency.value=4100; e.acouG=G(0); e.acou.connect(e.acouG); e.acouG.connect(e.maitre); e.acou.start();
 return e; }
const now=()=>E.x.currentTime;

/* ---------- Briques de base ---------- */
function gn(v,d){ const g=E.x.createGain(); g.gain.value=v; if(d) g.connect(d); return g; }
function env(p,t,a,d,v){ v=Math.max(2e-4,v); p.setValueAtTime(1e-4,t); p.linearRampToValueAtTime(v,t+a); p.exponentialRampToValueAtTime(1e-4,t+a+Math.max(.005,d)); }
function filtre(type,f,q){ const fl=E.x.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q??1; return fl; }
function source(buf,t,dur){ const s=E.x.createBufferSource(); s.buffer=buf||E.blanc; s.loop=true; s.start(t,R()*1.8); if(dur!=null) s.stop(t+dur+.15); return s; }
function bruit(d,t,dur,f,q,v,type='lowpass',o={}){ const a=o.a||.004, s=source(o.buf,t,dur+a), fl=filtre(type,f,q), g=E.x.createGain();
 if(o.f1){ fl.frequency.setValueAtTime(f,t); fl.frequency.exponentialRampToValueAtTime(Math.max(20,o.f1),t+a+dur); }
 env(g.gain,t,a,dur,v); s.connect(fl); fl.connect(g); g.connect(d); return {s,fl,g}; }
function osc(d,t,dur,f0,f1,type,v,a=.005,o={}){ const x=E.x, n=x.createOscillator(), g=x.createGain(); n.type=type||'sine';
 n.frequency.setValueAtTime(Math.max(1,f0),t); if(f1!==f0) n.frequency.exponentialRampToValueAtTime(Math.max(1,f1),t+a+dur); if(o.dt) n.detune.value=o.dt;
 env(g.gain,t,a,dur,v); n.connect(g); g.connect(o.fl||d); n.start(t); n.stop(t+a+dur+.1); return {n,g}; }
function metal(d,t,f,rat,dec,v,a=.002){ rat.forEach((r,i)=>osc(d,t,dec[Math.min(i,dec.length-1)],f*r,f*r*.998,'sine',v/(1+i*.5),a)); }
const COURBES={};
function disto(k){ const ws=E.x.createWaveShaper(); if(!COURBES[k]){ const n=1024,c=new Float32Array(n); for(let i=0;i<n;i++){ const z=i*2/n-1; c[i]=(1+k)*z/(1+k*Math.abs(z)); } COURBES[k]=c; } ws.curve=COURBES[k]; ws.oversample='2x'; return ws; }
/* grincement (frottement collé-glissé : scie dont la hauteur tremble + hachage) */
function grince(d,t,dur,f,v,o={}){ const x=E.x, n=x.createOscillator(); n.type='sawtooth'; const N=48, c=new Float32Array(N); let ph=R()*6;
 for(let i=0;i<N;i++){ ph+=.35+R()*.5; c[i]=Math.max(30,f*(1+.22*Math.sin(ph)+(o.monte||0)*i/N)+(R()-.5)*f*.12); }
 n.frequency.setValueCurveAtTime(c,t,dur);
 const fl=filtre('bandpass',f*2.4,2.5), am=gn(.5), l=x.createOscillator(); l.type='square'; l.frequency.setValueAtTime(rnd(18,34),t); l.frequency.linearRampToValueAtTime(rnd(30,55),t+dur);
 const lg=gn(.5); l.connect(lg); lg.connect(am.gain); const g=x.createGain(); env(g.gain,t,.04,dur,v);
 n.connect(fl); fl.connect(am); am.connect(g); g.connect(d); n.start(t); n.stop(t+dur+.1); l.start(t); l.stop(t+dur+.1); }
/* voix par formants (scie -> 3 passe-bandes) : babil, rires, cris, grognements, choeurs */
const VOY={a:[730,1090,2440],e:[530,1840,2480],i:[270,2290,3010],o:[570,840,2410],u:[300,870,2240]};
function voix(d,t,dur,o={}){ const x=E.x, k=o.k||1, f0=o.f0||120, f1=o.f1||f0, voy=o.voy||['a'];
 const so=x.createOscillator(); so.type=o.onde||'sawtooth'; so.frequency.setValueAtTime(f0,t); if(o.f2){ so.frequency.exponentialRampToValueAtTime(o.f2,t+dur*.4); } so.frequency.exponentialRampToValueAtTime(f1,t+dur);
 if(o.vib){ const l=x.createOscillator(); l.frequency.value=o.vibF||5.5; const lg=gn(f0*o.vib); l.connect(lg); lg.connect(so.frequency); l.start(t); l.stop(t+dur+.2); }
 const pre=gn(1); so.connect(pre);
 if(o.souffle){ const s=source(E.rose,t,dur), sg=gn(o.souffle); s.connect(sg); sg.connect(pre); }
 let sortie=x.createGain(); env(sortie.gain,t,o.a||.03,dur,o.v??.3);
 let fin=sortie; if(o.syl){ const n=Math.max(8,Math.ceil(dur*60)), c=new Float32Array(n), nb=Math.max(1,Math.round(dur*o.syl)), amp=[]; for(let i=0;i<=nb;i++) amp.push(R()<.15?.05:rnd(.5,1));
  for(let i=0;i<n;i++){ const p=i/n*nb, s=Math.floor(p); c[i]=Math.max(.001,Math.pow(Math.sin(Math.PI*(p-s)),1.5)*amp[s]); }
  const am=x.createGain(); am.gain.setValueCurveAtTime(c,t,dur); sortie.connect(am); fin=am; }
 if(o.disto){ const w=disto(o.disto); fin.connect(w); fin=w; }
 fin.connect(d);
 const pv=dur/voy.length;
 [0,1,2].forEach(j=>{ const fl=filtre('bandpass',VOY[voy[0]][j]*k,o.q||(j?11:7)); voy.forEach((vv,i)=>{ if(i) fl.frequency.setTargetAtTime(VOY[vv][j]*k,t+i*pv,.025); }); const fg=gn([1.6,1,.6][j]); pre.connect(fl); fl.connect(fg); fg.connect(sortie); });
 so.start(t); so.stop(t+dur+.2); return dur; }

/* ---------- Instruments (pour les énigmes musicales) ---------- */
const NOMS_FR=['do','do#','ré','ré#','mi','fa','fa#','sol','sol#','la','la#','si'];
function note(n){ if(n==null) return null; if(typeof n==='number') return n>0?n:null; const s=String(n).trim().toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');
 if(!s||s==='-'||s==='_'||s==='.') return null;
 let m=s.match(/^(do|re|mi|fa|sol|la|si)([#b]?)(-?\d)$/); const PCF={do:0,re:2,mi:4,fa:5,sol:7,la:9,si:11}, PCE={c:0,d:2,e:4,f:5,g:7,a:9,b:11};
 if(m) return (+m[3]+1)*12+PCF[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0);
 m=s.match(/^([a-g])([#b]?)(-?\d)$/); if(m) return (+m[3]+1)*12+PCE[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0);
 const v=parseFloat(s); return isFinite(v)&&v>0?v:null; }
const nomNote=m=>NOMS_FR[((m%12)+12)%12]+(Math.floor(m/12)-1);
function noteBoite(d,t,m,v=.2){ const f=mtof(m), dt=Math.sin(t*1.3)*9; osc(d,t,1.8,f,f,'sine',v,.003,{dt}); osc(d,t,.5,f*2,f*2,'sine',v*.3,.002,{dt}); osc(d,t,.18,f*5.4,f*5.4,'sine',v*.12,.001); osc(d,t,.07,f*8.9,f*8.9,'sine',v*.06,.001); bruit(d,t,.012,f*6,2,v*.15,'bandpass'); }
function notePiano(d,t,m,v=.25,dur=2.4){ const f=mtof(m), B=.0004; [1,.5,.32,.2,.12,.08].forEach((a,i)=>{ const h=i+1, fh=f*h*Math.sqrt(1+B*h*h); osc(d,t,dur/(1+i*.7),fh,fh*.999,i?'sine':'triangle',v*a,.004,{dt:(R()-.5)*4}); }); bruit(d,t,.03,Math.min(8000,f*4),1,v*.25,'lowpass'); }
function noteCloche(d,t,m,v=.2){ const f=mtof(m); metal(d,t,f,[.5,1,1.19,1.56,2,2.51,3.01],[4,3,2.5,2,1.5,1,.8],v); }
function noteOrgue(d,t,m,v=.08,dur=2){ const f=mtof(m); [1,2,3,4].forEach((h,i)=>osc(d,t,dur,f*h,f*h,'sine',v/(1+i),.08)); }
const INSTR={boite:noteBoite,piano:notePiano,cloche:noteCloche,orgue:noteOrgue};
const MEL_BOITE=['mi5','sol5','do6','si5','la5','sol5','fa5','mi5','re5','mi5','fa5','re5','do5','-','sol4','-','mi5','sol5','do6','re6','mi6','re6','do6','si5','la5','si5','do6','sol5','mi5','-','-','-'];

/* ---------- Le catalogue des sons (t = départ, d = nœud de sortie, o = options). Chaque son rend sa durée. ---------- */
const S={};
/* Pas : o.sol = lino | carrelage | bois | beton | eau ; o.course = vrai pour courir */
S.pas=(t,d,o)=>{ const c=o.course?1:0, v=(c?1:.6)*rnd(.8,1.1), k=rnd(.9,1.12);
 switch(o.sol){
  case 'lino': bruit(d,t,.06,1000*k,.7,v*.5); osc(d,t,.06,150*k,70,'sine',v*.45); if(R()<.2+c*.35) osc(d,t+.02,.05,rnd(2200,3200),rnd(1800,2600),'sine',v*.05,.01); return .2;
  case 'carrelage': bruit(d,t,.03,2800*k,1.4,v*.9,'bandpass'); osc(d,t,.04,420*k,260,'triangle',v*.3); bruit(d,t+.01,.1,5200,.7,v*.07,'highpass'); return .25;
  case 'bois': osc(d,t,.12,120*k,60,'sine',v*.7); bruit(d,t,.08,600*k,1,v*.45); if(R()<.3) grince(d,t+.03,.25,rnd(380,520),v*.08); return .35;
  case 'eau': bruit(d,t,.18,700,1.2,v*.9,'bandpass',{f1:2600}); for(let i=0;i<3;i++) osc(d,t+.03+i*.04*R(),.05,rnd(300,600),rnd(900,1800),'sine',v*.1,.004); bruit(d,t,.06,300,1,v*.35); return .3;
  default: osc(d,t,.1,90*k,40,'sine',v*.6); bruit(d,t,.06,1500*k,.9,v*.6,'bandpass'); bruit(d,t+.01,.08,3500,.6,v*.1,'highpass'); return .2; } };
S.porte_grince=(t,d)=>{ bruit(d,t,.04,2500,2,.4,'bandpass'); grince(d,t+.05,1.5,rnd(150,240),.3,{monte:.25}); grince(d,t+.5,.8,rnd(320,420),.12); osc(d,t+.05,1.2,95,80,'sine',.12,.2); return 1.8; };
S.porte_claque=(t,d)=>{ osc(d,t,.5,72,30,'sine',1); bruit(d,t,.3,900,.8,.9); bruit(d,t,.07,2500,1,.4,'bandpass'); for(let i=0;i<4;i++) bruit(d,t+.12+i*rnd(.04,.08),.03,rnd(1500,3000),3,.15,'bandpass'); return 1.4; };
S.porte_verrouillee=(t,d)=>{ for(let i=0;i<3;i++){ const q=t+i*rnd(.11,.16); bruit(d,q,.035,3000,4,.6,'bandpass'); metal(d,q,rnd(1600,2000),[1,2.4],[.08,.05],.06); osc(d,q+.01,.08,130,70,'sine',.4); } return .7; };
S.porte_metal=(t,d)=>{ const f=rnd(130,180); metal(d,t,f,[1,2.32,4.25,6.63,9.38],[2.4,1.7,1.2,.8,.5],.3); bruit(d,t,.25,1300,.7,.8); osc(d,t,.6,62,32,'sine',.8); bruit(d,t+.02,.6,2200,6,.08,'bandpass',{f1:1400}); return 2.8; };
S.casier_ouvrir=(t,d)=>{ bruit(d,t,.02,4000,2,.5,'bandpass'); osc(d,t,.02,1200,900,'square',.06); grince(d,t+.05,.35,rnd(500,650),.1); metal(d,t+.08,rnd(280,340),[1,1.83,2.9],[.5,.35,.2],.12); bruit(d,t+.05,.3,700,1,.15); return .9; };
S.casier_fermer=(t,d)=>{ metal(d,t,rnd(240,290),[1,1.83,2.9,4.1],[.7,.5,.3,.2],.25); bruit(d,t,.15,1600,.8,.8); osc(d,t,.2,95,40,'sine',.6); for(let i=0;i<2;i++) bruit(d,t+.12+i*.07,.02,3500,3,.2,'bandpass'); return 1; };
S.interrupteur=(t,d)=>{ bruit(d,t,.012,3200,1,.7,'highpass'); osc(d,t,.01,2500,800,'square',.12); bruit(d,t+.035,.01,2200,1,.3,'highpass'); return .12; };
S.neon=(t,d,o)=>{ const x=E.x, dur=o.duree||1.6, n=x.createOscillator(); n.type='sawtooth'; n.frequency.value=100; const fl=filtre('bandpass',1100,.9), gate=x.createGain(), N=64, c=new Float32Array(N);
 for(let i=0;i<N;i++) c[i]=R()<.55?rnd(.4,1):.0; c[N-1]=0; gate.gain.setValueCurveAtTime(c,t,dur); const g=gn(.22); n.connect(fl); fl.connect(gate); gate.connect(g); g.connect(d); n.start(t); n.stop(t+dur+.1);
 for(let i=0;i<5;i++) bruit(d,t+R()*dur,.01,6500,1,.25,'highpass'); osc(d,t,dur,120,120,'sine',.03,.05); return dur+.1; };
S.lumiere_claque=(t,d)=>{ bruit(d,t,.05,3500,.7,1); osc(d,t,.08,320,60,'sine',.5); for(let i=0;i<10;i++) osc(d,t+.02+R()*.25,rnd(.08,.4),rnd(3000,8500),rnd(2800,8000),'sine',.03,.001); bruit(d,t+.03,.2,6000,1,.12,'highpass'); return 1; };
S.generateur=(t,d)=>{ const x=E.x;
 for(let i=0;i<3;i++){ const q=t+i*.48; bruit(d,q,.25,400,1.5,.5,'bandpass',{f1:1300}); osc(d,q,.28,48,92,'sawtooth',.1); }
 const q=t+1.55, n=x.createOscillator(); n.type='sawtooth'; n.frequency.setValueAtTime(22,q); n.frequency.exponentialRampToValueAtTime(48,q+.9); n.frequency.setValueAtTime(48,q+3.4); n.frequency.exponentialRampToValueAtTime(40,q+4);
 const fl=filtre('lowpass',380,2), am=gn(.55), l=x.createOscillator(); l.frequency.value=24; const lg=gn(.45); l.connect(lg); lg.connect(am.gain); const g=x.createGain();
 g.gain.setValueAtTime(1e-4,q); g.gain.linearRampToValueAtTime(.45,q+.5); g.gain.setValueAtTime(.45,q+3.2); g.gain.exponentialRampToValueAtTime(1e-4,q+4.2);
 n.connect(fl); fl.connect(am); am.connect(g); g.connect(d); n.start(q); n.stop(q+4.3); l.start(q); l.stop(q+4.3); bruit(d,q,.2,200,1,.6); return 6; };
S.chaudiere=(t,d)=>{ bruit(d,t,.9,180,1,.8,'lowpass',{f1:1600,a:.15}); osc(d,t,1,38,62,'sine',.6,.1); bruit(d,t+.6,3,260,.8,.45,'lowpass',{buf:E.brun,a:.6}); metal(d,t+.45,rnd(800,1000),[1,2.6,4.3],[.9,.6,.4],.08); metal(d,t+1.6,rnd(500,640),[1,2.6],[.7,.4],.05); return 4.2; };
S.vanne=(t,d)=>{ grince(d,t,1.2,rnd(600,780),.12); for(let i=0;i<7;i++) bruit(d,t+i*.16,.02,2600,4,.2,'bandpass'); bruit(d,t+.9,1.5,3200,.7,.35,'highpass',{a:.1}); osc(d,t+.9,.4,70,50,'sine',.2); return 2.6; };
S.goutte=(t,d)=>{ const f=rnd(700,1100); osc(d,t,.045,f,f*rnd(1.8,2.6),'sine',.35,.002); osc(d,t+.11,.03,f*1.3,f*2.6,'sine',.06,.002); return .5; };
S.vent=(t,d,o)=>{ const dur=o.duree||4, s=source(E.rose,t,dur), fl=filtre('bandpass',400,2.8), c=new Float32Array(16); for(let i=0;i<16;i++) c[i]=rnd(260,1100); fl.frequency.setValueCurveAtTime(c,t,dur);
 const g=E.x.createGain(); g.gain.setValueAtTime(1e-4,t); g.gain.linearRampToValueAtTime(.9,t+dur*.35); g.gain.exponentialRampToValueAtTime(1e-4,t+dur); s.connect(fl); fl.connect(g); g.connect(d);
 osc(d,t+dur*.2,dur*.6,rnd(650,800),rnd(850,1000),'sine',.02,dur*.2); return dur+.2; };
S.tictac=(t,d,o)=>{ const n=o.n||2; for(let i=0;i<n;i++){ const q=t+i*.5, h=i%2?3300:4600; bruit(d,q,.012,h,6,.7,'bandpass'); osc(d,q,.01,h*.7,h*.7,'sine',.05,.001); } return n*.5; };
S.tic=(t,d,o)=>{ const h=o.tac?3300:4600; bruit(d,t,.012,h,6,.7,'bandpass'); osc(d,t,.01,h*.7,h*.7,'sine',.05,.001); return .1; };
S.boite_musique=(t,d,o)=>melodie(d,t,o.notes||MEL_BOITE,{instrument:'boite',tempo:o.tempo||.36,vol:1});
S.piano=(t,d,o)=>{ const m=note(o.note??'la4')||69; notePiano(d,t,m,.3,o.duree||2.4); return o.duree||2.4; };
S.note=(t,d,o)=>{ const m=note(o.note??'la4')||69, f=INSTR[o.instrument||'boite']||noteBoite; f(d,t,m,.25); return 2; };
S.telephone=(t,d,o)=>{ const x=E.x, n=o.n||2; for(let r=0;r<n;r++){ const q=t+r*2, g=x.createGain(); g.gain.value=0; const am=x.createOscillator(); am.type='square'; am.frequency.value=20; const ag=gn(.5); am.connect(ag); ag.connect(g.gain); g.gain.setValueAtTime(.5,q); g.gain.setValueAtTime(0,q+1.2);
  const fl=filtre('bandpass',1500,1.2); g.connect(fl); fl.connect(d); [1250,1660,2500,3320].forEach((f,i)=>{ const s=x.createOscillator(); s.frequency.value=f*rnd(.995,1.005); const sg=gn(.2/(1+i)); s.connect(sg); sg.connect(g); s.start(q); s.stop(q+1.35); });
  am.start(q); am.stop(q+1.2); } return n*2; };
S.voix=(t,d,o)=>{ const dur=o.duree||2, gr=o.grave?.7:1; voix(d,t,dur,{f0:115*gr*rnd(.95,1.05),f1:95*gr,voy:Array.from({length:Math.ceil(dur*7)},()=>choix('aeiou')),syl:5.5,vib:.03,souffle:.15,v:o.deforme?1.1:1.4,disto:o.deforme?6:0,q:9}); return dur; };
S.radio=(t,d,o)=>{ const x=E.x, dur=o.duree||3, s=source(E.blanc,t,dur), fl=filtre('bandpass',1800,.8), g=x.createGain(), N=80, c=new Float32Array(N); for(let i=0;i<N;i++) c[i]=R()<.12?rnd(.6,1):rnd(.12,.3); c[N-1]=0; g.gain.setValueCurveAtTime(c,t,dur);
 s.connect(fl); fl.connect(g); const gg=gn(.35); g.connect(gg); gg.connect(d);
 const sw=x.createOscillator(); sw.frequency.setValueCurveAtTime(new Float32Array([1500,700,2200,1200,900]),t,dur*.4); const sg=x.createGain(); env(sg.gain,t,.05,dur*.4,.04); sw.connect(sg); sg.connect(d); sw.start(t); sw.stop(t+dur*.45);
 if(o.voix!==false){ const b=filtre('bandpass',1100,1.4), bg=gn(1); b.connect(bg); bg.connect(d); S.voix(t+dur*.25,b,{duree:dur*.6,deforme:true,grave:o.grave}); } return dur+.2; };
S.machine_ecrire=(t,d,o)=>{ const n=o.n||10; let q=t; for(let i=0;i<n;i++){ bruit(d,q,.03,2100,2,.8,'bandpass'); osc(d,q,.03,190,90,'square',.12); metal(d,q+.005,rnd(2800,3400),[1],[.04],.05); q+=rnd(.08,.22); }
 metal(d,q+.1,2600,[1,2.7],[1.2,.6],.18); bruit(d,q+.25,.35,1800,3,.3,'bandpass',{f1:900}); return q-t+.9; };
S.digicode=(t,d,o)=>{ const L=[697,770,852,941], C=[1209,1336,1477], k=(o.n??Math.floor(R()*10))%12; osc(d,t,.09,L[k%4],L[k%4],'sine',.18,.004); osc(d,t,.09,C[k%3],C[k%3],'sine',.15,.004); return .15; };
S.digicode_bon=(t,d)=>{ [880,1175,1568].forEach((f,i)=>osc(d,t+i*.1,.09,f,f,'sine',.2,.004)); osc(d,t+.32,.3,2093,2093,'sine',.12,.004); bruit(d,t+.35,.03,3000,2,.3,'bandpass'); return .8; };
S.digicode_faux=(t,d)=>{ osc(d,t,.18,190,180,'square',.12); osc(d,t+.26,.3,160,150,'square',.12); return .7; };
S.cadenas=(t,d)=>{ bruit(d,t,.01,5000,1,.8,'highpass'); metal(d,t,rnd(2000,2400),[1,2.4,4.1],[.15,.1,.06],.12); osc(d,t+.09,.04,620,300,'square',.06); bruit(d,t+.09,.05,1500,2,.4,'bandpass'); return .45; };
S.coffre=(t,d)=>{ for(const q of [0,.22,.4]){ osc(d,t+q,.1,110,55,'sine',.6); bruit(d,t+q,.05,1200,2,.5,'bandpass'); } bruit(d,t+.5,.4,900,3,.25,'bandpass',{f1:380}); grince(d,t+.75,1,rnd(110,150),.18); [60,67,72,76].forEach((m,i)=>osc(d,t+1.1+i*.07,1.4,mtof(m),mtof(m),'sine',.05,.02)); return 2.6; };
S.ramasse=(t,d)=>{ bruit(d,t,.08,2600,1,.35,'highpass'); osc(d,t+.03,.3,1320,1320,'sine',.12,.004); osc(d,t+.09,.35,1980,1980,'sine',.08,.004); return .5; };
S.papier=(t,d)=>{ const n=5+Math.floor(R()*3); for(let i=0;i<n;i++) bruit(d,t+i*rnd(.04,.09),rnd(.02,.07),rnd(2500,6000),.8,rnd(.25,.6),'bandpass'); return .6; };
S.cassette=(t,d,o)=>{ const dur=o.duree||2.5; osc(d,t,.03,220,80,'square',.15); bruit(d,t,.04,1200,2,.6,'bandpass'); osc(d,t+.05,dur,118,120,'sawtooth',.02,.1);
 bruit(d,t+.05,dur,5200,.6,.06,'highpass',{a:.1}); if(o.voix) S.voix(t+.4,d,{duree:dur-.5,grave:o.grave}); osc(d,t+dur+.05,.03,200,90,'square',.12); return dur+.3; };
S.coeur=(t,d,o)=>{ const p=clamp(o.peur??.5,0,1), v=.55+.45*p; osc(d,t,.12,62,38,'sine',v); bruit(d,t,.1,130,1,v*.6); osc(d,t+.24-.06*p,.14,54,34,'sine',v*.7); return .5; };
S.respiration=(t,d,o)=>{ const p=clamp(o.peur??.3,0,1), di=1.1-.55*p, de=.9-.4*p; bruit(d,t,di,900,1.2,.4+.2*p,'bandpass',{f1:1500,a:di*.6,buf:E.rose}); bruit(d,t+di+.05,de,650,1.2,.35+.2*p,'bandpass',{f1:380,a:.08,buf:E.rose}); return di+de+.2; };
S.chuchotements=(t,d,o)=>{ const x=E.x, dur=o.duree||2.6; for(let v=0;v<2;v++){ const q=t+v*rnd(.1,.6), du=dur*rnd(.6,.9), s=source(E.rose,q,du), pre=gn(1), out=x.createGain(); s.connect(pre);
  let dest=out; if(!o.pos&&x.createStereoPanner){ const p=x.createStereoPanner(); p.pan.setValueAtTime(rnd(-1,1),q); p.pan.linearRampToValueAtTime(rnd(-1,1),q+du); out.connect(p); p.connect(d); } else out.connect(d);
  const nb=Math.ceil(du*7), N=Math.max(8,Math.ceil(du*60)), c=new Float32Array(N); for(let i=0;i<N;i++){ const p=i/N*nb; c[i]=Math.max(.001,Math.pow(Math.sin(Math.PI*(p%1)),2)*(Math.floor(p)%5===4?.05:1)); }
  const am=x.createGain(); am.gain.setValueCurveAtTime(c,q,du); pre.connect(am);
  [0,1,2].forEach(j=>{ const fl=filtre('bandpass',VOY.e[j]*1.1,6); for(let i=1;i<nb;i++) fl.frequency.setTargetAtTime(VOY[choix('aeiou')][j]*1.1,q+i*du/nb,.02); const fg=gn([1.2,1.4,1][j]); am.connect(fl); fl.connect(fg); fg.connect(out); });
  env(out.gain,q,.3,du,.9); } return dur+.4; };
S.rire_enfant=(t,d,o)=>{ const n=o.n||5+Math.floor(R()*3), k=1.45; let q=t; const f=rnd(360,440);
 for(let i=0;i<n;i++){ bruit(d,q,.05,2200,1,.1,'bandpass',{buf:E.rose}); voix(d,q+.04,.11,{f0:f*(1-i*.025),f1:f*(.92-i*.025),voy:[i%2?'e':'i'],k,v:.5,a:.01,souffle:.1}); q+=rnd(.15,.19); }
 return q-t+.4; };
S.cri=(t,d,o)=>{ const x=E.x; osc(d,t,1,55,26,'sine',1); bruit(d,t,1.1,1500,.7,.7,'highpass'); bruit(d,t,.25,600,1,.9);
 const w=disto(30), wg=gn(.35); w.connect(wg); wg.connect(d); const f=rnd(850,1050); [1,1.33,1.71].forEach(r=>voix(w,t,1.6,{f0:f*r,f2:f*r*1.25,f1:f*r*.55,voy:['a','a','e','a'],k:1.5,v:.5,a:.02,vib:.04,vibF:9}));
 metal(d,t,220,[1,2.76,5.4,8.93],[2.4,1.6,1,.6],.25); [1760,1864,1975,2093].forEach(fr=>osc(d,t,1.6,fr,fr*.94,'sawtooth',.03,.02)); return 2.6; };
S.pas_docteur=(t,d)=>{ osc(d,t,.25,56,28,'sine',1); bruit(d,t,.2,300,1,.8); bruit(d,t+.12,.55,950,1.2,.3,'bandpass',{f1:480,a:.15}); if(R()<.5) metal(d,t+.05,rnd(3800,4600),[1,1.5],[.12,.08],.04); return 1; };
S.grognement=(t,d)=>{ const x=E.x, dur=rnd(1.3,1.9), tr=gn(.6), l=x.createOscillator(); l.frequency.value=rnd(8,11); const lg=gn(.4); l.connect(lg); lg.connect(tr.gain); l.start(t); l.stop(t+dur+.2);
 const w=disto(8); w.connect(tr); tr.connect(d); voix(w,t,dur,{f0:rnd(60,70),f2:78,f1:46,voy:['o','u','a','o'],v:.7,a:.2,souffle:.6,q:5}); bruit(d,t,dur,380,1,.25,'lowpass',{a:.25,buf:E.brun}); return dur+.3; };
S.scalpel=(t,d)=>{ bruit(d,t,.7,rnd(4000,5000),12,.9,'bandpass',{f1:rnd(2800,6500),a:.05}); metal(d,t+.02,rnd(3000,3400),[1,1.51,2.72],[.8,.5,.3],.05); bruit(d,t+.75,.35,rnd(5000,6000),12,.6,'bandpass',{f1:3000}); return 1.3; };
S.souffle=(t,d,o)=>{ const x=E.x, dur=o.duree||5, s=source(E.brun,t,dur+1), fl=filtre('lowpass',60,1.5), g=x.createGain();
 fl.frequency.setValueAtTime(60,t); fl.frequency.exponentialRampToValueAtTime(1100,t+dur); g.gain.setValueAtTime(1e-4,t); g.gain.exponentialRampToValueAtTime(1,t+dur); g.gain.exponentialRampToValueAtTime(1e-4,t+dur+.9); s.connect(fl); fl.connect(g); g.connect(d);
 osc(d,t,dur,28,58,'sine',.5,dur*.8); osc(d,t+dur*.3,dur*.7,rnd(85,95),rnd(170,190),'sawtooth',.05,dur*.6);
 for(let i=0;i<6;i++) grince(d,t+R()*dur*.9,rnd(.2,.5),rnd(150,400),.05);
 const h=t+dur-.4, w=disto(20), wg=gn(.6); w.connect(wg); wg.connect(d); [1,1.5].forEach(r=>voix(w,h,1.8,{f0:300*r,f2:720*r,f1:170*r,voy:['o','a','a','o','u'],k:1.15,v:.6,a:.05,vib:.05,vibF:7,souffle:.4}));
 bruit(d,h,1.6,2200,.6,.6,'highpass',{a:.1}); return dur+2; };
S.patient_fige=(t,d)=>{ const n=5+Math.floor(R()*4); for(let i=0;i<n;i++) bruit(d,t+R()*.28,rnd(.006,.02),rnd(1500,4200),1,rnd(.5,1),'highpass'); osc(d,t,.06,120,60,'sine',.5); grince(d,t+.05,.22,rnd(260,340),.05); return .7; };
S.degats=(t,d)=>{ osc(d,t,.25,92,40,'sine',1); bruit(d,t,.12,2000,.8,.9); const w=disto(25), wg=gn(.3); w.connect(wg); wg.connect(d); bruit(w,t,.12,900,1,.8,'bandpass'); osc(d,t+.05,1.6,3800,3700,'sine',.05,.05); return 2; };
S.a_terre=(t,d)=>{ osc(d,t,.6,70,25,'sine',1); bruit(d,t,.4,500,1,.8); voix(d,t+.1,.8,{f0:110,f1:78,voy:['o','u'],v:.3,a:.05,souffle:.3}); const fl=filtre('lowpass',700,1); fl.connect(d); osc(d,t,2.2,220,55,'sawtooth',.08,.3,{fl}); return 2.8; };
S.relever=(t,d)=>{ bruit(d,t,1,300,1,.3,'lowpass',{f1:2400,a:.8}); osc(d,t,1.2,220,440,'sine',.08,.5); bruit(d,t+.9,.3,1500,1.2,.3,'bandpass',{a:.05,buf:E.rose}); [60,64,67].forEach(m=>osc(d,t+1,1,mtof(m+12),mtof(m+12),'sine',.05,.05)); return 2.2; };
S.victoire=(t,d)=>{ [60,64,67,72,76,79,84].forEach((m,i)=>{ notePiano(d,t+i*.13,m,.18,2.5); noteBoite(d,t+i*.13,m+12,.08); }); [48,55,60,64,67].forEach(m=>noteOrgue(d,t+.9,m,.03,4)); noteCloche(d,t+.9,72,.12); bruit(d,t,1.2,6000,.6,.15,'highpass',{a:1.1}); return 5.5; };
S.defaite=(t,d)=>{ osc(d,t,1.4,50,24,'sine',1); const fl=filtre('lowpass',700,1); fl.connect(d); [57,60,64].forEach(m=>{ const f=mtof(m); osc(d,t,3.5,f,f*.89,'sawtooth',.06,.2,{fl,dt:(R()-.5)*20}); });
 noteCloche(d,t+.4,45,.25); noteCloche(d,t+2.6,44,.2); [69,68,65,64,62,57].forEach((m,i)=>noteBoite(d,t+1+i*(.5+i*.12),m,.12)); return 7; };
S.sceau=(t,d)=>{ bruit(d,t,1.2,200,1,.7,'lowpass',{f1:7000,a:1.15}); osc(d,t,1.2,80,240,'sine',.15,1.1);
 const q=t+1.25; osc(d,q,2.2,52,22,'sine',1); bruit(d,q,.6,3000,.7,.5,'highpass'); bruit(d,q,.5,400,1,.8);
 for(let i=0;i<28;i++) osc(d,q+R()*.5,rnd(.2,1.5),rnd(2000,9000),rnd(1900,8800),'sine',.04,.001);
 [50,53,57,62].forEach((m,i)=>voix(d,q+.2+i*.05,4.2,{f0:mtof(m),voy:['a','o','a'],k:1.1,v:.1,a:1,vib:.012,onde:'sawtooth',souffle:.05}));
 noteCloche(d,q,38,.3); noteCloche(d,q+2.2,38,.18); return 7; };
/* bonus pour les ambiances et le décor */
S.craquement=(t,d)=>{ grince(d,t,rnd(.3,.7),rnd(90,200),.35); osc(d,t,.1,90,60,'sine',.3); return .8; };
S.coup_lointain=(t,d)=>{ osc(d,t,.4,60,30,'sine',.6); bruit(d,t,.3,400,1,.5); return 1; };
S.tuyau=(t,d)=>{ for(let i=0;i<1+Math.floor(R()*3);i++) metal(d,t+i*rnd(.12,.3),rnd(180,320),[1,2.2,3.9],[.9,.5,.3],.18); return 1.6; };
S.vapeur=(t,d)=>{ bruit(d,t,rnd(.8,1.6),3500,.7,.4,'highpass',{a:.05}); return 1.8; };
S.bip_moniteur=(t,d)=>{ osc(d,t,.12,1000,1000,'sine',.25,.004); return .2; };
S.bulles=(t,d)=>{ for(let i=0;i<4;i++) osc(d,t+R()*.4,.04,rnd(250,500),rnd(700,1400),'sine',.12,.004); return .6; };
S.balancoire=(t,d)=>{ grince(d,t,.6,rnd(500,560),.2,{monte:.2}); grince(d,t+1.2,.6,rnd(440,500),.17,{monte:-.15}); return 2; };
S.cloche_lointaine=(t,d)=>{ noteCloche(d,t,rnd(42,46)|0,.25); return 4; };
S.flash=(t,d)=>{ bruit(d,t,.02,4000,1,.6,'highpass'); osc(d,t,.02,1800,600,'square',.05); return .1; };
S.lampe=(t,d)=>S.interrupteur(t,d);
S.piles=(t,d)=>{ bruit(d,t,.03,2500,2,.4,'bandpass'); osc(d,t+.1,.04,900,1400,'square',.04); return .3; };
S.uv=(t,d)=>{ S.interrupteur(t,d); osc(d,t+.02,.8,60,60,'sawtooth',.02,.1); osc(d,t+.02,.8,7800,7800,'sine',.01,.2); return .9; };
S.levier=(t,d)=>{ grince(d,t,.4,rnd(300,380),.08); metal(d,t+.4,rnd(260,320),[1,2.4,3.9],[.6,.4,.2],.2); osc(d,t+.4,.2,90,45,'sine',.6); return 1.2; };
S.plaque=(t,d)=>{ osc(d,t,.15,80,50,'sine',.6); bruit(d,t,.08,800,1,.4); metal(d,t+.05,520,[1,2.1],[.3,.2],.06); return .5; };
S.ascenseur=(t,d)=>{ osc(d,t,2.5,50,40,'sawtooth',.06,.3); bruit(d,t,2.5,300,1,.25,'lowpass',{a:.4}); metal(d,t+2.3,880,[1,2.01,3],[1.2,.8,.5],.1); return 3.5; };
S.porte_ouvre=(t,d)=>{ bruit(d,t,.04,2500,2,.4,'bandpass'); osc(d,t+.03,.25,110,70,'sine',.25); bruit(d,t+.05,.4,600,1,.2,'lowpass',{a:.1}); return .6; };

/* ---------- Sorties spatialisées ---------- */
function placer(p,pos){ const t=now(); if(p.positionX){ p.positionX.setValueAtTime(pos[0],t); p.positionY.setValueAtTime(pos[1]??0,t); p.positionZ.setValueAtTime(pos[2]??0,t); } else p.setPosition(pos[0],pos[1]??0,pos[2]??0); }
function sortie(o,bus,revDef){ const x=E.x, g=x.createGain(); g.gain.value=clamp(o.vol??1,0,4); let tete=g, p=null;
 if(o.pos){ p=x.createPanner(); p.panningModel=REG.qualite==='bas'?'equalpower':'HRTF'; p.distanceModel='inverse'; p.refDistance=o.ref||1.6; p.maxDistance=80; p.rolloffFactor=o.rolloff??1.1; placer(p,o.pos); g.connect(p); tete=p; }
 else if(o.pan!=null&&x.createStereoPanner){ p=x.createStereoPanner(); p.pan.value=clamp(o.pan,-1,1); g.connect(p); tete=p; }
 tete.connect(bus||E.sfx); const w=x.createGain(); w.gain.value=o.rev??revDef??.25; tete.connect(w); w.connect(E.revIn);
 return {g,p,w}; }
const REV={porte_claque:.6,porte_metal:.6,cri:.4,sceau:.8,goutte:.7,souffle:.5,rire_enfant:.6,chuchotements:.4,pas_docteur:.45,grognement:.4,telephone:.4,boite_musique:.5,piano:.45,note:.45,cloche_lointaine:.9,tuyau:.6,victoire:.5,defaite:.6,coup_lointain:.7};
const PRIO=new Set(['cri','souffle','sceau','victoire','defaite','degats','a_terre','relever','digicode_bon','digicode_faux','telephone','cassette','radio','porte_claque','patient_fige']);
function poignee(e,sor,fin){ return { fin, stop(f=.08){ try{ const t=e.x.currentTime; sor.g.gain.cancelScheduledValues(t); sor.g.gain.setTargetAtTime(0,t,f); setTimeout(()=>{ try{ sor.g.disconnect(); }catch{} },f*8000+100); }catch{} },
 pos(p){ if(sor.p&&(sor.p.positionX||sor.p.setPosition)){ const sv=E; E=e; placer(sor.p,p); E=sv; } }, vol(v){ sor.g.gain.setTargetAtTime(v,e.x.currentTime,.05); } }; }
function jouer(nom,o={},t){ const f=S[nom]; if(!f) { if(!jouer.inconnu?.[nom]){ (jouer.inconnu??={})[nom]=1; console.warn('PAVSON : son inconnu',nom); } return null; }
 const e=E; if(e.voix>(MAXV[REG.qualite]||48)&&!PRIO.has(nom)) return null;
 t=Math.max(t??now(),now())+(o.retard||0); const sor=sortie(o,o.bus,REV[nom]); let dur=1;
 try{ dur=f(t,sor.g,o)||1; }catch(err){ console.error('PAVSON',nom,err); }
 e.voix++; if(!e.hors) setTimeout(()=>{ e.voix--; try{ sor.g.disconnect(); }catch{} },(t-now()+dur+4)*1000); else e.voix--;
 return poignee(e,sor,t+dur); }
function melodie(d,t,notes,o={}){ if(typeof notes==='string') notes=notes.split(/[\s,]+/).filter(Boolean);
 const f=INSTR[o.instrument]||noteBoite, tp=o.tempo||(o.instrument==='piano'?.45:.36); let q=t; const liste=[];
 for(const it of notes){ let n=it, dur=1; if(Array.isArray(it)){ n=it[0]; dur=it[1]||1; } else if(typeof it==='string'&&it.includes(':')){ const [a,b]=it.split(':'); n=a; dur=parseFloat(b)||1; }
  const m=note(n); if(m){ f(d,q,m,(o.vol??1)*.22); liste.push(m); } q+=dur*tp; }
 return q-t+1.6; }

/* ---------- Couches continues (ambiances, boucles, nappes de musique) ---------- */
function cBruit(d,buf,type,f,q,v,lfoF,lfoA){ const x=E.x, s=source(buf), fl=filtre(type,f,q), g=gn(v); s.connect(fl); fl.connect(g); g.connect(d); const n=[s];
 if(lfoF){ const l=x.createOscillator(); l.frequency.value=lfoF*rnd(.8,1.2); const lg=gn(lfoA); l.connect(lg); lg.connect(fl.frequency); l.start(); n.push(l); } return n; }
function cOsc(d,f,type,v,o={}){ const x=E.x, n=x.createOscillator(); n.type=type||'sine'; n.frequency.value=f; if(o.dt) n.detune.value=o.dt; const g=gn(v); n.connect(g);
 if(o.lp){ const fl=filtre('lowpass',o.lp,o.q||.7); g.connect(fl); fl.connect(d); } else g.connect(d); n.start(); const r=[n];
 if(o.trem){ const l=x.createOscillator(); l.frequency.value=o.trem; const lg=gn(v*.8); l.connect(lg); lg.connect(g.gain); l.start(); r.push(l); }
 if(o.wob){ const l=x.createOscillator(); l.frequency.value=o.wob*rnd(.7,1.3); const lg=gn(f*.004); l.connect(lg); lg.connect(n.frequency); l.start(); r.push(l); }
 return r; }
function nappe(d,midis,v,type='sawtooth',lp=800){ const r=[]; midis.forEach(m=>{ for(const dt of [-7,7]) r.push(...cOsc(d,mtof(m),type,v/midis.length,{dt:dt+rnd(-3,3),lp,wob:.1})); }); return r; }
function stopper(n,t){ n.forEach(z=>{ try{ z.stop(t); }catch{} }); }
function autour(a=4,b=14){ const L=E.ecoute||{p:[0,1.6,0]}, an=R()*Math.PI*2, r=rnd(a,b); return [L.p[0]+Math.cos(an)*r, L.p[1]+rnd(-.5,1.5), L.p[2]+Math.sin(an)*r]; }
const ev=(nom,o,t)=>jouer(nom,Object.assign({bus:E.ambB},o),t);

/* Ambiances de zone : c = couches continues, ev = [min s, max s, fonction] événements au hasard autour de l'écoute */
const AMB={
 hall:{c:d=>[...cOsc(d,41,'sine',.06,{wob:.05}),...cOsc(d,61.7,'sine',.02),...cBruit(d,E.rose,'lowpass',380,.7,.06,.05,160)],
  ev:[[8,18,t=>ev('craquement',{pos:autour(6,16),vol:.6},t)],[3,8,t=>ev('goutte',{pos:autour(3,10),vol:.7},t)],[12,28,t=>ev('vent',{vol:.5},t)],[20,45,t=>ev('coup_lointain',{pos:autour(18,30),vol:.6},t)]]},
 couloir:{c:d=>[...cBruit(d,E.rose,'bandpass',720,7,.05,.06,260),...cBruit(d,E.brun,'lowpass',200,.7,.05),...cOsc(d,100,'sawtooth',.006,{lp:900}),...cOsc(d,49,'sine',.03)],
  ev:[[6,15,t=>ev('neon',{pos:autour(3,9),vol:.5,duree:rnd(.5,1.5)},t)],[3,9,t=>ev('goutte',{pos:autour(3,12),vol:.6},t)],[9,22,t=>ev('vent',{vol:.6,duree:rnd(3,6)},t)],[15,35,t=>ev('porte_grince',{pos:autour(10,22),vol:.4},t)]]},
 archives:{c:d=>[...cBruit(d,E.brun,'lowpass',240,.7,.07),...cOsc(d,55,'sine',.02)],
  ev:[[5,12,t=>ev('papier',{pos:autour(3,8),vol:.35},t)],[7,16,t=>ev('craquement',{pos:autour(4,10),vol:.6},t)],[25,50,t=>ev('machine_ecrire',{pos:autour(8,14),vol:.25,n:4},t)]]},
 bloc:{c:d=>[...cOsc(d,50,'sawtooth',.012,{lp:400}),...cOsc(d,150,'sine',.008),...cBruit(d,E.rose,'lowpass',500,.7,.03)],
  ev:[[1.2,1.2,t=>ev('bip_moniteur',{pos:autour(4,7),vol:.25},t)],[4,10,t=>ev('goutte',{pos:autour(2,8),vol:.7},t)],[10,25,t=>ev('scalpel',{pos:autour(10,20),vol:.12},t)]]},
 morgue:{c:d=>[...cOsc(d,60,'sawtooth',.012,{lp:250,trem:.2}),...cBruit(d,E.blanc,'highpass',6000,.5,.008),...cBruit(d,E.brun,'lowpass',160,.7,.08)],
  ev:[[3,7,t=>ev('goutte',{pos:autour(2,8)},t)],[10,24,t=>ev('tuyau',{pos:autour(6,14),vol:.3},t)],[18,40,t=>ev('patient_fige',{pos:autour(8,16),vol:.25},t)]]},
 dortoirs:{c:d=>[...cBruit(d,E.rose,'bandpass',500,3,.05,.04,200),...cOsc(d,46.2,'sine',.04,{wob:.05})],
  ev:[[6,14,t=>ev('craquement',{pos:autour(3,10),vol:.7},t)],[20,45,t=>ev('boite_musique',{pos:autour(10,18),vol:.25,notes:MEL_BOITE.slice(0,8)},t)],[25,60,t=>ev('chuchotements',{pos:autour(4,9),vol:.4},t)]]},
 salle_jeux:{c:d=>[...cBruit(d,E.rose,'lowpass',420,.7,.05,.05,150),...cOsc(d,51.9,'sine',.03)],
  ev:[[10,22,t=>ev('boite_musique',{pos:autour(5,12),vol:.3,tempo:.45,notes:MEL_BOITE.slice(choix([0,8,16]),choix([6,8]))},t)],[8,16,t=>ev('balancoire',{pos:autour(4,10),vol:.5},t)],[25,55,t=>ev('rire_enfant',{pos:autour(6,14),vol:.35},t)]]},
 chapelle:{c:d=>[...cBruit(d,E.rose,'bandpass',300,2,.06,.03,120),...cOsc(d,73.4,'sine',.012,{wob:.08}),...cOsc(d,110,'sine',.008,{wob:.08}),...cOsc(d,146.8,'triangle',.004,{wob:.1})],
  ev:[[25,55,t=>ev('cloche_lointaine',{pos:autour(20,30),vol:.5},t)],[10,25,t=>ev('vent',{vol:.7,duree:6},t)],[20,40,t=>ev('chuchotements',{vol:.3},t)]]},
 sous_sol:{c:d=>[...cBruit(d,E.brun,'lowpass',90,1,.22,.03,30),...cOsc(d,32.7,'sine',.07,{wob:.03})],
  ev:[[4,10,t=>ev('tuyau',{pos:autour(5,15),vol:.5},t)],[2,6,t=>ev('goutte',{pos:autour(2,10)},t)],[10,22,t=>ev('vapeur',{pos:autour(5,12),vol:.4},t)]]},
 chaufferie:{c:d=>[...cBruit(d,E.brun,'lowpass',260,.8,.25,.3,60),...cOsc(d,36.7,'sawtooth',.02,{lp:180,trem:3.1}),...cBruit(d,E.blanc,'highpass',4500,.5,.01)],
  ev:[[3,8,t=>ev('tuyau',{pos:autour(3,10),vol:.6},t)],[6,14,t=>ev('vapeur',{pos:autour(3,9),vol:.6},t)]]},
 labo:{c:d=>[...cOsc(d,60,'sawtooth',.01,{lp:500}),...cOsc(d,120,'sine',.008),...cOsc(d,9200,'sine',.0025),...cBruit(d,E.brun,'lowpass',200,.7,.05)],
  ev:[[2,5,t=>ev('bulles',{pos:autour(2,6),vol:.5},t)],[3,3,t=>ev('bip_moniteur',{pos:autour(3,6),vol:.2},t)],[12,30,t=>ev('radio',{pos:autour(6,12),vol:.15,duree:2},t)]]},
 tunnel:{c:d=>[...cBruit(d,E.rose,'bandpass',350,1.5,.1,.08,150),...cBruit(d,E.brun,'lowpass',120,.7,.12)],
  ev:[[1.5,4,t=>ev('goutte',{pos:autour(2,10)},t)],[8,16,t=>ev('vent',{vol:.8},t)]]},
 dehors:{c:d=>[...cBruit(d,E.rose,'lowpass',900,.7,.06,.07,400),...cBruit(d,E.blanc,'highpass',5000,.5,.01)],
  ev:[[6,14,t=>ev('vent',{vol:.9,duree:6},t)]]},
 silence:{c:()=>[],ev:[]}
};
/* Boucles posées dans le décor (une horloge, un néon, la chaudière…) : PAVSON.boucle(nom,{pos}) */
const BOU={
 horloge:{pas:.5,f:(t,d,k)=>S.tic(t,d,{tac:k%2})},
 neon:{c:d=>[...cOsc(d,100,'sawtooth',.03,{lp:1400}),...cOsc(d,120,'sine',.02)],pas:.3,f:(t,d)=>{ if(R()<.07) S.neon(t,d,{duree:rnd(.2,.8)}); }},
 generateur:{c:d=>[...cOsc(d,46,'sawtooth',.18,{lp:320,trem:23}),...cBruit(d,E.brun,'lowpass',300,1,.25)]},
 chaudiere:{c:d=>[...cBruit(d,E.brun,'lowpass',260,.8,.6,.3,80),...cOsc(d,36.7,'sawtooth',.05,{lp:200,trem:3.1})],pas:2,f:(t,d)=>{ if(R()<.3) S.tuyau(t,d); }},
 radio:{c:d=>cBruit(d,E.blanc,'bandpass',1800,.9,.06),pas:3,f:(t,d)=>{ if(R()<.5) S.radio(t,d,{duree:2.5}); }},
 eau:{c:d=>[...cBruit(d,E.blanc,'bandpass',1400,.7,.15,.9,500),...cBruit(d,E.rose,'lowpass',500,.7,.1)],pas:.3,f:(t,d)=>{ if(R()<.3) S.bulles(t,d); }},
 vent:{c:d=>cBruit(d,E.rose,'bandpass',600,3,1,.07,300)},
 bourdon:{c:d=>[...cOsc(d,50,'sawtooth',.06,{lp:300}),...cOsc(d,100,'sine',.04)]},
 boite_musique:{pas:.36,f:(t,d,k)=>{ const n=note(MEL_BOITE[k%MEL_BOITE.length]); if(n) noteBoite(d,t,n,.2); }},
 telephone:{pas:1,f:(t,d,k)=>{ if(k%5===0) S.telephone(t,d,{n:1}); }},
 moniteur:{pas:1,f:(t,d)=>S.bip_moniteur(t,d)},
 goutte:{pas:.7,f:(t,d)=>{ if(R()<.5) S.goutte(t,d); }}
};
/* Musique dynamique : pas = durée d'un pas (s), n = nappe continue, f = ce qui se joue à chaque pas */
const MIN=[45,48,50,52,55,57,60,62,64,67,69];
function kick(d,t,v){ osc(d,t,.22,140,40,'sine',v); bruit(d,t,.03,1200,1,v*.3); }
function caisse(d,t,v){ bruit(d,t,.15,1800,.8,v,'bandpass'); osc(d,t,.08,220,160,'triangle',v*.4); }
function taiko(d,t,v){ osc(d,t,.7,90,42,'sine',v); bruit(d,t,.2,500,1,v*.5); }
const MUS={
 calme:{pas:.5,n:d=>nappe(d,[45,52,57],.1,'triangle',900),f:(t,d,k)=>{ if(k%8===0&&R()<.7) notePiano(d,t,choix(MIN)+(R()<.3?12:0),.16,3.5); if(k%64===32) melodie(d,t,['la5','do6','mi6','re6','-','do6','si5','la5'],{instrument:'boite',tempo:.5,vol:.35}); }},
 tension:{pas:.375,n:d=>[...nappe(d,[38,39,50],.07,'sawtooth',520),...cOsc(d,mtof(86),'sine',.006,{wob:.3})],f:(t,d,k)=>{ if(k%2===0) osc(d,t,.3,mtof(26),mtof(26)*.98,'sine',.28,.01); if(k%8===4) osc(d,t,.25,mtof(27),mtof(27),'sine',.18,.01);
  if(k%4===2) bruit(d,t,.02,5200,5,.12,'bandpass'); if(k%32===0) [86,87].forEach(m=>osc(d,t,5,mtof(m),mtof(m),'sawtooth',.012,1.5)); if(k%32===20) notePiano(d,t,choix([50,51,53,56]),.1,4); }},
 poursuite:{pas:.16,n:d=>nappe(d,[26,38],.1,'sawtooth',300),f:(t,d,k)=>{ const s=k%16; if([0,3,6,8,11,14].includes(s)) kick(d,t,.55); if(s===4||s===12) caisse(d,t,.4); bruit(d,t,.02,8000,1,s%2?.04:.08,'highpass');
  const B=[38,38,50,38,41,38,49,38]; if(k%2===0) { const f=mtof(B[(k>>1)%8]); const fl=filtre('lowpass',900,4); fl.connect(d); osc(d,t,.14,f,f,'sawtooth',.14,.005,{fl}); }
  if(k%64===0||k%64===32) [50,53,57].forEach(m=>osc(d,t,.35,mtof(m),mtof(m)*.97,'sawtooth',.05,.01)); if(k%32===16) osc(d,t,4.5,300,900,'sawtooth',.012,.5); }},
 final:{pas:.25,n:d=>nappe(d,[26,33,38],.1,'sawtooth',420),f:(t,d,k)=>{ const s=k%16; if(s===0||s===6||s===10) taiko(d,t,s?.5:.8); if(s===12||s===14) taiko(d,t,.3); if(k%2) bruit(d,t,.03,7000,1,.03,'highpass');
  if(k%32===0){ const P=[[50,53,57],[46,50,53],[43,46,50],[45,49,52]][(k>>5)%4]; P.forEach((m,i)=>voix(d,t,7.5,{f0:mtof(m+12),voy:['a','o','a'],k:1.05,v:.07,a:1.5,vib:.012,souffle:.05})); P.forEach(m=>osc(d,t,7.5,mtof(m-12),mtof(m-12),'sawtooth',.035,1)); } }},
 victoire:{pas:.42,une:24,n:d=>nappe(d,[48,55,64],.04,'triangle',1500),f:(t,d,k)=>{ const M=[60,64,67,72,71,67,69,72,76,74,72,67,72]; if(k===0) S.victoire(t,d); if(k>=6&&k<6+M.length) noteBoite(d,t,M[k-6]+12,.12); }},
 defaite:{pas:.6,une:20,n:d=>nappe(d,[33,40],.05,'sawtooth',300),f:(t,d,k)=>{ if(k===0) S.defaite(t,d); if(k>=12&&k%4===0) noteBoite(d,t,choix([57,56,53,52])-12*(k>15),.06); }}
};

/* ---------- Le planificateur (appelé ~16 fois/s ; hors-ligne : une fois jusqu'à l'horizon) ---------- */
function planifier(h){ const e=E, t=now();
 for(const L of [e.ambL,e.musL,e.bouL]) for(let i=L.length-1;i>=0;i--){ const c=L[i];
  if(c.fin&&t>c.fin){ stopper(c.nodes,t); try{ c.g.disconnect(); }catch{} L.splice(i,1); continue; }
  if(c.evs) for(const z of c.evs){ while(z.next<h&&(!c.fin||z.next<c.fin)){ z.f(z.next); z.next+=rnd(z.a,z.b); } }
  if(c.def.f) while(c.next<h&&(!c.fin||c.next<c.fin)){ if(!(c.def.une&&c.k>=c.def.une)) c.def.f(c.next,c.d||c.g,c.k); c.k++; c.next+=c.def.pas||.5; } }
 /* peur : le coeur s'emballe, le souffle se raccourcit ; folie : acouphène, chuchotements, rires */
 if(e.peur>.12){ while(e.coeurT<h){ e.coeurT=Math.max(e.coeurT,t); S.coeur(e.coeurT,cible(e,.25+e.peur*.75),{peur:e.peur}); e.coeurT+=1.15-.75*e.peur; } } else e.coeurT=t;
 if(e.peur>.55){ while(e.respT<h){ e.respT=Math.max(e.respT,t); e.respT+=S.respiration(e.respT,cible(e,.6),{peur:e.peur})+.1; } } else e.respT=t;
 if(e.folie>.3){ if(e.chuchT<t) e.chuchT=t+rnd(6,16)/(e.folie+.2); if(e.chuchT<h){ jouer('chuchotements',{pos:autour(1,3),vol:e.folie*.8},e.chuchT); e.chuchT=t+rnd(8,20)/(e.folie+.2); }
  if(e.folie>.7&&R()<.002){ jouer('rire_enfant',{pos:autour(3,8),vol:.5}); } } }
function cible(e,v){ const g=e.x.createGain(); g.gain.value=v; g.connect(e.sfx); if(!e.hors) setTimeout(()=>{ try{ g.disconnect(); }catch{} },4000); return g; }
function couche(L,def,bus,o={}){ const t=now(), g=E.x.createGain(); g.gain.setValueAtTime(1e-4,t); g.gain.setTargetAtTime(o.vol??1,t,o.fondu??1.2);
 let tete=g, p=null; if(o.pos){ p=E.x.createPanner(); p.panningModel=REG.qualite==='bas'?'equalpower':'HRTF'; p.distanceModel='inverse'; p.refDistance=o.ref||1.5; p.maxDistance=80; p.rolloffFactor=o.rolloff??1.3; placer(p,o.pos); g.connect(p); tete=p; }
 tete.connect(bus); const w=gn(o.rev??.3); tete.connect(w); w.connect(E.revIn);
 const c={g,p,def,nodes:[],k:0,next:t+.05,fin:0,evs:(def.ev||[]).map(([a,b,f])=>({a,b,f,next:t+rnd(a,b)*.4}))};
 try{ c.nodes=def.c?def.c(g):(def.n?def.n(g):[]); }catch(err){ console.error('PAVSON couche',err); } L.push(c); return c; }
function eteindre(c,f=1.2){ if(!c||c.fin) return; const t=now(); c.g.gain.cancelScheduledValues(t); c.g.gain.setTargetAtTime(0,t,f/3); c.fin=t+f*2+.2; }

/* ---------- L'API publique ---------- */
const VOULU={amb:null,mus:null};
const P=window.PAVSON={
 /* à appeler au premier geste (clic/touche) : crée ou réveille le contexte */
 init(){ try{ if(E&&!E.hors){ if(E.x.state==='suspended') E.x.resume().catch(()=>{}); return true; } if(!AC) return false;
  E=moteur(new AC({latencyHint:'interactive'}),false); E.ecoute={p:[0,1.6,0],d:[0,0,-1]}; E.minuteur=setInterval(()=>{ try{ planifier(now()+.35); }catch(err){ console.error('PAVSON planif',err); } },60);
  if(E.x.state==='suspended') E.x.resume().catch(()=>{}); if(VOULU.amb) P.ambiance(VOULU.amb); if(VOULU.mus) P.musique(VOULU.mus); return true; }catch(err){ console.error('PAVSON init',err); E=null; return false; } },
 /* branche init() sur le premier geste d'un élément (ou du document) */
 brancher(el=document){ const f=()=>P.init(); for(const k of ['pointerdown','keydown','touchstart']) el.addEventListener(k,f,{capture:true,passive:true}); },
 pret(){ return !!(E&&!E.hors&&E.x.state==='running'); },
 son(nom,o={}){ if(!E||E.hors) return null; if(E.x.state!=='running'&&!o.force) return null; return jouer(nom,o); },
 jouerMelodie(notes,o={}){ if(!E||E.hors) return null; const t=now()+(o.retard||0)+.02, sor=sortie(o,null,.5), dur=melodie(sor.g,t,notes,o); return Object.assign(poignee(E,sor,t+dur),{duree:dur}); },
 ambiance(nom,o={}){ VOULU.amb=nom; if(!E) return; if(nom===E.ambNom) return; const def=AMB[nom]||AMB.silence; E.ambL.forEach(c=>eteindre(c,o.fondu??2)); E.ambNom=nom; if(def!==AMB.silence) couche(E.ambL,def,E.ambB,{fondu:o.fondu??2,vol:o.vol??1,rev:.35}); },
 musique(etat){ VOULU.mus=etat; if(!E) return; etat=MUS[etat]?etat:null; if(etat===E.musNom) return; const vite=etat==='poursuite'||etat==='final';
  E.musL.forEach(c=>eteindre(c,vite?.5:2.5)); E.musNom=etat; if(etat) couche(E.musL,MUS[etat],E.musB,{fondu:vite?.25:2,rev:.45}); },
 boucle(nom,o={}){ if(!E||!BOU[nom]) return null; const c=couche(E.bouL,BOU[nom],E.sfx,Object.assign({fondu:.3},o)), e=E;
  return { stop(f=.5){ const sv=E; E=e; eteindre(c,f); E=sv; }, pos(p){ if(c.p){ const sv=E; E=e; placer(c.p,p); E=sv; } }, vol(v){ c.g.gain.setTargetAtTime(v,e.x.currentTime,.2); } }; },
 /* le moteur 3D appelle ça à chaque image : position de la tête et direction du regard */
 ecoute(pos,dir,haut=[0,1,0]){ if(!E) return; E.ecoute={p:pos,d:dir}; const L=E.x.listener, t=now();
  try{ if(L.positionX){ L.positionX.setTargetAtTime(pos[0],t,.015); L.positionY.setTargetAtTime(pos[1],t,.015); L.positionZ.setTargetAtTime(pos[2],t,.015);
    L.forwardX.setTargetAtTime(dir[0],t,.015); L.forwardY.setTargetAtTime(dir[1],t,.015); L.forwardZ.setTargetAtTime(dir[2],t,.015); L.upX.setValueAtTime(haut[0],t); L.upY.setValueAtTime(haut[1],t); L.upZ.setValueAtTime(haut[2],t); }
   else { L.setPosition(pos[0],pos[1],pos[2]); L.setOrientation(dir[0],dir[1],dir[2],haut[0],haut[1],haut[2]); } }catch{} },
 peur(v){ if(E) E.peur=clamp(+v||0,0,1); },
 folie(v){ if(!E) return; E.folie=clamp(+v||0,0,1); E.acouG.gain.setTargetAtTime(Math.max(0,E.folie-.45)*.03,now(),.8); },
 etouffe(on,f=600){ if(E) E.etouf.frequency.setTargetAtTime(on?f:20000,now(),.12); },
 reverb(v){ if(E&&REG.qualite!=='bas') E.revG.gain.setTargetAtTime(clamp(v,0,1.5),now(),.5); },
 volume(v){ if(v!=null){ REG.vol=clamp(+v,0,1); garder(); if(E) E.maitre.gain.setTargetAtTime(REG.on?REG.vol:0,now(),.05); } return REG.vol; },
 volumes(o={}){ for(const k of ['sfx','amb','mus']) if(o[k]!=null){ REG[k]=clamp(+o[k],0,1); if(E) E[k==='sfx'?'sfx':k+'B'].gain.setTargetAtTime(REG[k],now(),.1); } garder(); return {sfx:REG.sfx,amb:REG.amb,mus:REG.mus}; },
 couper(oui=true){ REG.on=!oui; garder(); if(E) E.maitre.gain.setTargetAtTime(REG.on?REG.vol:0,now(),.05); return !REG.on; },
 basculer(){ P.couper(REG.on); return REG.on; },
 coupe(){ return !REG.on; },
 qualite(q){ if(MAXV[q]){ REG.qualite=q; garder(); if(E) E.revG.gain.setTargetAtTime(q==='bas'?0:.5,now(),.2); } return REG.qualite; },
 /* tout arrêter (fin de partie, sortie du jeu) */
 silence(f=1){ if(!E) return; P.ambiance('silence',{fondu:f}); P.musique(null); E.bouL.forEach(c=>eteindre(c,f)); E.peur=0; P.folie(0); },
 note, nomNote, melodieBoite:MEL_BOITE.slice(),
 liste:()=>Object.keys(S), ambiances:()=>Object.keys(AMB), musiques:()=>Object.keys(MUS), boucles:()=>Object.keys(BOU),
 etat(){ return E?{ctx:E.x.state,voix:E.voix,ambiance:E.ambNom,musique:E.musNom,couches:E.ambL.length+E.musL.length+E.bouL.length,peur:E.peur,folie:E.folie,reglages:{...REG}}:null; },
 /* TEST : rend un son hors-ligne et mesure crête/RMS/NaN. type = son | melodie | ambiance | musique | boucle */
 async rendu(type,nom,o={},duree=3){ const off=new OfflineAudioContext(2,Math.ceil(44100*duree),44100), sv=E, vv={...VOULU}; let err=null;
  E=moteur(off,true); E.ecoute={p:[0,1.6,0],d:[0,0,-1]};
  try{ if(type==='son'){ if(!S[nom]) throw new Error('son inconnu '+nom); jouer(nom,o,.02); }
   else if(type==='melodie'){ const sor=sortie(o,null,.5); melodie(sor.g,.02,nom,o); }
   else if(type==='ambiance'){ P.ambiance(nom,{fondu:.2}); } else if(type==='musique'){ P.musique(nom); } else if(type==='boucle'){ P.boucle(nom,o); }
   if(o.peur!=null) E.peur=o.peur; if(o.folie!=null) E.folie=o.folie;
   planifier(duree); }catch(x){ err=x; } finally { E=sv; Object.assign(VOULU,vv); }
  if(err) throw err;
  const b=await off.startRendering(); let pk=0,s=0,nan=0,n=0; for(let c=0;c<b.numberOfChannels;c++){ const d=b.getChannelData(c); for(let i=0;i<d.length;i++){ const v=d[i]; if(v!==v){ nan++; continue; } const a=Math.abs(v); if(a>pk) pk=a; s+=v*v; n++; } }
  return {peak:+pk.toFixed(4),rms:+Math.sqrt(s/Math.max(1,n)).toFixed(5),nan}; }
};
})();
