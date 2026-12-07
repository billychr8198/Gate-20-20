/* Gate 20/20 — Collection: boarding passes for all 278 routes + badges */
(function (G) {
  'use strict';
  const { icon, esc } = G;
  const GM = G.game;
  const F = { show: 'all', region: 'all', q: '', tab: 'passes' };

  function passHTML(i, { big = false } = {}) {
    const r = GM.ROUTES[i];
    const u = GM.unlockOfRoute(i);
    if (!u) {
      const isNext = i === GM.unlockCount();
      return `<div class="pass locked ${isNext ? 'next' : ''}" aria-label="Locked route ${i + 1}">
        <div class="p-main"><div class="p-top"><span>${GM.flightNo(i)}</span><span>${isNext ? 'Next up' : 'Locked'}</span></div>
        <div class="p-route">AMS ${icon('plane')} ???</div>
        <div class="p-city">${esc(r.r)}</div>
        <div class="p-meta"><span>Unlocks<b>Day ${i + 1}</b></span><span>Gate<b>${GM.gateOf(i)}</b></span></div></div>
        <div class="p-stub"><small>Day</small><b>${i + 1}</b><span style="font-size:1.3rem">🔒</span></div></div>`;
    }
    const met = GM.metrics(u.d);
    const stCls = met.status.cls === 'ok' ? 'ok' : met.status.cls === 'warn' ? 'warn' : met.status.cls === 'bad' ? 'bad' : '';
    return `<div class="pass ${big ? 'big' : ''}" data-r="${i}" tabindex="0" role="button" aria-label="Boarding pass AMS to ${esc(r.c)}">
      <div class="p-main">
        <div class="p-top"><span>Boarding pass · ${GM.flightNo(i)}</span><span>${esc(G.fmtDate(u.d, { day: 'numeric', month: 'short', year: '2-digit' }))}</span></div>
        <div class="p-route">AMS ${icon('plane')} ${r.i}</div>
        <div class="p-city">${esc(r.c)}, ${esc(r.co)}</div>
        <div class="p-meta"><span>Distance<b>${r.km.toLocaleString()} km</b></span><span>Flight<b>${GM.flightTime(r.km)}</b></span><span>Seat<b>${GM.seatOf(i)}</b></span>${big ? `<span>Airport<b style="font-family:Barlow,sans-serif;white-space:normal">${esc(r.n)}</b></span>` : ''}</div>
        ${stCls ? `<span class="stamp-st ${stCls}">${met.status.label.toUpperCase()}</span>` : ''}
      </div>
      <div class="p-stub"><small>Gate</small><b>${GM.gateOf(i)}</b><small>Day ${i + 1}</small><div class="barcode"></div></div>
    </div>`;
  }

  function openPass(i) {
    const r = GM.ROUTES[i], u = GM.unlockOfRoute(i);
    if (!u) return;
    const met = GM.metrics(u.d);
    const m = G.modal({
      title: `${icon('ticket')} ${GM.flightNo(i)} · AMS → ${r.i}`, wide: true,
      body: `${passHTML(i, { big: true })}
        <div class="grid g-3">
          <div class="kpi"><span class="k-label">Unlocked by</span><span class="k-val" style="font-size:1.4rem">${esc(G.fmtDate(u.d, { day: 'numeric', month: 'long', year: 'numeric' }))}</span></div>
          <div class="kpi"><span class="k-label">That day</span><span class="k-val" style="font-size:1.4rem">${G.hrs(met.screen)} screen · ${met.breaks} breaks</span></div>
          <div class="kpi"><span class="k-label">Eye drops</span><span class="k-val" style="font-size:1.4rem">${met.drops.sch ? `${met.drops.tk}/${met.drops.sch}` : '—'}</span></div>
        </div>`,
      foot: `<button class="btn" data-a="day">${icon('calendar')} Open that day</button><button class="btn" data-a="map">${icon('globe')} Show on map</button><button class="btn primary" data-close>Close</button>`,
    });
    m.el.querySelector('[data-a=day]').onclick = () => { m.close(); G.ui.logbook.openDay(u.d); };
    m.el.querySelector('[data-a=map]').onclick = () => { m.close(); G.ui.map.focusRoute(i); G.go('map'); };
  }

  function render(el) {
    const n = GM.unlockCount();
    const regions = [...new Set(GM.ROUTES.map((r) => r.r))];
    const badges = GM.badges();
    const got = badges.filter((b) => b.got).length;
    let idx = GM.ROUTES.map((_, i) => i);
    if (F.show === 'unlocked') idx = idx.filter((i) => GM.unlockOfRoute(i));
    if (F.show === 'locked') idx = idx.filter((i) => !GM.unlockOfRoute(i));
    if (F.region !== 'all') idx = idx.filter((i) => GM.ROUTES[i].r === F.region);
    if (F.q) { const q = F.q.toLowerCase(); idx = idx.filter((i) => GM.unlockOfRoute(i) && [GM.ROUTES[i].c, GM.ROUTES[i].i, GM.ROUTES[i].co].join(' ').toLowerCase().includes(q)); }
    const countries = new Set(G.store.state.unlocks.map((u) => GM.ROUTES[u.r].cc)).size;

    el.innerHTML = `
      <div class="view-head"><div><h1><span class="pict">${icon('ticket')}</span>Collection</h1>
        <p class="sub">${n} of ${GM.TOTAL} boarding passes collected · ${countries} countries · ${got} of ${badges.length} badges</p></div>
        <div class="seg" id="colTab"><button data-t="passes" class="${F.tab === 'passes' ? 'on' : ''}">${icon('ticket')} Boarding passes</button><button data-t="badges" class="${F.tab === 'badges' ? 'on' : ''}">${icon('trophy')} Badges</button></div>
      </div>
      ${F.tab === 'passes' ? `
      <div class="filters">
        <div class="seg" id="colShow"><button data-s="all" class="${F.show === 'all' ? 'on' : ''}">All</button><button data-s="unlocked" class="${F.show === 'unlocked' ? 'on' : ''}">Unlocked (${n})</button><button data-s="locked" class="${F.show === 'locked' ? 'on' : ''}">Locked (${GM.TOTAL - n})</button></div>
        <select class="input" id="colRegion" aria-label="Region"><option value="all">All regions</option>${regions.map((r) => `<option ${F.region === r ? 'selected' : ''}>${esc(r)}</option>`).join('')}</select>
        <input class="input" id="colQ" type="search" placeholder="Search unlocked city, code, country…" value="${esc(F.q)}">
        <span class="muted">${idx.length} shown</span>
      </div>
      <div class="pass-grid" id="passGrid">${idx.slice(0, 400).map((i) => passHTML(i)).join('') || '<p class="muted">No passes match.</p>'}</div>`
      : `
      <div class="badge-grid">${badges.map((b) => `<div class="badge ${b.got ? '' : 'off'}"><div class="b-ic">${b.ic}</div><b>${esc(b.name)}</b><small>${esc(b.desc)}</small>${b.got ? '<span class="pill ok">Earned</span>' : '<span class="pill neutral">Locked</span>'}</div>`).join('')}</div>`}`;

    el.querySelectorAll('#colTab button').forEach((b) => (b.onclick = () => { F.tab = b.dataset.t; render(el); }));
    if (F.tab !== 'passes') return;
    el.querySelectorAll('#colShow button').forEach((b) => (b.onclick = () => { F.show = b.dataset.s; render(el); }));
    el.querySelector('#colRegion').onchange = (e) => { F.region = e.target.value; render(el); };
    const qi = el.querySelector('#colQ');
    qi.oninput = G.debounce(() => { F.q = qi.value.trim(); render(el); const q2 = el.querySelector('#colQ'); q2.focus(); q2.setSelectionRange(q2.value.length, q2.value.length); }, 250);
    el.querySelectorAll('.pass[data-r]').forEach((p) => {
      p.onclick = () => openPass(+p.dataset.r);
      p.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openPass(+p.dataset.r); } };
    });
  }

  G.views.collection = { render };
  G.ui.collection = { passHTML, openPass };
})(window.G2);
