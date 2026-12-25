import { ACTIONS, GROUPS, FEELINGS, FOODS, kitchenAt, randomLayout, isLayout, KITCHEN_DESIGNS, randomWattage, WATTAGES, spotFor, titleFor, formatTime, computeStats, pathFor, stepsFor, placeFor } from './catalog.js';

const app = document.getElementById('app');

// On desktop the phone is drawn at real iPhone size (393×852) and scaled down to fit short
// windows. 74px leaves room for the page padding and the bezel.
function fitPhone() {
  const scale = Math.min(1, (innerHeight - 74) / 852, (innerWidth - 74) / 393);
  document.documentElement.style.setProperty('--phone-scale', Math.max(0.5, scale).toFixed(3));
}
fitPhone();
addEventListener('resize', fitPhone);
const params = new URLSearchParams(location.search);
const DEFAULT_SECONDS = Math.min(Math.max(Number(params.get('seconds')) || 60, 3), 180);
const FOOD_KEYS = Object.keys(FOODS);

// This device's player: a kitchen layout and microwave wattage picked at random, and a private
// key that lets them delete their own comments. All kept until they log out or pair the
// microwave under a different name. Someone else using the same name on another device gets
// their own.
const newKey = () => (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random()}`.replace('.', ''));
function profile() {
  let p = null;
  try { p = JSON.parse(localStorage.getItem('microwava:profile')); } catch {}
  const sameName = p && p.name.toLowerCase() === state.name.toLowerCase();
  if (!sameName || !isLayout(p.layout) || !WATTAGES.includes(p.watts)) {
    p = { name: state.name, layout: randomLayout(), watts: randomWattage(), key: newKey(), turned: true };
    localStorage.setItem('microwava:profile', JSON.stringify(p));
  } else if (!p.key || !p.turned) {
    p.key ||= newKey();
    // Kitchens from before layouts could be turned: same design, now facing a random wall.
    if (!p.turned) p.layout = (p.layout % KITCHEN_DESIGNS) + KITCHEN_DESIGNS * Math.floor(Math.random() * 8);
    p.turned = true;
    localStorage.setItem('microwava:profile', JSON.stringify(p));
  }
  return p;
}

const state = {
  name: localStorage.getItem('microwava:name') || '',
  activities: [],
  openComments: new Set(),
  newId: null,
  session: null,
  retryTimer: null,
  retries: 0,
};

// ---------- tiny helpers ----------
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const h = (html) => { const t = document.createElement('template'); t.innerHTML = html.trim(); return t.content; };
const AV_COLORS = ['#FC5200', '#2f80ed', '#9b51e0', '#27ae60', '#e2a400', '#eb5757', '#219ebc', '#6d597a'];
function avatar(name, cls = '') {
  let hash = 0;
  for (const c of name) hash = (hash * 31 + c.charCodeAt(0)) >>> 0;
  const initials = name.split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0].toUpperCase()).join('');
  return `<span class="avatar ${cls}" style="background:${AV_COLORS[hash % AV_COLORS.length]}" title="${esc(name)}">${esc(initials || '?')}</span>`;
}
// One of the hand-drawn icons in /icons.
const icon = (name) => `<img class="ico" src="/icons/${name}.png" alt="" draggable="false" />`;
// Full-screen black "Nice work!" moment. `then` runs as it fades, revealing the next screen.
function celebrate(text, iconName, then) {
  const phone = document.querySelector('.phone');
  document.querySelector('.celebrate')?.remove();
  const el = h(`<div class="celebrate" role="status">
    <svg class="swoosh" viewBox="0 0 400 860" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      <path d="M430 -40 C 380 120, 300 190, 170 250 S -20 340, -60 420" />
      <path d="M-60 640 C 40 720, 120 760, 220 760 S 380 700, 460 640" />
    </svg>
    <div class="celebrate-body">${iconName ? `<span class="celebrate-icon">${icon(iconName)}</span>` : ''}<h2>${esc(text)}</h2></div>
  </div>`).firstElementChild;
  phone.appendChild(el);
  phone.classList.add('dark');
  setTimeout(() => {
    then?.();
    el.classList.add('out');
    phone.classList.remove('dark');
    setTimeout(() => el.remove(), 500);
  }, 1800);
}

// A short message at the bottom of the screen. `seconds` is how long it stays up.
function toast(msg, seconds = 2.6) {
  const t = document.createElement('div');
  t.className = 'toast';
  t.textContent = msg;
  t.style.animationDuration = `${seconds}s`;
  app.appendChild(t);
  setTimeout(() => t.remove(), seconds * 1000 + 100);
}
async function api(path, body, method = body ? 'POST' : 'GET') {
  const headers = { 'Content-Type': 'application/json' };
  if (state.name) headers['X-Microwava-Key'] = profile().key;
  const res = await fetch(path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  if (!res.ok) throw new Error((await res.json().catch(() => ({}))).error || res.statusText);
  return res.json();
}
function tickClock() {
  const el = document.getElementById('clock');
  if (el) el.textContent = new Date().toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }).replace(/\s?[AP]M/i, '');
}
tickClock();
setInterval(tickClock, 15000);

function whenLabel(a) {
  const tz = a.timeZone || undefined;
  const d = new Date(a.createdAt);
  let date;
  try {
    date = d.toLocaleString('en-US', { timeZone: tz, month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  } catch {
    date = d.toLocaleString('en-US', { month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit' });
  }
  return date.replace(/, (\d{1,2}:\d{2})/, ' at $1');
}
const placeLabel = (a) => placeFor(a.timeZone);

// ---------- microwave + kitchen drawings ----------
// The hand-drawn microwave (microwave-ink.png, 800 x 572). The timer shows on its black display and
// the food sits on the plate, spinning while it runs.
// FOOD_Y sets each drawing's height so its bottom edge rests on the plate.
const FOOD_Y = { vegetables: -21, water: -21, sweet_potato: -17.5, coffee: -17, pizza: -20, egg: -20.7, noodles: -19, rice: -18.6, burrito: -17.3, pasta: -14.3, self: -20.7 };
function microwave({ time = '1:00', on = false, mini = false, food = 'noodles' } = {}) {
  return `<svg class="mw ${on ? 'on' : ''} ${mini ? 'mini' : ''}" viewBox="0 0 800 572" role="img" aria-label="Microwave">
    <image href="/microwave-ink.png" width="800" height="572"/>
    <text class="mw-display" data-display x="623" y="224" text-anchor="middle" dominant-baseline="middle">${time}</text>
    <g transform="translate(228 414) scale(6.9)"><g>
      <image href="/icons/${food}.png" x="-12" y="${FOOD_Y[food] ?? -20}" width="24" height="24"/>
      ${on && !matchMedia('(prefers-reduced-motion: reduce)').matches ? '<animateTransform attributeName="transform" type="scale" values="1 1; 0.2 1; -1 1; -0.2 1; 1 1" dur="6s" repeatCount="indefinite"/>' : ''}
    </g></g>
  </svg>`;
}

// The floor plan of someone's kitchen, drawn in a 100 x 100 box. Used for the game board
// (light) and every post's map (mapStyle, greener).
function floorPlan(kitchen, mapStyle = false) {
  const wall = mapStyle ? '#d3d9c6' : '#e9e2d6';
  const fill = {
    box: mapStyle ? '#e3e8d8' : '#f4efe7',
    sink: mapStyle ? '#eef2e6' : '#fbf8f3',
    plant: mapStyle ? '#dbe7cc' : '#e8f1df',
  };
  const edge = mapStyle ? '#cbd2bc' : '#ddd3c3';
  const shapes = kitchen.fixtures.map(([kind, ...n]) => (kind === 'table'
    ? `<circle cx="${n[0]}" cy="${n[1]}" r="${n[2]}" fill="${fill.box}" stroke="${edge}" stroke-width=".6"/>`
    : `<rect x="${n[0]}" y="${n[1]}" width="${n[2]}" height="${n[3]}" rx="3.5" fill="${fill[kind]}" stroke="${edge}" stroke-width=".6"/>`)).join('');
  return `<rect x="2" y="2" width="96" height="96" rx="3" fill="none" stroke="${wall}" stroke-width="2"/>${shapes}`;
}

// `markers`: the start dot and checkered finish dot. Feed posts show just the line.
function mapSVG(points, kitchen, { markers = true } = {}) {
  const pts = points.map(([x, y]) => `${x},${y}`).join(' ');
  const [sx, sy] = points[0];
  const [ex, ey] = points[points.length - 1];
  return `<svg class="map" viewBox="0 0 100 100" preserveAspectRatio="xMidYMid meet">
    <rect width="100" height="100" fill="#eef2e6"/>
    ${floorPlan(kitchen, true)}
    ${points.length > 1 ? `<polyline points="${pts}" fill="none" stroke="#fff" stroke-width="3.2" stroke-linejoin="round" stroke-linecap="round" opacity=".9"/>
    <polyline points="${pts}" fill="none" stroke="#FC5200" stroke-width="1.8" stroke-linejoin="round" stroke-linecap="round"/>` : ''}
    ${markers ? `<circle cx="${sx}" cy="${sy}" r="2.6" fill="#2bb04a" stroke="#fff" stroke-width="1"/>
    <pattern id="finishChecks" width="2" height="2" patternUnits="userSpaceOnUse" x="${ex}" y="${ey}"><rect width="2" height="2" fill="#fff"/><rect width="1" height="1" fill="#000"/><rect x="1" y="1" width="1" height="1" fill="#000"/></pattern>
    <circle cx="${ex + 5}" cy="${ey}" r="2.6" fill="url(#finishChecks)" stroke="#fff" stroke-width="1"/>` : ''}
  </svg>`;
}

// only for mobile dimensions (landing page)
const BYLINE = '<p class="byline">By <a href="https://anotherbrowsertab.com" target="_blank" rel="noopener">Another Browser Tab</a></p>';

// ---------- screen 1: onboarding ----------
// Tapping your name: log out, after checking. Logging out forgets this device's kitchen,
// microwave and comment key, so comments you posted can no longer be deleted from here.
function confirmDialog(title, yesLabel, onYes, body = '', footer = '') {
  const dlg = h(`<div class="dialog-bg" role="dialog" aria-modal="true" aria-labelledby="dlgTitle">
    <div class="dialog">
      <h3 id="dlgTitle">${esc(title)}</h3>
      ${body ? `<p>${esc(body)}</p>` : ''}
      <button class="btn" data-yes>${esc(yesLabel)}</button>
      <button class="btn ghost" data-no>Cancel</button>
      ${footer}
    </div>
  </div>`).firstElementChild;
  dlg.addEventListener('click', (e) => {
    if (e.target.closest('[data-yes]')) {
      dlg.remove();
      onYes();
    } else if (e.target === dlg || e.target.closest('[data-no]')) {
      dlg.remove();
    }
  });
  app.querySelector('.screen').appendChild(dlg);
  dlg.querySelector('[data-no]').focus();
}

function confirmLogout() {
  confirmDialog('Log out from Microwava?', 'Yes, log out', () => {
    state.name = '';
    localStorage.removeItem('microwava:name');
    localStorage.removeItem('microwava:profile');
    renderOnboarding();
  }, '', BYLINE);
}

function renderOnboarding() {
  stopRetry();
  app.innerHTML = '';
  app.append(h(`<section class="screen onboard">
    <div class="hero">
      <div><a class="logo" style="font-size:30px" href="https://anotherbrowsertab.com" target="_blank" rel="noopener">MICROWAVA</a></div>
      <div style="width:100%;display:flex;justify-content:center;margin-top:26px">${microwave({ time: 'HI!', food: 'self' })}</div>
      <h2>Record. Reheat. Kudos.</h2>
      <p>Every effort counts on Microwava. Track and share with friends. Start your journey today.</p>
      ${BYLINE}
    </div>
    <form id="joinForm" autocomplete="off">
      <div>
        <label for="microwaver">Enter your name here:</label>
        <input id="microwaver" name="microwaver" class="field" maxlength="40" value="${esc(state.name)}" required
          autocomplete="off" autocapitalize="words" spellcheck="false" data-1p-ignore data-lpignore="true" data-form-type="other" />
      </div>
      <button class="btn" type="submit">Pair my microwave</button>
    </form>
  </section>`));
  const input = document.getElementById('microwaver');
  setTimeout(() => input.focus(), 50);
  document.getElementById('joinForm').addEventListener('submit', (e) => {
    e.preventDefault();
    const name = input.value.replace(/\s+/g, ' ').trim();
    if (!name) return;
    state.name = name;
    localStorage.setItem('microwava:name', name);
    profile(); // a new name gets a new kitchen and microwave
    renderFeed();
  });
}

// ---------- screen 2 & 6: feed ----------
const ICON_KUDOS = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M7 10v11H3V10h4zm0 0 4-8c1.7 0 2.8 1.3 2.5 3L13 9h6.2c1.3 0 2.2 1.2 1.9 2.4l-2.1 8c-.3 1-1.1 1.6-2.1 1.6H7"/></svg>';
const ICON_PAUSE = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1"/><rect x="14" y="5" width="4" height="14" rx="1"/></svg>';
const ICON_PLAY = '<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.5-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
const ICON_COMMENT = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"><path d="M4 5h16v11H9l-5 4V5z"/><path d="M8 9.5h8M8 12.5h5" stroke-linecap="round"/></svg>';

function cardHTML(a) {
  const gaveKudos = a.kudos.some((k) => k.toLowerCase() === state.name.toLowerCase());
  const stats = [...a.topStats.filter((s) => s.label !== 'Steps'), { label: 'Time', value: formatTime(a.durationSec) }];
  const kudosText = a.kudos.length === 0 ? 'Be the first to give kudos!' : `${a.kudos.length} gave kudos`;
  const open = state.openComments.has(a.id);
  return `<article class="card ${a.id === state.newId ? 'new' : ''}" data-id="${a.id}">
    <div class="card-head">${avatar(a.name)}
      <div><div class="who">${esc(a.name)}</div>
      <div class="meta">${esc(whenLabel(a))}${a.watts ? ` · ${a.watts}W` : ''}<br>${FOODS[a.food] ? `${icon(a.food)} ` : ''}Kitchen${placeLabel(a) ? `, ${esc(placeLabel(a))}` : ''}</div></div>
      ${a.mine ? `<button class="post-del" data-del-post aria-label="Delete activity"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg></button>` : ''}
    </div>
    <h2>${esc(a.title)}</h2>
    ${a.note ? `<p class="note">${esc(a.note)}</p>` : ''}
    ${a.feel ? `<span class="feel">${esc(a.feel)}</span>` : ''}
    <div class="stats">${stats.map((s) => `<div class="stat"><div class="k">${esc(s.label)}</div><div class="v">${esc(s.value)}</div></div>`).join('')}
      <div class="stat"><div class="k">Steps</div><div class="v">${a.steps}</div></div></div>
    ${mapSVG(a.path, kitchenAt(a.layout), { markers: false })}
    <div class="social">
      <div class="kudos-faces">${a.kudos.length ? `<span class="faces">${a.kudos.slice(-3).map((k) => avatar(k, 'sm')).join('')}</span>` : ''}<span>${kudosText}</span></div>
      ${a.comments.length ? `<button class="comment-count" data-act="comment" data-nofocus>${a.comments.length} comment${a.comments.length === 1 ? '' : 's'}</button>` : ''}
    </div>
    <div class="actions">
      <button data-act="kudos" class="${gaveKudos ? 'on' : ''}" aria-label="${gaveKudos ? 'Kudos given' : 'Give kudos'}" ${gaveKudos ? 'aria-disabled="true"' : ''}>${ICON_KUDOS}</button>
      <button data-act="comment" aria-label="Comment">${ICON_COMMENT}</button>
    </div>
    ${open ? `<div class="comments">
      ${a.comments.map((c) => `<div class="comment-row${c.mine ? ' mine' : ''}" data-cid="${esc(c.id)}">
        ${c.mine ? '<button class="comment-del" data-del>Delete</button>' : ''}
        <div class="comment">${avatar(c.name, 'xs')}<div><b>${esc(c.name)}</b>${esc(c.text)}</div></div>
      </div>`).join('')}
      <form class="comment-form" data-comment="${a.id}"><input class="field" maxlength="280" placeholder="Add a comment" /><button class="send-btn" type="submit">Send</button></form>
    </div>` : ''}
  </article>`;
}

function feedListHTML() {
  if (!state.activities.length) return '<div class="empty">No microwaves running yet. Be the first!</div>';
  return state.activities.map(cardHTML).join('');
}

function renderFeed() {
  stopSession();
  app.innerHTML = '';
  app.append(h(`<section class="screen">
    <div class="feed-top">
      <a class="logo" href="https://anotherbrowsertab.com" target="_blank" rel="noopener">MICROWAVA</a>
      <button class="me" id="switchUser" title="Switch microwaver">${avatar(state.name, 'xs')}<span>${esc(state.name)}</span></button>
    </div>
    <div class="scroll feed" id="feedScroll">
      <div class="ptr" id="ptr" aria-hidden="true"><span></span></div>
      <div id="feedList">${feedListHTML()}</div>
    </div>
    <nav class="dock"><button id="startBtn"><span class="rec"></span>Start</button></nav>
  </section>`));
  document.getElementById('switchUser').onclick = confirmLogout;
  document.getElementById('startBtn').onclick = renderStart;
  const list = document.getElementById('feedList');
  list.addEventListener('click', onFeedClick);
  list.addEventListener('submit', onCommentSubmit);
  enableCommentSwipe(list);
  enablePullToRefresh(document.getElementById('feedScroll'));
  if (state.newId) {
    setTimeout(() => { state.newId = null; }, 1500);
  }
  loadFeed();
}

function refreshFeedList() {
  const list = document.getElementById('feedList');
  if (!list) return;
  // Don't wipe out a comment someone is typing.
  if (list.contains(document.activeElement) && document.activeElement.tagName === 'INPUT') return;
  list.innerHTML = feedListHTML();
}

// Landing on the feed loads it. If the server can't be reached, try again every 6 seconds,
// up to MAX_RETRIES times; after that, wait until the feed is landed on again.
const MAX_RETRIES = 5;
async function loadFeed(isRetry = false) {
  if (!isRetry) state.retries = 0;
  try {
    const data = await api('/api/activities');
    state.retries = 0;
    if (JSON.stringify(data) !== JSON.stringify(state.activities)) {
      state.activities = data;
      refreshFeedList();
    }
  } catch {
    // Only say so at most every 15 seconds.
    if (Date.now() - (state.lastOfflineToast || 0) >= 15000) {
      state.lastOfflineToast = Date.now();
      toast('Microwave lost connection. Retrying...', 5.2);
    }
    stopRetry();
    if (state.retries < MAX_RETRIES) {
      state.retries++;
      state.retryTimer = setTimeout(() => loadFeed(true), 6000);
    }
  }
}
function stopRetry() { clearTimeout(state.retryTimer); state.retryTimer = null; }

function replaceActivity(updated) {
  const i = state.activities.findIndex((x) => x.id === updated.id);
  if (i >= 0) state.activities[i] = updated;
}

async function onFeedClick(e) {
  const del = e.target.closest('[data-del]');
  if (del) return deleteComment(del);
  const delPost = e.target.closest('[data-del-post]');
  if (delPost) return deleteActivity(delPost.closest('.card').dataset.id);
  const btn = e.target.closest('button[data-act]');
  if (!btn) return;
  const id = btn.closest('.card').dataset.id;
  if (btn.dataset.act === 'kudos') {
    if (btn.classList.contains('on')) return; // already given: kudos can't be taken back
    try {
      replaceActivity(await api(`/api/activities/${id}/kudos`, { name: state.name }));
      refreshFeedList();
      const b = document.querySelector(`.card[data-id="${id}"] button[data-act="kudos"]`);
      if (b && b.classList.contains('on')) b.classList.add('pop');
    } catch { toast("Couldn't give kudos. Please try again."); }
  } else {
    state.openComments.has(id) ? state.openComments.delete(id) : state.openComments.add(id);
    refreshFeedList();
    // The comment icon jumps to the comment box; "X comments" just opens the thread.
    if (!btn.hasAttribute('data-nofocus')) document.querySelector(`form[data-comment="${id}"] input`)?.focus();
  }
}

function deleteActivity(id) {
  confirmDialog('Are you sure?', 'OK', async () => {
    try {
      await api(`/api/activities/${id}`, null, 'DELETE');
      state.activities = state.activities.filter((x) => x.id !== id);
      state.openComments.delete(id);
      refreshFeedList();
    } catch { toast("Couldn't delete activity. Please try again."); }
  }, 'Deleting this activity will erase it permanently.');
}

function deleteComment(btn) {
  confirmDialog('Are you sure you want to delete this comment?', 'Delete', () => reallyDeleteComment(btn));
}

async function reallyDeleteComment(btn) {
  const row = btn.closest('.comment-row');
  const id = btn.closest('.card').dataset.id;
  btn.disabled = true;
  try {
    replaceActivity(await api(`/api/activities/${id}/comments/${encodeURIComponent(row.dataset.cid)}`, null, 'DELETE'));
    refreshFeedList();
  } catch {
    btn.disabled = false;
    toast("Couldn't delete comment. Please try again.");
  }
}

// On touch screens, pull the feed down from the top and let go to load it again.
const PULL_TRIGGER = 64;
function enablePullToRefresh(scroller) {
  const ptr = scroller.querySelector('#ptr');
  const list = scroller.querySelector('#feedList');
  let start = null;
  let pull = 0;
  let busy = false;
  const show = (y, animate) => {
    for (const el of [ptr, list]) {
      el.style.transition = animate ? 'transform .25s var(--ease)' : 'none';
      el.style.transform = y ? `translateY(${y}px)` : '';
    }
    ptr.style.opacity = Math.min(1, y / PULL_TRIGGER);
    ptr.firstElementChild.style.transform = `rotate(${y * 4}deg)`;
  };
  scroller.addEventListener('touchstart', (e) => {
    if (busy || scroller.scrollTop > 0 || e.touches.length > 1) return;
    start = { x: e.touches[0].clientX, y: e.touches[0].clientY, dir: null };
    pull = 0;
  }, { passive: true });
  scroller.addEventListener('touchmove', (e) => {
    if (!start) return;
    const dx = e.touches[0].clientX - start.x;
    const dy = e.touches[0].clientY - start.y;
    if (!start.dir) {
      if (Math.abs(dx) < 8 && Math.abs(dy) < 8) return;
      start.dir = dy > 0 && Math.abs(dy) > Math.abs(dx) && scroller.scrollTop <= 0 ? 'down' : 'other';
    }
    if (start.dir !== 'down') return;
    e.preventDefault();
    pull = Math.min(110, dy * 0.5); // pulls get harder the further they go
    show(pull, false);
  }, { passive: false });
  const end = async () => {
    if (!start) return;
    const pulled = start.dir === 'down' && pull >= PULL_TRIGGER;
    start = null;
    if (!pulled) return show(0, true);
    busy = true;
    show(48, true);
    ptr.classList.add('spinning');
    // Keep the spinner up for at least half a second so it doesn't just flash.
    await Promise.all([loadFeed(), new Promise((r) => setTimeout(r, 500))]);
    ptr.classList.remove('spinning');
    show(0, true);
    busy = false;
  };
  scroller.addEventListener('touchend', end);
  scroller.addEventListener('touchcancel', end);
}

// On touch screens, swipe one of your own comments left to reveal its Delete button.
// (With a mouse, the button shows on hover instead: see .comment-del in styles.css.)
const REVEAL = 84;
function enableCommentSwipe(list) {
  let s = null;
  const closeAll = (except) => list.querySelectorAll('.comment-row.open').forEach((r) => r !== except && r.classList.remove('open'));
  list.addEventListener('pointerdown', (e) => {
    const row = e.target.closest('.comment-row.mine');
    if (e.pointerType === 'mouse' || e.target.closest('[data-del]')) return;
    closeAll(row);
    if (!row) return;
    s = { row, x: e.clientX, y: e.clientY, base: row.classList.contains('open') ? -REVEAL : 0, dir: null, id: e.pointerId };
  });
  list.addEventListener('pointermove', (e) => {
    if (!s || e.pointerId !== s.id) return;
    const dx = e.clientX - s.x;
    const dy = e.clientY - s.y;
    if (!s.dir) {
      if (Math.abs(dx) > 8 && Math.abs(dx) > Math.abs(dy)) {
        s.dir = 'x';
        s.row.setPointerCapture(e.pointerId);
        s.row.classList.add('dragging');
      } else if (Math.abs(dy) > 8) { s = null; return; }
    }
    if (s.dir === 'x') {
      s.offset = Math.min(0, Math.max(-REVEAL, s.base + dx));
      s.row.querySelector('.comment').style.transform = `translateX(${s.offset}px)`;
    }
  });
  const end = () => {
    if (!s) return;
    if (s.dir === 'x') {
      const c = s.row.querySelector('.comment');
      c.style.transform = '';
      s.row.classList.remove('dragging');
      s.row.classList.toggle('open', s.offset < -REVEAL / 2);
    }
    s = null;
  };
  list.addEventListener('pointerup', end);
  list.addEventListener('pointercancel', end);
}

async function onCommentSubmit(e) {
  const form = e.target.closest('form[data-comment]');
  if (!form) return;
  e.preventDefault();
  const input = form.querySelector('input');
  const text = input.value.trim();
  if (!text) return;
  input.disabled = true;
  try {
    replaceActivity(await api(`/api/activities/${form.dataset.comment}/comments`, { name: state.name, text }));
    input.blur();
    refreshFeedList();
  } catch {
    toast("Couldn't post comment. Please try again.");
    input.disabled = false;
  }
}

// ---------- screen 3: start ----------
function renderStart() {
  stopRetry();
  const food = FOOD_KEYS[Math.floor(Math.random() * FOOD_KEYS.length)];
  app.innerHTML = '';
  app.append(h(`<section class="screen">
    <div class="topbar"><button class="icon-btn" id="back" aria-label="Back">‹</button><h1>Microwave</h1><span style="width:44px"></span></div>
    <div class="scroll"><div class="start-body">
      ${microwave({ time: formatTime(DEFAULT_SECONDS), food })}
      <div class="option">
        <div class="option-row"><div>${icon(food)} Reheat<small>${formatTime(DEFAULT_SECONDS)} · ${FOODS[food]}</small></div></div>
        <button class="btn" id="go">▶ Start</button>
      </div>
      <p class="tip">When the microwave starts, you have until the time runs out to complete tasks around the kitchen.</p>
    </div></div>
  </section>`));
  document.getElementById('back').onclick = renderFeed;
  document.getElementById('go').onclick = () => renderGame(food);
}

// ---------- screen 4: game ----------
// microwave.mp3 is the hum followed by its own beeps. The first beep starts at
// 60.12s into the file (measured), so the countdown is driven by the audio's own
// clock and time runs out exactly as that beep sounds.
const BEEP_AT = 60.12;
const sound = {
  audio: null, ctx: null, playing: false, offset: 0,
  // Start the clip so its first beep lands `duration` seconds from now.
  start(duration) {
    this.playing = false;
    this.offset = BEEP_AT - duration;
    try {
      const a = this.audio = new Audio('/microwave.mp3');
      a.volume = 0.8;
      a.addEventListener('playing', () => { if (this.audio === a) this.playing = true; });
      a.addEventListener('error', () => { if (this.audio === a) this.playing = false; });
      // Shorter test runs (?seconds=) skip ahead so the beep still lands on time.
      if (this.offset >= 1) a.currentTime = this.offset;
      a.play().catch(() => { this.playing = false; });
    } catch { /* no audio, no problem */ }
  },
  // Seconds of countdown elapsed by the audio's clock, or null if the audio isn't playing.
  elapsed() {
    if (!this.audio || !this.playing || this.offset < 0) return null;
    return Math.max(0, this.audio.currentTime - this.offset);
  },
  stop() {
    if (this.audio) { this.audio.pause(); this.audio = null; }
    this.playing = false;
  },
  // Let the clip run on into its beeps, then forget it.
  release() { this.audio = null; this.playing = false; },
  pause() { if (this.audio) this.audio.pause(); },
  resume() { if (this.audio) this.audio.play().catch(() => {}); },
  beep() {
    try {
      this.ctx = this.ctx || new (window.AudioContext || window.webkitAudioContext)();
      const t0 = this.ctx.currentTime;
      for (let i = 0; i < 3; i++) {
        const o = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        o.type = 'square';
        o.frequency.value = 1950;
        g.gain.setValueAtTime(0.0001, t0 + i * 0.32);
        g.gain.exponentialRampToValueAtTime(0.12, t0 + i * 0.32 + 0.01);
        g.gain.setValueAtTime(0.12, t0 + i * 0.32 + 0.2);
        g.gain.exponentialRampToValueAtTime(0.0001, t0 + i * 0.32 + 0.22);
        o.connect(g).connect(this.ctx.destination);
        o.start(t0 + i * 0.32);
        o.stop(t0 + i * 0.32 + 0.25);
      }
    } catch { /* silent beep */ }
  },
};

function stopSession() {
  if (state.session) {
    clearInterval(state.session.timer);
    sound.stop();
    state.session = null;
  }
}

function renderGame(food) {
  stopRetry();
  stopSession();
  // Unlock Web Audio on this tap so the end beep can play later.
  try { sound.ctx = sound.ctx || new (window.AudioContext || window.webkitAudioContext)(); sound.ctx.resume(); } catch {}
  const s = state.session = { food, actions: [], startedAt: performance.now(), duration: DEFAULT_SECONDS, timer: null, done: false, pausedAt: null, pausedTotal: 0, kitchen: kitchenAt(profile().layout) };
  const { kitchen } = s;
  // Load the drawings inside the pick-lists now, so they don't pop in when a list opens.
  for (const a of Object.values(ACTIONS)) if (a.group) new Image().src = `/icons/${a.icon}.png`;

  const topLevel = Object.entries(ACTIONS).filter(([, a]) => !a.group)
    .map(([k, a]) => ({ key: k, ...a }))
    .concat(Object.entries(GROUPS).map(([k, g]) => ({ key: k, group: k, isGroup: true, ...g })));
  const spots = topLevel.map((a) => `<button class="spot" data-key="${a.key}" ${a.isGroup ? 'data-group="1"' : ''} style="left:${kitchen.spots[a.key].x}%;top:${kitchen.spots[a.key].y}%">
      <span class="bubble">${icon(a.icon)}<span class="count" hidden>0</span></span><span class="lbl">${esc(a.tag || a.label)}</span></button>`).join('');

  app.innerHTML = '';
  app.append(h(`<section class="screen game">
    <div class="game-hud">
      ${microwave({ time: formatTime(s.duration), on: true, mini: true, food })}
      <div class="hud-stats">
        <div class="stat"><div class="k">Time left</div><div class="v" id="hudTime">${formatTime(s.duration)}</div></div>
        <div class="stat"><div class="k">Things done</div><div class="v" id="hudCount">0</div></div>
        <div class="stat"><div class="k">Pace</div><div class="v" id="hudPace">0.0<span class="muted" style="font-size:12px"> /min</span></div></div>
        <div class="stat"><div class="k">Steps</div><div class="v" id="hudSteps">0</div></div>
      </div>
    </div>
    <div class="kitchen-wrap">
      <div class="kitchen-label"><span>Your kitchen</span><span id="recDot" style="color:var(--orange-text)">● REC</span></div>
      <div class="kitchen" id="kitchen">
        <svg viewBox="0 0 100 100" preserveAspectRatio="none">${floorPlan(kitchen)}<polyline id="trail" points="${kitchen.microwave.x},${kitchen.microwave.y}" fill="none" stroke="#FC5200" stroke-width=".9" stroke-dasharray="2 1.5" stroke-linejoin="round" opacity=".55"/></svg>
        <div class="me-dot" id="meDot" style="left:${kitchen.microwave.x}%;top:${kitchen.microwave.y}%"></div>
        ${spots}
      </div>
      <div class="ticker" id="ticker"></div>
    </div>
    <div class="game-foot">
      <button class="btn ghost pause-btn" id="pauseBtn" aria-label="Pause">${ICON_PAUSE}</button>
      <button class="btn ghost" id="openDoor">Open the door early</button>
    </div>
  </section>`));

  sound.start(s.duration);
  const board = document.getElementById('kitchen');
  board.addEventListener('click', (e) => {
    const spot = e.target.closest('.spot');
    if (!spot || s.done || s.pausedAt) return;
    if (spot.dataset.group) openSheet(spot.dataset.key);
    else doAction(spot.dataset.key);
  });
  document.getElementById('openDoor').onclick = () => finish(true);
  document.getElementById('pauseBtn').onclick = togglePause;

  s.timer = setInterval(() => {
    if (s.pausedAt) return;
    const left = s.duration - elapsedRaw() / 1000;
    const shown = Math.max(0, Math.ceil(left));
    const t = formatTime(shown);
    document.getElementById('hudTime').textContent = t;
    document.querySelector('.mw [data-display]').textContent = t;
    updatePace();
    if (left <= 0) finish(false);
  }, 50);
}

// Milliseconds the microwave has actually been running, not counting pauses.
function elapsedRaw() {
  const s = state.session;
  const byAudio = s.pausedAt ? null : sound.elapsed();
  if (byAudio !== null) {
    // Keep the fallback clock in step, in case the audio stops partway.
    s.pausedTotal = performance.now() - s.startedAt - byAudio * 1000;
    return byAudio * 1000;
  }
  const now = s.pausedAt || performance.now();
  return now - s.startedAt - s.pausedTotal;
}
function elapsedSec() {
  return Math.min(state.session.duration, elapsedRaw() / 1000);
}

function togglePause() {
  const s = state.session;
  if (!s || s.done) return;
  const screen = app.querySelector('.screen');
  const btn = document.getElementById('pauseBtn');
  if (s.pausedAt) {
    s.pausedTotal += performance.now() - s.pausedAt;
    s.pausedAt = null;
    sound.resume();
    screen.querySelector('.paused')?.remove();
    btn.innerHTML = ICON_PAUSE;
    btn.setAttribute('aria-label', 'Pause');
  } else {
    s.pausedAt = performance.now();
    sound.pause();
    document.querySelector('.sheet-bg')?.remove();
    const overlay = h(`<div class="paused"><div><h2>Paused</h2><button class="btn" id="resumeBtn">Resume</button></div></div>`);
    screen.querySelector('.kitchen-wrap').appendChild(overlay);
    document.getElementById('resumeBtn').onclick = togglePause;
    btn.innerHTML = ICON_PLAY;
    btn.setAttribute('aria-label', 'Resume');
  }
  screen.classList.toggle('is-paused', !!s.pausedAt);
  const mw = screen.querySelector('svg.mw');
  if (mw) s.pausedAt ? mw.pauseAnimations() : mw.unpauseAnimations();
  document.getElementById('recDot').textContent = s.pausedAt ? '❚❚ PAUSED' : '● REC';
}
function updatePace() {
  const s = state.session;
  const min = Math.max(elapsedSec(), 10) / 60;
  const el = document.getElementById('hudPace');
  if (el) el.firstChild.textContent = (s.actions.length / min).toFixed(1);
}

function doAction(key) {
  const s = state.session;
  if (!s || s.done || s.pausedAt) return;
  const a = ACTIONS[key];
  s.actions.push(key);
  const groupKey = a.group || key;
  const spot = document.querySelector(`.spot[data-key="${groupKey}"]`);
  const n = s.actions.filter((k) => (ACTIONS[k].group || k) === groupKey).length;
  const badge = spot.querySelector('.count');
  badge.hidden = false;
  badge.textContent = n;
  spot.classList.add('hit');
  setTimeout(() => spot.classList.remove('hit'), 120);

  const kitchen = document.getElementById('kitchen');
  const plus = document.createElement('div');
  plus.className = 'plus';
  plus.textContent = '+1';
  const at = spotFor(s.kitchen, key);
  plus.style.left = `${at.x}%`;
  plus.style.top = `${at.y - 6}%`;
  kitchen.appendChild(plus);
  setTimeout(() => plus.remove(), 800);

  const dot = document.getElementById('meDot');
  dot.style.left = `${at.x}%`;
  dot.style.top = `${at.y}%`;
  const pts = pathFor(s.actions, s.kitchen).slice(0, -1);
  document.getElementById('trail').setAttribute('points', pts.map((p) => p.join(',')).join(' '));

  document.getElementById('hudCount').textContent = s.actions.length;
  document.getElementById('hudSteps').textContent = stepsFor(s.actions, s.kitchen);
  updatePace();
  document.getElementById('ticker').innerHTML = `${icon(a.icon)} ${esc(a.label)} ×${s.actions.filter((k) => k === key).length}`;
}

function openSheet(groupKey) {
  const g = GROUPS[groupKey];
  const opts = Object.entries(ACTIONS).filter(([, a]) => a.group === groupKey);
  const count = (k) => state.session.actions.filter((x) => x === k).length;
  const bg = document.createElement('div');
  bg.className = 'sheet-bg';
  bg.innerHTML = `<div class="sheet"><div class="grabber"></div><h3>${icon(g.icon)} ${esc(g.label)}</h3>
    ${opts.map(([k, a]) => `<button class="sheet-opt" data-k="${k}"><span class="em">${icon(a.icon)}</span>${esc(a.label)}<span class="n">${count(k) || ''}</span></button>`).join('')}
    <button class="link" data-close>Back</button></div>`;
  const sheet = bg.querySelector('.sheet');
  const close = () => {
    sheet.style.transition = 'transform .25s ease-out';
    sheet.style.transform = 'translateY(100%)';
    bg.classList.add('closing');
    setTimeout(() => bg.remove(), 250);
  };
  // Drag the sheet down to dismiss it. A drag that starts on an option doesn't count as a tap.
  let drag = null;
  sheet.addEventListener('pointerdown', (e) => {
    drag = { y: e.clientY, t: performance.now(), dy: 0, moved: false, id: e.pointerId };
  });
  sheet.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    drag.dy = Math.max(0, e.clientY - drag.y);
    if (!drag.moved && drag.dy > 8) {
      drag.moved = true;
      sheet.setPointerCapture(e.pointerId);
      sheet.style.transition = 'none';
    }
    if (drag.moved) sheet.style.transform = `translateY(${drag.dy}px)`;
  });
  const endDrag = () => {
    if (!drag) return;
    const { moved, dy, t } = drag;
    drag = null;
    if (!moved) return;
    sheet.dataset.dragged = '1';
    setTimeout(() => delete sheet.dataset.dragged, 0);
    const fast = dy / (performance.now() - t) > 0.5;
    if (dy > sheet.offsetHeight * 0.25 || (fast && dy > 30)) return close();
    sheet.style.transition = 'transform .2s ease-out';
    sheet.style.transform = '';
  };
  sheet.addEventListener('pointerup', endDrag);
  sheet.addEventListener('pointercancel', endDrag);
  bg.addEventListener('click', (e) => {
    if (sheet.dataset.dragged) return;
    const opt = e.target.closest('[data-k]');
    if (opt) {
      doAction(opt.dataset.k);
      opt.querySelector('.n').textContent = count(opt.dataset.k);
      // +1 floats up from where you tapped (or by the count, for a keyboard press)
      const r = opt.getBoundingClientRect();
      const plus = document.createElement('div');
      plus.className = 'plus';
      plus.textContent = '+1';
      const k = r.width / opt.offsetWidth || 1; // undo the desktop phone scaling
      plus.style.left = `${e.clientX ? (e.clientX - r.left) / k : opt.offsetWidth - 40}px`;
      plus.style.top = `${e.clientY ? (e.clientY - r.top) / k : opt.offsetHeight / 2}px`;
      opt.appendChild(plus);
      setTimeout(() => plus.remove(), 800);
      return;
    }
    if (e.target === bg || e.target.closest('[data-close]')) close();
  });
  app.querySelector('.screen').appendChild(bg);
}

function finish(early) {
  const s = state.session;
  if (!s || s.done) return;
  s.done = true;
  clearInterval(s.timer);
  const duration = Math.max(1, Math.round(early ? elapsedSec() : s.duration));
  const hadAudio = sound.playing;
  if (early) sound.stop(); else sound.release();
  const result = { actions: [...s.actions], durationSec: duration, food: s.food, endedAt: new Date() };
  state.session = null;
  document.querySelector('.sheet-bg')?.remove();
  if (early) return renderSave(result);
  if (!hadAudio) sound.beep(); // the clip's own beeps are already playing
  const overlay = h(`<div class="beep"><h2>Time's up!</h2></div>`);
  app.querySelector('.screen').appendChild(overlay);
  setTimeout(() => renderSave(result), 1700);
}

// ---------- screen 5: log / save ----------
function renderSave(result) {
  const stats = computeStats(result.actions, result.durationSec);
  const allStats = [...stats.top, { label: 'Time', value: formatTime(result.durationSec) }];
  const me = profile();
  const kitchen = kitchenAt(me.layout);
  const path = pathFor(result.actions, kitchen);
  const defaultTitle = titleFor(result.endedAt, result.food);
  app.innerHTML = '';
  app.append(h(`<section class="screen">
    <div class="topbar"><button class="link" id="discard" style="padding:0">Discard</button><h1>Save Activity</h1><span style="width:56px"></span></div>
    <div class="scroll"><form class="save-body" id="saveForm">
      <input class="field" id="title" maxlength="80" value="${esc(defaultTitle)}" aria-label="Title" />
      <textarea class="field" id="note" maxlength="500" placeholder="How'd it go? How did the time feel? Share more about your microwave session."></textarea>
      <div class="preview">
        ${mapSVG(path, kitchen)}
        <div class="stats">${allStats.map((x) => `<div class="stat"><div class="k">${esc(x.label)}</div><div class="v">${esc(x.value)}</div></div>`).join('')}
          <div class="stat"><div class="k">Steps</div><div class="v">${stepsFor(result.actions, kitchen)}</div></div></div>
      </div>
      <h4>Details</h4>
      <div class="select-row"><span>${icon('self')}</span><select id="feel"><option value="">How did that activity feel?</option>${FEELINGS.map((f) => `<option>${esc(f)}</option>`).join('')}</select></div>
      <button class="btn" type="submit" id="saveBtn" style="margin-top:8px">Save Activity</button>
    </form></div>
  </section>`));
  document.getElementById('discard').onclick = () => confirmDialog('Are you sure?', 'OK', () => renderFeed(), 'Discarding this activity will erase it permanently.');
  document.getElementById('saveForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = document.getElementById('saveBtn');
    btn.disabled = true;
    try {
      const saved = await api('/api/activities', {
        name: state.name,
        title: document.getElementById('title').value,
        note: document.getElementById('note').value,
        feel: document.getElementById('feel').value,
        durationSec: result.durationSec,
        actions: result.actions,
        food: result.food,
        layout: me.layout,
        watts: me.watts,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      });
      state.activities = [saved, ...state.activities.filter((a) => a.id !== saved.id)];
      state.newId = saved.id;
      celebrate('Nice work!', result.food, renderFeed);
    } catch {
      toast("Couldn't save. Please try again.");
      btn.disabled = false;
    }
  });
}

// ---------- boot ----------
if (state.name) renderFeed();
else renderOnboarding();
