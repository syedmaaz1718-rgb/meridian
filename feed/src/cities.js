// City registry: one row per Indian city Meridian can serve.
// Per-source identifiers are the ones verified live (see report output).
// A null identifier means that source has no verified coverage for the city yet,
// so the feed must not pretend it does.

export const CITIES = [
  { slug: 'bengaluru', allevents: 'bangalore', name: 'Bengaluru', aliases: ['bangalore', 'blr'], luma: 'discplace-G0tGUVYwl7T17Sb', eventbrite: 'india--bangalore', meetup: ['bangpypers', 'Bangalore-Kubernetes-Meetup'] },
  { slug: 'mumbai', allevents: 'mumbai', name: 'Mumbai', aliases: ['bombay'], luma: 'discplace-Q5hkYsjZs1ZDJcU', eventbrite: 'india--mumbai', meetup: [] },
  { slug: 'new-delhi', allevents: 'new-delhi', name: 'New Delhi', aliases: ['delhi', 'ncr', 'newdelhi'], luma: 'discplace-CzipmKodUYN2Dfx', eventbrite: 'india--new-delhi', meetup: [] },
  { slug: 'pune', allevents: null, name: 'Pune', aliases: ['poona'], luma: null, eventbrite: 'india--pune', meetup: [] },
  { slug: 'hyderabad', allevents: 'hyderabad', name: 'Hyderabad', aliases: ['hyd'], luma: null, eventbrite: 'india--hyderabad', meetup: [] },
  { slug: 'chennai', allevents: 'chennai', name: 'Chennai', aliases: ['madras'], luma: null, eventbrite: 'india--chennai', meetup: [] },
  { slug: 'kolkata', allevents: 'kolkata', name: 'Kolkata', aliases: ['calcutta'], luma: null, eventbrite: 'india--kolkata', meetup: [] },
  { slug: 'gurugram', allevents: 'gurgaon', name: 'Gurugram', aliases: ['gurgaon'], luma: null, eventbrite: 'india--gurgaon', meetup: [] },
  { slug: 'noida', allevents: 'noida', name: 'Noida', aliases: [], luma: null, eventbrite: 'india--noida', meetup: [] },
  { slug: 'ahmedabad', allevents: 'ahmedabad', name: 'Ahmedabad', aliases: [], luma: null, eventbrite: 'india--ahmedabad', meetup: [] },
  { slug: 'jaipur', allevents: 'jaipur', name: 'Jaipur', aliases: [], luma: null, eventbrite: 'india--jaipur', meetup: [] },
  { slug: 'kochi', allevents: 'kochi', name: 'Kochi', aliases: ['cochin'], luma: null, eventbrite: 'india--kochi', meetup: [] },
  { slug: 'chandigarh', allevents: 'chandigarh', name: 'Chandigarh', aliases: [], luma: null, eventbrite: 'india--chandigarh', meetup: [] },
  { slug: 'indore', allevents: 'indore', name: 'Indore', aliases: [], luma: null, eventbrite: 'india--indore', meetup: [] },
  { slug: 'goa', allevents: 'goa', name: 'Goa', aliases: [], luma: null, eventbrite: 'india--goa', meetup: [] },
];

export function findCity(q) {
  if (!q) return null;
  const s = String(q).trim().toLowerCase();
  return CITIES.find(c => c.slug === s || c.name.toLowerCase() === s || c.aliases.includes(s)) || null;
}
