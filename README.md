# Praveen Ganapathy Ravi's Portfolio

Live at https://praveenganapathy.github.io/portfolio/

## Editing content

All content lives in `data.js`. After editing it, run `node build.mjs` (Node 18+, no dependencies; the tests need Node 22.13+) and commit
`data.js` together with the regenerated `index.html`. GitHub fails the commit check if you forget.

| File | What it is |
| --- | --- |
| `data.js` | Content: jobs, projects, education, certifications, awards, skills |
| `build.mjs` | Writes `index.html` from `data.js` |
| `style.css` | All styles, light and dark |
| `main.js` | Light/dark switch, project videos, years of experience, the GitHub graph, the sticky-note wall |
| `contributions.json` | Last year of GitHub contributions, refreshed daily |
| `tools/contributions.mjs` | Fetches `contributions.json` (`node tools/contributions.mjs`); tested by `tools/contributions.test.mjs` |
| `board/` | The sticky-note board's Cloudflare Worker (`worker.js`), its D1 table (`schema.sql`) and tests |
| `tools/preview.mjs` | Local preview with live reload: `node tools/preview.mjs` |
| `images/projects/` | Screen recordings of each project (`.mp4`) with poster frames (`.jpg`) |

## GitHub graph

The "Refresh GitHub contributions" workflow runs every day at 06:00 UTC and commits `contributions.json`
when it changes. Run it by hand from **Actions** → **Refresh GitHub contributions** → **Run workflow**.

## Sticky-note board

The "read the wall" button opens a corkboard of every note, where visitors can also write one;
after they agree, it is saved and shown to everyone. The page itself shows no notes.
Notes are stored in Cloudflare D1 behind a small Worker; the free plan never pauses or expires.
The Worker refuses links, notes over 280 characters, and more than 10 notes a minute across the site.
Each note has reactions (👍 👎 ❤️ 😂 🔥 😮); a browser can add each one once per note.

After changing `worker.js` or `schema.sql`, from `board/`: `npx wrangler d1 execute portfolio-board --remote --file schema.sql`
(safe to re-run) and `npx wrangler deploy`.

Setup, once (free Cloudflare account), from the `board/` folder:

1. `npx wrangler login`
2. `npx wrangler d1 create portfolio-board`, then paste the `database_id` it prints into `wrangler.toml`
3. `npx wrangler d1 execute portfolio-board --remote --file schema.sql`
4. `npx wrangler deploy`, then put the `https://portfolio-board.<you>.workers.dev` address it prints
   into `BOARD_URL` in `env-config.js`, and commit

Take a note down: `npx wrangler d1 execute portfolio-board --remote --command "UPDATE notes SET hidden = 1 WHERE id = 5"`
(note ids are in the Cloudflare dashboard: D1 → portfolio-board → notes).

## Maintenance mode

GitHub → this repo → **Actions** → **Maintenance mode** → **Run workflow** → choose `on` or `off`.
It also works from the GitHub mobile app, or: `gh workflow run maintenance.yml -f mode=on`.
The site switches about a minute later.
