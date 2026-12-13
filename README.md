# Meridian

An India tech events calendar. AI meetups, founder nights, hackathons and dev talks, each with a
real venue and a direct registration link, refreshed from the sources four times a day.

**Live:** https://meridian.syedmaaz1718.workers.dev

## Stack

- **Cloudflare Workers** - the whole site and API are one worker (`index.js`), Express-style routing, no build step required to deploy the bundle as it stands.
- **Cloudflare D1** (SQLite) - event storage. Binding `DB`, database `meridian`.
- **Cron Triggers** - four runs a day at 00:30, 06:30, 12:30 and 18:30 UTC.

## Layout

```
index.js            deployed worker: page templates, API routes, ingest + sync logic
wrangler.toml       worker name, D1 binding, cron triggers, BASE_URL
feed/src/           source adapters and ingest (Luma, Eventbrite, Meetup, Unstop),
                    the 15-city registry, and the shared filters/normaliser
feed/report.mjs     runs the ingest for every city locally and prints the table
feed/HANDOFF.md     data-layer notes: what the worker had to change, and the feed rules
ui-patch/           a UI patch prepared against the live bundle (city dropdown, India heading,
                    side panel); not part of the deployed worker
```

## Routes

| Route | What it does |
| --- | --- |
| `GET /` | the calendar |
| `GET /api/events?city=<slug>` | JSON feed, filtered by city |
| `GET /api/cities` | the city list with live per-city counts |
| `GET /calendar.ics` | ICS subscription feed |
| `POST /api/sync` | manual sync; needs the `x-sync-token` header matching `SYNC_TOKEN` |
| `POST /api/subscribe` | email subscribe |

## How the event sync works

1. A cron trigger fires, or `POST /api/sync` with the right token arrives, and the worker calls `runSync(env)`.
2. `runSync` calls `MERIDIAN.ingestAll({ concurrency: 4 })`, which runs the per-city ingest across every source:
   - **Luma** discover API, one place id per city
   - **Eventbrite** city pages, parsed from JSON-LD, one page per city paced 2.5s apart with one retry (a burst of requests gets HTTP 429 for several minutes, so this is never fanned out)
   - **Meetup** group `.ics` calendars, no API key needed
   - **Unstop** for national and online hackathons
3. Every listing goes through the filters before it counts: tech only; in person in that city (online, virtual and other-region listings are dropped from city lists); junk listings removed (training institutes, coaching centres, trade expos unless the title itself names the tech); descriptions cleaned, and dropped entirely when they are still markup or boilerplate.
4. Events are deduped across sources, and each one is routed to the city its own address names rather than the city whose feed it came from.
5. Rows are upserted into the D1 `events` table, unique on `(source, source_id)`, with `city_slug` and `city_name`.
6. The site reads live rows from D1; each run is recorded in `sync_runs`.

## Configuration

- `wrangler.toml` carries the D1 `database_id` for this deployment. Replace it with your own database id if you deploy your own copy.
- `SYNC_TOKEN` is a worker secret used by `POST /api/sync`.
- `BASE_URL` is set as a plain var in `wrangler.toml`.

## Deploy

```sh
npm install -g wrangler
wrangler d1 create meridian        # put the returned database_id into wrangler.toml
wrangler secret put SYNC_TOKEN
wrangler deploy
```
