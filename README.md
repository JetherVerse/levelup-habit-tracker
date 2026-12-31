# LevelUp

Build a better version of yourself, one day at a time.

LevelUp is a habit tracker you host yourself and connect to your AI assistant. It installs on your phone like an app, keeps your data in your own Supabase project, and gives assistants such as Claude, ChatGPT, Grok or your own bot a safe way to log habits and read your progress.

- **Daily habits:** tick them off in one tap. One point per habit per day.
- **Streaks and badges:** 36 drawn badges with earned and locked states, for streaks at 7, 21, 30, 90, 180 and 365 days, workouts, perfect days and medals.
- **Monthly medals:** Bronze, Silver and Gold by points, plus a monthly reward you set yourself.
- **Goals:** year targets with an on-pace check, counters (books, posts, anything) and dated milestones. Add, edit or delete your own goals in the app, set deadlines and edit each quarter's focus.
- **Week view and year heatmap:** fix a missed day from the week grid.
- **Daily check-in:** sleep, pages read, mood, today's win and notes.
- **Installable web app:** works offline, saves changes on the device and syncs them when you reconnect, with a sync status in the header. Light theme by default, dark theme included. Bottom tabs on phones, a sidebar on desktop.
- **Private by design:** every table is locked. Data opens only with your passphrase or an assistant key you create and can revoke.
- **Assistant access:** an MCP server and a simple REST API.

Try the demo with sample data: deploy it, then open `/?demo=1`. Nothing is saved in demo mode.

## Quick start (about 10 minutes)

You need a free [Supabase](https://supabase.com) account, a free [Vercel](https://vercel.com) account and Node 20 or newer.

1. Create a new Supabase project. Open **Project Settings > API** and keep the project URL and publishable key handy.
2. Click **Use this template** on GitHub, then run one command with your copy's address:

```bash
git clone https://github.com/YOUR-NAME/levelup-habit-tracker.git && cd levelup-habit-tracker && npm run setup -- --deploy
```

The script asks for your Supabase URL and key, your name, day 1 and your time zone. Then it:

- writes `config.js` for you
- sets up the database, or writes `supabase/setup-ready.sql` for you to paste into the Supabase SQL Editor
- checks the database is ready
- deploys to Vercel (leave out `--deploy` to do this yourself)
- prints your one-time setup code

3. Open your Vercel URL, enter the setup code, pick a passphrase, and install it on your phone.

Want the database step done for you too? Create a personal access token at [supabase.com/dashboard/account/tokens](https://supabase.com/dashboard/account/tokens) and put it in the environment for that one run:

```bash
SUPABASE_ACCESS_TOKEN=sbp_... npm run setup -- --deploy
```

The script never saves the token. Run `npm run setup -- --help` for every option.

### Let your AI assistant set it up

If your assistant can run commands in a terminal (Claude Code, Codex, Cursor and similar), paste this:

> Set up the LevelUp habit tracker from https://github.com/YOUR-NAME/levelup-habit-tracker. Clone it and run `npm run setup -- --yes --deploy` with my Supabase URL `...`, publishable key `...`, name `...`, start date `...` and time zone `...`. Follow the database step it prints, then give me the app URL and my setup code.

The script refuses secret and service role keys, so a wrong paste can't end up in your public config.

## Connect your assistant (2 minutes)

1. In the app, open **Me**, create an assistant key, name it, and copy it. It's shown once.
2. Add your assistant:
   - **Claude, Cursor or another MCP client:** add a remote MCP server at `https://YOUR-APP.vercel.app/api/mcp` with the header `Authorization: Bearer lvlk_...`
   - **ChatGPT custom GPT, Grok, Telegram or WhatsApp bots, Shortcuts:** call the REST API at `https://YOUR-APP.vercel.app/api/v1/...` with the same header
3. Talk to it: "I drank my water and read 15 pages", "How's my month going?" or "What's left today?"

Keys can log habits and read progress. They can't sign in to the app or make other keys, and you can revoke them on the Me tab. The full tool and endpoint list is in [Connect your AI assistant](#connect-your-ai-assistant) below.

## What you need

- A free [Supabase](https://supabase.com) account
- A free [Vercel](https://vercel.com) account
- About 15 minutes for the manual steps, or 10 with `npm run setup`

No build step and no npm install. The app is plain HTML, CSS and JavaScript. The assistant endpoints are two small Vercel functions with no dependencies. The setup script uses only what ships with Node.

## Manual setup

The steps below do by hand what `npm run setup` does for you.

### 1. Get the code

Click **Use this template** or fork the repo, then clone your copy.

```bash
git clone https://github.com/YOUR-NAME/levelup-habit-tracker.git
cd levelup-habit-tracker
```

### 2. Create the database

1. Create a new Supabase project. The free plan is enough.
2. Open **SQL Editor**, paste all of `supabase/schema.sql`, and run it.
3. Pick a one-time setup code of 8 characters or more. Run this with your code in place of the example:

```sql
select lvl.set_setup_code('PICK-A-CODE');
```

You use the setup code once, to create your passphrase in the app. After that it stops working.

### 3. Add your settings

Open **Project Settings > API** in Supabase and copy the project URL and the publishable key. Then edit `config.js`:

```js
supabaseUrl: "https://abcdefgh.supabase.co",
supabaseKey: "sb_publishable_...",
name: "Alex",
year: 2027,
startDate: "2027-01-01",
timeZone: "Europe/London",
```

The publishable key is meant to be public. The tables refuse it, and every read or write goes through database functions that check your session or assistant key.

In the same file, replace the example habits, targets, counters, milestones, quarter themes and monthly challenges with your own. The comments explain each field. Keep habit ids the same once you start, because ticks are saved by id.

Line icons you can use for habits: `droplet`, `moon`, `bed`, `sparkle`, `shower`, `dumbbell`, `stretch`, `walk`, `book`, `pen`, `journal`, `message`, `shield`, `leaf`, `phone`, `heart`, `sun`, `star`, `zap`. They come from [Lucide](https://lucide.dev) (ISC license) and ship inside the app, so they work offline.

### 4. Deploy to Vercel

Push your changes, then import the repo in Vercel with the default settings. There's no framework and no build command. Or use the CLI:

```bash
npx vercel --prod
```

### 5. Sign in and install

1. Open your Vercel URL on your phone.
2. Enter your setup code and choose a passphrase. You stay signed in on that device for 120 days.
3. Install it:
   - **Android (Chrome):** use the Install button on the Me tab, or **Add to Home screen** in the browser menu.
   - **iPhone (Safari):** tap Share, then **Add to Home Screen**.

Forgot your passphrase? Run `select lvl.reset_passphrase();` in the SQL editor, set a new setup code, and sign in again. Your data stays.

## Connect your AI assistant

On the **Me** tab, create an assistant key and give it a name, such as "Claude". The key is shown once, so copy it then. You can revoke it at any time.

Assistant keys can tick habits, save the daily check-in, add to counters, mark milestones and read stats. They can't create other keys, change rewards or settings, or sign in to the app.

### MCP (Claude, Cursor and other MCP clients)

Add a remote MCP server with this URL:

```
https://YOUR-APP.vercel.app/api/mcp
```

Send the key as a header: `Authorization: Bearer lvlk_...`. If your client only takes a URL, use `https://YOUR-APP.vercel.app/api/mcp?key=lvlk_...` and keep that URL private.

Tools:

| Tool | What it does |
| --- | --- |
| `list_habits` | Your habits, counters and milestones |
| `get_today` | Which habits are done for a day, points, streaks and check-in |
| `get_stats` | Month points and medal, streaks, year targets, sleep average, totals |
| `check_habit` | Mark a habit done or undone, by id or name |
| `log_day` | Save sleep, mood, pages read, win, note or challenge. Only the fields you send change. |
| `add_progress` | Add to a counter, such as a finished book |
| `complete_milestone` | Mark a milestone done or not done |

Days can be `YYYY-MM-DD`, `today` or `yesterday`, in the time zone from `config.js`. Future days are refused.

Then ask in plain words: "I drank my water and read 15 pages", "How's my month going?" or "What's left today?"

### REST API (Telegram, Discord or WhatsApp bots, custom GPT actions, Grok, Shortcuts)

Send `Authorization: Bearer lvlk_...` with every request.

| Method | Path | Body |
| --- | --- | --- |
| GET | `/api/v1/habits` | none |
| GET | `/api/v1/today?day=today` | none |
| GET | `/api/v1/stats` | none |
| POST | `/api/v1/check` | `{"habit": "Water", "done": true, "day": "today"}` |
| POST | `/api/v1/log` | `{"sleep_hours": 7.5, "mood": 4, "win": "Shipped the landing page"}` |
| POST | `/api/v1/progress` | `{"counter": "books", "amount": 1, "label": "Deep Work"}` |
| POST | `/api/v1/milestone` | `{"milestone": "course", "done": true}` |

Example:

```bash
curl -X POST https://YOUR-APP.vercel.app/api/v1/check \
  -H "Authorization: Bearer lvlk_..." \
  -H "Content-Type: application/json" \
  -d '{"habit":"Read"}'
```

### Scheduled assistants with database access

If your assistant runs scheduled jobs and has a Supabase connection of its own, it can query the `lvl` tables directly. That connection runs as the database owner, so use it only with an assistant you trust.

- `lvl.habit_checks(day, habit, done)`: a row means done
- `lvl.day_meta(day, sleep_hours, mood, pages_read, challenge_done, win, note)`
- `lvl.target_events(target_key, day, amount, label)`
- `lvl.milestones(key, done_at)` and `lvl.rewards(month, reward, claimed_at)`
- `lvl.settings(key, value)`: goals you add in the app (`custom_goals`), targets and deadlines you change (`goal_overrides`) and quarter themes (`quarter_focus`). Custom goals log to `target_events` and `milestones` with keys that start with `c_`.

## How it works

```
index.html, styles.css           The app shell and design tokens (no build)
js/app.js                        The app: Today, Week, Goals and Me
js/store.js                      Offline storage (IndexedDB) and the sync queue
js/brand.js, js/icons.js         Logo, app icon, badges and icons
config.js                        Your habits, targets and Supabase settings
sw.js, manifest.webmanifest      Offline support, background sync and install
offline.html                     Shown when a page is not cached yet
supabase/schema.sql              Tables, locks and the functions the app calls
api/mcp.js                       MCP server for assistants
api/v1.js                        REST API for bots
lib/core.js                      Shared logic for both endpoints
scripts/setup.js                 One-command setup (npm run setup)
test/smoke.js                    Offline test for the endpoints
test/setup.test.js               Offline test for the setup script
```

Privacy model:

- Row level security is on for every table, and the publishable key has no table access.
- The app calls `lvl_*` database functions. Each one checks a session token or an assistant key.
- Passphrases are hashed with bcrypt. Session tokens and assistant keys are stored as SHA-256 hashes.
- Five wrong passphrase or setup code tries lock sign-in for 15 minutes.
- Pages send `noindex` and `no-referrer` headers.

Free Supabase projects pause after about a week with no activity. Daily use keeps yours awake.

## Run the tests

```bash
npm test
```

This checks the MCP and REST endpoints and the setup script against an in-memory fake of Supabase. It needs Node 20 or newer and no network.

## Contributing

Issues and pull requests are welcome. Keep it dependency-free, and keep personal data out of examples.

## License

MIT
