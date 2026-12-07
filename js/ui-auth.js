/* Gate 20/20 — check-in desk (auth) and onboarding wizard */
(function (G) {
  'use strict';
  const { $, esc, icon } = G;

  const LIVERIES = ['#FFD200', '#F47621', '#4FA3FF', '#2BB673', '#FF6FA8', '#C08BFF', '#FFFFFF'];

  function authErr(e) {
    const c = (e && e.code) || '';
    const map = {
      'auth/invalid-email': 'That email address looks wrong.',
      'auth/missing-password': 'Please enter a password.',
      'auth/weak-password': 'Password needs at least 6 characters.',
      'auth/email-already-in-use': 'An account with this email already exists — try signing in.',
      'auth/invalid-credential': 'Email or password is incorrect.',
      'auth/wrong-password': 'Email or password is incorrect.',
      'auth/user-not-found': 'No account with that email yet — create one.',
      'auth/too-many-requests': 'Too many attempts. Please wait a moment.',
      'auth/popup-closed-by-user': 'Google sign-in was closed.',
      'auth/unauthorized-domain': 'This domain is not authorised in Firebase → Authentication → Settings → Authorized domains.',
      'auth/operation-not-allowed': 'This sign-in method is not enabled in your Firebase console.',
      'auth/network-request-failed': 'Network problem — check your connection.',
    };
    return map[c] || (e && e.message) || 'Something went wrong.';
  }

  function showAuth({ cloud, onGuest }) {
    const el = $('#auth');
    el.classList.remove('hidden');
    const rows = [
      ['06:00', 'CENFRESH', 'Boarding'], ['09:00', 'G2 0001 DÜSSELDORF', 'On time'],
      ['12:00', '20-20-20 BREAK', 'Gate open'], ['18:00', 'G2 0278 AUCKLAND', 'Locked'],
    ];
    el.innerHTML = `
      <div class="auth-side">
        <div><img class="auth-logo" src="assets/logo.svg" alt="AMS Schiphol logo"/></div>
        <div>
          <h1>Gate <span>20/20</span></h1>
          <p style="font-size:1.15rem;max-width:520px;color:#c9cff5">Every healthy-eye day is a departure. Take 20-20-20 breaks, log your screen time and eye drops, and unlock <b style="color:#FFD200">278 routes</b> from Amsterdam until AMS becomes a world-class hub.</p>
        </div>
        <div class="board">
          <div class="board-title"><span class="bt"><span class="pict">${icon('depart')}</span>Vertrek · Departures</span><small>today</small></div>
          <table><thead><tr><th>Time</th><th>Flight</th><th>Status</th></tr></thead><tbody>
          ${rows.map((r, i) => `<tr><td>${G.flap(r[0])}</td><td class="w">${r[1]}</td><td><span class="pill ${['info', 'ok', 'sign', 'neutral'][i]}">${r[2]}</span></td></tr>`).join('')}
          </tbody></table>
        </div>
      </div>
      <div class="auth-form-wrap"><div class="auth-card" id="authCard"></div></div>`;

    const card = $('#authCard');
    let mode = 'in';
    function render() {
      if (!cloud) {
        card.innerHTML = `
          <h2>Check-in desk</h2>
          ${G.store.cloudConfigured() ? `<div class="notice warn"><b>Can't reach the sign-in service right now.</b><br>Check your internet connection and reload. You can continue on this device meanwhile.</div>` : `<div class="notice warn"><b>Cloud accounts are not switched on yet.</b><br>Add your Firebase settings in <code>js/firebase-config.js</code> to enable sign-in and multi-device sync (steps in the README). Until then, progress is saved in this browser.</div>`}
          <button class="btn primary lg block" id="guestBtn">${icon('plane')} Continue on this device</button>
          <p class="hint">You can move your progress into an account later via Settings → Export / Import.</p>`;
      } else {
        card.innerHTML = `
          <h2>${mode === 'in' ? 'Welcome back, traveller' : 'Create your crew account'}</h2>
          <div class="seg" role="tablist"><button class="${mode === 'in' ? 'on' : ''}" data-m="in">Sign in</button><button class="${mode === 'up' ? 'on' : ''}" data-m="up">Create account</button></div>
          <form id="authForm" class="auth-card" novalidate>
            ${mode === 'up' ? `<label class="field">First name<input class="input" name="name" autocomplete="given-name" required></label>` : ''}
            <label class="field">Email<input class="input" name="email" type="email" autocomplete="email" required></label>
            <label class="field">Password<input class="input" name="pass" type="password" autocomplete="${mode === 'in' ? 'current-password' : 'new-password'}" minlength="6" required>${mode === 'up' ? '<span class="hint">At least 6 characters.</span>' : ''}</label>
            <div class="err-msg" id="authErr"></div>
            <button class="btn primary lg block" type="submit">${mode === 'in' ? 'Sign in' : 'Create account'}</button>
            ${mode === 'in' ? '<button type="button" class="btn ghost sm" id="forgot">Forgot password?</button>' : ''}
          </form>
          <div class="or">or</div>
          <button class="btn block" id="googleBtn">${G.GOOGLE_SVG} Continue with Google</button>
          <button class="btn ghost block" id="guestBtn">${icon('device')} Try as guest (this device only)</button>
          <p class="hint">Signed-in progress syncs across your phone, tablet and computer.</p>`;
        card.querySelectorAll('[data-m]').forEach((b) => (b.onclick = () => { mode = b.dataset.m; render(); }));
        const form = $('#authForm');
        const errEl = $('#authErr');
        form.onsubmit = async (e) => {
          e.preventDefault();
          const fd = new FormData(form);
          const btn = form.querySelector('[type=submit]');
          btn.disabled = true; errEl.textContent = '';
          try {
            if (mode === 'in') await G.store.signIn(fd.get('email').trim(), fd.get('pass'));
            else await G.store.signUp(fd.get('email').trim(), fd.get('pass'), (fd.get('name') || '').trim());
          } catch (err) { errEl.textContent = authErr(err); btn.disabled = false; }
        };
        const forgot = $('#forgot');
        if (forgot) forgot.onclick = async () => {
          const email = form.email.value.trim();
          if (!email) { errEl.textContent = 'Type your email above first.'; return; }
          try { await G.store.resetPassword(email); G.toast('Password reset email sent ✉️', 'ok'); } catch (err) { errEl.textContent = authErr(err); }
        };
        $('#googleBtn').onclick = async () => {
          try { await G.store.signInGoogle(); } catch (err) { errEl.textContent = authErr(err); }
        };
      }
      $('#guestBtn').onclick = () => { hideAuth(); onGuest(); };
    }
    render();
  }
  function hideAuth() { $('#auth').classList.add('hidden'); $('#auth').innerHTML = ''; }

  /* ---------------- Onboarding wizard ---------------- */
  function onboarding(done) {
    const st = G.store.state;
    const draft = {
      name: st.profile.name || '',
      livery: st.profile.livery,
      goal: st.settings.screenGoal,
      mode: st.settings.breakMode === 'long' ? 'long' : 'classic',
      focusMin: st.settings.focusMin, breakSec: st.settings.breakSec, breakMin: st.settings.breakMin,
      meds: Object.fromEntries(st.meds.map((m) => [m.id, true])),
      notify: st.settings.notify, sound: st.settings.sound, theme: st.settings.theme,
    };
    let step = 0;
    const STEPS = 6;
    const m = G.modal({ title: `${icon('ticket')} Check-in`, body: '<div id="wz"></div>', foot: '<button class="btn ghost" id="wzBack">Back</button><button class="btn primary" id="wzNext">Next</button>', dismissable: false, wide: true });
    const wz = m.el.querySelector('#wz');
    const back = m.el.querySelector('#wzBack'), next = m.el.querySelector('#wzNext');

    function render() {
      back.style.visibility = step ? 'visible' : 'hidden';
      next.textContent = step === STEPS - 1 ? 'Board the plane ✈' : 'Next';
      const bar = `<div class="wizard-steps">${G.range(0, STEPS).map((i) => `<i class="${i <= step ? 'on' : ''}"></i>`).join('')}</div>`;
      let html = '';
      if (step === 0) html = `
        <h2>Welkom! Welcome to Gate 20/20 👋</h2>
        <p class="muted">You are the new director of Amsterdam Airport. Each day you report on your eye health, a new route opens — 278 in total. Let's set up your preferences (you can change all of them later in Settings).</p>
        <label class="field">What should the crew call you?<input class="input" id="obName" value="${esc(draft.name)}" placeholder="e.g. Billy" maxlength="30"></label>
        <div class="field">Pick your aircraft livery<div class="livery" id="obLivery">${LIVERIES.map((c) => `<button type="button" data-c="${c}" class="${c === draft.livery ? 'on' : ''}" style="color:${c};background:#10144a" aria-label="Livery ${c}">${icon('plane')}</button>`).join('')}</div></div>`;
      if (step === 1) html = `
        <h2>Daily screen-time goal</h2>
        <p class="muted">Total time on phone, tablet, computer and TV. Staying at or under your goal keeps your flights “On time”.</p>
        <div style="display:flex;align-items:center;gap:16px;flex-wrap:wrap">
          <input type="range" id="obGoal" min="1" max="16" step="0.5" value="${draft.goal}" style="flex:1;min-width:220px;accent-color:#FFD200">
          <div class="kpi"><span class="k-val" id="obGoalV">${draft.goal}<small>h/day</small></span></div>
        </div>
        <div class="notice">Tip: if your work keeps you on a computer all day, set a realistic goal — the 20-20-20 breaks matter even more then.</div>`;
      if (step === 2) html = `
        <h2>Your 20-20-20 timer</h2>
        <p class="muted">The 20-20-20 rule: every <b>20 minutes</b> of screen time, look at something about <b>20 feet (6 m)</b> away for at least <b>20 seconds</b>.</p>
        <div class="grid g-3">
          <button type="button" class="choice ${draft.mode === 'classic' ? 'on' : ''}" data-mode="classic"><b>Classic 20-20-20</b><span>20 min screen → 20 sec look far away. Recommended by eye-care professionals.</span></button>
          <button type="button" class="choice ${draft.mode === 'long' ? 'on' : ''}" data-mode="long"><b>20 min + 20 min</b><span>20 min screen → 20 min screen-free break. Great for heavy screen days.</span></button>
          <button type="button" class="choice ${draft.mode === 'custom' ? 'on' : ''}" data-mode="custom"><b>Custom</b><span>Pick your own focus and break lengths.</span></button>
        </div>
        <div class="form-grid ${draft.mode === 'custom' ? '' : 'hidden'}" id="obCustom">
          <label class="field">Screen time (minutes)<input class="input" type="number" min="5" max="90" id="obFocus" value="${draft.focusMin}"></label>
          <label class="field">Break (minutes, 0 = 20 seconds)<input class="input" type="number" min="0" max="60" id="obBreak" value="${draft.breakModeCustom === 'classic' ? 0 : draft.breakMin}"></label>
        </div>`;
      if (step === 3) html = `
        <h2>Your eye drops & medicine</h2>
        <p class="muted">We've loaded your prescription schedule. Untick anything you don't need — you can edit times, add or remove medicines anytime in <b>Eye Drops</b>.</p>
        <div class="grid g-2">${st.meds.map((md) => `
          <label class="med-card" style="cursor:pointer"><span class="med-sw" style="background:${md.color}"></span>
            <span class="m-main"><span class="m-name">${esc(md.name)}</span><br>
            <span class="muted">${md.times.length}× a day ${md.label ? '· ' + esc(md.label) : ''}</span><br>
            <span class="chips" style="margin-top:6px">${md.times.map((t) => `<span class="time-chip">${t}</span>`).join('')}</span></span>
            <span class="switch"><input type="checkbox" data-med="${md.id}" ${draft.meds[md.id] ? 'checked' : ''}><span class="track"></span></span>
          </label>`).join('')}</div>
        <div class="notice">Gate 20/20 is a reminder and logbook. Always follow your ophthalmologist's instructions for your glaucoma treatment.</div>`;
      if (step === 4) html = `
        <h2>Announcements & look</h2>
        <div class="set-row"><div class="sr-l"><b>Browser notifications</b><span>Reminders for dose times and timer breaks while Gate 20/20 is open in a tab.</span></div><label class="switch"><input type="checkbox" id="obNotify" ${draft.notify ? 'checked' : ''}><span class="track"></span></label></div>
        <div class="set-row"><div class="sr-l"><b>Airport chimes</b><span>A soft three-tone chime when a timer phase ends.</span></div><label class="switch"><input type="checkbox" id="obSound" ${draft.sound ? 'checked' : ''}><span class="track"></span></label></div>
        <div class="set-row"><div class="sr-l"><b>Terminal lighting</b><span>Night shift (dark) or day shift (light).</span></div><div class="seg" id="obTheme"><button data-t="night" class="${draft.theme === 'night' ? 'on' : ''}">${icon('moon')} Night</button><button data-t="day" class="${draft.theme === 'day' ? 'on' : ''}">${icon('sun')} Day</button></div></div>`;
      if (step === 5) {
        const first = G.game.ROUTES[0];
        html = `
        <h2>You're cleared for departure, ${esc(draft.name || 'Director')}! ✈</h2>
        <div class="pass big"><div class="p-main">
          <div class="p-top"><span>Boarding pass · ${G.game.flightNo(0)}</span><span>Day 1</span></div>
          <div class="p-route">AMS ${icon('plane')} ${first.i}</div>
          <div class="p-city">${esc(first.c)}, ${esc(first.co)}</div>
          <div class="p-meta"><span>Goal<b>${draft.goal}h</b></span><span>Timer<b>${draft.mode === 'long' ? '20m/20m' : draft.mode === 'custom' ? 'Custom' : '20-20-20'}</b></span><span>Meds<b>${Object.values(draft.meds).filter(Boolean).length}</b></span></div>
        </div><div class="p-stub"><small>Gate</small><b>${G.game.gateOf(0)}</b><div class="barcode"></div></div></div>
        <p class="muted">Your first route unlocks when you submit today's report in the <b>Logbook</b>. Check the <b>Guide</b> tab anytime for how the game works.</p>`;
      }
      wz.innerHTML = bar + `<div style="display:grid;gap:14px;margin-top:16px">${html}</div>`;
      bind();
    }
    function bind() {
      const q = (s) => wz.querySelector(s);
      if (q('#obName')) q('#obName').oninput = (e) => (draft.name = e.target.value);
      wz.querySelectorAll('#obLivery button').forEach((b) => (b.onclick = () => { draft.livery = b.dataset.c; render(); }));
      if (q('#obGoal')) q('#obGoal').oninput = (e) => { draft.goal = +e.target.value; q('#obGoalV').innerHTML = `${draft.goal}<small>h/day</small>`; };
      wz.querySelectorAll('[data-mode]').forEach((b) => (b.onclick = () => { draft.mode = b.dataset.mode; render(); }));
      if (q('#obFocus')) q('#obFocus').oninput = (e) => (draft.focusMin = Math.max(5, +e.target.value || 20));
      if (q('#obBreak')) q('#obBreak').oninput = (e) => (draft.breakMin = Math.max(0, +e.target.value || 0));
      wz.querySelectorAll('[data-med]').forEach((c) => (c.onchange = () => (draft.meds[c.dataset.med] = c.checked)));
      if (q('#obNotify')) q('#obNotify').onchange = async (e) => {
        draft.notify = e.target.checked;
        if (draft.notify && 'Notification' in window && Notification.permission !== 'granted') {
          const p = await Notification.requestPermission();
          if (p !== 'granted') { draft.notify = false; e.target.checked = false; G.toast('Notifications were blocked by the browser.', 'bad'); }
        }
      };
      if (q('#obSound')) q('#obSound').onchange = (e) => (draft.sound = e.target.checked);
      wz.querySelectorAll('#obTheme button').forEach((b) => (b.onclick = () => { draft.theme = b.dataset.t; G.applyTheme(draft.theme); render(); }));
    }
    back.onclick = () => { if (step > 0) { step--; render(); } };
    next.onclick = () => {
      if (step === 0 && !draft.name.trim()) { G.toast('Please enter a name for your crew badge.', 'bad'); return; }
      if (step < STEPS - 1) { step++; render(); return; }
      // commit
      const s = G.store.state;
      const today = G.iso();
      const fresh = !s.unlocks.length && !Object.keys(s.days).length;
      s.profile.name = draft.name.trim();
      s.profile.livery = draft.livery;
      s.profile.onboarded = true;
      if (fresh) s.profile.startDate = today;
      s.settings.screenGoal = draft.goal;
      if (draft.mode === 'classic') Object.assign(s.settings, { breakMode: 'classic', focusMin: 20, breakSec: 20 });
      else if (draft.mode === 'long') Object.assign(s.settings, { breakMode: 'long', focusMin: 20, breakMin: 20 });
      else Object.assign(s.settings, { focusMin: draft.focusMin, breakMode: draft.breakMin ? 'long' : 'classic', breakMin: draft.breakMin || 20, breakSec: 20 });
      s.settings.notify = draft.notify; s.settings.sound = draft.sound; s.settings.theme = draft.theme;
      s.meds = s.meds.filter((md) => draft.meds[md.id]);
      if (fresh) s.meds.forEach((md) => (md.start = today));
      G.store.save('onboarded');
      m.close();
      G.confetti(2500); G.chime('done');
      done && done();
    };
    render();
  }

  G.ui = G.ui || {};
  G.ui.auth = { showAuth, hideAuth, onboarding, LIVERIES };
})(window.G2);
