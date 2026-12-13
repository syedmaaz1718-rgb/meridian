import { fetchText, normalize, isTechish, isJunkListing } from '../util.js';

// AllEvents city "technology" pages are plain HTML: one <li class="event-card"> per event
// carrying data-link, the name, a date line and a venue line. No key, no JSON API.
const MONTHS = { jan: 0, feb: 1, mar: 2, apr: 3, may: 4, jun: 5, jul: 6, aug: 7, sep: 8, oct: 9, nov: 10, dec: 11 };

function parseDate(text) {
  // "Wed, 20 Jan, 2027 - 06:30 PM"
  const m = text.match(/(\d{1,2})\s+([A-Za-z]{3})[a-z]*,?\s+(\d{4})(?:\s*-\s*(\d{1,2}):(\d{2})\s*(AM|PM))?/i);
  if (!m) return null;
  const [, d, mon, y, hh, mm, ap] = m;
  const month = MONTHS[mon.toLowerCase()];
  if (month == null) return null;
  let hour = hh ? Number(hh) : 0;
  if (ap) { const p = ap.toUpperCase(); if (p === 'PM' && hour < 12) hour += 12; if (p === 'AM' && hour === 12) hour = 0; }
  const iso = new Date(Date.UTC(Number(y), month, Number(d), hour - 5, Number(mm || 0) - 30));
  return isNaN(iso.getTime()) ? null : iso.toISOString();
}

function text(html) {
  let s = html.replace(/<[^>]*>/g, ' ');
  for (let i = 0; i < 2; i++) {
    s = s.replace(/&amp;/g, '&').replace(/&#39;/g, "'").replace(/&quot;/g, '"').replace(/&nbsp;/g, ' ')
         .replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#(\d+);/g, (_, d) => String.fromCharCode(Number(d)));
  }
  return s.replace(/\s+/g, ' ').trim();
}

export async function fetchAllEvents(city) {
  const slug = city.allevents;
  if (!slug) return { events: [], note: 'no allevents slug' };
  const html = await fetchText(`https://allevents.in/${slug}/technology`, { timeout: 15000 });
  if (!html) return { events: [], note: 'page failed' };
  const out = [];
  const re = /<li class="event-card[^"]*"[^>]*data-link="([^"]+)"[^>]*data-name="([^"]*)"[\s\S]*?<div class="date"[^>]*>([\s\S]*?)<\/div>[\s\S]*?<div class="location[^"]*"[^>]*>([\s\S]*?)<\/div>/g;
  let m;
  const now = Date.now();
  while ((m = re.exec(html))) {
    const [, link, name, dateText, locText] = m;
    const starts = parseDate(text(dateText));
    if (!starts || new Date(starts).getTime() < now - 12 * 3600e3) continue;
    const title = text(name) || text(link.split('/').slice(-2, -1)[0].replace(/-/g, ' '));
    if (isJunkListing(title) || !isTechish(title, { strict: true })) continue;
    out.push(normalize({
      title,
      starts_at: starts,
      venue: text(locText) || null,
      area: city.name,
      city_slug: city.slug,
      city_name: city.name,
      registration_url: link,
      source: 'allevents',
      source_id: (link.match(/(\d{6,})$/) || [])[1] || link,
      description: null,
    }));
  }
  return { events: out, note: `${out.length} on the technology page` };
}
