'use strict';
/* =====================================================================
   OGI – obowiązki domowe i zajęcia dodatkowe dla dzieci i rodziców
   Wszystkie dane zapisywane są lokalnie w przeglądarce (localStorage).
   ===================================================================== */

const KEY = 'ogarniam.v1';
const DAY_SHORT = ['Nd', 'Pn', 'Wt', 'Śr', 'Cz', 'Pt', 'So'];
const DAY_LONG = ['Niedziela', 'Poniedziałek', 'Wtorek', 'Środa', 'Czwartek', 'Piątek', 'Sobota'];
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
const ALL = [0, 1, 2, 3, 4, 5, 6];
const WD = [1, 2, 3, 4, 5];
const SCHOOL_EVE = [0, 1, 2, 3, 4]; // pakowanie plecaka: wieczór przed dniem szkolnym
const AVATARS = ['🦊', '🐼', '🐯', '🦄', '🐸', '🐵', '🐨', '🦁', '🐰', '🐙', '🦖', '🐱', '🐶', '🐧', '🦋', '🐲'];
const COLORS = ['#1CB0F6', '#FF4B4B', '#CE82FF', '#FF9600', '#58CC02', '#FF86D0', '#2BD9C4', '#FFC800'];
const TASK_ICONS = ['🥣', '🚸', '📝', '📚', '🎒', '🥪', '📵', '🛁', '🛏️', '🗂️', '🧹', '🧸', '🍽️', '🫧', '🐶', '🐱', '🐾', '🪥', '👕', '🌱', '🗑️', '🎹', '📖'];
const ACT_ICONS = ['🎸', '🎤', '🤖', '🩰', '🎭', '🧗', '🐴', '⛸️', '🏐', '🇩🇪', '⚜️', '🗣️', '⚽', '🕺', '🏊', '🇬🇧', '➗', '🎹', '🥋', '🎨', '🏀', '🎾', '🤸', '♟️', '🎻', '🚴', '🧪', '💃'];
const ICON_LIB = {
  'Szkoła': ['📚', '📖', '✏️', '📝', '🎒', '🖍️', '📐', '🧮', '🔬', '🌍', '💻', '🗓️'],
  'Dom': ['🧹', '🧸', '🛏️', '🗂️', '🍽️', '🫧', '🧺', '👕', '🧦', '🗑️', '♻️', '🪴', '🚿', '🧽', '🪣', '🛒'],
  'Zwierzaki': ['🐶', '🐱', '🐾', '🐠', '🐹', '🐰', '🐦', '🐢', '🦜', '🐴'],
  'Higiena i zdrowie': ['🪥', '🛁', '🧼', '💊', '💧', '😴', '🥦', '🍎', '🥛', '🥪'],
  'Sport i hobby': ['⚽', '🏀', '🏊', '🚴', '🤸', '🥋', '🎾', '🏐', '⛸️', '🎨', '🎹', '🎸', '🎻', '🥁', '🎤', '♟️', '🧩', '📷'],
  'Inne': ['📵', '📱', '⏰', '⭐', '❤️', '🌱', '🎁', '🚗', '👵', '👶', '🙏', '🌙'],
};
const IMG_RE = /^data:image\/(webp|jpeg|png);base64,[A-Za-z0-9+/=]+$/;
const validImg = (v) => typeof v === 'string' && v.length < 16000 && IMG_RE.test(v);
// ikona zadania/zajęć: własny obrazek (jeśli jest) albo emoji
const ico = (x) => (validImg(x?.img) ? `<img class="ico-img" src="${x.img}" alt="">` : (x?.icon || '⭐'));
const XP_PER_LEVEL = 200;

/* ---------- helpers ---------- */
const $ = (s, el = document) => el.querySelector(s);
const pad = (n) => String(n).padStart(2, '0');
const uid = () => Math.random().toString(36).slice(2, 9);
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const dkey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const fromKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
const addDays = (d, n) => { const x = new Date(d.getFullYear(), d.getMonth(), d.getDate()); x.setDate(x.getDate() + n); return x; };
const mondayOf = (d) => addDays(d, -((d.getDay() + 6) % 7));
const toMin = (hhmm) => { if (!hhmm) return null; const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; };
const fmtMin = (m) => `${pad(Math.floor(((m % 1440) + 1440) % 1440 / 60))}:${pad(((m % 60) + 60) % 60)}`;
const nowMin = () => { const n = new Date(); return n.getHours() * 60 + n.getMinutes(); };
const fmtMoney = (v) => new Intl.NumberFormat('pl-PL', { style: 'currency', currency: 'PLN' }).format(v || 0);
const fmtDate = (d) => `${pad(d.getDate())}.${pad(d.getMonth() + 1)}`;
const daysText = (days) => {
  const s = [...days].sort((a, b) => WEEK_ORDER.indexOf(a) - WEEK_ORDER.indexOf(b));
  if (s.length === 7) return 'codziennie';
  if (s.length === 5 && WD.every((d) => s.includes(d))) return 'pon–pt';
  if (s.length === 2 && s.includes(0) && s.includes(6)) return 'weekend';
  return s.map((d) => DAY_SHORT[d]).join(', ');
};
const plural = (n, one, few, many) => {
  if (n === 1) return one;
  const n10 = n % 10, n100 = n % 100;
  return n10 >= 2 && n10 <= 4 && (n100 < 12 || n100 > 14) ? few : many;
};

/* ---------- default data ---------- */
/* Zadania podstawowe (codzienne) = mniej punktów, dodatkowe (domowe) = więcej. */
function defaultTasks() {
  return [
    { id: 'breakfast', title: 'Zjedz śniadanko', icon: '🥣', points: 3, days: WD, time: '07:15', group: 'daily' },
    { id: 'bed', title: 'Pościel łóżko', icon: '🛏️', points: 3, days: WD, time: '07:30', group: 'daily' },
    { id: 'ready', title: 'Gotowość do szkoły / przedszkola', icon: '🚸', points: 5, days: WD, time: '07:45', group: 'daily' },
    { id: 'homework', title: 'Odrób lekcje', icon: '📚', points: 5, days: WD, time: '18:00', group: 'daily' },
    { id: 'lunchbox', title: 'Umyj śniadaniówkę i bidon', icon: '🥪', points: 3, days: WD, time: '18:30', group: 'daily' },
    { id: 'backpack', title: 'Spakuj plecak na jutro', icon: '🎒', points: 3, days: SCHOOL_EVE, time: '19:30', group: 'daily' },
    { id: 'phone', title: 'Odłóż telefon', icon: '📵', points: 5, days: ALL, time: '20:00', group: 'daily' },
    { id: 'desk', title: 'Czyste biurko na wieczór', icon: '🗂️', points: 3, days: ALL, time: '20:30', group: 'daily' },
    { id: 'bath', title: 'Kąpiel i gotowość do snu', icon: '🛁', points: 3, days: ALL, time: '21:00', group: 'daily' },
    { id: 'dish-out', title: 'Rozpakuj zmywarkę', icon: '🍽️', points: 10, days: ALL, time: '17:00', group: 'home' },
    { id: 'dish-in', title: 'Zapakuj zmywarkę', icon: '🫧', points: 10, days: ALL, time: '19:30', group: 'home' },
    { id: 'trash', title: 'Wynieś śmieci', icon: '🗑️', points: 10, days: [2, 5], time: '19:00', group: 'home' },
    { id: 'vacuum', title: 'Odkurz pokój', icon: '🧹', points: 15, days: [3, 6], time: '18:00', group: 'home' },
    { id: 'room', title: 'Posprzątaj pokój', icon: '🧸', points: 20, days: [6], time: '13:00', group: 'home' },
  ].map((t) => ({ ...t, days: [...t.days], kids: null, approve: ['room', 'vacuum'].includes(t.id) }));
}
// zadania przy zwierzakach – dodawane w kreatorze, gdy rodzina ma psa / kota
const PET_TASKS = {
  dog: [{ id: 'dog', title: 'Nakarm pieska', icon: '🐶', points: 10, days: ALL, time: '18:00', group: 'home' }],
  cat: [{ id: 'cat', title: 'Nakarm kotka', icon: '🐱', points: 10, days: ALL, time: '18:00', group: 'home' },
    { id: 'litter', title: 'Posprzątaj kuwetę', icon: '🐾', points: 10, days: ALL, time: '19:00', group: 'home' }],
};
// katalog obowiązków do wyboru: [nazwa, ikona, punkty, rodzaj, dni]
// rodzaj: 'daily' = podstawowe (mniej pkt), 'home' = dodatkowe (więcej pkt)
const D = 'daily', H = 'home';
const TASK_CATALOG = {
  '🌅 Poranek': [['Zjedz śniadanko', '🥣', 3, D, WD], ['Umyj zęby rano', '🪥', 3, D, ALL], ['Ubierz się samodzielnie', '👕', 3, D, WD], ['Pościel łóżko', '🛏️', 3, D, WD],
    ['Gotowość do szkoły / przedszkola', '🚸', 5, D, WD], ['Weź witaminy / leki', '💊', 3, D, ALL]],
  '📚 Szkoła i nauka': [['Odrób lekcje', '📚', 5, D, WD], ['Przygotuj się do sprawdzianu', '📝', 5, D, WD], ['Poczytaj 20 minut', '📖', 5, D, ALL],
    ['Spakuj plecak na jutro', '🎒', 3, D, SCHOOL_EVE], ['Naucz się słówek', '🔤', 5, D, WD], ['Poćwicz tabliczkę mnożenia', '🧮', 5, D, WD],
    ['Przygotuj strój na WF', '👟', 3, D, SCHOOL_EVE], ['Poćwicz na instrumencie', '🎹', 5, D, WD]],
  '🌙 Wieczór': [['Umyj zęby wieczorem', '🪥', 3, D, ALL], ['Kąpiel i gotowość do snu', '🛁', 3, D, ALL], ['Odłóż telefon', '📵', 5, D, ALL],
    ['Przygotuj ubranie na jutro', '👚', 3, D, SCHOOL_EVE], ['Czyste biurko na wieczór', '🗂️', 3, D, ALL], ['Odłóż zabawki na miejsce', '🧸', 3, D, ALL]],
  '🧹 Pokój i porządek': [['Posprzątaj pokój', '🧸', 20, H, [6]], ['Odkurz pokój', '🧹', 15, H, [3, 6]], ['Zetrzyj kurze', '🪶', 10, H, [6]],
    ['Poskładaj pranie', '🧺', 10, H, [2, 5]], ['Brudne ubrania do kosza', '🧦', 3, D, ALL], ['Rozwieś pranie', '👕', 10, H, [1, 4]]],
  '🍽️ Kuchnia': [['Nakryj do stołu', '🍽️', 10, H, ALL], ['Sprzątnij po posiłku', '🧽', 10, H, ALL], ['Rozpakuj zmywarkę', '🍽️', 10, H, ALL],
    ['Zapakuj zmywarkę', '🫧', 10, H, ALL], ['Umyj naczynia', '🧽', 15, H, ALL], ['Pomóż przy gotowaniu', '👩‍🍳', 15, H, [0, 6]], ['Umyj śniadaniówkę i bidon', '🥪', 3, D, WD]],
  '🏡 Dom i ogród': [['Wynieś śmieci', '🗑️', 10, H, [2, 5]], ['Posegreguj śmieci', '♻️', 10, H, [2, 5]], ['Podlej kwiatki', '🪴', 10, H, [1, 4]],
    ['Pomóż w zakupach', '🛒', 15, H, [6]], ['Pomoc w ogrodzie', '🌳', 20, H, [6]], ['Umyj samochód z rodzicem', '🚗', 20, H, [0]]],
  '🐾 Zwierzaki': [['Nakarm pieska', '🐶', 10, H, ALL], ['Wyprowadź psa', '🦮', 15, H, ALL], ['Nakarm kotka', '🐱', 10, H, ALL], ['Posprzątaj kuwetę', '🐾', 10, H, ALL],
    ['Nakarm rybki', '🐠', 5, H, ALL], ['Wyczyść klatkę / terrarium', '🐹', 15, H, [6]]],
  '💪 Zdrowie i dobre nawyki': [['Ruch na świeżym powietrzu', '🚴', 5, D, ALL], ['Wypij 5 szklanek wody', '💧', 3, D, ALL], ['Zjedz owoc lub warzywo', '🍎', 3, D, ALL],
    ['Dzień bez słodyczy', '🍭', 5, D, ALL], ['Dobry uczynek', '❤️', 10, H, ALL], ['Pomóż rodzeństwu', '🤝', 10, H, ALL]],
};
const TASK_FLAT = Object.values(TASK_CATALOG).flat();
// najpopularniejsze zajęcia dodatkowe: [nazwa, ikona, czas w min]
const ACT_CATALOG = [
  ['Piłka nożna', '⚽', 90], ['Basen', '🏊', 60], ['Angielski', '🇬🇧', 60], ['Taniec', '💃', 60], ['Karate / judo', '🥋', 60],
  ['Gimnastyka', '🤸', 60], ['Tenis', '🎾', 60], ['Koszykówka', '🏀', 60], ['Siatkówka', '🏐', 90], ['Szachy', '♟️', 60],
  ['Pianino', '🎹', 45], ['Gitara', '🎸', 45], ['Śpiew / chór', '🎤', 60], ['Plastyka', '🎨', 60], ['Robotyka / programowanie', '🤖', 60],
  ['Matematyka', '➗', 60], ['Niemiecki', '🇩🇪', 60], ['Jazda konna', '🐴', 60], ['Łyżwy', '⛸️', 60], ['Balet', '🩰', 60],
  ['Teatr', '🎭', 60], ['Wspinaczka', '🧗', 60], ['Harcerstwo', '⚜️', 120], ['Logopeda', '🗣️', 45],
];
function defaultActivities() {
  return []; // rodzic wybiera z listy popularnych zajęć
}
function defaultState() {
  return {
    version: 1,
    kids: [],
    currentKid: null,
    tasks: defaultTasks(),
    activities: defaultActivities(),
    settings: {
      pin: '1234',
      moneyMode: 'rate', // 'rate' | 'tiers'
      pointsPer: 10, moneyPer: 1, weeklyCap: 40,
      tiers: [{ min: 150, amount: 10 }, { min: 300, amount: 20 }, { min: 450, amount: 30 }],
      latePenalty: true, sound: true, notify: false,
      readyWindow: 60, // ile minut przed zajęciami można oznaczyć gotowość
    },
    log: {},     // log[YYYY-MM-DD][kidId][key] = { t, pts, late }
    adjust: [],  // { id, kid, date, pts, note }
    payouts: [], // { kid, week, points, amount, t }
    fired: {},   // fired[YYYY-MM-DD] = { "kid|key": true }
    sync: null,  // połączenie z rodziną (tylko na tym urządzeniu)
  };
}

/* ---------- state ---------- */
let S = load();
const ui = { tab: 'today', ptab: 'tasks', parent: false, pin: '', pinThen: null, lastDate: dkey(new Date()) };

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && s.version === 1) {
      const d = defaultState();
      return { ...d, ...s, settings: { ...d.settings, ...s.settings } };
    }
  } catch (e) { /* uszkodzone dane – start od nowa */ }
  return defaultState();
}
function save() {
  if (S.sync?.token) stampDirty();
  localStorage.setItem(KEY, JSON.stringify(S));
  if (S.sync?.token) scheduleSync();
}

const kidById = (id) => S.kids.find((k) => k.id === id);
const curKid = () => kidById(S.currentKid) || S.kids[0];
const applies = (item, kidId) => !item.kids || item.kids.length === 0 || item.kids.includes(kidId);
const byTime = (a, b) => (toMin(a.time) ?? 9999) - (toMin(b.time) ?? 9999);
const tasksFor = (kidId, date) => S.tasks.filter((t) => !t.proposed && t.days.includes(date.getDay()) && applies(t, kidId)).sort(byTime);
const actsFor = (kidId, date) => S.activities.filter((a) => a.days.includes(date.getDay()) && applies(a, kidId)).sort(byTime);
const recOf = (kidId, dk) => S.log[dk]?.[kidId] || {};
const ensureRec = (kidId, dk) => ((S.log[dk] ??= {})[kidId] ??= {});

/* ---------- points & money ---------- */
// Zadanie czekające na zatwierdzenie rodzica nie daje jeszcze punktów.
const ptsOf = (v) => (v?.status === 'pending' ? 0 : v?.pts || 0);
function dayPoints(kidId, dk) {
  let p = 0;
  for (const v of Object.values(recOf(kidId, dk))) p += ptsOf(v);
  for (const a of S.adjust) if (a.kid === kidId && a.date === dk) p += a.pts;
  return p;
}
function totalPoints(kidId) {
  let p = 0;
  for (const dk of Object.keys(S.log)) for (const v of Object.values(S.log[dk][kidId] || {})) p += ptsOf(v);
  for (const a of S.adjust) if (a.kid === kidId) p += a.pts;
  return Math.max(0, p);
}
function weekPoints(kidId, monday) {
  let p = 0;
  for (let i = 0; i < 7; i++) p += dayPoints(kidId, dkey(addDays(monday, i)));
  return Math.max(0, p);
}
function moneyFor(points) {
  const s = S.settings;
  if (s.moneyMode === 'tiers') {
    let m = 0;
    for (const t of s.tiers) if (points >= t.min) m = Math.max(m, t.amount);
    return m;
  }
  let m = Math.round((points / Math.max(1, s.pointsPer)) * s.moneyPer * 100) / 100;
  if (s.weeklyCap > 0) m = Math.min(m, s.weeklyCap);
  return m;
}
function dayStatus(kidId, date) {
  const today = dkey(new Date());
  const dk = dkey(date);
  if (dk > today) return 'future';
  const items = tasksFor(kidId, date).filter((t) => t.group === 'daily');
  if (!items.length) return 'none';
  const r = recOf(kidId, dk);
  const done = items.filter((t) => r[t.id]).length;
  return done === items.length ? 'full' : done > 0 ? 'partial' : 'empty';
}
/* Postęp dnia: wszystkie obowiązki (codzienne + domowe) i zaliczone zajęcia.
   Gotowość przed zajęciami daje punkty, ale nie blokuje ukończenia dnia. */
function dayProgress(kidId, date = new Date()) {
  const r = recOf(kidId, dkey(date));
  const tasks = tasksFor(kidId, date), acts = actsFor(kidId, date);
  const total = tasks.length + acts.length;
  const done = tasks.filter((t) => r[t.id]).length + acts.filter((a) => r[`a:${a.id}:d`]).length;
  const daily = tasks.filter((t) => t.group === 'daily');
  return { done, total, left: total - done, dailyDone: daily.length > 0 && daily.every((t) => r[t.id]) };
}
function streak(kidId) {
  const kid = kidById(kidId);
  let d = new Date(), s = 0;
  if (dayStatus(kidId, d) === 'full') s++;
  for (let i = 0; i < 400; i++) {
    d = addDays(d, -1);
    if (kid?.created && dkey(d) < kid.created) break;
    const st = dayStatus(kidId, d);
    if (st === 'none') continue;
    if (st === 'full') s++; else break;
  }
  return s;
}

/* ---------- mascot ---------- */
function mascot(mood = 'happy', size = 92) {
  const eyes = mood === 'party'
    ? `<path d="M28 52 Q36 42 44 52" stroke="#3C3C3C" stroke-width="4" fill="none" stroke-linecap="round"/>
       <path d="M56 52 Q64 42 72 52" stroke="#3C3C3C" stroke-width="4" fill="none" stroke-linecap="round"/>`
    : mood === 'sleepy'
      ? `<path d="M28 52 Q36 58 44 52" stroke="#3C3C3C" stroke-width="4" fill="none" stroke-linecap="round"/>
       <path d="M56 52 Q64 58 72 52" stroke="#3C3C3C" stroke-width="4" fill="none" stroke-linecap="round"/>`
      : `<circle cx="36" cy="50" r="10" fill="#fff"/><circle cx="64" cy="50" r="10" fill="#fff"/>
       <circle cx="38" cy="52" r="5.5" fill="#3C3C3C"/><circle cx="66" cy="52" r="5.5" fill="#3C3C3C"/>
       <circle cx="40" cy="49" r="2" fill="#fff"/><circle cx="68" cy="49" r="2" fill="#fff"/>`;
  const mouth = mood === 'party'
    ? `<path d="M38 64 Q50 84 62 64 Z" fill="#B5470B"/><path d="M43 70 Q50 76 57 70" fill="#FF7A7A"/>`
    : `<path d="M40 66 Q50 77 60 66" stroke="#6B3E00" stroke-width="4" fill="none" stroke-linecap="round"/>`;
  return `<svg class="mascot" width="${size}" height="${size}" viewBox="0 0 100 100" aria-hidden="true">
    <path d="M50 16 C46 4 34 4 32 9 C39 11 45 13 50 21" fill="#58CC02"/>
    <path d="M50 18 C56 5 70 7 70 12 C63 14 56 16 50 23" fill="#46A302"/>
    <ellipse cx="50" cy="92" rx="26" ry="5" fill="rgba(0,0,0,.08)"/>
    <ellipse cx="50" cy="56" rx="38" ry="35" fill="#FFC800"/>
    <ellipse cx="50" cy="66" rx="27" ry="22" fill="#FFDB4D"/>
    <ellipse cx="22" cy="60" rx="7" ry="12" fill="#FFC800" transform="rotate(${mood === 'party' ? -40 : 15} 22 60)"/>
    <ellipse cx="78" cy="60" rx="7" ry="12" fill="#FFC800" transform="rotate(${mood === 'party' ? 40 : -15} 78 60)"/>
    ${eyes}
    <ellipse cx="25" cy="63" rx="6" ry="3.5" fill="#FF8FA3" opacity=".7"/>
    <ellipse cx="75" cy="63" rx="6" ry="3.5" fill="#FF8FA3" opacity=".7"/>
    ${mouth}
  </svg>`;
}

/* ---------- views ---------- */
function topbar() {
  const k = curKid();
  const st = streak(k.id);
  const wp = weekPoints(k.id, mondayOf(new Date()));
  return `<header class="topbar">
    <button class="kid-btn" data-act="switchKid" aria-label="Zmień dziecko">
      <span class="avatar" style="background:${k.color}">${k.avatar}</span>
      <span class="kid-name">${esc(k.name)}</span>
      ${S.kids.length > 1 ? '<span class="muted">▾</span>' : ''}
    </button>
    <div class="stats">
      <span class="stat fire ${st ? '' : 'dim'}" id="st-fire" title="Seria dni">🔥${st}</span>
      <span class="stat star" id="st-star" title="Punkty w tym tygodniu">⭐${wp}</span>
      <span class="stat coin" id="st-coin" title="Kieszonkowe w tym tygodniu">💰${fmtMoney(moneyFor(wp)).replace(/\s?zł/, '')}</span>
    </div>
  </header>`;
}

function bottomNav() {
  const items = [['today', '🏠', 'Dziś'], ['week', '📅', 'Tydzień'], ['money', '💰', 'Kieszonkowe'], ['parent', ui.parent ? '🔓' : '🔒', 'Rodzic']];
  const waiting = S.sync?.role === 'kid' ? 0 : pendingList().length + S.tasks.filter((t) => t.proposed).length;
  return `<nav class="bottomnav"><div class="inner">${items.map(([id, ico, label]) =>
    `<button class="nav-btn ${ui.tab === id ? 'active' : ''}" data-act="tab" data-id="${id}"><span class="ico">${ico}${id === 'parent' && waiting ? `<b class="badge">${waiting}</b>` : ''}</span>${label}</button>`).join('')}</div></nav>`;
}

function greeting() {
  const h = new Date().getHours();
  if (h < 5) return 'Dobranoc';
  if (h < 11) return 'Dzień dobry';
  if (h < 18) return 'Cześć';
  return 'Dobry wieczór';
}

function nextUp(kidId) {
  const now = new Date(), m = nowMin(), dk = dkey(now), r = recOf(kidId, dk);
  const list = [];
  for (const t of tasksFor(kidId, now)) if (!r[t.id]) list.push({ at: toMin(t.time) ?? 1439, label: `${t.icon} ${t.title}`, when: t.time ? `do ${t.time}` : 'dziś' });
  for (const a of actsFor(kidId, now)) {
    const T = toMin(a.time);
    if (!r[`a:${a.id}:r`] && m < T) list.push({ at: T - 30, label: `${a.icon} ${a.name}`, when: `o ${a.time} – przygotuj się` });
    else if (!r[`a:${a.id}:d`]) list.push({ at: T + a.duration, label: `${a.icon} ${a.name}`, when: 'odhacz po zajęciach' });
  }
  list.sort((a, b) => a.at - b.at);
  return list;
}

function viewToday() {
  const kid = curKid();
  const now = new Date(), dk = dkey(now), r = recOf(kid.id, dk), m = nowMin();
  const tasks = tasksFor(kid.id, now), acts = actsFor(kid.id, now);
  const daily = tasks.filter((t) => t.group === 'daily'), home = tasks.filter((t) => t.group !== 'daily');
  const { done, total } = dayProgress(kid.id);
  const pct = total ? Math.round((done / total) * 100) : 100;
  const left = nextUp(kid.id);
  const allDailyDone = daily.length > 0 && daily.every((t) => r[t.id]);
  const tp = totalPoints(kid.id), level = Math.floor(tp / XP_PER_LEVEL) + 1, xp = tp % XP_PER_LEVEL;

  let title, msg, mood = 'happy';
  if (!left.length) { title = `Brawo, ${esc(kid.name)}! 🎉`; msg = 'Wszystko na dziś ogarnięte. Jesteś super!'; mood = 'party'; }
  else if (m >= 21 * 60) { title = `${greeting()}, ${esc(kid.name)}!`; msg = `Już późno! Zostało: ${left.length}. Najpierw: ${left[0].label}`; mood = 'sleepy'; }
  else {
    title = `${greeting()}, ${esc(kid.name)}!`;
    msg = `Do ogarnięcia: <b>${left.length}</b> ${plural(left.length, 'rzecz', 'rzeczy', 'rzeczy')}. Następne: <b>${esc(left[0].label)}</b> <span class="chip time">${esc(left[0].when)}</span>`;
    if (allDailyDone) mood = 'party';
  }

  return `
  <section class="hero">
    ${mascot(mood)}
    <div class="bubble"><h2>${title}</h2><p>${msg}</p></div>
  </section>

  <section class="card">
    <div class="progress-label"><span>Dzisiejszy postęp</span><b>${done}/${total}</b></div>
    <div class="progress"><span style="width:${pct}%"></span></div>
    <div style="height:14px"></div>
    ${weekStrip(kid.id)}
    <div style="height:12px"></div>
    <div class="progress-label"><span>🏅 Poziom ${level}</span><span>${xp}/${XP_PER_LEVEL} XP</span></div>
    <div class="progress blue"><span style="width:${(xp / XP_PER_LEVEL) * 100}%"></span></div>
  </section>

  ${acts.length ? `<h2 class="section-title">🏃 Zajęcia dziś <span class="count">${acts.length}</span></h2>
  <div class="list">${acts.map((a) => actCard(a, r, m)).join('')}</div>` : ''}

  <h2 class="section-title">✅ Codzienne <span class="count">${daily.filter((t) => r[t.id]).length}/${daily.length}</span></h2>
  <div class="list">${daily.length ? daily.map((t) => taskRow(t, r, m)).join('') : emptyBox('😎', 'Dziś brak codziennych obowiązków')}</div>

  <h2 class="section-title">🏠 Dodatkowe – więcej ⭐ <span class="count">${home.filter((t) => r[t.id]).length}/${home.length}</span></h2>
  <div class="list">${home.length ? home.map((t) => taskRow(t, r, m)).join('') : emptyBox('🎈', 'Dziś brak obowiązków domowych')}</div>
  ${proposalsBox(kid)}
  `;
}

function proposalsBox(kid) {
  const mine = S.tasks.filter((t) => t.proposed?.by === kid.id);
  const adult = S.sync?.role === 'parent';
  return `${mine.length ? `<h2 class="section-title">💡 Twoje propozycje <span class="count">${mine.length}</span></h2>
    <div class="list">${mine.map((t) => `<div class="item"><div class="i-ico">${ico(t)}</div><div class="grow"><div class="i-title">${esc(t.title)}</div>
      <div class="i-sub">⏳ czeka na zgodę rodzica</div></div></div>`).join('')}</div>` : ''}
    <button class="btn ghost block" style="margin-top:14px" data-act="${adult ? 'addTaskAdult' : 'proposeTask'}">${adult ? '➕ Dodaj zadanie' : '💡 Zaproponuj nowe zadanie'}</button>`;
}

function proposeSheet() {
  const kid = curKid(), today = new Date().getDay();
  openSheet(`<h2>💡 Twój pomysł na zadanie</h2>
    <p class="muted small">Wymyśl, co chcesz robić. Rodzic dostanie powiadomienie, ustali punkty i doda zadanie do Twojej listy.</p>
    <form data-form="propose">
      <div class="field"><label>Co chcesz robić?</label><input class="input" name="title" required maxlength="40" placeholder="np. Podlewam kwiatki" autocomplete="off"></div>
      ${iconPicker({ icon: '⭐' }, ['⭐', ...TASK_ICONS])}
      <div class="field"><span class="lbl">W które dni?</span>${dayChips([today])}</div>
      <div class="field"><label>Do której godziny? (nie musisz)</label><input class="input" type="time" name="time"></div>
      <div class="actions"><button class="btn" type="submit">Wyślij do rodzica 📨</button></div>
    </form>`);
}

function proposalCard() {
  const list = S.tasks.filter((t) => t.proposed);
  if (!list.length) return '';
  return `<section class="card" style="border-color:#FFC800;box-shadow:0 3px 0 #FFC800">
    <h3>💡 Propozycje zadań <span class="chip soon">${list.length}</span></h3>
    <div class="list" style="margin-top:10px">${list.map((t) => { const k = kidById(t.proposed.by); return `<div class="item">
      ${k ? `<span class="avatar" style="background:${k.color}">${k.avatar}</span>` : ''}
      <div class="grow"><div class="i-title">${ico(t)} ${esc(t.title)}</div>
      <div class="i-sub">${k ? esc(k.name) : 'Dziecko'} · ${daysText(t.days)}${t.time ? ' · do ' + t.time : ''}</div></div>
      <button class="icon-btn" data-act="propNo" data-id="${t.id}" title="Odrzuć">✖️</button>
      <button class="btn sm" data-act="editTask" data-id="${t.id}">Dodaj</button>
    </div>`; }).join('')}</div></section>`;
}

function emptyBox(ico, txt) { return `<div class="card empty"><div class="big">${ico}</div>${txt}</div>`; }

function weekStrip(kidId) {
  const mon = mondayOf(new Date()), today = dkey(new Date());
  return `<div class="week-strip">${[0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = addDays(mon, i), st = dayStatus(kidId, d), isToday = dkey(d) === today;
    const inner = st === 'full' ? '🔥' : st === 'partial' ? '½' : st === 'none' ? '·' : '';
    return `<div class="wday ${isToday ? 'today' : ''}"><div class="wdot ${st === 'none' ? 'empty' : st}">${inner}</div>${DAY_SHORT[d.getDay()]}</div>`;
  }).join('')}</div>`;
}

function taskRow(t, r, m) {
  const rec = r[t.id];
  const T = toMin(t.time);
  let chip = '';
  const pending = rec?.status === 'pending';
  if (pending) chip = `<span class="chip soon">⏳ czeka na rodzica · ${rec.pts} pkt</span>`;
  else if (rec) chip = rec.late ? `<span class="chip late">spóźnione · +${rec.pts}</span>` : `<span class="chip ok">+${rec.pts} pkt</span>`;
  else if (T != null) {
    if (m > T) chip = `<span class="chip late">⏰ po ${t.time}${S.settings.latePenalty ? ' · ½ pkt' : ''}</span>`;
    else if (T - m <= 30) chip = `<span class="chip soon">⏳ za ${T - m} min</span>`;
    else chip = `<span class="chip time">do ${t.time}</span>`;
  }
  return `<div class="task ${t.group !== 'daily' ? 'home' : ''} ${rec ? 'done' : ''} ${pending ? 'pending' : ''}" data-act="toggleTask" data-id="${t.id}" role="button" aria-pressed="${!!rec}">
    <div class="t-ico">${ico(t)}</div>
    <div class="grow">
      <div class="t-title">${esc(t.title)}</div>
      <div class="t-meta">${chip}${rec ? '' : `<span class="chip pts">⭐ ${t.points}</span>`}${!rec && t.approve ? '<span class="chip">👀 sprawdza rodzic</span>' : ''}</div>
    </div>
    <div class="check">${pending ? '⏳' : '✓'}</div>
  </div>`;
}

function actCard(a, r, m) {
  const T = toMin(a.time), end = T + a.duration, open = T - S.settings.readyWindow;
  const ready = r[`a:${a.id}:r`], done = r[`a:${a.id}:d`];
  let badge;
  if (done) badge = '✅ zaliczone';
  else if (m < T) badge = T - m <= 90 ? `za ${T - m} min` : `${a.time}`;
  else if (m < end) badge = '▶ trwa teraz';
  else badge = 'po zajęciach';

  let readyBtn;
  if (ready) readyBtn = `<button class="btn done" data-act="actReady" data-id="${a.id}">✓ Gotowe!<small>+${ready.pts} pkt</small></button>`;
  else if (m < open) readyBtn = `<button class="btn" disabled>🎒 Gotowość<small>od ${fmtMin(open)}</small></button>`;
  else if (m < T) readyBtn = `<button class="btn orange ${T - m <= 30 ? 'pulse' : ''}" data-act="actReady" data-id="${a.id}">🎒 Spakowane, gotowe!<small>+${a.readyPts} pkt</small></button>`;
  else readyBtn = `<button class="btn" disabled>🎒 Gotowość<small>przegapiona</small></button>`;

  let doneBtn;
  if (done) doneBtn = `<button class="btn done" data-act="actDone" data-id="${a.id}">✓ Zaliczone!<small>+${done.pts} pkt</small></button>`;
  else if (m < T) doneBtn = `<button class="btn" disabled>✅ Odhacz zajęcia<small>od ${a.time}</small></button>`;
  else doneBtn = `<button class="btn blue ${m >= end ? 'pulse' : ''}" data-act="actDone" data-id="${a.id}">✅ Byłem/am!<small>+${a.donePts} pkt</small></button>`;

  return `<div class="act">
    <div class="act-head" style="--ac:${a.color}">
      <div class="a-ico">${ico(a)}</div>
      <div><h3>${esc(a.name)}</h3><div class="a-time">${a.time}–${fmtMin(end)}</div></div>
      <span class="a-badge">${badge}</span>
    </div>
    <div class="act-body">
      <div><div class="act-step">1 · Przed</div>${readyBtn}</div>
      <div><div class="act-step">2 · Po</div>${doneBtn}</div>
    </div>
  </div>`;
}

function viewWeek() {
  const kid = curKid(), mon = mondayOf(new Date()), today = dkey(new Date());
  return `<h2 class="section-title">📅 Mój tydzień</h2>
  <p class="muted small" style="margin:0 2px">Zajęcia i obowiązki od poniedziałku do niedzieli.</p>
  ${[0, 1, 2, 3, 4, 5, 6].map((i) => {
    const d = addDays(mon, i), dk = dkey(d), r = recOf(kid.id, dk);
    const tasks = tasksFor(kid.id, d), acts = actsFor(kid.id, d), st = dayStatus(kid.id, d);
    const pts = dayPoints(kid.id, dk);
    const badge = st === 'full' ? '<span class="chip ok">🔥 ogarnięte</span>' : st === 'future' ? '' : st === 'partial' ? '<span class="chip soon">½ częściowo</span>' : st === 'empty' ? '<span class="chip late">nieogarnięte</span>' : '';
    return `<section class="card daycard ${dk === today ? 'today' : ''}">
      <div class="dh"><h3>${DAY_LONG[d.getDay()]}</h3><span class="muted small">${fmtDate(d)}</span>
        <span style="margin-left:auto;display:flex;gap:4px">${badge}${pts ? `<span class="chip pts">⭐ ${pts}</span>` : ''}</span></div>
      ${acts.length ? `<div class="mini-acts">${acts.map((a) => `<div class="mini-act" style="background:${a.color}">${ico(a)} <b>${esc(a.name)}</b>
        ${r[`a:${a.id}:d`] ? '✅' : ''}<span class="tm">${a.time}–${fmtMin(toMin(a.time) + a.duration)}</span></div>`).join('')}</div>` : '<div class="muted small">Brak zajęć dodatkowych 🎈</div>'}
      <div class="task-icons">${tasks.map((t) => `<span class="${r[t.id] ? 'ok' : ''}" title="${esc(t.title)}${t.time ? ' · ' + t.time : ''}">${ico(t)}</span>`).join('')}</div>
    </section>`;
  }).join('')}`;
}

function viewMoney() {
  const kid = curKid(), mon = mondayOf(new Date()), today = dkey(new Date());
  const wp = weekPoints(kid.id, mon), amount = moneyFor(wp), s = S.settings;
  const dayPts = [0, 1, 2, 3, 4, 5, 6].map((i) => Math.max(0, dayPoints(kid.id, dkey(addDays(mon, i)))));
  const max = Math.max(30, ...dayPts);

  let progressBox;
  if (s.moneyMode === 'tiers') {
    const tiers = [...s.tiers].sort((a, b) => a.min - b.min);
    const next = tiers.find((t) => wp < t.min);
    progressBox = `<div class="progress-label"><span>${next ? `Do progu ${fmtMoney(next.amount)}` : 'Najwyższy próg osiągnięty! 🏆'}</span><b>${next ? `${next.min - wp} pkt` : ''}</b></div>
      <div class="progress yellow"><span style="width:${next ? Math.min(100, (wp / next.min) * 100) : 100}%"></span></div>
      <div style="height:12px"></div>
      <div class="tier-list">${tiers.map((t) => `<div class="tier ${wp >= t.min ? 'reached' : ''}"><span>${wp >= t.min ? '✅' : '🎯'} od ${t.min} pkt</span><b>${fmtMoney(t.amount)}</b></div>`).join('')}</div>`;
  } else {
    const capPts = s.weeklyCap > 0 ? Math.ceil((s.weeklyCap / s.moneyPer) * s.pointsPer) : null;
    progressBox = `<div class="progress-label"><span>${s.pointsPer} pkt = ${fmtMoney(s.moneyPer)}</span><b>${capPts ? `max ${fmtMoney(s.weeklyCap)}` : ''}</b></div>
      ${capPts ? `<div class="progress yellow"><span style="width:${Math.min(100, (wp / capPts) * 100)}%"></span></div>
      <p class="muted small" style="margin:8px 0 0">${wp >= capPts ? 'Maksimum osiągnięte! 🏆' : `Jeszcze ${capPts - wp} pkt do maksimum`}</p>` : ''}`;
  }

  const history = [];
  for (let w = 1; w <= 6; w++) {
    const m = addDays(mon, -7 * w), wk = dkey(m), pts = weekPoints(kid.id, m);
    const paid = S.payouts.find((p) => p.kid === kid.id && p.week === wk);
    if (!pts && !paid) continue;
    history.push(`<div class="item"><div class="i-ico">${paid ? '✅' : '🪙'}</div><div class="grow">
      <div class="i-title">${fmtDate(m)} – ${fmtDate(addDays(m, 6))}</div><div class="i-sub">⭐ ${pts} pkt</div></div>
      <div style="text-align:right"><b>${fmtMoney(paid ? paid.amount : moneyFor(pts))}</b><div class="i-sub">${paid ? 'wypłacone' : 'do wypłaty'}</div></div>
      ${paid ? '' : `<button class="btn sm" data-act="payout" data-week="${wk}">Wypłać</button>`}</div>`);
  }
  const curPaid = S.payouts.find((p) => p.kid === kid.id && p.week === dkey(mon));
  const adj = S.adjust.filter((a) => a.kid === kid.id && a.date >= dkey(mon)).slice(-5).reverse();

  return `<section class="card money-hero">
    <div class="muted small">KIESZONKOWE W TYM TYGODNIU</div>
    <div class="amount">${fmtMoney(curPaid ? curPaid.amount : amount)}</div>
    <div class="pts">⭐ ${wp} pkt · ${fmtDate(mon)}–${fmtDate(addDays(mon, 6))} ${curPaid ? '· ✅ wypłacone' : ''}</div>
    <div style="height:14px"></div>
    <div style="text-align:left">${progressBox}</div>
  </section>

  <section class="card">
    <h3>📊 Punkty dzień po dniu</h3>
    <div class="bars">${dayPts.map((p, i) => {
      const d = addDays(mon, i);
      return `<div class="bar ${dkey(d) === today ? 'today' : ''}"><span class="v">${p || ''}</span><div class="b" style="height:${(p / max) * 100}%"></div>${DAY_SHORT[d.getDay()]}</div>`;
    }).join('')}</div>
  </section>

  ${adj.length ? `<section class="card"><h3>🎁 Bonusy od rodzica</h3><div class="list" style="margin-top:10px">${adj.map((a) =>
    `<div class="item"><div class="i-ico">${a.pts >= 0 ? '🎁' : '⚠️'}</div><div class="grow"><div class="i-title">${esc(a.note || (a.pts >= 0 ? 'Bonus' : 'Korekta'))}</div><div class="i-sub">${fmtDate(fromKey(a.date))}</div></div><b>${a.pts > 0 ? '+' : ''}${a.pts}</b></div>`).join('')}</div></section>` : ''}

  <section class="card">
    <h3>🗓️ Poprzednie tygodnie</h3>
    <div class="list" style="margin-top:10px">${history.length ? history.join('') : '<div class="muted small">Tu pojawi się historia kieszonkowego.</div>'}</div>
    ${!curPaid ? `<div style="height:10px"></div><button class="btn ghost block" data-act="payout" data-week="${dkey(mon)}">💸 Wypłać ten tydzień (rodzic)</button>` : ''}
  </section>`;
}

/* ---------- parent ---------- */
function viewParent() {
  if (!ui.parent) return pinScreen('Strefa rodzica', 'Wpisz PIN, aby zarządzać obowiązkami i kieszonkowym');
  const tabs = [['tasks', '✅ Obowiązki'], ['acts', '🏃 Zajęcia'], ['kids', '👧 Dzieci'], ['family', '📱 Rodzina'], ['money', '💰 Kieszonkowe'], ['settings', '⚙️ Ustawienia']];
  const body = { tasks: pTasks, acts: pActs, kids: pKids, family: pFamily, money: pMoney, settings: pSettings }[ui.ptab]();
  return `<div class="row"><h2 class="section-title grow" style="margin:0">👨‍👩‍👧 Panel rodzica</h2>
    <button class="btn ghost sm" data-act="lock">🔒 Zablokuj</button></div>
  ${pendingCard()}${proposalCard()}
  <div class="tabs">${tabs.map(([id, l]) => `<button class="tab ${ui.ptab === id ? 'active' : ''}" data-act="ptab" data-id="${id}">${l}</button>`).join('')}</div>
  ${body}`;
}

function pinScreen(title, sub) {
  return `<div class="pin-wrap">
    ${mascot('happy', 80)}
    <h2>${title}</h2><p class="muted small" style="margin:-8px 0 0;text-align:center">${sub}</p>
    <div class="pin-dots" id="pin-dots">${[0, 1, 2, 3].map((i) => `<span class="${i < ui.pin.length ? 'on' : ''}"></span>`).join('')}</div>
    <div class="pinpad">${[1, 2, 3, 4, 5, 6, 7, 8, 9, 'C', 0, '⌫'].map((k) => `<button data-act="pin" data-k="${k}">${k}</button>`).join('')}</div>
    ${S.settings.pin === '1234' ? '<p class="muted small">Domyślny PIN: 1234 (zmień go w ustawieniach)</p>' : ''}
  </div>`;
}

function kidsText(item) {
  if (!item.kids || !item.kids.length || S.kids.length < 2) return '';
  return ' · ' + item.kids.map((id) => kidById(id)?.avatar || '').join('');
}

function pTasks() {
  const groups = [['daily', '✅ Podstawowe (codzienne)'], ['home', '🏠 Dodatkowe (domowe)']];
  return groups.map(([g, label]) => {
    const list = S.tasks.filter((t) => t.group === g && !t.proposed).sort(byTime);
    return `<h3 class="section-title">${label} <span class="count">${list.length}</span></h3>
    <div class="list">${list.map((t) => `<div class="item">
      <div class="i-ico">${ico(t)}</div>
      <div class="grow"><div class="i-title">${esc(t.title)}</div>
      <div class="i-sub">${daysText(t.days)}${t.time ? ' · do ' + t.time : ''} · ⭐ ${t.points}${kidsText(t)}</div></div>
      <button class="icon-btn" data-act="editTask" data-id="${t.id}" aria-label="Edytuj">✏️</button></div>`).join('')}</div>`;
  }).join('') + `<button class="btn block" data-act="taskCatalog">➕ Dodaj obowiązek</button>`;
}

function pActs() {
  const list = [...S.activities].sort(byTime);
  return `<p class="muted small" style="margin:0 2px">Dziecko dostaje przypomnienie 30 min przed zajęciami, oznacza gotowość (okno: ${S.settings.readyWindow} min przed startem), a po zajęciach je odhacza.</p>
  <div class="list">${list.map((a) => `<div class="item">
    <div class="i-ico" style="background:${a.color};border-radius:12px;height:40px;display:grid;place-items:center">${ico(a)}</div>
    <div class="grow"><div class="i-title">${esc(a.name)}</div>
    <div class="i-sub">${daysText(a.days)} · ${a.time} (${a.duration} min) · ⭐ ${a.readyPts}+${a.donePts}${kidsText(a)}</div></div>
    <button class="icon-btn" data-act="editAct" data-id="${a.id}" aria-label="Edytuj">✏️</button></div>`).join('')}</div>
  ${list.length ? '' : emptyBox('🏃', 'Nie ma jeszcze zajęć. Dodaj te, na które chodzą dzieci – przypomnimy o nich 30 min wcześniej.')}
  <button class="btn block" data-act="actCatalog">➕ Dodaj zajęcia</button>`;
}

function pKids() {
  const now = new Date(), mon = mondayOf(now);
  return `<div class="list">${S.kids.map((k) => {
    const { done, total } = dayProgress(k.id);
    const wp = weekPoints(k.id, mon);
    return `<div class="card">
      <div class="row"><span class="avatar lg" style="background:${k.color}">${k.avatar}</span>
      <div class="grow"><h3>${esc(k.name)}</h3><div class="muted small">Dziś: ${done}/${total} · 🔥 ${streak(k.id)} · ⭐ ${wp} pkt (${fmtMoney(moneyFor(wp))})</div></div>
      <button class="icon-btn" data-act="editKid" data-id="${k.id}">✏️</button></div>
      <div style="height:10px"></div>
      <div class="progress"><span style="width:${total ? (done / total) * 100 : 100}%"></span></div>
      <div style="height:12px"></div>
      <div class="grid2"><button class="btn sm orange" data-act="bonus" data-id="${k.id}">🎁 Bonus / korekta</button>
      <button class="btn sm blue" data-act="viewAs" data-id="${k.id}">👀 Widok dziecka</button></div>
    </div>`;
  }).join('')}</div>
  <button class="btn block" data-act="editKid" data-id="">➕ Dodaj dziecko</button>`;
}

function pMoney() {
  const s = S.settings, mon = mondayOf(new Date());
  return `<section class="card">
    <h3>Zasady kieszonkowego</h3><div style="height:10px"></div>
    <div class="chips">
      <label class="chk"><input type="radio" name="mm" value="rate" data-act="moneyMode" ${s.moneyMode === 'rate' ? 'checked' : ''}><span>💱 Stawka za punkty</span></label>
      <label class="chk"><input type="radio" name="mm" value="tiers" data-act="moneyMode" ${s.moneyMode === 'tiers' ? 'checked' : ''}><span>🪜 Progi punktowe</span></label>
    </div><div style="height:14px"></div>
    ${s.moneyMode === 'rate' ? `
      <div class="grid3">
        <div class="field"><label>Punkty</label><input class="input" type="number" min="1" data-set="pointsPer" value="${s.pointsPer}"></div>
        <div class="field"><label>= zł</label><input class="input" type="number" min="0" step="0.5" data-set="moneyPer" value="${s.moneyPer}"></div>
        <div class="field"><label>Max / tydz.</label><input class="input" type="number" min="0" step="1" data-set="weeklyCap" value="${s.weeklyCap}"></div>
      </div>
      <p class="muted small" style="margin:0">Np. 10 pkt = 1 zł, maksymalnie 40 zł tygodniowo (0 = bez limitu).</p>` : `
      <div class="list">${s.tiers.map((t, i) => `<div class="grid3" style="align-items:end">
        <div class="field" style="margin:0"><label>od pkt</label><input class="input" type="number" min="0" data-tier="${i}" data-k="min" value="${t.min}"></div>
        <div class="field" style="margin:0"><label>kwota zł</label><input class="input" type="number" min="0" step="0.5" data-tier="${i}" data-k="amount" value="${t.amount}"></div>
        <button class="btn ghost danger sm" data-act="delTier" data-i="${i}" style="height:48px">Usuń</button></div>`).join('')}</div>
      <div style="height:10px"></div><button class="btn ghost sm" data-act="addTier">➕ Dodaj próg</button>`}
  </section>
  <section class="card">
    <h3>Ten tydzień (${fmtDate(mon)}–${fmtDate(addDays(mon, 6))})</h3>
    <div class="list" style="margin-top:10px">${S.kids.map((k) => {
      const wp = weekPoints(k.id, mon), paid = S.payouts.find((p) => p.kid === k.id && p.week === dkey(mon));
      return `<div class="item"><span class="avatar" style="background:${k.color}">${k.avatar}</span>
        <div class="grow"><div class="i-title">${esc(k.name)}</div><div class="i-sub">⭐ ${wp} pkt</div></div>
        <b>${fmtMoney(paid ? paid.amount : moneyFor(wp))}</b>
        ${paid ? '<span class="chip ok">✅ wypłacone</span>' : `<button class="btn sm" data-act="payout" data-week="${dkey(mon)}" data-kid="${k.id}">Wypłać</button>`}</div>`;
    }).join('')}</div>
  </section>`;
}

function pSettings() {
  const s = S.settings;
  const perm = 'Notification' in window ? Notification.permission : 'unsupported';
  return `<section class="card">
    <h3>🔔 Przypomnienia</h3>
    <p class="muted small">Powiadomienia działają, gdy aplikacja jest otwarta lub zainstalowana i uruchomiona w tle. Obowiązki: 15 min przed terminem. Zajęcia: 30 min przed (gotowość) i po zakończeniu.</p>
    <div class="switch"><span>Powiadomienia systemowe<br><span class="muted small">Status: ${{ granted: '✅ włączone', denied: '⛔ zablokowane w przeglądarce', default: 'nie włączone', unsupported: 'nieobsługiwane' }[perm]}</span></span>
      <button class="btn sm blue" data-act="enableNotif">${perm === 'granted' ? 'Testuj' : 'Włącz'}</button></div>
    <div class="switch"><span>Dźwięki</span><label class="toggle"><input type="checkbox" data-toggle="sound" ${s.sound ? 'checked' : ''}><span></span></label></div>
    <div class="switch"><span>Połowa punktów po terminie<br><span class="muted small">np. telefon odłożony po 20:00</span></span><label class="toggle"><input type="checkbox" data-toggle="latePenalty" ${s.latePenalty ? 'checked' : ''}><span></span></label></div>
    <div class="switch"><span>Gotowość na zajęcia – ile min wcześniej</span><input class="input" style="width:90px" type="number" min="10" max="240" data-set="readyWindow" value="${s.readyWindow}"></div>
  </section>
  <section class="card">
    <h3>🔐 PIN rodzica</h3><div style="height:10px"></div>
    <div class="row"><input class="input grow" id="newpin" inputmode="numeric" maxlength="4" placeholder="Nowy 4-cyfrowy PIN">
    <button class="btn sm" data-act="setPin">Zapisz</button></div>
  </section>
  <section class="card">
    <h3>💾 Dane</h3><p class="muted small">${S.sync?.token ? 'Dane rodziny są synchronizowane między telefonami. Kopia zapasowa przyda się na wszelki wypadek.' : 'Dane są tylko na tym urządzeniu. Zrób kopię, aby przenieść je na inny telefon.'}</p>
    <div class="grid2"><button class="btn sm blue" data-act="exportData">⬇️ Eksport</button>
    <label class="btn sm purple" style="cursor:pointer">⬆️ Import<input type="file" accept="application/json" id="importFile" hidden></label></div>
    <div style="height:10px"></div>
    <button class="btn sm ghost danger block" data-act="resetAll">🗑️ Wyczyść wszystko</button>
  </section>`;
}

/* ---------- onboarding ---------- */
let obAvatar = AVATARS[0], obColor = COLORS[0];
function viewOnboarding() {
  const back = '<button type="button" class="btn ghost sm" data-act="obBack" style="align-self:flex-start">← Wróć</button>';
  if (ui.ob === 'parent') {
    return `<div class="onboard">
    ${back}
    ${mascot('happy', 100)}
    <h2 style="margin:0">Zakładamy rodzinę 👨‍👩‍👧</h2>
    <form class="card" data-form="obParent">
      <div class="field"><span class="lbl">Twoje dzieci (dotknij zwierzaka, żeby go zmienić)</span>
        <div id="ob-kids">${obKidRow(0)}</div>
        <button type="button" class="btn ghost sm block" data-act="obAddKid">➕ Dodaj kolejne dziecko</button></div>
      <div class="field"><span class="lbl">Macie zwierzaki? (dodamy zadania z karmieniem)</span><div class="chips">
        <label class="chk"><input type="checkbox" name="pets" value="dog"><span>🐶 Pies</span></label>
        <label class="chk"><input type="checkbox" name="pets" value="cat"><span>🐱 Kot</span></label></div></div>
      <div class="field"><label>Kim jesteś dla dzieci?</label>
        <div class="chips" style="margin-bottom:8px">${CAREGIVERS.slice(0, 4).map(([e, n]) => `<button type="button" class="btn sm ghost" data-act="obWho" data-v="${n}">${e} ${n}</button>`).join('')}</div>
        <input class="input" name="who" maxlength="24" placeholder="np. Mama" autocomplete="off"></div>
      <div class="field"><label>Ustaw PIN rodzica (4 cyfry)</label>
        <input class="input" name="pin" required inputmode="numeric" pattern="[0-9]{4}" maxlength="4" placeholder="np. 4821" autocomplete="off" style="font-size:22px;letter-spacing:6px;text-align:center">
        <p class="muted small" style="margin:6px 0 0">PIN chroni panel rodzica – dzieci nie dodadzą sobie punktów. Taki sam PIN obowiązuje na wszystkich telefonach rodziny.</p></div>
      <button class="btn block" type="submit">Załóż rodzinę 🚀</button>
    </form>
  </div>`;
  }
  if (ui.ob === 'solo') {
    return `<div class="onboard">
    ${back}
    ${mascot('party', 110)}
    <form class="card" data-form="onboard">
      <div class="field"><label>Jak masz na imię?</label><input class="input" name="name" required maxlength="20" placeholder="np. Zosia" autocomplete="off"></div>
      <div class="field"><span class="lbl">Wybierz swojego zwierzaka</span>
        <div class="emoji-pick">${AVATARS.map((a) => `<button type="button" class="${a === obAvatar ? 'sel' : ''}" data-act="obAvatar" data-v="${a}">${a}</button>`).join('')}</div></div>
      <div class="field"><span class="lbl">Ulubiony kolor</span>
        <div class="color-pick">${COLORS.map((c) => `<button type="button" class="${c === obColor ? 'sel' : ''}" style="background:${c}" data-act="obColor" data-v="${c}"></button>`).join('')}</div></div>
      <button class="btn block" type="submit">Zaczynamy! 🚀</button>
      <p class="muted small" style="text-align:center;margin:12px 0 0">Rodzic może później dodać rodzeństwo i zmienić plan (PIN: 1234).</p>
    </form>
  </div>`;
  }
  return `<div class="onboard">
    ${mascot('party', 130)}
    <h1>OGI</h1>
    <p class="muted" style="margin:-8px 0 0;max-width:340px">Cześć! Jestem <b>OGI</b> 🌱 Pomogę ogarnąć dzień: lekcje, zajęcia i obowiązki. Za odhaczone rzeczy są punkty, a punkty = kieszonkowe! 💰</p>
    <div class="card" style="display:flex;flex-direction:column;gap:12px">
      ${SYNC_AVAILABLE ? `<button type="button" class="btn blue block ob-kid-btn" data-act="famJoin" data-who="kid"><span style="font-size:34px">🧒</span><span>Jestem dzieckiem<br><small>mam kod od mamy, taty lub opiekuna</small></span></button>` : ''}
      <button type="button" class="btn block" data-act="obParent">👨‍👩‍👧 Jestem rodzicem – zakładam rodzinę</button>
      ${SYNC_AVAILABLE ? '<button type="button" class="btn ghost block" data-act="famJoin" data-who="parent">👵 Jestem drugim rodzicem lub opiekunem – mam kod</button>' : ''}
      <button type="button" class="link-btn" data-act="obSolo">albo używaj OGI tylko na tym telefonie, bez rodziny</button>
    </div>
  </div>`;
}
function obKidRow(i) {
  return `<div class="row ob-kid" style="margin-bottom:8px">
    <button type="button" class="ob-ava" data-act="obCycle" style="background:${COLORS[i % COLORS.length]}">${AVATARS[i % AVATARS.length]}</button>
    <input class="input grow" name="kid" ${i === 0 ? 'required' : ''} maxlength="20" placeholder="Imię dziecka" autocomplete="off"></div>`;
}

/* ---------- render ---------- */
function render() {
  const app = $('#app');
  if (!S.kids.length) { app.innerHTML = viewOnboarding(); return; }
  if (!kidById(S.currentKid)) S.currentKid = S.kids[0].id;
  const views = { today: viewToday, week: viewWeek, money: viewMoney, parent: viewParent };
  app.innerHTML = topbar() + `<main class="view">${views[ui.tab]()}</main>` + bottomNav();
}

/* ---------- sheet ---------- */
function openSheet(html) { $('#sheet').innerHTML = html; $('#sheet-wrap').hidden = false; }
function closeSheet() { $('#sheet-wrap').hidden = true; $('#sheet').innerHTML = ''; if (ui.needRender) { ui.needRender = false; render(); } }

function dayChips(sel) {
  return `<div class="chips">${WEEK_ORDER.map((d) => `<label class="chk"><input type="checkbox" name="days" value="${d}" ${sel.includes(d) ? 'checked' : ''}><span>${DAY_SHORT[d]}</span></label>`).join('')}</div>`;
}
function kidChips(sel) {
  if (S.kids.length < 2) return '';
  return `<div class="field"><span class="lbl">Dla kogo (brak zaznaczenia = wszyscy)</span><div class="chips">${S.kids.map((k) =>
    `<label class="chk"><input type="checkbox" name="kids" value="${k.id}" ${sel && sel.includes(k.id) ? 'checked' : ''}><span>${k.avatar} ${esc(k.name)}</span></label>`).join('')}</div></div>`;
}
function emojiRow(list, cur, name) {
  return `<input type="hidden" name="${name}" value="${esc(cur)}"><div class="emoji-pick">${list.map((e) =>
    `<button type="button" class="${e === cur ? 'sel' : ''}" data-act="pickEmoji" data-name="${name}" data-v="${e}">${e}</button>`).join('')}</div>`;
}

function iconPicker(x, base) {
  const img = validImg(x.img) ? x.img : '';
  const list = base.includes(x.icon) ? base : [x.icon, ...base];
  const btn = (e) => `<button type="button" class="${!img && e === x.icon ? 'sel' : ''}" data-act="pickEmoji" data-name="icon" data-v="${e}">${e}</button>`;
  return `<div class="field"><span class="lbl">Ikona</span>
    <input type="hidden" name="icon" value="${esc(x.icon)}"><input type="hidden" name="img" value="${img}">
    <div class="emoji-pick icon-pick">${list.map(btn).join('')}
      <button type="button" class="upload ${img ? 'sel' : ''}" data-act="iconUpload" title="Własna ikonka">${img ? `<img class="ico-img" src="${img}" alt="">` : '📷'}</button></div>
    <details class="icon-lib"><summary>📚 Więcej ikon</summary>
      ${Object.entries(ICON_LIB).map(([cat, arr]) => `<div class="lbl small" style="margin:10px 0 4px">${cat}</div><div class="emoji-pick">${arr.map(btn).join('')}</div>`).join('')}
    </details>
    <input type="file" accept="image/*" data-icon-file hidden>
    <p class="muted small" style="margin:6px 0 0">📷 = Twoja własna ikonka (zdjęcie lub obrazek). Zapisujemy ją jako malutki obrazek ~5 KB.</p></div>`;
}

// zmniejsza wybrany obrazek do 96×96 (kadr ze środka) – kilka KB, mieści się w synchronizacji
function shrinkImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file), im = new Image();
    im.onload = () => {
      URL.revokeObjectURL(url);
      const S2 = 96, c = document.createElement('canvas'); c.width = c.height = S2;
      const side = Math.min(im.width, im.height), g = c.getContext('2d');
      g.drawImage(im, (im.width - side) / 2, (im.height - side) / 2, side, side, 0, 0, S2, S2);
      let out = '';
      for (const q of [0.85, 0.7, 0.55, 0.4]) {
        out = c.toDataURL('image/webp', q);
        if (!out.startsWith('data:image/webp')) out = c.toDataURL('image/jpeg', q);
        if (out.length < 12000) break;
      }
      validImg(out) ? resolve(out) : reject(new Error('Obrazek jest za duży albo w nieznanym formacie.'));
    };
    im.onerror = () => { URL.revokeObjectURL(url); reject(new Error('Nie udało się odczytać obrazka.')); };
    im.src = url;
  });
}

// wagi punktowe do wyboru; podpowiedź zależy od rodzaju zadania
const PTS_LEVELS = [[3, 'mała'], [5, 'średnia'], [10, 'duża'], [15, 'bardzo duża'], [20, 'ekstra']];
const PTS_DEFAULT = { daily: 3, home: 10 };
function typeAndPoints(t, fresh) {
  const g = fresh ? '' : t.group, pts = fresh ? '' : t.points;
  return `<div class="field"><span class="lbl">1. Rodzaj zadania</span><div class="type-pick">
      <label><input type="radio" name="group" value="daily" data-act="taskType" required ${g === 'daily' ? 'checked' : ''}><span><b>✅ Podstawowe</b><small>codzienna rutyna (łóżko, lekcje, zęby) · liczy się do serii 🔥 · zwykle 3–5 pkt</small></span></label>
      <label><input type="radio" name="group" value="home" data-act="taskType" required ${g === 'home' ? 'checked' : ''}><span><b>🏠 Dodatkowe</b><small>pomoc w domu, większy wysiłek · zwykle 10–20 pkt</small></span></label></div></div>
    <div class="field"><span class="lbl">2. Waga punktowa</span><div class="chips pts-pick">
      ${PTS_LEVELS.map(([v, n]) => `<label class="chk"><input type="radio" name="ptsPick" value="${v}" data-act="ptsPick" ${+pts === v ? 'checked' : ''}><span>⭐ ${v} <small>${n}</small></span></label>`).join('')}</div>
      <div class="row" style="margin-top:8px"><span class="small muted">albo własna liczba:</span><input class="input" style="max-width:110px" type="number" name="points" data-act="ptsManual" min="1" max="200" required value="${pts}" placeholder="pkt"></div>
      </div>`;
}

function taskCatalogSheet() {
  const have = new Set(S.tasks.filter((t) => !t.proposed).map((t) => t.title.toLowerCase()));
  let i = 0;
  openSheet(`<h2>➕ Jaki obowiązek?</h2>
    <p class="muted small">Wybierz z listy – potem ustawisz rodzaj, punkty i dni. ✓ = już jest na liście.</p>
    <button type="button" class="btn ghost block" data-act="taskPreset" data-i="-1">✏️ Własny obowiązek</button>
    ${Object.entries(TASK_CATALOG).map(([cat, arr]) => `<h3 class="section-title" style="margin:16px 0 6px">${cat}</h3>
      <div class="act-catalog">${arr.map(([n, ic, pts, g]) => { const idx = i++, on = have.has(n.toLowerCase()); return `<button type="button" data-act="taskPreset" data-i="${idx}" class="${on ? 'have' : ''}">
        <span>${ic}</span><div>${n}<small>${g === D ? 'podstawowe' : 'dodatkowe'} · ⭐ ${pts}${on ? ' · ✓' : ''}</small></div></button>`; }).join('')}</div>`).join('')}`);
}

function editTaskSheet(id, preset) {
  const t = S.tasks.find((x) => x.id === id) || { id: '', title: '', icon: '⭐', points: 10, days: [...WD], time: '', group: 'home', kids: null, ...preset };
  const pk = t.proposed && kidById(t.proposed.by);
  openSheet(`<h2>${t.proposed ? `💡 Propozycja: ${esc(pk?.name || 'dziecko')}` : t.id ? 'Edytuj obowiązek' : 'Nowy obowiązek'}</h2>
  ${t.proposed ? '<p class="muted small">Popraw, jeśli trzeba, ustaw punkty i kliknij „Dodaj zadanie”. Dziecko dostanie powiadomienie.</p>' : ''}
  <form data-form="task" data-id="${t.id}">
    <div class="field"><label>Nazwa</label><input class="input" name="title" required maxlength="40" value="${esc(t.title)}" placeholder="np. Podlej kwiatki"></div>
    ${iconPicker(t, TASK_ICONS)}
    ${typeAndPoints(t, (!t.id && !preset) || t.proposed)}
    <div class="field"><label>Termin (do godz.) – nie musisz</label><input class="input" type="time" name="time" value="${t.time || ''}"></div>
    <div class="field"><span class="lbl">Dni tygodnia</span>${dayChips(t.days)}</div>
    <div class="switch"><span>👀 Wymaga zatwierdzenia rodzica<br><span class="muted small">punkty dopiero po Twoim „OK”</span></span>
      <label class="toggle"><input type="checkbox" name="approve" ${t.approve ? 'checked' : ''}><span></span></label></div>
    ${kidChips(t.kids)}
    <div class="actions">${t.proposed ? `<button type="button" class="btn ghost danger" data-act="propNo" data-id="${t.id}">Odrzuć</button>` : t.id ? '<button type="button" class="btn ghost danger" data-act="delTask" data-id="' + t.id + '">Usuń</button>' : ''}
    <button class="btn" type="submit">${t.proposed ? 'Dodaj zadanie ✅' : 'Zapisz'}</button></div>
  </form>`);
}

function actCatalogSheet() {
  openSheet(`<h2>🏃 Jakie zajęcia?</h2>
    <p class="muted small">Wybierz z listy – potem ustawisz dni i godzinę.</p>
    <div class="act-catalog">${ACT_CATALOG.map(([n, i], idx) => `<button type="button" data-act="actPreset" data-i="${idx}"><span>${i}</span>${n}</button>`).join('')}
      <button type="button" data-act="actPreset" data-i="-1"><span>✏️</span>Inne</button></div>`);
}

function editActSheet(id, preset) {
  const a = S.activities.find((x) => x.id === id) || { id: '', name: '', icon: '⚽', color: COLORS[S.activities.length % COLORS.length], days: [], time: '16:00', duration: 60, readyPts: 3, donePts: 10, kids: null, ...preset };
  openSheet(`<h2>${a.id ? 'Edytuj zajęcia' : 'Nowe zajęcia'}</h2>
  <form data-form="act" data-id="${a.id}">
    <div class="field"><label>Nazwa</label><input class="input" name="name" required maxlength="30" value="${esc(a.name)}" placeholder="np. Szachy"></div>
    ${iconPicker(a, ACT_ICONS)}
    <div class="field"><span class="lbl">Kolor</span><input type="hidden" name="color" value="${a.color}">
      <div class="color-pick">${COLORS.map((c) => `<button type="button" class="${c === a.color ? 'sel' : ''}" style="background:${c}" data-act="pickColor" data-v="${c}"></button>`).join('')}</div></div>
    <div class="grid2">
      <div class="field"><label>Godzina</label><input class="input" type="time" name="time" required value="${a.time}"></div>
      <div class="field"><label>Czas trwania (min)</label><input class="input" type="number" name="duration" min="10" max="300" value="${a.duration}"></div>
      <div class="field"><label>⭐ za gotowość</label><input class="input" type="number" name="readyPts" min="0" max="100" value="${a.readyPts}"></div>
      <div class="field"><label>⭐ za zajęcia</label><input class="input" type="number" name="donePts" min="0" max="200" value="${a.donePts}"></div>
    </div>
    <div class="field"><span class="lbl">Dni tygodnia</span>${dayChips(a.days)}</div>
    ${kidChips(a.kids)}
    <div class="actions">${a.id ? '<button type="button" class="btn ghost danger" data-act="delAct" data-id="' + a.id + '">Usuń</button>' : ''}
    <button class="btn" type="submit">Zapisz</button></div>
  </form>`);
}

function editKidSheet(id) {
  const k = kidById(id) || { id: '', name: '', avatar: AVATARS[S.kids.length % AVATARS.length], color: COLORS[S.kids.length % COLORS.length] };
  openSheet(`<h2>${k.id ? 'Edytuj dziecko' : 'Dodaj dziecko'}</h2>
  <form data-form="kid" data-id="${k.id}">
    <div class="field"><label>Imię</label><input class="input" name="name" required maxlength="20" value="${esc(k.name)}"></div>
    <div class="field"><span class="lbl">Zwierzak</span>${emojiRow(AVATARS, k.avatar, 'avatar')}</div>
    <div class="field"><span class="lbl">Kolor</span><input type="hidden" name="color" value="${k.color}">
      <div class="color-pick">${COLORS.map((c) => `<button type="button" class="${c === k.color ? 'sel' : ''}" style="background:${c}" data-act="pickColor" data-v="${c}"></button>`).join('')}</div></div>
    <div class="actions">${k.id && S.kids.length > 1 ? '<button type="button" class="btn ghost danger" data-act="delKid" data-id="' + k.id + '">Usuń</button>' : ''}
    <button class="btn" type="submit">Zapisz</button></div>
  </form>`);
}

function bonusSheet(kidId) {
  const k = kidById(kidId);
  openSheet(`<h2>🎁 Bonus dla: ${k.avatar} ${esc(k.name)}</h2>
  <form data-form="bonus" data-id="${k.id}">
    <div class="field"><span class="lbl">Szybki wybór</span><div class="chips">${[5, 10, 20, 50, -5, -10].map((p) =>
      `<button type="button" class="btn sm ${p > 0 ? '' : 'red'}" data-act="bonusQuick" data-v="${p}">${p > 0 ? '+' : ''}${p}</button>`).join('')}</div></div>
    <div class="grid2">
      <div class="field"><label>Punkty (+/-)</label><input class="input" type="number" name="pts" required value="10"></div>
      <div class="field"><label>Za co?</label><input class="input" name="note" maxlength="40" placeholder="np. pomoc przy zakupach"></div>
    </div>
    <div class="actions"><button class="btn" type="submit">Dodaj</button></div>
  </form>`);
}

function switchKidSheet() {
  openSheet(`<h2>Kto teraz ogarnia?</h2><div class="list">${S.kids.map((k) =>
    `<button class="item" data-act="selKid" data-id="${k.id}" style="text-align:left;${k.id === S.currentKid ? 'border-color:var(--blue);background:var(--blue-l)' : ''}">
      <span class="avatar" style="background:${k.color}">${k.avatar}</span><div class="grow"><div class="i-title">${esc(k.name)}</div>
      <div class="i-sub">🔥 ${streak(k.id)} · ⭐ ${weekPoints(k.id, mondayOf(new Date()))} pkt w tym tyg.</div></div></button>`).join('')}</div>
    <div style="height:12px"></div><button class="btn ghost block" data-act="addKidFromSwitch">➕ Dodaj dziecko (rodzic)</button>`);
}

/* ---------- actions ---------- */
function award(el, pts) { // pts: liczba albo napis, np. "⏳ 10"
  const r = el.getBoundingClientRect();
  confettiBurst(r.left + r.width - 30, r.top + r.height / 2, 26);
  floatPts(r.left + r.width - 60, r.top, typeof pts === 'number' ? `+${pts}` : pts);
  ding();
  if (navigator.vibrate) navigator.vibrate(30);
}

function toggleTask(id, el) {
  const kid = curKid(), dk = dkey(new Date()), t = S.tasks.find((x) => x.id === id);
  if (!t) return;
  const rec = ensureRec(kid.id, dk);
  if (rec[id]) { delete rec[id]; save(); render(); return; }
  const late = S.settings.latePenalty && t.time && nowMin() > toMin(t.time);
  const pts = late ? Math.ceil(t.points / 2) : t.points;
  const needsOk = t.approve && !ui.parent; // rodzic odhaczający sam nie musi zatwierdzać
  rec[id] = { t: Date.now(), pts, late: !!late, ...(needsOk ? { status: 'pending' } : {}) };
  save();
  award(el, needsOk ? `⏳ ${pts}` : pts);
  render();
  const row = document.querySelector(`.task[data-id="${id}"]`);
  if (row) row.classList.add('pop');
  bumpStats();
  if (needsOk) toast('👀 Wysłano do sprawdzenia', `Gdy rodzic zatwierdzi „${t.title}”, dostaniesz +${pts} pkt`, '#1CB0F6');
  cheer(kid.id);
}

/* ---------- zatwierdzanie przez rodzica ---------- */
function pendingList() {
  const out = [];
  for (const [dk, kids] of Object.entries(S.log)) {
    for (const [kidId, recs] of Object.entries(kids)) {
      for (const [key, v] of Object.entries(recs)) {
        if (v?.status !== 'pending') continue;
        const t = S.tasks.find((x) => x.id === key), kid = kidById(kidId);
        if (kid) out.push({ dk, kid, key, v, t });
      }
    }
  }
  return out.sort((a, b) => b.v.t - a.v.t);
}
function approve(dk, kidId, key, ok) {
  requirePin(() => {
    const rec = S.log[dk]?.[kidId];
    if (!rec?.[key]) return;
    const t = S.tasks.find((x) => x.id === key), kid = kidById(kidId);
    if (ok) {
      rec[key] = { ...rec[key], status: 'ok', okAt: Date.now() };
      toast('✅ Zatwierdzone', `${kid?.name}: ${t?.title || key} (+${rec[key].pts} pkt)`, '#58CC02');
      confettiBurst(innerWidth / 2, innerHeight / 3, 40);
    } else {
      delete rec[key];
      toast('🔁 Do poprawki', `${kid?.name}: ${t?.title || key} – zadanie wróciło na listę`, '#FF9600');
    }
    save(); render();
  });
}
function pendingCard() {
  const list = pendingList();
  if (!list.length) return '';
  return `<section class="card" style="border-color:#84D8FF;box-shadow:0 3px 0 #84D8FF">
    <h3>👀 Do zatwierdzenia <span class="chip soon">${list.length}</span></h3>
    <div class="list" style="margin-top:10px">${list.map((p) => `<div class="item">
      <span class="avatar" style="background:${p.kid.color}">${p.kid.avatar}</span>
      <div class="grow"><div class="i-title">${p.t ? `${ico(p.t)} ${esc(p.t.title)}` : esc(p.key)}</div>
      <div class="i-sub">${esc(p.kid.name)} · ${fmtDate(fromKey(p.dk))} ${new Date(p.v.t).toTimeString().slice(0, 5)} · ⭐ ${p.v.pts}</div></div>
      <button class="icon-btn" data-act="approveNo" data-dk="${p.dk}" data-kid="${p.kid.id}" data-key="${esc(p.key)}" title="Do poprawki">🔁</button>
      <button class="btn sm" data-act="approveYes" data-dk="${p.dk}" data-kid="${p.kid.id}" data-key="${esc(p.key)}">✓</button>
    </div>`).join('')}</div></section>`;
}

/* Etapy zachęty w ciągu dnia – każdy pokazuje się najwyżej raz dziennie.
   Gdy jedno odhaczenie przeskakuje kilka etapów, pokazujemy tylko najważniejszy. */
const CHEERS = [
  { id: 'full', when: (p) => p.left === 0 },
  { id: 'daily', when: (p) => p.dailyDone, title: 'Codzienne ogarnięte! 🔥', body: (p) => `Seria rośnie! Do pełnego ogarnięcia dnia zostało jeszcze: ${p.left}. Dasz radę!` },
  { id: 'almost', when: (p) => p.total >= 5 && p.left <= 2, title: 'Już prawie! ⭐', body: (p) => `${p.left === 1 ? 'Została tylko 1 rzecz' : 'Zostały tylko 2 rzeczy'} do pełnego ogarnięcia dnia!` },
  { id: 'half', when: (p) => p.done * 2 >= p.total, title: 'Połowa za Tobą! 💪', body: (p) => `Świetnie idzie! Jeszcze ${p.left} do końca.` },
  { id: 'quarter', when: (p) => p.total >= 8 && p.done * 4 >= p.total, title: 'Rozkręcasz się! 🚀', body: (p) => `Masz już ${p.done} z ${p.total}. Lecimy dalej!` },
  { id: 'first', when: (p) => p.done >= 1, title: 'Dobry start! 🌱', body: () => 'Pierwsze zadanie dnia odhaczone. Tak trzymaj!' },
];
function cheer(kidId) {
  const dk = dkey(new Date()), p = dayProgress(kidId);
  if (!p.total) return;
  S.cheers ??= {};
  for (const k of Object.keys(S.cheers)) if (k !== dk) delete S.cheers[k];
  const seen = ((S.cheers[dk] ??= {})[kidId] ??= []);
  const reached = CHEERS.filter((c) => c.when(p));
  const fresh = reached.filter((c) => !seen.includes(c.id));
  if (!fresh.length) return;
  reached.forEach((c) => { if (!seen.includes(c.id)) seen.push(c.id); });
  save();
  const c = fresh[0];
  if (c.id === 'full') return setTimeout(celebrateDay, 500);
  setTimeout(() => {
    toast(c.title, c.body(p), '#58CC02', 'party');
    confettiBurst(innerWidth / 2, 90, 45);
  }, 350);
}

function actMark(id, kind, el) {
  const kid = curKid(), dk = dkey(new Date()), a = S.activities.find((x) => x.id === id);
  if (!a) return;
  const key = `a:${id}:${kind}`, rec = ensureRec(kid.id, dk);
  if (rec[key]) { delete rec[key]; save(); render(); return; }
  const pts = kind === 'r' ? a.readyPts : a.donePts;
  rec[key] = { t: Date.now(), pts };
  save();
  award(el, pts);
  render();
  bumpStats();
  if (kind === 'd') toast(`${a.icon} Super, ${curKid().name}!`, `Zajęcia ${a.name} zaliczone. +${pts} pkt`, a.color);
  cheer(kid.id);
}

function bumpStats() {
  for (const id of ['st-star', 'st-coin', 'st-fire']) {
    const e = document.getElementById(id);
    if (e) { e.classList.remove('bump'); void e.offsetWidth; e.classList.add('bump'); }
  }
}

function celebrateDay() {
  const k = curKid();
  confettiBurst(innerWidth / 2, innerHeight / 3, 140);
  ding(true, true);
  openSheet(`<div class="celebrate">${mascot('party', 120)}
    <h2>Dzień ogarnięty! 🎉</h2>
    <p class="muted">Wszystko zrobione: obowiązki codzienne, domowe i zajęcia. Jesteś mistrzem, ${esc(k.name)}! 🏆</p>
    <p class="chip pts" style="font-size:15px;padding:6px 14px">⭐ ${dayPoints(k.id, dkey(new Date()))} pkt dzisiaj</p>
    <div class="streak-big">🔥 ${streak(k.id)}</div>
    <p class="muted">${plural(streak(k.id), 'dzień', 'dni', 'dni')} z rzędu</p>
    <button class="btn block" data-act="closeSheet">Dalej!</button></div>`);
}

function requirePin(then) {
  if (ui.parent) return then();
  ui.pin = ''; ui.pinThen = then;
  openSheet(pinScreen('PIN rodzica', 'Ta akcja wymaga potwierdzenia rodzica'));
}

function pinPress(k) {
  if (k === 'C') ui.pin = '';
  else if (k === '⌫') ui.pin = ui.pin.slice(0, -1);
  else if (ui.pin.length < 4) ui.pin += k;
  const scope = $('#sheet-wrap').hidden ? $('#app') : $('#sheet');
  const dots = scope.querySelectorAll('#pin-dots span');
  dots.forEach((d, i) => d.classList.toggle('on', i < ui.pin.length));
  if (ui.pin.length === 4) {
    if (ui.pin === S.settings.pin) {
      ui.parent = true; ui.pin = '';
      const then = ui.pinThen; ui.pinThen = null;
      if (!$('#sheet-wrap').hidden) closeSheet();
      if (then) then(); else render();
    } else {
      const el = scope.querySelector('#pin-dots');
      el.classList.add('shake');
      if (navigator.vibrate) navigator.vibrate([60, 40, 60]);
      setTimeout(() => { ui.pin = ''; el.classList.remove('shake'); dots.forEach((d) => d.classList.remove('on')); }, 450);
    }
  }
}

function doPayout(week, kidId) {
  const kid = kidId || curKid().id;
  requirePin(() => {
    const pts = weekPoints(kid, fromKey(week)), amount = moneyFor(pts);
    S.payouts = S.payouts.filter((p) => !(p.kid === kid && p.week === week));
    S.payouts.push({ kid, week, points: pts, amount, t: Date.now() });
    save(); render();
    confettiBurst(innerWidth / 2, innerHeight / 3, 80);
    toast('💸 Wypłacone!', `${kidById(kid).name}: ${fmtMoney(amount)} za ${pts} pkt`, '#58CC02');
  });
}

const actions = {
  approveYes: (el) => approve(el.dataset.dk, el.dataset.kid, el.dataset.key, true),
  approveNo: (el) => approve(el.dataset.dk, el.dataset.kid, el.dataset.key, false),
  famCreate: () => createFamily(),
  famJoin: (el) => joinSheet(el.dataset.who),
  obWho: (el) => { $('[name=who]').value = el.dataset.v; },
  obParent: () => { ui.ob = 'parent'; render(); },
  obSolo: () => { ui.ob = 'solo'; render(); },
  obBack: () => { ui.ob = null; render(); },
  obAddKid: () => { const box = $('#ob-kids'); if (box.children.length < 6) box.insertAdjacentHTML('beforeend', obKidRow(box.children.length)); box.lastElementChild.querySelector('input').focus(); },
  obCycle: (el) => { el.textContent = AVATARS[(AVATARS.indexOf(el.textContent) + 1) % AVATARS.length]; },
  roleSheet: () => roleSheet(false),
  caregiverSheet: () => caregiverSheet(false),
  careChip: (el) => { const i = $('#sheet [name=label]'); i.value = el.dataset.v; i.focus(); },
  role: (el) => setRole(el.dataset.role, el.dataset.kid),
  syncNow: async () => { await syncNow(); render(); if (S.sync && !S.sync.error) toast('🔄 Gotowe', 'Dane są aktualne', '#58CC02'); },
  famShare: async () => {
    const code = S.sync?.code, text = `Dołącz do naszej rodziny w OGI 🌱\n1. Otwórz ${location.origin}\n2. Wybierz „Mam kod rodziny”\n3. Wpisz kod: ${code}`;
    try {
      if (navigator.share) await navigator.share({ title: 'Kod rodziny OGI', text });
      else { await navigator.clipboard.writeText(code); toast('📋 Skopiowano', `Kod ${code} jest w schowku`, '#1CB0F6'); }
    } catch { /* anulowano */ }
  },
  famNewCode: async () => {
    if (!confirm('Utworzyć nowy kod? Stary przestanie działać (połączone telefony zostają połączone).')) return;
    try { const r = await api('/api/code', {}); S.sync.code = r.code; persist(); render(); } catch (e) { toast('⚠️ Błąd', e.message, '#FF4B4B'); }
  },
  famLeave: async () => {
    if (!confirm('Odłączyć ten telefon? Dane zostaną na telefonie, ale przestaną się synchronizować.')) return;
    try { if (S.sync?.push) await disablePush(); await api('/api/leave', {}); } catch { /* i tak odłączamy lokalnie */ }
    S.sync = null; ui.devices = null; persist(); render();
    toast('📱 Odłączono', 'Ten telefon działa teraz samodzielnie', '#FF9600');
  },
  pushOn: async () => {
    try { await enablePush(); render(); toast('🔔 Włączone', 'Przypomnienia będą przychodzić z serwera', '#58CC02'); await api('/api/push/test', {}); }
    catch (e) { toast('⚠️ Nie udało się', e.message, '#FF4B4B'); }
  },
  pushOff: async () => { await disablePush(); render(); },
  pushTest: async () => { try { await api('/api/push/test', {}); toast('📨 Wysłano', 'Za chwilę powinno przyjść powiadomienie', '#1CB0F6'); } catch (e) { toast('⚠️ Błąd', e.message, '#FF4B4B'); } },
  tab: (el) => { ui.tab = el.dataset.id; ui.pin = ''; render(); scrollTo(0, 0); },
  ptab: (el) => { ui.ptab = el.dataset.id; render(); },
  toggleTask: (el) => toggleTask(el.dataset.id, el),
  actReady: (el) => actMark(el.dataset.id, 'r', el),
  actDone: (el) => actMark(el.dataset.id, 'd', el),
  switchKid: () => { if (S.kids.length > 1) switchKidSheet(); else requirePin(() => { ui.tab = 'parent'; ui.ptab = 'kids'; render(); }); },
  selKid: (el) => { S.currentKid = el.dataset.id; save(); closeSheet(); render(); },
  addKidFromSwitch: () => { closeSheet(); requirePin(() => { ui.tab = 'parent'; ui.ptab = 'kids'; render(); editKidSheet(''); }); },
  closeSheet: () => closeSheet(),
  pin: (el) => pinPress(el.dataset.k),
  lock: () => { ui.parent = false; render(); },
  editTask: (el) => editTaskSheet(el.dataset.id),
  proposeTask: () => proposeSheet(),
  addTaskAdult: () => requirePin(() => { ui.tab = 'parent'; ui.ptab = 'tasks'; render(); taskCatalogSheet(); }),
  propNo: (el) => requirePin(() => {
    const t = S.tasks.find((x) => x.id === el.dataset.id);
    if (!t || !confirm(`Odrzucić propozycję „${t.title}”?`)) return;
    S.tasks = S.tasks.filter((x) => x !== t); save(); closeSheet(); render();
    toast('🙅 Odrzucono', 'Dziecko dostanie powiadomienie', '#FF9600');
  }),
  editAct: (el) => editActSheet(el.dataset.id),
  actCatalog: () => actCatalogSheet(),
  actCatalogGo: () => { ui.tab = 'parent'; ui.ptab = 'acts'; render(); actCatalogSheet(); },
  actPreset: (el) => { const c = ACT_CATALOG[+el.dataset.i]; editActSheet('', c ? { name: c[0], icon: c[1], duration: c[2] } : {}); },
  taskType: (el) => {
    const f = el.closest('form'), p = f.querySelector('[name=points]');
    if (f.dataset.ptsManual) return; // rodzic już sam ustawił punkty
    p.value = PTS_DEFAULT[el.value];
    f.querySelectorAll('[name=ptsPick]').forEach((r) => { r.checked = +r.value === +p.value; });
  },
  ptsPick: (el) => { const f = el.closest('form'); f.querySelector('[name=points]').value = el.value; f.dataset.ptsManual = '1'; },
  ptsManual: (el) => { const f = el.closest('form'); f.dataset.ptsManual = '1'; f.querySelectorAll('[name=ptsPick]').forEach((r) => { r.checked = +r.value === +el.value; }); },
  taskCatalog: () => taskCatalogSheet(),
  taskPreset: (el) => {
    const c = TASK_FLAT[+el.dataset.i];
    editTaskSheet('', c ? { title: c[0], icon: c[1], points: c[2], group: c[3], days: [...c[4]] } : undefined);
  },
  editKid: (el) => editKidSheet(el.dataset.id),
  delTask: (el) => { if (confirm('Usunąć ten obowiązek?')) { S.tasks = S.tasks.filter((t) => t.id !== el.dataset.id); save(); closeSheet(); render(); } },
  delAct: (el) => { if (confirm('Usunąć te zajęcia?')) { S.activities = S.activities.filter((a) => a.id !== el.dataset.id); save(); closeSheet(); render(); } },
  delKid: (el) => { if (confirm('Usunąć dziecko wraz z jego punktami?')) { S.kids = S.kids.filter((k) => k.id !== el.dataset.id); save(); closeSheet(); render(); } },
  viewAs: (el) => { S.currentKid = el.dataset.id; ui.tab = 'today'; save(); render(); },
  bonus: (el) => bonusSheet(el.dataset.id),
  bonusQuick: (el) => { $('#sheet [name=pts]').value = el.dataset.v; },
  pickEmoji: (el) => {
    const f = el.closest('form'); f.querySelector(`[name=${el.dataset.name}]`).value = el.dataset.v;
    const scope = el.closest('.icon-pick, .icon-lib') ? el.closest('.field') : el.parentElement;
    scope.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b === el));
    const img = f.querySelector('[name=img]');
    if (img && el.dataset.name === 'icon') { img.value = ''; const up = f.querySelector('.upload'); if (up) up.textContent = '📷'; }
  },
  iconUpload: (el) => {
    const inp = el.closest('.field').querySelector('[data-icon-file]');
    inp.onchange = async () => {
      const file = inp.files[0]; inp.value = '';
      if (!file) return;
      try {
        const data = await shrinkImage(file);
        el.closest('form').querySelector('[name=img]').value = data;
        el.innerHTML = `<img class="ico-img" src="${data}" alt="">`;
        el.closest('.field').querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b === el));
      } catch (e) { toast('⚠️ Ikonka', e.message, '#FF4B4B'); }
    };
    inp.click();
  },
  pickColor: (el) => {
    const f = el.closest('form'); f.querySelector('[name=color]').value = el.dataset.v;
    el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b === el));
  },
  obAvatar: (el) => { obAvatar = el.dataset.v; el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b === el)); },
  obColor: (el) => { obColor = el.dataset.v; el.parentElement.querySelectorAll('button').forEach((b) => b.classList.toggle('sel', b === el)); },
  payout: (el) => doPayout(el.dataset.week, el.dataset.kid),
  moneyMode: (el) => { S.settings.moneyMode = el.value; save(); render(); },
  addTier: () => { const last = S.settings.tiers.at(-1); S.settings.tiers.push({ min: (last?.min || 0) + 150, amount: (last?.amount || 0) + 10 }); save(); render(); },
  delTier: (el) => { S.settings.tiers.splice(+el.dataset.i, 1); save(); render(); },
  enableNotif: async () => {
    if (!('Notification' in window)) return toast('😕 Brak wsparcia', 'Ta przeglądarka nie obsługuje powiadomień.');
    const p = Notification.permission === 'granted' ? 'granted' : await Notification.requestPermission();
    S.settings.notify = p === 'granted'; save(); render();
    if (p === 'granted') notify('🔔 OGI działa', 'Tak będą wyglądać przypomnienia.');
    else toast('⛔ Powiadomienia zablokowane', 'Włącz je w ustawieniach przeglądarki.');
  },
  setPin: () => {
    const v = $('#newpin').value.trim();
    if (!/^\d{4}$/.test(v)) return toast('⚠️ PIN', 'PIN musi mieć dokładnie 4 cyfry.', '#FF4B4B');
    S.settings.pin = v; save(); render(); toast('🔐 Zapisano', 'Nowy PIN rodzica ustawiony.', '#58CC02');
  },
  exportData: () => {
    const blob = new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = `ogi-kopia-${dkey(new Date())}.json`; a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 1000);
  },
  resetAll: () => {
    if (confirm('Na pewno usunąć wszystkie dane (dzieci, punkty, ustawienia)?')) { localStorage.removeItem(KEY); S = defaultState(); ui.parent = false; ui.tab = 'today'; render(); }
  },
};

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  if (el.tagName === 'INPUT') return; // obsługiwane w 'change'
  if (el.disabled) return;
  const fn = actions[el.dataset.act];
  if (fn) { e.preventDefault(); fn(el, e); }
});

document.addEventListener('change', (e) => {
  const el = e.target;
  if (el.dataset.act && actions[el.dataset.act]) return actions[el.dataset.act](el);
  if (el.dataset.toggle) { S.settings[el.dataset.toggle] = el.checked; save(); return; }
  if (el.dataset.set) {
    const v = parseFloat(el.value);
    if (!isNaN(v) && v >= 0) { S.settings[el.dataset.set] = v; save(); render(); }
    return;
  }
  if (el.dataset.tier !== undefined) {
    const v = parseFloat(el.value);
    if (!isNaN(v) && v >= 0) { S.settings.tiers[+el.dataset.tier][el.dataset.k] = v; save(); render(); }
    return;
  }
  if (el.id === 'importFile' && el.files[0]) {
    el.files[0].text().then((txt) => {
      try {
        const d = JSON.parse(txt);
        if (d.version !== 1 || !Array.isArray(d.kids)) throw new Error();
        S = { ...defaultState(), ...d, settings: { ...defaultState().settings, ...d.settings } };
        save(); render(); toast('✅ Zaimportowano', 'Dane zostały wczytane.', '#58CC02');
      } catch { toast('⚠️ Błąd', 'To nie jest poprawny plik kopii OGI', '#FF4B4B'); }
    });
  }
});

document.addEventListener('submit', (e) => {
  const f = e.target, kind = f.dataset.form;
  if (!kind) return;
  e.preventDefault();
  const fd = new FormData(f);
  const days = fd.getAll('days').map(Number);
  const kids = fd.getAll('kids');
  if (kind === 'propose') {
    if (!days.length) return toast('⚠️ Wybierz dni', 'Zaznacz przynajmniej jeden dzień.', '#FF4B4B');
    const kid = curKid();
    S.tasks.push({ id: uid(), title: fd.get('title').trim(), icon: fd.get('icon') || '⭐', img: validImg(fd.get('img')) ? fd.get('img') : null,
      points: 10, time: fd.get('time') || '', group: 'home', days, kids: [kid.id], proposed: { by: kid.id, at: Date.now() } });
    save(); closeSheet(); render();
    toast('📨 Wysłano!', 'Rodzic dostanie powiadomienie i zdecyduje 🙂', '#1CB0F6');
    return;
  }
  if (kind === 'caregiver') {
    const label = String(fd.get('label') || '').trim().slice(0, 24);
    setRole('parent', null, label).then(() => toast(`${careIco(label)} Gotowe!`, `Ten telefon: ${careName(label)}`, '#58CC02'));
    return;
  }
  if (kind === 'join') {
    const btn = f.querySelector('[type=submit]'); btn.disabled = true; btn.textContent = 'Łączenie…';
    joinFamily(fd.get('code'), f.dataset.who).catch((err) => { btn.disabled = false; btn.textContent = 'Dołącz'; toast('⚠️ Nie udało się dołączyć', err.message, '#FF4B4B'); });
    return;
  }
  if (kind === 'obParent') {
    const pin = String(fd.get('pin') || '');
    if (!/^\d{4}$/.test(pin)) return toast('⚠️ PIN', 'PIN to dokładnie 4 cyfry.', '#FF4B4B');
    [...f.querySelectorAll('.ob-kid')].forEach((row, i) => {
      const name = row.querySelector('input').value.trim();
      if (name) S.kids.push({ id: uid(), ord: S.kids.length, name, avatar: row.querySelector('.ob-ava').textContent, color: COLORS[i % COLORS.length], created: dkey(new Date()) });
    });
    if (!S.kids.length) return toast('⚠️ Dzieci', 'Wpisz imię przynajmniej jednego dziecka.', '#FF4B4B');
    S.settings.pin = pin; S.currentKid = S.kids[0].id;
    for (const pet of fd.getAll('pets')) for (const t of PET_TASKS[pet] || []) if (!S.tasks.some((x) => x.id === t.id)) S.tasks.push({ ...t, days: [...t.days], kids: null, approve: false });
    ui.ob = null; ui.parent = true; ui.tab = 'parent'; ui.ptab = 'family';
    save(); render();
    confettiBurst(innerWidth / 2, innerHeight / 3, 120); ding();
    if (S.sync?.token) { setRole('parent', null, String(fd.get('who') || '').trim().slice(0, 24)); toast('🌱 Gotowe!', 'Dzieci dodane do Waszej rodziny.', '#58CC02'); }
    else if (SYNC_AVAILABLE) createFamily(true, String(fd.get('who') || '').trim().slice(0, 24));
    else toast('🌱 Gotowe!', 'Rodzina założona na tym telefonie.', '#58CC02');
    return;
  }
  if (kind === 'onboard') {
    const id = uid();
    S.kids.push({ id, name: fd.get('name').trim(), avatar: obAvatar, color: obColor, created: dkey(new Date()) });
    S.currentKid = id; ui.ob = null; save(); render();
    confettiBurst(innerWidth / 2, innerHeight / 3, 120); ding();
    setTimeout(() => toast('🌱 Witaj w OGI!', 'Odhaczaj zadania i zbieraj punkty!', '#58CC02'), 400);
    return;
  }
  if ((kind === 'task' || kind === 'act') && !days.length) return toast('⚠️ Wybierz dni', 'Zaznacz przynajmniej jeden dzień tygodnia.', '#FF4B4B');
  if (kind === 'task') {
    const data = { title: fd.get('title').trim(), icon: fd.get('icon'), points: Math.max(1, +fd.get('points') || 1), time: fd.get('time') || '', group: fd.get('group'), approve: fd.get('approve') === 'on', img: validImg(fd.get('img')) ? fd.get('img') : null, days, kids: kids.length ? kids : null };
    const ex = S.tasks.find((t) => t.id === f.dataset.id);
    if (ex) {
      const wasProp = ex.proposed; Object.assign(ex, data); delete ex.proposed;
      if (wasProp) toast('✅ Dodano', `${kidById(wasProp.by)?.name || 'Dziecko'} dostanie powiadomienie`, '#58CC02');
    } else S.tasks.push({ id: uid(), ...data, ...(S.sync?.token ? { addedBy: careName(S.sync.label) } : {}) });
  } else if (kind === 'act') {
    const data = { name: fd.get('name').trim(), icon: fd.get('icon'), img: validImg(fd.get('img')) ? fd.get('img') : null, color: fd.get('color'), time: fd.get('time'), duration: Math.max(10, +fd.get('duration') || 60), readyPts: Math.max(0, +fd.get('readyPts') || 0), donePts: Math.max(0, +fd.get('donePts') || 0), days, kids: kids.length ? kids : null };
    const ex = S.activities.find((a) => a.id === f.dataset.id);
    if (ex) Object.assign(ex, data); else S.activities.push({ id: uid(), ...data });
  } else if (kind === 'kid') {
    const data = { name: fd.get('name').trim(), avatar: fd.get('avatar'), color: fd.get('color') };
    const ex = kidById(f.dataset.id);
    if (ex) Object.assign(ex, data); else S.kids.push({ id: uid(), ord: S.kids.length, created: dkey(new Date()), ...data });
  } else if (kind === 'bonus') {
    const pts = parseInt(fd.get('pts'), 10);
    if (!pts) return;
    S.adjust.push({ id: uid(), kid: f.dataset.id, date: dkey(new Date()), pts, note: fd.get('note').trim() });
    toast(pts > 0 ? '🎁 Bonus dodany' : '⚠️ Korekta', `${kidById(f.dataset.id).name}: ${pts > 0 ? '+' : ''}${pts} pkt`, pts > 0 ? '#58CC02' : '#FF4B4B');
  }
  save(); closeSheet(); render();
});

/* ---------- synchronizacja rodziny ----------
   Stan aplikacji jest rozbijany na małe rekordy (klucz -> wartość). Każda zmiana dostaje
   znacznik czasu; serwer zachowuje nowszą wersję. Działa offline – zmiany czekają w kolejce. */
const LOCAL_SETTINGS = ['notify', 'sound'];
const SYNC_AVAILABLE = !/github\.io$/i.test(location.hostname);
const IS_IOS = /iphone|ipad|ipod/i.test(navigator.userAgent);
let syncTimer = null, syncing = false, syncAgain = false;

function flatten(st) {
  const r = {};
  for (const k of st.kids) r[`kid:${k.id}`] = k;
  for (const t of st.tasks) r[`task:${t.id}`] = t;
  for (const a of st.activities) r[`act:${a.id}`] = a;
  const s = { ...st.settings };
  for (const f of LOCAL_SETTINGS) delete s[f];
  r.settings = s;
  for (const [dk, kids] of Object.entries(st.log)) {
    for (const [kid, recs] of Object.entries(kids)) for (const [key, v] of Object.entries(recs)) r[`log|${dk}|${kid}|${key}`] = v;
  }
  for (const a of st.adjust) r[`adj:${a.id}`] = a;
  for (const p of st.payouts) r[`pay|${p.kid}|${p.week}`] = p;
  return r;
}

function applyFlat(flat) {
  const kids = [], tasks = [], acts = [], log = {}, adjust = [], payouts = [];
  let settings = null;
  for (const [k, v] of Object.entries(flat)) {
    if (v == null) continue;
    if (k.startsWith('kid:')) kids.push(v);
    else if (k.startsWith('task:')) tasks.push(v);
    else if (k.startsWith('act:')) acts.push(v);
    else if (k === 'settings') settings = v;
    else if (k.startsWith('log|')) { const [, dk, kid, key] = k.split('|'); ((log[dk] ??= {})[kid] ??= {})[key] = v; }
    else if (k.startsWith('adj:')) adjust.push(v);
    else if (k.startsWith('pay|')) payouts.push(v);
  }
  kids.sort((a, b) => (a.ord ?? 1e9) - (b.ord ?? 1e9) || String(a.created || '').localeCompare(String(b.created || '')) || String(a.name).localeCompare(String(b.name)));
  adjust.sort((a, b) => String(a.date).localeCompare(String(b.date)));
  Object.assign(S, { kids, tasks, activities: acts, log, adjust, payouts });
  if (settings) S.settings = { ...S.settings, ...settings };
}

function stampDirty() {
  const sy = S.sync;
  if (!sy || sy.fresh) return;
  sy.shadow ??= {}; sy.dirty ??= {};
  const flat = flatten(S), now = Date.now();
  for (const k of new Set([...Object.keys(flat), ...Object.keys(sy.shadow)])) {
    const cur = JSON.stringify(flat[k] ?? null);
    if (cur === (sy.shadow[k] ?? 'null')) { delete sy.dirty[k]; continue; }
    if (sy.dirty[k]?.v !== cur) sy.dirty[k] = { v: cur, ts: now };
  }
}

function scheduleSync(delay = 800) { clearTimeout(syncTimer); syncTimer = setTimeout(syncNow, delay); }

async function api(path, body) {
  const res = await fetch(path, {
    method: body === undefined ? 'GET' : 'POST',
    headers: { 'Content-Type': 'application/json', ...(S.sync?.token ? { Authorization: `Bearer ${S.sync.token}` } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  let data = {};
  try { data = await res.json(); } catch { /* brak JSON */ }
  if (!res.ok) { const e = new Error(data.error || `Serwer nie odpowiada (${res.status})`); e.status = res.status; throw e; }
  return data;
}

function persist() { localStorage.setItem(KEY, JSON.stringify(S)); }

function softRender() {
  const typing = document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName);
  if ($('#sheet-wrap').hidden && !typing) render(); else ui.needRender = true;
}

async function syncNow() {
  const sy = S.sync;
  if (!sy?.token || !navigator.onLine) return;
  if (syncing) { syncAgain = true; return; }
  syncing = true;
  try {
    stampDirty();
    const sent = sy.fresh ? [] : Object.entries(sy.dirty || {}).map(([k, d]) => ({ k, v: JSON.parse(d.v), ts: d.ts }));
    const res = await api('/api/sync', { since: sy.fresh ? 0 : sy.seq || 0, changes: sent });
    if (S.sync !== sy) return; // telefon odłączono w trakcie
    const rejected = new Set(res.rejected.map((r) => r.k));
    for (const c of sent) {
      if (sy.dirty[c.k]?.ts !== c.ts) continue; // zmieniono ponownie w trakcie – wyślemy przy następnej okazji
      delete sy.dirty[c.k];
      if (!rejected.has(c.k)) sy.shadow[c.k] = JSON.stringify(c.v ?? null);
    }
    const before = JSON.stringify(flatten(S));
    const flat = flatten(S);
    if (sy.fresh) for (const k of Object.keys(flat)) if (k !== 'settings') delete flat[k];
    for (const r of [...res.changes, ...res.rejected]) {
      sy.shadow[r.k] = JSON.stringify(r.v ?? null);
      if (sy.dirty[r.k]) continue; // lokalna, nowsza zmiana czeka na wysłanie
      if (r.v == null) delete flat[r.k]; else flat[r.k] = r.v;
    }
    applyFlat(flat);
    sy.fresh = false;
    sy.seq = res.seq; sy.lastOk = Date.now(); sy.error = '';
    persist();
    if (JSON.stringify(flatten(S)) !== before || ui.tab === 'parent') softRender();
  } catch (e) {
    if (S.sync !== sy) return;
    sy.error = e.message;
    if (e.status === 401) {
      S.sync = null;
      toast('📱 Telefon odłączony', 'Ten telefon nie jest już połączony z rodziną. Dane zostały na telefonie.', '#FF9600');
      softRender();
    }
    persist();
  } finally {
    syncing = false;
    if (syncAgain) { syncAgain = false; scheduleSync(300); }
  }
}

function newSync(r, role, kid) {
  return { token: r.token, deviceId: r.deviceId, code: r.code, seq: 0, shadow: {}, dirty: {}, role, kid: kid || null, push: false, lastOk: 0, error: '' };
}

function familyReadySheet(code) {
  openSheet(`<h2>🎉 Rodzina założona!</h2>
    <p class="muted small">To jest Wasz kod rodziny. Na telefonie <b>dziecka</b>, <b>drugiego rodzica</b> lub <b>opiekuna</b> (np. babci, dziadka): otwórz <b>${esc(location.host)}</b> → „📲 Mam kod rodziny” → wpisz kod → wybierz, kto używa telefonu.</p>
    <div class="family-code">${esc(code)}</div>
    <div class="grid2"><button class="btn sm blue" data-act="famShare">📤 Wyślij kod</button><button class="btn sm" data-act="pushOn">🔔 Włącz przypomnienia</button></div>
    <p class="muted small">Kod zawsze znajdziesz w: Rodzic → 📱 Rodzina.${IS_IOS ? ' Na iPhonie przypomnienia działają po dodaniu OGI do ekranu początkowego.' : ''}</p>
    <p class="small" style="margin-top:14px"><b>Następny krok:</b> dodaj zajęcia dodatkowe dzieci (basen, piłka, angielski…) – OGI przypomni o nich 30 min wcześniej.</p>
    <div class="actions"><button class="btn ghost" data-act="closeSheet">Później</button><button class="btn" data-act="actCatalogGo">🏃 Dodaj zajęcia</button></div>`);
}

async function createFamily(first, label) {
  try {
    const r = await api('/api/family', { role: 'parent' });
    S.sync = newSync(r, 'parent');
    if (label) { S.sync.label = label; api('/api/me', { role: 'parent', label }).catch(() => {}); }
    save(); // wszystkie dane trafiają do kolejki wysyłki
    await syncNow();
    ui.devices = null;
    render();
    if (first) familyReadySheet(r.code);
    else toast('📱 Rodzina utworzona!', `Kod rodziny: ${r.code}. Wpisz go na telefonie dziecka.`, '#58CC02');
  } catch (e) { toast('⚠️ Nie udało się', e.message, '#FF4B4B'); }
}

async function joinFamily(code, who) {
  const r = await api('/api/join', { code, role: 'shared' });
  Object.assign(S, { kids: [], tasks: [], activities: [], log: {}, adjust: [], payouts: [], fired: {}, cheers: {} });
  S.sync = { ...newSync(r, 'shared'), fresh: true };
  persist();
  await syncNow();
  if (S.sync?.error) throw new Error(S.sync.error);
  render();
  if (who === 'parent') caregiverSheet(true);
  else if (who === 'kid') kidPickSheet();
  else roleSheet(true);
}

const CAREGIVERS = [['👩', 'Mama'], ['👨', 'Tata'], ['👵', 'Babcia'], ['👴', 'Dziadek'], ['👩‍🦰', 'Ciocia'], ['🧔', 'Wujek'], ['🧑‍🍼', 'Niania']];
// emoji dla podpisu opiekuna („Babcia Ela” -> 👵)
const careIco = (label) => (CAREGIVERS.find(([, n]) => String(label || '').toLowerCase().startsWith(n.toLowerCase())) || ['👨‍👩‍👧'])[0];
const careName = (label) => label || 'Rodzic';

function caregiverSheet(first) {
  const cur = S.sync?.label || '';
  openSheet(`<h2>${first ? '🎉 Połączono! ' : ''}Kim jesteś dla dzieci?</h2>
    <p class="muted small">Ten telefon będzie miał uprawnienia rodzica: zatwierdzanie zadań, podgląd postępów i przypomnienia. Panel rodzica otwiera się wspólnym PIN-em rodziny.</p>
    <form data-form="caregiver">
      <div class="chips" style="margin:10px 0">${CAREGIVERS.map(([e, n]) => `<button type="button" class="btn sm ghost" data-act="careChip" data-v="${n}">${e} ${n}</button>`).join('')}</div>
      <div class="field"><label>Podpis (możesz dopisać imię)</label><input class="input" name="label" maxlength="24" value="${esc(cur)}" placeholder="np. Babcia Ela" autocomplete="off"></div>
      <div class="actions"><button class="btn" type="submit">Zapisz</button></div>
    </form>`);
}

function kidPickSheet() {
  if (!S.kids.length) {
    openSheet(`<h2>🙈 Jeszcze nikogo tu nie ma</h2><p class="muted">Rodzic musi najpierw dodać dzieci na swoim telefonie. Potem otwórz OGI jeszcze raz.</p>
      <div class="actions"><button class="btn" data-act="closeSheet">OK</button></div>`);
    return;
  }
  openSheet(`<h2>🎉 Połączono! Które to Ty?</h2>
    <p class="muted small">Dotknij swojego imienia.</p>
    <div class="kid-pick">${S.kids.map((k) => `<button class="kid-pick-btn" data-act="role" data-role="kid" data-kid="${k.id}" style="background:${k.color}">
      <span class="ava">${k.avatar}</span><b>${esc(k.name)}</b></button>`).join('')}</div>
    <p class="muted small" style="text-align:center;margin-top:14px">Jesteś rodzicem? <button class="link-btn" data-act="roleSheet">Wybierz inaczej</button></p>`);
}

async function setRole(role, kid, label) {
  const sy = S.sync;
  if (!sy) return;
  sy.role = role; sy.kid = role === 'kid' ? kid : null; sy.label = role === 'parent' ? label || null : null;
  if (role === 'kid' && kidById(kid)) S.currentKid = kid;
  persist();
  try { await api('/api/me', { role, kid: sy.kid, label: sy.label }); ui.devices = null; } catch (e) { toast('⚠️ Błąd', e.message, '#FF4B4B'); }
  closeSheet(); render();
}

function roleSheet(first) {
  const sy = S.sync;
  openSheet(`<h2>${first ? '🎉 Połączono! ' : ''}Kto używa tego telefonu?</h2>
    <p class="muted small">Dzięki temu przypomnienia trafią do właściwej osoby.</p>
    <div class="list">
      <button class="item" data-act="caregiverSheet" style="text-align:left${sy.role === 'parent' ? ';border-color:var(--blue)' : ''}"><span class="i-ico">👨‍👩‍👧</span><div class="grow"><div class="i-title">Rodzic lub opiekun</div><div class="i-sub">mama, tata, babcia, dziadek, niania… – zatwierdzanie zadań, podgląd postępów</div></div></button>
      ${S.kids.map((k) => `<button class="item" data-act="role" data-role="kid" data-kid="${k.id}" style="text-align:left${sy.role === 'kid' && sy.kid === k.id ? ';border-color:var(--blue)' : ''}">
        <span class="avatar" style="background:${k.color}">${k.avatar}</span><div class="grow"><div class="i-title">${esc(k.name)}</div><div class="i-sub">telefon dziecka – przypomnienia o zadaniach</div></div></button>`).join('')}
      <button class="item" data-act="role" data-role="shared" style="text-align:left${sy.role === 'shared' ? ';border-color:var(--blue)' : ''}"><span class="i-ico">🏠</span><div class="grow"><div class="i-title">Wspólny (np. tablet)</div><div class="i-sub">przypomnienia dla wszystkich dzieci</div></div></button>
    </div>`);
}

function joinSheet(who) {
  const kid = who === 'kid';
  openSheet(`<h2>${kid ? '🧒 Cześć! Dołącz do swojej rodziny' : who === 'parent' ? '👵 Dołącz jako rodzic lub opiekun' : '🔑 Dołącz do rodziny'}</h2>
    ${kid ? `<div style="text-align:center">${mascot('happy', 80)}</div>
    <p class="small"><b>1.</b> Poproś mamę, tatę lub opiekuna (np. babcię) o <b>kod rodziny</b> – to 8 znaków, np. <b>K7P4-2MXQ</b>.<br><b>2.</b> Wpisz go poniżej i kliknij <b>Dołącz</b>.<br><b>3.</b> Wybierz siebie – i gotowe! 🎉</p>
    <p class="muted small">Rodzic znajdzie kod na swoim telefonie: Rodzic → 📱 Rodzina.</p>`
    : '<p class="muted small">Kod znajdziesz na telefonie rodzica, który założył rodzinę: Rodzic → 📱 Rodzina.</p>'}
    <form data-form="join" data-who="${who || ''}">
      <div class="field"><label>Kod rodziny</label><input class="input" name="code" required autocomplete="off" autocapitalize="characters" placeholder="np. K7P4-2MXQ" style="font-size:24px;letter-spacing:2px;text-align:center"></div>
      ${S.kids.length ? '<p class="small" style="color:var(--red-d)">⚠️ Dane z tego telefonu zostaną zastąpione danymi rodziny.</p>' : ''}
      <div class="actions"><button class="btn" type="submit">Dołącz</button></div>
    </form>`);
}

const b64ToU8 = (b64) => Uint8Array.from(atob((b64 + '='.repeat((4 - (b64.length % 4)) % 4)).replace(/-/g, '+').replace(/_/g, '/')), (c) => c.charCodeAt(0));

async function enablePush() {
  if (!('serviceWorker' in navigator) || !('PushManager' in window)) {
    throw new Error(IS_IOS ? 'Na iPhonie najpierw dodaj OGI do ekranu początkowego (Udostępnij → Do ekranu początkowego) i otwórz z ikony.' : 'Ta przeglądarka nie obsługuje powiadomień push.');
  }
  const perm = await Notification.requestPermission();
  if (perm !== 'granted') throw new Error('Powiadomienia są zablokowane – włącz je w ustawieniach telefonu dla tej strony.');
  const reg = await navigator.serviceWorker.ready;
  const { key } = await api('/api/push/key');
  const old = await reg.pushManager.getSubscription();
  if (old) await old.unsubscribe();
  const sub = await reg.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: b64ToU8(key) });
  await api('/api/push', { subscription: sub.toJSON() });
  S.sync.push = true; S.settings.notify = true;
  persist();
}

async function disablePush() {
  try { const reg = await navigator.serviceWorker.ready; const s = await reg.pushManager.getSubscription(); if (s) await s.unsubscribe(); } catch { /* nic */ }
  try { await api('/api/push', { subscription: null }); } catch { /* nic */ }
  S.sync.push = false; persist();
}

async function loadDevices() {
  if (ui.devLoading) return;
  ui.devLoading = true;
  try { const me = await api('/api/me'); ui.devices = me.devices; if (S.sync && me.code) S.sync.code = me.code; persist(); }
  catch { ui.devices = []; }
  finally { ui.devLoading = false; ui.devAt = Date.now(); softRender(); }
}

function pFamily() {
  if (!SYNC_AVAILABLE) {
    return `<section class="card"><h3>📱 Połącz telefony rodziny</h3>
      <p class="muted">Synchronizacja działa w pełnej wersji aplikacji pod adresem <a href="https://ogi.com.pl">ogi.com.pl</a>.</p></section>`;
  }
  const sy = S.sync;
  if (!sy?.token) {
    return `<section class="card"><h3>📱 Połącz telefony rodziny</h3>
      <p class="muted small">Rodzic i dziecko widzą te same zadania, punkty i kieszonkowe – każde na swoim telefonie. Bez e-maili i haseł, wystarczy kod rodziny.</p>
      <ol class="small muted" style="padding-left:18px;margin:8px 0 14px"><li>Na tym telefonie utwórz rodzinę.</li><li>Na telefonie dziecka, drugiego rodzica albo opiekuna (np. babci) wybierz „Mam kod” i wpisz kod.</li></ol>
      <button class="btn block" data-act="famCreate">➕ Utwórz rodzinę</button>
      <div style="height:10px"></div>
      <button class="btn ghost block" data-act="famJoin">🔑 Mam już kod rodziny</button></section>`;
  }
  if (!ui.devLoading && (!ui.devAt || Date.now() - ui.devAt > 30000)) setTimeout(loadDevices, 0);
  const roleLabel = sy.role === 'parent' ? `${careIco(sy.label)} ${esc(careName(sy.label))}` : sy.role === 'kid' ? `${kidById(sy.kid)?.avatar || '👧'} Telefon dziecka: ${esc(kidById(sy.kid)?.name || '')}` : '🏠 Wspólny';
  const last = sy.lastOk ? new Date(sy.lastOk).toTimeString().slice(0, 5) : '–';
  const dirty = Object.keys(sy.dirty || {}).length;
  const status = sy.error ? `<span class="sync-dot err"></span>Problem: ${esc(sy.error)}`
    : !navigator.onLine ? '<span class="sync-dot off"></span>Brak internetu – zmiany wyślą się później'
      : `<span class="sync-dot"></span>Zsynchronizowano o ${last}${dirty ? ` · w kolejce: ${dirty}` : ''}`;
  const roleIco = (d) => (d.role === 'parent' ? careIco(d.label) : d.role === 'kid' ? kidById(d.kid)?.avatar || '👧' : '🏠');
  const roleTxt = (d) => (d.role === 'parent' ? esc(careName(d.label)) : d.role === 'kid' ? `Dziecko: ${esc(kidById(d.kid)?.name || '?')}` : 'Wspólny');
  return `<section class="card"><h3>🔑 Kod rodziny</h3>
      <p class="muted small" style="margin:6px 0 0">Na telefonie dziecka, drugiego rodzica lub opiekuna: otwórz OGI → „Mam kod” i wpisz:</p>
      <div class="family-code">${esc(sy.code || '')}</div>
      <div class="grid2"><button class="btn sm blue" data-act="famShare">📤 Wyślij kod</button><button class="btn sm ghost" data-act="famNewCode">🔄 Nowy kod</button></div></section>
    <section class="card"><h3>📱 Ten telefon</h3>
      <div class="row" style="margin-top:8px"><div class="grow"><b>${roleLabel}</b></div><button class="btn sm ghost" data-act="roleSheet">Zmień</button></div></section>
    <section class="card"><h3>🔔 Przypomnienia z serwera</h3>
      <p class="muted small">Przychodzą nawet przy zamkniętej aplikacji: obowiązki 15 min przed terminem, zajęcia 30 min przed i po zakończeniu${sy.role === 'parent' ? ', a rodzicowi – prośby o zatwierdzenie' : ''}.${IS_IOS ? ' Na iPhonie działa po dodaniu OGI do ekranu początkowego.' : ''}</p>
      ${sy.push
        ? '<div class="grid2"><button class="btn sm blue" data-act="pushTest">🔔 Wyślij próbne</button><button class="btn sm ghost danger" data-act="pushOff">Wyłącz</button></div>'
        : '<button class="btn block" data-act="pushOn">🔔 Włącz przypomnienia</button>'}</section>
    <section class="card"><h3>🔄 Synchronizacja</h3>
      <p class="small" style="margin:8px 0">${status}</p>
      <button class="btn sm ghost block" data-act="syncNow">Synchronizuj teraz</button>
      <h4 style="margin:14px 0 6px">Telefony w rodzinie</h4>
      <div class="list">${ui.devices ? ui.devices.map((d) => `<div class="item"><span class="i-ico">${roleIco(d)}</span>
        <div class="grow"><div class="i-title">${roleTxt(d)}${d.me ? ' <span class="chip ok">ten telefon</span>' : ''}</div>
        <div class="i-sub">ostatnio: ${new Date(d.lastSeen).toLocaleString('pl-PL', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })}${d.push ? ' · 🔔' : ''}</div></div></div>`).join('') : '<div class="muted small">Wczytywanie…</div>'}</div>
    </section>
    <button class="btn ghost danger block" data-act="famLeave">Odłącz ten telefon od rodziny</button>`;
}

/* ---------- reminders ---------- */
function reminderEvents(kidId) {
  const now = new Date(), r = recOf(kidId, dkey(now)), ev = [];
  for (const t of tasksFor(kidId, now)) {
    if (!t.time || r[t.id]) continue;
    const T = toMin(t.time);
    const body = t.id === 'phone' ? `Za 15 minut odkładamy telefon (do ${t.time}). +${t.points} pkt!` : t.id === 'bath' ? `Czas na kąpiel i piżamę – do ${t.time}. +${t.points} pkt!` : `Zostało 15 minut (do ${t.time}). +${t.points} pkt!`;
    ev.push({ key: `t:${t.id}`, at: T - 15, title: `${t.icon} ${t.title}`, body });
  }
  for (const a of actsFor(kidId, now)) {
    const T = toMin(a.time);
    if (!r[`a:${a.id}:r`]) ev.push({ key: `a:${a.id}:r`, at: T - 30, title: `${a.icon} Za 30 min: ${a.name}!`, body: 'Spakuj torbę i oznacz gotowość 🎒', color: a.color });
    if (!r[`a:${a.id}:d`]) ev.push({ key: `a:${a.id}:d`, at: T + a.duration, title: `${a.icon} Jak było na: ${a.name}?`, body: 'Odhacz zajęcia i zgarnij punkty ✅', color: a.color });
  }
  return ev;
}

function checkReminders() {
  const dk = dkey(new Date()), m = nowMin();
  for (const k of Object.keys(S.fired)) if (k !== dk) delete S.fired[k];
  const fired = (S.fired[dk] ??= {});
  let changed = false;
  for (const kid of S.kids) {
    for (const ev of reminderEvents(kid.id)) {
      const fk = `${kid.id}|${ev.key}`;
      if (fired[fk] || m < ev.at || m > ev.at + 10) continue;
      fired[fk] = true; changed = true;
      const who = S.kids.length > 1 ? `${kid.avatar} ${kid.name}: ` : '';
      toast(who + ev.title, ev.body, ev.color);
      notify(who + ev.title, ev.body, fk);
    }
  }
  if (changed) { save(); ding(false); }
}

async function notify(title, body, tag) {
  if (S.sync?.push && tag) return; // przypomnienia wysyła serwer – bez dublowania
  if (!S.settings.notify || !('Notification' in window) || Notification.permission !== 'granted') return;
  try {
    const reg = await navigator.serviceWorker?.getRegistration();
    const opts = { body, tag, icon: 'icon-192.png', vibrate: [100, 50, 100] };
    if (reg) reg.showNotification(title, opts); else new Notification(title, opts);
  } catch { /* ignoruj */ }
}

function toast(title, body, color = '#FF9600', mood = 'happy') {
  const el = document.createElement('div');
  el.className = 'toast';
  el.style.borderLeftColor = color;
  el.innerHTML = `${mascot(mood, 44)}<div class="grow"><div class="tt">${esc(title)}</div><div class="tb">${esc(body)}</div></div>`;
  const kill = () => { el.classList.add('out'); setTimeout(() => el.remove(), 260); };
  el.addEventListener('click', kill);
  $('#toasts').appendChild(el);
  setTimeout(kill, 6000);
}

/* ---------- FX: sound, confetti, float ---------- */
let actx;
function ding(up = true, fanfare = false) {
  if (!S.settings.sound) return;
  try {
    actx ??= new (window.AudioContext || window.webkitAudioContext)();
    const t0 = actx.currentTime;
    const notes = fanfare ? [523, 659, 784, 1047, 1319] : up ? [880, 1320] : [660, 880, 660];
    notes.forEach((f, i) => {
      const o = actx.createOscillator(), g = actx.createGain(), t = t0 + i * (fanfare ? 0.11 : 0.08);
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.exponentialRampToValueAtTime(0.22, t + 0.015);
      g.gain.exponentialRampToValueAtTime(0.0001, t + 0.28);
      o.connect(g).connect(actx.destination);
      o.start(t); o.stop(t + 0.3);
    });
  } catch { /* brak audio */ }
}

const cv = $('#confetti'), cx = cv.getContext('2d');
let parts = [], rafOn = false;
function sizeCanvas() { cv.width = innerWidth * devicePixelRatio; cv.height = innerHeight * devicePixelRatio; cx.setTransform(devicePixelRatio, 0, 0, devicePixelRatio, 0, 0); }
addEventListener('resize', sizeCanvas); sizeCanvas();
function confettiBurst(x, y, n = 30) {
  const cols = ['#58CC02', '#1CB0F6', '#FF9600', '#FF4B4B', '#CE82FF', '#FFC800', '#FF86D0'];
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2, s = 3 + Math.random() * (n > 60 ? 9 : 6);
    parts.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s - 4, r: 4 + Math.random() * 5, c: cols[i % cols.length], rot: Math.random() * 6, vr: (Math.random() - .5) * .4, life: 70 + Math.random() * 40 });
  }
  if (!rafOn) { rafOn = true; requestAnimationFrame(tickConfetti); }
}
function tickConfetti() {
  cx.clearRect(0, 0, innerWidth, innerHeight);
  parts = parts.filter((p) => p.life > 0 && p.y < innerHeight + 20);
  for (const p of parts) {
    p.vy += 0.25; p.vx *= 0.985; p.x += p.vx; p.y += p.vy; p.rot += p.vr; p.life--;
    cx.save(); cx.translate(p.x, p.y); cx.rotate(p.rot); cx.globalAlpha = Math.min(1, p.life / 30);
    cx.fillStyle = p.c; cx.fillRect(-p.r / 2, -p.r / 4, p.r, p.r / 2); cx.restore();
  }
  if (parts.length) requestAnimationFrame(tickConfetti); else { rafOn = false; cx.clearRect(0, 0, innerWidth, innerHeight); }
}
function floatPts(x, y, txt) {
  const el = document.createElement('div');
  el.className = 'float-pts'; el.textContent = `${txt} ⭐`;
  el.style.left = `${x}px`; el.style.top = `${y}px`;
  document.body.appendChild(el);
  setTimeout(() => el.remove(), 1000);
}

/* ---------- boot ---------- */
{ const h = location.hash.slice(1); if (['today', 'week', 'money', 'parent'].includes(h)) ui.tab = h; }
render();
checkReminders();
setInterval(() => {
  checkReminders();
  const dk = dkey(new Date());
  const typing = document.activeElement && ['INPUT', 'SELECT', 'TEXTAREA'].includes(document.activeElement.tagName);
  if ($('#sheet-wrap').hidden && !typing && (ui.tab !== 'parent' || dk !== ui.lastDate)) render();
  ui.lastDate = dk;
}, 30000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkReminders(); syncNow(); if ($('#sheet-wrap').hidden) render(); } });
addEventListener('online', () => syncNow());
setInterval(() => { if (!document.hidden) syncNow(); }, 15000);
if (S.sync?.token) syncNow();

if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}
