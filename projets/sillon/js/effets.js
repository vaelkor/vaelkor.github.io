/* Sillon — vue Effets : chaîne d'effets par piste et sur le master, glisser pour réordonner, préréglages */
(function () {
  'use strict';
  const SL = window.SL, h = SL.h;
  const F = SL.Effets = { cible: null };
  let root, list, chain, titre;

  F.init = function () {
    root = SL.$('#v-effets');
    list = h('div', { class: 'fx-cibles', role: 'tablist', 'aria-label': 'Piste' });
    titre = h('h2', null, 'Effets');
    chain = h('div', { class: 'fx-chain' });
    const addBtn = h('button', { class: 'btn plein', onclick: e => addMenu(e) }, '＋ Ajouter un effet');
    const preBtn = h('button', { class: 'btn', onclick: e => presetMenu(e) }, '★ Préréglages');
    const clr = h('button', { class: 'btn danger', onclick: () => { const arr = fxArr(); if (!arr || !arr.length) return; SL.mut('vider', () => { arr.length = 0; }, true); } }, 'Tout retirer');
    root.append(h('div', { class: 'fx-wrap' },
      h('aside', { class: 'panel fx-side' }, h('div', { class: 'panel-h' }, h('h3', null, 'Pistes')), list),
      h('div', { class: 'fx-main' },
        h('div', { class: 'fx-head' }, titre, h('span', { class: 'sp' }), preBtn, addBtn, clr),
        h('div', { class: 'fx-flux', id: 'fxFlux' }),
        chain,
        h('p', { class: 'aide' }, 'Glisse les effets par la poignée ⋮⋮ pour changer l\'ordre (le son passe de gauche à droite). Double-clic sur un bouton = valeur par défaut. Pour automatiser le mix d\'un effet, ouvre la piste dans le Studio → bouton A → « Mix d\'effet ».'))));
    SL.on('change', () => { if (document.body.classList.contains('vue-effets')) F.render(); });
    SL.on('projet', () => { F.cible = null; });
  };
  F.open = function (trackId) { F.cible = trackId; SL.go('effets'); };
  F.show = function () { F.render(); };
  function cibleObj() {
    const P = SL.P;
    if (F.cible === 'master') return { nom: 'Master', fx: P.master.fx, master: true };
    let t = SL.track(F.cible);
    if (!t) { t = P.tracks[0]; F.cible = t ? t.id : 'master'; }
    return t ? t : { nom: 'Master', fx: P.master.fx, master: true };
  }
  const fxArr = () => cibleObj().fx;
  const cibleId = () => cibleObj().master ? 'master' : cibleObj().id;

  F.render = function () {
    const P = SL.P, c = cibleObj();
    list.textContent = '';
    for (const t of P.tracks) list.appendChild(h('button', { class: 'fx-ci' + (F.cible === t.id ? ' on' : ''), role: 'tab', onclick: () => { F.cible = t.id; F.render(); } },
      h('i', { style: { background: SL.couleur(t.couleur) } }), h('span', null, t.nom), t.fx.length ? h('b', null, t.fx.length) : null));
    list.appendChild(h('button', { class: 'fx-ci master' + (c.master ? ' on' : ''), role: 'tab', onclick: () => { F.cible = 'master'; F.render(); } }, h('i'), h('span', null, 'Master'), P.master.fx.length ? h('b', null, P.master.fx.length) : null));
    titre.textContent = c.master ? 'Effets du master' : 'Effets — ' + c.nom;
    // flux du signal
    const flux = SL.$('#fxFlux'); flux.textContent = '';
    flux.append(h('span', { class: 'fl-n' }, c.master ? 'Toutes les pistes' : 'Clips'));
    c.fx.forEach(f => flux.append(h('span', { class: 'fl-a' }, '→'), h('span', { class: 'fl-n' + (f.on ? '' : ' off') }, SL.FX.DEFS[f.type].nom)));
    flux.append(h('span', { class: 'fl-a' }, '→'), h('span', { class: 'fl-n' }, c.master ? 'Volume master → Limiteur → 🔊' : 'Volume · Pan → Master'));
    chain.textContent = '';
    if (c.master) chain.appendChild(masterCard());
    if (!c.fx.length) chain.appendChild(h('div', { class: 'fx-vide' }, h('b', null, 'Aucun effet sur ' + (c.master ? 'le master' : '« ' + c.nom + ' »')), h('span', null, 'Ajoute un effet avec le bouton du haut, ou essaie un préréglage :'),
      h('div', { class: 'rangee', style: { justifyContent: 'center' } }, SL.FX.PRESETS.map(pr => h('button', { class: 'btn', onclick: () => { F.applyPreset(pr); SL.toast('Préréglage « ' + pr.nom + ' » appliqué'); } }, pr.nom)))));
    c.fx.forEach((st, i) => chain.appendChild(card(st, i, c)));
  };
  function masterCard() {
    const P = SL.P;
    return h('div', { class: 'fx-card master-card' },
      h('div', { class: 'fx-card-h' }, h('b', null, 'Sortie master')),
      h('div', { class: 'fx-params' },
        SL.knob({ nom: 'Volume', min: 0, max: 1.5, def: 0.85, val: P.master.vol, fmt: v => SL.gainToDb(v).toFixed(1) + ' dB', onInput: v => { SL.checkpoint('mvol'); P.master.vol = v; SL.E.applyAll(); } }),
        h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: P.master.limit !== false, onchange: e => SL.mut('lim', () => { P.master.limit = e.target.checked; }) }), h('span', null, 'Limiteur (anticipation 3 ms)')),
        h('label', { class: 'fx-sel' }, h('span', null, 'Plafond'), SL.select([['-0.3', '−0,3 dBTP'], ['-1', '−1 dBTP'], ['-2', '−2 dBTP']], String(P.master.ceil != null ? P.master.ceil : -1), v => SL.mut('plafond', () => { P.master.ceil = +v; }))),
        h('button', { class: 'btn', onclick: () => SL.Pro.toggleMeter(true) }, '📈 Mesures (LUFS)')));
  }
  function card(st, i, c) {
    const def = SL.FX.DEFS[st.type];
    const set = (k, v, commit) => { SL.checkpoint('fx' + st.id + k); st.p[k] = v; SL.E.applyFx(cibleId(), st.id); if (commit) SL.changed(); };
    const params = def.params.map(s => {
      if (s.choix) return h('label', { class: 'fx-sel' }, h('span', null, s.nom), SL.select(s.choix, st.p[s.k], v => set(s.k, v, true)));
      if (s.type === 'bool') return h('label', { class: 'tog' }, h('input', { type: 'checkbox', checked: !!st.p[s.k], onchange: e => set(s.k, e.target.checked, true) }), h('span', null, s.nom));
      return SL.knob({ nom: s.nom, min: s.min, max: s.max, def: s.def, val: st.p[s.k], log: s.log, pas: s.pas, unite: s.unite, bipolaire: s.bip, fmt: s.unite === ' Hz' ? (v => v >= 1000 ? (v / 1000).toFixed(v >= 10000 ? 1 : 2) + ' kHz' : Math.round(v) + ' Hz') : s.pas === 1 ? (v => String(Math.round(v))) : null, onInput: v => set(s.k, v) });
    });
    if (def.mix !== false) params.push(SL.knob({ nom: 'Mix', min: 0, max: 1, def: def.mixDef != null ? def.mixDef : 1, val: st.p.mix, cls: 'k-mix', fmt: v => Math.round(v * 100) + ' %', onInput: v => set('mix', v) }));
    const el = h('div', { class: 'fx-card' + (st.on ? '' : ' off'), 'data-id': st.id },
      h('div', { class: 'fx-card-h' },
        h('span', { class: 'grip', title: 'Glisser pour réordonner', 'aria-label': 'Déplacer' }, '⋮⋮'),
        h('button', { class: 'pwr' + (st.on ? ' on' : ''), title: st.on ? 'Désactiver' : 'Activer', 'aria-pressed': st.on ? 'true' : 'false', onclick: () => SL.mut('on', () => { st.on = !st.on; }) }, '⏻'),
        h('span', { class: 'fx-ico' }, def.ico), h('b', null, def.nom), h('span', { class: 'sp' }),
        h('button', { class: 'mini', title: 'Vers la gauche', disabled: i === 0, onclick: () => move(i, -1) }, '‹'),
        h('button', { class: 'mini', title: 'Vers la droite', disabled: i === c.fx.length - 1, onclick: () => move(i, 1) }, '›'),
        h('button', { class: 'mini', title: 'Retirer', onclick: () => SL.mut('retirer', () => { c.fx.splice(c.fx.indexOf(st), 1); }, true) }, '✕')),
      h('div', { class: 'fx-params' }, params));
    // glisser-déposer par la poignée (souris + tactile)
    const grip = el.querySelector('.grip');
    grip.addEventListener('pointerdown', e => {
      e.preventDefault();
      el.classList.add('drag');
      const mv = ev => {
        const under = document.elementFromPoint(ev.clientX, ev.clientY);
        const tgt = under && under.closest('.fx-card:not(.master-card)');
        if (!tgt || tgt === el || tgt.parentNode !== chain) return;
        const r = tgt.getBoundingClientRect();
        const after = ev.clientX > r.left + r.width / 2 || ev.clientY > r.bottom - 4;
        chain.insertBefore(el, after ? tgt.nextSibling : tgt);
      };
      const up = () => {
        window.removeEventListener('pointermove', mv); window.removeEventListener('pointerup', up); window.removeEventListener('pointercancel', up);
        el.classList.remove('drag');
        const ids = SL.$$('.fx-card[data-id]', chain).map(x => x.dataset.id);
        const arr = c.fx;
        if (ids.join() !== arr.map(f => f.id).join()) SL.mut('ordre', () => { const m = new Map(arr.map(f => [f.id, f])); arr.splice(0, arr.length, ...ids.map(id => m.get(id))); }, true);
      };
      // écouteurs sur la fenêtre : déplacer la carte dans le DOM ferait perdre la capture du pointeur
      window.addEventListener('pointermove', mv); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', up);
    });
    return el;
  }
  function move(i, d) { const a = fxArr(); SL.mut('ordre', () => { const [x] = a.splice(i, 1); a.splice(i + d, 0, x); }, true); }
  F.add = function (type, p, target) {
    if (target) F.cible = target;
    const arr = fxArr(); const st = SL.FX.newState(type, p);
    SL.mut('ajout', () => { arr.push(st); }, true);
    return st;
  };
  function addMenu(e) {
    const r = e.currentTarget.getBoundingClientRect();
    SL.menu(r.left, r.bottom + 4, SL.FX.ORDER.map(k => ({ t: SL.FX.DEFS[k].ico + '  ' + SL.FX.DEFS[k].nom, fn: () => F.add(k) })));
  }
  F.applyPreset = function (pr, target, replace) {
    if (target) F.cible = target;
    const arr = fxArr();
    SL.mut('preset', () => { if (replace !== false) arr.length = 0; for (const x of pr.chain) arr.push(SL.FX.newState(x.type, x.p)); }, true);
  };
  function presetMenu(e) {
    const r = e.currentTarget.getBoundingClientRect();
    SL.menu(r.left, r.bottom + 4, SL.FX.PRESETS.map(pr => ({ t: pr.nom, fn: () => { F.applyPreset(pr); SL.toast('Préréglage « ' + pr.nom + ' » appliqué'); } })));
  }
})();
