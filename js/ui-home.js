/* Gate 20/20 — Departures (home dashboard) */
(function (G) {
  'use strict';
  const { icon, esc } = G;
  const GM = G.game;

  function greeting() { const h = new Date().getHours(); return h < 5 ? 'Goedenacht' : h < 12 ? 'Goedemorgen' : h < 18 ? 'Goedemiddag' : 'Goedenavond'; }

  function render(el) {
    const s = G.store.state;
    const today = G.iso();
    const n = GM.unlockCount();
    const next = GM.nextRoute();
    const met = GM.metrics(today);
    const tm = GM.timerOf(today);
    const lv = GM.level();
    const st = GM.streaks();
    const reported = met.reported;
    const screenNow = reported ? met.screen : tm.focusSec / 3600;
    const screenPct = Math.min(100, (screenNow / s.settings.screenGoal) * 100);
    const ds = met.drops;
    const allToday = GM.slotsFor(today).reduce((a, sl) => a + sl.meds.length, 0);
    const takenToday = GM.slotsFor(today).reduce((a, sl) => a + sl.meds.filter((m) => GM.takenAt(today, m.id, sl.time)).length, 0);
    const upcoming = [];
    GM.slotsFor(today).forEach((sl) => sl.meds.forEach((m) => upcoming.push({ sl, m, st: GM.doseState(today, m.id, sl.time) })));
    const nextDose = upcoming.find((u) => u.st === 'due' || u.st === 'upcoming');
    const pctRoute = (n / GM.TOTAL) * 100;
    const nextIdx = Math.min(n, GM.TOTAL - 1);

    el.innerHTML = `
      <div class="view-head"><div><h1><span class="pict">${icon('depart')}</span>${greeting()}, ${esc(s.profile.name || 'Director')}</h1>
        <p class="sub">${esc(G.fmtLong(today))} · Airport status: <b>${esc(lv.cur.name)}</b></p></div>
        <div class="btn-row"><span class="pill ${met.status.cls}">${reported ? 'Today: ' + met.status.label : 'Today: Boarding'}</span>${st.cur ? `<span class="pill sign">${icon('fire')} ${st.cur}-day streak</span>` : ''}</div>
      </div>

      <div class="hero">
        <div class="board next-flight">
          <div class="board-title"><span class="bt"><span class="pict">${icon('depart')}</span>Vertrek · Next departure</span><small>${n}/${GM.TOTAL} routes open</small></div>
          ${next ? `
          <div class="nf-row">
            <div class="nf-cell"><small>Flight</small>${G.flap(GM.flightNo(nextIdx), true)}</div>
            <div class="nf-cell"><small>Destination</small>${G.flap(reported ? 'TOMORROW' : '? ? ?', true)}</div>
            <div class="nf-cell"><small>Region</small><span class="flap"><i style="min-width:auto;padding:2px 6px">${esc(next.r.toUpperCase())}</i></span></div>
            <div class="nf-cell"><small>Gate</small>${G.flap(GM.gateOf(nextIdx), true)}</div>
          </div>
          <p style="margin:12px 0 0;color:#cfcfcf">${reported ? 'Today’s report is filed ✓ — the next route boards after tomorrow’s report.' : 'File today’s report in the Logbook to unlock this mystery destination.'}</p>`
          : `<div class="nf-row"><div class="nf-cell"><small>Status</small>${G.flap('ALL ROUTES OPEN', true)}</div></div><p style="color:#cfcfcf;margin-top:12px">AMS is a world-class hub. Keep logging for bonus flights!</p>`}
          <div class="runway" aria-label="Progress ${n} of ${GM.TOTAL}"><div class="fill" style="width:${pctRoute}%"></div><div class="plane" style="left:${Math.max(3, Math.min(97, pctRoute))}%;color:${esc(s.profile.livery)}">${icon('plane')}</div></div>
          <div class="runway-labels"><span>DAY 1 · ${GM.ROUTES[0].i}</span><span>${Math.round(pctRoute)}% of the network</span><span>DAY 278 · ${GM.ROUTES[GM.TOTAL - 1].i}</span></div>
        </div>
        <div class="card">
          <h3>${icon('plus')} Quick actions</h3>
          <div class="quick">
            <button class="btn ${G.timer.s.running ? '' : 'primary'}" data-go="timer">${icon('timer')}<span>${G.timer.s.running ? 'Timer running ' + G.mmss(G.timer.left() / 1000) : 'Start 20-20-20'}</span></button>
            <button class="btn ${reported ? '' : 'accent'}" id="hLog">${icon('calendar')}<span>${reported ? 'Edit today’s report' : 'Report today'}</span></button>
            <button class="btn" data-go="drops">${icon('drop')}<span>${nextDose ? `${nextDose.sl.time} drops` : 'Eye drops'}</span></button>
          </div>
          <div class="divider"></div>
          <div class="level-card">
            <div class="k-label muted" style="font-size:.8rem;text-transform:uppercase;letter-spacing:.1em">Airport level ${lv.idx + 1}/${GM.LEVELS.length}</div>
            <div class="lvl-name">${esc(lv.cur.name)}</div>
            <p class="muted" style="margin:0 0 10px">${esc(lv.cur.desc)}</p>
            ${lv.next ? `<div class="progress"><i style="width:${((n - lv.cur.at) / (lv.next.at - lv.cur.at)) * 100}%"></i></div><p class="hint" style="margin-top:6px">${lv.next.at - n} more report${lv.next.at - n === 1 ? '' : 's'} until <b>${esc(lv.next.name)}</b></p>` : ''}
          </div>
        </div>
      </div>

      <div class="grid g-4">
        <div class="card stat-card">
          <div class="ring" style="--p:${screenPct};--c:${screenNow > s.settings.screenGoal ? 'var(--warn)' : 'var(--sign)'}"><div><b>${G.hrs(screenNow)}</b><small>of ${G.hrs(s.settings.screenGoal)}</small></div></div>
          <div class="kpi"><span class="k-label">Screen time</span><span class="k-sub">${reported ? 'from today’s report' : 'tracked by timer so far'}</span></div>
        </div>
        <div class="card stat-card">
          <div class="ring" style="--p:${met.expected ? Math.min(100, (met.breaks / met.expected) * 100) : tm.breaks ? 100 : 0};--c:var(--ok)"><div><b>${met.breaks}</b><small>breaks</small></div></div>
          <div class="kpi"><span class="k-label">20-20-20 breaks</span><span class="k-sub">${met.expected ? `${met.expected} due for ${G.hrs(met.screen)}` : 'one every 20 minutes of screen time'}</span></div>
        </div>
        <div class="card stat-card">
          <div class="ring" style="--p:${allToday ? (takenToday / allToday) * 100 : 0};--c:var(--info)"><div><b>${takenToday}/${allToday}</b><small>doses</small></div></div>
          <div class="kpi"><span class="k-label">Eye drops today</span><span class="k-sub">${nextDose ? `Next: <b>${nextDose.sl.time}</b> ${esc(nextDose.m.name)}` : allToday ? 'All done for today 🎉' : 'Nothing scheduled'}</span></div>
        </div>
        <div class="card stat-card">
          <div class="ring" style="--p:${met.score || 0};--c:${met.status.key === 'ontime' ? 'var(--ok)' : met.status.key === 'delayed' ? 'var(--warn)' : met.status.key === 'diverted' ? 'var(--bad)' : 'var(--faint)'}"><div><b>${met.score ?? '—'}</b><small>score</small></div></div>
          <div class="kpi"><span class="k-label">Eye health score</span><span class="k-sub">${met.score == null ? 'Updates as you log today' : met.status.label + ' so far'}</span></div>
        </div>
      </div>

      <div class="grid g-2" style="margin-top:16px">
        <div class="board">
          <div class="board-title"><span class="bt"><span class="pict">${icon('drop')}</span>Today’s dose departures</span><small><a href="#drops" style="color:#FFD200">Open board →</a></small></div>
          <table><thead><tr><th>Time</th><th>Medicine</th><th>Status</th><th></th></tr></thead><tbody>
            ${upcoming.length ? upcoming.slice(0, 9).map((u) => {
              const p = { taken: ['ok', 'Taken'], due: ['sign', 'Boarding'], upcoming: ['neutral', 'Scheduled'], missed: ['bad', 'Missed'] }[u.st];
              return `<tr class="${u.st === 'taken' ? 'done' : u.st === 'due' ? 'due' : ''}"><td>${u.sl.time}</td><td class="w">${esc(u.m.name)}</td><td><span class="pill ${p[0]}">${p[1]}</span></td>
                <td style="text-align:right">${u.st === 'taken' ? '✓' : `<button class="btn sm" data-take="${u.m.id}|${u.sl.time}" style="background:#222;color:#FFD200;border-color:#333">Take</button>`}</td></tr>`;
            }).join('') : '<tr><td colspan="4" class="w">No medicines scheduled today.</td></tr>'}
            ${upcoming.length > 9 ? `<tr><td colspan="4" class="w" style="text-align:center"><a href="#drops" style="color:#FFD200">+${upcoming.length - 9} more on the full board</a></td></tr>` : ''}
          </tbody></table>
        </div>
        <div class="card">
          <div class="card-head"><h3>${icon('ticket')} Recently unlocked</h3><a class="btn sm ghost" href="#collection">All passes</a></div>
          ${n ? `<div class="grid" style="gap:10px">${s.unlocks.slice(-3).reverse().map((u) => G.ui.collection.passHTML(u.r)).join('')}</div>`
            : `<p class="muted">Your first boarding pass will appear here after your first daily report.</p><button class="btn accent" id="hLog2">${icon('calendar')} File today’s report</button>`}
        </div>
      </div>`;

    el.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => G.go(b.dataset.go)));
    el.querySelector('#hLog').onclick = () => G.ui.logbook.openDay(today);
    const h2 = el.querySelector('#hLog2'); if (h2) h2.onclick = () => G.ui.logbook.openDay(today);
    el.querySelectorAll('[data-take]').forEach((b) => (b.onclick = () => {
      const [id, time] = b.dataset.take.split('|');
      GM.setTaken(today, id, time, true); G.store.save('dose', { silent: true });
      G.toast(`${icon('check')} Logged ${esc(s.meds.find((m) => m.id === id).name)} (${time}).`, 'ok', 2200);
      render(el);
    }));
    el.querySelectorAll('.pass[data-r]').forEach((p) => (p.onclick = () => G.ui.collection.openPass(+p.dataset.r)));
  }
  G.views.home = { render };
})(window.G2);
