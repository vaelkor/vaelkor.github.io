'use strict';
/* Le robot : une deuxième page cachée (iframe nommée « robot ») qui rejoint le salon comme un vrai joueur.
   CERVEAU = jeux à réponses (renvoie l'action à faire, ou rien) ; PILOTE = jeux en direct (appuie sur les commandes). */
let pageRobot=null, robotAvec=1;
const robotLa=()=>S&&S.ordre.some(i=>S.j[i].bot);
function robotVient(){ if(pageRobot||!S||robotLa()&&!S.j[S.ordre.find(i=>S.j[i].bot)].abs) return; robotAvec=Math.max(1,actifs().filter(i=>!S.j[i].bot).length); const f=pageRobot=document.createElement('iframe'); f.name='robot'; f.title='Robot'; f.inert=true; f.setAttribute('aria-hidden','true'); f.tabIndex=-1;
  f.style.cssText='position:fixed;left:0;top:0;width:390px;height:700px;border:0;opacity:0;pointer-events:none;z-index:-1'; f.src='index.html?robot#'+code; document.body.append(f); }
function robotPart(){ pageRobot?.remove(); pageRobot=null; agir({k:'sansRobot'}); }
/* Un vrai joueur est arrivé : le robot laisse sa place dès qu'on revient au menu */
setInterval(()=>{ if(pageRobot&&S?.p==='salon'&&actifs().filter(i=>!S.j[i].bot).length>robotAvec) robotPart(); },1000);

const REPLIQUES=['Bip boup, joker !','Mon chargeur m’a quitté','J’ai mis de l’huile dans mes céréales','Je dors avec une veilleuse','Je parle au grille-pain la nuit','Aucun souvenir, j’ai redémarré','42, comme toujours','Demande à mon cousin l’aspirateur','J’ai peur des flaques','C’est classé secret robot','J’ai pleuré devant une pub de piles','Je triche au Scrabble','Mon mot de passe, c’est « motdepasse »','La pizza froide, sans hésiter','J’ai dansé tout seul dans la cuisine'];
const VERITES_R=['Je n’ai jamais mangé de pizza','Je pèse zéro gramme','Je ne dors jamais','J’ai peur de l’eau','Mon meilleur ami est un grille-pain'], MENSONGES_R=['J’ai gagné un marathon','J’ai un chat qui s’appelle Boulon','Je sais nager','J’ai mangé trois crêpes ce matin'];
const EMO_MOTS=Object.fromEntries('chat🐱 chien🐶 pizza🍕 fusée🚀 dragon🐉 vélo🚲 maison🏠 parapluie☂️ banane🍌 fantôme👻 guitare🎸 requin🦈 château🏰 lunettes👓 sapin🎄 robot🤖 escargot🐌 avion✈️ gâteau🎂 couronne👑 volcan🌋 cactus🌵 pingouin🐧 téléphone📱 camion🚚 araignée🕷️ arc-en-ciel🌈 crocodile🐊 frites🍟 girafe🦒 hamburger🍔 île🏝️ kangourou🦘 lit🛏️ nuage☁️ oreille👂 papillon🦋 quille🎳 réveil⏰ serpent🐍 toilettes🚽 usine🏭 vampire🧛 zèbre🦓 ballon🎈 bougie🕯️ canapé🛋️ chaussette🧦 cheval🐴 clé🔑 dinosaure🦖 éléphant🐘 épée🗡️ étoile⭐ extraterrestre👽 fleur🌸 fourchette🍴 glace🍦 grenouille🐸 hélicoptère🚁 hérisson🦔 horloge🕰️ lapin🐰 licorne🦄 lion🦁 loup🐺 lune🌙 mouton🐑 ninja🥷 ours🐻 palmier🌴 panda🐼 parachute🪂 pastèque🍉 piano🎹 poisson🐟 pomme🍎 poule🐔 princesse👸 sirène🧜 ski🎿 soleil☀️ sorcière🧙 tambour🥁 tortue🐢 tracteur🚜 train🚂 vache🐮 valise🧳 zombie🧟 ananas🍍 baleine🐳 champignon🍄 ciseaux✂️ flèche🏹 manette🎮 os🦴 plongeur🤿 pont🌉 skateboard🛹 tente⛺ télévision📺 bus🚌 souris🐭 bateau⛵ cochon🐷 voiture🚗 planète🪐 légumes🥕 hibou🦉'.split(' ').map(x=>{ const m=x.match(/^[\p{L}-]+/u)[0]; return [m,x.slice(m.length)]; }));
/* Un émoji recopié au gros pinceau, ligne par ligne */
function peindreEmo(l){ const N=28, r=[], T=l.length>1?460:680, pas=T/N, rgb=COUL.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16))), c=document.createElement('canvas'); c.width=c.height=N*4; const x=c.getContext('2d',{willReadFrequently:true});
  l.forEach((e,k)=>{ x.fillStyle='#fff'; x.fillRect(0,0,N*4,N*4); x.font=N*3.3+'px "Segoe UI Emoji","Apple Color Emoji","Noto Color Emoji",sans-serif'; x.textAlign='center'; x.textBaseline='middle'; x.fillStyle='#000'; x.fillText(e,N*2,N*2.15); const d=x.getImageData(0,0,N*4,N*4).data, X0=l.length>1?30+k*480:160, Y0=(750-T)/2;
    for(let j=0;j<N;j++){ let av=-1, deb=0; for(let i=0;i<=N;i++){ let q=-1; if(i<N){ const o=((j*4+2)*N*4+i*4+2)*4; let m=1e9; rgb.forEach((v,n)=>{ const s=(v[0]-d[o])**2+(v[1]-d[o+1])**2+(v[2]-d[o+2])**2; if(s<m){ m=s; q=n; } }); if(q===8) q=-1; } if(q!==av){ if(av>=0) r.push([Math.round(X0+(deb+.5)*pas),Math.round(Y0+(j+.5)*pas),av,2,1],[Math.round(X0+(i-.5)*pas),Math.round(Y0+(j+.5)*pas),av,2,0]); av=q; deb=i; } } } }); return r; }
const chance=p=>Math.random()<p, auPif=l=>l[hasard(l.length)];
function dessinerRobot(c,l,n){ garder(); c.pts??=peindreEmo(l); D.p.push(...c.pts.splice(0,n)); return !c.pts.length; }

/* c = mémoire du robot pour cette étape, t = temps depuis le début de l'étape */
const libreR=e=>e.r[moi]===undefined;
const CERVEAU={
 dessin(e,c,t){ if(e.des===moi){ if(S.p==='choix') return {m:e.mots.find(i=>EMO_MOTS[MOTS[i]])??e.mots[0]}; if(S.p==='dessin') dessinerRobot(c,[EMO_MOTS[MOTS[e.mot]]||'❓'],6); return; }
  if(S.p!=='dessin'||e.r[moi]) return; c.fin??=20000+hasard(45000); c.faux??=9000; if(t>c.fin) return {x:MOTS[e.mot]}; if(t>c.faux){ c.faux=t+7000+hasard(6000); return {x:auPif(MOTS)}; } },
 reflexe(e,c,t){ c.ms??=270+hasard(280); if(S.p==='vert'&&libreR(e)&&t>c.ms) return {m:e.i,ms:c.ms}; },
 quiz(e,c,t){ c.a??=2500+hasard(6000); if(S.p==='q'&&libreR(e)&&t>c.a) return {c:chance(.55)?1:auPif(e.o)}; },
 p4(e){ if(S.p!=='tour'||e.d[e.t]!==moi) return; const v=e.t+1, pose=(g,x,j)=>{ let l=5; while(l>=0&&g[l*7+x]) l--; if(l<0) return null; const n=[...g]; n[l*7+x]=j; n.l=l; return n; };
  const gagneP=(g,x,j)=>{ const l=g.l, k=(a,b)=>a>=0&&a<6&&b>=0&&b<7&&g[a*7+b]===j; return [[0,1],[1,0],[1,1],[1,-1]].some(([y,h])=>{ let n=1; for(const s of [1,-1]) for(let q=1;k(l+y*q*s,x+h*q*s);q++) n++; return n>=4; }); };
  let mieux=-1e9, col=0; for(let x=0;x<7;x++){ const g=pose(e.c,x,v); if(!g) continue; let n=3-Math.abs(3-x)+Math.random()*2; if(gagneP(g,x,v)) n+=100; const b=pose(e.c,x,3-v); if(b&&gagneP(b,x,3-v)) n+=50; for(let y=0;y<7;y++){ const h=pose(g,y,3-v); if(h&&gagneP(h,y,3-v)) n-=30; } if(n>mieux){ mieux=n; col=x; } } return {c:col}; },
 paires(e){ const M=memR.paires??={}; if(M.c!==e.c.join()){ M.c=e.c.join(); M.vu={}; } for(const o of e.o) if(!(o in M.vu)&&chance(.75)) M.vu[o]=e.c[o]; if(S.p!=='tour'||e.q[e.t]!==moi) return;
  const libre=[...Array(20).keys()].filter(i=>!e.pris.includes(i)&&!e.o.includes(i)), su=libre.filter(i=>i in M.vu); if(e.o.length) return {c:su.find(i=>M.vu[i]===e.c[e.o[0]])??auPif(libre.filter(i=>!su.includes(i)).length?libre.filter(i=>!su.includes(i)):libre)};
  return {c:su.find(i=>su.some(j=>j!==i&&M.vu[j]===M.vu[i]))??auPif(libre.filter(i=>!su.includes(i)).length?libre.filter(i=>!su.includes(i)):libre)}; },
 pfc(e){ if(S.p==='choix'&&libreR(e)) return {c:hasard(3)}; },
 calcul(e,c,t){ const n=Math.floor(t/1900); if(S.p==='go'&&n>(c.n||0)){ c.n=n; return {s:n}; } },
 frappe(e,c,t){ if(S.p!=='go'||e.r[moi]) return; c.v??=3.6+Math.random()*2; const n=(t-1200)/1000*c.v/PHRASES[e.q[e.i]].length*100; if(n>=100) return {ms:t}; const a=Math.floor(n/20)*20; if(a>(c.a||0)){ c.a=a; return {av:a}; } },
 prefere(e){ if(S.p==='q'&&libreR(e)) return {c:hasard(2)}; },
 emojis(e,c,t){ if(S.p!=='q'||e.r[moi]) return; c.a??=chance(.6)?8000+hasard(18000):1e9; if(t>c.a) return {x:EMO[e.q[e.i]][1]}; },
 naval(e){ const k=e.d.indexOf(moi); if(k<0) return; if(S.p==='place') return e.ok[moi]?null:{c:-2}; if(S.p!=='tour'||k!==e.t) return; const x=e.x[k], b=e.b[1-k], ouverts=x.filter(q=>{ const n=b.find(l=>l.includes(q)); return n&&!n.every(i=>x.includes(i)); }), ok=q=>q>=0&&q<64&&!x.includes(q);
  const vois=ouverts.flatMap(q=>[[-1,q%8>0],[1,q%8<7],[-8,1],[8,1]].filter(([d,v])=>v&&ok(q+d)).map(([d])=>({q:q+d,n:ouverts.includes(q-d)?2:1}))).sort((a,b)=>b.n-a.n); if(vois.length) return {c:vois[0].q};
  const l=[...Array(64).keys()].filter(ok), pair=l.filter(q=>(q+(q>>3))%2===0); return {c:auPif(pair.length?pair:l)}; },
 mot(e,c,t){ const l=e.r[moi]||[]; if(S.p!=='go'||JEUX.mot.fini(e,moi)||t<(c.a??=6000)) return; c.a=t+6000+hasard(9000); const m=MOTS5[e.q[e.i]], reste=MOTS5.filter(w=>!l.includes(w)&&l.every(x=>couleurs(x,m).join()===couleurs(x,w).join())); return {x:auPif(reste)}; },
 combien(e,c,t){ c.a??=3000+hasard(6000); if(S.p!=='q'||!libreR(e)||t<c.a) return; const n=COMBIEN[e.q[e.i]][1]; return {x:String(Math.max(1,Math.round(n>1700&&n<2100?n-25+hasard(51):n*(.6+Math.random()*.9))))}; },
 chrono(e,c,t){ c.ms??=e.c*1000-700+hasard(1400); if(S.p==='go'&&libreR(e)&&t>c.ms+1200) return {ms:c.ms}; },
 simon(e,c,t){ if(S.p!=='go'||e.f[moi]) return; c.m??=4+hasard(6); c.n??=0; c.a??=2500; if(t<c.a) return; if(c.n>=c.m) return {f:1}; c.n++; c.a=t+1300+c.n*900; return {s:c.n}; },
 cibles(e,c,t){ if(S.p!=='go'||e.r[moi]) return; c.v??=650+hasard(350); const n=Math.floor((t-1000)/c.v); if(n>=25) return {ms:25*c.v}; const a=Math.floor(n/5)*5; if(a>(c.n||0)){ c.n=a; return {av:a}; } },
 mensonge(e,c,t){ if(S.p==='ecrit'&&!e.t[moi]) return {v:[...melange(VERITES_R).slice(0,2),auPif(MENSONGES_R)]}; if(S.p==='vote'&&e.qui!==moi&&libreR(e)&&t>4000) return {c:hasard(3)}; },
 defi(e,c,t){ if(S.p==='choix'&&e.qui===moi) return {c:hasard(2)}; if(S.p!=='fait') return; if(e.qui===moi) return e.rep||t<3000?null:{x:e.c?'C’est fait ! Enfin… dans ma tête 🤖':auPif(REPLIQUES)}; if(e.rep?t>(c.a??=t+3500):t>25000) return {c:2}; },
 concours(e,c,t){ if(S.p==='sujet'&&e.qui===moi) return {c:hasard(3)}; if(S.p==='croque'&&!e.ok[moi]){ c.l??=(()=>{ const m=norme(e.x).split(' '), l=Object.keys(EMO_MOTS).filter(k=>m.some(w=>w.replace(/s$/,'')===norme(k).replace(/s$/,''))).map(k=>EMO_MOTS[k]).slice(0,2); return l.length?l:[auPif(['🤪','👾','🤡','😎'])]; })(); if(dessinerRobot(c,c.l,5)&&t>15000) return {ok:1}; } if(S.p==='note'&&e.l[e.j]!==moi&&libreR(e)&&t>2500) return {c:3+hasard(3)}; },
 morpion(e){ if(S.p!=='tour'||e.d[e.t]!==moi) return; const v=e.t+1, l=[...Array(9).keys()].filter(i=>!e.c[i]), gagneM=(g,j)=>LIGNES.some(q=>q.every(i=>g[i]===j)), met=(g,i,j)=>{ const n=[...g]; n[i]=j; return n; };
  const val=(g,j)=>{ if(gagneM(g,3-j)) return -1; const r=g.flatMap((x,i)=>x?[]:[i]); return r.length?Math.max(...r.map(i=>-val(met(g,i,j),3-j))):0; }; if(l.length>8||chance(.18)) return {c:auPif(l)}; const n=melange(l).map(i=>[i,-val(met(e.c,i,v),3-v)]).sort((a,b)=>b[1]-a[1]); return {c:n[0][0]}; },
 penalty(e){ const k=e.d.indexOf(moi); if(S.p==='tir'&&k>=0&&!e.r[k]) return {c:hasard(6),q:Math.random()*.88}; },
 golf(e,c,t){ const r=e.r[moi]; if(S.p!=='jeu'||!r||r.f||t<(c.a||0)||c.n===r.n) return; c.n=r.n; const w=mondeGolf(e), but=w.trous[0], sim=(a,f)=>{ const s=lancerBille([[r.x,r.y]],0,a,f*8.5,w); while(!s.fini) avancer(s); return s; }; let m=[0,30], d=1e9;
  for(let k=0;k<70;k++){ const a=k<20?Math.atan2(but[1]-r.y,but[0]-r.x)+(Math.random()-.5)*.5:Math.random()*6.283, f=10+Math.random()*90, s=sim(a,f), b=s.b[0], q=b.k?-1:Math.hypot(b.x-but[0],b.y-but[1])+(w.murs.some(z=>z.length===4&&z[1]>Math.min(b.y,but[1])&&z[1]+z[3]<Math.max(b.y,but[1])&&Math.min(b.x,but[0])<z[0]+z[2]&&Math.max(b.x,but[0])>z[0])?180:0); if(q<d){ d=q; m=[a,f]; } }
  const a=m[0]+(Math.random()-.5)*.05, f=Math.max(5,Math.min(100,m[1]+Math.random()*6-3)); c.a=t+sim(a,f).t*1000+1500+hasard(1500); return {a,f,n:r.n}; },
 billard(e){ if(S.p!=='tour'||e.d[e.t]!==moi) return; const g=i=>i===9?3:i<5?1:2, la=i=>!e.b[i][2], mienC=e.c[e.t], ids=[1,2,3,4,5,6,7,8,9].filter(la), reste=ids.some(i=>g(i)===mienC), but=mienC?ids.filter(i=>g(i)===(reste?mienC:3)):ids.filter(i=>i<9), [bx,by]=e.b[0]; let m=null, d=-1e9;
  for(let k=0;k<36;k++){ const i=auPif(but), [ox,oy]=e.b[i], p=auPif(POCHES), l=Math.hypot(ox-p[0],oy-p[1])||1, a=Math.atan2(oy+(oy-p[1])/l*25-by,ox+(ox-p[0])/l*25-bx), f=30+hasard(45), s=lancerBille(e.b,0,a,f*13,TABLE); while(!s.fini) avancer(s); let n=Math.random(); if(s.b[0].k||!but.includes(s.premier)) n-=20; for(const q of s.rentrees) if(q) n+=q===9?(reste||!mienC?-60:60):!mienC||g(q)===mienC?10:-4; if(n>d){ d=n; m=[a,f]; } }
  return {a:m[0]+(Math.random()-.5)*.02,f:m[1]}; },
 echecs(e){ if(S.p!=='tour'||e.d[e.t]!==moi) return; const V={p:1,n:3,b:3.1,r:5,q:9,k:200}, prix=x=>x==='.'?0:V[x.toLowerCase()], n=t=>[...Array(64).keys()].filter(q=>e.b[q]!=='.'&&blanc(e.b[q])===!t); let m=null, d=-1e9;
  for(const q of n(e.t)) for(const v of legaux(e,q)){ const r={...appliquer(e,q,v),t:1-e.t}; let s=prix(e.b[v])+Math.random()*.35+(3.5-Math.abs(3.5-v%8)+3.5-Math.abs(3.5-(v>>3)))*.05, pire=0; if(e.b[q].toLowerCase()==='p'&&(v<8||v>55)) s+=8; if(e.b[q].toLowerCase()==='k') s-=Math.abs(v-q)===2?-.6:.4;
   for(let z=0;z<64;z++) if(r.b[z]!=='.'&&blanc(r.b[z])===!r.t) for(const y of bruts(r,z)) if(r.b[y]!=='.'){ const pr=prix(r.b[y]), def=menacee(appliquer(r,z,y).b,y,!e.t); pire=Math.max(pire,pr-(def?prix(r.b[z])*.9:0)); }
   if(enEchec(r)){ s+=.3; if(![...Array(64).keys()].some(z=>legaux(r,z).length)) s+=1e4; } s-=pire; if(s>d){ d=s; m={d:q,v}; } } return m; },
 dino(e){ if(S.p!=='choix') return; if(JEUX.dino.coureur(e)===moi){ if(e.sk<0) return {s:-2}; } else if(JEUX.dino.maitre(e)===moi&&e.mo<0) return {w:-2}; },
 huit(e){ if(S.p!=='tour'||e.o[e.t]!==moi) return; const m=e.m[moi], l=m.filter(c=>JEUX.huit.peut(e,c)&&(!e.a||c===m.at(-1))); if(!l.length) return {p:1}; const c=l.find(c=>val(c)!==7)??l[0], n=[0,1,2,3].map(k=>m.filter(x=>coul(x)===k&&val(x)!==7).length); return {c,co:n.indexOf(Math.max(...n))}; },
 menteur(e,c,t){ const m=e.m[moi]; if(!m) return; const v=e.vs[e.v], q=e.o[e.t]; if(S.p==='pose'&&q===moi){ const l=m.filter(x=>val(x)===v), autres=m.filter(x=>val(x)!==v); if(!l.length) return {c:melange(autres).slice(0,chance(.25)?2:1)}; if(autres.length&&l.length<4&&chance(.2)) l.push(auPif(autres)); return {c:l.slice(0,4)}; }
  if(S.p==='doute'&&q!==moi&&!e.r[moi]&&t>2200) return m.filter(x=>val(x)===v).length+e.po.length>4||chance(e.po.length>2?.5:e.m[q].length<2?.6:.17)?{m:1}:{ok:1}; },
 bataille(e){ if(S.p==='tire'&&libreR(e)) return {t:1}; },
 mise(e){ if(S.p!=='mise'||!libreR(e)||!e.m[moi]) return; const but=e.v[e.i]+hasard(4)-1; return {c:[...e.m[moi]].sort((a,b)=>Math.abs(a-but)-Math.abs(b-but))[0]}; },
 vingtun(e){ const m=e.m[moi]; if(S.p==='tour'&&m&&!e.r[moi]) return JEUX.vingtun.total(m)<16+hasard(2)?{t:1,n:m.length}:{s:1}; },
 plusmoins(e){ if(S.p==='pari'&&libreR(e)) return {c:val(e.c)<6||val(e.c)===6&&chance(.5)?1:0}; },
 quide(e){ if(S.p==='vote'&&libreR(e)) return {v:auPif(e.o)}; },
 jamais(e){ if(S.p==='vote'&&libreR(e)) return {c:hasard(2)}; },
 gage(e,c,t){ if(S.p==='choix'&&e.c===moi&&t>3500) return chance(.65)?{x:auPif(REPLIQUES)}:{g:1}; if(S.p==='gage'&&e.b===moi) return {t:auPif(e.tr)}; if(S.p==='fait'&&e.c!==moi&&t>15000) return {v:1}; },
 connais(e,c,t){ if(!libreR(e)) return; if(S.p==='ecrire') return {non:1}; if(S.p==='vote'&&t>2500) return {c:hasard(JEUX.connais.item(e).c.length)}; },
 grill(e,c,t){ if(S.p!=='grill'||e.c!==moi||t<(c.a??=2500)) return; c.a=t+2800+hasard(3500); return e.jo&&chance(.12)?{jo:1,k2:e.k}:{x:auPif(REPLIQUES)}; },
 perso(e,c,t){ if(!libreR(e)) return; if(S.p==='ecrire') return {v:[auPif(['Quel appareil de la maison te fait le plus peur ?','Si tu étais un robot, tu servirais à quoi ?','C’est quoi ton bouton « arrêt » ?'])]}; if(S.p==='rep'&&t>5000) return {x:auPif(REPLIQUES)}; }
};

/* ---------- Jeux en direct ---------- */
let P={}; const memR={}, borne=(v,a,b)=>Math.max(a,Math.min(b,v));
function versR(x,y){ const n=Math.hypot(x,y); if(!n){ stick.id=null; stick.dx=stick.dy=0; return; } stick.id='robot'; stick.dx=x/n*60; stick.dy=y/n*60; }
/* La direction qui mène à la cible sans finir hors du terrain */
function sansTomber(m,x,y,sur,acc){ const g=Math.atan2(y-m.y,x-m.x); let mieux=-1e9, r=g; for(let k=0;k<16;k++){ const a=g+k*Math.PI/8; let n=Math.cos(a-g); for(const s of [.12,.3,.5,.75]) if(!sur(m.x+m.vx*s*.8+Math.cos(a)*acc*s*s/2,m.y+m.vy*s*.8+Math.sin(a)*acc*s*s/2)) n-=1.2/(s+.15); if(n>mieux){ mieux=n; r=a; } } P.sur=mieux>.4; return r; }
const plusPres=(m,l)=>Object.values(l).filter(o=>o!==m&&!o.mort).sort((a,b)=>Math.hypot(a.x-m.x,a.y-m.y)-Math.hypot(b.x-m.x,b.y-m.y))[0];
function chasser(m,t,l,sur,acc,portee){ if(t<(P.a||0)) return; P.a=t+90+hasard(90); const o=plusPres(m,l); if(!o) return versR(0,0); const d=Math.hypot(o.x-m.x,o.y-m.y), g=sansTomber(m,o.x+o.vx*.2,o.y+o.vy*.2,sur,acc); versR(Math.cos(g),Math.sin(g)); const face=Math.abs(angle(Math.atan2(o.y-m.y,o.x-m.x)-(m.a??g)));
  if(d<portee&&P.sur&&(l===W?.j&&S.jeu==='toupies'||face<.35)&&chance(.3)) veutTurbo=t; }
const PILOTE={
 voitures(m,t){ const p=PISTES[V.n], s=(t-V.dep)/1000, ob=obstacles(p,s+.25); chasser(m,t,V.a,(x,y)=>auSol(p,x,y)&&!dansUne(p.lave,x,y)&&Math.hypot(x-400,y-400)<zoneA(s)-15&&!ob.some(o=>o[3]!=='bump'&&Math.hypot(x-o[0],y-o[1])<o[2]+RA),700,230); },
 toupies(m,t){ const p=PISTES[TR.toupies.arene(S.e)], ob=obstacles(p,W.t); chasser(m,t,W.j,(x,y)=>auSol(p,x,y)&&!ob.some(o=>Math.hypot(x-o[0],y-o[1])<o[2]+34),760,230); },
 sumo(m,t){ const r=rayonSumo(W.t)-28; chasser(m,t,W.j,(x,y)=>Math.hypot(x-400,y-400)<r,880,170); },
 pong(m,t){ const b=W.b, s=m.k?-1:1; if(b.vy*s<=0) P.d=(Math.random()-.5)*130; let x=400; if(b.vy*s>0){ x=b.x+b.vx*Math.min(1.2,Math.abs((m.y-b.y)/b.vy)); const L=772; x=((x-14)%(2*L)+2*L)%(2*L); x=14+(x>L?2*L-x:x)+(P.d||0); } const n=m.x+borne(x-m.x,-7,7)*borne((t-(P.t||t))/16,.2,3); P.t=t; doigt.abs=[s>0?n:800-n,0]; },
 hockey(m,t){ const b=W.b, s=m.k?-1:1, chez=(b.y-400)*s>-20; if(!P.o||!chez) P.o=(chance(.5)?1:-1)*(9+Math.random()*20); let x=400+(b.x-400)*.45, y=m.k?125:675, v=430; if(chez){ const derr=(m.y-b.y)*s; if(derr>45&&Math.abs(b.x-m.x)<45){ x=b.x+P.o; y=b.y-s*70; v=900; } else if((m.k?b.y:800-b.y)<125){ x=b.x+(b.x>400?60:-60); y=b.y; v=600; if(Math.abs(m.x-b.x)<90) x=b.x; } else { x=b.x; y=b.y+s*105; v=620; } }
  const dt=Math.min(50,t-(P.t||t))/1000, d=Math.hypot(x-m.x,y-m.y)||1, k=Math.min(1,v*dt/d), X=m.x+(x-m.x)*k, Y=m.y+(y-m.y)*k; P.t=t; doigt.abs=s>0?[X,Y]:[800-X,800-Y]; },
 course(m){ const l=circuit(S.e), N=l.length, v=Math.hypot(m.vx,m.vy), pt=k=>l[((m.av+k)%N+N)%N], cap=k=>{ const a=pt(k), b=pt(k+1); return Math.atan2(b[1]-a[1],b[0]-a[0]); }, q=pt(2+Math.round(v/130)), d=angle(Math.atan2(q[1]-m.y,q[0]-m.x)-m.a); let vm=330; for(let k=0;k<8;k++) vm=Math.min(vm,150+k*14+95/(.25+Math.abs(angle(cap(k+2)-cap(k)))*2)); vm*=.93; stick.id=null; const frein=v>vm+25; touches.h=v<vm?1:0; touches.b=frein?1:0; const g=Math.abs(d)>.05?Math.sign(d)*(frein?-1:1):0; touches.d=g>0?1:0; touches.g=g<0?1:0; },
 serpents(m,t){ if(t<(P.a||0)) return; P.a=t+70; const v=Math.hypot(m.vx,m.vy)||150, murs=[]; for(const i in W.j){ const l=W.j[i].tr, n=i===moi?l.length-9:l.length; for(let k=0;k<n;k+=2) if(!l[k][2]) murs.push(l[k]); }
  const vie=r=>{ let {x,y,a}=m; for(let s=0;s<26;s++){ a+=s<11?r*(2.7+v*.004)*.05:0; x+=Math.cos(a)*v*.05; y+=Math.sin(a)*v*.05; if(x<26||y<26||x>774||y>774||murs.some(q=>Math.abs(q[0]-x)<15&&Math.abs(q[1]-y)<15)) return s; } return 26; }; let r=0, n=vie(0)+(P.r?0:.5); for(const k of [-1,-.5,.5,1]){ const q=vie(k)+(P.r===k?.6:0)+Math.random()*.3; if(q>n){ n=q; r=k; } } if(n>25&&chance(.03)) r=auPif([-1,1]); P.r=r; const g=m.a+r*.17; r?versR(Math.cos(g),Math.sin(g)):versR(Math.cos(m.a),Math.sin(m.a)); },
 epee(m,t){ if(t<(P.a||0)) return; P.a=t+130+hasard(130); const o=plusPres(m,W.j); if(!o) return versR(0,0); const s=o.x>m.x?1:-1, d=Math.abs(o.x-m.x); if(o.f===1&&d<150&&chance(.45)) return versR(0,1); if(d>112) return versR(s,chance(.05)?-2:0); if(chance(.42)) veutTurbo=t; versR(chance(.25)?-s:0,0); },
 combat(m,t){ if(t<(P.a||0)) return; P.a=t+130+hasard(130); const o=plusPres(m,W.j); if(!o) return versR(0,0); const s=o.x>m.x?1:-1, d=Math.abs(o.x-m.x); if(COUPS[o.f]&&d<160&&chance(.45)) return versR(0,1); if(d>105) return versR(s,chance(.05)?-2:0); if(chance(.5)) ordre={c:m.en>=100?'super':chance(.6)?'poing':'pied',t}; versR(chance(.2)?-s:0,0); },
 dino(m,t){ if(JEUX.dino.coureur(S.e)!==moi){ if(t>(P.a??=t+900)){ P.a=t+500+hasard(900); JEUX.dino.poser(auPif(['sol','air','trou','sol','air','trou','rafale','turbo','piece'])); } return; }
  const v=m.vx||400; touches.h=touches.b=0; P.r??={}; for(const [x,g] of [...W.pieges].sort((a,b)=>a[0]-b[0])){ const d=x-m.x; if(g>2||d<-48) continue; if(P.r[x]??=chance(.06)) continue; if(g===1){ if(d<v*.12+48) touches.b=1; } else if(d>0&&d<v*enLAir()/2+8) touches.h=1; break; } }
};
function piloter(m,t){ const k=S.jeu+S.pas; if(P.k!==k){ P={k}; versR(0,0); for(const q in touches) touches[q]=0; } if(m&&!m.mort) PILOTE[S.jeu]?.(m,t); }

if(robot){
  let c={pas:-1}, prochain=0;
  setInterval(()=>{ if(!S?.jeu||S.p==='salon'||S.p==='bilan'||!S.j[moi]) return; const t=performance.now(); if(c.pas!==S.pas) c={pas:S.pas,t0:t,d:S.jeu==='reflexe'?0:700+hasard(1500)}; if(t-c.t0<c.d||t<prochain) return; const a=CERVEAU[S.jeu]?.(S.e,c,t-c.t0); if(a){ agir(a); prochain=t+700; } },110);
  (async()=>{ code=location.hash.slice(1); pseudo='🤖 Robot'; entre=Date.now(); await preparer(); brancher(); })();
}
