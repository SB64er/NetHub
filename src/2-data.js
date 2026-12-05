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
