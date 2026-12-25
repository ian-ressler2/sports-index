# Sports Index

Vanilla-JS, no-framework static SPAs for sports stats. Live: https://ian-ressler2.github.io/sports-index/

## Working rules
- One commit per feature or fix, with a clear message.
- Push straight to `main` (no PRs). Always `git pull -q --rebase origin main` before `git push origin main`.
- Every push deploys to GitHub Pages (CI takes ~5-15 min). A new push cancels an in-progress build.
- Verify before saying done: run tests, then check the live site after deploy.
- State what was verified live and what only locally. For big tasks, report what was done, how it was verified, and what is still blocked.
- **Never spoof a browser identity to get around ESPN's 403.** This is a decision, not an open problem.

## Layout
- `core/js/*.js`, `core/css/base.css`: shared hash-router engine. Load order is `CORE_JS` in `tools/build.py`.
- `sports/<id>/`: per-sport config and data. `sports/sports.json` lists each site's files; **order matters**.
- Sites: mlb, nhl, nba, wnba, nfl, cbb, cfb, epl, mls, ucl, plus `podium` (F1, golf, tennis: one hand-written static page).
- `sports/_espn/` (`espn.js`, `pack.js`): shared ESPN adapter. epl, mls and ucl share `sports/soccer/`. MLB uses statsapi.mlb.com.
- `landing/`: sport picker, in-season sports first, plus "Your teams" (the Watch lists in localStorage; ESPN's team *schedule* feed is used because the plain team feed has no CORS). `landing/img/`: link-preview cards and app icons, redrawn with `tools/make_images.py`. `tools/build.py` also writes `manifest.webmanifest`.
- `tools/build.py` writes `dist/`, including `dist/standalone/<sport>.html`.
- Odds simulator: `core/js/season.js` (`seasonSimulate`), driven by each sport's `SPORT.season`.
- Market column on the odds page (and Australian Open prices in `podium`): `core/js/market.js`, Polymarket public data, set per sport by `season.market` (event title regex). A renamed event or a team-name mismatch hides it silently; aliases are `MKT_ALIAS`.
- Game page: `core/js/game.js`. Feed-outage banner: `FEED` in `core/js/util.js` (403/429/5xx/network, not 404).

## Build and test
Needs Python 3, Node, `pip install playwright`, `playwright install chromium`. `.github/workflows/ci.yml` is the source of truth.

    python3 tools/build.py
    node --expose-internals tools/lint_globals.js dist/assets/core.js dist/<sport>/sport.js
    python3 tests/smoke_landing.py
    python3 tests/smoke_mlb.py / /stats/bat /player/1000 /team/108 /teams /compare
    python3 tests/smoke_espn.py <sport>
    node tests/test_real_shapes.js
    python3 tests/test_<targets|podium_real|odds_history|local_history|feed_banner|image|live>.py
    python3 tests/test_log_clips.py nba "/player/100001?tab=log"

Tests run against mocked feeds (`tests/espn_mock.py`, `tests/specs/`); passing does not prove the live feeds work.
CI lints and smoke-tests only mlb, nhl, nba, nfl, and does not run `test_live.py` or `test_log_clips.py`.

### Windows
- Set UTF-8 mode first (`$env:PYTHONUTF8=1`), or the build fails with `UnicodeDecodeError`.
- Use `python`; `python3` may be the Microsoft Store stub.
- Check out with LF (`git config core.autocrlf false`); CRLF breaks `test_real_shapes.js`.
- In Git Bash, set `MSYS_NO_PATHCONV=1` when passing routes such as `/teams`.

## Odds history
`tools/odds_snapshot.py` saves daily odds; CI copies them to `dist/<sport>/odds_history.json`. ESPN returns 403 to GitHub's runners, so only MLB works in CI. For ESPN sports, run from a home network and commit the JSON:

    python3 tools/odds_snapshot.py dist <history_dir> <sports>

Committed history is not cleanly wired up: CI publishes only `.cache/odds_history/`, and its Actions cache restore runs after checkout, so an older cached copy could overwrite a committed one (from reading `ci.yml`; untested). Without a file, each browser keeps its own history in localStorage.

## Not yet confirmed on the live site
- NBA/NHL/WNBA/NFL postseason games in the odds simulations
- CFB RB targets columns
- Image button clipboard copy
- CBB/CFB conference-wins seeding

ESPN feeds are unofficial and can change shape without notice.
