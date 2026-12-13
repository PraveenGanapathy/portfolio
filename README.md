# Praveen Ganapathy Ravi's Portfolio

Live at https://praveenganapathy.github.io/portfolio/

## Editing content

All content lives in `data.js`. After editing it, run `node build.mjs` (Node 18+, no dependencies) and commit
`data.js` together with the regenerated `index.html`. GitHub fails the commit check if you forget.

| File | What it is |
| --- | --- |
| `data.js` | Content: jobs, projects, education, certifications, awards, skills |
| `build.mjs` | Writes `index.html` from `data.js` |
| `style.css` | All styles, light and dark |
| `main.js` | Light/dark switch, project videos, the GitHub graph |
| `contributions.json` | Last year of GitHub contributions, refreshed daily |
| `tools/contributions.mjs` | Fetches `contributions.json` (`node tools/contributions.mjs`); tested by `tools/contributions.test.mjs` |
| `tools/preview.mjs` | Local preview with live reload: `node tools/preview.mjs` |
| `images/projects/` | Screen recordings of each project (`.mp4`) with poster frames (`.jpg`) |

## GitHub graph

The "Refresh GitHub contributions" workflow runs every day at 06:00 UTC and commits `contributions.json`
when it changes. Run it by hand from **Actions** → **Refresh GitHub contributions** → **Run workflow**.

## Maintenance mode

GitHub → this repo → **Actions** → **Maintenance mode** → **Run workflow** → choose `on` or `off`.
It also works from the GitHub mobile app, or: `gh workflow run maintenance.yml -f mode=on`.
The site switches about a minute later.
