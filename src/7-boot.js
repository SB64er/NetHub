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
