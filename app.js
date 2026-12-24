// Page rendering for the four tabs.
const $ = id => document.getElementById(id);
const fmtDate = (iso, opts = { weekday: 'short', day: 'numeric', month: 'short' }) =>
  new Intl.DateTimeFormat('en-GB', { ...opts, timeZone: 'UTC' }).format(new Date(iso + 'T00:00:00Z'));
const fmtTime = t => {
  const [h, m] = t.split(':').map(Number);
  return `${h % 12 || 12}.${String(m).padStart(2, '0')}${h < 12 ? 'am' : 'pm'}`;
};

let testAt = new URLSearchParams(location.search).get('at'); // e.g. 2027-01-11T10:00
let weekPick = null;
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
  if (d.status === 'early') return `Open, closes early at ${fmtTime(d.closes)} (${d.reason}). Care until 5.30pm only if requested beforehand.`;
  return `Open. Pick up by ${fmtTime(DATA.pickup)}.`;
}

const rows = items => `<ul class="rows">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const card = (inner, cls = '') => `<div class="card ${cls}">${inner}</div>`;
const dot = kind => `<span class="dot ${kind}"></span>`;
const LONG = { weekday: 'long', day: 'numeric', month: 'long' };

const statusCard = iso => card(`<div class="row">${dot(dayInfo(iso).status)}<span class="grow">${statusLine(iso)}</span></div>`, 'pad');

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
    const detail = [
      i.end ? `${fmtTime(i.start)} to ${fmtTime(i.end)}` : fmtTime(i.start),
      i.note,
      i.meal ? 'Menu not available yet.' : null,
      i.title === 'Water Play' ? 'Bring: ' + DATA.bringWater.join(', ').toLowerCase() + '.' : null,
      i.title === 'Nap time' ? DATA.bringNap + '.' : null
    ].filter(Boolean);
    return `<li class="slot${current ? ' now' : ''}${i.meal ? ' meal' : ''}"><details data-key="${iso}-${i.start}">
      <summary><time>${fmtTime(i.start)}</time><span class="grow">${i.title}${i.title === DATA.soccer.name ? ' <span class="chip">Enrichment</span>' : ''}${current ? ' <span class="chip">Now</span>' : ''}</span></summary>
      <div class="detail">${detail.map(x => `<p>${x}</p>`).join('')}</div></details></li>`;
  }).join('') + '</ol>');
}

function todayView() {
  const { iso, time } = now();
  let out = `<p class="eyebrow">${fmtDate(iso, LONG)}</p><h1>Today</h1>`;
  const school = isSchoolDay(iso);
  const nextDay = nextSchoolDay(iso);
  const over = school && focusDay(iso, time) !== iso; // after pick-up time

  if (iso < DATA.termStart) {
    out += card(`<p class="status">No school today</p><p class="sub">School term starts ${fmtDate(DATA.termStart)}.</p>`, 'pad');
  } else {
    out += over ? card('<p class="status">School day is over.</p>', 'pad') : statusCard(iso);
    const event = dayInfo(iso).event;
    if (event) out += card(`<p>Today: ${event}</p>`, 'pad');
  }

  if (school && !over) {
    const items = timeline(iso);
    const current = items.find(i => i.end && time >= i.start && time < i.end);
    const next = items.find(i => i.start > time);
    if (current || next) out += card(
      (current ? `<p class="label">Now</p><p class="big">${current.title}</p><p class="sub">Until ${fmtTime(current.end)}</p>` : '') +
      (next ? `<p class="sub">Next: ${next.title} at ${fmtTime(next.start)}</p>` : ''), 'pad');
  }

  // After pick-up time and on closed days, show the next school day instead.
  const ahead = over || !school;
  const shown = ahead ? nextDay : iso;
  if (ahead && shown) out += `<h2>${shown === addDays(iso, 1) ? 'Tomorrow, ' : 'Next school day: '}${fmtDate(shown)}</h2>${statusCard(shown)}`;
  if (shown) {
    out += `<h2>Menu</h2>${card('<p class="sub">Menu not available yet.</p>', 'pad')}`;
    out += `<h2>Schedule</h2>${dayPlan(shown, ahead ? null : time)}`;
  }

  const closure = Object.keys(DATA.closures).sort().find(d => d > iso && weekday(d) % 6 !== 0);
  if (closure) out += `<h2>Next closure</h2>${card(rows([`<div class="row">${dot('closed')}<span class="grow">${DATA.closures[closure]}</span><span class="sub">${fmtDate(closure)}</span></div>`]))}`;
  return out;
}

function weekView() {
  const { iso, time } = now();
  const selected = weekPick || focusDay(iso, time) || iso;
  const monday = addDays(selected, -((weekday(selected) + 6) % 7));
  const days = [0, 1, 2, 3, 4].map(n => addDays(monday, n));
  return `<p class="eyebrow">Nursery</p><h1>Week</h1>
    <div class="weeknav"><button data-week="${addDays(selected, -7)}" aria-label="Previous week">‹</button>
    <strong>${fmtDate(days[0], { day: 'numeric', month: 'short' })} – ${fmtDate(days[4], { day: 'numeric', month: 'short', year: 'numeric' })}</strong>
    <button data-week="${addDays(selected, 7)}" aria-label="Next week">›</button></div>
    <div class="days">${days.map(d => `<button data-week="${d}" class="${isSchoolDay(d) ? '' : 'off'}" aria-pressed="${d === selected}" aria-label="${fmtDate(d, LONG)}${isSchoolDay(d) ? '' : ', closed'}">${fmtDate(d, { weekday: 'short' })}<b>${Number(d.slice(8))}</b></button>`).join('')}</div>
    <h2>${fmtDate(selected, LONG)}</h2>
    ${isSchoolDay(selected) ? statusCard(selected) : ''}
    ${dayPlan(selected, selected === iso ? time : null)}`;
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
      `<div class="row">${dot(kind)}<span class="grow">${t}<br><span class="sub">${what}</span></span><span class="sub">${fmtDate(d)}</span></div>`)))).join('');
    return out + '<p class="note">The school says its closure dates may change.</p>';
  }

  if (calMode === 'terms') return out + card(rows(DATA.periods.map(p =>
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
    if (['closed', 'early', 'event'].includes(mark)) notes.push(`<div class="row">${dot(mark)}<span class="grow">${info.event || info.reason}</span><span class="sub">${fmtDate(d)}</span></div>`);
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

const TABS = ['today', 'week', 'calendar', 'info'];

function render() {
  const tab = TABS.includes(location.hash.slice(1)) ? location.hash.slice(1) : 'today';
  const views = { today: todayView, week: weekView, calendar: calendarView };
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
  const button = e.target.closest('button');
  if (!button) return;
  const { week, month, mode } = button.dataset;
  if (week) weekPick = week;
  if (month) monthPick = month;
  if (mode) calMode = mode;
  if (week || month || mode) render();
});
$('test-at').addEventListener('change', e => { testAt = e.target.value || null; weekPick = monthPick = null; render(); });
$('test-clear').addEventListener('click', () => { $('test-at').value = ''; testAt = null; weekPick = monthPick = null; render(); });
window.addEventListener('hashchange', () => { render(); window.scrollTo(0, 0); });
document.addEventListener('visibilitychange', () => { if (!document.hidden) render(); });
setInterval(render, 60000);
if (testAt) $('test-at').value = testAt;
render();
