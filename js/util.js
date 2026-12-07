/* Gate 20/20 — shared helpers */
window.G2 = window.G2 || {};
window.G2.views = window.G2.views || {};
window.G2.ui = window.G2.ui || {};
(function (G) {
  'use strict';

  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const pad = (n) => String(n).padStart(2, '0');
  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-3);

  function iso(d = new Date()) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseISO(s) { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); }
  function addDays(s, n) { const d = parseISO(s); d.setDate(d.getDate() + n); return iso(d); }
  function daysBetween(a, b) { return Math.round((parseISO(b) - parseISO(a)) / 864e5); }
  function fmtDate(s, opt) { return parseISO(s).toLocaleDateString(undefined, opt || { weekday: 'short', day: 'numeric', month: 'short' }); }
  function fmtLong(s) { return fmtDate(s, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); }
  function hm(min) { min = Math.max(0, Math.round(min)); const h = Math.floor(min / 60), m = min % 60; return h ? `${h}h ${pad(m)}m` : `${m}m`; }
  function hrs(x) { x = Number(x) || 0; return (Math.round(x * 10) / 10).toFixed(1).replace(/\.0$/, '') + 'h'; }
  function toMin(t) { const [h, m] = String(t).split(':').map(Number); return (h || 0) * 60 + (m || 0); }
  function nowMin() { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); }
  function mmss(sec) { sec = Math.max(0, Math.ceil(sec)); return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); }
  function debounce(fn, ms) { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; }
  function range(a, b) { const out = []; for (let i = a; i < b; i++) out.push(i); return out; }
  function sum(a) { return a.reduce((s, v) => s + (Number(v) || 0), 0); }
  function avg(a) { const f = a.filter((v) => v != null && !isNaN(v)); return f.length ? sum(f) / f.length : null; }
  function pct(v) { return v == null ? '—' : Math.round(v * 100) + '%'; }
  function hashNum(str) { let h = 2166136261; for (const c of String(str)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return Math.abs(h); }

  function h(html) { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content.firstElementChild; }

  /* ---------- Icons (pictogram style, 24x24 strokes) ---------- */
  const P = {
    plane: '<path class="f" d="M21.5 15.6 13.9 11.8V5.5a1.9 1.9 0 0 0-3.8 0v6.3L2.5 15.6v2l7.6-2.2v4.1l-2.2 1.6V22L12 21l4.1 1v-.9l-2.2-1.6v-4.1l7.6 2.2z"/>',
    depart: '<path d="M3 20h18"/><path d="M5.5 14.5 3 11l1.6-.6 2.4 1.7 3.6-1.3L6.4 5.5l2-.7 6.2 4 4.1-1.5a1.7 1.7 0 0 1 1.2 3.2L7.5 15z"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3.2 2"/>',
    timer: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 1.5M9 2h6M12 2v3"/>',
    calendar: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M16 3v4M8 3v4M3 10h18"/><path d="M8 14h2M14 14h2M8 17h2"/>',
    drop: '<path d="M12 3s6.5 7.2 6.5 11.5a6.5 6.5 0 0 1-13 0C5.5 10.2 12 3 12 3z"/><path d="M9 15a3 3 0 0 0 3 3"/>',
    chart: '<path d="M3 21h18"/><path d="M6 17v-5M11 17V6M16 17v-8M20.5 17v-3"/>',
    globe: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c2.6 2.6 3.8 5.6 3.8 9s-1.2 6.4-3.8 9c-2.6-2.6-3.8-5.6-3.8-9S9.4 5.6 12 3z"/>',
    ticket: '<path d="M3 8a2 2 0 0 0 2-2h14a2 2 0 0 0 2 2v2.5a1.5 1.5 0 0 0 0 3V16a2 2 0 0 0-2 2H5a2 2 0 0 0-2-2v-2.5a1.5 1.5 0 0 0 0-3z"/><path d="M15 6.5v11" stroke-dasharray="2 2"/>',
    info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.2"/>',
    settings: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
    user: '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
    cloud: '<path d="M7 18a4.5 4.5 0 0 1-.6-9A6 6 0 0 1 18 9.5 4.3 4.3 0 0 1 17.5 18z"/>',
    device: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M11 17.5h2"/>',
    check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
    x: '<path d="M6 6l12 12M18 6 6 18"/>',
    plus: '<path d="M12 5v14M5 12h14"/>',
    minus: '<path d="M5 12h14"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
    trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
    archive: '<rect x="3" y="4" width="18" height="5" rx="1"/><path d="M5 9v10h14V9M10 13h4"/>',
    play: '<path class="f" d="M7 4.5v15l13-7.5z"/>',
    pause: '<path d="M8 5v14M16 5v14" stroke-width="3"/>',
    reset: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/>',
    skip: '<path class="f" d="M5 5v14l10-7z"/><path d="M19 5v14" stroke-width="2.5"/>',
    bell: '<path d="M6 16v-5a6 6 0 0 1 12 0v5l2 2H4z"/><path d="M10 21h4"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
    moon: '<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M4 20h16"/>',
    upload: '<path d="M12 16V5M7 9.5l5-5 5 5M4 20h16"/>',
    star: '<path class="f" d="M12 3l2.8 6 6.2.6-4.7 4.2 1.4 6.2L12 16.8 6.3 20l1.4-6.2L3 9.6 9.2 9z"/>',
    eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
    pill: '<path d="M10.5 20.5a4.95 4.95 0 0 1-7-7l6-6a4.95 4.95 0 0 1 7 7z"/><path d="M8.5 8.5l7 7"/>',
    phone: '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
    tablet: '<rect x="4" y="3" width="16" height="18" rx="2"/><path d="M11 18h2"/>',
    laptop: '<rect x="4" y="5" width="16" height="11" rx="1.5"/><path d="M2 19.5h20"/>',
    tv: '<rect x="3" y="5" width="18" height="12" rx="1.5"/><path d="M8 21h8M12 17v4"/>',
    logout: '<path d="M14 4h5v16h-5"/><path d="M10 8l-4 4 4 4M6 12h10"/>',
    chevL: '<path d="M15 5l-7 7 7 7"/>',
    chevR: '<path d="M9 5l7 7-7 7"/>',
    zoomIn: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5M11 8v6M8 11h6"/>',
    zoomOut: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5M8 11h6"/>',
    expand: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
    replay: '<path d="M4 12a8 8 0 1 0 2.4-5.7L4 8.5"/><path d="M4 3.5v5h5"/><path class="f" d="M10 9v6l5-3z"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0z"/><path d="M8 6H4v1a4 4 0 0 0 4 4M16 6h4v1a4 4 0 0 1-4 4M12 13v4M8 21h8M9 17h6"/>',
    fire: '<path d="M12 3s5 4.5 5 10a5 5 0 0 1-10 0c0-2.2 1-3.8 2-4.8 0 2 1 3 2 3 0-3.5 1-6.2 1-8.2z"/>',
    sync: '<path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
    print: '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="2"/><path d="M7 14h10v7H7z"/>',
    search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-5-5"/>',
    google: '',
  };
  function icon(name, cls = '') {
    const body = (P[name] || P.info).replace(/class="f"/g, 'fill="currentColor" stroke="none"');
    return `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${body}</svg>`;
  }
  const GOOGLE_SVG = '<svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#FFC107" d="M43.6 20.1H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 13 4 4 13 4 24s9 20 20 20 20-9 20-20c0-1.3-.1-2.6-.4-3.9z"/><path fill="#FF3D00" d="M6.3 14.7l6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 8 3l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-7.9l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.1H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.6-.4-3.9z"/></svg>';

  /* ---------- Toasts ---------- */
  function toast(msg, type = '', ms = 3800) {
    const root = $('#toastRoot');
    const el = h(`<div class="toast ${type}" role="status"><div>${msg}</div></div>`);
    root.appendChild(el);
    setTimeout(() => { el.style.transition = 'opacity .3s'; el.style.opacity = '0'; setTimeout(() => el.remove(), 320); }, ms);
  }

  /* ---------- Modals ---------- */
  function modal({ title, body, foot = '', wide = false, onClose, dismissable = true }) {
    const back = h(`<div class="modal-back" role="dialog" aria-modal="true" aria-label="${esc(title || 'Dialog')}">
      <div class="modal ${wide ? 'wide' : ''}">
        ${title ? `<div class="modal-head"><h2>${title}</h2>${dismissable ? `<button class="btn icon ghost" data-close aria-label="Close">${icon('x')}</button>` : ''}</div>` : ''}
        <div class="modal-body"></div>
        ${foot ? `<div class="modal-foot">${foot}</div>` : ''}
      </div></div>`);
    const bodyEl = back.querySelector('.modal-body');
    if (typeof body === 'string') bodyEl.innerHTML = body; else if (body) bodyEl.appendChild(body);
    const close = () => { back.remove(); document.removeEventListener('keydown', onKey); onClose && onClose(); };
    const onKey = (e) => { if (e.key === 'Escape' && dismissable) close(); };
    document.addEventListener('keydown', onKey);
    back.addEventListener('click', (e) => {
      if ((e.target === back && dismissable) || e.target.closest('[data-close]')) close();
    });
    $('#modalRoot').appendChild(back);
    setTimeout(() => { const f = back.querySelector('input:not([type=hidden]),select,textarea,.btn.primary'); f && f.focus({ preventScroll: true }); }, 50);
    return { el: back, body: bodyEl, close };
  }
  function confirmBox(msg, { ok = 'Confirm', danger = false, title = 'Please confirm' } = {}) {
    return new Promise((res) => {
      let answered = false;
      const m = modal({
        title, body: `<p>${msg}</p>`,
        foot: `<button class="btn ghost" data-no>Cancel</button><button class="btn ${danger ? 'danger' : 'primary'}" data-yes>${ok}</button>`,
        onClose: () => { if (!answered) res(false); },
      });
      m.el.querySelector('[data-no]').onclick = () => { answered = true; m.close(); res(false); };
      m.el.querySelector('[data-yes]').onclick = () => { answered = true; m.close(); res(true); };
    });
  }

  /* ---------- Tooltip ---------- */
  const tip = {
    show(html, x, y) {
      const t = $('#tooltip'); t.innerHTML = html; t.classList.remove('hidden');
      const r = t.getBoundingClientRect();
      let left = x + 14, top = y + 14;
      if (left + r.width > window.innerWidth - 8) left = x - r.width - 14;
      if (top + r.height > window.innerHeight - 8) top = y - r.height - 14;
      t.style.left = Math.max(8, left) + 'px'; t.style.top = Math.max(8, top) + 'px';
    },
    hide() { $('#tooltip').classList.add('hidden'); },
  };

  /* ---------- Sound: airport-style chime ---------- */
  let actx;
  function chime(kind = 'start') {
    try {
      const s = G.store && G.store.state && G.store.state.settings;
      if (s && !s.sound) return;
      const vol = s ? s.volume : 0.6;
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      if (actx.state === 'suspended') actx.resume();
      const notes = kind === 'break' ? [784, 659, 523] : kind === 'done' ? [523, 659, 784, 1047] : kind === 'soft' ? [880] : [523, 659, 784];
      notes.forEach((f, i) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = 'sine'; o.frequency.value = f;
        const t0 = actx.currentTime + i * 0.32;
        g.gain.setValueAtTime(0, t0);
        g.gain.linearRampToValueAtTime(0.25 * vol, t0 + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + 1.1);
        o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + 1.2);
      });
    } catch (e) { /* audio not available */ }
  }

  /* ---------- Browser notifications ---------- */
  function notify(title, body) {
    try {
      const s = G.store.state.settings;
      if (!s.notify || !('Notification' in window) || Notification.permission !== 'granted') return false;
      const n = new Notification(title, { body, icon: 'assets/favicon.svg', tag: title });
      n.onclick = () => { window.focus(); n.close(); };
      return true;
    } catch (e) { return false; }
  }

  /* ---------- Split-flap text ---------- */
  function flap(text, big = false, animate = true) {
    return `<span class="flap ${big ? 'big' : ''}">${String(text).split('').map((c, i) =>
      `<i class="${animate ? 'go' : ''}" style="animation-delay:${i * 35}ms">${c === ' ' ? '&nbsp;' : esc(c)}</i>`).join('')}</span>`;
  }

  /* ---------- Confetti ---------- */
  function confetti(ms = 3500) {
    if (document.documentElement.classList.contains('reduce-motion')) return;
    const c = document.createElement('canvas'); c.className = 'confetti'; document.body.appendChild(c);
    const ctx = c.getContext('2d'); const W = (c.width = innerWidth), H = (c.height = innerHeight);
    const cols = ['#FFD200', '#F47621', '#4FA3FF', '#2BB673', '#ffffff'];
    const ps = range(0, 160).map(() => ({ x: Math.random() * W, y: -20 - Math.random() * H * 0.5, vx: (Math.random() - 0.5) * 3, vy: 2 + Math.random() * 4, r: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3, w: 6 + Math.random() * 6, c: cols[Math.floor(Math.random() * cols.length)] }));
    const t0 = performance.now();
    (function frame(t) {
      ctx.clearRect(0, 0, W, H);
      ps.forEach((p) => { p.x += p.vx; p.y += p.vy; p.r += p.vr; ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.r); ctx.fillStyle = p.c; ctx.fillRect(-p.w / 2, -3, p.w, 6); ctx.restore(); });
      if (t - t0 < ms) requestAnimationFrame(frame); else c.remove();
    })(t0);
  }

  function download(name, text, type = 'application/json') {
    const blob = new Blob([text], { type });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500);
  }

  Object.assign(G, { $, $$, esc, pad, clamp, uid, iso, parseISO, addDays, daysBetween, fmtDate, fmtLong, hm, hrs, toMin, nowMin, mmss, debounce, range, sum, avg, pct, hashNum, h, icon, GOOGLE_SVG, toast, modal, confirmBox, tip, chime, notify, flap, confetti, download });
})(window.G2);
