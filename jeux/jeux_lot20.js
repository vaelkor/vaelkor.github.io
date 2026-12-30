'use strict';
// Lot 20 : 20 jeux « famille et petits » (simples, colorés, presque sans lecture). Tout est rangé dans une fonction : aucune variable globale.
(()=>{
/* ---------- Petits outils ---------- */
const hors=i=>!S.j[i]||S.j[i].abs;
const lcg=x=>(x*48271)%2147483647;
const hx=(g,k)=>{ let x=((g+k*7919)%2147483646)+1; for(let i=0;i<3;i++) x=lcg(x); return x; };
const em=(x,t='2.6rem')=>`<span style="font-size:${t};line-height:1.1">${x}</span>`;
const manche=(i,n)=>`<p class="centre">Manche ${i+1} sur ${n}</p>`;
// Points par place (égalités comprises), du meilleur au moins bon
function classer(l){ l.sort((a,b)=>b[1]-a[1]); l.forEach(([p,s],i)=>{ const k=l.findIndex(x=>x[1]===s); gagner(p,place[Math.min(3,k)]); }); }
// Autres éléments d'une liste (pour les pièges), sans doublon de valeur et hors groupe interdit
function autres(L,k,n,ok=()=>true){ const vu=new Set([L[k][1]]), r=[]; for(const i of melange([...L.keys()])){ if(i===k||vu.has(L[i][1])||!ok(i)) continue; vu.add(L[i][1]); r.push(L[i][1]); if(r.length===n) break; } return r; }

const st=document.createElement('style');
st.textContent=`.c0-big{font-size:4.4rem;line-height:1.15;text-align:center}
.c0-piste{position:relative;height:48px;margin:6px 0;border-radius:12px;background:var(--c2);border-left:10px solid var(--cl);overflow:hidden}.c0-piste span{position:absolute;top:2px;font-size:2rem;line-height:1;transform:scaleX(-1);transition:left .9s}.c0-piste b{position:absolute;right:6px;top:10px;font-size:1.3rem}.c0-piste small{position:absolute;left:6px;bottom:1px;font-size:.7rem;opacity:.85;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:80%}
.c0-tour{display:flex;flex-direction:column-reverse;align-items:center;min-height:120px;justify-content:flex-start;margin:8px auto}.c0-tour i{display:block;width:84px;height:16px;border-radius:4px;margin-top:2px;box-shadow:inset 0 -3px #0003}.c0-tour.tombe i{animation:c0chute .9s ease-in forwards}
@keyframes c0chute{to{transform:translateY(40px) rotate(70deg);opacity:0}}
.c0-gonfle{display:inline-block;animation:c0souffle 1s ease-in-out infinite alternate}@keyframes c0souffle{to{transform:scale(1.08) rotate(4deg)}}
.c0-train{display:flex;flex-wrap:wrap;justify-content:center;align-items:center;gap:4px;font-size:2rem;line-height:1.4}.c0-train span{background:var(--c2);border-radius:10px;padding:2px 6px}
.c0-jauge{height:16px;border-radius:9px;background:var(--c2);overflow:hidden;flex:1}.c0-jauge i{display:block;height:100%;background:var(--v);border-radius:9px;transition:width .2s}
.c0-ligne{display:flex;align-items:center;gap:8px;padding:5px 0}.c0-ligne b{min-width:5.5em;font-weight:650;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.c0-mod{display:grid;gap:4px;margin:6px auto;width:min(170px,40vw)}.c0-mod span{aspect-ratio:1;border-radius:6px}
.c0-num{position:relative}.c0-num em{position:absolute;top:2px;right:6px;font-style:normal;font-size:.9rem;background:var(--j);color:#2b2100;border-radius:99px;padding:0 6px}
.c0-roi{font-size:1.6rem;text-align:center;font-weight:750}`;
document.head.append(st);

/* ---------- Banques ---------- */
// [bruit, qui, groupe (deux du même groupe ne sont jamais proposés ensemble)]
const CRIS=[['Meuh !','🐄'],['Coin-coin !','🦆'],['Ouaf ouaf !','🐶'],['Miaou !','🐱'],['Cocorico !','🐓','p'],['Bêêê !','🐑'],['Groin groin !','🐷'],['Cot cot codet !','🐔','p'],['Coâ coâ !','🐸'],
 ['Hou hou !','🦉','o'],['Cui-cui !','🐦','o'],['Bzzzz !','🐝'],['Roooaaar !','🦁','f'],['Hiiiii !','🐴'],['Sssss !','🐍'],['Glou glou !','🦃','p'],['Aouuuuh !','🐺','f'],['Couic couic !','🐭'],['Pouêêêt !','🐘'],
 ['Grrrr !','🐻','f'],['Ouh ouh ah ah !','🐒'],['Rou-rou !','🕊️','o'],['Cri-cri !','🦗'],['Ouin ouin !','👶'],['Tchou tchou !','🚂','v'],['Pin-pon !','🚒','v'],['Tic-tac !','⏰','s'],['Vroum vroum !','🏎️','v'],
 ['Ding dong !','🔔','s'],['Atchoum !','🤧'],['Plouf !','🏊'],['Toc toc !','🚪'],['Driiing !','☎️','s'],['Boum !','💥'],['Miam miam !','😋'],['Ploc ploc !','💧'],['Hip hip hourra !','🎉']];
// Tous d'accord ? : [question, 4 choix « emoji » ou « emoji petit mot »]
const DACCORD=[['Le meilleur goûter ?','🍪','🍫','🍎','🥐'],['L’animal le plus mignon ?','🐶','🐱','🐰','🐹'],['La plus belle couleur ?','🔴','🔵','🟢','🟡'],['La meilleure glace ?','🍓','🍫','🍋','🥥'],
 ['Le plus rigolo ?','🤡','🐵','🦆','🐧'],['Le meilleur fruit ?','🍓','🍌','🍉','🍇'],['Les vacances de rêve ?','🏖️ Plage','⛷️ Ski','🏕️ Camping','🏰 Château'],['Le meilleur repas ?','🍕','🍔','🍝','🍟'],
 ['Le super-pouvoir ?','🕊️ Voler','👻 Invisible','⚡ Super vite','💪 Super fort'],['Le meilleur dessert ?','🍰','🍩','🍮','🧁'],['Le plus beau métier ?','🧑‍🚒','🧑‍🚀','🧑‍⚕️','🧑‍🍳'],['L’animal de la ferme préféré ?','🐄','🐷','🐑','🐔'],
 ['Le meilleur jeu dehors ?','⚽','🚲','🪁','🤸'],['Le meilleur moment de la journée ?','🌅 Matin','☀️ Midi','🌇 Soir','🌙 Nuit'],['La meilleure saison ?','❄️ Hiver','🌸 Printemps','☀️ Été','🍂 Automne'],['L’animal sauvage préféré ?','🦁','🐘','🦒','🐼'],
 ['Le meilleur légume ?','🥕','🥦','🍅','🌽'],['Le plus beau véhicule ?','🚀','🚂','🚁','🏎️'],['La meilleure boisson ?','🧃','🥛','🥤','💧'],['Le meilleur instrument ?','🎸','🥁','🎹','🎺'],
 ['L’animal de la mer préféré ?','🐬','🐙','🐢','🦈'],['Le meilleur doudou ?','🧸','🐰','🦄','🐶'],['Le meilleur sport ?','⚽','🏀','🎾','🏊'],['La meilleure fête ?','🎂 Anniversaire','🎄 Noël','🎃 Halloween','🎆 Nouvel An'],
 ['Le meilleur petit-déjeuner ?','🥐','🥞','🥣','🍞'],['La pire corvée ?','🧹 Balayer','🛁 Le bain','🪥 Les dents','🧸 Ranger'],['La créature magique préférée ?','🦄','🐉','🧚','🧜'],['Le plus joli insecte ?','🐞','🦋','🐝','🐜'],
 ['Sur la pizza, il faut…','🧀','🍄','🍍','🫒'],['Le plus beau temps ?','☀️','🌧️','❄️','🌈'],['Le plus bel oiseau ?','🦜','🦉','🐧','🦩'],['La meilleure cabane ?','🌳 Dans un arbre','🏰 Château fort','⛺ Tente','🛋️ En coussins'],
 ['Le meilleur bonbon ?','🍬','🍭','🍫','🍡'],['À la plage, le mieux c’est…','🏰 Château de sable','🏊 Nager','🐚 Coquillages','🍦 Glace']];
const ESCARGOTS=[['#e63946','rouge'],['#2b7fff','bleu'],['#ffd60a','jaune'],['#2a9d5c','vert']], ARRIVEE=14;
const TOUR_C=['#ff5d73','#ffd23f','#3ec1ff','#46d27a','#b17cff','#ff9f43'];
// [animal, ce qu'il mange, 3 pièges qu'il ne mange pas]
const REPAS=[['🐰','🥕','🦴','🐟','🥩'],['🐒','🍌','🦴','🧀','🐟'],['🐄','🌾','🐟','🥩','🦴'],['🐿️','🌰','🐟','🥩','🦴'],['🐝','🌸','🥩','🧀','🐟'],['🐼','🎋','🐟','🧀','🦴'],['🐱','🐟','🥕','🌸','🎋'],
 ['🐶','🦴','🌸','🎋','🌾'],['🐭','🧀','🥩','🐟','🦐'],['🐦','🪱','🥩','🧀','🦴'],['🐻','🍯','🎋','🦴','🧀'],['🐨','🍃','🥩','🐟','🧀'],['🐔','🌽','🪵','🦴','🎋'],['🐌','🥬','🥩','🐟','🦴'],['🦒','🌿','🐟','🥩','🧀'],
 ['🐧','🐟','🥕','🌽','🍌'],['🐸','🪰','🥕','🌽','🍌'],['🦔','🐛','🍌','🎋','🧀'],['🐴','🌾','🐟','🥩','🦴'],['🐹','🌻','🥩','🐟','🦴'],['🦊','🐔','🎋','🌸','🥬'],['🦁','🥩','🥕','🌸','🥬'],['🦈','🐟','🥕','🌽','🍌'],
 ['🦉','🐭','🥕','🍌','🎋'],['🐳','🦐','🥕','🌽','🍌'],['🦩','🦐','🥩','🧀','🦴'],['🐑','🌿','🥩','🐟','🦴'],['🦇','🦟','🥩','🧀','🦴'],['🕷️','🪰','🥕','🧀','🍌'],['🐢','🥬','🥩','🦴','🧀'],['🦫','🪵','🐟','🥩','🧀'],
 ['🐘','🍉','🥩','🐟','🦴'],['🦜','🍎','🥩','🐟','🧀'],['🐊','🐟','🥕','🌸','🍌']];
const JOBS=[['🧑‍🚒','Pompier'],['🧑‍🍳','Cuisinier'],['🧑‍⚕️','Docteur'],['🧑‍🌾','Fermier'],['🧑‍🔧','Garagiste'],['🧑‍🏫','Prof'],['🧑‍🎨','Peintre'],['🧑‍🚀','Astronaute'],['🧑‍✈️','Pilote'],['👮','Policier'],['🧑‍🔬','Scientifique'],['🧑‍🎤','Chanteur'],['🕵️','Détective'],['👷','Maçon'],['🧑‍⚖️','Juge'],['🧑‍💻','Informaticien']];
const JOBS_PROCHES={7:[8],8:[7],10:[12],12:[10]};
const OUTILS=[['🚒',0],['🧯',0],['🔥',0],['🍳',1],['🎂',1],['🥘',1],['🩺',2],['💊',2],['🌡️',2],['🩹',2],['🚜',3],['🐄',3],['🌾',3],['🔧',4],['🔩',4],['📚',5],['🧮',5],['🎨',6],['🖌️',6],['🖼️',6],
 ['🚀',7],['🪐',7],['🛰️',7],['✈️',8],['🛫',8],['🚔',9],['🚓',9],['🔬',10],['🧪',10],['🎤',11],['🎶',11],['🔍',12],['👣',12],['🧱',13],['🏗️',13],['⚖️',14],['💻',15],['⌨️',15],['🖱️',15]];
const SAISONS=[['❄️','Hiver'],['🌸','Printemps'],['☀️','Été'],['🍂','Automne']];
const SAISON_Q=[['⛄',0],['🎄',0],['🛷',0],['🧣🧤',0],['🎅',0],['🏂',0],['⛷️',0],['🥶',0],['🌨️',0],
 ['🌷',1],['🐣',1],['🐰🥚',1],['🌱',1],['🐝🌼',1],['🦋🌼',1],['🧺🥚',1],['🌦️🌷',1],
 ['🏖️',2],['🍉',2],['🍦',2],['🩴',2],['🏊',2],['⛱️',2],['🌻',2],['🏰🪣',2],['🥵',2],['🏕️',2],
 ['🍁',3],['🍄',3],['🌰',3],['🎃',3],['🍇',3],['🍎🧺',3],['🐿️🌰',3]];
const TRAIN_SETS=[['🔴','🔵','🟡','🟢','🟣','🟠'],['🐶','🐱','🐰','🐸','🐷','🐵'],['🍎','🍌','🍇','🍓','🍐','🍊'],['⭐','❤️','🌙','☀️','☁️','⚡'],['🚗','🚲','🚀','⛵','🚁','🚜']];
const MOTIFS=['AB','AAB','ABB','ABC','AABB','ABAC','ABCB'];
// Prépare le sac : où on va, et ce qui va avec. neutre = ni bon ni piège pour ce lieu
const LIEUX={N:['⛄','À la neige',''],P:['🏖️','À la plage','S'],L:['🌧️','Sous la pluie','N'],D:['🛏️','Au lit',''],S:['⚽','Au sport','P'],A:['🎂','À l’anniversaire','']};
const SAC=[['🧣','N'],['🧤','N'],['🧥','NL'],['🎿','N'],['🛷','N'],['⛸️','N'],['🥾','NL'],['👙','P'],['🩴','P'],['🕶️','P'],['👒','P'],['🧴','P'],['🪣','P'],['🛟','P'],['🤿','P'],['🩳','PS'],
 ['☂️','L'],['🌂','L'],['🧸','D'],['📖','D'],['🪥','D'],['🥛','D'],['🏀','S'],['👟','S'],['🏓','S'],['🎾','S'],['🚲','S'],['🎁','A'],['🎈','A'],['🎉','A'],['🕯️','A'],['🍰','A']];
const TRI_C=[['#e63946','Rouge'],['#ffd60a','Jaune'],['#2a9d5c','Vert'],['#2b7fff','Bleu']];
const TRI=[['🍓',0],['🍒',0],['🍅',0],['🌹',0],['🚒',0],['❤️',0],['🍎',0],['🐞',0],['🌶️',0],['🍌',1],['🌻',1],['🐤',1],['🌽',1],['🧀',1],['🍋',1],['⭐',1],['🚕',1],['💛',1],
 ['🥦',2],['🥒',2],['🐸',2],['🍀',2],['🌲',2],['🐢',2],['🍏',2],['🥬',2],['💚',2],['🫐',3],['🐳',3],['💙',3],['👖',3],['🧢',3],['💧',3],['🌊',3],['🥶',3]];
const TAILLES=[['🐜','Fourmi',.004],['🐞','Coccinelle',.007],['🐝','Abeille',.015],['🍒','Cerise',.02],['🍓','Fraise',.03],['🐌','Escargot',.035],['🍎','Pomme',.08],['🐭','Souris',.09],['🐹','Hamster',.12],
 ['🍉','Pastèque',.35],['🐇','Lapin',.4],['🐱','Chat',.45],['🐶','Chien',.7],['🚲','Vélo',1.7],['🐄','Vache',2.4],['🚗','Voiture',4.2],['🐊','Crocodile',4.5],['🦒','Girafe',5],['🐘','Éléphant',6.5],
 ['🚌','Bus',12],['🌳','Arbre',15],['🦕','Diplodocus',26],['🐳','Baleine',27],['🏢','Immeuble',50],['✈️','Avion',70],['🚢','Paquebot',300],['⛰️','Montagne',4000],['🌙','Lune',3474000],['🌍','Terre',12742000],['☀️','Soleil',1392000000]];
const VALISE=['🧸','🕶️','👒','🧴','🪥','📖','🎒','🧦','👕','🩳','👟','🧢','🎈','🪀','🪁','🔦','🧭','📷','🍎','🍌','🧃','🍪','🎧','🧩','🎲','⚽','🏓','🛟','🤿','🪣','🖍️','🦖','🚂','🎸','🔑','☂️'];
const BETES=['🐢','🐇','🦊','🐸','🐷','🐻','🐼','🐔','🐭','🐱'];
const LOTO=['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔','🐧','🐦','🦆','🦉','🐴','🦄','🐝','🐢'];
const ROI=['🐶','🐱','🐰','🐸','🐷','🐵','🦁','🐮','🐔','🐻','🐼','🐨','🦊','🐯','🐧','🐙','🦒','🐘'];
const L3=[[0,1,2],[3,4,5],[6,7,8],[0,3,6],[1,4,7],[2,5,8],[0,4,8],[2,4,6]];
const PISTE=20, CASES={3:'🍄',6:'🌈',9:'🕳️',11:'🍄',14:'🌈',16:'🕳️',18:'🕳️'};
const COLS=['var(--c)','#ff5d73','#ffd23f','#3ec1ff'];

/* ---------- Jeux à questions (qcm vient de jeux13.js) ---------- */
const trainGen=e=>{ const lvl=Math.min(MOTIFS.length,2+e.i), m=MOTIFS[hasard(lvl)], set=melange(auPif(TRAIN_SETS)), L=Math.max(5,m.length*2+hasard(m.length)), seq=Array.from({length:L+1},(_,k)=>set[m.charCodeAt(k%m.length)-65]), bon=seq[L];
 return melQ(`<p>Quel wagon vient après ?</p><div class="c0-train">🚂${seq.slice(0,L).map(x=>`<span>${x}</span>`).join('')}<span>❓</span></div>`,em(bon),set.filter(x=>x!==bon).slice(0,3).map(x=>em(x))); };

/* ---------- Sélection multiple (sac, valise) ---------- */
const multi={
 action(e,p,a,n){ if(S.p!=='q'||hors(p)||e.ok[p]) return; if(a.ok===1){ e.ok[p]=1; if(actifs().every(i=>e.ok[i])) this.res(e); return; }
  if(!Number.isInteger(a.t)||a.t<0||a.t>=n) return; const s=e.s[p]||(e.s[p]=[]), k=s.indexOf(a.t); if(k<0) s.push(a.t); else s.splice(k,1); },
 res(e){ for(const p of S.ordre){ const s=e.s[p]||[]; if(!s.length) continue; const g=s.filter(i=>e.bon.includes(i)).length, b=s.length-g; let w=g*20-b*15; if(g===e.bon.length&&!b) w+=20; e.w[p]=Math.max(0,w); gagner(p,e.w[p]); } phase('res',4500); },
 grille(e,col){ const r=S.p==='res', s=e.s[moi]||[], fige=r||e.ok[moi]||hors(moi);
  return gx(col,e.l.map((x,i)=>{ const pris=s.includes(i), cl=r?(e.bon.includes(i)?'bon':pris?'faux':'pale'):pris?'sel':''; return `<button ${fige?'disabled':`data-a='{"t":${i}}'`} class="${cl}" style="opacity:1;--ft:2.2rem">${x}</button>`; }),'max-width:440px'); },
 bas(e){ if(S.p==='res') return S.ordre.filter(i=>e.s[i]?.length).map(i=>rang(nom(i),'+'+(+e.w[i]||0))).join('')||'<p class="centre">Personne n’a rien choisi !</p>';
  if(hors(moi)) return ''; return e.ok[moi]?`<p class="centre">C’est validé ! ${Object.keys(e.ok).length} sur ${actifs().length} ont fini…</p>`:`<button class="pri large" style="width:100%" data-a='{"ok":1}'>✅ C’est bon !</button>`; },
 robot(e,c,t,bons,n){ if(S.p!=='q'||e.ok[moi]||t<1500) return; c.plan??=[...Array(n).keys()].filter(i=>bons.includes(i)?chance(.82):chance(.12)); if(c.plan.length) return {t:c.plan.shift()}; return {ok:1}; }
};

/* ---------- Le potager : état d'une case au temps t ---------- */
const plante=(g,i,t)=>{ const P=2600+hx(g,i)%1900, o=hx(g,i+50)%P, cy=Math.floor((t+o)/P), u=((t+o)%P)/P; return {cy,s:u<.25?0:u<.55?1:u<.85?2:3}; };
const FRUITS=['🍅','🥕','🍓'];
const modele=(e)=>{ const n=[3,4,4][e.i]||4, nc=[2,2,3][e.i]||3, m=Array.from({length:n*n},(_,j)=>hx(e.g,j)%(nc+1)); for(let j=0;m.filter(Boolean).length<n;j+=3) m[j%m.length]=1+j%nc; return {n,nc,m}; };

Object.assign(JEUX,{
/* 1 */ c0cris:qcm({ico:'🐮',nom:'Qui fait ce bruit ?',txt:'Meuh, pin-pon, cocorico : trouve qui c’est',n:10,duree:12000,
  debut(e){ e.q=tirerNeuf('C0CRIS',CRIS.length,10); },
  gen:e=>{ const k=e.q[e.i], g=CRIS[k][2]; return melQ(`<p>Qui fait ce bruit ?</p><h2 style="font-size:2.1rem">« ${CRIS[k][0]} »</h2>`,em(CRIS[k][1],'3rem'),autres(CRIS,k,3,i=>!g||CRIS[i][2]!==g).map(x=>em(x,'3rem'))); }}),

/* 2 */ c0daccord:{ico:'🤝',nom:'Tous d’accord ?',txt:'Choisis ton préféré… et pense comme les autres : le plus gros groupe gagne',
  init(e){ e.q=tirerNeuf('C0DACCORD',DACCORD.length,8); e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; e.n=[0,0,0,0]; e.tous=false; phase('q',15000); },
  action(e,p,a){ if(S.p!=='q'||hors(p)||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>3) return; e.r[p]=a.c; if(tous(e.r)) this.res(e); },
  res(e){ const n=[0,0,0,0]; for(const p in e.r) n[e.r[p]]++; const m=Math.max(...n), tot=Object.keys(e.r).length; e.n=n; e.tous=tot>=2&&m===tot;
   for(const p in e.r) if(m>=2&&n[e.r[p]]===m) e.w[p]=e.tous?80:50; for(const p in e.w) gagner(p,e.w[p]); phase('res',5000); },
  fin(e){ if(S.p==='q') this.res(e); else if(++e.i<8) this.tour(e); else terminer(); },
  vue(e){ const [q,...o]=DACCORD[e.q[e.i]], r=S.p==='res', m=e.r[moi], max=Math.max(...e.n);
   const bt=o.map((x,i)=>{ const [ic,...lb]=x.split(' '), qui=r?S.ordre.filter(p=>e.r[p]===i).map(nom).join(', '):'';
    return `<button ${r||m!==undefined||hors(moi)?'disabled':`data-a='{"c":${i}}'`} class="${r&&max>=2&&e.n[i]===max?'bon':m===i?'sel':''}" style="opacity:1;aspect-ratio:auto;padding:10px 4px">${em(ic,'2.8rem')}${lb.length?`<small>${lb.join(' ')}</small>`:''}${r?`<small><b>${e.n[i]}</b> ${qui}</small>`:''}</button>`; });
   const bas=r?`<h2 class="centre">${e.tous?'🎉 Tous d’accord ! +80 pour tout le monde':max>=2?'Le plus gros groupe gagne +50 !':'Personne n’est d’accord… 0 point !'}</h2>`:m!==undefined?attente(e):'<p class="centre">Choisis ce que tu préfères… et essaie de choisir comme les autres !</p>';
   return {a:`<p class="centre">${e.i+1} sur 8</p><div class="carte centre"><h2>${q}</h2></div>`,b:gx(2,bt,'max-width:420px'),d:bas}; }},

/* 3 */ c0repas:qcm({ico:'🥕',nom:'Qui mange quoi ?',txt:'Donne à chaque animal son repas préféré',n:10,duree:12000,
  debut(e){ e.q=tirerNeuf('C0REPAS',REPAS.length,10); },
  gen:e=>{ const [a,b,...p]=REPAS[e.q[e.i]]; return melQ(`<p>Qu’est-ce qu’il mange ?</p><div class="c0-big">${a}</div>`,em(b,'3rem'),p.map(x=>em(x,'3rem'))); }}),

/* 4 */ c0metiers:qcm({ico:'🧑‍🚒',nom:'Les métiers',txt:'Qui se sert de ça ? Pompier, docteur, fermier…',n:10,duree:13000,
  debut(e){ e.q=tirerNeuf('C0METIERS',OUTILS.length,10); },
  gen:e=>{ const [o,j]=OUTILS[e.q[e.i]], ex=JOBS_PROCHES[j]||[], f=k=>`${em(JOBS[k][0],'2.4rem')}<br><small>${JOBS[k][1]}</small>`;
   return melQ(`<p>Qui se sert de ça ?</p><div class="c0-big">${o}</div>`,f(j),melange([...JOBS.keys()].filter(k=>k!==j&&!ex.includes(k))).slice(0,3).map(f)); }}),

/* 5 */ c0saisons:qcm({ico:'🍂',nom:'Les saisons',txt:'Bonhomme de neige ou glace à l’eau : c’est quand ?',n:10,duree:12000,
  debut(e){ e.q=tirerNeuf('C0SAISONS',SAISON_Q.length,10); },
  gen:e=>{ const [x,s]=SAISON_Q[e.q[e.i]]; return {q:`<p>C’est quelle saison ?</p><div class="c0-big">${x}</div>`,c:SAISONS.map(([i,n])=>`${em(i,'2.2rem')}<br><small>${n}</small>`),b:s}; }}),

/* 6 */ c0train:qcm({ico:'🚂',nom:'Le petit train',txt:'Rouge, bleu, rouge, bleu… quel wagon après ?',n:8,duree:15000,gen:trainGen}),

/* 7 */ c0escargots:{ico:'🐌',nom:'La course d’escargots',txt:'Parie sur un escargot, puis donne ta salade au bon moment !',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.b={}; e.pos=[0,0,0,0]; e.n=0; e.gagne=[]; e.w={}; e.der=null; phase('pari',12000); },
  action(e,p,a){ if(hors(p)) return;
   if(S.p==='pari'&&e.r[p]===undefined&&Number.isInteger(a.c)&&a.c>=0&&a.c<4){ e.r[p]=a.c; if(tous(e.r)) phase('pas',1100); }
   else if(S.p==='pas'&&e.r[p]!==undefined&&!e.b[p]&&Number.isInteger(a.k)&&a.k>=0&&a.k<4&&Math.max(...e.pos)<ARRIVEE){ e.b[p]=a.k+1; e.pos[a.k]+=2; e.der=[p,a.k]; } },
  fin(e){ if(S.p==='pari') return phase('pas',1100);
   if(S.p==='pas'){ if(Math.max(...e.pos)<ARRIVEE){ for(let k=0;k<4;k++) e.pos[k]+=[0,1,1,2][hasard(4)]; e.n++; }
    const m=Math.max(...e.pos); if(m<ARRIVEE&&e.n<60) return phase('pas',1100);
    e.gagne=[0,1,2,3].filter(k=>e.pos[k]===m); const win=Object.keys(e.r).filter(p=>e.gagne.includes(e.r[p])), pts=win.length?Math.max(30,Math.round(150/win.length)):0;
    for(const p of win){ e.w[p]=pts; gagner(p,pts); } return phase('res',5000); }
   if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const ph=S.p, m=e.r[moi], a=manche(e.i,3);
   const pistes=ESCARGOTS.map(([c,n],k)=>{ const qui=ph==='pari'?'':S.ordre.filter(p=>e.r[p]===k).map(nom).join(', ');
    return `<div class="c0-piste" style="--cl:${c}"><span style="left:${Math.min(86,e.pos[k]/ARRIVEE*86)}%">🐌</span><b>🏁</b>${qui?`<small>${qui}</small>`:''}</div>`; }).join('');
   const nomE=k=>'l’escargot '+ESCARGOTS[k][1];
   let h, bas='';
   if(ph==='pari'){ h=m===undefined?'Sur quel escargot tu paries ?':'Pari enregistré ! On attend les autres…';
    bas=m===undefined&&!hors(moi)?gx(4,ESCARGOTS.map(([c,n],k)=>`<button data-a='{"c":${k}}' style="--fc:${c};--ft:2.4rem" aria-label="Escargot ${n}">🐌</button>`),'max-width:420px')+'<p class="centre"><small>Moins vous êtes sur le gagnant, plus il rapporte (150 à partager).</small></p>':attente(e); }
   else if(ph==='pas'){ h=e.der?`🥬 ${nom(e.der[0])} donne sa salade à ${nomE(e.der[1])} : +2 !`:'C’est parti ! Allez, allez !';
    bas=m!==undefined&&!e.b[moi]?'<p class="centre">Donne ta salade 🥬 à un escargot : il avance de 2 ! (une seule fois)</p>'+gx(4,ESCARGOTS.map(([c,n],k)=>`<button data-a='{"k":${k}}' style="--fc:${c};--ft:2rem" aria-label="Salade à l’escargot ${n}">🥬</button>`),'max-width:420px'):m!==undefined?`<p class="centre">Tu as donné ta salade à ${nomE(e.b[moi]-1)} 🥬</p>`:''; }
   else { h=`🏁 ${e.gagne.map(nomE).join(' et ')} ${e.gagne.length>1?'gagnent':'gagne'} !`;
    bas=S.ordre.filter(p=>e.r[p]!==undefined).map(p=>rang(nom(p),e.w[p]?'✅ +'+e.w[p]:'❌')).join(''); }
   return {a:a+`<h2 class="centre">${h}</h2>`,b:`<div class="carte">${pistes}</div>`,d:bas}; }},

/* 8 */ c0sac:{ico:'🎒',nom:'Prépare le sac !',txt:'Plage, neige ou dodo : choisis ce qu’il faut emporter',
  init(e){ e.i=0; e.der=''; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const k=melange(Object.keys(LIEUX)).find(x=>x!==e.der); e.der=e.lieu=k; const neutre=LIEUX[k][2];
   const bons=melange(SAC.filter(o=>o[1].includes(k))).slice(0,3+hasard(2)), mauv=melange(SAC.filter(o=>!o[1].includes(k)&&![...neutre].some(n=>o[1].includes(n)))).slice(0,8-bons.length);
   e.l=melange([...bons,...mauv]).map(o=>o[0]); e.bon=e.l.map((x,i)=>bons.some(o=>o[0]===x)?i:-1).filter(i=>i>=0); e.s={}; e.ok={}; e.w={}; phase('q',25000); },
  action(e,p,a){ multi.action.call(this,e,p,a,e.l.length); }, res(e){ multi.res(e); },
  fin(e){ if(S.p==='q') this.res(e); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const [i,n]=LIEUX[e.lieu]; return {a:manche(e.i,6)+`<div class="carte centre"><div class="c0-big">${i}</div><h2>${n}</h2><p>${S.p==='res'?'Voilà ce qu’il fallait prendre :':'Touche tout ce qu’il faut emporter !'}</p></div>`,b:multi.grille(e,4),d:multi.bas(e)}; }},

/* 9 */ c0valise:{ico:'🧳',nom:'La valise des vacances',txt:'Regarde la valise, puis retrouve tout ce qu’il y avait dedans',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const k=3+e.i, n=k<=4?9:12, l=melange(VALISE).slice(0,n); e.m=l.slice(0,k); e.l=melange(l); e.bon=e.l.map((x,i)=>e.m.includes(x)?i:-1).filter(i=>i>=0); e.s={}; e.ok={}; e.w={}; phase('voir',2500+k*600); },
  action(e,p,a){ multi.action.call(this,e,p,a,e.l.length); }, res(e){ multi.res(e); },
  fin(e){ if(S.p==='voir') phase('q',25000); else if(S.p==='q') this.res(e); else if(++e.i<5) this.tour(e); else terminer(); },
  vue(e){ const a=manche(e.i,5); if(S.p==='voir') return {a,b:`<div class="carte centre"><div class="gros">🧳</div><h2>Dans la valise, il y a…</h2><div style="font-size:3rem;line-height:1.3">${e.m.join(' ')}</div><p>Retiens bien !</p></div>`};
   return {a:a+`<h2 class="centre">${S.p==='res'?'Voici ce qu’il y avait :':'🧳 Qu’est-ce qu’il y avait dans la valise ?'}</h2>`,b:multi.grille(e,e.l.length>9?4:3),d:multi.bas(e)}; }},

/* 10 */ c0tri:course1({ico:'🎨',nom:'Trie les couleurs',txt:'Range chaque objet dans la boîte de sa couleur, vite !',aide:'Touche la boîte de la bonne couleur !',duree:25000,min:0,max:80,dire:s=>s+' bien rangé'+(s>1?'s':''),
  vue:(e,L)=>{ L.s??=0; L.n??=0; const it=TRI[hx(e.g,L.n)%TRI.length], fini=performance.now()-L.t0>25000;
   return {b:fini?'<h2 class="centre">⏰ Temps écoulé !</h2>':`<p class="centre">Range-le dans la boîte de sa couleur !</p><div class="c0-big">${it[0]}</div>${gx(4,TRI_C.map(([c,n],i)=>`<button data-l="${i}" style="--fc:${c};aspect-ratio:1" aria-label="${n}">📦</button>`),'max-width:440px;touch-action:manipulation')}`,d:`<div class="gros centre">${L.s} ${L.fb||''}</div>`}; },
  touche(e,v,L){ if(S.p!=='go'||L.fini||performance.now()-L.t0>25000) return; const it=TRI[hx(e.g,L.n)%TRI.length]; if(+v===it[1]){ L.s++; L.fb='✅'; } else { L.s=Math.max(0,L.s-1); L.fb='❌'; } L.n++; }}),

/* 11 */ c0jardin:course1({ico:'🍅',nom:'Le potager',txt:'Cueille les légumes bien mûrs, pas les pousses !',aide:'Cueille quand c’est mûr. Une pousse arrachée : −1 !',duree:25000,min:0,max:80,dire:s=>s+' cueilli'+(s>1?'s':''),
  vue:(e,L)=>{ L.s??=0; L.p??={}; const t=performance.now()-L.t0, F=FRUITS[e.i%3];
   if(t>25000) return {b:'<h2 class="centre">⏰ Fin de la récolte !</h2>',d:`<div class="gros centre">🧺 ${L.s}</div>`};
   return {b:`<p class="centre">Cueille les ${F} bien mûrs ! Pas les 🌱 ni les 🌿 (−1)</p>`+gx(3,Array.from({length:9},(_,i)=>{ const q=plante(e.g,i,t), pris=L.p[i]===q.cy; return `<button data-l="${i}" style="--fc:#6b4a2b;--ft:2.4rem">${pris?'🕳️':['🌱','🌿',F,'🥀'][q.s]}</button>`; }),'max-width:min(360px,54dvh);touch-action:manipulation'),d:`<div class="gros centre">🧺 ${L.s}</div>`}; },
  touche(e,v,L){ const t=performance.now()-L.t0, i=+v; if(S.p!=='go'||L.fini||t>25000||!(i>=0&&i<9)) return; const q=plante(e.g,i,t); if(L.p[i]===q.cy) return; if(q.s===2){ L.s++; L.p[i]=q.cy; } else if(q.s<2){ L.s=Math.max(0,L.s-1); L.p[i]=q.cy; } }}),

/* 12 */ c0coloriage:course1({ico:'🖍️',nom:'Colorie pareil',txt:'Recopie le petit dessin case par case, le plus vite possible',aide:'Touche une case pour changer sa couleur !',duree:45000,min:500,max:47000,mieux:-1,dire:s=>(s/1000).toFixed(1).replace('.',',')+' s',
  vue:(e,L)=>{ const {n,m}=modele(e); L.g??=Array(n*n).fill(0); return {b:`<p class="centre">Le modèle :</p><div class="c0-mod" style="grid-template-columns:repeat(${n},1fr)">${m.map(c=>`<span style="background:${COLS[c]};${c?'':'outline:2px dashed var(--c2)'}"></span>`).join('')}</div><p class="centre">À toi :</p>${gx(n,L.g.map((c,i)=>`<button data-l="${i}" style="--fc:${COLS[c]};${c?'':'outline:2px dashed var(--c2)'}" aria-label="Case ${i+1}"></button>`),'max-width:min(330px,40dvh);touch-action:manipulation')}`}; },
  touche(e,v,L){ const {nc,m}=modele(e), i=+v; if(S.p!=='go'||L.fini||!(i>=0&&i<m.length)||!L.g) return; L.g[i]=(L.g[i]+1)%(nc+1); if(L.g.every((c,j)=>c===m[j])){ L.fini=1; L.s=performance.now()-L.t0; agir({s:Math.max(500,L.s)}); } }}),

/* 13 */ c0taille:{ico:'🐘',nom:'Du plus petit au plus grand',txt:'Range-les selon leur vraie taille, de la fourmi au Soleil',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const k=e.i<3?4:5; let l; for(let n=0;n<300;n++){ l=melange([...TAILLES.keys()]).slice(0,k).sort((a,b)=>TAILLES[a][2]-TAILLES[b][2]); if(l.every((x,j)=>!j||TAILLES[x][2]/TAILLES[l[j-1]][2]>=2.5)) break; }
   e.bon=l; e.l=melange(l); e.o={}; e.x={}; e.f={}; phase('q',25000); },
  action(e,p,a){ if(S.p!=='q'||hors(p)||e.x[p]||e.f[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.l.length) return; const o=e.o[p]||(e.o[p]=[]); if(o.includes(a.c)) return;
   if(e.l[a.c]!==e.bon[o.length]){ e.x[p]=1; } else { o.push(a.c); if(o.length===e.bon.length) e.f[p]=Math.max(0,S.fin-Date.now()); }
   if(actifs().every(i=>e.x[i]||e.f[i]!==undefined)) this.res(e); },
  res(e){ classer(Object.entries(e.f)); for(const p in e.f) gagner(p,20); phase('res',4500); },
  fin(e){ if(S.p==='q') this.res(e); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const a=manche(e.i,6); if(S.p==='res') return {a,b:`<h2 class="centre">Le bon ordre :</h2><div class="carte centre" style="font-size:2.2rem;line-height:1.5">${e.bon.map(x=>TAILLES[x][0]).join(' < ')}</div>`,d:S.ordre.filter(i=>e.o[i]||e.x[i]).map(i=>rang(nom(i),e.f[i]!==undefined?'✅':'❌')).join('')};
   const o=e.o[moi]||[], bloque=e.x[moi]||e.f[moi]!==undefined||hors(moi);
   return {a:a+'<h2 class="centre">Touche du plus petit au plus grand (en vrai !)</h2>',b:gx(e.l.length>4?3:2,e.l.map((x,j)=>{ const k=o.indexOf(j); return `<button ${bloque||k>=0?'disabled':`data-a='{"c":${j}}'`} class="c0-num ${k>=0?'bon':''}" style="aspect-ratio:auto;padding:10px 4px;opacity:1">${em(TAILLES[x][0],'2.6rem')}<small>${TAILLES[x][1]}</small>${k>=0?`<em>${k+1}</em>`:''}</button>`; }),'max-width:460px'),
    d:e.x[moi]?'<h2 class="centre">Oups, pas dans le bon ordre ! 😅</h2>':e.f[moi]!==undefined?'<h2 class="centre">✅ Bravo, bien rangé !</h2>':''}; }},

/* 14 */ c0tour:{ico:'🧱',nom:'La tour de cubes',txt:'Chacun son tour, pose 1, 2 ou 3 cubes… celui qui fait tout tomber perd des points !',
  init(e){ e.q=[...actifs()]; const n=e.q.length; e.tot=n*(n<=3?5:n<=6?3:2); e.k=0; e.t=0; e.h=0; e.rec=0; e.der=null; phase('tour',10000); },
  action(e,p,a){ if(S.p==='tour'&&p===e.q[e.t]&&[1,2,3].includes(a.c)) this.pose(e,a.c); },
  pose(e,c){ const p=e.q[e.t], h0=e.h; let ok=0, tombe=false; for(let j=0;j<c;j++){ if(hasard(1000)<e.h*45){ tombe=true; break; } e.h++; ok++; }
   e.der={p,c,ok,tombe,h:e.h}; e.rec=Math.max(e.rec,e.h); if(tombe){ gagner(p,-30); e.h=0; } else gagner(p,ok*10); e.k++; phase('vu',2300); },
  fin(e){ if(S.p==='tour') return this.pose(e,1); if(e.k>=e.tot||actifs().length<2) return terminer();
   for(let k=0;k<e.q.length;k++){ e.t=(e.t+1)%e.q.length; if(!hors(e.q[e.t])) break; } phase('tour',10000); },
  vue(e){ const p=e.q[e.t], d=e.der, vu=S.p==='vu', h=vu&&d.tombe?d.h:e.h, risque=Math.min(100,e.h*4.5);
   const cubes=Array.from({length:h},(_,j)=>`<i style="background:${TOUR_C[j%TOUR_C.length]};translate:${((hx(j,3)%9)-4)*(1+j/6)}px 0"></i>`).join('');
   const tour=`<div class="c0-tour${vu&&d.tombe?' tombe':''}">${cubes||'<small>Le sol est vide</small>'}</div><p class="centre"><b>${h}</b> cube${h>1?'s':''} · record ${e.rec}</p>`;
   let haut;
   if(vu) haut=`<h2 class="centre">${d.tombe?`💥 Badaboum ! ${nom(d.p)} fait tout tomber : −30`:`${nom(d.p)} pose ${d.ok} cube${d.ok>1?'s':''} : +${d.ok*10}`}</h2>`;
   else haut=`<h2 class="centre">${p===moi?'À toi de poser des cubes !':'Au tour de '+nom(p)}</h2><p class="centre">${risque<15?'😀 Ça tient bien':risque<35?'😬 Ça commence à trembler…':'😱 Attention, ça va tomber !'} <small>(${Math.round(risque)} % par cube)</small></p>`;
   const bt=S.p==='tour'&&p===moi?`<div class="choix" style="grid-template-columns:repeat(3,1fr)">${[1,2,3].map(n=>`<button data-a='{"c":${n}}'><b style="font-size:1.6rem">${n}</b><br><small>${'🟦'.repeat(n)}</small></button>`).join('')}</div>`:'';
   return {a:`<p class="centre">Coup ${Math.min(e.k+1,e.tot)} sur ${e.tot}</p>`+haut,b:tour,c:bt,d:'<p class="centre"><small>+10 par cube posé. Si la tour tombe : −30 et on recommence à zéro. Plus elle est haute, plus elle tremble !</small></p>'}; }},

/* 15 */ c0balade:{ico:'🎲',nom:'La balade des animaux',txt:'Lance le dé, évite les trous, premier au trophée !',
  init(e){ e.q=[...actifs()]; e.pos={}; e.an={}; e.q.forEach((p,i)=>{ e.pos[p]=0; e.an[p]=BETES[i%BETES.length]; }); e.t=0; e.n=0; e.arr=[]; e.d=0; e.msg=''; e.re=0; phase('tour',12000); },
  action(e,p,a){ if(S.p==='tour'&&p===e.q[e.t]&&a.lance===1) this.lancer(e); },
  lancer(e){ const p=e.q[e.t], d=1+hasard(6); let x=Math.min(PISTE,e.pos[p]+d), m=''; e.re=0; const c=x<PISTE?CASES[x]:'';
   if(c==='🍄'){ x=Math.min(PISTE,x+2); m='🍄 Champignon magique : +2 !'; } else if(c==='🕳️'){ x=Math.max(0,x-3); m='🕳️ Un trou : −3 !'; } else if(c==='🌈'){ e.re=1; m='🌈 Arc-en-ciel : rejoue !'; }
   e.pos[p]=x; e.d=d; e.qui=p; if(x>=PISTE&&!e.arr.includes(p)){ e.arr.push(p); m='🏆 Arrivé !'; e.re=0; } e.msg=m; e.n++; phase('vu',1900); },
  fin(e){ if(S.p==='tour') return this.lancer(e); if(S.p==='res') return terminer();
   const vise=Math.min(2,e.q.length-1), reste=e.q.filter(p=>!e.arr.includes(p)&&!hors(p));
   if(e.arr.length>=vise||e.n>=90||!reste.length||actifs().length<2){ e.arr.forEach((p,i)=>gagner(p,[150,100,60][i]||40)); for(const p of e.q) if(!e.arr.includes(p)) gagner(p,e.pos[p]*4); return phase('res',4500); }
   if(!e.re||e.arr.includes(e.q[e.t])||hors(e.q[e.t])){ for(let k=0;k<e.q.length;k++){ e.t=(e.t+1)%e.q.length; const p=e.q[e.t]; if(!e.arr.includes(p)&&!hors(p)) break; } } phase('tour',12000); },
  vue(e){ const p=e.q[e.t], cells=Array.from({length:PISTE+1},(_,c)=>{ const t=e.q.filter(i=>e.pos[i]===c).map(i=>e.an[i]).join(''), sp=c===0?'🏁':c===PISTE?'🏆':CASES[c]||c;
    return `<button disabled style="opacity:1;--fc:${CASES[c]?'#4b3f94':'var(--c2)'};${e.an[moi]&&e.pos[moi]===c?'box-shadow:inset 0 0 0 3px var(--b)':''}"><small>${sp}</small>${t?`<span style="font-size:${[...t].length>2?'.95rem':'1.4rem'}">${t}</span>`:''}</button>`; });
   const haut=S.p==='res'?`<h2 class="centre">${e.arr.length?'🏆 '+nom(e.arr[0])+' arrive premier !':'Fin de la balade !'}</h2>`:S.p==='vu'?`<h2 class="centre">${e.an[e.qui]} ${nom(e.qui)} fait 🎲 ${e.d}</h2><p class="centre">${e.msg||'&nbsp;'}</p>`:`<h2 class="centre">${e.an[p]} ${p===moi?'À toi de lancer le dé !':'Au tour de '+nom(p)}</h2>`;
   return {a:haut,b:gx(7,cells,'max-width:520px'),c:S.p==='tour'&&p===moi?`<button class="pri large" style="width:100%;font-size:1.4rem" data-a='{"lance":1}'>🎲 Lancer le dé</button>`:'',d:`<p class="centre"><small>🍄 avance de 2 · 🕳️ recule de 3 · 🌈 rejoue</small></p>`+e.q.map(i=>rang(e.an[i]+' '+nom(i),e.arr.includes(i)?'🏆':e.pos[i]+' / '+PISTE)).join('')}; }},

/* 16 */ c0soleil:{ico:'🌞',nom:'1, 2, 3… Soleil !',txt:'Avance quand il ne regarde pas. S’il te voit bouger : recule !',
  init(e){ e.pos={}; for(const p of actifs()) e.pos[p]=0; e.n=0; e.but=25; e.arr=[]; e.l={}; e.oups={}; phase('vert',1500+hasard(3000)); },
  action(e,p,a){ if(a.go!==1||hors(p)||e.pos[p]===undefined||e.arr.includes(p)) return; const t=Date.now();
   if(S.p==='vert'){ if(t-(e.l[p]||0)<280) return; e.l[p]=t; if(++e.pos[p]>=e.but){ e.arr.push(p); this.res(e); } }
   else if(S.p==='rouge'){ if(t<S.fin-S.duree+250||e.oups[p]===S.pas) return; e.pos[p]=Math.max(0,e.pos[p]-5); e.oups[p]=S.pas; } },
  res(e){ classer(Object.entries(e.pos)); for(const p of e.arr) gagner(p,50); phase('res',4500); },
  fin(e){ if(S.p==='vert') phase('rouge',2000+hasard(1400)); else if(S.p==='rouge'){ if(++e.n>=14||actifs().length<2) this.res(e); else phase('vert',1500+hasard(3000)); } else terminer(); },
  vue(e){ const v=S.p==='vert', r=S.p==='rouge', vu=e.oups[moi]===S.pas;
   const haut=S.p==='res'?`<h2 class="centre">${e.arr.length?'🏆 '+nom(e.arr[0])+' est arrivé !':'Fin de la partie !'}</h2>`:`<div class="carte centre" style="background:${v?'#1c7a55':'#8c3148'}"><div class="gros">${v?'🙈':'👀'}</div><h2>${v?'1, 2, 3… Avance !':'SOLEIL ! Ne bouge plus !'}</h2>${vu?'<p style="color:#fff">Il t’a vu bouger : −5 ! 😱</p>':''}</div>`;
   const pistes=S.ordre.filter(i=>e.pos[i]!==undefined).map(i=>`<div class="c0-ligne"><b>${nom(i)}</b><div class="c0-jauge"><i style="width:${Math.min(100,e.pos[i]/e.but*100)}%"></i></div><span>${e.arr.includes(i)?'🏆':e.pos[i]}</span></div>`).join('');
   return {a:haut,b:S.p!=='res'&&e.pos[moi]!==undefined&&!e.arr.includes(moi)?`<button class="large" style="width:100%;min-height:150px;font-size:1.8rem;touch-action:manipulation" data-a='{"go":1}'>👣 J’avance !</button>`:'',d:`<div class="carte">${pistes}<p class="centre"><small>Arrivée à ${e.but} pas 🏁</small></p></div>`}; }},

/* 17 */ c0peche:{ico:'🦆',nom:'La mare aux canards',txt:'Chacun son tour, attrape un canard : poisson, étoile… ou vieille botte !',
  init(e){ e.q=[...actifs()]; const n=e.q.length, nb=Math.min(30,Math.max(12,n*3)); e.col=nb<=16?4:nb<=25?5:6;
   const v=[100]; for(let i=0;i<Math.floor(nb*.15);i++) v.push(0); for(let i=0;i<Math.floor(nb*.1);i++) v.push(-10); while(v.length<nb) v.push(auPif([10,10,20,20,30,50]));
   e.v=melange(v); e.o=Array(nb).fill(null); e.tot=n*Math.floor(nb/n); e.k=0; e.t=0; e.der=-1; phase('tour',10000); },
  action(e,p,a){ if(S.p==='tour'&&p===e.q[e.t]&&Number.isInteger(a.c)&&a.c>=0&&a.c<e.v.length&&e.o[a.c]===null) this.peche(e,a.c); },
  peche(e,i){ const p=e.q[e.t]; e.o[i]=p; gagner(p,e.v[i]); e.der=i; e.k++; phase('vu',1700); },
  fin(e){ if(S.p==='tour') return this.peche(e,auPif(e.o.map((x,i)=>x===null?i:-1).filter(i=>i>=0)));
   if(e.k>=e.tot||actifs().length<2||!e.o.includes(null)) return terminer();
   for(let k=0;k<e.q.length;k++){ e.t=(e.t+1)%e.q.length; if(!hors(e.q[e.t])) break; } phase('tour',10000); },
  vue(e){ const p=e.q[e.t], moiT=S.p==='tour'&&p===moi, ic=v=>v===100?'⭐':v===0?'🥾':v<0?'🦀':'🐟';
   const b=gx(e.col,e.v.map((v,i)=>{ const o=e.o[i]; return o===null?`<button ${moiT?`data-a='{"c":${i}}'`:'disabled'} style="--fc:#2f6db5;opacity:1">🦆</button>`:`<button disabled class="${i===e.der?'der':''}" style="--fc:#17386a;opacity:1">${ic(v)}<small>${v>0?'+'+v:v}</small></button>`; }),'max-width:480px');
   const v=e.v[e.der], haut=S.p==='vu'?`<h2 class="centre">${nom(e.o[e.der])} pêche ${ic(v)} ${v===100?'l’étoile ! +100':v===0?'une vieille botte… 0':v<0?'un crabe qui pince ! −10':'un poisson : +'+v}</h2>`:`<h2 class="centre">🎣 ${moiT?'À toi de pêcher un canard !':'Au tour de '+nom(p)}</h2>`;
   return {a:haut+`<p class="centre">Coup ${Math.min(e.k+1,e.tot)} sur ${e.tot}</p>`,b,d:`<p class="centre"><small>🐟 10 à 50 · ⭐ 100 · 🥾 0 · 🦀 −10</small></p>`}; }},

/* 18 */ c0ballon:{ico:'🎈',nom:'Le ballon qui gonfle',txt:'Passe vite le ballon à un ami : s’il éclate dans tes mains, aïe !',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ const a=actifs(); if(a.length<2) return terminer(); e.h=auPif(a); e.de=null; e.n=0; e.max=2+hasard(4); e.pass=0; phase('jeu',2500+hasard(2000)); },
  action(e,p,a){ if(S.p!=='jeu'||p!==e.h||typeof a.v!=='string'||a.v===p||!S.j[a.v]||hors(a.v)) return; if(actifs().length>2&&a.v===e.de) return; e.de=p; e.h=a.v; e.pass++; },
  fin(e){ if(S.p==='jeu'){ if(hors(e.h)) e.h=auPif(actifs()); if(++e.n<e.max) return phase('jeu',2500+hasard(2000));
    gagner(e.h,-30); for(const p of actifs()) if(p!==e.h) gagner(p,20); return phase('res',4000); }
   if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const a=manche(e.i,6); if(S.p==='res') return {a,b:`<div class="carte centre"><div class="c0-big">💥</div><h2>POP ! Le ballon éclate chez ${nom(e.h)} : −30</h2><p>Tous les autres : +20 🎉</p></div>`};
   const taille=Math.min(9,3.2+e.n*1.3), j=e.h===moi;
   const ballon=`<div class="centre" style="font-size:${taille}rem;line-height:1.1;min-height:9.5rem;display:grid;place-items:center"><span class="c0-gonfle">🎈</span></div>`;
   const bt=j?gx(Math.min(3,actifs().length-1),actifs().filter(i=>i!==moi).map(i=>{ const non=actifs().length>2&&i===e.de; return `<button ${non?'disabled':`data-a='{"v":"${i}"}'`} style="aspect-ratio:auto;padding:12px 4px;--fc:${non?'var(--c2)':'#d94f7c'};${non?'opacity:.45':''}">${em('👉','1.6rem')}<small>${nom(i)}</small></button>`; }),'max-width:440px'):'';
   return {a:a+`<h2 class="centre">${j?'Tu as le ballon ! Vite, passe-le !':'🎈 Le ballon est chez '+nom(e.h)}</h2>`,b:ballon,c:bt,d:`<p class="centre"><small>Touche le nom d’un ami pour lui passer le ballon (pas à celui qui vient de te le donner). Il éclate quand il veut ! ${e.pass} passe${e.pass>1?'s':''}</small></p>`}; }},

/* 19 */ c0roi:{ico:'👑',nom:'Le roi a dit',txt:'Obéis au roi 👑, jamais au bouffon 🤡 !',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.six=melange(ROI).slice(0,6); e.cible=hasard(6); e.roi=chance(.62); e.r={}; e.w={}; phase('q',4200); },
  action(e,p,a){ if(S.p!=='q'||hors(p)||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>5) return; e.r[p]=a.c; e.w[p]=e.roi?(a.c===e.cible?30+Math.round(20*Math.max(0,S.fin-Date.now())/4200):-10):-15; if(e.roi&&tous(e.r)) this.res(e); },
  res(e){ if(!e.roi) for(const p of actifs()) if(e.r[p]===undefined) e.w[p]=20; for(const p in e.w) gagner(p,e.w[p]); phase('res',3000); },
  fin(e){ if(S.p==='q') this.res(e); else if(++e.i<12) this.tour(e); else terminer(); },
  vue(e){ const q=S.p==='q', m=e.r[moi], qui=e.roi?'<span style="color:var(--j)">👑 Le roi dit :</span>':'<span style="color:var(--r)">🤡 Le bouffon dit :</span>';
   const h=`<p class="centre">${e.i+1} sur 12</p><div class="carte centre"><div class="c0-roi">${qui} touche</div><div class="c0-big">${e.six[e.cible]}</div></div>`;
   const g=gx(3,e.six.map((x,i)=>`<button ${q&&m===undefined&&!hors(moi)?`data-a='{"c":${i}}'`:'disabled'} class="${!q&&i===e.cible&&e.roi?'bon':m===i?(q?'sel':(e.w[moi]>0?'bon':'faux')):''}" style="opacity:1;--ft:2.6rem">${x}</button>`),'max-width:400px');
   if(q) return {a:h,b:g}; return {a:h,b:g,d:`<h2 class="centre">${e.roi?'C’était bien le roi !':'C’était le bouffon ! Fallait pas toucher 😜'}</h2>`+S.ordre.filter(i=>e.w[i]!==undefined).map(i=>rang(nom(i),(e.w[i]>0?'✅ +':'❌ ')+e.w[i])).join('')}; }},

/* 20 */ c0loto:{ico:'🎱',nom:'Le loto des animaux',txt:'Coche tes animaux tirés au sort, une ligne et crie LOTO !',
  init(e){ e.cartes={}; e.mk={}; for(const p of actifs()){ e.cartes[p]=melange([...LOTO.keys()]).slice(0,9); e.mk[p]=[]; } e.tire=melange([...LOTO.keys()]); e.n=1; e.gg=[]; phase('tir',4200); },
  ligne:(e,p)=>L3.some(l=>l.every(i=>e.mk[p]?.includes(i))),
  action(e,p,a){ const c=e.cartes[p]; if(!c||S.p!=='tir'||hors(p)) return;
   if(Number.isInteger(a.m)&&a.m>=0&&a.m<9&&!e.mk[p].includes(a.m)&&e.tire.slice(0,e.n).includes(c[a.m])){ e.mk[p].push(a.m); gagner(p,5); }
   else if(a.loto===1&&!e.gg.includes(p)&&this.ligne(e,p)){ gagner(p,[120,70,40][e.gg.length]||30); e.gg.push(p); if(e.gg.length>=Math.min(3,Object.keys(e.cartes).length-1)) phase('res',4500); } },
  fin(e){ if(S.p==='tir'){ if(++e.n>LOTO.length) phase('res',4500); else phase('tir',4200); } else terminer(); },
  vue(e){ const c=e.cartes[moi], sorti=e.tire.slice(0,e.n), der=LOTO[e.tire[Math.min(e.n,LOTO.length)-1]];
   const h=S.p==='res'?`<h2 class="centre">${e.gg.length?'🏆 LOTO pour '+e.gg.map(nom).join(', '):'Plus de boules !'}</h2>`:`<div class="carte centre"><p>Boule n° ${e.n} :</p><div class="c0-big">${der}</div><p>Déjà sortis : ${sorti.slice(-7,-1).map(i=>LOTO[i]).join(' ')||'…'}</p></div>`;
   if(!c) return {a:h,b:'<h2 class="centre">Tu n’as pas de carton cette fois 👀</h2>'};
   const mk=e.mk[moi], fini=S.p!=='tir', ok=this.ligne(e,moi)&&!e.gg.includes(moi);
   return {a:h,b:gx(3,c.map((x,i)=>{ const pris=mk.includes(i); return `<button ${fini||pris?'disabled':`data-a='{"m":${i}}'`} class="${pris?'bon':''}" style="opacity:1;--ft:2.6rem">${LOTO[x]}${pris?'<small>✔️</small>':''}</button>`; }),'max-width:360px'),
    c:fini?'':e.gg.includes(moi)?'<h2 class="centre">🎉 LOTO ! Bravo !</h2>':`<button class="${ok?'pri':''} large" style="width:100%;font-size:1.4rem" ${ok?`data-a='{"loto":1}'`:'disabled'}>📣 LOTO !</button>`,
    d:S.ordre.filter(i=>e.cartes[i]).map(i=>rang(nom(i),e.gg.includes(i)?'🏆':(e.mk[i].length+' / 9'))).join('')}; }}
});

/* Fin du temps sur cet écran pour les jeux en solo, et animation plus fluide */
const LOCAUX={c0tri:25000,c0jardin:25000};
setInterval(()=>{ if(!S?.jeu?.startsWith?.('c0')) return; const d=LOCAUX[S.jeu];
 if(d&&S.p==='go'&&!robot&&S.j[moi]&&memL.t0!==undefined&&memL.k?.endsWith(String(S.pas))&&!memL.fini&&performance.now()-memL.t0>=d){ memL.fini=1; agir({s:memL.s||0}); }
 if((S.jeu==='c0jardin'&&S.p==='go')&&!robot) rendre(); },100);

/* ---------- Le robot ---------- */
for(const k of ['c0cris','c0repas','c0metiers','c0saisons','c0train']) CERVEAU[k]=(e,c,t)=>{ if(S.p!=='q'||!libreR(e)) return; c.a??=2200+hasard(4500); if(t>c.a) return {c:chance(.7)?e.c.b:hasard(e.c.c.length)}; };
Object.assign(CERVEAU,{
 c0daccord(e,c,t){ if(S.p!=='q'||!libreR(e)) return; c.a??=1500+hasard(5000); if(t<c.a) return; const n=[0,0,0,0]; for(const p in e.r) n[e.r[p]]++; const m=Math.max(...n); return {c:m>0&&chance(.5)?n.indexOf(m):hasard(4)}; },
 c0escargots(e,c,t){ if(S.p==='pari'&&libreR(e)){ c.a??=1200+hasard(4000); if(t>c.a) return {c:hasard(4)}; } if(S.p==='pas'&&e.r[moi]!==undefined&&!e.b[moi]&&chance(.08)) return {k:chance(.85)?e.r[moi]:hasard(4)}; },
 c0sac(e,c,t){ return multi.robot(e,c,t,e.bon,e.l.length); },
 c0valise(e,c,t){ return multi.robot(e,c,t,e.bon,e.l.length); },
 c0tri(e,c,t){ if(S.p==='go'&&libreR(e)&&t>25000) return {s:14+hasard(12)}; },
 c0jardin(e,c,t){ if(S.p==='go'&&libreR(e)&&t>25000) return {s:7+hasard(9)}; },
 c0coloriage(e,c,t){ if(S.p!=='go'||!libreR(e)) return; const {n}=modele(e); c.a??=n*n*900+hasard(9000); if(t>c.a) return {s:Math.min(46000,c.a)}; },
 c0taille(e,c,t){ if(S.p!=='q'||e.x[moi]||e.f[moi]!==undefined) return; c.a??=1800+hasard(2000); if(t<c.a) return; const o=e.o[moi]||[], j=e.l.indexOf(e.bon[o.length]), libres=e.l.map((x,i)=>i).filter(i=>!o.includes(i)); c.a=t+600+hasard(900); return {c:chance(.88)?j:auPif(libres)}; },
 c0tour(e,c,t){ if(S.p!=='tour'||e.q[e.t]!==moi||t<1000) return; return {c:chance(.25)?1+hasard(3):e.h<3?3:e.h<6?2:1}; },
 c0balade(e,c,t){ if(S.p==='tour'&&e.q[e.t]===moi&&t>900) return {lance:1}; },
 c0soleil(e,c,t){ if(S.p==='vert'&&t>350) return {go:1}; if(S.p==='rouge'&&t>600&&chance(.03)) return {go:1}; },
 c0peche(e,c,t){ if(S.p==='tour'&&e.q[e.t]===moi&&t>1200) return {c:auPif(e.o.map((x,i)=>x===null?i:-1).filter(i=>i>=0))}; },
 c0ballon(e,c,t){ if(S.p!=='jeu') return; if(c.h!==e.h){ c.h=e.h; c.th=t; c.w=300+hasard(1600); } if(e.h!==moi||t-c.th<c.w) return; const l=actifs().filter(i=>i!==moi&&(actifs().length<3||i!==e.de)); if(l.length) return {v:auPif(l)}; },
 c0roi(e,c,t){ if(S.p!=='q'||!libreR(e)) return; c.a??=900+hasard(1600); c.p??=e.roi?chance(.88):chance(.18); if(c.p&&t>c.a) return {c:e.roi&&chance(.9)?e.cible:e.roi?hasard(6):e.cible}; },
 c0loto(e,c,t){ const k=e.cartes[moi]; if(S.p!=='tir'||!k) return; c.a??=700+hasard(1800); if(t<c.a) return; if(!e.gg.includes(moi)&&JEUX.c0loto.ligne(e,moi)) return {loto:1};
  const sorti=e.tire.slice(0,e.n), i=k.findIndex((x,j)=>sorti.includes(x)&&!e.mk[moi].includes(j)); if(i>=0&&chance(.9)) return {m:i}; }
});
})();
