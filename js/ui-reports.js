/* Gate 20/20 — Reports: compliance, screen time and eye-health indicators */
(function (G) {
  'use strict';
  const { icon, esc } = G;
  const GM = G.game;
  let range = 30, showTable = false;

  function data() {
    const all = GM.trackedDates();
    const dates = range === 0 ? all : all.slice(-range);
    return dates.map((d) => GM.metrics(d));
  }

  function render(el) {
    const s = G.store.state;
    const rows = data();
    const rep = rows.filter((r) => r.reported);
    const avgScreen = G.avg(rep.map((r) => r.screen));
    const within = rep.length ? rep.filter((r) => r.screen <= r.goal).length / rep.length : null;
    const brkDue = G.sum(rep.map((r) => r.expected)), brkTk = G.sum(rep.map((r) => Math.min(r.breaks, r.expected || r.breaks)));
    const brkAdh = brkDue ? Math.min(1, brkTk / brkDue) : null;
    const dSch = G.sum(rows.map((r) => r.drops.sch)), dTk = G.sum(rows.map((r) => r.drops.tk));
    const comp = dSch ? dTk / dSch : null;
    const scores = rows.map((r) => r.score).filter((v) => v != null);
    const avgScore = scores.length ? Math.round(G.avg(scores)) : null;
    const st = GM.streaks();
    const comfort = G.avg(rep.map((r) => r.comfort).filter(Boolean));
    const symDays = rep.filter((r) => r.symptoms.length).length;
    const outdoor = G.avg(rep.map((r) => r.outdoor));
    const sleep = G.avg(rep.map((r) => r.sleep).filter(Boolean));
    const scoreStatus = GM.statusOf(avgScore);

    // per-medicine & per-slot compliance
    const perMed = {}, perSlot = {};
    rows.forEach((r) => {
      const today = G.iso();
      GM.slotsFor(r.date).forEach((sl) => sl.meds.forEach((m) => {
        const taken = !!GM.takenAt(r.date, m.id, sl.time);
        if (r.date === today && !taken && G.toMin(sl.time) > G.nowMin()) return;
        perMed[m.id] = perMed[m.id] || { m, sch: 0, tk: 0 }; perMed[m.id].sch++; if (taken) perMed[m.id].tk++;
        perSlot[sl.time] = perSlot[sl.time] || { sch: 0, tk: 0 }; perSlot[sl.time].sch++; if (taken) perSlot[sl.time].tk++;
      }));
    });
    const symCount = {};
    rep.forEach((r) => r.symptoms.forEach((x) => (symCount[x] = (symCount[x] || 0) + 1)));

    const insights = buildInsights({ rows, rep, avgScreen, brkAdh, comp, perSlot, perMed, symCount, outdoor, s });
    const label = (d) => G.fmtDate(d, range > 31 || range === 0 ? { day: 'numeric', month: 'short' } : { day: 'numeric', month: 'short' });

    el.innerHTML = `
      <div class="view-head"><div><h1><span class="pict">${icon('chart')}</span>Reports</h1>
        <p class="sub">How well you're preserving your eye health — ${rows.length} day${rows.length === 1 ? '' : 's'} since ${esc(G.fmtDate(rows[0] ? rows[0].date : G.iso()))}, ${rep.length} reported.</p></div>
        <div class="btn-row no-print">
          <div class="seg" id="rRange">${[[7, '7 days'], [30, '30 days'], [90, '90 days'], [0, 'All']].map(([v, l]) => `<button data-r="${v}" class="${range === v ? 'on' : ''}">${l}</button>`).join('')}</div>
          <button class="btn sm" id="rCsv">${icon('download')} CSV</button>
          <button class="btn sm" id="rPrint">${icon('print')} Print for my eye doctor</button>
        </div>
      </div>

      <div class="grid g-4">
        <div class="card"><div class="kpi"><span class="k-label">Eye health score</span><span class="k-val">${avgScore ?? '—'}<small>/100</small></span><span class="k-sub"><span class="pill ${scoreStatus.cls}">${scoreStatus.label}</span> average</span></div></div>
        <div class="card"><div class="kpi"><span class="k-label">Drop compliance</span><span class="k-val">${G.pct(comp)}</span><span class="k-sub">${dTk} of ${dSch} doses logged</span></div></div>
        <div class="card"><div class="kpi"><span class="k-label">Avg screen time</span><span class="k-val">${avgScreen == null ? '—' : G.hrs(avgScreen)}<small>/day</small></span><span class="k-sub">${within == null ? 'no reports yet' : `${G.pct(within)} of days within ${G.hrs(s.settings.screenGoal)} goal`}</span></div></div>
        <div class="card"><div class="kpi"><span class="k-label">20-20-20 adherence</span><span class="k-val">${G.pct(brkAdh)}</span><span class="k-sub">${brkTk} of ${brkDue} breaks taken</span></div></div>
        <div class="card"><div class="kpi"><span class="k-label">Reporting streak</span><span class="k-val">${st.cur}<small>days</small></span><span class="k-sub">best ${st.best} days</span></div></div>
        <div class="card"><div class="kpi"><span class="k-label">Eye comfort</span><span class="k-val">${comfort ? GM.FACES[Math.round(comfort) - 1][0] : '—'}<small>${comfort ? comfort.toFixed(1) + '/5' : ''}</small></span><span class="k-sub">average feeling</span></div></div>
        <div class="card"><div class="kpi"><span class="k-label">Symptom-free days</span><span class="k-val">${rep.length ? G.pct((rep.length - symDays) / rep.length) : '—'}</span><span class="k-sub">${symDays} day${symDays === 1 ? '' : 's'} with symptoms</span></div></div>
        <div class="card"><div class="kpi"><span class="k-label">Outdoors · Sleep</span><span class="k-val" style="font-size:1.8rem">${outdoor == null ? '—' : G.hm(outdoor)} · ${sleep == null ? '—' : G.hrs(sleep)}</span><span class="k-sub">daily averages</span></div></div>
      </div>

      <div class="grid g-2" style="margin-top:16px">
        <div class="card span-2">
          <div class="card-head"><h3>${icon('device')} Daily screen time</h3><span class="hint">hours per day · dashed line = your goal</span></div>
          <div class="chart" id="cScreen"></div>
          ${G.charts.legend([...GM.DEVICES.map((d) => ({ name: d.label, color: d.color })), { name: `Goal ${G.hrs(s.settings.screenGoal)}`, dash: true }])}
        </div>
        <div class="card">
          <div class="card-head"><h3>${icon('drop')} Eye-drop compliance</h3><span class="hint">% of due doses logged</span></div>
          <div class="chart" id="cDrops"></div>
        </div>
        <div class="card">
          <div class="card-head"><h3>${icon('timer')} 20-20-20 breaks</h3><span class="hint">taken vs due</span></div>
          <div class="chart" id="cBreaks"></div>
          ${G.charts.legend([{ name: 'Taken', color: 'var(--s-phone)' }, { name: 'Due', color: 'var(--s-ref)' }])}
        </div>
        <div class="card span-2">
          <div class="card-head"><h3>${icon('eye')} Eye health score & flight status</h3><span class="hint">screen 35% · breaks 25% · drops 30% · comfort 10%</span></div>
          <div class="chart" id="cScore"></div>
          ${G.charts.legend([{ name: 'On time (≥80)', color: 'var(--ok)' }, { name: 'Delayed (55–79)', color: 'var(--warn)' }, { name: 'Diverted (<55)', color: 'var(--bad)' }])}
        </div>
        <div class="card">
          <h3>${icon('pill')} Compliance per medicine</h3>
          ${G.charts.hbars(Object.values(perMed).map((x) => ({ label: x.m.name, value: x.tk / x.sch, text: G.pct(x.tk / x.sch), color: x.m.color })))}
        </div>
        <div class="card">
          <h3>${icon('clock')} Compliance by time of day</h3>
          ${G.charts.hbars(Object.keys(perSlot).sort().map((t) => ({ label: t, value: perSlot[t].tk / perSlot[t].sch, text: G.pct(perSlot[t].tk / perSlot[t].sch) })))}
        </div>
        <div class="card">
          <h3>${icon('eye')} Symptoms reported</h3>
          ${G.charts.hbars(Object.entries(symCount).sort((a, b) => b[1] - a[1]).map(([k, v]) => ({ label: k, value: v, text: v + ' d' })), Math.max(1, ...Object.values(symCount)))}
        </div>
        <div class="card">
          <h3>${icon('star')} Flight-deck insights</h3>
          <ul class="insights">${insights.map((t) => `<li>${icon('info')}<span>${t}</span></li>`).join('')}</ul>
        </div>
      </div>

      <div class="card" style="margin-top:16px">
        <div class="card-head"><h3>${icon('calendar')} Daily data</h3><button class="btn sm no-print" id="rTable">${showTable ? 'Hide' : 'Show'} table</button></div>
        ${showTable ? `<div class="table-wrap"><table class="data"><thead><tr><th>Date</th><th>Status</th><th>Score</th><th>Screen</th><th>Breaks</th><th>Doses</th><th>Comfort</th><th>Symptoms</th></tr></thead><tbody>
        ${rows.slice().reverse().map((r) => `<tr><td>${esc(G.fmtDate(r.date))}</td><td><span class="pill ${r.status.cls}">${r.status.label}</span></td><td class="num">${r.score ?? '—'}</td><td class="num">${r.reported ? G.hrs(r.screen) : '—'}</td><td class="num">${r.reported ? `${r.breaks}/${r.expected}` : '—'}</td><td class="num">${r.drops.sch ? `${r.drops.tk}/${r.drops.sch}` : '—'}</td><td>${r.comfort ? GM.FACES[r.comfort - 1][0] : ''}</td><td>${esc(r.symptoms.join(', '))}</td></tr>`).join('')}
        </tbody></table></div>` : '<p class="muted" style="margin:0">The table view lists every day with its score, screen time, breaks and doses.</p>'}
      </div>
      <p class="hint" style="margin-top:12px">These indicators summarise what you logged. They are not a medical assessment — share them with your ophthalmologist, who monitors your eye pressure and visual field.</p>`;

    const labels = rows.map((r) => label(r.date));
    const tipDay = (i) => {
      const r = rows[i];
      return `<b>${esc(G.fmtDate(r.date, { weekday: 'short', day: 'numeric', month: 'short' }))}</b> <span class="pill ${r.status.cls}" style="margin-left:4px">${r.status.label}</span>`;
    };
    G.charts.bar(el.querySelector('#cScreen'), {
      labels, aria: 'Daily screen time by device',
      series: GM.DEVICES.map((d) => ({ name: d.label, color: d.color, values: rows.map((r) => r.dev[d.key]) })),
      goal: { value: s.settings.screenGoal, label: 'Goal ' + G.hrs(s.settings.screenGoal) },
      yFmt: (v) => v + 'h', height: 260,
      tip: (i) => tipDay(i) + GM.DEVICES.map((d) => `<div class="tt-row"><span><span class="tt-sw" style="background:${d.color}"></span>${d.label}</span><span>${G.hrs(rows[i].dev[d.key])}</span></div>`).join('') + `<div class="tt-row"><b>Total</b><b>${G.hrs(rows[i].screen)}</b></div>${rows[i].reported ? '' : '<span style="color:#aaa">not reported</span>'}`,
    });
    G.charts.bar(el.querySelector('#cDrops'), {
      labels, aria: 'Daily eye-drop compliance',
      series: [{ name: 'Compliance', color: 'var(--s-single)', values: rows.map((r) => (r.drops.pct == null ? 0 : Math.round(r.drops.pct * 100))) }],
      yMax: 100, yFmt: (v) => v + '%',
      tip: (i) => tipDay(i) + `<div class="tt-row"><span>Doses logged</span><b>${rows[i].drops.sch ? `${rows[i].drops.tk}/${rows[i].drops.sch} · ${G.pct(rows[i].drops.pct)}` : 'none due'}</b></div>`,
    });
    G.charts.bar(el.querySelector('#cBreaks'), {
      labels, stacked: false, aria: '20-20-20 breaks taken versus due',
      series: [{ name: 'Taken', color: 'var(--s-phone)', values: rows.map((r) => (r.reported ? r.breaks : GM.timerOf(r.date).breaks)) }, { name: 'Due', color: 'var(--s-ref)', values: rows.map((r) => r.expected) }],
      yFmt: (v) => v,
      tip: (i) => tipDay(i) + `<div class="tt-row"><span>Taken</span><b>${rows[i].reported ? rows[i].breaks : GM.timerOf(rows[i].date).breaks}</b></div><div class="tt-row"><span>Due</span><b>${rows[i].expected}</b></div>`,
    });
    const stColor = (r) => (r.status.key === 'ontime' ? 'var(--ok)' : r.status.key === 'delayed' ? 'var(--warn)' : 'var(--bad)');
    G.charts.bar(el.querySelector('#cScore'), {
      labels, aria: 'Daily eye health score',
      series: ['ontime', 'delayed', 'diverted'].map((k) => ({ name: k, color: stColor({ status: { key: k } }), values: rows.map((r) => (r.status.key === k ? r.score : 0)) })),
      yMax: 100, goal: { value: 80, label: 'On-time line' }, height: 220,
      tip: (i) => tipDay(i) + `<div class="tt-row"><span>Score</span><b>${rows[i].score ?? '—'}</b></div>`,
    });

    el.querySelectorAll('#rRange button').forEach((b) => (b.onclick = () => { range = +b.dataset.r; render(el); }));
    el.querySelector('#rTable').onclick = () => { showTable = !showTable; render(el); };
    el.querySelector('#rPrint').onclick = () => { showTable = true; render(el); setTimeout(() => window.print(), 300); };
    el.querySelector('#rCsv').onclick = () => exportCSV();
  }

  function buildInsights({ rows, rep, avgScreen, brkAdh, comp, perSlot, perMed, symCount, outdoor, s }) {
    const out = [];
    if (!rep.length && !rows.some((r) => r.drops.sch)) return ['File a few daily reports and log your doses — insights appear here once there is data to read.'];
    if (comp != null) {
      if (comp >= 0.95) out.push(`Excellent drop routine: <b>${G.pct(comp)}</b> of due doses logged. Consistency is what keeps glaucoma treatment working.`);
      else {
        const worst = Object.entries(perSlot).filter(([, v]) => v.sch >= 2).sort((a, b) => a[1].tk / a[1].sch - b[1].tk / b[1].sch)[0];
        if (worst) out.push(`Your <b>${worst[0]}</b> doses are missed most often (${G.pct(worst[1].tk / worst[1].sch)} logged). A phone alarm or linking it to a habit (meals, brushing teeth) can help.`);
        const wm = Object.values(perMed).sort((a, b) => a.tk / a.sch - b.tk / b.sch)[0];
        if (wm && wm.tk / wm.sch < 0.9) out.push(`<b>${esc(wm.m.name)}</b> has the lowest compliance (${G.pct(wm.tk / wm.sch)}). If a dose time doesn't fit your day, ask your doctor whether it can be adjusted.`);
      }
    }
    if (avgScreen != null) {
      const diff = avgScreen - s.settings.screenGoal;
      if (diff > 0.25) out.push(`Average screen time is <b>${G.hrs(diff)}</b> above your ${G.hrs(s.settings.screenGoal)} goal. One screen-free hour in the evening would close most of that gap.`);
      else out.push(`Screen time averages <b>${G.hrs(avgScreen)}</b> — within your goal. Nice cruising altitude ✈`);
      const byDow = {};
      rep.forEach((r) => { const k = G.parseISO(r.date).toLocaleDateString(undefined, { weekday: 'long' }); (byDow[k] = byDow[k] || []).push(r.screen); });
      const top = Object.entries(byDow).filter(([, v]) => v.length >= 2).sort((a, b) => G.avg(b[1]) - G.avg(a[1]))[0];
      if (top && rep.length >= 10) out.push(`<b>${top[0]}s</b> are your heaviest screen days (avg ${G.hrs(G.avg(top[1]))}). Plan extra 20-20-20 breaks then.`);
    }
    if (brkAdh != null && brkAdh < 0.6) out.push(`You take about <b>${G.pct(brkAdh)}</b> of the 20-20-20 breaks due. Turn on “Auto-start” in the timer so the next round runs by itself.`);
    else if (brkAdh != null && brkAdh >= 0.85) out.push(`Great break discipline — <b>${G.pct(brkAdh)}</b> of 20-20-20 breaks taken.`);
    const sym = Object.entries(symCount).sort((a, b) => b[1] - a[1])[0];
    if (sym) out.push(`Most reported symptom: <b>${esc(sym[0])}</b> (${sym[1]} day${sym[1] === 1 ? '' : 's'}). Worth mentioning at your next eye appointment, especially if it's new or getting worse.`);
    if (outdoor != null && rep.length >= 5 && outdoor < 30) out.push('Time outdoors averages under 30 minutes. A daylight walk doubles as a long-distance focus break.');
    return out.slice(0, 6);
  }

  function exportCSV() {
    const rows = GM.trackedDates().map((d) => GM.metrics(d));
    const head = ['date', 'reported', 'computer_h', 'phone_h', 'tablet_h', 'other_h', 'total_h', 'breaks', 'breaks_due', 'doses_logged', 'doses_due', 'compliance_pct', 'comfort_1to5', 'symptoms', 'outdoor_min', 'sleep_h', 'score', 'status', 'notes'];
    const q = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
    const lines = rows.map((r) => {
      const dy = GM.day(r.date) || {};
      return [r.date, r.reported, r.dev.computer, r.dev.phone, r.dev.tablet, r.dev.other, r.screen.toFixed(2), r.breaks, r.expected, r.drops.tk, r.drops.sch, r.drops.pct == null ? '' : Math.round(r.drops.pct * 100), r.comfort || '', q(r.symptoms.join('; ')), r.outdoor, r.sleep, r.score ?? '', r.status.label, q(dy.notes || '')].join(',');
    });
    G.download(`gate2020-report-${G.iso()}.csv`, [head.join(','), ...lines].join('\n'), 'text/csv');
  }

  G.views.reports = { render };
  G.ui.reports = { exportCSV };
})(window.G2);
