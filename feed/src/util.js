export const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/121.0.0.0 Safari/537.36';

export async function fetchText(url, { timeout = 12000, init = {} } = {}) {
  const ctl = new AbortController();
  const t = setTimeout(() => ctl.abort(), timeout);
  try {
    const res = await fetch(url, {
      ...init,
      signal: ctl.signal,
      headers: { 'user-agent': UA, accept: 'text/html,application/json;q=0.9,*/*;q=0.8', 'accept-language': 'en-IN,en;q=0.9', ...(init.headers || {}) },
    });
    if (!res.ok) return null;
    return await res.text();
  } catch { return null; } finally { clearTimeout(t); }
}

export async function fetchJson(url, opts = {}) {
  const txt = await fetchText(url, opts);
  if (!txt) return null;
  try { return JSON.parse(txt); } catch { return null; }
}

export function slugify(s) {
  return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 70);
}

// IST day string for a date, used for slugs and "today" comparisons.
export function istDay(d = new Date()) {
  const ist = new Date(d.getTime() + 5.5 * 3600 * 1000);
  return ist.toISOString().slice(0, 10);
}

export function slugFor(title, startsAt) {
  const day = (startsAt || '').slice(0, 10).replace(/-/g, '');
  return `${slugify(title)}-${day}`;
}

// Word-boundary matching matters: /ai/ matches "Dubai", /ml/ matches nothing useful.
const HARD_BLOCK = /(\bdubai\b|property expo|real estate|coaching|coaching center|demo class|training demo|placement|\badmission\b|tuition|institute\b|recruitment drive|job fair|walk-?in interview|music festival|\bdj\b|karaoke|stand-?up comedy|open mic|art walk|book swap|speed dating|pub crawl|flea market|food festival|yoga|run club|marathon|wedding|brunch|\bclub night\b|santa on the decks)/i;

const TECH_WORDS = [
  'ai','a\\.i\\.','artificial intelligence','ml','machine learning','llm','llms','genai','generative ai','agent','agents','agentic','data science','data engineering','deep learning','nlp','computer vision','rag','vector database',
  'cloud','devops','kubernetes','docker','aws','gcp','azure','infra','infrastructure','observability','sre','platform engineering',
  'developer','developers','dev','devs','software','engineering','engineer','engineers','code','coding','coder','hackathon','hackathons','buildathon','sprint',
  'startup','startups','founder','founders','investor','investors','venture capital','vc','fundraising','demo day','accelerator','incubator','pitch','pitching',
  'product','products','saas','api','apis','python','javascript','typescript','react','node','rust','golang','go lang','java','kotlin','flutter','android','ios','swift','web',
  'web3','blockchain','crypto','defi','nft','solidity','cyber','security','appsec','pentest',
  'robotics','hardware','iot','quantum','research','paper club','open source','github','git',
  'design system','ux','ui','figma','tech','technology','technical','meetup','meet-up','mixer','community','conference','summit','workshop','bootcamp','devfest',
  'architect','architecting','architecture','distributed','backend','frontend','full stack','fullstack','database','sql','nosql','linux','kernel','compiler','embedded','semiconductor','gpu','cuda','mlops','analytics','systems',
  'bot','bots','build day','buildday','copilot','openai','gpt','claude','gemini','grok','hugging face','fine-tuning','finetuning','prompt engineering','llmops','vector search','inference',
];
const TECH = new RegExp('(^|[^a-z0-9])(' + TECH_WORDS.join('|') + ')([^a-z0-9]|$)', 'i');
const STRONG_TECH = new RegExp('(^|[^a-z0-9])(' + ['ai','ml','llm','llms','genai','agent','agents','agentic','hackathon','hackathons','devops','kubernetes','cloud','developer','developers','software','engineering','code','coding','startup','startups','founder','founders','web3','blockchain','cyber','security','python','javascript','react','rust','golang','flutter','android','devfest','datascience','data science','open source','api','apis','saas','product','quantum','robotics','iot','architect','architecture','architecting','distributed','backend','frontend','database','linux','mlops','gpu','bot','bots','openai','gpt','claude','gemini','grok','build day'].join('|') + ')([^a-z0-9]|$)', 'i');

// Training institutes and coaching centres list "free demo" sessions on Eventbrite.
// They are real listings but not community events, so they are dropped by title.
const JUNK_TITLE = /(\btraining\b|\bacademy\b|\binstitute\b|\bcoaching\b|\btuition\b|\bplacement\b|\badmission\b|\bcourse\b|\bbatch\b|\benrol|\bfees?\b|\bdemo class\b|\bdemo session\b|\bfree\b[^.]{0,30}\bdemo\b(?!\s*day))/i;
const JUNK_DESC = /(demo class|training demo|placement assistance|100% placement|enroll now|course fee|fees structure|admissions open)/i;

const EXPO = /\b(expo|exhibition|trade show|trade fair|mela)\b/i;

export function isJunkListing(title, description = '') {
  const t = String(title || '');
  // a trade expo is a real event but not a community tech event, unless its own title says
  // what it is about in tech terms (GITEX AI stays, Bharat Print Expo goes)
  if (EXPO.test(t) && !STRONG_TECH.test(t)) return true;
  return JUNK_TITLE.test(t) || JUNK_DESC.test(String(description || ''));
}

export function isTechish(text, { strict = false } = {}) {
  const s = String(text || '');
  if (HARD_BLOCK.test(s)) return false;
  if (STRONG_TECH.test(s)) return true;
  if (strict) return false;
  return TECH.test(s);
}

export function categorize(text) {
  const s = String(text || '').toLowerCase();
  if (/(hackathon|hack night|buildathon|codefest|sprint|hack\b)/.test(s)) return 'Hackathons';
  if (/(\bai\b|a\.i\.|artificial intelligence|\bml\b|machine learning|\bllms?\b|agentic|\bagents?\b|genai|generative|data science|deep learning|\bnlp\b|computer vision|\brag\b)/.test(s)) return 'AI & ML';
  if (/(startup|founder|investor|venture capital|\bvc\b|fundrais|demo day|accelerator|incubat|pitch)/.test(s)) return 'Startups & VC';
  if (/(web3|blockchain|crypto|defi|nft|solidity)/.test(s)) return 'Web3 & Crypto';
  if (/(cloud|devops|kubernetes|docker|\baws\b|\bgcp\b|azure|observability|\bsre\b|platform engineering)/.test(s)) return 'Cloud & DevOps';
  if (/(product|design|ux|ui|figma|research)/.test(s)) return 'Product & Design';
  if (/(cyber|security|appsec|pentest)/.test(s)) return 'Security';
  if (/(open source|\boss\b|github)/.test(s)) return 'Open Source';
  return 'Meetups';
}

const ONLINE = /(^|[^a-z])(online|virtual|webinar|zoom|remote|livestream|live stream|teams meeting|google meet)([^a-z]|$)/i;
// An event whose own listing is timed for another region (APAC/AEDT, EMEA, US zones) is not
// something you can turn up to in an Indian city, so it stays out of the city list.
const ELSEWHERE = /(^|[^a-z0-9])(apac|emea|latam|worldwide|global edition|aedt|aest|awst|acst|bst|gmt|utc|est|edt|cst|cdt|pst|pdt|mst|cet|cest|sgt|hkt|jst|kst|et|pt)([^a-z0-9]|$)/i;

// City calendars list things you can attend in that city. Online-only sessions are
// detected here and kept out of a city's list rather than silently counted in it.
export function isOnline(row) {
  const bits = [row.venue, row.area, row.title, row.location_type, row.attendance_mode].filter(Boolean).join(' ');
  if (ONLINE.test(bits)) return true;
  return ELSEWHERE.test(String(row.title || ''));
}

// Scraped descriptions carry markup, entities, arrows and "Note: ..." boilerplate.
// A card must never show that, so anything that still looks like markup is dropped.
export function cleanDescription(raw) {
  if (!raw) return null;
  let s = String(raw);
  s = s.replace(/<[^>]*>/g, ' ');
  s = s.replace(/!\[[^\]]*\]\([^)]*\)/g, ' ');
  s = s.replace(/\[([^\]]*)\]\([^)]*\)/g, '$1');
  s = s.replace(/&[a-z#0-9]+;/gi, ' ');
  s = s.replace(/https?:\/\/\S+/g, ' ');
  s = s.replace(/[*_`#>|]+/g, ' ');
  s = s.replace(/[<>=~^]+/g, ' ');
  s = s.replace(/\\u[0-9a-f]{4}/gi, ' ');
  s = s.replace(/\s+/g, ' ').trim();
  if (s.length < 40) return null;
  const letters = (s.match(/[a-z]/gi) || []).length;
  if (letters / s.length < 0.55) return null;          // mostly symbols
  if (/\b(note|registration|rsvp|please note)\b\s*[:=-]/i.test(s.slice(0, 40))) return null;
  return s.slice(0, 240);
}

export function normalize(row) {
  return {
    slug: slugFor(row.title, row.starts_at),
    title: row.title,
    starts_at: row.starts_at,
    ends_at: row.ends_at || null,
    venue: row.venue || null,
    area: row.area || null,
    city_slug: row.city_slug || null,
    city_name: row.city_name || null,
    category: row.category || categorize(`${row.title} ${row.description || ''}`),
    price: row.price ?? null,
    registration_url: row.registration_url,
    source: row.source,
    source_id: row.source_id || null,
    description: cleanDescription(row.description),
    is_online: isOnline(row),
    geo_city: row.geo_city || null,
    image: row.image || null,
    status: 'open',
  };
}
