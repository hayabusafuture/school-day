// Page rendering for the four tabs.
const $ = id => document.getElementById(id);
const fmtDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
const fmtTime = t => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}.${String(m).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
};

let testAt = new URLSearchParams(location.search).get('at'); // e.g. 2027-01-11T10:00
let weekPick = null;  // selected day
let weekStart = null; // Monday of the first week shown, when paging
let monthPick = null; // month in the grid
let listFrom = null;  // first month of the list, when paged back before this month

function now() {
  if (testAt) return { iso: testAt.slice(0, 10), time: testAt.slice(11, 16) || '08:00' };
  const p = Object.fromEntries(new Intl.DateTimeFormat('en-CA', {
    timeZone: 'Asia/Singapore', year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', hourCycle: 'h23'
  }).formatToParts(new Date()).map(x => [x.type, x.value]));
  return { iso: `${p.year}-${p.month}-${p.day}`, time: `${p.hour}:${p.minute}` };
}

function statusLine(iso) {
  const d = dayInfo(iso);
  if (d.status === 'closed') return `Closed: ${d.reason}`;
  if (d.status === 'weekend') return 'Closed: weekend';
  if (d.status === 'unknown') return 'No school information for this date';
  if (d.status === 'early') return `Closes early at ${fmtTime(d.closes)} (${d.reason}). Care until 5.30pm only if requested beforehand.`;
  return `Open. Pick up by ${fmtTime(DATA.pickup)}.`;
}

const rows = items => `<ul class="rows">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const card = (inner, cls = '') => `<div class="card ${cls}">${inner}</div>`;
const dot = kind => `<span class="dot ${kind}"></span>`;
const LONG = { weekday: 'long', day: 'numeric', month: 'long' };

const EMOJI = [
  ['Eve of Chinese New Year', '🏮'], ['Chinese New Year', '🧧'], ["New Year's Eve", '🎆'], ["New Year's Day", '🎉'],
  ['Hari Raya Puasa', '🌙'], ['Hari Raya Haji', '🕌'], ['Good Friday', '✝️'], ['Labour Day', '🛠️'], ['Vesak Day', '🪷'],
  ['National Day', '🇸🇬'], ['Deepavali', '🪔'], ['Christmas', '🎄'], ['Development Day', '📚'], ["Teachers' Day", '🍎'],
  ["Children's Day", '🎈'], ['Graduation', '🎓'], ['Parent-teacher', '🤝'], ['Weekend', '🛝']
];
const emoji = text => (EMOJI.find(([key]) => text.includes(key)) || [null, '🏫'])[1];
const icon = text => `<span class="emoji" aria-hidden="true">${emoji(text)}</span>`;
const mark = iso => { const d = dayInfo(iso); return d.reason ? icon(d.reason) : dot(d.status); };

const statusCard = iso => card(`<div class="row">${mark(iso)}<span class="grow">${statusLine(iso)}</span></div>`, 'pad');

// Icon and colour for each activity. The colour shows the kind of activity.
const LOOK = {
  'Breakfast': ['🥣', 'food'], 'Lunch': ['🍱', 'food'], 'Tea break': ['🍎', 'food'],
  'Water Play': ['💦', 'water'], 'Sand Play': ['🏖️', 'move'], 'Bikes & Trikes': ['🚲', 'move'],
  'Fun & Move': ['🤸', 'move'], 'Playground': ['🛝', 'move'], 'Soccer Stars': ['⚽', 'move'],
  'Real World (CL)': ['🀄', 'words'], 'Real World (EL)': ['🔤', 'words'], 'Real World, BB Math (EL)': ['🔢', 'words'],
  'Readers Workshop': ['📖', 'words'], 'Author Study': ['✍️', 'words'], 'Library / story time': ['📚', 'words'],
  'Changemakers (CL)': ['🌏', 'explore'], 'Changemakers (EL)': ['🌍', 'explore'], 'Project Time (EL & CL)': ['🔍', 'explore'],
  'Music Around the World': ['🎵', 'create'], 'Theatre House': ['🎭', 'create'], 'Maker House': ['🔧', 'create'], 'Play Stations': ['🧩', 'create'],
  'Assembly / class meeting': ['👋', 'calm'], 'Class Reflection': ['💭', 'calm'], 'My Time': ['🎨', 'calm'],
  'Nap time': ['😴', 'rest'], 'Dismissal': ['🎒', 'calm'], 'Centre closes': ['🏠', 'calm']
};

function dayPlan(iso, clock) {
  if (!isSchoolDay(iso)) return statusCard(iso);
  const d = dayInfo(iso);
  let out = '';
  if (d.period.type !== 'term') {
    const soccer = weekday(iso) === DATA.soccer.day && iso <= DATA.soccer.to ? '<p>Soccer: holiday schedule not published yet.</p>' : '';
    out += card(`<p><strong>${d.period.name}</strong></p><p class="sub">The activity schedule has not been published. These are the usual routine times and may differ.</p>${soccer}`, 'pad');
  }
  if (weekday(iso) === DATA.soccer.day && iso < DATA.soccer.from)
    out += card(`<p>Soccer starts ${fmtDate(DATA.soccer.from, LONG)}, 4.00pm to 4.45pm.</p>`, 'pad');
  return out + `<ol class="timeline">` + timeline(iso).map(i => {
    const current = clock && i.end && clock >= i.start && clock < i.end;
    const meal = mealFor(iso, i.title);
    const rain = i.title === 'Water Play' ? rainAt(iso, i.start, now().iso) : null;
    const detail = [
      meal ? meal[1] + '.' : null,
      ABOUT[i.title],
      rain ? rain.text + ' Forecasts can change.' : null,
      i.title === 'Nap time' ? DATA.bringNap + '.' : null
    ].filter(Boolean);
    const chip = text => ` <span class="chip">${text}</span>`;
    const [glyph, kind] = LOOK[i.title] || ['⭐', 'calm'];
    return `<li class="slot ${kind}${current ? ' now' : ''}"><details data-key="${iso}-${i.start}">
      <summary><span class="emoji" aria-hidden="true">${glyph}</span><span class="grow"><strong>${i.title}</strong>${meal ? `<span class="dish">${meal[0]}</span>` : ''}<time>${fmtTime(i.start)}</time>${i.title === DATA.soccer.name ? chip('Enrichment') : ''}${current ? chip('Now') : ''}${rain?.wet ? chip('🌧️ Rain forecast') : ''}</span></summary>
      <div class="detail">${detail.map(x => `<p>${x}</p>`).join('')}</div></details></li>`;
  }).join('') + '</ol>';
}

const mondayOf = iso => addDays(iso, -((weekday(iso) + 6) % 7));
const SHORT = { day: 'numeric', month: 'short' };

function weekBlock(monday, selected, today) {
  const days = [0, 1, 2, 3, 4].map(n => addDays(monday, n));
  const buttons = days.map(d => {
    const info = dayInfo(d);
    const mark = info.status === 'closed' || info.status === 'early' ? info.status : info.event ? 'event' : '';
    const said = fmtDate(d, LONG) + (d === today ? ', today' : '') + (isSchoolDay(d) ? (info.status === 'early' ? ', closes early' : '') : ', closed');
    return `<button data-day="${d}" class="${isSchoolDay(d) ? '' : 'off'}${d === today ? ' today' : ''}" aria-pressed="${d === selected}" aria-label="${said}">${fmtDate(d, { weekday: 'short' })}<b>${Number(d.slice(8))}</b><span class="dot ${mark || 'none'}"></span></button>`;
  }).join('');
  return `<div class="days">${buttons}</div>`;
}

// Keep paging inside the weeks the school calendar covers.
const clampStart = iso => {
  const min = mondayOf(DATA.termStart), max = addDays(mondayOf(DATA.year + '-12-31'), -7);
  return iso < min ? min : iso > max ? max : iso;
};
const shownStart = () => { const { iso, time } = now(); return weekStart || mondayOf(focusDay(iso, time) || iso); };

function page(direction) {
  const from = shownStart(), to = clampStart(addDays(from, direction * 14));
  if (to === from) return;
  weekStart = to;
  weekPick = null;
  render();
  document.querySelector('#week .side').scrollTop = 0;
  const zone = document.querySelector('#week .swipe');
  if (zone) zone.classList.add(direction > 0 ? 'from-right' : 'from-left');
}

// A mostly sideways drag across the date area changes the period.
// No pinch zoom: iOS Safari only respects this if its pinch gestures are cancelled.
for (const type of ['gesturestart', 'gesturechange']) document.addEventListener(type, e => e.preventDefault());
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });

let touchFrom = null, touchZone = null;
document.addEventListener('touchstart', e => {
  touchZone = e.target.closest('.swipe');
  touchFrom = e.touches.length === 1 && touchZone ? [e.touches[0].clientX, e.touches[0].clientY] : null;
}, { passive: true });
document.addEventListener('touchend', e => {
  if (!touchFrom) return;
  const dx = e.changedTouches[0].clientX - touchFrom[0], dy = e.changedTouches[0].clientY - touchFrom[1];
  touchFrom = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) (touchZone.dataset.swipe === 'month' ? pageMonth : page)(dx < 0 ? 1 : -1);
});
document.addEventListener('touchcancel', () => { touchFrom = null; });

// iPad in landscape: two columns. Must match the media query in styles.css.
const wide = matchMedia('(orientation: landscape) and (min-width: 1000px) and (min-height: 600px)');

function weekView() {
  const { iso, time } = now();
  const home = focusDay(iso, time) || iso;
  const first = weekStart || mondayOf(home);
  const second = addDays(first, 7);
  const selected = weekPick || (weekStart ? weekStart : home);
  const last = addDays(second, 4);
  const range = `${fmtDate(first, first.slice(0, 7) === last.slice(0, 7) ? { day: 'numeric' } : SHORT)} – ${fmtDate(last, { day: 'numeric', month: 'short', year: 'numeric' })}`;
  // Meetings fall on Saturdays, which have no day button, so say so on the day.
  const event = dayInfo(iso).event;
  let out = '<div class="side">';
  out += event ? card(`<div class="row">${icon(event)}<span class="grow">Today: ${event}</span></div>`, 'pad') : '';

  out += `<div class="pin"><div class="swipe"><div class="weeknav"><button data-page="-1" aria-label="Earlier two weeks">‹</button>
    <strong>${range}</strong>
    <button data-page="1" aria-label="Later two weeks">›</button></div>`;
  out += weekBlock(first, selected, iso) + weekBlock(second, selected, iso) + '</div>';

  const when = selected === iso ? 'Today, ' : selected === addDays(iso, 1) ? 'Tomorrow, ' : '';
  // The date heading sits under the dates on a phone, and over the schedule on a wide screen.
  const title = `<h2>${when}${fmtDate(selected, LONG).replace(',', '')}</h2>`;
  out += (wide.matches ? '' : title) + '</div>';
  let head = wide.matches ? title : '';
  // On closed days the schedule column shows the status instead.
  const school = isSchoolDay(selected);
  if (school && dayInfo(selected).status !== 'open') head += statusCard(selected);
  if (school && MENU_IS_SAMPLE) head += `<p class="sub note">Meals shown are a sample from the 2026 menu.</p>`;
  // Lunch and weather go first, to help prepare.
  const lunch = when === 'Tomorrow, ' && mealFor(selected, 'Lunch');
  if (school && when) head += prepCard(selected, iso, time, lunch);
  if (!wide.matches) out += head;
  return `${out}</div><div class="main">${wide.matches ? head : ''}${dayPlan(selected, selected === iso ? time : null)}</div>`;
}

// Tomorrow's lunch and the weather, in one card.
function prepCard(selected, today, clock, lunch) {
  const { parts, outlook } = dayWeather(selected, today, clock);
  const row = (glyph, label, main, detail = '') => `<span class="emoji" aria-hidden="true">${glyph}</span><div><p class="lunch-label">${label}</p><p class="lunch-dish">${main}</p>${detail && `<p>${detail}</p>`}</div>`;
  const food = lunch ? row('🍱', 'Lunch', lunch[0], lunch[1] + '.') : '';
  const sky = parts.map(p => row(weatherIcon(p.text), p.label, p.text)).join('') + (outlook ? row(weatherIcon(outlook), 'Day outlook', outlook) : '');
  if (!food && !sky) return '';
  return `<div class="lunch">${food}${food && sky ? '<hr>' : ''}${sky}</div>`;
}

// This month, or the first school month before term.
const thisMonth = () => { const { iso } = now(); return (iso < DATA.termStart ? DATA.termStart : iso).slice(0, 7); };
const shownMonth = () => monthPick || thisMonth();
const listStart = () => listFrom && listFrom < thisMonth() ? listFrom : thisMonth();
const stepMonth = (month, n) => { const [y, m] = month.split('-').map(Number); return new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7); };
const monthName = month => fmtDate(month + '-01', { month: 'long', year: 'numeric' });

// The pinned month grid. It always has five rows, so its height never changes.
function monthGrid(month) {
  const { iso } = now();
  const [y, m] = month.split('-').map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = Array((weekday(month + '-01') + 6) % 7).fill('<td></td>');
  for (let n = 1; n <= count; n++) {
    const d = `${month}-${String(n).padStart(2, '0')}`;
    const info = dayInfo(d);
    const mark = info.status === 'closed' ? 'closed' : info.status === 'early' ? 'early' : info.event ? 'event'
      : info.status === 'weekend' ? 'weekend' : info.period && info.period.type !== 'term' ? 'holiday' : '';
    cells.push(`<td class="${mark}${d === iso ? ' today' : ''}"><span title="${info.event || info.reason || ''}">${n}</span></td>`);
  }
  cells.splice(35).forEach((cell, i) => { cells[i] = cell; }); // a sixth week wraps into the first row
  while (cells.length < 35) cells.push('<td></td>');
  let table = '';
  while (cells.length) table += `<tr>${cells.splice(0, 7).join('')}</tr>`;
  const arrow = (n, label, glyph, off) => `<button data-month="${stepMonth(month, n)}" aria-label="${label}" ${off ? 'disabled' : ''}>${glyph}</button>`;
  return `<div class="swipe" data-swipe="month"><div class="weeknav">${arrow(-1, 'Previous month', '‹', month <= DATA.year + '-01')}<strong>${monthName(month)}</strong>${arrow(1, 'Next month', '›', month >= DATA.year + '-12')}</div>`
    + card(`<table class="month"><tr>${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<th>${d}</th>`).join('')}</tr>${table}</table>` + legend()) + '</div>';
}

// One section per month to the end of the year, so the grid can follow the list.
function monthList(first) {
  const { iso } = now();
  const items = [
    ...Object.entries(DATA.closures).map(([d, r]) => [d, r, 'Closed', 'closed']),
    ...Object.entries(DATA.earlyClose).map(([d, e]) => [d, e.reason, 'Closes ' + fmtTime(e.time), 'early']),
    ...Object.entries(DATA.events).map(([d, t]) => [d, t, 'Event', 'event'])
  ].sort();
  let out = '';
  for (let mo = first; mo <= DATA.year + '-12'; mo = stepMonth(mo, 1)) {
    const inMonth = items.filter(([d]) => d.startsWith(mo) && (mo !== iso.slice(0, 7) || d >= iso));
    out += `<div class="month-sec" data-sec="${mo}"><h2>${monthName(mo)}</h2>` + (inMonth.length
      ? card(rows(inMonth.map(([d, t, what, kind]) => `<div class="row"><span class="datebox ${kind}">${fmtDate(d, { weekday: 'short' })}<b>${Number(d.slice(8))}</b></span><span class="grow"><strong>${t}</strong><span class="sub">${what}</span></span>${icon(t)}</div>`)))
      : card('<p class="sub">No closures or events.</p>', 'pad')) + '</div>';
  }
  return out;
}

// How far down the screen the pinned grid reaches once it has stuck.
// Side by side, the grid covers nothing, so it is just the top edge.
const gridBottom = pin => parseFloat(getComputedStyle(pin).top) + (wide.matches ? 0 : pin.offsetHeight);

// Month names in the list stick just under the grid.
function placeHeadings() {
  const el = document.querySelector('#calendar:not([hidden])');
  if (el) el.style.setProperty('--grid-bottom', gridBottom(el.querySelector('.calpin')) + 'px');
}

// Bring a month's entries to the top, just under the grid.
function scrollToMonth(month) {
  const pin = document.querySelector('#calendar .calpin');
  const section = document.querySelector(`#calendar [data-sec="${month}"]`);
  if (month === listStart()) window.scrollTo(0, 0);
  else window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY - gridBottom(pin));
}

function goMonth(to) {
  if (to < DATA.year + '-01' || to > DATA.year + '-12') return;
  const direction = to > shownMonth() ? 'from-right' : 'from-left';
  monthPick = to;
  if (to < listStart()) listFrom = to;
  render();
  scrollToMonth(to);
  document.querySelector('#calendar .swipe').classList.add(direction);
}
const pageMonth = direction => goMonth(stepMonth(shownMonth(), direction));

// The grid shows the month whose entries are at the top of the list.
function updateMonth() {
  const el = document.querySelector('#calendar:not([hidden])');
  if (!el) return;
  placeHeadings();
  const pin = el.querySelector('.calpin');
  const line = gridBottom(pin) + 40;
  const passed = [...el.querySelectorAll('.month-sec')].filter(s => s.getBoundingClientRect().top <= line);
  const month = window.scrollY > 0 && passed.length ? passed[passed.length - 1].dataset.sec : listStart();
  if (month === shownMonth()) return;
  monthPick = month;
  pin.innerHTML = monthGrid(month);
  delete el.dataset.html; // the page no longer matches the last full redraw
}
window.addEventListener('scroll', updateMonth, { passive: true });

const legend = () => `<div class="legend"><span>${dot('closed')}Closed</span><span>${dot('early')}Closes early</span><span>${dot('event')}Meeting</span><span>${dot('holiday')}Holiday programme</span></div>`;

function calendarView() {
  return `<div class="pin calpin">${monthGrid(shownMonth())}</div>`
    + `<div class="main">${monthList(listStart())}</div>`;
}

const TABS = ['week', 'calendar', 'info'];

// As you scroll, the pinned dates shrink to the selected week, in step with your finger.
// The height given up is added back as margin, so nothing below jumps.
function shrinkable(pin) {
  const weeks = [...pin.querySelectorAll('.days')];
  const keep = weeks.find(w => w.querySelector('[aria-pressed="true"]')) || weeks[0];
  const other = weeks.find(w => w !== keep);
  const margin = other === weeks[weeks.length - 1] ? 10 : 8; // as in styles.css
  return { keep, other, margin, height: other.scrollHeight };
}
// progress: 0 shows both weeks, 1 shows one.
function setShrink(pin, progress) {
  const { keep, other, margin, height } = shrinkable(pin);
  keep.style.cssText = '';
  other.style.cssText = progress
    ? `height:${height * (1 - progress)}px;margin-bottom:${margin * (1 - progress)}px;opacity:${1 - progress};${progress === 1 ? 'visibility:hidden' : ''}`
    : '';
  pin.style.marginBottom = progress ? (height + margin) * progress + 'px' : '';
}
function updatePin() {
  const pin = document.querySelector('#week:not([hidden]) .pin');
  if (!pin) return;
  if (wide.matches) return setShrink(pin, 0);
  const { margin, height } = shrinkable(pin);
  const before = pin.previousElementSibling ? pin.previousElementSibling.offsetHeight + 12 : 0;
  // The scroll position at which the dates reach the top and stick.
  const start = pin.closest('section').getBoundingClientRect().top + window.scrollY + before - parseFloat(getComputedStyle(pin).top);
  setShrink(pin, Math.min(1, Math.max(0, (window.scrollY - start) / (height + margin))));
}
window.addEventListener('scroll', updatePin, { passive: true });

// Bring the current activity to the top. Does nothing unless today's schedule is showing one.
function scrollToNow() {
  const row = document.querySelector('#week:not([hidden]) .slot.now');
  if (!row) return false;
  const list = row.parentElement;
  list.style.marginBottom = '';
  const pin = document.querySelector('#week .pin');
  setShrink(pin, wide.matches ? 0 : 1);
  const under = wide.matches ? document.querySelector('.statusfill').offsetHeight + document.querySelector('#week .main h2').offsetHeight + 4
    : parseFloat(getComputedStyle(pin).top) + pin.offsetHeight + 4;
  const top = row.getBoundingClientRect().top + window.scrollY - under;
  // Late in the day there is not enough list left below, so make room.
  const short = top + window.innerHeight - document.documentElement.scrollHeight;
  if (short > 0) list.style.marginBottom = short + 'px';
  window.scrollTo(0, top);
  updatePin();
  return true;
}
// Wait for the title font, which changes row heights.
const showNow = () => document.fonts.ready.then(scrollToNow);

function render() {
  const tab = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'week';
  const views = { week: weekView, calendar: calendarView };
  for (const name of Object.keys(views)) {
    const el = $(name);
    el.hidden = name !== tab;
    if (name !== tab) continue;
    const html = views[name]();
    if (el.dataset.html === html) continue; // leave opened rows alone
    const open = [...el.querySelectorAll('details[open]')].map(d => d.dataset.key);
    // Keep the date column where it was scrolled to.
    const scrolled = el.querySelector('.side')?.scrollTop;
    el.innerHTML = html;
    if (scrolled) el.querySelector('.side').scrollTop = scrolled;
    el.dataset.html = html;
    el.querySelectorAll('details').forEach(d => { d.open = open.includes(d.dataset.key); });
  }
  $('info').hidden = tab !== 'info';
  updatePin();
  placeHeadings();
  document.querySelector('nav').style.setProperty('--tab', tab === 'calendar' ? 1 : 0);
  document.querySelector('nav').classList.toggle('on-info', tab === 'info');
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === '#' + tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

// Rotating the iPad switches layouts.
wide.addEventListener('change', () => render());

document.addEventListener('click', e => {
  // Switching tabs adds no history, so swiping from the left edge has no previous page to go back to.
  const link = e.target.closest('a[href^="#"]');
  if (link) { e.preventDefault(); location.replace(link.getAttribute('href')); }
  // Tapping the Calendar tab jumps back to the current month.
  if (e.target.closest('a[href="#calendar"]')) { monthPick = listFrom = null; render(); window.scrollTo(0, 0); }
  // Tapping the Week tab jumps back to the current day.
  if (e.target.closest('a[href="#week"]')) { weekPick = weekStart = null; render(); window.scrollTo(0, 0); showNow(); }
  const button = e.target.closest('button');
  if (!button) return;
  const { day, month } = button.dataset;
  if (button.dataset.page) page(Number(button.dataset.page));
  if (day) weekPick = day;
  if (month) goMonth(month);
  if (day) render();
  if (day === now().iso) showNow();
});
$('test-at').addEventListener('change', e => { testAt = e.target.value || null; weekPick = weekStart = monthPick = listFrom = null; render(); });
$('test-clear').addEventListener('click', () => { $('test-at').value = ''; testAt = null; weekPick = weekStart = monthPick = listFrom = null; render(); });
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); showNow(); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { weekPick = weekStart = null; render(); showNow(); loadForecast(); } });
setInterval(() => { render(); loadForecast(); }, 60000);
if (testAt) $('test-at').value = testAt;
history.scrollRestoration = 'manual';
render();
showNow();
loadForecast();
