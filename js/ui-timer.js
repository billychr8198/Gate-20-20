/* Gate 20/20 — 20-20-20 timer engine + Gate view */
(function (G) {
  'use strict';
  const { $, icon, esc } = G;
  const KEY = 'gate2020:timer';

  const T = {
    s: { phase: 'idle', running: false, endsAt: 0, remaining: 0, total: 0, cycles: 0 },
    acc: 0, lastTs: 0, overlay: null,
    load() { try { Object.assign(this.s, JSON.parse(localStorage.getItem(KEY) || '{}')); } catch (e) { } },
    persist() { localStorage.setItem(KEY, JSON.stringify(this.s)); },
    st() { return G.store.state.settings; },
    focusMs() { return Math.max(1, this.st().focusMin) * 60000; },
    breakMs() { return this.st().breakMode === 'long' ? Math.max(1, this.st().breakMin) * 60000 : Math.max(5, this.st().breakSec) * 1000; },
    left() { return this.s.running ? Math.max(0, this.s.endsAt - Date.now()) : this.s.remaining; },
    dayTimer() { const d = G.game.ensureDay(G.iso()); d.timer = d.timer || { focusSec: 0, breaks: 0, skipped: 0 }; return d.timer; },
    flush() {
      if (this.acc >= 1) { this.dayTimer().focusSec += Math.round(this.acc); this.acc = 0; G.store.save('timer', { silent: true }); }
    },
    begin(phase, ms) { this.s.phase = phase; this.s.total = ms; this.s.remaining = ms; this.s.endsAt = Date.now() + ms; this.s.running = true; this.lastTs = Date.now(); this.persist(); },
    start() {
      G.chime('start');
      if (this.s.phase === 'idle') this.begin('focus', this.focusMs());
      else { this.s.running = true; this.s.endsAt = Date.now() + this.s.remaining; this.lastTs = Date.now(); this.persist(); }
      if (this.s.phase === 'break') this.showOverlay();
      this.refresh();
    },
    pause() { if (!this.s.running) return; this.s.remaining = this.left(); this.s.running = false; this.flush(); this.persist(); this.hideOverlay(); this.refresh(); },
    reset() { this.flush(); this.s = { phase: 'idle', running: false, endsAt: 0, remaining: 0, total: 0, cycles: this.s.cycles }; this.persist(); this.hideOverlay(); this.refresh(); },
    skip() {
      if (this.s.phase === 'focus') { this.flush(); this.toBreak(); }
      else if (this.s.phase === 'break') { this.dayTimer().skipped++; G.store.save('timer', { silent: true }); this.afterBreak(false); }
      else this.start();
    },
    toBreak() {
      this.flush();
      this.begin('break', this.breakMs());
      G.chime('break');
      const long = this.st().breakMode === 'long';
      G.notify('👀 Break time — look far away', long ? `Screen-free break for ${this.st().breakMin} minutes.` : 'Look at something about 6 m (20 ft) away for 20 seconds.');
      this.showOverlay();
      this.refresh();
    },
    afterBreak(completed) {
      this.hideOverlay();
      if (completed) { this.dayTimer().breaks++; this.s.cycles++; G.store.save('timer', { silent: true }); G.chime('start'); G.notify('✈ Back to the gate', 'Break complete — next 20 minutes start now.'); }
      if (this.st().autoNext) this.begin('focus', this.focusMs());
      else { this.s = { ...this.s, phase: 'idle', running: false, remaining: 0 }; this.persist(); }
      this.refresh();
    },
    tick() {
      const now = Date.now();
      if (this.s.running && this.s.phase === 'focus') {
        const dt = Math.min(65, (now - (this.lastTs || now)) / 1000);
        this.acc += dt; this.lastTs = now;
        if (this.acc >= 60) this.flush();
      } else this.lastTs = now;
      if (this.s.running && now >= this.s.endsAt) {
        if (this.s.phase === 'focus') this.toBreak(); else this.afterBreak(true);
        return;
      }
      if (this.s.running) { this.updateFace(); this.updateOverlay(); document.title = `${G.mmss(this.left() / 1000)} ${this.s.phase === 'break' ? '👀 Break' : '✈ Screen'} · Gate 20/20`; }
    },
    resume() {
      this.load();
      if (this.s.running && Date.now() >= this.s.endsAt) {
        // finished while closed — just move on without counting time we cannot verify
        if (this.s.phase === 'focus') this.toBreak(); else this.afterBreak(true);
      } else if (this.s.running && this.s.phase === 'break') this.showOverlay();
    },
    refresh() { if (G.currentView && G.currentView() === 'timer') G.views.timer.render($('#view-timer')); if (!this.s.running) document.title = 'Gate 20/20 · Eye Health Departures'; },
    updateFace() {
      const el = $('#dialTime'); if (!el) return;
      el.textContent = G.mmss(this.left() / 1000);
      const prg = $('#dialPrg');
      if (prg) { const C = +prg.dataset.c; prg.style.strokeDashoffset = (C * (1 - this.left() / (this.s.total || 1))).toFixed(1); }
      const f = $('#tFocusToday'); if (f) f.textContent = G.hm((this.dayTimer().focusSec + this.acc) / 60);
    },
    showOverlay() {
      if (this.overlay) return;
      const long = this.st().breakMode === 'long';
      this.overlay = G.h(`<div class="break-overlay" role="dialog" aria-label="Break">
        <div class="sky-plane" style="animation-duration:${long ? 120 : 20}s">${icon('plane').replace('class="ic ', 'class="')}</div>
        <div class="horizon"></div>
        <div class="bo-inner">
          <svg class="blink-eye" viewBox="0 0 90 50"><g class="lid"><path d="M5 25 Q45 -8 85 25 Q45 58 5 25Z" fill="#fff"/><circle cx="45" cy="25" r="12" fill="#2c5bd6"/><circle cx="45" cy="25" r="5" fill="#050820"/></g></svg>
          <div class="pill sign">${long ? 'Screen-free break' : '20 · 20 · 20'}</div>
          <h2>${long ? 'Step away from all screens' : 'Look out the terminal window'}</h2>
          <p style="color:#c9cff5;font-size:1.1rem">${long ? 'Rest your eyes: look outside, walk around, refill your water. No phone either!' : 'Focus on something about <b>6 m (20 ft)</b> away — follow the plane to the horizon. Blink slowly and fully.'}</p>
          <div class="bo-count" id="boCount">${G.mmss(this.left() / 1000)}</div>
          <div class="btn-row" style="justify-content:center">
            <button class="btn" id="boSkip">${long ? 'End break early' : 'Skip this break'}</button>
            <button class="btn ghost" id="boPause" style="color:#fff">${icon('pause')} Pause</button>
          </div>
        </div></div>`);
      document.body.appendChild(this.overlay);
      this.overlay.querySelector('#boSkip').onclick = () => this.skip();
      this.overlay.querySelector('#boPause').onclick = () => this.pause();
    },
    updateOverlay() { const c = this.overlay && this.overlay.querySelector('#boCount'); if (c) c.textContent = G.mmss(this.left() / 1000); },
    hideOverlay() { if (this.overlay) { this.overlay.remove(); this.overlay = null; } },
  };
  G.timer = T;

  /* ---------------- View ---------------- */
  function render(el) {
    const s = T.s, st = T.st();
    const tm = T.dayTimer ? (G.game.day(G.iso()) || {}).timer || { focusSec: 0, breaks: 0, skipped: 0 } : {};
    const R = 150, C = 2 * Math.PI * R;
    const left = T.left();
    const frac = s.phase === 'idle' ? 0 : 1 - left / (s.total || 1);
    const long = st.breakMode === 'long';
    const phaseLbl = s.phase === 'focus' ? 'In flight · screen time' : s.phase === 'break' ? (long ? 'Screen-free break' : 'Look 6 m away') : 'Ready at the gate';
    const msg = s.phase === 'focus' ? 'Work or play — we’ll call you for your break.' : s.phase === 'break' ? 'Eyes off the screen!' : `Press start for ${st.focusMin} minutes of screen time.`;
    const breakTxt = long ? `${st.breakMin} min` : `${st.breakSec} sec`;
    const expected = Math.floor(((tm.focusSec || 0) / 60) / st.focusMin);
    el.innerHTML = `
      <div class="view-head"><div><h1><span class="pict">${icon('timer')}</span>Gate · 20-20-20 Timer</h1>
        <p class="sub">${st.focusMin} min screen time → ${breakTxt} break. Every completed break counts toward today's report.</p></div>
        <div class="seg" id="modeSeg"><button data-m="classic" class="${!long ? 'on' : ''}">20 min / 20 sec</button><button data-m="long" class="${long ? 'on' : ''}">20 min / ${st.breakMin} min</button></div>
      </div>
      <div class="timer-wrap">
        <div class="card timer-face">
          <div class="dial ${s.phase === 'break' ? 'break' : ''}">
            <svg viewBox="0 0 340 340"><circle class="trk" cx="170" cy="170" r="${R}" fill="none" stroke-width="16"/>
            <circle class="prg" id="dialPrg" data-c="${C}" cx="170" cy="170" r="${R}" fill="none" stroke-width="16" stroke-dasharray="${C}" style="stroke-dashoffset:${(C * frac).toFixed(1)}"/></svg>
            <div class="dial-center">
              <div class="dial-phase">${phaseLbl}</div>
              <div class="dial-time mono" id="dialTime">${G.mmss((s.phase === 'idle' ? T.focusMs() : left) / 1000)}</div>
              <div class="dial-msg">${msg}</div>
            </div>
          </div>
          <div class="timer-controls">
            ${s.running ? `<button class="btn lg" id="tPause">${icon('pause')} Pause</button>` : `<button class="btn primary lg" id="tStart">${icon('play')} ${s.phase === 'idle' ? 'Start screen time' : 'Resume'}</button>`}
            <button class="btn lg" id="tSkip" title="${s.phase === 'focus' ? 'Take the break now' : 'Skip break'}">${icon('skip')} ${s.phase === 'focus' ? 'Break now' : s.phase === 'break' ? 'Skip break' : 'Start'}</button>
            <button class="btn lg ghost" id="tReset">${icon('reset')} Reset</button>
          </div>
          <div class="cycle-dots" title="Cycles completed this session">${G.range(0, 6).map((i) => `<i class="${i < s.cycles % 6 ? 'on' : ''}"></i>`).join('')}</div>
          <label class="switch"><input type="checkbox" id="tAuto" ${st.autoNext ? 'checked' : ''}><span class="track"></span>Auto-start the next 20 minutes</label>
        </div>
        <div class="grid">
          <div class="card">
            <div class="card-head"><h3>${icon('clock')} Today at the gate</h3><span class="pill info">${G.fmtDate(G.iso())}</span></div>
            <div class="grid g-3">
              <div class="kpi"><span class="k-label">Screen time</span><span class="k-val" id="tFocusToday">${G.hm((tm.focusSec || 0) / 60)}</span><span class="k-sub">tracked by timer</span></div>
              <div class="kpi"><span class="k-label">Breaks</span><span class="k-val">${tm.breaks || 0}<small>/ ${expected}</small></span><span class="k-sub">completed / due</span></div>
              <div class="kpi"><span class="k-label">Skipped</span><span class="k-val">${tm.skipped || 0}</span><span class="k-sub">breaks skipped</span></div>
            </div>
            <div class="divider"></div>
            <div class="btn-row"><button class="btn" id="tLog">${icon('calendar')} Add to today's report</button><span class="hint">Timer time can be copied into your Logbook as computer time.</span></div>
          </div>
          <div class="card tip-card">
            <h3>${icon('eye')} Crew tips for screen days</h3>
            <ul style="margin:0;padding-left:18px;display:grid;gap:6px">
              <li>Blink fully — screens can cut blinking roughly in half.</li>
              <li>Keep the screen about an arm’s length away, top edge at or just below eye level.</li>
              <li>Match screen brightness to the room and reduce glare.</li>
              <li>During breaks, look out of a window — distance relaxes focusing muscles.</li>
              <li>Keep reminders for your eye drops on, even on busy days.</li>
            </ul>
          </div>
          <div class="card flat">
            <p class="hint" style="margin:0">Keep Gate 20/20 open in a browser tab while you work. Some browsers slow timers in background tabs, so a break may be announced a few seconds late. Turn on notifications in Settings to hear about breaks while you're in another window.</p>
          </div>
        </div>
      </div>`;
    const q = (s) => el.querySelector(s);
    q('#tStart') && (q('#tStart').onclick = () => T.start());
    q('#tPause') && (q('#tPause').onclick = () => T.pause());
    q('#tSkip').onclick = () => T.skip();
    q('#tReset').onclick = () => T.reset();
    q('#tAuto').onchange = (e) => { st.autoNext = e.target.checked; G.store.save('settings', { silent: true }); };
    el.querySelectorAll('#modeSeg button').forEach((b) => (b.onclick = () => {
      st.breakMode = b.dataset.m; G.store.save('settings', { silent: true });
      if (T.s.phase === 'break') T.reset();
      render(el);
    }));
    q('#tLog').onclick = () => { T.flush(); G.ui.logbook.openDay(G.iso()); };
  }
  G.views.timer = { render };
})(window.G2);
