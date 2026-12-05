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
