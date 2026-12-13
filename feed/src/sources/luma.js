import { fetchJson, normalize, isTechish, isJunkListing, istDay } from '../util.js';

export async function fetchLuma(city, { limit = 50 } = {}) {
  if (!city.luma) return { events: [], note: 'no luma place id' };
  const today = istDay();
  const url = `https://api.lu.ma/discover/get-paginated-events?discover_place_api_id=${city.luma}&pagination_limit=${limit}`;
  const d = await fetchJson(url, { timeout: 15000 });
  if (!d || !Array.isArray(d.entries)) return { events: [], note: 'api returned no entries' };
  const out = [];
  for (const row of d.entries) {
    const e = row.event || {};
    const geo = e.geo_address_info || {};
    const day = (e.start_at || '').slice(0, 10);
    if (!day || day < today) continue;

    if (isJunkListing(e.name) || !isTechish(e.name)) continue;
    out.push(normalize({
      title: String(e.name || '').trim(),
      starts_at: new Date(e.start_at).toISOString(),
      ends_at: e.end_at ? new Date(e.end_at).toISOString() : null,
      venue: geo.sublocality || geo.city || null,
      area: geo.city || city.name,
      city_slug: null,
      city_name: geo.city || city.name,
      geo_city: geo.city || null,
      registration_url: e.url && /^https?:/.test(e.url) ? e.url : `https://lu.ma/${(e.url || e.api_id || '').replace(/^\//, '')}`,
      source: 'luma',
      source_id: e.api_id,
      description: null,
      image: e.cover_url || null,
    }));
  }
  return { events: out, note: `${d.entries.length} listed, ${out.length} kept` };
}
