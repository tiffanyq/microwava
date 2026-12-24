// Shared between the browser and the server: every thing you can do in the kitchen.
// Where each one sits in the kitchen depends on whose kitchen it is: see kitchenAt().

// label: shown in the game ticker and pick-lists · tag: the short name under each kitchen spot
// short: the stat name on a post ("Counter wipes 4")
// icon: the drawing in /icons
export const ACTIONS = {
  rack:       { label: 'Unload the drying rack',      tag: 'Drying rack', short: 'Rack unloads',        icon: 'dish_rack' },
  hands:      { label: 'Wash your hands',             tag: 'Hands',  short: 'Hand washes',         icon: 'hands' },
  soap:       { label: 'Refill the soap',             tag: 'Soap', short: 'Soap refills',        icon: 'soap' },
  hot_water:  { label: 'Refill the hot water dispenser', tag: 'Hot water', short: 'Hot water refills', icon: 'hot_water' },
  towel:      { label: 'Fold the dish towel',         tag: 'Dish towel',  short: 'Towels folded',       icon: 'dish_towel' },
  bottle:     { label: 'Wash a water bottle',         tag: 'Water bottle', short: 'Bottles washed',     icon: 'water_bottle' },
  pitcher:    { label: 'Refill the water pitcher',    tag: 'Pitcher',     short: 'Pitcher refills',     icon: 'pitcher' },
  fridge:     { label: 'Organize the fridge',         tag: 'Fridge',      short: 'Fridge tidies',       icon: 'fridge' },
  drawer:     { label: 'Organize a drawer',           tag: 'Drawer',      short: 'Drawers tidied',   icon: 'drawer' },
  cabinet:    { label: 'Organize a cabinet',          tag: 'Cabinet',     short: 'Cabinets tidied',  icon: 'cabinet' },
  counter:    { label: 'Wipe the counter',            tag: 'Counter', short: 'Counter wipes',      icon: 'counter' },
  magnets:    { label: 'Rearrange the fridge magnets', tag: 'Magnets',    short: 'Magnets moved',       icon: 'magnet' },
  plants:     { label: 'Water a plant',               tag: 'Plant', short: 'Plants watered',      icon: 'plant' },
  sweep:      { label: 'Sweep',                       tag: 'Floor',       short: 'Sweeps',              icon: 'floor' },
  lights:     { label: 'Flip the lights',             tag: 'Lights',      short: 'Light flips',         icon: 'lights' },
  // unload the dishwasher
  dw_utensil: { label: 'Utensil',           short: 'Utensils put away',   icon: 'utensil', group: 'dishwasher' },
  dw_plate:   { label: 'Plate',             short: 'Plates put away',     icon: 'plate', group: 'dishwasher' },
  dw_bowl:    { label: 'Bowl',              short: 'Bowls put away',      icon: 'bowl', group: 'dishwasher' },
  dw_pot:     { label: 'Pot',               short: 'Pots put away',       icon: 'pot', group: 'dishwasher' },
  dw_cup:     { label: 'Cup',               short: 'Cups put away',       icon: 'cup', group: 'dishwasher' },
  dw_container: { label: 'Storage container', short: 'Containers tidied', icon: 'storage_container', group: 'dishwasher' },
  // self
  squats:     { label: 'Squat',             short: 'Squats',              icon: 'squat', group: 'self' },
  calf:       { label: 'Calf raise',        short: 'Calf raises',         icon: 'calf_raise', group: 'self' },
  jump:       { label: 'Jump',              short: 'Jumps',               icon: 'jump', group: 'self' },
  stretch:    { label: 'Stretch',           short: 'Stretches',           icon: 'stretch', group: 'self' },
  think:      { label: 'Think',             short: 'Thoughts',            icon: 'think', group: 'self' },
  stare_mw:   { label: 'Stare at microwave', short: 'Stares', icon: 'stare', group: 'self' },
  hum:        { label: 'Hum with microwave', short: 'Hums',               icon: 'hum', group: 'self' },
  // phone
  read_text:  { label: 'Read a text',       short: 'Texts read',          icon: 'read_text', group: 'phone' },
  text_back:  { label: 'Text back',         short: 'Texts sent',          icon: 'reply', group: 'phone' },
  mark_unread: { label: 'Mark a text as unread', short: 'Marked unread',  icon: 'mark_unread', group: 'phone' },
  del_email:  { label: 'Delete an email',   short: 'Emails deleted',      icon: 'delete', group: 'phone' },
  del_photo:  { label: 'Delete a photo',    short: 'Photos deleted',      icon: 'delete', group: 'phone' },
  close_tab:  { label: 'Close a tab',       short: 'Tabs closed',         icon: 'close_tab', group: 'phone' },
};

export const GROUPS = {
  dishwasher: { label: 'Unload the dishwasher', tag: 'Dishwasher', icon: 'dishwasher' },
  self:       { label: 'Self', tag: 'Self', icon: 'self' },
  phone:      { label: 'Pick up your phone', tag: 'Phone', icon: 'phone' },
};

// Action keys from before the list above, and what each became. Used to redraw old posts' maps.
export const LEGACY_ACTIONS = {
  dishwasher: 'dw_plate', fridge: 'fridge', trash: 'sweep', water: 'hot_water', open_text: 'read_text', stare_space: 'stare_mw',
};

export const FEELINGS = [
  'Easy',
  'Moderate',
  'Max Effort',
  'The microwave stole my time',
  'The microwave gifted me time',
];

// The food that spins in the microwave, picked at random for each run. Keys are drawings in /icons.
export const FOODS = {
  pasta: 'Pasta',
  burrito: 'Burrito',
  noodles: 'Noodles',
  pizza: 'Pizza',
  coffee: 'Coffee',
  rice: 'Rice',
  vegetables: 'Vegetables',
  water: 'Water',
  sweet_potato: 'Sweet Potato',
  egg: 'Egg',
};

// Foods used to be saved as emojis. Ones without a drawing (stew, oatmeal...) aren't here:
// those posts keep their title and just show no food icon.
export const LEGACY_FOODS = {
  '🍝': 'pasta', '🌯': 'burrito', '🍜': 'noodles', '🍕': 'pizza', '☕️': 'coffee', '🍚': 'rice',
};

// Default activity title: time of day plus the food spinning in the microwave.
export function titleFor(date, food) {
  const h = date.getHours();
  const name = FOODS[food] || 'Leftovers';
  if (h < 6) return `Night ${name}`;
  if (h < 12) return `Morning ${name}`;
  if (h < 14) return `Lunch ${name}`;
  if (h < 18) return `Afternoon ${name}`;
  return `Evening ${name}`;
}

export function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${String(s).padStart(2, '0')}`;
}

// Turn a list of action keys into the stats shown on a card.
export function computeStats(actionKeys, durationSec) {
  const counts = {};
  for (const k of actionKeys) counts[k] = (counts[k] || 0) + 1;
  const ranked = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  const top = ranked.slice(0, 2).map(([k, n]) => ({ label: ACTIONS[k].short, value: String(n) }));
  // Pad so every card has two headline stats, Strava style.
  if (top.length < 2) {
    const perMin = durationSec ? (actionKeys.length / (durationSec / 60)) : 0;
    top.push({ label: 'Pace', value: `${perMin.toFixed(1)} /min` });
  }
  if (top.length < 2) top.push({ label: 'Things done', value: String(actionKeys.length) });
  return { counts, top, total: actionKeys.length };
}

// Kitchen "distance": sum of hops between spots, in very scientific kitchen units.
// ---------- kitchen layouts ----------
// Ten hand-made kitchens, each of which can be turned to face any of the four walls and
// mirrored, so 80 in all. Each player is given one at random on their device, kept for as
// long as they keep the same name (see `profile` in app.js), and saved with every post. Positions are on a 100 x 100
// floor plan, drawn here with the sink wall at the top. Fixtures are drawn under the spots:
//   ['box', x, y, w, h] counter or cupboard   ['sink', ...] sink   ['plant', ...] plant corner
//   ['table', cx, cy, r] round table
const KITCHENS = [
  { // 1. Classic: long back counter, island, table by the door
    microwave: [88, 11],
    spots: { rack: [12, 11], hands: [31, 11], soap: [50, 11], hot_water: [69, 11],
      towel: [12, 30], dishwasher: [31, 30], bottle: [50, 30], pitcher: [69, 30], fridge: [88, 30],
      drawer: [12, 50], cabinet: [31, 50], counter: [50, 50], magnets: [88, 50],
      self: [40, 70], phone: [66, 70], plants: [12, 88], sweep: [40, 88], lights: [88, 88] },
    fixtures: [['box', 4, 4, 92, 14], ['sink', 22, 6, 37, 10], ['box', 4, 22, 16, 36], ['box', 24, 23, 14, 14],
      ['box', 43, 23, 33, 14], ['box', 80, 22, 16, 38], ['box', 24, 43, 33, 14], ['table', 66, 72, 9], ['plant', 4, 80, 18, 16]],
  },
  { // 2. Galley: counters down both long walls, island in the aisle
    microwave: [88, 10],
    spots: { rack: [12, 10], hands: [12, 26], soap: [12, 42], towel: [12, 58], drawer: [12, 74],
      hot_water: [88, 26], pitcher: [88, 42], fridge: [88, 58], magnets: [88, 74],
      bottle: [40, 34], counter: [60, 34], cabinet: [40, 52], dishwasher: [60, 52],
      phone: [35, 71], self: [63, 71], plants: [12, 90], sweep: [50, 90], lights: [88, 90] },
    fixtures: [['box', 4, 4, 17, 78], ['sink', 6, 19, 13, 15], ['box', 79, 4, 17, 46], ['box', 79, 52, 17, 30],
      ['box', 30, 26, 40, 34], ['table', 35, 73, 8], ['plant', 4, 84, 17, 12]],
  },
  { // 3. U-shape: counters on three walls, small island, table in the open end
    microwave: [88, 11],
    spots: { rack: [12, 11], hands: [31, 11], soap: [50, 11], bottle: [69, 11],
      towel: [12, 30], drawer: [12, 48], cabinet: [12, 66],
      hot_water: [88, 30], pitcher: [88, 48], fridge: [88, 68], magnets: [88, 86],
      dishwasher: [40, 42], counter: [60, 42], phone: [45, 70], self: [66, 68],
      plants: [12, 88], sweep: [30, 88], lights: [65, 88] },
    fixtures: [['box', 4, 4, 92, 14], ['sink', 22, 6, 37, 10], ['box', 4, 20, 16, 56], ['box', 80, 20, 16, 38],
      ['box', 80, 60, 16, 34], ['box', 30, 35, 40, 15], ['table', 45, 72, 9], ['plant', 4, 80, 18, 16]],
  },
  { // 4. Big island: one wall of counter, a large island, fridge on the side
    microwave: [12, 11],
    spots: { hands: [31, 11], soap: [50, 11], hot_water: [69, 11], pitcher: [88, 11],
      fridge: [12, 30], magnets: [12, 48],
      rack: [35, 34], bottle: [55, 34], towel: [75, 34], dishwasher: [35, 56], counter: [55, 56], cabinet: [75, 56],
      drawer: [12, 70], sweep: [34, 74], self: [56, 80], phone: [80, 80], plants: [12, 90], lights: [34, 90] },
    fixtures: [['box', 4, 4, 92, 14], ['sink', 24, 6, 34, 10], ['box', 4, 22, 16, 36], ['box', 26, 26, 58, 40],
      ['box', 4, 62, 16, 16], ['table', 80, 82, 9], ['plant', 4, 82, 18, 14]],
  },
  { // 5. Dining kitchen: appliances round the edge, big table in the middle
    microwave: [12, 11],
    spots: { hands: [31, 11], soap: [50, 11], hot_water: [69, 11], rack: [88, 11],
      cabinet: [12, 30], drawer: [12, 47], counter: [12, 64], towel: [31, 30],
      dishwasher: [88, 31], bottle: [88, 51], fridge: [88, 71], magnets: [88, 90],
      phone: [50, 44], pitcher: [50, 62], plants: [12, 88], self: [30, 82], sweep: [48, 90], lights: [68, 90] },
    fixtures: [['box', 4, 4, 92, 14], ['sink', 22, 6, 37, 10], ['box', 4, 22, 16, 50], ['box', 24, 24, 14, 12],
      ['box', 80, 20, 16, 32], ['box', 80, 54, 16, 40], ['table', 50, 53, 13], ['plant', 4, 80, 18, 16]],
  },
  { // 6. L-shape with a peninsula, table in the corner
    microwave: [69, 11],
    spots: { rack: [12, 11], hands: [31, 11], soap: [50, 11], fridge: [88, 12], magnets: [88, 30],
      hot_water: [12, 30], pitcher: [12, 47], towel: [12, 64], dishwasher: [31, 28], cabinet: [50, 28],
      bottle: [31, 47], counter: [50, 47], drawer: [69, 47],
      self: [45, 70], phone: [72, 68], lights: [12, 84], sweep: [30, 90], plants: [88, 90] },
    fixtures: [['box', 4, 4, 76, 14], ['sink', 22, 6, 37, 10], ['box', 80, 4, 16, 34], ['box', 4, 20, 16, 56],
      ['box', 24, 21, 14, 13], ['box', 43, 21, 14, 13], ['box', 20, 40, 58, 14], ['table', 72, 70, 10], ['plant', 78, 82, 18, 14]],
  },
  { // 7. Corner kitchen: counters in the top right, dining space on the left
    microwave: [88, 28],
    spots: { fridge: [12, 12], magnets: [12, 29], hands: [41, 11], soap: [60, 11], rack: [79, 11],
      hot_water: [88, 45], pitcher: [88, 62], cabinet: [88, 79],
      dishwasher: [45, 37], bottle: [64, 37], self: [12, 46], counter: [51, 59], drawer: [69, 59],
      phone: [30, 64], plants: [12, 88], lights: [32, 88], towel: [52, 87], sweep: [70, 92] },
    fixtures: [['box', 4, 4, 16, 34], ['box', 34, 4, 62, 14], ['sink', 34, 6, 32, 10], ['box', 80, 20, 16, 68],
      ['box', 38, 30, 34, 14], ['box', 44, 52, 32, 14], ['box', 42, 80, 22, 14], ['table', 30, 66, 12], ['plant', 4, 80, 18, 16]],
  },
  { // 8. Twin islands: back counter, two islands side by side, fridge in the corner
    microwave: [12, 11],
    spots: { rack: [31, 11], hands: [50, 11], soap: [69, 11], hot_water: [88, 11],
      pitcher: [17, 36], bottle: [36, 36], dishwasher: [64, 36], towel: [83, 36],
      cabinet: [11, 56], drawer: [11, 73], self: [32, 62], counter: [50, 58], phone: [70, 60],
      fridge: [88, 74], magnets: [88, 90], plants: [11, 90], sweep: [36, 88], lights: [60, 90] },
    fixtures: [['box', 4, 4, 92, 14], ['sink', 40, 6, 20, 10], ['box', 8, 29, 36, 15], ['box', 56, 29, 36, 15],
      ['box', 4, 50, 14, 30], ['box', 42, 51, 16, 14], ['table', 70, 62, 9], ['box', 80, 66, 16, 30], ['plant', 4, 84, 16, 12]],
  },
  { // 9. Long peninsula across the room, dining below
    microwave: [88, 11],
    spots: { rack: [12, 11], hands: [31, 11], soap: [50, 11], hot_water: [69, 11],
      fridge: [88, 32], magnets: [88, 50],
      towel: [12, 45], dishwasher: [31, 45], bottle: [50, 45], pitcher: [69, 45],
      cabinet: [12, 69], drawer: [31, 69], counter: [50, 69], phone: [75, 72],
      plants: [12, 90], self: [40, 90], sweep: [60, 90], lights: [88, 90] },
    fixtures: [['box', 4, 4, 92, 14], ['sink', 22, 6, 37, 10], ['box', 80, 24, 16, 34], ['box', 4, 38, 72, 14],
      ['box', 4, 62, 54, 14], ['table', 75, 74, 9], ['plant', 4, 82, 18, 14]],
  },
  { // 10. Square island: sink on the side wall, island in the middle
    microwave: [12, 11],
    spots: { hot_water: [31, 11], pitcher: [50, 11], bottle: [69, 11], rack: [88, 11],
      hands: [12, 30], soap: [12, 47], towel: [12, 64], fridge: [88, 32], magnets: [88, 50],
      dishwasher: [40, 38], counter: [60, 38], cabinet: [40, 58], drawer: [60, 58],
      sweep: [80, 70], lights: [12, 88], self: [32, 84], phone: [60, 80], plants: [88, 90] },
    fixtures: [['box', 4, 4, 92, 14], ['box', 4, 22, 16, 50], ['sink', 6, 24, 12, 30], ['box', 80, 22, 16, 36],
      ['box', 30, 30, 40, 36], ['table', 60, 82, 9], ['plant', 78, 82, 18, 14]],
  },
];

function nameHash(text) {
  let h = 2166136261;
  for (const c of String(text || '').trim().toLowerCase()) h = Math.imul(h ^ c.codePointAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h = Math.imul(h ^ (h >>> 13), 3266489909);
  return (h ^ (h >>> 16)) >>> 0;
}

// Layout number = design + 10 x turn. Turns 0-3 rotate a quarter turn clockwise each time;
// 4-7 mirror left to right first. 0-9 are the designs as drawn, so older posts look the same.
const TURNS = 8;
export const KITCHEN_DESIGNS = KITCHENS.length;
export const KITCHEN_COUNT = KITCHENS.length * TURNS;
export const randomLayout = () => Math.floor(Math.random() * KITCHEN_COUNT);
export const isLayout = (n) => Number.isInteger(n) && n >= 0 && n < KITCHEN_COUNT;

function turnPoint([x, y], turn) {
  if (turn >= 4) x = 100 - x;
  for (let i = 0; i < turn % 4; i++) [x, y] = [100 - y, x];
  return [x, y];
}

function turnFixture([kind, ...n], turn) {
  if (kind === 'table') return [kind, ...turnPoint([n[0], n[1]], turn), n[2]];
  const [x, y, w, h] = n;
  const [ax, ay] = turnPoint([x, y], turn);
  const [bx, by] = turnPoint([x + w, y + h], turn);
  return [kind, Math.min(ax, bx), Math.min(ay, by), Math.abs(bx - ax), Math.abs(by - ay)];
}

// Posts from before layouts were saved with them got one picked from the poster's name.
export const legacyLayoutFor = (name) => nameHash(name) % KITCHENS.length; // as drawn, unturned

// Kitchen number `index` (0-79), with its spots as { x, y }.
export function kitchenAt(index) {
  const n = isLayout(index) ? index : 0;
  const k = KITCHENS[n % KITCHENS.length];
  const turn = Math.floor(n / KITCHENS.length);
  const pt = (p) => { const [x, y] = turnPoint(p, turn); return { x, y }; };
  return {
    index: n,
    microwave: pt(k.microwave),
    spots: Object.fromEntries(Object.entries(k.spots).map(([key, p]) => [key, pt(p)])),
    fixtures: k.fixtures.map((f) => turnFixture(f, turn)),
  };
}

// Where an action happens: its own spot, or its group's (every phone action is at the phone).
export function spotFor(kitchen, key) {
  return kitchen.spots[ACTIONS[key]?.group || key];
}

// Steps: the walk from the microwave to each spot in turn and back, at 6 floor units a step.
export function stepsFor(actionKeys, kitchen) {
  let prev = kitchen.microwave;
  let dist = 0;
  for (const k of actionKeys) {
    const a = spotFor(kitchen, k);
    dist += Math.hypot(a.x - prev.x, a.y - prev.y);
    prev = a;
  }
  dist += Math.hypot(kitchen.microwave.x - prev.x, kitchen.microwave.y - prev.y);
  return Math.round(dist / 6);
}

export function pathFor(actionKeys, kitchen) {
  const pts = [[kitchen.microwave.x, kitchen.microwave.y]];
  for (const k of actionKeys) {
    const a = spotFor(kitchen, k);
    const last = pts[pts.length - 1];
    if (last[0] !== a.x || last[1] !== a.y) pts.push([a.x, a.y]);
  }
  pts.push([kitchen.microwave.x, kitchen.microwave.y]);
  return pts;
}

// A vague place for a post, from the poster's device time zone (no GPS, no lookup).
// Common zones map to a country; anything else falls back to its region.
const ZONE_COUNTRY = {
  'Europe/London': 'UK', 'Europe/Belfast': 'UK', 'Europe/Dublin': 'Ireland',
  'Europe/Paris': 'France', 'Europe/Berlin': 'Germany', 'Europe/Madrid': 'Spain',
  'Europe/Rome': 'Italy', 'Europe/Amsterdam': 'Netherlands', 'Europe/Brussels': 'Belgium',
  'Europe/Lisbon': 'Portugal', 'Europe/Zurich': 'Switzerland', 'Europe/Vienna': 'Austria',
  'Europe/Stockholm': 'Sweden', 'Europe/Oslo': 'Norway', 'Europe/Copenhagen': 'Denmark',
  'Europe/Helsinki': 'Finland', 'Europe/Warsaw': 'Poland', 'Europe/Prague': 'Czechia',
  'Europe/Athens': 'Greece', 'Europe/Istanbul': 'Türkiye', 'Europe/Kyiv': 'Ukraine',
  'America/New_York': 'US', 'America/Chicago': 'US', 'America/Denver': 'US',
  'America/Phoenix': 'US', 'America/Los_Angeles': 'US', 'America/Anchorage': 'US',
  'America/Detroit': 'US', 'Pacific/Honolulu': 'US',
  'America/Toronto': 'Canada', 'America/Vancouver': 'Canada', 'America/Edmonton': 'Canada',
  'America/Winnipeg': 'Canada', 'America/Halifax': 'Canada', 'America/St_Johns': 'Canada',
  'America/Mexico_City': 'Mexico', 'America/Sao_Paulo': 'Brazil',
  'America/Argentina/Buenos_Aires': 'Argentina', 'America/Bogota': 'Colombia',
  'America/Lima': 'Peru', 'America/Santiago': 'Chile',
  'Asia/Tokyo': 'Japan', 'Asia/Seoul': 'South Korea', 'Asia/Shanghai': 'China',
  'Asia/Hong_Kong': 'Hong Kong', 'Asia/Taipei': 'Taiwan', 'Asia/Singapore': 'Singapore',
  'Asia/Kolkata': 'India', 'Asia/Calcutta': 'India', 'Asia/Dubai': 'UAE',
  'Asia/Bangkok': 'Thailand', 'Asia/Jakarta': 'Indonesia', 'Asia/Manila': 'Philippines',
  'Asia/Ho_Chi_Minh': 'Vietnam', 'Asia/Kuala_Lumpur': 'Malaysia', 'Asia/Jerusalem': 'Israel',
  'Australia/Sydney': 'Australia', 'Australia/Melbourne': 'Australia', 'Australia/Brisbane': 'Australia',
  'Australia/Perth': 'Australia', 'Australia/Adelaide': 'Australia',
  'Pacific/Auckland': 'New Zealand',
  'Africa/Johannesburg': 'South Africa', 'Africa/Lagos': 'Nigeria', 'Africa/Nairobi': 'Kenya',
  'Africa/Cairo': 'Egypt',
};
const ZONE_REGION = {
  Europe: 'Europe', America: 'the Americas', Asia: 'Asia', Africa: 'Africa',
  Australia: 'Australia', Pacific: 'the Pacific', Atlantic: 'the Atlantic', Indian: 'the Indian Ocean',
};

export function placeFor(timeZone) {
  if (!timeZone) return '';
  return ZONE_COUNTRY[timeZone] || ZONE_REGION[timeZone.split('/')[0]] || '';
}

// Each player's microwave gets a random wattage, kept the same way as their kitchen.
export const WATTAGES = [600, 700, 750, 800, 900, 950, 1000, 1100, 1200];
export const randomWattage = () => WATTAGES[Math.floor(Math.random() * WATTAGES.length)];
