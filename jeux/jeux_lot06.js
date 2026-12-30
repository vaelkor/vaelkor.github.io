'use strict';
/* Lot 06 : 20 jeux de mémoire (clés a6…). Tout est enfermé ici : seuls JEUX et CERVEAU sont complétés. */
(()=>{
/* ---------- Banques ---------- */
const OBJ='🍎 pomme|🍌 banane|🧀 fromage|🥖 baguette|🥚 œufs|🥛 lait|🍫 chocolat|🧈 beurre|🍝 pâtes|🍚 riz|🥕 carottes|🍅 tomates|🥔 patates|🧅 oignons|🍋 citron|🍇 raisin|🍓 fraises|🍐 poire|🍑 pêche|🥝 kiwi|🍍 ananas|🥥 noix de coco|🥑 avocat|🌽 maïs|🥦 brocoli|🍄 champignons|🧄 ail|🍯 miel|🥜 cacahuètes|🍪 cookies|🍩 donut|🧃 jus|🍕 pizza|🌭 hot-dog|🥐 croissant|🧁 cupcake|🍦 glace|🥫 conserve|🧂 sel|🍞 pain de mie|🥨 bretzel|🍿 pop-corn|🧻 papier toilette|🧼 savon|🪥 brosse à dents|🧽 éponge|🕯️ bougie|🔋 piles'.split('|').map(x=>{ const k=x.indexOf(' '); return [x.slice(0,k),x.slice(k+1)]; });
const ANIM=['🐶','🐱','🐭','🐹','🐰','🦊','🐻','🐼','🐨','🐯','🦁','🐮','🐷','🐸','🐵','🐔','🐧','🐦','🦆','🦉','🐺','🐗','🐴','🦄','🐝','🐛','🦋','🐌','🐢','🐙','🦀','🐠','🐬','🐳','🦒','🐘'];
const SCN=['🎈','🧸','📚','🪴','🕯️','⏰','🎸','👟','🧦','🍕','☂️','🎩','🪑','🖼️','🔑','🎁','🧲','📷','🍩','🦆','⚽','🎲'];
const POOL=[...ANIM,...SCN.filter(x=>!ANIM.includes(x))];
const FACES=['👨','👩','👴','👵','👦','👧','🧔','👱','👨‍🦰','👩‍🦰','👨‍🦱','👩‍🦱','👨‍🦳','👩‍🦳','👨‍🦲','🧕','👲','🤠','🥸','👮','👷','💂','🕵️','🧑‍🍳','🧑‍🚀','🧑‍🎨','🤴','👸','🧙','🧛'];
const PRENOMS=['Gaston','Ginette','Marcel','Josiane','Kevin','Brenda','Gérard','Huguette','Lucien','Paulette','Norbert','Simone','Rachid','Yasmine','Thibault','Capucine','Enzo','Jade','Hugo','Chloé','Raymond','Odette','Jean-Mi','Sandrine','Léon','Rose','Bernard','Mireille','Igor','Sacha','Inès','Mathis','Lola','Nadia','Félix','Zoé','Albert','Suzanne','Marius','Clémence'];
const QUI=['Le plat que tu pourrais manger tous les jours','Le pire cadeau qu’on t’ait fait','Ta phrase quand tu es de mauvaise humeur','Le métier que tu ferais dans une autre vie','Ton super-pouvoir rêvé, mais complètement inutile','L’objet que tu emporterais sur une île déserte','Ton surnom de quand tu étais petit (ou un faux)','Le truc qui te fait rire à chaque fois','Ta peur la plus ridicule','Le premier mot que tu dis le matin','Ton animal totem','Ce que tu fais en premier en rentrant chez toi','Le titre de ta chanson de douche','Le pire parfum de glace imaginable','Ton excuse préférée pour être en retard','Ce que tu achèterais avec un million','Le nom de ton futur chat','La matière d’école que tu détestes le plus','Ton record le plus nul','Ce que tu dirais au toi de 8 ans','Un objet bizarre qui traîne dans ta chambre','Ta technique secrète pour t’endormir','Le mot que tu trouves le plus moche','Ton repas de fête idéal','Un talent caché que personne ne connaît','Ce que tu cries quand tu gagnes','Le prénom que tu aurais voulu avoir','Ton petit plaisir coupable','Le légume que tu serais','Ton pire réveil','Ce que tu ferais si tu étais invisible une journée','La chose que tu ne prêteras jamais'];
const REP_R=['Des boulons à la sauce tomate','Un câble tout neuf','Bip bip, je recharge','Danser avec le frigo','Le wifi du voisin','Une prise de courant','Me mettre à jour','Un aimant géant','Les chaussettes du facteur','Compter jusqu’à l’infini'];
const PHR=['Mon voisin promène son {hamster|lapin} en laisse tous les mardis soir','La boulangère a offert trois {croissants|pains} au facteur qui chantait faux','Mamie a gagné le tournoi de {pétanque|belote} avec un chapeau à plumes','Le chat du concierge dort toujours dans la {baignoire|poussette} du deuxième étage','Hier, un pigeon a volé mon {sandwich|goûter} devant toute la classe','Mon cousin a peint sa chambre en {orange|violet} fluo pendant la nuit','Le prof de maths est arrivé en {trottinette|rollers} avec dix minutes de retard','Ma sœur cache des bonbons dans ses {chaussettes|chaussures} de ski','Le chien a mangé la moitié du {gâteau|poulet} de la fête','Tonton danse la {salsa|polka} dès qu’il entend une sirène de pompiers','Au camping, une chèvre a dormi sous notre {tente|table} toute la nuit','Le robot de cuisine refuse de faire de la {soupe|purée} le dimanche','Notre équipe a perdu le match à cause d’un {parapluie|vélo} oublié sur le terrain','Le maire a inauguré une statue de {poule|vache} géante sur la place','Ma grand-mère envoie des messages vocaux de {douze|vingt} minutes','Un touriste perdu m’a demandé le chemin de la {plage|gare} en plein hiver','Le voisin du dessus joue de la {trompette|batterie} à six heures du matin','Pour son anniversaire, Léo a reçu un {aspirateur|grille-pain} en peluche','Le perroquet de la pharmacie répète tous les {prénoms|numéros} des clients','J’ai trouvé une {fourchette|cuillère} dans la poche de mon manteau','La cantine a servi des frites {bleues|froides} pour le carnaval','Le gardien du musée fait la sieste derrière une {momie|armure}','Mon père parle à ses {plantes|poissons} quand il croit être seul','Le bus scolaire s’est arrêté pour laisser passer quinze {canards|moutons}','Ma tante collectionne les {boutons|bouchons} depuis quarante ans','Le magicien a fait disparaître la {montre|bague} du directeur','Ce matin, il a neigé uniquement sur la {cour|cantine} du collège','Le livreur a apporté une pizza à l’{ananas|oignon} à la mauvaise adresse','Mon frère s’entraîne à siffler avec une {carotte|paille} dans la bouche','La voisine a appelé son poisson rouge {Gérard|Bernard} en hommage à son oncle','Pendant tout le trajet, le chauffeur de taxi a imité un {loup|coq}','À la kermesse, le directeur a gagné un {lama|cochon} en peluche géant'];
const COLS=[['rouge','#e63946','#fff'],['bleu','#2b7fff','#fff'],['vert','#2a9d5c','#fff'],['jaune','#ffd60a','#2b2100'],['rose','#ff8ad8','#2b0020'],['orange','#ff9f43','#2b1500'],['violet','#9b5de5','#fff'],['marron','#8d5a35','#fff'],['blanc','#f7f4ff','#17153a'],['noir','#111111','#fff']];
const SCOL=[0,1,2,3,6];
const FL=['⬆️','➡️','⬇️','⬅️'], SYM=['🔴','🔵','🟢','🟡','🟣','🟠'], SYMN=['rouge','bleu','vert','jaune','violet','orange'];

/* ---------- Outils ---------- */
const pc=p=>Math.random()<p, pif=l=>l[hasard(l.length)];
const ec=()=>S.fin?Math.max(0,S.duree-(S.fin-Date.now())):S.duree; // temps écoulé dans la phase
const vite=d=>Math.round(40+60*Math.max(0,Math.min(1,(S.fin-Date.now())/d)));
const man=(e,n)=>`<p class="centre">Manche ${e.i+1} sur ${n}</p>`, tete=t=>`<h2 class="centre">${t}</h2>`, pt=t=>`<p class="centre">${t}</p>`;
const ent=(x,a,b)=>Number.isInteger(x)&&x>=a&&x<=b;
const uniq=l=>new Set(l).size===l.length;
const liste=(l,n,a,b)=>Array.isArray(l)&&l.length===n&&l.every(x=>ent(x,a,b));
const listeU=(l,max,a,b)=>Array.isArray(l)&&l.length<=max&&l.every(x=>ent(x,a,b))&&uniq(l);
const VERT='background:#1c7a55;', ROUGE='background:#7c2f45;', JAUNE='background:var(--j);color:#2b2100;', MIEN='background:#4b3f94;';
const cel=(h,st='',cl='')=>`<button disabled class="${cl}" style="opacity:1;${st}">${h}</button>`;
const lb=(v,h,st='',dis=false)=>`<button ${dis?'disabled':`data-l="${v}"`} style="opacity:1;${st}">${h}</button>`;
const ob=x=>`<i>${OBJ[x][0]}</i><small>${OBJ[x][1]}</small>`;
const qc=(q,bon,autres,x={})=>{ const c=melange([bon,...autres]); return {q,c,b:c.indexOf(bon),...x}; };
const proches=(n,mini,maxi,k=3)=>{ const s=new Set(); let g=0; while(s.size<k&&g++<200){ const v=n+hasard(7)-3; if(v!==n&&v>=mini&&v<=maxi) s.add(v); } for(let v=mini;s.size<k&&v<=maxi+10;v++) if(v!==n) s.add(v); return [...s]; };
const numQ=(q,n,mini=0,maxi=99,lab=String)=>{ const l=[n,...proches(n,mini,maxi)].sort((a,b)=>a-b); return {q,c:l.map(lab),b:l.indexOf(n)}; };
const compo=k=>{ const L=locJ(k+S.pas); L.l??=[]; return L; };
const bon=(L,k)=>L.k===k+S.pas&&!L.ok;
const vivants=e=>`<p class="centre">Encore en lice : ${e.v.map(nom).join(', ')||'personne'}</p>`;
const resultats=(e,f)=>S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),f(e.r[i],i))).join('')||pt('Personne n’a répondu !');

/* ---------- Modèle : on montre, on cache, une question à choix ---------- */
const memq=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
 init(e){ e.i=0; o.debut?.(e); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; e.c=o.gen(e); phase('voir',o.voir(e)); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!ent(a.c,0,e.c.c.length-1)) return; e.r[p]=a.c; if(a.c===e.c.b){ e.w[p]=vite(o.duree); gagner(p,e.w[p]); } if(tous(e.r)) phase('rep',3800); },
 fin(e){ if(S.p==='voir') phase('q',o.duree); else if(S.p==='q') phase('rep',3800); else if(++e.i<o.n) this.tour(e); else terminer(); },
 vue(e){ const h=man(e,o.n); if(S.p==='voir') return {a:h,b:o.montre(e)};
  const {q,c,b,col,cr}=e.c, r=S.p==='rep', m=e.r[moi], bt=c.map((x,i)=>`<button ${r||m!==undefined?'disabled':`data-a='{"c":${i}}'`} style="opacity:1;${o.style?o.style(e,i):''}${r&&i===b?VERT:r&&m===i?ROUGE:''}" class="${!r&&m===i?'sel':''}">${r&&cr?cr[i]:x}</button>`);
  return {a:h+`<div class="carte centre">${q}</div>`,b:col?gx(col,bt,o.taille||'max-width:400px'):o.ligne?`<div style="display:flex;flex-wrap:wrap;gap:8px;justify-content:center">${bt.join('')}</div>`:`<div class="choix">${bt.join('')}</div>`,
   d:r?S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+e.w[i]:'❌')).join('')||pt('Personne n’a répondu !'):m!==undefined?attente(e):''}; }});
const cerveauQ=(ok,d=1800)=>(e,c,t)=>{ if(S.p!=='q'||!libreR(e)) return; c.a??=d+hasard(3500); if(t>c.a) return {c:pc(typeof ok==='function'?ok(e):ok)?e.c.b:hasard(e.c.c.length)}; };

/* Phrase à trous : {original|changé} */
const decoupe=s=>{ const w=s.split(' '), k=w.findIndex(x=>x.includes('{')), o=w.map(x=>x.replace(/\{([^|}]+)\|[^}]+\}/,'$1')), n=w.map(x=>x.replace(/\{[^|}]+\|([^}]+)\}/,'$1')); return {k,o,n}; };
/* Chemin dans une grille 5 x 5, sans repasser */
const marche=L=>{ for(;;){ const p=[hasard(25)]; while(p.length<L){ const q=p.at(-1), v=[q-5,q+5,q%5?q-1:-1,q%5<4?q+1:-1].filter(x=>x>=0&&x<25&&!p.includes(x)); if(!v.length) break; p.push(pif(v)); } if(p.length===L) return p; } };

const J={
/* 1. Kim */
 a6kim:memq({ico:'🧺',nom:'Le jeu de Kim',txt:'Retiens les objets : lequel a disparu ?',n:8,duree:12000,
  voir:e=>3500+650*e.c.s.length,
  gen(e){ const k=Math.min(10,5+e.i), l=tirer(OBJ.length,k+3), s=l.slice(0,k), m=s[hasard(k)], reste=melange(s.filter(x=>x!==m));
   const r=qc(`<h2>Lequel a disparu ?</h2><p>Il reste :</p><div style="font-size:2rem;line-height:1.6">${reste.map(x=>OBJ[x][0]).join(' ')}</div>`,m,l.slice(k)); r.c=r.c.map(ob); return {...r,s}; },
  montre:e=>tete(`Retiens ces ${e.c.s.length} objets !`)+pt('Ensuite, l’un d’eux va disparaître.')+gx(4,e.c.s.map(x=>cel(ob(x))),'max-width:420px')}),
/* 2. Où était-il ? */
 a6place:memq({ico:'📍',nom:'Où était-il ?',txt:'Des animaux dans une grille : retrouve leur case',n:8,duree:10000,
  voir:e=>2500+500*e.c.k,
  gen(e){ const k=Math.min(9,3+e.i), cs=tirer(16,k), an=tirer(ANIM.length,k).map(x=>ANIM[x]), j=hasard(k), g=Array(16).fill(''); cs.forEach((q,x)=>g[q]=an[x]);
   return {q:`<p>Où était</p><div class="gros">${an[j]}</div><p>Touche sa case !</p>`,c:Array(16).fill(''),cr:g.map(x=>x?`<i>${x}</i>`:''),b:cs[j],col:4,g,k}; },
  montre:e=>tete('Retiens qui est où !')+gx(4,e.c.g.map(x=>cel(x?`<i>${x}</i>`:'')),'max-width:400px')}),
/* 3. Le détail qui tue */
 a6scene:memq({ico:'🖼️',nom:'Le détail qui tue',txt:'Observe la scène, une question piège suit',n:7,duree:12000,voir:()=>7000,
  gen(){ const pool=tirer(SCN.length,6).map(x=>SCN[x]), cells=Array.from({length:12},()=>({x:pool[hasard(6)],c:SCOL[hasard(SCOL.length)]})), cnt=x=>cells.filter(o=>o.x===x).length, pres=[...new Set(cells.map(o=>o.x))];
   let t=hasard(4); if(t===2&&!pres.some(x=>cnt(x)===1)) t=0; if(t===3&&pres.length<3) t=0; let r;
   if(t===0){ const x=pif(pres); r=numQ(`<p>Combien de</p><div class="gros">${x}</div><p>dans la scène ?</p>`,cnt(x),0,12); }
   else if(t===1){ const [q,lab]=pif([[0,'en haut à gauche'],[3,'en haut à droite'],[8,'en bas à gauche'],[11,'en bas à droite']]), x=cells[q].x; r=qc(`<h2>Qu’y avait-il ${lab} ?</h2>`,x,melange(SCN.filter(y=>y!==x)).slice(0,3)); r.c=r.c.map(y=>`<span style="font-size:2rem">${y}</span>`); }
   else if(t===2){ const x=pif(pres.filter(y=>cnt(y)===1)), k=cells.find(o=>o.x===x).c; r=qc(`<p>De quelle couleur était la case de</p><div class="gros">${x}</div>`,k,melange(SCOL.filter(y=>y!==k)).slice(0,3)); r.c=r.c.map(y=>`<span style="color:${COLS[y][1]}">⬤</span> ${COLS[y][0]}`); }
   else { const x=pif(SCN.filter(y=>!pres.includes(y))); r=qc('<h2>Lequel n’était PAS dans la scène ?</h2>',x,melange(pres).slice(0,3)); r.c=r.c.map(y=>`<span style="font-size:2rem">${y}</span>`); }
   return {...r,cells}; },
  montre:e=>tete('Observe bien…')+pt('Objets, couleurs, positions : une question piège va suivre !')+gx(4,e.c.cells.map(o=>cel(`<i>${o.x}</i>`,`background:${COLS[o.c][1]}`)),'max-width:400px')}),
/* 4. Le défilé */
 a6defile:memq({ico:'🎪',nom:'Le défilé',txt:'Les animaux passent un par un : qui, combien ?',n:5,duree:12000,
  voir:e=>1200+e.c.s.length*900+400,
  gen(e){ const L=10+2*e.i, pool=tirer(ANIM.length,6).map(x=>ANIM[x]), s=Array.from({length:L},()=>pool[hasard(5)]), pres=[...new Set(s)], big=x=>`<span style="font-size:2rem">${x}</span>`; let t=hasard(4); if(t===3&&pres.length<3) t=0; let r;
   if(t===0){ const x=pif(pres); r=numQ(`<p>Combien de fois est passé</p><div class="gros">${x}</div>`,s.filter(y=>y===x).length,0,L); }
   else if(t<3){ const x=t===1?s[0]:s[L-1]; r=qc(`<h2>Qui est passé ${t===1?'en premier':'en dernier'} ?</h2>`,x,melange(pool.filter(y=>y!==x)).slice(0,3)); r.c=r.c.map(big); }
   else { r=qc('<h2>Qui n’est PAS passé ?</h2>',pool[5],melange(pres).slice(0,3)); r.c=r.c.map(big); }
   return {...r,s}; },
  montre(e){ const t=ec()-1200, j=Math.floor(t/900), L=e.c.s.length; if(t<0) return tete('Prêts ? Le défilé arrive…')+pt('Retiens qui passe, dans quel ordre et combien de fois !')+'<div class="gros centre">🥁</div>'; if(j>=L) return tete('Fin du défilé !')+'<div class="gros centre">🏁</div>';
   return `<div class="centre" style="font-size:6rem;line-height:1.2;min-height:7.5rem">${t%900<600?e.c.s[j]:'&nbsp;'}</div>${pt(`${j+1} / ${L}`)}`; }}),
/* 5. L'ascenseur */
 a6ascenseur:memq({ico:'🛗',nom:'L’ascenseur',txt:'Ça monte, ça descend : suis tout le monde de tête',n:5,duree:12000,
  voir:e=>1700*(e.c.ev.length+1)+500,
  gen(e){ const m=4+e.i, p0=1+hasard(4); let p=p0, f=0, sortis=0; const ev=[]; for(let j=0;j<m;j++){ let nf; do nf=hasard(10); while(nf===f); const out=hasard(Math.min(3,p)+1), inn=hasard(4); p+=inn-out; sortis+=out; f=nf; ev.push([nf,inn,out]); }
   const t=hasard(3), et=x=>x?'Étage '+x:'Rez-de-chaussée', r=t===0?numQ('<h2>Combien de personnes sont dans l’ascenseur à la fin ?</h2>',p,0,30):t===1?numQ('<h2>À quel étage est l’ascenseur maintenant ?</h2>',f,0,9,et):numQ('<h2>Combien de personnes sont sorties en tout ?</h2>',sortis,0,30);
   return {...r,ev,p0}; },
  montre(e){ const j=Math.floor(ec()/1700)-1, ev=e.c.ev; if(j<0) return tete('🛗 Au départ, au rez-de-chaussée')+`<div class="gros centre">${'🧍'.repeat(e.c.p0)}</div>${pt(e.c.p0+' personne(s) dedans')}${pt('Suis les étages, les entrées et les sorties de tête !')}`;
   if(j>=ev.length) return tete('🛗 Terminus !'); const [f,inn,out]=ev[j];
   return `<div class="carte centre"><h2>${f?'Étage '+f:'Rez-de-chaussée'}</h2><div style="font-size:1.6rem;line-height:1.8">🚶 sortent : <b>${out}</b><br>🧍 entrent : <b>${inn}</b></div></div>${pt(`Arrêt ${j+1} sur ${ev.length}`)}`; }}),
/* 6. Mot pour mot */
 a6phrase:memq({ico:'📜',nom:'Mot pour mot',txt:'Lis la phrase : un mot a changé, lequel ?',n:8,duree:14000,voir:()=>6500,ligne:true,
  debut(e){ e.q=tirerNeuf('A6PHR',PHR.length,8); },
  gen(e){ const {k,o,n}=decoupe(PHR[e.q[e.i]]); return {q:'<h2>Quel mot a changé ?</h2>',c:n.map(esc),cr:n.map((x,i)=>i===k?`<s>${esc(x)}</s> ${esc(o[i])}`:esc(x)),b:k,o:o.join(' ')}; },
  montre:e=>tete('Lis bien cette phrase…')+pt('Ensuite, un mot va changer : à toi de le trouver.')+`<div class="carte centre" style="font-size:1.4rem;line-height:1.5">${esc(e.c.o)}</div>`}),

/* 7. La caisse : on retient la liste, puis on trie le tapis à toute vitesse */
 a6caisse:{ico:'🛒',nom:'La caisse',txt:'Retiens la liste, puis trie le tapis de caisse à toute vitesse',T:14,P:1900,
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const k=5+e.i, l=tirer(OBJ.length,this.T); e.l=l.slice(0,k); e.s=melange(l); e.h={}; e.pt={}; phase('voir',3000+900*k); },
  cur(e){ return Math.floor((ec()-1500)/this.P); },
  action(e,p,a){ if(S.p!=='go'||!ent(a.k,0,this.T-1)||!ent(a.o,0,1)) return; const hi=this.cur(e); if(a.k>hi+1||a.k<hi-1) return; const h=e.h[p]??={}; if(h[a.k]!==undefined) return; const ok=(a.o===1)===e.l.includes(e.s[a.k]); h[a.k]=ok?1:0; e.pt[p]=(e.pt[p]||0)+(ok?10:-6); },
  fin(e){ if(S.p==='voir') phase('go',1500+this.T*this.P+400); else if(S.p==='go'){ for(const p in e.pt) gagner(p,Math.max(0,e.pt[p])); phase('res',5500); } else if(++e.i<3) this.tour(e); else terminer(); },
  vue(e){ const h=man(e,3), k=e.l.length, T=this.T;
   if(S.p==='voir') return {a:h+tete(`Retiens ces ${k} articles !`)+pt('Ensuite, ils passeront sur le tapis au milieu d’autres : trie-les vite !'),b:`<div class="carte">${e.l.map(x=>`<div class="rang"><span>${OBJ[x][0]} ${OBJ[x][1]}</span></div>`).join('')}</div>`};
   if(S.p==='res') return {a:h+tete('La liste, c’était…'),b:`<div class="carte centre" style="font-size:1.1rem;line-height:1.8">${e.l.map(x=>OBJ[x].join(' ')).join(' · ')}</div>`,d:S.ordre.map(i=>{ const v=Object.values(e.h[i]||{}), b=v.filter(Boolean).length; return rang(nom(i),`✅ ${b} · ❌ ${v.length-b} · ${Math.max(0,e.pt[i]||0)} pts`); }).join('')};
   const j=this.cur(e), dans=j>=0&&j<T, r=dans?(e.h[moi]||{})[j]:undefined;
   if(!dans) return {a:h+tete(j<0?'🛒 Le tapis démarre…':'Fin du tapis !')+pt('Sur la liste : ✅ · Pas sur la liste : ❌'),b:'<div class="gros centre">🛒</div>'};
   const x=e.s[j];
   return {a:h+pt(`Article ${j+1} sur ${T}`),b:`<div class="carte centre"><div style="font-size:5rem;line-height:1.2">${OBJ[x][0]}</div><h2>${OBJ[x][1]}</h2></div>`,
    c:r!==undefined?`<h2 class="centre">${r?'✅ Bien trié !':'❌ Raté…'}</h2>`:`<div class="choix"><button class="pri" data-a='{"k":${j},"o":1}' style="min-height:90px">✅ Sur la liste</button><button data-a='{"k":${j},"o":0}' style="min-height:90px">❌ Pas sur la liste</button></div>`,
    d:pt(`Ton score : ${+(e.pt[moi]||0)} · bon tri +10, erreur −6`)}; }},
/* 8. Dans l'ordre */
 a6ordre:{ico:'🔢',nom:'Dans l’ordre',txt:'Retiens la rangée, puis remets-la dans l’ordre',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const k=4+e.i; e.s=tirer(POOL.length,k); e.m=melange(e.s); e.r={}; phase('voir',2500+800*k); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]||!liste(a.l,e.s.length,0,POOL.length-1)||!uniq(a.l)||!a.l.every(x=>e.s.includes(x))) return; const ok=a.l.filter((x,j)=>x===e.s[j]).length, pts=10*ok+(ok===e.s.length?30+Math.round(vite(25000)/2):0); e.r[p]={ok,pts}; gagner(p,pts); if(tous(e.r)) phase('res',4500); },
  fin(e){ if(S.p==='voir') phase('q',25000); else if(S.p==='q') phase('res',4500); else if(++e.i<4) this.tour(e); else terminer(); },
  touche(e,v,L){ if(S.p!=='q'||!bon(L,'a6ordre')) return; if(v==='eff') return void L.l.pop(); const x=+v; if(e.m.includes(x)&&!L.l.includes(x)) L.l.push(x); if(L.l.length===e.s.length){ L.ok=1; agir({l:L.l}); } },
  vue(e){ const h=man(e,4), k=e.s.length, rangee=l=>gx(Math.min(k,4),l.map((x,j)=>cel(`<i>${POOL[x]}</i><small>${j+1}</small>`)),'max-width:420px');
   if(S.p==='voir') return {a:h+tete('Retiens l’ordre !')+pt('Ensuite, retouche-les dans le même ordre.'),b:rangee(e.s)};
   if(S.p==='res') return {a:h+tete('Le bon ordre'),b:rangee(e.s),d:resultats(e,r=>`${r.ok}/${k} bien placés · +${r.pts}`)};
   const L=compo('a6ordre'); if(e.r[moi]||L.ok) return {a:h,b:tete('✅ Envoyé !'),d:attente(e)};
   return {a:h+tete(`Touche-les dans l’ordre (${L.l.length}/${k})`)+`<div class="centre" style="font-size:2rem;min-height:2.6rem">${L.l.map(x=>POOL[x]).join(' ')||'…'}</div>`,b:gx(4,e.m.map(x=>lb(x,`<i>${POOL[x]}</i>`,L.l.includes(x)?'opacity:.3':'',L.l.includes(x))),'max-width:420px'),c:`<button class="large" data-l="eff">↩️ Annuler le dernier</button>`}; }},
/* 9. Le chemin */
 a6chemin:{ico:'🧭',nom:'Le chemin',txt:'Les cases s’allument une à une : refais le trajet',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.c=marche(4+e.i); e.r={}; phase('voir',1000+e.c.length*650+400); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]||!liste(a.l,e.c.length,0,24)) return; let n=0; while(n<e.c.length&&a.l[n]===e.c[n]) n++; const pts=8*n+(n===e.c.length?30:0); e.r[p]={n,pts}; gagner(p,pts); if(tous(e.r)) phase('res',4000); },
  fin(e){ if(S.p==='voir') phase('q',20000); else if(S.p==='q') phase('res',4000); else if(++e.i<5) this.tour(e); else terminer(); },
  touche(e,v,L){ if(S.p!=='q'||!bon(L,'a6chemin')) return; if(v==='eff') return void L.l.pop(); const x=+v; if(ent(x,0,24)&&!L.l.includes(x)) L.l.push(x); if(L.l.length===e.c.length){ L.ok=1; agir({l:L.l}); } },
  vue(e){ const h=man(e,5), N=e.c.length, G=f=>gx(5,Array.from({length:25},(_,q)=>f(q)),'max-width:380px');
   if(S.p==='voir'){ const j=Math.floor((ec()-1000)/650); return {a:h+tete(j<0?'Regarde bien le trajet…':`Case ${Math.min(j+1,N)} sur ${N}`)+pt('Ensuite, refais-le case par case, dans le même ordre.'),b:G(q=>cel(e.c[j]===q&&(ec()-1000)%650<500?'👣':'',e.c[j]===q?JAUNE:''))}; }
   if(S.p==='res') return {a:h+tete('Le bon chemin'),b:G(q=>cel(e.c.includes(q)?`<b>${e.c.indexOf(q)+1}</b>`:'',e.c.includes(q)?VERT:'')),d:resultats(e,r=>`${r.n}/${N} pas justes · +${r.pts}`)};
   const L=compo('a6chemin'); if(e.r[moi]||L.ok) return {a:h,b:tete('✅ Trajet envoyé !'),d:attente(e)};
   return {a:h+tete(`Refais le trajet (${L.l.length}/${N})`),b:G(q=>L.l.includes(q)?lb(q,`<b>${L.l.indexOf(q)+1}</b>`,MIEN,true):lb(q,'')),c:`<button class="large" data-l="eff">↩️ Annuler le dernier</button>`}; }},
/* 10. Miroir */
 a6miroir:{ico:'🪞',nom:'Miroir',txt:'Retiens les flèches, rejoue-les à l’envers. Raté : éliminé !',
  init(e){ e.v=actifs(); e.i=0; this.tour(e); },
  tour(e){ e.v=e.v.filter(present); if(actifs().length<2||!e.v.length) return terminer(); e.L=3+e.i; e.s=Array.from({length:e.L},()=>hasard(4)); e.r={}; e.mort=[]; phase('voir',800+e.L*800); },
  action(e,p,a){ if(S.p!=='q'||!e.v.includes(p)||e.r[p]!==undefined||!liste(a.l,e.L,0,3)) return; e.r[p]=a.l.join()===[...e.s].reverse().join()?1:0; if(e.v.every(i=>e.r[i]!==undefined||!present(i))) this.res(e); },
  res(e){ const ok=e.v.filter(i=>e.r[i]===1); e.mort=ok.length?e.v.filter(i=>!ok.includes(i)):[]; if(ok.length) e.v=ok; for(const i of e.v) gagner(i,10+5*e.i); e.fini=e.v.length<=1||e.i>=8; if(e.fini) for(const i of e.v) gagner(i,e.v.length===1?60:30); phase('res',4000); },
  fin(e){ if(S.p==='voir') phase('q',8000+1200*e.L); else if(S.p==='q') this.res(e); else if(e.fini) terminer(); else { e.i++; this.tour(e); } },
  touche(e,v,L){ if(S.p!=='q'||!bon(L,'a6miroir')||!e.v.includes(moi)) return; if(v==='eff') return void L.l.pop(); const x=+v; if(ent(x,0,3)) L.l.push(x); if(L.l.length===e.L){ L.ok=1; agir({l:L.l}); } },
  vue(e){ const h=`<p class="centre">Manche ${e.i+1} · ${e.L} flèches</p>`, vif=e.v.includes(moi);
   if(S.p==='voir'){ const t=ec()-800, j=Math.floor(t/800); return {a:h+tete(t<0?'Attention…':'Retiens !')+pt('Tu devras les rejouer à l’envers !'),b:`<div class="centre" style="font-size:6rem;line-height:1.2;min-height:7.5rem">${t>=0&&j<e.L&&t%800<550?FL[e.s[j]]:'&nbsp;'}</div>`,d:vivants(e)}; }
   if(S.p==='res') return {a:h+tete(e.fini?(e.v.length===1?'🏆 '+nom(e.v[0])+' gagne !':'Fin : bravo aux survivants !'):e.mort.length?'💀 Éliminé : '+e.mort.map(nom).join(', '):'Tout le monde reste !'),b:pt('À l’endroit : '+e.s.map(x=>FL[x]).join(' ')+'<br>À l’envers : '+[...e.s].reverse().map(x=>FL[x]).join(' ')),d:vivants(e)};
   if(!vif) return {a:h,b:tete('💀 Éliminé… regarde les autres transpirer'),d:vivants(e)};
   const L=compo('a6miroir'); if(e.r[moi]!==undefined||L.ok) return {a:h,b:tete('✅ Envoyé !'),d:vivants(e)};
   return {a:h+tete('Rejoue-les À L’ENVERS !')+`<div class="centre" style="font-size:1.8rem;min-height:2.4rem">${L.l.map(x=>FL[x]).join(' ')||'…'} <small>${L.l.length}/${e.L}</small></div>`,b:`<div class="choix">${FL.map((x,i)=>lb(i,`<span style="font-size:2.4rem">${x}</span>`)).join('')}</div>`,c:`<button class="large" data-l="eff">↩️ Annuler la dernière</button>`}; }},
/* 11. Éclairs */
 a6eclair:{ico:'⚡',nom:'Éclairs',txt:'Des cases s’allument une seconde : retrouve-les toutes',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.N=3+e.i; e.s=tirer(25,e.N); e.r={}; phase('pret',1500); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]||!listeU(a.l,e.N,0,24)||!a.l.length) return; const b=a.l.filter(x=>e.s.includes(x)).length, pts=8*b+(b===e.N?20:0); e.r[p]={b,pts}; gagner(p,pts); if(tous(e.r)) phase('res',3500); },
  fin(e){ if(S.p==='pret') phase('voir',1300); else if(S.p==='voir') phase('q',15000); else if(S.p==='q') phase('res',3500); else if(++e.i<6) this.tour(e); else terminer(); },
  touche(e,v,L){ if(S.p!=='q'||!bon(L,'a6eclair')) return; const x=+v, j=L.l.indexOf(x); if(!ent(x,0,24)) return; if(j>=0) L.l.splice(j,1); else L.l.push(x); if(L.l.length===e.N){ L.ok=1; agir({l:L.l}); } },
  vue(e){ const h=man(e,6), G=f=>gx(5,Array.from({length:25},(_,q)=>f(q)),'max-width:380px');
   if(S.p==='pret') return {a:h+tete(`Concentre-toi : ${e.N} éclairs…`),b:G(()=>cel(''))};
   if(S.p==='voir') return {a:h+tete('⚡ Maintenant !'),b:G(q=>cel(e.s.includes(q)?'⚡':'',e.s.includes(q)?JAUNE:''))};
   if(S.p==='res') return {a:h+tete('Les éclairs étaient ici'),b:G(q=>cel(e.s.includes(q)?'⚡':'',e.s.includes(q)?VERT:'')),d:resultats(e,r=>`${r.b}/${e.N} · +${r.pts}`)};
   const L=compo('a6eclair'); if(e.r[moi]||L.ok) return {a:h,b:tete('✅ Envoyé !'),d:attente(e)};
   return {a:h+tete(`Où étaient les ${e.N} éclairs ? (${L.l.length}/${e.N})`),b:G(q=>lb(q,L.l.includes(q)?'⚡':'',L.l.includes(q)?JAUNE:''))}; }},
/* 12. Qui a dit ça ? */
 a6quiadit:{ico:'🗣️',nom:'Qui a dit ça ?',txt:'Chacun répond en secret, puis retrouvez qui a écrit quoi',
  init(e){ e.qs=tirerNeuf('A6QUI',QUI.length,2); e.m=0; this.ecrire(e); },
  ecrire(e){ e.q=QUI[e.qs[e.m]]; e.t={}; phase('ecrit',60000); },
  action(e,p,a){ if(S.p==='ecrit'){ if(e.t[p]!==undefined||typeof a.x!=='string') return; const x=a.x.replace(/\s+/g,' ').trim().slice(0,60); if(!x) return; e.t[p]=x; if(tous(e.t)) this.voir(e); }
   else if(S.p==='q'){ const au=e.l[e.k]; if(p===au||e.r[p]!==undefined||!ent(a.v,0,e.au.length-1)||e.au[a.v]===p) return; e.r[p]=a.v; if(e.au[a.v]===au){ e.w[p]=vite(15000); gagner(p,e.w[p]); } if(actifs().every(i=>i===au||e.r[i]!==undefined)) this.rep(e); } },
  voir(e){ e.l=melange(Object.keys(e.t).filter(i=>S.j[i])); if(e.l.length<2) return terminer(); e.au=melange([...new Set([...e.l,...actifs()])]); e.n=Math.min(8,e.l.length); e.k=0; phase('voir',Math.min(25000,3000+2500*e.l.length)); },
  question(e){ e.r={}; e.w={}; phase('q',15000); },
  rep(e){ e.cache=!Object.keys(e.w).length; if(e.cache) gagner(e.l[e.k],30); phase('rep',4000); },
  fin(e){ if(S.p==='ecrit') this.voir(e); else if(S.p==='voir'){ e.l=melange(e.l); this.question(e); } else if(S.p==='q') this.rep(e); else if(++e.k<e.n) this.question(e); else if(++e.m<2) this.ecrire(e); else terminer(); },
  vue(e){ const Q=`<div class="carte centre"><p>${esc(e.q)}</p></div>`;
   if(S.p==='ecrit') return {a:`<p class="centre">Manche ${e.m+1} sur 2</p>`+tete('Réponds en secret !')+Q+pt('Ensuite, il faudra retrouver qui a écrit quoi.'),b:e.t[moi]!==undefined?tete('✅ C’est noté. Chut…'):saisie('Ta réponse (60 lettres max)',60),d:pt(`${Object.keys(e.t).length} sur ${actifs().length} ont répondu`)};
   if(S.p==='voir') return {a:tete('Retenez bien qui a écrit quoi !')+Q+pt('Les réponses vont être cachées puis posées dans le désordre.'),b:`<div class="carte">${e.l.map(i=>rang(nom(i),esc(e.t[i]))).join('')}</div>`};
   const au=e.l[e.k], h=`<p class="centre">${e.k+1} sur ${e.n}</p><div class="carte centre"><p>Qui a écrit :</p><h2>« ${esc(e.t[au])} »</h2></div>`;
   if(S.p==='rep') return {a:h,b:tete(`C’était ${nom(au)} !${e.cache?' 🕵️ Personne n’a trouvé : +30 pour l’auteur':''}`),d:S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i)+' → '+nom(e.au[e.r[i]]),e.w[i]?'✅ +'+e.w[i]:'❌')).join('')};
   if(au===moi) return {a:h,b:tete('C’est toi ! Fais l’innocent 😇')};
   if(e.r[moi]!==undefined) return {a:h,b:pt('Vote enregistré, on attend les autres…')};
   return {a:h,b:`<div class="choix">${e.au.map((i,k)=>i===moi?'':bx({v:k},nom(i))).join('')}</div>`}; }},
/* 13. Les étiquettes */
 a6prix:{ico:'🏷️',nom:'Les étiquettes',txt:'Retiens les prix : on t’en demande un, à l’euro près',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const k=4+(e.i>>1); e.l=tirer(OBJ.length,k); e.px=e.l.map(()=>2+hasard(98)); e.j=hasard(k); e.r={}; e.w={}; phase('voir',3500+1500*k); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined) return; const x=parseInt(String(a.x??'').replace(/\D/g,'').slice(0,4),10); if(!(x>=0)) return; e.r[p]=x; if(tous(e.r)) this.res(e); },
  res(e){ const v=e.px[e.j]; for(const p in e.r){ const d=Math.abs(e.r[p]-v); e.w[p]=d===0?100:d<=2?60:d<=5?35:d<=10?15:0; gagner(p,e.w[p]); } phase('res',5000); },
  fin(e){ if(S.p==='voir') phase('q',20000); else if(S.p==='q') this.res(e); else if(++e.i<6) this.tour(e); else terminer(); },
  vue(e){ const h=man(e,6), x=e.l[e.j];
   if(S.p==='voir') return {a:h+tete('Retiens les prix !')+pt('On va te demander le prix d’un de ces articles.'),b:`<div class="carte">${e.l.map((o,k)=>rang(`<span style="font-size:1.3rem">${OBJ[o][0]}</span> ${OBJ[o][1]}`,e.px[k]+' €')).join('')}</div>`};
   const q=`<div class="carte centre"><p>Combien coûtait</p><div class="gros">${OBJ[x][0]}</div><h2>${OBJ[x][1]} ?</h2></div>`;
   if(S.p==='res') return {a:h+q,b:tete(`C’était ${e.px[e.j]} €`),d:resultats(e,(r,i)=>`${+r} € · ${e.w[i]?'+'+e.w[i]:'raté'}`)};
   return {a:h+q,b:e.r[moi]!==undefined?pt(`Tu as dit ${+e.r[moi]} €`)+attente(e):saisie('Prix en euros',4,'numeric'),f:'<p class="aidec">Pile : 100 · à 2 € près : 60 · à 5 € : 35 · à 10 € : 15</p>'}; }},
/* 14. Les invités */
 a6invites:{ico:'🎉',nom:'Les invités',txt:'Retiens le prénom de chaque invité de la fête',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const k=4+e.i; e.f=tirer(FACES.length,k); e.n=tirer(PRENOMS.length,k); e.o=melange([...Array(k).keys()]); e.b=melange([...Array(k).keys()]); e.r={}; phase('voir',3000+1300*k); },
  action(e,p,a){ const k=e.f.length; if(S.p!=='q'||e.r[p]||!liste(a.l,k,0,k-1)||!uniq(a.l)) return; const ok=a.l.filter((x,j)=>x===e.o[j]).length, pts=15*ok+(ok===k?25:0); e.r[p]={ok,pts}; gagner(p,pts); if(tous(e.r)) phase('res',5000); },
  fin(e){ if(S.p==='voir') phase('q',30000); else if(S.p==='q') phase('res',5000); else if(++e.i<4) this.tour(e); else terminer(); },
  touche(e,v,L){ if(S.p!=='q'||!bon(L,'a6invites')) return; if(v==='eff') return void L.l.pop(); const x=+v, k=e.f.length; if(ent(x,0,k-1)&&!L.l.includes(x)) L.l.push(x); if(L.l.length===k){ L.ok=1; agir({l:L.l}); } },
  vue(e){ const h=man(e,4), k=e.f.length, carte=j=>cel(`<i style="font-size:2.2rem">${FACES[e.f[j]]}</i><small>${PRENOMS[e.n[j]]}</small>`);
   if(S.p==='voir') return {a:h+tete('Voici les invités !')+pt('Retiens le prénom de chacun, tu devras les nommer.'),b:gx(Math.min(k,4),[...Array(k).keys()].map(carte),'max-width:440px')};
   if(S.p==='res') return {a:h+tete('Les invités étaient…'),b:gx(Math.min(k,4),[...Array(k).keys()].map(carte),'max-width:440px'),d:resultats(e,r=>`${r.ok}/${k} · +${r.pts}`)};
   const L=compo('a6invites'); if(e.r[moi]||L.ok) return {a:h,b:tete('✅ Envoyé !'),d:attente(e)};
   const j=e.o[L.l.length];
   return {a:h+pt(`Invité ${L.l.length+1} sur ${k}`)+`<div class="gros centre">${FACES[e.f[j]]}</div>`+tete('Comment s’appelle cet invité ?'),b:`<div class="choix">${e.b.map(x=>lb(x,PRENOMS[e.n[x]],L.l.includes(x)?'opacity:.3':'',L.l.includes(x))).join('')}</div>`,c:L.l.length?`<button class="large" data-l="eff">↩️ Revenir à l’invité d’avant</button>`:''}; }},
/* 15. Pari de mémoire */
 a6pari:{ico:'🎲',nom:'Pari de mémoire',txt:'Parie sur ce que tu vas retenir… puis assure !',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const l=tirer(OBJ.length,20); e.l=l.slice(0,10); e.g=melange(l); e.m={}; e.r={}; phase('voir',9000); },
  action(e,p,a){ if(S.p==='mise'){ if(e.m[p]===undefined&&ent(a.m,2,10)){ e.m[p]=a.m; if(tous(e.m)) phase('q',30000); } return; }
   if(S.p!=='q'||e.r[p]||!listeU(a.l,20,0,19)) return; const b=a.l.filter(x=>e.l.includes(e.g[x])).length, f=a.l.length-b, mise=e.m[p]??3, ok=b-f>=mise, pts=ok?mise*15:0; e.r[p]={b,f,mise,ok,pts}; gagner(p,pts); if(tous(e.r)) phase('res',5500); },
  fin(e){ if(S.p==='voir') phase('mise',12000); else if(S.p==='mise') phase('q',30000); else if(S.p==='q') phase('res',5500); else if(++e.i<3) this.tour(e); else terminer(); },
  touche(e,v,L){ if(S.p!=='q'||!bon(L,'a6pari')) return; if(v==='ok'){ L.ok=1; agir({l:L.l}); return; } const x=+v, j=L.l.indexOf(x); if(!ent(x,0,19)) return; if(j>=0) L.l.splice(j,1); else L.l.push(x); },
  vue(e){ const h=man(e,3);
   if(S.p==='voir') return {a:h+tete('Retiens ces 10 objets !'),b:gx(5,e.l.map(x=>cel(ob(x))),'max-width:460px')};
   if(S.p==='mise') return {a:h+tete('Combien vas-tu en retrouver ?')+pt('Réussi (bonnes réponses moins erreurs) : ton pari × 15. Raté : zéro !'),b:e.m[moi]!==undefined?tete(`Pari : ${+e.m[moi]} 🎲`)+pt(`${Object.keys(e.m).length} sur ${actifs().length} ont parié`):`<div class="choix" style="grid-template-columns:repeat(3,1fr)">${[2,3,4,5,6,7,8,9,10].map(n=>bx({m:n},String(n))).join('')}</div>`};
   if(S.p==='res') return {a:h+tete('Les 10 objets étaient…'),b:gx(5,e.l.map(x=>cel(ob(x),VERT)),'max-width:460px'),d:resultats(e,r=>`pari ${r.mise} · ✅ ${r.b} ❌ ${r.f} · ${r.ok?'+'+r.pts:'raté'}`)};
   const L=compo('a6pari'); if(e.r[moi]||L.ok) return {a:h,b:tete('✅ Envoyé !'),d:attente(e)};
   return {a:h+tete(`Ton pari : ${+(e.m[moi]??3)}`)+pt('Coche les objets que tu as vus'),b:gx(4,e.g.map((x,i)=>lb(i,ob(x),L.l.includes(i)?JAUNE:'')),'max-width:460px'),c:`<button class="pri large" data-l="ok">Valider (${L.l.length})</button>`}; }},
/* 16. Ça a bougé ! */
 a6change:{ico:'🔄',nom:'Ça a bougé !',txt:'Retiens la grille, puis trouve les cases qui ont changé',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const N=1+(e.i>>1), cs=tirer(16,12), em=tirer(POOL.length,12+N); e.a=Array(16).fill(-1); cs.forEach((q,j)=>e.a[q]=em[j]); e.b=[...e.a]; e.ch=melange(cs).slice(0,N); e.ch.forEach((q,j)=>e.b[q]=em[12+j]); e.N=N; e.r={}; phase('voir',4500+600*e.i); },
  action(e,p,a){ if(S.p!=='q'||e.r[p]||!listeU(a.l,e.N,0,15)||!a.l.length) return; const b=a.l.filter(x=>e.ch.includes(x)).length, f=a.l.length-b, pts=Math.max(0,30*b-10*f)+(b===e.N?Math.round(vite(20000)/2):0); e.r[p]={b,pts}; gagner(p,pts); if(tous(e.r)) phase('res',4500); },
  fin(e){ if(S.p==='voir') phase('blanc',1200); else if(S.p==='blanc') phase('q',20000); else if(S.p==='q') phase('res',4500); else if(++e.i<5) this.tour(e); else terminer(); },
  touche(e,v,L){ if(S.p!=='q'||!bon(L,'a6change')) return; const x=+v, j=L.l.indexOf(x); if(!ent(x,0,15)) return; if(j>=0) L.l.splice(j,1); else L.l.push(x); if(L.l.length===e.N){ L.ok=1; agir({l:L.l}); } },
  vue(e){ const h=man(e,5), G=f=>gx(4,Array.from({length:16},(_,q)=>f(q)),'max-width:400px'), em=x=>x<0?'':`<i>${POOL[x]}</i>`;
   if(S.p==='voir') return {a:h+tete('Retiens la grille !')+pt('Ensuite, des cases vont changer : trouve lesquelles.'),b:G(q=>cel(em(e.a[q])))};
   if(S.p==='blanc') return {a:h+tete('🙈 On change des trucs…'),b:G(()=>cel('❔'))};
   if(S.p==='res') return {a:h+tete('Ce qui a changé'),b:G(q=>cel(e.ch.includes(q)?`${em(e.b[q])}<small>avant ${POOL[e.a[q]]}</small>`:em(e.b[q]),e.ch.includes(q)?VERT:'opacity:.5')),d:resultats(e,r=>`${r.b}/${e.N} · +${r.pts}`)};
   const L=compo('a6change'); if(e.r[moi]||L.ok) return {a:h,b:tete('✅ Envoyé !'),d:attente(e)};
   return {a:h+tete(`${e.N} case${e.N>1?'s ont':' a'} changé : lesquelles ?`),b:G(q=>lb(q,em(e.b[q]),L.l.includes(q)?JAUNE:''))}; }},
/* 17. Le sac à dos */
 a6sac:{ico:'🎒',nom:'Le sac à dos',txt:'Chacun son tour : refais tout le sac, puis ajoute un objet',
  init(e){ e.o=melange(actifs()); e.v=[...e.o]; e.it=tirer(OBJ.length,12); e.sac=[]; e.t=0; e.d=null; e.fini=0; phase('tour',this.duree(e)); },
  duree:e=>12000+2500*e.sac.length,
  action(e,p,a){ if(S.p==='tour'&&p===e.v[e.t]&&liste(a.l,e.sac.length+1,0,11)) this.verdict(e,a.l); },
  verdict(e,l){ const p=e.v[e.t]; if(!l&&!e.sac.length) l=[hasard(12)]; const ok=!!l&&e.sac.every((x,j)=>l[j]===x);
   if(ok){ e.sac=l; gagner(p,10+5*e.sac.length); e.d={p,ok:1,x:l.at(-1)}; } else { const k=l?e.sac.findIndex((x,j)=>l[j]!==x):0; e.d={p,ok:0,x:e.sac[k]??null,temps:!l}; e.v.splice(e.t,1); e.t--; }
   phase('verdict',2800); },
  suite(e){ if(actifs().length<2) return terminer(); if(e.v.length<=1){ if(e.v[0]) gagner(e.v[0],60); e.fini=1; } else if(e.sac.length>=14){ for(const i of e.v) gagner(i,60); e.fini=1; }
   if(e.fini) return phase('res',6000); e.t=(e.t+1)%e.v.length; phase('tour',this.duree(e)); },
  fin(e){ if(S.p==='tour') this.verdict(e,null); else if(S.p==='verdict') this.suite(e); else terminer(); },
  touche(e,v,L){ if(S.p!=='tour'||e.v[e.t]!==moi||!bon(L,'a6sac')) return; if(v==='eff') return void L.l.pop(); const x=+v; if(ent(x,0,11)) L.l.push(x); if(L.l.length===e.sac.length+1){ L.ok=1; agir({l:L.l}); } },
  vue(e){ const it=x=>OBJ[e.it[x]], h=`<p class="centre">🎒 ${e.sac.length} objet(s) dans le sac</p>`+vivants(e);
   if(S.p==='res') return {a:tete(e.v.length===1?`🏆 ${nom(e.v[0])} a la meilleure mémoire !`:'Le sac est plein, bravo !'),b:`<div class="carte centre" style="font-size:1.8rem;line-height:1.5">${e.sac.map(x=>it(x)[0]).join(' ')}</div>`};
   if(S.p==='verdict'){ const d=e.d; return {a:h,b:d.ok?tete(`${nom(d.p)} ajoute`)+`<div class="gros centre">${it(d.x)[0]}</div>`+tete(it(d.x)[1]):tete(`💥 ${nom(d.p)} est éliminé !`)+pt(d.temps?'Temps écoulé…':d.x!==null?`Il fallait : <span style="font-size:1.6rem">${it(d.x)[0]}</span> ${it(d.x)[1]}`:'')}; }
   const p=e.v[e.t]; if(p!==moi) return {a:h,b:tete(`${nom(p)} refait le sac…`)+pt(e.v.includes(moi)?'Retiens bien, ce sera bientôt ton tour !':'Tu es éliminé, mais tu peux suivre !')};
   const L=compo('a6sac'), n=e.sac.length;
   return {a:h+tete(n?`Refais le sac (${n}), puis ajoute un objet !`:'Le sac est vide : mets le premier objet !')+`<div class="centre" style="font-size:1.6rem;min-height:2.2rem">${L.l.map(x=>it(x)[0]).join(' ')||'…'} <small>${L.l.length}/${n+1}</small></div>`,b:gx(4,e.it.map((o,x)=>lb(x,ob(o))),'max-width:460px'),c:`<button class="large" data-l="eff">↩️ Annuler le dernier</button>`}; }},
/* 18. Le relais */
 a6relais:{ico:'📞',nom:'Le relais',txt:'Tu vois le code du voisin : dicte-le-lui de mémoire',
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); e.o=melange(actifs()); e.c=e.o.length<=3?3:2; e.k={}; for(const i of e.o) e.k[i]=Array.from({length:e.c},()=>hasard(6)); e.r={}; e.tout=0; phase('voir',6000); },
  vu(e,p){ const n=e.o.length, j=e.o.indexOf(p); return e.o[(j+1)%n]; },
  temoin(e,p){ const n=e.o.length, j=e.o.indexOf(p); return e.o[(j-1+n)%n]; },
  action(e,p,a){ if(S.p!=='go'||!e.k[p]||e.r[p]!==undefined||!liste(a.l,e.c,0,5)) return; e.r[p]=a.l.join()===e.k[p].join()?1:0; if(e.r[p]){ gagner(p,30); gagner(this.temoin(e,p),30); } if(e.o.every(i=>e.r[i]!==undefined||!present(i))) this.res(e); },
  res(e){ e.tout=e.o.every(i=>e.r[i]===1)?1:0; if(e.tout) for(const i of e.o) gagner(i,40); phase('res',6000); },
  fin(e){ if(S.p==='voir') phase('go',45000); else if(S.p==='go') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
  touche(e,v,L){ if(S.p!=='go'||!e.k[moi]||!bon(L,'a6relais')) return; if(v==='eff') return void L.l.pop(); const x=+v; if(ent(x,0,5)) L.l.push(x); if(L.l.length===e.c){ L.ok=1; agir({l:L.l}); } },
  vue(e){ const h=man(e,3), code=l=>l.map(x=>SYM[x]).join(' ');
   if(!e.k[moi]) return {a:h,b:tete('Tu joueras à la prochaine manche')};
   const v=this.vu(e,moi), te=this.temoin(e,moi);
   if(S.p==='voir') return {a:h+tete(`Retiens le code de ${nom(v)} !`),b:`<div class="gros centre">${code(e.k[v])}</div>`,c:pt(`Ensuite, il faudra le lui dicter de mémoire (chat 💬 ou à voix haute). Toi, c’est ${nom(te)} qui a vu ton code.`)};
   if(S.p==='res') return {a:h+tete(e.tout?'🎉 Équipe parfaite ! +40 pour tous':'Les codes étaient…'),b:e.o.map(i=>rang(nom(i)+' '+code(e.k[i]),e.r[i]===1?'✅':e.r[i]===0?'❌':'—')).join('')};
   const L=compo('a6relais'), d=pt(`📣 Dicte à <b>${nom(v)}</b> le code que tu as vu !`);
   if(e.r[moi]!==undefined||L.ok) return {a:h+d,b:tete('✅ Ton code est envoyé'),c:pt(`${Object.keys(e.r).length} sur ${e.o.length} ont tapé leur code`)};
   return {a:h+d+tete(`👂 Écoute ${nom(te)} et tape TON code`)+`<div class="gros centre" style="min-height:4rem">${code(L.l)||'…'}</div>`,b:gx(6,SYM.map((x,i)=>lb(i,`<i>${x}</i><small>${SYMN[i]}</small>`)),'max-width:460px'),c:`<button class="large" data-l="eff">↩️ Effacer</button>`}; }},
/* 19. Le pinceau */
 a6pinceau:{ico:'🖌️',nom:'Le pinceau',txt:'Qui était de quelle couleur ? Une erreur et tu es éliminé',
  init(e){ e.v=actifs(); e.i=0; this.tour(e); },
  tour(e){ e.v=e.v.filter(present); if(actifs().length<2||!e.v.length) return terminer(); const k=Math.min(7,3+e.i); e.l=tirer(OBJ.length,k); e.co=tirer(COLS.length,k); e.j=hasard(k); const bonne=e.co[e.j]; e.ch=melange([bonne,...melange(e.co.filter(x=>x!==bonne)).slice(0,Math.min(k,6)-1)]); e.r={}; e.mort=[]; phase('voir',2500+1100*k); },
  action(e,p,a){ if(S.p!=='q'||!e.v.includes(p)||e.r[p]!==undefined||!ent(a.c,0,e.ch.length-1)) return; e.r[p]=a.c; if(e.v.every(i=>e.r[i]!==undefined||!present(i))) this.res(e); },
  res(e){ const b=e.ch.indexOf(e.co[e.j]), ok=e.v.filter(i=>e.r[i]===b); e.mort=ok.length?e.v.filter(i=>!ok.includes(i)):[]; if(ok.length) e.v=ok; for(const i of e.v) gagner(i,15); e.fini=e.v.length<=1||e.i>=11; if(e.fini) for(const i of e.v) gagner(i,e.v.length===1?60:30); phase('res',4000); },
  fin(e){ if(S.p==='voir') phase('q',10000); else if(S.p==='q') this.res(e); else if(e.fini) terminer(); else { e.i++; this.tour(e); } },
  vue(e){ const h=`<p class="centre">Manche ${e.i+1}</p>`, x=e.l[e.j], c=k=>`background:${COLS[k][1]};color:${COLS[k][2]};`;
   if(S.p==='voir') return {a:h+tete('Retiens les couleurs !')+pt('On va te demander la couleur d’un objet. Une erreur : éliminé !'),b:gx(Math.min(e.l.length,4),e.l.map((o,k)=>cel(ob(o),c(e.co[k]))),'max-width:440px'),d:vivants(e)};
   const q=`<div class="carte centre"><p>De quelle couleur était</p><div class="gros">${OBJ[x][0]}</div><h2>${OBJ[x][1]} ?</h2></div>`;
   if(S.p==='res') return {a:h+q,b:tete(`C’était ${COLS[e.co[e.j]][0]}`)+tete(e.fini?(e.v.length===1?'🏆 '+nom(e.v[0])+' gagne !':'Fin : bravo aux survivants !'):e.mort.length?'💀 Éliminé : '+e.mort.map(nom).join(', '):'Tout le monde reste !'),d:vivants(e)};
   if(!e.v.includes(moi)) return {a:h+q,b:tete('💀 Éliminé… croise les doigts pour les autres'),d:vivants(e)};
   if(e.r[moi]!==undefined) return {a:h+q,b:pt('Réponse envoyée…'),d:vivants(e)};
   return {a:h+q,b:`<div class="choix">${e.ch.map((k,i)=>`<button data-a='{"c":${i}}' style="${c(k)}">${COLS[k][0]}</button>`).join('')}</div>`,d:vivants(e)}; }},
/* 20. Déjà vu ! */
 a6dejavu:{ico:'👀',nom:'Déjà vu !',txt:'Les objets défilent : tape dès qu’un objet revient',
  L:24, P:1100,
  init(e){ e.i=0; this.tour(e); },
  tour(e){ if(actifs().length<2) return terminer(); const L=this.L, s=[], pool=melange([...POOL.keys()]); let u=0; for(let j=0;j<L;j++) s.push(j>=2&&pc(.35)?s[j-2-hasard(Math.min(j-1,6))]:pool[u++]); e.s=s; e.rep=s.map((x,j)=>s.slice(0,j).includes(x)?1:0); e.h={}; e.pt={}; phase('go',1500+L*this.P+600); },
  cur(e){ return Math.floor((ec()-1500)/this.P); },
  action(e,p,a){ if(S.p!=='go'||!ent(a.k,0,this.L-1)) return; const hi=this.cur(e); if(a.k>hi+1||a.k<hi-2) return; const h=e.h[p]??=[]; if(h.includes(a.k)) return; h.push(a.k); e.pt[p]=(e.pt[p]||0)+(e.rep[a.k]?10:-8); },
  fin(e){ if(S.p==='go'){ for(const p in e.pt) gagner(p,Math.max(0,e.pt[p])); phase('res',5000); } else if(++e.i<2) this.tour(e); else terminer(); },
  vue(e){ const h=man(e,2), n=e.rep.filter(Boolean).length;
   if(S.p==='res') return {a:h+tete(`Il y avait ${n} retours`),b:S.ordre.map(i=>{ const l=e.h[i]||[], b=l.filter(k=>e.rep[k]).length; return rang(nom(i),`👀 ${b}/${n} · 🙈 ${l.length-b} fausse(s) alerte(s) · ${Math.max(0,e.pt[i]||0)} pts`); }).join('')};
   const j=this.cur(e), dans=j>=0&&j<this.L, vis=dans&&(ec()-1500)%this.P<850, deja=(e.h[moi]||[]).includes(j);
   return {a:h+pt(dans?`Objet ${j+1} sur ${this.L}`:j<0?'Prêts ?':'Fini !'),b:`<div class="centre" style="font-size:6rem;line-height:1.2;min-height:7.5rem">${vis?POOL[e.s[j]]:'&nbsp;'}</div>`,
    c:dans&&!deja?`<button class="pri large" data-a='{"k":${j}}' style="min-height:110px;font-size:1.6rem">👀 Déjà vu !</button>`:`<button class="large" disabled style="min-height:110px;font-size:1.6rem">${deja?(e.rep[j]?'✅ Bien vu !':'🙈 Raté…'):'👀 Déjà vu !'}</button>`,
    d:pt(`Ton score : ${+(e.pt[moi]||0)} · un vrai retour +10, une fausse alerte −8`)}; }}
};
Object.assign(JEUX,J);

/* ---------- Le robot ---------- */
const coche=(g,vrai,p,faux)=>g.map((x,i)=>i).filter(i=>vrai(g[i])?pc(p):pc(faux));
Object.assign(CERVEAU,{
 a6kim:cerveauQ(e=>.85-.04*e.i),
 a6place:cerveauQ(e=>.85-.05*e.i),
 a6scene:cerveauQ(.6,2500),
 a6defile:cerveauQ(.6,2500),
 a6ascenseur:cerveauQ(.55,3000),
 a6phrase:cerveauQ(.65,3000),
 a6caisse(e,c){ if(S.p!=='go') return; const G=JEUX.a6caisse, j=G.cur(e); if(j<0||j>=G.T||(e.h[moi]||{})[j]!==undefined) return; if(c.j!==j){ c.j=j; c.at=Date.now()+500+hasard(1000); } if(Date.now()<c.at) return; c.at=Date.now()+700; const vrai=e.l.includes(e.s[j]); return {k:j,o:(pc(.86-.05*e.i)?vrai:!vrai)?1:0}; },
 a6ordre(e,c,t){ if(S.p!=='q'||e.r[moi]) return; c.a??=4000+hasard(8000); if(t<c.a) return; const l=[...e.s]; if(!pc(.8-.08*e.i)){ const a=hasard(l.length), b=(a+1)%l.length; [l[a],l[b]]=[l[b],l[a]]; } return {l}; },
 a6chemin(e,c,t){ if(S.p!=='q'||e.r[moi]) return; c.a??=3000+hasard(6000); if(t<c.a) return; const l=[...e.c]; if(!pc(.9-.08*e.i)){ const k=hasard(l.length), reste=[...Array(25).keys()].filter(q=>!l.slice(0,k).includes(q)); for(let j=k;j<l.length;j++){ const q=pif(reste.filter(x=>!l.slice(k,j).includes(x))); l[j]=q; } } return uniq(l)?{l}:{l:[...e.c]}; },
 a6miroir(e,c,t){ if(S.p!=='q'||!e.v.includes(moi)||e.r[moi]!==undefined) return; c.a??=2500+hasard(4000); if(t>c.a) return {l:pc(.94-.06*e.i)?[...e.s].reverse():e.s.map(()=>hasard(4))}; },
 a6eclair(e,c,t){ if(S.p!=='q'||e.r[moi]) return; c.a??=2000+hasard(5000); if(t<c.a) return; const l=e.s.filter(()=>pc(.9-.06*e.i)), reste=melange([...Array(25).keys()].filter(q=>!e.s.includes(q))); while(l.length<e.N) l.push(reste.pop()); return {l}; },
 a6quiadit(e,c,t){ if(S.p==='ecrit'&&e.t[moi]===undefined) return {x:pif(REP_R)}; if(S.p!=='q'||e.l[e.k]===moi||!libreR(e)) return; c.a??=2500+hasard(5000); if(t<c.a) return; const bonne=e.au.indexOf(e.l[e.k]), autres=e.au.map((i,k)=>k).filter(k=>e.au[k]!==moi); return {v:pc(.55)?bonne:pif(autres)}; },
 a6prix(e,c,t){ if(S.p!=='q'||!libreR(e)) return; c.a??=3000+hasard(6000); if(t>c.a) return {x:String(Math.max(1,e.px[e.j]+(pc(.4)?0:hasard(13)-6)+(pc(.2)?hasard(30)-15:0)))}; },
 a6invites(e,c,t){ if(S.p!=='q'||e.r[moi]) return; c.a??=5000+hasard(8000); if(t<c.a) return; const k=e.f.length, pris=[], l=[]; for(const j of e.o){ const x=pc(.8-.07*e.i)&&!pris.includes(j)?j:pif([...Array(k).keys()].filter(y=>!pris.includes(y))); pris.push(x); l.push(x); } return {l}; },
 a6pari(e,c,t){ if(S.p==='mise'&&e.m[moi]===undefined) return {m:4+hasard(4)}; if(S.p!=='q'||e.r[moi]) return; c.a??=5000+hasard(10000); if(t>c.a) return {l:coche(e.g,x=>e.l.includes(x),.78,.05)}; },
 a6change(e,c,t){ if(S.p!=='q'||e.r[moi]) return; c.a??=3000+hasard(7000); if(t<c.a) return; const l=e.ch.filter(()=>pc(.75)), reste=melange([...Array(16).keys()].filter(q=>!e.ch.includes(q))); while(l.length<e.N) l.push(reste.pop()); return {l}; },
 a6sac(e,c,t){ if(S.p!=='tour'||e.v[e.t]!==moi) return; if(c.pas!==S.pas){ c.pas=S.pas; c.a=t+1500+700*e.sac.length; } if(t<c.a) return; c.a=t+5000; return {l:[...e.sac.map(x=>pc(.97)?x:hasard(12)),hasard(12)]}; },
 a6relais(e,c,t){ if(S.p!=='go'||!e.k[moi]) return; const v=JEUX.a6relais.vu(e,moi);
  if(c.dit!==S.pas&&t>1500){ c.dit=S.pas; try{ envoyer({ty:'c',x:`${S.j[v]?.n||'?'}, ton code : ${e.k[v].map(x=>SYMN[pc(.88)?x:hasard(6)]).join(', ')}`}); }catch{} }
  if(e.r[moi]!==undefined) return; c.a??=9000+hasard(15000); if(t>c.a) return {l:pc(.5)?[...e.k[moi]]:e.k[moi].map(x=>pc(.5)?x:hasard(6))}; },
 a6pinceau(e,c,t){ if(S.p!=='q'||!e.v.includes(moi)||e.r[moi]!==undefined) return; c.a??=2000+hasard(3500); if(t>c.a) return {c:pc(.88-.04*e.i)?e.ch.indexOf(e.co[e.j]):hasard(e.ch.length)}; },
 a6dejavu(e,c){ if(S.p!=='go') return; const j=JEUX.a6dejavu.cur(e); if(j<0||j>=e.s.length||c.j===j||(e.h[moi]||[]).includes(j)) return; c.j=j; if(e.rep[j]?pc(.75):pc(.04)) return {k:j}; }
});
})();
