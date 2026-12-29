// Draws the picture that LinkedIn and X show beside a link to a post, into public/blog/images.
// Run it after adding a post or changing a title: node scripts/share_images.mjs
// Needs Playwright with Chromium (npm i -g playwright && playwright install chromium), which the site build doesn't.
import { execSync } from 'node:child_process'
import { mkdirSync, readFileSync, readdirSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join } from 'node:path'

const { chromium } = createRequire(join(execSync('npm root -g').toString().trim(), 'x.js'))('playwright')
const web = join(import.meta.dirname, '..')
const out = join(web, 'public/blog/images')
const font = readFileSync(join(web, 'public/fonts/geist-latin-wght-normal.woff2')).toString('base64')
const mark = readFileSync(join(web, 'public/site/phlo-mark.svg')).toString('base64')
const escape = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;')

mkdirSync(out, { recursive: true })
const browser = await chromium.launch()
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } })
for (const file of readdirSync(join(web, 'content/blog')).filter((f) => f.endsWith('.md'))) {
  const text = readFileSync(join(web, 'content/blog', file), 'utf8')
  const field = (name) => new RegExp(`^${name}: (.*)$`, 'm').exec(text)[1]
  await page.setContent(`<style>
    @font-face{font-family:Geist;src:url(data:font/woff2;base64,${font});font-weight:100 900}
    body{margin:0;width:1200px;height:630px;box-sizing:border-box;padding:72px 80px;background:#0f1115;color:#eceef1;font-family:Geist;display:flex;flex-direction:column;justify-content:space-between}
    header{display:flex;align-items:center;gap:16px;font-size:32px;font-weight:500}
    h1{margin:0 0 28px;font-size:76px;line-height:1.06;font-weight:500;letter-spacing:-.03em;text-wrap:balance}
    p{margin:0;font-size:30px;line-height:1.4;color:#979ba4;text-wrap:pretty;max-width:980px}
  </style><header><img width="44" height="44" src="data:image/svg+xml;base64,${mark}">phlo blog</header><main><h1>${escape(field('title'))}</h1><p>${escape(field('description'))}</p></main>`)
  await page.evaluate(() => document.fonts.ready)
  await page.screenshot({ path: join(out, file.replace(/\.md$/, '.png')) })
}
await browser.close()
