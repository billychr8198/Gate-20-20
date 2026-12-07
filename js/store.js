/* Gate 20/20 — state, local persistence and Firebase cloud sync */
(function (G) {
  'use strict';
  const LS = 'gate2020:';
  const FB_VERSION = '10.12.2';

  const MED_COLORS = ['#4FA3FF', '#2BB673', '#C08BFF', '#F47621', '#FFD200', '#FF6FA8', '#36C5D0', '#E5E5E5'];

  function defaultMeds(start) {
    return [
      { id: 'glopac', name: 'GLOPAC', type: 'drop', color: '#4FA3FF', times: ['09:00', '12:00', '15:00', '21:00'], label: '', eye: 'both', note: '', start, end: '', archivedAt: '' },
      { id: 'cenfresh', name: 'CENFRESH', type: 'drop', color: '#2BB673', times: ['06:00', '09:00', '12:00', '15:00', '18:00', '21:00'], label: '', eye: 'both', note: '', start, end: '', archivedAt: '' },
      { id: 'noncort', name: 'NONCORT', type: 'drop', color: '#C08BFF', times: ['09:00', '12:00', '15:00', '21:00'], label: '', eye: 'both', note: '', start, end: '', archivedAt: '' },
      { id: 'timolol', name: 'TIMOLOL', type: 'drop', color: '#F47621', times: ['06:00', '18:00'], label: '', eye: 'both', note: '', start, end: '', archivedAt: '' },
      { id: 'rgcholine', name: 'RG CHOLINE', type: 'tablet', color: '#FFD200', times: ['19:30'], label: 'After dinner', eye: '', note: '1 tablet after dinner', start, end: '', archivedAt: '' },
    ];
  }

  function defaults() {
    const today = G.iso();
    return {
      v: 1,
      updatedAt: 0,
      profile: { name: '', livery: '#FFD200', onboarded: false, startDate: today, createdAt: Date.now(), completedAt: null, finaleSeen: false },
      settings: {
        screenGoal: 6,          // hours per day
        focusMin: 20,           // minutes of screen time per cycle
        breakMode: 'classic',   // 'classic' = 20 seconds, 'long' = minutes
        breakSec: 20,
        breakMin: 20,
        autoNext: true,
        sound: true,
        volume: 0.6,
        notify: false,
        medReminders: true,
        remindLead: 0,          // minutes before dose
        gapMin: 5,              // wait between different drops
        theme: 'night',
        reduceMotion: false,
        weekStart: 1,           // 1 = Monday
      },
      days: {},    // 'YYYY-MM-DD' -> { reported, phone, tablet, computer, other, breaks, comfort, symptoms[], outdoor, sleep, notes, timer:{focusSec, breaks, skipped} }
      meds: defaultMeds(today),
      doses: {},   // 'YYYY-MM-DD' -> { medId: { 'HH:MM': timestamp } }
      unlocks: [], // [{ r: routeIndex, d: 'YYYY-MM-DD', at: ms }]
    };
  }

  function merge(base, src) {
    if (!src || typeof src !== 'object') return base;
    const out = Array.isArray(base) ? [] : { ...base };
    for (const k of Object.keys(src)) {
      const b = base ? base[k] : undefined, v = src[k];
      out[k] = b && typeof b === 'object' && !Array.isArray(b) && v && typeof v === 'object' && !Array.isArray(v) && (k === 'profile' || k === 'settings') ? { ...b, ...v } : v;
    }
    return out;
  }
  function normalize(raw) { return merge(defaults(), raw || {}); }

  const store = {
    state: defaults(),
    key: 'guest',       // localStorage bucket: 'guest' or Firebase uid
    mode: 'guest',      // 'guest' | 'cloud'
    user: null,
    syncStatus: 'local',
    listeners: [],
    onChange(fn) { this.listeners.push(fn); },
    emit(reason) { this.listeners.forEach((f) => { try { f(reason); } catch (e) { console.error(e); } }); },

    loadLocal(key) {
      try { const raw = localStorage.getItem(LS + 'data:' + key); return raw ? normalize(JSON.parse(raw)) : null; } catch (e) { return null; }
    },
    saveLocal() {
      try { localStorage.setItem(LS + 'data:' + this.key, JSON.stringify(this.state)); } catch (e) { G.toast('Could not save in this browser (storage full or blocked).', 'bad'); }
    },
    /** Persist after any change. */
    save(reason = 'change', { silent = false } = {}) {
      this.state.updatedAt = Date.now();
      this.saveLocal();
      if (this.mode === 'cloud') this.pushCloudSoon();
      if (!silent) this.emit(reason);
    },
    replace(newState, reason = 'replace') {
      this.state = normalize(newState);
      this.saveLocal();
      this.emit(reason);
    },
    session: {
      get() { return localStorage.getItem(LS + 'session'); },
      set(v) { v ? localStorage.setItem(LS + 'session', v) : localStorage.removeItem(LS + 'session'); },
    },
    lastTheme() { return localStorage.getItem(LS + 'theme') || 'night'; },
    rememberTheme(t) { localStorage.setItem(LS + 'theme', t); },

    /* ---------------- Cloud (Firebase) ---------------- */
    fb: null,
    cloudConfigured() {
      const c = window.G2_FIREBASE_CONFIG;
      return !!(c && c.apiKey && c.projectId && !/PASTE|YOUR_/i.test(c.apiKey));
    },
    async initFirebase() {
      if (!this.cloudConfigured()) return false;
      const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
      const load = Promise.all([import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')]);
      const timeout = new Promise((_, rej) => setTimeout(() => rej(new Error('Firebase load timeout')), 12000));
      const [appM, authM, fsM] = await Promise.race([load, timeout]);
      const app = appM.initializeApp(window.G2_FIREBASE_CONFIG);
      this.fb = { app, A: authM, F: fsM, auth: authM.getAuth(app), db: fsM.getFirestore(app) };
      return true;
    },
    onAuth(cb) { const { A, auth } = this.fb; return A.onAuthStateChanged(auth, cb); },
    async signUp(email, pass, name) {
      const { A, auth } = this.fb;
      const cred = await A.createUserWithEmailAndPassword(auth, email, pass);
      if (name) await A.updateProfile(cred.user, { displayName: name });
      return cred.user;
    },
    async signIn(email, pass) { const { A, auth } = this.fb; return (await A.signInWithEmailAndPassword(auth, email, pass)).user; },
    async signInGoogle() { const { A, auth } = this.fb; return (await A.signInWithPopup(auth, new A.GoogleAuthProvider())).user; },
    async resetPassword(email) { const { A, auth } = this.fb; return A.sendPasswordResetEmail(auth, email); },
    async signOut() {
      this.session.set(null);
      if (this.fb && this.user) { try { if (this._unsub) this._unsub(); await this.pushCloudNow(); } catch (e) { } await this.fb.A.signOut(this.fb.auth); }
      location.hash = '';
      location.reload();
    },
    docRef() { const { F, db } = this.fb; return F.doc(db, 'users', this.user.uid); },

    /** Called after Firebase confirms a signed-in user. Picks the newest copy (cloud vs this device). */
    async enterCloud(user) {
      this.user = user; this.mode = 'cloud'; this.key = user.uid;
      this.session.set('cloud');
      this.setSync('busy');
      const { F } = this.fb;
      const local = this.loadLocal(user.uid);
      let remote = null;
      try {
        const snap = await F.getDoc(this.docRef());
        if (snap.exists()) remote = normalize(JSON.parse(snap.data().data || '{}'));
      } catch (e) { console.warn(e); this.setSync('err'); G.toast('Could not reach the cloud — working offline on this device.', 'bad'); }

      let chosen = remote && (!local || remote.updatedAt >= local.updatedAt) ? remote : local;
      if (!chosen) {
        // brand-new account — offer to bring guest progress along
        const guest = this.loadLocal('guest');
        if (guest && guest.profile.onboarded && (guest.unlocks.length || Object.keys(guest.days).length)) {
          const ok = await G.confirmBox(`We found guest progress on this device (<b>${guest.unlocks.length}</b> routes unlocked). Move it into your account so it syncs everywhere?`, { ok: 'Yes, bring it along', title: 'Bring your progress?' });
          chosen = ok ? guest : null;
        }
      }
      this.state = chosen ? normalize(chosen) : defaults();
      if (!this.state.profile.name && user.displayName) this.state.profile.name = user.displayName.split(' ')[0];
      this.saveLocal();
      if (!remote || (local && local.updatedAt > remote.updatedAt) || chosen !== remote) await this.pushCloudNow();
      else this.setSync('ok');
      this.listenCloud();
    },
    enterGuest() {
      this.mode = 'guest'; this.key = 'guest'; this.user = null;
      this.session.set('guest');
      this.state = this.loadLocal('guest') || defaults();
      this.setSync('local');
    },
    listenCloud() {
      const { F } = this.fb;
      if (this._unsub) this._unsub();
      this._unsub = F.onSnapshot(this.docRef(), (snap) => {
        if (!snap.exists() || snap.metadata.hasPendingWrites) return;
        const d = snap.data();
        if (d.updatedAt > this.state.updatedAt && !this._pushTimer) {
          this.state = normalize(JSON.parse(d.data || '{}'));
          this.saveLocal();
          this.emit('remote');
          G.toast(`${G.icon('sync')} Synced latest progress from another device.`, 'info');
        }
        this.setSync('ok');
      }, (err) => { console.warn(err); this.setSync('err'); });
    },
    pushCloudSoon() {
      this.setSync('busy');
      clearTimeout(this._pushTimer);
      this._pushTimer = setTimeout(() => { this._pushTimer = null; this.pushCloudNow(); }, 1200);
    },
    async pushCloudNow() {
      if (this.mode !== 'cloud' || !this.fb || !this.user) return;
      const { F } = this.fb;
      try {
        this.setSync('busy');
        await F.setDoc(this.docRef(), {
          data: JSON.stringify(this.state),
          updatedAt: this.state.updatedAt || Date.now(),
          email: this.user.email || '',
          name: this.state.profile.name || '',
          routes: this.state.unlocks.length,
        });
        this.setSync('ok');
      } catch (e) {
        console.warn(e); this.setSync('err');
      }
    },
    setSync(s) { this.syncStatus = s; this.emit('sync'); },
  };

  G.store = store;
  G.defaults = defaults;
  G.defaultMeds = defaultMeds;
  G.MED_COLORS = MED_COLORS;
  G.normalizeState = normalize;
})(window.G2);
