/* Gate 20/20 — Guide (Informatie) */
(function (G) {
  'use strict';
  const { icon, esc } = G;
  const GM = G.game;

  function render(el) {
    const n = GM.unlockCount();
    el.innerHTML = `
      <div class="view-head"><div><h1><span class="pict">${icon('info')}</span>Informatie · How Gate 20/20 works</h1>
        <p class="sub">New at the airport? Here is your crew briefing.</p></div>
        <button class="btn primary" data-go="log">${icon('calendar')} File today's report</button>
      </div>

      <div class="grid g-2">
        <div class="card">
          <h2>✈ Your mission</h2>
          <p>You are the director of a small airfield in the Dutch polders. <b>Every day you report on your eye health, one new route opens from AMS.</b> There are <b>${GM.TOTAL} destinations</b> — from Düsseldorf next door to Auckland on the other side of the world. Report on ${GM.TOTAL} days and AMS becomes a <b>World-Class Hub</b>: game complete! 🏆</p>
          <div class="steps">
            <div class="step"><div><h3>Run the 20-20-20 timer</h3><p class="muted">Open <b>Gate · Timer</b> while you use a screen. After 20 minutes it calls a break: look at something ~6 m (20 ft) away for 20 seconds (or take a 20-minute screen-free break if you chose that mode). Breaks and screen minutes are counted automatically.</p></div></div>
            <div class="step"><div><h3>Take your eye drops on time</h3><p class="muted"><b>Eye Drops</b> shows each dose like a departure: <span class="pill neutral">Scheduled</span> → <span class="pill sign">Boarding</span> (due now) → <span class="pill ok">Taken</span>, or <span class="pill bad">Missed</span> 2 hours after the time. Tap ✓ to log it in the daily calendar. Reminders pop up while the site is open.</p></div></div>
            <div class="step"><div><h3>File the daily report</h3><p class="muted">In the <b>Logbook</b> calendar, tap a day and fill in hours on each device, breaks, how your eyes felt and any symptoms. Your <b>first</b> report for each calendar day unlocks the next route. You can edit it later, and back-fill a day you forgot.</p></div></div>
            <div class="step"><div><h3>Watch the network grow</h3><p class="muted">See new arcs fly out on the <b>Route Map</b>, collect boarding passes and badges in <b>Collection</b>, and track trends in <b>Reports</b>.</p></div></div>
          </div>
        </div>

        <div class="grid" style="align-content:start">
          <div class="card">
            <h2>🚦 Flight status = your day</h2>
            <p class="muted">Each day gets an eye-health score from 0–100:</p>
            ${G.charts.hbars([
              { label: 'Screen time', value: 0.35, text: '35%', color: 'var(--s-computer)' },
              { label: 'Eye drops', value: 0.30, text: '30%', color: 'var(--s-phone)' },
              { label: '20-20-20 breaks', value: 0.25, text: '25%', color: 'var(--s-tablet)' },
              { label: 'Eye comfort', value: 0.10, text: '10%', color: 'var(--s-other)' },
            ], 0.4)}
            <div class="divider"></div>
            <div class="grid" style="gap:8px">
              <div><span class="pill ok">On time</span> score 80 or more — a great eye day.</div>
              <div><span class="pill warn">Delayed</span> 55–79 — a few things slipped.</div>
              <div><span class="pill bad">Diverted</span> below 55 — be extra kind to your eyes tomorrow.</div>
            </div>
            <p class="hint" style="margin-top:10px">Every reported day unlocks a route, whatever its status — the status is stamped on that boarding pass. Being honest helps you more than a perfect score!</p>
          </div>
          <div class="card">
            <h2>🏗️ Airport levels</h2>
            <div class="level-list">${GM.LEVELS.map((l) => `<div class="lv ${n >= l.at ? 'done' : ''}"><span class="n">${l.at} routes</span><b>${esc(l.name)}</b>${n >= l.at ? `<span style="margin-left:auto">${icon('check')}</span>` : ''}</div>`).join('')}</div>
          </div>
        </div>

        <div class="card">
          <h2>👀 What is the 20-20-20 rule?</h2>
          <p>Focusing on a close screen keeps the eye's focusing muscles working hard, and we blink less — which can leave eyes tired and dry (often called <i>digital eye strain</i>). The 20-20-20 rule is a simple habit many eye-care professionals recommend: <b>every 20 minutes, look at something 20 feet (about 6 metres) away for 20 seconds.</b></p>
          <p class="muted">Gate 20/20 also offers a “20 min + 20 min” mode with longer screen-free breaks, and a custom mode — choose in Settings.</p>
          <h3>Glaucoma & eye drops</h3>
          <p class="muted">Glaucoma treatment works best when drops are used <b>every day at the prescribed times</b>. This app helps you remember and keeps a log you can show your eye doctor (Reports → Print). It does not give medical advice: never change or stop a medicine without your ophthalmologist, and seek care quickly for sudden eye pain, redness with headache/nausea, or sudden vision changes.</p>
        </div>

        <div class="card">
          <h2>❓ Good to know</h2>
          <details class="faq"><summary>How do I sync my progress between phone and laptop?</summary><p>Sign in with the same account (email or Google) on each device. Changes are saved to the cloud within a couple of seconds and appear live on your other devices. The chip at the top right shows “Synced”.</p></details>
          <details class="faq"><summary>Can I report a day I forgot?</summary><p>Yes — tap any past day in the Logbook. It still unlocks the next route if it hasn't been reported yet. You can also back-fill doses from the Eye Drops calendar.</p></details>
          <details class="faq"><summary>Do reminders work when the site is closed?</summary><p>Reminders and timer chimes work while Gate 20/20 is open in a browser tab (it can be in the background). For alarms while the browser is closed, also set alarms on your phone for your dose times.</p></details>
          <details class="faq"><summary>How do I change dose times or remove a medicine?</summary><p>Eye Drops → Medicine list → ✏️ edit. You can change times, add an end date for temporary treatment, or “Remove” it — removed medicines keep their history and can be restored.</p></details>
          <details class="faq"><summary>What happens after 278 days?</summary><p>AMS becomes a World-Class Hub and you get the finale 🎉. You can keep tracking afterwards — the logbook, drops and reports keep working as “bonus flights”.</p></details>
          <details class="faq"><summary>Is my data private?</summary><p>Guest data stays in this browser. Account data is stored in your own Firebase project, readable only by your signed-in account (see the security rules in the project). You can export or delete everything in Settings.</p></details>
        </div>
      </div>`;
    el.querySelectorAll('[data-go]').forEach((b) => (b.onclick = () => G.go(b.dataset.go)));
  }
  G.views.guide = { render };
})(window.G2);
