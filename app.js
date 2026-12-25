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
let monthPick = null;
let calMode = 'list';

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
  return out + card(`<ol class="rows">` + timeline(iso).map(i => {
    const current = clock && i.end && clock >= i.start && clock < i.end;
    const meal = mealFor(iso, i.title);
    const rain = i.title === 'Water Play' ? rainAt(iso, i.start, now().iso) : null;
    const detail = [
      meal ? meal[1] + '.' : null,
      ABOUT[i.title],
      rain ? rain.text + ' Forecasts can change.' : null,
      i.title === 'Water Play' ? 'Bring: ' + DATA.bringWater.join(', ').toLowerCase() + '.' : null,
      i.title === 'Nap time' ? DATA.bringNap + '.' : null
    ].filter(Boolean);
    const chip = text => ` <span class="chip">${text}</span>`;
    return `<li class="slot${current ? ' now' : ''}${i.meal ? ' meal' : ''}"><details data-key="${iso}-${i.start}">
      <summary><time>${fmtTime(i.start)}</time><span class="grow">${i.title}${i.title === DATA.soccer.name ? chip('Enrichment') : ''}${current ? chip('Now') : ''}${rain?.wet ? chip('🌧️ Rain forecast') : ''}${meal ? `<span class="dish">${meal[0]}</span>` : ''}</span></summary>
      <div class="detail">${detail.map(x => `<p>${x}</p>`).join('')}</div></details></li>`;
  }).join('') + '</ol>');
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
  const zone = document.querySelector('#week .swipe');
  if (zone) zone.classList.add(direction > 0 ? 'from-right' : 'from-left');
}

// A mostly sideways drag across the date area changes the period.
let touchFrom = null;
document.addEventListener('touchstart', e => {
  touchFrom = e.touches.length === 1 && e.target.closest('.swipe') ? [e.touches[0].clientX, e.touches[0].clientY] : null;
}, { passive: true });
document.addEventListener('touchend', e => {
  if (!touchFrom) return;
  const dx = e.changedTouches[0].clientX - touchFrom[0], dy = e.changedTouches[0].clientY - touchFrom[1];
  touchFrom = null;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) page(dx < 0 ? 1 : -1);
});
document.addEventListener('touchcancel', () => { touchFrom = null; });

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
  let out = event ? card(`<div class="row">${icon(event)}<span class="grow">Today: ${event}</span></div>`, 'pad') : '';

  out += `<div class="swipe"><div class="weeknav"><button data-page="-1" aria-label="Earlier two weeks">‹</button>
    <strong>${range}</strong>
    <button data-page="1" aria-label="Later two weeks">›</button></div>`;
  out += weekBlock(first, selected, iso) + weekBlock(second, selected, iso) + '</div>';

  out += `<h2>${fmtDate(selected, LONG)}</h2>`;
  if (dayInfo(selected).status !== 'open') out += statusCard(selected);
  if (!isSchoolDay(selected)) return out;
  if (MENU_IS_SAMPLE) out += `<p class="sub note">Meals shown are a sample from the 2026 menu.</p>`;
  return out + dayPlan(selected, selected === iso ? time : null);
}

function calendarView() {
  const { iso } = now();
  let out = `<p class="eyebrow">${DATA.year}</p><h1>Calendar</h1><div class="segmented">${[['list', 'Coming up'], ['month', 'Month'], ['terms', 'Terms']].map(([k, t]) => `<button data-mode="${k}" aria-pressed="${calMode === k}">${t}</button>`).join('')}</div>`;

  if (calMode === 'list') {
    const upcoming = [
      ...Object.entries(DATA.closures).map(([d, r]) => [d, r, 'closed', 'Closed']),
      ...Object.entries(DATA.earlyClose).map(([d, e]) => [d, e.reason, 'early', 'Closes ' + fmtTime(e.time)]),
      ...Object.entries(DATA.events).map(([d, t]) => [d, t, 'event', 'Event'])
    ].filter(([d]) => d >= iso).sort();
    const months = [...new Set(upcoming.map(([d]) => d.slice(0, 7)))];
    out += months.map(mo => `<h2>${fmtDate(mo + '-01', { month: 'long', year: 'numeric' })}</h2>` + card(rows(upcoming.filter(([d]) => d.startsWith(mo)).map(([d, t, kind, what]) =>
      `<div class="row">${icon(t)}<span class="grow">${t}<br><span class="sub">${what}</span></span><span class="sub">${fmtDate(d)}</span></div>`)))).join('');
    return out;
  }

  if (calMode === 'terms') return out + card(rows(DATA.periods.filter(p => p.type !== 'childcare').map(p =>
    `<div class="row">${dot(p.type === 'term' ? 'open' : 'holiday')}<span class="grow">${p.name}<br><span class="sub">${fmtDate(p.from)} to ${fmtDate(p.to)}</span></span></div>`)));

  const month = monthPick || (iso < DATA.termStart ? DATA.termStart : iso).slice(0, 7);
  const [y, m] = month.split('-').map(Number);
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const cells = Array((weekday(month + '-01') + 6) % 7).fill('<td></td>');
  const notes = [];
  for (let n = 1; n <= count; n++) {
    const d = `${month}-${String(n).padStart(2, '0')}`;
    const info = dayInfo(d);
    const mark = info.status === 'closed' ? 'closed' : info.status === 'early' ? 'early' : info.event ? 'event'
      : info.status === 'weekend' ? 'weekend' : info.period && info.period.type !== 'term' ? 'holiday' : '';
    if (['closed', 'early', 'event'].includes(mark)) notes.push(`<div class="row">${icon(info.event || info.reason)}<span class="grow">${info.event || info.reason}</span><span class="sub">${fmtDate(d)}</span></div>`);
    cells.push(`<td class="${mark}${d === iso ? ' today' : ''}"><span title="${info.event || info.reason || ''}">${n}</span></td>`);
  }
  let table = '';
  while (cells.length) table += `<tr>${cells.splice(0, 7).join('')}</tr>`;
  const step = n => new Date(Date.UTC(y, m - 1 + n, 1)).toISOString().slice(0, 7);
  const arrow = (n, label, glyph, off) => `<button data-month="${step(n)}" aria-label="${label}" ${off ? 'disabled' : ''}>${glyph}</button>`;

  out += `<div class="weeknav">${arrow(-1, 'Previous month', '‹', month <= DATA.year + '-01')}<strong>${fmtDate(month + '-01', { month: 'long', year: 'numeric' })}</strong>${arrow(1, 'Next month', '›', month >= DATA.year + '-12')}</div>`;
  out += card(`<table class="month"><tr>${['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(d => `<th>${d}</th>`).join('')}</tr>${table}</table>
    <div class="legend"><span>${dot('closed')}Closed</span><span>${dot('early')}Closes early</span><span>${dot('event')}Meeting</span><span>${dot('holiday')}Holiday programme (outlined)</span></div>`);
  return out + (notes.length ? card(rows(notes)) : '');
}

const TABS = ['week', 'calendar', 'info'];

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
    el.innerHTML = html;
    el.dataset.html = html;
    el.querySelectorAll('details').forEach(d => { d.open = open.includes(d.dataset.key); });
  }
  $('info').hidden = tab !== 'info';
  document.querySelector('nav').style.setProperty('--tab', TABS.indexOf(tab));
  document.querySelectorAll('nav a').forEach(a => {
    if (a.hash === '#' + tab) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
}

document.addEventListener('click', e => {
  // Tapping the Week tab jumps back to the current day.
  if (e.target.closest('a[href="#week"]')) { weekPick = weekStart = null; render(); window.scrollTo(0, 0); }
  const button = e.target.closest('button');
  if (!button) return;
  const { day, month, mode } = button.dataset;
  if (button.dataset.page) page(Number(button.dataset.page));
  if (day) weekPick = day;
  if (month) monthPick = month;
  if (mode) calMode = mode;
  if (day || month || mode) render();
});
$('test-at').addEventListener('change', e => { testAt = e.target.value || null; weekPick = weekStart = monthPick = null; render(); });
$('test-clear').addEventListener('click', () => { $('test-at').value = ''; testAt = null; weekPick = weekStart = monthPick = null; render(); });
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) { weekPick = weekStart = null; render(); loadForecast(); } });
setInterval(() => { render(); loadForecast(); }, 60000);
if (testAt) $('test-at').value = testAt;
render();
loadForecast();
