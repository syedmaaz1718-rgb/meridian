# Meridian: city dropdown, India heading, smooth side panel

Three changes, nothing else touched. Prepared against the exact bytes the live worker serves
today: /assets/app.css?v=c7e2f19a and /assets/app.js?v=c7e2f19a, plus the hero template in the
worker's HTML.

## 1. Hero heading (worker HTML template)

    - <h1>Every tech event in Bengaluru.
    + <h1>Every tech event in India.

The gradient span on the next line is untouched.

## 2. City dropdown (worker HTML template)

Replace the city bar block:

    -      <div class="citybar">
    -        <input id="q" list="citylist" placeholder="Search a city — Bengaluru, Mumbai, Pune, Hyderabad…" autocomplete="off">
    -        <datalist id="citylist"></datalist>
    -        <button class="btn btn-primary" id="go"><i class="fa-solid fa-magnifying-glass"></i> Show events</button>
    -      </div>

with:

    +      <div class="citybar">
    +        <div class="citysel">
    +          <select id="city" aria-label="Choose a city" data-current="{{city_slug}}">
    +            <option value="">Choose a city…</option>
    +          </select>
    +          <i class="fa-solid fa-chevron-down"></i>
    +        </div>
    +        <button class="btn btn-primary" id="go"><i class="fa-solid fa-magnifying-glass"></i> Show events</button>
    +      </div>

`{{city_slug}}` is the slug the page is currently rendering (Bengaluru on the homepage), so the
dropdown opens on the city whose events are on screen. If the template does not expose it, write
the same value the chip for the current city uses.

## 3. /assets/app.css

Two edits plus an append. Full patched file is attached as `app.patched.css`, which is the live
file with exactly these changes:

    - .mmenu{position:fixed;inset:0;z-index:90;display:none}
    - .mmenu.open{display:block}
    + .mmenu{position:fixed;inset:0;z-index:90;display:block;visibility:hidden;pointer-events:none;transition:visibility 0s linear var(--dur-mid)}
    + .mmenu.open{visibility:visible;pointer-events:auto;transition-delay:0s}
    + .mmenu-panel{will-change:transform}

Why the panel jerks today: it is `display:none` until the class lands, so the browser renders it
for the first time already in its open position and the existing transform and opacity
transitions have nothing to animate. Keeping it rendered and hiding it with visibility makes the
transitions that are already in the file run. Fixed positioning means no layout shift.

Append the dropdown styles (also in the attached file):

    .citysel{position:relative;flex:1 1 320px;min-width:240px;display:flex;align-items:center}
    .citysel select{-webkit-appearance:none;appearance:none;width:100%;height:48px;padding:0 42px 0 16px;border-radius:12px;border:1px solid #ddd2f2;background:#fff;color:#1a0b2e;font:600 14px 'Plus Jakarta Sans',sans-serif;outline:none;box-shadow:0 2px 10px rgba(127,0,255,.07);cursor:pointer}
    .citysel select:focus{border-color:#7F00FF;box-shadow:0 0 0 3px rgba(127,0,255,.14)}
    .citysel>i{position:absolute;right:16px;pointer-events:none;font-size:12px;color:#7a6f93}
    @media (max-width:640px){.citysel select{font-size:16px;height:52px}.citybar{max-width:100%}}

16px on phone is deliberate: iOS zooms the page when a control smaller than that gets focus.

## 4. /assets/app.js

Replace the final IIFE (the one starting `(function(){ var inp=document.getElementById('q')…`)
to the end of the file with the block in the attached `app.patched.js`. It fills the select from
/api/cities with "City — count", sorted alphabetically for the picker, preselects `data-current`,
and navigates on change. The chips keep their existing order and behaviour; nothing else in the
file changes.

## 5. Deploy and verify

Deploy is `wrangler deploy` from the worker source, as before. Then:

    curl -s https://meridian.syedmaaz1718.workers.dev/ | grep -o 'Every tech event in [A-Za-z]*\.'
    # Every tech event in India.

    curl -s https://meridian.syedmaaz1718.workers.dev/ | grep -o '<select id="city"[^>]*>'
    # <select id="city" aria-label="Choose a city" data-current="bengaluru">

    curl -s 'https://meridian.syedmaaz1718.workers.dev/assets/app.css?v=NEW' | grep -c 'citysel select'
    # 2

    curl -s 'https://meridian.syedmaaz1718.workers.dev/assets/app.js?v=NEW' | grep -c "getElementById('city')"
    # 1

Then open the site at 390px, pick Mumbai from the dropdown (the page should load /?city=mumbai),
and tap the hamburger: the panel should slide in over roughly 300ms with the backdrop fading
under it, and close the same way.

## Not changed

Eyebrow pill still reads "Bengaluru · Live Tech Calendar". The heading no longer names a city but
this badge still does; it is a one-word fix (Bengaluru → India) if he wants it, and a render of
that version is attached separately so the call is easy.
