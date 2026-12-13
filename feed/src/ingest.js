import { CITIES, findCity } from './cities.js';
import { fetchLuma } from './sources/luma.js';
import { fetchEventbrite } from './sources/eventbrite.js';
import { fetchMeetup } from './sources/meetup.js';
import { fetchUnstop } from './sources/unstop.js';
import { fetchAllEvents } from './sources/allevents.js';

const CITY_SOURCES = [
  ['luma', fetchLuma],
  ['eventbrite', fetchEventbrite],
  ['meetup', fetchMeetup],
  ['allevents', fetchAllEvents],
];

function dedupeKey(e) {
  return `${e.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}|${(e.starts_at || '').slice(0, 10)}`;
}

// Luma's city feeds spill into the metro around them (Delhi lists Gurugram and Noida
// events). Route each event to the city its own address says, and drop the ones whose
// city Meridian does not serve yet.
function cityByGeo(name) {
  if (!name) return null;
  const n = String(name).trim().toLowerCase();
  return CITIES.find(c => c.name.toLowerCase() === n || c.aliases.includes(n)) || null;
}

export async function ingestCity(city) {
  const stats = {};
  const spill = [];
  const byKey = new Map();
  const active = process.env.SKIP_EVENTBRITE === '1' ? CITY_SOURCES.filter(([n]) => n !== 'eventbrite') : CITY_SOURCES;
  for (const [name, fn] of active) {
    let res = { events: [], note: '' };
    try { res = await fn(city); } catch (err) { res = { events: [], note: `error: ${String(err).slice(0, 80)}` }; }
    const offline = res.events.filter(e => !e.is_online);
    const online = res.events.length - offline.length;
    stats[name] = { count: offline.length, online, note: res.note + (online ? `, ${online} online excluded` : '') };
    for (const e of offline) {
      if (name === 'luma' && e.geo_city) {
        const target = cityByGeo(e.geo_city);
        if (!target) continue;
        if (target.slug !== city.slug) { e.city_slug = target.slug; e.city_name = target.name; spill.push(e); continue; }
        e.city_slug = city.slug; e.city_name = city.name;
      }
      const k = dedupeKey(e);
      const prev = byKey.get(k);
      if (prev && prev.source !== 'meetup') continue;
      byKey.set(k, e);
    }
  }
  const events = [...byKey.values()].sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  return { city, stats, events, spill };
}

export async function ingestAll({ cities = CITIES, concurrency = 5, includeNational = true } = {}) {
  const results = [];
  const queue = [...cities];
  async function worker() {
    while (queue.length) {
      const c = queue.shift();
      results.push(await ingestCity(c));
    }
  }
  await Promise.all(Array.from({ length: Math.min(concurrency, cities.length) }, worker));
  // hand Luma's spilled events to the city they actually belong to
  const byCity = new Map(results.map(r => [r.city.slug, r]));
  for (const r of results) {
    for (const e of r.spill || []) {
      const target = byCity.get(e.city_slug);
      if (!target) continue;
      const key = `${e.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}|${(e.starts_at || '').slice(0, 10)}`;
      if (target.events.some(x => `${x.title.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()}|${(x.starts_at || '').slice(0, 10)}` === key)) continue;
      target.events.push(e);
      if (!target.stats.luma || target.stats.luma.count === 0) target.stats.luma = { count: 0, note: 'via the Delhi Luma feed' };
      target.stats.luma.count += 1;
    }
    if (r.spill && r.spill.length) r.stats.luma = { ...(r.stats.luma || { count: 0, note: '' }), note: (r.stats.luma?.note || '') + `, ${r.spill.length} routed to other cities` };
    r.events.sort((a, b) => a.starts_at.localeCompare(b.starts_at));
  }
  results.sort((a, b) => cities.indexOf(a.city) - cities.indexOf(b.city));
  let national = [];
  if (includeNational) {
    try { national = (await fetchUnstop()).events; } catch { national = []; }
  }
  return { cities: results, national, generated_at: new Date().toISOString() };
}
