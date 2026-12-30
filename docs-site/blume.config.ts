import { existsSync, readFileSync } from 'node:fs'
import { defineConfig } from 'blume'

// Written by scripts/sync.mjs.
const release = existsSync('release.json') ? JSON.parse(readFileSync('release.json', 'utf8')).version : null

// Pages of the first Learn series, and the chapter or page that now covers each.
const moved = {
  '/learn/01-what-data-engineering-is': '/concepts/data-engineering-lifecycle',
  '/learn/02-your-first-phlo-project': '/learn/load-the-shop',
  '/learn/03-ingestion-with-dlt': '/learn/load-the-shop',
  '/learn/04-tables-with-iceberg-and-nessie': '/concepts/files-and-table-formats',
  '/learn/05-orchestration-with-dagster': '/learn/run-it-every-day',
  '/learn/06-transformation-with-dbt': '/learn/turn-it-into-answers',
  '/learn/07-quality-with-pandera': '/learn/load-the-shop',
  '/learn/08-schema-evolution-and-contracts': '/learn/when-the-data-goes-wrong',
  '/learn/09-observability': '/learn/run-it-every-day',
  '/learn/10-incidents-and-debugging': '/learn/when-the-data-goes-wrong',
  '/learn/11-performance-and-cost': '/concepts/how-a-query-runs',
  '/learn/12-extending-phlo': '/guides/write-a-plugin',
  '/concepts/governance-and-datasets': '/concepts/governance-and-data-products',
  '/guides/govern-a-dataset': '/guides/govern-a-data-product',
  '/guides/ask-phlo': '/guides/ask-flo',
  '/guides/track-an-incident': '/guides/keep-track-of-a-problem',
  '/guides/deliver-exports': '/guides/export-files',
  '/guides/develop-natively': '/guides/test-a-project',
  '/guides/example-lakehouses': '/guides/choose-your-stack',
  '/guides/adopt-history-table': '/reference/adopt-history-table',
  '/reference/errors': '/guides/troubleshoot-errors',
  '/reference/glossary': '/concepts/glossary',
  '/reference/capabilities-and-plugins': '/reference/plugin-api',
  '/reference/observatory-extensions': '/reference/plugin-api',
  '/reference/templates': '/reference/project-layout',
  '/reference/operation-journal': '/architecture/operation-journal',
  '/reference/public-name-compatibility': '/reference/stability-policy',
}

export default defineConfig({
  title: 'phlo',
  description: 'Documentation for phlo, the plug-and-play lakehouse framework for Python.',
  logo: { image: '/phlo-mark.svg', text: 'phlo', href: '/' },
  content: { root: 'content' },
  basePath: '/docs',
  redirects: Object.entries(moved).map(([from, to]) => ({ from, to })),
  theme: {
    mode: 'system',
    toggle: true,
    accent: { light: '#0b6bcb', dark: '#7fb4f2' },
    fonts: { display: 'geist', body: 'geist', mono: 'geist-mono' },
  },
  navigation: {
    repo: 'https://github.com/phlohouse/phlo',
    tabs: [
      { label: 'Get started', path: '/getting-started' },
      { label: 'Course', path: '/learn' },
      { label: 'Concepts', path: '/concepts' },
      { label: 'How-to guides', path: '/guides' },
      { label: 'Reference', path: '/reference' },
    ],
  },
  feedback: false,
  ...(release && {
    banner: {
      content: `These docs follow phlo's main branch, which can be ahead of the latest release, ${release}.`,
      dismissible: true,
    },
  }),
  agents: {
    llmsTxt: {
      details: [
        'phlo is a Python framework for building a lakehouse: ingestion, quality and transformation assets are decorated Python functions, and the `phlo` CLI generates and runs the stack. It is alpha software.',
        'Create a project with `uvx --python 3.14 --from "phlo[defaults] @ git+https://github.com/phlohouse/phlo" phlo init my-project` (Python 3.12 to 3.14, Docker or Podman), then run commands in it with `uv run phlo`.',
        'Every page is also plain Markdown: add `.md` to its URL.',
      ].join('\n\n'),
    },
    skills: './skills',
  },
  seo: { sitemap: true, robots: true },
  deployment: { site: 'https://phlohouse.com' },
})
