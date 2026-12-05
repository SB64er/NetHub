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
