/* Gate 20/20 — game rules & health metrics */
(function (G) {
  'use strict';
  const ROUTES = window.G2_ROUTES.routes;
  const HUB = window.G2_ROUTES.hub;
  const TOTAL = ROUTES.length; // 278
  const S = () => G.store.state;

  const DEVICES = [
    { key: 'computer', label: 'Computer', icon: 'laptop', color: 'var(--s-computer)' },
    { key: 'phone', label: 'Phone', icon: 'phone', color: 'var(--s-phone)' },
    { key: 'tablet', label: 'Tablet', icon: 'tablet', color: 'var(--s-tablet)' },
    { key: 'other', label: 'TV / other', icon: 'tv', color: 'var(--s-other)' },
  ];
  const SYMPTOMS = ['Dry eyes', 'Eye strain', 'Redness', 'Blurry vision', 'Headache', 'Light sensitivity', 'Watery eyes', 'Eye pain', 'Halos around lights'];
  const FACES = [['😣', 'Rough'], ['🙁', 'Meh'], ['😐', 'Okay'], ['🙂', 'Good'], ['😄', 'Great']];

  /* Airport growth milestones — the Schiphol story, told through 278 reports */
  const LEVELS = [
    { at: 0, name: 'Polder Airfield', desc: 'A grassy field on reclaimed Haarlemmermeer land. Every great hub starts here.' },
    { at: 7, name: 'Oostbaan Opens', desc: 'Your first runway is paved. Short hops around the North Sea begin.' },
    { at: 21, name: 'Pier B Opens', desc: 'Gates for European city hops.' },
    { at: 42, name: 'Pier C Opens', desc: 'More gates, more Schengen sunshine.' },
    { at: 63, name: 'Kaagbaan Opens', desc: 'A long north–south runway for heavier aircraft.' },
    { at: 84, name: 'Pier D Opens', desc: 'The longest pier — Mediterranean summer routes take off.' },
    { at: 105, name: 'Zwanenburgbaan Opens', desc: 'The main landing runway is ready.' },
    { at: 126, name: 'Pier E Opens', desc: 'Intercontinental gates! Long-haul flights are coming.' },
    { at: 147, name: 'Aalsmeerbaan Opens', desc: 'Capacity for the evening wave.' },
    { at: 168, name: 'Pier F Opens', desc: 'Widebody gates for Asia and Africa.' },
    { at: 189, name: 'Buitenveldertbaan Opens', desc: 'Six runways? Almost there.' },
    { at: 210, name: 'Pier G Opens', desc: 'The Americas connect through AMS.' },
    { at: 231, name: 'Pier H & M Open', desc: 'Low-cost and regional gates fill up.' },
    { at: 252, name: 'Polderbaan Opens', desc: 'The famous long taxi to the far runway. Ultra long-haul next.' },
    { at: 278, name: 'World-Class Hub', desc: 'All 278 routes are flying. AMS is a world-class airport!' },
  ];

  /* ---------------- day level ---------------- */
  function day(date) { return S().days[date] || null; }
  function ensureDay(date) {
    const d = S().days;
    if (!d[date]) d[date] = { reported: false };
    return d[date];
  }
  function screenH(dy) { if (!dy) return 0; return DEVICES.reduce((s, k) => s + (Number(dy[k.key]) || 0), 0); }
  function timerOf(date) { const dy = day(date); return (dy && dy.timer) || { focusSec: 0, breaks: 0, skipped: 0 }; }

  /* ---------------- medicines ---------------- */
  function medsOn(date) {
    return S().meds.filter((m) => (!m.start || m.start <= date) && (!m.end || date <= m.end) && (!m.archivedAt || date < m.archivedAt));
  }
  function activeMeds() { const t = G.iso(); return S().meds.filter((m) => !m.archivedAt && (!m.end || t <= m.end)); }
  function slotsFor(date) {
    const map = {};
    medsOn(date).forEach((m) => m.times.forEach((t) => { (map[t] = map[t] || []).push(m); }));
    return Object.keys(map).sort().map((t) => ({ time: t, meds: map[t] }));
  }
  function takenAt(date, medId, time) { const d = S().doses[date]; return d && d[medId] && d[medId][time]; }
  function setTaken(date, medId, time, on) {
    const dz = S().doses;
    dz[date] = dz[date] || {};
    dz[date][medId] = dz[date][medId] || {};
    if (on) dz[date][medId][time] = Date.now(); else delete dz[date][medId][time];
  }
  /** Dose status for display: taken | due | upcoming | missed */
  function doseState(date, medId, time) {
    if (takenAt(date, medId, time)) return 'taken';
    const today = G.iso();
    if (date < today) return 'missed';
    if (date > today) return 'upcoming';
    const n = G.nowMin(), t = G.toMin(time);
    if (n < t - 15) return 'upcoming';
    if (n <= t + 120) return 'due';
    return 'missed';
  }
  function dropStats(date) {
    const today = G.iso();
    let sch = 0, tk = 0;
    slotsFor(date).forEach((sl) => sl.meds.forEach((m) => {
      const taken = !!takenAt(date, m.id, sl.time);
      if (date === today && !taken && G.toMin(sl.time) > G.nowMin()) return; // not yet due today
      sch++; if (taken) tk++;
    }));
    return { sch, tk, pct: sch ? tk / sch : null };
  }

  /* ---------------- scoring ---------------- */
  function metrics(date) {
    const dy = day(date) || {};
    const st = S().settings;
    const screen = screenH(dy);
    const goal = st.screenGoal;
    const tm = dy.timer || { breaks: 0, focusSec: 0 };
    const breaks = dy.breaks != null && dy.breaks !== '' ? Number(dy.breaks) : tm.breaks || 0;
    const expected = Math.floor((screen * 60) / (st.focusMin || 20));
    const breakAdh = expected > 0 ? Math.min(1, breaks / expected) : (screen > 0 || dy.reported ? 1 : null);
    const drops = dropStats(date);
    const comfort = dy.comfort || null;

    const parts = [];
    if (dy.reported || screen > 0) {
      const sc = screen <= goal ? 100 : Math.max(0, 100 - ((screen - goal) / goal) * 120);
      parts.push([sc, 0.35]);
      if (breakAdh != null) parts.push([breakAdh * 100, 0.25]);
    }
    if (drops.pct != null) parts.push([drops.pct * 100, 0.3]);
    if (comfort) parts.push([((comfort - 1) / 4) * 100, 0.1]);
    const wsum = parts.reduce((s, p) => s + p[1], 0);
    const score = wsum ? Math.round(parts.reduce((s, p) => s + p[0] * p[1], 0) / wsum) : null;
    return { date, reported: !!dy.reported, screen, goal, breaks, expected, breakAdh, drops, comfort, symptoms: dy.symptoms || [], outdoor: Number(dy.outdoor) || 0, sleep: Number(dy.sleep) || 0, score, status: statusOf(score), dev: Object.fromEntries(DEVICES.map((d) => [d.key, Number(dy[d.key]) || 0])), timerMin: (tm.focusSec || 0) / 60 };
  }
  function statusOf(score) {
    if (score == null) return { key: 'none', label: 'No data', cls: 'neutral' };
    if (score >= 80) return { key: 'ontime', label: 'On time', cls: 'ok' };
    if (score >= 55) return { key: 'delayed', label: 'Delayed', cls: 'warn' };
    return { key: 'diverted', label: 'Diverted', cls: 'bad' };
  }

  /* ---------------- routes & progress ---------------- */
  function unlockCount() { return Math.min(TOTAL, S().unlocks.length); }
  function unlockOfDay(date) { return S().unlocks.find((u) => u.d === date) || null; }
  function unlockOfRoute(i) { return S().unlocks.find((u) => u.r === i) || null; }
  function nextRoute() { const n = unlockCount(); return n < TOTAL ? ROUTES[n] : null; }
  function flightNo(i) { return 'G2 ' + String(i + 1).padStart(4, '0'); }
  function gateOf(i) {
    const r = ROUTES[i];
    const pier = r.r === 'Europe' ? 'BCDHM'[i % 5] : 'EFG'[i % 3];
    return pier + (1 + (G.hashNum(r.i) % 28));
  }
  function seatOf(i) { return (1 + (G.hashNum(ROUTES[i].i + 's') % 34)) + 'ABCDEF'[i % 6]; }
  function flightTime(km) { const m = Math.round((km / 820) * 60 + 30); return G.hm(m); }

  /** Submit the daily report. First report of a date unlocks the next route. */
  function report(date, fields) {
    const dy = ensureDay(date);
    Object.assign(dy, fields);
    let unlocked = null, finished = false;
    if (!dy.reported) {
      dy.reported = true;
      dy.reportedAt = Date.now();
      if (S().unlocks.length < TOTAL) {
        const idx = S().unlocks.length;
        S().unlocks.push({ r: idx, d: date, at: Date.now() });
        unlocked = idx;
        if (S().unlocks.length === TOTAL) { S().profile.completedAt = Date.now(); finished = true; }
      }
    }
    G.store.save('report');
    return { unlocked, finished };
  }

  function level(n = unlockCount()) {
    let cur = LEVELS[0], next = null;
    for (let i = 0; i < LEVELS.length; i++) { if (n >= LEVELS[i].at) { cur = LEVELS[i]; next = LEVELS[i + 1] || null; } }
    return { cur, next, idx: LEVELS.indexOf(cur) };
  }

  function reportedDates() { return Object.keys(S().days).filter((d) => S().days[d].reported).sort(); }
  function streaks() {
    const set = new Set(reportedDates());
    let cur = 0; let d = G.iso();
    if (!set.has(d)) d = G.addDays(d, -1);
    while (set.has(d)) { cur++; d = G.addDays(d, -1); }
    let best = 0, run = 0, prev = null;
    [...set].sort().forEach((x) => { run = prev && G.addDays(prev, 1) === x ? run + 1 : 1; best = Math.max(best, run); prev = x; });
    return { cur, best };
  }
  /** All calendar dates from the start date to today. */
  function trackedDates(limit) {
    const start = S().profile.startDate, today = G.iso();
    const n = G.daysBetween(start, today);
    let dates = G.range(0, n + 1).map((i) => G.addDays(start, i));
    if (limit) dates = dates.slice(-limit);
    return dates;
  }

  /* ---------------- badges ---------------- */
  /* dates are consecutive calendar days */
  function maxRun(dates, pred) { let best = 0, run = 0; dates.forEach((d) => { run = pred(d) ? run + 1 : 0; best = Math.max(best, run); }); return best; }
  function badges() {
    const n = unlockCount();
    const dates = trackedDates();
    const regions = new Set(S().unlocks.map((u) => ROUTES[u.r].r));
    const st = streaks();
    const totalBreaks = Object.values(S().days).reduce((s, d) => s + ((d.timer && d.timer.breaks) || 0), 0);
    const perfectDrops = maxRun(dates, (d) => { const x = dropStats(d); return x.sch > 0 && x.tk === x.sch; });
    const onTime = maxRun(dates, (d) => metrics(d).status.key === 'ontime');
    const outdoorDays = Object.values(S().days).filter((d) => Number(d.outdoor) >= 60).length;
    const longest = Math.max(0, ...S().unlocks.map((u) => ROUTES[u.r].km));
    const list = [
      { id: 'first', ic: '✈️', name: 'First Flight', desc: 'Submit your first daily report.', got: n >= 1 },
      { id: 'week', ic: '📅', name: 'Weekly Shuttle', desc: '7-day reporting streak.', got: st.best >= 7 },
      { id: 'month', ic: '🗓️', name: 'Frequent Flyer', desc: '30-day reporting streak.', got: st.best >= 30 },
      { id: 'drops7', ic: '💧', name: 'Drop Captain', desc: '7 days in a row with every dose logged.', got: perfectDrops >= 7 },
      { id: 'drops30', ic: '🧑‍✈️', name: 'Senior Captain', desc: '30 days in a row with every dose logged.', got: perfectDrops >= 30 },
      { id: 'ontime', ic: '🟢', name: 'Clear Skies', desc: '5 "On time" days in a row.', got: onTime >= 5 },
      { id: 'timer', ic: '⏱️', name: 'Gate Keeper', desc: 'Complete 100 timer breaks.', got: totalBreaks >= 100 },
      { id: 'outdoor', ic: '🌳', name: 'Fresh Air', desc: '10 days with 60+ minutes outdoors.', got: outdoorDays >= 10 },
      { id: 'longhaul', ic: '🌍', name: 'Long-Haul', desc: 'Unlock a route over 5,000 km.', got: longest > 5000 },
      { id: 'africa', ic: '🦒', name: 'Africa Bound', desc: 'Unlock a route to Africa.', got: regions.has('Africa') || regions.has('North Africa') },
      { id: 'americas', ic: '🗽', name: 'Transatlantic', desc: 'Unlock a route to the Americas.', got: ['North America', 'South America', 'Caribbean & Central America'].some((x) => regions.has(x)) },
      { id: 'asia', ic: '🏯', name: 'Orient Express', desc: 'Unlock a route to Asia.', got: regions.has('Asia') },
      { id: 'oceania', ic: '🦘', name: 'Down Under', desc: 'Unlock a route to Oceania.', got: regions.has('Oceania') },
      { id: 'half', ic: '🏗️', name: 'Halfway Hub', desc: 'Unlock 139 routes.', got: n >= 139 },
      { id: 'hub', ic: '🏆', name: 'World-Class Hub', desc: 'Unlock all 278 routes.', got: n >= TOTAL },
    ];
    LEVELS.slice(1, -1).filter((l) => /baan/.test(l.name)).forEach((l) => list.splice(list.length - 1, 0, { id: 'lv' + l.at, ic: '🛬', name: l.name.replace(' Opens', ''), desc: `Runway unlocked at ${l.at} routes.`, got: n >= l.at }));
    return list;
  }

  G.game = { ROUTES, HUB, TOTAL, DEVICES, SYMPTOMS, FACES, LEVELS, day, ensureDay, screenH, timerOf, medsOn, activeMeds, slotsFor, takenAt, setTaken, doseState, dropStats, metrics, statusOf, unlockCount, unlockOfDay, unlockOfRoute, nextRoute, flightNo, gateOf, seatOf, flightTime, report, level, reportedDates, streaks, trackedDates, badges };
})(window.G2);
