// The way into the desk: log in, and see if this account belongs to the staff.
// Behind it is Firebase, or sample data in this browser for the demo account.

import { DATABASE, DEMO, ROOT } from '../config.js';

const SDK = 'https://www.gstatic.com/firebasejs/13.5.1';

export const safe = (text) => String(text ?? '').replace(/[&<>"']/g, (sign) => `&#${sign.charCodeAt(0)};`);

const MESSAGES = {
  'auth/invalid-credential': 'The email or password is wrong.',
  'auth/wrong-password': 'The email or password is wrong.',
  'auth/user-not-found': 'The email or password is wrong.',
  'auth/invalid-email': 'That email address is not complete.',
  'auth/email-already-in-use': 'There is already an account with this email. Log in instead.',
  'auth/weak-password': 'Use at least 8 characters.',
  'auth/too-many-requests': 'Too many tries. Wait a few minutes, then try again.',
  'auth/network-request-failed': 'There is no connection. Check your internet and try again.',
};
const explain = (error) => MESSAGES[error?.code] ?? 'That did not work. Try again in a moment.';

// These values are public by design. The rules in database.rules.json protect the data.
async function connect() {
  const [{ initializeApp }, auth, data] = await Promise.all(['app', 'auth', 'database'].map((part) => import(`${SDK}/firebase-${part}.js`)));
  const app = initializeApp({
    apiKey: 'AIzaSyCjsXRdp0PQ-CbwcXna9OaHeKJXfI6kKsQ',
    authDomain: 'codealpha-taskmanager.firebaseapp.com',
    projectId: 'codealpha-taskmanager',
    appId: '1:189100281013:web:40d7ea8a414e7cb69c82fc',
    databaseURL: DATABASE,
  });
  const login = auth.getAuth(app);
  // WebSockets only. The other way in loads scripts from outside, and the Content-Security-Policy refuses those.
  data.forceWebSockets();
  const db = data.getDatabase(app);
  if (globalThis.EMULATOR) { // set by the tests
    auth.connectAuthEmulator(login, 'http://127.0.0.1:9099', { disableWarnings: true });
    data.connectDatabaseEmulator(db, '127.0.0.1', 9000);
  }
  return {
    onLogin: (tell) => auth.onAuthStateChanged(login, tell),
    logIn: (email, password) => auth.signInWithEmailAndPassword(login, email, password),
    signUp: (email, password) => auth.createUserWithEmailAndPassword(login, email, password),
    reset: (email) => auth.sendPasswordResetEmail(login, email),
    logOut: () => auth.signOut(login),
    watch: (path, tell, refused) => data.onValue(data.ref(db, `${ROOT}/${path}`), (found) => tell(found.val()), refused),
    update: (changes) => data.update(data.ref(db, ROOT), changes),
  };
}

// The same two actions for the demo. Everything is gone when the tab closes.
function sampleStore(tree) {
  const watchers = new Set();
  const read = (path) => path.split('/').reduce((place, key) => place?.[key], tree) ?? null;
  return {
    watch(path, tell) {
      const again = () => tell(read(path));
      watchers.add(again);
      again();
      return () => watchers.delete(again);
    },
    async update(changes) {
      for (const [path, value] of Object.entries(changes)) {
        const keys = path.split('/');
        const last = keys.pop();
        const place = keys.reduce((parent, key) => (parent[key] ??= {}), tree);
        if (value === null) delete place[last];
        else place[last] = value;
      }
      watchers.forEach((again) => again());
    },
  };
}

// Calls onOpen({ store, demo, leave }) when somebody from the staff is in
export function openDoor({ box, name, sample, onOpen }) {
  let online;
  let stop = () => {};
  let mode = 'login'; // login, signup or forgot

  const words = {
    login: { title: `${name} desk`, button: 'Log in', other: 'signup', link: 'Create an account' },
    signup: { title: 'Create an account', button: 'Create account', other: 'login', link: 'I already have an account' },
    forgot: { title: 'Forgot your password?', button: 'Send me a link', other: 'login', link: 'Back to log in' },
  };

  function showLogin(note = '') {
    const { title, button, other, link } = words[mode];
    box.innerHTML = `
      <section class="door">
        <h1>${title}</h1>
        <form novalidate>
          <p class="problem" role="alert"></p>
          <p class="note" role="status">${safe(note)}</p>
          <label>Email <input name="email" type="email" autocomplete="email" required></label>
          ${mode === 'forgot' ? '' : `<label>Password <input name="password" type="password" autocomplete="${mode === 'signup' ? 'new-password' : 'current-password'}" required></label>`}
          <button class="main">${button}</button>
        </form>
        <p class="links"><button type="button" class="plain" data-mode="${other}">${link}</button>${mode === 'login' ? '<button type="button" class="plain" data-mode="forgot">Forgot your password?</button>' : ''}</p>
        ${DEMO && mode === 'login' ? '<div class="demo"><p><b>Demo account</b><br>Sample data. Nothing you do there is saved.</p><button type="button" data-demo>Open the demo</button></div>' : ''}
      </section>`;

    const form = box.querySelector('form');
    const problem = box.querySelector('.problem');
    form.addEventListener('submit', async (event) => {
      event.preventDefault();
      const email = form.email.value.trim();
      const password = form.password?.value;
      problem.textContent = '';
      if (!email || password === '') { problem.textContent = 'Fill in every field.'; return; }
      if (mode === 'signup' && password.length < 8) { problem.textContent = 'Use at least 8 characters for the password.'; return; }
      const button = form.querySelector('button');
      button.disabled = true;
      try {
        online ??= await start();
        if (mode === 'login') await online.logIn(email, password);
        if (mode === 'signup') await online.signUp(email, password);
        if (mode === 'forgot') { await online.reset(email); mode = 'login'; showLogin('If that email has an account, a link is on its way.'); }
      } catch (error) {
        problem.textContent = explain(error);
        button.disabled = false;
      }
    });
    box.querySelectorAll('[data-mode]').forEach((link) => link.addEventListener('click', () => { mode = link.dataset.mode; showLogin(); box.querySelector('input').focus(); }));
    box.querySelector('[data-demo]')?.addEventListener('click', () => {
      stop();
      onOpen({ store: sampleStore(sample()), demo: true, leave: () => { mode = 'login'; showLogin(); } });
    });
  }

  function showWaiting(user) {
    box.innerHTML = `
      <section class="door">
        <h1>One step left</h1>
        <p>This account is not on the staff list yet. The person who looks after the Firebase project adds it once:</p>
        <ol>
          <li>Open Realtime Database, Data.</li>
          <li>Under <b>${ROOT}</b>, <b>staff</b>, add this key: <code>${safe(user.uid)}</code></li>
          <li>Give it your name as the value.</li>
        </ol>
        <p>This page opens the desk by itself after that.</p>
        <p class="links"><button type="button" class="plain" data-leave>Log out</button></p>
      </section>`;
    box.querySelector('[data-leave]').addEventListener('click', () => online.logOut());
  }

  // Follows who is logged in, and whether they are on the staff list
  async function start() {
    const service = await connect();
    let known = localStorage.getItem('desk');
    service.onLogin((user) => {
      stop();
      stop = () => {};
      localStorage[user ? 'setItem' : 'removeItem']('desk', 'yes');
      if (!user) { if (known) { mode = 'login'; showLogin(); } known = null; return; }
      known = 'yes';
      stop = service.watch(`staff/${user.uid}`, (onList) => {
        if (onList) onOpen({ store: service, demo: false, leave: () => service.logOut() });
        else showWaiting(user);
      }, () => showWaiting(user));
    });
    return service;
  }

  showLogin();
  if (localStorage.getItem('desk')) {
    box.innerHTML = '<p class="loading" role="status">Opening the desk</p>';
    start().then((service) => { online = service; }, () => showLogin());
  }
}
