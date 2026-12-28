'use strict';
// Jeux 76 à 86 : cachettes, codes, duels sur plateau, dés. gx = grille de boutons.
const gx=(col,l,o='')=>`<div class="gx" style="grid-template-columns:repeat(${col},1fr);${o}">${l.join('')}</div>`, bx=(a,t,cl='',lab='')=>`<button ${a===null?'disabled':`data-a='${JSON.stringify(a)}'`} class="${cl}" ${lab?`aria-label="${lab}"`:''}>${t}</button>`;
const deuxJ=()=>{ const d=melange(actifs()).sort((a,b)=>(S.duels[a]||0)-(S.duels[b]||0)).slice(0,2); for(const i of d) S.duels[i]=(S.duels[i]||0)+1; return d; };
const titreDuel=(e,ic)=>`<h2 class="centre">${S.p==='res'?(e.g<0?'Match nul !':`🏆 ${nom(e.d[e.g])} gagne !`):e.d[e.t]===moi?'À toi de jouer !':'Au tour de '+nom(e.d[e.t])}</h2><p class="centre">${ic[0]} ${nom(e.d[0])} contre ${ic[1]} ${nom(e.d[1])}</p>`;
function finDuel(e,g){ e.g=g; if(g<0) e.d.forEach(i=>gagner(i,70)); else { gagner(e.d[g],150); gagner(e.d[1-g],30); } phase('res',5000); }
const COINS=['🛏️ Lit','🚪 Placard','📦 Carton','🪴 Plante','🛁 Baignoire','🧺 Linge','🚗 Voiture','🌳 Arbre','🗑️ Poubelle'], COFFRE=['🍎','🍋','🫐','🥝','🍇','🍑'];
/* Petits carrés : 0-19 traits couchés, 20-39 traits debout ; carré (l,c) entouré de 4 traits */
const cotes=q=>{ const l=q>>2, c=q&3; return [l*4+c,(l+1)*4+c,20+l*5+c,21+l*5+c]; };
const DIR8=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
/* Reversi 6 x 6 : pions retournés si v joue en q */
function retourne(b,q,v){ if(b[q]) return []; const r=[], L=q/6|0, C=q%6; for(const [y,x] of DIR8){ const l=[]; let a=L+y, c=C+x; while(a>=0&&a<6&&c>=0&&c<6&&b[a*6+c]===3-v){ l.push(a*6+c); a+=y; c+=x; } if(l.length&&a>=0&&a<6&&c>=0&&c<6&&b[a*6+c]===v) r.push(...l); } return r; }
const coupsRev=(b,v)=>[...Array(36).keys()].filter(q=>retourne(b,q,v).length);
/* Longueur de la ligne qui passe par q (9 x 9) */
const ligne9=(b,q,v)=>Math.max(...[[0,1],[1,0],[1,1],[1,-1]].map(([y,x])=>{ let n=1; for(const s of [1,-1]) for(let k=1;;k++){ const a=(q/9|0)+y*k*s, c=q%9+x*k*s; if(a<0||a>8||c<0||c>8||b[a*9+c]!==v) break; n++; } return n; }));
/* Awalé façon kalah : cases 0-5 et grenier 6 au joueur 0, 7-12 et grenier 13 au joueur 1 */
function semer(b,t,k){ b=[...b]; let q=t*7+k, n=b[q]; b[q]=0; while(n){ q=(q+1)%14; if(q===(t?6:13)) continue; b[q]++; n--; } const g=t*7+6, mien=q>=t*7&&q<g; if(mien&&b[q]===1&&b[12-q]){ b[g]+=b[12-q]+1; b[q]=b[12-q]=0; } const vide=s=>b.slice(s*7,s*7+6).every(x=>!x), fini=vide(0)||vide(1); if(fini) for(const s of [0,1]) for(let i=s*7;i<s*7+6;i++){ b[s*7+6]+=b[i]; b[i]=0; } return {b,encore:q===g&&!fini,fini}; }
const voisins5=q=>DIR8.map(([y,x])=>[(q/5|0)+y,q%5+x]).filter(([y,x])=>y>=0&&y<5&&x>=0&&x<5).map(([y,x])=>y*5+x);
const suivantDe=e=>{ for(let k=0;k<e.o.length;k++){ e.t=(e.t+1)%e.o.length; if(present(e.o[e.t])) break; } };
Object.assign(JEUX,{
 cachette:{ico:'🚪',nom:'Cache-cache',txt:'Un se cache, les autres fouillent',
  init(e){ const a=actifs(); e.l=file(a,a.length<4?a.length*3:a.length); e.i=0; this.tour(e); },
  tour(e){ while(e.i<e.l.length&&!present(e.l[e.i])) e.i++; if(e.i>=e.l.length||actifs().length<2) return terminer(); e.c=e.l[e.i]; e.s=-1; e.r={}; phase('cache',15000); },
  action(e,p,a){ if(!Number.isInteger(a.c)||a.c<0||a.c>8) return; if(S.p==='cache'&&p===e.c){ e.s=a.c; phase('cherche',25000); } else if(S.p==='cherche'&&p!==e.c){ const l=e.r[p]??=[]; if(l.length>=3||l.includes(e.s)||l.includes(a.c)) return; l.push(a.c); if(a.c===e.s) gagner(p,[60,40,25][l.length-1]); if(actifs().every(i=>i===e.c||e.r[i]&&(e.r[i].length>=3||e.r[i].includes(e.s)))) this.res(e); } },
  res(e){ for(const i of actifs()) if(i!==e.c&&!e.r[i]?.includes(e.s)) gagner(e.c,40); phase('res',4500); },
  fin(e){ if(S.p==='cache'){ e.s=hasard(9); phase('cherche',25000); } else if(S.p==='cherche') this.res(e); else { e.i++; this.tour(e); } },
  vue(e){ const m=e.c===moi, l=e.r[moi]||[], res=S.p==='res', joue=S.p==='cache'?m:S.p==='cherche'&&!m&&l.length<3&&!l.includes(e.s);
   return {a:`<p class="centre">${e.i+1} sur ${e.l.length}</p><h2 class="centre">${res?`Il y avait ${nom(e.c)} ici : ${COINS[e.s]}`:S.p==='cache'?(m?'Où tu te caches ?':nom(e.c)+' se cache… ne regarde pas !'):m?'Chut, ils te cherchent… 🤫':l.includes(e.s)?'🎉 Trouvé !':`Où est ${nom(e.c)} ? ${3-l.length} essai(s)`}</h2>`,
    b:gx(3,COINS.map((x,i)=>{ const [ic,...n]=x.split(' '); return bx(joue&&!l.includes(i)?{c:i}:null,`<i>${(res||m&&S.p==='cherche'||l.includes(i))&&i===e.s?'🙈':l.includes(i)?'💨':ic}</i><small>${n.join(' ')}</small>`,(l.includes(i)&&i!==e.s?'pale ':'')+((res||m)&&i===e.s?'sel':'')); }),'max-width:420px'),
    d:res?S.ordre.filter(i=>i!==e.c&&e.r[i]).map(i=>rang(nom(i),e.r[i].includes(e.s)?`Trouvé en ${e.r[i].length}`:'Raté')).join(''):''}; }},
 coffre:{ico:'🔐',nom:'Le coffre-fort',txt:'Trouve le code de 4 fruits en premier',
  init(e){ e.s=Array.from({length:4},()=>hasard(6)); e.r={}; e.f=[]; phase('go',180000); },
  essai(s,g){ const bien=g.filter((x,i)=>x===s[i]).length; let com=0; for(let c=0;c<6;c++) com+=Math.min(s.filter(x=>x===c).length,g.filter(x=>x===c).length); return [bien,com-bien]; },
  action(e,p,a){ if(S.p!=='go'||!Array.isArray(a.g)||a.g.length!==4||a.g.some(x=>![0,1,2,3,4,5].includes(x))||e.f.includes(p)) return; const l=e.r[p]??=[]; if(l.length>=9) return; const r=this.essai(e.s,a.g); l.push([a.g,r]); if(r[0]===4){ e.f.push(p); gagner(p,[120,80,60][Math.min(2,e.f.length-1)]); } if(actifs().every(i=>e.f.includes(i)||(e.r[i]||[]).length>=9)) phase('res',7000); },
  fin(e){ if(S.p==='go') phase('res',7000); else terminer(); },
  vue(e){ const l=e.r[moi]||[], L=locJ(e.s.join('')+S.pas), fini=e.f.includes(moi)||l.length>=9; L.g??=[]; const fr=g=>g.map(x=>COFFRE[x]).join(' ');
   if(S.p==='res') return {a:`<h2 class="centre">Le code était</h2><div class="gros centre">${fr(e.s)}</div>`,b:S.ordre.filter(i=>e.r[i]).map(i=>rang(nom(i),e.f.includes(i)?`🔓 en ${e.r[i].length} essais`:'🔒 raté')).join('')};
   return {a:`<p class="centre">✅ bien placé · 🔄 bon fruit, mauvaise place · ${9-l.length} essais</p>${l.map(([g,r])=>rang(`<span style="font-size:1.5rem">${fr(g)}</span>`,'✅'.repeat(r[0])+'🔄'.repeat(r[1])||'❌')).join('')}`,
    b:fini?`<h2 class="centre">${e.f.includes(moi)?'🔓 Ouvert !':'🔒 Plus d’essais…'}</h2>`:`<div class="carte centre" style="font-size:2rem">${[0,1,2,3].map(i=>COFFRE[L.g[i]]||'⬜').join(' ')}</div>${gx(6,COFFRE.map((x,i)=>`<button data-l="${i}" ${L.g.length>3?'disabled':''}><i>${x}</i></button>`),'max-width:460px')}<div class="choix"><button data-l="eff">↩️ Effacer</button><button class="pri" data-l="ok" ${L.g.length<4?'disabled':''}>Tester</button></div>`,
    d:S.ordre.filter(i=>i!==moi&&e.r[i]).map(i=>rang(nom(i),e.f.includes(i)?'🔓':e.r[i].length+' essais')).join('')}; },
  touche(e,v,L){ if(v==='eff') L.g.pop(); else if(v==='ok'){ if(L.g.length===4){ agir({g:L.g}); L.g=[]; } } else if(L.g.length<4) L.g.push(+v); }},
 secret:{ico:'🎯',nom:'Le nombre secret',txt:'Entre 1 et 500, plus grand ou plus petit ?',
  init(e){ e.i=0; this.tour(e); }, tour(e){ if(actifs().length<2) return terminer(); e.s=1+hasard(500); e.r={}; e.f=[]; phase('go',60000); },
  action(e,p,a){ const x=parseInt(a.x,10); if(S.p!=='go'||!(x>=1&&x<=500)||e.f.includes(p)) return; const l=e.r[p]??=[]; l.push(x); if(l.length>40) l.shift(); if(x===e.s){ e.f.push(p); gagner(p,place[Math.min(3,e.f.length-1)]); if(actifs().every(i=>e.f.includes(i))) phase('res',4500); } },
  fin(e){ if(S.p==='go') phase('res',4500); else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const l=e.r[moi]||[], bas=Math.max(1,...l.filter(x=>x<e.s).map(x=>x+1)), haut=Math.min(500,...l.filter(x=>x>e.s).map(x=>x-1)), ok=e.f.includes(moi), d=l.at(-1);
   return {a:`<p class="centre">Manche ${e.i+1} sur 3</p><div class="carte centre"><div class="gros">${S.p==='res'||ok?+e.s:d?(d<e.s?'⬆️ Plus grand':'⬇️ Plus petit'):'?'}</div><p>${ok?'Trouvé en '+l.length+' essais':`Entre ${bas} et ${haut}`}</p></div>`,...(S.p==='go'&&!ok?{o:saisie('Ton nombre…',3,'numeric')}:{}),d:S.ordre.map(i=>rang(nom(i),e.f.includes(i)?'🎯 en '+e.r[i].length:(e.r[i]?.length||0)+' essais')).join('')}; }},
 mines:{ico:'💣',nom:'Champ de mines',txt:'Chacun son tour, évite les bombes',
  init(e){ e.o=melange(actifs()); e.t=0; e.m=tirer(25,6); e.v=[]; e.b=[]; phase('tour',20000); },
  action(e,p,a){ if(S.p==='tour'&&p===e.o[e.t]&&Number.isInteger(a.c)&&a.c>=0&&a.c<25&&!e.v.includes(a.c)) this.creuser(e,a.c); },
  creuser(e,q){ e.v.push(q); const p=e.o[e.t]; if(e.m.includes(q)){ e.b.push(q); for(const i of actifs()) if(i!==p) gagner(i,30); } else gagner(p,8+4*voisins5(q).filter(x=>e.m.includes(x)).length); if(e.v.length-e.b.length>=19) phase('res',4500); else { suivantDe(e); phase('tour',20000); } },
  fin(e){ if(S.p==='res'||actifs().length<2) terminer(); else this.creuser(e,melange([...Array(25).keys()].filter(q=>!e.v.includes(q)))[0]); },
  vue(e){ const j=e.o[e.t]===moi&&S.p==='tour', n=e.m.length-e.b.length; return {a:`<h2 class="centre">${S.p==='res'?'Terrain nettoyé !':j?'À toi, choisis une case':'Au tour de '+nom(e.o[e.t])}</h2><p class="centre">Le chiffre dit combien de bombes touchent la case · encore ${n} 💣</p>`,
   b:gx(5,Array.from({length:25},(_,q)=>{ const v=e.v.includes(q), k=e.m.includes(q); return bx(j&&!v?{c:q}:null,v?(k?'💥':voisins5(q).filter(x=>e.m.includes(x)).length||'·'):S.p==='res'&&k?'💣':'',v?'ouv':'','Case '+(q+1)); }),'max-width:400px'),d:`<p class="centre">${e.o.map(i=>nom(i)+' : '+(S.g[i]||0)).join(' · ')}</p>`}; }},
 allumettes:{ico:'🪵',nom:'Les allumettes',txt:'Prends-en 1, 2 ou 3. La dernière perd !',
  init(e){ e.d=deuxJ(); e.n=21; e.t=0; phase('tour',20000); },
  prendre(e,k){ e.n-=k; e.k=k; if(e.n<=0) return finDuel(e,1-e.t); e.t=1-e.t; phase('tour',20000); },
  action(e,p,a){ if(S.p==='tour'&&p===e.d[e.t]&&[1,2,3].includes(a.c)&&a.c<=e.n) this.prendre(e,a.c); }, fin(e){ if(S.p==='res') terminer(); else this.prendre(e,1); },
  vue(e){ return {a:titreDuel(e,['🔵','🟠']),b:`<div class="carte centre bois">${'<i></i>'.repeat(Math.max(0,e.n))||'🔥'}</div><p class="centre">${Math.max(0,e.n)} allumettes${e.k?` · ${e.k} de prises au dernier coup`:''}</p>`,c:S.p==='tour'&&e.d[e.t]===moi?`<div class="choix" style="grid-template-columns:repeat(3,1fr)">${[1,2,3].map(k=>bx(k<=e.n?{c:k}:null,k,'gros')).join('')}</div>`:''}; }},
 reversi:{ico:'⚫',nom:'Reversi',txt:'Duel : encercle et retourne les pions',
  init(e){ e.d=deuxJ(); e.b=Array(36).fill(0); e.b[14]=e.b[21]=2; e.b[15]=e.b[20]=1; e.t=0; e.der=-1; phase('tour',35000); },
  poser(e,q){ const v=e.t+1, r=retourne(e.b,q,v); if(!r.length) return; for(const x of [q,...r]) e.b[x]=v; e.der=q; e.saut=0; if(coupsRev(e.b,3-v).length) e.t=1-e.t; else if(coupsRev(e.b,v).length) e.saut=1; else { const [x,y]=[1,2].map(k=>e.b.filter(z=>z===k).length); return finDuel(e,x===y?-1:x>y?0:1); } phase('tour',35000); },
  action(e,p,a){ if(S.p==='tour'&&p===e.d[e.t]&&Number.isInteger(a.c)&&a.c>=0&&a.c<36) this.poser(e,a.c); }, fin(e){ if(S.p==='res') terminer(); else this.poser(e,melange(coupsRev(e.b,e.t+1))[0]); },
  vue(e){ const j=S.p==='tour'&&e.d[e.t]===moi, c=j?coupsRev(e.b,e.t+1):[], n=k=>e.b.filter(x=>x===k).length; return {a:titreDuel(e,['⚫ '+n(1),'⚪ '+n(2)]),b:gx(6,e.b.map((x,q)=>bx(c.includes(q)?{c:q}:null,x?`<b class="pion n${+x}"></b>`:c.includes(q)?'<b class="pion pos"></b>':'',q===e.der?'der':'','Case '+(q+1))),'max-width:min(440px,56dvh);--fc:#1f7a4a'),d:e.saut&&S.p==='tour'?'<p class="centre">L’autre ne peut pas jouer, on rejoue !</p>':''}; }},
 carres:{ico:'🟦',nom:'Les petits carrés',txt:'Ferme un carré et rejoue',
  init(e){ e.o=melange(actifs()).slice(0,6); e.t=0; e.l=[]; e.q=Array(16).fill(-1); phase('tour',20000); },
  tracer(e,x){ e.l.push(x); let k=0; for(let q=0;q<16;q++) if(e.q[q]<0&&cotes(q).every(c=>e.l.includes(c))){ e.q[q]=e.t; k++; gagner(e.o[e.t],15); } if(e.l.length===40) return phase('res',4500); if(!k) suivantDe(e); phase('tour',20000); },
  action(e,p,a){ if(S.p==='tour'&&p===e.o[e.t]&&Number.isInteger(a.c)&&a.c>=0&&a.c<40&&!e.l.includes(a.c)) this.tracer(e,a.c); }, fin(e){ if(S.p==='res'||actifs().length<2) terminer(); else this.tracer(e,melange([...Array(40).keys()].filter(x=>!e.l.includes(x)))[0]); },
  vue(e){ const j=S.p==='tour'&&e.o[e.t]===moi, C=['#2b7fff','#e8590c','#2a9d5c','#d6336c','#9b5de5','#c79a1b'], t=x=>`<button ${j&&!e.l.includes(x)?`data-a='{"c":${x}}'`:'disabled'} class="tr ${e.l.includes(x)?'mis':''} ${x===e.l.at(-1)?'der':''}" aria-label="Trait ${x+1}"></button>`; let h=''; for(let l=0;l<9;l++) for(let c=0;c<9;c++) h+=l%2?(c%2?`<b style="background:${e.q[(l>>1)*4+(c>>1)]<0?'transparent':C[e.q[(l>>1)*4+(c>>1)]]}"></b>`:t(20+(l>>1)*5+(c>>1))):(c%2?t((l>>1)*4+(c>>1)):'<i></i>');
   return {a:`<h2 class="centre">${S.p==='res'?'Tout est fermé !':j?'À toi, trace un trait':'Au tour de '+nom(e.o[e.t])}</h2><p class="centre">${e.o.map((i,k)=>`<span style="color:${C[k]}">■</span> ${nom(i)} : ${e.q.filter(x=>x===k).length}`).join(' · ')}</p>`,b:`<div class="traits">${h}</div>`}; }},
 cinq:{ico:'❌',nom:'Cinq à la suite',txt:'Duel : aligne 5 pions sur 81 cases',
  init(e){ e.d=deuxJ(); e.b=Array(81).fill(0); e.t=0; e.der=-1; phase('tour',35000); },
  poser(e,q){ if(e.b[q]) return; e.b[q]=e.t+1; e.der=q; if(ligne9(e.b,q,e.t+1)>=5) return finDuel(e,e.t); if(e.b.every(Boolean)) return finDuel(e,-1); e.t=1-e.t; phase('tour',35000); },
  action(e,p,a){ if(S.p==='tour'&&p===e.d[e.t]&&Number.isInteger(a.c)&&a.c>=0&&a.c<81) this.poser(e,a.c); }, fin(e){ if(S.p==='res') terminer(); else this.poser(e,melange([...Array(81).keys()].filter(q=>!e.b[q]))[0]); },
  vue(e){ const j=S.p==='tour'&&e.d[e.t]===moi; return {a:titreDuel(e,['❌','⭕']),b:gx(9,e.b.map((x,q)=>bx(j&&!x?{c:q}:null,['','❌','⭕'][x],q===e.der?'der':'','Case '+(q+1))),'max-width:min(460px,58dvh);gap:3px;--ft:1.1rem')}; }},
 awale:{ico:'🥜',nom:'L’awalé',txt:'Duel : sème et ramasse un max de graines',
  init(e){ e.d=deuxJ(); e.b=[4,4,4,4,4,4,0,4,4,4,4,4,4,0]; e.t=0; e.der=-1; phase('tour',35000); },
  jouer(e,k){ if(!e.b[e.t*7+k]) return; const r=semer(e.b,e.t,k); e.b=r.b; e.der=e.t*7+k; e.enc=r.encore?1:0; if(r.fini) return finDuel(e,r.b[6]===r.b[13]?-1:r.b[6]>r.b[13]?0:1); if(!r.encore) e.t=1-e.t; phase('tour',35000); },
  action(e,p,a){ if(S.p==='tour'&&p===e.d[e.t]&&[0,1,2,3,4,5].includes(a.c)) this.jouer(e,a.c); }, fin(e){ if(S.p==='res') terminer(); else this.jouer(e,melange([0,1,2,3,4,5].filter(k=>e.b[e.t*7+k]))[0]); },
  vue(e){ const s=e.d[1]===moi?1:0, j=S.p==='tour'&&e.d[e.t]===moi, c=(t,k)=>{ const q=t*7+k, n=e.b[q]; return bx(j&&t===s&&n?{c:k}:null,`<b>${+n}</b><small>${'●'.repeat(Math.min(8,n))}</small>`,(q===e.der?'der ':'')+(t===s?'mien':''),n+' graines'); }, g=t=>`<div class="carte centre">${nom(e.d[t])}<div class="gros">🥜 ${+e.b[t*7+6]}</div></div>`;
   return {a:titreDuel(e,['🥜','🥜']),b:g(1-s)+gx(6,[5,4,3,2,1,0].map(k=>c(1-s,k)))+'<div style="height:8px"></div>'+gx(6,[0,1,2,3,4,5].map(k=>c(s,k)))+'<div style="height:8px"></div>'+g(s),f:`<p class="aidec">${e.enc&&S.p==='tour'?'🎉 Dernière graine au grenier : on rejoue !':'Tes cases sont en bas. Une graine par case, vers la droite. Finir dans ton grenier fait rejouer ; finir sur une case vide à toi prend celles d’en face.'}</p>`}; }},
 cochon:{ico:'🐷',nom:'Le cochon',txt:'Relance le dé… mais le 1 te ruine !',
  init(e){ e.o=melange(actifs()); e.t=0; e.s={}; e.c=0; e.de=0; e.n=0; phase('tour',15000); },
  suite(e){ e.c=0; if(++e.n>=e.o.length*8) return this.clore(e); suivantDe(e); phase('tour',15000); },
  clore(e){ [...e.o].filter(i=>e.s[i]).sort((a,b)=>e.s[b]-e.s[a]).forEach((i,k)=>gagner(i,place[Math.min(3,k)])); phase('res',5000); },
  garde(e){ const p=e.o[e.t]; e.s[p]=(e.s[p]||0)+e.c; e.de=0; if(e.s[p]>=60) this.clore(e); else this.suite(e); },
  action(e,p,a){ if(S.p!=='tour'||p!==e.o[e.t]) return; if(a.l){ e.de=1+hasard(6); if(e.de===1){ e.rate=p; e.c=0; phase('aie',1800); } else { e.c+=e.de; phase('tour',15000); } } else if(a.g&&e.c) this.garde(e); },
  fin(e){ if(S.p==='res'||actifs().length<2) terminer(); else if(S.p==='tour'&&e.c) this.garde(e); else { e.de=0; this.suite(e); } },
  vue(e){ const j=e.o[e.t]===moi; return {a:`<h2 class="centre">${S.p==='res'?'Fin de la partie !':S.p==='aie'?`🐽 Un 1 ! ${nom(e.o[e.t])} perd tout`:j?'À toi !':'Au tour de '+nom(e.o[e.t])}</h2>`,b:`<div class="gros centre">${['🎲','⚀','⚁','⚂','⚃','⚄','⚅'][e.de]} <span class="pose">${S.p==='res'?'':'+'+(+e.c)}</span></div>`,c:S.p==='tour'&&j?`<div class="choix"><button class="pri" data-a='{"l":1}'>🎲 Lancer</button><button data-a='{"g":1}' ${e.c?'':'disabled'}>🐷 Garder ${+e.c}</button></div>`:'',d:e.o.map(i=>rang(nom(i),(+e.s[i]||0)+' sur 60')).join('')}; }},
 dilemme:{ico:'🤝',nom:'Le dilemme',txt:'Partager ou trahir ? 7 manches',
  init(e){ e.i=0; e.h={}; this.tour(e); }, tour(e){ if(actifs().length<2) return terminer(); e.r={}; phase('vote',20000); },
  action(e,p,a){ if(S.p==='vote'&&e.r[p]===undefined&&[0,1].includes(a.c)){ e.r[p]=a.c; if(tous(e.r)) this.res(e); } },
  res(e){ e.p={}; const l=Object.keys(e.r); for(const p of l){ let s=0; for(const q of l) if(q!==p) s+=[[30,0],[50,10]][e.r[p]][e.r[q]]; e.p[p]=l.length>1?Math.round(s/(l.length-1)):0; gagner(p,e.p[p]); (e.h[p]??=[]).push(e.r[p]); } phase('res',5000); },
  fin(e){ if(S.p==='vote') this.res(e); else if(++e.i<7) this.tour(e); else terminer(); },
  vue(e){ const a=`<p class="centre">Manche ${e.i+1} sur 7</p>`, h=S.ordre.filter(i=>e.h[i]).map(i=>rang(nom(i),e.h[i].map(x=>x?'🗡️':'🤝').join(''))).join('');
   if(S.p==='res') return {a,b:S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i)+(e.r[i]?' a trahi 🗡️':' a partagé 🤝'),'+'+(+e.p[i]))).join('')||'<h2 class="centre">Personne n’a choisi !</h2>',d:h};
   return {a:a+'<h2 class="centre">Tu partages, ou tu trahis ?</h2>',b:e.r[moi]===undefined?`<div class="choix">${bx({c:0},'🤝<br>Partager','bon')}${bx({c:1},'🗡️<br>Trahir','faux')}</div>`:attente(e),d:h,f:'<p class="aidec">Vous partagez tous les deux : +30 chacun. Un seul trahit : +50 pour lui, 0 pour l’autre. Deux traîtres : +10. Vous pouvez négocier (et mentir) dans le 💬 Chat.</p>'}; }}
});
/* Mémoire locale d'un jeu (ce que je compose avant de l'envoyer) : remise à zéro quand la clé change */
let memL={}; const locJ=k=>memL.k===k?memL:memL={k};
$('scene').addEventListener('click',e=>{ const b=e.target.closest('[data-l]'); if(!b||b.disabled||!JEUX[S?.jeu]?.touche) return; JEUX[S.jeu].touche(S.e,b.dataset.l,memL); rendre(); });
document.head.insertAdjacentHTML('beforeend',`<style>.gx{display:grid;gap:6px;width:100%;margin:8px auto}.gx button{aspect-ratio:1;min-width:0;padding:0;font-size:var(--ft,1.4rem);display:grid;place-content:center;justify-items:center;background:var(--fc,var(--c2));border-radius:8px;opacity:1}.gx i{font-style:normal;font-size:1.7rem}.gx small{font-size:.72rem;line-height:1.05;overflow-wrap:anywhere}.gx .ouv{background:var(--c)}.gx .pale{opacity:.5}.gx .der{box-shadow:inset 0 0 0 3px var(--j)}.gx .mien{background:#4b3f94}
.pion{width:min(11vw,46px);aspect-ratio:1;border-radius:50%;background:#111;box-shadow:0 2px 4px #0007}.pion.n2{background:#fff}.pion.pos{width:14px;background:#ffd16688;box-shadow:none}
.bois{display:flex;flex-wrap:wrap;gap:9px;justify-content:center;min-height:90px}.bois i{width:7px;height:62px;border-radius:3px;background:linear-gradient(#e63946 0 12px,#e9c48d 12px)}
.traits{display:grid;grid-template-columns:22px repeat(4,1fr 22px);grid-template-rows:22px repeat(4,62px 22px);max-width:380px;margin:8px auto}.traits i{width:12px;height:12px;border-radius:50%;background:var(--t);place-self:center}.traits b{border-radius:4px;margin:2px}.traits .tr{padding:0;min-width:0;min-height:0;border-radius:5px;background:var(--c);opacity:1;margin:3px}.traits .mis{background:var(--t)}.traits .der{background:var(--j)}</style>`);
Object.assign(CERVEAU,{
 cachette(e,c,t){ if(S.p==='cache'&&e.c===moi) return {c:hasard(9)}; if(S.p!=='cherche'||e.c===moi) return; const l=e.r[moi]||[]; if(l.length>=3||l.includes(e.s)||t<(l.length+1)*2500) return; return {c:auPif([...Array(9).keys()].filter(i=>!l.includes(i)))}; },
 coffre(e,c,t){ const l=e.r[moi]||[]; if(S.p!=='go'||e.f.includes(moi)||l.length>=9||t<(l.length+1)*13000) return; for(let k=0;k<4000;k++){ const g=Array.from({length:4},()=>hasard(6)); if(l.every(([x,r])=>JEUX.coffre.essai(g,x).join()===r.join())) return {g}; } return {g:[0,1,2,3]}; },
 secret(e,c,t){ const l=e.r[moi]||[]; if(S.p!=='go'||e.f.includes(moi)||t<(l.length+1)*3200) return; const b=Math.max(1,...l.filter(x=>x<e.s).map(x=>x+1)), h=Math.min(500,...l.filter(x=>x>e.s).map(x=>x-1)); return {x:String(b+hasard(h-b+1))}; },
 mines(e){ if(S.p!=='tour'||e.o[e.t]!==moi) return; const l=[...Array(25).keys()].filter(q=>!e.v.includes(q)), nb=q=>voisins5(q).filter(x=>e.m.includes(x)).length, risque=q=>Math.max(.2,...voisins5(q).filter(v=>e.v.includes(v)&&!e.b.includes(v)).map(v=>{ const f=voisins5(v).filter(x=>!e.v.includes(x)).length, r=nb(v)-voisins5(v).filter(x=>e.b.includes(x)).length; return r<=0?-1:r/f; })), sur=q=>voisins5(q).some(v=>e.v.includes(v)&&!e.b.includes(v)&&nb(v)===voisins5(v).filter(x=>e.b.includes(x)).length); return {c:l.find(sur)??melange(l).sort((a,b)=>risque(a)-risque(b))[0]}; },
 allumettes(e){ if(S.p!=='tour'||e.d[e.t]!==moi) return; const k=(e.n-1)%4; return {c:k&&chance(.7)?k:Math.min(e.n,1+hasard(3))}; },
 reversi(e){ if(S.p!=='tour'||e.d[e.t]!==moi) return; const v=e.t+1, coin=[0,5,30,35]; return {c:melange(coupsRev(e.b,v)).map(q=>[q,retourne(e.b,q,v).length+(coin.includes(q)?20:0)-([1,4,6,7,10,11,24,25,28,29,31,34].includes(q)?6:0)]).sort((a,b)=>b[1]-a[1])[0][0]}; },
 carres(e){ if(S.p!=='tour'||e.o[e.t]!==moi) return; const l=melange([...Array(40).keys()].filter(x=>!e.l.includes(x))), n=x=>Math.max(...[...Array(16).keys()].filter(q=>cotes(q).includes(x)).map(q=>cotes(q).filter(c=>e.l.includes(c)).length)); return {c:l.find(x=>n(x)===3)??l.find(x=>n(x)<2)??l[0]}; },
 cinq(e){ if(S.p!=='tour'||e.d[e.t]!==moi) return; const v=e.t+1; let m=40, d=-1; for(let q=0;q<81;q++) if(!e.b[q]){ const a=ligne9(e.b,q,v), b=ligne9(e.b,q,3-v), s=(a>=5?1e4:10**a)+(b>=5?5e3:10**b*.8)+(8-Math.abs(4-(q/9|0))-Math.abs(4-q%9))*.6+Math.random(); if(s>d){ d=s; m=q; } } return {c:m}; },
 awale(e){ if(S.p!=='tour'||e.d[e.t]!==moi) return; const g=e.t*7+6; return {c:melange([0,1,2,3,4,5].filter(k=>e.b[e.t*7+k])).map(k=>{ const r=semer(e.b,e.t,k); return [k,r.b[g]-e.b[g]+(r.encore?1.5:0)]; }).sort((a,b)=>b[1]-a[1])[0][0]}; },
 cochon(e){ if(S.p!=='tour'||e.o[e.t]!==moi) return; return e.c>=14+hasard(7)||e.c+(e.s[moi]||0)>=60?{g:1}:{l:1}; },
 dilemme(e,c,t){ if(S.p!=='vote'||!libreR(e)||t<2500) return; const a=S.ordre.find(i=>i!==moi&&e.h[i]), d=a&&e.h[a].at(-1); return {c:d===undefined?0:chance(.8)?d:1-d}; }
});
