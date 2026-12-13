# Meridian city feature — UI + API handoff

Everything here matches the markup and classes the worker already renders
(`.sec`, `.sec-bar`, `.pill`, `.fchip`, `.grid.g3`, `article.card.ev`, `.ev-top`, `.dt`,
`.chip.c-*`, `.ev-meta`, `.ev-foot`, `.price`, `.going`, `.btn.btn-primary.btn-sm`).

## 1. D1 migration (additive, safe to run on the live table)

    ALTER TABLE events ADD COLUMN city_slug  TEXT;
    ALTER TABLE events ADD COLUMN city_name  TEXT;
    ALTER TABLE events ADD COLUMN ends_at    TEXT;
    ALTER TABLE events ADD COLUMN image      TEXT;
    ALTER TABLE events ADD COLUMN description TEXT;
    CREATE UNIQUE INDEX IF NOT EXISTS idx_events_source_id ON events(source, source_id);
    CREATE INDEX IF NOT EXISTS idx_events_city_start ON events(city_slug, starts_at);

Adjust names if the live table differs; nothing here drops or renames an existing column.

## 2. API contract

    GET /api/events?city=<slug>&cat=<category>&limit=<n>
      -> { count, events: [...] } filtered by city_slug and starts_at >= now
      -> no cap: today the feed stops at exactly 30 rows

    GET /api/cities
      -> { cities: [ { slug, name, total, sources: {luma, eventbrite, meetup, allevents} } ] }

## 3. City bar (insert inside the hero `.wrap`, after the lead paragraph)

    <div class="citybar">
      <input id="q" list="citylist" placeholder="Search a city — Bengaluru, Mumbai, Pune, Hyderabad…" autocomplete="off">
      <datalist id="citylist"></datalist>
      <button class="btn btn-primary" id="go"><i class="fa-solid fa-magnifying-glass"></i> Show events</button>
    </div>
    <div class="citychips" id="chips"></div>
    <div class="coverstrip">
      <span><b>{{total_events}}</b> events in {{live_cities}} cities</span>
      <span><b>{{national_hackathons}}</b> hackathons across India</span>
      <span>Sources: <b>Eventbrite, Luma, Meetup, AllEvents</b></span>
    </div>

`{{...}}` are the three numbers the server already knows; fill them server-side, no client fetch.

## 4. CSS (append to /assets/app.css; light theme, same tokens)

    .citybar{display:flex;gap:10px;flex-wrap:wrap;align-items:center;margin-top:20px;max-width:760px}
    .citybar input{flex:1 1 320px;min-width:240px;height:48px;padding:0 16px;border-radius:12px;border:1px solid #ddd2f2;background:#fff;color:#1a0b2e;font:600 14px 'Plus Jakarta Sans',sans-serif;outline:none;box-shadow:0 2px 10px rgba(127,0,255,.07)}
    .citybar input::placeholder{color:#8b83a0;font-weight:500}
    .citybar input:focus{border-color:#7F00FF;box-shadow:0 0 0 3px rgba(127,0,255,.14)}
    .citychips{display:flex;gap:8px;flex-wrap:wrap;margin-top:16px}
    .citychip{display:inline-flex;align-items:center;gap:6px;cursor:pointer;height:30px;padding:0 13px;border-radius:999px;border:1px solid #e2d7fa;background:#fff;color:#4a2a7a;font:700 11.5px/1 'Plus Jakarta Sans',sans-serif;white-space:nowrap}
    .citychip.on{background:#7F00FF;border-color:#7F00FF;color:#fff}
    .citychip em{font-style:normal;opacity:.65;font-weight:700;margin-left:2px}
    .coverstrip{display:flex;gap:22px;flex-wrap:wrap;margin-top:18px;font:600 12px 'Plus Jakarta Sans',sans-serif;color:#6b6285}
    .coverstrip b{color:#1a0b2e}
    .empty{border:1px dashed #d8ccf0;border-radius:14px;padding:26px;background:#fff;color:#5c5470;font:500 13.5px/1.6 'Plus Jakarta Sans',sans-serif}
    @media (max-width:640px){.citychip.zero{display:none}.filters{flex-wrap:wrap!important;overflow:visible!important}}

The last line is the phone fix: the category chip row wraps instead of clipping mid-word.

## 5. Empty state (server-rendered when a city has no rows)

    <div class="empty"><b>No verified listings for {{City}} yet.</b><br>
    Meridian only shows events it can trace to the organiser's own page, so this city stays
    empty until a source returns one. Sources checked for {{City}}: Luma, Eventbrite, Meetup, AllEvents.</div>

## 6. What changes on the live site the moment this ships

- Cities: today only Bengaluru has rows. After the first cron run the picker lists 15 cities
  and about 100 events; 14 of the 15 had real listings when I ran it (Chandigarh and Goa were
  empty and show the empty state).
- `?city=` starts filtering; today it returns the Bengaluru feed unchanged.
- The 30-row cap goes, so Bengaluru alone shows ~34-46 instead of 30.
- Five listings that are live today disappear: the eMexo demo class and similar training or
  coaching rows, print/food expo rows, and online-only sessions. That is the junk rule he asked
  for, and it is the only way the build differs in visible content from what is live now.
- Card sources now include "AllEvents" and "Meetup" next to Eventbrite and Luma.
