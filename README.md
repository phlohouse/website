# Phlo Website

Static website for [Phlo](https://github.com/iamgp/phlo) — a modern data lakehouse platform.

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

The build uses the committed MDX files in `web-next/content/phlo-docs/` as the website source of truth.

## Documentation Content

Documentation pages live in `web-next/content/phlo-docs/`. Update those files directly when changing public website documentation.

Do not add private audit notes, temporary investigation reports, or one-off internal release proposals to the public docs tree.

## Stacks page data

`web-next/src/data/stacks.json` holds the hand-researched organisations. `stacks-extra.json` (more organisations, and the tools each one's current job ads name) and `stacks-signals.json` (job-ad check, Hacker News hiring trends, Stack Overflow survey, migrations) are built from the stacks research DuckDB:

```bash
cd web-next
uv run --with duckdb python scripts/build_stacks_data.py path/to/stacks_full.duckdb
```

The script never changes `stacks.json`, so it can be re-run on a newer database.

