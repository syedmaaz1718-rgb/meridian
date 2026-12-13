import { fetchText, normalize, isTechish, isJunkListing } from '../util.js';

function unfold(ics) {
  return ics.replace(/\r\n[ \t]/g, '').split(/\r?\n/);
}

function icsDate(v) {
  // 20261215T123000Z or 20261215
  const m = v.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})(Z)?)?/);
  if (!m) return null;
  const [, y, mo, d, h = '00', mi = '00', s = '00', z] = m;
  return z ? `${y}-${mo}-${d}T${h}:${mi}:${s}.000Z` : `${y}-${mo}-${d}T${h}:${mi}:${s}+05:30`;
}

export async function fetchMeetup(city) {
  const groups = city.meetup || [];
  const out = [];
  for (const g of groups) {
    const ics = await fetchText(`https://www.meetup.com/${g}/events/ical/`, { timeout: 12000 });
    if (!ics) continue;
    const lines = unfold(ics);
    let cur = null;
    const now = Date.now();
    for (const line of lines) {
      if (line === 'BEGIN:VEVENT') { cur = {}; continue; }
      if (line === 'END:VEVENT') {
        if (cur && cur.SUMMARY && cur.DTSTART) {
          const starts = icsDate(cur.DTSTART);
          if (starts && new Date(starts).getTime() >= now - 6 * 3600e3 && !isJunkListing(cur.SUMMARY) && isTechish(`${cur.SUMMARY} ${cur.DESCRIPTION || ''}`)) {
            out.push(normalize({
              title: cur.SUMMARY.replace(/\\,/g, ',').trim(),
              starts_at: new Date(starts).toISOString(),
              ends_at: cur.DTEND ? new Date(icsDate(cur.DTEND)).toISOString() : null,
              venue: (cur.LOCATION || '').replace(/\\,/g, ',') || null,
              area: city.name,
              city_slug: city.slug,
              city_name: city.name,
              registration_url: cur.URL || `https://www.meetup.com/${g}/events/`,
              source: 'meetup',
              source_id: cur.UID || null,
              description: null,
              venue_online: /online|virtual|zoom|webinar/i.test(cur.LOCATION || ''),
            }));
          }
        }
        cur = null; continue;
      }
      if (!cur) continue;
      const i = line.indexOf(':');
      if (i < 0) continue;
      const key = line.slice(0, i).replace(/;[A-Z]+=.*$/, '');
      const val = line.slice(i + 1);
      if (!(key in cur)) cur[key] = val;
    }
  }
  return { events: out, note: `${groups.length} groups` };
}
