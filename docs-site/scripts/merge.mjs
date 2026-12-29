// Lays the built docs into the website's output. /docs stays the designed landing page and everything under it is Blume's.
import { appendFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const web = join(site, '../web-next/dist/client')
if (!existsSync(join(web, 'index.html'))) throw new Error('Build web-next first: no web-next/dist/client/index.html')

const dist = join(site, 'dist')
const landing = join(dist, 'docs', 'index.html')
cpSync(dist, web, { recursive: true, filter: (source) => source !== landing })

// Section pages of the retired docs that people may still have linked.
const moved = {
  guides: '/docs/guides/ingest-data',
  packages: '/docs/reference/packages',
  setup: '/docs/guides/secure-the-stack',
  operations: '/docs/guides/run-in-production',
  reference: '/docs/reference',
}
for (const [from, to] of Object.entries(moved)) {
  mkdirSync(join(web, from), { recursive: true })
  writeFileSync(
    join(web, from, 'index.html'),
    `<!doctype html><meta charset="utf-8"><title>Moved</title><link rel="canonical" href="https://phlohouse.com${to}"><meta http-equiv="refresh" content="0; url=${to}"><a href="${to}">This page has moved.</a>\n`,
  )
}

// Add the website's own pages to the docs sitemap.
const sitemap = join(web, 'sitemap-0.xml')
const map = existsSync(sitemap) ? sitemap : join(web, 'sitemap.xml')
if (existsSync(map)) {
  const blog = join(web, 'blog')
  const posts = readdirSync(blog, { withFileTypes: true }).filter((d) => d.isDirectory() && existsSync(join(blog, d.name, 'index.html')))
  const pages = ['', '/get-started', '/plugins', '/observatory', '/examples', '/stacks', '/docs', ...(posts.length ? ['/blog/', ...posts.map((d) => `/blog/${d.name}/`)] : [])]
  const xml = readFileSync(map, 'utf8')
  const extra = pages
    .filter((p) => !xml.includes(`<loc>https://phlohouse.com${p || '/'}</loc>`))
    .map((p) => `<url><loc>https://phlohouse.com${p || '/'}</loc></url>`)
    .join('')
  writeFileSync(map, xml.replace('</urlset>', `${extra}</urlset>`))
}
