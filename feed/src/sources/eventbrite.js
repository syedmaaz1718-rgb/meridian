import { fetchText, normalize, isTechish, isJunkListing, istDay } from '../util.js';

function parseLd(html) {
  const out = [];
  const re = /<script type="application\/ld\+json">([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) {
    let d;
    try { d = JSON.parse(m[1]); } catch { continue; }
    const lists = Array.isArray(d) ? d : [d];
    for (const item of lists) {
      if (!item || typeof item !== 'object') continue;
      if (item['@type'] === 'ItemList' && Array.isArray(item.itemListElement)) {
        for (const el of item.itemListElement) out.push(el.item || el);
      } else if (item['@type'] === 'Event') out.push(item);
    }
  }
  return out.filter(x => x && typeof x === 'object' && x['@type'] === 'Event');
}

// Eventbrite rate-limits aggressively: a burst of ~45 page fetches got 429 on
// every later request for minutes. Keep one request per city, spaced, and retry once.
let lastCall = 0;
const SPACING_MS = 2500;

async function paced(url) {
  const wait = Math.max(0, lastCall + SPACING_MS - Date.now());
  if (wait) await new Promise(r => setTimeout(r, wait));
  lastCall = Date.now();
  let html = await fetchText(url, { timeout: 15000 });
  if (!html) {
    await new Promise(r => setTimeout(r, 20000));
    lastCall = Date.now();
    html = await fetchText(url, { timeout: 15000 });
  }
  return html;
}

export async function fetchEventbrite(city, { horizonDays = 180, pages = ['tech'] } = {}) {
  if (!city.eventbrite) return { events: [], note: 'no eventbrite slug' };
  const today = istDay();
  const horizon = new Date(Date.now() + horizonDays * 864e5).toISOString().slice(0, 10);
  const seen = new Map();
  for (const p of pages) {
    const html = await paced(`https://www.eventbrite.com/d/${city.eventbrite}/${p}/`);
    if (!html) continue;
    for (const it of parseLd(html)) {
      const day = (it.startDate || '').slice(0, 10);
      if (!day || day < today || day > horizon) continue;
      const url = it.url || '';
      if (!url || seen.has(url)) continue;
      const text = `${it.name} ${it.description || ''}`;
      if (isJunkListing(it.name, it.description) || !isTechish(text)) continue;
      const loc = it.location || {};
      const addr = loc.address || {};
      seen.set(url, normalize({
        title: String(it.name || '').trim(),
        starts_at: it.startDate.length === 10 ? `${it.startDate}T00:00:00.000Z` : new Date(it.startDate).toISOString(),
        ends_at: it.endDate ? (it.endDate.length === 10 ? `${it.endDate}T00:00:00.000Z` : new Date(it.endDate).toISOString()) : null,
        venue: loc.name || addr.streetAddress || null,
        area: addr.addressLocality || city.name,
        city_slug: city.slug,
        city_name: city.name,
        price: it.offers && it.offers.price != null ? (Number(it.offers.price) === 0 ? 'Free' : `₹${it.offers.price}`) : null,
        registration_url: url,
        source: 'eventbrite',
        source_id: (url.match(/-tickets-(\d+)/) || [])[1] || url,
        description: it.description || null,
        image: it.image || null,
      }));
    }
  }
  return { events: [...seen.values()], note: `${seen.size} events` };
}
