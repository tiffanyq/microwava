import express from 'express';
import { JSONFilePreset } from 'lowdb/node';
import { randomUUID } from 'node:crypto';
import { mkdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ACTIONS, FEELINGS, computeStats, pathFor, stepsFor, randomWattage, WATTAGES, LEGACY_ACTIONS, kitchenAt, randomLayout, isLayout, legacyLayoutFor, FOODS, LEGACY_FOODS } from './public/catalog.js';
import { seedActivities } from './seed.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, 'data');
mkdirSync(DATA_DIR, { recursive: true });

const db = await JSONFilePreset(path.join(DATA_DIR, 'db.json'), { activities: [] });
const app = express();
app.use(express.json({ limit: '50kb' }));
app.set('trust proxy', 1);

// Link previews need a full image URL, so fill in the address the site is being visited at.
const indexHtml = readFileSync(path.join(__dirname, 'public', 'index.html'), 'utf8');
app.get(['/', '/index.html'], (req, res) => {
  const host = req.get('host') || '';
  const origin = /^[\w.-]+(:\d+)?$/.test(host) ? `${req.protocol === 'https' ? 'https' : 'http'}://${host}` : '';
  res.type('html').send(indexHtml.replaceAll('__ORIGIN__', origin));
});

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
  const food = LEGACY_FOODS[input.food] || input.food;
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
    food: FOODS[food] ? food : '',
    layout,
    path: pathFor(actionKeys, kitchen),
    kudos: Array.isArray(input.kudos) ? input.kudos : [],
    comments: Array.isArray(input.comments) ? input.comments : [],
  };
}

// Each device has a private key (sent as X-Microwava-Key) that it stores on the activities and
// comments it posts. Only that key can delete them. Keys are never sent back: an activity or
// comment just says whether it is `mine` for whoever is asking.
const keyOf = (req) => clean(req.get('X-Microwava-Key'), 80);
function view({ ownerKey, ...a }, key) {
  return {
    ...a,
    mine: Boolean(key && ownerKey === key),
    comments: a.comments.map(({ ownerKey: k, ...c }) => ({ ...c, mine: Boolean(key && k === key) })),
  };
}

app.get('/api/activities', (req, res) => {
  const key = keyOf(req);
  const list = [...db.data.activities].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  res.json(list.map((a) => view(a, key)));
});

app.post('/api/activities', async (req, res) => {
  const body = req.body || {};
  if (!clean(body.name, 40)) return res.status(400).json({ error: 'Name is required' });
  const activity = buildActivity({ ...body, id: undefined, createdAt: undefined, kudos: [], comments: [] });
  const ownerKey = keyOf(req);
  if (ownerKey) activity.ownerKey = ownerKey;
  db.data.activities.push(activity);
  await db.write();
  res.status(201).json(view(activity, keyOf(req)));
});

function find(req, res) {
  const a = db.data.activities.find((x) => x.id === req.params.id);
  if (!a) res.status(404).json({ error: 'Not found' });
  return a;
}

app.delete('/api/activities/:id', async (req, res) => {
  const a = find(req, res);
  if (!a) return;
  const key = keyOf(req);
  if (!key || a.ownerKey !== key) return res.status(403).json({ error: 'Not your activity' });
  db.data.activities.splice(db.data.activities.indexOf(a), 1);
  await db.write();
  res.json({ ok: true });
});

app.post('/api/activities/:id/kudos', async (req, res) => {
  const a = find(req, res);
  if (!a) return;
  const name = clean(req.body?.name, 40);
  if (!name) return res.status(400).json({ error: 'Name is required' });
  // Kudos can be given once and never taken back.
  if (!a.kudos.some((k) => k.toLowerCase() === name.toLowerCase())) {
    a.kudos.push(name);
    await db.write();
  }
  res.json(view(a, keyOf(req)));
});

app.post('/api/activities/:id/comments', async (req, res) => {
  const a = find(req, res);
  if (!a) return;
  const name = clean(req.body?.name, 40);
  const text = cleanNote(req.body?.text, 280);
  if (!name || !text) return res.status(400).json({ error: 'Name and text are required' });
  const ownerKey = keyOf(req);
  a.comments.push({ id: randomUUID(), name, text, createdAt: new Date().toISOString(), ...(ownerKey && { ownerKey }) });
  await db.write();
  res.status(201).json(view(a, ownerKey));
});

app.delete('/api/activities/:id/comments/:commentId', async (req, res) => {
  const a = find(req, res);
  if (!a) return;
  const key = keyOf(req);
  const i = a.comments.findIndex((c) => c.id === req.params.commentId);
  if (i < 0) return res.status(404).json({ error: 'Not found' });
  if (!key || a.comments[i].ownerKey !== key) return res.status(403).json({ error: 'Not your comment' });
  a.comments.splice(i, 1);
  await db.write();
  res.json(view(a, key));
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
  // Posts from before the food was saved: work it out from the title ("Lunch Pizza" is pizza).
  if (!('food' in a)) {
    a.food = Object.keys(FOODS).find((food) => new RegExp(`\\b${FOODS[food]}\\b`, 'i').test(a.title || '')) || '';
    migrated = true;
  }
  if (LEGACY_FOODS[a.food]) { a.food = LEGACY_FOODS[a.food]; migrated = true; }
}
if (migrated) await db.write();

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Microwava is humming on http://localhost:${PORT}`));
