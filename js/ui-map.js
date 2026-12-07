/* Gate 20/20 — Route Map: animated network on the world map */
(function (G) {
  'use strict';
  const { icon, esc } = G;
  const GM = G.game;
  const W = 2754, H = 1398;
  const NS = 'http://www.w3.org/2000/svg';
  const PRESETS = {
    World: [0, 0, W, H],
    Europe: [1180, 110, 480, 330],
    'Middle East': [1460, 330, 400, 270],
    Africa: [1080, 360, 760, 640],
    Asia: [1660, 230, 820, 560],
    Americas: [180, 90, 1000, 1000],
    Oceania: [2050, 640, 700, 470],
  };
  let svg = null, vb = [0, 0, W, H], preset = 'World', showLocked = false, pendingFocus = null, animFrame = null, lastDrawn = -1;
  const PLANE_D = 'M21.5 15.6 13.9 11.8V5.5a1.9 1.9 0 0 0-3.8 0v6.3L2.5 15.6v2l7.6-2.2v4.1l-2.2 1.6V22L12 21l4.1 1v-.9l-2.2-1.6v-4.1l7.6 2.2z';

  function build() {
    svg = document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'world');
    svg.setAttribute('viewBox', vb.join(' '));
    svg.setAttribute('role', 'img');
    svg.setAttribute('aria-label', 'World map of unlocked routes from Amsterdam');
    svg.innerHTML = `<g id="mWorld">${window.G2_WORLD}</g><g id="mArcs"></g><g id="mPlanes"></g><g id="mDots"></g><g id="mHub"></g>`;
    bindPanZoom();
  }

  function arcPath(r) {
    const hx = GM.HUB.x, hy = GM.HUB.y;
    const dx = r.x - hx, dy = r.y - hy, d = Math.hypot(dx, dy) || 1;
    let nx = -dy / d, ny = dx / d;
    if (ny > 0) { nx = -nx; ny = -ny; }
    const off = Math.min(220, d * 0.22);
    const cx = hx + dx / 2 + nx * off, cy = hy + dy / 2 + ny * off;
    return `M${hx},${hy} Q${cx.toFixed(1)},${cy.toFixed(1)} ${r.x},${r.y}`;
  }

  function pxScale() { const rect = svg.getBoundingClientRect(); return rect.width ? vb[2] / rect.width : W / 1200; }

  function drawOverlay(animate) {
    const s = G.store.state;
    const unl = s.unlocks.slice(0, GM.TOTAL);
    // visited countries
    svg.querySelectorAll('.visited').forEach((e) => e.classList.remove('visited'));
    const ccs = new Set(unl.map((u) => GM.ROUTES[u.r].cc));
    ccs.forEach((cc) => { const e = svg.querySelector('#mWorld [id="' + cc + '"]'); if (e) e.classList.add('visited'); });
    // arcs
    const recent = new Set(unl.slice(-5).map((u) => u.r));
    svg.querySelector('#mArcs').innerHTML = unl.map((u) => `<path id="arc-${u.r}" class="arc ${recent.has(u.r) ? 'recent' : ''}" d="${arcPath(GM.ROUTES[u.r])}" vector-effect="non-scaling-stroke"/>`).join('');
    if (animate) {
      const arcs = [...svg.querySelectorAll('#mArcs .arc')];
      const step = Math.min(60, 2600 / Math.max(1, arcs.length));
      const kk = pxScale();
      arcs.forEach((a, i) => {
        const len = a.getTotalLength() / kk; // non-scaling stroke → dash measured on screen
        a.style.strokeDasharray = len; a.style.strokeDashoffset = len;
        a.style.animationDelay = (i * step) + 'ms';
        a.classList.add('draw');
      });
    }
    // planes on the latest routes
    const k = pxScale();
    svg.querySelector('#mPlanes').innerHTML = document.documentElement.classList.contains('reduce-motion') ? '' : unl.slice(-8).map((u, j) => {
      const r = GM.ROUTES[u.r];
      const dur = (3 + Math.sqrt(r.km) / 18).toFixed(1);
      return `<g><path class="plane-ico" d="${PLANE_D}" transform="scale(${(k * 0.9).toFixed(3)}) rotate(90) translate(-12,-12)" style="fill:${j === unl.slice(-8).length - 1 ? 'var(--accent)' : '#fff'}"/>
        <animateMotion dur="${dur}s" begin="${(j * 0.7).toFixed(1)}s" repeatCount="indefinite" rotate="auto"><mpath href="#arc-${u.r}"/></animateMotion></g>`;
    }).join('');
    // destination dots
    const n = unl.length;
    let dots = '';
    if (showLocked) GM.ROUTES.forEach((r, i) => { if (i >= n) dots += `<circle class="dest locked" data-i="${i}" cx="${r.x}" cy="${r.y}" r="${2.2 * k}"/>`; });
    unl.forEach((u) => { const r = GM.ROUTES[u.r]; dots += `<circle class="dest ok" data-i="${u.r}" cx="${r.x}" cy="${r.y}" r="${4 * k}" stroke-width="${1.2 * k}"/>`; });
    if (n < GM.TOTAL) { const r = GM.ROUTES[n]; dots += `<circle class="next-ring" cx="${r.x}" cy="${r.y}" r="${7 * k}"/><circle class="dest locked" style="opacity:.9;fill:var(--accent)" data-i="${n}" cx="${r.x}" cy="${r.y}" r="${3 * k}"/>`; }
    svg.querySelector('#mDots').innerHTML = dots;
    // hub
    const hx = GM.HUB.x, hy = GM.HUB.y;
    svg.querySelector('#mHub').innerHTML = `<circle class="hub-ring" cx="${hx}" cy="${hy}" r="${9 * k}"/><circle class="hub" cx="${hx}" cy="${hy}" r="${6 * k}" stroke-width="${2 * k}"/>
      <text x="${hx + 10 * k}" y="${hy - 8 * k}" font-size="${14 * k}" font-weight="800" fill="var(--text)" font-family="Barlow Condensed, Arial Narrow, sans-serif" paint-order="stroke" stroke="var(--map-ocean)" stroke-width="${3 * k}">AMS</text>`;
    bindDots();
  }

  function rescale() {
    const k = pxScale();
    svg.querySelectorAll('.dest').forEach((c) => c.setAttribute('r', (c.classList.contains('ok') ? 4 : c.style.opacity ? 3 : 2.2) * k));
    svg.querySelectorAll('.next-ring').forEach((c) => c.setAttribute('r', 7 * k));
    const hub = svg.querySelector('#mHub');
    if (hub) { hub.children[0].setAttribute('r', 9 * k); hub.children[1].setAttribute('r', 6 * k); hub.children[1].setAttribute('stroke-width', 2 * k); const t = hub.children[2]; t.setAttribute('font-size', 14 * k); t.setAttribute('x', GM.HUB.x + 10 * k); t.setAttribute('y', GM.HUB.y - 8 * k); t.setAttribute('stroke-width', 3 * k); }
    svg.querySelectorAll('.plane-ico').forEach((p) => p.setAttribute('transform', `scale(${(k * 0.9).toFixed(3)}) rotate(90) translate(-12,-12)`));
  }

  function setVB(nv, animateMs = 0) {
    const clampVB = (v) => {
      let [x, y, w] = v; w = Math.max(160, Math.min(W, w)); const h = (w * H) / W;
      x = Math.max(0, Math.min(W - w, x)); y = Math.max(0, Math.min(H - h, y));
      return [x, y, w, h];
    };
    const target = clampVB(nv);
    cancelAnimationFrame(animFrame);
    if (!animateMs || document.documentElement.classList.contains('reduce-motion')) { vb = target; svg.setAttribute('viewBox', vb.join(' ')); rescale(); return; }
    const from = vb.slice(), t0 = performance.now();
    const stepF = (t) => {
      const p = Math.min(1, (t - t0) / animateMs), e = 1 - Math.pow(1 - p, 3);
      vb = from.map((v, i) => v + (target[i] - v) * e);
      svg.setAttribute('viewBox', vb.join(' '));
      if (p < 1) animFrame = requestAnimationFrame(stepF); else rescale();
    };
    animFrame = requestAnimationFrame(stepF);
  }

  function bindPanZoom() {
    let drag = null;
    svg.addEventListener('wheel', (e) => {
      e.preventDefault();
      const rect = svg.getBoundingClientRect();
      const f = e.deltaY > 0 ? 1.18 : 1 / 1.18;
      const px = vb[0] + ((e.clientX - rect.left) / rect.width) * vb[2];
      const py = vb[1] + ((e.clientY - rect.top) / rect.height) * vb[3];
      const w = vb[2] * f;
      setVB([px - (px - vb[0]) * f, py - (py - vb[1]) * f, w]);
      preset = '';
    }, { passive: false });
    svg.addEventListener('pointerdown', (e) => { drag = { x: e.clientX, y: e.clientY, vb: vb.slice(), moved: false }; });
    window.addEventListener('pointermove', (e) => {
      if (!drag) return;
      const rect = svg.getBoundingClientRect();
      const dx = ((e.clientX - drag.x) / rect.width) * drag.vb[2], dy = ((e.clientY - drag.y) / rect.height) * drag.vb[3];
      if (Math.abs(e.clientX - drag.x) + Math.abs(e.clientY - drag.y) > 4) { drag.moved = true; svg.dataset.dragged = '1'; }
      if (drag.moved) setVB([drag.vb[0] - dx, drag.vb[1] - dy, drag.vb[2]]);
    });
    window.addEventListener('pointerup', () => { drag = null; setTimeout(() => { if (svg) svg.dataset.dragged = ''; }, 30); });
  }

  function bindDots() {
    svg.querySelectorAll('.dest').forEach((c) => {
      const i = +c.dataset.i, r = GM.ROUTES[i], u = GM.unlockOfRoute(i);
      c.addEventListener('mousemove', (e) => G.tip.show(u
        ? `<b>${r.i} · ${esc(r.c)}</b><br>${esc(r.co)}<br>${r.km.toLocaleString()} km · ${GM.flightTime(r.km)}<br><span style="color:#aaa">${GM.flightNo(i)} · unlocked ${esc(G.fmtDate(u.d))}</span>`
        : `<b>${i === GM.unlockCount() ? 'Next destination' : 'Locked route'}</b><br>${esc(r.r)} · Day ${i + 1}`, e.clientX, e.clientY));
      c.addEventListener('mouseleave', () => G.tip.hide());
      c.addEventListener('click', () => { if (svg.dataset.dragged) return; G.tip.hide(); if (u) G.ui.collection.openPass(i); });
    });
  }

  function render(el) {
    const s = G.store.state;
    const unl = s.unlocks.slice(0, GM.TOTAL);
    const km = unl.reduce((a, u) => a + GM.ROUTES[u.r].km, 0);
    const countries = new Set(unl.map((u) => GM.ROUTES[u.r].cc)).size;
    const regions = new Set(unl.map((u) => GM.ROUTES[u.r].r)).size;
    const longest = unl.reduce((b, u) => (GM.ROUTES[u.r].km > (b ? GM.ROUTES[b.r].km : 0) ? u : b), null);
    el.innerHTML = `
      <div class="view-head"><div><h1><span class="pict">${icon('globe')}</span>Route Map</h1>
        <p class="sub">Every report adds a route from Amsterdam. Drag to pan, scroll or use the buttons to zoom, tap a dot for its boarding pass.</p></div>
        <button class="btn" id="mReplay">${icon('replay')} Replay network</button>
      </div>
      <div class="map-stats">
        <div class="card"><div class="kpi"><span class="k-label">Routes</span><span class="k-val">${unl.length}<small>/ ${GM.TOTAL}</small></span></div></div>
        <div class="card"><div class="kpi"><span class="k-label">Countries</span><span class="k-val">${countries}</span></div></div>
        <div class="card"><div class="kpi"><span class="k-label">Regions</span><span class="k-val">${regions}<small>/ 10</small></span></div></div>
        <div class="card"><div class="kpi"><span class="k-label">Network length</span><span class="k-val">${km >= 10000 ? Math.round(km / 1000) + 'k' : km.toLocaleString()}<small>km</small></span>${longest ? `<span class="k-sub">Longest: AMS → ${GM.ROUTES[longest.r].i}</span>` : ''}</div></div>
      </div>
      <div class="filters">
        <div class="seg" id="mPreset">${Object.keys(PRESETS).map((p) => `<button data-p="${p}" class="${preset === p ? 'on' : ''}">${p}</button>`).join('')}</div>
        <label class="switch"><input type="checkbox" id="mLocked" ${showLocked ? 'checked' : ''}><span class="track"></span>Show locked destinations</label>
      </div>
      <div class="map-wrap" id="mapWrap">
        <div class="map-tools">
          <button class="btn icon" id="mIn" aria-label="Zoom in">${icon('zoomIn')}</button>
          <button class="btn icon" id="mOut" aria-label="Zoom out">${icon('zoomOut')}</button>
          <button class="btn icon" id="mAll" aria-label="Show whole world">${icon('expand')}</button>
        </div>
        <div class="map-legend"><span><i style="background:var(--accent)"></i>AMS hub / next</span><span><i style="background:var(--sign)"></i>Unlocked</span><span><i style="background:var(--map-visited);border-radius:2px"></i>Visited country</span>${showLocked ? '<span><i style="background:var(--faint)"></i>Locked</span>' : ''}</div>
      </div>
      <div class="card" style="margin-top:16px">
        <div class="card-head"><h3>${icon('depart')} Latest departures</h3><a class="btn sm ghost" href="#collection">All passes</a></div>
        ${unl.length ? `<div class="chips">${unl.slice(-14).reverse().map((u) => `<button class="chip" data-f="${u.r}">${GM.ROUTES[u.r].i} · ${esc(GM.ROUTES[u.r].c)}</button>`).join('')}</div>` : '<p class="muted">No routes yet — file your first daily report in the Logbook to open the first one.</p>'}
      </div>`;
    if (!svg) build();
    el.querySelector('#mapWrap').prepend(svg);
    const anim = unl.length !== lastDrawn;
    lastDrawn = unl.length;
    requestAnimationFrame(() => {
      drawOverlay(anim);
      if (pendingFocus != null) { focusNow(pendingFocus); pendingFocus = null; }
      else rescale();
    });
    el.querySelectorAll('#mPreset button').forEach((b) => (b.onclick = () => { preset = b.dataset.p; el.querySelectorAll('#mPreset button').forEach((x) => x.classList.toggle('on', x === b)); setVB(PRESETS[preset], 700); }));
    el.querySelector('#mLocked').onchange = (e) => { showLocked = e.target.checked; render(el); };
    el.querySelector('#mReplay').onclick = () => { setVB(PRESETS.World, 500); setTimeout(() => drawOverlay(true), 520); };
    const zoom = (f) => { const cx = vb[0] + vb[2] / 2, cy = vb[1] + vb[3] / 2, w = vb[2] * f; setVB([cx - w / 2, cy - (w * H / W) / 2, w], 300); };
    el.querySelector('#mIn').onclick = () => zoom(1 / 1.5);
    el.querySelector('#mOut').onclick = () => zoom(1.5);
    el.querySelector('#mAll').onclick = () => { preset = 'World'; setVB(PRESETS.World, 500); };
    el.querySelectorAll('[data-f]').forEach((b) => (b.onclick = () => focusNow(+b.dataset.f)));
  }

  function focusNow(i) {
    const r = GM.ROUTES[i];
    const x0 = Math.min(r.x, GM.HUB.x), x1 = Math.max(r.x, GM.HUB.x), y0 = Math.min(r.y, GM.HUB.y), y1 = Math.max(r.y, GM.HUB.y);
    const w = Math.max(260, (x1 - x0) * 1.5, ((y1 - y0) * 1.6 * W) / H);
    setVB([(x0 + x1) / 2 - w / 2, (y0 + y1) / 2 - (w * H / W) / 2, w], 800);
    preset = '';
    const a = svg.querySelector('#arc-' + i);
    if (a) { a.classList.add('recent'); a.style.strokeWidth = '3.5'; setTimeout(() => (a.style.strokeWidth = ''), 2500); }
  }

  G.views.map = { render };
  G.ui.map = { focusRoute: (i) => { pendingFocus = i; } };
})(window.G2);
