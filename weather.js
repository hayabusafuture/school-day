// NEA forecasts from data.gov.sg, used for outdoor water play: today and up to two days ahead.
const NEA = 'https://api-open.data.gov.sg/v2/real-time/api/';
const REGION = 'south';
let forecast = { day: null, outlook: null, at: 0 };

async function loadForecast() {
  if (Date.now() - forecast.at < 30 * 60000) return;
  forecast.at = Date.now();
  const get = async name => (await (await fetch(NEA + name, { signal: AbortSignal.timeout(10000) })).json()).data.records[0];
  const [day, outlook] = await Promise.allSettled([get('twenty-four-hr-forecast'), get('four-day-outlook')]);
  forecast.day = day.status === 'fulfilled' ? day.value : null;
  forecast.outlook = outlook.status === 'fulfilled' ? outlook.value : null;
  if (!forecast.day && !forecast.outlook) forecast.at = 0; // try again next time
  render();
}

const isWet = text => /rain|shower|thunder|drizzle/i.test(text);

// What to say about rain at a given time on a given date, or null if NEA has nothing for it.
function rainAt(iso, time, today) {
  const ahead = (toDate(iso) - toDate(today)) / 86400000;
  if (ahead < 0 || ahead > 2) return null;
  const when = Date.parse(`${iso}T${time}:00+08:00`);
  const period = forecast.day?.periods.find(p => Date.parse(p.timePeriod.start) <= when && when < Date.parse(p.timePeriod.end));
  if (period) {
    const text = period.regions[REGION].text;
    return { wet: isWet(text), text: `NEA forecast, ${REGION} Singapore, ${period.timePeriod.text}: ${text}.` };
  }
  const later = forecast.outlook?.forecasts.find(f => f.timestamp.slice(0, 10) === iso);
  if (!later) return null;
  const text = later.forecast.summary || later.forecast.text;
  // The outlook covers the whole day, so afternoon rain says nothing about a morning activity.
  return { wet: isWet(text) && !/afternoon|evening|night/i.test(text), text: `NEA outlook for the whole day: ${text}.` };
}
