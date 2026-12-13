import { ingestAll } from './src/ingest.js';
import fs from 'node:fs';

const t0 = Date.now();
const data = await ingestAll({ concurrency: 6 });
const out = { generated_at: data.generated_at, cities: [], national: data.national };
console.log('city'.padEnd(12), 'luma', 'eb', 'meetup', 'total', ' notes');
let grand = 0;
for (const r of data.cities) {
  const s = r.stats;
  grand += r.events.length;
  console.log(
    r.city.name.padEnd(12),
    String(s.luma?.count ?? 0).padStart(4),
    String(s.eventbrite?.count ?? 0).padStart(3),
    String(s.meetup?.count ?? 0).padStart(6),
    String(r.events.length).padStart(5),
    ' ',
    Object.entries(s).filter(([, v]) => v.note).map(([k, v]) => `${k}:${v.note}`).join(' ')
  );
  out.cities.push({ slug: r.city.slug, name: r.city.name, counts: { luma: s.luma?.count ?? 0, eventbrite: s.eventbrite?.count ?? 0, meetup: s.meetup?.count ?? 0 }, total: r.events.length, events: r.events });
}
console.log('national unstop', data.national.length);
console.log('grand total city events', grand, 'in', ((Date.now() - t0) / 1000).toFixed(1) + 's');
fs.writeFileSync('/tmp/meridian-feed.json', JSON.stringify(out, null, 1));
for (const r of data.cities.slice(0, 2)) {
  console.log(`\n-- ${r.city.name} samples`);
  for (const e of r.events.slice(0, 8)) console.log(`  ${e.starts_at.slice(0, 16)} ${e.source.padEnd(10)} ${e.category.padEnd(16)} ${e.title.slice(0, 55)}`);
}
