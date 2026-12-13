import { fetchJson, normalize } from '../util.js';

// Unstop lists hackathons across India. Its list payload carries no city for most
// rows, so these are treated as national/online listings, never attributed to a city.
export async function fetchUnstop({ pages = 2, perPage = 50 } = {}) {
  const out = [];
  for (let p = 1; p <= pages; p++) {
    const d = await fetchJson(`https://unstop.com/api/public/opportunity/search-new?opportunity=hackathons&page=${p}&per_page=${perPage}`, { timeout: 15000 });
    const rows = d && d.data && Array.isArray(d.data.data) ? d.data.data : [];
    if (!rows.length) break;
    for (const r of rows) {
      const start = r.start_date || null;
      const end = r.end_date || null;
      if (!start) continue;
      const today = new Date().toISOString().slice(0, 10);
      const lastDay = (end || start).slice(0, 10);
      if (lastDay < today) continue;
      const online = (r.region || '') === 'online';
      out.push(normalize({
        title: String(r.title || '').trim(),
        starts_at: new Date(start).toISOString(),
        ends_at: end ? new Date(end).toISOString() : null,
        venue: online ? 'Online' : (r.organisation && r.organisation.name) || null,
        area: online ? 'Online' : 'India',
        city_slug: null,
        city_name: online ? 'Online' : 'India',
        price: r.isPaid ? null : 'Free',
        registration_url: `https://unstop.com/${r.public_url || `hackathons/${r.short_id || r.id}`}`,
        source: 'unstop',
        source_id: String(r.id || r.short_id || ''),
        description: null,
        image: r.logoUrl2 || null,
      }));
    }
  }
  return { events: out, note: `${out.length} upcoming hackathons` };
}
