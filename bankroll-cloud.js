/* Bankroll accounts + sync (Firebase project cpe-bankroll, free Spark plan).
   Free account: 10 saves. Empire member: 100 saves.
   Empire = a doc at members/<email in lower case>, added by Brett in the Firebase console.
   The 10/100 limit is also enforced by the Firestore security rules, not just this page. */
import { initializeApp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-app.js";
import { getAuth, onAuthStateChanged, GoogleAuthProvider, signInWithPopup, signInWithRedirect, getRedirectResult,
  createUserWithEmailAndPassword, signInWithEmailAndPassword, sendPasswordResetEmail, sendEmailVerification, signOut }
  from "https://www.gstatic.com/firebasejs/11.0.2/firebase-auth.js";
import { getFirestore, doc, getDoc, setDoc, serverTimestamp } from "https://www.gstatic.com/firebasejs/11.0.2/firebase-firestore.js";

const CONFIG = window.BR_FIREBASE_CONFIG || null; /* set in bankroll-config.js */
const PRIVACY = "https://copypasteempire.com/privacy.html";
const C = (window.BRCLOUD = { user: null, member: false, open, signOut: out, push });
if (!CONFIG) { C.open = () => window.BRAPP && BRAPP.toast("Accounts are almost ready. Check back soon."); }

let auth, db, pushT = 0, lastJson = "";
if (CONFIG) {
  const app = initializeApp(CONFIG);
  auth = getAuth(app); db = getFirestore(app);
  getRedirectResult(auth).catch(() => {});
  onAuthStateChanged(auth, async (u) => {
    C.user = u ? { uid: u.uid, email: u.email } : null; C.member = false;
    if (u) {
      try { await u.getIdToken(true); } catch (e) {}
      C.member = await checkMember(u);
      await pull(u);
    }
    window.BRAPP && BRAPP.rerender();
  });
}

async function checkMember(u) {
  if (!u.email || !u.emailVerified) return false;
  try { return (await getDoc(doc(db, "members", u.email.toLowerCase()))).exists(); } catch (e) { return false; }
}

/* On sign-in: merge what's saved on this device with the account, newest first, up to the limit. */
async function pull(u) {
  const ref = doc(db, "libraries", u.uid);
  let remote = [];
  try { const snap = await getDoc(ref); if (snap.exists()) remote = snap.data().items || []; } catch (e) { return; }
  const local = (window.BRAPP && BRAPP.get()) || [];
  const seen = new Set(), merged = [];
  remote.concat(local).forEach((x) => { if (x && x.id && !seen.has(x.id)) { seen.add(x.id); merged.push(x); } });
  const max = C.member ? 100 : 10;
  const kept = merged.slice(0, Math.max(max, remote.length));
  if (merged.length > kept.length) BRAPP.toast("Your account kept " + kept.length + ". Join the Empire to save up to 100.");
  lastJson = JSON.stringify(remote);
  BRAPP.set(kept); /* calls render, and save() below pushes it */
  push(kept, true);
}

function push(items, now) {
  if (!C.user || !db) return;
  clearTimeout(pushT);
  pushT = setTimeout(async () => {
    const clean = (items || []).map((x) => ({ id: String(x.id), headline: String(x.headline || "").slice(0, 300),
      source: String(x.source || "").slice(0, 80), url: String(x.url || "").slice(0, 500), date: String(x.date || "").slice(0, 10) }));
    const j = JSON.stringify(clean); if (j === lastJson) return;
    try { await setDoc(doc(db, "libraries", C.user.uid), { email: C.user.email || "", items: clean, updated: serverTimestamp() }, { merge: true }); lastJson = j; }
    catch (e) { BRAPP.toast("Couldn't sync that save. Check your connection."); }
  }, now ? 0 : 400);
}

async function saveOptIn(u, yes) {
  if (!yes || !u.email) return;
  try { await setDoc(doc(db, "optins", u.uid), { email: u.email, at: serverTimestamp(), source: "bankroll" }); } catch (e) {}
}

function out() { if (auth) signOut(auth).then(() => BRAPP.toast("Signed out. Your saves stay in your account.")); }

/* ===== sign-up / sign-in sheet ===== */
function open(mode) {
  if (!CONFIG) return C.open();
  const up = mode !== "signin";
  const el = document.createElement("div"); el.className = "sheet"; el.setAttribute("role", "dialog"); el.setAttribute("aria-modal", "true");
  el.innerHTML = `<div class="pane"><button class="x" aria-label="Close">&times;</button>
    <h3>${up ? "Join the movement" : "Welcome back"}</h3>
    <p class="sub">${up ? "Free account: keep up to 10 saves on your phone and computer. Empire members keep 100." : "Sign in to see your saves on this device."}</p>
    <button class="gbtn" data-g><svg width="18" height="18" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9 3.5l6.7-6.7C35.6 2.4 30.2 0 24 0 14.6 0 6.6 5.4 2.6 13.2l7.8 6C12.3 13.6 17.6 9.5 24 9.5z"/><path fill="#4285F4" d="M46.1 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.4c-.5 2.9-2.2 5.3-4.6 6.9l7.4 5.8c4.3-4 6.9-9.9 6.9-17.2z"/><path fill="#FBBC05" d="M10.4 28.8c-.5-1.4-.8-3-.8-4.8s.3-3.3.8-4.8l-7.8-6C.9 16.6 0 20.2 0 24s.9 7.4 2.6 10.8l7.8-6z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.4-5.8c-2.1 1.4-4.8 2.3-8.5 2.3-6.4 0-11.7-4.1-13.6-9.8l-7.8 6C6.6 42.6 14.6 48 24 48z"/></svg>Continue with Google</button>
    <div class="or">or use email</div>
    <form novalidate><input type="email" name="email" placeholder="Email" autocomplete="email" required>
    <input type="password" name="pw" placeholder="${up ? "Create a password (8+ characters)" : "Password"}" autocomplete="${up ? "new-password" : "current-password"}" required minlength="8">
    ${up ? `<label class="opt"><input type="checkbox" name="optin"> <span>Add me to the Copy Paste Empire email list: free prompts, tools and news. Unsubscribe anytime.</span></label>` : ""}
    <button class="go" type="submit">${up ? "Create free account" : "Sign in"}</button><div class="err" aria-live="polite"></div></form>
    <div class="links"><button data-sw>${up ? "I have an account" : "Create a free account"}</button>${up ? "" : "<button data-reset>Forgot password?</button>"}<a href="${PRIVACY}" target="_blank" rel="noopener">Privacy</a></div></div>`;
  document.body.appendChild(el);
  const f = el.querySelector("form"), err = el.querySelector(".err");
  const close = () => el.remove();
  const optIn = () => !!(f.optin && f.optin.checked);
  const done = async (cred, isNew) => { await saveOptIn(cred.user, optIn()); close(); BRAPP.toast(isNew ? "You're in. Welcome to the movement." : "Signed in. Your library is synced."); };
  el.addEventListener("click", (e) => { if (e.target === el || e.target.closest(".x")) close(); });
  el.querySelector("[data-sw]").onclick = () => { close(); open(up ? "signin" : "signup"); };
  const rs = el.querySelector("[data-reset]");
  if (rs) rs.onclick = async () => { const em = f.email.value.trim(); if (!em) { err.textContent = "Type your email first."; return; }
    try { await sendPasswordResetEmail(auth, em); err.style.color = "var(--green)"; err.textContent = "Check your email for a reset link."; } catch (e) { err.textContent = msg(e); } };
  el.querySelector("[data-g]").onclick = async () => {
    const p = new GoogleAuthProvider(); p.setCustomParameters({ prompt: "select_account" });
    try { const c = await signInWithPopup(auth, p); await done(c, !!(c._tokenResponse && c._tokenResponse.isNewUser)); }
    catch (e) { if (e.code === "auth/popup-blocked" || e.code === "auth/operation-not-supported-in-this-environment") signInWithRedirect(auth, p); else if (e.code !== "auth/popup-closed-by-user" && e.code !== "auth/cancelled-popup-request") err.textContent = msg(e); }
  };
  f.onsubmit = async (e) => {
    e.preventDefault(); err.style.color = ""; err.textContent = "";
    const em = f.email.value.trim(), pw = f.pw.value;
    if (!em || !pw) { err.textContent = "Email and password, please."; return; }
    const b = f.querySelector(".go"); b.disabled = true;
    try {
      if (up) { const c = await createUserWithEmailAndPassword(auth, em, pw); try { await sendEmailVerification(c.user); } catch (x) {} await done(c, true); }
      else { const c = await signInWithEmailAndPassword(auth, em, pw); await done(c, false); }
    } catch (x) { err.textContent = msg(x); b.disabled = false; }
  };
  setTimeout(() => f.email.focus(), 50);
}

function msg(e) {
  const m = {
    "auth/email-already-in-use": "That email already has an account. Tap \"I have an account\".",
    "auth/invalid-email": "That email doesn't look right.",
    "auth/weak-password": "Use at least 8 characters.",
    "auth/invalid-credential": "Email or password didn't match.",
    "auth/wrong-password": "Email or password didn't match.",
    "auth/user-not-found": "No account with that email yet.",
    "auth/too-many-requests": "Too many tries. Wait a minute and try again.",
    "auth/network-request-failed": "No connection. Try again."
  };
  return m[e && e.code] || "Something went wrong. Try again.";
}
