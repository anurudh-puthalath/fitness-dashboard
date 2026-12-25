// Google sign-in and reading the Fitness log Sheet. Read-only: nothing here can change the Sheet.
// Google's access token lasts about an hour. It is kept in this browser so reopening the page within
// that hour just works; after that, a tap on "Sign in" gets a new one (browsers allow Google's window
// only from a tap).
import { CLIENT_ID } from './config.js';

const SCOPE = 'https://www.googleapis.com/auth/spreadsheets.readonly';
const TABS = ['Days', 'Meals', 'Lifts', 'Activities', 'Settings'];
const store = {
  get(k) { try { return localStorage.getItem(k) || ''; } catch (e) { return ''; } },
  set(k, v) { try { v ? localStorage.setItem(k, v) : localStorage.removeItem(k); } catch (e) {} },
};
let [token, expires] = [store.get('fit-token'), +store.get('fit-until')];
function keep(t, until) { token = t; expires = until; store.set('fit-token', t); store.set('fit-until', until ? String(until) : ''); }

export class SheetError extends Error { constructor(kind, message) { super(message); this.kind = kind; } }
export const signedIn = () => !!token && Date.now() < expires;
export const sheetId = () => store.get('fit-sheet');
export const setSheetId = id => store.set('fit-sheet', id);

export function sheetIdFrom(link) {
  const m = /\/spreadsheets\/(?:u\/\d+\/)?d\/([\w-]{20,})/.exec(link) || /^\s*([\w-]{30,})\s*$/.exec(link);
  return m ? m[1] : '';
}

async function rememberWho() {
  try {
    const r = await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: 'Bearer ' + token } });
    if (r.ok) store.set('fit-who', (await r.json()).sub);
  } catch (e) {} // only a shortcut: without it Google asks which account
}

let loading;
export function loadGoogle() {
  return loading ||= new Promise((ok, no) => {
    const s = document.createElement('script');
    s.src = 'https://accounts.google.com/gsi/client';
    s.onload = ok;
    s.onerror = () => { loading = null; s.remove(); no(new SheetError('offline', "Google sign-in didn't load. Check your connection or ad blocker, then try again.")); };
    document.head.append(s);
  });
}

// Call straight from a tap, with Google's script already loaded (loadGoogle), or the browser
// blocks Google's window. selectAccount: show Google's account chooser (wrong account signed in).
export function signIn({ selectAccount = false } = {}) {
  return new Promise((ok, no) => {
    google.accounts.oauth2.initTokenClient({
      client_id: CLIENT_ID, scope: 'openid ' + SCOPE, include_granted_scopes: false,
      login_hint: selectAccount ? undefined : store.get('fit-who') || undefined,
      callback: r => {
        if (r.error) return no(new SheetError('denied', 'Google sign-in was refused: ' + r.error));
        if (!google.accounts.oauth2.hasGrantedAllScopes(r, SCOPE)) return no(new SheetError('denied', 'Tick the Google Sheets box when you sign in, so the page can read your log.'));
        keep(r.access_token, Date.now() + (r.expires_in - 60) * 1000); rememberWho(); ok();
      },
      error_callback: e => no(new SheetError(e.type === 'popup_failed_to_open' ? 'blocked' : 'denied', e.type === 'popup_failed_to_open' ? 'Your browser blocked the Google window. Allow pop-ups for this page and try again.' : 'The Google window closed before you finished signing in.')),
    }).requestAccessToken({ prompt: selectAccount ? 'select_account' : '' });
  });
}

// Forgets the token on this device. It does not revoke it at Google: the sign-in client is shared
// with the expense dashboard, and a revoke would sign that out too. The token lapses within the hour.
export function signOut() {
  keep('', 0); store.set('fit-who', '');
}

async function get(path) {
  let r;
  try { r = await fetch('https://sheets.googleapis.com/v4/spreadsheets/' + path, { headers: { Authorization: 'Bearer ' + token } }); }
  catch (e) { throw new SheetError('offline', "Couldn't reach Google Sheets. Check your connection and try again."); }
  if (r.ok) return r.json();
  if (r.status === 401) { keep('', 0); throw new SheetError('expired', 'Your sign-in ran out. Sign in again.'); }
  if (r.status === 404) throw new SheetError('sheet', "That Sheet wasn't found. Check the link.");
  if (r.status === 403) {
    const m = await r.json().catch(() => null);
    throw /disabled|has not been used/i.test(m?.error?.message || '')
      ? new SheetError('setup', 'The Google Sheets API is not switched on for this project in Google Cloud.')
      : new SheetError('sheet', "This Google account can't open that Sheet. Sign in with the account that owns it.");
  }
  throw new SheetError('other', `Google Sheets answered with an error (${r.status}). Try again in a minute.`);
}

// A date typed into a cell can come back as a serial number (days since 30 Dec 1899).
export const fromSerial = n => new Date(Date.UTC(1899, 11, 30) + Math.floor(n) * 86400000).toISOString().slice(0, 10);

// { Days, Meals, Lifts, Activities, Settings } → rows (header first), for lib/sheetRows.js.
export async function read(id) {
  const meta = await get(`${id}?fields=sheets.properties.title`);
  const have = new Set(meta.sheets.map(s => s.properties.title));
  if (!have.has('Days')) throw new SheetError('sheet', 'That Sheet has no Days tab, so it is not your Fitness log.');
  const tabs = TABS.filter(t => have.has(t));
  const q = tabs.map(t => 'ranges=' + encodeURIComponent(`${t}!A:P`)).join('&');
  const j = await get(`${id}/values:batchGet?${q}&valueRenderOption=UNFORMATTED_VALUE&dateTimeRenderOption=SERIAL_NUMBER`);
  const out = {};
  tabs.forEach((t, i) => {
    const rows = j.valueRanges[i].values || [];
    out[t] = t === 'Settings' ? rows : rows.map((r, k) => (k && typeof r[0] === 'number' ? [fromSerial(r[0]), ...r.slice(1)] : r));
  });
  return out;
}
