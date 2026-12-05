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
