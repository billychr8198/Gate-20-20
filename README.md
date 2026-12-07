# ✈ Gate 20/20 — Eye Health Departures

An airport-themed eye-health tracker. Every day you report on your eyes, a new route opens from Amsterdam. Unlock all **278 destinations** and AMS becomes a **World-Class Hub**.

- **20-20-20 timer**: 20 minutes of screen time, then a 20-second "look 6 m away" break. You can also pick 20 min + 20 min, or set your own lengths.
- **Logbook calendar**: daily screen hours per device, breaks taken, eye comfort, symptoms, time outdoors, sleep and notes.
- **Eye drops & medicine**: an editable medicine list, doses shown like a departure board, reminders, a wait timer between drops and a monthly compliance calendar.
- **Reports**: bar charts for screen time, drop compliance, 20-20-20 breaks and the eye-health score. Also per-medicine and time-of-day compliance, symptoms, insights, CSV export and a print view for your eye doctor.
- **Route map**: the network is animated on a world map, with pan and zoom, region presets and planes flying the newest routes.
- **Collection**: 278 boarding passes plus badges and runway milestones.
- **Guide**, **Settings** and an **onboarding** check-in.
- **Accounts and multi-device sync** with Firebase (email/password or Google). Without Firebase it runs in guest mode, with data saved in the browser.

> Gate 20/20 is a personal, fan-made project. It is not affiliated with Royal Schiphol Group and it is not a medical device. Always follow your ophthalmologist's prescription.

---

## 1. Put it on GitHub Pages

1. Create a new repository on GitHub, for example `gate2020`.
2. Upload **everything in this folder**: `index.html`, `css/`, `js/`, `assets/`, `manifest.webmanifest`, `firestore.rules`, `.nojekyll` and this README. You can drag and drop on github.com with **Add file → Upload files**, or use git:
   ```bash
   git init && git add . && git commit -m "Gate 20/20"
   git branch -M main
   git remote add origin https://github.com/<your-username>/gate2020.git
   git push -u origin main
   ```
3. In the repository, go to **Settings → Pages → Build and deployment**. Set the source to *Deploy from a branch*, choose branch `main` and folder `/ (root)`, then click **Save**.
4. After a minute the site is live at `https://<your-username>.github.io/gate2020/`.

The site already works at this point in **guest mode**. Data stays in each browser.

## 2. Turn on accounts and sync (Firebase, free Spark plan)

1. Go to <https://console.firebase.google.com> → **Add project** (Google Analytics is optional).
2. **Build → Authentication → Get started → Sign-in method**: enable **Email/Password** and **Google**.
3. **Authentication → Settings → Authorized domains → Add domain**: `<your-username>.github.io`.
4. **Build → Firestore Database → Create database**: choose *production mode* and a region close to you (e.g. `asia-southeast2` Jakarta, or `europe-west4` Netherlands).
5. In Firestore, open **Rules**, paste the contents of [`firestore.rules`](firestore.rules) and click **Publish**. With these rules each user can read and write only their own data.
6. **Project settings (⚙) → General → Your apps → Web `</>`**: register an app, then copy the `firebaseConfig` values into **`js/firebase-config.js`**:
   ```js
   window.G2_FIREBASE_CONFIG = {
     apiKey: "AIza…",
     authDomain: "your-project.firebaseapp.com",
     projectId: "your-project",
     storageBucket: "your-project.appspot.com",
     messagingSenderId: "…",
     appId: "1:…:web:…"
   };
   ```
   These web keys only identify your project, so they can sit in a public repo. Your data is protected by the Firestore rules.
7. Commit and push. The check-in desk now offers **Sign in**, **Create account** and **Continue with Google**. Progress syncs live between your phone, tablet and computer, and keeps working offline.

To move guest progress into a new account, sign in on the same browser and accept the offer to bring it along. You can also use **Settings → Export backup / Import backup**.

## 3. Run it locally

Open `index.html` directly, or serve the folder:
```bash
python3 -m http.server 8080   # then open http://localhost:8080
```
Google sign-in needs `localhost` (already authorised by Firebase) or your Pages domain.

## How the game works (short version)

| Thing | Rule |
|---|---|
| Unlock a route | Submit the **first** report for a calendar day (backfilling past days counts) |
| Route order | 278 real AMS-style destinations sorted by distance: Düsseldorf first, Auckland last |
| Day score (0–100) | Screen time vs goal 35% · eye drops 30% · 20-20-20 breaks 25% · comfort 10% |
| Flight status | ≥ 80 **On time** · 55–79 **Delayed** · < 55 **Diverted** (stamped on that boarding pass) |
| Airport levels | 15 levels as piers and runways open (Oostbaan, Kaagbaan … Polderbaan) |
| Game over | 278 reported days: AMS becomes a World-Class Hub 🏆 (you can keep tracking afterwards) |

Reminders and timer chimes work while the site is open in a browser tab. For alarms while the browser is closed, also keep phone alarms for your dose times.

## Project structure

```
index.html              app shell
css/style.css           Schiphol-style theme (night/day), responsive, print
js/firebase-config.js   ← your Firebase keys
js/store.js             state, localStorage, Firebase auth + Firestore sync
js/game.js              scoring, routes, levels, badges
js/charts.js            dependency-free SVG bar charts
js/ui-*.js              one file per tab (home, timer, logbook, drops, reports, map, collection, guide, settings, auth)
js/routes-data.js       278 destinations (IATA, city, country, km, map x/y)
js/world-map.js         world map (Wikimedia Commons "BlankMap-World", Robinson projection), minified
assets/logo.svg         site logo
firestore.rules         security rules to paste into Firebase
```

Your data model (one Firestore document per user at `users/{uid}`) holds the profile, settings, daily reports, medicine list, dose log and unlocked routes.
