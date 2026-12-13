# Meridian data layer — handoff

What this is: a drop-in replacement for the two hand-written source fetchers in the
deployed worker (meridian.syedmaaz1718.workers.dev). It adds city coverage and two
more real sources, and it is the code that produced the counts in the preview.

Files
- src/cities.js            city registry: 15 Indian cities, per-source identifiers
- src/util.js              fetch helper, tech filter, category, slug + normalize
- src/sources/luma.js      Luma discover API, per-city place id
- src/sources/eventbrite.js Eventbrite city pages, JSON-LD parse, paced
- src/sources/meetup.js    Meetup group .ics calendars, no key needed
- src/sources/unstop.js    Unstop hackathons (national / online)
- src/ingest.js            per-city ingest, cross-source dedupe
- report.mjs               runs ingest for every city, prints the table, writes /tmp/meridian-feed.json

## What must change in the worker

1. Cron: replace the two source calls with `ingestAll()` from src/ingest.js.
   It returns `{cities:[{city,stats,events}], national, generated_at}`.
   Keep one run per cron tick; the whole 15-city pass took 21s from a laptop
   (Eventbrite part slower when paced — see below).
2. D1 upsert: store every event with a `city_slug` column and a unique key on
   `(source, source_id)`. Events are already shaped like the current rows
   (slug, title, starts_at, venue, area, category, price, registration_url,
   source, status) plus city_slug, city_name, ends_at, description, image.
3. `GET /api/events`: filter on `city_slug` when `?city=` is present, and stop
   capping the feed at 30 rows. Today `?city=mumbai` returns the Bengaluru feed
   unchanged, and the feed stops at exactly 30 (25 Eventbrite + 5 Luma) while
   Luma's own Bengaluru feed has 15 upcoming events.
4. `GET /api/cities`: return `CITIES` with live per-city counts so the picker
   shows honest numbers, including zero.

## Eventbrite is rate-limited, not broken

A burst of ~45 city-page fetches from one IP got HTTP 429 on every request for
at least 5 minutes. `fetchEventbrite` therefore fetches one page per city,
spaces calls 2.5s apart, and retries once after 20s. Do not fan it out with
Promise.all across cities. The deployed worker's own Eventbrite fetch works
(the live feed holds 25 real Eventbrite events fetched at 00:00 IST), so this
is a pacing requirement, not a blocker.

## Verify after deploy

    curl -s https://meridian.syedmaaz1718.workers.dev/api/events | jq '.count'
    # expect > 100, not 30

    curl -s 'https://meridian.syedmaaz1718.workers.dev/api/events?city=mumbai' \
      | jq -r '.events[].area' | sort | uniq -c
    # expect Mumbai only

    curl -s https://meridian.syedmaaz1718.workers.dev/api/cities | jq
    # expect 15 cities with counts; zero is fine, invented events are not

Spot-check three registration_url values from the response with curl -I: each
must be the organiser's own page and return 200.

## Feed rules the code now enforces

- **Descriptions** are cleaned in `normalize()` (`cleanDescription`): tags, markdown, entities,
  URLs, arrows and "Note:" boilerplate are stripped, and anything still looking like markup,
  mostly symbols, or under 40 characters is dropped entirely. Meetup descriptions are never
  used, because .ics bodies are scraped boilerplate.
- **Online and non-India events stay out of a city list** (`isOnline`). A city calendar lists
  what you can turn up to: venues/areas/titles containing online, virtual, webinar, zoom or
  remote are excluded, and so is any title timed for another region (APAC, EMEA, AEDT, GMT, PT...).
  Online hackathons remain in the separate national Unstop section, labelled Online.
- **Luma spills across a metro**: Delhi's feed lists Gurugram and Noida events. Each event is
  routed to the city its own address names (`cityByGeo`), and an event whose city Meridian does
  not serve yet is dropped rather than filed under the wrong city.
- **A city's count always equals the cards under it.** Sources' raw listings are filtered for
  tech and for being in-person in that city, and the number shown is what survives.

## Junk listings (not events he would call real)

`isJunkListing(title, description)` runs before the tech filter everywhere:

- training institutes and coaching centres: training, academy, institute, coaching, tuition,
  placement, admission, course, batch, enrol, fees, "demo class", "demo session", and
  "free ... demo" (with "demo day" preserved, since that is a startup event).
- trade expos and fairs: expo, exhibition, trade show, trade fair, mela — unless the title
  itself names the tech ("GITEX AI INDIA" stays, "Bharat Print Expo" goes).
- description-level tells: "demo class", "training demo", "placement assistance",
  "100% placement", "enroll now", "course fee", "fees structure", "admissions open".

Eventbrite uses the plain tech test (not the strict one), because the strict test dropped
"Women in Tech" listings that only say "tech". Noise is handled by the junk filter instead.
