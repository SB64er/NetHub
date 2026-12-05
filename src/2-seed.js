/* ---------- Demo-Daten (fiktiv, nicht explizit) ---------- */
function seed() {
  const t = now();
  const names = [
    ['Aria Vale', ['Aria V.'], ['Editorial', 'Fashion'], 'Paris'], ['Luna Reyes', ['Luna R.', 'LunaRey'], ['Fitness', 'Lifestyle'], 'Barcelona'],
    ['Mila Storm', ['M. Storm'], ['Editorial', 'Portrait'], 'Berlin'], ['Nova Lane', [], ['Reise', 'Vlog'], 'Lissabon'],
    ['Sienna Brooks', ['Sienna B.'], ['Fashion', 'Runway'], 'Mailand'], ['Jade Morrow', ['JM'], ['Studio', 'Portrait'], 'London'],
    ['Elle Navarro', [], ['Lifestyle', 'Interview'], 'Madrid'], ['Kira Bloom', ['Kira B.'], ['Fashion', 'Reise'], 'Wien'],
  ];
  const performers = names.map(([name, aliases, tags, city], i) => ({
    id: 'p' + (i + 1), name, aliases, tags, fav: i < 4, rating: [5, 4, 5, 3, 4, 4, 3, 5][i],
    desc: `${name} ist ein fiktives Beispielprofil für den Prototyp. Schwerpunkt: ${tags.join(' & ')}. Alle Angaben sind Platzhalter.`,
    bio: [['Aktiv seit', String(2015 + i % 7)], ['Basis', city + ' (fiktiv)'], ['Schwerpunkt', tags.join(', ')], ['Agentur', 'Beispiel Agency']],
    website: 'https://example.com/' + name.split(' ')[0].toLowerCase(),
    socials: [{ label: 'Instagram', url: 'https://example.com/ig/' + name.split(' ')[0].toLowerCase() }, { label: 'X / Twitter', url: 'https://example.com/x/' + name.split(' ')[0].toLowerCase() }],
    links: [{ label: 'Interview (Magazin)', url: 'https://example.org/interview-' + (i + 1) }],
    notes: i === 0 ? 'Neue Kampagne im Frühjahr angekündigt.' : '', added: t - (40 - i) * DAY,
  }));
  const vt = [
    ['Golden Hour Shooting', ['Shooting'], ['Outdoor', 'Sunset'], ['p1'], 1460, 'Offizielle Webseite', 'Shootings/2025'],
    ['Behind the Scenes – Studio 4', ['Behind the Scenes'], ['Studio', 'Making-of'], ['p3', 'p6'], 905, 'Offizielle Webseite', 'Shootings'],
    ['Interview: Karriere & Alltag', ['Interview'], ['Talk'], ['p7'], 2280, 'Podcast', 'Interviews'],
    ['Beach Editorial Lissabon', ['Shooting', 'Reise'], ['Outdoor', 'Beach'], ['p4', 'p8'], 1320, 'Offizielle Webseite', 'Reisen'],
    ['Fashion Week Recap', ['Fashion'], ['Runway', 'Event'], ['p5', 'p1'], 1785, 'Fansite (lizenziert)', ''],
    ['Portrait Session Monochrom', ['Shooting'], ['Studio', 'Schwarzweiss'], ['p3'], 640, 'Eigene Datei', 'Shootings/2025'],
    ['Q&A mit der Community', ['Vlog', 'Interview'], ['Talk', 'Community'], ['p2'], 1510, 'Offizielle Webseite', 'Interviews'],
    ['Roadtrip Kalifornien', ['Reise', 'Vlog'], ['Outdoor', 'Roadtrip'], ['p4'], 2410, 'Offizielle Webseite', 'Reisen'],
    ['Lookbook Herbst', ['Fashion'], ['Lookbook', 'Herbst'], ['p8', 'p5'], 520, 'Offizielle Webseite', ''],
    ['Making-of Kampagne', ['Behind the Scenes'], ['Making-of', 'Kampagne'], ['p1', 'p6'], 1140, 'Offizielle Webseite', 'Shootings'],
    ['Night City Walk', ['Vlog'], ['Nacht', 'City'], ['p2', 'p7'], 980, 'Eigene Datei', ''],
    ['Fitness Routine am Morgen', ['Lifestyle'], ['Fitness', 'Routine'], ['p2'], 1260, 'Offizielle Webseite', ''],
    ['Studio Lighting Breakdown', ['Behind the Scenes'], ['Studio', 'Licht'], ['p6'], 1690, 'Offizielle Webseite', 'Shootings'],
    ['Podcast Folge 12', ['Interview'], ['Talk', 'Podcast'], ['p5', 'p7'], 3120, 'Podcast', 'Interviews'],
    ['Lookbook Herbst', ['Fashion'], ['Lookbook'], ['p8'], 520, 'Fansite (lizenziert)', ''],
  ];
  const videos = vt.map(([title, categories, tags, perfs, duration, source, folder], i) => ({
    id: 'v' + (i + 1), title, categories, tags, performers: perfs, duration, source, folder,
    src: i === 8 || i === 14 ? 'https://example.com/videos/lookbook-herbst.mp4' : '',
    desc: 'Nicht explizites Beispielmedium (Platzhalter). Beschreibung und Metadaten sind frei editierbar.',
    rating: [5, 4, 3, 5, 4, 4, 3, 5, 4, 4, 3, 3, 4, 5, 2][i], notes: i === 0 ? 'Lieblingsszene ab 12:30.' : '',
    fav: [0, 3, 5, 7, 9, 13].includes(i), added: t - (i * 2.3 + 1) * DAY,
    lastViewed: i < 7 ? t - (i * 5 + 1) * 3600e3 : null,
    progress: [0.42, 0.75, 0.1, 0, 0.55, 1, 0.3][i] != null ? Math.floor(duration * [0.42, 0.75, 0.1, 0, 0.55, 1, 0.3][i]) : 0,
    markers: i === 0 ? [{ t: 750, label: 'Lieblingsszene' }, { t: 1100, label: 'Outfitwechsel' }] : [],
    subs: null,
  }));
  const albums = ['Editorial', 'Reisen', 'Studio', 'Events'];
  const images = Array.from({ length: 20 }, (_, i) => ({
    id: 'i' + (i + 1), title: 'Motiv ' + String(i + 1).padStart(2, '0'), src: '', album: albums[i % 4],
    performers: [performers[i % 8].id], tags: [albums[i % 4], i % 3 ? 'Portrait' : 'Landschaft'], fav: i % 5 === 0, added: t - i * DAY,
  }));
  const sites = [
    { id: 's1', title: 'Wikipedia', url: 'https://de.m.wikipedia.org', fav: true, folder: 'Info' },
    { id: 's2', title: 'Example', url: 'https://example.com', fav: true, folder: '' },
    { id: 's3', title: 'Internet Archive', url: 'https://archive.org', fav: true, folder: 'Medien' },
    { id: 's4', title: 'Vimeo', url: 'https://vimeo.com', fav: true, folder: 'Medien' },
    { id: 's5', title: 'DuckDuckGo', url: 'https://duckduckgo.com', fav: false, folder: 'Suche' },
    { id: 's6', title: 'Example Org', url: 'https://example.org', fav: false, folder: '' },
  ].map(s => ({ ...s, added: t, notes: '' }));
  const collections = [
    { id: 'c1', name: 'Lieblings-Shootings', type: 'videos', desc: 'Die besten Editorial- und Studio-Sets.', items: ['v1', 'v4', 'v6', 'v10'].map(id => ({ kind: 'video', id, at: t })), sort: 'manual' },
    { id: 'c2', name: 'Abendprogramm', type: 'playlist', desc: 'Wiedergabeliste für entspannte Abende.', items: ['v3', 'v7', 'v11', 'v14'].map(id => ({ kind: 'video', id, at: t })), sort: 'manual' },
    { id: 'c3', name: 'Reise-Inspiration', type: 'mixed', desc: 'Videos, Bilder und Seiten rund ums Reisen.', items: [{ kind: 'video', id: 'v4' }, { kind: 'video', id: 'v8' }, { kind: 'image', id: 'i2' }, { kind: 'image', id: 'i6' }, { kind: 'site', id: 's3' }, { kind: 'performer', id: 'p4' }].map(x => ({ ...x, at: t })), sort: 'manual' },
    { id: 'c4', name: 'Top-Profile', type: 'performers', desc: '', items: ['p1', 'p3', 'p8'].map(id => ({ kind: 'performer', id, at: t })), sort: 'title' },
    { id: 'c5', name: 'Top bewertet', type: 'videos', desc: 'Intelligente Sammlung: alle Videos mit 5 Sternen.', smart: { minRating: 5 }, items: [] },
    { id: 'c6', name: 'Noch nicht gesehen', type: 'videos', desc: 'Intelligente Sammlung: ungesehene Videos.', smart: { unwatched: true }, items: [] },
  ];
  return {
    v: 1, videos, performers, images, sites, collections,
    folders: ['Shootings', 'Shootings/2025', 'Interviews', 'Reisen'],
    history: [{ url: 'https://de.m.wikipedia.org', title: 'Wikipedia', t: t - 3600e3 }],
    searches: ['Studio', 'Lookbook'], savedSearches: [{ q: 'Reise', type: 'all' }],
    tabs: [{ id: 'tb1', url: '', title: 'Startseite', stack: [''], pos: 0 }], activeTab: 'tb1',
    settings: {
      name: '', historyOn: true, privateDefault: false, autolock: 5, discreet: false, discreetName: 'Notizen',
      home: ['continue', 'recent', 'favSites', 'saved', 'favPerf', 'collections', 'playlists', 'quick', 'newest', 'topRated'].map(id => ({ id, on: !['newest', 'topRated'].includes(id) })),
      searchEngine: 'https://duckduckgo.com/?q=',
    },
  };
}
function migrate(s) {
  const d = seed();
  for (const k of Object.keys(d)) if (s[k] == null) s[k] = d[k];
  for (const k of Object.keys(d.settings)) if (s.settings[k] == null) s.settings[k] = d.settings[k];
  for (const id of Object.keys(HOME_SECTIONS)) if (!s.settings.home.find(h => h.id === id)) s.settings.home.push({ id, on: false });
  return s;
}
