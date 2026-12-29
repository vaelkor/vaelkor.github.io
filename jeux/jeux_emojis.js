'use strict';
/* Emojis sur ordinateur : un petit bouton 😊 apparaît à côté du champ où l'on écrit, et ouvre une grille d'emojis.
   (Sur téléphone, le clavier a déjà ses emojis : on ne montre rien.) */
(()=>{ if(typeof robot!=='undefined'&&robot) return;
const LISTE={'😊':'😀 😁 😂 🤣 😅 😊 😇 🙂 😉 😍 🥰 😘 😋 😜 🤪 😎 🤩 🥳 😏 😌 😴 🤤 😬 🙄 😳 🥺 😢 😭 😤 😡 🤬 😱 😨 😰 🤯 🤔 🤫 🤭 🫠 😶 😐 😑 🤐 🥴 🤢 🤮 🤧 😷 🤒 🤕 😈 👿 💀 ☠️ 👻 👽 🤖 💩 🤡 🙈 🙉 🙊',
 '❤️':'❤️ 🧡 💛 💚 💙 💜 🖤 🤍 🤎 💔 ❣️ 💕 💞 💓 💗 💖 💘 💝 💋 💌 💯 💢 💥 💫 💦 💨 🔥 ✨ ⭐ 🌟 ⚡ 🌈 ☀️ 🌙 🌚',
 '👍':'👍 👎 👌 🤌 ✌️ 🤞 🤟 🤘 🤙 👈 👉 👆 👇 ☝️ ✋ 🖐️ 👋 🤚 👏 🙌 🫶 👐 🤲 🤝 🙏 💪 🦾 🖕 ✍️ 💅 👀 👁️ 👅 👄 🧠',
 '🎮':'🎮 🕹️ 🎲 🎯 🏆 🥇 🥈 🥉 🎉 🎊 🎁 🎈 🎂 🍕 🍔 🍟 🌭 🍿 🍩 🍪 🍫 🍬 🍭 🧃 ☕ 🍺 🥤 ⚽ 🏀 🏈 🎾 🏐 🎳 🏓 🎸 🎧 🎤 🎬 📸 📱 💻 ⌚ 💸 💰 💎 🔑 🗝️ 🔒 🔪 🗡️ 💣 🧨 🪄',
 '🐶':'🐶 🐱 🐭 🐹 🐰 🦊 🐻 🐼 🐨 🐯 🦁 🐮 🐷 🐸 🐵 🐔 🐧 🐦 🦆 🦉 🦇 🐺 🐴 🦄 🐝 🦋 🐌 🐞 🐢 🐍 🦖 🐙 🦑 🦀 🐠 🐬 🐳 🦈 🐊 🌸 🌹 🌻 🌵 🌲 🍀 🍁 🍄 🌊',
 '✅':'✅ ❌ ❓ ❗ ‼️ ⁉️ 💤 🆗 🆕 🆒 🔝 ⬆️ ⬇️ ⬅️ ➡️ 🔄 ⏳ ⌛ ⏰ 🔔 🔕 📢 💬 💭 🗯️ ♻️ ⚠️ 🚫 ⛔ 🔞 🏳️ 🏴 🏁 🚩 🇫🇷'};
const fin=matchMedia('(pointer:fine)'); let champ=null, ouvert=false, onglet='😊', cache=0;
const st=document.createElement('style'); st.textContent=`body{overflow-wrap:anywhere}
.emo-b{position:fixed;z-index:9990;width:30px;height:30px;padding:0;border-radius:50%;border:0;background:#332f6e;font-size:17px;line-height:30px;cursor:pointer;box-shadow:0 2px 8px #0007}
.emo-b:hover{background:#4a4590}
.emo-p{position:fixed;z-index:9991;width:316px;max-width:calc(100vw - 16px);background:#211d4f;border:1px solid #4a4590;border-radius:14px;box-shadow:0 10px 30px #000a;padding:6px;color:#fff;font:14px system-ui}
.emo-o{display:flex;gap:2px;margin-bottom:4px}.emo-o button{flex:1;border:0;background:none;border-radius:8px;font-size:18px;padding:4px;cursor:pointer}.emo-o button.on{background:#3b3680}
.emo-g{display:grid;grid-template-columns:repeat(8,1fr);gap:1px;max-height:210px;overflow-y:auto}
.emo-g button{border:0;background:none;font-size:22px;padding:3px 0;border-radius:8px;cursor:pointer;line-height:1.2}.emo-g button:hover{background:#3b3680}`;
document.head.append(st);
const b=document.createElement('button'); b.type='button'; b.className='emo-b'; b.textContent='😊'; b.title='Emojis'; b.setAttribute('aria-label','Ajouter un emoji'); b.hidden=true;
const p=document.createElement('div'); p.className='emo-p'; p.hidden=true; p.setAttribute('role','dialog'); p.setAttribute('aria-label','Emojis');
document.body.append(b,p);
const texte=el=>el&&((el.tagName==='INPUT'&&/^(text|search|)$/.test(el.type||'')&&!/^(code|p-mdp)$/.test(el.id)&&el.inputMode!=='numeric'&&el.inputMode!=='decimal')||el.tagName==='TEXTAREA')&&!el.readOnly&&!el.disabled;
function placer(){ if(!champ||!champ.isConnected||!fin.matches){ b.hidden=true; p.hidden=true; ouvert=false; return; }
 const r=champ.getBoundingClientRect(); if(!r.width){ b.hidden=true; return; }
 b.hidden=false; b.style.left=Math.min(innerWidth-34,r.right-34)+'px'; b.style.top=(r.top+(r.height-30)/2)+'px';
 if(ouvert){ p.hidden=false; const h=p.offsetHeight, w=p.offsetWidth, bas=r.bottom+6+h<innerHeight; p.style.top=(bas?r.bottom+6:Math.max(6,r.top-6-h))+'px'; p.style.left=Math.max(8,Math.min(innerWidth-w-8,r.right-w))+'px'; } else p.hidden=true; }
function grille(){ p.innerHTML=`<div class="emo-o">${Object.keys(LISTE).map(k=>`<button type="button" data-emo-o="${k}" class="${k===onglet?'on':''}">${k}</button>`).join('')}</div><div class="emo-g">${LISTE[onglet].split(' ').map(e=>`<button type="button" data-emo="${e}" aria-label="${e}">${e}</button>`).join('')}</div>`; }
function inserer(e){ if(!champ||!champ.isConnected) return; const a=champ.selectionStart??champ.value.length, z=champ.selectionEnd??a; champ.setRangeText(e,a,z,'end'); champ.dispatchEvent(new Event('input',{bubbles:true})); champ.focus(); }
/* garder le champ actif quand on clique sur le bouton ou la grille */
for(const el of [b,p]) el.addEventListener('mousedown',e=>e.preventDefault());
b.addEventListener('click',()=>{ ouvert=!ouvert; if(ouvert) grille(); placer(); champ?.focus(); });
p.addEventListener('click',e=>{ const o=e.target.closest('[data-emo-o]'); if(o){ onglet=o.dataset.emoO; grille(); placer(); return; } const x=e.target.closest('[data-emo]'); if(x) inserer(x.dataset.emo); });
document.addEventListener('focusin',e=>{ if(texte(e.target)){ clearTimeout(cache); if(champ!==e.target){ champ=e.target; ouvert=false; } placer(); } });
document.addEventListener('focusout',()=>{ clearTimeout(cache); cache=setTimeout(()=>{ if(!texte(document.activeElement)){ champ=null; placer(); } },150); });
document.addEventListener('keydown',e=>{ if(e.key==='Escape'&&ouvert){ ouvert=false; placer(); } });
addEventListener('resize',placer); addEventListener('scroll',placer,true); setInterval(()=>{ if(champ) placer(); },400);
})();
