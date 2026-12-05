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
