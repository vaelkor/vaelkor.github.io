/* Bobine — outils communs : DOM, événements, toasts, modales, IndexedDB, easing */
(function () {
  'use strict';
  const BB = window.BB = window.BB || {};

  BB.$ = (s, r) => (r || document).querySelector(s);
  BB.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  BB.h = function (tag, props, ...kids) {
    const el = document.createElement(tag);
    if (props) for (const k in props) {
      const v = props[k];
      if (v == null || v === false) continue;
      if (k === 'class') el.className = v;
      else if (k === 'style' && typeof v === 'object') { for (const sk in v) { if (sk.startsWith('--')) el.style.setProperty(sk, v[sk]); else el.style[sk] = v[sk]; } }
      else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
      else if (k === 'html') el.innerHTML = v;
      else if (k === 'text') el.textContent = v;
      else if (k in el && typeof v !== 'string') el[k] = v;
      else el.setAttribute(k, v === true ? '' : v);
    }
    for (const c of kids.flat(3)) if (c != null && c !== false) el.appendChild(c instanceof Node ? c : document.createTextNode(String(c)));
    return el;
  };
  BB.svg = function (d, cls) {
    const s = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    s.setAttribute('viewBox', '0 0 24 24'); if (cls) s.setAttribute('class', cls);
    s.innerHTML = d.startsWith('<') ? d : '<path d="' + d + '"/>';
    return s;
  };
  let uidN = 0;
  BB.uid = p => (p || 'x') + Date.now().toString(36).slice(-5) + (uidN++).toString(36) + Math.random().toString(36).slice(2, 6);
  BB.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  BB.lerp = (a, b, t) => a + (b - a) * t;
  BB.wait = ms => new Promise(r => setTimeout(r, ms));
  BB.raf = () => new Promise(r => requestAnimationFrame(r));
  BB.isTouch = matchMedia('(pointer:coarse)').matches;
  BB.dbToGain = db => Math.pow(10, db / 20);
  BB.esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  BB.slug = s => (s || 'bobine').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 40) || 'bobine';
  BB.rng = function (seed) {
    let s = (seed >>> 0) || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  };
  BB.hash = function (n) { n = (n << 13) ^ n; return 1 - ((n * (n * n * 15731 + 789221) + 1376312589) & 0x7fffffff) / 1073741824; };
  BB.fmtTime = function (s, dec) {
    if (!isFinite(s)) s = 0;
    const neg = s < 0; s = Math.abs(s);
    const m = Math.floor(s / 60), r = s - m * 60;
    return (neg ? '-' : '') + m + ':' + (r < 10 ? '0' : '') + r.toFixed(dec == null ? 1 : dec);
  };
  BB.fmtTC = function (s, fps) {
    fps = fps || 30; if (!isFinite(s) || s < 0) s = 0;
    const f = Math.round(s * fps), ff = f % fps, ts = Math.floor(f / fps), ss = ts % 60, mm = Math.floor(ts / 60) % 60, hh = Math.floor(ts / 3600);
    const p = n => (n < 10 ? '0' : '') + n;
    return (hh ? p(hh) + ':' : '') + p(mm) + ':' + p(ss) + ':' + p(ff);
  };
  BB.fmtTaille = b => b < 1024 ? b + ' o' : b < 1048576 ? (b / 1024).toFixed(0) + ' Ko' : (b / 1048576).toFixed(1).replace('.', ',') + ' Mo';
  BB.hex2rgb = function (h) {
    h = (h || '#000').replace('#', ''); if (h.length === 3) h = h.split('').map(c => c + c).join('');
    const n = parseInt(h, 16) || 0; return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  };
  BB.debounce = function (fn, ms) { let t; return function () { clearTimeout(t); const a = arguments; t = setTimeout(() => fn.apply(null, a), ms); }; };
  BB.download = function (blob, nom) {
    const a = BB.h('a', { href: URL.createObjectURL(blob), download: nom });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 60000);
  };
  BB.ls = {
    get(k, d) { try { const v = localStorage.getItem('bobine-' + k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
    set(k, v) { try { localStorage.setItem('bobine-' + k, JSON.stringify(v)); } catch (e) { } }
  };

  /* ---------- easing ---------- */
  BB.EASES = {
    lin: { nom: 'Linéaire', f: t => t },
    douce: { nom: 'Douce', f: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2 },
    entree: { nom: 'Accélère', f: t => t * t * t },
    sortie: { nom: 'Ralentit', f: t => 1 - Math.pow(1 - t, 3) },
    rebond: { nom: 'Rebond', f: t => { const n = 7.5625, d = 2.75; if (t < 1 / d) return n * t * t; if (t < 2 / d) return n * (t -= 1.5 / d) * t + .75; if (t < 2.5 / d) return n * (t -= 2.25 / d) * t + .9375; return n * (t -= 2.625 / d) * t + .984375; } },
    elastique: { nom: 'Élastique', f: t => t === 0 || t === 1 ? t : Math.pow(2, -10 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI / 3)) + 1 },
    depasse: { nom: 'Dépasse', f: t => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); } },
    palier: { nom: 'Palier', f: t => t < 1 ? 0 : 1 }
  };
  BB.ease = (k, t) => (BB.EASES[k] || BB.EASES.lin).f(BB.clamp(t, 0, 1));

  /* ---------- événements ---------- */
  const subs = {};
  BB.on = (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); };
  BB.emit = (ev, d) => { (subs[ev] || []).slice().forEach(fn => { try { fn(d); } catch (e) { console.error(e); } }); };

  /* ---------- toasts, attente, modales ---------- */
  BB.toast = function (msg, type, ms) {
    let box = BB.$('#toasts');
    if (!box) { box = BB.h('div', { id: 'toasts', 'aria-live': 'polite' }); document.body.appendChild(box); }
    const t = BB.h('div', { class: 'toast ' + (type || '') }, msg);
    box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove();
    requestAnimationFrame(() => t.classList.add('in'));
    setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, ms || 2600);
  };
  let busyN = 0;
  BB.busy = function (msg, prog) {
    let b = BB.$('#busy');
    if (!b) {
      b = BB.h('div', { id: 'busy', hidden: true }, BB.h('div', { class: 'busy-box' }, BB.h('div', { class: 'busy-spin' }), BB.h('b', { id: 'busyMsg' }), BB.h('div', { class: 'busy-bar' }, BB.h('i', { id: 'busyBar' }))));
      document.body.appendChild(b);
    }
    if (msg === false) { busyN = Math.max(0, busyN - 1); if (!busyN) b.hidden = true; return; }
    if (msg != null && prog == null) busyN++;
    b.hidden = false;
    if (msg) BB.$('#busyMsg').textContent = msg;
    BB.$('#busyBar').style.width = prog == null ? '0%' : Math.round(prog * 100) + '%';
  };
  BB.busyProg = p => { const e = BB.$('#busyBar'); if (e) e.style.width = Math.round(p * 100) + '%'; };

  BB.modal = function (o) {
    const fermer = () => { m.classList.remove('in'); setTimeout(() => m.remove(), 180); document.removeEventListener('keydown', onKey, true); if (o.onClose) o.onClose(); };
    const onKey = e => { if (e.key === 'Escape' && !o.bloque) { e.stopPropagation(); fermer(); } };
    const corps = BB.h('div', { class: 'modal-c' });
    if (o.corps) corps.append(...[].concat(o.corps).filter(x => x != null && x !== false));
    const bas = BB.h('div', { class: 'modal-b' });
    (o.boutons || []).forEach(b => bas.appendChild(BB.h('button', {
      class: 'btn ' + (b.cls || ''), onclick: async () => { const r = b.action ? await b.action() : null; if (r !== false) fermer(); }
    }, b.txt)));
    const box = BB.h('div', { class: 'modal-box ' + (o.large ? 'large' : '') + (o.tres ? ' tres' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-label': o.titre || '' },
      BB.h('div', { class: 'modal-h' }, BB.h('h3', null, o.titre || ''), o.bloque ? null : BB.h('button', { class: 'tb fermer', 'aria-label': 'Fermer', title: 'Fermer (Échap)', onclick: fermer }, '✕')),
      corps, (o.boutons && o.boutons.length) ? bas : null);
    const m = BB.h('div', { class: 'modal' + (o.cls ? ' ' + o.cls : '') }, box);
    m.addEventListener('pointerdown', e => { if (e.target === m && !o.bloque) fermer(); });
    document.body.appendChild(m);
    document.addEventListener('keydown', onKey, true);
    requestAnimationFrame(() => m.classList.add('in'));
    return { el: m, corps, fermer, box };
  };
  BB.confirm = (msg, oui, titre) => new Promise(res => {
    let r = false;
    BB.modal({ titre: titre || 'Confirmer', corps: BB.h('p', null, msg), onClose: () => res(r), boutons: [{ txt: 'Annuler' }, { txt: oui || 'OK', cls: 'plein', action: () => { r = true; } }] });
  });
  BB.demande = (titre, val, label) => new Promise(res => {
    let r = null;
    const inp = BB.h('input', { class: 'champ', value: val || '', 'aria-label': label || titre });
    const m = BB.modal({ titre, corps: [label ? BB.h('p', { class: 'petit' }, label) : null, inp], onClose: () => res(r), boutons: [{ txt: 'Annuler' }, { txt: 'Valider', cls: 'plein', action: () => { r = inp.value; } }] });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') { r = inp.value; m.fermer(); } });
    setTimeout(() => { inp.focus(); inp.select(); }, 50);
  });

  /* menu contextuel */
  BB.menu = function (x, y, items) {
    BB.$$('.ctx-menu').forEach(m => m.remove());
    const m = BB.h('div', { class: 'ctx-menu', role: 'menu' });
    items.forEach(it => {
      if (!it) return;
      if (it === '-') { m.appendChild(BB.h('hr')); return; }
      m.appendChild(BB.h('button', { role: 'menuitem', disabled: !!it.off, onclick: () => { m.remove(); it.action(); } }, BB.h('span', null, it.txt), it.kbd ? BB.h('kbd', null, it.kbd) : null));
    });
    document.body.appendChild(m);
    const r = m.getBoundingClientRect();
    m.style.left = Math.max(4, Math.min(x, innerWidth - r.width - 6)) + 'px';
    m.style.top = Math.max(4, Math.min(y, innerHeight - r.height - 6)) + 'px';
    const off = e => { if (!m.contains(e.target)) { m.remove(); document.removeEventListener('pointerdown', off, true); } };
    setTimeout(() => document.addEventListener('pointerdown', off, true), 0);
    return m;
  };

  /* ---------- IndexedDB ---------- */
  let dbP = null;
  function db() {
    if (dbP) return dbP;
    dbP = new Promise((res, rej) => {
      let r;
      try { r = indexedDB.open('bobine', 1); } catch (e) { rej(e); return; }
      r.onupgradeneeded = () => {
        const d = r.result;
        if (!d.objectStoreNames.contains('medias')) d.createObjectStore('medias', { keyPath: 'id' });
        if (!d.objectStoreNames.contains('projets')) d.createObjectStore('projets', { keyPath: 'id' });
      };
      r.onsuccess = () => res(r.result);
      r.onerror = () => rej(r.error);
    });
    return dbP;
  }
  function tx(store, mode, fn) {
    return db().then(d => new Promise((res, rej) => {
      const t = d.transaction(store, mode), s = t.objectStore(store);
      let out; const r = fn(s);
      if (r) r.onsuccess = () => { out = r.result; };
      t.oncomplete = () => res(out); t.onerror = () => rej(t.error); t.onabort = () => rej(t.error);
    }));
  }
  BB.idb = {
    get: (s, k) => tx(s, 'readonly', st => st.get(k)),
    put: (s, v) => tx(s, 'readwrite', st => st.put(v)),
    del: (s, k) => tx(s, 'readwrite', st => st.delete(k)),
    all: s => tx(s, 'readonly', st => st.getAll()),
    keys: s => tx(s, 'readonly', st => st.getAllKeys())
  };
})();
