'use strict';
/* Personnaliser l'appli : couleurs (thèmes tout prêts ou à la main), fond animé, image ou GIF de fond, taille du texte.
   Tout est gardé sur l'appareil. + Images, GIF et stickers animés dans le chat. */
(()=>{ if(typeof robot!=='undefined'&&robot) return;
const VARS=[['--f','Fond'],['--c','Cartes'],['--c2','Boutons'],['--t','Texte'],['--j','Couleur forte'],['--b','Liens et accents']];
const THEMES={
 nuit:['🌙 Nuit blanche',{'--f':'#17153a','--c':'#242152','--c2':'#322e6b','--t':'#f7f4ff','--g':'#b7b1dd','--j':'#ffd166','--b':'#6cc5ff'}],
 ocean:['🌊 Océan',{'--f':'#06202e','--c':'#0b3346','--c2':'#11506a','--t':'#eafaff','--g':'#9fcadb','--j':'#3ee0c8','--b':'#7cc4ff'}],
 foret:['🌲 Forêt',{'--f':'#0f1f14','--c':'#183022','--c2':'#22442f','--t':'#effff2','--g':'#a9c9b0','--j':'#b4e05a','--b':'#7ad3a0'}],
 soleil:['🌅 Coucher de soleil',{'--f':'#2a1020','--c':'#41182c','--c2':'#5c2238','--t':'#fff1ec','--g':'#e2b5b0','--j':'#ff9f43','--b':'#ff7aa8'}],
 bonbon:['🍬 Bonbon',{'--f':'#3a1640','--c':'#55205c','--c2':'#702a79','--t':'#fff0fb','--g':'#e0b3e3','--j':'#ff8fd8','--b':'#9ee7ff'}],
 neon:['💚 Néon',{'--f':'#05060a','--c':'#0d1018','--c2':'#161b28','--t':'#e9fff4','--g':'#8fb3a3','--j':'#39ff88','--b':'#ff3df2'}],
 sang:['🩸 Sang',{'--f':'#140507','--c':'#260a0e','--c2':'#3a0f15','--t':'#ffecec','--g':'#c9a0a0','--j':'#ff3b3b','--b':'#ff9a7a'}],
 clair:['☀️ Clair',{'--f':'#f3f1fb','--c':'#ffffff','--c2':'#e4e0f5','--t':'#1d1a33','--g':'#5d5880','--j':'#f5a524','--b':'#2563eb'}],
 cafe:['☕ Café',{'--f':'#1e1510','--c':'#2d2019','--c2':'#3f2e23','--t':'#fbf2e8','--g':'#cbb49f','--j':'#e6a95a','--b':'#d4a373'}],
 glace:['🧊 Glace',{'--f':'#0d1a2b','--c':'#15283f','--c2':'#1f3958','--t':'#eef7ff','--g':'#a8c3dd','--j':'#a5f3ff','--b':'#c4b5fd'}]};
const FONDS={aucun:'Aucun',etoiles:'✨ Étoiles',neige:'❄️ Neige',lucioles:'🪲 Lucioles',pluie:'🌧️ Pluie',bulles:'🫧 Bulles',coeurs:'💕 Cœurs',matrix:'💻 Code'};
const lire=(k,d)=>{ try{ const v=localStorage.getItem(k); return v===null?d:JSON.parse(v); }catch{ return d; } }, garder=(k,v)=>{ try{ localStorage.setItem(k,JSON.stringify(v)); return true; }catch{ return false; } };
let R=lire('nb-theme',{t:'nuit',perso:{},fond:'etoiles',taille:1,img:''});
const calme=matchMedia('(prefers-reduced-motion: reduce)');

/* ---------- appliquer ---------- */
const st=document.createElement('style'); document.head.append(st);
function appliquer(){ const base=THEMES[R.t]?.[1]||THEMES.nuit[1], v={...base,...R.perso}, h=document.documentElement;
 for(const [k,x] of Object.entries(v)) h.style.setProperty(k,x);
 h.classList.toggle('nb-clair',R.t==='clair'); h.style.fontSize=R.taille&&R.taille!==1?(17*R.taille)+'px':'';
 const img=lireImage(); document.querySelector('meta[name=theme-color]')?.setAttribute('content',v['--f']);
 st.textContent=`body::before{content:"";position:fixed;inset:0;z-index:-2;pointer-events:none;${img?`background:url("${img}") center/cover no-repeat;opacity:${R.opac??.35}`:'display:none'}}
 #nb-fond{position:fixed!important;inset:0;z-index:-1;pointer-events:none;width:100%!important;height:100%!important;max-width:none!important;margin:0!important;background:transparent!important;border:0!important;border-radius:0!important;box-shadow:none!important;aspect-ratio:auto!important}
 html.nb-clair #nb-fond{filter:invert(1) hue-rotate(180deg)}
 html.nb-clair input:not([type=range]):not([type=color]),html.nb-clair textarea,html.nb-clair select{background:#fff!important;color:#1d1a33!important;border-color:#cfc9ea!important}
 html.nb-clair input::placeholder{color:#8a85a8!important}
 #nb-mode{position:fixed;top:10px;right:10px;z-index:900;width:42px;height:42px;padding:0;border-radius:50%;font-size:20px;line-height:42px;box-shadow:0 2px 10px #0006}
 .nbt-ov{position:fixed;inset:0;z-index:9500;background:#0009;display:grid;place-items:center;padding:12px}
 .nbt{width:min(560px,100%);max-height:calc(100dvh - 24px);overflow:auto;background:var(--c);color:var(--t);border-radius:18px;padding:16px 16px 20px;box-shadow:0 20px 60px #000a}
 .nbt h2{margin:0 0 4px;font-size:22px}.nbt h3{margin:16px 0 8px;font-size:16px;color:var(--g)}
 .nbt .g{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
 .nbt .th{border:2px solid transparent;border-radius:12px;padding:10px;text-align:left;font-weight:700;cursor:pointer;color:var(--x-t);background:var(--x-f)}
 .nbt .th.on{border-color:var(--j)}.nbt .th i{display:flex;gap:4px;margin-top:6px}.nbt .th i b{width:18px;height:18px;border-radius:50%}
 .nbt .coul{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}.nbt .coul label{display:flex;align-items:center;gap:8px;background:var(--c2);border-radius:10px;padding:6px 10px}
 .nbt .coul input{width:38px;height:30px;border:0;padding:0;background:none;cursor:pointer}
 .nbt .ch{display:flex;flex-wrap:wrap;gap:6px}.nbt .ch button{flex:1 1 110px}.nbt .ch button.on{outline:2px solid var(--j)}
 .nbt .bas{display:flex;gap:8px;margin-top:16px}.nbt .bas button{flex:1}
 .bul img.nb-img{display:block;max-width:min(260px,100%);max-height:260px;border-radius:10px;margin-top:4px}
 .bul .nb-st{display:inline-block;font-size:56px;line-height:1.1;margin-top:2px}
 .nb-st.rebond{animation:nbRebond .8s ease-in-out infinite}.nb-st.tourne{animation:nbTourne 1.6s linear infinite}.nb-st.tremble{animation:nbTremble .25s linear infinite}
 .nb-st.pulse{animation:nbPulse .9s ease-in-out infinite}.nb-st.vole{animation:nbVole 1.4s ease-in-out infinite}.nb-st.danse{animation:nbDanse 1s ease-in-out infinite}
 @keyframes nbRebond{0%,100%{transform:translateY(0)}50%{transform:translateY(-14px)}}@keyframes nbTourne{to{transform:rotate(360deg)}}
 @keyframes nbTremble{0%,100%{transform:translate(0)}25%{transform:translate(-3px,1px) rotate(-4deg)}75%{transform:translate(3px,-1px) rotate(4deg)}}
 @keyframes nbPulse{0%,100%{transform:scale(1)}50%{transform:scale(1.25)}}@keyframes nbVole{0%,100%{transform:translate(0,0) rotate(-8deg)}50%{transform:translate(10px,-10px) rotate(8deg)}}
 @keyframes nbDanse{0%,100%{transform:rotate(-15deg)}50%{transform:rotate(15deg) scale(1.1)}}
 @media (prefers-reduced-motion:reduce){.nb-st{animation:none!important}}
 #nb-media{flex:none;padding-inline:12px}.nb-pick{position:fixed;z-index:9400;width:300px;max-width:calc(100vw - 16px);background:var(--c);border:1px solid var(--c2);border-radius:14px;padding:8px;box-shadow:0 12px 30px #000a}
 .nb-pick .g{display:grid;grid-template-columns:repeat(6,1fr);gap:4px}.nb-pick .g button{font-size:26px;padding:4px 0;background:var(--c2);border:0;border-radius:10px;cursor:pointer}
 .nb-pick .l{display:flex;gap:6px;margin-top:8px}.nb-pick .l button{flex:1}`;
 fondAnime(); }
function lireImage(){ if(!R.img) return ''; try{ return localStorage.getItem('nb-fond-img')||''; }catch{ return ''; } }

/* ---------- fond animé ---------- */
let cv=null, anim=0, parts=[];
function fondAnime(){ cancelAnimationFrame(anim); const t=R.fond||'aucun'; if(t==='aucun'||calme.matches){ cv?.remove(); cv=null; return; }
 if(!cv){ cv=document.createElement('canvas'); cv.id='nb-fond'; document.body.prepend(cv); }
 const x=cv.getContext('2d'), N={etoiles:110,neige:90,lucioles:40,pluie:120,bulles:30,coeurs:26,matrix:46}[t]||60; let W=0,H=0;
 const taille=()=>{ const d=Math.min(devicePixelRatio||1,2); W=cv.width=innerWidth*d; H=cv.height=innerHeight*d; }; taille(); onresize=taille;
 const al=(a,b)=>a+Math.random()*(b-a), acc=getComputedStyle(document.documentElement).getPropertyValue('--j').trim()||'#ffd166';
 parts=[...Array(N)].map(()=>({x:al(0,1),y:al(0,1),v:al(.3,1),s:al(.5,1),p:al(0,7),c:String.fromCharCode(0x30A0+Math.floor(al(0,96)))}));
 let t0=performance.now();
 const pas=now=>{ anim=requestAnimationFrame(pas); if(document.hidden) return; const dt=Math.min(.05,(now-t0)/1000); t0=now; const d=Math.min(devicePixelRatio||1,2);
  x.clearRect(0,0,W,H);
  for(const p of parts){
   if(t==='etoiles'){ const a=.35+.65*Math.abs(Math.sin(now/1000*p.v+p.p)); x.fillStyle=`rgba(255,255,255,${a*.8})`; x.beginPath(); x.arc(p.x*W,p.y*H,p.s*1.4*d,0,7); x.fill(); }
   else if(t==='neige'){ p.y+=dt*.05*p.v; p.x+=Math.sin(now/1500+p.p)*dt*.01; if(p.y>1.02){ p.y=-.02; p.x=al(0,1); } x.fillStyle='rgba(255,255,255,.8)'; x.beginPath(); x.arc(p.x*W,p.y*H,(1+p.s*2.2)*d,0,7); x.fill(); }
   else if(t==='lucioles'){ p.x+=Math.cos(now/2000*p.v+p.p)*dt*.012; p.y+=Math.sin(now/1700*p.v+p.p*2)*dt*.012; const a=.2+.8*Math.max(0,Math.sin(now/600*p.v+p.p)); const g=x.createRadialGradient(p.x*W,p.y*H,0,p.x*W,p.y*H,8*d); g.addColorStop(0,`rgba(220,255,120,${a})`); g.addColorStop(1,'rgba(220,255,120,0)'); x.fillStyle=g; x.fillRect(p.x*W-8*d,p.y*H-8*d,16*d,16*d); }
   else if(t==='pluie'){ p.y+=dt*.9*p.v; if(p.y>1.05){ p.y=-.05; p.x=al(0,1); } x.strokeStyle='rgba(170,200,255,.35)'; x.lineWidth=d; x.beginPath(); x.moveTo(p.x*W,p.y*H); x.lineTo(p.x*W-2*d,p.y*H+14*d*p.v); x.stroke(); }
   else if(t==='bulles'){ p.y-=dt*.04*p.v; p.x+=Math.sin(now/1200+p.p)*dt*.006; if(p.y<-.05){ p.y=1.05; p.x=al(0,1); } x.strokeStyle='rgba(200,240,255,.35)'; x.lineWidth=1.2*d; x.beginPath(); x.arc(p.x*W,p.y*H,(5+p.s*14)*d,0,7); x.stroke(); }
   else if(t==='coeurs'){ p.y-=dt*.035*p.v; if(p.y<-.05){ p.y=1.05; p.x=al(0,1); } x.globalAlpha=.25+.2*p.s; x.font=`${(12+p.s*16)*d}px system-ui`; x.fillText('💗',p.x*W,p.y*H); x.globalAlpha=1; }
   else if(t==='matrix'){ p.y+=dt*.12*p.v; if(p.y>1.05){ p.y=-.05; p.x=al(0,1); } if(Math.random()<.05) p.c=String.fromCharCode(0x30A0+Math.floor(al(0,96))); x.fillStyle=acc; x.globalAlpha=.35; x.font=`${16*d}px monospace`; for(let k=0;k<6;k++){ x.globalAlpha=.35*(1-k/6); x.fillText(k?String.fromCharCode(0x30A0+((p.p*97+k*13)|0)%96):p.c,p.x*W,(p.y*H)-k*18*d); } x.globalAlpha=1; } } };
 anim=requestAnimationFrame(pas); }

/* ---------- panneau ---------- */
const esc2=t=>String(t).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt()+';');
function panneau(){ document.querySelector('.nbt-ov')?.remove(); const v={...(THEMES[R.t]?.[1]||THEMES.nuit[1]),...R.perso};
 const ov=document.createElement('div'); ov.className='nbt-ov'; ov.innerHTML=`<div class="nbt" role="dialog" aria-label="Personnaliser l’appli"><h2>🎨 Personnaliser</h2><p style="margin:0;color:var(--g)">Gardé sur cet appareil.</p>
 <h3>Mode</h3><div class="ch"><button data-th="${R.t==='clair'?(R.sombre||'nuit'):R.t}" class="${R.t!=='clair'?'on':''}">🌙 Foncé</button><button data-th="clair" class="${R.t==='clair'?'on':''}">☀️ Clair</button></div><h3>Thème</h3><div class="g">${Object.entries(THEMES).map(([k,[n,c]])=>`<button class="th ${R.t===k&&!Object.keys(R.perso).length?'on':''}" data-th="${k}" style="--x-f:${c['--f']};--x-t:${c['--t']}">${n}<i><b style="background:${c['--c']}"></b><b style="background:${c['--j']}"></b><b style="background:${c['--b']}"></b></i></button>`).join('')}</div>
 <h3>Mes couleurs</h3><div class="coul">${VARS.map(([k,n])=>`<label><input type="color" data-var="${k}" value="${v[k]}">${n}</label>`).join('')}</div>
 <h3>Fond animé</h3><div class="ch">${Object.entries(FONDS).map(([k,n])=>`<button data-fond="${k}" class="${R.fond===k?'on':''}">${n}</button>`).join('')}</div>
 <h3>Image ou GIF de fond</h3><div class="ch"><button data-img="choisir">🖼️ Choisir une image / un GIF</button>${R.img?'<button data-img="enlever">✖️ Enlever</button>':''}</div>
 ${R.img?`<label style="display:flex;gap:8px;align-items:center;margin-top:8px">Visibilité <input type="range" min="10" max="100" value="${Math.round((R.opac??.35)*100)}" data-opac style="flex:1"></label>`:''}
 <h3>Taille du texte</h3><div class="ch">${[[.9,'Petit'],[1,'Normal'],[1.12,'Grand'],[1.25,'Très grand']].map(([k,n])=>`<button data-taille="${k}" class="${(R.taille||1)===k?'on':''}">${n}</button>`).join('')}</div>
 <div class="bas"><button data-reset>↩️ Tout remettre</button><button class="pri" data-fermer>OK</button></div></div>`;
 document.body.append(ov);
 ov.addEventListener('click',e=>{ if(e.target===ov){ ov.remove(); return; } const b=e.target.closest('button'); if(!b) return; if(b.dataset.fermer!==undefined){ ov.remove(); return; }
  if(b.dataset.th){ if(b.dataset.th==='clair'&&R.t!=='clair') R.sombre=R.t; R.t=b.dataset.th; R.perso={}; boutonMode(); } else if(b.dataset.fond){ R.fond=b.dataset.fond; } else if(b.dataset.taille){ R.taille=+b.dataset.taille; }
  else if(b.dataset.img==='choisir'){ choisirImage(); return; } else if(b.dataset.img==='enlever'){ R.img=''; try{ localStorage.removeItem('nb-fond-img'); }catch{} }
  else if(b.dataset.reset!==undefined){ R={t:'nuit',perso:{},fond:'etoiles',taille:1,img:''}; try{ localStorage.removeItem('nb-fond-img'); }catch{} } else return;
  garder('nb-theme',R); appliquer(); panneau(); });
 ov.addEventListener('input',e=>{ const i=e.target; if(i.dataset.var){ R.perso[i.dataset.var]=i.value; if(i.dataset.var==='--t') R.perso['--g']=i.value+'bb'; garder('nb-theme',R); appliquer(); } if(i.dataset.opac!==undefined){ R.opac=i.value/100; garder('nb-theme',R); appliquer(); } }); }
function choisirImage(){ const f=document.createElement('input'); f.type='file'; f.accept='image/*'; f.onchange=async()=>{ const x=f.files[0]; if(!x) return; let url;
  if(x.type==='image/gif'){ if(x.size>3e6){ alert('Ce GIF est trop lourd (3 Mo maximum).'); return; } url=await lireFichier(x); } else url=await reduire(x,1600,.85);
  try{ localStorage.setItem('nb-fond-img',url); R.img='1'; garder('nb-theme',R); appliquer(); panneau(); }catch{ alert('Image trop lourde pour être gardée sur cet appareil. Essaie une image plus petite.'); } }; f.click(); }
const lireFichier=x=>new Promise((ok,ko)=>{ const r=new FileReader(); r.onload=()=>ok(r.result); r.onerror=ko; r.readAsDataURL(x); });
async function reduire(x,max,q){ const url=await lireFichier(x), im=new Image(); await new Promise((ok,ko)=>{ im.onload=ok; im.onerror=ko; im.src=url; }); const k=Math.min(1,max/Math.max(im.width,im.height)), c=document.createElement('canvas'); c.width=Math.round(im.width*k); c.height=Math.round(im.height*k); c.getContext('2d').drawImage(im,0,0,c.width,c.height); return c.toDataURL('image/jpeg',q); }

/* interrupteur clair / foncé, toujours en haut à droite */
function boutonMode(){ let b=document.getElementById('nb-mode'); if(!b){ b=document.createElement('button'); b.id='nb-mode'; b.onclick=()=>{ if(R.t==='clair'){ R.t=R.sombre&&R.sombre!=='clair'?R.sombre:'nuit'; } else { R.sombre=R.t; R.t='clair'; } R.perso={}; garder('nb-theme',R); appliquer(); boutonMode(); if(document.querySelector('.nbt-ov')) panneau(); }; document.body.append(b); }
 const clair=R.t==='clair'; b.textContent=clair?'🌙':'☀️'; b.title=clair?'Mode foncé':'Mode clair'; b.setAttribute('aria-label',b.title); }
/* bouton sur l'accueil */
function boutonAccueil(){ if(document.getElementById('nb-perso')) return; const ref=document.getElementById('installer'); if(!ref) return; const b=document.createElement('button'); b.id='nb-perso'; b.className='large'; b.textContent='🎨 Personnaliser l’appli'; b.onclick=panneau; ref.before(b); }

/* ---------- images, GIF et stickers dans le chat ---------- */
const STICKERS=[['😂','rebond'],['🔥','pulse'],['💀','tremble'],['❤️','pulse'],['👻','vole'],['🎉','rebond'],['😱','tremble'],['🤡','danse'],['👀','rebond'],['🥶','tremble'],['🕺','danse'],['💩','tourne'],['⭐','tourne'],['🤯','pulse'],['😈','danse'],['🙏','rebond'],['👋','danse'],['🫠','vole']];
const ANIMS=new Set(['rebond','tourne','tremble','pulse','vole','danse']), IMG_OK=/^data:image\/(gif|png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, IMG_MAX=180000;
window.nbMedia=(d,o)=>{ if(!o) return; if(o.st&&STICKERS.some(s=>s[0]===o.st)&&ANIMS.has(o.an)){ const s=document.createElement('span'); s.className='nb-st '+o.an; s.textContent=o.st; d.append(s); }
 if(typeof o.img==='string'&&o.img.length<=IMG_MAX&&IMG_OK.test(o.img)){ const i=document.createElement('img'); i.className='nb-img'; i.alt='Image'; i.loading='lazy'; i.src=o.img; i.onload=()=>{ const f=document.getElementById('fil'); if(f) f.scrollTop=1e9; }; d.append(i); } };
function envoyerMedia(o){ if(typeof ws==='undefined'||ws?.readyState!==1){ const t=document.getElementById('texte'); if(t) t.placeholder='Pas de connexion, réessaie…'; return; } message('','',true,o); envoyer({ty:'c',x:'',...o}); }
function boutonChat(){ const f=document.getElementById('ecrire'); if(!f||document.getElementById('nb-media')) return; const b=document.createElement('button'); b.type='button'; b.id='nb-media'; b.textContent='🖼️'; b.title='Image, GIF ou sticker'; b.setAttribute('aria-label','Envoyer une image, un GIF ou un sticker'); f.querySelector('button.pri')?.before(b);
 b.onclick=()=>{ const old=document.querySelector('.nb-pick'); if(old){ old.remove(); return; } const p=document.createElement('div'); p.className='nb-pick'; p.innerHTML=`<div class="g">${STICKERS.map(([e,a],i)=>`<button type="button" data-s="${i}" aria-label="Sticker ${e}"><span class="nb-st ${a}" style="font-size:26px">${e}</span></button>`).join('')}</div><div class="l"><button type="button" data-f="1">🖼️ Image / GIF</button></div>`;
  document.body.append(p); const r=b.getBoundingClientRect(); p.style.left=Math.max(8,Math.min(innerWidth-p.offsetWidth-8,r.right-p.offsetWidth))+'px'; p.style.top=Math.max(8,r.top-p.offsetHeight-8)+'px';
  p.onclick=async e=>{ const s=e.target.closest('[data-s]'); if(s){ const [st,an]=STICKERS[+s.dataset.s]; envoyerMedia({st,an}); p.remove(); return; }
   if(e.target.closest('[data-f]')){ p.remove(); const f=document.createElement('input'); f.type='file'; f.accept='image/*'; f.onchange=async()=>{ const x=f.files[0]; if(!x) return; let url;
     if(x.type==='image/gif'){ if(x.size>130000){ alert('Ce GIF est trop lourd pour le chat (130 Ko maximum).'); return; } url=await lireFichier(x); }
     else { url=await reduire(x,720,.72); if(url.length>IMG_MAX) url=await reduire(x,480,.62); }
     if(url.length>IMG_MAX){ alert('Image trop lourde.'); return; } envoyerMedia({img:url}); }; f.click(); } };
  setTimeout(()=>document.addEventListener('click',function fe(e){ if(!p.contains(e.target)&&e.target!==b){ p.remove(); document.removeEventListener('click',fe); } }),0); }; }

appliquer(); boutonAccueil(); boutonChat(); boutonMode();
new MutationObserver(()=>{ boutonAccueil(); boutonChat(); }).observe(document.body,{childList:true,subtree:true});
})();
