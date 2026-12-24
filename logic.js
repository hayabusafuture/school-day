// Date rules. No page code here, so it can be tested on its own.
const toDate = iso => new Date(iso + 'T00:00:00Z');
const toIso = date => date.toISOString().slice(0, 10);
const addDays = (iso, n) => { const d = toDate(iso); d.setUTCDate(d.getUTCDate() + n); return toIso(d); };
const weekday = iso => toDate(iso).getUTCDay(); // 0 Sunday .. 6 Saturday

function dayInfo(iso) {
  const info = { iso, event: DATA.events[iso] || null, period: null };
  if (!iso.startsWith(DATA.year + '-')) return { ...info, status: 'unknown' };
  info.period = DATA.periods.find(p => iso >= p.from && iso <= p.to) || null;
  if (DATA.closures[iso]) return { ...info, status: 'closed', reason: DATA.closures[iso] };
  if (weekday(iso) === 0 || weekday(iso) === 6) return { ...info, status: 'weekend', reason: 'Weekend' };
  if (!info.period) return { ...info, status: 'unknown' };
  const early = DATA.earlyClose[iso];
  if (early) return { ...info, status: 'early', reason: early.reason, closes: early.time };
  return { ...info, status: 'open' };
}

const isSchoolDay = iso => ['open', 'early'].includes(dayInfo(iso).status);

function nextSchoolDay(iso) {
  let d = iso < DATA.termStart ? addDays(DATA.termStart, -1) : iso;
  for (let i = 0; i < 40; i++) {
    d = addDays(d, 1);
    if (isSchoolDay(d)) return d;
  }
  return null;
}

// Which day the Today tab should show for a given date and time.
function focusDay(iso, time) {
  const info = dayInfo(iso);
  const end = info.status === 'early' ? info.closes : DATA.pickup;
  if (isSchoolDay(iso) && time < end) return iso;
  return nextSchoolDay(iso);
}

const hasSoccer = iso => {
  const s = DATA.soccer;
  return weekday(iso) === s.day && iso >= s.from && iso <= s.to && isSchoolDay(iso);
};

function timeline(iso) {
  const info = dayInfo(iso);
  if (!isSchoolDay(iso)) return [];
  const day = weekday(iso);
  const regular = info.period.type === 'term';
  let items = [];
  for (const [start, title, extra = {}] of DATA.timetable) {
    // Outside term time only the rows that are the same every day are known.
    if (!regular && typeof title !== 'string') continue;
    const name = typeof title === 'string' ? title : title[day];
    if (name) items.push({ start, title: name, ...extra });
  }
  if (regular && hasSoccer(iso)) {
    const s = DATA.soccer;
    const after = items.find(i => i.start === '16:30');
    after.start = s.end;
    items.push({ start: s.start, title: s.name, note: 'Enrichment, until 4.45pm. Runs during Readers Workshop.' });
    items.sort((a, b) => a.start.localeCompare(b.start));
  }
  if (info.status === 'early') {
    items = items.filter(i => i.start < info.closes);
    items.push({ start: info.closes, title: 'Centre closes' });
  }
  return items.map((item, i) => ({ ...item, end: items[i + 1] ? items[i + 1].start : null }));
}

if (typeof module !== 'undefined') module.exports = { addDays, weekday, dayInfo, isSchoolDay, nextSchoolDay, focusDay, hasSoccer, timeline };
