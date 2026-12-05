/* =================== Integrierter Browser =================== */
const BR = { desktop: false, private: false, frames: new Map(), hintT: null, loading: false, privTabs: [] };
const tabsAll = () => BR.private ? BR.privTabs : S.tabs;
const activeTab = () => tabsAll().find(t => t.id === (BR.private ? BR.privActive : S.activeTab)) || tabsAll()[0];
function setActive(id) { if (BR.private) BR.privActive = id; else S.activeTab = id; }
function toUrl(input) {
  const s = String(input || '').trim(); if (!s) return '';
  if (/^(https?:\/\/|about:|blob:|data:)/i.test(s)) return s;
  if (/^[\w-]+(\.[\w-]+)+(:\d+)?(\/.*)?$/i.test(s) && !/\s/.test(s)) return 'https://' + s;
  return S.settings.searchEngine + encodeURIComponent(s);
}
function browseTo(input, newTab = false) {
  closeAllOverlays(); if (PL) closePlayer();
  if (newTab || !tabsAll().length) newTab = true;
  if (newTab) { const t = { id: 'tb' + uid(), url: '', title: 'Neuer Tab', stack: [''], pos: 0 }; tabsAll().push(t); setActive(t.id); }
  UI.view = 'browser';
  navigate(toUrl(input));
}
function navigate(url) {
  const t = activeTab(); if (!t) return;
  t.stack = t.stack.slice(0, t.pos + 1); t.stack.push(url); t.pos = t.stack.length - 1; t.url = url; t.title = url ? host(url) : 'Startseite';
  if (url && !BR.private && S.settings.historyOn) { S.history = [{ url, title: siteTitle(url), t: now() }, ...S.history.filter(h => h.url !== url)].slice(0, 300); }
  if (!BR.private) save();
  render(); showHint();
}
const siteTitle = u => S.sites.find(s => s.url.replace(/\/$/, '') === u.replace(/\/$/, ''))?.title || host(u);
function bBack() { const t = activeTab(); if (t.pos > 0) { t.pos--; t.url = t.stack[t.pos]; t.title = t.url ? host(t.url) : 'Startseite'; render(); } }
function bFwd() { const t = activeTab(); if (t.pos < t.stack.length - 1) { t.pos++; t.url = t.stack[t.pos]; t.title = t.url ? host(t.url) : 'Startseite'; render(); } }
function bReload() { const t = activeTab(); const f = BR.frames.get(t.id); if (f && t.url) { BR.loading = true; drawLoad(); f.src = 'about:blank'; setTimeout(() => f.src = t.url, 30); } }
function newTab() { browseTo('', true); setTimeout(() => $('#addr')?.focus(), 80); }
function closeTab(id) {
  const arr = tabsAll(); const i = arr.findIndex(t => t.id === id); if (i < 0) return;
  arr.splice(i, 1); BR.frames.get(id)?.remove(); BR.frames.delete(id);
  if (!arr.length) { const t = { id: 'tb' + uid(), url: '', title: 'Startseite', stack: [''], pos: 0 }; arr.push(t); }
  setActive(arr[Math.min(i, arr.length - 1)].id); if (!BR.private) save(); render(); refreshSheet();
}
function togglePrivate() {
  BR.private = !BR.private;
  if (BR.private && !BR.privTabs.length) { const t = { id: 'pt' + uid(), url: '', title: 'Privat', stack: [''], pos: 0 }; BR.privTabs.push(t); BR.privActive = t.id; }
  if (!BR.private) { BR.privTabs.forEach(t => { BR.frames.get(t.id)?.remove(); BR.frames.delete(t.id); }); BR.privTabs = []; }
  toast(BR.private ? 'Privater Modus – kein Verlauf' : 'Privater Modus beendet', 'eyeoff'); closeAllSheets(); render();
}
function showHint() {
  clearTimeout(BR.hintT); $('#bhint')?.remove(); const t = activeTab(); if (!t?.url) return;
  BR.hintT = setTimeout(() => {
    if (UI.view !== 'browser' || activeTab()?.url !== t.url) return;
    const st = $('#bstage'); if (!st) return; const h = document.createElement('div'); h.id = 'bhint'; h.className = 'bhint';
    h.innerHTML = `${ic('info', 18)}<span>Seite bleibt leer? Manche Webseiten erlauben keine eingebettete Anzeige.</span><button class="btn sm pri" onclick="openExternal()">Extern öffnen</button><button class="ib sm tr" onclick="this.parentNode.remove()">${ic('x', 15)}</button>`;
    st.appendChild(h); setTimeout(() => h.remove(), 9000);
  }, 2500);
}
function openExternal() { const t = activeTab(); if (t?.url) window.open(t.url, '_blank', 'noopener,noreferrer'); }
function drawLoad() { const l = $('#bload'); if (l) { l.style.width = BR.loading ? '70%' : '100%'; l.style.opacity = BR.loading ? 1 : 0; } }

function renderBrowser() {
  const bv = $('#browserView'); const t = activeTab(); const tabs = tabsAll();
  const isBm = t?.url && S.sites.some(s => s.url.replace(/\/$/, '') === t.url.replace(/\/$/, ''));
  if (!bv.dataset.built) {
    bv.dataset.built = 1;
    bv.innerHTML = `<div class="btabs" id="btabs"></div><div class="bbar" id="bbar"></div><div class="bstage" id="bstage"><div class="bload" id="bload" style="width:0"></div><div class="bstart" id="bstart"></div></div>`;
    new ResizeObserver(() => fitDesktop()).observe($('#bstage'));
  }
  $('#btabs').innerHTML = tabs.map(x => `<div class="btab ${x.id === t.id ? 'on' : ''}" onclick="setActive('${x.id}');render()">${BR.private ? ic('eyeoff', 13) : ''}<span>${esc(x.url ? siteTitle(x.url) : 'Startseite')}</span><button class="x" onclick="event.stopPropagation();closeTab('${x.id}')">${ic('x', 12)}</button></div>`).join('') + `<button class="ib sm tr" onclick="newTab()">${ic('plus', 16)}</button>`;
  $('#bbar').innerHTML = `
    <button class="ib sm tr" onclick="bBack()" ${t.pos > 0 ? '' : 'style="opacity:.3"'}>${ic('left', 20)}</button>
    <button class="ib sm tr" onclick="bFwd()" ${t.pos < t.stack.length - 1 ? '' : 'style="opacity:.3"'}>${ic('right', 20)}</button>
    <form class="addr ${BR.private ? 'priv' : ''}" onsubmit="event.preventDefault();navigate(toUrl($('#addr').value));$('#addr').blur()">
      <span class="lk">${BR.private ? ic('eyeoff', 14) : t.url ? ic('lock', 13) : ic('search', 14)}</span>
      <input id="addr" value="${esc(t.url)}" placeholder="Suchen oder Adresse eingeben" autocapitalize="off" autocorrect="off" spellcheck="false" enterkeyhint="go" inputmode="url" onfocus="this.select()">
      ${t.url ? `<button type="button" class="ib sm tr" style="width:26px;height:26px" onclick="bReload()">${ic('reload', 15)}</button>` : ''}</form>
    <button class="ib sm tr" onclick="${t.url ? `bookmarkToggle()` : 'editSite()'}" style="${isBm ? 'color:var(--accent2)' : ''}">${ic('bookmark', 19, isBm ? 'fill="currentColor"' : '')}</button>
    ${!isTablet() ? `<button class="ib sm tr" onclick="tabSwitcher()" style="position:relative">${ic('tabs', 19)}<span style="position:absolute;font-size:9px;font-weight:800;top:13px;left:11px;width:10px;text-align:center">${tabs.length}</span></button>` : ''}
    <button class="ib sm tr" onclick="browserMenu()">${ic('more', 20)}</button>`;
  // Frames
  const st = $('#bstage'); st.classList.toggle('desk', BR.desktop);
  for (const x of tabs) {
    let f = BR.frames.get(x.id);
    if (x.url) {
      if (!f) { f = document.createElement('iframe'); f.setAttribute('sandbox', 'allow-scripts allow-same-origin allow-forms allow-popups allow-popups-to-escape-sandbox allow-presentation allow-downloads'); f.setAttribute('allow', 'fullscreen; picture-in-picture; autoplay; encrypted-media'); f.setAttribute('referrerpolicy', 'no-referrer'); f.onload = () => { BR.loading = false; drawLoad(); }; st.appendChild(f); BR.frames.set(x.id, f); }
      if (f.dataset.url !== x.url) { f.dataset.url = x.url; BR.loading = true; drawLoad(); f.src = x.url; }
      f.style.display = x.id === t.id ? '' : 'none';
    } else if (f) { f.remove(); BR.frames.delete(x.id); }
  }
  for (const [id, f] of BR.frames) if (!tabs.find(x => x.id === id)) { f.remove(); BR.frames.delete(id); }
  const sp = $('#bstart'); sp.classList.toggle('hidden', !!t.url); if (!t.url) sp.innerHTML = startPage();
  fitDesktop();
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
  </div><div class="sp16"></div>` : ''}
  <div class="list">
    <div class="lr" style="cursor:default"><span class="lic">${ic('monitor', 17)}</span><div class="lt"><b>Desktop-Ansicht</b><span>Seite in 1280 px Breite darstellen</span></div>${sw(BR.desktop, 'BR.desktop=!BR.desktop;renderBrowser();refreshSheet()')}</div>
    <div class="lr" style="cursor:default"><span class="lic">${ic('eyeoff', 17)}</span><div class="lt"><b>Privater Modus</b><span>Kein Verlauf, Tabs werden nicht gespeichert</span></div>${sw(BR.private, 'togglePrivate()')}</div>
    <button class="lr" onclick="closeSheet();browserFullscreen()"><span class="lic">${ic('max', 17)}</span><div class="lt"><b>Vollbildansicht</b></div></button>
    <button class="lr" onclick="closeSheet();newTab()"><span class="lic">${ic('plus', 17)}</span><div class="lt"><b>Neuer Tab</b></div></button>
    <button class="lr" onclick="closeSheet();tabSwitcher()"><span class="lic">${ic('tabs', 17)}</span><div class="lt"><b>Alle Tabs</b></div><span class="lv">${tabsAll().length}</span></button>
  </div><div class="sp16"></div><div class="list">
    <button class="lr" onclick="closeSheet();manageSites()"><span class="lic">${ic('bookmark', 17)}</span><div class="lt"><b>Lesezeichen & Webseiten verwalten</b></div></button>
    <button class="lr" onclick="closeSheet();historySheet()"><span class="lic">${ic('clock', 17)}</span><div class="lt"><b>Verlauf</b></div><span class="lv">${S.history.length}</span></button>
    ${t.url ? `<button class="lr" onclick="closeSheet();openExternal()"><span class="lic">${ic('ext', 17)}</span><div class="lt"><b>Extern öffnen</b><span>Falls die eingebettete Darstellung nicht unterstützt wird</span></div></button>` : ''}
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
