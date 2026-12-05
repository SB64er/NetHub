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
