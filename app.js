'use strict';
/* =========================================================
   Nethub – Private Media Hub · Version 1.0
   Lokal, ohne Tracking. Daten in IndexedDB (optional AES-GCM).
   ========================================================= */
const VERSION = '1.0.0';
const $ = s => document.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const uid = () => Math.random().toString(36).slice(2, 9) + Date.now().toString(36).slice(-5);
const now = () => Date.now();
const DAY = 864e5;
const fmtT = s => { s = Math.max(0, Math.floor(s || 0)); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(x).padStart(2, '0'); };
const parseT = str => { if (str == null || str === '') return 0; if (typeof str === 'number') return str; const p = String(str).trim().split(':').map(Number); if (p.some(isNaN)) return 0; return p.reduce((a, b) => a * 60 + b, 0); };
const fmtD = t => t ? new Date(t).toLocaleDateString('de-CH', { day: '2-digit', month: 'short', year: 'numeric' }) : '–';
const ago = t => { if (!t) return 'nie'; const d = (now() - t) / 1000; if (d < 60) return 'gerade eben'; if (d < 3600) return 'vor ' + Math.floor(d / 60) + ' Min.'; if (d < 86400) return 'vor ' + Math.floor(d / 3600) + ' Std.'; if (d < 86400 * 7) return 'vor ' + Math.floor(d / 86400) + ' T.'; return fmtD(t); };
const splitTags = s => Array.isArray(s) ? s : String(s || '').split(',').map(x => x.trim()).filter(Boolean);
const uniq = a => [...new Set(a)];
const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return u || ''; } };
const isWide = () => innerWidth >= 1024;
const isTablet = () => innerWidth >= 768;
const norm = s => String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
const debounce = (fn, ms) => { let t; return (...a) => { clearTimeout(t); t = setTimeout(() => fn(...a), ms); }; };

/* ---------- Icons (Lucide-Stil) ---------- */
const IC = {
  home: '<path d="m3 9.5 9-7 9 7V20a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 22V12h6v10"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z"/>',
  film: '<rect x="2" y="2" width="20" height="20" rx="2.5"/><path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75"/>',
  layers: '<path d="m12 2 10 5-10 5L2 7z"/><path d="m2 17 10 5 10-5M2 12l10 5 10-5"/>',
  settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  heart: '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>',
  star: '<path d="m12 2 3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
  play: '<path d="M7 4.5v15a1 1 0 0 0 1.5.86l12.5-7.5a1 1 0 0 0 0-1.72L8.5 3.64A1 1 0 0 0 7 4.5z" fill="currentColor"/>',
  pause: '<rect x="6" y="4" width="4" height="16" rx="1.2" fill="currentColor"/><rect x="14" y="4" width="4" height="16" rx="1.2" fill="currentColor"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  left: '<path d="m15 18-6-6 6-6"/>',
  right: '<path d="m9 18 6-6-6-6"/>',
  down: '<path d="m6 9 6 6 6-6"/>',
  up: '<path d="m18 15-6-6-6 6"/>',
  reload: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  back10: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>',
  fwd10: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  lock: '<rect x="3" y="11" width="18" height="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1.5"/><rect x="14" y="3" width="7" height="7" rx="1.5"/><rect x="3" y="14" width="7" height="7" rx="1.5"/><rect x="14" y="14" width="7" height="7" rx="1.5"/>',
  list: '<path d="M8 6h13M8 12h13M8 18h13M3 6h.01M3 12h.01M3 18h.01"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
  edit: '<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4z"/>',
  filter: '<path d="M22 3H2l8 9.46V19l4 2v-8.54z"/>',
  ext: '<path d="M15 3h6v6M10 14 21 3M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>',
  bookmark: '<path d="m19 21-7-4-7 4V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
  monitor: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  max: '<path d="M8 3H5a2 2 0 0 0-2 2v3M21 8V5a2 2 0 0 0-2-2h-3M3 16v3a2 2 0 0 0 2 2h3M16 21h3a2 2 0 0 0 2-2v-3"/>',
  min: '<path d="M8 3v3a2 2 0 0 1-2 2H3M21 8h-3a2 2 0 0 1-2-2V3M3 16h3a2 2 0 0 1 2 2v3M16 21v-3a2 2 0 0 1 2-2h3"/>',
  vol: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.5 8.5a5 5 0 0 1 0 7M19 5a10 10 0 0 1 0 14"/>',
  mute: '<path d="M11 5 6 9H2v6h4l5 4z"/><path d="m22 9-6 6M16 9l6 6"/>',
  repeat: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/>',
  repeat1: '<path d="m17 2 4 4-4 4"/><path d="M3 11v-1a4 4 0 0 1 4-4h14M7 22l-4-4 4-4"/><path d="M21 13v1a4 4 0 0 1-4 4H3"/><path d="M11 10h1v4"/>',
  shuffle: '<path d="M2 18h1.4c1.3 0 2.5-.6 3.3-1.7l6.1-8.6c.7-1.1 2-1.7 3.3-1.7H22"/><path d="m18 2 4 4-4 4M2 6h1.9c1.5 0 2.9.9 3.6 2.2M22 18h-5.9c-1.3 0-2.6-.7-3.3-1.8l-.5-.8"/><path d="m18 14 4 4-4 4"/>',
  pip: '<rect x="2" y="4" width="20" height="16" rx="2"/><rect x="12" y="11" width="8" height="6" rx="1"/>',
  cc: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M10 10.5a2 2 0 1 0 0 3M17 10.5a2 2 0 1 0 0 3"/>',
  flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M17 8l-5-5-5 5M12 3v12"/>',
  download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
  more: '<circle cx="12" cy="12" r="1.2"/><circle cx="19" cy="12" r="1.2"/><circle cx="5" cy="12" r="1.2"/>',
  sort: '<path d="m3 16 4 4 4-4M7 20V4M21 8l-4-4-4 4M17 4v16"/>',
  folder: '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  folderPlus: '<path d="M12 10v6M9 13h6"/><path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  eyeoff: '<path d="M9.88 9.88a3 3 0 1 0 4.24 4.24M10.73 5.08A10.4 10.4 0 0 1 12 5c7 0 10 7 10 7a13 13 0 0 1-1.67 2.68M6.61 6.61A13.5 13.5 0 0 0 2 12s3 7 10 7a9.7 9.7 0 0 0 5.39-1.61M2 2l20 20"/>',
  prev: '<path d="M19 20 9 12l10-8zM5 19V5"/>',
  next: '<path d="m5 4 10 8-10 8zM19 5v14"/>',
  sparkles: '<path d="M12 3l1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9zM19 3v4M21 5h-4M5 17v4M7 19H3"/>',
  finger: '<path d="M12 10a2 2 0 0 0-2 2c0 1.02-.1 2.51-.26 4M14 13.12c0 2.38 0 6.38-1 8.88M17.29 21.02c.12-.6.43-2.3.5-3.02M2 12a10 10 0 0 1 18-6M2 16h.01M21.8 16c.2-2 .13-5.35 0-6M5 19.5C5.5 18 6 15 6 12a6 6 0 0 1 .34-2M8.65 22c.21-.66.45-1.32.57-2M9 6.8a6 6 0 0 1 9 5.2v2"/>',
  tag: '<path d="M12.6 2.6A2 2 0 0 0 11.2 2H4a2 2 0 0 0-2 2v7.2a2 2 0 0 0 .6 1.4l8.7 8.7a2.4 2.4 0 0 0 3.4 0l6.6-6.6a2.4 2.4 0 0 0 0-3.4z"/><circle cx="7.5" cy="7.5" r=".6"/>',
  note: '<path d="M14.5 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7.5z"/><path d="M14 2v6h6M16 13H8M16 17H8M10 9H8"/>',
  copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  tabs: '<rect x="3" y="7" width="14" height="14" rx="2"/><path d="M7 3h12a2 2 0 0 1 2 2v12"/>',
  user: '<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  queue: '<path d="M3 6h13M3 12h13M3 18h9M17 15l5 3-5 3z"/>',
  play2: '<polygon points="6 3 20 12 6 21 6 3"/>',
  db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0"/>',
  key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>',
  zoom: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3M11 8v6M8 11h6"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  save: '<path d="M19 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h11l5 5v11a2 2 0 0 1-2 2z"/><path d="M17 21v-8H7v8M7 3v5h8"/>',
};
const ic = (n, s = 20, extra = '') => `<svg class="i" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" ${extra}>${IC[n] || ''}</svg>`;

/* ---------- neutrale Ersatz-Grafiken (wenn kein eigenes Bild vorhanden) ---------- */
const PAL = [['#7c3aed','#db2777'],['#4f46e5','#06b6d4'],['#9333ea','#f59e0b'],['#0ea5e9','#8b5cf6'],['#be185d','#7c3aed'],['#059669','#3b82f6'],['#f43f5e','#f97316'],['#6366f1','#a855f7'],['#0f766e','#a3e635'],['#1d4ed8','#f472b6']];
const hash = s => { let h = 2166136261; for (const c of String(s)) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return Math.abs(h); };
const artCache = new Map();
function art(seed, w = 640, h = 360, label = '') {
  const k = seed + '|' + w + '|' + h + '|' + label;
  if (artCache.has(k)) return artCache.get(k);
  const [a, b] = PAL[hash(seed) % PAL.length]; const r = hash(seed + '#');
  const cx = 15 + r % 70, cy = 15 + (r >> 4) % 70, cx2 = 15 + (r >> 8) % 70, cy2 = 15 + (r >> 12) % 70;
  const ang = r % 360;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="g" gradientTransform="rotate(${ang} .5 .5)"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient><radialGradient id="r"><stop offset="0" stop-color="#fff" stop-opacity=".42"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient><radialGradient id="d"><stop offset="0" stop-color="#000" stop-opacity=".35"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs><rect width="100%" height="100%" fill="url(#g)"/><circle cx="${cx}%" cy="${cy}%" r="${Math.max(w, h) * .55}" fill="url(#r)"/><circle cx="${cx2}%" cy="${cy2}%" r="${Math.max(w, h) * .45}" fill="url(#d)"/>${label ? `<text x="50%" y="53%" text-anchor="middle" dominant-baseline="middle" font-family="-apple-system,Helvetica,Arial,sans-serif" font-weight="700" font-size="${Math.min(w, h) * .38}" fill="#fff" fill-opacity=".95">${esc(label)}</text>` : ''}</svg>`;
  const u = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  artCache.set(k, u); return u;
}
const initials = n => String(n || '?').split(/\s+/).filter(Boolean).slice(0, 2).map(w => w[0].toUpperCase()).join('');

/* ---------- IndexedDB ---------- */
const DB = {
  db: null,
  open() { return new Promise((res, rej) => { const r = indexedDB.open('nethub', 1); r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('kv'); d.createObjectStore('files'); }; r.onsuccess = () => { this.db = r.result; res(); }; r.onerror = () => rej(r.error); }); },
  tx(st, mode, fn) { return new Promise((res, rej) => { const t = this.db.transaction(st, mode); const q = fn(t.objectStore(st)); t.oncomplete = () => res(q && q.result); t.onerror = () => rej(t.error); }); },
  get(st, k) { return this.tx(st, 'readonly', s => s.get(k)); },
  put(st, k, v) { return this.tx(st, 'readwrite', s => s.put(v, k)); },
  del(st, k) { return this.tx(st, 'readwrite', s => s.delete(k)); },
  keys(st) { return this.tx(st, 'readonly', s => s.getAllKeys()); },
  clear(st) { return this.tx(st, 'readwrite', s => s.clear()); },
};

/* ---------- Krypto (AES-GCM, PBKDF2) ---------- */
const TE = new TextEncoder(), TD = new TextDecoder();
const b64 = buf => { const u = new Uint8Array(buf); let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode.apply(null, u.subarray(i, i + 0x8000)); return btoa(s); };
const ub64 = s => Uint8Array.from(atob(s), c => c.charCodeAt(0));
async function deriveKey(pw, salt) {
  const base = await crypto.subtle.importKey('raw', TE.encode(pw), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 210000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
async function encJSON(key, obj) { const iv = crypto.getRandomValues(new Uint8Array(12)); const ct = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, TE.encode(JSON.stringify(obj))); return { iv: b64(iv), ct: b64(ct) }; }
async function decJSON(key, p) { const pt = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: ub64(p.iv) }, key, ub64(p.ct)); return JSON.parse(TD.decode(pt)); }

/* ---------- Zustand ---------- */
let S = null;          // App-Daten
let META = {};         // unverschlüsselte Metadaten (Altersbestätigung, PIN-Salt …)
let KEY = null;        // AES-Schlüssel im Speicher (nur entsperrt)
const FILES = new Map(); // fileId -> objectURL
const UI = {
  view: 'home', libTab: 'videos', libMode: 'grid', libSort: 'added', libQ: '', folder: '',
  f: { fav: false, minRating: 0, cat: '', tag: '', perf: '', status: '' },
  gf: { fav: false, album: '', perf: '', tag: '' },
  select: false, sel: new Set(),
  perfId: null, perfTab: 'overview', perfQ: '', perfSort: 'name', perfFav: false,
  colId: null, colFilter: 'all',
};

const HOME_SECTIONS = {
  continue: 'Weiterschauen', recent: 'Zuletzt angesehen', favSites: 'Lieblingswebseiten', saved: 'Gespeicherte Videos',
  favPerf: 'Lieblingsdarstellerinnen', collections: 'Persönliche Sammlungen', playlists: 'Wiedergabelisten', quick: 'Schnellzugriff',
  newest: 'Neu hinzugefügt', topRated: 'Top bewertet',
};

const save = debounce(async () => {
  if (!S) return;
  try {
    const payload = KEY ? { enc: await encJSON(KEY, S) } : { plain: S };
    await DB.put('kv', 'main', payload);
  } catch (e) { console.error('save', e); toast('Speichern fehlgeschlagen', 'x'); }
}, 350);
const saveMeta = () => DB.put('kv', 'meta', META);
function commit() { save(); render(); refreshSheet(); }

/* ---------- Toast ---------- */
let toastT;
function toast(msg, icon = 'check') { const t = $('#toast'); t.innerHTML = ic(icon, 16) + esc(msg); t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2200); }

/* ---------- Lookups ---------- */
const V = id => S.videos.find(x => x.id === id);
const P = id => S.performers.find(x => x.id === id);
const IM = id => S.images.find(x => x.id === id);
const SI = id => S.sites.find(x => x.id === id);
const C = id => S.collections.find(x => x.id === id);
const mediaSrc = m => m.fileId ? FILES.get(m.fileId) : (m.src || '');
const thumbOf = v => v.thumb || art(v.id, 640, 360);
const imgSrc = i => (i.fileId && FILES.get(i.fileId)) || i.src || art(i.id, 600, 600);
const avatarOf = p => p.avatar || art(p.id + 'a', 300, 300, initials(p.name));
const coverOf = p => p.cover || art(p.id + 'c', 1200, 500);
const perfNames = v => (v.performers || []).map(id => P(id)?.name).filter(Boolean).join(', ');
const pct = v => v.duration ? Math.min(100, (v.progress || 0) / v.duration * 100) : 0;
const allTags = () => uniq([...S.videos, ...S.images, ...S.performers].flatMap(x => x.tags || [])).sort((a, b) => a.localeCompare(b));
const allCats = () => uniq(S.videos.flatMap(v => v.categories || [])).sort();
const siteColor = s => PAL[hash(s.url) % PAL.length];
const isDirectVideo = u => /\.(mp4|webm|m4v|mov|ogv|ogg|m3u8)(\?|#|$)/i.test(u || '') || /^blob:|^data:video/.test(u || '');
/* Videoplattformen: Seiten-URL -> einbettbarer Player */
function embedUrl(u) {
  let m;
  try {
    const x = new URL(u), h = x.hostname.replace(/^(www\.|m\.)/, '');
    if (h === 'youtube.com' && x.pathname === '/watch' && (m = x.searchParams.get('v'))) return 'https://www.youtube-nocookie.com/embed/' + m + (x.searchParams.get('t') ? '?start=' + parseInt(x.searchParams.get('t')) : '');
    if (h === 'youtube.com' && (m = x.pathname.match(/^\/(shorts|live)\/([\w-]+)/))) return 'https://www.youtube-nocookie.com/embed/' + m[2];
    if (h === 'youtu.be' && (m = x.pathname.match(/^\/([\w-]+)/))) return 'https://www.youtube-nocookie.com/embed/' + m[1];
    if (h === 'vimeo.com' && (m = x.pathname.match(/^\/(\d+)/))) return 'https://player.vimeo.com/video/' + m[1];
    if (h === 'dailymotion.com' && (m = x.pathname.match(/^\/video\/([\w]+)/))) return 'https://www.dailymotion.com/embed/video/' + m[1];
    if (h === 'dai.ly' && (m = x.pathname.match(/^\/([\w]+)/))) return 'https://www.dailymotion.com/embed/video/' + m[1];
  } catch { }
  return '';
}
/* Seiten, die nachweislich keine Einbettung (X-Frame-Options / CSP frame-ancestors) erlauben */
const FRAME_BLOCKED = ['google.', 'youtube.com', 'facebook.com', 'instagram.com', 'x.com', 'twitter.com', 'reddit.com', 'tiktok.com', 'github.com', 'linkedin.com', 'amazon.', 'netflix.com', 'paypal.com', 'twitch.tv', 'pinterest.', 'discord.com', 'whatsapp.com', 'spotify.com', 'duckduckgo.com', 'chatgpt.com', 'apple.com', 'icloud.com', 'microsoft.com', 'live.com', 'onlyfans.com'];
function frameBlocked(u) {
  if (!u || embedUrl(u)) return false;
  let h; try { const x = new URL(u); h = x.hostname.replace(/^www\./, ''); if (/^(www\.)?google\./.test(x.hostname) && x.searchParams.get('igu') === '1') return false; } catch { return false; }
  if ((S?.settings?.frameOk || []).includes(h)) return false;
  if ((S?.settings?.extHosts || []).includes(h)) return true;
  return FRAME_BLOCKED.some(b => b.endsWith('.') ? (h.startsWith(b) || h.includes('.' + b)) : (h === b || h.endsWith('.' + b)));
}
const starStr = n => '★'.repeat(n || 0) + '☆'.repeat(5 - (n || 0));

function colItems(c) {
  if (c.smart) return smartItems(c.smart);
  let items = (c.items || []).filter(it => resolveItem(it));
  const s = c.sort || 'manual';
  if (s === 'title') items = [...items].sort((a, b) => itemTitle(a).localeCompare(itemTitle(b)));
  if (s === 'added') items = [...items].sort((a, b) => (b.at || 0) - (a.at || 0));
  return items;
}
function smartItems(r) {
  return S.videos.filter(v =>
    (!r.fav || v.fav) && (!r.minRating || (v.rating || 0) >= r.minRating) &&
    (!r.tag || (v.tags || []).includes(r.tag)) && (!r.cat || (v.categories || []).includes(r.cat)) &&
    (!r.perf || (v.performers || []).includes(r.perf)) &&
    (!r.unwatched || !v.lastViewed) && (!r.inProgress || (pct(v) > 0 && pct(v) < 95)) &&
    (!r.days || (now() - v.added) < r.days * DAY)
  ).map(v => ({ kind: 'video', id: v.id }));
}
function resolveItem(it) { return it.kind === 'video' ? V(it.id) : it.kind === 'image' ? IM(it.id) : it.kind === 'performer' ? P(it.id) : it.kind === 'site' ? SI(it.id) : null; }
function itemTitle(it) { const o = resolveItem(it); return o ? (o.title || o.name || '') : ''; }
function itemThumb(it) { const o = resolveItem(it); if (!o) return art('x'); return it.kind === 'video' ? thumbOf(o) : it.kind === 'image' ? imgSrc(o) : it.kind === 'performer' ? avatarOf(o) : art(o.url, 400, 300, (o.title || host(o.url))[0]); }
function colCover(c) { if (c.cover) return c.cover; const its = colItems(c); return its.length ? itemThumb(its[0]) : art(c.id, 600, 450); }
const KIND_DE = { video: 'Video', image: 'Bild', performer: 'Profil', site: 'Webseite' };
const CTYPE_DE = { videos: 'Videos', images: 'Bilder', performers: 'Darstellerinnen', sites: 'Webseiten', links: 'Links', mixed: 'Gemischt', playlist: 'Wiedergabeliste' };
/* ---------- Datenmodell: leerer Start, Migration ---------- */
const SEARCH_ENGINES = [
  ['https://www.google.com/search?igu=1&q=', 'Google', 'Ergebnisse direkt in der App'],
  ['https://www.bing.com/search?q=', 'Bing', ''],
  ['https://www.startpage.com/do/search?q=', 'Startpage', 'Datenschutzfreundlich'],
  ['https://www.ecosia.org/search?q=', 'Ecosia', ''],
  ['https://duckduckgo.com/?q=', 'DuckDuckGo', 'Öffnet extern – erlaubt keine Einbettung'],
];
function emptyData() {
  return {
    v: 2, videos: [], performers: [], images: [], sites: [], collections: [], folders: [],
    history: [], searches: [], savedSearches: [],
    tabs: [{ id: 'tb' + uid(), url: '', title: 'Startseite', stack: [''], pos: 0 }], activeTab: null,
    settings: {
      name: '', historyOn: true, privateDefault: false, autolock: 5, discreet: false, discreetName: 'Notizen',
      home: ['continue', 'recent', 'favSites', 'saved', 'favPerf', 'collections', 'playlists', 'quick', 'newest', 'topRated'].map(id => ({ id, on: !['newest', 'topRated'].includes(id) })),
      searchEngine: SEARCH_ENGINES[0][0], extHosts: [], frameOk: [],
    },
  };
}
/* Entfernt die Beispieldaten des Prototyps (feste IDs wie v1, p3, s2 …). Eigene Einträge haben zufällige IDs und bleiben erhalten. */
function purgePrototypeData(s) {
  const demo = (pfx, n) => new Set(Array.from({ length: n }, (_, i) => pfx + (i + 1)));
  const D = { video: demo('v', 15), performer: demo('p', 8), image: demo('i', 20), site: demo('s', 6) }, DC = demo('c', 6);
  s.videos = (s.videos || []).filter(x => !D.video.has(x.id));
  s.performers = (s.performers || []).filter(x => !D.performer.has(x.id));
  s.images = (s.images || []).filter(x => !D.image.has(x.id));
  s.sites = (s.sites || []).filter(x => !D.site.has(x.id));
  s.collections = (s.collections || []).filter(c => !DC.has(c.id));
  s.collections.forEach(c => c.items = (c.items || []).filter(it => !D[it.kind]?.has(it.id)));
  [...s.videos, ...s.images].forEach(x => x.performers = (x.performers || []).filter(p => !D.performer.has(p)));
  const used = new Set(s.videos.map(v => v.folder).filter(Boolean));
  s.folders = (s.folders || []).filter(f => !['Shootings', 'Shootings/2025', 'Interviews', 'Reisen'].includes(f) || [...used].some(u => u === f || u.startsWith(f + '/')));
  s.searches = (s.searches || []).filter(q => !['Studio', 'Lookbook'].includes(q));
  s.savedSearches = (s.savedSearches || []).filter(q => q.q !== 'Reise');
  s.history = (s.history || []).filter(h => !(h.url === 'https://de.m.wikipedia.org' && h.title === 'Wikipedia'));
  return s;
}
function migrate(s) {
  if (!s.v || s.v < 2) {
    purgePrototypeData(s);
    if (s.settings?.searchEngine === 'https://duckduckgo.com/?q=') s.settings.searchEngine = SEARCH_ENGINES[0][0];
    s.v = 2;
  }
  const d = emptyData();
  for (const k of Object.keys(d)) if (s[k] == null) s[k] = d[k];
  s.settings = s.settings || {};
  for (const k of Object.keys(d.settings)) if (s.settings[k] == null) s.settings[k] = d.settings[k];
  for (const id of Object.keys(HOME_SECTIONS)) if (!s.settings.home.find(h => h.id === id)) s.settings.home.push({ id, on: false });
  if (!Array.isArray(s.tabs) || !s.tabs.length) s.tabs = d.tabs;
  if (!s.tabs.find(t => t.id === s.activeTab)) s.activeTab = s.tabs[0].id;
  return s;
}
/* =================== Navigation =================== */
const NAV = [
  ['home', 'Home', 'home'], ['browser', 'Browser', 'globe'], ['library', 'Bibliothek', 'film'],
  ['performers', 'Darstellerinnen', 'users'], ['collections', 'Sammlungen', 'layers'], ['settings', 'Einstellungen', 'settings'],
];
const NAV_SHORT = { performers: 'Profile', settings: 'Mehr', collections: 'Sammlungen' };
function go(view, opts = {}) {
  if (UI.view !== view) { UI.select = false; UI.sel.clear(); }
  UI.view = view; Object.assign(UI, opts);
  render();
  const v = $('#view'); if (!opts.keepScroll) v.scrollTop = 0;
}
function renderNav() {
  $('#tabbar').innerHTML = NAV.map(([id, l, i]) => `<button class="tb ${UI.view === id ? 'on' : ''}" onclick="go('${id}',{perfId:null,colId:null})">${ic(i, 23)}<span>${NAV_SHORT[id] || l}</span></button>`).join('');
  const favP = S.performers.filter(p => p.fav).slice(0, 8);
  const cols = S.collections.slice(0, 7);
  $('#side').innerHTML = `
    <div class="s-brand"><div class="logo">${ic('layers', 17)}</div>${esc(appName())}</div>
    <button class="s-search" onclick="openSearch()">${ic('search', 16)}Suchen</button>
    ${NAV.map(([id, l, i]) => `<button class="s-item ${UI.view === id ? 'on' : ''}" onclick="go('${id}',{perfId:null,colId:null})">${ic(i, 20)}${l}${id === 'library' ? `<span class="cnt">${S.videos.length}</span>` : id === 'performers' ? `<span class="cnt">${S.performers.length}</span>` : ''}</button>
      ${id === 'library' && UI.view === 'library' ? `<button class="s-item s-sub ${UI.libTab === 'videos' ? 'on' : ''}" onclick="go('library',{libTab:'videos'})">Videos</button><button class="s-item s-sub ${UI.libTab === 'images' ? 'on' : ''}" onclick="go('library',{libTab:'images'})">Bildergalerie</button>` : ''}`).join('')}
    <div class="s-h">Sammlungen</div>
    ${cols.map(c => `<button class="s-item ${UI.view === 'collections' && UI.colId === c.id ? 'on' : ''}" onclick="go('collections',{colId:'${c.id}'})">${ic(c.smart ? 'sparkles' : c.type === 'playlist' ? 'queue' : 'folder', 18)}<span class="ellip">${esc(c.name)}</span><span class="cnt">${colItems(c).length}</span></button>`).join('')}
    <button class="s-item" style="color:var(--accent2)" onclick="editCollection()">${ic('plus', 18)}Neue Sammlung</button>
    ${favP.length ? `<div class="s-h">Favoriten</div><div class="s-av">${favP.map(p => `<img src="${avatarOf(p)}" title="${esc(p.name)}" onclick="openPerformer('${p.id}')" style="cursor:pointer">`).join('')}</div>` : ''}
    <div class="s-foot"><button class="s-item" onclick="lockNow()">${ic('lock', 18)}Sperren</button></div>`;
}
const appName = () => { const d = S ? S.settings.discreet : META.discreet, n = S ? S.settings.discreetName : META.discreetName; return d ? (n || 'Notizen') : 'Nethub'; };

function render() {
  if (!S) return;
  document.title = appName();
  if (META.discreet !== S.settings.discreet || META.discreetName !== S.settings.discreetName) { META.discreet = S.settings.discreet; META.discreetName = S.settings.discreetName; saveMeta(); }
  renderNav();
  const bv = $('#browserView'), v = $('#view');
  if (UI.view === 'browser') { v.classList.add('hidden'); bv.classList.remove('hidden'); renderBrowser(); return; }
  bv.classList.add('hidden'); v.classList.remove('hidden');
  const st = v.scrollTop;
  const fn = { home: viewHome, library: viewLibrary, performers: viewPerformers, collections: viewCollections, settings: viewSettings }[UI.view] || viewHome;
  v.innerHTML = fn();
  v.scrollTop = st;
  const c2 = v.querySelector('.col2'); if (c2 && UI._c2) c2.scrollTop = UI._c2;
}

/* =================== Bausteine =================== */
function vCard(v, opt = {}) {
  const key = 'video:' + v.id, sel = UI.select && UI.sel.has(key), p = pct(v);
  const click = opt.play ? `playVideo('${v.id}')` : `tapItem('video','${v.id}')`;
  return `<div class="vcard ${opt.big ? 'big' : ''} ${sel ? 'sel' : ''}" onclick="${click}">
    <div class="thumb"><img src="${thumbOf(v)}" loading="lazy" alt=""><span class="dur">${fmtT(v.duration)}</span>
      ${v.fav ? `<span class="favb">${ic('heart', 13)}</span>` : ''}${p > 0 ? `<div class="prog"><i style="width:${p}%"></i></div>` : ''}
      ${UI.select ? `<span class="chk">${sel ? ic('check', 14) : ''}</span>` : `<div class="play-ov"><span>${ic('play', 18)}</span></div>`}</div>
    <div class="vmeta"><div class="t">${esc(v.title)}</div><div class="s">${opt.sub ?? (esc(perfNames(v)) || esc(v.source || ''))}</div></div></div>`;
}
function vRow(v) {
  const key = 'video:' + v.id, sel = UI.select && UI.sel.has(key);
  return `<div class="lr ${sel ? 'sel' : ''}" onclick="tapItem('video','${v.id}')">
    ${UI.select ? `<span class="cb ${sel ? 'on' : ''}">${sel ? ic('check', 14) : ''}</span>` : ''}
    <div class="lth" style="position:relative"><img src="${thumbOf(v)}" loading="lazy">${pct(v) > 0 ? `<div class="prog"><i style="width:${pct(v)}%"></i></div>` : ''}</div>
    <div class="lt"><b>${v.fav ? '<span style="color:#ff6b9a">♥</span> ' : ''}${esc(v.title)}</b><span>${esc(perfNames(v) || '—')} · ${fmtT(v.duration)}</span><span class="mini-st">${starStr(v.rating)}</span></div>
    <button class="ib sm tr" onclick="event.stopPropagation();playVideo('${v.id}')">${ic('play', 16)}</button></div>`;
}
function pCard(p) {
  const n = S.videos.filter(v => (v.performers || []).includes(p.id)).length;
  return `<div class="pcard" onclick="openPerformer('${p.id}')"><img src="${avatarOf(p)}" loading="lazy" alt=""><div class="t">${p.fav ? '<span style="color:#ff6b9a">♥</span> ' : ''}${esc(p.name)}</div><div class="s">${n} Videos</div></div>`;
}
function cCard(c) {
  const n = colItems(c).length;
  return `<div class="ccard" onclick="go('collections',{colId:'${c.id}'})"><div class="ccov"><img src="${colCover(c)}" loading="lazy" alt="">
    <span class="badge">${ic(c.smart ? 'sparkles' : c.type === 'playlist' ? 'queue' : 'layers', 12)}${c.smart ? 'Smart' : CTYPE_DE[c.type] || ''}</span>
    <div class="cl"><b>${esc(c.name)}</b><span>${n} ${n === 1 ? 'Element' : 'Elemente'}</span></div></div></div>`;
}
function sCard(s) {
  const [a, b] = siteColor(s);
  return `<div class="scard" onclick="browseTo('${esc(s.url)}')"><div class="sico" style="background:linear-gradient(135deg,${a},${b})">${esc((s.title || host(s.url))[0].toUpperCase())}</div><div class="t">${esc(s.title)}</div></div>`;
}
function tile(i, list) {
  const key = 'image:' + i.id, sel = UI.select && UI.sel.has(key);
  return `<div class="tile ${sel ? 'sel' : ''}" onclick="tapItem('image','${i.id}','${list || ''}')"><img src="${imgSrc(i)}" loading="lazy" alt="">
    ${i.fav ? `<span class="favb" style="transform:scale(.85)">${ic('heart', 12)}</span>` : ''}${UI.select ? `<span class="chk">${sel ? ic('check', 14) : ''}</span>` : ''}</div>`;
}
function stars(val, onset, size = 22) {
  return `<span class="stars">${[1, 2, 3, 4, 5].map(n => `<button class="${n <= (val || 0) ? 'on' : ''}" onclick="event.stopPropagation();${onset}(${n === val ? 0 : n})">${ic('star', size)}</button>`).join('')}</span>`;
}
const sw = (on, fn) => `<button class="sw ${on ? 'on' : ''}" onclick="event.stopPropagation();${fn}"></button>`;
function emptyBox(icon, title, text, btn = '') { return `<div class="empty">${ic(icon, 40)}<b>${title}</b>${text}${btn ? `<div class="sp16"></div>${btn}` : ''}</div>`; }
function header(title, btns = '', sub = '') {
  return `<div class="hdr"><div>${sub ? `<div class="sub">${sub}</div>` : ''}<h1>${title}</h1></div><div class="hbtns">${btns}</div></div>`;
}

/* tap: Auswahlmodus oder Detail */
function tapItem(kind, id, list) {
  if (UI.select) { const k = kind + ':' + id; UI.sel.has(k) ? UI.sel.delete(k) : UI.sel.add(k); render(); return; }
  if (kind === 'video') openVideo(id);
  if (kind === 'image') openLightbox(id, list ? list.split(',') : null);
  if (kind === 'performer') openPerformer(id);
  if (kind === 'site') { const s = SI(id); if (s) browseTo(s.url); }
}

/* =================== HOME =================== */
function viewHome() {
  const name = S.settings.name;
  const h = new Date().getHours();
  const greet = h < 11 ? 'Guten Morgen' : h < 18 ? 'Guten Tag' : 'Guten Abend';
  const cont = S.videos.filter(v => pct(v) > 0 && pct(v) < 95).sort((a, b) => (b.lastViewed || 0) - (a.lastViewed || 0));
  const heroV = cont[0] || S.videos.find(v => v.fav) || S.videos[0];
  let html = header(name ? 'Hallo, ' + esc(name) : 'Home', `<button class="ib" onclick="openSearch()">${ic('search', 19)}</button><button class="ib" onclick="homeCustomize()">${ic('settings', 18)}</button>`, greet);
  if (heroV) html += `<div class="hero fade-in" onclick="playVideo('${heroV.id}')"><img src="${thumbOf(heroV)}" alt=""><div class="hc"><div class="k">${pct(heroV) > 0 && pct(heroV) < 95 ? 'Weiterschauen' : 'Empfohlen'}</div><h3>${esc(heroV.title)}</h3><div class="m">${esc(perfNames(heroV))} · ${fmtT(heroV.duration)}${pct(heroV) > 0 && pct(heroV) < 95 ? ' · noch ' + fmtT(heroV.duration - heroV.progress) : ''}</div>
    <div class="brow"><button class="btn wh" onclick="event.stopPropagation();playVideo('${heroV.id}')">${ic('play', 16)}${pct(heroV) > 0 && pct(heroV) < 95 ? 'Fortsetzen' : 'Abspielen'}</button><button class="btn glass" onclick="event.stopPropagation();openVideo('${heroV.id}')">${ic('info', 16)}Details</button></div></div></div>`;
  if (!S.videos.length && !S.images.length && !S.sites.length && !S.performers.length) html += welcome();
  for (const s of S.settings.home.filter(x => x.on)) html += homeSection(s.id, cont);
  return html + '<div class="sp16"></div>';
}
function welcome() {
  return `<div class="welcome fade-in"><div class="logo">${ic('layers', 26)}</div><h3>Willkommen bei ${esc(appName())}</h3>
    <p>Deine Bibliothek ist noch leer. Alles, was du hinzufügst, bleibt ausschliesslich auf diesem Gerät.</p>
    <div class="qa">
      <button onclick="importFiles('video')">${ic('upload')}Videos importieren</button>
      <button onclick="editVideo()">${ic('link')}Video-Link speichern</button>
      <button onclick="importFiles('image')">${ic('image')}Bilder importieren</button>
      <button onclick="newTab()">${ic('globe')}Browser öffnen</button>
      <button onclick="importBackup()">${ic('download')}Backup wiederherstellen</button>
      <button onclick="${META.pin ? `go('settings')` : 'setupPin(false)'}">${ic('key')}${META.pin ? 'Einstellungen' : 'PIN einrichten'}</button></div></div>`;
}
function sec(title, body, link = '') { return `<section class="sec fade-in"><div class="sec-h"><h2>${title}</h2>${link}</div>${body}</section>`; }
function homeSection(id, cont) {
  const T = HOME_SECTIONS[id];
  switch (id) {
    case 'continue': return cont.length ? sec(T, `<div class="hs">${cont.map(v => vCard(v, { play: true, sub: 'Noch ' + fmtT(v.duration - v.progress) })).join('')}</div>`) : '';
    case 'recent': { const r = S.videos.filter(v => v.lastViewed).sort((a, b) => b.lastViewed - a.lastViewed).slice(0, 12); return r.length ? sec(T, `<div class="hs">${r.map(v => vCard(v, { sub: ago(v.lastViewed) })).join('')}</div>`, `<button class="lnk" onclick="go('library',{libTab:'videos',libSort:'viewed'})">Alle</button>`) : ''; }
    case 'favSites': { const f = S.sites.filter(s => s.fav); return sec(T, f.length ? `<div class="hs">${f.map(sCard).join('')}<div class="scard" onclick="editSite()"><div class="sico" style="background:var(--card2);color:var(--muted)">${ic('plus', 26)}</div><div class="t muted">Hinzufügen</div></div></div>` : emptyBox('globe', 'Keine Lieblingsseiten', 'Markiere Seiten im Browser als Favorit.'), `<button class="lnk" onclick="go('browser')">Browser</button>`); }
    case 'saved': { const f = S.videos.filter(v => v.fav); return f.length ? sec(T, `<div class="hs">${f.map(v => vCard(v)).join('')}</div>`, `<button class="lnk" onclick="UI.f.fav=true;go('library',{libTab:'videos'})">Alle</button>`) : ''; }
    case 'favPerf': { const f = S.performers.filter(p => p.fav); return f.length ? sec(T, `<div class="hs">${f.map(pCard).join('')}</div>`, `<button class="lnk" onclick="go('performers',{perfFav:true})">Alle</button>`) : ''; }
    case 'collections': { const c = S.collections.filter(c => c.type !== 'playlist'); return sec(T, `<div class="hs">${c.map(cCard).join('')}<div class="ccard" onclick="editCollection()"><div class="ccov" style="display:grid;place-items:center;border:1px dashed var(--line2);background:transparent">${ic('plus', 30)}</div></div></div>`, `<button class="lnk" onclick="go('collections')">Alle</button>`); }
    case 'playlists': { const c = S.collections.filter(c => c.type === 'playlist'); return c.length ? sec(T, `<div class="hs">${c.map(cCard).join('')}</div>`) : ''; }
    case 'quick': return sec(T, `<div class="qa">
      <button onclick="importFiles('video')">${ic('upload')}Videos importieren</button>
      <button onclick="editVideo()">${ic('link')}Video-Link speichern</button>
      <button onclick="importFiles('image')">${ic('image')}Bilder importieren</button>
      <button onclick="editPerformer()">${ic('user')}Neues Profil</button>
      <button onclick="editCollection()">${ic('layers')}Neue Sammlung</button>
      <button onclick="newTab()">${ic('globe')}Neuer Tab</button>
      <button onclick="go('library',{libTab:'images'})">${ic('grid')}Bildergalerie</button>
      <button onclick="lockNow()">${ic('lock')}Jetzt sperren</button></div>`);
    case 'newest': if (!S.videos.length) return ''; return sec(T, `<div class="hs">${[...S.videos].sort((a, b) => b.added - a.added).slice(0, 10).map(v => vCard(v)).join('')}</div>`);
    case 'topRated': { const r = S.videos.filter(v => v.rating >= 4).sort((a, b) => b.rating - a.rating).slice(0, 10); return r.length ? sec(T, `<div class="hs">${r.map(v => vCard(v, { sub: starStr(v.rating) })).join('')}</div>`) : ''; }
  }
  return '';
}
function homeCustomize() {
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>Startseite anpassen</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div>
  <div class="sh-b" style="padding:0">
    <div class="list">${S.settings.home.map((h, i) => `<div class="lr" style="cursor:default"><div class="lt"><b>${HOME_SECTIONS[h.id]}</b></div>
      <button class="ib sm tr" ${i === 0 ? 'disabled style="opacity:.25"' : ''} onclick="moveHome(${i},-1)">${ic('up', 18)}</button>
      <button class="ib sm tr" ${i === S.settings.home.length - 1 ? 'disabled style="opacity:.25"' : ''} onclick="moveHome(${i},1)">${ic('down', 18)}</button>
      ${sw(h.on, `toggleHome(${i})`)}</div>`).join('')}</div>
    <div class="lf">Reihenfolge und Sichtbarkeit der Bereiche auf der Startseite.</div>
    <div class="list" style="margin-top:14px"><div class="lr" style="cursor:default"><div class="lt"><b>Begrüssungsname</b></div><input class="inp" style="width:170px;height:36px" value="${esc(S.settings.name)}" placeholder="optional" onchange="S.settings.name=this.value;commit()"></div></div>
  </div>`);
}
function moveHome(i, d) { const a = S.settings.home; [a[i], a[i + d]] = [a[i + d], a[i]]; commit(); }
function toggleHome(i) { S.settings.home[i].on = !S.settings.home[i].on; commit(); }

/* =================== BIBLIOTHEK =================== */
function filteredVideos() {
  const f = UI.f, q = norm(UI.libQ);
  let list = S.videos.filter(v =>
    (!UI.folder || v.folder === UI.folder || (v.folder || '').startsWith(UI.folder + '/')) &&
    (!f.fav || v.fav) && (!f.minRating || (v.rating || 0) >= f.minRating) && (!f.cat || (v.categories || []).includes(f.cat)) &&
    (!f.tag || (v.tags || []).includes(f.tag)) && (!f.perf || (v.performers || []).includes(f.perf)) &&
    (!f.status || (f.status === 'new' ? !v.lastViewed : f.status === 'prog' ? pct(v) > 0 && pct(v) < 95 : pct(v) >= 95)) &&
    (!q || norm([v.title, v.desc, v.source, v.notes, perfNames(v), ...(v.tags || []), ...(v.categories || [])].join(' ')).includes(q)));
  const s = UI.libSort;
  const cmp = { added: (a, b) => b.added - a.added, title: (a, b) => a.title.localeCompare(b.title), rating: (a, b) => (b.rating || 0) - (a.rating || 0), duration: (a, b) => b.duration - a.duration, viewed: (a, b) => (b.lastViewed || 0) - (a.lastViewed || 0) }[s];
  return list.sort(cmp);
}
function filteredImages() {
  const f = UI.gf, q = norm(UI.libQ);
  return S.images.filter(i => (!f.fav || i.fav) && (!f.album || i.album === f.album) && (!f.perf || (i.performers || []).includes(f.perf)) && (!f.tag || (i.tags || []).includes(f.tag)) &&
    (!q || norm([i.title, i.album, ...(i.tags || []), ...(i.performers || []).map(id => P(id)?.name)].join(' ')).includes(q))).sort((a, b) => b.added - a.added);
}
const SORT_DE = { added: 'Hinzugefügt', title: 'Titel', rating: 'Bewertung', duration: 'Dauer', viewed: 'Zuletzt angesehen' };
function viewLibrary() {
  const vid = UI.libTab === 'videos';
  let html = header('Bibliothek', `<button class="ib" onclick="openSearch()">${ic('search', 19)}</button><button class="ib ${UI.select ? 'ac' : ''}" onclick="toggleSelect()">${ic('check', 19)}</button><button class="ib ac" onclick="libAddMenu()">${ic('plus', 20)}</button>`);
  html += `<div class="tbar"><div class="seg"><button class="${vid ? 'on' : ''}" onclick="go('library',{libTab:'videos'})">Videos</button><button class="${!vid ? 'on' : ''}" onclick="go('library',{libTab:'images'})">Bilder</button></div>
    <label class="fld">${ic('search', 16)}<input value="${esc(UI.libQ)}" placeholder="In ${vid ? 'Videos' : 'Bildern'} filtern" oninput="UI.libQ=this.value;libRefresh()"></label>
    ${vid ? `<button class="ib" onclick="sortMenu()" title="Sortieren">${ic('sort', 18)}</button><button class="ib" onclick="UI.libMode=UI.libMode==='grid'?'list':'grid';render()">${ic(UI.libMode === 'grid' ? 'list' : 'grid', 18)}</button>` : ''}
    <button class="ib ${activeFilterCount() ? 'ac' : ''}" onclick="${vid ? 'filterSheet()' : 'galleryFilterSheet()'}">${ic('filter', 17)}</button>
    ${vid ? `<button class="ib" onclick="showDuplicates()" title="Duplikate">${ic('copy', 17)}</button>` : ''}</div>`;
  html += `<div id="libBody">${vid ? libVideosBody() : libImagesBody()}</div>`;
  if (UI.select) html += selBar();
  return html;
}
function libRefresh() { const b = $('#libBody'); if (b) b.innerHTML = UI.libTab === 'videos' ? libVideosBody() : libImagesBody(); }
function activeFilterCount() { const f = UI.libTab === 'videos' ? UI.f : UI.gf; return Object.values(f).filter(Boolean).length; }
function libVideosBody() {
  const f = UI.f;
  // Ordner
  const sub = S.folders.filter(x => UI.folder ? x.startsWith(UI.folder + '/') && !x.slice(UI.folder.length + 1).includes('/') : !x.includes('/'));
  let html = `<div class="chips">${UI.folder ? `<button class="chip" onclick="UI.folder='${esc(UI.folder.split('/').slice(0, -1).join('/'))}';libRefresh()">${ic('left', 14)}Zurück</button><button class="chip on">${ic('folder', 14)}${esc(UI.folder)}</button>` : `<button class="chip on">${ic('folder', 14)}Alle Ordner</button>`}
    ${sub.map(x => `<button class="chip" onclick="UI.folder='${esc(x)}';libRefresh()">${ic('folder', 14)}${esc(x.split('/').pop())} <span class="muted">${S.videos.filter(v => (v.folder || '') === x || (v.folder || '').startsWith(x + '/')).length}</span></button>`).join('')}
    <button class="chip" onclick="newFolder()">${ic('folderPlus', 14)}Ordner</button>
    ${UI.folder ? `<button class="chip" onclick="folderMenu()">${ic('more', 14)}</button>` : ''}</div>`;
  const act = [];
  if (f.fav) act.push(['fav', 'Favoriten']); if (f.minRating) act.push(['minRating', f.minRating + '+ Sterne']); if (f.cat) act.push(['cat', f.cat]);
  if (f.tag) act.push(['tag', '#' + f.tag]); if (f.perf) act.push(['perf', P(f.perf)?.name || '']); if (f.status) act.push(['status', { new: 'Ungesehen', prog: 'Angefangen', done: 'Gesehen' }[f.status]]);
  if (act.length) html += `<div class="chips">${act.map(([k, l]) => `<button class="chip on" onclick="UI.f.${k}=${k === 'fav' ? 'false' : k === 'minRating' ? '0' : "''"};render()">${esc(l)} ${ic('x', 13)}</button>`).join('')}<button class="chip" onclick="resetFilters()">Zurücksetzen</button></div>`;
  const list = filteredVideos();
  html += `<div class="pad muted" style="font-size:13px;margin:-2px 0 10px">${list.length} Videos · sortiert nach ${SORT_DE[UI.libSort]}</div>`;
  if (!list.length) return html + emptyBox('film', 'Keine Videos', 'Passe Filter an oder füge neue Videos hinzu.', `<button class="btn pri" onclick="libAddMenu()">${ic('plus', 16)}Hinzufügen</button>`);
  if (UI.libMode === 'grid') html += `<div class="grid">${list.map(v => vCard(v)).join('')}</div>`;
  else html += `<div class="list">${list.map(vRow).join('')}</div>`;
  return html;
}
function libImagesBody() {
  const albums = uniq(S.images.map(i => i.album).filter(Boolean)).sort();
  let html = `<div class="chips"><button class="chip ${!UI.gf.album ? 'on' : ''}" onclick="UI.gf.album='';libRefresh()">Alle Bilder</button>
    ${albums.map(a => `<button class="chip ${UI.gf.album === a ? 'on' : ''}" onclick="UI.gf.album='${esc(a)}';libRefresh()">${ic('image', 14)}${esc(a)} <span class="muted">${S.images.filter(i => i.album === a).length}</span></button>`).join('')}
    <button class="chip ${UI.gf.fav ? 'on' : ''}" onclick="UI.gf.fav=!UI.gf.fav;libRefresh()">${ic('heart', 14)}Favoriten</button>
    <button class="chip" onclick="newAlbum()">${ic('plus', 14)}Album</button></div>`;
  const list = filteredImages();
  if (UI.gf.perf || UI.gf.tag) html += `<div class="chips">${UI.gf.perf ? `<button class="chip on" onclick="UI.gf.perf='';render()">${esc(P(UI.gf.perf)?.name)} ${ic('x', 13)}</button>` : ''}${UI.gf.tag ? `<button class="chip on" onclick="UI.gf.tag='';render()">#${esc(UI.gf.tag)} ${ic('x', 13)}</button>` : ''}</div>`;
  html += `<div class="pad row between" style="margin:-2px 0 10px"><span class="muted" style="font-size:13px">${list.length} Bilder</span>${list.length ? `<button class="btn sm" onclick="startSlideshow('${list.map(i => i.id).join(',')}')">${ic('play', 14)}Diashow</button>` : ''}</div>`;
  if (!list.length) return html + emptyBox('image', 'Keine Bilder', 'Importiere Bilder oder füge Bild-URLs hinzu.', `<button class="btn pri" onclick="importFiles('image')">${ic('upload', 16)}Importieren</button>`);
  const ids = list.map(i => i.id).join(',');
  return html + `<div class="grid sq">${list.map(i => tile(i, ids)).join('')}</div>`;
}
function resetFilters() { UI.f = { fav: false, minRating: 0, cat: '', tag: '', perf: '', status: '' }; render(); }
function toggleSelect() { UI.select = !UI.select; UI.sel.clear(); render(); }
function selBar() {
  const n = UI.sel.size;
  return `<div class="selbar"><span class="n">${n} ausgewählt</span>
    <button onclick="selAll()">${ic('check', 19)}Alle</button>
    <button onclick="selFav()">${ic('heart', 19)}Favorit</button>
    <button onclick="selToCollection()">${ic('layers', 19)}Sammlung</button>
    ${UI.libTab === 'videos' && UI.view === 'library' ? `<button onclick="selMove()">${ic('folder', 19)}Ordner</button><button onclick="selQueue()">${ic('queue', 19)}Abspielen</button>` : `<button onclick="selAlbum()">${ic('image', 19)}Album</button>`}
    <button class="d" onclick="selDelete()">${ic('trash', 19)}Löschen</button>
    <button onclick="toggleSelect()">${ic('x', 19)}Fertig</button></div>`;
}
function selItems() { return [...UI.sel].map(k => { const [kind, id] = k.split(':'); return { kind, id }; }); }
function selAll() { (UI.libTab === 'videos' ? filteredVideos().map(v => 'video:' + v.id) : filteredImages().map(i => 'image:' + i.id)).forEach(k => UI.sel.add(k)); render(); }
function selFav() { const it = selItems().map(resolveItem).filter(Boolean); if (!it.length) return; const val = !it.every(o => o.fav); it.forEach(o => o.fav = val); toast(val ? 'Zu Favoriten hinzugefügt' : 'Aus Favoriten entfernt', 'heart'); commit(); }
function selToCollection() { const it = selItems(); if (!it.length) return toast('Nichts ausgewählt', 'info'); pickCollection(it); }
async function selMove() { const it = selItems(); if (!it.length) return; const r = await ask({ title: 'In Ordner verschieben', fields: [{ k: 'f', type: 'select', label: 'Ordner', options: [['', '— Kein Ordner —'], ...S.folders.map(f => [f, f])] }] }); if (!r) return; it.forEach(x => { const v = V(x.id); if (v) v.folder = r.f; }); toast('Verschoben', 'folder'); UI.select = false; UI.sel.clear(); commit(); }
async function selAlbum() { const it = selItems(); if (!it.length) return; const r = await ask({ title: 'Album zuweisen', fields: [{ k: 'a', label: 'Albumname', value: '' }] }); if (!r) return; it.forEach(x => { const i = IM(x.id); if (i) i.album = r.a.trim(); }); UI.select = false; UI.sel.clear(); commit(); }
function selQueue() { const ids = selItems().filter(x => x.kind === 'video').map(x => x.id); if (!ids.length) return; UI.select = false; UI.sel.clear(); render(); playVideo(ids[0], ids); }
async function selDelete() {
  const it = selItems(); if (!it.length) return;
  if (!await confirmDlg(`${it.length} Elemente löschen?`, 'Dies kann nicht rückgängig gemacht werden.', 'Löschen')) return;
  it.forEach(x => deleteEntity(x.kind, x.id, true)); UI.select = false; UI.sel.clear(); toast('Gelöscht', 'trash'); commit();
}
function sortMenu() {
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>Sortieren nach</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div>
  <div class="list">${Object.entries(SORT_DE).map(([k, l]) => `<button class="lr" onclick="UI.libSort='${k}';closeSheet();render()"><div class="lt"><b>${l}</b></div>${UI.libSort === k ? `<span style="color:var(--accent2)">${ic('check', 18)}</span>` : ''}</button>`).join('')}</div>`);
}
function filterSheet() {
  const f = UI.f;
  const chipRow = (key, opts) => `<div class="pickl">${opts.map(([v, l]) => `<button class="chip ${f[key] === v ? 'on' : ''}" onclick="UI.f.${key}=UI.f.${key}===${JSON.stringify(v).replace(/"/g, "'")}?${key === 'minRating' ? 0 : "''"}:${JSON.stringify(v).replace(/"/g, "'")};render()">${esc(l)}</button>`).join('')}</div>`;
  openSheet(() => `<div class="sh-h"><button class="tx" onclick="resetFilters()">Zurücksetzen</button><h3>Filter</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div><div class="sh-b">
    <div class="blk"><div class="row between"><b>Nur Favoriten</b>${sw(f.fav, 'UI.f.fav=!UI.f.fav;render()')}</div></div>
    <div class="blk"><h4>Status</h4>${chipRow('status', [['new', 'Ungesehen'], ['prog', 'Angefangen'], ['done', 'Gesehen']])}</div>
    <div class="blk"><h4>Mindestbewertung</h4>${chipRow('minRating', [[1, '1+'], [2, '2+'], [3, '3+'], [4, '4+'], [5, '5']])}</div>
    <div class="blk"><h4>Kategorie</h4>${chipRow('cat', allCats().map(c => [c, c]))}</div>
    <div class="blk"><h4>Darstellerin</h4>${chipRow('perf', S.performers.map(p => [p.id, p.name]))}</div>
    <div class="blk"><h4>Tags</h4>${chipRow('tag', uniq(S.videos.flatMap(v => v.tags || [])).sort().map(t => [t, '#' + t]))}</div>
    <div class="sp8"></div><button class="btn pri full" onclick="closeSheet()">${filteredVideos().length} Ergebnisse anzeigen</button></div>`);
}
function galleryFilterSheet() {
  const f = UI.gf;
  openSheet(() => `<div class="sh-h"><button class="tx" onclick="UI.gf={fav:false,album:'',perf:'',tag:''};render()">Zurücksetzen</button><h3>Bilder filtern</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div><div class="sh-b">
    <div class="blk"><div class="row between"><b>Nur Favoriten</b>${sw(f.fav, 'UI.gf.fav=!UI.gf.fav;render()')}</div></div>
    <div class="blk"><h4>Darstellerin</h4><div class="pickl">${S.performers.map(p => `<button class="chip ${f.perf === p.id ? 'on' : ''}" onclick="UI.gf.perf=UI.gf.perf==='${p.id}'?'':'${p.id}';render()">${esc(p.name)}</button>`).join('')}</div></div>
    <div class="blk"><h4>Tags</h4><div class="pickl">${uniq(S.images.flatMap(i => i.tags || [])).sort().map(t => `<button class="chip ${f.tag === t ? 'on' : ''}" data-t="${esc(t)}" onclick="UI.gf.tag=UI.gf.tag===this.dataset.t?'':this.dataset.t;render()">#${esc(t)}</button>`).join('')}</div></div>
    <button class="btn pri full" onclick="closeSheet()">${filteredImages().length} Bilder anzeigen</button></div>`);
}
function libAddMenu() {
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>Hinzufügen</h3><button class="tx r" onclick="closeSheet()">Schliessen</button></div>
  <div class="list">
    <button class="lr" onclick="closeSheet();importFiles('video')"><span class="lic">${ic('upload', 18)}</span><div class="lt"><b>Videodateien importieren</b><span>Eigene, rechtmässig erworbene Dateien – offline abspielbar</span></div></button>
    <button class="lr" onclick="closeSheet();editVideo()"><span class="lic">${ic('link', 18)}</span><div class="lt"><b>Video-Link speichern</b><span>URL zu einer Videoseite oder Datei</span></div></button>
    <button class="lr" onclick="closeSheet();importFiles('image')"><span class="lic">${ic('image', 18)}</span><div class="lt"><b>Bilder importieren</b><span>Aus Fotos oder Dateien</span></div></button>
    <button class="lr" onclick="closeSheet();editImage()"><span class="lic">${ic('link', 18)}</span><div class="lt"><b>Bild-URL hinzufügen</b></div></button>
    <button class="lr" onclick="closeSheet();newFolder()"><span class="lic">${ic('folderPlus', 18)}</span><div class="lt"><b>Neuer Ordner</b><span>${UI.folder ? 'Unterordner in ' + esc(UI.folder) : 'Auf oberster Ebene'}</span></div></button>
  </div>`);
}
async function newFolder() {
  const r = await ask({ title: 'Neuer Ordner', msg: UI.folder ? 'Wird als Unterordner von „' + UI.folder + '“ erstellt.' : '', fields: [{ k: 'n', label: 'Name', placeholder: 'z. B. Shootings' }] });
  if (!r || !r.n.trim()) return; const path = (UI.folder ? UI.folder + '/' : '') + r.n.trim().replace(/\//g, '-');
  if (!S.folders.includes(path)) S.folders.push(path); S.folders.sort(); toast('Ordner erstellt', 'folder'); commit();
}
function folderMenu() {
  const f = UI.folder;
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>${esc(f)}</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div><div class="list">
    <button class="lr" onclick="closeSheet();renameFolder()"><span class="lic">${ic('edit', 18)}</span><div class="lt"><b>Umbenennen</b></div></button>
    <button class="lr dan" onclick="closeSheet();deleteFolder()"><span class="lic r">${ic('trash', 18)}</span><div class="lt"><b>Ordner löschen</b><span>Videos bleiben erhalten</span></div></button></div>`);
}
async function renameFolder() {
  const old = UI.folder, parent = old.split('/').slice(0, -1).join('/');
  const r = await ask({ title: 'Ordner umbenennen', fields: [{ k: 'n', label: 'Name', value: old.split('/').pop() }] }); if (!r || !r.n.trim()) return;
  const nu = (parent ? parent + '/' : '') + r.n.trim().replace(/\//g, '-');
  const mv = p => p === old ? nu : p.startsWith(old + '/') ? nu + p.slice(old.length) : p;
  S.folders = uniq(S.folders.map(mv)).sort(); S.videos.forEach(v => v.folder = mv(v.folder || '')); UI.folder = nu; commit();
}
async function deleteFolder() {
  const old = UI.folder; if (!await confirmDlg('Ordner löschen?', '„' + old + '“ und Unterordner werden entfernt. Videos bleiben in der Bibliothek.', 'Löschen')) return;
  S.folders = S.folders.filter(p => p !== old && !p.startsWith(old + '/')); S.videos.forEach(v => { if (v.folder === old || (v.folder || '').startsWith(old + '/')) v.folder = ''; });
  UI.folder = old.split('/').slice(0, -1).join('/'); commit();
}
async function newAlbum() { const r = await ask({ title: 'Neues Album', msg: 'Wähle danach Bilder aus und weise sie dem Album zu.', fields: [{ k: 'n', label: 'Name' }] }); if (!r || !r.n.trim()) return; UI.gf.album = r.n.trim(); UI.select = true; UI.sel.clear(); render(); toast('Bilder auswählen → „Album“', 'image'); }

function showDuplicates() {
  const groups = {}; S.videos.forEach(v => { const k = v.src ? 'u:' + v.src.toLowerCase().replace(/[?#].*$/, '') : 't:' + norm(v.title) + '|' + v.duration; (groups[k] = groups[k] || []).push(v); });
  S.videos.forEach(v => { const k = 't:' + norm(v.title) + '|' + v.duration; if (v.src && groups[k] === undefined) { } });
  // zusätzlich Titel+Dauer
  const byTD = {}; S.videos.forEach(v => { const k = norm(v.title) + '|' + v.duration; (byTD[k] = byTD[k] || []).push(v); });
  const all = [...Object.values(groups), ...Object.values(byTD)].filter(g => g.length > 1);
  const seen = new Set(); const dup = all.filter(g => { const k = g.map(v => v.id).sort().join(); if (seen.has(k)) return false; seen.add(k); return true; });
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>Duplikate</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div><div class="sh-b" style="padding:0">
    ${dup.length ? dup.map((g, i) => `<div class="lh">Gruppe ${i + 1} · ${g.length} Treffer</div><div class="list">${g.filter(v => V(v.id)).map(v => `<div class="lr"><div class="lth"><img src="${thumbOf(v)}"></div><div class="lt"><b>${esc(v.title)}</b><span>${esc(v.source || '')} · ${fmtT(v.duration)} · ${fmtD(v.added)}</span></div><button class="ib sm" onclick="deleteEntity('video','${v.id}');showDuplicates()">${ic('trash', 16)}</button></div>`).join('')}</div>`).join('')
      : emptyBox('check', 'Keine Duplikate', 'Gleiche URL oder gleicher Titel mit identischer Dauer werden erkannt.')}</div>`);
}

/* =================== DARSTELLERINNEN =================== */
function filteredPerformers() {
  const q = norm(UI.perfQ);
  return S.performers.filter(p => (!UI.perfFav || p.fav) && (!q || norm([p.name, ...(p.aliases || []), ...(p.tags || [])].join(' ')).includes(q)))
    .sort({ name: (a, b) => a.name.localeCompare(b.name), rating: (a, b) => (b.rating || 0) - (a.rating || 0), videos: (a, b) => vcount(b) - vcount(a), added: (a, b) => b.added - a.added }[UI.perfSort]);
}
const vcount = p => S.videos.filter(v => (v.performers || []).includes(p.id)).length;
function perfListHtml(compact) {
  const list = filteredPerformers();
  let html = header('Darstellerinnen', `<button class="ib" onclick="openSearch()">${ic('search', 19)}</button><button class="ib ac" onclick="editPerformer()">${ic('plus', 20)}</button>`);
  html += `<div class="tbar"><label class="fld">${ic('search', 16)}<input value="${esc(UI.perfQ)}" placeholder="Name, Alias, Tag" oninput="UI.perfQ=this.value;perfRefresh()"></label></div>
  <div class="chips"><button class="chip ${UI.perfFav ? 'on' : ''}" onclick="UI.perfFav=!UI.perfFav;render()">${ic('heart', 14)}Favoriten</button>
    ${[['name', 'A–Z'], ['rating', 'Bewertung'], ['videos', 'Meiste Videos'], ['added', 'Neueste']].map(([k, l]) => `<button class="chip ${UI.perfSort === k ? 'on' : ''}" onclick="UI.perfSort='${k}';render()">${l}</button>`).join('')}</div>`;
  html += `<div id="perfBody">${perfBody(list, compact)}</div>`;
  return html;
}
function perfBody(list, compact) {
  if (!list.length) return S.performers.length ? emptyBox('users', 'Keine Treffer', 'Ändere Suche oder Filter.') : emptyBox('users', 'Noch keine Profile', 'Lege dein erstes Profil an.', `<button class="btn pri" onclick="editPerformer()">${ic('plus', 16)}Profil anlegen</button>`);
  if (compact) return `<div class="list" style="margin:0 12px">${list.map(p => `<button class="lr" style="${UI.perfId === p.id ? 'background:var(--accentbg)' : ''}" onclick="openPerformer('${p.id}')"><img class="lav" src="${avatarOf(p)}"><div class="lt"><b>${esc(p.name)}</b><span>${vcount(p)} Videos · <span class="mini-st">${starStr(p.rating)}</span></span></div>${p.fav ? '<span style="color:#ff6b9a">♥</span>' : ''}</button>`).join('')}</div>`;
  return `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(130px,1fr))">${list.map(pCard).join('')}</div>`;
}
function perfRefresh() { const b = $('#perfBody'); if (b) b.innerHTML = perfBody(filteredPerformers(), isWide()); }
function viewPerformers() {
  const p = UI.perfId && P(UI.perfId);
  if (isWide()) return `<div class="split"><div class="col1">${perfListHtml(true)}</div><div class="col2 view">${p ? profileHtml(p) : emptyBox('user', 'Profil auswählen', 'Wähle links ein Profil aus.')}</div></div>`;
  return p ? profileHtml(p) : perfListHtml(false);
}
function openPerformer(id) { closeAllOverlays(); UI.perfTab = UI.perfId === id ? UI.perfTab : 'overview'; UI._c2 = 0; go('performers', { perfId: id }); }
function profileHtml(p) {
  const vids = S.videos.filter(v => (v.performers || []).includes(p.id));
  const imgs = S.images.filter(i => (i.performers || []).includes(p.id));
  const cols = S.collections.filter(c => colItems(c).some(it => (it.kind === 'performer' && it.id === p.id) || (it.kind === 'video' && (V(it.id)?.performers || []).includes(p.id))));
  const T = [['overview', 'Übersicht'], ['videos', `Videos · ${vids.length}`], ['images', `Bilder · ${imgs.length}`], ['links', 'Links'], ['notes', 'Notizen'], ['cols', 'Sammlungen']];
  let body = '';
  switch (UI.perfTab) {
    case 'overview': body = `<div class="pad">
      <div class="stats" style="padding:0 0 16px"><div class="stat"><b>${vids.length}</b><span>Videos</span></div><div class="stat"><b>${imgs.length}</b><span>Bilder</span></div><div class="stat"><b>${vids.reduce((a, v) => a + v.duration, 0) ? Math.round(vids.reduce((a, v) => a + v.duration, 0) / 60) : 0}</b><span>Minuten</span></div></div>
      ${p.desc ? `<div class="blk"><h4>Beschreibung</h4><div class="txt">${esc(p.desc)}</div></div>` : ''}
      ${(p.bio || []).length ? `<div class="blk"><h4>Öffentliche Angaben</h4><dl class="kv">${p.bio.map(([k, v]) => `<dt>${esc(k)}</dt><dd>${esc(v)}</dd>`).join('')}</dl></div>` : ''}
      ${(p.tags || []).length ? `<div class="blk"><h4>Tags</h4><div class="tagl">${p.tags.map(t => `<button class="pill ac" data-q="${esc(t)}" onclick="openSearch(this.dataset.q)">#${esc(t)}</button>`).join('')}</div></div>` : ''}
      ${vids.length ? `<div class="blk"><h4>Neueste Videos</h4></div>` : ''}</div>
      ${vids.length ? `<div class="hs">${vids.slice(0, 8).map(v => vCard(v)).join('')}</div>` : ''}
      ${imgs.length ? `<div class="pad blk"><h4>Bilder</h4></div><div class="hs">${imgs.slice(0, 10).map(i => `<div style="width:120px">${tile(i, imgs.map(x => x.id).join(','))}</div>`).join('')}</div>` : ''}`; break;
    case 'videos': body = `<div class="pad row between" style="margin-bottom:12px"><span class="muted">${vids.length} zugeordnete Videos</span><div class="brow">${vids.length ? `<button class="btn sm" onclick="playVideo('${vids[0]?.id}',${JSON.stringify(vids.map(v => v.id)).replace(/"/g, "'")})">${ic('play', 14)}Alle abspielen</button>` : ''}<button class="btn sm pri" onclick="assignPicker('${p.id}','video')">${ic('plus', 14)}Zuordnen</button></div></div>
      ${vids.length ? `<div class="grid">${vids.map(v => vCard(v)).join('')}</div>` : emptyBox('film', 'Keine Videos', 'Ordne vorhandene Videos zu.')}`; break;
    case 'images': body = `<div class="pad row between" style="margin-bottom:12px"><span class="muted">${imgs.length} Bilder</span><div class="brow">${imgs.length ? `<button class="btn sm" onclick="startSlideshow('${imgs.map(i => i.id).join(',')}')">${ic('play', 14)}Diashow</button>` : ''}<button class="btn sm" onclick="assignPicker('${p.id}','image')">${ic('plus', 14)}Zuordnen</button><button class="btn sm pri" onclick="importFiles('image','${p.id}')">${ic('upload', 14)}Import</button></div></div>
      ${imgs.length ? `<div class="grid sq">${imgs.map(i => tile(i, imgs.map(x => x.id).join(','))).join('')}</div>` : emptyBox('image', 'Keine Bilder', 'Importiere Bilder oder ordne vorhandene zu.')}`; break;
    case 'links': {
      const L = [...(p.website ? [{ label: 'Offizielle Webseite', url: p.website, k: 'web' }] : []), ...(p.socials || []).map((s, i) => ({ ...s, k: 'soc', i })), ...(p.links || []).map((s, i) => ({ ...s, k: 'lnk', i }))];
      body = `<div class="list">${L.map(l => `<div class="lr" onclick="browseTo('${esc(l.url)}')"><span class="lic">${ic(l.k === 'web' ? 'globe' : l.k === 'soc' ? 'users' : 'link', 17)}</span><div class="lt"><b>${esc(l.label)}</b><span>${esc(l.url)}</span></div>${l.k !== 'web' ? `<button class="ib sm tr" onclick="event.stopPropagation();removeLink('${p.id}','${l.k}',${l.i})">${ic('x', 16)}</button>` : ''}${ic('right', 16)}</div>`).join('') || '<div class="lr muted">Noch keine Links</div>'}</div>
      <div class="pad brow" style="margin-top:14px"><button class="btn sm pri" onclick="addLink('${p.id}','lnk')">${ic('plus', 14)}Externer Link</button><button class="btn sm" onclick="addLink('${p.id}','soc')">${ic('plus', 14)}Social Media</button></div>
      <div class="lf" style="padding-left:20px">Links öffnen im integrierten Browser.</div>`; break;
    }
    case 'notes': body = `<div class="pad"><textarea class="note" style="min-height:240px" placeholder="Persönliche Notizen …" oninput="P('${p.id}').notes=this.value;save()">${esc(p.notes)}</textarea><div class="lf" style="padding:6px 4px">Wird automatisch lokal gespeichert${KEY ? ' (verschlüsselt)' : ''}.</div></div>`; break;
    case 'cols': body = `<div class="pad row between" style="margin-bottom:12px"><span class="muted">${cols.length} Sammlungen</span><button class="btn sm pri" onclick="pickCollection([{kind:'performer',id:'${p.id}'}])">${ic('plus', 14)}Zu Sammlung</button></div>${cols.length ? `<div class="grid">${cols.map(cCard).join('')}</div>` : emptyBox('layers', 'In keiner Sammlung', '')}`; break;
  }
  return `<div class="fade-in" style="margin-top:calc(-1 * var(--st) - 6px)">
    <div class="pf-cover"><img src="${coverOf(p)}" alt=""><div class="pf-top">${isWide() ? '<span></span>' : `<button class="ib" onclick="go('performers',{perfId:null})">${ic('left', 20)}</button>`}<div class="brow"><button class="ib" onclick="editPerformer('${p.id}')">${ic('edit', 18)}</button><button class="ib" onclick="perfMenu('${p.id}')">${ic('more', 18)}</button></div></div></div>
    <div class="pf-head"><img class="av" src="${avatarOf(p)}" alt=""><div style="min-width:0;padding-bottom:6px"><h2>${esc(p.name)}</h2>${(p.aliases || []).length ? `<div class="al">auch: ${esc(p.aliases.join(', '))}</div>` : ''}</div></div>
    <div class="pf-act"><button class="btn ${p.fav ? 'pri' : ''} sm" onclick="P('${p.id}').fav=!P('${p.id}').fav;commit()">${ic('heart', 15, p.fav ? 'fill="currentColor"' : '')}${p.fav ? 'Favorit' : 'Favorisieren'}</button>
      ${vids.length ? `<button class="btn sm" onclick="playVideo('${vids[0].id}',${JSON.stringify(vids.map(v => v.id)).replace(/"/g, "'")})">${ic('play', 14)}Abspielen</button>` : ''}
      ${stars(p.rating, `rateP.bind(null,'${p.id}')`, 20)}</div>
    <div class="tabs">${T.map(([k, l]) => `<button class="${UI.perfTab === k ? 'on' : ''}" onclick="UI.perfTab='${k}';UI._c2=document.querySelector('.col2')?.scrollTop;render()">${l}</button>`).join('')}</div>
    ${body}<div class="sp16"></div></div>`;
}
function rateP(id, n) { P(id).rating = n; commit(); }
async function addLink(pid, k) {
  const r = await ask({ title: k === 'soc' ? 'Social-Media-Link' : 'Externer Link', fields: [{ k: 'label', label: 'Bezeichnung', placeholder: k === 'soc' ? 'Instagram' : 'Interview' }, { k: 'url', label: 'URL', type: 'url', placeholder: 'https://' }] });
  if (!r || !r.url) return; const p = P(pid); const arr = k === 'soc' ? (p.socials = p.socials || []) : (p.links = p.links || []); arr.push({ label: r.label || host(r.url), url: fixUrl(r.url) }); commit();
}
function removeLink(pid, k, i) { const p = P(pid); (k === 'soc' ? p.socials : p.links).splice(i, 1); commit(); }
function perfMenu(id) {
  const p = P(id);
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>${esc(p.name)}</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div><div class="list">
    <button class="lr" onclick="closeSheet();editPerformer('${id}')"><span class="lic">${ic('edit', 18)}</span><div class="lt"><b>Profil bearbeiten</b></div></button>
    <button class="lr" onclick="closeSheet();pickCollection([{kind:'performer',id:'${id}'}])"><span class="lic">${ic('layers', 18)}</span><div class="lt"><b>Zu Sammlung hinzufügen</b></div></button>
    <button class="lr" onclick="closeSheet();assignPicker('${id}','video')"><span class="lic">${ic('film', 18)}</span><div class="lt"><b>Videos zuordnen</b></div></button>
    <button class="lr" onclick="closeSheet();assignPicker('${id}','image')"><span class="lic">${ic('image', 18)}</span><div class="lt"><b>Bilder zuordnen</b></div></button>
    ${p.website ? `<button class="lr" onclick="closeSheet();browseTo('${esc(p.website)}')"><span class="lic">${ic('globe', 18)}</span><div class="lt"><b>Offizielle Webseite öffnen</b></div></button>` : ''}
    <button class="lr dan" onclick="deletePerformer('${id}')"><span class="lic r">${ic('trash', 18)}</span><div class="lt"><b>Profil löschen</b></div></button></div>`);
}
async function deletePerformer(id) { if (!await confirmDlg('Profil löschen?', 'Zugeordnete Videos und Bilder bleiben erhalten.', 'Löschen')) return; deleteEntity('performer', id); closeSheet(); UI.perfId = null; commit(); }
function assignPicker(pid, kind) {
  const arr = kind === 'video' ? S.videos : S.images; const tmp = new Set(arr.filter(x => (x.performers || []).includes(pid)).map(x => x.id)); let q = '';
  window._ap = { tmp, set q(v) { q = v; refreshSheet(); }, get q() { return q; } };
  openSheet(() => `<div class="sh-h"><button class="tx" onclick="closeSheet()">Abbrechen</button><h3>${kind === 'video' ? 'Videos' : 'Bilder'} zuordnen</h3><button class="tx r" onclick="applyAssign('${pid}','${kind}')">Fertig</button></div>
    <div class="tbar"><label class="fld">${ic('search', 16)}<input value="${esc(q)}" placeholder="Suchen" oninput="_ap.q=this.value" id="apq"></label></div>
    <div class="list">${arr.filter(x => !q || norm(x.title).includes(norm(q))).map(x => `<button class="lr" onclick="_ap.tmp.has('${x.id}')?_ap.tmp.delete('${x.id}'):_ap.tmp.add('${x.id}');refreshSheet()"><span class="cb ${tmp.has(x.id) ? 'on' : ''}">${tmp.has(x.id) ? ic('check', 14) : ''}</span><div class="lth" style="${kind === 'image' ? 'width:48px;aspect-ratio:1' : ''}"><img src="${kind === 'video' ? thumbOf(x) : imgSrc(x)}"></div><div class="lt"><b>${esc(x.title)}</b><span>${kind === 'video' ? esc(perfNames(x) || '—') : esc(x.album || '')}</span></div></button>`).join('')}</div>`, { keepFocus: 'apq' });
}
function applyAssign(pid, kind) { const tmp = window._ap.tmp; (kind === 'video' ? S.videos : S.images).forEach(x => { const has = (x.performers || []).includes(pid); if (tmp.has(x.id) && !has) x.performers = [...(x.performers || []), pid]; if (!tmp.has(x.id) && has) x.performers = x.performers.filter(i => i !== pid); }); closeSheet(); toast('Zuordnung gespeichert'); commit(); }

/* =================== SAMMLUNGEN =================== */
function viewCollections() {
  const c = UI.colId && C(UI.colId);
  if (c && !isWide()) return colDetail(c);
  const types = [['all', 'Alle'], ['playlist', 'Wiedergabelisten'], ['smart', 'Intelligent'], ['videos', 'Videos'], ['images', 'Bilder'], ['performers', 'Darstellerinnen'], ['sites', 'Webseiten'], ['links', 'Links'], ['mixed', 'Gemischt']];
  const list = S.collections.filter(x => UI.colFilter === 'all' || (UI.colFilter === 'smart' ? x.smart : x.type === UI.colFilter && !x.smart));
  const left = header('Sammlungen', `<button class="ib" onclick="openSearch()">${ic('search', 19)}</button><button class="ib ac" onclick="editCollection()">${ic('plus', 20)}</button>`) +
    `<div class="chips">${types.map(([k, l]) => `<button class="chip ${UI.colFilter === k ? 'on' : ''}" onclick="UI.colFilter='${k}';render()">${l}</button>`).join('')}</div>` +
    (list.length ? (isWide() ? `<div class="list" style="margin:0 12px">${list.map(x => `<button class="lr" style="${UI.colId === x.id ? 'background:var(--accentbg)' : ''}" onclick="go('collections',{colId:'${x.id}'})"><div class="lth" style="width:64px;aspect-ratio:4/3"><img src="${colCover(x)}"></div><div class="lt"><b>${esc(x.name)}</b><span>${x.smart ? 'Intelligent' : CTYPE_DE[x.type]} · ${colItems(x).length} Elemente</span></div></button>`).join('')}</div>`
      : `<div class="grid">${list.map(cCard).join('')}</div>`) : emptyBox('layers', 'Keine Sammlungen', 'Erstelle eine Sammlung für Videos, Bilder, Profile oder Webseiten.', `<button class="btn pri" onclick="editCollection()">${ic('plus', 16)}Neue Sammlung</button>`));
  if (isWide()) return `<div class="split"><div class="col1">${left}</div><div class="col2 view">${c ? colDetail(c) : emptyBox('layers', 'Sammlung auswählen', 'Wähle links eine Sammlung aus.')}</div></div>`;
  return left;
}
function colDetail(c) {
  const items = colItems(c);
  const vids = items.filter(i => i.kind === 'video').map(i => i.id);
  const sr = c.smart; const rules = sr ? Object.entries(sr).filter(([, v]) => v).map(([k, v]) => ({ fav: 'Favoriten', minRating: v + '+ Sterne', tag: '#' + v, cat: 'Kategorie ' + v, perf: P(v)?.name, unwatched: 'Ungesehen', inProgress: 'Angefangen', days: 'Letzte ' + v + ' Tage' }[k])) : [];
  return `<div class="fade-in">${isWide() ? '<div class="sp16"></div>' : `<button class="back" onclick="go('collections',{colId:null})">${ic('left', 22)}Sammlungen</button>`}
    <div class="hero" style="aspect-ratio:auto;height:210px;min-height:0;margin-top:8px"><img src="${colCover(c)}" alt=""><div class="hc"><div class="k">${sr ? 'Intelligente Sammlung' : CTYPE_DE[c.type]}</div><h3>${esc(c.name)}</h3><div class="m">${items.length} Elemente${c.desc ? ' · ' + esc(c.desc) : ''}</div></div></div>
    <div class="pad brow" style="margin:-10px 0 14px">${vids.length ? `<button class="btn pri sm" onclick="playVideo('${vids[0]}',${JSON.stringify(vids).replace(/"/g, "'")})">${ic('play', 14)}Abspielen</button><button class="btn sm" onclick="playVideo(null,${JSON.stringify(vids).replace(/"/g, "'")},true)">${ic('shuffle', 14)}Zufällig</button>` : ''}
      ${!sr ? `<button class="btn sm" onclick="addToColPicker('${c.id}')">${ic('plus', 14)}Hinzufügen</button>` : ''}
      <button class="btn sm" onclick="editCollection('${c.id}')">${ic('edit', 14)}Bearbeiten</button>
      ${!sr ? `<button class="btn sm" onclick="colSortMenu('${c.id}')">${ic('sort', 14)}${{ manual: 'Manuell', title: 'Titel', added: 'Hinzugefügt' }[c.sort || 'manual']}</button>` : ''}
      <button class="btn sm dan" onclick="deleteCollection('${c.id}')">${ic('trash', 14)}</button></div>
    ${rules.length ? `<div class="chips">${rules.map(r => `<span class="chip on">${ic('sparkles', 13)}${esc(r)}</span>`).join('')}</div>` : ''}
    ${items.length ? `<div class="list">${items.map((it, i) => { const o = resolveItem(it); return `<div class="lr" onclick="tapItem('${it.kind}','${it.id}')"><div class="lth" style="${it.kind === 'performer' ? 'width:52px;aspect-ratio:1;border-radius:50%' : it.kind === 'image' ? 'width:52px;aspect-ratio:1' : ''}"><img src="${itemThumb(it)}"></div>
      <div class="lt"><b>${esc(o.title || o.name)}</b><span>${KIND_DE[it.kind]}${it.kind === 'video' ? ' · ' + fmtT(o.duration) + ' · ' + esc(perfNames(o)) : it.kind === 'site' ? ' · ' + esc(host(o.url)) : ''}</span></div>
      ${!sr && (c.sort || 'manual') === 'manual' ? `<button class="ib sm tr" onclick="event.stopPropagation();moveColItem('${c.id}',${i},-1)">${ic('up', 16)}</button><button class="ib sm tr" onclick="event.stopPropagation();moveColItem('${c.id}',${i},1)">${ic('down', 16)}</button>` : ''}
      ${!sr ? `<button class="ib sm tr" onclick="event.stopPropagation();removeColItem('${c.id}','${it.kind}','${it.id}')">${ic('x', 16)}</button>` : ''}</div>`; }).join('')}</div>`
      : emptyBox('layers', 'Leer', sr ? 'Aktuell erfüllen keine Videos die Regeln.' : 'Füge Videos, Bilder, Profile oder Webseiten hinzu.')}
    <div class="sp16"></div></div>`;
}
function colSortMenu(id) { const c = C(id); c.sort = { manual: 'title', title: 'added', added: 'manual' }[c.sort || 'manual']; commit(); }
function moveColItem(cid, i, d) { const c = C(cid); const items = colItems(c); const j = i + d; if (j < 0 || j >= items.length) return; const a = items[i], b = items[j]; const ia = c.items.findIndex(x => x.kind === a.kind && x.id === a.id), ib = c.items.findIndex(x => x.kind === b.kind && x.id === b.id);[c.items[ia], c.items[ib]] = [c.items[ib], c.items[ia]]; commit(); }
function removeColItem(cid, kind, id) { const c = C(cid); c.items = c.items.filter(x => !(x.kind === kind && x.id === id)); commit(); }
async function deleteCollection(id) { if (!await confirmDlg('Sammlung löschen?', 'Die enthaltenen Medien bleiben erhalten.', 'Löschen')) return; S.collections = S.collections.filter(c => c.id !== id); UI.colId = null; toast('Sammlung gelöscht', 'trash'); commit(); }
function addToColPicker(cid) {
  const c = C(cid); let tab = { videos: 'video', images: 'image', performers: 'performer', sites: 'site', links: 'site', playlist: 'video' }[c.type] || 'video'; let q = '';
  const tmp = new Set(c.items.map(i => i.kind + ':' + i.id));
  window._cp = { tmp, set tab(v) { tab = v; refreshSheet(); }, set q(v) { q = v; refreshSheet(); } };
  const src = () => ({ video: S.videos, image: S.images, performer: S.performers, site: S.sites })[tab].filter(o => !q || norm(o.title || o.name).includes(norm(q)));
  const allowed = c.type === 'mixed' ? ['video', 'image', 'performer', 'site'] : [tab];
  openSheet(() => `<div class="sh-h"><button class="tx" onclick="closeSheet()">Abbrechen</button><h3>Zu „${esc(c.name)}“</h3><button class="tx r" onclick="applyColPick('${cid}')">Fertig</button></div>
    ${allowed.length > 1 ? `<div class="chips">${allowed.map(k => `<button class="chip ${tab === k ? 'on' : ''}" onclick="_cp.tab='${k}'">${KIND_DE[k]}</button>`).join('')}</div>` : ''}
    <div class="tbar"><label class="fld">${ic('search', 16)}<input id="cpq" value="${esc(q)}" placeholder="Suchen" oninput="_cp.q=this.value"></label></div>
    <div class="list">${src().map(o => { const k = tab + ':' + o.id; return `<button class="lr" onclick="_cp.tmp.has('${k}')?_cp.tmp.delete('${k}'):_cp.tmp.add('${k}');refreshSheet()"><span class="cb ${tmp.has(k) ? 'on' : ''}">${tmp.has(k) ? ic('check', 14) : ''}</span><div class="lth" style="width:56px;aspect-ratio:${tab === 'video' ? '16/9' : '1'}"><img src="${itemThumb({ kind: tab, id: o.id })}"></div><div class="lt"><b>${esc(o.title || o.name)}</b></div></button>`; }).join('')}</div>`, { keepFocus: 'cpq' });
}
function applyColPick(cid) {
  const c = C(cid), tmp = window._cp.tmp; const keep = c.items.filter(i => tmp.has(i.kind + ':' + i.id)); const have = new Set(keep.map(i => i.kind + ':' + i.id));
  tmp.forEach(k => { if (!have.has(k)) { const [kind, id] = k.split(':'); keep.push({ kind, id, at: now() }); } }); c.items = keep; closeSheet(); toast('Sammlung aktualisiert'); commit();
}
function pickCollection(items) {
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>Zu Sammlung hinzufügen</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div>
    <div class="list"><button class="lr" onclick="editCollection(null,${JSON.stringify(items).replace(/"/g, "'")})"><span class="lic">${ic('plus', 18)}</span><div class="lt"><b style="color:var(--accent2)">Neue Sammlung …</b></div></button>
    ${S.collections.filter(c => !c.smart).map(c => { const all = items.every(it => c.items.some(x => x.kind === it.kind && x.id === it.id)); return `<button class="lr" onclick="toggleInCol('${c.id}',${JSON.stringify(items).replace(/"/g, "'")})"><div class="lth" style="width:52px;aspect-ratio:4/3"><img src="${colCover(c)}"></div><div class="lt"><b>${esc(c.name)}</b><span>${CTYPE_DE[c.type]} · ${c.items.length}</span></div>${all ? `<span style="color:var(--accent2)">${ic('check', 20)}</span>` : ''}</button>`; }).join('')}</div>`);
}
function toggleInCol(cid, items) {
  const c = C(cid); const all = items.every(it => c.items.some(x => x.kind === it.kind && x.id === it.id));
  if (all) c.items = c.items.filter(x => !items.some(it => it.kind === x.kind && it.id === x.id));
  else items.forEach(it => { if (!c.items.some(x => x.kind === it.kind && x.id === it.id)) c.items.push({ ...it, at: now() }); });
  toast(all ? 'Entfernt aus „' + c.name + '“' : 'Hinzugefügt zu „' + c.name + '“', 'layers'); commit();
}

/* =================== EINSTELLUNGEN =================== */
function viewSettings() {
  const s = S.settings; const pin = !!META.pin; const bio = !!META.bio;
  const al = { '-1': 'Nie', 0: 'Sofort', 1: '1 Minute', 5: '5 Minuten', 15: '15 Minuten', 60: '1 Stunde' };
  const row = (icon, title, right = '', onclick = '', sub = '', cls = '') => `<div class="lr ${cls}" ${onclick ? `onclick="${onclick}"` : 'style="cursor:default"'}><span class="lic ${cls === 'dan' ? 'r' : ''}">${ic(icon, 17)}</span><div class="lt"><b>${title}</b>${sub ? `<span>${sub}</span>` : ''}</div>${right}</div>`;
  const chev = `<span class="lv">${ic('right', 16)}</span>`;
  return header('Einstellungen') + `
  <div class="list fade-in">${row('user', esc(s.name || 'Profil'), chev, 'homeCustomize()', 'Name & Startseite anpassen')}</div>
  <div class="lh">Sicherheit</div><div class="list">
    ${row('key', 'PIN-Sperre', `<span class="lv">${pin ? 'Aktiv' : 'Aus'}</span>${chev}`, 'pinMenu()', pin ? 'Daten sind mit AES-256 verschlüsselt' : 'Schützt und verschlüsselt deine Daten')}
    ${row('finger', 'Face ID / Touch ID', sw(bio, 'toggleBio()'), '', pin ? 'Über WebAuthn des Geräts' : 'Erfordert eine PIN')}
    ${row('clock', 'Automatische Sperre', `<span class="lv">${al[s.autolock]}</span>${chev}`, 'autolockMenu()')}
    ${row('lock', 'Jetzt sperren', chev, 'lockNow()')}</div>
  <div class="lh">Datenschutz</div><div class="list">
    ${row('clock', 'Browserverlauf speichern', sw(s.historyOn, 'S.settings.historyOn=!S.settings.historyOn;commit()'))}
    ${row('eyeoff', 'Privater Modus als Standard', sw(s.privateDefault, 'S.settings.privateDefault=!S.settings.privateDefault;commit()'), '', 'Neue Tabs ohne Verlauf')}
    ${row('trash', 'Verlauf löschen', `<span class="lv">${S.history.length}</span>`, 'clearHistory()', 'Browserverlauf & letzte Suchen')}
    ${row('trash', 'Wiedergabeverlauf zurücksetzen', '', 'clearWatch()', '„Zuletzt angesehen“ & Fortschritt')}
    ${row('shield', 'Diskreter Modus', sw(s.discreet, 'S.settings.discreet=!S.settings.discreet;commit()'), '', 'Neutraler Titel „' + esc(s.discreetName) + '“ in Tab & Sperrbildschirm')}
    ${s.discreet ? row('edit', 'Diskreter Name', `<span class="lv">${esc(s.discreetName)}</span>${chev}`, 'renameDiscreet()') : ''}
    ${row('search', 'Suchmaschine', `<span class="lv">${esc(SEARCH_ENGINES.find(e => e[0] === s.searchEngine)?.[1] || host(s.searchEngine))}</span>${chev}`, 'engineMenu()')}
    ${row('ext', 'Extern geöffnete Webseiten', `<span class="lv">${(s.extHosts || []).length + (s.frameOk || []).length || ''}</span>${chev}`, 'extHostsMenu()', 'Seiten, die keine Anzeige in der App erlauben')}</div>
  <div class="lf">Keine Tracking- oder Analysedienste. Alle Daten bleiben lokal auf diesem Gerät.</div>
  <div class="lh">Daten</div><div class="list">
    ${row('download', 'Backup exportieren', chev, 'exportData(false)', 'JSON-Datei (ohne importierte Mediendateien)')}
    ${row('lock', 'Verschlüsselter Export', chev, 'exportData(true)', 'Mit Passwort geschützt (AES-GCM)')}
    ${row('upload', 'Backup wiederherstellen', chev, 'importBackup()')}
    ${row('db', 'Speicher', `<span class="lv" id="storeInfo">…</span>`, '', `${S.videos.length} Videos · ${S.images.length} Bilder · ${S.performers.length} Profile · ${FILES.size} lokale Dateien`)}
    ${row('trash', 'Alle Daten löschen', '', 'wipeAll()', '', 'dan')}</div>
  <div class="lh">Info</div><div class="list">
    ${row('info', 'Version', `<span class="lv">${VERSION}</span>`)}
    ${row('download', 'Als App installieren', chev, 'installHelp()', 'Zum Home-Bildschirm hinzufügen')}
    ${row('shield', 'Nutzungsgrundsätze', chev, 'policyInfo()')}</div>
  <div class="lf">Nur für Erwachsene ab 18 Jahren. Nur rechtmässig verfügbare Inhalte verwenden.</div><div class="sp16"></div>`;
}
function autolockMenu() {
  const o = [[-1, 'Nie'], [0, 'Sofort beim Verlassen'], [1, '1 Minute'], [5, '5 Minuten'], [15, '15 Minuten'], [60, '1 Stunde']];
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>Automatische Sperre</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div><div class="list">${o.map(([v, l]) => `<button class="lr" onclick="S.settings.autolock=${v};commit()"><div class="lt"><b>${l}</b></div>${S.settings.autolock === v ? `<span style="color:var(--accent2)">${ic('check', 18)}</span>` : ''}</button>`).join('')}</div><div class="lf">${META.pin ? 'Nach Inaktivität oder beim Verlassen der App.' : 'Hinweis: Ohne PIN zeigt die Sperre nur einen Startbildschirm.'}</div>`);
}
function engineMenu() {
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>Suchmaschine</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div><div class="list">${SEARCH_ENGINES.map(([v, l, sub]) => `<button class="lr" onclick="S.settings.searchEngine='${v}';commit()"><div class="lt"><b>${l}</b>${sub ? `<span>${sub}</span>` : ''}</div>${S.settings.searchEngine === v ? `<span style="color:var(--accent2)">${ic('check', 18)}</span>` : ''}</button>`).join('')}</div>
  <div class="lf">Manche Suchmaschinen erlauben keine Anzeige innerhalb anderer Apps. Ihre Ergebnisse öffnen sich dann in Safari.</div>`);
}
function extHostsMenu() {
  openSheet(() => { const s = S.settings; return `<div class="sh-h"><span class="tx"></span><h3>Extern geöffnete Seiten</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div>
  <div class="lh">Immer extern öffnen</div>${(s.extHosts || []).length ? `<div class="list">${s.extHosts.map((h, i) => `<div class="lr" style="cursor:default"><span class="lic">${ic('ext', 16)}</span><div class="lt"><b>${esc(h)}</b></div><button class="ib sm tr" onclick="S.settings.extHosts.splice(${i},1);commit()">${ic('x', 15)}</button></div>`).join('')}</div>` : '<div class="lf">Keine. Wenn eine Seite leer bleibt, wähle im Browser „Extern öffnen“ und dann „Immer extern“.</div>'}
  <div class="lh">Trotz Sperrliste in der App laden</div>${(s.frameOk || []).length ? `<div class="list">${s.frameOk.map((h, i) => `<div class="lr" style="cursor:default"><span class="lic">${ic('globe', 16)}</span><div class="lt"><b>${esc(h)}</b></div><button class="ib sm tr" onclick="S.settings.frameOk.splice(${i},1);commit()">${ic('x', 15)}</button></div>`).join('')}</div>` : '<div class="lf">Keine.</div>'}
  <div class="lf">Bekannte Seiten wie Google, YouTube, Instagram, X oder Reddit verbieten technisch die Anzeige in fremden Apps. Videos von YouTube, Vimeo und Dailymotion spielt ${esc(appName())} trotzdem über deren offiziellen Einbett-Player ab.</div>`; });
}
async function renameDiscreet() { const r = await ask({ title: 'Diskreter Name', fields: [{ k: 'n', label: 'Name', value: S.settings.discreetName }] }); if (r && r.n.trim()) { S.settings.discreetName = r.n.trim(); commit(); } }
async function clearHistory() { if (!await confirmDlg('Verlauf löschen?', 'Browserverlauf und letzte Suchanfragen werden entfernt.', 'Löschen')) return; S.history = []; S.searches = []; S.tabs.forEach(t => { t.stack = [t.url]; t.pos = 0; }); toast('Verlauf gelöscht', 'trash'); commit(); }
async function clearWatch() { if (!await confirmDlg('Wiedergabeverlauf zurücksetzen?', '„Zuletzt angesehen“ und Fortschritt aller Videos werden zurückgesetzt.', 'Zurücksetzen')) return; S.videos.forEach(v => { v.lastViewed = null; v.progress = 0; }); commit(); }
function installHelp() {
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>Als App installieren</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div><div class="sh-b">
    <div class="blk"><h4>iPhone & iPad (Safari)</h4><div class="txt">1. Teilen-Symbol antippen\n2. „Zum Home-Bildschirm“ wählen\n3. Name prüfen und „Hinzufügen“</div></div>
    <div class="blk"><h4>Danach</h4><div class="txt">Die App startet im Vollbild ohne Safari-Leisten, funktioniert offline und speichert alles lokal.</div></div>
    ${window._bip ? `<button class="btn pri full" onclick="_bip.prompt()">${ic('download', 16)}Jetzt installieren</button>` : ''}</div>`);
}
function policyInfo() {
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>Nutzungsgrundsätze</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div><div class="sh-b"><div class="txt">• Ausschliesslich für volljährige Nutzer (18+).
• Nur rechtmässig verfügbare und rechtmässig erworbene Inhalte verwalten.
• Keine Umgehung von Bezahlschranken, DRM oder Downloadbeschränkungen – die App enthält keine Download- oder Entschlüsselungsfunktionen für fremde Webseiten.
• Profile nur mit öffentlich verfügbaren Angaben über volljährige, öffentlich auftretende Personen anlegen. Keine privaten Informationen (Wohnort, Klarname, Kontaktdaten).
• Keine Tracking-, Werbe- oder Analysedienste. Daten verlassen das Gerät nur durch deinen Export.</div></div>`);
}
/* =================== Sheets & Dialoge =================== */
const SHEETS = [];
function openSheet(fn, opt = {}) { SHEETS.push({ fn, opt }); drawSheet(); }
function drawSheet() {
  let l = $('#sheetLayer');
  if (!SHEETS.length) { if (l) l.remove(); return; }
  const top = SHEETS[SHEETS.length - 1];
  const st = l?.querySelector('.sheet')?.scrollTop || 0;
  const foc = document.activeElement?.id; const selS = document.activeElement?.selectionStart;
  if (!l) { l = document.createElement('div'); l.id = 'sheetLayer'; l.className = 'layer'; l.onclick = e => { if (e.target === l) closeSheet(); }; document.body.appendChild(l); }
  l.innerHTML = `<div class="sheet ${top.opt.wide ? 'wide' : ''}"><div class="grab"></div>${top.fn()}</div>`;
  const sh = l.querySelector('.sheet'); if (top._drawn) sh.style.animation = 'none', sh.scrollTop = st; top._drawn = true;
  const kf = top.opt.keepFocus && foc === top.opt.keepFocus ? $('#' + foc) : null;
  if (kf) { kf.focus(); try { kf.setSelectionRange(selS, selS); } catch { } }
  // Wischen nach unten schliesst
  let y0 = null; sh.ontouchstart = e => { y0 = sh.scrollTop <= 0 ? e.touches[0].clientY : null; };
  sh.ontouchmove = e => { if (y0 == null) return; const d = e.touches[0].clientY - y0; if (d > 0 && !isTablet()) sh.style.transform = `translateY(${d}px)`; };
  sh.ontouchend = e => { if (y0 == null) return; const d = e.changedTouches[0].clientY - y0; sh.style.transform = ''; if (d > 120 && !isTablet()) closeSheet(); y0 = null; };
}
function refreshSheet() { if (SHEETS.length) drawSheet(); }
function closeSheet() { SHEETS.pop(); drawSheet(); }
function closeAllSheets() { SHEETS.length = 0; drawSheet(); }
function closeAllOverlays() { closeAllSheets(); closeSearch(); closeLightbox(); }

function ask({ title, msg = '', fields = [], ok = 'OK', danger = false }) {
  return new Promise(res => {
    const l = document.createElement('div'); l.className = 'layer dl';
    l.innerHTML = `<form class="dlg"><h3>${esc(title)}</h3>${msg ? `<p>${esc(msg)}</p>` : '<div class="sp8"></div>'}${fields.map((f, i) => `<div class="fg">${f.label ? `<label>${esc(f.label)}</label>` : ''}${f.type === 'select'
      ? `<select class="inp" name="${f.k}">${f.options.map(([v, l]) => `<option value="${esc(v)}" ${v === f.value ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select>`
      : `<input class="inp" name="${f.k}" type="${f.type || 'text'}" value="${esc(f.value ?? '')}" placeholder="${esc(f.placeholder || '')}" ${f.type === 'password' ? 'autocomplete="new-password"' : ''} ${f.inputmode ? `inputmode="${f.inputmode}"` : ''} ${i === 0 ? 'autofocus' : ''}>`}</div>`).join('')}
      <div class="brow"><button type="button" class="btn" data-c>Abbrechen</button><button class="btn ${danger ? 'dan' : 'pri'}">${esc(ok)}</button></div></form>`;
    document.body.appendChild(l);
    const fm = l.querySelector('form'); const done = v => { l.remove(); res(v); };
    l.querySelector('[data-c]').onclick = () => done(null);
    l.onclick = e => { if (e.target === l) done(null); };
    fm.onsubmit = e => { e.preventDefault(); const o = {}; fields.forEach(f => o[f.k] = fm.elements[f.k].value); done(o); };
    setTimeout(() => fm.querySelector('input,select')?.focus(), 60);
  });
}
const confirmDlg = (title, msg, ok = 'OK') => ask({ title, msg, ok, danger: /lösch|zurück|entfern/i.test(ok) }).then(r => !!r);

/* ---------- generisches Formular ---------- */
let FORM = null;
function formSheet(title, fields, data, onSave, opt = {}) {
  FORM = { data: JSON.parse(JSON.stringify(data)), fields, onSave };
  openSheet(() => `<div class="sh-h"><button class="tx" onclick="closeSheet()">Abbrechen</button><h3>${esc(title)}</h3><button class="tx r" onclick="submitForm()">Sichern</button></div>
    <form class="sh-b" id="fm" onsubmit="event.preventDefault();submitForm()">${FORM.fields.map(f => fieldHtml(f)).join('')}
    ${opt.footer || ''}<button class="btn pri full" type="submit">${ic('save', 16)}Speichern</button></form>`, { wide: opt.wide });
}
function fieldHtml(f) {
  const v = FORM.data[f.k];
  if (f.type === 'row') return `<div class="frow">${f.items.map(fieldHtml).join('')}</div>`;
  const lab = `<label>${esc(f.label)}</label>`;
  switch (f.type) {
    case 'textarea': return `<div class="fg">${lab}<textarea class="inp" name="${f.k}" rows="${f.rows || 3}" placeholder="${esc(f.ph || '')}">${esc(v)}</textarea></div>`;
    case 'select': return `<div class="fg">${lab}<select class="inp" name="${f.k}">${f.options.map(([o, l]) => `<option value="${esc(o)}" ${String(o) === String(v ?? '') ? 'selected' : ''}>${esc(l)}</option>`).join('')}</select></div>`;
    case 'tags': return `<div class="fg">${lab}<input class="inp" name="${f.k}" value="${esc((v || []).join(', '))}" placeholder="${esc(f.ph || 'durch Komma getrennt')}" list="dl-${f.k}"><datalist id="dl-${f.k}">${(f.suggest || []).map(s => `<option value="${esc(s)}">`).join('')}</datalist></div>`;
    case 'rating': return `<div class="fg">${lab}<div id="frate">${stars(v || 0, 'formRate', 26)}</div></div>`;
    case 'perfs': return `<div class="fg">${lab}<div class="pickl">${S.performers.map(p => `<button type="button" class="chip ${(v || []).includes(p.id) ? 'on' : ''}" onclick="formTogglePerf('${f.k}','${p.id}',this)"><img src="${avatarOf(p)}" style="width:20px;height:20px;border-radius:50%;margin-left:-6px">${esc(p.name)}</button>`).join('')}</div></div>`;
    case 'image': return `<div class="fg">${lab}<div class="row"><img id="prev-${f.k}" src="${esc(v || f.fallback || '')}" style="width:${f.round ? 56 : 88}px;height:56px;object-fit:cover;border-radius:${f.round ? '50%' : '10px'};background:var(--card2)"><input class="inp" name="${f.k}" value="${esc(v && !String(v).startsWith('data:') ? v : '')}" placeholder="Bild-URL oder Datei" oninput="$('#prev-${f.k}').src=this.value||'${esc(f.fallback || '')}'"><button type="button" class="ib" onclick="formPickImage('${f.k}')">${ic('upload', 17)}</button>${v ? `<button type="button" class="ib" onclick="FORM.data['${f.k}']='';refreshSheet()">${ic('x', 16)}</button>` : ''}</div></div>`;
    case 'kv': return `<div class="fg">${lab}<textarea class="inp" name="${f.k}" rows="4" placeholder="Schlüssel: Wert (eine Angabe pro Zeile)">${esc((v || []).map(([a, b]) => a + ': ' + b).join('\n'))}</textarea></div>`;
    case 'links': return `<div class="fg">${lab}<textarea class="inp" name="${f.k}" rows="3" placeholder="Bezeichnung | https://… (eine pro Zeile)">${esc((v || []).map(l => l.label + ' | ' + l.url).join('\n'))}</textarea></div>`;
    case 'checkbox': return `<div class="fg row between" style="padding:4px"><b style="font-weight:500">${esc(f.label)}</b>${sw(!!v, `FORM.data['${f.k}']=!FORM.data['${f.k}'];syncForm();refreshSheet()`)}</div>`;
    default: return `<div class="fg">${lab}<input class="inp" name="${f.k}" type="${f.type || 'text'}" value="${esc(v ?? '')}" placeholder="${esc(f.ph || '')}" ${f.req ? 'required' : ''}></div>`;
  }
}
function syncForm() {
  const fm = $('#fm'); if (!fm) return;
  const walk = fs => fs.forEach(f => {
    if (f.type === 'row') return walk(f.items);
    const el = fm.elements[f.k]; if (!el) return;
    if (f.type === 'tags') FORM.data[f.k] = splitTags(el.value);
    else if (f.type === 'number') FORM.data[f.k] = Number(el.value) || 0;
    else if (f.type === 'kv') FORM.data[f.k] = el.value.split('\n').map(l => l.split(':')).filter(a => a[0].trim()).map(([a, ...b]) => [a.trim(), b.join(':').trim()]);
    else if (f.type === 'links') FORM.data[f.k] = el.value.split('\n').map(l => l.split('|')).filter(a => (a[1] || a[0]).trim()).map(([a, b]) => b ? { label: a.trim(), url: fixUrl(b.trim()) } : { label: host(fixUrl(a.trim())), url: fixUrl(a.trim()) });
    else if (f.type === 'image') { if (el.value.trim()) FORM.data[f.k] = el.value.trim(); }
    else FORM.data[f.k] = el.value;
  });
  walk(FORM.fields);
}
function formRate(n) { syncForm(); FORM.data.rating = n; refreshSheet(); }
function formTogglePerf(k, id, el) { const a = FORM.data[k] = FORM.data[k] || []; const i = a.indexOf(id); i >= 0 ? a.splice(i, 1) : a.push(id); el.classList.toggle('on'); }
async function formPickImage(k) { const f = await pickFile('image/*'); if (!f) return; syncForm(); FORM.data[k] = await resizeImage(f[0], 900); refreshSheet(); }
function submitForm() { syncForm(); const ok = FORM.onSave(FORM.data); if (ok === false) return; closeSheet(); commit(); }

function pickFile(accept, multiple = false) {
  return new Promise(res => { const i = $('#filePick'); i.value = ''; i.accept = accept; i.multiple = multiple; i.onchange = () => res(i.files.length ? [...i.files] : null); i.click(); });
}
function resizeImage(file, max) {
  return new Promise(res => { const u = URL.createObjectURL(file); const im = new Image(); im.onload = () => { const s = Math.min(1, max / Math.max(im.width, im.height)); const c = document.createElement('canvas'); c.width = im.width * s; c.height = im.height * s; c.getContext('2d').drawImage(im, 0, 0, c.width, c.height); URL.revokeObjectURL(u); res(c.toDataURL('image/jpeg', .85)); }; im.onerror = () => res(''); im.src = u; });
}
const fixUrl = u => { u = String(u || '').trim(); if (!u) return ''; if (/^(https?:|blob:|data:)/i.test(u)) return u; return 'https://' + u; };

/* =================== CRUD =================== */
function editVideo(id, preset = {}) {
  const v = id ? V(id) : { id: uid(), title: '', src: '', desc: '', duration: 0, source: '', performers: [], categories: [], tags: [], rating: 0, notes: '', fav: false, folder: UI.folder || '', added: now(), markers: [], ...preset };
  const d = { ...v, durationStr: v.duration ? fmtT(v.duration) : '', thumb: v.thumb || '' };
  formSheet(id ? 'Video bearbeiten' : 'Neues Video', [
    { k: 'title', label: 'Titel', req: true, ph: 'Titel des Videos' },
    ...(v.fileId ? [] : [{ k: 'src', label: 'Video-URL', type: 'url', ph: 'https://… (Videoseite oder Datei)' }]),
    { k: 'thumb', label: 'Vorschaubild', type: 'image', fallback: art(v.id, 640, 360) },
    { type: 'row', items: [{ k: 'durationStr', label: 'Dauer (mm:ss)', ph: '12:30' }, { k: 'source', label: 'Quelle', ph: 'z. B. Offizielle Webseite' }] },
    { k: 'performers', label: 'Darstellerinnen', type: 'perfs' },
    { k: 'categories', label: 'Kategorien', type: 'tags', suggest: allCats() },
    { k: 'tags', label: 'Tags', type: 'tags', suggest: allTags() },
    { k: 'folder', label: 'Ordner', type: 'select', options: [['', '— Kein Ordner —'], ...S.folders.map(f => [f, f])] },
    { k: 'rating', label: 'Persönliche Bewertung', type: 'rating' },
    { k: 'desc', label: 'Beschreibung', type: 'textarea' },
    { k: 'notes', label: 'Eigene Notizen', type: 'textarea' },
  ], d, data => {
    if (!data.title.trim()) { toast('Titel fehlt', 'info'); return false; }
    const o = id ? V(id) : v; const { durationStr, ...rest } = data; Object.assign(o, rest, { duration: parseT(durationStr) || o.duration || 0, src: data.src ? fixUrl(data.src) : (o.src || '') });
    if (o.src && isDirectVideo(o.src) && (!o.thumb || !o.duration)) fillVideoMeta(o);
    if (!id) { S.videos.unshift(o); const dup = S.videos.find(x => x !== o && ((o.src && x.src === o.src) || (norm(x.title) === norm(o.title) && x.duration === o.duration))); toast(dup ? 'Gespeichert – mögliches Duplikat erkannt' : 'Video gespeichert', dup ? 'copy' : 'check'); }
  });
}
function editPerformer(id) {
  const p = id ? P(id) : { id: uid(), name: '', aliases: [], avatar: '', cover: '', desc: '', bio: [], website: '', socials: [], links: [], notes: '', rating: 0, tags: [], fav: false, added: now() };
  formSheet(id ? 'Profil bearbeiten' : 'Neues Profil', [
    { k: 'name', label: 'Künstlername', req: true },
    { k: 'aliases', label: 'Weitere Künstlernamen', type: 'tags' },
    { k: 'avatar', label: 'Profilbild', type: 'image', round: true, fallback: avatarOf(p) },
    { k: 'cover', label: 'Titelbild', type: 'image', fallback: coverOf(p) },
    { k: 'desc', label: 'Beschreibung', type: 'textarea' },
    { k: 'bio', label: 'Öffentlich verfügbare Angaben', type: 'kv' },
    { k: 'website', label: 'Offizielle Webseite', type: 'url', ph: 'https://' },
    { k: 'socials', label: 'Social-Media-Links', type: 'links' },
    { k: 'links', label: 'Externe Links', type: 'links' },
    { k: 'tags', label: 'Tags', type: 'tags', suggest: allTags() },
    { k: 'rating', label: 'Bewertung', type: 'rating' },
    { k: 'notes', label: 'Persönliche Notizen', type: 'textarea' },
  ], p, data => {
    if (!data.name.trim()) { toast('Name fehlt', 'info'); return false; }
    data.website = fixUrl(data.website);
    if (id) Object.assign(P(id), data); else { S.performers.push(data); UI.perfId = data.id; UI.view = 'performers'; UI.perfTab = 'overview'; toast('Profil angelegt', 'user'); }
  }, { footer: '<div class="lf" style="padding:0 4px 14px">Nur öffentlich verfügbare Angaben volljähriger Personen. Keine privaten Daten.</div>' });
}
function editImage(id) {
  const i = id ? IM(id) : { id: uid(), title: '', src: '', album: UI.gf.album || '', performers: [], tags: [], fav: false, added: now() };
  formSheet(id ? 'Bild bearbeiten' : 'Bild hinzufügen', [
    { k: 'title', label: 'Titel' }, ...(i.fileId ? [] : [{ k: 'src', label: 'Bild-URL', type: 'url', ph: 'https://…' }]),
    { k: 'album', label: 'Album', type: 'tags', suggest: uniq(S.images.map(x => x.album).filter(Boolean)) },
    { k: 'performers', label: 'Darstellerinnen', type: 'perfs' }, { k: 'tags', label: 'Tags', type: 'tags', suggest: allTags() },
  ], { ...i, album: i.album ? [i.album] : [] }, data => {
    data.album = (data.album || [])[0] || ''; if (data.src) data.src = fixUrl(data.src); if (!data.title) data.title = data.src ? host(data.src) : 'Bild';
    if (id) Object.assign(IM(id), data); else { if (!data.src && !data.fileId) { toast('URL fehlt', 'info'); return false; } S.images.unshift(data); toast('Bild hinzugefügt', 'image'); }
  });
}
function editSite(id, preset = {}) {
  const s = id ? SI(id) : { id: uid(), title: '', url: '', fav: true, folder: '', notes: '', added: now(), ...preset };
  formSheet(id ? 'Webseite bearbeiten' : 'Webseite hinzufügen', [
    { k: 'title', label: 'Name' }, { k: 'url', label: 'Adresse', type: 'url', req: true, ph: 'https://' },
    { k: 'folder', label: 'Lesezeichen-Ordner', ph: 'optional' }, { k: 'fav', label: 'Als Favorit (Startseite)', type: 'checkbox' }, { k: 'notes', label: 'Notizen', type: 'textarea' },
  ], s, data => {
    if (!data.url) { toast('Adresse fehlt', 'info'); return false; } data.url = fixUrl(data.url); data.title = data.title || host(data.url);
    if (id) Object.assign(SI(id), data); else { S.sites.push(data); toast('Lesezeichen gespeichert', 'bookmark'); }
  });
}
function editCollection(id, initialItems) {
  const c = id ? C(id) : { id: uid(), name: '', type: initialItems ? (uniq(initialItems.map(i => i.kind)).length > 1 ? 'mixed' : { video: 'videos', image: 'images', performer: 'performers', site: 'sites' }[initialItems[0].kind]) : 'videos', desc: '', cover: '', items: (initialItems || []).map(x => ({ ...x, at: now() })), sort: 'manual', smart: null };
  const d = { ...c, isSmart: !!c.smart, ...(c.smart || {}) };
  const fields = () => [
    { k: 'name', label: 'Name', req: true }, { k: 'type', label: 'Typ', type: 'select', options: Object.entries(CTYPE_DE) },
    { k: 'desc', label: 'Beschreibung', type: 'textarea', rows: 2 }, { k: 'cover', label: 'Titelbild', type: 'image', fallback: colCover(c) },
    { k: 'sort', label: 'Sortierung', type: 'select', options: [['manual', 'Manuell'], ['title', 'Titel'], ['added', 'Zuletzt hinzugefügt']] },
    ...(id && !c.smart ? [] : [{ k: 'isSmart', label: 'Intelligente Sammlung (Regeln)', type: 'checkbox' }]),
    ...(FORM?.data?.isSmart ?? d.isSmart ? [
      { type: 'row', items: [{ k: 'minRating', label: 'Mindestbewertung', type: 'select', options: [[0, 'egal'], [1, '1+'], [2, '2+'], [3, '3+'], [4, '4+'], [5, '5']] }, { k: 'days', label: 'Hinzugefügt in', type: 'select', options: [[0, 'egal'], [7, '7 Tagen'], [30, '30 Tagen'], [90, '90 Tagen']] }] },
      { type: 'row', items: [{ k: 'cat', label: 'Kategorie', type: 'select', options: [['', 'egal'], ...allCats().map(x => [x, x])] }, { k: 'perf', label: 'Darstellerin', type: 'select', options: [['', 'egal'], ...S.performers.map(p => [p.id, p.name])] }] },
      { k: 'tag', label: 'Tag', type: 'select', options: [['', 'egal'], ...uniq(S.videos.flatMap(v => v.tags || [])).sort().map(t => [t, t])] },
      { k: 'fav', label: 'Nur Favoriten', type: 'checkbox' }, { k: 'unwatched', label: 'Nur ungesehene', type: 'checkbox' }, { k: 'inProgress', label: 'Nur angefangene', type: 'checkbox' }] : []),
  ];
  formSheet(id ? 'Sammlung bearbeiten' : 'Neue Sammlung', fields(), d, data => {
    if (!data.name.trim()) { toast('Name fehlt', 'info'); return false; }
    const o = { id: c.id, name: data.name.trim(), type: data.isSmart ? 'videos' : data.type, desc: data.desc, cover: data.cover, sort: data.sort, items: c.items, smart: data.isSmart ? { minRating: +data.minRating || 0, days: +data.days || 0, cat: data.cat || '', perf: data.perf || '', tag: data.tag || '', fav: !!data.fav, unwatched: !!data.unwatched, inProgress: !!data.inProgress } : null };
    if (id) Object.assign(C(id), o); else { S.collections.unshift(o); toast('Sammlung erstellt', 'layers'); if (!initialItems) { UI.view = 'collections'; UI.colId = o.id; } }
    if (initialItems) closeSheet();
  });
  // Smart-Felder dynamisch
  const top = SHEETS[SHEETS.length - 1]; const orig = top.fn; top.fn = () => { FORM.fields = fields(); return orig(); };
  refreshSheet();
}
function deleteEntity(kind, id, silent) {
  if (kind === 'video') { const v = V(id); if (v?.fileId) { DB.del('files', v.fileId); URL.revokeObjectURL(FILES.get(v.fileId)); FILES.delete(v.fileId); } S.videos = S.videos.filter(x => x.id !== id); }
  if (kind === 'image') { const i = IM(id); if (i?.fileId) { DB.del('files', i.fileId); FILES.delete(i.fileId); } S.images = S.images.filter(x => x.id !== id); }
  if (kind === 'performer') { S.performers = S.performers.filter(x => x.id !== id); [...S.videos, ...S.images].forEach(x => x.performers = (x.performers || []).filter(p => p !== id)); }
  if (kind === 'site') S.sites = S.sites.filter(x => x.id !== id);
  S.collections.forEach(c => c.items = (c.items || []).filter(x => !(x.kind === kind && x.id === id)));
  if (!silent) commit();
}

/* ---------- Video-Detail ---------- */
function openVideo(id) {
  openSheet(() => {
    const v = V(id); if (!v) return '<div class="sh-b">Gelöscht.</div>';
    const cols = S.collections.filter(c => !c.smart && c.items.some(x => x.kind === 'video' && x.id === id));
    return `<div class="sh-h"><button class="tx" onclick="closeSheet()">Schliessen</button><h3></h3><button class="tx r" onclick="editVideo('${id}')">Bearbeiten</button></div>
    <div class="dhero" onclick="closeSheet();playVideo('${id}')"><img src="${thumbOf(v)}"><div class="pb"><span>${ic('play', 26)}</span></div>${pct(v) > 0 ? `<div class="prog"><i style="width:${pct(v)}%"></i></div>` : ''}</div>
    <div class="sh-b"><div class="dt">${esc(v.title)}</div>
      <div class="dm"><span>${ic('clock', 13, 'style="display:inline;vertical-align:-2px"')} ${fmtT(v.duration)}</span>${v.source ? `<span>${esc(v.source)}</span>` : ''}<span>Hinzugefügt ${fmtD(v.added)}</span><span>Angesehen: ${ago(v.lastViewed)}</span>${v.fileId ? '<span class="pill ac">Offline verfügbar</span>' : ''}</div>
      <div class="brow"><button class="btn pri" onclick="closeSheet();playVideo('${id}')">${ic('play', 16)}${pct(v) > 0 && pct(v) < 95 ? 'Fortsetzen bei ' + fmtT(v.progress) : 'Abspielen'}</button>
        <button class="btn ${v.fav ? 'pri' : ''}" style="${v.fav ? 'background:#ff2d6f' : ''}" onclick="V('${id}').fav=!V('${id}').fav;commit()">${ic('heart', 16, v.fav ? 'fill="currentColor"' : '')}</button>
        <button class="btn" onclick="pickCollection([{kind:'video',id:'${id}'}])">${ic('layers', 16)}</button>
        <button class="btn" onclick="enqueue('${id}')" title="Zur Warteschlange">${ic('queue', 16)}</button>
        ${v.src && !v.fileId ? `<button class="btn" onclick="closeAllSheets();browseTo('${esc(v.src)}')" title="Im Browser öffnen">${ic('globe', 16)}</button>` : ''}</div>
      <div class="blk row between"><span class="muted">Bewertung</span>${stars(v.rating, `rateV.bind(null,'${id}')`)}</div>
      ${(v.performers || []).length ? `<div class="blk"><h4>Darstellerinnen</h4><div class="hs" style="padding:0">${v.performers.map(P).filter(Boolean).map(p => `<div class="pcard" style="width:84px" onclick="openPerformer('${p.id}')"><img src="${avatarOf(p)}" style="width:72px;height:72px"><div class="t" style="font-size:12.5px">${esc(p.name)}</div></div>`).join('')}</div></div>` : ''}
      ${(v.categories || []).length || (v.tags || []).length ? `<div class="blk"><h4>Kategorien & Tags</h4><div class="tagl">${(v.categories || []).map(c => `<button class="pill" data-c="${esc(c)}" onclick="closeAllSheets();UI.f.cat=this.dataset.c;go('library',{libTab:'videos'})">${esc(c)}</button>`).join('')}${(v.tags || []).map(t => `<button class="pill ac" data-q="${esc(t)}" onclick="closeAllSheets();UI.f.tag=this.dataset.q;go('library',{libTab:'videos'})">#${esc(t)}</button>`).join('')}</div></div>` : ''}
      ${v.desc ? `<div class="blk"><h4>Beschreibung</h4><div class="txt">${esc(v.desc)}</div></div>` : ''}
      ${(v.markers || []).length ? `<div class="blk"><h4>Zeitmarkierungen</h4>${v.markers.map(m => `<div class="mk" onclick="closeSheet();playVideo('${id}',null,false,${m.t})"><b>${fmtT(m.t)}</b><span style="flex:1">${esc(m.label)}</span>${ic('play', 14)}</div>`).join('')}</div>` : ''}
      <div class="blk"><h4>Eigene Notizen</h4><textarea class="note" placeholder="Notizen …" oninput="V('${id}').notes=this.value;save()">${esc(v.notes)}</textarea></div>
      <div class="blk"><dl class="kv"><dt>Ordner</dt><dd>${esc(v.folder || '—')}</dd><dt>Quelle</dt><dd>${esc(v.src ? host(v.src) : v.fileId ? 'Lokale Datei' : 'Keine Quelle')}</dd><dt>Sammlungen</dt><dd>${cols.map(c => esc(c.name)).join(', ') || '—'}</dd><dt>Fortschritt</dt><dd>${Math.round(pct(v))} %</dd></dl></div>
      <div class="brow"><button class="btn sm" onclick="V('${id}').progress=0;commit()">${ic('reload', 14)}Fortschritt zurücksetzen</button><button class="btn sm dan" onclick="delVideo('${id}')">${ic('trash', 14)}Löschen</button></div>
    </div>`;
  });
}
function rateV(id, n) { V(id).rating = n; commit(); }
async function delVideo(id) { if (!await confirmDlg('Video löschen?', 'Das Video wird aus Bibliothek und Sammlungen entfernt.', 'Löschen')) return; deleteEntity('video', id); closeSheet(); toast('Video gelöscht', 'trash'); }

/* ---------- Import ---------- */
async function importFiles(kind, perfId) {
  const files = await pickFile(kind === 'video' ? 'video/*' : 'image/*', true); if (!files) return;
  toast(`${files.length} Datei(en) werden importiert …`, 'upload');
  let n = 0;
  for (const f of files) {
    const fileId = 'f' + uid();
    try { await DB.put('files', fileId, f); } catch (e) { toast('Speicher voll?', 'x'); break; }
    const url = URL.createObjectURL(f); FILES.set(fileId, url);
    if (kind === 'video') {
      const meta = await videoMeta(url);
      const title = f.name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ');
      const dup = S.videos.find(v => norm(v.title) === norm(title) && Math.abs(v.duration - meta.duration) < 2);
      S.videos.unshift({ id: uid(), title, fileId, src: '', thumb: meta.thumb, desc: '', duration: Math.round(meta.duration), source: 'Eigene Datei', performers: perfId ? [perfId] : [], categories: [], tags: [], rating: 0, notes: '', fav: false, folder: UI.folder || '', added: now(), lastViewed: null, progress: 0, markers: [], size: f.size });
      if (dup) toast('Mögliches Duplikat: ' + title, 'copy');
    } else {
      S.images.unshift({ id: uid(), title: f.name.replace(/\.[^.]+$/, ''), fileId, src: '', album: UI.gf.album || '', performers: perfId ? [perfId] : [], tags: [], fav: false, added: now() });
    }
    n++;
  }
  toast(`${n} ${kind === 'video' ? 'Video(s)' : 'Bild(er)'} importiert`, 'check'); commit();
}
function videoMeta(url) {
  return new Promise(res => {
    const v = document.createElement('video'); v.preload = 'metadata'; v.muted = true; v.playsInline = true; v.src = url;
    let done = false; const fin = (o) => { if (done) return; done = true; if (!isFinite(o.duration)) o.duration = 0; v.removeAttribute('src'); v.load(); res(o); };
    v.onloadedmetadata = () => { v.currentTime = Math.min(2, (v.duration || 0) / 3); };
    v.onseeked = () => { let thumb = ''; try { const c = document.createElement('canvas'); c.width = 480; c.height = 480 * (v.videoHeight / v.videoWidth || .5625); c.getContext('2d').drawImage(v, 0, 0, c.width, c.height); thumb = c.toDataURL('image/jpeg', .75); } catch { } fin({ duration: v.duration || 0, thumb }); };
    v.onerror = () => fin({ duration: 0, thumb: '' }); setTimeout(() => fin({ duration: v.duration || 0, thumb: '' }), 6000);
  });
}

/* Dauer und Vorschaubild für Video-URLs nachladen (Vorschau nur, wenn der Server CORS erlaubt) */
async function fillVideoMeta(o) {
  const m = await videoMeta(o.src); const v = V(o.id) || o;
  if (!v.duration && m.duration && isFinite(m.duration)) v.duration = Math.round(m.duration);
  if (!v.thumb && m.thumb) v.thumb = m.thumb;
  if (m.duration || m.thumb) commit();
}
/* Eigene Videodatei mit einem bestehenden Eintrag verknüpfen */
async function attachFile(id) {
  const f = await pickFile('video/*'); if (!f) return; const v = V(id); if (!v) return;
  const fileId = 'f' + uid();
  try { await DB.put('files', fileId, f[0]); } catch { return toast('Speicher voll?', 'x'); }
  if (v.fileId) { DB.del('files', v.fileId); URL.revokeObjectURL(FILES.get(v.fileId)); FILES.delete(v.fileId); }
  const url = URL.createObjectURL(f[0]); FILES.set(fileId, url);
  const meta = await videoMeta(url);
  Object.assign(v, { fileId, size: f[0].size, duration: Math.round(meta.duration) || v.duration, thumb: v.thumb || meta.thumb });
  toast('Datei verknüpft – offline verfügbar', 'check'); commit();
  if (PL && PL.id === id) loadCurrent(0);
}

/* ---------- Export / Backup ---------- */
function download(name, text) { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: 'application/json' })); a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); }
async function exportData(encrypted) {
  const date = new Date().toISOString().slice(0, 10);
  if (!encrypted) { download(`nethub-backup-${date}.json`, JSON.stringify({ nethub: 1, exported: now(), data: S })); toast('Backup exportiert', 'download'); return; }
  const r = await ask({ title: 'Verschlüsselter Export', msg: 'Ohne dieses Passwort lässt sich das Backup nicht wiederherstellen.', fields: [{ k: 'a', label: 'Passwort', type: 'password' }, { k: 'b', label: 'Wiederholen', type: 'password' }], ok: 'Exportieren' });
  if (!r) return; if (r.a.length < 6) return toast('Mindestens 6 Zeichen', 'info'); if (r.a !== r.b) return toast('Passwörter stimmen nicht überein', 'x');
  const salt = crypto.getRandomValues(new Uint8Array(16)); const k = await deriveKey(r.a, salt);
  download(`nethub-backup-${date}.enc.json`, JSON.stringify({ nethubEncrypted: 1, salt: b64(salt), ...(await encJSON(k, S)) })); toast('Verschlüsselt exportiert', 'lock');
}
async function importBackup() {
  const f = await pickFile('.json,application/json'); if (!f) return;
  try {
    let o = JSON.parse(await f[0].text()); let data;
    if (o.nethubEncrypted) { const r = await ask({ title: 'Backup entschlüsseln', fields: [{ k: 'p', label: 'Passwort', type: 'password' }] }); if (!r) return; data = await decJSON(await deriveKey(r.p, ub64(o.salt)), o).catch(() => null); if (!data) return toast('Falsches Passwort', 'x'); }
    else data = o.data;
    if (!data || !Array.isArray(data.videos)) throw new Error('format');
    if (!await confirmDlg('Backup wiederherstellen?', 'Aktuelle Daten werden ersetzt (lokale Mediendateien bleiben erhalten).', 'Wiederherstellen')) return;
    S = migrate(data); toast('Backup wiederhergestellt', 'check'); commit();
  } catch (e) { toast('Ungültige Backup-Datei', 'x'); }
}
async function wipeAll() {
  if (!await confirmDlg('Alle Daten löschen?', 'Bibliothek, Profile, Einstellungen, PIN und importierte Dateien werden unwiderruflich gelöscht.', 'Endgültig löschen')) return;
  await DB.clear('files'); await DB.clear('kv'); location.reload();
}
async function storeInfo() { try { const e = await navigator.storage.estimate(); const el = $('#storeInfo'); if (el) el.textContent = (e.usage / 1048576).toFixed(1) + ' MB'; } catch { } }

/* =================== Globale Suche =================== */
let SR = { q: '', type: 'all' };
function openSearch(q = '') {
  closeAllSheets(); SR.q = q; SR.type = 'all';
  let el = $('#search'); if (!el) { el = document.createElement('div'); el.id = 'search'; document.body.appendChild(el); }
  el.innerHTML = `<div class="sr-top"><label class="fld">${ic('search', 18)}<input id="srq" placeholder="Videos, Profile, Tags, Notizen …" value="${esc(q)}" autocomplete="off" enterkeyhint="search"></label><button class="tx" style="color:var(--accent2);font-size:16px" onclick="closeSearch()">Abbrechen</button></div><div class="sr-body" id="srb"></div>`;
  const inp = $('#srq'); inp.oninput = () => { SR.q = inp.value; drawSearch(); }; inp.onkeydown = e => { if (e.key === 'Enter') { rememberSearch(); inp.blur(); } if (e.key === 'Escape') closeSearch(); };
  drawSearch(); setTimeout(() => inp.focus(), 50);
}
function closeSearch() { const e = $('#search'); if (e) { if (SR.q) rememberSearch(); e.remove(); } }
function rememberSearch() { const q = SR.q.trim(); if (!q || !S.settings.historyOn) return; S.searches = [q, ...S.searches.filter(x => x !== q)].slice(0, 12); save(); }
function setSearch(q, type) { SR.q = q; if (type) SR.type = type; $('#srq').value = q; drawSearch(); }
function hl(s, q) { s = esc(s); if (!q) return s; const i = norm(s).indexOf(norm(q)); return i < 0 ? s : s.slice(0, i) + '<mark>' + s.slice(i, i + q.length) + '</mark>' + s.slice(i + q.length); }
function drawSearch() {
  const q = SR.q.trim(), nq = norm(q), b = $('#srb'); if (!b) return;
  const types = [['all', 'Alle'], ['video', 'Videos'], ['performer', 'Darstellerinnen'], ['image', 'Bilder'], ['site', 'Webseiten'], ['link', 'Links'], ['tag', 'Tags'], ['collection', 'Sammlungen'], ['note', 'Notizen']];
  let html = `<div class="chips">${types.map(([k, l]) => `<button class="chip ${SR.type === k ? 'on' : ''}" onclick="SR.type='${k}';drawSearch()">${l}</button>`).join('')}</div>`;
  if (!q) {
    html += S.savedSearches.length ? `<div class="sr-g"><h5>Gespeicherte Suchen</h5><div class="list">${S.savedSearches.map((s, i) => `<div class="lr" onclick="setSearch(${JSON.stringify(s.q).replace(/"/g, '&quot;')},'${s.type}')"><span class="lic">${ic('bookmark', 16)}</span><div class="lt"><b>${esc(s.q)}</b><span>${types.find(t => t[0] === s.type)?.[1]}</span></div><button class="ib sm tr" onclick="event.stopPropagation();S.savedSearches.splice(${i},1);save();drawSearch()">${ic('x', 15)}</button></div>`).join('')}</div></div>` : '';
    html += S.searches.length ? `<div class="sr-g"><h5>Letzte Suchen</h5><div class="chips" style="flex-wrap:wrap">${S.searches.map(s => `<button class="chip" data-q="${esc(s)}" onclick="setSearch(this.dataset.q)">${ic('clock', 13)}${esc(s)}</button>`).join('')}</div></div>` : '';
    const tags = allTags().slice(0, 24);
    html += `<div class="sr-g"><h5>Vorschläge</h5><div class="chips" style="flex-wrap:wrap">${tags.map(t => `<button class="chip" data-q="${esc(t)}" onclick="setSearch(this.dataset.q)">#${esc(t)}</button>`).join('')}${S.performers.slice(0, 6).map(p => `<button class="chip" data-q="${esc(p.name)}" onclick="setSearch(this.dataset.q)">${ic('user', 13)}${esc(p.name)}</button>`).join('')}</div></div>`;
    b.innerHTML = html; return;
  }
  const m = (...a) => norm(a.flat().join(' ')).includes(nq);
  const want = t => SR.type === 'all' || SR.type === t;
  const R = [];
  if (want('video')) { const r = S.videos.filter(v => m(v.title, v.desc, v.source, perfNames(v), v.categories, v.tags, (v.markers || []).map(x => x.label))); if (r.length) R.push(['Videos', r.map(v => `<div class="lr" onclick="closeSearch();openVideo('${v.id}')"><div class="lth"><img src="${thumbOf(v)}"></div><div class="lt"><b>${hl(v.title, q)}</b><span>${esc(perfNames(v) || v.source || '')} · ${fmtT(v.duration)}</span></div></div>`)]); }
  if (want('performer')) { const r = S.performers.filter(p => m(p.name, p.aliases, p.tags, p.desc)); if (r.length) R.push(['Darstellerinnen', r.map(p => `<div class="lr" onclick="closeSearch();openPerformer('${p.id}')"><img class="lav" src="${avatarOf(p)}"><div class="lt"><b>${hl(p.name, q)}</b><span>${esc((p.aliases || []).join(', ') || (p.tags || []).join(', '))}</span></div></div>`)]); }
  if (want('image')) { const r = S.images.filter(i => m(i.title, i.album, i.tags, (i.performers || []).map(id => P(id)?.name))); if (r.length) R.push(['Bilder', [`<div class="grid sq" style="padding:8px">${r.slice(0, 24).map(i => `<div class="tile" onclick="closeSearch();openLightbox('${i.id}',${JSON.stringify(r.map(x => x.id)).replace(/"/g, "'")})"><img src="${imgSrc(i)}"></div>`).join('')}</div>`]]); }
  if (want('site')) { const r = S.sites.filter(s => m(s.title, s.url, s.folder, s.notes)); const h = S.history.filter(x => m(x.title, x.url)).slice(0, 5); if (r.length || h.length) R.push(['Webseiten', [...r.map(s => `<div class="lr" onclick="closeSearch();browseTo('${esc(s.url)}')"><span class="lic">${ic('bookmark', 16)}</span><div class="lt"><b>${hl(s.title, q)}</b><span>${esc(s.url)}</span></div></div>`), ...h.map(x => `<div class="lr" onclick="closeSearch();browseTo('${esc(x.url)}')"><span class="lic">${ic('clock', 16)}</span><div class="lt"><b>${hl(x.title, q)}</b><span>${esc(x.url)} · Verlauf</span></div></div>`)]]); }
  if (want('link')) { const L = [...S.performers.flatMap(p => [...(p.socials || []), ...(p.links || [])].map(l => ({ ...l, who: p.name }))), ...S.videos.filter(v => v.src).map(v => ({ label: v.title, url: v.src, who: 'Video' }))].filter(l => m(l.label, l.url, l.who)); if (L.length) R.push(['Links', L.map(l => `<div class="lr" onclick="closeSearch();browseTo('${esc(l.url)}')"><span class="lic">${ic('link', 16)}</span><div class="lt"><b>${hl(l.label, q)}</b><span>${esc(l.who)} · ${esc(l.url)}</span></div></div>`)]); }
  if (want('tag')) { const t = allTags().filter(x => norm(x).includes(nq)); if (t.length) R.push(['Tags', [`<div class="chips" style="flex-wrap:wrap;padding:10px">${t.map(x => `<button class="chip on" data-t="${esc(x)}" onclick="closeSearch();UI.f.tag=this.dataset.t;go('library',{libTab:'videos'})">#${hl(x, q)} <span class="muted">${S.videos.filter(v => (v.tags || []).includes(x)).length}</span></button>`).join('')}</div>`]]); }
  if (want('collection')) { const r = S.collections.filter(c => m(c.name, c.desc)); if (r.length) R.push(['Sammlungen', r.map(c => `<div class="lr" onclick="closeSearch();go('collections',{colId:'${c.id}'})"><div class="lth" style="width:56px;aspect-ratio:4/3"><img src="${colCover(c)}"></div><div class="lt"><b>${hl(c.name, q)}</b><span>${colItems(c).length} Elemente</span></div></div>`)]); }
  if (want('note')) {
    const snip = t => { const i = norm(t).indexOf(nq); return esc((i > 30 ? '…' : '') + t.slice(Math.max(0, i - 30), i + 60)); };
    const r = [...S.videos.filter(v => v.notes && norm(v.notes).includes(nq)).map(v => `<div class="lr" onclick="closeSearch();openVideo('${v.id}')"><span class="lic">${ic('note', 16)}</span><div class="lt"><b>${esc(v.title)}</b><span>${snip(v.notes)}</span></div></div>`),
    ...S.performers.filter(p => p.notes && norm(p.notes).includes(nq)).map(p => `<div class="lr" onclick="closeSearch();UI.perfTab='notes';openPerformer('${p.id}');UI.perfTab='notes';render()"><span class="lic">${ic('note', 16)}</span><div class="lt"><b>${esc(p.name)}</b><span>${snip(p.notes)}</span></div></div>`)];
    if (r.length) R.push(['Notizen', r]);
  }
  const total = R.reduce((a, [, r]) => a + r.length, 0);
  html += `<div class="pad row between" style="margin-bottom:10px"><span class="muted" style="font-size:13px">${total ? total + ' Treffer' : ''}</span><button class="btn sm" onclick="saveSearch()">${ic('bookmark', 14)}Suche speichern</button></div>`;
  html += R.length ? R.map(([t, rows]) => `<div class="sr-g"><h5>${t}</h5><div class="list">${rows.join('')}</div></div>`).join('') : emptyBox('search', 'Keine Treffer', `Nichts gefunden für „${esc(q)}“.`, `<button class="btn" onclick="closeSearch();browseTo(${JSON.stringify(q).replace(/"/g, '&quot;')})">${ic('globe', 16)}Im Web suchen</button>`);
  b.innerHTML = html;
}
function saveSearch() { const q = SR.q.trim(); if (!q) return; if (!S.savedSearches.some(s => s.q === q && s.type === SR.type)) S.savedSearches.unshift({ q, type: SR.type }); save(); toast('Suche gespeichert', 'bookmark'); }

/* =================== Lightbox / Galerie =================== */
let LB = null;
function openLightbox(id, ids, slideshow = false) {
  ids = ids && ids.length ? ids : filteredImages().map(i => i.id); if (!ids.includes(id)) ids = [id, ...ids];
  LB = { ids, i: ids.indexOf(id), zoom: 1, tx: 0, ty: 0, show: slideshow, timer: null };
  let el = $('#lightbox'); if (!el) { el = document.createElement('div'); el.id = 'lightbox'; document.body.appendChild(el); }
  drawLB(); if (slideshow) toggleSlideshow(true);
}
function startSlideshow(ids) { ids = ids.split(','); openLightbox(ids[0], ids, true); }
function drawLB() {
  const el = $('#lightbox'); if (!el || !LB) return; const im = IM(LB.ids[LB.i]); if (!im) return closeLightbox();
  el.innerHTML = `<div class="lbt"><button class="ib" onclick="closeLightbox()">${ic('x', 20)}</button><div class="tt">${esc(im.title)}<div class="muted" style="font-size:12px;font-weight:400">${LB.i + 1} von ${LB.ids.length}${im.album ? ' · ' + esc(im.album) : ''}</div></div><button class="ib" onclick="closeLightbox();editImage('${im.id}')">${ic('edit', 18)}</button></div>
    <div class="lbs" id="lbs"><img id="lbimg" src="${imgSrc(im)}" style="transform:translate(${LB.tx}px,${LB.ty}px) scale(${LB.zoom})" draggable="false"></div>
    ${isTablet() ? `<button class="ib lbnav" style="left:16px;background:rgba(255,255,255,.14)" onclick="lbGo(-1)">${ic('left', 22)}</button><button class="ib lbnav" style="right:16px;background:rgba(255,255,255,.14)" onclick="lbGo(1)">${ic('right', 22)}</button>` : ''}
    <div class="lbb"><button class="ib ${im.fav ? 'on' : ''}" onclick="IM('${im.id}').fav=!IM('${im.id}').fav;save();drawLB();render()">${ic('heart', 19, im.fav ? 'fill="currentColor"' : '')}</button>
      <button class="ib" onclick="lbZoom()">${ic('zoom', 19)}</button>
      <button class="ib ${LB.show ? 'on' : ''}" onclick="toggleSlideshow()">${ic(LB.show ? 'pause' : 'play', 18)}</button>
      <button class="ib" onclick="pickCollection([{kind:'image',id:'${im.id}'}])">${ic('layers', 19)}</button>
      ${(im.performers || []).length ? `<button class="ib" onclick="closeLightbox();openPerformer('${im.performers[0]}')">${ic('user', 19)}</button>` : ''}
      <button class="ib" onclick="lbDelete('${im.id}')">${ic('trash', 18)}</button></div>`;
  // Gesten: Wischen, Doppeltippen, Pinch
  const st = $('#lbs'); let t0 = null, lastTap = 0, pinch = null;
  st.ontouchstart = e => { if (e.touches.length === 2) { pinch = { d: dist(e.touches), z: LB.zoom }; return; } t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY, tx: LB.tx, ty: LB.ty }; };
  st.ontouchmove = e => { e.preventDefault(); const img = $('#lbimg'); if (pinch && e.touches.length === 2) { LB.zoom = Math.max(1, Math.min(5, pinch.z * dist(e.touches) / pinch.d)); img.style.transform = `translate(${LB.tx}px,${LB.ty}px) scale(${LB.zoom})`; return; } if (!t0) return; const dx = e.touches[0].clientX - t0.x, dy = e.touches[0].clientY - t0.y; if (LB.zoom > 1) { LB.tx = t0.tx + dx; LB.ty = t0.ty + dy; } img.style.transition = 'none'; img.style.transform = LB.zoom > 1 ? `translate(${LB.tx}px,${LB.ty}px) scale(${LB.zoom})` : `translate(${dx}px,${Math.max(0, dy)}px)`; };
  st.ontouchend = e => { const img = $('#lbimg'); img.style.transition = ''; if (pinch) { pinch = null; if (LB.zoom <= 1.05) { LB.zoom = 1; LB.tx = LB.ty = 0; drawLB(); } return; } if (!t0) return; const dx = e.changedTouches[0].clientX - t0.x, dy = e.changedTouches[0].clientY - t0.y; t0 = null;
    if (LB.zoom === 1) { if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy)) return lbGo(dx < 0 ? 1 : -1); if (dy > 120) return closeLightbox(); img.style.transform = ''; }
    if (Math.abs(dx) < 8 && Math.abs(dy) < 8) { if (now() - lastTap < 300) lbZoom(); lastTap = now(); } };
  st.ondblclick = () => lbZoom();
  st.onwheel = e => { e.preventDefault(); LB.zoom = Math.max(1, Math.min(5, LB.zoom - e.deltaY * .002)); if (LB.zoom === 1) LB.tx = LB.ty = 0; $('#lbimg').style.transform = `translate(${LB.tx}px,${LB.ty}px) scale(${LB.zoom})`; };
}
const dist = t => Math.hypot(t[0].clientX - t[1].clientX, t[0].clientY - t[1].clientY);
function lbGo(d) { LB.i = (LB.i + d + LB.ids.length) % LB.ids.length; LB.zoom = 1; LB.tx = LB.ty = 0; drawLB(); }
function lbZoom() { LB.zoom = LB.zoom > 1 ? 1 : 2.5; LB.tx = LB.ty = 0; const img = $('#lbimg'); if (img) img.style.transform = `scale(${LB.zoom})`; }
function toggleSlideshow(force) { LB.show = force ?? !LB.show; clearInterval(LB.timer); if (LB.show) LB.timer = setInterval(() => lbGo(1), 3500); drawLB(); }
function closeLightbox() { if (LB) clearInterval(LB.timer); LB = null; $('#lightbox')?.remove(); }
async function lbDelete(id) { if (!await confirmDlg('Bild löschen?', '', 'Löschen')) return; LB.ids = LB.ids.filter(x => x !== id); deleteEntity('image', id); if (!LB.ids.length) return closeLightbox(); LB.i = Math.min(LB.i, LB.ids.length - 1); drawLB(); }
/* =================== Videoplayer =================== */
let PL = null; // {id, queue, qi, cur, dur, playing, rate, vol, muted, loop:'off'|'all'|'one', shuffle, real, el, panel, subsOn, hideT}
function playVideo(id, queue, shuffle = false, startAt = null) {
  closeAllOverlays();
  queue = (queue && queue.length ? queue : [id]).filter(V);
  if (!queue.length) return;
  if (shuffle) { queue = [...queue].sort(() => Math.random() - .5); id = queue[0]; }
  if (!id) id = queue[0];
  const prev = PL;
  PL = { queue, qi: queue.indexOf(id), rate: prev?.rate || 1, vol: prev?.vol ?? 1, muted: false, loop: prev?.loop || 'off', shuffle, panel: null, subsOn: true };
  let el = $('#player'); if (!el) { el = document.createElement('div'); el.id = 'player'; document.body.appendChild(el); }
  loadCurrent(startAt);
}
function enqueue(id) {
  if (PL) { PL.queue.splice(PL.qi + 1, 0, id); toast('Als Nächstes in der Warteschlange', 'queue'); drawPanel(); }
  else { window._pendingQ = [...(window._pendingQ || []), id]; toast('Zur Warteschlange hinzugefügt – startet mit nächster Wiedergabe', 'queue'); }
}
function loadCurrent(startAt) {
  if (PL.el) { const e = PL.el; e.onpause = e.ontimeupdate = e.onplay = e.onended = e.onerror = null; e.pause(); }
  const v = V(PL.queue[PL.qi]); if (!v) return closePlayer();
  if (window._pendingQ?.length) { PL.queue.push(...window._pendingQ.filter(x => !PL.queue.includes(x))); window._pendingQ = []; }
  PL.id = v.id; PL.dur = v.duration || 0;
  PL.cur = startAt != null ? startAt : (pct(v) > 0 && pct(v) < 95 ? v.progress : 0);
  const src = mediaSrc(v);
  PL.mode = v.fileId && src ? 'file' : src && isDirectVideo(src) ? 'file' : src && embedUrl(src) ? 'embed' : src ? 'web' : 'none';
  if (v.fileId && !src) PL.mode = 'none'; // Datei fehlt im Speicher
  PL.real = PL.mode === 'file';
  if (!PL.real) PL.cur = 0;
  v.lastViewed = now(); save();
  const el = $('#player');
  const card = (title, text, btns) => `<div class="pnone"><img src="${thumbOf(v)}" alt=""><div class="pn-c">${ic('info', 26)}<b>${title}</b><span>${text}</span><div class="brow">${btns}</div></div></div>`;
  el.innerHTML = `<div class="stage" id="pstage">
      ${PL.mode === 'file' ? `<video id="pv" playsinline webkit-playsinline preload="auto" src="${esc(src)}"></video>`
      : PL.mode === 'embed' ? `<iframe class="pembed" src="${esc(embedUrl(src))}" allow="autoplay; fullscreen; picture-in-picture; encrypted-media" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe>`
      : PL.mode === 'web' ? card('Webseite, keine Videodatei', 'Diese Adresse führt zu einer Webseite. Öffne sie im Browser oder verknüpfe eine eigene Videodatei.', `<button class="btn pri" onclick="closePlayer();browseTo('${esc(src)}')">${ic('globe', 16)}Im Browser öffnen</button><button class="btn" onclick="attachFile('${v.id}')">${ic('upload', 16)}Datei verknüpfen</button>`)
      : card(v.fileId ? 'Datei nicht gefunden' : 'Keine Videoquelle', v.fileId ? 'Die importierte Datei ist auf diesem Gerät nicht mehr vorhanden (z. B. nach einer Wiederherstellung auf einem anderen Gerät).' : 'Für diesen Eintrag ist weder eine Datei noch eine Video-URL hinterlegt.', `<button class="btn pri" onclick="attachFile('${v.id}')">${ic('upload', 16)}Datei wählen</button><button class="btn" onclick="closePlayer();editVideo('${v.id}')">${ic('link', 16)}URL eintragen</button>`)}
    </div>
    <div id="psub" class="subs hidden"></div>
    <div class="pc ${PL.real ? '' : 'lite'}" id="pc"></div>`;
  if (PL.real) {
    const vd = $('#pv'); PL.el = vd;
    vd.playbackRate = PL.rate; vd.volume = PL.vol;
    vd.onloadedmetadata = () => { PL.dur = isFinite(vd.duration) ? vd.duration : PL.dur; if (!v.duration && isFinite(vd.duration)) { v.duration = Math.round(vd.duration); save(); } if (PL.cur && PL.cur < vd.duration - 1) vd.currentTime = PL.cur; drawControls(); };
    vd.ontimeupdate = () => { PL.cur = vd.currentTime; tickUI(); };
    vd.onplay = () => { PL.playing = true; drawControls(); autoHide(); };
    vd.onpause = () => { PL.playing = false; drawControls(); persistPos(); };
    vd.onended = onEnded;
    vd.onerror = () => toast(v.fileId ? 'Format wird auf diesem Gerät nicht unterstützt' : 'Video konnte nicht geladen werden', 'x');
    vd.play().catch(() => { PL.playing = false; drawControls(); });
  } else { PL.el = null; PL.playing = false; }
  drawControls(); bindGestures(); autoHide();
  if ('mediaSession' in navigator) { try { navigator.mediaSession.metadata = new MediaMetadata({ title: S.settings.discreet ? appName() : v.title }); navigator.mediaSession.setActionHandler('nexttrack', () => nextTrack(1)); navigator.mediaSession.setActionHandler('previoustrack', () => nextTrack(-1)); } catch { } }
}
let lastPersist = 0;
function tickUI() {
  const sc = $('#pscrub'); if (sc && !PL.scrubbing) { sc.value = PL.cur; sc.style.setProperty('--p', (PL.dur ? PL.cur / PL.dur * 100 : 0) + '%'); }
  const t1 = $('#pt1'), t2 = $('#pt2'); if (t1) t1.textContent = fmtT(PL.cur); if (t2) t2.textContent = '-' + fmtT(PL.dur - PL.cur);
  // Untertitel
  const v = V(PL.id), sb = $('#psub');
  if (sb) { const cue = PL.subsOn && v?.subs ? v.subs.find(c => PL.cur >= c.s && PL.cur <= c.e) : null; sb.classList.toggle('hidden', !cue); if (cue) sb.textContent = cue.text; }
  if (now() - lastPersist > 3000) persistPos();
}
function persistPos() { if (!PL || !PL.real) return; lastPersist = now(); const v = V(PL.id); if (!v) return; v.progress = Math.floor(PL.cur); if (!v.duration && PL.dur) v.duration = Math.round(PL.dur); v.lastViewed = now(); save(); }
function onEnded() {
  persistPos();
  if (PL.loop === 'one') return seekTo(0, true);
  if (PL.qi < PL.queue.length - 1 || PL.loop === 'all' || PL.shuffle) return nextTrack(1);
  PL.playing = false; PL.el?.pause(); drawControls(); showControls();
}
function nextTrack(d) {
  persistPos(); const n = PL.queue.length;
  if (d < 0 && PL.cur > 5) return seekTo(0);
  if (PL.shuffle && n > 1 && d > 0) { let j; do j = Math.floor(Math.random() * n); while (j === PL.qi); PL.qi = j; }
  else { PL.qi += d; if (PL.qi >= n) PL.qi = PL.loop === 'all' ? 0 : n - 1; if (PL.qi < 0) PL.qi = 0; }
  loadCurrent(0);
}
function togglePlay() { if (!PL.real) return; PL.el.paused ? PL.el.play() : PL.el.pause(); }
function seekTo(t, play) { if (!PL.real) return; t = Math.max(0, Math.min(PL.dur || 0, t)); PL.cur = t; PL.el.currentTime = t; if (play) PL.el.play(); tickUI(); }
function seekBy(d) { if (!PL.real) return; seekTo(PL.cur + d); fx(d); }
function fx(d) { const st = $('#pstage'); if (!st) return; const e = document.createElement('div'); e.className = 'seekfx'; e.style[d < 0 ? 'left' : 'right'] = '12%'; e.innerHTML = ic(d < 0 ? 'back10' : 'fwd10', 22) + `<span>${d > 0 ? '+' : ''}${d}s</span>`; e.style.flexDirection = 'column'; st.appendChild(e); setTimeout(() => e.remove(), 600); }
function cycleRate() { const r = [0.5, 0.75, 1, 1.25, 1.5, 2]; PL.rate = r[(r.indexOf(PL.rate) + 1) % r.length]; if (PL.el) PL.el.playbackRate = PL.rate; drawControls(); }
function setVol(x) { PL.vol = +x; PL.muted = PL.vol === 0; if (PL.el) { PL.el.volume = PL.vol; PL.el.muted = PL.muted; } const b = $('#pvolb'); if (b) b.innerHTML = ic(PL.muted ? 'mute' : 'vol', 18); }
function toggleMute() { PL.muted = !PL.muted; if (PL.el) PL.el.muted = PL.muted; drawControls(); }
function cycleLoop() { PL.loop = { off: 'all', all: 'one', one: 'off' }[PL.loop]; toast({ off: 'Wiederholung aus', all: 'Warteschlange wiederholen', one: 'Aktuelles Video wiederholen' }[PL.loop], 'repeat'); drawControls(); }
function toggleShuffle() { PL.shuffle = !PL.shuffle; toast(PL.shuffle ? 'Zufällige Wiedergabe an' : 'Zufällige Wiedergabe aus', 'shuffle'); drawControls(); }
async function togglePip() {
  if (!PL.real) return toast('Bild-in-Bild nur für echte Videodateien', 'info');
  try { if (document.pictureInPictureElement) await document.exitPictureInPicture(); else if (PL.el.requestPictureInPicture) await PL.el.requestPictureInPicture(); else if (PL.el.webkitSetPresentationMode) PL.el.webkitSetPresentationMode('picture-in-picture'); else toast('Bild-in-Bild nicht unterstützt', 'info'); } catch (e) { toast('Bild-in-Bild nicht verfügbar', 'info'); }
}
function toggleFS() {
  const el = $('#player');
  if (document.fullscreenElement || document.webkitFullscreenElement) { (document.exitFullscreen || document.webkitExitFullscreen).call(document); return; }
  if (el.requestFullscreen) el.requestFullscreen().catch(() => { });
  else if (el.webkitRequestFullscreen) el.webkitRequestFullscreen();
  else if (PL.el?.webkitEnterFullscreen) PL.el.webkitEnterFullscreen();
  else toast('Vollbild: Gerät drehen oder als App installieren', 'info');
}
function addMarker() {
  const v = V(PL.id); v.markers = v.markers || []; const t = Math.floor(PL.cur);
  ask({ title: 'Zeitmarkierung bei ' + fmtT(t), fields: [{ k: 'l', label: 'Bezeichnung', value: 'Markierung ' + (v.markers.length + 1) }], ok: 'Speichern' }).then(r => {
    if (!r) return; v.markers.push({ t, label: r.l || fmtT(t) }); v.markers.sort((a, b) => a.t - b.t); save(); drawControls(); drawPanel(); toast('Markierung gesetzt', 'flag');
  });
}
async function loadSubs() {
  const f = await pickFile('.vtt,.srt,text/vtt'); if (!f) return;
  const txt = await f[0].text(); const cues = parseSubs(txt);
  if (!cues.length) return toast('Keine Untertitel erkannt', 'x');
  V(PL.id).subs = cues; PL.subsOn = true; save(); drawControls(); drawPanel(); toast(cues.length + ' Untertitel geladen', 'cc');
}
function parseSubs(t) {
  const ts = s => { const m = s.trim().replace(',', '.').split(':'); return m.length === 3 ? +m[0] * 3600 + +m[1] * 60 + parseFloat(m[2]) : +m[0] * 60 + parseFloat(m[1]); };
  return t.replace(/\r/g, '').split(/\n\n+/).map(b => { const L = b.split('\n'); const i = L.findIndex(l => l.includes('-->')); if (i < 0) return null; const [a, c] = L[i].split('-->'); return { s: ts(a), e: ts(c.split(' ').filter(Boolean)[0]), text: L.slice(i + 1).join('\n').replace(/<[^>]+>/g, '') }; }).filter(Boolean);
}
function drawControls() {
  const pc = $('#pc'); if (!pc || !PL) return; const v = V(PL.id); if (!v) return;
  const nxt = PL.queue.length > 1;
  if (!PL.real) {
    pc.innerHTML = `<div class="pc-top"><button class="ib" onclick="closePlayer()">${ic('down', 22)}</button><div class="tt"><b>${esc(v.title)}</b><span>${esc(perfNames(v) || v.source || (PL.mode === 'embed' ? host(v.src) : ''))}${nxt ? ` · ${PL.qi + 1}/${PL.queue.length}` : ''}</span></div>
      ${nxt ? `<button class="ib" onclick="nextTrack(-1)">${ic('prev', 18)}</button><button class="ib" onclick="nextTrack(1)">${ic('next', 18)}</button>` : ''}
      ${PL.mode === 'embed' ? `<button class="ib" onclick="window.open('${esc(v.src)}','_blank','noopener')" title="Extern öffnen">${ic('ext', 18)}</button>` : ''}
      <button class="ib ${v.fav ? 'on' : ''}" onclick="V('${v.id}').fav=!V('${v.id}').fav;save();drawControls()">${ic('heart', 17, v.fav ? 'fill="currentColor"' : '')}</button></div>`;
    return;
  }
  pc.innerHTML = `<div class="pc-top"><button class="ib" onclick="closePlayer()">${ic('down', 22)}</button><div class="tt"><b>${esc(v.title)}</b><span>${esc(perfNames(v) || v.source || '')}${nxt ? ` · ${PL.qi + 1}/${PL.queue.length}` : ''}</span></div>
      <button class="ib ${PL.panel ? 'on' : ''}" onclick="togglePanel('queue')">${ic('queue', 18)}</button><button class="ib" onclick="togglePip()">${ic('pip', 18)}</button><button class="ib" onclick="toggleFS()">${ic('max', 18)}</button></div>
    <div class="pc-mid">${nxt ? `<button class="sk" onclick="nextTrack(-1)">${ic('prev', 26)}</button>` : ''}<button class="sk" onclick="seekBy(-10)">${ic('back10', 30)}<em>10</em></button>
      <button class="big" onclick="togglePlay()">${ic(PL.playing ? 'pause' : 'play', 32)}</button>
      <button class="sk" onclick="seekBy(10)">${ic('fwd10', 30)}<em>10</em></button>${nxt ? `<button class="sk" onclick="nextTrack(1)">${ic('next', 26)}</button>` : ''}</div>
    <div class="pc-bot"><div class="scrub"><input id="pscrub" type="range" min="0" max="${PL.dur || 1}" step="0.1" value="${PL.cur}" style="--p:${PL.dur ? PL.cur / PL.dur * 100 : 0}%"
        oninput="PL.scrubbing=true;this.style.setProperty('--p',this.value/${PL.dur || 1}*100+'%');$('#pt1').textContent=fmtT(this.value)" onchange="PL.scrubbing=false;seekTo(+this.value)">
        ${(v.markers || []).map(m => `<span class="tick" style="left:${PL.dur ? m.t / PL.dur * 100 : 0}%" title="${esc(m.label)}"></span>`).join('')}</div>
      <div class="ptime"><span id="pt1">${fmtT(PL.cur)}</span><span id="pt2">-${fmtT(PL.dur - PL.cur)}</span></div>
      <div class="row"><button class="rate" onclick="cycleRate()">${PL.rate}×</button>
        ${isTablet() ? `<div class="vol"><button class="ib sm" id="pvolb" onclick="toggleMute()">${ic(PL.muted ? 'mute' : 'vol', 18)}</button><input type="range" min="0" max="1" step="0.05" value="${PL.muted ? 0 : PL.vol}" oninput="setVol(this.value)"></div>` : `<button class="ib sm" id="pvolb" onclick="toggleMute()">${ic(PL.muted ? 'mute' : 'vol', 18)}</button>`}
        <span class="sp"></span>
        <button class="ib sm ${PL.loop !== 'off' ? 'on' : ''}" onclick="cycleLoop()">${ic(PL.loop === 'one' ? 'repeat1' : 'repeat', 17)}</button>
        <button class="ib sm ${PL.shuffle ? 'on' : ''}" onclick="toggleShuffle()">${ic('shuffle', 17)}</button>
        <button class="ib sm ${v.subs && PL.subsOn ? 'on' : ''}" onclick="${v.subs ? 'PL.subsOn=!PL.subsOn;drawControls();tickUI()' : 'loadSubs()'}" title="Untertitel">${ic('cc', 17)}</button>
        <button class="ib sm" onclick="addMarker()" title="Markierung">${ic('flag', 17)}</button>
        <button class="ib sm ${v.fav ? 'on' : ''}" onclick="V('${v.id}').fav=!V('${v.id}').fav;save();drawControls()">${ic('heart', 17, v.fav ? 'fill="currentColor"' : '')}</button></div></div>`;
  tickUI();
}
function togglePanel(k) { PL.panel = PL.panel === k ? null : k; drawPanel(); drawControls(); }
function drawPanel() {
  $('#ppanel')?.remove(); if (!PL?.panel) return; const v = V(PL.id);
  const p = document.createElement('div'); p.id = 'ppanel'; p.className = 'ppanel';
  p.innerHTML = `<div class="sh-h" style="background:transparent;top:0"><div class="seg"><button class="${PL.panel === 'queue' ? 'on' : ''}" onclick="PL.panel='queue';drawPanel()">Warteschlange</button><button class="${PL.panel === 'marks' ? 'on' : ''}" onclick="PL.panel='marks';drawPanel()">Markierungen</button><button class="${PL.panel === 'subs' ? 'on' : ''}" onclick="PL.panel='subs';drawPanel()">Untertitel</button></div><button class="ib sm" onclick="togglePanel(null)">${ic('x', 16)}</button></div>
  <div class="pbody">${PL.panel === 'queue' ? PL.queue.map((id, i) => { const x = V(id); return x ? `<div class="qi ${i === PL.qi ? 'on' : ''}" onclick="PL.qi=${i};loadCurrent(0)"><img src="${thumbOf(x)}"><div class="lt"><b>${esc(x.title)}</b><span>${fmtT(x.duration)}${i === PL.qi ? ' · läuft' : ''}</span></div>${i !== PL.qi ? `<button class="ib sm tr" onclick="event.stopPropagation();PL.queue.splice(${i},1);if(${i}<PL.qi)PL.qi--;drawPanel();drawControls()">${ic('x', 15)}</button>` : ''}</div>` : ''; }).join('') + `<div class="sp8"></div><button class="btn sm full" onclick="queueAddPicker()">${ic('plus', 14)}Videos hinzufügen</button>`
      : PL.panel === 'marks' ? ((v.markers || []).map((m, i) => `<div class="mk" onclick="seekTo(${m.t})"><b>${fmtT(m.t)}</b><span style="flex:1">${esc(m.label)}</span><button class="ib sm tr" onclick="event.stopPropagation();V('${v.id}').markers.splice(${i},1);save();drawPanel();drawControls()">${ic('trash', 14)}</button></div>`).join('') || '<p class="muted" style="padding:10px">Noch keine Markierungen.</p>') + `<button class="btn sm pri full" onclick="addMarker()">${ic('flag', 14)}Bei ${fmtT(PL.cur)} markieren</button>`
      : `<div style="padding:8px 4px">${v.subs ? `<p>${v.subs.length} Untertitel geladen.</p><div class="row between" style="margin-bottom:14px"><b>Anzeigen</b>${sw(PL.subsOn, 'PL.subsOn=!PL.subsOn;drawPanel();drawControls()')}</div><button class="btn sm dan" onclick="V('${v.id}').subs=null;save();drawPanel();drawControls()">Entfernen</button>` : '<p class="muted">Lade eine .vtt- oder .srt-Datei für dieses Video.</p>'}<div class="sp8"></div><button class="btn sm pri" onclick="loadSubs()">${ic('upload', 14)}Datei laden</button></div>`}</div>`;
  $('#player').appendChild(p);
}
function queueAddPicker() {
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>Zur Warteschlange</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div><div class="list">${S.videos.map(v => `<button class="lr" onclick="if(!PL.queue.includes('${v.id}')){PL.queue.push('${v.id}');drawPanel();drawControls();refreshSheet()}"><div class="lth"><img src="${thumbOf(v)}"></div><div class="lt"><b>${esc(v.title)}</b><span>${fmtT(v.duration)}</span></div>${PL.queue.includes(v.id) ? `<span style="color:var(--accent2)">${ic('check', 18)}</span>` : ic('plus', 18)}</button>`).join('')}</div>`);
  $('#sheetLayer').style.zIndex = 75;
}
let hideT;
function autoHide() { clearTimeout(hideT); showControls(); hideT = setTimeout(() => { if (PL?.playing && !PL.panel && !PL.scrubbing) $('#pc')?.classList.add('off'); }, 3200); }
function showControls() { $('#pc')?.classList.remove('off'); }
function bindGestures() {
  const pl = $('#player'); let t0 = null, lastTap = 0, tapT = null;
  const pc = $('#pc');
  const handleTap = (x) => {
    if (!PL?.real) return;
    const w = innerWidth; const n = now();
    if (n - lastTap < 280) { clearTimeout(tapT); if (x < w * .35) seekBy(-10); else if (x > w * .65) seekBy(10); else toggleFS(); lastTap = 0; return; }
    lastTap = n; tapT = setTimeout(() => { const off = pc.classList.contains('off'); if (off) autoHide(); else { pc.classList.add('off'); } }, 280);
  };
  pl.onpointerdown = e => { if (e.target.closest('button,input,.ppanel')) return; t0 = { x: e.clientX, y: e.clientY, t: now() }; };
  pl.onpointerup = e => {
    if (!t0) return; const dx = e.clientX - t0.x, dy = e.clientY - t0.y; const d0 = t0; t0 = null;
    if (dy > 110 && Math.abs(dy) > Math.abs(dx)) return closePlayer();
    if (Math.abs(dx) > 80 && Math.abs(dx) > Math.abs(dy) && now() - d0.t < 600) { seekBy(dx > 0 ? 30 : -30); return; }
    if (Math.abs(dx) < 10 && Math.abs(dy) < 10) handleTap(e.clientX);
  };
  pl.onmousemove = () => autoHide();
}
function closePlayer() {
  if (!PL) return; persistPos(); clearTimeout(hideT);
  if (document.fullscreenElement) document.exitFullscreen?.().catch(() => { });
  if (PL.el) { const e = PL.el; e.onpause = e.ontimeupdate = e.onplay = e.onended = e.onerror = e.onloadedmetadata = null; e.pause(); PL.el.removeAttribute('src'); PL.el.load(); }
  PL = null; $('#player')?.remove(); render();
}
/* =================== Integrierter Browser =================== */
/* Echte Webseiten in iframes (ein iframe pro Tab). Grenzen einer Web-App:
   - Seiten mit X-Frame-Options / CSP frame-ancestors lassen sich nicht einbetten -> Hinweis + "Extern öffnen".
   - Die aktuelle Adresse innerhalb einer fremden Seite ist aus Sicherheitsgründen nicht lesbar.
   Zurück/Vorwärts innerhalb einer Seite läuft über den gemeinsamen Sitzungsverlauf (history.back/forward). */
const BR = { desktop: false, private: false, frames: new Map(), nav: new Map(), hintT: null, loading: false, privTabs: [], histOp: null };
const tabsAll = () => BR.private ? BR.privTabs : S.tabs;
const activeTab = () => tabsAll().find(t => t.id === (BR.private ? BR.privActive : S.activeTab)) || tabsAll()[0];
function setActive(id) { if (BR.private) BR.privActive = id; else S.activeTab = id; }
const navOf = id => { let n = BR.nav.get(id); if (!n) { n = { inner: 0, fwd: 0, force: false }; BR.nav.set(id, n); } return n; };
const frameSrc = u => embedUrl(u) || u;
const hostOf = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
function toUrl(input) {
  const s = String(input || '').trim(); if (!s) return '';
  if (/^(https?:\/\/|about:|blob:|data:)/i.test(s)) return s;
  if (/^(localhost|\d{1,3}(\.\d{1,3}){3})(:\d+)?(\/.*)?$/i.test(s)) return 'http://' + s;
  if (/^[\w-]+(\.[\w-]+)+(:\d+)?([/?#].*)?$/i.test(s) && !/\s/.test(s)) return 'https://' + s;
  return S.settings.searchEngine + encodeURIComponent(s);
}
function browseTo(input, newTab = false) {
  closeAllOverlays(); if (PL) closePlayer();
  const url = toUrl(input);
  if (url && (S.settings.extHosts || []).includes(hostOf(url))) { window.open(url, '_blank', 'noopener,noreferrer'); addHistory(url); return; }
  if (newTab || !tabsAll().length) { const t = { id: 'tb' + uid(), url: '', title: 'Neuer Tab', stack: [''], pos: 0 }; tabsAll().push(t); setActive(t.id); }
  UI.view = 'browser';
  navigate(url);
}
function addHistory(url) {
  if (!url || BR.private || !S.settings.historyOn) return;
  S.history = [{ url, title: siteTitle(url), t: now() }, ...S.history.filter(h => h.url !== url)].slice(0, 500); save();
}
function navigate(url) {
  const t = activeTab(); if (!t) return;
  if (url && (S.settings.extHosts || []).includes(hostOf(url))) { window.open(url, '_blank', 'noopener,noreferrer'); addHistory(url); return; }
  t.stack = t.stack.slice(0, t.pos + 1); t.stack.push(url); t.pos = t.stack.length - 1; t.url = url; t.title = url ? host(url) : 'Startseite';
  Object.assign(navOf(t.id), { inner: 0, fwd: 0, force: false, blocked: false });
  addHistory(url);
  if (!BR.private) save();
  render(); showHint();
}
const siteTitle = u => S.sites.find(s => s.url.replace(/\/$/, '') === u.replace(/\/$/, ''))?.title || host(u);
function stackGo(d) {
  const t = activeTab(); const p = t.pos + d; if (p < 0 || p >= t.stack.length) return;
  t.pos = p; t.url = t.stack[p]; t.title = t.url ? host(t.url) : 'Startseite';
  Object.assign(navOf(t.id), { inner: 0, fwd: 0, force: false, blocked: false }); if (!BR.private) save(); render(); showHint();
}
function bBack() {
  const t = activeTab(), n = navOf(t.id);
  if (n.inner > 0 && BR.frames.get(t.id)?.style.display !== 'none') { n.inner--; n.fwd++; BR.histOp = { id: t.id, at: now() }; history.back(); renderBar(); return; }
  stackGo(-1);
}
function bFwd() {
  const t = activeTab(), n = navOf(t.id);
  if (n.fwd > 0) { n.fwd--; n.inner++; BR.histOp = { id: t.id, at: now() }; history.forward(); renderBar(); return; }
  stackGo(1);
}
function loadInFrame(f, url) {
  f.dataset.url = url; f._expect = true; BR.loading = true; drawLoad();
  try { if (f.contentWindow && f.isConnected && f._loaded) { f.contentWindow.location.replace(frameSrc(url)); return; } } catch { }
  f.src = frameSrc(url);
}
function bReload() { const t = activeTab(); const f = BR.frames.get(t.id); if (f && t.url) { Object.assign(navOf(t.id), { inner: 0, fwd: 0 }); loadInFrame(f, t.url); } else if (t.url) render(); }
function newTab() { browseTo('', true); setTimeout(() => $('#addr')?.focus(), 80); }
function closeTab(id) {
  const arr = tabsAll(); const i = arr.findIndex(t => t.id === id); if (i < 0) return;
  arr.splice(i, 1); BR.frames.get(id)?.remove(); BR.frames.delete(id); BR.nav.delete(id);
  if (!arr.length) { const t = { id: (BR.private ? 'pt' : 'tb') + uid(), url: '', title: 'Startseite', stack: [''], pos: 0 }; arr.push(t); }
  setActive(arr[Math.min(i, arr.length - 1)].id); if (!BR.private) save(); render(); refreshSheet();
}
function closeOtherTabs() { const t = activeTab(); tabsAll().filter(x => x.id !== t.id).forEach(x => closeTab(x.id)); }
function togglePrivate() {
  BR.private = !BR.private;
  if (BR.private && !BR.privTabs.length) { const t = { id: 'pt' + uid(), url: '', title: 'Privat', stack: [''], pos: 0 }; BR.privTabs.push(t); BR.privActive = t.id; }
  if (!BR.private) { BR.privTabs.forEach(t => { BR.frames.get(t.id)?.remove(); BR.frames.delete(t.id); BR.nav.delete(t.id); }); BR.privTabs = []; }
  toast(BR.private ? 'Privater Modus – kein Verlauf' : 'Privater Modus beendet', 'eyeoff'); closeAllSheets(); render();
}
function showHint() {
  clearTimeout(BR.hintT); $('#bhint')?.remove(); const t = activeTab(); if (!t?.url || frameBlocked(t.url) && !navOf(t.id).force) return;
  BR.hintT = setTimeout(() => {
    if (UI.view !== 'browser' || activeTab()?.url !== t.url) return;
    const st = $('#bstage'); if (!st) return; const h = document.createElement('div'); h.id = 'bhint'; h.className = 'bhint';
    h.innerHTML = `${ic('info', 18)}<span>Seite bleibt leer? Dann erlaubt sie keine Anzeige in Apps.</span><button class="btn sm pri" onclick="openExternal(true)">Extern öffnen</button><button class="ib sm tr" onclick="this.parentNode.remove()">${ic('x', 15)}</button>`;
    st.appendChild(h); setTimeout(() => h.remove(), 9000);
  }, 3000);
}
async function openExternal(offerAlways) {
  const t = activeTab(); if (!t?.url) return;
  window.open(t.url, '_blank', 'noopener,noreferrer'); $('#bhint')?.remove();
  const h = hostOf(t.url);
  if (offerAlways && h && !(S.settings.extHosts || []).includes(h) && await confirmDlg(h + ' immer extern öffnen?', 'Links zu dieser Seite öffnen sich künftig direkt in Safari statt in der App. Änderbar unter Einstellungen.', 'Immer extern')) {
    S.settings.extHosts = [...(S.settings.extHosts || []), h]; save(); toast('Wird künftig extern geöffnet', 'ext');
  }
}
function forceFrame(always) {
  const t = activeTab(); navOf(t.id).force = true;
  if (always) { const h = hostOf(t.url); S.settings.frameOk = uniq([...(S.settings.frameOk || []), h]); S.settings.extHosts = (S.settings.extHosts || []).filter(x => x !== h); save(); }
  render(); showHint();
}
function onFrameLoad(id, f) {
  f._loaded = true; BR.loading = false; drawLoad();
  const t = tabsAll().find(x => x.id === id);
  if (f._expect) {
    f._expect = false;
    // Safari ersetzt blockierte Seiten durch ein leeres Dokument derselben Herkunft
    try { const href = f.contentWindow.location.href; if (t?.url && /^https?:/.test(t.url) && href === 'about:blank') { navOf(id).blocked = true; if (t.id === activeTab()?.id) renderBrowser(); } } catch { }
    return;
  }
  // Navigation innerhalb der Seite (Link angeklickt) oder Rücksprung über den Verlauf
  if (BR.histOp && BR.histOp.id === id && now() - BR.histOp.at < 4000) { BR.histOp = null; return; }
  const n = navOf(id); n.inner++; n.fwd = 0; $('#bhint')?.remove(); if (t?.id === activeTab()?.id) renderBar();
}
function toggleExtHost(h) {
  const a = S.settings.extHosts || []; S.settings.extHosts = a.includes(h) ? a.filter(x => x !== h) : [...a, h];
  if (S.settings.extHosts.includes(h)) S.settings.frameOk = (S.settings.frameOk || []).filter(x => x !== h);
  save(); refreshSheet(); toast(S.settings.extHosts.includes(h) ? h + ' öffnet künftig in Safari' : h + ' öffnet wieder in der App', 'ext');
}
/* Schutz-Eintrag im Verlauf: verhindert, dass "Zurück" versehentlich die App verlässt */
function initHistoryGuard() {
  try { history.replaceState({ nh: 'base' }, ''); history.pushState({ nh: 'app' }, ''); } catch { return; }
  addEventListener('popstate', e => {
    if (e.state?.nh !== 'base') return;
    if (BR.histOp) { const n = BR.nav.get(BR.histOp.id); if (n) { n.inner = 0; n.fwd = 0; } BR.histOp = null; try { history.pushState({ nh: 'app' }, ''); } catch { } if (UI.view === 'browser') renderBar(); }
  });
}
function drawLoad() { const l = $('#bload'); if (l) { l.style.width = BR.loading ? '70%' : '100%'; l.style.opacity = BR.loading ? 1 : 0; } }
function blockCard(t) {
  const h = host(t.url), vid = /youtube|vimeo|dailymotion/.test(h);
  return `<div class="empty" style="background:var(--card)">${ic('ext', 40)}<b>${esc(h)} lässt sich nicht in der App anzeigen</b>
    Die Webseite verbietet aus Sicherheitsgründen die Anzeige in anderen Apps. Öffne sie in Safari – Lesezeichen, Verlauf und Tabs bleiben hier erhalten.
    <div class="sp16"></div><div class="brow"><button class="btn pri" onclick="openExternal(true)">${ic('ext', 16)}In Safari öffnen</button><button class="btn" onclick="forceFrame(false)">Trotzdem laden</button></div>
    ${vid ? `<div class="sp16"></div><div class="lf" style="padding:0">Tipp: Öffne direkt ein einzelnes Video (z. B. youtube.com/watch?v=…) – Videos laufen über den offiziellen Player in der App.</div>` : ''}</div>
    <div class="sp16"></div><div class="brow"><button class="btn sm" onclick="bookmarkToggle()">${ic('bookmark', 14)}Lesezeichen</button><button class="btn sm" onclick="navigator.clipboard?.writeText(activeTab().url);toast('Link kopiert','copy')">${ic('copy', 14)}Link kopieren</button>${t.pos > 0 ? `<button class="btn sm" onclick="bBack()">${ic('left', 14)}Zurück</button>` : ''}</div>`;
}

function renderBrowser() {
  const bv = $('#browserView'); const t = activeTab(); const tabs = tabsAll();
  if (!bv.dataset.built) {
    bv.dataset.built = 1;
    bv.innerHTML = `<div class="btabs" id="btabs"></div><div class="bbar" id="bbar"></div><div class="bstage" id="bstage"><div class="bload" id="bload" style="width:0"></div><div class="bstart" id="bstart"></div></div>`;
    new ResizeObserver(() => fitDesktop()).observe($('#bstage'));
  }
  $('#btabs').innerHTML = tabs.map(x => `<div class="btab ${x.id === t.id ? 'on' : ''}" onclick="setActive('${x.id}');render()">${BR.private ? ic('eyeoff', 13) : ''}<span>${esc(x.url ? siteTitle(x.url) : 'Startseite')}</span><button class="x" onclick="event.stopPropagation();closeTab('${x.id}')">${ic('x', 12)}</button></div>`).join('') + `<button class="ib sm tr" onclick="newTab()">${ic('plus', 16)}</button>`;
  renderBar();
  // Frames
  const st = $('#bstage'); st.classList.toggle('desk', BR.desktop);
  for (const x of tabs) {
    let f = BR.frames.get(x.id); const n = navOf(x.id);
    const blocked = x.url && !n.force && (frameBlocked(x.url) || n.blocked);
    if (x.url && !blocked) {
      if (!f) {
        f = document.createElement('iframe');
        f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation allow-downloads allow-modals allow-storage-access-by-user-activation');
        f.setAttribute('allow', 'fullscreen; picture-in-picture; autoplay; encrypted-media; clipboard-write');
        f.setAttribute('allowfullscreen', ''); f.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        const id = x.id; f.onload = () => onFrameLoad(id, f);
        f.dataset.url = x.url; f._expect = true; f.src = frameSrc(x.url); BR.loading = true; drawLoad();
        st.appendChild(f); BR.frames.set(x.id, f);
      } else if (f.dataset.url !== x.url) loadInFrame(f, x.url);
      f.style.display = x.id === t.id ? '' : 'none';
    } else if (f) { f.remove(); BR.frames.delete(x.id); }
  }
  for (const [id, f] of BR.frames) if (!tabs.find(x => x.id === id)) { f.remove(); BR.frames.delete(id); BR.nav.delete(id); }
  let bb = $('#bblock'); const showBlock = t.url && !navOf(t.id).force && (frameBlocked(t.url) || navOf(t.id).blocked);
  if (showBlock) { if (!bb) { bb = document.createElement('div'); bb.id = 'bblock'; bb.className = 'bblock'; st.appendChild(bb); } bb.innerHTML = `<div>${blockCard(t)}</div>`; if (!BR.loading) drawLoad(); }
  else bb?.remove();
  if (showBlock) { BR.loading = false; drawLoad(); }
  const sp = $('#bstart'); sp.classList.toggle('hidden', !!t.url); if (!t.url) sp.innerHTML = startPage();
  fitDesktop();
}
function renderBar() {
  const t = activeTab(), tabs = tabsAll(); if (!t || !$('#bbar')) return;
  const isBm = t.url && S.sites.some(s => s.url.replace(/\/$/, '') === t.url.replace(/\/$/, ''));
  $('#bbar').innerHTML = `
    <button class="ib sm tr" onclick="bBack()" ${t.pos > 0 || navOf(t.id).inner > 0 ? '' : 'style="opacity:.3"'}>${ic('left', 20)}</button>
    <button class="ib sm tr" onclick="bFwd()" ${t.pos < t.stack.length - 1 || navOf(t.id).fwd > 0 ? '' : 'style="opacity:.3"'}>${ic('right', 20)}</button>
    <form class="addr ${BR.private ? 'priv' : ''}" onsubmit="event.preventDefault();navigate(toUrl($('#addr').value));$('#addr').blur()">
      <span class="lk">${BR.private ? ic('eyeoff', 14) : t.url ? ic('lock', 13) : ic('search', 14)}</span>
      <input id="addr" value="${esc(t.url)}" placeholder="Suchen oder Adresse eingeben" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" onfocus="this.select()">
      ${t.url ? `<button type="button" class="ib sm tr" style="width:26px;height:26px" onclick="bReload()">${ic('reload', 15)}</button>` : ''}</form>
    <button class="ib sm tr" onclick="${t.url ? `bookmarkToggle()` : 'editSite()'}" style="${isBm ? 'color:var(--accent2)' : ''}">${ic('bookmark', 19, isBm ? 'fill="currentColor"' : '')}</button>
    ${!isTablet() ? `<button class="ib sm tr" onclick="tabSwitcher()" style="position:relative">${ic('tabs', 19)}<span style="position:absolute;font-size:9px;font-weight:800;top:13px;left:11px;width:10px;text-align:center">${tabs.length}</span></button>` : ''}
    <button class="ib sm tr" onclick="browserMenu()">${ic('more', 20)}</button>`;
}
function fitDesktop() { const st = $('#bstage'); if (!st) return; const w = st.clientWidth, h = st.clientHeight; BR.frames.forEach(f => { if (BR.desktop) { const s = Math.min(1, w / 1280); f.style.transform = `scale(${s})`; f.style.height = (h / s) + 'px'; } else { f.style.transform = ''; f.style.height = ''; } }); }
function startPage() {
  const fav = S.sites.filter(s => s.fav); const bm = S.sites.filter(s => !s.fav);
  return `<div style="max-width:760px;margin:0 auto">
    ${BR.private ? `<div class="empty" style="margin-top:10px">${ic('eyeoff', 36)}<b>Privater Modus</b>Kein Verlauf, keine gespeicherten Tabs. Beim Beenden werden alle privaten Tabs geschlossen.</div>` : ''}
    <div class="sec"><div class="sec-h"><h2>Favoriten</h2><button class="lnk" onclick="manageSites()">Verwalten</button></div>
    <div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(84px,1fr));gap:18px 8px">${fav.map(sCard).join('')}<div class="scard" onclick="editSite()"><div class="sico" style="background:var(--card2);color:var(--muted)">${ic('plus', 26)}</div><div class="t muted">Hinzufügen</div></div></div></div>
    ${bm.length ? `<div class="sec"><div class="sec-h"><h2>Lesezeichen</h2></div><div class="list">${bm.map(s => `<div class="lr" onclick="browseTo('${esc(s.url)}')"><span class="lic">${ic('bookmark', 16)}</span><div class="lt"><b>${esc(s.title)}</b><span>${esc(s.folder ? s.folder + ' · ' : '')}${esc(host(s.url))}</span></div></div>`).join('')}</div></div>` : ''}
    ${!BR.private && S.history.length ? `<div class="sec"><div class="sec-h"><h2>Zuletzt besucht</h2><button class="lnk" onclick="historySheet()">Verlauf</button></div><div class="list">${S.history.slice(0, 5).map(h => `<div class="lr" onclick="browseTo('${esc(h.url)}')"><span class="lic">${ic('clock', 16)}</span><div class="lt"><b>${esc(h.title)}</b><span>${esc(h.url)}</span></div><span class="lv" style="font-size:12px">${ago(h.t)}</span></div>`).join('')}</div></div>` : ''}
    <div class="lf" style="padding:8px 20px">Gib oben eine Adresse oder einen Suchbegriff ein. Einige Dienste (z. B. Instagram, X, Reddit, Google-Startseite) verbieten die Anzeige in Apps – sie öffnen sich dann in Safari. Videos von YouTube, Vimeo und Dailymotion laufen über deren offiziellen Player.</div>
  </div>`;
}
function bookmarkToggle() {
  const t = activeTab(); const ex = S.sites.find(s => s.url.replace(/\/$/, '') === t.url.replace(/\/$/, ''));
  if (ex) editSite(ex.id); else editSite(null, { url: t.url, title: host(t.url), fav: false });
}
function browserMenu() {
  const t = activeTab();
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>${esc(t.url ? host(t.url) : 'Browser')}</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div>
  ${t.url ? `<div class="list">
    <button class="lr" onclick="closeSheet();bookmarkToggle()"><span class="lic">${ic('bookmark', 17)}</span><div class="lt"><b>Lesezeichen / Favorit</b></div></button>
    <button class="lr" onclick="closeSheet();editVideo(null,{src:'${esc(t.url)}',title:'${esc(host(t.url))}',source:'${esc(host(t.url))}'})"><span class="lic">${ic('film', 17)}</span><div class="lt"><b>Zur Bibliothek hinzufügen</b><span>Als Video-Link speichern</span></div></button>
    <button class="lr" onclick="closeSheet();linkToProfile()"><span class="lic">${ic('user', 17)}</span><div class="lt"><b>Link einem Profil zuordnen</b></div></button>
    <button class="lr" onclick="closeSheet();addSiteToCollection()"><span class="lic">${ic('layers', 17)}</span><div class="lt"><b>Zu Sammlung hinzufügen</b></div></button>
    <button class="lr" onclick="navigator.clipboard?.writeText('${esc(t.url)}');toast('Link kopiert','copy')"><span class="lic">${ic('copy', 17)}</span><div class="lt"><b>Link kopieren</b></div></button>
    ${navigator.share ? `<button class="lr" onclick="closeSheet();navigator.share({url:activeTab().url}).catch(()=>{})"><span class="lic">${ic('upload', 17)}</span><div class="lt"><b>Teilen …</b></div></button>` : ''}
    <div class="lr" style="cursor:default"><span class="lic">${ic('ext', 17)}</span><div class="lt"><b>${esc(hostOf(t.url))} immer extern öffnen</b><span>Direkt in Safari statt in der App</span></div>${sw((S.settings.extHosts || []).includes(hostOf(t.url)), `toggleExtHost('${esc(hostOf(t.url))}')`)}</div>
  </div><div class="sp16"></div>` : ''}
  <div class="list">
    <div class="lr" style="cursor:default"><span class="lic">${ic('monitor', 17)}</span><div class="lt"><b>Desktop-Ansicht</b><span>Seite in 1280 px Breite darstellen</span></div>${sw(BR.desktop, 'BR.desktop=!BR.desktop;renderBrowser();refreshSheet()')}</div>
    <div class="lr" style="cursor:default"><span class="lic">${ic('eyeoff', 17)}</span><div class="lt"><b>Privater Modus</b><span>Kein Verlauf, Tabs werden nicht gespeichert</span></div>${sw(BR.private, 'togglePrivate()')}</div>
    <button class="lr" onclick="closeSheet();browserFullscreen()"><span class="lic">${ic('max', 17)}</span><div class="lt"><b>Vollbildansicht</b></div></button>
    <button class="lr" onclick="closeSheet();newTab()"><span class="lic">${ic('plus', 17)}</span><div class="lt"><b>Neuer Tab</b></div></button>
    <button class="lr" onclick="closeSheet();tabSwitcher()"><span class="lic">${ic('tabs', 17)}</span><div class="lt"><b>Alle Tabs</b></div><span class="lv">${tabsAll().length}</span></button>
    ${tabsAll().length > 1 ? `<button class="lr" onclick="closeSheet();closeOtherTabs()"><span class="lic">${ic('x', 17)}</span><div class="lt"><b>Andere Tabs schliessen</b></div></button>` : ''}
  </div><div class="sp16"></div><div class="list">
    <button class="lr" onclick="closeSheet();manageSites()"><span class="lic">${ic('bookmark', 17)}</span><div class="lt"><b>Lesezeichen & Webseiten verwalten</b></div></button>
    <button class="lr" onclick="closeSheet();historySheet()"><span class="lic">${ic('clock', 17)}</span><div class="lt"><b>Verlauf</b></div><span class="lv">${S.history.length}</span></button>
    ${t.url ? `<button class="lr" onclick="closeSheet();openExternal(true)"><span class="lic">${ic('ext', 17)}</span><div class="lt"><b>In Safari öffnen</b><span>Falls die Seite in der App leer bleibt</span></div></button>
    ${frameBlocked(t.url) && !navOf(t.id).force ? `<button class="lr" onclick="closeSheet();forceFrame(true)"><span class="lic">${ic('globe', 17)}</span><div class="lt"><b>Immer in der App versuchen</b><span>Für ${esc(hostOf(t.url))}</span></div></button>` : ''}` : ''}
  </div>`);
}
function browserFullscreen() {
  document.body.classList.add('immersive'); $('#bbar').style.display = 'none'; $('#btabs').style.display = 'none';
  const b = document.createElement('button'); b.className = 'ib'; b.id = 'exitImm'; b.style.cssText = 'position:fixed;right:14px;top:calc(env(safe-area-inset-top) + 10px);z-index:50;background:rgba(0,0,0,.6);backdrop-filter:blur(20px)';
  b.innerHTML = ic('min', 18); b.onclick = exitBrowserFullscreen; document.body.appendChild(b);
  document.documentElement.requestFullscreen?.().catch(() => { }); setTimeout(fitDesktop, 100);
}
function exitBrowserFullscreen() { document.body.classList.remove('immersive'); $('#exitImm')?.remove(); const bb = $('#bbar'), bt = $('#btabs'); if (bb) bb.style.display = ''; if (bt) bt.style.display = ''; if (document.fullscreenElement) document.exitFullscreen?.(); setTimeout(fitDesktop, 100); }
function tabSwitcher() {
  openSheet(() => { const tabs = tabsAll(); const t = activeTab(); return `<div class="sh-h"><button class="tx" onclick="togglePrivate()">${BR.private ? 'Normal' : 'Privat'}</button><h3>${tabs.length} ${BR.private ? 'private ' : ''}Tabs</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div>
    <div class="tabgrid">${tabs.map(x => { const [a, b] = PAL[hash(x.url || 'start') % PAL.length]; return `<div class="tg ${x.id === t.id ? 'on' : ''}" onclick="setActive('${x.id}');closeSheet();render()"><div class="th" style="background:linear-gradient(135deg,${a},${b})">${esc((x.url ? host(x.url) : 'S')[0].toUpperCase())}</div><div class="tt">${esc(x.url ? siteTitle(x.url) : 'Startseite')}</div><button class="x" onclick="event.stopPropagation();closeTab('${x.id}')">${ic('x', 13)}</button></div>`; }).join('')}</div>
    <div class="sh-b"><div class="sp16"></div><button class="btn pri full" onclick="closeSheet();newTab()">${ic('plus', 16)}Neuer Tab</button></div>`; });
}
function historySheet() {
  let q = ''; window._hq = { set q(v) { q = v; refreshSheet(); } };
  openSheet(() => { const list = S.history.filter(h => !q || norm(h.title + h.url).includes(norm(q))); return `<div class="sh-h"><button class="tx" onclick="clearHistory()">Löschen</button><h3>Verlauf</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div>
    <div class="tbar"><label class="fld">${ic('search', 16)}<input id="hq" value="${esc(q)}" placeholder="Verlauf durchsuchen" oninput="_hq.q=this.value"></label></div>
    ${!S.settings.historyOn ? '<div class="lf" style="padding:0 20px 10px">Verlauf ist in den Einstellungen deaktiviert.</div>' : ''}
    ${list.length ? `<div class="list">${list.slice(0, 150).map(h => `<div class="lr" onclick="closeSheet();browseTo('${esc(h.url)}')"><div class="lt"><b>${esc(h.title)}</b><span>${esc(h.url)}</span></div><span class="lv" style="font-size:12px">${ago(h.t)}</span><button class="ib sm tr" onclick="event.stopPropagation();S.history=S.history.filter(x=>x.url!=='${esc(h.url)}');save();refreshSheet()">${ic('x', 14)}</button></div>`).join('')}</div>` : emptyBox('clock', 'Kein Verlauf', '')}`; }, { keepFocus: 'hq' });
}
function manageSites() {
  openSheet(() => { const folders = uniq(S.sites.map(s => s.folder || '')).sort(); return `<div class="sh-h"><button class="tx" onclick="editSite()">Neu</button><h3>Webseiten</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div>
    ${folders.map(f => `<div class="lh">${esc(f || 'Ohne Ordner')}</div><div class="list">${S.sites.filter(s => (s.folder || '') === f).map(s => `<div class="lr" onclick="closeAllSheets();browseTo('${esc(s.url)}')"><span class="lic" style="background:linear-gradient(135deg,${siteColor(s)[0]},${siteColor(s)[1]});color:#fff;font-weight:800">${esc((s.title || '?')[0].toUpperCase())}</span><div class="lt"><b>${esc(s.title)}</b><span>${esc(s.url)}</span></div>
      <button class="ib sm tr" style="${s.fav ? 'color:#ffcc00' : ''}" onclick="event.stopPropagation();SI('${s.id}').fav=!SI('${s.id}').fav;commit()">${ic('star', 17, s.fav ? 'fill="currentColor"' : '')}</button>
      <button class="ib sm tr" onclick="event.stopPropagation();editSite('${s.id}')">${ic('edit', 16)}</button>
      <button class="ib sm tr" onclick="event.stopPropagation();deleteEntity('site','${s.id}')">${ic('trash', 16)}</button></div>`).join('')}</div>`).join('')}<div class="sp16"></div>`; });
}
function linkToProfile() {
  const t = activeTab();
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>Link zuordnen</h3><button class="tx r" onclick="closeSheet()">Abbrechen</button></div><div class="list">${S.performers.map(p => `<button class="lr" onclick="P('${p.id}').links=[...(P('${p.id}').links||[]),{label:'${esc(host(t.url))}',url:'${esc(t.url)}'}];closeSheet();toast('Link zu ${esc(p.name)} hinzugefügt','link');commit()"><img class="lav" src="${avatarOf(p)}"><div class="lt"><b>${esc(p.name)}</b></div></button>`).join('')}</div>`);
}
function addSiteToCollection() {
  const t = activeTab(); let s = S.sites.find(x => x.url === t.url);
  if (!s) { s = { id: uid(), title: host(t.url), url: t.url, fav: false, folder: '', notes: '', added: now() }; S.sites.push(s); save(); }
  pickCollection([{ kind: 'site', id: s.id }]);
}
/* =================== Altersbestätigung, PIN, Biometrie =================== */
function showGate(html) { const g = $('#gate'); g.innerHTML = html; g.classList.remove('hidden'); }
function hideGate() { $('#gate').classList.add('hidden'); $('#gate').innerHTML = ''; }

function ageGate() {
  let ok = false;
  showGate(`<div class="gate-c fade-in"><div class="logo">${ic('shield', 34)}</div><h1>Nur für Erwachsene</h1>
    <p>Diese private App dient der Organisation legaler Erwachsenenmedien. Der Zugang ist ausschliesslich Personen ab 18 Jahren gestattet.</p>
    <div class="check" id="agec"><span class="cb" id="agecb"></span><span>Ich bestätige, dass ich mindestens 18 Jahre alt bin und nur rechtmässig verfügbare Inhalte verwende.</span></div>
    <button class="btn pri full" id="ageok" disabled>Weiter</button><div class="sp16"></div>
    <button class="btn full" onclick="location.href='about:blank'">Verlassen</button>
    <p style="font-size:12px;margin-top:22px">Keine Tracking-Dienste · Alle Daten bleiben lokal auf diesem Gerät</p></div>`);
  $('#agec').onclick = () => { ok = !ok; $('#agecb').classList.toggle('on', ok); $('#agecb').innerHTML = ok ? ic('check', 15) : ''; $('#ageok').disabled = !ok; };
  $('#ageok').onclick = async () => { META.ageOk = now(); await saveMeta(); onboarding(); };
}
function onboarding() {
  showGate(`<div class="gate-c fade-in"><div class="logo">${ic('lock', 32)}</div><h1>Privat schützen</h1>
    <p>Richte eine PIN ein. Damit werden deine Daten zusätzlich mit AES-256 auf dem Gerät verschlüsselt.</p>
    <button class="btn pri full" onclick="setupPin(true)">${ic('key', 16)}PIN einrichten</button><div class="sp16"></div>
    <button class="btn full" onclick="startApp()">Später</button></div>`);
}

/* PIN-Eingabe (Keypad) */
function pinPad({ title, sub, len = 6, onDone, showBio = false, cancel = null }) {
  let val = '';
  const draw = (err) => {
    showGate(`<div class="gate-c"><div class="logo" style="width:56px;height:56px;border-radius:17px">${ic('lock', 26)}</div><h1 style="font-size:22px">${esc(title)}</h1><p>${esc(sub || '')}</p>
      <div class="dots ${err ? 'err' : ''}">${Array.from({ length: len }, (_, i) => `<i class="${i < val.length ? 'f' : ''}"></i>`).join('')}</div>
      <div class="pad3">${[1, 2, 3, 4, 5, 6, 7, 8, 9].map(n => `<button data-n="${n}">${n}<small>${['', 'ABC', 'DEF', 'GHI', 'JKL', 'MNO', 'PQRS', 'TUV', 'WXYZ'][n - 1]}</small></button>`).join('')}
      ${showBio ? `<button class="tx" id="pbio">${ic('finger', 30)}</button>` : cancel ? `<button class="tx" id="pcan">Abbrechen</button>` : '<span></span>'}
      <button data-n="0">0</button><button class="tx" id="pdel">Löschen</button></div></div>`);
    $('#gate').querySelectorAll('[data-n]').forEach(b => b.onclick = () => press(b.dataset.n));
    $('#pdel').onclick = () => { val = val.slice(0, -1); draw(); };
    if ($('#pbio')) $('#pbio').onclick = bioUnlock;
    if ($('#pcan')) $('#pcan').onclick = cancel;
  };
  const press = async n => { if (val.length >= len) return; val += n; draw(); if (val.length === len) { const r = await onDone(val); if (r === false) { val = ''; draw(true); if (navigator.vibrate) navigator.vibrate(120); } } };
  window._pinKey = e => { if ($('#gate').classList.contains('hidden')) return; if (/^\d$/.test(e.key)) press(e.key); if (e.key === 'Backspace') { val = val.slice(0, -1); draw(); } };
  draw();
}
document.addEventListener('keydown', e => window._pinKey && window._pinKey(e));

function setupPin(fromOnboarding) {
  pinPad({
    title: 'Neue PIN', sub: '6-stellige PIN eingeben', cancel: fromOnboarding ? () => onboarding() : () => { hideGate(); }, onDone: p1 => {
      pinPad({
        title: 'PIN bestätigen', sub: 'PIN erneut eingeben', cancel: () => setupPin(fromOnboarding), onDone: async p2 => {
          if (p1 !== p2) { toast('PINs stimmen nicht überein', 'x'); setupPin(fromOnboarding); return; }
          const salt = crypto.getRandomValues(new Uint8Array(16)); KEY = await deriveKey(p1, salt);
          META.pin = { salt: b64(salt), check: await encJSON(KEY, 'nethub-ok'), len: 6 }; META.bio = null; await DB.del('kv', 'biokey');
          await saveMeta(); if (!S) S = migrate(emptyData()); await DB.put('kv', 'main', { enc: await encJSON(KEY, S) });
          toast('PIN eingerichtet – Daten verschlüsselt', 'lock');
          if (fromOnboarding) startApp(); else { hideGate(); commit(); }
        }
      });
    }
  });
}
function pinMenu() {
  if (!META.pin) return setupPin(false);
  openSheet(() => `<div class="sh-h"><span class="tx"></span><h3>PIN-Sperre</h3><button class="tx r" onclick="closeSheet()">Fertig</button></div><div class="list">
    <button class="lr" onclick="closeSheet();changePin()"><span class="lic">${ic('key', 17)}</span><div class="lt"><b>PIN ändern</b></div></button>
    <button class="lr dan" onclick="closeSheet();removePin()"><span class="lic r">${ic('x', 17)}</span><div class="lt"><b>PIN entfernen</b><span>Daten werden unverschlüsselt gespeichert</span></div></button></div>`);
}
function verifyPin(then) {
  pinPad({ title: 'Aktuelle PIN', sub: '', cancel: () => hideGate(), onDone: async p => { try { const k = await deriveKey(p, ub64(META.pin.salt)); await decJSON(k, META.pin.check); then(p); } catch { return false; } } });
}
function changePin() { verifyPin(() => setupPin(false)); }
function removePin() {
  verifyPin(async () => { KEY = null; META.pin = null; META.bio = null; await DB.del('kv', 'biokey'); await saveMeta(); await DB.put('kv', 'main', { plain: S }); hideGate(); toast('PIN entfernt', 'info'); commit(); });
}
async function toggleBio() {
  if (META.bio) { META.bio = null; await DB.del('kv', 'biokey'); await saveMeta(); toast('Biometrie deaktiviert', 'finger'); return commit(); }
  if (!META.pin || !KEY) return toast('Zuerst eine PIN einrichten', 'info');
  if (!window.PublicKeyCredential) return toast('Biometrie wird hier nicht unterstützt', 'info');
  try {
    const avail = await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable?.(); if (avail === false) return toast('Kein Face ID / Touch ID verfügbar', 'info');
    const cred = await navigator.credentials.create({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), rp: { name: appName() }, user: { id: crypto.getRandomValues(new Uint8Array(16)), name: 'nethub-user', displayName: appName() }, pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }], authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' }, timeout: 60000 } });
    META.bio = { id: b64(cred.rawId) }; await DB.put('kv', 'biokey', KEY); await saveMeta(); toast('Face ID / Touch ID aktiviert', 'finger'); commit();
  } catch (e) { toast('Biometrie abgebrochen', 'info'); }
}
async function bioUnlock() {
  try {
    await navigator.credentials.get({ publicKey: { challenge: crypto.getRandomValues(new Uint8Array(32)), allowCredentials: [{ type: 'public-key', id: ub64(META.bio.id) }], userVerification: 'required', timeout: 60000 } });
    const k = await DB.get('kv', 'biokey'); if (!k) throw 0; await unlockWithKey(k);
  } catch { toast('Biometrische Anmeldung fehlgeschlagen', 'x'); }
}
async function unlockWithKey(k) {
  const m = await DB.get('kv', 'main'); const data = m?.enc ? await decJSON(k, m.enc) : m?.plain || emptyData();
  KEY = k; S = migrate(data); await startApp();
}
function lockScreen() {
  pinPad({
    title: appName(), sub: 'PIN eingeben', showBio: !!META.bio, len: META.pin.len || 6, onDone: async p => {
      try { const k = await deriveKey(p, ub64(META.pin.salt)); await decJSON(k, META.pin.check); await unlockWithKey(k); }
      catch { return false; }
    }
  });
  if (META.bio && !window._bioTried) { window._bioTried = true; setTimeout(bioUnlock, 400); }
}
async function lockNow() {
  if (!META.pin) { if (await confirmDlg('Keine PIN eingerichtet', 'Für eine echte Sperre mit Verschlüsselung jetzt eine PIN einrichten?', 'PIN einrichten')) setupPin(false); return; }
  if (PL) closePlayer(); closeAllOverlays(); exitBrowserFullscreen();
  if (S && KEY) await DB.put('kv', 'main', { enc: await encJSON(KEY, S) });
  S = null; KEY = null; window._bioTried = true;
  // Browser-Frames entladen
  BR.frames.forEach(f => f.remove()); BR.frames.clear(); BR.privTabs = []; BR.private = false; const bv = $('#browserView'); bv.innerHTML = ''; delete bv.dataset.built;
  $('#view').innerHTML = ''; $('#app').classList.add('hidden'); lockScreen();
}

/* =================== Start =================== */
async function loadFiles() { try { const keys = await DB.keys('files'); for (const k of keys) if (!FILES.has(k)) { const b = await DB.get('files', k); if (b) FILES.set(k, URL.createObjectURL(b)); } } catch (e) { console.warn(e); } }
async function startApp() {
  if (!S) { const m = await DB.get('kv', 'main'); S = migrate(m?.plain || emptyData()); }
  if (!(await DB.get('kv', 'main'))) save();
  await loadFiles();
  hideGate(); window._pinKey = null;
  $('#app').classList.remove('hidden');
  if (S.settings.privateDefault) { BR.private = false; togglePrivate(); }
  render(); storeInfo(); lastAct = now();
}
let lastAct = now(), hiddenAt = 0;
['pointerdown', 'keydown', 'touchstart'].forEach(e => addEventListener(e, () => lastAct = now(), { passive: true }));
setInterval(() => { if (!S || !META.pin) return; const m = S.settings.autolock; if (m > 0 && now() - lastAct > m * 60000 && !(PL && PL.playing)) lockNow(); }, 10000);
document.addEventListener('visibilitychange', () => {
  if (document.hidden) { hiddenAt = now(); if (PL) persistPos(); return; }
  if (!S || !META.pin) return; const m = S.settings.autolock;
  if (m === 0 || (m > 0 && now() - hiddenAt > m * 60000)) lockNow();
});
addEventListener('keydown', e => {
  if (e.target.matches('input,textarea,select')) { if (e.key === 'Escape') e.target.blur(); return; }
  if (PL) { if (e.key === ' ' || e.key === 'k') { e.preventDefault(); togglePlay(); } if (e.key === 'ArrowLeft') seekBy(-10); if (e.key === 'ArrowRight') seekBy(10); if (e.key === 'f') toggleFS(); if (e.key === 'm') toggleMute(); if (e.key === 'Escape') closePlayer(); return; }
  if (LB) { if (e.key === 'ArrowLeft') lbGo(-1); if (e.key === 'ArrowRight') lbGo(1); if (e.key === 'Escape') closeLightbox(); return; }
  if (e.key === 'Escape') { if ($('#search')) closeSearch(); else if (SHEETS.length) closeSheet(); else if (document.body.classList.contains('immersive')) exitBrowserFullscreen(); }
  if ((e.metaKey || e.ctrlKey) && e.key === 'k' && S) { e.preventDefault(); openSearch(); }
});
let rzT; addEventListener('resize', () => { clearTimeout(rzT); rzT = setTimeout(() => { if (S && UI.view !== 'browser') render(); }, 150); });
addEventListener('beforeinstallprompt', e => { e.preventDefault(); window._bip = e; });
addEventListener('pagehide', () => { if (PL) persistPos(); });

(async function boot() {
  try { await DB.open(); } catch (e) { document.body.innerHTML = '<p style="padding:40px;color:#fff;font-family:sans-serif">IndexedDB ist nicht verfügbar (z. B. im privaten Safari-Fenster). Bitte normal öffnen.</p>'; return; }
  initHistoryGuard();
  META = (await DB.get('kv', 'meta')) || {};
  if (!META.ageOk) return ageGate();
  if (META.pin) return lockScreen();
  startApp();
})();
if ('serviceWorker' in navigator && location.protocol === 'https:') navigator.serviceWorker.register('sw.js').catch(() => { });
