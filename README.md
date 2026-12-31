# phlo Website

Static website for [phlo](https://github.com/phlohouse/phlo) — a modern data lakehouse platform.

Deployed to GitHub Pages at `phlohouse.com`.

## Development

```bash
cd web-next
npm install
npm run dev     # http://localhost:3000
```

Or with pm2 from the root:

```bash
make dev        # start
make logs       # tail
make stop       # kill
```

## Build

```bash
cd web-next
npm run build   # outputs to dist/client/
```

## Documentation

`/docs` is built with [Blume](https://useblume.dev) from the Markdown in [phlohouse/phlo `docs/`](https://github.com/phlohouse/phlo/tree/main/docs). Edit documentation there, not here. The site rebuilds daily, and you can run the deploy workflow to publish sooner.

`docs-site/` holds the sidebar order (`nav.json`), the theme, the published agent skill, and the two scripts that fetch the Markdown and add the output to the website build.

```bash
cd web-next && npm ci && npm run build && cd ..
cd docs-site && npm ci && npm run build      # fetches phlo main
PHLO_DIR=../../phlo npm run dev              # preview a local phlo checkout
```

Agents get `/llms.txt`, `/llms-full.txt`, a `.md` copy of every docs page and `/skill.md`.

## Downloads of the phlo program

`curl -fsSL https://phlohouse.com/install | bash` installs phlo. `scripts/phlo-program.sh` adds the installer and the small programs to the built site, from the GitHub releases of phlohouse/phlo that are called `program-VERSION`, and checks their SHA-256:

- `/install` is the installer of the latest version.
- `/download/latest/` and `/download/VERSION/` have `phlo-linux-x86_64` and `phlo-macos-arm64`.

A new version shows up with the daily deploy. Run the deploy workflow to have it sooner.

## Stacks page data

`web-next/src/data/stacks.json` holds the hand-researched organisations. `stacks-extra.json` (more organisations, and the tools each one's current job ads name) and `stacks-signals.json` (job-ad check, Hacker News hiring trends, Stack Overflow survey, migrations) are built from the stacks research DuckDB:

```bash
cd web-next
uv run --with duckdb python scripts/build_stacks_data.py path/to/stacks_full.duckdb
```

The script never changes `stacks.json`, so it can be re-run on a newer database.

