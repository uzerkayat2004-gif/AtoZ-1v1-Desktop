# AtoZ 1v1

AtoZ 1v1 is a competitive alphabet speed-racing game built for desktop keyboards and mobile touchscreens on OpenGame.  
Race `A → Z` across daily rules, live head-to-head Best-of-N duels, Boss Twists, Gremlin pranks, 24-hour Daily Cups, Quick Match Elo matchmaking, and Beat-the-Host custom challenges.

---

## How to Play

Every daily competition resets at **`00:00 UTC`**.

1. Pick a mode on **Today** or **Modes**:
   - **Today's / Daily Solo (`16` rules):** Race today's featured daily challenge against bot and PB ghosts (`Beat your time`).
   - **Daily 1v1 (`10` rules):** Live Best-of-N duels on today's duel rule via Durable Objects, or race an Elo-matched Smart Bot if no rival joins within **10 s**.
   - **Daily Twist (`10` rules):** Non-repeating modifier rules against Daily Boss **AURA-9**.
   - **Daily Troll (`18` pranks):** Sprint against **The Gremlin** while dodging 4–5 seeded pranks (`Fake GO!`, `Rewind -2`, `Key Swap`, `Double Tap`, `Board Quake`, `Chaos Shuffle`, and more).
   - **Daily Cup (`GSL` Groups + Playoffs):** 24-hour async bracket with 4-player GSL group stages, single-elimination playoffs, watchable round replays, and opt-in **Remind me** notifications powered by the browser Notification API.
   - **Custom Challenges (`7` rules):** Create Ghost or Live challenges (`3/day`) with 6-character join codes and share links.
   - **Friend Duel & Quick Match 1v1:** Challenge friends via 5-character room codes or climb the Quick Match Elo ladder (`5` placement matches, Bronze to Grandmaster) backed by Cloudflare Workers & Durable Objects.
   - **Bot Dojo & Solo Sprint:** Practice against 7 named bots (`Rook_BRZ` .. `Apex_Zero`) with zero rating impact, or set classic all-time **Solo Sprint** PBs.
2. **Rules & Explicit Start:** When entering a race, today's rule card waits for **Start** (click, tap, or `Enter` — `Space` never triggers a false start). Pre-Start or `3 - 2 - 1` countdown keypresses never count as errors or false starts.
3. **Live Ready Check:** In live 1v1 and Cup matches, both players confirm **Start** (`Waiting for opponent…`) before countdown starts, with a **30 s** no-show timer (`60 s` for Friend invites).

---

## Features & Fair Play

- **Career & Responsive Heatmap:** `@container` **Letter Speed Heatmap** (`7` / `9` / `13` columns), Last 10 Matches, Mode Personal Bests, Trophy Cabinet, 14-Day Elo History, and selectable country flags.
- **Rankings & Records:** Daily podiums (`Solo`, `1v1`, `Twist`, `Troll`, `Cup`), Quick Match World/Continent/Country boards, and Records (`Sprint PBs`, `Most Wins`, `Cup Wins`), with labeled bots kept out of Top 3 podiums and Cup crowns.
- **Shareable `1080×1350` Result Cards:** Uniform **PLAY** (`Play again`, `Boards`, full-width `Back`) and **SHARE** (**Preview Result Card (1080×1350)** with untruncated `Copy image`, `Download`, `Share`) action boxes.
- **Validation & Retry Protection:** Authoritative keylog replay validation for sequence order, mistake stuns, and all 18 Troll / 10 Twist mechanics; per-race in-flight locks (`finally`-released on errors) preserve Retry Submit while blocking duplicate saves under rapid double-taps, plus Durable Object single-round submission guards in live matches.
- **Audio, Music & Themes:** 7-actor male & female voice cast (`Announcer`, `Co-Host`, `Roaster`, `Trash-Talker`, `Hype Man`, `Hype Queen`, `Coach`), custom SFX & result stings, and featured menu/battle music powered by ElevenLabs + 4 additional CC0 looping tracks, Daylight (light) and Carbon (dark) themes across mobile and desktop viewports.

---

## Tech & Project Layout

- **Client:** React 19, TypeScript 6, Vite 8, Tailwind CSS v4, Framer Motion, Lucide Icons, `flag-icons`, OpenGame SDK (`@opengamehq/sdk`)
- **Multiplayer Backend (`server/`):** Cloudflare Workers + SQLite Durable Objects (`MatchmakerDO`, `MatchDO`, `RoomDO`)
- **Live Multiplayer Server:** `wss://atoz-1v1-multiplayer.streamlaughs.workers.dev` (HTTP API base `https://atoz-1v1-multiplayer.streamlaughs.workers.dev`)
- **Testing:** Vitest (`45` test files, `224` unit/integration tests) & Playwright

```text
src/
├── client/                  # Game entry (game.tsx), components, views (Home, Arena, Result), engines (localStore, remoteMultiplayer, soundEngine, shareCard)
└── shared/                  # 46-rule registry, twists, troll pranks, validation, calendar, elo, bots, voiceSkipList
server/
└── src/                     # Cloudflare Worker router, MatchmakerDO, MatchDO, RoomDO, security & helpers
```

---

## Run & Test Locally

Run unit tests with `TZ=UTC` for UTC daily rollover assertions:

```bash
# Install dependencies
npm install

# Run checks & build
npm run verify:clips        # Verify rule, explainer, and taunt audio clips
npm run test:types          # Client & shared TypeScript check
npm run lint                # ESLint (eslint src)
TZ=UTC npm run test:unit    # Vitest suite (45 test files, 224 tests)
VITE_MULTIPLAYER_URL=wss://atoz-1v1-multiplayer.streamlaughs.workers.dev npm run build
npx --prefix server tsc -p server/tsconfig.json --noEmit
```

### Online 1v1 Multiplayer Server

- **Live Worker URL:** `wss://atoz-1v1-multiplayer.streamlaughs.workers.dev` (`https://atoz-1v1-multiplayer.streamlaughs.workers.dev` for HTTP APIs)
- **Durable Objects (`server/wrangler.toml`, SQLite `v1` migration):** `MatchmakerDO` (`MATCHMAKER`), `RoomDO` (`ROOM`), and `MatchDO` (`MATCH`)
- **Build configuration:** Pass `VITE_MULTIPLAYER_URL=wss://atoz-1v1-multiplayer.streamlaughs.workers.dev` at build time (both `wss://` and `https://` schemes are normalized automatically). If the server is unreachable or unconfigured, solo/bot modes and local preview fallback continue working without errors.
- **Origin allowlist & secrets:** Exact `ALLOWED_ORIGINS` (`https://f83yfjwnjg48.opengame.gg,http://localhost:5173`, never wildcards) is stored in `server/wrangler.toml`; `TOKEN_SECRET` stays only in Cloudflare Worker secrets (`npx wrangler secret put TOKEN_SECRET`).

---

## Credits & Licences

- **Repository License:** `BSD-3-Clause` — see [LICENSE](LICENSE).
- **Audio & Voices:** 7-actor voice cast (`270` lines), `14` SFX, `3` result stings, and `2` featured music loops (`chill-lofi`, `battle-mode`) generated with **ElevenLabs** (Starter plan, commercial license included; see [CREDITS.md](CREDITS.md) and [docs/AUDIO_MANIFEST.md](docs/AUDIO_MANIFEST.md)), plus 4 original CC0 1.0 background music tracks ([assets/music/LICENSES.md](assets/music/LICENSES.md)).
