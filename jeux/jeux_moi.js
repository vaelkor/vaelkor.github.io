'use strict';
/* Page « Mon profil » plein écran : on y arrive en touchant son pseudo (accueil, liste des joueurs, « Mon pseudo », avatar du haut).
   Pseudo, couleur et effet du pseudo, avatar (émoji, fond, photo ou GIF), cadre, bannière, bio, stats et trophées.
   Le style est gardé sur l'appareil (localStorage « nb-look », photo dans « nb-look-photo ») et part dans le salon :
   - {k:'profil',av,lk} vers l'hôte, qui range lk (nettoyé) dans S.j[id].lk ; un vieil hôte l'ignore simplement ;
   - la photo ne voyage pas dans S (trop lourde) : S.j[id].lk.ph est son empreinte, les autres la demandent ({ty:'phd'}) et la reçoivent ({ty:'ph'}). */
window.NB_MOI=(()=>{ if(robot||!window.JEUX_PROFIL?.interne) return undefined;
const P=JEUX_PROFIL.interne, AV=P.AV, COULS=P.COULS;
const HEX=/^#[0-9a-f]{6}$/i, IMG_OK=/^data:image\/(gif|png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/, PH_MAX=140000, PH_GIF=100000;
const FX=[['','Normal'],['lueur','Lueur'],['neon','Néon'],['arc','Arc-en-ciel'],['degrade','Dégradé'],['or','Or'],['brille','Brillant'],['ombre','Ombre'],['glitch','Glitch']];
const CADRES=[['','Aucun'],['simple','Simple'],['or','Or'],['argent','Argent'],['arc','Arc-en-ciel'],['neon','Néon'],['feu','Feu'],['double','Double'],['pointille','Pointillés']];
const BANS=[['Nuit','linear-gradient(135deg,#4b36b8,#17153a)'],['Océan','linear-gradient(135deg,#0fb5c9,#123a8a)'],['Forêt','linear-gradient(135deg,#7bd36a,#14532d)'],['Coucher de soleil','linear-gradient(135deg,#ffb347,#ff5e62 55%,#7b2ff7)'],['Bonbon','linear-gradient(135deg,#ff9ad5,#a78bfa)'],['Néon','linear-gradient(135deg,#ff3df2,#120c2e 50%,#39ff88)'],['Feu','linear-gradient(0deg,#7a0b0b,#ff5400 55%,#ffd000)'],['Aurore','linear-gradient(160deg,#0b1d3a,#1fd1a5 45%,#7b5cff 75%,#0b1d3a)'],['Or','linear-gradient(135deg,#fff3b0,#d4a017 50%,#7a5a00)'],['Arc-en-ciel','linear-gradient(90deg,#ff5f6d,#ffc371,#47e891,#3fa9ff,#b86bff)'],['Galaxie','radial-gradient(circle at 30% 30%,#ff7ad966,transparent 40%),radial-gradient(circle at 75% 60%,#6cc5ff66,transparent 45%),#0b0820'],['Damier','repeating-conic-gradient(#ffffff22 0 25%,#0000 0 50%) 0 0/28px 28px,linear-gradient(135deg,#322e6b,#17153a)']];
const PAL=['#ffffff','#ffd166','#ff9f43','#ff6b81','#ff2e63','#f72585','#c77dff','#9b5de5','#6cc5ff','#4cc9f0','#3ddc97','#06d6a0','#b4e05a','#e9c46a','#a8a5c8','#1d1a33'];

/* ---------- Stockage ---------- */
const CLE='nb-look', CLEPH='nb-look-photo';
function propreLk(o){ if(!o||typeof o!=='object'||Array.isArray(o)) o={}; const h=x=>typeof x==='string'&&HEX.test(x)?x.toLowerCase():'', dans=(l,x)=>typeof x==='string'&&l.some(f=>f[0]===x)?x:'';
  const ban=typeof o.ban==='string'&&(HEX.test(o.ban)||/^p\d{1,2}$/.test(o.ban)&&+o.ban.slice(1)<BANS.length)?o.ban.toLowerCase():'';
  return {c:h(o.c),c2:h(o.c2),fx:dans(FX,o.fx),ca:dans(CADRES,o.ca),ab:h(o.ab),ban,bio:typeof o.bio==='string'?o.bio.replace(/[\u0000-\u0009\u000b-\u001f\u007f]/g,'').slice(0,300):'',ph:typeof o.ph==='string'&&/^[a-z0-9]{1,16}$/.test(o.ph)?o.ph:''}; }
function empreinte(t){ let h=2166136261; for(let i=0;i<t.length;i++){ h^=t.charCodeAt(i); h=Math.imul(h,16777619); } return (h>>>0).toString(36)+t.length.toString(36); }
let L={}, photo='', bloque=false;
try{ L=JSON.parse(localStorage.getItem(CLE)); }catch{} try{ photo=localStorage.getItem(CLEPH)||''; }catch{}
if(!IMG_OK.test(photo)||photo.length>PH_MAX) photo=''; L=propreLk({...L,ph:photo?empreinte(photo):''});
function sauver(){ L=propreLk({...L,ph:photo?empreinte(photo):''}); try{ localStorage.setItem(CLE,JSON.stringify(L)); bloque=false; }catch{ bloque=true; } P.majBoutons(); rafraichir(); dire('✅ Enregistré'); }
const monNom=()=>$('pseudo').value.trim()||pseudo||'';

/* ---------- Affichage (aussi pour les autres joueurs) ---------- */
const photos={}, demandes={};
// rond(av, classes, style reçu, id) : sans style ou pour soi-même, c'est son propre look (et sa photo)
function rond(a,c,lk,id){ const mien=lk===undefined||id===moi; lk=mien?L:propreLk(lk); const src=mien?photo:photos[lk.ph]||''; if(!mien&&lk.ph&&!src) demander(id,lk.ph); return dessin(a,c,lk,src); }
function dessin(a,c,lk,src){ const fond=lk.ab||COULS[a?.[1]]?.[1]||'#59577e', st=lk.ca==='arc'?`background:linear-gradient(${fond},${fond}) padding-box,conic-gradient(#ff5f6d,#ffc371,#47e891,#3fa9ff,#b86bff,#ff5f6d) border-box`:`background:${fond}`;
  return `<span class="profil-av ${c||''}${lk.ca?' nbc-'+lk.ca:''}" aria-hidden="true" style="${st}">${src?`<img src="${src}" alt="">`:AV[a?.[0]]??'🙂'}</span>`; }
// couleur très claire ou très foncée : petit contour pour rester lisible chez ceux qui ont l'autre mode (clair/sombre)
const lum=h=>{ const v=[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255); return .2126*v[0]+.7152*v[1]+.0722*v[2]; };
function nomHtml(n,lk){ lk=propreLk(lk); const l=lk.c&&!lk.fx?lum(lk.c):.5, st=(lk.c?`--nc:${lk.c};`:'')+(lk.c2?`--nc2:${lk.c2};`:''); return `<span class="nbn${lk.fx?' nbfx-'+lk.fx:''}${l>.8?' nb-pale':l<.06?' nb-fonce':''}"${st?` style="${st}"`:''}>${esc(n)}</span>`; }
const BAN_THEME='linear-gradient(135deg,color-mix(in srgb,var(--b) 85%,var(--c2)),color-mix(in srgb,var(--j) 75%,var(--c2)))';
const fondBan=b=>!b?BAN_THEME:b[0]==='p'?BANS[+b.slice(1)][1]:`linear-gradient(135deg,${b},color-mix(in srgb,${b} 45%,#000))`;
function carte(n,lk,a,id,ligne){ lk=lk===undefined?L:propreLk(lk); return `<div class="moi-carte"><div class="moi-ban" style="background:${fondBan(lk.ban)}"></div><div class="moi-id"><span class="moi-anneau">${rond(a,'profil-geant moi-gros',id===moi?undefined:lk,id)}</span><div class="moi-nom">${nomHtml(n||'Sans pseudo',lk)}</div>${ligne?`<p class="moi-titre">${ligne}</p>`:''}${lk.bio?`<p class="moi-bio">${esc(lk.bio)}</p>`:''}</div></div>`; }

/* ---------- La page ---------- */
const st=document.createElement('style'); st.textContent=`
.nbn{color:var(--nc,inherit);-webkit-box-decoration-break:clone;box-decoration-break:clone}
html.nb-clair .nb-pale{text-shadow:0 0 1px #000,0 0 3px #0009}html:not(.nb-clair) .nb-fonce{text-shadow:0 0 1px #fff,0 0 3px #fffa}
.nbfx-lueur{text-shadow:0 0 6px var(--nc,var(--j)),0 0 14px var(--nc,var(--j))}
.nbfx-neon{color:#fff;text-shadow:0 0 2px #fff,0 0 6px var(--nc,var(--b)),0 0 12px var(--nc,var(--b)),0 0 22px var(--nc,var(--b));animation:nbNeon 3s infinite}
html.nb-clair .nbfx-neon{color:var(--nc,var(--b));text-shadow:0 0 1px #fff,0 0 8px var(--nc,var(--b)),0 0 16px var(--nc,var(--b))}
.nbfx-arc,.nbfx-degrade,.nbfx-or,.nbfx-brille{-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-fill-color:transparent}
.nbfx-arc{background-image:linear-gradient(90deg,#ff5f6d,#ffc371,#47e891,#3fa9ff,#b86bff,#ff5f6d);background-size:200% 100%;animation:nbArc 3s linear infinite}
.nbfx-degrade{background-image:linear-gradient(90deg,var(--nc,var(--j)),var(--nc2,var(--b)))}
.nbfx-or{background-image:linear-gradient(180deg,#fff3b0,#f5c542 45%,#b8860b 55%,#ffe27a)}html.nb-clair .nbfx-or{background-image:linear-gradient(180deg,#e0a800,#a86f00 55%,#d79b00)}
.nbfx-brille{background-image:linear-gradient(100deg,var(--nc,var(--t)) 40%,#fff 50%,var(--nc,var(--t)) 60%);background-size:250% 100%;animation:nbBrille 2.4s linear infinite}
.nbfx-ombre{color:var(--nc,inherit);text-shadow:2px 2px 0 var(--nc2,var(--r))}
.nbfx-glitch{animation:nbGlitch .5s steps(2) infinite}
@keyframes nbArc{to{background-position:200% 0}}@keyframes nbBrille{from{background-position:150% 0}to{background-position:-100% 0}}
@keyframes nbNeon{0%,92%,100%{opacity:1}94%,97%{opacity:.6}}@keyframes nbGlitch{0%{text-shadow:2px 0 #ff3df2,-2px 0 #39e6ff}100%{text-shadow:-2px 0 #ff3df2,2px 0 #39e6ff}}
.profil-av{--e:1;box-sizing:border-box}.profil-mini{--e:.55}.profil-geant{--e:1.4}.profil-av img{width:100%;height:100%;object-fit:cover;border-radius:50%;display:block}
.nbc-simple{box-shadow:0 0 0 calc(3px*var(--e)) var(--j)}
.nbc-or{box-shadow:0 0 0 calc(2px*var(--e)) #ffe27a,0 0 0 calc(4px*var(--e)) #c9971c,0 0 calc(10px*var(--e)) #f5c542aa}
.nbc-argent{box-shadow:0 0 0 calc(2px*var(--e)) #f4f6fb,0 0 0 calc(4px*var(--e)) #8d96aa}
.nbc-arc{border:calc(3px*var(--e)) solid transparent}
.nbc-neon{box-shadow:0 0 0 calc(2px*var(--e)) var(--b),0 0 calc(10px*var(--e)) var(--b),0 0 calc(20px*var(--e)) var(--b)}
.nbc-feu{box-shadow:0 0 0 calc(2px*var(--e)) #ffbd00,0 0 calc(8px*var(--e)) calc(2px*var(--e)) #ff5400,0 calc(-4px*var(--e)) calc(14px*var(--e)) #ff9e00;animation:nbFeu 1.2s ease-in-out infinite alternate}
@keyframes nbFeu{to{box-shadow:0 0 0 calc(2px*var(--e)) #ffd000,0 0 calc(12px*var(--e)) calc(3px*var(--e)) #ff3d00,0 calc(-6px*var(--e)) calc(18px*var(--e)) #ffb000}}
.nbc-double{box-shadow:0 0 0 calc(2px*var(--e)) var(--c),0 0 0 calc(4px*var(--e)) var(--j),0 0 0 calc(6px*var(--e)) var(--c),0 0 0 calc(8px*var(--e)) var(--j)}
.nbc-pointille{outline:calc(3px*var(--e)) dashed var(--j);outline-offset:calc(2px*var(--e))}
@media(prefers-reduced-motion:reduce){.nbn,.nbc-feu{animation:none!important}}
#joueurs .jo{cursor:pointer}#joueurs .jo:hover{filter:brightness(1.12)}
#accueil #profil-acc{background:var(--c2);border-radius:16px;padding:10px 14px}.moi-acc{flex:1;min-width:0}.moi-acc-n{display:block;font-weight:800;font-size:1.1rem;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.moi-fl{font-size:1.6rem;color:var(--g)}
html.nb-clair .profil-tr .profil-non{background:var(--c2)}html.nb-clair .profil-gain .barre,html.nb-clair .profil-tete .barre{background:var(--c2)}
#moi-page{position:fixed;inset:0;width:100%;height:100%;max-width:none;max-height:none;margin:0;padding:0;border:0;background:var(--f);color:var(--t);overflow-y:auto;overscroll-behavior:contain}
#moi-page::backdrop{background:var(--f)}
.moi-haut{position:sticky;top:0;z-index:3;display:flex;align-items:center;gap:10px;padding:calc(8px + env(safe-area-inset-top)) 12px 8px;background:var(--f);border-bottom:1px solid var(--c2)}
.moi-haut{padding-inline:max(12px,calc((100% - 1120px)/2 + 24px))}
.moi-haut h2{flex:1;font-size:1.15rem;min-width:0;outline:0;display:grid;overflow:hidden}.moi-haut h2>span{grid-area:1/1;transition:opacity .2s,transform .2s;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.moi-mini{opacity:0;transform:translateY(8px);pointer-events:none;font-weight:800}.moi-mini .profil-mini{margin:0 8px 0 0}
.moi-defile .moi-t{opacity:0;transform:translateY(-8px)}.moi-defile .moi-mini{opacity:1;transform:none}.moi-gauche .barre{background:var(--c2)}.moi-retour{min-height:46px;padding:10px 16px}.moi-ok{color:var(--v);font-size:.9rem;font-weight:700}html.nb-clair .moi-ok{color:#13794d}
.moi-grille{max-width:1120px;margin:auto;display:grid;gap:14px;padding:14px 12px calc(30px + env(safe-area-inset-bottom))}
.moi-gauche,.moi-droite{display:grid;gap:14px;min-width:0;align-content:start}
@media(max-width:899px){.moi-gauche,.moi-droite{display:contents}#moi-apercu{order:-2}#moi-stats{order:1}#moi-trophees{order:2}#moi-fin{order:3}}
@media(min-width:900px){.moi-grille{grid-template-columns:minmax(300px,390px) minmax(0,1fr);padding-inline:24px}.moi-gauche{position:sticky;top:78px;align-self:start}}
.moi-bloc{background:var(--c);border-radius:20px;padding:14px 16px;display:grid;gap:10px;min-width:0}.moi-bloc h3{font-size:1.05rem}
.moi-carte{background:var(--c);border-radius:22px;overflow:hidden;box-shadow:0 8px 30px #0004}.moi-ban{height:112px}
.moi-id{padding:0 16px 18px;margin-top:-54px;display:grid;justify-items:center;text-align:center;gap:6px}
.moi-anneau{display:inline-grid;border-radius:50%;padding:6px;background:var(--c)}.moi-gros{width:100px;height:100px;font-size:3.5rem}
.moi-nom{font-size:1.55rem;font-weight:800;line-height:1.25;max-width:100%;max-height:30vh;overflow:auto;padding:2px 4px}
.moi-titre{font-size:.92rem}.moi-bio{color:var(--t);white-space:pre-wrap;background:var(--c2);border-radius:14px;padding:8px 12px;max-width:100%;text-align:left}
.moi-pal{display:flex;flex-wrap:wrap;gap:8px}.moi-pal button{width:44px;height:44px;padding:0;border-radius:50%;border:3px solid var(--c2);font-size:1rem}
.moi-libre{display:flex;align-items:center;gap:10px;color:var(--g);font-size:.95rem}.moi-libre input{width:60px;height:42px;padding:3px;border-radius:12px;background:var(--c2);border:0;cursor:pointer;flex:none}
.moi-fx,.moi-cadres,.moi-bans{display:grid;grid-template-columns:repeat(auto-fill,minmax(108px,1fr));gap:8px}
.moi-fx button{background:var(--c2);min-height:54px;font-size:1.05rem;font-weight:800}
.moi-cadres button{background:var(--c2);display:grid;justify-items:center;gap:8px;padding:14px 6px 10px;font-size:.85rem}
.moi-bans button{padding:0;overflow:hidden;background:var(--c2);display:grid;font-size:.85rem;font-weight:600}.moi-bans i{display:block;height:46px}.moi-bans span{padding:6px 4px}
.moi-emo{display:grid;grid-template-columns:repeat(auto-fill,minmax(46px,1fr));gap:6px;max-height:310px;overflow-y:auto;overscroll-behavior:contain;padding:6px;border-radius:14px;background:var(--f);scrollbar-color:var(--c2) transparent}
.moi-emo button{height:46px;padding:0;font-size:1.6rem;line-height:1;background:var(--c)}
.moi-deux{display:flex;flex-wrap:wrap;gap:8px}.moi-deux button{flex:1 1 150px}
#moi-page textarea{font:inherit;color:inherit;background:#100e2b;border:2px solid var(--c2);border-radius:14px;padding:12px;width:100%;resize:vertical;min-height:84px}
#moi-page textarea:focus-visible{outline:3px solid var(--b);outline-offset:2px}
.moi-petit{font-size:.85rem}#moi-page [aria-pressed=true]{box-shadow:0 0 0 3px var(--j)}#moi-page .moi-pal [aria-pressed=true]{border-color:var(--c)}
#moi-page .profil-stats div{background:var(--c)}#moi-stats{margin:0}
#moi-autre{margin:auto;width:min(calc(100% - 20px),420px);padding:0;border:0;border-radius:22px;background:var(--c);color:var(--t);max-height:90dvh;overflow:auto}#moi-autre::backdrop{background:#0009}
#moi-autre .moi-carte{box-shadow:none;border-radius:0}#moi-autre .moi-fermer{position:absolute;top:8px;right:8px;width:44px;height:44px;padding:0;z-index:1;background:#0006;color:#fff}`;
document.head.append(st);

const bouton=(a,contenu,extra='')=>`<button type="button" data-moi="${a}" aria-pressed="false" ${extra}>${contenu}</button>`;
document.body.insertAdjacentHTML('beforeend',`<dialog id="moi-page" aria-labelledby="moi-titre">
<div class="moi-haut"><button class="moi-retour" data-moi="retour">← Retour</button><h2 id="moi-titre" tabindex="-1" autofocus><span class="moi-t">Mon profil</span><span class="moi-mini" id="moi-mini" aria-hidden="true"></span></h2><span class="moi-ok" id="moi-ok" role="status"></span></div>
<div class="moi-grille"><div class="moi-gauche"><div id="moi-apercu"></div><div id="moi-stats" class="profil-stats"></div></div>
<div class="moi-droite">
 <section class="moi-bloc"><h3>✏️ Pseudo</h3><form id="moi-f-nom" class="ligne"><input id="moi-nom" maxlength="5000" autocomplete="nickname" enterkeyhint="done" aria-label="Ton pseudo" placeholder="Ton pseudo"><button class="pri">OK</button></form><p id="moi-info-nom" class="moi-petit" role="status"></p></section>
 <section class="moi-bloc"><h3>🎨 Couleur du pseudo</h3><div class="moi-pal">${bouton('c:','↺','aria-label="Couleur normale" style="background:var(--c2)"')}${PAL.map(c=>bouton('c:'+c,'',`aria-label="Couleur ${c}" style="background:${c}"`)).join('')}</div><label class="moi-libre"><input type="color" data-coul="c" value="#ffd166">Choisir n’importe quelle couleur</label></section>
 <section class="moi-bloc"><h3>✨ Effet du pseudo</h3><div class="moi-fx" id="moi-fx">${FX.map(([k,n])=>bouton('fx:'+k,`<span class="nbn${k?' nbfx-'+k:''}">${n}</span>`)).join('')}</div><label class="moi-libre"><input type="color" data-coul="c2" value="#6cc5ff">2ᵉ couleur (pour Dégradé et Ombre)</label></section>
 <section class="moi-bloc"><h3>😎 Avatar</h3><div class="moi-deux"><button type="button" data-moi="photo">📷 Mettre une photo ou un GIF</button><button type="button" data-moi="sansphoto" id="moi-sansphoto">✖️ Enlever la photo</button></div>
  <p class="moi-petit">Couleur du fond</p><div class="moi-pal">${COULS.map((c,i)=>bouton('bg:'+i,'',`aria-label="Fond ${c[0]}" style="background:${c[1]}"`)).join('')}</div><label class="moi-libre"><input type="color" data-coul="ab" value="#6c4fd8">Fond d’une autre couleur</label>
  <p class="moi-petit">Émoji (${AV.length} au choix)</p><div class="moi-emo" role="group" aria-label="Émoji de l’avatar">${AV.map((e,i)=>bouton('e:'+i,e)).join('')}</div></section>
 <section class="moi-bloc"><h3>🖼️ Cadre de l’avatar</h3><div class="moi-cadres" id="moi-cadres"></div></section>
 <section class="moi-bloc"><h3>🏳️ Bannière</h3><div class="moi-bans">${bouton('ban:',`<i style="background:${BAN_THEME}"></i>`+'<span>Thème</span>')}${BANS.map(([n,g],i)=>bouton('ban:p'+i,`<i style="background:${g}"></i><span>${n}</span>`)).join('')}</div><label class="moi-libre"><input type="color" data-coul="ban" value="#c04a94">Bannière d’une autre couleur</label></section>
 <section class="moi-bloc"><h3>💬 Bio / statut</h3><textarea id="moi-bio" maxlength="300" rows="3" placeholder="Ex : imbattable au Puissance 4 😏" aria-label="Ta bio"></textarea><p class="moi-petit"><span id="moi-bio-n">0</span> / 300 · visible par les joueurs du salon</p></section>
 <section class="moi-bloc" id="moi-trophees"></section>
 <section class="moi-bloc" id="moi-fin"></section>
</div></div></dialog>
<dialog id="moi-autre" aria-label="Profil d’un joueur"><button class="moi-fermer" data-moi="fermer-autre" aria-label="Fermer">✕</button><div id="moi-autre-c"></div></dialog>`);
const page=$('moi-page'), autre=$('moi-autre');
if(window.IntersectionObserver) new IntersectionObserver(e=>page.classList.toggle('moi-defile',!e[0].isIntersecting),{root:page,rootMargin:'-60px 0px 0px 0px'}).observe($('moi-apercu'));
// les trophées et le bouton « Tout effacer » de jeux_profil.js viennent dans la page
$('moi-trophees').append($('profil-tr')); $('moi-fin').append($('profil-fin'));
// sur l'accueil, la carte « Mon profil » se met juste sous le pseudo : on touche son pseudo, on arrive sur sa page
$('pseudo').after($('profil-acc'));

let minOk; function dire(t){ $('moi-ok').textContent=t; clearTimeout(minOk); minOk=setTimeout(()=>$('moi-ok').textContent='',1800); }
function ligneNiveau(d){ const v=P.niveau(d.xp); return `Niveau ${v.n} · ${v.titre}`; }
function apercu(){ if(!page.open) return; const d=P.lire(), v=P.niveau(d.xp), n=$('moi-nom').value.trim()||monNom();
  $('moi-mini').innerHTML=rond(d.av,'profil-mini')+nomHtml(n.slice(0,120),L);
  $('moi-apercu').innerHTML=carte(n,undefined,d.av,moi,ligneNiveau(d))+`<div class="moi-bloc" style="margin-top:12px;gap:6px">${P.jauge(v)}<p class="moi-petit">${v.xp} sur ${v.b} XP pour le niveau ${v.n+1}</p></div>`; }
function stats(){ const d=P.lire(), pref=P.connus(d).sort((a,b)=>d.j[b]-d.j[a])[0], n=(x,t)=>`<div><b>${x}</b>${t}</div>`;
  $('moi-stats').innerHTML=n(d.n,d.n>1?'parties':'partie')+n(d.v,d.v>1?'victoires':'victoire')+n(d.sm,'victoires de suite (record)')+n(d.t.length,d.t.length>1?'trophées':'trophée')+`<div class="profil-tout"><b>${pref?JEUX[pref].ico+' '+JEUX[pref].nom:'Pas encore'}</b>jeu préféré${pref?', '+P.pl(d.j[pref],'partie'):''}</div>`; }
function rafraichir(){ if(!page.open) return; const d=P.lire(), choisi={c:'c:'+L.c,fx:'fx:'+L.fx,ca:'ca:'+L.ca,ban:'ban:'+L.ban,bg:L.ab?'':'bg:'+d.av[1],e:photo?'':'e:'+d.av[0]};
  $('moi-cadres').innerHTML=CADRES.map(([k,n])=>bouton('ca:'+k,dessin(d.av,'',{...L,ca:k},photo)+n)).join('');
  for(const b of page.querySelectorAll('[aria-pressed]')){ const a=b.dataset.moi, k=a.split(':')[0]; b.setAttribute('aria-pressed',choisi[k]===a); }
  for(const i of page.querySelectorAll('[data-coul]')) if(HEX.test(L[i.dataset.coul])&&document.activeElement!==i) i.value=L[i.dataset.coul];
  $('moi-fx').style.cssText=(L.c?`--nc:${L.c};`:'')+(L.c2?`--nc2:${L.c2};`:'');
  $('moi-sansphoto').hidden=!photo; $('moi-bio-n').textContent=$('moi-bio').value.length; apercu(); stats(); }
function remplir(){ $('moi-nom').value=monNom(); $('moi-info-nom').textContent=''; $('moi-bio').value=L.bio; P.resume(); P.pied(false); }
function ouvrir(){ autre.open&&autre.close(); try{ const d=P.lire(); P.ecrire(d); }catch{} remplir(); if(!page.open){ page.classList.remove('moi-defile'); page.showModal?page.showModal():page.setAttribute('open',''); try{ history.pushState({nbMoi:1},''); }catch{} page.scrollTop=0; } rafraichir(); }
function fermer(){ if(page.open) page.close?page.close():page.removeAttribute('open'); }
page.addEventListener('close',()=>{ if(history.state?.nbMoi) history.back(); });
addEventListener('popstate',()=>{ if(page.open) fermer(); });

/* ---------- Changer son pseudo ---------- */
function changerNom(n){ n=String(n).trim().slice(0,5000); if(!n) return 'Écris un pseudo.';
  const dans=S?.j?.[moi]; if(n===monNom()&&(!dans||S.j[moi].n===n)) return '';
  if(dans&&actifs().some(i=>i!==moi&&norme(S.j[i].n)===norme(n)&&S.j[i].n.toLowerCase()===n.toLowerCase())) return 'Ce pseudo est déjà pris dans le salon.';
  try{ localStorage.setItem('nbPseudo',n); }catch{} $('pseudo').value=n; if(pseudo) pseudo=n;
  if(dans){ if(estHote()){ ajouter(moi,n); diffuser(); } else envoyer({ty:'coucou',n}); }
  P.majBoutons(); rafraichir(); dire('✅ Pseudo changé'); return ''; }
$('moi-f-nom').onsubmit=e=>{ e.preventDefault(); $('moi-info-nom').textContent=changerNom($('moi-nom').value); };
$('moi-nom').addEventListener('change',()=>$('moi-info-nom').textContent=changerNom($('moi-nom').value));
$('moi-nom').addEventListener('input',apercu);
$('pseudo').addEventListener('input',()=>P.majBoutons());
let minBio; $('moi-bio').addEventListener('input',()=>{ $('moi-bio-n').textContent=$('moi-bio').value.length; L.bio=$('moi-bio').value; apercu(); clearTimeout(minBio); minBio=setTimeout(sauver,400); });

/* ---------- Photo ou GIF (petite, pour voyager vite) ---------- */
const lireFichier=x=>new Promise((ok,ko)=>{ const r=new FileReader(); r.onload=()=>ok(r.result); r.onerror=ko; r.readAsDataURL(x); });
async function carre(x,cote,q,fond){ const im=new Image(); im.src=await lireFichier(x); await im.decode(); const c=document.createElement('canvas'), m=Math.min(im.width,im.height); c.width=c.height=cote; const g=c.getContext('2d'); g.fillStyle=fond; g.fillRect(0,0,cote,cote); g.drawImage(im,(im.width-m)/2,(im.height-m)/2,m,m,0,0,cote,cote); return c.toDataURL('image/jpeg',q); }
function choisirPhoto(){ const f=document.createElement('input'); f.type='file'; f.accept='image/*'; f.onchange=async()=>{ const x=f.files[0]; if(!x) return; let url='';
  try{ if(x.type==='image/gif'){ if(x.size>PH_GIF){ dire(''); alert('Ce GIF est trop lourd (100 Ko maximum). Choisis-en un plus petit.'); return; } url=await lireFichier(x); }
    else { const fond=L.ab||COULS[P.lire().av[1]][1]; url=await carre(x,160,.82,fond); if(url.length>PH_MAX) url=await carre(x,112,.7,fond); } }catch{ alert('Impossible de lire cette image.'); return; }
  if(!IMG_OK.test(url)||url.length>PH_MAX){ alert('Image trop lourde.'); return; }
  try{ localStorage.setItem(CLEPH,url); }catch{ alert('Pas assez de place sur cet appareil pour garder cette image.'); return; }
  photo=url; sauver(); }; f.click(); }

/* ---------- Clics ---------- */
page.addEventListener('click',e=>{ const b=e.target.closest('[data-moi]'); if(!b) return; const a=b.dataset.moi, i=a.indexOf(':'), k=i<0?a:a.slice(0,i), v=i<0?'':a.slice(i+1);
  if(k==='retour') return fermer(); if(k==='photo') return choisirPhoto();
  if(k==='sansphoto'){ photo=''; try{ localStorage.removeItem(CLEPH); }catch{} return sauver(); }
  if(k==='e'||k==='bg'){ const d=P.lire(), n=+v; d.av=k==='e'?[n,d.av[1]]:[d.av[0],n]; if(!P.avOk(d.av)) return; d.look=1; P.verifier(d); P.ecrire(d);
    if(k==='e'&&photo){ photo=''; try{ localStorage.removeItem(CLEPH); }catch{} } if(k==='bg') L.ab=''; P.resume(); return sauver(); }
  if(['c','fx','ca','ban'].includes(k)){ L[k]=v; if(k==='fx'&&(v==='degrade'||v==='ombre')&&!L.c2) L.c2=v==='ombre'?'#ff6b81':'#6cc5ff'; sauver(); } });
page.addEventListener('input',e=>{ const c=e.target.dataset?.coul; if(!c) return; L[c]=e.target.value; if(c==='c2'&&!['degrade','ombre'].includes(L.fx)) L.fx='degrade'; clearTimeout(minBio); minBio=setTimeout(sauver,120); L=propreLk(L); apercu(); });
// « Tout effacer » (jeux_profil.js) efface aussi le style
document.addEventListener('click',e=>{ if(e.target.closest?.('[data-profil=oui]')){ L={}; photo=''; try{ localStorage.removeItem(CLE); localStorage.removeItem(CLEPH); }catch{} L=propreLk({}); P.majBoutons(); if(page.open){ remplir(); rafraichir(); } } });
// toucher son pseudo (liste des joueurs, bouton « Mon pseudo ») ouvre la page ; toucher un autre joueur montre sa carte
document.addEventListener('click',e=>{ if(e.target.closest?.('#ch-pseudo')){ e.stopPropagation(); e.preventDefault(); ouvrir(); return; }
  const c=e.target.closest?.('#joueurs .jo'); if(!c||!S) return; const id=S.ordre[[...$('joueurs').children].indexOf(c)]; if(!id||!S.j[id]) return;
  if(id===moi) return ouvrir(); const j=S.j[id]; $('moi-autre-c').innerHTML=carte(j.n,j.bot?{}:j.lk||{},j.av||[0,9],id,j.bot?'🤖 Robot':`${+j.pts||0} point${+j.pts>1?'s':''}`); if(j.bot) $('moi-autre-c').querySelector('.profil-av').innerHTML='🤖'; autre.showModal(); },true);
autre.addEventListener('click',e=>{ if(e.target===autre||e.target.closest('[data-moi=fermer-autre]')) autre.close(); });
addEventListener('storage',e=>{ if(e.key===CLE||e.key===CLEPH||e.key===null){ try{ L=propreLk(JSON.parse(localStorage.getItem(CLE))); photo=localStorage.getItem(CLEPH)||''; }catch{} if(!IMG_OK.test(photo)) photo=''; L=propreLk({...L,ph:photo?empreinte(photo):''}); P.majBoutons(); rafraichir(); } });

/* ---------- Bouton de l'accueil : avatar + pseudo stylé ---------- */
function maj(d){ const b=$('profil-acc'); if(!b) return; const n=monNom();
  b.innerHTML=rond(d.av)+`<span class="moi-acc"><span class="moi-acc-n">${n?nomHtml(n.slice(0,200),L):'Mon profil'}</span><small>${ligneNiveau(d)} · ${P.pl(d.t.length,'trophée')} · modifier</small></span><span class="moi-fl" aria-hidden="true">›</span>`;
  b.setAttribute('aria-label','Mon profil : pseudo, couleur, avatar, bio'); apercu(); }

/* ---------- Dans le salon : style des pseudos et chat ---------- */
function decorer(){ if(!S) return; const l=$('joueurs').children; S.ordre.forEach((i,n)=>{ const e=l[n], j=S.j[i]; if(!e?.classList.contains('jo')||!j||j.bot) return; const lk=i===moi?L:j.lk, sig=JSON.stringify(lk||0)+j.n;
  let s=e.querySelector('.nbn'); if(s&&e.nbSig===sig) return; if(!lk&&!s) return; e.nbSig=sig;
  if(!s){ const t=[...e.childNodes].find(x=>x.nodeType===3&&x.textContent.trim()); if(!t) return; s=document.createElement('span'); t.replaceWith(s,' '); } s.outerHTML=nomHtml(j.n,lk||{}); }); }
{ const av=rendre; rendre=()=>{ av(); try{ decorer(); }catch(e){ console.error(e); } }; }
{ const av=message; message=(n,x,mien,o)=>{ av(n,x,mien,o); try{ const lk=!mien&&o?.de&&S?.j[o.de]?.lk, s=lk&&$('fil').lastElementChild?.querySelector('small'); if(s) s.innerHTML=nomHtml(n,lk); }catch{} }; }
// l'hôte range le style reçu (nettoyé) ; jeux_profil.js s'occupe de l'avatar
{ const av=traiter; traiter=(id,a)=>{ if(a?.k==='profil'&&a.lk&&S.j[id]&&!S.j[id].bot) S.j[id].lk=propreLk(a.lk); return av(id,a); }; }
let essai={c:'',n:0,t:0};
setInterval(()=>{ if(!S?.j?.[moi]) return; const s=JSON.stringify(L), pareil=JSON.stringify(S.j[moi].lk||null)===s;
  if(estHote()){ if(S.look!==moi) S.look=moi; if(!pareil){ S.j[moi].lk=propreLk(L); diffuser(); } return; }
  if(pareil){ essai.c=''; return; }
  const neuf=S.look===S.hote; if(!neuf&&S.p!=='salon'&&S.p!=='bilan') return; // vieil hôte : rien pendant un jeu, et trois essais au plus
  const c=S.hote+s; if(essai.c!==c) essai={c,n:0,t:0};
  if(essai.n<(neuf?10:3)&&Date.now()-essai.t>5000){ essai.n++; essai.t=Date.now(); agir({k:'profil',av:[...P.lire().av],lk:propreLk(L)}); } },800);
// photos : demandées à leur propriétaire, vérifiées par leur empreinte
function demander(id,h){ if(!id||!S||photos[h]) return; const t=Date.now(), d=demandes[h]||(demandes[h]={t:0,n:0}); if(t-d.t<5000||d.n>=6) return; d.t=t; d.n++; envoyer({ty:'phd',a:id,h}); }
let envoiPh=0;
window.nbAutre=m=>{ if(m.ty==='phd'){ if(m.a===moi&&photo&&m.h===L.ph&&Date.now()-envoiPh>1500){ envoiPh=Date.now(); envoyer({ty:'ph',h:L.ph,p:photo}); } }
  else if(m.ty==='ph'&&typeof m.p==='string'&&typeof m.h==='string'&&m.p.length<=PH_MAX&&!photos[m.h]&&S&&Object.values(S.j).some(j=>j?.lk?.ph===m.h)&&IMG_OK.test(m.p)&&empreinte(m.p)===m.h) photos[m.h]=m.p; };

P.majBoutons();
return {ouvrir,rond,maj,nomHtml};
})();
if(window.NB_MOI) JEUX_PROFIL.interne.majBoutons(); // les boutons sont redessinés avec le nouveau look
