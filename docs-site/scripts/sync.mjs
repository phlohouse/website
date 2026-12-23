// Copies the documentation from phlohouse/phlo into ./content for Blume.
// The Markdown in the phlo repo stays the source of truth: edit it there.
// Set PHLO_DIR to build from a local checkout instead of fetching main.
import { execFileSync } from 'node:child_process'
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, posix, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const site = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const nav = JSON.parse(readFileSync(join(site, 'nav.json'), 'utf8'))
const out = join(site, 'content')
const repo = 'https://github.com/phlohouse/phlo'
const ref = process.env.PHLO_REF || 'main'

let phlo = process.env.PHLO_DIR && resolve(process.env.PHLO_DIR)
if (!phlo) {
  phlo = join(site, '.phlo-src')
  rmSync(phlo, { recursive: true, force: true })
  execFileSync('git', ['clone', '--quiet', '--depth', '1', '--branch', ref, `${repo}.git`, phlo], { stdio: 'inherit' })
  // The decision record index table is generated, not committed.
  execFileSync('python3', ['scripts/check_adr_index.py', '--write'], { cwd: phlo, stdio: 'inherit' })
}
const docs = join(phlo, 'docs')

// The docs follow main, so say which release readers can install today.
const newest = execFileSync('git', ['ls-remote', '--tags', '--refs', '--sort=-v:refname', `${repo}.git`, 'v[0-9]*'])
  .toString()
  .match(/refs\/tags\/v(\d+\.\d+\.\d+)$/m)?.[1]
writeFileSync(join(site, 'release.json'), JSON.stringify({ version: newest ?? null }) + '\n')

const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  )
const matches = (patterns, path) => patterns.some((p) => new RegExp(p).test(path))

const published = new Set(
  walk(docs)
    .map((f) => relative(docs, f).split('\\').join('/'))
    .filter((f) => f.endsWith('.md') && !matches(nav.skip, f))
    .filter((f) => f === 'index.md' || nav.sections.some((s) => f.startsWith(`${s.dir}/`))),
)

// Blume drops ordering prefixes (01-, 0031-) from URLs.
const route = (file) =>
  '/' + file.replace(/\.md$/, '').replace(/(^|\/)\d+[-_.](?=\D)/g, '$1').replace(/(^|\/)index$/, '')

const isImage = (path) => /\.(svg|png|jpe?g|webp|gif)$/i.test(path)
const images = new Set()

// Relative links become site routes, or GitHub links when the target is not a page.
// An image is copied next to the pages, so that Blume can size and optimise it.
function rewriteTarget(target, from) {
  if (/^([a-z]+:|#|\/)/i.test(target)) return target
  const [path, hash] = target.split('#')
  const resolved = posix.normalize(posix.join(posix.dirname(`docs/${from}`), path)).replace(/\/$/, '')
  const anchor = hash ? `#${hash}` : ''
  const inDocs = resolved.startsWith('docs/') ? resolved.slice(5) : null
  for (const candidate of inDocs ? [inDocs, `${inDocs}/index.md`] : []) {
    if (published.has(candidate)) return (route(candidate) || '/') + anchor
  }
  const onDisk = join(phlo, resolved)
  if (inDocs && isImage(inDocs) && existsSync(onDisk)) {
    images.add(inDocs)
    return posix.relative(posix.dirname(destination(from)), inDocs)
  }
  if (!existsSync(onDisk)) {
    console.warn(`sync: ${from} links to ${target}, which does not exist`)
    return `${repo}/tree/${ref}/${resolved}${anchor}`
  }
  return `${repo}/${statSync(onDisk).isDirectory() ? 'tree' : 'blob'}/${ref}/${resolved}${anchor}`
}

function rewriteLinks(body, from) {
  let fence = null
  return body
    .split('\n')
    .map((line) => {
      const mark = line.match(/^\s*(`{3,}|~{3,})/)?.[1]
      if (mark) {
        if (!fence) fence = mark
        else if (mark.startsWith(fence)) fence = null
        return line
      }
      if (fence) return line
      return line
        .replace(/(\]\()([^)\s]+)((?:\s+"[^"]*")?\))/g, (_, a, t, b) => a + rewriteTarget(t, from) + b)
        .replace(/^(\s*\[[^\]]+\]:\s+)(\S+)/, (_, a, t) => a + rewriteTarget(t, from))
    })
    .join('\n')
}

// The first prose paragraph, as plain text: the page summary in llms.txt and search results.
function summarise(body) {
  const block = body
    .replace(/^(`{3,}|~{3,})[\s\S]*?^\1/gm, '')
    .split(/\n{2,}/)
    .map((b) => b.trim())
    .find((b) => b && !/^(#|\||>|[-*] |\d+\. |!|<|:::|Date:|Status:)/.test(b) && b.length > 40)
  if (!block) return null
  const text = block
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/[`*_]{1,2}([^`*_]+)[`*_]{1,2}/g, '$1')
    .replace(/`/g, '')
    .replace(/\s+/g, ' ')
  if (text.length <= 200) return text
  const sentence = text.slice(0, 200).match(/^.*[.!?](?=\s)/)?.[0]
  return sentence && sentence.length > 60 ? sentence : `${text.slice(0, 197).replace(/\s+\S*$/, '')}...`
}

// Guides and concepts are shown in groups: folders in brackets, which are not part of the URL.
const groupedDirs = Object.keys(nav.groups)
const groupOf = new Map(
  groupedDirs.flatMap((dir) => nav.groups[dir].flatMap((g) => g.pages.map((p) => [`${dir}/${p}.md`, g.slug]))),
)
function destination(file) {
  const dir = groupedDirs.find((d) => file.startsWith(`${d}/`))
  if (!dir || file === `${dir}/index.md`) return file
  const slug = groupOf.get(file)
  if (!slug) console.warn(`sync: ${file} is not in a group in nav.json`)
  return file.replace(`${dir}/`, `${dir}/(${slug ?? 'more'})/`)
}

const write = (path, text) => {
  mkdirSync(dirname(join(out, path)), { recursive: true })
  writeFileSync(join(out, path), text)
}
const writeMeta = (dir, meta) => write(`${dir}/meta.ts`, `export default ${JSON.stringify(meta, null, 2)}\n`)
const readMeta = (dir) => {
  const file = join(docs, dir, 'meta.json')
  return existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : {}
}

rmSync(out, { recursive: true, force: true })
for (const file of published) {
  let body = readFileSync(join(docs, file), 'utf8')
  let front = ''
  const existing = body.match(/^---\n([\s\S]*?)\n---\n/)
  if (existing) {
    front = `${existing[1]}\n`
    body = body.slice(existing[0].length)
  }
  const summary = summarise(body.replace(/^# .*$/m, ''))
  if (summary && !/^(seo|description):/m.test(front)) front += `seo:\n  description: ${JSON.stringify(summary)}\n`
  if (matches(nav.agentExclude, file)) front += 'ai:\n  exclude: true\n'
  write(destination(file), `${front ? `---\n${front}---\n\n` : ''}${rewriteLinks(body, file)}`)
}

nav.sections.forEach((section, order) => {
  const pages = (readMeta(section.dir).pages ?? []).map((p) => p.replace(/\/index$/, '').replace(/^\d+-/, ''))
  writeMeta(section.dir, {
    title: section.title,
    order,
    ...(groupedDirs.includes(section.dir) ? {} : { pages: pages.filter((p) => p !== 'index') }),
  })
})
for (const dir of groupedDirs) {
  nav.groups[dir].forEach((group, order) =>
    writeMeta(`${dir}/(${group.slug})`, { title: group.title, order, display: 'group', pages: group.pages }),
  )
}
for (const image of images) {
  mkdirSync(dirname(join(out, image)), { recursive: true })
  copyFileSync(join(docs, image), join(out, image))
}
if (published.has('architecture/decisions/index.md')) {
  writeMeta('architecture/decisions', { title: 'Decision records', display: 'group', collapsed: true })
}
console.log(`sync: ${published.size} pages and ${images.size} images from ${process.env.PHLO_DIR ? phlo : `${repo}@${ref}`}`)
