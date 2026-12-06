# AtoZ 1v1

**Race the alphabet. Desktop 1v1 & solo speed-typing game for OpenGame.**

---

## What is AtoZ 1v1?

AtoZ 1v1 is a competitive alphabet speed-racing game built for desktop and mobile web browsers on OpenGame. Players race `A -> Z` across rotating daily rules, live head-to-head Best-of-N duels, Boss twists, Gremlin prank sprints, 24-hour Cup brackets, Quick Match Elo matchmaking, and Beat-the-Host custom challenges.

---

## How to Play

1. Pick a mode on **Today** or **More** and review today's rule explainer card.
2. Wait for `3 - 2 - 1 - GO!` — any keys pressed before `GO!` are ignored (`0` errors, `100%` accuracy) with a `"Too early!"` prompt (except **Daily Troll**'s Fake GO prank).
3. Type each letter strictly in order on a physical keyboard (desktop) or tap the 3D QWERTY keys (mobile).
4. Wrong letters after `GO!` cost accuracy and trigger a short stun; finish before the limit to lock your official rank and share your run.

---

## Daily Loop (00:00 UTC Reset)

Everything resets automatically at **00:00 UTC** (displayed in your local timezone in the header countdown):

- **Today's Top 3 Switch & Live Boards:** On **Today**, a full-width **1v1 / Solo** toggle sits right above **Today's Top 3** so players can inspect both daily podiums without hunting for small tabs.
- **Daily Modes (`46` Canonical Rules):**
  - **Today's Solo (`16` rules):** Rotating challenges (`Beat the Clock`, `Reverse`, `Double Vowels`, `No Mistakes`, `Blind After 5`, `Speed Ladder`, `Triple Run`, etc.) with live PB/leader ghost bars.
  - **Today's 1v1 (`10` rules):** Live Best-of-3, Best-of-5, Best-of-7 (including `Bo7 Mixed`), and `3-Win-Streak` duels with 30-second inter-round **Ready** breaks and a deterministic Smart Bot fallback if no human joins within `10s`.
  - **Daily Twist (`10` rules):** Non-repeating rule modifiers facing Daily Boss **AURA-9**.
  - **Daily Troll (`18` pranks):** Sprint against **The Gremlin** while dodging live keyboard/HUD pranks (`Fake GO`, `Rewind`, `Ice Freeze`, `Chaos Shuffle`, `Decoy Key`, and more).
- **Daily Cup:** A 24-hour async bracket (`Joining` -> `Groups` -> `Playoffs` -> `Final`) with watchable round replays and human Champion rewards.
- **Daily Streaks:** Completing your first daily run builds your streak (`🔥`) across Solo, Twist, and Troll.

---

## Game Modes & Features

| Mode / Feature | What it is |
| --- | --- |
| **Today's Solo & 1v1** | Featured UTC daily rules paired with the **1v1 / Solo** Today's Top 3 switch and live boards. |
| **Quick Match 1v1** | Placement (`5` matches) + Elo ladder (`Bronze` to `Grandmaster`) with World, Continent, and Country boards and `?` explainer support. |
| **Invite a Friend** | Private 5-character room codes for direct Bo3/Bo5 live duels or async friend ghost races. |
| **Challenges** | Create Ghost or Live custom challenges across `7` rules (`3` per day) with 6-letter join codes, share links, and host leaderboard tracking. |
| **Bot Dojo** | Practice against `7` named tiered bots (`Rook_BRZ` up to `Apex_Zero`) with zero Elo or leaderboard impact. |
| **Solo Sprint** | Pure all-time `A -> Z` speedrun personal-best board. |
| **First-Tap Explainers & Music Picker** | Voice + caption explainers on your first tap of core features (plus `?` buttons), paired with `6` selectable CC0 music tracks (`Chill Lo-fi` default, `Synthwave Drive`, `Arcade Chiptune`, `Focus Ambient`, `Battle Mode`, `Classic Lounge`), `Off`, and a **Battle Mode in matches** toggle with automatic voice ducking. |
| **Shareable Result Cards** | Exports `1080x1350` PNG result cards for Copy Image, Download, or Native Share. |

---

## Fair Play

- **Authoritative Timing & Keylog Validation:** Submissions validate timestamped keylogs for sequence order, mistake stuns, Troll/Twist mechanics, and typing pace limits.
- **Unscored Practice Hints:** Enabling the **Practice key guide** disables official ranking for that run.
- **Bot Isolation:** Dojo and backfill bots never win Ranked Elo, Wins Today, or Daily Cup Champion crowns.

---

## Built With

- **Platform:** OpenGame SDK (`@opengamehq/sdk`) + Cloudflare Workers & Durable Objects (`server/`)
- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Framer Motion, Lucide Icons, `flag-icons`
- **Testing:** Vitest & Playwright

---

## Run Locally

```bash
# 1. Install dependencies
npm install

# 2. Run typecheck, linter, clip checks, and unit tests
npm run verify:clips
npm run test:types
npm run lint
npm run test:unit

# 3. Build client bundle
npm run build
```

---

## Credits and Licences

- **Repository License:** `BSD-3-Clause` — see [LICENSE](LICENSE).
- **Voices (`public/audio/voice/`):** Voices generated with Deepgram Aura/Flux TTS (`scripts/generate-voice.mjs`, `public/audio/voice/manifest.json`) and processed with `ffmpeg`.
- **Music & Sound Effects (`public/audio/music/`, `public/audio/sfx/`):** Original procedural music tracks (`CC0 1.0 Universal`, see [assets/music/LICENSES.md](assets/music/LICENSES.md)) and DSP sound effects ([CREDITS.md](CREDITS.md)), encoded with `ffmpeg`.
- **Icons & UI Packages:** `lucide-react`, `flag-icons`, `framer-motion`, Tailwind CSS, React.
