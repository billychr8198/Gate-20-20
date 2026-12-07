/* Gate 20/20 — app shell, router and boot sequence */
(function (G) {
  'use strict';
  const { $, $$, icon, esc } = G;

  const NAV = [
    { id: 'home', ic: 'depart', en: 'Departures', nl: 'Vertrek' },
    { id: 'timer', ic: 'timer', en: '20-20-20 Timer', nl: 'Gate', short: 'Timer' },
    { id: 'log', ic: 'calendar', en: 'Logbook', nl: 'Logboek' },
    { id: 'drops', ic: 'drop', en: 'Eye Drops', nl: 'Oogdruppels', short: 'Drops' },
    { id: 'reports', ic: 'chart', en: 'Reports', nl: 'Rapport' },
    { id: 'map', ic: 'globe', en: 'Route Map', nl: 'Routekaart', short: 'Map' },
    { id: 'collection', ic: 'ticket', en: 'Collection', nl: 'Collectie' },
    { id: 'guide', ic: 'info', en: 'Guide', nl: 'Informatie' },
    { id: 'settings', ic: 'settings', en: 'Settings', nl: 'Instellingen' },
  ];
  G.views = G.views || {};
  G.NAV = NAV;
  let current = 'home';

  function applyTheme(t) {
    document.documentElement.dataset.theme = t === 'day' ? 'day' : 'night';
    document.querySelector('meta[name=theme-color]').content = t === 'day' ? '#EEF0F7' : '#0A0D33';
    G.store.rememberTheme(t);
  }
  G.applyTheme = applyTheme;

  function renderNav() {
    const mobile = window.matchMedia('(max-width:760px)').matches;
    $('#nav').innerHTML = NAV.map((n) => `
      <a href="#${n.id}" data-v="${n.id}" class="${n.id === current ? 'on' : ''}" ${n.id === current ? 'aria-current="page"' : ''}>
        <span class="pict">${icon(n.ic)}</span>
        <span class="lbl"><b>${mobile && n.short ? n.short : n.en}</b><small>${n.nl}</small></span>
        ${n.id === 'drops' && dueCount() ? '<span class="badge-dot" title="Dose due"></span>' : ''}
      </a>`).join('');
  }
  function dueCount() {
    try {
      const t = G.iso();
      return G.game.slotsFor(t).reduce((s, sl) => s + sl.meds.filter((m) => G.game.doseState(t, m.id, sl.time) === 'due').length, 0);
    } catch (e) { return 0; }
  }

  function renderTop() {
    const st = G.store;
    const chip = $('#syncChip');
    const map = { ok: ['ok', 'Synced'], busy: ['busy', 'Syncing…'], err: ['err', 'Offline'], local: ['', 'This device'] };
    const [cls, lbl] = map[st.syncStatus] || map.local;
    chip.className = 'chip sync-chip ' + cls;
    chip.innerHTML = `<span class="dot"></span>${st.mode === 'cloud' ? icon('cloud') : icon('device')}<span class="lbl">${lbl}</span>`;
    chip.title = st.mode === 'cloud' ? `Cloud sync: ${lbl}` : 'Guest mode — saved in this browser only';
    const name = st.state.profile.name || '?';
    const photo = st.user && st.user.photoURL;
    $('#avatarBtn').innerHTML = photo ? `<img src="${esc(photo)}" alt="">` : esc(name.slice(0, 1).toUpperCase());
    $('#avatarBtn').style.borderColor = st.state.profile.livery;
  }
  function renderClock() {
    const now = new Date();
    const loc = now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });
    let ams = '';
    try { ams = now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', timeZone: 'Europe/Amsterdam' }); } catch (e) { }
    $('#topClock').innerHTML = `<div class="clock"><span class="tz"><small>LOCAL</small>${loc}</span>${ams ? `<span class="tz"><small>AMS</small>${ams}</span>` : ''}<span class="tz"><small>DAY</small>${Math.min(G.game.unlockCount() + 1, G.game.TOTAL)}/${G.game.TOTAL}</span></div>`;
  }

  function show(id, { scroll = true } = {}) {
    if (!NAV.find((n) => n.id === id)) id = 'home';
    current = id;
    $$('.view').forEach((v) => v.classList.toggle('on', v.dataset.view === id));
    renderNav();
    const v = G.views[id];
    const el = $('#view-' + id);
    if (v) { try { v.render(el); } catch (e) { console.error(e); el.innerHTML = `<div class="card">Something went wrong rendering this view: ${esc(e.message)}</div>`; } }
    if (scroll) window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });
    G.tip.hide();
  }
  G.go = (id) => { if (location.hash !== '#' + id) location.hash = id; else show(id); };
  G.rerender = () => { const v = G.views[current]; if (v) v.render($('#view-' + current)); renderTop(); renderNav(); };
  G.currentView = () => current;
  G.rerenderNavOnly = () => renderNav();

  function accountMenu() {
    const st = G.store;
    const cloud = st.mode === 'cloud';
    const m = G.modal({
      title: `${icon('user')} Crew badge`,
      body: `
        <div style="display:flex;gap:14px;align-items:center">
          <div class="avatar-btn" style="width:64px;height:64px;font-size:1.8rem;border-color:${st.state.profile.livery}">${esc((st.state.profile.name || '?').slice(0, 1).toUpperCase())}</div>
          <div><h3 style="margin:0">${esc(st.state.profile.name || 'Director')}</h3>
          <div class="muted">${cloud ? esc(st.user.email || 'Google account') : 'Guest mode — this device only'}</div>
          <div class="muted">${G.game.unlockCount()} / ${G.game.TOTAL} routes · ${esc(G.game.level().cur.name)}</div></div>
        </div>
        ${cloud ? '' : `<div class="notice">${st.cloudConfigured() ? 'Create an account to sync your progress across devices — your guest progress can come along.' : 'Cloud sync turns on once Firebase is configured (see README).'}</div>`}`,
      foot: `<button class="btn ghost" data-act="settings">${icon('settings')} Settings</button>
        ${cloud ? `<button class="btn" data-act="sync">${icon('sync')} Sync now</button><button class="btn danger" data-act="out">${icon('logout')} Sign out</button>`
          : st.cloudConfigured() ? `<button class="btn primary" data-act="login">${icon('user')} Sign in / Create account</button>` : ''}`,
    });
    m.el.querySelectorAll('[data-act]').forEach((b) => (b.onclick = async () => {
      const a = b.dataset.act; m.close();
      if (a === 'settings') G.go('settings');
      if (a === 'sync') { await st.pushCloudNow(); G.toast('Progress synced ☁️', 'ok'); }
      if (a === 'out') { if (await G.confirmBox('Sign out of Gate 20/20 on this device?', { ok: 'Sign out' })) st.signOut(); }
      if (a === 'login') { st.session.set(null); location.reload(); }
    }));
  }

  /* ---------------- Reminders (doses) ---------------- */
  const notified = new Set(JSON.parse(sessionStorage.getItem('g2n') || '[]'));
  function checkReminders() {
    const s = G.store.state.settings;
    if (!s.medReminders || !G.store.state.profile.onboarded) return;
    const t = G.iso(), n = G.nowMin();
    G.game.slotsFor(t).forEach((sl) => {
      const tm = G.toMin(sl.time) - (s.remindLead || 0);
      if (n < tm || n > tm + 45) return;
      const pending = sl.meds.filter((m) => !G.game.takenAt(t, m.id, sl.time));
      const key = t + '|' + sl.time;
      if (!pending.length || notified.has(key)) return;
      notified.add(key); sessionStorage.setItem('g2n', JSON.stringify([...notified]));
      const names = pending.map((m) => m.name).join(', ');
      G.chime('soft');
      const shown = G.notify(`💧 ${sl.time} — time for your eye care`, `Now boarding: ${names}`);
      G.toast(`${icon('bell')} <div><b>${sl.time} — now boarding</b><br>${esc(names)}<br><a href="#drops">Open Eye Drops →</a></div>`, 'info', 9000);
      if (!shown) document.title = `💧 ${sl.time} dose · Gate 20/20`;
    });
  }

  /* ---------------- Finale ---------------- */
  function finale() {
    const s = G.store.state;
    const countries = new Set(s.unlocks.map((u) => G.game.ROUTES[u.r].cc)).size;
    const km = s.unlocks.reduce((a, u) => a + G.game.ROUTES[u.r].km, 0);
    const el = G.h(`<div class="finale" role="dialog" aria-label="Game complete">
      <div class="f-inner">
        <img src="assets/logo.svg" alt="" style="width:160px;filter:invert(1) hue-rotate(180deg) brightness(1.2)">
        <div>${G.flap('ALL 278 ROUTES', true)}</div>
        <h1>AMS is a World-Class Hub!</h1>
        <p style="font-size:1.15rem;color:#c9cff5;max-width:560px">Congratulations, ${esc(s.profile.name || 'Director')}. 278 days of reports, ${countries} countries connected and ${km.toLocaleString()} km of routes — built one healthy-eye day at a time.</p>
        <div class="btn-row" style="justify-content:center">
          <button class="btn primary lg" data-a="map">${icon('globe')} See the full network</button>
          <button class="btn lg" data-a="close">Keep tracking (bonus flights)</button>
        </div>
      </div></div>`);
    document.body.appendChild(el);
    G.confetti(6000); G.chime('done');
    el.querySelectorAll('[data-a]').forEach((b) => (b.onclick = () => {
      s.profile.finaleSeen = true; G.store.save('finale', { silent: true });
      el.remove(); if (b.dataset.a === 'map') G.go('map');
    }));
  }
  G.finale = finale;

  /* ---------------- Boot ---------------- */
  function startApp() {
    G.ui.auth.hideAuth();
    const s = G.store.state;
    applyTheme(s.settings.theme);
    document.documentElement.classList.toggle('reduce-motion', !!s.settings.reduceMotion);
    $('#app').classList.remove('hidden');
    $('#splash').classList.add('hidden');
    renderTop(); renderClock();
    const go = () => show((location.hash || '#home').slice(1));
    if (!s.profile.onboarded) { show('home'); G.ui.auth.onboarding(() => { renderTop(); show('guide'); G.toast('Start here: a quick tour of how Gate 20/20 works ✈', 'info', 6000); }); }
    else go();
    if (s.unlocks.length >= G.game.TOTAL && !s.profile.finaleSeen) setTimeout(finale, 800);
    G.timer && G.timer.resume();
  }

  async function boot() {
    applyTheme(G.store.lastTheme());
    window.addEventListener('hashchange', () => show((location.hash || '#home').slice(1)));
    $('#avatarBtn').onclick = accountMenu;
    $('#syncChip').onclick = () => { if (G.store.mode === 'cloud') G.store.pushCloudNow(); else accountMenu(); };
    window.addEventListener('resize', G.debounce(renderNav, 200));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) { document.title = 'Gate 20/20 · Eye Health Departures'; if (G.store.state.profile.onboarded) G.rerender(); } });

    G.store.onChange((reason) => {
      if (reason === 'sync') { renderTop(); return; }
      applyTheme(G.store.state.settings.theme);
      document.documentElement.classList.toggle('reduce-motion', !!G.store.state.settings.reduceMotion);
      renderTop(); renderNav(); renderClock();
      if (reason === 'remote' || reason === 'replace') show(current, { scroll: false });
    });

    // global 1-second tick: timer engine, clock, reminders
    let n = 0;
    setInterval(() => {
      if ($('#app').classList.contains('hidden')) return;
      G.timer && G.timer.tick();
      if (n % 15 === 0) { renderClock(); checkReminders(); }
      if (n % 60 === 0) renderNav();
      n++;
    }, 1000);

    let cloud = false;
    if (G.store.cloudConfigured()) {
      try { cloud = await G.store.initFirebase(); } catch (e) { console.warn('Firebase failed to load', e); G.toast('Cloud sync could not load — continuing offline.', 'bad'); }
    }
    const sess = G.store.session.get();
    if (cloud) {
      let first = true;
      G.store.onAuth(async (user) => {
        if (user) {
          if (G.store.user && G.store.user.uid === user.uid) return;
          $('#splash').classList.remove('hidden');
          await G.store.enterCloud(user);
          startApp();
        } else if (first) {
          if (sess === 'guest') { G.store.enterGuest(); startApp(); }
          else { $('#splash').classList.add('hidden'); G.ui.auth.showAuth({ cloud: true, onGuest: () => { G.store.enterGuest(); startApp(); } }); }
        }
        first = false;
      });
    } else {
      if (sess === 'guest') { G.store.enterGuest(); startApp(); }
      else { $('#splash').classList.add('hidden'); G.ui.auth.showAuth({ cloud: false, onGuest: () => { G.store.enterGuest(); startApp(); } }); }
    }
  }

  document.addEventListener('DOMContentLoaded', boot);
})(window.G2);
