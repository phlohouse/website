---
name: phlo
description: "Build and operate a phlo lakehouse. Use when a task involves phlo: a phlo.yaml project, the phlo CLI, @phlo.ingest or @phlo.export assets, or a phlo-* package."
---

# phlo

phlo is an alpha Python lakehouse framework, so its API changes between releases. Read the docs before relying on what you remember.

## Read the docs

- https://phlohouse.com/llms.txt lists every page with a one-line summary.
- Add `.md` to any page URL for its Markdown.
- https://phlohouse.com/llms-full.txt is every page in one file.

Start with https://phlohouse.com/docs/getting-started/first-pipeline.md for a new project,
https://phlohouse.com/docs/guides.md to find the steps for one job,
https://phlohouse.com/docs/reference/cli.md for commands, and
https://phlohouse.com/docs/guides/troubleshoot-errors.md when a command fails.

## Work in a project

- Check the installed version with `phlo --version` and prefer `phlo <command> --help` over memory for flags.
- A project is `phlo.yaml` plus `domains/`, with one folder for each topic: `ingest/`, `transform/`, `checks/`, `metrics/`, `reports/` and `exports/` in it. `phlo run <asset>` builds a table. The `.phlo/` directory is generated: change `phlo.yaml` or the installed packages, not the generated files.
- Add capability by installing a package or running `phlo services add <name>`, not by editing Compose files.
- phlo does not turn on sign-in or other hardening by itself. Offer it, and leave the choice to the user.
- Ask before commands that delete data or change a production lakehouse.
