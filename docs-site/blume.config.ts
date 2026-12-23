import { existsSync, readFileSync } from 'node:fs'
import { defineConfig } from 'blume'

// Written by scripts/sync.mjs.
const release = existsSync('release.json') ? JSON.parse(readFileSync('release.json', 'utf8')).version : null

export default defineConfig({
  title: 'phlo',
  description: 'Documentation for phlo, the plug-and-play lakehouse framework for Python.',
  logo: { image: '/phlo-mark.svg', text: 'phlo', href: '/' },
  content: { root: 'content' },
  basePath: '/docs',
  theme: {
    mode: 'dark',
    toggle: false,
    accent: '#7fb4f2',
    fonts: { display: 'geist', body: 'geist', mono: 'geist-mono' },
  },
  navigation: {
    repo: 'https://github.com/phlohouse/phlo',
    tabs: [
      { label: 'Get started', path: '/getting-started' },
      { label: 'Learn', path: '/learn' },
      { label: 'Concepts', path: '/concepts' },
      { label: 'Guides', path: '/guides', href: '/guides/connect-your-first-api' },
      { label: 'Reference', path: '/reference' },
      { label: 'Architecture', path: '/architecture' },
      { label: 'Contributing', path: '/contributing' },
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
        'Create a project with `uvx --from "phlo[defaults]" phlo init my-project` (Python 3.12 to 3.14, Docker or Podman), then run commands in it with `uv run phlo`.',
        'Every page is also plain Markdown: add `.md` to its URL.',
      ].join('\n\n'),
    },
    skills: './skills',
  },
  seo: { sitemap: true, robots: true },
  deployment: { site: 'https://phlohouse.com' },
})
