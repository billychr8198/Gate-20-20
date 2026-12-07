/* Gate 20/20 — Settings (Instellingen) */
(function (G) {
  'use strict';
  const { icon, esc } = G;
  const GM = G.game;

  function row(label, desc, control) { return `<div class="set-row"><div class="sr-l"><b>${label}</b>${desc ? `<span>${desc}</span>` : ''}</div><div>${control}</div></div>`; }
  const sw = (id, on) => `<label class="switch"><input type="checkbox" id="${id}" ${on ? 'checked' : ''}><span class="track"></span></label>`;
  const num = (id, val, min, max, step) => `<span class="stepper"><button type="button" data-n="${id}" data-d="-${step}" aria-label="Decrease">−</button><input id="${id}" type="number" min="${min}" max="${max}" step="${step}" value="${val}"><button type="button" data-n="${id}" data-d="${step}" aria-label="Increase">+</button></span>`;
  const sel = (id, val, opts) => `<select class="input" id="${id}" style="width:auto">${opts.map(([v, l]) => `<option value="${v}" ${String(val) === String(v) ? 'selected' : ''}>${l}</option>`).join('')}</select>`;

  function render(el) {
    const s = G.store.state, st = s.settings, p = s.profile;
    const cloud = G.store.mode === 'cloud';
    el.innerHTML = `
      <div class="view-head"><div><h1><span class="pict">${icon('settings')}</span>Instellingen · Settings</h1>
        <p class="sub">Changes save instantly${cloud ? ' and sync to your other devices' : ''}.</p></div></div>
      <div class="grid g-2">
        <div class="card set-section">
          <h3>${icon('user')} Profile</h3>
          ${row('Display name', 'Shown on your crew badge and greetings.', `<input class="input" id="sName" value="${esc(p.name)}" maxlength="30" style="width:200px">`)}
          ${row('Aircraft livery', 'Colour of your plane on the runway progress bar.', `<div class="livery" id="sLivery">${G.ui.auth.LIVERIES.map((c) => `<button type="button" data-c="${c}" class="${c === p.livery ? 'on' : ''}" style="color:${c};background:#10144a" aria-label="Livery ${c}">${icon('plane')}</button>`).join('')}</div>`)}
          ${row('Journey started', `Day 1 of your ${GM.TOTAL}-route journey.`, `<b>${esc(G.fmtLong(p.startDate))}</b>`)}
        </div>

        <div class="card set-section">
          <h3>${icon('timer')} Screen time & 20-20-20 timer</h3>
          ${row('Daily screen-time goal', 'Hours across all devices. At or under = “On time”.', num('sGoal', st.screenGoal, 0.5, 18, 0.5))}
          ${row('Screen time per cycle', 'Minutes before a break is called (20 = the 20-20-20 rule).', num('sFocus', st.focusMin, 5, 120, 5))}
          ${row('Break type', 'Classic = look 6 m away for seconds. Long = screen-free minutes.', `<div class="seg" id="sMode"><button data-m="classic" class="${st.breakMode === 'classic' ? 'on' : ''}">Classic (seconds)</button><button data-m="long" class="${st.breakMode === 'long' ? 'on' : ''}">Long (minutes)</button></div>`)}
          ${st.breakMode === 'classic' ? row('Break length (seconds)', '20 seconds is the rule; longer is fine.', num('sBreakSec', st.breakSec, 10, 120, 5)) : row('Break length (minutes)', 'Screen-free time per break.', num('sBreakMin', st.breakMin, 1, 60, 1))}
          ${row('Auto-start next cycle', 'Start the next screen period automatically after a break.', sw('sAuto', st.autoNext))}
        </div>

        <div class="card set-section">
          <h3>${icon('drop')} Eye drops & reminders</h3>
          ${row('Dose reminders', 'Pop-up (and notification, if allowed) when doses are due.', sw('sMedRem', st.medReminders))}
          ${row('Remind me', '', sel('sLead', st.remindLead, [[0, 'At dose time'], [5, '5 min before'], [10, '10 min before'], [15, '15 min before']]))}
          ${row('Wait between different drops', 'Shows a countdown after each drop when another is due in the same slot.', sel('sGap', st.gapMin, [[0, 'Off'], [3, '3 minutes'], [5, '5 minutes'], [10, '10 minutes']]))}
          ${row('Medicine list', `${s.meds.filter((m) => !m.archivedAt).length} active · edit names, times and end dates.`, `<button class="btn sm" data-go="drops">${icon('edit')} Manage medicines</button>`)}
        </div>

        <div class="card set-section">
          <h3>${icon('bell')} Sound & notifications</h3>
          ${row('Airport chimes', 'Timer and reminder chimes.', sw('sSound', st.sound))}
          ${row('Volume', '', `<input type="range" id="sVol" min="0" max="1" step="0.05" value="${st.volume}" style="accent-color:#FFD200"> <button class="btn sm" id="sTestSound">Test</button>`)}
          ${row('Browser notifications', ('Notification' in window) ? `Permission: <b>${Notification.permission}</b>. Works while the site is open in a tab.` : 'Not supported in this browser.', `${sw('sNotify', st.notify)} <button class="btn sm" id="sTestNote" style="margin-left:6px">Test</button>`)}
        </div>

        <div class="card set-section">
          <h3>${icon('sun')} Appearance</h3>
          ${row('Terminal lighting', '', `<div class="seg" id="sTheme"><button data-t="night" class="${st.theme === 'night' ? 'on' : ''}">${icon('moon')} Night</button><button data-t="day" class="${st.theme === 'day' ? 'on' : ''}">${icon('sun')} Day</button></div>`)}
          ${row('Reduce motion', 'Turns off flips, flying planes and confetti.', sw('sMotion', st.reduceMotion))}
          ${row('Week starts on', 'For calendars.', `<div class="seg" id="sWeek"><button data-w="1" class="${st.weekStart === 1 ? 'on' : ''}">Monday</button><button data-w="0" class="${st.weekStart === 0 ? 'on' : ''}">Sunday</button></div>`)}
        </div>

        <div class="card set-section">
          <h3>${icon('cloud')} Account & sync</h3>
          ${cloud ? row('Signed in', esc(G.store.user.email || 'Google account'), `<button class="btn sm" id="sSync">${icon('sync')} Sync now</button> <button class="btn sm danger" id="sOut">${icon('logout')} Sign out</button>`)
            : row('Guest mode', G.store.cloudConfigured() ? 'Progress is saved in this browser only. Sign in to sync across devices — your guest progress can come along.' : 'Cloud sync is off until Firebase is configured in <code>js/firebase-config.js</code> (see README).',
              G.store.cloudConfigured() ? `<button class="btn sm primary" id="sLogin">${icon('user')} Sign in / Create account</button>` : '')}
        </div>

        <div class="card set-section span-2">
          <h3>${icon('archive')} Data</h3>
          ${row('Backup', 'Download everything as a JSON file — handy for moving devices or keeping a copy.', `<button class="btn sm" id="sExport">${icon('download')} Export backup</button> <label class="btn sm" style="cursor:pointer">${icon('upload')} Import backup<input type="file" id="sImport" accept="application/json,.json" hidden></label>`)}
          ${row('Report spreadsheet', 'Daily data as CSV for Excel / Google Sheets.', `<button class="btn sm" id="sCsv">${icon('download')} Export CSV</button>`)}
          ${row('Restart the journey', 'Clears reports, doses and routes, keeps your medicines and settings. Day 1 becomes today.', `<button class="btn sm danger" id="sResetGame">${icon('reset')} Restart</button>`)}
          ${row('Delete all data', cloud ? 'Erases everything in your account and on this device.' : 'Erases everything on this device.', `<button class="btn sm danger" id="sWipe">${icon('trash')} Delete everything</button>`)}
        </div>
      </div>
      <p class="hint" style="margin-top:14px">Gate 20/20 · ${GM.TOTAL} routes · map based on Wikimedia Commons “BlankMap-World”. Personal, fan-made project — not affiliated with Royal Schiphol Group. Not a medical device.</p>`;
    bind(el);
  }

  function bind(el) {
    const s = G.store.state, st = s.settings;
    const q = (x) => el.querySelector(x);
    const save = (msg = 'Saved') => { G.store.save('settings', { silent: true }); G.toast(`${icon('check')} ${msg}`, 'ok', 1500); };
    const saveQuiet = G.debounce(() => save(), 600);

    q('#sName').oninput = (e) => { s.profile.name = e.target.value.trim(); saveQuiet(); };
    el.querySelectorAll('#sLivery button').forEach((b) => (b.onclick = () => { s.profile.livery = b.dataset.c; save(); render(el); G.rerender(); }));
    el.querySelectorAll('[data-n]').forEach((b) => (b.onclick = () => {
      const inp = q('#' + b.dataset.n);
      inp.value = Math.max(+inp.min, Math.min(+inp.max, (parseFloat(inp.value) || 0) + parseFloat(b.dataset.d)));
      inp.dispatchEvent(new Event('change'));
    }));
    const numBind = (id, key) => { const i = q('#' + id); if (i) i.onchange = () => { st[key] = Math.max(+i.min, Math.min(+i.max, parseFloat(i.value) || +i.min)); i.value = st[key]; save(); }; };
    numBind('sGoal', 'screenGoal'); numBind('sFocus', 'focusMin'); numBind('sBreakSec', 'breakSec'); numBind('sBreakMin', 'breakMin');
    el.querySelectorAll('#sMode button').forEach((b) => (b.onclick = () => { st.breakMode = b.dataset.m; save(); render(el); }));
    const swBind = (id, key, after) => { const i = q('#' + id); if (i) i.onchange = () => { st[key] = i.checked; save(); after && after(); }; };
    swBind('sAuto', 'autoNext'); swBind('sMedRem', 'medReminders'); swBind('sSound', 'sound');
    swBind('sMotion', 'reduceMotion', () => document.documentElement.classList.toggle('reduce-motion', st.reduceMotion));
    q('#sLead').onchange = (e) => { st.remindLead = +e.target.value; save(); };
    q('#sGap').onchange = (e) => { st.gapMin = +e.target.value; save(); };
    q('#sVol').oninput = (e) => { st.volume = +e.target.value; saveQuiet(); };
    q('#sTestSound').onclick = () => G.chime('start');
    q('#sNotify').onchange = async (e) => {
      if (e.target.checked && 'Notification' in window) {
        const perm = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
        if (perm !== 'granted') { e.target.checked = false; G.toast('Notifications are blocked — allow them in your browser’s site settings.', 'bad'); return; }
      }
      st.notify = e.target.checked; save(); render(el);
    };
    q('#sTestNote').onclick = () => { if (!G.notify('✈ Gate 20/20', 'Notifications are working. Fly safe!')) G.toast('Turn on browser notifications first.', 'bad'); };
    el.querySelectorAll('#sTheme button').forEach((b) => (b.onclick = () => { st.theme = b.dataset.t; G.applyTheme(st.theme); save(); render(el); }));
    el.querySelectorAll('#sWeek button').forEach((b) => (b.onclick = () => { st.weekStart = +b.dataset.w; save(); render(el); }));
    el.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => G.go(b.dataset.go)));

    const sync = q('#sSync'); if (sync) sync.onclick = async () => { await G.store.pushCloudNow(); G.toast('Synced ☁️', 'ok'); };
    const out = q('#sOut'); if (out) out.onclick = async () => { if (await G.confirmBox('Sign out on this device?', { ok: 'Sign out' })) G.store.signOut(); };
    const login = q('#sLogin'); if (login) login.onclick = () => { G.store.session.set(null); location.reload(); };

    q('#sExport').onclick = () => G.download(`gate2020-backup-${G.iso()}.json`, JSON.stringify(G.store.state, null, 1));
    q('#sCsv').onclick = () => G.ui.reports.exportCSV();
    q('#sImport').onchange = async (e) => {
      const file = e.target.files[0]; if (!file) return;
      try {
        const data = JSON.parse(await file.text());
        if (!data || !data.profile || !data.settings) throw new Error('not a Gate 20/20 backup');
        if (!(await G.confirmBox(`Replace your current progress with this backup (<b>${(data.unlocks || []).length}</b> routes, ${Object.keys(data.days || {}).length} days)?`, { ok: 'Import', danger: true }))) return;
        data.updatedAt = Date.now();
        G.store.replace(data, 'replace');
        G.store.save('import', { silent: true });
        G.toast('Backup imported ✓', 'ok');
      } catch (err) { G.toast('Could not import: ' + esc(err.message), 'bad'); }
      e.target.value = '';
    };
    q('#sResetGame').onclick = async () => {
      if (!(await G.confirmBox('Restart your 278-day journey? All reports, dose logs and unlocked routes will be cleared. Medicines and settings stay. This cannot be undone — consider exporting a backup first.', { ok: 'Restart journey', danger: true }))) return;
      const today = G.iso();
      Object.assign(s, { days: {}, doses: {}, unlocks: [] });
      Object.assign(s.profile, { startDate: today, completedAt: null, finaleSeen: false });
      s.meds.forEach((m) => { if (!m.archivedAt) m.start = today; });
      G.timer.reset();
      G.store.save('reset'); G.toast('Journey restarted. Welcome back to Day 1 ✈', 'ok'); G.go('home');
    };
    q('#sWipe').onclick = async () => {
      if (!(await G.confirmBox('Delete <b>all</b> Gate 20/20 data, including medicines and settings? This cannot be undone.', { ok: 'Delete everything', danger: true }))) return;
      const fresh = G.defaults();
      G.store.state = fresh;
      G.store.save('wipe', { silent: true });
      if (G.store.mode === 'cloud') await G.store.pushCloudNow();
      localStorage.removeItem('gate2020:timer');
      location.hash = ''; location.reload();
    };
  }

  G.views.settings = { render };
})(window.G2);
