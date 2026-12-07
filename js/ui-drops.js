/* Gate 20/20 — Eye drops & medicine: schedule, daily log, compliance calendar, med list editor */
(function (G) {
  'use strict';
  const { icon, esc } = G;
  const GM = G.game;
  let sel = null;      // selected date
  let calMonth = null; // compliance calendar month
  let gapUntil = 0;    // timestamp until next drop may go in
  let gapTimer = null;

  const TYPES = { drop: 'Eye drop', tablet: 'Tablet', capsule: 'Capsule', ointment: 'Eye ointment', gel: 'Eye gel', other: 'Other' };
  const EYES = { both: 'Both eyes', left: 'Left eye', right: 'Right eye', '': '—' };
  const slotName = (t) => { const h = +t.slice(0, 2); return h < 5 ? 'Night' : h < 11 ? 'Morning' : h < 14 ? 'Midday' : h < 18 ? 'Afternoon' : h < 22 ? 'Evening' : 'Night'; };

  function setDate(d) { sel = d; calMonth = d.slice(0, 7); }

  function render(el) {
    const s = G.store.state;
    const today = G.iso();
    sel = sel || today; calMonth = calMonth || sel.slice(0, 7);
    if (sel > today) sel = today;
    const slots = GM.slotsFor(sel);
    const ds = GM.dropStats(sel);
    const meds = s.meds.filter((m) => !m.archivedAt);
    const archived = s.meds.filter((m) => m.archivedAt);
    const gapOn = s.settings.gapMin > 0;

    el.innerHTML = `
      <div class="view-head"><div><h1><span class="pict">${icon('drop')}</span>Eye Drops & Medicine</h1>
        <p class="sub">Your dose schedule as a departure board. Tap ✓ when a dose is in — it’s logged in your daily calendar.</p></div>
        <div class="btn-row">
          <button class="btn icon" id="dPrev" aria-label="Previous day">${icon('chevL')}</button>
          <input type="date" class="input" id="dDate" value="${sel}" max="${today}" style="width:auto">
          <button class="btn icon" id="dNext" aria-label="Next day" ${sel >= today ? 'disabled' : ''}>${icon('chevR')}</button>
          ${sel !== today ? '<button class="btn sm" id="dToday">Today</button>' : ''}
        </div>
      </div>
      <div class="grid" style="grid-template-columns:minmax(0,1.6fr) minmax(280px,1fr)">
        <div class="grid" style="align-content:start">
          <div class="board">
            <div class="board-title"><span class="bt"><span class="pict">${icon('drop')}</span>${sel === today ? 'Today’s doses' : esc(G.fmtDate(sel, { weekday: 'long', day: 'numeric', month: 'long' }))}</span>
              <small>${ds.sch ? `${ds.tk}/${ds.sch} doses due so far · ${G.pct(ds.pct)}` : 'nothing due yet'}</small></div>
            <table><thead><tr><th>Time</th><th>Medicine</th><th class="hide-sm">Eye</th><th>Status</th></tr></thead><tbody>
            ${slots.length ? slots.map((sl) => sl.meds.map((m) => {
              const stt = GM.doseState(sel, m.id, sl.time);
              const pill = { taken: ['ok', 'Taken'], due: ['sign', 'Boarding'], upcoming: ['neutral', 'Scheduled'], missed: ['bad', 'Missed'] }[stt];
              return `<tr class="${stt === 'taken' ? 'done' : stt === 'due' ? 'due' : ''}"><td>${sl.time}</td><td class="w">${esc(m.name)}</td><td class="hide-sm">${esc(m.type === 'drop' || m.type === 'ointment' || m.type === 'gel' ? EYES[m.eye || 'both'] : TYPES[m.type])}</td><td><span class="pill ${pill[0]}">${pill[1]}</span></td></tr>`;
            }).join('')).join('') : '<tr><td colspan="4" class="w">No medicines scheduled for this day.</td></tr>'}
            </tbody></table>
          </div>
          <div class="slots">
            ${slots.map((sl) => slotCard(sl, gapOn)).join('')}
          </div>
          <div class="card flat">
            <h3>${icon('info')} Drop-day tips</h3>
            <ul style="margin:0;padding-left:18px;display:grid;gap:5px" class="muted">
              <li>When several drops are due at once, a common recommendation is to wait about <b>${s.settings.gapMin || 5} minutes</b> between different drops so the first isn't washed out. Gate 20/20 shows a wait timer after each drop${gapOn ? '' : ' (currently off in Settings)'}.</li>
              <li>Many eye doctors suggest closing your eyes and gently pressing the inner corner for 1–2 minutes after a glaucoma drop. Ask yours what they prefer.</li>
              <li>Follow the order and timing your ophthalmologist gave you — if it differs from this schedule, edit the times in the Medicine list.</li>
            </ul>
          </div>
        </div>
        <div class="grid" style="align-content:start">
          <div class="card">${complianceCalendar(today)}</div>
          <div class="card">
            <div class="card-head"><h3>${icon('pill')} Medicine list</h3><button class="btn sm primary" id="addMed">${icon('plus')} Add</button></div>
            <div class="grid" style="gap:10px">
              ${meds.length ? meds.map((m, i) => medCard(m, i, meds.length)).join('') : '<p class="muted">No active medicines. Add one when you need it.</p>'}
            </div>
            ${archived.length ? `<details style="margin-top:14px"><summary class="muted" style="cursor:pointer">Removed medicines (${archived.length}) — history kept</summary>
              <div class="grid" style="gap:8px;margin-top:10px">${archived.map((m) => `
                <div class="med-card"><span class="med-sw" style="background:${m.color}"></span><div class="m-main"><div class="m-name" style="font-size:1.05rem">${esc(m.name)}</div><span class="hint">Removed ${esc(G.fmtDate(m.archivedAt))}</span></div>
                <button class="btn sm" data-restore="${m.id}">Restore</button><button class="btn sm danger" data-purge="${m.id}" title="Delete forever">${icon('trash')}</button></div>`).join('')}</div></details>` : ''}
          </div>
        </div>
      </div>`;
    bind(el);
    startGapTicker(el);
  }

  function slotCard(sl, gapOn) {
    const sts = sl.meds.map((m) => GM.doseState(sel, m.id, sl.time));
    const all = sts.every((x) => x === 'taken');
    const due = sts.includes('due');
    const label = sl.meds.find((m) => m.label) ? sl.meds.find((m) => m.label).label : slotName(sl.time);
    return `<div class="slot ${due ? 'due' : ''}">
      <div class="s-time">${sl.time}<small>${esc(label)}</small>${all ? '<span class="pill ok" style="margin-top:8px">Done</span>' : due ? '<span class="pill sign" style="margin-top:8px">Now</span>' : ''}</div>
      <div class="dose-list">
        ${sl.meds.map((m) => {
          const t = GM.takenAt(sel, m.id, sl.time);
          return `<div class="dose"><span class="med-sw" style="background:${m.color}"></span>
            <div class="d-main"><div class="d-name">${esc(m.name)}</div>
            <div class="d-sub">${esc(TYPES[m.type] || 'Medicine')}${m.type === 'drop' || m.type === 'ointment' || m.type === 'gel' ? ' · ' + esc(EYES[m.eye || 'both']) : ''}${m.note ? ' · ' + esc(m.note) : ''}${t ? ` · ✓ ${new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}` : ''}</div></div>
            <button class="take-btn ${t ? 'on' : ''}" data-take="${m.id}|${sl.time}" aria-pressed="${!!t}" aria-label="${t ? 'Undo' : 'Mark taken'}: ${esc(m.name)} at ${sl.time}">${icon('check')}</button></div>`;
        }).join('')}
        <div class="btn-row" style="justify-content:space-between">
          <span class="gap-slot" data-slot="${sl.time}"></span>
          ${!all && sl.meds.length > 1 ? `<button class="btn sm ghost" data-all="${sl.time}">${icon('check')} Mark all ${sl.time} as taken</button>` : ''}
        </div>
      </div></div>`;
  }

  function medCard(m, i, n) {
    return `<div class="med-card"><span class="med-sw" style="background:${m.color}"></span>
      <div class="m-main"><div class="m-name">${esc(m.name)}</div>
        <div class="hint">${esc(TYPES[m.type] || 'Medicine')} · ${m.times.length}× daily${m.label ? ' · ' + esc(m.label) : ''}${m.end ? ' · until ' + esc(G.fmtDate(m.end)) : ''}</div>
        <div class="chips" style="margin-top:6px">${m.times.map((t) => `<span class="time-chip">${t}</span>`).join('')}</div></div>
      <div style="display:grid;gap:6px">
        <button class="btn sm icon" data-edit="${m.id}" aria-label="Edit ${esc(m.name)}">${icon('edit')}</button>
        ${i > 0 ? `<button class="btn sm icon" data-up="${m.id}" aria-label="Move up" title="Move up (order within a time slot)">▲</button>` : ''}
      </div></div>`;
  }

  function complianceCalendar(today) {
    const s = G.store.state;
    const ws = s.settings.weekStart;
    const first = G.parseISO(calMonth + '-01');
    const offset = (first.getDay() - ws + 7) % 7;
    const start = G.addDays(calMonth + '-01', -offset);
    const cells = G.range(0, 42).map((i) => G.addDays(start, i));
    const label = first.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const base = G.parseISO('2024-01-07');
    const dows = G.range(0, 7).map((i) => { const d = new Date(base); d.setDate(d.getDate() + ((i + ws) % 7)); return d.toLocaleDateString(undefined, { weekday: 'narrow' }); });
    return `<div class="card-head"><h3>${icon('calendar')} Dose calendar</h3>
      <div class="btn-row"><button class="btn sm icon" id="cmPrev" aria-label="Previous month">${icon('chevL')}</button><b style="min-width:120px;text-align:center">${esc(label)}</b><button class="btn sm icon" id="cmNext" aria-label="Next month" ${calMonth >= today.slice(0, 7) ? 'disabled' : ''}>${icon('chevR')}</button></div></div>
      <div class="cal" style="gap:4px">${dows.map((d) => `<div class="dow">${esc(d)}</div>`).join('')}
      ${cells.map((d) => {
        const inM = d.startsWith(calMonth), fut = d > today;
        const x = fut ? { sch: 0 } : GM.dropStats(d);
        const heat = x.sch ? (x.pct >= 1 ? 'heat-3' : x.pct >= 0.75 ? 'heat-2' : x.pct >= 0.4 ? 'heat-1' : 'heat-0') : '';
        return `<button class="day ${heat} ${inM ? '' : 'out'} ${d === sel ? 'today' : ''}" style="min-height:46px;padding:4px" ${fut ? 'disabled' : `data-cd="${d}"`} title="${G.fmtDate(d)}${x.sch ? `: ${x.tk}/${x.sch} doses` : ''}">
          <span class="dn" style="font-size:.95rem">${+d.slice(8)}</span>${x.sch ? `<span class="dv" style="font-size:.62rem">${Math.round(x.pct * 100)}%</span>` : ''}</button>`;
      }).join('')}</div>
      <div class="cal-legend" style="font-size:.78rem"><span class="pill ok">100%</span><span class="pill ok" style="opacity:.7">≥75%</span><span class="pill warn">≥40%</span><span class="pill bad">&lt;40%</span><span>Tap a day to view or back-fill it.</span></div>`;
  }

  function bind(el) {
    const s = G.store.state;
    const q = (x) => el.querySelector(x);
    q('#dPrev').onclick = () => { setDate(G.addDays(sel, -1)); render(el); };
    q('#dNext').onclick = () => { setDate(G.addDays(sel, 1)); render(el); };
    q('#dDate').onchange = (e) => { if (e.target.value) { setDate(e.target.value); render(el); } };
    q('#dToday') && (q('#dToday').onclick = () => { setDate(G.iso()); render(el); });
    q('#cmPrev').onclick = () => { const d = G.parseISO(calMonth + '-01'); d.setMonth(d.getMonth() - 1); calMonth = G.iso(d).slice(0, 7); render(el); };
    q('#cmNext').onclick = () => { const d = G.parseISO(calMonth + '-01'); d.setMonth(d.getMonth() + 1); calMonth = G.iso(d).slice(0, 7); render(el); };
    el.querySelectorAll('[data-cd]').forEach((b) => (b.onclick = () => { sel = b.dataset.cd; render(el); }));
    el.querySelectorAll('[data-take]').forEach((b) => (b.onclick = () => {
      const [id, time] = b.dataset.take.split('|');
      const on = !GM.takenAt(sel, id, time);
      GM.setTaken(sel, id, time, on);
      G.store.save('dose', { silent: true });
      if (on) {
        const med = s.meds.find((m) => m.id === id);
        const slot = GM.slotsFor(sel).find((x) => x.time === time);
        const remainingDrops = slot.meds.filter((m) => m.type !== 'tablet' && m.type !== 'capsule' && !GM.takenAt(sel, m.id, time));
        if (s.settings.gapMin > 0 && med.type !== 'tablet' && med.type !== 'capsule' && remainingDrops.length && sel === G.iso()) {
          gapUntil = Date.now() + s.settings.gapMin * 60000;
          G.toast(`${icon('clock')} ${esc(med.name)} logged. Wait ${s.settings.gapMin} min before <b>${esc(remainingDrops[0].name)}</b>.`, 'info');
        } else G.toast(`${icon('check')} ${esc(med.name)} logged at ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}.`, 'ok', 2200);
      }
      render(el); G.rerenderNavOnly && G.rerenderNavOnly();
    }));
    el.querySelectorAll('[data-all]').forEach((b) => (b.onclick = () => {
      const slot = GM.slotsFor(sel).find((x) => x.time === b.dataset.all);
      slot.meds.forEach((m) => { if (!GM.takenAt(sel, m.id, slot.time)) GM.setTaken(sel, m.id, slot.time, true); });
      G.store.save('dose', { silent: true }); render(el);
    }));
    q('#addMed').onclick = () => editMed(null, el);
    el.querySelectorAll('[data-edit]').forEach((b) => (b.onclick = () => editMed(s.meds.find((m) => m.id === b.dataset.edit), el)));
    el.querySelectorAll('[data-up]').forEach((b) => (b.onclick = () => {
      const i = s.meds.findIndex((m) => m.id === b.dataset.up);
      const active = s.meds.filter((m) => !m.archivedAt);
      const ai = active.findIndex((m) => m.id === b.dataset.up);
      if (ai > 0) { const j = s.meds.indexOf(active[ai - 1]); [s.meds[i], s.meds[j]] = [s.meds[j], s.meds[i]]; G.store.save('meds', { silent: true }); render(el); }
    }));
    el.querySelectorAll('[data-restore]').forEach((b) => (b.onclick = () => { const m = s.meds.find((x) => x.id === b.dataset.restore); m.archivedAt = ''; G.store.save('meds', { silent: true }); render(el); G.toast(`${esc(m.name)} restored.`, 'ok'); }));
    el.querySelectorAll('[data-purge]').forEach((b) => (b.onclick = async () => {
      const m = s.meds.find((x) => x.id === b.dataset.purge);
      if (!(await G.confirmBox(`Delete <b>${esc(m.name)}</b> forever? Its past dose history will no longer count in reports. This cannot be undone.`, { ok: 'Delete forever', danger: true }))) return;
      s.meds = s.meds.filter((x) => x.id !== m.id);
      Object.values(s.doses).forEach((d) => delete d[m.id]);
      G.store.save('meds', { silent: true }); render(el);
    }));
  }

  function startGapTicker(el) {
    clearInterval(gapTimer);
    const upd = () => {
      if (!document.body.contains(el) || G.currentView() !== 'drops') { clearInterval(gapTimer); return; }
      const left = (gapUntil - Date.now()) / 1000;
      el.querySelectorAll('.gap-slot').forEach((g) => {
        const slot = GM.slotsFor(sel).find((x) => x.time === g.dataset.slot);
        const pending = slot && slot.meds.some((m) => m.type !== 'tablet' && m.type !== 'capsule' && !GM.takenAt(sel, m.id, slot.time));
        const anyTaken = slot && slot.meds.some((m) => GM.takenAt(sel, m.id, slot.time));
        g.innerHTML = left > 0 && pending && anyTaken && sel === G.iso() ? `<span class="gap-timer">${icon('clock')} Next drop in ${G.mmss(left)}</span>` : '';
      });
      if (left <= 0 && left > -1.2 && gapUntil) { G.chime('soft'); G.notify('💧 Ready for your next drop', 'The wait between drops is over.'); gapUntil = 0; }
    };
    upd(); gapTimer = setInterval(upd, 1000);
  }

  /* ---------------- Medicine editor ---------------- */
  function editMed(med, viewEl) {
    const s = G.store.state;
    const isNew = !med;
    const d = med ? JSON.parse(JSON.stringify(med)) : { id: G.uid(), name: '', type: 'drop', color: G.MED_COLORS[s.meds.length % G.MED_COLORS.length], times: ['09:00'], label: '', eye: 'both', note: '', start: G.iso(), end: '', archivedAt: '' };
    const m = G.modal({
      title: `${icon('pill')} ${isNew ? 'Add medicine' : 'Edit ' + esc(med.name)}`,
      body: '<div id="medForm" style="display:grid;gap:14px"></div>',
      foot: `${isNew ? '' : `<button class="btn danger" id="mRemove" style="margin-right:auto">${icon('archive')} Remove (no longer needed)</button>`}<button class="btn ghost" data-close>Cancel</button><button class="btn primary" id="mSave">${icon('check')} Save</button>`,
    });
    const f = m.el.querySelector('#medForm');
    function draw() {
      f.innerHTML = `
        <label class="field">Name<input class="input" id="mName" value="${esc(d.name)}" placeholder="e.g. TIMOLOL" maxlength="40"></label>
        <div class="form-grid">
          <label class="field">Type<select class="input" id="mType">${Object.entries(TYPES).map(([k, v]) => `<option value="${k}" ${d.type === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
          <label class="field">Which eye<select class="input" id="mEye">${Object.entries(EYES).map(([k, v]) => `<option value="${k}" ${d.eye === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label>
        </div>
        <div class="field">Times per day (${d.times.length}×)
          <div class="time-edit">${d.times.map((t, i) => `<span class="te"><input type="time" value="${t}" data-ti="${i}" aria-label="Dose time ${i + 1}"><button type="button" data-tr="${i}" aria-label="Remove time">${icon('x')}</button></span>`).join('')}
          <button type="button" class="btn sm" id="mAddT">${icon('plus')} Add time</button></div></div>
        <div class="form-grid">
          <label class="field">Label <span class="hint">e.g. “After dinner”</span><input class="input" id="mLabel" value="${esc(d.label)}"></label>
          <label class="field">Note<input class="input" id="mNote" value="${esc(d.note)}" placeholder="e.g. shake well"></label>
          <label class="field">Start date<input class="input" type="date" id="mStart" value="${esc(d.start)}"></label>
          <label class="field">End date <span class="hint">optional — for temporary treatment</span><input class="input" type="date" id="mEnd" value="${esc(d.end)}"></label>
        </div>
        <div class="field">Colour<div class="swatches">${G.MED_COLORS.map((c) => `<button type="button" data-c="${c}" class="${d.color === c ? 'on' : ''}" style="background:${c}" aria-label="Colour ${c}"></button>`).join('')}</div></div>`;
      const g = (x) => f.querySelector(x);
      g('#mName').oninput = (e) => (d.name = e.target.value);
      g('#mType').onchange = (e) => (d.type = e.target.value);
      g('#mEye').onchange = (e) => (d.eye = e.target.value);
      g('#mLabel').oninput = (e) => (d.label = e.target.value);
      g('#mNote').oninput = (e) => (d.note = e.target.value);
      g('#mStart').onchange = (e) => (d.start = e.target.value);
      g('#mEnd').onchange = (e) => (d.end = e.target.value);
      f.querySelectorAll('[data-ti]').forEach((i) => (i.onchange = () => (d.times[+i.dataset.ti] = i.value)));
      f.querySelectorAll('[data-tr]').forEach((b) => (b.onclick = () => { d.times.splice(+b.dataset.tr, 1); draw(); }));
      g('#mAddT').onclick = () => { d.times.push('12:00'); draw(); };
      f.querySelectorAll('[data-c]').forEach((b) => (b.onclick = () => { d.color = b.dataset.c; draw(); }));
    }
    draw();
    m.el.querySelector('#mSave').onclick = () => {
      d.name = d.name.trim().toUpperCase();
      d.times = [...new Set(d.times.filter(Boolean))].sort();
      if (!d.name) return G.toast('Please give the medicine a name.', 'bad');
      if (!d.times.length) return G.toast('Add at least one time.', 'bad');
      if (d.end && d.start && d.end < d.start) return G.toast('End date is before the start date.', 'bad');
      if (isNew) s.meds.push(d); else Object.assign(s.meds.find((x) => x.id === d.id), d);
      G.store.save('meds', { silent: true }); m.close(); render(viewEl);
      G.toast(`${icon('check')} ${esc(d.name)} saved.`, 'ok');
    };
    const rm = m.el.querySelector('#mRemove');
    if (rm) rm.onclick = async () => {
      if (!(await G.confirmBox(`Remove <b>${esc(med.name)}</b> from your schedule from today? Past doses stay in your history and reports. You can restore it later.`, { ok: 'Remove' }))) return;
      med.archivedAt = G.iso();
      G.store.save('meds', { silent: true }); m.close(); render(viewEl);
      G.toast(`${esc(med.name)} removed from today's schedule.`, 'ok');
    };
  }

  G.views.drops = { render };
  G.ui.drops = { setDate };
})(window.G2);
