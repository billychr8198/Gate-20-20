/* Gate 20/20 — Logbook: calendar-based daily reports */
(function (G) {
  'use strict';
  const { icon, esc } = G;
  const GM = G.game;
  let month = null; // 'YYYY-MM'

  function monthStart(m) { return m + '-01'; }
  function shiftMonth(m, k) { const [y, mo] = m.split('-').map(Number); const d = new Date(y, mo - 1 + k, 1); return d.getFullYear() + '-' + G.pad(d.getMonth() + 1); }

  function calendarCells(m, weekStart) {
    const first = G.parseISO(monthStart(m));
    const offset = (first.getDay() - weekStart + 7) % 7;
    const start = G.addDays(monthStart(m), -offset);
    return G.range(0, 42).map((i) => G.addDays(start, i));
  }
  function dows(weekStart) {
    const base = G.parseISO('2024-01-07'); // a Sunday
    return G.range(0, 7).map((i) => { const d = new Date(base); d.setDate(d.getDate() + ((i + weekStart) % 7)); return d.toLocaleDateString(undefined, { weekday: 'short' }); });
  }

  function render(el) {
    const s = G.store.state;
    const today = G.iso();
    month = month || today.slice(0, 7);
    const ws = s.settings.weekStart;
    const cells = calendarCells(month, ws);
    const mDays = cells.filter((d) => d.startsWith(month) && d <= today);
    const mm = mDays.map((d) => GM.metrics(d)).filter((x) => x.reported);
    const avgScreen = G.avg(mm.map((x) => x.screen));
    const onTime = mm.filter((x) => x.status.key === 'ontime').length;
    const todayRep = GM.day(today) && GM.day(today).reported;
    const monthLabel = G.parseISO(monthStart(month)).toLocaleDateString(undefined, { month: 'long', year: 'numeric' });

    el.innerHTML = `
      <div class="view-head"><div><h1><span class="pict">${icon('calendar')}</span>Logbook</h1>
        <p class="sub">Tap a day to file its flight report. Your first report for each day unlocks the next route.</p></div>
        <button class="btn primary lg" id="logToday">${icon('plus')} ${todayRep ? 'Edit today’s report' : 'Report today'}</button>
      </div>
      <div class="grid" style="grid-template-columns:minmax(0,3fr) minmax(240px,1fr)">
        <div class="card">
          <div class="cal-head">
            <button class="btn icon" id="calPrev" aria-label="Previous month">${icon('chevL')}</button>
            <h2>${esc(monthLabel)}</h2>
            <button class="btn icon" id="calNext" aria-label="Next month" ${month >= today.slice(0, 7) ? 'disabled' : ''}>${icon('chevR')}</button>
            <button class="btn sm ghost" id="calToday">Today</button>
          </div>
          <div class="cal">
            ${dows(ws).map((d) => `<div class="dow">${esc(d)}</div>`).join('')}
            ${cells.map((d) => cell(d, today)).join('')}
          </div>
          <div class="cal-legend">
            <span><span class="pill ok">On time</span> score ≥ 80</span>
            <span><span class="pill warn">Delayed</span> 55–79</span>
            <span><span class="pill bad">Diverted</span> &lt; 55</span>
            <span>▰ green bar = eye-drop doses logged</span>
            <span>◥ yellow corner = report submitted</span>
          </div>
        </div>
        <div class="grid" style="align-content:start">
          <div class="card">
            <h3>${icon('chart')} ${esc(G.parseISO(monthStart(month)).toLocaleDateString(undefined, { month: 'long' }))} summary</h3>
            <div class="grid" style="gap:12px">
              <div class="kpi"><span class="k-label">Days reported</span><span class="k-val">${mm.length}<small>/ ${mDays.length}</small></span></div>
              <div class="kpi"><span class="k-label">Avg screen time</span><span class="k-val">${avgScreen == null ? '—' : G.hrs(avgScreen)}</span><span class="k-sub">goal ${G.hrs(s.settings.screenGoal)} / day</span></div>
              <div class="kpi"><span class="k-label">On-time days</span><span class="k-val">${onTime}</span></div>
            </div>
          </div>
          <div class="card tip-card">
            <h3>${icon('ticket')} Next route</h3>
            ${GM.nextRoute() ? `<p style="margin:0">Report a new day to unlock <b>AMS → ${GM.nextRoute().i}</b><br><span class="muted">${'?'.repeat(3)} · ${esc(GM.nextRoute().r)}</span></p>` : '<p>All 278 routes unlocked! 🏆</p>'}
          </div>
        </div>
      </div>`;
    el.querySelector('#calPrev').onclick = () => { month = shiftMonth(month, -1); render(el); };
    el.querySelector('#calNext').onclick = () => { month = shiftMonth(month, 1); render(el); };
    el.querySelector('#calToday').onclick = () => { month = today.slice(0, 7); render(el); };
    el.querySelector('#logToday').onclick = () => openDay(today);
    el.querySelectorAll('.cal .day[data-d]').forEach((b) => (b.onclick = () => openDay(b.dataset.d)));
  }

  function cell(d, today) {
    const inMonth = d.startsWith(month);
    const future = d > today;
    const m = GM.metrics(d);
    const drops = m.drops;
    const dn = +d.slice(8);
    let body = '';
    if (m.reported) body = `<span class="pill ${m.status.cls}" style="font-size:.58rem;padding:2px 5px">${m.status.label}</span><span class="dv">${G.hrs(m.screen)}</span>`;
    else if (!future && inMonth) body = `<span class="faint" style="font-size:.72rem">${d === today ? 'Report today' : 'No report'}</span>`;
    const bar = drops.sch ? `<span class="mini-bar" title="Doses ${drops.tk}/${drops.sch}"><i style="width:${Math.round(drops.pct * 100)}%"></i></span>` : '';
    return `<button class="day ${inMonth ? '' : 'out'} ${d === today ? 'today' : ''} ${m.reported ? 'reported' : ''}" ${future ? 'disabled' : `data-d="${d}"`} aria-label="${G.fmtLong(d)}${m.reported ? ', reported, ' + m.status.label : ''}">
      <span class="dn">${dn}${GM.unlockOfDay(d) ? `<span title="Route unlocked" style="font-size:.7rem">✈</span>` : ''}</span>${body}${bar}</button>`;
  }

  /* ---------------- Day report modal ---------------- */
  function openDay(date) {
    const s = G.store.state;
    const dy = GM.day(date) || {};
    const tm = dy.timer || { focusSec: 0, breaks: 0 };
    const f = {
      computer: +dy.computer || 0, phone: +dy.phone || 0, tablet: +dy.tablet || 0, other: +dy.other || 0,
      breaks: dy.breaks != null ? +dy.breaks : tm.breaks || 0,
      comfort: dy.comfort || 0, symptoms: [...(dy.symptoms || [])], outdoor: +dy.outdoor || 0, sleep: dy.sleep != null ? +dy.sleep : 0, notes: dy.notes || '',
    };
    const unlock = GM.unlockOfDay(date);
    const was = !!dy.reported;
    const drops = GM.dropStats(date);
    const stepper = (id, val, step, max) => `<span class="stepper"><button type="button" data-st="${id}" data-d="-${step}" aria-label="Decrease">−</button><input id="f_${id}" type="number" inputmode="decimal" min="0" max="${max}" step="${step}" value="${val}"><button type="button" data-st="${id}" data-d="${step}" aria-label="Increase">+</button></span>`;
    const body = `
      ${unlock ? `<div class="notice">${icon('ticket')} This day unlocked <b>${GM.flightNo(unlock.r)} · AMS → ${GM.ROUTES[unlock.r].i} (${esc(GM.ROUTES[unlock.r].c)})</b>.</div>` : (GM.nextRoute() ? `<div class="notice">Submitting this report unlocks <b>AMS → ${GM.nextRoute().i}</b> ✈</div>` : '')}
      <div>
        <h3>${icon('device')} Screen time (hours)</h3>
        <div class="grid" style="gap:8px">
          ${GM.DEVICES.map((d) => `<div class="dev-row"><span class="dl"><span class="sw" style="background:${d.color}"></span>${icon(d.icon)} ${d.label}</span>${stepper(d.key, f[d.key], 0.25, 24)}</div>`).join('')}
        </div>
        <div class="btn-row" style="margin-top:10px;justify-content:space-between">
          <span>Total: <b id="fTotal"></b> <span class="muted">· goal ${G.hrs(s.settings.screenGoal)}</span></span>
          ${tm.focusSec > 60 ? `<button type="button" class="btn sm" id="useTimer">${icon('timer')} Use timer time (${G.hm(tm.focusSec / 60)}) as computer</button>` : ''}
        </div>
      </div>
      <div class="form-grid">
        <div class="field">20-20-20 breaks taken <span class="hint">Due: <b id="fExp"></b> · timer counted ${tm.breaks || 0}</span>${stepper('breaks', f.breaks, 1, 99)}</div>
        <div class="field">Time outdoors (minutes) <span class="hint">Daylight & distance viewing are good for your eyes</span>${stepper('outdoor', f.outdoor, 15, 1440)}</div>
        <div class="field">Sleep last night (hours)${stepper('sleep', f.sleep, 0.5, 24)}</div>
        <div class="field">Eye drops & medicine <span class="hint">${drops.sch ? `${drops.tk} of ${drops.sch} doses logged` : 'No doses scheduled'}</span><button type="button" class="btn sm" id="goDrops">${icon('drop')} Open doses for this day</button></div>
      </div>
      <div class="field">How did your eyes feel?
        <div class="faces" id="fFaces">${GM.FACES.map((x, i) => `<button type="button" data-v="${i + 1}" class="${f.comfort === i + 1 ? 'on' : ''}" title="${x[1]}" aria-label="${x[1]}">${x[0]}</button>`).join('')}</div></div>
      <div class="field">Any symptoms?
        <div class="chips" id="fSym">${GM.SYMPTOMS.map((x) => `<button type="button" class="chip ${f.symptoms.includes(x) ? 'on' : ''}" data-s="${esc(x)}">${esc(x)}</button>`).join('')}</div>
        <span class="hint">Tell your eye doctor about pain, sudden vision changes or halos — don't wait for a report.</span></div>
      <label class="field">Notes<textarea class="input" id="f_notes" placeholder="e.g. long coding day, forgot noon drops, eyes felt dry in the AC…">${esc(f.notes)}</textarea></label>`;
    const m = G.modal({
      title: `${icon('calendar')} Flight report · ${esc(G.fmtDate(date, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }))}`,
      body, wide: true,
      foot: `<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="fSave">${was ? `${icon('check')} Update report` : `${icon('depart')} Submit report & unlock route`}</button>`,
    });
    const root = m.el;
    const val = (k) => Math.max(0, parseFloat(root.querySelector('#f_' + k).value) || 0);
    function totals() {
      const t = GM.DEVICES.reduce((a, d) => a + val(d.key), 0);
      root.querySelector('#fTotal').textContent = G.hrs(t);
      root.querySelector('#fTotal').style.color = t > s.settings.screenGoal ? 'var(--warn)' : 'var(--ok)';
      root.querySelector('#fExp').textContent = Math.floor((t * 60) / s.settings.focusMin);
    }
    root.querySelectorAll('[data-st]').forEach((b) => (b.onclick = () => {
      const inp = root.querySelector('#f_' + b.dataset.st);
      const nv = Math.max(0, Math.min(+inp.max, (parseFloat(inp.value) || 0) + parseFloat(b.dataset.d)));
      inp.value = Math.round(nv * 100) / 100; totals();
    }));
    root.querySelectorAll('.stepper input').forEach((i) => (i.oninput = totals));
    const ut = root.querySelector('#useTimer');
    if (ut) ut.onclick = () => { root.querySelector('#f_computer').value = Math.round((tm.focusSec / 3600) * 4) / 4 || +(tm.focusSec / 3600).toFixed(2); totals(); };
    root.querySelectorAll('#fFaces button').forEach((b) => (b.onclick = () => { f.comfort = +b.dataset.v; root.querySelectorAll('#fFaces button').forEach((x) => x.classList.toggle('on', x === b)); }));
    root.querySelectorAll('#fSym .chip').forEach((b) => (b.onclick = () => {
      const k = b.dataset.s; const i = f.symptoms.indexOf(k);
      if (i >= 0) f.symptoms.splice(i, 1); else f.symptoms.push(k);
      b.classList.toggle('on');
    }));
    root.querySelector('#goDrops').onclick = () => { m.close(); G.ui.drops.setDate(date); G.go('drops'); };
    totals();
    root.querySelector('#fSave').onclick = () => {
      const fields = {};
      GM.DEVICES.forEach((d) => (fields[d.key] = val(d.key)));
      Object.assign(fields, { breaks: Math.round(val('breaks')), outdoor: val('outdoor'), sleep: val('sleep'), comfort: f.comfort || null, symptoms: f.symptoms, notes: root.querySelector('#f_notes').value.trim() });
      const res = GM.report(date, fields);
      m.close();
      G.rerender();
      if (res.unlocked != null) celebrate(res.unlocked, res.finished);
      else G.toast(`${icon('check')} Report ${was ? 'updated' : 'saved'} for ${G.fmtDate(date)}.`, 'ok');
    };
  }

  function celebrate(i, finished) {
    const r = GM.ROUTES[i];
    const met = GM.metrics(GM.unlockOfRoute(i).d);
    G.chime('done'); G.confetti(2600);
    const lv = GM.level();
    const isLevelUp = GM.LEVELS.some((l) => l.at === i + 1 && l.at > 0);
    const m = G.modal({
      title: `${icon('depart')} Route unlocked!`,
      body: `
        <div class="board"><div class="board-title"><span class="bt"><span class="pict">${icon('depart')}</span>Vertrek · Departures</span><small>${G.fmtDate(G.iso())}</small></div>
          <div style="display:flex;flex-wrap:wrap;gap:14px 26px;align-items:center">${G.flap(GM.flightNo(i), true)}${G.flap(r.c.toUpperCase().slice(0, 18), true)}</div></div>
        ${G.ui.collection.passHTML(i, { big: true })}
        <p>Your report ${met.status.key === 'ontime' ? 'kept this flight <b style="color:var(--ok)">ON TIME</b> 🟢' : met.status.key === 'delayed' ? 'came in <b style="color:var(--warn)">DELAYED</b> — tomorrow is a new schedule!' : met.status.key === 'diverted' ? 'was <b style="color:var(--bad)">DIVERTED</b> — be gentle with your eyes tomorrow 💛' : 'is filed.'} ${i + 1} of ${GM.TOTAL} routes now fly from AMS.</p>
        ${isLevelUp ? `<div class="notice">🏗️ <b>Airport upgrade: ${esc(lv.cur.name)}</b> — ${esc(lv.cur.desc)}</div>` : ''}`,
      foot: `<button class="btn" data-a="map">${icon('globe')} See it on the map</button><button class="btn primary" data-close>Great!</button>`,
      onClose: () => { if (finished) G.finale(); },
    });
    m.el.querySelector('[data-a=map]').onclick = () => { G.ui.map && G.ui.map.focusRoute(i); m.close(); G.go('map'); };
  }

  G.views.log = { render };
  G.ui.logbook = { openDay, celebrate };
})(window.G2);
