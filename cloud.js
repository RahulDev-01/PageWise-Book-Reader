/* Accounts and sync. Loaded after the reader; does nothing until firebase-config.js is filled in.
   Data layout (all private to one user):
     users/{uid}/books/{bookId}            title, pages, last page read, bookmarks, cover
     users/{uid}/books/{bookId}/chunks/{i} the PDF, split because one document holds at most 1 MiB
     users/{uid}/marks/{pdfKey}            highlights, one field per page */
(() => {
'use strict';
if (!CLOUD) return;

const CHUNK = 700000, LIMIT = 10 * 1048576;

document.head.insertAdjacentHTML('beforeend', `<style>
#auth{position:fixed;inset:0;z-index:100;display:grid;place-items:center;padding:20px;overflow:auto;background:radial-gradient(ellipse at 50% 40%,#3a3129,#14120f 75%)}
#auth form{width:100%;max-width:340px;display:flex;flex-direction:column;gap:10px;background:var(--side);border:1px solid var(--line);border-radius:14px;padding:26px}
#auth h2{font:600 26px Fraunces,Georgia,serif}
#auth p{color:var(--muted);font-size:13px}
#auth input{height:40px;padding:0 12px;border-radius:8px;border:1px solid var(--line);background:var(--desk);color:var(--text);font:inherit}
#auth .main{height:42px;border-radius:8px;background:var(--accent);color:#231a08;font-weight:600}
#auth .link{text-decoration:underline;font-size:13px;color:var(--muted)}
#auth [role=alert]{color:#ff9d8a;font-size:13px;min-height:1.2em}
</style>`);
document.body.insertAdjacentHTML('beforeend', `<div id="auth"><form>
<h2>Pagewise</h2><p id="authLead">Loading…</p>
<input id="aName" placeholder="Your name" autocomplete="name" aria-label="Your name" hidden>
<input id="aEmail" type="email" placeholder="Email" autocomplete="email" aria-label="Email" required>
<input id="aPass" type="password" placeholder="Password (at least 6 characters)" aria-label="Password" minlength="6" required>
<div role="alert" id="aErr"></div>
<button class="main" id="aGo" type="submit">Sign in</button>
<button class="link" id="aSwitch" type="button">New here? Create an account</button>
<button class="link" id="aForgot" type="button">Forgot password?</button>
</form></div>`);

if (!window.firebase || !firebase.auth || !firebase.firestore) {
  $('authLead').textContent = 'The sign-in service did not load. Check your internet connection and reload.';
  return;
}
firebase.initializeApp(window.PAGEWISE_FIREBASE);
const auth = firebase.auth(), fs = firebase.firestore();
/* keeps a local copy, so reading works offline and changes are sent when you reconnect */
fs.enablePersistence({ synchronizeTabs: true }).catch(() => {});

let registering = false, uid = null, pendingName = '';
function mode(r) {
  registering = r;
  $('aName').hidden = !r; $('aName').required = r;
  $('aPass').autocomplete = r ? 'new-password' : 'current-password';
  $('aGo').textContent = r ? 'Create account' : 'Sign in';
  $('aSwitch').textContent = r ? 'Already registered? Sign in' : 'New here? Create an account';
  $('aForgot').hidden = r;
  $('authLead').textContent = r ? 'Create your account. Your books and bookmarks are visible only to you.' : 'Sign in to open your bookshelf.';
  $('aErr').textContent = '';
}
const reason = e => ({
  'auth/email-already-in-use': 'That email is already registered. Sign in instead.',
  'auth/invalid-credential': 'Wrong email or password.',
  'auth/wrong-password': 'Wrong email or password.',
  'auth/user-not-found': 'Wrong email or password.',
  'auth/invalid-email': 'That email address is not valid.',
  'auth/weak-password': 'Use a password with at least 6 characters.',
  'auth/too-many-requests': 'Too many attempts. Wait a few minutes and try again.',
  'auth/network-request-failed': 'No internet connection.',
  'auth/operation-not-allowed': 'Email sign-in is not switched on in the Firebase console.'
}[e.code] || e.message);
$('aSwitch').onclick = () => mode(!registering);
$('aForgot').onclick = async () => {
  const email = $('aEmail').value.trim();
  if (!email) { $('aErr').textContent = 'Type your email first.'; return; }
  try { await auth.sendPasswordResetEmail(email); $('aErr').textContent = 'If that account exists, a reset link is on its way.'; }
  catch (e) { $('aErr').textContent = reason(e); }
};
$('auth').querySelector('form').onsubmit = async e => {
  e.preventDefault();
  const email = $('aEmail').value.trim(), pass = $('aPass').value;
  $('aGo').disabled = true; $('aErr').textContent = '';
  try {
    if (registering) {
      pendingName = $('aName').value.trim();
      const { user } = await auth.createUserWithEmailAndPassword(email, pass);
      await user.updateProfile({ displayName: pendingName });
      showAccount(user);
    } else await auth.signInWithEmailAndPassword(email, pass);
  } catch (err) { $('aErr').textContent = reason(err); }
  $('aGo').disabled = false;
};

/* ---------- storage, replaced with the signed-in user's cloud ---------- */
const home = () => fs.collection('users').doc(uid);
const bookRef = id => home().collection('books').doc(id);
const cacheKey = id => uid + ':' + id;
const localPut = (id, data) => db ? tx('files', 'readwrite', s => s.put({ id: cacheKey(id), data })).catch(() => {}) : null;
const localGet = id => db ? tx('files', 'readonly', s => s.get(cacheKey(id))).catch(() => null) : null;

const meta = b => ({ name: b.name, title: b.title, size: b.size, pages: b.pages, last: b.last, added: b.added, thumb: b.thumb, chunks: b.chunks, bookmarks: b.bookmarks || [] });

/* A new book is saved on this device first, so it opens at once. It is copied to the account
   in the background, and the copy starts again next time if the site is closed too early. */
const pending = new Map(), sending = new Set();
const pendingKey = () => 'pagewise.pending.' + uid;
const notePending = () => { try { localStorage.setItem(pendingKey(), JSON.stringify(Object.fromEntries([...pending].map(([id, b]) => [id, meta(b)])))); } catch {} };
function loadPending() {
  try { for (const [id, b] of Object.entries(JSON.parse(localStorage.getItem(pendingKey()) || '{}'))) pending.set(id, { id, ...b }); } catch {}
}
/* a few pieces at a time is much quicker than one after another */
async function inParallel(count, job) {
  let next = 0;
  await Promise.all(Array.from({ length: Math.min(4, count) }, async () => { while (next < count) await job(next++); }));
}
const deleteChunks = (id, count) => { for (let i = 0; i < count; i++) later(bookRef(id).collection('chunks').doc(String(i)).delete()); };
async function upload(id) {
  const b = pending.get(id);
  if (!b || sending.has(id)) return;
  sending.add(id);
  try {
    const file = await localGet(id);
    if (!file) { pending.delete(id); notePending(); return; }
    const bytes = new Uint8Array(file.data);
    await inParallel(b.chunks, async i => {
      if (pending.has(id)) await bookRef(id).collection('chunks').doc(String(i)).set({ data: firebase.firestore.Blob.fromUint8Array(bytes.slice(i * CHUNK, (i + 1) * CHUNK)) });
    });
    if (!pending.has(id)) return deleteChunks(id, b.chunks);     /* removed while it was uploading */
    await bookRef(id).set(meta(books.find(x => x.id === id) || b));   /* written last, so a half-finished upload never shows up */
    pending.delete(id); notePending();
    say(b.title + ' is saved to your account.', 2500);
  } catch (e) {
    say(e.code === 'permission-denied' ? 'Upload refused. Publish firestore.rules in the Firebase console.' : 'Not yet saved to your account. It will try again when you reopen the site.', 8000);
  } finally { sending.delete(id); }
}
addEventListener('online', () => pending.forEach((b, id) => upload(id)));

saveNew = async (b, data) => {
  if (!uid) { say('Sign in before adding books.'); throw Object.assign(new Error('signed out'), { handled: true }); }
  if (data.byteLength > LIMIT) { say(b.name + ' is larger than 10 MB, so it cannot be added.', 6000); throw Object.assign(new Error('too big'), { handled: true }); }
  b.chunks = Math.ceil(data.byteLength / CHUNK); b.bookmarks = [];
  const kept = db ? await tx('files', 'readwrite', s => s.put({ id: cacheKey(b.id), data })).then(() => true, () => false) : false;
  if (!kept) {
    say('This browser could not keep a copy of the book. Free some space and try again.', 8000);
    throw Object.assign(new Error('no local storage'), { handled: true });
  }
  pending.set(b.id, b); notePending();
  setTimeout(() => upload(b.id), 1500);        /* let the book appear first */
};
getFile = async id => {
  const hit = await localGet(id);
  if (hit) return hit;
  const b = books.find(x => x.id === id), parts = [];
  let done = 0;
  await inParallel(b.chunks, async i => {
    const part = await bookRef(id).collection('chunks').doc(String(i)).get();
    parts[i] = part.data().data.toUint8Array();
    say(`Downloading ${b.title}: ${Math.round(++done / b.chunks * 100)}%`, 0);
  });
  const all = new Uint8Array(parts.reduce((n, p) => n + p.length, 0));
  parts.reduce((at, p) => (all.set(p, at), at + p.length), 0);
  await localPut(id, all.buffer);
  return { id, data: all.buffer };
};
/* Firestore queues writes while offline, so these are not awaited */
const later = p => { p.catch(() => say('Could not sync your last change.', 5000)); return Promise.resolve(); };
/* a book still uploading has no record yet; the latest page and bookmarks are written with it */
const change = (b, fields) => pending.has(b.id) ? (notePending(), Promise.resolve()) : later(bookRef(b.id).update(fields));
putMeta = b => change(b, { last: b.last });
saveBookmarks = b => change(b, { bookmarks: b.bookmarks });
removeBook = async id => {
  const b = books.find(x => x.id === id);
  pending.delete(id); notePending();
  later(bookRef(id).delete());
  for (let i = 0; i < (b ? b.chunks : 0); i++) later(bookRef(id).collection('chunks').doc(String(i)).delete());
  if (db) await tx('files', 'readwrite', s => s.delete(cacheKey(id))).catch(() => {});
};

/* highlights: kept after a book is removed, so adding the same PDF again brings them back */
let stopMarks = null;
const unpack = d => Object.fromEntries(Object.entries((d && d.p) || {}).map(([n, v]) => [n, JSON.parse(v)]));
loadMarks = async key => {
  const ref = home().collection('marks').doc(key);
  let first = {};
  try { first = unpack((await ref.get()).data()); } catch {}
  if (stopMarks) stopMarks();
  stopMarks = ref.onSnapshot(snap => {
    if (markKey !== key || stroke || snap.metadata.hasPendingWrites) return;
    marks = unpack(snap.data());
    [L, R].forEach(el => { if (el.base) redraw(el); });
  }, () => {});
  return first;
};
saveMarks = n => later(home().collection('marks').doc(markKey).set({ p: { [n]: JSON.stringify(marks[n] || []) } }, { merge: true }));

/* ---------- after sign-in ---------- */
function showAccount(user) {
  const box = $('account');
  const text = 'Signed in as ' + (user.displayName || pendingName || user.email);
  box.hidden = false;
  if (box.firstChild) { box.firstChild.textContent = text; return; }
  const who = document.createElement('span'); who.textContent = text; box.append(who);
  const out = document.createElement('button'); out.textContent = 'Sign out';
  out.onclick = async () => {
    if (pending.size && !confirm('A book is still being saved to your account. If you sign out now, you will have to add it again. Sign out?')) return;
    pending.clear(); notePending();
    /* leave no copies of this user's books on a shared computer */
    if (db) await tx('files', 'readwrite', s => s.delete(IDBKeyRange.bound(uid + ':', uid + ':\uffff'))).catch(() => {});
    try { localStorage.removeItem('pagewise.gemini'); } catch {}
    await auth.signOut();
  };
  box.append(out);
}
/* books saved in this browser before accounts existed can be copied into the account */
async function offerImport() {
  if (!db) return;
  const old = await tx('books', 'readonly', s => s.getAll()).catch(() => []);
  const missing = old.filter(o => !books.some(b => b.name === o.name && b.size === o.size));
  if (!missing.length) return;
  const b = document.createElement('button');
  b.textContent = `Upload ${missing.length} book(s) saved in this browser`;
  b.onclick = async () => {
    b.remove();
    const files = [];
    for (const o of missing) {
      const f = await tx('files', 'readonly', s => s.get(o.id));
      if (f) files.push(new File([f.data], o.name, { type: 'application/pdf' }));
    }
    addFiles(files);
  };
  $('account').append(b);
}

mode(false);
auth.onAuthStateChanged(async user => {
  if (uid && (!user || user.uid !== uid)) { location.reload(); return; }   /* never mix two users on screen */
  if (!user || uid) return;
  uid = user.uid;
  await dbReady;
  $('auth').hidden = true; showAccount(user);
  $('note').textContent = 'Your books sync to your account.';
  let opened = false, offered = false;
  loadPending(); pending.forEach((b, id) => upload(id));
  home().collection('books').onSnapshot(snap => {
    books = snap.docs.map(d => Object.assign(books.find(b => b.id === d.id) || { id: d.id }, d.data()));
    pending.forEach((b, id) => { if (!books.some(x => x.id === id)) books.push(b); });
    if (cur && !books.some(b => b.id === cur.id)) closeBook();
    renderList(); syncBookmark();
    if (!opened && books.length && !cur) {
      opened = true;
      openBook(books.find(x => x.id === pref('open')) || books[0]);
    }
    if (!offered && (!snap.metadata.fromCache || !navigator.onLine)) { offered = true; offerImport(); }
  }, () => say('Could not load your shelf. Check that firestore.rules is published in the Firebase console.', 0));
});
})();
