'use strict';
// Lot 17 : 20 jeux « Énigmes et devinettes » (clés b7…). Tout est enfermé dans cette fonction : aucune variable globale.
// Tout texte écrit par un joueur passe par esc() avant d'être affiché.
(()=>{
/* ---------- Petits outils ---------- */
const pif=l=>l[hasard(l.length)], proba=p=>Math.random()<p;
const pres=i=>!!S.j[i]&&!S.j[i].abs;
const B=(a,t,cl='',dis=false,st='')=>`<button ${dis?'disabled style="opacity:1;'+st+'"':`data-a='${JSON.stringify(a).replace(/'/g,'&#39;')}' style="${st}"`} class="${cl}">${t}</button>`;
const grille=(n,l,st='')=>`<div class="choix" style="grid-template-columns:repeat(${n},1fr);${st}">${l.join('')}</div>`;
const att=(r,l)=>{ l=l||actifs(); return `<p class="centre">${l.filter(i=>r[i]!==undefined).length} sur ${l.length} ont répondu…</p>`; };
const ecoule=()=>S.duree-Math.max(0,(S.fin||0)-Date.now());
const reste=d=>Math.max(0,(S.fin||0)-Date.now())/d;
const maj=t=>t.charAt(0).toUpperCase()+t.slice(1);
/* Réponse écrite → forme comparable (sans accents, sans article, sans « s » final) */
const nr=t=>{ let x=norme(String(t??'').slice(0,80)); for(let k=0;k<3;k++) x=x.replace(/^(c est|cest|je suis|tu es|il s agit d|c|l|le|la|les|un|une|des|du|de|d|ton|ta|tes|mon|ma|mes|son|sa|ses|un peu de) /,''); return x.replace(/s$/,''); };
const fausses=(bon,l,n)=>melange(l.filter(x=>x!==bon)).slice(0,n);
const melQ=(q,bon,autres,x={})=>{ const c=melange([bon,...autres]); return {q,c,b:c.indexOf(bon),...x}; };
const voisins=(v,n=3,min=0)=>{ const s=new Set(); let k=0; while(s.size<n&&k++<200){ const x=v+(hasard(2)?1:-1)*(1+hasard(Math.max(3,Math.ceil(v*.4)))); if(x!==v&&x>=min) s.add(x); } let y=v+1; while(s.size<n){ if(y!==v&&!s.has(y)) s.add(y); y++; } return [...s]; };

/* ---------- Fabrique : questions à choix (avec indices qui arrivent un par un, ou « premier qui trouve ») ---------- */
const Q=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
 init(e){ e.i=0; o.debut?.(e); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.w={}; e.c=o.gen(e); phase('q',o.duree); },
 etape(e){ const q=e.c.q; return Array.isArray(q)?Math.min(q.length,1+Math.floor(ecoule()/o.pas)):1; },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>=e.c.c.length) return; e.r[p]=a.c;
  if(a.c===e.c.b){ const n=Array.isArray(e.c.q)?e.c.q.length:1, k=this.etape(e);
   e.w[p]=o.buzz?100:o.pas?Math.round(100*(n-k+1)/n):Math.round(40+60*reste(o.duree)); gagner(p,e.w[p]); if(o.buzz) return phase('rep',o.pause||4500); }
  if(tous(e.r)) phase('rep',o.pause||4500); },
 fin(e){ if(S.p==='q') phase('rep',o.pause||4500); else if(++e.i<o.n) this.tour(e); else terminer(); },
 vue(e){ const {q,c,b,x}=e.c, r=S.p==='rep', m=e.r[moi], k=Array.isArray(q)?(r?q.length:this.etape(e)):0;
  const bt=c.map((t,i)=>`<button ${r||m!==undefined?'disabled style="opacity:1;'+(o.bst||'')+'"':`data-a='{"c":${i}}' style="${o.bst||''}"`} class="${r&&i===b?'bon':m===i?(r?'faux':'sel'):''}">${t}</button>`);
  const tete=Array.isArray(q)?q.slice(0,k).join('')+(k<q.length?'<p>… un autre indice arrive</p>':''):q;
  return {a:`<p class="centre">${e.i+1} sur ${o.n}${o.buzz?' · le premier qui trouve rafle tout':''}</p>${o.cons&&!r?`<p class="centre" style="opacity:.8">${o.cons}</p>`:''}<div class="carte centre">${o.avant?o.avant(e):''}${tete}</div>`,
   b:grille(o.col||(o.une?1:2),bt,o.style||''),
   d:r?(x?`<div class="carte centre"><p>${x}</p></div>`:'')+(S.ordre.filter(i=>e.r[i]!==undefined).map(i=>rang(nom(i),e.w[i]?'✅ +'+e.w[i]:'❌')).join('')||'<p class="centre">Personne n’a répondu !</p>')
    :m!==undefined?(o.buzz&&m!==b?'<h2 class="centre">❌ Raté ! Bloqué jusqu’à la prochaine</h2>':att(e.r)):''}; }});
const cerveauQ=(p,d0,d1)=>(e,c,t)=>{ if(S.p!=='q'||e.r[moi]!==undefined) return; c.a??=d0+hasard(d1); if(t>c.a) return {c:proba(p)?e.c.b:hasard(e.c.c.length)}; };

/* ---------- Fabrique : réponse à écrire ---------- */
const T=o=>({ico:o.ico,nom:o.nom,txt:o.txt,
 init(e){ e.i=0; o.debut?.(e); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.n={}; e.f=[]; e.c=o.gen(e); phase('q',o.duree); },
 action(e,p,a){ if(S.p!=='q'||e.r[p]!==undefined||typeof a.x!=='string') return; const brut=a.x.replace(/\s+/g,' ').trim().slice(0,40), x=nr(brut); if(!x) return; e.n[p]=(e.n[p]||0)+1;
  if(e.c.ok.includes(x)){ e.r[p]=Math.round(40+60*reste(o.duree)); gagner(p,e.r[p]); }
  else { if(!o.cache) e.f=[...e.f,[p,brut]].slice(-6); if(o.essais&&e.n[p]>=o.essais) e.r[p]=0; }
  if(tous(e.r)) phase('rep',o.pause||4500); },
 fin(e){ if(S.p==='q') phase('rep',o.pause||4500); else if(++e.i<o.n) this.tour(e); else terminer(); },
 vue(e){ const r=S.p==='rep', m=e.r[moi], aide=e.c.h&&!r&&ecoule()>o.duree*.45;
  return {a:`<p class="centre">${e.i+1} sur ${o.n}</p>${o.cons&&!r?`<p class="centre" style="opacity:.8">${o.cons}</p>`:''}<div class="carte centre">${e.c.q}${aide?`<p style="margin-top:8px">💡 ${e.c.h}</p>`:''}</div>`,
   b:r?`<h2 class="centre">Réponse : ${e.c.rep}</h2>${e.c.x?`<p class="centre">${e.c.x}</p>`:''}`:m!==undefined?(m?`<h2 class="centre">✅ Trouvé ! +${+m}</h2>`:'<h2 class="centre">❌ Plus d’essais…</h2>')+att(e.r)
    :saisie(o.place||'Ta réponse…',40,o.mode||'text')+(o.essais?`<p class="centre">Essais : ${+(e.n[moi]||0)} sur ${o.essais}</p>`:''),
   d:r?S.ordre.map(i=>rang(nom(i),e.r[i]?'✅ +'+e.r[i]:'❌')).join(''):e.f.length?`<p>${e.f.map(([p,x])=>`<b>${nom(p)}</b> : ${esc(x)}`).join('<br>')}</p>`:''}; }});
const cerveauT=(p,d0,d1,faux,f0=6000)=>(e,c,t)=>{ if(S.p!=='q'||e.r[moi]!==undefined) return; c.a??=proba(p)?d0+hasard(d1):1e12; c.f??=f0+hasard(6000);
 if(t>c.a) return {x:e.c.v}; if(t>c.f){ c.f=t+9000+hasard(9000); return {x:faux?faux(e):pif(['euh…','je sais pas','attends']) }; } };

/* ---------- Banques ---------- */
// [énigme, réponse affichée, réponses acceptées, indice]
const DEV=[
 ['Plus on m’en enlève, plus je deviens grand. Qui suis-je ?','Un trou',['trou'],'Prends une pelle…'],
 ['J’ai plein de dents, mais je ne mords jamais personne.','Un peigne',['peigne'],'On me passe dans les cheveux.'],
 ['Je cours sans jambes et j’ai un lit, mais je ne dors jamais.','Une rivière',['riviere','fleuve','ruisseau'],'Je finis souvent dans la mer.'],
 ['Je monte et je descends toute la journée, sans jamais bouger d’un centimètre.','Un escalier',['escalier','escaliers'],'J’ai des marches.'],
 ['Plus je sèche, plus je deviens mouillée.','Une serviette',['serviette'],'On m’utilise après la douche.'],
 ['J’ai un cou mais pas de tête, deux bras mais pas de mains.','Une chemise',['chemise','pull','tee shirt','t shirt','sweat','haut','veste'],'Je suis dans ton armoire.'],
 ['J’ai des aiguilles mais je ne couds jamais, et je fais tic-tac.','Une horloge',['horloge','montre','pendule','reveil'],'Je donne l’heure.'],
 ['Je suis pleine de trous, et pourtant je retiens l’eau.','Une éponge',['eponge'],'Je traîne près de l’évier.'],
 ['Je réponds dans toutes les langues, mais je ne fais que répéter ce que tu dis.','L’écho',['echo'],'Crie fort dans une grotte.'],
 ['Je suis à toi, mais les autres m’utilisent beaucoup plus que toi.','Ton prénom',['prenom','nom','pseudo'],'On t’appelle avec moi.'],
 ['J’ai des feuilles, mais je ne suis pas un arbre.','Un livre',['livre','cahier','carnet','bloc note'],'On me lit.'],
 ['Plus il y en a, moins on y voit.','Le noir',['noir','obscurite','nuit','brouillard','fumee'],'Éteins la lumière…'],
 ['Je suis léger comme une plume, mais même le plus costaud ne peut pas me retenir plus de quelques minutes.','Le souffle',['souffle','respiration','air'],'Inspire… expire…'],
 ['Il suffit de prononcer mon nom pour me briser.','Le silence',['silence'],'Chut !'],
 ['Je suis toujours devant toi, mais tu ne peux jamais me voir.','L’avenir',['avenir','futur','demain'],'Je ne suis pas encore arrivé.'],
 ['On me jette quand on a besoin de moi, et on me remonte quand on n’en veut plus.','Une ancre',['ancre'],'Je retiens les bateaux.'],
 ['J’ai des touches, mais je n’ouvre aucune porte.','Un clavier',['clavier','piano'],'Tu tapes sur moi.'],
 ['Je suis blanc quand je suis sale, et noir quand je suis propre.','Un tableau noir',['tableau','tableau noir','ardoise'],'On écrit sur moi à la craie.'],
 ['J’ai quatre pieds, mais je ne marche jamais.','Une table',['table','chaise','lit','tabouret'],'On mange sur moi.'],
 ['Je grandis quand je mange, mais je meurs si je bois.','Le feu',['feu','flamme','incendie'],'Attention, ça brûle.'],
 ['J’ai une tête et une queue, mais pas de corps.','Une pièce de monnaie',['piece','piece de monnaie','monnaie','euro'],'Pile ou face ?'],
 ['Je suis plein le jour et vide la nuit.','Une chaussure',['chaussure','soulier','basket','chaussette','pantoufle'],'Ton pied y dort le jour.'],
 ['Je peux remplir une pièce entière sans prendre la moindre place.','La lumière',['lumiere','air','odeur','son','musique'],'Appuie sur l’interrupteur.'],
 ['Je fais le tour du monde en restant toujours dans mon coin.','Un timbre',['timbre'],'Je voyage sur les enveloppes.'],
 ['On me coupe, on me bat, on me distribue, et pourtant tout le monde m’aime.','Un jeu de cartes',['jeu de carte','carte','cartes'],'As, roi, dame, valet…'],
 ['Plus je vieillis, plus je raccourcis.','Une bougie',['bougie','crayon','chandelle'],'J’ai une mèche.'],
 ['J’ai des villes sans maisons, des forêts sans arbres et des mers sans eau.','Une carte',['carte','plan','atlas','carte geographique'],'On me déplie pour trouver son chemin.'],
 ['Je vole sans ailes et je pleure sans yeux.','Un nuage',['nuage'],'Regarde le ciel.'],
 ['Je tourne autour de la maison sans jamais bouger.','La clôture',['cloture','barriere','haie','mur','grillage'],'Je garde le jardin.'],
 ['Je suis toujours mouillée, même quand il fait très sec, et je ne quitte jamais ta bouche.','La langue',['langue'],'Je goûte tout.'],
 ['Je tombe sans jamais me faire mal et je mouille tout le monde.','La pluie',['pluie','averse'],'Prends un parapluie.'],
 ['J’ai un œil mais je ne vois rien, et je traîne souvent un fil derrière moi.','Une aiguille',['aiguille'],'On coud avec moi.'],
 ['Je commence la nuit et je finis le matin.','La lettre N',['n','lettre n'],'Regarde l’orthographe des deux mots.'],
 ['Plus tu en fais, plus tu en laisses derrière toi.','Des pas',['pas','empreinte','trace','trace de pas','empreinte de pas'],'Regarde derrière toi dans la neige.']
];
// [emojis, expression, sens]
const EXPR=[
 ['🐱🗣️','Avoir un chat dans la gorge','Avoir la voix enrouée'],['🐰⏰❌','Poser un lapin','Ne pas venir à un rendez-vous'],['💶👀👀','Coûter les yeux de la tête','Coûter très cher'],
 ['🐔💦','Être une poule mouillée','Être peureux'],['🙂☁️☁️','Avoir la tête dans les nuages','Être distrait, rêveur'],['🌧️🪢','Il pleut des cordes','Il pleut très fort'],
 ['❤️✋','Avoir le cœur sur la main','Être très généreux'],['🦶🍽️','Mettre les pieds dans le plat','Aborder maladroitement un sujet gênant'],['😵⬇️🍎','Tomber dans les pommes','S’évanouir'],
 ['🥗🗣️','Raconter des salades','Raconter des mensonges'],['🧍🌙','Être dans la lune','Être distrait'],['🔨🦶🦶','Casser les pieds','Embêter quelqu’un'],
 ['👅➡️🐱','Donner sa langue au chat','Renoncer à trouver la réponse'],['🧠🐠','Avoir une mémoire de poisson rouge','Tout oublier très vite'],['🐔🦷','Quand les poules auront des dents','Jamais'],
 ['👀🍔🍔🍔🤢','Avoir les yeux plus gros que le ventre','Se servir plus qu’on ne peut manger'],['🤵3️⃣1️⃣','Se mettre sur son trente et un','S’habiller très élégamment'],['🛌☀️🕚','Faire la grasse matinée','Dormir tard le matin'],
 ['💪🍑','Avoir la pêche','Être en pleine forme'],['🧂🗣️','Mettre son grain de sel','Donner son avis sans qu’on le demande'],['🐜🐜🦵','Avoir des fourmis dans les jambes','Avoir envie de bouger'],
 ['🪱👃','Tirer les vers du nez','Faire parler quelqu’un'],['🐟💧😎','Être comme un poisson dans l’eau','Être parfaitement à l’aise'],['🐍🪨','Il y a anguille sous roche','Il y a quelque chose de caché'],
 ['🪳😞','Avoir le cafard','Avoir des idées noires'],['✂️💇4️⃣','Couper les cheveux en quatre','Compliquer pour rien'],['✋💚🌱','Avoir la main verte','Être doué pour le jardinage'],
 ['🍞🍞🍞🪵','Avoir du pain sur la planche','Avoir beaucoup de travail'],['🐂🤜','Prendre le taureau par les cornes','Affronter un problème directement'],['🦆🦵🦵🦵🔨❌','Ne pas casser trois pattes à un canard','Ne rien avoir d’extraordinaire'],
 ['🧊💔','Briser la glace','Mettre fin à la gêne du début'],['🐺🥶','Avoir une faim de loup','Avoir très faim'],['🥚🥚🧺','Mettre tous ses œufs dans le même panier','Tout miser sur une seule chose'],
 ['🐮🇪🇸','Parler français comme une vache espagnole','Parler très mal le français'],['🦵🦵🏃💨','Prendre ses jambes à son cou','S’enfuir en courant']
];
// [[premier, second, (troisième)], tout, réponse]
const CHAR=[
 [['Mon premier miaule.','Mon second sert à faire pousser une plante.'],'Mon tout se porte sur la tête.','chapeau'],
 [['Mon premier couvre la jambe.','Mon second est le contraire de tard.'],'Mon tout flotte sur l’eau.','bateau'],
 [['Mon premier est un arbre qui garde ses aiguilles.','Mon second se remplit d’eau pour laver.'],'Mon tout sert à peindre.','pinceau'],
 [['Mon premier chasse les souris.','Mon second est le contraire de tard.'],'Mon tout a des tours et des chevaliers.','château'],
 [['Mon premier porte la voile d’un bateau.','Mon second veut dire « fatigué ».'],'On dort sur mon tout.','matelas'],
 [['Mon premier ronronne.','Mon second s’écrit avec des lettres.'],'Mon tout a deux bosses.','chameau'],
 [['Mon premier est une note de musique.','Mon second est un arbre résineux.'],'Mon tout a de grandes oreilles.','lapin'],
 [['Mon premier est la onzième lettre de l’alphabet.','Mon second se trouve derrière toi.'],'On ouvre mon tout le jour de son anniversaire.','cadeau'],
 [['Mon premier est un rongeur.','Mon second est derrière toi.'],'Mon tout est fait de rondins et flotte sur l’eau.','radeau'],
 [['Mon premier fait des bulles dans le bain.','Mon second est un petit mouvement nerveux.'],'Mon tout pique la nuit.','moustique'],
 [['Mon premier est un arbre.','Mon second s’entend avec les oreilles.'],'Mon tout chante sur une branche.','pinson'],
 [['Mon premier est une note.','Mon second est le verbe aller au présent.','Mon troisième veut dire joli.'],'On se lave les mains dans mon tout.','lavabo'],
 [['Mon premier se laboure.','Mon second est le mur en triangle d’une maison.'],'Mon tout pousse dans la forêt.','champignon'],
 [['Mon premier n’est pas mauvais.','Mon second non plus.'],'Mon tout est sucré.','bonbon'],
 [['Mon premier veut dire « en entier ».','Mon second pose la question du moment.'],'Mon tout est un oiseau au bec énorme.','toucan'],
 [['Mon premier fait la roue.','Mon second est à l’arrière de ta chaussure.'],'Mon tout se porte sur les jambes.','pantalon'],
 [['Mon premier est l’espace devant l’école.','Mon second, je le fais à la poubelle.'],'Mon tout est un légume vert.','courgette'],
 [['Mon premier est le contraire de froid.','Mon second vient après six.'],'Mon tout se met au pied.','chaussette'],
 [['Mon premier est une petite étendue d’eau.','Mon second est le contraire de tard.'],'Mon tout plante les clous.','marteau'],
 [['Mon premier ne dit pas la vérité.','Mon second est le contraire de tard.'],'Mon tout tient chaud en hiver.','manteau'],
 [['Mon premier se mange avec des baguettes.','Mon second est derrière toi.'],'On tire mon tout devant la fenêtre.','rideau'],
 [['Mon premier est un fruit rouge ou vert.','Mon second est au bout de ta jambe.'],'Mon tout éteint le feu.','pompier'],
 [['Mon premier est un amas de choses.','Mon second est un oiseau noir et blanc qui aime ce qui brille.'],'On marche sur mon tout.','tapis'],
 [['Mon premier est la onzième lettre de l’alphabet.','Mon second est la veille d’aujourd’hui.'],'On écrit dans mon tout.','cahier'],
 [['Mon premier est derrière toi.','Mon second te donne envie de manger.'],'Mon tout saute hors de l’eau.','dauphin'],
 [['Mon premier est un rongeur.','Mon second est le contraire de tard.'],'Mon tout ramasse les feuilles.','râteau'],
 [['Mon premier se mesure sur une balance.','Mon second sort parfois après avoir bu une boisson gazeuse.'],'Mon tout est un légume pour la soupe.','poireau'],
 [['Mon premier est un métal précieux.','Mon second se compte en années.'],'Mon tout gronde dans le ciel.','orage'],
 [['Mon premier est plein de vagues.','Mon second n’est pas rapide.'],'Mon tout est un poisson.','merlan'],
 [['Mon premier sert à cultiver des tomates à l’abri.','Mon second fait la roue.'],'Mon tout rampe et siffle.','serpent'],
 [['Mon premier est un oiseau qui vole les bijoux.','Mon second est la couleur de l’herbe.'],'Mon tout tape sur les arbres avec son bec.','pivert'],
 [['Mon premier se fait avec un pied devant l’autre.','Mon second est un oiseau bavard noir et blanc.'],'Mon tout est le papa de ton papa.','papi']
];
// [réponse, emoji, 4 indices du plus flou au plus clair]
const QSJ=[
 ['le soleil','☀️',['Je suis plus vieux que tous les humains réunis.','Sans moi, pas de bronzage.','Je suis une étoile.','Je me lève à l’est chaque matin.']],
 ['la lune','🌙',['Je change de forme pendant le mois.','Je fais bouger les marées.','Des humains ont marché sur moi en 1969.','Je brille la nuit grâce à la lumière d’un autre.']],
 ['le manchot','🐧',['Je porte un costume noir et blanc toute l’année.','J’ai des ailes, mais je ne vole pas.','Sous l’eau, je file comme une torpille.','Je vis surtout près du pôle Sud.']],
 ['le caméléon','🦎',['Mes deux yeux bougent chacun de leur côté.','Ma langue se déroule comme un ressort.','Je suis un lézard.','Je change de couleur.']],
 ['la girafe','🦒',['J’ai sept vertèbres dans le cou, comme toi.','Ma langue est bleu-violet.','Je mange les feuilles des acacias.','Je suis l’animal le plus haut du monde.']],
 ['l’escargot','🐌',['J’ai des milliers de dents minuscules.','Je sors quand il pleut.','Je laisse une trace brillante derrière moi.','Je porte ma maison sur le dos.']],
 ['la pieuvre','🐙',['J’ai trois cœurs.','Mon sang est bleu.','Je crache de l’encre.','J’ai huit bras.']],
 ['l’abeille','🐝',['Je danse pour indiquer le chemin à mes copines.','Je vis avec une reine.','Je fabrique de la cire.','Je fais du miel.']],
 ['le chat','🐱',['Je dors une grande partie de la journée.','Mes moustaches me servent à mesurer les passages.','Je ronronne.','Je miaule.']],
 ['le parapluie','☂️',['On m’oublie souvent dans le bus.','J’ai des baleines, mais je ne nage pas.','Je m’ouvre et je me ferme.','Je te protège de la pluie.']],
 ['la bougie','🕯️',['J’ai une mèche, mais pas de cheveux.','Je raccourcis en travaillant.','Je pleure de la cire.','On me souffle sur un gâteau d’anniversaire.']],
 ['le piano','🎹',['J’ai des marteaux à l’intérieur, mais je ne bricole pas.','Je peux être droit ou à queue.','J’ai 88 touches.','Mes touches sont noires et blanches.']],
 ['la tour Eiffel','🗼',['On me repeint environ tous les sept ans.','Je grandis un peu en été à cause de la chaleur.','Je suis en fer et je mesure environ 330 mètres.','Je suis le monument le plus célèbre de Paris.']],
 ['le volcan','🌋',['Je peux dormir pendant des siècles.','Je suis une montagne qui a mauvais caractère.','J’ai un cratère.','Je crache de la lave.']],
 ['l’arc-en-ciel','🌈',['On ne peut jamais m’atteindre.','J’ai besoin du soleil et de la pluie en même temps.','On compte souvent sept couleurs en moi.','Je dessine un grand pont coloré dans le ciel.']],
 ['le dentifrice','🪥',['Je sors d’un tube.','J’ai souvent un goût de menthe.','On me met sur une brosse.','Je nettoie les dents.']],
 ['le cactus','🌵',['Je peux rester des mois sans boire.','Mes feuilles sont devenues des épines.','Je pousse dans le désert.','Je pique.']],
 ['le requin','🦈',['Je perds des milliers de dents dans ma vie, elles repoussent.','Mon squelette est en cartilage, pas en os.','Mon aileron dépasse de l’eau.','Je suis le poisson qui fait le plus peur aux baigneurs.']],
 ['la baleine bleue','🐋',['Je mange des tonnes de minuscules crevettes.','Je respire de l’air, comme toi.','Je souffle un jet par le dessus de ma tête.','Je suis le plus gros animal qui ait jamais existé.']],
 ['le hibou','🦉',['Je peux tourner la tête aux trois quarts d’un tour.','Je vole sans faire de bruit.','J’ai deux aigrettes de plumes, comme des petites oreilles.','Je hulule la nuit.']],
 ['le livre','📖',['J’ai un dos, mais pas de ventre.','On me range sur une étagère.','J’ai des pages.','On me lit.']],
 ['le miroir','🪞',['J’inverse ta gauche et ta droite.','Me casser porterait malheur, dit-on.','Je suis souvent dans la salle de bain.','Je te renvoie ton reflet.']],
 ['le kangourou','🦘',['J’ai beaucoup de mal à marcher à reculons.','Je vis en Australie.','Je fais des bonds énormes.','Je porte mon bébé dans une poche.']],
 ['le cerf-volant','🪁',['Je n’ai pas de moteur, mais je monte haut.','Je tiens au bout d’un fil.','J’adore le vent.','On me fait voler sur la plage.']],
 ['la fourmi','🐜',['Je peux porter bien plus que mon propre poids.','Je vis dans une colonie avec une reine.','Je suis toute petite et je bosse sans arrêt.','Je marche en file indienne vers ton goûter.']],
 ['le pop-corn','🍿',['Je saute quand j’ai chaud.','Avant, j’étais un grain de maïs.','On me mange sucré ou salé.','On me grignote au cinéma.']],
 ['la glace','🍦',['Je fonds si tu me fais attendre.','On me sert en boules.','On me met dans un cornet.','Je suis froide et sucrée.']],
 ['le dauphin','🐬',['Je dors avec une moitié du cerveau à la fois.','Je respire par un trou sur le haut de ma tête.','Je parle avec des clics et des sifflements.','Je suis un mammifère marin très joueur.']],
 ['le flamant rose','🦩',['Je dors souvent sur une seule patte.','Ma couleur vient de ce que je mange.','Je filtre l’eau avec mon bec tête en bas.','Je suis un grand oiseau tout rose.']],
 ['le téléphone portable','📱',['Je passe la nuit sur ta table de chevet.','Je te réveille parfois le matin.','J’ai besoin d’être rechargé.','On m’utilise pour envoyer des messages.']],
 ['la neige','❄️',['Je crisse sous les pas.','Je tombe du ciel quand il fait très froid.','On fait des bonshommes avec moi.','Je suis blanche et je fonds au soleil.']],
 ['le vélo','🚲',['J’ai une chaîne, mais je ne suis pas prisonnier.','J’ai un guidon.','On me fait avancer en pédalant.','J’ai deux roues et pas de moteur.']]
];
// [suite, réponse, pièges, explication]
const SUITE=[
 ['L · M · M · J · ?','V',['S','D','L'],'Lundi, mardi, mercredi, jeudi… vendredi !'],
 ['J · F · M · A · ?','M',['J','A','S'],'Janvier, février, mars, avril… mai !'],
 ['U · D · T · Q · ?','C',['S','H','N'],'Un, deux, trois, quatre… cinq !'],
 ['Do · Ré · Mi · Fa · ?','Sol',['La','Si','Do'],'Les notes de musique.'],
 ['A · C · E · G · ?','I',['H','J','K'],'Une lettre sur deux.'],
 ['Z · X · V · T · ?','R',['S','Q','P'],'L’alphabet à l’envers, une lettre sur deux.'],
 ['M · V · T · M · ?','J',['S','U','N'],'Les planètes depuis le Soleil : Mercure, Vénus, Terre, Mars… Jupiter !'],
 ['A · BB · CCC · ?','DDDD',['DDD','CCCC','DDDDD'],'Chaque lettre est écrite autant de fois que son rang dans l’alphabet.'],
 ['🌑 · 🌒 · 🌓 · 🌔 · ?','🌕',['🌘','🌑','🌗'],'Les phases de la lune qui grossit.'],
 ['🕐 · 🕒 · 🕔 · 🕖 · ?','🕘',['🕗','🕙','🕓'],'L’heure avance de deux heures à chaque fois.'],
 ['A · Z · B · Y · C · ?','X',['D','W','V'],'Une lettre du début, une lettre de la fin.'],
 ['B · C · D · F · G · ?','H',['I','E','J'],'Les consonnes dans l’ordre.'],
 ['A · E · I · O · ?','U',['Y','P','B'],'Les voyelles.'],
 ['A · B · D · G · K · ?','P',['O','Q','N'],'On avance d’une lettre, puis de 2, de 3, de 4… puis de 5 : P !'],
 ['Do · Si · La · Sol · ?','Fa',['Mi','Ré','Do'],'La gamme à l’envers.'],
 ['R · O · J · V · B · ?','I',['N','M','R'],'Les couleurs de l’arc-en-ciel : rouge, orange, jaune, vert, bleu… indigo !'],
 ['P · É · A · ?','H',['P','N','S'],'Printemps, été, automne… hiver !'],
 ['AB · CD · EF · ?','GH',['FG','HI','GI'],'Les lettres deux par deux.'],
 ['AZ · BY · CX · ?','DW',['DV','EW','DX'],'Une lettre avance, l’autre recule.'],
 ['🔴 · 🟠 · 🟡 · 🟢 · ?','🔵',['🟣','🔴','🟤'],'L’ordre de l’arc-en-ciel.'],
 ['🌕 · 🌖 · 🌗 · 🌘 · ?','🌑',['🌒','🌕','🌔'],'La lune décroît jusqu’à disparaître : nouvelle lune !'],
 ['⚀ · ⚁ · ⚂ · ⚃ · ?','⚄',['⚅','⚀','⚂'],'Les faces du dé, dans l’ordre.'],
 ['Z · Y · X · W · ?','V',['U','T','A'],'L’alphabet à l’envers.'],
 ['A · D · G · J · ?','M',['L','K','N'],'On saute deux lettres à chaque fois.'],
 ['Y · W · U · S · ?','Q',['R','P','O'],'L’alphabet à l’envers, une lettre sur deux.'],
 ['D · T · Q · C · ?','S',['H','D','N'],'Deux, trois, quatre, cinq… six !'],
 ['31 · 28 · 31 · 30 · ?','31',['30','28','29'],'Le nombre de jours de janvier, février (hors bissextile), mars, avril… mai !'],
 ['1 · 11 · 21 · 1211 · ?','111221',['1221','2211','12221'],'On lit la ligne d’avant : « un 1 », « deux 1 », « un 2, un 1 »… puis « un 1, un 2, deux 1 ».'],
 ['N · E · S · ?','O',['N','W','E'],'Les points cardinaux dans le sens des aiguilles d’une montre : nord, est, sud… ouest !'],
 ['J · F · M · A · M · J · J · A · ?','S',['O','N','D'],'Les mois : … juillet, août, septembre !'],
 ['🥚 · 🐣 · 🐥 · ?','🐔',['🍳','🦆','🐣'],'L’œuf éclot, le poussin grandit… et devient une poule !'],
 ['I · V · X · L · ?','C',['M','D','X'],'Les chiffres romains dans l’ordre : 1, 5, 10, 50… 100 !']
];
// [question, réponse, pièges, explication]
const TORDU=[
 ['Combien de mois ont 28 jours ?','Tous les 12',['Un seul','Ça dépend de l’année','Aucun'],'Tous les mois ont au moins 28 jours !'],
 ['Un berger a 15 moutons. Tous sauf 8 s’enfuient. Combien en reste-t-il ?','8',['7','15','0'],'« Tous sauf 8 » : il en reste 8.'],
 ['Pendant une course, tu doubles le deuxième. Tu es à quelle place ?','Deuxième',['Premier','Troisième','Dernier'],'Tu prends sa place : deuxième.'],
 ['Qu’est-ce qui est le plus lourd : un kilo de plumes ou un kilo de cailloux ?','Pareil',['Les cailloux','Les plumes','Ça dépend du vent'],'Un kilo reste un kilo.'],
 ['Le papa de Lou a cinq filles : Nana, Néné, Nini, Nono et…','Lou',['Nunu','Nyny','Nina'],'La cinquième, c’est Lou !'],
 ['Un avion s’écrase pile sur la frontière entre deux pays. Où enterre-t-on les survivants ?','Nulle part',['Dans le premier pays','Dans le second pays','Sur la frontière'],'On n’enterre pas des survivants !'],
 ['Combien de fois peut-on soustraire 5 de 25 ?','Une seule fois',['5 fois','4 fois','Autant qu’on veut'],'Après, ce n’est plus 25 mais 20.'],
 ['Un coq pond un œuf tout en haut d’un toit pointu. De quel côté tombe l’œuf ?','Aucun',['À gauche','À droite','Celui du vent'],'Un coq ne pond pas d’œufs.'],
 ['Tu entres dans une pièce noire avec une seule allumette. Il y a une bougie, une lampe à huile et un poêle. Tu allumes quoi en premier ?','L’allumette',['La bougie','La lampe','Le poêle'],'Il faut d’abord allumer l’allumette.'],
 ['Le docteur te donne 3 pilules : une toutes les demi-heures. Combien de temps vont-elles durer ?','1 heure',['1 h 30','2 heures','30 minutes'],'Une tout de suite, une à 30 min, une à 1 h.'],
 ['Tu conduis un bus. 10 personnes montent, 3 descendent, 5 montent. Quelle est la couleur des yeux du chauffeur ?','La couleur des tiens',['Bleus','Marron','On ne peut pas savoir'],'Le chauffeur, c’est toi !'],
 ['Qu’est-ce qui monte, monte, et ne redescend jamais ?','Ton âge',['Un ballon','Un ascenseur','La marée'],'L’âge ne fait que grimper.'],
 ['3 chats attrapent 3 souris en 3 minutes. Combien de chats pour attraper 100 souris en 100 minutes ?','3',['100','33','300'],'Un chat attrape une souris en 3 minutes : 3 chats suffisent.'],
 ['Un escargot est au fond d’un puits de 10 m. Il monte de 3 m le jour et glisse de 2 m la nuit. Il sort au bout de combien de jours ?','8 jours',['10 jours','7 jours','5 jours'],'Après 7 nuits il est à 7 m ; le 8e jour il grimpe à 10 m et sort.'],
 ['Une raquette et une balle coûtent 1,10 € en tout. La raquette coûte 1 € de plus que la balle. Combien coûte la balle ?','5 centimes',['10 centimes','1 centime','55 centimes'],'Balle 0,05 € + raquette 1,05 € = 1,10 €.'],
 ['5 machines font 5 gâteaux en 5 minutes. Combien de temps faut-il à 100 machines pour faire 100 gâteaux ?','5 minutes',['100 minutes','20 minutes','1 minute'],'Chaque machine fait un gâteau en 5 minutes.'],
 ['Un nénuphar double de taille chaque jour. Il couvre tout l’étang en 48 jours. Il en couvre la moitié en combien de jours ?','47',['24','46','12'],'La veille du dernier jour, il en couvrait la moitié.'],
 ['Combien de fois écrit-on le chiffre 9 en comptant de 1 à 100 ?','20',['10','11','19'],'Dix fois en unités (9, 19… 99) et dix fois en dizaines (90 à 99).'],
 ['Combien font 2 + 2 × 2 ?','6',['8','4','10'],'La multiplication passe avant : 2 + 4.'],
 ['Il y a 3 pommes sur la table. Tu en prends 2. Combien de pommes as-tu ?','2',['1','3','5'],'Tu as celles que tu as prises.'],
 ['Deux pères et deux fils vont à la pêche. Chacun attrape un poisson et ils rapportent 3 poissons. Comment ?','Ils ne sont que trois',['Un poisson s’est enfui','Un fils n’a rien pêché','C’est impossible'],'Un grand-père, son fils et son petit-fils.'],
 ['Avant-hier, c’était lundi. Quel jour serons-nous après-demain ?','Vendredi',['Jeudi','Mercredi','Samedi'],'Aujourd’hui, c’est mercredi.'],
 ['On construit une maison dont les 4 murs sont tous orientés au sud. Un ours passe devant. De quelle couleur est-il ?','Blanc',['Brun','Noir','Gris'],'La maison est au pôle Nord : c’est un ours polaire.'],
 ['Combien de coups de scie faut-il pour couper une bûche en 4 morceaux ?','3',['4','2','8'],'Chaque coupe ajoute un morceau.'],
 ['Il faut 10 minutes pour couper une bûche en 2. Combien de temps pour la couper en 3 ?','20 minutes',['15 minutes','30 minutes','10 minutes'],'Il faut 2 coupes de 10 minutes.'],
 ['Dans le noir, un tiroir contient des chaussettes noires et blanches. Combien en sortir au minimum pour être sûr d’avoir une paire ?','3',['2','4','Une vingtaine'],'Avec 3 chaussettes et 2 couleurs, deux sont forcément pareilles.'],
 ['Une horloge sonne 6 coups en 5 secondes. Combien de temps pour sonner 12 coups ?','11 secondes',['10 secondes','12 secondes','6 secondes'],'6 coups = 5 intervalles d’une seconde ; 12 coups = 11 intervalles.'],
 ['Quel mot est toujours écrit « mal » dans le dictionnaire ?','Mal',['Malin','Faute','Aucun'],'Le mot « mal » s’écrit… mal.'],
 ['Combien de pattes ont 3 canards et 2 chats ensemble ?','14',['20','10','12'],'3 × 2 + 2 × 4 = 14.'],
 ['Une fille est née en 2010 et un garçon en 2011. Pourtant, c’est le garçon le plus âgé. Comment ?','Les dates sont avant notre ère',['C’est impossible','Il est né en janvier','Ils sont jumeaux'],'Avant Jésus-Christ, les années se comptent à l’envers.'],
 ['Devant un portrait, Max dit : « Je n’ai ni frère ni sœur, mais le père de cet homme est le fils de mon père. » Qui est sur le portrait ?','Le fils de Max',['Max lui-même','Le père de Max','Le neveu de Max'],'« Le fils de mon père », c’est Max lui-même : l’homme du portrait est donc son fils.'],
 ['Un fermier a 3 meules de foin dans un champ et 5 dans un autre. Il les rassemble toutes. Combien en a-t-il ?','1',['8','15','2'],'Toutes rassemblées, ça fait une seule grosse meule.']
];
// [réponse affichée, acceptées, 5 indices du plus dur au plus facile]
const MISE=[
 ['La plage',['plage'],['grain','serviette','coquillage','parasol','sable']],
 ['La pizza',['pizza'],['cercle','four','tomate','mozzarella','Italie']],
 ['Le vampire',['vampire'],['cape','nuit','château','crocs','sang']],
 ['L’hiver',['hiver'],['écharpe','flocon','décembre','luge','saison']],
 ['Le football',['football','foot'],['pelouse','arbitre','ballon','gardien','but']],
 ['Le dragon',['dragon'],['écailles','trésor','légende','ailes','feu']],
 ['Le cinéma',['cinema'],['fauteuil','pop-corn','écran','film','salle']],
 ['L’école',['ecole','college','classe'],['cloche','cartable','récré','maîtresse','élèves']],
 ['La lune',['lune'],['marée','cratère','croissant','astronaute','nuit']],
 ['Le pirate',['pirate'],['perroquet','trésor','bandeau','sabre','bateau']],
 ['Le chocolat',['chocolat'],['cacao','tablette','fondant','Pâques','carré']],
 ['L’anniversaire',['anniversaire'],['âge','cadeau','bougies','gâteau','fête']],
 ['Le dentiste',['dentiste'],['fauteuil','roulette','carie','bouche','dents']],
 ['La forêt',['foret','bois'],['champignon','cerf','sentier','feuilles','arbres']],
 ['Le cirque',['cirque'],['chapiteau','trapèze','jongleur','piste','clown']],
 ['Le fantôme',['fantome'],['château','drap','chaîne','hanté','hou hou']],
 ['Le pique-nique',['pique nique','picnic'],['fourmis','nappe','herbe','panier','sandwich']],
 ['Le robot',['robot'],['circuit','métal','batterie','bip','machine']],
 ['La sorcière',['sorciere'],['chaudron','chat noir','chapeau pointu','balai','potion']],
 ['Le volcan',['volcan'],['cendres','cratère','éruption','montagne','lave']],
 ['L’avion',['avion'],['ceinture','hublot','pilote','aéroport','ailes']],
 ['Le jardin',['jardin','potager'],['arrosoir','tondeuse','fleurs','pelouse','râteau']],
 ['La musique',['musique'],['partition','casque','note','concert','chanson']],
 ['La pluie',['pluie'],['flaque','gouttes','nuage','bottes','parapluie']],
 ['Le château',['chateau'],['donjon','pont-levis','douves','roi','tours']],
 ['Le requin',['requin'],['aileron','dents','océan','poisson','dangereux']],
 ['Le téléphone',['telephone','portable','smartphone'],['sonnerie','écran','appel','batterie','message']],
 ['La boulangerie',['boulangerie','boulanger'],['four','farine','croissant','pain','baguette']],
 ['La licorne',['licorne'],['magique','arc-en-ciel','crinière','cheval','corne']],
 ['Le désert',['desert'],['dune','oasis','chameau','chaleur','sable']],
 ['Le zoo',['zoo'],['enclos','soigneur','girafe','lion','animaux']],
 ['La piscine',['piscine'],['chlore','plongeoir','bonnet','maillot','nager']]
];
const MOTSC=['BALLON','CHAT','PIZZA','JARDIN','ROBOT','DRAGON','BANANE','FUSEE','NUAGE','TORTUE','LAPIN','CERISE','MAISON','POMME','SOLEIL','FROMAGE','GIRAFE','PIRATE','CHATEAU','LICORNE','VOLCAN','CITRON','SAPIN','TRESOR','MOUTON','POULET','CRAYON','FANTOME','CARTON','BATEAU','PANDA','VIOLON','MOUCHE','ORANGE','CACTUS','PINGOUIN','REQUIN','ZEBRE','KOALA','TOMATE'];
const PRENOMS=['Lina','Noé','Sacha','Maël','Inès','Timéo','Jade','Ilyes','Zoé','Nolan','Lou','Rayan','Mila','Aaron','Léna','Elio'];
const FRUITS=['🍎','🍐','🍌','🍇','🍓','🍒','🥝','🍑','🍋','🍉','🍍','🥥'];

/* ---------- 1. Devinettes ---------- */
const jDev=T({ico:'❓',nom:'Devinettes',txt:'8 devinettes, un indice à mi-temps',n:8,duree:45000,cons:'Écris ta réponse : plus tu trouves vite, plus tu gagnes. Essais illimités !',
 debut(e){ e.q=tirerNeuf('B7DEV',DEV.length,8); },
 gen:e=>{ const d=DEV[e.q[e.i]]; return {q:`<h2>${d[0]}</h2>`,ok:d[2].map(nr),v:d[2][0],rep:d[1],h:d[3]}; }});

/* ---------- 2. Expressions en émojis ---------- */
const jExpr=Q({ico:'🗯️',nom:'Expressions en émojis',txt:'Quelle expression se cache là-dedans ?',n:8,duree:20000,une:1,cons:'Quelle expression française se cache derrière ces émojis ? Un seul essai.',
 debut(e){ e.q=tirerNeuf('B7EXPR',EXPR.length,8); },
 gen:e=>{ const k=e.q[e.i], x=EXPR[k]; return melQ(`<div class="gros">${x[0]}</div>`,x[1],fausses(x[1],EXPR.map(y=>y[1]),3),{x:`« ${x[1]} » : ${x[2].toLowerCase()}.`}); }});

/* ---------- 3. Charades ---------- */
const ORD=['premier','second','troisième'];
const jChar=Q({ico:'🎭',nom:'Charades',txt:'Mon premier… mon second… trouve vite mon tout !',n:8,duree:32000,pas:6000,cons:'Les phrases arrivent une par une : réponds tôt pour gagner plus. Un seul essai !',
 debut(e){ e.q=tirerNeuf('B7CHAR',CHAR.length,8); },
 gen:e=>{ const [l,t,m]=CHAR[e.q[e.i]]; return melQ([...l.map(x=>`<p style="font-size:1.15rem">${x}</p>`),`<h2>${t}</h2>`],maj(m),fausses(m,CHAR.map(y=>y[2]),3).map(maj),{x:`Mon tout : ${maj(m)} !`}); }});

/* ---------- 4. Qui suis-je ? ---------- */
const jQsj=Q({ico:'🫥',nom:'Qui suis-je ?',txt:'Les indices tombent : réponds tôt, gagne gros (1 seul essai)',n:7,duree:32000,pas:7000,cons:'Les indices arrivent un par un : plus tu réponds tôt, plus tu gagnes. Un seul essai !',bst:'min-height:56px;padding:8px',
 debut(e){ e.q=tirerNeuf('B7QSJ',QSJ.length,7); },
 gen:e=>{ const k=e.q[e.i], x=QSJ[k]; return melQ(x[2].map((c,i)=>`<p style="font-size:1.1rem"><b>${i+1}.</b> ${c}</p>`),maj(x[0]),fausses(x[0],QSJ.map(y=>y[0]),7).map(maj),{x:`${x[1]} C’était ${x[0]} !`}); }});

/* ---------- 5. La balance ---------- */
const plat=(g,d)=>`<div style="display:flex;align-items:center;justify-content:center;gap:10px;font-size:1.7rem;margin:8px 0;flex-wrap:wrap"><span>${g.join('')}</span><span style="font-size:1.3rem;color:var(--g)">⚖️ pèse autant que</span><span>${d.join('')}</span></div>`;
const rep=(f,n)=>Array(n).fill(f);
const jBal=Q({ico:'⚖️',nom:'La balance',txt:'Combien de petits fruits pour équilibrer ?',n:8,duree:30000,col:4,cons:'Chaque ligne est une balance à l’équilibre : déduis le poids demandé.',
 gen:e=>{ const [A,Bf,C,D]=melange(FRUITS), i=e.i, n=2+hasard(3); let lignes, v, cible=C;
  if(i<3){ const m=1+hasard(3); lignes=[plat([Bf],rep(A,n)),plat([C],[Bf,...rep(A,m)])]; v=n+m; }
  else if(i<6){ const r=1+hasard(n); lignes=[plat([Bf],rep(A,n)),plat([C,...rep(A,r)],[Bf,Bf])]; v=2*n-r; }
  else { const m=1+hasard(2); lignes=[plat([Bf],rep(A,n)),plat([C],[Bf,...rep(A,m)]),plat([D],[C,Bf])]; v=2*n+m; cible=D; }
  return melQ(`${lignes.join('')}<h2 style="margin-top:10px">1 ${cible} = combien de ${A} ?</h2>`,v,voisins(v,3,1),{x:`1 ${cible} pèse autant que ${v} ${A}.`}); }});

/* ---------- 6. Les signes perdus ---------- */
const OPS=['+','−','×','÷'];
const calc=(a,o,b)=>o===0?a+b:o===1?a-b:o===2?a*b:(b&&a%b===0?a/b:null);
const evalue=(a,o1,b,o2,c)=>{ if(o2>=2&&o1<2){ const x=calc(b,o2,c); return x===null?null:calc(a,o1,x); } const x=calc(a,o1,b); return x===null?null:calc(x,o2,c); };
const jSig=Q({ico:'➗',nom:'Les signes perdus',txt:'Retrouve les deux opérations effacées',n:8,duree:25000,cons:'Quels signes faut-il mettre à la place des deux ⬜, dans l’ordre ?',
 gen:()=>{ for(let k=0;k<500;k++){ const a=1+hasard(9), b=1+hasard(9), c=1+hasard(9), o1=hasard(4), o2=hasard(4), r=evalue(a,o1,b,o2,c); if(r===null||r<0) continue;
   const aut=melange([...Array(16).keys()].filter(z=>z!==o1*4+o2&&evalue(a,z>>2,b,z&3,c)!==r)).slice(0,3); if(aut.length<3) continue;
   const t=z=>`${OPS[z>>2]} puis ${OPS[z&3]}`;
   return melQ(`<div class="gros" style="font-size:2.4rem">${a} ⬜ ${b} ⬜ ${c} = ${r}</div><p>× et ÷ se calculent avant + et − !</p>`,t(o1*4+o2),aut.map(t),{x:`${a} ${OPS[o1]} ${b} ${OPS[o2]} ${c} = ${r}`}); }
  return melQ('<div class="gros">2 ⬜ 3 ⬜ 4 = 14</div>','+ puis ×',['× puis +','+ puis +','× puis ×'],{x:'2 + 3 × 4 = 14'}); }});

/* ---------- 7. Le cadenas ---------- */
const CODES3=[]; for(let a=0;a<10;a++) for(let b=0;b<10;b++) for(let c=0;c<10;c++) if(a!==b&&b!==c&&a!==c) CODES3.push([a,b,c]);
const fb=(g,c)=>{ let w=0,m=0; for(let i=0;i<3;i++){ if(g[i]===c[i]) w++; else if(c.includes(g[i])) m++; } return [w,m]; };
const dit=([w,m])=>!w&&!m?'⚫ aucun chiffre bon':[w?`🟢 ${w} bien placé${w>1?'s':''}`:'',m?`🟡 ${m} mal placé${m>1?'s':''}`:''].filter(Boolean).join(' · ');
const genCadenas=()=>{ let meilleur=null; for(let t=0;t<300;t++){ const code=pif(CODES3); let cand=CODES3, cl=[];
  for(let k=0;k<80&&cand.length>1&&cl.length<7;k++){ const g=pif(CODES3), f=fb(g,code); if(f[0]===3||f[0]+f[1]===3&&f[0]===2) continue; const n=cand.filter(x=>{ const h=fb(g,x); return h[0]===f[0]&&h[1]===f[1]; }); if(n.length<cand.length){ cand=n; cl.push([g,f]); } }
  if(cand.length===1&&cl.length>=3) return {cl,cand}; if(!meilleur||cand.length<meilleur.cand.length) meilleur={cl,cand}; } return meilleur; };
const jCad=T({ico:'🔐',nom:'Le cadenas',txt:'Déduis le code à 3 chiffres grâce aux essais',n:4,duree:100000,essais:3,cache:1,mode:'numeric',place:'Le code (3 chiffres)…',cons:'Trouve le code secret grâce aux essais déjà faits. Tu as 3 tentatives.',
 gen:()=>{ const {cl,cand}=genCadenas(), ok=cand.map(c=>c.join(''));
  return {q:`<p>Trois chiffres <b>tous différents</b>. Chaque ligne est un essai et ce qu’il a donné :</p>${cl.map(([g,f])=>`<div class="rang"><span style="font:700 1.5rem ui-monospace,monospace;letter-spacing:.3em">${g.join('')}</span><b style="font-weight:600">${dit(f)}</b></div>`).join('')}<p style="margin-top:8px">🟢 = bon chiffre à la bonne place · 🟡 = bon chiffre, mauvaise place</p>`,ok,v:ok[0],rep:ok.join(' ou ')}; }});

/* ---------- 8. Le chemin des flèches ---------- */
const FL=['↑','→','↓','←'], DXY=[[0,-1],[1,0],[0,1],[-1,0]];
const jFle=Q({ico:'🧭',nom:'Le chemin des flèches',txt:'Suis les flèches de tête et trouve la case d’arrivée',n:6,duree:30000,col:5,style:'max-width:min(420px,60dvh);margin:auto;gap:6px',bst:'min-height:0;aspect-ratio:1;padding:0;font-size:1.6rem',
 gen:e=>{ const L=5+e.i; let ch=null;
  for(let k=0;k<400&&!ch;k++){ const p=[hasard(25)]; let ok=true; for(let s=0;s<L&&ok;s++){ const q=p.at(-1), x=q%5, y=(q/5)|0, l=[0,1,2,3].filter(d=>{ const nx=x+DXY[d][0], ny=y+DXY[d][1]; return nx>=0&&nx<5&&ny>=0&&ny<5&&!p.includes(ny*5+nx); }); if(!l.length){ ok=false; break; } const d=pif(l); p.push((y+DXY[d][1])*5+x+DXY[d][0]); } if(ok) ch=p; }
  const dir=Array.from({length:25},(_,q)=>{ const x=q%5, y=(q/5)|0; return pif([0,1,2,3].filter(d=>{ const nx=x+DXY[d][0], ny=y+DXY[d][1]; return nx>=0&&nx<5&&ny>=0&&ny<5; })); });
  for(let s=0;s<L;s++){ const a=ch[s], b=ch[s+1]; dir[a]=[0,1,2,3].find(d=>(a%5)+DXY[d][0]===b%5&&((a/5)|0)+DXY[d][1]===((b/5)|0)); }
  return {q:`<h2>Pars de l’étoile ⭐ et fais <b style="color:var(--j)">${L}</b> déplacements en suivant les flèches. Où arrives-tu ?</h2>`,c:dir.map((d,q)=>q===ch[0]?`<span style="color:var(--j)">⭐</span><br><b>${FL[d]}</b>`:`<b>${FL[d]}</b>`),b:ch[L],x:`L’arrivée est la case en vert (${L} déplacements depuis l’étoile).`}; }});

/* ---------- 9. Anges et menteurs ---------- */
const PERSOS=[['🧙','Ombeline'],['🧝','Gaspard'],['🧛','Mirza'],['🧚','Tobias'],['🧞','Ysé'],['🤠','Lazare'],['🦸','Nell'],['🧜','Barnabé']];
const phrases=(s,v)=>{ const n=v.filter(x=>!x).length, o=[0,1,2].filter(i=>i!==s); return [
  ...o.map(x=>({t:'lie',o:x})),...o.map(x=>({t:'vrai',o:x})),...o.map(x=>({t:'pareil',o:x})),...o.map(x=>({t:'diff',o:x})),{t:'nb',k:0},{t:'nb',k:1},{t:'nb',k:2},{t:'nb',k:3},{t:'unment'},{t:'moi'}]; };
const vrai=(p,s,v)=>{ const n=v.filter(x=>!x).length; return p.t==='lie'?!v[p.o]:p.t==='vrai'?v[p.o]:p.t==='pareil'?v[p.o]===v[s]:p.t==='diff'?v[p.o]!==v[s]:p.t==='nb'?n===p.k:p.t==='unment'?n>=1:!v[s]; };
const jMen=Q({ico:'😇',nom:'Anges et menteurs',txt:'Les anges disent vrai, les menteurs mentent : qui est qui ?',n:6,duree:50000,une:1,
 gen:()=>{ const P3=melange(PERSOS).slice(0,3), V=[...Array(8).keys()].map(k=>[k&1,k&2,k&4].map(Boolean));
  for(let t=0;t<500;t++){ const v=pif(V), st=[0,1,2].map(s=>pif(phrases(s,v).filter(p=>p.t!=='moi'&&vrai(p,s,v)===v[s])));
   const ok=V.filter(w=>st.every((p,s)=>vrai(p,s,w)===w[s])); if(ok.length!==1) continue;
   const dire=(p,s)=>p.t==='lie'?`${P3[p.o][1]} est un menteur.`:p.t==='vrai'?`${P3[p.o][1]} dit toujours la vérité.`:p.t==='pareil'?`${P3[p.o][1]} et moi, on est dans le même camp.`:p.t==='diff'?`${P3[p.o][1]} et moi, on n’est pas dans le même camp.`:p.t==='nb'?`Parmi nous trois, il y a exactement ${p.k} menteur${p.k>1?'s':''}.`:'Au moins l’un de nous trois ment.';
   const txtV=w=>w.map((x,i)=>`${x?'😇':'😈'} ${P3[i][1]}`).join(' · ');
   return melQ(`<p>Les anges 😇 disent toujours la vérité, les menteurs 😈 mentent toujours. Lis les trois phrases et trouve qui est qui !</p>${st.map((p,s)=>`<div class="rang"><span style="font-size:1.6rem">${P3[s][0]}</span><b style="font-weight:600;text-align:right">${P3[s][1]} : « ${dire(p,s)} »</b></div>`).join('')}`,txtV(v),melange(V.filter(w=>w.join()!==v.join())).slice(0,3).map(txtV),{x:txtV(v)}); }
  return melQ('<p>Personne ne parle aujourd’hui…</p>','😇 😇 😇',['😈 😈 😈','😇 😈 😇','😈 😇 😈'],{x:'Tout le monde dit vrai.'}); }});

/* ---------- 10. L'énigme en équipe (coopération) ---------- */
const ANX=['🐱 le chat','🐶 le chien','🐰 le lapin','🐢 la tortue','🐹 le hamster','🦜 le perroquet'], COLX=['rouge','bleu','vert','jaune','violet','orange'];
const PERM3=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
const jEqu={ico:'🤝',nom:'L’énigme en équipe',txt:'Chacun a des indices secrets : mettez-les en commun 💬 pour résoudre l’énigme',
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); const g=melange(PRENOMS).slice(0,3), an=melange(ANX).slice(0,3), co=melange(COLX).slice(0,3), P=pif(PERM3), C=pif(PERM3);
  const tous3=[]; for(const p of PERM3) for(const c of PERM3) tous3.push([p,c]);
  const pool=[]; for(let x=0;x<3;x++) for(let k=0;k<3;k++){ pool.push(P[x]===k?{t:'a',x,k}:{t:'na',x,k}); if(C[x]!==k) pool.push({t:'nc',x,k}); }
  for(let a=0;a<3;a++) for(let k=0;k<3;k++){ const x=P.indexOf(a); pool.push(C[x]===k?{t:'l',a,k}:{t:'nl',a,k}); }
  const ev=(cl,[p,c])=>cl.t==='a'?p[cl.x]===cl.k:cl.t==='na'?p[cl.x]!==cl.k:cl.t==='nc'?c[cl.x]!==cl.k:cl.t==='l'?c[p.indexOf(cl.a)]===cl.k:c[p.indexOf(cl.a)]!==cl.k;
  const sols=l=>tous3.filter(s=>l.every(cl=>ev(cl,s)));
  let l=[]; const m=melange(pool.filter(c=>c.t!=='a'||proba(.35))); for(const c of m){ if(sols(l).length===1) break; if(sols([...l,c]).length<sols(l).length) l.push(c); }
  for(const c of melange(l)) if(l.length>3){ const z=l.filter(y=>y!==c); if(sols(z).length===1) l=z; }
  const dire=cl=>cl.t==='a'?`${g[cl.x]} a ${an[cl.k]}.`:cl.t==='na'?`${g[cl.x]} n’a pas ${an[cl.k]}.`:cl.t==='nc'?`${g[cl.x]} n’aime pas le ${co[cl.k]}.`:cl.t==='l'?`La personne qui a ${an[cl.a]} aime le ${co[cl.k]}.`:`La personne qui a ${an[cl.a]} n’aime pas le ${co[cl.k]}.`;
  const qa=hasard(3), x=P.indexOf(qa), q=actifs();
  e.c={g,an,co,P,C,qa,b:x*3+C[x],ind:l.map(dire),qui:{}}; melange(l.map((_,k)=>k)).forEach((k,j)=>{ const p=q[j%q.length]; (e.c.qui[p]??=[]).push(k); });
  if(q.length>l.length) q.slice(l.length).forEach((p,j)=>{ (e.c.qui[p]??=[]).push(j%l.length); });
  e.r={}; phase('enq',150000); },
 action(e,p,a){ if(S.p!=='enq'||e.r[p]!==undefined||!Number.isInteger(a.c)||a.c<0||a.c>8) return; e.r[p]=a.c; if(tous(e.r)) this.res(e); },
 res(e){ const n=Array(9).fill(0); for(const p in e.r) n[e.r[p]]++; const max=Math.max(...n); e.ok=n[e.c.b]===max&&n.filter(x=>x===max).length===1&&max>0;
  for(const p of actifs()){ if(e.ok) gagner(p,60); if(e.r[p]===e.c.b) gagner(p,30); } phase('res',9000); },
 fin(e){ if(S.p==='enq') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
 vue(e){ const {g,an,co,P,C,qa,b,ind,qui}=e.c, r=S.p==='res', m=e.r[moi], mes=(qui[moi]||[]).map(k=>ind[k]);
  const opts=[...Array(9).keys()].map(k=>`${g[(k/3)|0]}<br><small>aime le ${co[k%3]}</small>${r||m!==undefined?`<br><small>${S.ordre.filter(p=>e.r[p]===k).map(nom).join(', ')}</small>`:''}`);
  return {a:`<p class="centre">Énigme ${e.i+1} sur 3 · ${g.join(', ')} ont chacun un animal (${an.join(', ')}) et une couleur préférée (${co.join(', ')}), tous différents.</p>
   <div class="carte"><h2 class="centre">Qui a ${an[qa]} ? Et quelle est sa couleur préférée ?</h2>${r?'':`<p class="centre" style="margin:6px 0">🔒 Tes indices secrets (les autres en ont d’autres : partagez-les dans la messagerie 💬)</p>${mes.map(t=>`<p style="color:var(--t)">• ${t}</p>`).join('')||'<p>Tu n’as pas d’indice : écoute les autres !</p>'}`}</div>`,
   b:grille(3,opts.map((t,k)=>`<button ${r||m!==undefined?'disabled style="opacity:1;min-height:60px;padding:6px"':`data-a='{"c":${k}}' style="min-height:60px;padding:6px"`} class="${r&&k===b?'bon':m===k?(r?'faux':'sel'):''}">${t}</button>`)),
   d:r?`<div class="carte centre"><h2>${e.ok?'🎉 L’équipe a trouvé !':'😵 L’équipe s’est plantée…'}</h2>${[0,1,2].map(x=>`<p>${g[x]} : ${an[P[x]]}, ${co[C[x]]}</p>`).join('')}<p style="margin-top:6px">Tous les indices : ${ind.join(' ')}</p></div>`:m!==undefined?att(e.r):'<p class="centre">Votez quand l’équipe est d’accord : la réponse la plus votée compte pour tous.</p>'}; }};

/* ---------- 11. La suite cachée ---------- */
const jSui=Q({ico:'🔣',nom:'La suite cachée',txt:'Lettres, symboles, initiales : qu’est-ce qui vient après ?',n:8,duree:22000,cons:'Trouve la logique et choisis ce qui vient ensuite.',
 debut(e){ e.q=tirerNeuf('B7SUITE',SUITE.length,8); },
 gen:e=>{ const s=SUITE[e.q[e.i]]; return melQ(`<div class="gros" style="font-size:2.3rem">${s[0]}</div>`,s[1],s[2],{x:s[3]}); }});

/* ---------- 12. Questions pièges (premier qui trouve) ---------- */
const jTor=Q({ico:'🪤',nom:'Questions pièges',txt:'Réfléchis avant de toucher : le premier juste rafle tout',n:8,duree:25000,buzz:1,une:1,pause:5500,cons:'Le premier qui trouve gagne 100 points. Une erreur et tu es bloqué jusqu’à la question suivante !',
 debut(e){ e.q=tirerNeuf('B7TORDU',TORDU.length,8); },
 gen:e=>{ const t=TORDU[e.q[e.i]]; return melQ(`<h2>${t[0]}</h2>`,t[1],t[2],{x:t[3]}); }});

/* ---------- 13. La fausse pièce ---------- */
const jPie={ico:'🪙',nom:'La fausse pièce',txt:'9 pièces, une plus lourde : démasque-la en 2 pesées',
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.f=hasard(9); e.s={}; for(const p of actifs()) e.s[p]={g:Array(9).fill(0),h:[],c:-1,m:0}; e.r={}; phase('go',75000); },
 action(e,p,a){ const s=e.s[p]; if(S.p!=='go'||!s||s.c>=0) return;
  if(Number.isInteger(a.t)&&a.t>=0&&a.t<9){ if(s.m) return this.action(e,p,{c:a.t}); s.g[a.t]=(s.g[a.t]+1)%3; }
  else if(a.m===0||a.m===1) s.m=a.m;
  else if(a.pese===1){ const l=[...Array(9).keys()].filter(i=>s.g[i]===1), r=[...Array(9).keys()].filter(i=>s.g[i]===2); if(!l.length||l.length!==r.length||s.h.length>=3) return; s.h.push([l,r,l.includes(e.f)?'g':r.includes(e.f)?'d':'=']); s.g=Array(9).fill(0); }
  else if(Number.isInteger(a.c)&&a.c>=0&&a.c<9){ s.c=a.c; e.r[p]=a.c===e.f?(s.h.length<=2?100:55):0; if(e.r[p]) gagner(p,e.r[p]); if(tous(e.r)) phase('res',6000); } },
 fin(e){ if(S.p==='go') phase('res',6000); else if(++e.i<3) this.tour(e); else terminer(); },
 vue(e){ const s=e.s[moi], r=S.p==='res', num=i=>`<b>${i+1}</b>`, hist=h=>h.map(([l,d,x])=>`<div class="rang"><span>${l.map(i=>i+1).join(' ')} ⚖️ ${d.map(i=>i+1).join(' ')}</span><b>${x==='g'?'⬇️ la gauche est plus lourde':x==='d'?'⬇️ la droite est plus lourde':'⚖️ équilibre'}</b></div>`).join('');
  const tete=`<p class="centre">Manche ${e.i+1} sur 3 · 100 points en 2 pesées max, 55 en 3</p>`;
  if(r) return {a:tete+`<h2 class="centre">La fausse pièce était la n° ${e.f+1} 🪙</h2>`,b:S.ordre.filter(p=>e.s[p]).map(p=>rang(nom(p),`${e.s[p].h.length} pesée(s) · ${e.s[p].c<0?'pas de choix':'n° '+(e.s[p].c+1)} ${e.r[p]?'✅ +'+e.r[p]:'❌'}`)).join('')};
  if(!s) return {a:tete+'<h2 class="centre">Regarde les autres chercher…</h2>'};
  if(s.c>=0) return {a:tete+`<h2 class="centre">Tu as désigné la n° ${s.c+1}</h2>`+att(e.r),b:hist(s.h)};
  const l=s.g.filter(x=>x===1).length, d=s.g.filter(x=>x===2).length, peut=l&&l===d&&s.h.length<3;
  return {a:tete+`<div class="carte centre"><p>${s.m?'👉 Touche la pièce que tu accuses':'Touche une pièce : 1 fois = plateau gauche 🟦, 2 fois = plateau droit 🟨, 3 fois = retirée'}</p><p style="margin-top:6px">🟦 ${l} pièce(s) · 🟨 ${d} pièce(s) · pesées : ${s.h.length}/3</p></div>`,
   b:grille(3,s.g.map((x,i)=>B({t:i},`${s.m?'🪙':x===1?'🟦':x===2?'🟨':'🪙'} ${num(i)}`,s.m?'':x===1?'sel':x===2?'pri':'')),'max-width:420px;margin:auto'),
   c:`<div class="choix">${B({pese:1},'⚖️ Peser','',!peut)}${B({m:s.m?0:1},s.m?'↩️ Revenir aux pesées':'👉 Désigner la fausse',s.m?'':'pri')}</div>`,d:hist(s.h)}; }};

/* ---------- 14. Le suspect ---------- */
const SUSPQ=[['Le suspect porte-t-il un chapeau ?',s=>s.t[0]],['Le suspect porte-t-il des lunettes ?',s=>s.t[1]],['Le suspect porte-t-il une écharpe ?',s=>s.t[2]],['Le suspect sourit-il ?',s=>s.t[3]],
 ['Son prénom a-t-il 4 lettres ou moins ?',s=>s.n.length<=4],['Son prénom finit-il par une voyelle ?',s=>/[aeiouy]$/.test(norme(s.n))],['Son prénom commence-t-il par une lettre de A à H ?',s=>/^[a-h]/.test(norme(s.n))]];
const NOMS16=['Abel','Bianca','Cyril','Dalia','Elio','Fanny','Gaël','Hugo','Inès','Jules','Kenza','Léon','Maya','Nino','Olga','Paco'];
const jSus={ico:'🕵️',nom:'Le suspect',txt:'Chacun son tour : une question ou une accusation',
 init(e){ e.i=0; this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); const nm=melange(NOMS16); e.sus=[...Array(16).keys()].map(k=>({n:nm[k],t:[k&1,k&2,k&4,k&8].map(Boolean)})); e.x=hasard(16); e.o=melange(actifs()); e.t=0; e.h=[]; e.out=[]; e.der=null; e.gag=null; e.nt=0; this.prop(e); phase('tour',30000); },
 prop(e){ const l=[...Array(SUSPQ.length).keys()].filter(q=>!e.h.some(h=>h[0]===q)); e.pr=melange(l).slice(0,2); },
 cand(e){ return [...Array(16).keys()].filter(k=>e.h.every(([q,v])=>!!SUSPQ[q][1](e.sus[k])===v)); },
 suite(e){ if(++e.nt>40) return phase('res',7000); for(let k=0;k<e.o.length;k++){ e.t=(e.t+1)%e.o.length; const p=e.o[e.t]; if(pres(p)&&!e.out.includes(p)) break; }
  if(e.o.every(p=>!pres(p)||e.out.includes(p))) return phase('res',7000); this.prop(e); phase('tour',30000); },
 action(e,p,a){ if(S.p!=='tour'||p!==e.o[e.t]) return;
  if(Number.isInteger(a.q)&&e.pr.includes(a.q)){ const v=!!SUSPQ[a.q][1](e.sus[e.x]); e.h.push([a.q,v,p]); e.der=null; this.suite(e); }
  else if(Number.isInteger(a.acc)&&a.acc>=0&&a.acc<16){ if(a.acc===e.x){ e.gag=p; gagner(p,Math.max(30,110-10*e.h.length)); for(const q of e.o) if(q!==p&&!e.out.includes(q)) gagner(q,10); phase('res',7000); } else { e.out.push(p); e.der=[p,a.acc]; this.suite(e); } } },
 fin(e){ if(S.p==='tour'){ const p=e.o[e.t]; if(e.pr.length) this.action(e,p,{q:e.pr[0]}); else this.suite(e); } else if(++e.i<3) this.tour(e); else terminer(); },
 vue(e){ const r=S.p==='res', p=e.o[e.t], a=p===moi&&!r, c=this.cand(e);
  const carte=k=>{ const s=e.sus[k], off=!r&&!c.includes(k); return `<button ${a&&!off?`data-a='{"acc":${k}}'`:'disabled'} class="${r&&k===e.x?'bon':''}" style="min-height:0;padding:6px 2px;${off?'opacity:.25':'opacity:1'}"><span style="font-size:1.5rem">${s.t[3]?'😄':'😐'}</span><br><small>${s.t[0]?'🎩':''}${s.t[1]?'👓':''}${s.t[2]?'🧣':''}&nbsp;</small><br><small>${esc(s.n)}</small></button>`; };
  return {a:`<p class="centre">Manche ${e.i+1} sur 3</p><h2 class="centre">${r?(e.gag?`🏆 ${nom(e.gag)} a démasqué ${esc(e.sus[e.x].n)} !`:`Personne n’a trouvé : c’était ${esc(e.sus[e.x].n)}`):a?'À toi : pose une des deux questions, ou touche un suspect pour l’accuser (si tu te trompes, tu es éliminé)':`${nom(p)} réfléchit…`}</h2>${e.der?`<p class="centre">❌ ${nom(e.der[0])} a accusé ${esc(e.sus[e.der[1]].n)} à tort : éliminé de la manche !</p>`:''}`,
   b:a?`<div class="choix" style="grid-template-columns:1fr">${e.pr.map(q=>B({q},'❔ '+SUSPQ[q][0])).join('')||'<p class="centre">Plus de questions : il faut accuser !</p>'}</div>`:'',
   c:grille(4,[...Array(16).keys()].map(carte),'gap:6px'),
   d:e.h.map(([q,v,j])=>rang(`${nom(j)} : ${SUSPQ[q][0]}`,v?'✅ Oui':'❌ Non')).join('')+(e.out.length?`<p class="centre">Éliminés : ${e.out.map(nom).join(', ')}</p>`:'')}; }};

/* ---------- 15. La pyramide ---------- */
const VEC=[[1,0,0,0],[0,1,0,0],[0,0,1,0],[0,0,0,1],[1,1,0,0],[0,1,1,0],[0,0,1,1],[1,2,1,0],[0,1,2,1],[1,3,3,1]];
const KIDS={4:[0,1],5:[1,2],6:[2,3],7:[4,5],8:[5,6],9:[7,8]};
const rangM=l=>{ const m=l.map(v=>[...v]); let r=0; for(let c=0;c<4&&r<m.length;c++){ const p=m.findIndex((v,i)=>i>=r&&Math.abs(v[c])>1e-9); if(p<0) continue; [m[r],m[p]]=[m[p],m[r]]; for(let i=0;i<m.length;i++) if(i!==r){ const f=m[i][c]/m[r][c]; for(let k=0;k<4;k++) m[i][k]-=f*m[r][k]; } r++; } return r; };
const trivial=(R,t)=>{ if(KIDS[t]&&KIDS[t].every(k=>R.includes(k))) return true; return Object.entries(KIDS).some(([p,[a,b]])=>R.includes(+p)&&(t===a&&R.includes(b)||t===b&&R.includes(a))); };
const pyr=(v,R,t)=>`<div style="display:grid;gap:6px;justify-items:center">${[[9],[7,8],[4,5,6],[0,1,2,3]].map(l=>`<div style="display:flex;gap:6px">${l.map(i=>`<span style="display:inline-grid;place-items:center;width:62px;height:46px;border-radius:10px;font-weight:750;font-size:1.25rem;${i===t?'background:var(--j);color:#2b2100':'background:var(--c2)'}">${R.includes(i)?v[i]:i===t?'?':''}</span>`).join('')}</div>`).join('')}</div>`;
const jPyr=T({ico:'🔺',nom:'La pyramide',txt:'Chaque brique = la somme des deux du dessous',n:5,duree:60000,essais:3,cache:1,mode:'numeric',place:'Le nombre « ? »…',cons:'Trois tentatives. Plus tu trouves vite, plus tu gagnes.',
 gen:e=>{ for(let k=0;k<2000;k++){ const b=Array.from({length:4},()=>1+hasard(5+3*e.i)), v=[...b,b[0]+b[1],b[1]+b[2],b[2]+b[3]]; v.push(v[4]+v[5],v[5]+v[6]); v.push(v[7]+v[8]);
   const R=melange([...Array(10).keys()]).slice(0,4+(e.i>2?0:hasard(2))), cand=[...Array(10).keys()].filter(i=>!R.includes(i)), t=pif(cand);
   if(rangM(R.map(i=>VEC[i]))!==rangM([...R,t].map(i=>VEC[i]))) continue; if(e.i>=1&&trivial(R,t)) continue; if(e.i===0&&!trivial(R,t)&&k<1500) continue;
   const vis=[...R]; return {q:`${pyr(v,vis,t)}<p style="margin-top:8px">Chaque brique vaut la somme des deux briques juste en dessous. Trouve « ? ».</p>`,ok:[String(v[t])],v:String(v[t]),rep:String(v[t]),x:pyr(v,[...Array(10).keys()],-1)}; }
  return {q:pyr([1,2,3,4,3,5,7,8,12,20],[0,1,2,3],9),ok:['20'],v:'20',rep:'20'}; }});

/* ---------- 16. Casse-tête des âges ---------- */
const jAge=Q({ico:'🎂',nom:'Casse-tête des âges',txt:'Âges, pattes et années : fais le calcul',n:7,duree:40000,col:4,cons:'Fais le calcul et choisis la bonne réponse : la vitesse rapporte des points.',
 gen:e=>{ const [a,b]=melange(PRENOMS), k=(e.ks??=melange([0,1,2,3,4,5]))[e.i%6]; let q, v;
  if(k===0){ const t=3+hasard(8), f=2+hasard(3); q=`${a} a ${f} fois l’âge de ${b}. À eux deux, ils ont ${t*(f+1)} ans. Quel âge a ${b} ?`; v=t; }
  else if(k===1){ const n=2+hasard(8), m=1+hasard(6); v=n+2*m; q=`Dans ${n} ans, ${a} aura le double de son âge d’il y a ${m} ans. Quel âge a ${a} aujourd’hui ?`; }
  else if(k===2){ const z=4+hasard(10), d=1+hasard(6), x=1+hasard(6); v=z; q=`${a} a ${x} an${x>1?'s':''} de plus que ${b}. Dans ${d} ans, leurs deux âges additionnés feront ${2*z+x+2*d} ans. Quel âge a ${b} aujourd’hui ?`; }
  else if(k===3){ const x=3*(2+hasard(3)); v=2*x/3; q=`Mamie a 6 fois l’âge de ${a}, qui a ${x} ans. Dans combien d’années aura-t-elle seulement 4 fois son âge ?`; }
  else if(k===4){ const d=2+hasard(6), f=2+hasard(8); v=2*d+f; q=`Il y a ${d} ans, l’âge de ${a} était la moitié de son âge dans ${f} ans. Quel âge a ${a} aujourd’hui ?`; }
  else { const t=6+hasard(10), l=1+hasard(t-1); v=l; q=`Dans une ferme, il n’y a que des poules et des lapins. On compte ${t} têtes et ${2*t+2*l} pattes. Combien y a-t-il de lapins ?`; }
  return melQ(`<h2>${q}</h2>`,v,voisins(v,3,1),{x:`La réponse : ${v}.`}); }});

/* ---------- 17. Message codé ---------- */
const ALPHA='ABCDEFGHIJKLMNOPQRSTUVWXYZ', dec=(c,n)=>ALPHA[(ALPHA.indexOf(c)+n+26)%26];
const CODAGES=[['À l’envers',m=>[...m].reverse().join(''),'Le mot est écrit de droite à gauche.'],['Une lettre plus loin',m=>[...m].map(c=>dec(c,1)).join(''),'Chaque lettre est remplacée par la suivante (A→B, B→C… Z→A).'],
 ['Les numéros',m=>[...m].map(c=>ALPHA.indexOf(c)+1).join('-'),'A = 1, B = 2, C = 3… Z = 26.'],['Le miroir',m=>[...m].map(c=>ALPHA[25-ALPHA.indexOf(c)]).join(''),'A↔Z, B↔Y, C↔X… l’alphabet est retourné.'],
 ['Deux lettres avant',m=>[...m].map(c=>dec(c,-2)).join(''),'Chaque lettre est remplacée par celle qui est deux rangs avant (C→A, D→B… A→Y).'],['Trois plus loin',m=>[...m].map(c=>dec(c,3)).join(''),'Chaque lettre avance de trois rangs (A→D, B→E… X→A).']];
const jCod=T({ico:'🕶️',nom:'Message codé',txt:'Décode le mot secret, une méthode par manche',n:6,duree:55000,cache:1,place:'Le mot décodé…',cons:'Applique la méthode à l’envers et écris le mot en clair. Essais illimités.',
 debut(e){ e.q=tirerNeuf('B7CODE',MOTSC.length,6); },
 gen:e=>{ const m=MOTSC[e.q[e.i]], [t,f,x]=CODAGES[e.i%CODAGES.length]; return {q:`<p><b>${t}</b> : ${x}</p><div class="gros" style="font:800 ${e.i%6===2?'1.6rem':'2.3rem'} ui-monospace,monospace;letter-spacing:.12em;margin-top:8px">${f(m)}</div>`,ok:[nr(m)],v:m,rep:m}; }});

/* ---------- 18. La mise aux indices (enchères) ---------- */
const GAINS=[0,100,80,60,40,25];
const jMis={ico:'💸',nom:'La mise aux indices',txt:'Parie sur le nombre d’indices qu’il te faut, puis trouve le mot',
 init(e){ e.i=0; e.q=tirerNeuf('B7MISE',MISE.length,6); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.m={}; e.r={}; e.x={}; phase('mise',15000); },
 action(e,p,a){ if(S.p==='mise'&&e.m[p]===undefined&&Number.isInteger(a.m)&&a.m>=1&&a.m<=5){ e.m[p]=a.m; if(tous(e.m)) this.jeu(e); }
  else if(S.p==='jeu'&&e.r[p]===undefined&&typeof a.x==='string'){ const brut=a.x.replace(/\s+/g,' ').trim().slice(0,40); if(!nr(brut)) return; const w=MISE[e.q[e.i]]; e.x[p]=brut; e.r[p]=w[1].map(nr).includes(nr(brut))?GAINS[e.m[p]||5]:0; if(e.r[p]) gagner(p,e.r[p]); if(tous(e.r)) this.res(e); } },
 jeu(e){ for(const p of actifs()) e.m[p]??=5; phase('jeu',35000); },
 res(e){ const ok=Object.keys(e.r).filter(p=>e.r[p]); if(ok.length){ const min=Math.min(...ok.map(p=>e.m[p])); e.best=ok.filter(p=>e.m[p]===min); for(const p of e.best) gagner(p,25); } else e.best=[]; phase('res',6500); },
 fin(e){ if(S.p==='mise') this.jeu(e); else if(S.p==='jeu') this.res(e); else if(++e.i<6) this.tour(e); else terminer(); },
 vue(e){ const w=MISE[e.q[e.i]], t=`<p class="centre">Mot ${e.i+1} sur 6</p>`;
  if(S.p==='mise') return {a:t+`<div class="carte centre"><h2>Combien d’indices te faut-il pour trouver le mot ?</h2><p>Moins tu en demandes, plus tu gagnes… mais tu n’as qu’un seul essai !</p></div>`,
   b:e.m[moi]!==undefined?`<h2 class="centre">Tu as misé sur ${+e.m[moi]} indice(s)</h2>`+att(e.m):`<div class="notes">${[1,2,3,4,5].map(n=>B({m:n},`${n}<br><small>${GAINS[n]} pts</small>`)).join('')}</div>`};
  const n=S.p==='res'?5:(e.m[moi]||5);
  return {a:t+`<div class="carte centre"><p>${S.p==='res'?'Tous les indices':`Tes ${n} indice(s)`}</p><h2 style="margin-top:6px">${w[2].slice(0,n).map(esc).join(' · ')}</h2></div>`,
   b:S.p==='res'?`<h2 class="centre">C’était : ${esc(w[0])}</h2>`:e.r[moi]!==undefined?`<h2 class="centre">${e.r[moi]?'✅ Bien joué !':'❌ Raté…'}</h2>`+att(e.r):saisie('Ton unique essai…'),
   d:S.p==='res'?S.ordre.filter(p=>e.m[p]!==undefined).map(p=>rang(`${nom(p)} (${+e.m[p]} ind.) : ${esc(e.x[p]||'—')}`,e.r[p]?`✅ +${e.r[p]+(e.best.includes(p)?25:0)}`:'❌')).join(''):''}; }};

/* ---------- 19. Logique implacable (élimination) ---------- */
const BETES=[['zorgles','zorgle'],['plimbs','plimb'],['frouchs','frouch'],['bidulons','bidulon'],['gloups','gloup'],['tralis','trali'],['moufleux','moufleux'],['crabouilles','crabouille']];
const ADJ=[['violets','violet'],['poilus','poilu'],['farceurs','farceur'],['bavards','bavard'],['gourmands','gourmand'],['frileux','frileux'],['ronchons','ronchon'],['rayés','rayé']];
const NOMSX=['Bip','Zouzou','Kroc','Pimpin','Tagada','Bidou','Flip','Gribouille'];
const EVTS=[['siffle','a sifflé','n’a pas sifflé'],['éternue','a éternué','n’a pas éternué'],['chante','a chanté','n’a pas chanté'],['danse','a dansé','n’a pas dansé']];
const CONSQ=[['la porte s’ouvre','La porte s’est ouverte.','La porte est restée fermée.'],['il pleut des bonbons','Il a plu des bonbons.','Il n’a pas plu de bonbons.'],['la lampe clignote','La lampe a clignoté.','La lampe n’a pas clignoté.'],['le chat se cache','Le chat s’est caché.','Le chat ne s’est pas caché.']];
const auj=t=>'Aujourd’hui, '+t.charAt(0).toLowerCase()+t.slice(1);
const SYL=[ // [prémisses, conclusion, réponse 0 vrai / 1 faux / 2 on ne sait pas]
 (A,B,X)=>[[`Tous les ${A[0]} sont ${B[0]}.`,`${X} est un ${A[1]}.`],`${X} est ${B[1]}.`,0],
 (A,B,X)=>[[`Tous les ${A[0]} sont ${B[0]}.`,`${X} est ${B[1]}.`],`${X} est un ${A[1]}.`,2],
 (A,B,X)=>[[`Aucun ${A[1]} n’est ${B[1]}.`,`${X} est un ${A[1]}.`],`${X} est ${B[1]}.`,1],
 (A,B,X)=>[[`Tous les ${A[0]} sont ${B[0]}.`,`${X} n’est pas ${B[1]}.`],`${X} est un ${A[1]}.`,1],
 (A,B,X)=>[[`Tous les ${A[0]} sont ${B[0]}.`,`${X} n’est pas ${B[1]}.`],`${X} n’est pas un ${A[1]}.`,0],
 (A,B,X)=>[[`Tous les ${A[0]} sont ${B[0]}.`,`${X} n’est pas un ${A[1]}.`],`${X} n’est pas ${B[1]}.`,2],
 (A,B,X)=>[[`Certains ${A[0]} sont ${B[0]}.`,`${X} est un ${A[1]}.`],`${X} est ${B[1]}.`,2],
 (A,B,X,C)=>[[`Tous les ${A[0]} sont des ${C[0]}.`,`Tous les ${C[0]} sont ${B[0]}.`],`Tous les ${A[0]} sont ${B[0]}.`,0],
 (A,B,X,C)=>[[`Tous les ${A[0]} sont ${B[0]}.`,`Tous les ${C[0]} sont ${B[0]}.`],`Tous les ${A[0]} sont des ${C[0]}.`,2],
 (A,B,X,C)=>[[`Aucun ${A[1]} n’est ${B[1]}.`,`Tous les ${C[0]} sont des ${A[0]}.`],`Aucun ${C[1]} n’est ${B[1]}.`,0],
 (A,B,X,C,E,K)=>[[`Chaque fois que ${X} ${E[0]}, ${K[0]}.`,auj(K[2])],auj(`${X} ${E[2]}.`),0],
 (A,B,X,C,E,K)=>[[`Chaque fois que ${X} ${E[0]}, ${K[0]}.`,auj(K[1])],auj(`${X} ${E[1]}.`),2],
 (A,B,X,C,E,K)=>[[`Chaque fois que ${X} ${E[0]}, ${K[0]}.`,auj(`${X} ${E[2]}.`)],auj(K[2]),2],
 (A,B,X,C,E,K)=>[[`Chaque fois que ${X} ${E[0]}, ${K[0]}.`,auj(`${X} ${E[1]}.`)],auj(K[1]),0],
 (A,B,X,C,E,K,B2)=>[[`Tous les ${A[0]} sont ${B[0]}.`,`Aucun ${B[1]} n’est ${B2[1]}.`,`${X} est un ${A[1]}.`],`${X} est ${B2[1]}.`,1],
 (A,B,X)=>[[`Seuls les ${A[0]} sont ${B[0]}.`,`${X} est ${B[1]}.`],`${X} est un ${A[1]}.`,0],
 (A,B,X)=>[[`Seuls les ${A[0]} sont ${B[0]}.`,`${X} est un ${A[1]}.`],`${X} est ${B[1]}.`,2],
 (A,B,X)=>[[`Aucun ${A[1]} n’est ${B[1]}.`,`${X} est ${B[1]}.`],`${X} n’est pas un ${A[1]}.`,0]
];
const REPS=['✅ Vrai, forcément','❌ Faux, forcément','🤷 On ne peut pas savoir'];
const jSyl={ico:'🧩',nom:'Logique implacable',txt:'Vrai, faux ou impossible à savoir ? Une erreur et tu sors',
 init(e){ e.i=0; e.v=actifs(); e.tir=melange([...Array(SYL.length).keys()]); this.tour(e); },
 tour(e){ e.v=e.v.filter(pres); if(e.v.length<1||actifs().length<2) return terminer(); const [A,C]=melange(BETES), [B,B2]=melange(ADJ);
  const [pr,co,b]=SYL[e.tir[e.i%e.tir.length]](A,B,pif(NOMSX),C,pif(EVTS),pif(CONSQ),B2); e.c={pr,co,b}; e.r={}; phase('q',22000); },
 action(e,p,a){ if(S.p!=='q'||!e.v.includes(p)||e.r[p]!==undefined||![0,1,2].includes(a.c)) return; e.r[p]=a.c; if(e.v.every(i=>e.r[i]!==undefined||!pres(i))) this.res(e); },
 res(e){ const ok=e.v.filter(i=>e.r[i]===e.c.b); e.mort=ok.length?e.v.filter(i=>!ok.includes(i)):[]; if(ok.length) e.v=ok; for(const i of e.v) gagner(i,15); phase('res',5000); },
 fin(e){ if(S.p==='q') return this.res(e); if(e.v.length<=1||++e.i>=12){ for(const i of e.v) gagner(i,e.v.length===1?80:40); return terminer(); } this.tour(e); },
 vue(e){ const r=S.p==='res', m=e.r[moi], dedans=e.v.includes(moi)||r&&e.mort.includes(moi);
  return {a:`<p class="centre">Question ${e.i+1} · encore ${e.v.length} en lice</p><div class="carte"><p>On sait que :</p>${e.c.pr.map(t=>`<p style="color:var(--t);font-size:1.1rem">• ${t}</p>`).join('')}<p style="margin-top:8px">Cette phrase est-elle vraie, fausse, ou impossible à savoir ?</p><h2>« ${e.c.co} »</h2></div>`,
   b:`<div class="choix" style="grid-template-columns:1fr">${REPS.map((t,i)=>B({c:i},t,r&&i===e.c.b?'bon':m===i?(r?'faux':'sel'):'',r||m!==undefined||!e.v.includes(moi),'min-height:56px')).join('')}</div>`,
   d:r?`<h2 class="centre">${e.mort.length?'💀 Sortis : '+e.mort.map(nom).join(', '):'Personne ne sort cette fois !'}</h2>`:!dedans?'<h2 class="centre">💀 Tu es éliminé, regarde les autres</h2>':m!==undefined?att(e.r,e.v):''}; }};

/* ---------- 20. La réponse bidon (bluff) ---------- */
// [énigme tordue, vraie réponse] : des énigmes qu'on devine rarement, pour que les fausses réponses piègent
const BLF=[
 ['Un homme habite au 10e étage. Le matin, il descend en ascenseur. Le soir, il s’arrête au 7e et finit à pied, sauf les jours de pluie. Pourquoi ?','Il est trop petit : il n’atteint le bouton 10 qu’avec son parapluie'],
 ['Un homme entre dans un café et demande un verre d’eau. Le serveur pousse un énorme cri. L’homme le remercie et repart. Pourquoi ?','Il avait le hoquet, la peur l’a guéri'],
 ['Une fille tombe d’une échelle de 10 mètres et ne se fait aucun mal. Comment ?','Elle était sur le premier barreau'],
 ['Un homme reste 8 jours sans dormir et n’est pas fatigué du tout. Comment ?','Il dort la nuit'],
 ['Un homme regarde par la fenêtre au 20e étage d’une tour. Il tombe par la fenêtre et ne se fait rien. Comment ?','Il est tombé vers l’intérieur de la pièce'],
 ['Un chien est attaché à une corde de 3 mètres. Pourtant, il attrape un os posé à 10 mètres. Comment ?','La corde n’est attachée à rien'],
 ['Un camion est coincé sous un pont : il est trop haut de 2 cm. Comment le libérer sans rien abîmer ?','On dégonfle un peu ses pneus'],
 ['Pourquoi un ours polaire ne mange-t-il jamais de manchots ?','Ils vivent aux deux pôles opposés'],
 ['Une maman a deux garçons nés le même jour de la même année, mais ce ne sont pas des jumeaux. Comment ?','Ce sont des triplés'],
 ['Un homme rentre à pied sous l’averse, sans parapluie ni capuche. Ses habits sont trempés, mais pas un seul de ses cheveux. Comment ?','Il est chauve'],
 ['Comment lâcher un œuf cru d’un mètre de haut sur du béton sans casser le béton ?','Facile : un œuf ne casse pas le béton'],
 ['Qu’est-ce qui est plus grand qu’une tour mais ne pèse rien du tout ?','Son ombre'],
 ['Un cavalier arrive au village vendredi, y reste trois jours et repart vendredi. Comment ?','Son cheval s’appelle Vendredi'],
 ['Un papa et son fils ont un accident de vélo. À l’hôpital, le meilleur chirurgien s’écrie : « Je ne peux pas l’opérer, c’est mon fils ! » Comment ?','Le chirurgien, c’est sa maman'],
 ['Pourquoi ne peut-on pas photographier un homme qui a une jambe de bois ?','Parce qu’il faut un appareil photo'],
 ['Qu’est-ce qu’on trouve une fois dans une minute, deux fois dans un moment, et jamais en cent ans ?','La lettre M'],
 ['La nuit, une voiture noire roule tous phares éteints. Un chat noir traverse et le conducteur l’évite sans problème. Comment ?','Il faisait jour'],
 ['Un homme saute d’un avion sans parachute et s’en sort sans une égratignure. Comment ?','L’avion était posé au sol'],
 ['Qu’est-ce qu’on peut attraper, mais jamais lancer ?','Un rhume'],
 ['Léa dit : « Avant-hier, j’avais 9 ans. L’année prochaine, j’aurai 12 ans. » Comment est-ce possible ?','On est le 1er janvier et elle est née un 31 décembre'],
 ['Un magicien parie qu’il peut rester 10 minutes sous l’eau sans respirer. Il gagne. Comment ?','Il tient un verre d’eau au-dessus de sa tête'],
 ['Où le jeudi arrive-t-il avant le mercredi ?','Dans le dictionnaire'],
 ['Qu’est-ce qui se trouve à la fin de tout ?','La lettre T'],
 ['Quel est le mois le plus court de l’année ?','Mai : il n’a que trois lettres'],
 ['Comment mettre une girafe dans un frigo en trois étapes ?','On ouvre le frigo, on met la girafe, on ferme'],
 ['Qu’est-ce qui monte quand la pluie descend ?','Les parapluies'],
 ['Quel est le comble pour un électricien ?','Ne pas être au courant'],
 ['Quel est le comble pour un jardinier ?','Raconter des salades'],
 ['Quel est le comble pour un boulanger ?','Être dans le pétrin'],
 ['Quel est le comble pour un cordonnier ?','Être mal chaussé'],
 ['Quel est le comble pour une couturière ?','Perdre le fil de la conversation'],
 ['Quel est le comble pour un prof de musique ?','Avoir de mauvaises notes'],
 ['Qu’est-ce qui a un cou, mais pas de tête, et porte parfois un bouchon ?','Une bouteille']
];
const BIDON_R=['Il est somnambule','Parce qu’il a peur du noir','C’était un rêve','Il a un frère jumeau','Grâce à un aimant géant','Il marche sur les mains','Parce que c’est mardi','Il tenait un ballon gonflé à l’hélium','Son chat l’a aidé','Il était en pyjama','Avoir un trou de mémoire','Une chaussette orpheline'];
const jBlu={ico:'🤥',nom:'La réponse bidon',txt:'Invente une fausse réponse à l’énigme et piège les autres',
 init(e){ e.i=0; e.q=tirerNeuf('B7BLF',BLF.length,3); this.tour(e); },
 tour(e){ if(actifs().length<2) return terminer(); e.r={}; e.err={}; e.o=[]; e.v={}; phase('ecrire',60000); },
 action(e,p,a){ const d=BLF[e.q[e.i]];
  if(S.p==='ecrire'&&e.r[p]===undefined&&typeof a.x==='string'){ const t=a.x.replace(/\s+/g,' ').trim().slice(0,70); if(!nr(t)) return; if(nr(t)===nr(d[1])){ if(!e.err[p]){ e.err[p]=1; gagner(p,20); } return; } e.r[p]=t; if(tous(e.r)) this.vote(e); }
  else if(S.p==='vote'&&e.v[p]===undefined&&Number.isInteger(a.c)&&a.c>=0&&a.c<e.o.length&&!e.o[a.c].a.includes(p)){ e.v[p]=a.c; if(actifs().every(i=>e.v[i]!==undefined||e.o.every(o=>o.a.includes(i)))) this.res(e); } },
 vote(e){ const d=BLF[e.q[e.i]], l=[{t:d[1],a:[]}]; for(const p of S.ordre) if(e.r[p]!==undefined){ const o=l.find((x,k)=>k&&nr(x.t)===nr(e.r[p])); if(o) o.a.push(p); else l.push({t:e.r[p],a:[p]}); } e.o=melange(l); phase('vote',30000); },
 res(e){ for(const p in e.v){ const o=e.o[e.v[p]]; if(!o) continue; if(!o.a.length) gagner(p,60); else for(const q of o.a) gagner(q,40); } phase('res',8000); },
 fin(e){ if(S.p==='ecrire') this.vote(e); else if(S.p==='vote') this.res(e); else if(++e.i<3) this.tour(e); else terminer(); },
 vue(e){ const d=BLF[e.q[e.i]], t=`<p class="centre">Énigme ${e.i+1} sur 3</p><div class="carte centre"><h2>${d[0]}</h2></div>`;
  if(S.p==='ecrire') return {a:t,b:e.r[moi]!==undefined?`<h2 class="centre">✅ Ta fausse réponse : ${esc(e.r[moi])}</h2>`+att(e.r):`<p class="centre">Écris une réponse <b>fausse mais crédible</b>. Ensuite, tout le monde cherche la vraie parmi les vôtres : chaque joueur piégé par la tienne te rapporte 40 points, trouver la vraie en rapporte 60.</p>${e.err[moi]?'<p class="centre" style="color:var(--v)">😏 Tu as trouvé la vraie réponse (+20) ! Invente maintenant une fausse.</p>':''}${saisie('Ta fausse réponse…',70)}`};
  const r=S.p==='res';
  return {a:t+(r?'':'<p class="centre">Une seule de ces réponses est la vraie. Laquelle ? (tu ne peux pas voter pour la tienne)</p>'),
   b:`<div class="choix" style="grid-template-columns:1fr">${e.o.map((o,i)=>{ const mien=o.a.includes(moi); return B({c:i},`${esc(o.t)}${r?`<br><small>${o.a.length?'✍️ '+o.a.map(nom).join(', '):'⭐ La vraie réponse'} · 🗳️ ${S.ordre.filter(p=>e.v[p]===i).map(nom).join(', ')||'personne'}</small>`:mien?'<br><small>(ta réponse)</small>':''}`,r&&!o.a.length?'bon':e.v[moi]===i?'sel':'',r||mien||e.v[moi]!==undefined,'min-height:56px'); }).join('')}</div>`,
   d:r?'':e.v[moi]!==undefined?att(e.v):''}; }};

Object.assign(JEUX,{b7devinette:jDev,b7expr:jExpr,b7charade:jChar,b7quisuis:jQsj,b7balance:jBal,b7signes:jSig,b7cadenas:jCad,b7fleches:jFle,b7menteurs:jMen,b7equipe:jEqu,
 b7suite:jSui,b7tordu:jTor,b7piece:jPie,b7suspect:jSus,b7pyramide:jPyr,b7ages:jAge,b7codes:jCod,b7mise:jMis,b7syllo:jSyl,b7bluff:jBlu});

/* ---------- Les cerveaux du robot ---------- */
const cerveauPiece=(e,c)=>{ const s=e.s?.[moi]; if(S.p!=='go'||!s||s.c>=0) return; if(s.m) return {m:0};
 const groupe=k=>[k*3,k*3+1,k*3+2]; let cible=null;
 if(s.h.length===0) cible=[[0,1,2],[3,4,5]];
 else if(s.h.length===1){ const g=s.h[0][2]==='g'?0:s.h[0][2]==='d'?1:2, l=groupe(g); cible=[[l[0]],[l[1]]]; }
 else { const g=s.h[0][2]==='g'?0:s.h[0][2]==='d'?1:2, l=groupe(g), x=s.h[1][2]==='g'?l[0]:s.h[1][2]==='d'?l[1]:l[2]; return {c:proba(.85)?x:hasard(9)}; }
 for(let i=0;i<9;i++){ const v=cible[0].includes(i)?1:cible[1].includes(i)?2:0; if(s.g[i]!==v) return {t:i}; } return {pese:1}; };
Object.assign(CERVEAU,{
 b7devinette:cerveauT(.6,9000,25000,()=>pif(['un chat','le vent','une lampe','le temps','un oeuf'])),
 b7expr:cerveauQ(.65,3000,9000),
 b7charade:cerveauQ(.7,7000,14000),
 b7quisuis(e,c,t){ if(S.p!=='q'||e.r[moi]!==undefined) return; c.a??=8000+hasard(16000); if(t>c.a) return {c:proba(.4+t/60000)?e.c.b:hasard(e.c.c.length)}; },
 b7balance:cerveauQ(.6,6000,12000),
 b7signes:cerveauQ(.55,6000,12000),
 b7cadenas:cerveauT(.6,25000,45000,()=>pif(CODES3).join(''),40000),
 b7fleches:cerveauQ(.6,6000,15000),
 b7menteurs:cerveauQ(.55,15000,25000),
 b7equipe(e,c,t){ if(S.p!=='enq'||e.r[moi]!==undefined) return; c.a??=20000+hasard(30000); if(t>c.a) return {c:proba(.7)?e.c.b:hasard(9)}; },
 b7suite:cerveauQ(.6,4000,10000),
 b7tordu(e,c,t){ if(S.p!=='q'||e.r[moi]!==undefined) return; c.a??=5000+hasard(12000); if(t>c.a) return {c:proba(.5)?e.c.b:hasard(e.c.c.length)}; },
 b7piece:cerveauPiece,
 b7suspect(e,c,t){ if(S.p!=='tour'||e.o[e.t]!==moi||t<2500) return; const l=JEUX.b7suspect.cand(e);
  if(l.length===1||l.length===2&&proba(.5)||!e.pr.length) return {acc:pif(l)};
  const coupe=q=>{ const n=l.filter(k=>SUSPQ[q][1](e.sus[k])).length; return Math.abs(n-l.length/2)+Math.random(); }; return {q:[...e.pr].sort((a,b)=>coupe(a)-coupe(b))[0]}; },
 b7pyramide:cerveauT(.65,12000,25000,()=>String(5+hasard(60)),25000),
 b7ages:cerveauQ(.55,10000,18000),
 b7codes:cerveauT(.65,10000,30000,()=>pif(MOTSC)),
 b7mise(e,c,t){ if(S.p==='mise'&&e.m[moi]===undefined) return {m:2+hasard(4)}; if(S.p!=='jeu'||e.r[moi]!==undefined) return; c.a??=5000+hasard(15000); if(t>c.a){ const w=MISE[e.q[e.i]]; return {x:proba(.35+.13*(e.m[moi]||5))?w[1][0]:pif(MISE)[1][0]}; } },
 b7syllo(e,c,t){ if(S.p!=='q'||!e.v.includes(moi)||e.r[moi]!==undefined) return; c.a??=5000+hasard(10000); if(t>c.a) return {c:proba(.75)?e.c.b:hasard(3)}; },
 b7bluff(e,c,t){ if(S.p==='ecrire'&&e.r[moi]===undefined&&t>(c.a??=6000+hasard(15000))) return {x:pif(BIDON_R)};
  if(S.p==='vote'&&e.v[moi]===undefined&&t>(c.b??=5000+hasard(10000))){ const l=e.o.map((o,i)=>i).filter(i=>!e.o[i].a.includes(moi)); if(!l.length) return; const vraie=e.o.findIndex(o=>!o.a.length); return {c:proba(.5)&&vraie>=0?vraie:pif(l)}; } }
});
})();
