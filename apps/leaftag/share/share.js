// Shared by /get, /sitter and /cutting. The data sits after the "#" of the link, so it never reaches a server;
// everything from it is shown as plain text.
const TEXT = {
  en: {
    getTitle: 'Plants that stay alive', getBody: 'Leaftag learns when each of your plants needs water, and shows how far they have come.',
    apple: 'App Store', play: 'Google Play', free: 'Free, no account needed.',
    sitterTitle: 'Plant care, {from} to {until}', sitterBody: 'Tick each day once it is done. The ticks stay on this phone.',
    water: 'Water on {day}', check: 'Check on {day}',
    cuttingTitle: 'A cutting of {name}', cuttingBody: 'It is a {kind}. Here is how to keep it happy.', add: 'Add it to my Leaftag',
    broken: 'This link is incomplete', brokenBody: 'Part of it got lost on the way. Ask for it to be sent again.',
    haveApp: 'Already have Leaftag? The first button adds this plant.',
  },
  de: {
    getTitle: 'Pflanzen, die am Leben bleiben', getBody: 'Leaftag lernt, wann jede deiner Pflanzen Wasser braucht, und zeigt, wie weit sie gekommen sind.',
    apple: 'App Store', play: 'Google Play', free: 'Kostenlos, ohne Konto.',
    sitterTitle: 'Pflanzenpflege, {from} bis {until}', sitterBody: 'Hake jeden Tag ab, wenn er erledigt ist. Die Haken bleiben auf diesem Handy.',
    water: 'Gießen am {day}', check: 'Erde prüfen am {day}',
    cuttingTitle: 'Ein Ableger von {name}', cuttingBody: 'Art: {kind}. So geht es ihm gut.', add: 'In mein Leaftag aufnehmen',
    broken: 'Dieser Link ist unvollständig', brokenBody: 'Ein Teil ging unterwegs verloren. Lass ihn dir noch einmal schicken.',
    haveApp: 'Du hast Leaftag schon? Der erste Knopf fügt die Pflanze hinzu.',
  },
  nl: {
    getTitle: 'Planten die blijven leven', getBody: 'Leaftag leert wanneer elke plant water nodig heeft, en laat zien hoe ver ze zijn gekomen.',
    apple: 'App Store', play: 'Google Play', free: 'Gratis, zonder account.',
    sitterTitle: 'Plantenzorg, {from} tot {until}', sitterBody: 'Vink elke dag af als het gedaan is. De vinkjes blijven op deze telefoon.',
    water: 'Water geven op {day}', check: 'Grond controleren op {day}',
    cuttingTitle: 'Een stekje van {name}', cuttingBody: 'Soort: {kind}. Zo houd je het blij.', add: 'Aan mijn Leaftag toevoegen',
    broken: 'Deze link is niet compleet', brokenBody: 'Een deel is onderweg kwijtgeraakt. Vraag of je hem nog eens krijgt.',
    haveApp: 'Heb je Leaftag al? De eerste knop voegt de plant toe.',
  },
};

const main = document.querySelector('main');

function el(tag, text, className) {
  const node = document.createElement(tag);
  if (text) node.textContent = text;
  if (className) node.className = className;
  return node;
}

/** The link's data, or null when it is missing or damaged. */
function payload() {
  try {
    const packed = location.hash.slice(1).replace(/-/g, '+').replace(/_/g, '/');
    const bytes = Uint8Array.from(atob(packed), (c) => c.charCodeAt(0));
    const data = JSON.parse(new TextDecoder('utf-8', { fatal: true }).decode(bytes));
    return data && data.v === 1 ? data : null;
  } catch {
    return null;
  }
}

function words(language) {
  const wanted = [language, ...(navigator.languages || [])].map((l) => String(l || '').slice(0, 2));
  const found = wanted.find((l) => Object.hasOwn(TEXT, l)) || 'en';
  document.documentElement.lang = found;
  return (key, values = {}) => TEXT[found][key].replace(/\{(\w+)\}/g, (_, name) => values[name] ?? '');
}

/** Store links that carry where the visitor came from. */
function stores(from) {
  const source = /^[a-z0-9_-]{1,30}$/.test(from || '') ? from : 'link';
  const referrer = encodeURIComponent(`utm_source=app-share&utm_medium=${source}`);
  return {
    apple: `https://apps.apple.com/app/id6829852900?ct=share-${source}&mt=8`,
    play: `https://play.google.com/store/apps/details?id=com.infivlabs.leaftag&referrer=${referrer}`,
  };
}

function link(href, text, className) {
  const a = el('a', text, className);
  a.href = href;
  return a;
}

function storeButtons(t, from) {
  const links = stores(from);
  const row = el('div', '', 'buttons');
  row.append(link(links.apple, t('apple')), link(links.play, t('play')));
  return row;
}

function getBox(t, from) {
  const box = el('section', '', 'get');
  box.append(el('h2', t('getTitle')), el('p', t('getBody')), storeButtons(t, from), el('p', t('free'), 'note'));
  return box;
}

/** Our picture of a species; without one there is simply no picture. */
function picture(species) {
  if (!/^[a-z0-9-]{1,80}$/.test(species || '')) return null;
  const img = el('img');
  img.src = `../img/species/${species}.webp`;
  img.alt = '';
  img.loading = 'lazy';
  img.onerror = () => img.remove();
  return img;
}

function broken(t) {
  main.replaceChildren(el('h1', t('broken')), el('p', t('brokenBody'), 'lead'), getBox(t, 'broken'));
}

function showGet() {
  const t = words();
  const from = new URLSearchParams(location.search).get('from');
  document.title = `Leaftag: ${t('getTitle')}`;
  main.replaceChildren(el('h1', t('getTitle')), el('p', t('getBody'), 'lead'), storeButtons(t, from), el('p', t('free'), 'note'));
  // On a phone only one store makes sense: go straight there. Back returns to the buttons.
  const links = stores(from);
  if (document.referrer.startsWith('https://play.google.com')) return;
  if (/android/i.test(navigator.userAgent)) location.assign(links.play);
  else if (/iphone|ipad|ipod/i.test(navigator.userAgent)) location.assign(links.apple);
}

function showSitter() {
  const data = payload();
  const t = words(data && data.l);
  const isDay = (day) => /^\d{4}-\d\d-\d\d$/.test(day);
  if (!data || !Array.isArray(data.p) || !Array.isArray(data.w) || !isDay(data.f) || !isDay(data.u)) return broken(t);
  const format = new Intl.DateTimeFormat(document.documentElement.lang, { weekday: 'short', day: 'numeric', month: 'short', timeZone: 'UTC' });
  const say = (day) => format.format(new Date(`${day}T00:00:00Z`));

  const store = {
    key: `leaftag-sitter-${data.f}-${data.u}-${data.p.length}`,
    done: new Set(),
    load() { try { this.done = new Set(JSON.parse(localStorage.getItem(this.key) || '[]')); } catch { /* private window */ } },
    save() { try { localStorage.setItem(this.key, JSON.stringify([...this.done])); } catch { /* private window */ } },
  };
  store.load();

  const title = t('sitterTitle', { from: say(data.f), until: say(data.u) });
  document.title = title;
  const list = el('ul', '', 'plants');
  data.p.slice(0, 300).forEach((plant, index) => {
    const item = el('li');
    const img = picture(plant.s);
    if (img) item.append(img);
    item.append(el('h2', String(plant.n || '')));
    item.append(el('p', [plant.k, plant.r].filter(Boolean).join(', '), 'kind'));
    const days = el('ul', '', 'days');
    for (const [day] of data.w.filter((visit) => visit[1] === index && isDay(visit[0]))) {
      const id = `${index}:${day}`;
      const label = el('label');
      const box = el('input');
      box.type = 'checkbox';
      box.checked = store.done.has(id);
      box.onchange = () => { box.checked ? store.done.add(id) : store.done.delete(id); store.save(); };
      label.append(box, el('span', t(plant.c ? 'check' : 'water', { day: say(day) })));
      const row = el('li');
      row.append(label);
      days.append(row);
    }
    item.append(days, el('p', String(plant.h || ''), 'hint'));
    list.append(item);
  });
  main.replaceChildren(el('h1', title), el('p', t('sitterBody'), 'lead'), list, getBox(t, 'sitter'));
}

function showCutting() {
  const data = payload();
  const t = words(data && data.l);
  if (!data || !data.n) return broken(t);
  const title = t('cuttingTitle', { name: String(data.n) });
  document.title = title;
  const page = el('div', '', 'one');
  const img = picture(data.s);
  if (img) page.append(img);
  page.append(el('h1', title), el('p', t('cuttingBody', { kind: String(data.k || '') }), 'lead'));
  if (Array.isArray(data.t) && data.t.length) {
    const tips = el('ul', '', 'tips');
    for (const tip of data.t.slice(0, 5)) tips.append(el('li', String(tip)));
    page.append(tips);
  }
  if (/^[a-z0-9-]{1,80}$/.test(data.s || '')) {
    const row = el('div', '', 'buttons');
    row.append(link(`leaftag://add?species=${encodeURIComponent(data.s)}`, t('add'), 'second'));
    page.append(row, el('p', t('haveApp'), 'note'));
  }
  main.replaceChildren(page, getBox(t, 'cutting'));
}

({ get: showGet, sitter: showSitter, cutting: showCutting })[document.body.dataset.page]();
