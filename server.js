import express from 'express';
import { JSONFilePreset } from 'lowdb/node';
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACTIONS, FEELINGS, computeStats, pathFor, stepsFor, randomWattage, WATTAGES, LEGACY_ACTIONS, kitchenAt, randomLayout, isLayout, legacyLayoutFor, FOODS } from './public/catalog.js';
import { seedActivities } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
mkdirSync(DATA_DIR, { recursive: true });

const db = await JSONFilePreset(path.join(DATA_DIR, 'db.json'), { activities: [] });
const app = express();
app.use(express.json({ limit: '50kb' }));
app.use(express.static(path.join(__dirname, 'public')));

const clean = (s, max) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);
const cleanNote = (s, max) => String(s ?? '').trim().slice(0, max);

// Builds the stored activity, including the stats and map that everyone sees.
function buildActivity(input) {
  const actionKeys = (Array.isArray(input.actions) ? input.actions : [])
    .map((a) => (typeof a === 'string' ? a : a?.key))
    .filter((k) => ACTIONS[k])
    .slice(0, 400);
  const durationSec = Math.min(Math.max(Number(input.durationSec) || 60, 1), 600);
  const stats = computeStats(actionKeys, durationSec);
  const name = clean(input.name, 40) || 'Anonymous Microwaver';
  // The player's kitchen and microwave come from their device; anything unexpected gets a random one.
  const layout = isLayout(input.layout) ? input.layout : randomLayout();
  const kitchen = kitchenAt(layout);
  return {
    id: input.id || randomUUID(),
    name,
    title: clean(input.title, 80) || 'Microwave',
    note: cleanNote(input.note, 500),
    feel: FEELINGS.includes(input.feel) ? input.feel : '',
    durationSec,
    createdAt: input.createdAt || new Date().toISOString(),
    timeZone: clean(input.timeZone, 60),
    localTime: clean(input.localTime, 80),
    actions: actionKeys,
    counts: stats.counts,
    topStats: stats.top,
    total: stats.total,
    steps: stepsFor(actionKeys, kitchen),
    watts: WATTAGES.includes(input.watts) ? input.watts : randomWattage(),
    food: FOODS[input.food] ? input.food : '',
    layout,
    path: pathFor(actionKeys, kitchen),
    kudos: Array.isArray(input.kudos) ? input.kudos : [],
    comments: Array.isArray(input.comments) ? input.comments : [],
  };
}

app.get('/api/activities', (req, res) => {
  const list = [...db.data.activities].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(list);
});

app.post('/api/activities', async (req, res) => {
  const body = req.body || {};
  if (!clean(body.name, 40)) return res.status(400).json({ error: 'Name is required' });
  const activity = buildActivity({ ...body, id: undefined, createdAt: undefined, kudos: [], comments: [] });
  db.data.activities.push(activity);
  await db.write();
  res.status(201).json(activity);
});

function find(req, res) {
  const a = db.data.activities.find((x) => x.id === req.params.id);
  if (!a) res.status(404).json({ error: 'Not found' });
  return a;
}

app.post('/api/activities/:id/kudos', async (req, res) => {
  const a = find(req, res);
  if (!a) return;
  const name = clean(req.body?.name, 40);
  if (!name) return res.status(400).json({ error: 'Name is required' });
  const i = a.kudos.findIndex((k) => k.toLowerCase() === name.toLowerCase());
  if (i >= 0) a.kudos.splice(i, 1);
  else a.kudos.push(name);
  await db.write();
  res.json(a);
});

app.post('/api/activities/:id/comments', async (req, res) => {
  const a = find(req, res);
  if (!a) return;
  const name = clean(req.body?.name, 40);
  const text = cleanNote(req.body?.text, 280);
  if (!name || !text) return res.status(400).json({ error: 'Name and text are required' });
  a.comments.push({ id: randomUUID(), name, text, createdAt: new Date().toISOString() });
  await db.write();
  res.status(201).json(a);
});

if (db.data.activities.length === 0) {
  const seeded = seedActivities().map(buildActivity);
  db.data.activities = seeded;
  await db.write();
}

// Drop retired features from activities saved before they were removed.
const OLD_FEELINGS = {
  'Calm, like a turntable': 'Easy',
  'Antsy': 'Moderate',
  'Weirdly heroic': 'Max Effort',
  'Max effort': 'Max Effort',
  'Robbed of 60 seconds': 'The microwave stole my time',
  'Gifted 60 seconds': 'The microwave gifted me time',
};
let migrated = false;
for (const a of db.data.activities) {
  if ('vision' in a) { delete a.vision; migrated = true; }
  if ('highlight' in a) { delete a.highlight; migrated = true; }
  if (!a.watts) { a.watts = randomWattage(); migrated = true; }
  // Posts from before kitchens were saved with each post: give them one from the poster's
  // name and redraw the map on it, renaming any actions that have changed since. Stats and
  // steps stay as posted.
  if (!isLayout(a.layout) && Array.isArray(a.actions)) {
    a.layout = legacyLayoutFor(a.name);
    a.actions = a.actions.map((k) => (ACTIONS[k] ? k : LEGACY_ACTIONS[k])).filter((k) => ACTIONS[k]);
    a.path = pathFor(a.actions, kitchenAt(a.layout));
    delete a.kitchen;
    migrated = true;
  }
  if (OLD_FEELINGS[a.feel]) { a.feel = OLD_FEELINGS[a.feel]; migrated = true; }
  // Posts from before the food was saved: work it out from the title ("Lunch Pizza" is 🍕).
  if (!('food' in a)) {
    a.food = Object.keys(FOODS).find((emoji) => new RegExp(`\\b${FOODS[emoji]}\\b`, 'i').test(a.title || '')) || '';
    migrated = true;
  }
}
if (migrated) await db.write();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Microwava is humming on http://localhost:${PORT}`));
