// A few example microwavers so the feed is never empty on first launch.

// The most recent time it was `hour:minute` in `timeZone`, `daysBack` days earlier still.
// Posts show their time in the poster's time zone, so this keeps "Lunch Pizza" at lunchtime.
function localTime(timeZone, hour, minute, daysBack = 0) {
  const now = Date.now();
  const parts = Object.fromEntries(new Intl.DateTimeFormat('en-US', {
    timeZone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric',
  }).formatToParts(now).map((p) => [p.type, Number(p.value)]));
  const offset = Date.UTC(parts.year, parts.month - 1, parts.day, parts.hour, parts.minute) - Math.floor(now / 60000) * 60000;
  let t = Date.UTC(parts.year, parts.month - 1, parts.day - daysBack, hour, minute) - offset;
  if (t > now) t -= 24 * 60 * 60000;
  return t;
}
const iso = (t) => new Date(Math.min(t, Date.now())).toISOString();
const later = (t, minutes) => iso(t + minutes * 60000);

export function seedActivities() {
  const lunch = localTime('America/Chicago', 12, 40);
  const morning = localTime('America/New_York', 8, 15);
  const evening = localTime('America/Los_Angeles', 19, 30, 1);
  const night = localTime('Europe/London', 1, 10, 1);
  return [
    {
      name: 'Juniper O',
      title: 'Lunch Pizza',
      food: 'pizza',
      note: 'Got the whole dishwasher unloaded today!',
      feel: 'Max Effort',
      durationSec: 90,
      createdAt: iso(lunch),
      timeZone: 'America/Chicago',
      actions: ['dw_plate', 'dw_plate', 'dw_bowl', 'dw_utensil', 'dw_utensil', 'dw_cup', 'dw_plate', 'counter', 'counter', 'sweep', 'sweep', 'squats', 'squats', 'squats'],
      kudos: ['Mira', 'Dee', 'Peter K'],
      comments: [{ id: 'c1', name: 'Dee', text: 'Two dishes in 90 seconds?? Teach me', createdAt: later(lunch, 18) }],
    },
    {
      name: 'Mira',
      title: 'Morning Coffee',
      food: 'coffee',
      note: 'Brain absolutely fried today',
      feel: 'Moderate',
      durationSec: 60,
      createdAt: iso(morning),
      timeZone: 'America/New_York',
      actions: ['fridge', 'fridge', 'text_back', 'magnets', 'read_text', 'fridge', 'calf', 'calf', 'jump'],
      kudos: ['Juniper O'],
      comments: [],
    },
    {
      name: 'Dee',
      title: 'Evening Noodles',
      food: 'noodles',
      note: 'i think the recording glitched...didnt actually water this many plants :(',
      feel: 'The microwave gifted me time',
      durationSec: 60,
      createdAt: iso(evening),
      timeZone: 'America/Los_Angeles',
      actions: ['plants', 'plants', 'plants', 'plants', 'hot_water', 'stretch', 'stretch', 'drawer', 'del_email', 'del_email', 'close_tab'],
      kudos: ['Marcus Bell', 'Juniper O', 'Tiffany', 'Sam'],
      comments: [
        { id: 'c2', name: 'Tiffany', text: 'getting through your emails!!!', createdAt: later(evening, 45) },
        { id: 'c3', name: 'Mira', text: 'Inspiring as always', createdAt: later(evening, 110) },
      ],
    },
    {
      name: 'Tiffany',
      title: 'Night Burrito',
      food: 'burrito',
      note: 'Just stood there and watched it spin. Felt nice actually',
      feel: 'Easy',
      durationSec: 45,
      createdAt: iso(night),
      timeZone: 'Europe/London',
      actions: [],
      kudos: ['Dee'],
      comments: [],
    },
  ];
}
