/* Sillon — outils communs (DOM, événements, WAV, ZIP, petits composants) */
(function () {
  'use strict';
  const SL = window.SL = window.SL || {};

  SL.$ = (s, r) => (r || document).querySelector(s);
  SL.$$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  SL.h = function (tag, props, ...kids) {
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
  let uidN = 0;
  SL.uid = p => (p || 'x') + Date.now().toString(36).slice(-4) + (uidN++).toString(36) + Math.random().toString(36).slice(2, 5);
  SL.clamp = (x, a, b) => x < a ? a : x > b ? b : x;
  SL.lerp = (a, b, t) => a + (b - a) * t;
  SL.dbToGain = db => Math.pow(10, db / 20);
  SL.gainToDb = g => 20 * Math.log10(Math.max(1e-6, g));
  SL.wait = ms => new Promise(r => setTimeout(r, ms));
  SL.isTouch = matchMedia('(pointer:coarse)').matches;
  SL.fmtTime = function (s, dec) {
    if (!isFinite(s)) s = 0;
    const neg = s < 0; s = Math.abs(s);
    const m = Math.floor(s / 60), r = s - m * 60;
    return (neg ? '-' : '') + m + ':' + (r < 10 ? '0' : '') + r.toFixed(dec == null ? 1 : dec);
  };
  SL.fmtBBT = function (s, bpm, num) {
    num = num || 4;
    const beats = Math.max(0, s) * bpm / 60;
    const bar = Math.floor(beats / num), beat = Math.floor(beats % num), six = Math.floor((beats % 1) * 4);
    return (bar + 1) + '.' + (beat + 1) + '.' + (six + 1);
  };
  SL.slug = s => (s || 'sillon').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 40) || 'sillon';
  SL.rng = function (seed) {
    let s = (seed >>> 0) || 1;
    return function () { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; };
  };
  SL.pick = (arr, r) => arr[Math.floor((r || Math.random)() * arr.length)];

  /* ---------- événements ---------- */
  const subs = {};
  SL.on = (ev, fn) => { (subs[ev] = subs[ev] || []).push(fn); };
  SL.off = (ev, fn) => { if (subs[ev]) subs[ev] = subs[ev].filter(f => f !== fn); };
  SL.emit = (ev, d) => { (subs[ev] || []).slice().forEach(fn => { try { fn(d); } catch (e) { console.error(e); } }); };

  /* ---------- toasts, busy, modales ---------- */
  SL.toast = function (msg, type, ms) {
    let box = SL.$('#toasts');
    if (!box) { box = SL.h('div', { id: 'toasts', 'aria-live': 'polite' }); document.body.appendChild(box); }
    const t = SL.h('div', { class: 'toast ' + (type || ''), role: type === 'warn' ? 'alert' : 'status' }, msg);
    box.appendChild(t);
    while (box.children.length > 3) box.firstChild.remove();
    requestAnimationFrame(() => t.classList.add('in'));
    setTimeout(() => { t.classList.remove('in'); setTimeout(() => t.remove(), 300); }, ms || 2600);
  };
  let busyN = 0;
  SL.busy = function (msg, prog) {
    let b = SL.$('#busy');
    if (!b) {
      b = SL.h('div', { id: 'busy', hidden: true }, SL.h('div', { class: 'busy-box' }, SL.h('div', { class: 'busy-spin' }), SL.h('b', { id: 'busyMsg' }), SL.h('div', { class: 'busy-bar' }, SL.h('i', { id: 'busyBar' }))));
      document.body.appendChild(b);
    }
    if (msg === false) { busyN = Math.max(0, busyN - 1); if (!busyN) b.hidden = true; return; }
    if (msg != null && prog == null) busyN++;
    b.hidden = false;
    if (msg) SL.$('#busyMsg').textContent = msg;
    SL.$('#busyBar').style.width = prog == null ? '0%' : Math.round(prog * 100) + '%';
  };
  SL.busyProg = p => { const e = SL.$('#busyBar'); if (e) e.style.width = Math.round(p * 100) + '%'; };
  SL.modal = function (opts) {
    return new Promise(res => {
      const fond = SL.h('div', { class: 'modal' });
      const avant = document.activeElement;
      let ferme = false;
      const fermer = v => {
        if (ferme) return; ferme = true;
        fond.classList.remove('in'); setTimeout(() => fond.remove(), 200); document.removeEventListener('keydown', kd, true);
        if (avant && avant.focus && document.contains(avant)) try { avant.focus({ preventScroll: true }); } catch (e) { }
        res(v);
      };
      // Échap ferme ; Tab reste dans la fenêtre (piège de focus)
      const kd = e => {
        const ms = document.querySelectorAll('.modal'); if (ms[ms.length - 1] !== fond) return;
        if (e.key === 'Escape') { e.stopPropagation(); fermer(null); return; }
        if (e.key === 'Tab') {
          const f = SL.$$('button:not([disabled]),input:not([disabled]),select,textarea,[tabindex="0"]', box).filter(x => x.offsetParent);
          if (!f.length) return;
          const i = f.indexOf(document.activeElement);
          if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
          else if (!e.shiftKey && (i === f.length - 1 || i < 0)) { e.preventDefault(); f[0].focus(); }
        }
      };
      const boutons = (opts.boutons || [{ t: 'OK', v: true, cls: 'plein' }]).map(b => SL.h('button', { class: 'btn ' + (b.cls || ''), onclick: () => { if (b.fn) { const r = b.fn(); if (r === false) return; } fermer(b.v !== undefined ? b.v : b.t); } }, b.t));
      const tid = SL.uid('mt');
      const box = SL.h('div', { class: 'modal-box' + (opts.large ? ' large' : ''), role: 'dialog', 'aria-modal': 'true', 'aria-labelledby': tid },
        SL.h('div', { class: 'modal-h' }, SL.h('h3', { id: tid }, opts.titre || ''), SL.h('button', { class: 'ib', 'aria-label': 'Fermer', onclick: () => fermer(null) }, '✕')),
        SL.h('div', { class: 'modal-c' }, opts.corps || ''),
        boutons.length ? SL.h('div', { class: 'modal-b' }, boutons) : null);
      fond.appendChild(box);
      fond.addEventListener('pointerdown', e => { if (e.target === fond) fermer(null); });
      document.addEventListener('keydown', kd, true);
      document.body.appendChild(fond);
      requestAnimationFrame(() => fond.classList.add('in'));
      const f = box.querySelector('input:not([type=checkbox]),select') || box.querySelector('.modal-b .plein') || box.querySelector('.modal-b button'); if (f) setTimeout(() => f.focus(), 50);
    });
  };
  SL.confirm = (titre, texte, ok) => SL.modal({ titre, corps: SL.h('p', null, texte), boutons: [{ t: 'Annuler', v: false }, { t: ok || 'Confirmer', v: true, cls: 'plein' }] });
  SL.prompt = async function (titre, val) {
    const inp = SL.h('input', { type: 'text', value: val || '', maxlength: 60, class: 'champ' });
    inp.addEventListener('keydown', e => { if (e.key === 'Enter') box.querySelector('.modal-b .plein').click(); });
    const p = SL.modal({ titre, corps: inp, boutons: [{ t: 'Annuler', v: null }, { t: 'OK', cls: 'plein', fn: () => { inp._v = inp.value; } }] });
    const box = document.querySelector('.modal:last-child');
    const r = await p; return r === 'OK' ? inp._v : null;
  };

  /* ---------- WAV ---------- */
  // encodage WAV 16/24 bits (dither TPDF) ou 32 bits flottant — implémenté dans sonie.js (partagé avec le worker)
  SL.encodeWav = (chs, sr, bits, dither) => window.SLDSP.encodeWav(chs, sr, bits || 16, dither);
  SL.bufChans = b => { const a = []; for (let c = 0; c < b.numberOfChannels; c++) a.push(b.getChannelData(c)); return a; };
  SL.wavBlob = (buf, bits) => new Blob([SL.encodeWav(SL.bufChans(buf), buf.sampleRate, bits)], { type: 'audio/wav' });

  /* ---------- ZIP (stockage sans compression) ---------- */
  const crcT = (() => { const t = new Uint32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xEDB88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; } return t; })();
  const crc32 = u8 => { let c = 0xFFFFFFFF; for (let i = 0; i < u8.length; i++) c = crcT[(c ^ u8[i]) & 255] ^ (c >>> 8); return (c ^ 0xFFFFFFFF) >>> 0; };
  SL.zip = function (files) {
    const enc = new TextEncoder(), parts = [], central = []; let off = 0;
    for (const f of files) {
      const name = enc.encode(f.name), data = f.data instanceof Uint8Array ? f.data : new Uint8Array(f.data), crc = crc32(data);
      const lh = new DataView(new ArrayBuffer(30));
      lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true); lh.setUint16(8, 0, true);
      lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, data.length, true); lh.setUint16(26, name.length, true);
      parts.push(lh.buffer, name, data);
      const ch = new DataView(new ArrayBuffer(46));
      ch.setUint32(0, 0x02014b50, true); ch.setUint16(4, 20, true); ch.setUint16(6, 20, true); ch.setUint16(8, 0x0800, true);
      ch.setUint32(16, crc, true); ch.setUint32(20, data.length, true); ch.setUint32(24, data.length, true); ch.setUint16(28, name.length, true); ch.setUint32(42, off, true);
      central.push(ch.buffer, name);
      off += 30 + name.length + data.length;
    }
    const csz = central.reduce((a, b) => a + (b.byteLength || b.length), 0);
    const end = new DataView(new ArrayBuffer(22));
    end.setUint32(0, 0x06054b50, true); end.setUint16(8, files.length, true); end.setUint16(10, files.length, true); end.setUint32(12, csz, true); end.setUint32(16, off, true);
    return new Blob([...parts, ...central, end.buffer], { type: 'application/zip' });
  };
  SL.download = function (blob, name) {
    const a = SL.h('a', { href: URL.createObjectURL(blob), download: name });
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 20000);
  };

  /* ---------- bouton rotatif ---------- */
  // opts: {nom, min, max, val, def, log, pas, unite, fmt, onInput(v), onCommit(v), petit, bipolaire}
  SL.knob = function (o) {
    const el = SL.h('div', { class: 'knob' + (o.petit ? ' petit' : '') + (o.cls ? ' ' + o.cls : ''), tabindex: 0, role: 'slider', 'aria-label': o.nom });
    const svg = '<svg viewBox="0 0 48 48"><circle class="k-bg" cx="24" cy="24" r="19"/><path class="k-tr" d=""/><path class="k-val" d=""/><circle class="k-cap" cx="24" cy="24" r="13"/><line class="k-ptr" x1="24" y1="24" x2="24" y2="13"/></svg>';
    el.innerHTML = svg;
    const lab = SL.h('span', { class: 'k-lab' }, o.nom || ''), val = SL.h('span', { class: 'k-val-t' });
    el.appendChild(val); el.appendChild(lab);
    const min = o.min, max = o.max, log = !!o.log;
    const toN = v => log ? Math.log(v / min) / Math.log(max / min) : (v - min) / (max - min);
    const fromN = n => { n = SL.clamp(n, 0, 1); let v = log ? min * Math.pow(max / min, n) : min + n * (max - min); if (o.pas) v = Math.round(v / o.pas) * o.pas; return v; };
    const arc = (a0, a1) => { const r = 19, p = a => [24 + r * Math.sin(a), 24 - r * Math.cos(a)]; const [x0, y0] = p(a0), [x1, y1] = p(a1); return `M${x0.toFixed(2)} ${y0.toFixed(2)}A${r} ${r} 0 ${Math.abs(a1 - a0) > Math.PI ? 1 : 0} ${a1 > a0 ? 1 : 0} ${x1.toFixed(2)} ${y1.toFixed(2)}`; };
    const A0 = -2.35, A1 = 2.35;
    el.querySelector('.k-tr').setAttribute('d', arc(A0, A1));
    let v = o.val != null ? o.val : o.def;
    const fmt = o.fmt || (x => (Math.abs(x) >= 100 ? Math.round(x) : Math.abs(x) >= 10 ? x.toFixed(1) : x.toFixed(2)) + (o.unite || ''));
    function draw() {
      const n = toN(v), a = A0 + n * (A1 - A0);
      const base = o.bipolaire ? 0 : A0;
      el.querySelector('.k-val').setAttribute('d', Math.abs(a - base) < 0.01 ? '' : arc(Math.min(base, a), Math.max(base, a)));
      el.querySelector('.k-ptr').setAttribute('transform', `rotate(${a * 180 / Math.PI} 24 24)`);
      val.textContent = fmt(v);
      el.setAttribute('aria-valuenow', v);
    }
    function set(nv, commit) { v = fromN(toN(nv)); draw(); if (o.onInput) o.onInput(v); if (commit && o.onCommit) o.onCommit(v); }
    let drag = null;
    el.addEventListener('pointerdown', e => { e.preventDefault(); try { el.setPointerCapture(e.pointerId); } catch (_) { } drag = { y: e.clientY, x: e.clientX, n: toN(v) }; el.classList.add('actif'); el.focus({ preventScroll: true }); });
    el.addEventListener('pointermove', e => { if (!drag) return; const d = (drag.y - e.clientY + (e.clientX - drag.x) * 0.5) / (e.shiftKey ? 600 : 160); set(fromN(drag.n + d)); });
    const fin = () => { if (!drag) return; drag = null; el.classList.remove('actif'); if (o.onCommit) o.onCommit(v); };
    el.addEventListener('pointerup', fin); el.addEventListener('pointercancel', fin);
    el.addEventListener('dblclick', () => set(o.def != null ? o.def : min, true));
    el.addEventListener('wheel', e => { e.preventDefault(); set(fromN(toN(v) - Math.sign(e.deltaY) * (e.shiftKey ? 0.005 : 0.03)), true); }, { passive: false });
    el.addEventListener('keydown', e => {
      const st = e.shiftKey ? 0.005 : 0.03;
      if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); e.stopPropagation(); set(fromN(toN(v) + st), true); }
      else if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); e.stopPropagation(); set(fromN(toN(v) - st), true); }
    });
    draw();
    el.setVal = nv => { v = nv; draw(); };
    el.getVal = () => v;
    el.setNorm = (n, commit) => set(fromN(n), commit); // pilotage externe (MIDI)
    el.setAttribute('aria-valuemin', min); el.setAttribute('aria-valuemax', max);
    return el;
  };

  /* ---------- curseur horizontal ---------- */
  SL.slider = function (o) {
    const inp = SL.h('input', { type: 'range', min: o.min, max: o.max, step: o.pas || 'any', value: o.val, 'aria-label': o.nom || '' });
    const out = SL.h('output', null);
    const fmt = o.fmt || (x => (+x).toFixed(2));
    const maj = () => { out.textContent = fmt(+inp.value); inp.style.setProperty('--p', ((inp.value - o.min) / (o.max - o.min) * 100) + '%'); };
    inp.addEventListener('input', () => { maj(); if (o.onInput) o.onInput(+inp.value); });
    inp.addEventListener('change', () => { if (o.onCommit) o.onCommit(+inp.value); });
    inp.addEventListener('dblclick', () => { if (o.def != null) { inp.value = o.def; maj(); if (o.onInput) o.onInput(o.def); if (o.onCommit) o.onCommit(o.def); } });
    maj();
    const el = SL.h('label', { class: 'slider' + (o.cls ? ' ' + o.cls : '') }, SL.h('span', null, o.nom || ''), inp, out);
    el.input = inp; el.setVal = v => { inp.value = v; maj(); };
    return el;
  };

  SL.select = function (opts, val, onChange, attrs) {
    const s = SL.h('select', attrs || null, opts.map(([v, t]) => SL.h('option', { value: v, selected: String(v) === String(val) }, t)));
    if (onChange) s.addEventListener('change', () => onChange(s.value));
    return s;
  };

  SL.canvasFit = function (cv, w, h) {
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    const W = Math.max(1, Math.round(w * dpr)), H = Math.max(1, Math.round(h * dpr));
    if (cv.width !== W || cv.height !== H) { cv.width = W; cv.height = H; cv.style.width = w + 'px'; cv.style.height = h + 'px'; }
    const g = cv.getContext('2d'); g.setTransform(dpr, 0, 0, dpr, 0, 0);
    return g;
  };
  SL.rrect = function (g, x, y, w, h, r) {
    r = Math.min(r, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.arcTo(x + w, y, x + w, y + h, r); g.arcTo(x + w, y + h, x, y + h, r); g.arcTo(x, y + h, x, y, r); g.arcTo(x, y, x + w, y, r); g.closePath();
  };

  SL.NOTES = ['Do', 'Do♯', 'Ré', 'Mi♭', 'Mi', 'Fa', 'Fa♯', 'Sol', 'La♭', 'La', 'Si♭', 'Si'];
  SL.NOTES_EN = ['C', 'C#', 'D', 'Eb', 'E', 'F', 'F#', 'G', 'Ab', 'A', 'Bb', 'B'];
  SL.keyName = k => k ? SL.NOTES[k.tonic] + (k.mode === 'min' ? ' mineur' : ' majeur') : '—';
  SL.keyShort = k => k ? SL.NOTES_EN[k.tonic] + (k.mode === 'min' ? 'm' : '') : '';
})();
