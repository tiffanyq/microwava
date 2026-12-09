# Microwava

Strava, but for what you get done while the microwave runs.

- **Server:** Node + Express, storing activities, kudos and comments in a lowdb JSON file (`data/db.json`, created and seeded on first run).
- **Client:** plain HTML/CSS/JS in `public/`, shown in an iPhone 15 sized frame on desktop and full screen on phones.
- **Connecting users:** everyone shares one feed. Kudos and comments are saved on the server, and the feed refreshes every few seconds so new posts show up for everyone.

## Run locally

```
npm install
npm start
```

Open http://localhost:3000. Add `?seconds=5` to the URL for a 5-second microwave while testing.

## API

| Method | Path | Body |
| --- | --- | --- |
| GET | `/api/activities` | |
| POST | `/api/activities` | `{ name, title, note, feel, durationSec, actions: [key], timeZone }` |
| POST | `/api/activities/:id/kudos` | `{ name }` (toggles) |
| POST | `/api/activities/:id/comments` | `{ name, text }` |

## Deploy to Render (free)

New > Web Service, pick this repo, then: Runtime Node, Build `npm install`, Start `npm start`, Instance type Free. (Or use the included `render.yaml` as a Blueprint.) The free tier has no persistent disk, so the feed resets to the seed posts whenever the service redeploys or restarts.
