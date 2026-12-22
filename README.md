# Clean Up Crew

A first-person browser game about cleaning up a city street, built with
[Three.js](https://threejs.org).

Play it at https://dbrasas122.github.io/clean_up_crew/ once GitHub Pages is turned on
(see [Deployment](#deployment)).

## How to play

Clean all 12 stains to finish the level. Each tool cleans one kind of dirt.

| Key | Action |
| --- | --- |
| 1 | Pressure washer, for grime on walls |
| 2 | Broom, for dust and leaves |
| 3 | Mop, for spills |
| Left mouse button (hold) | Clean |
| W A S D or arrow keys | Move |
| Shift | Run |
| Mouse | Look around |
| Esc | Pause |

## Run it on your computer

You need [Node.js](https://nodejs.org) 22.12 or newer.

```sh
npm install
npm run dev
```

Then open the address it prints.

| Command | What it does |
| --- | --- |
| `npm run dev` | Runs the game and reloads it when you change the code |
| `npm run build` | Builds the finished game into `dist/` |
| `npm test` | Tests the game rules |
| `npm run playtest` | Plays the whole level in Chrome and checks that it can be won |
| `npm run bench` | Measures frame rate, memory, load time and size |

`playtest` and `bench` use your installed Google Chrome. To use another Chromium browser,
set `CHROME_PATH` to its program file.

## Where things are

- `src/level.js`: the houses, props and stains. Edit this to change the level.
- `src/tools.js`: the three tools, what each one cleans, and their models.
- `src/textures.js`: the surfaces, drawn in code so there are no image files.
- `src/game.js`: the rules, including aiming, cleaning and winning.

## Deployment

`.github/workflows/deploy.yml` tests and builds the game on every pull request. On every
merge to `main` it also publishes the game to GitHub Pages.

This needs one setting, once: open
[Settings > Pages](https://github.com/dbrasas122/clean_up_crew/settings/pages) and, under
**Build and deployment**, set **Source** to **GitHub Actions**. If a deployment ran before
that and failed, open it in the
[Actions tab](https://github.com/dbrasas122/clean_up_crew/actions) and choose
**Re-run failed jobs**.
