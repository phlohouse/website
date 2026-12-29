import { existsSync, readFileSync, readdirSync } from 'node:fs'
import { join } from 'node:path'
import { Marked } from 'marked'
import markedFootnote from 'marked-footnote'
import type { Plugin } from 'vite'
import type { Post, PostMeta } from './src/blog/types'

const SITE = 'https://phlohouse.com'
const DIR = join(import.meta.dirname, 'content/blog')

const PUBLIC = join(import.meta.dirname, 'public')

type Source = Post & { draft: boolean }

/** Reads every post in content/blog. The file name is the address: read-the-job-ads.md is /blog/read-the-job-ads/. */
function readPosts(): Source[] {
  const posts = readdirSync(DIR)
    .filter((file) => file.endsWith('.md'))
    .map((file) => parse(file.slice(0, -3), readFileSync(join(DIR, file), 'utf8')))
    .sort((a, b) => b.date.localeCompare(a.date))
  for (const post of posts) checkLinks(post, posts)
  return posts
}

function parse(slug: string, text: string): Source {
  const match = /^---\n([\s\S]*?)\n---\n([\s\S]*)$/.exec(text)
  if (!match) throw new Error(`content/blog/${slug}.md: start the file with a --- block that has title, description and date`)
  const fields = Object.fromEntries(
    match[1].split('\n').map((line) => {
      const at = line.indexOf(':')
      return [line.slice(0, at).trim(), line.slice(at + 1).trim()]
    }),
  )
  for (const key of ['title', 'description', 'date']) {
    if (!fields[key]) throw new Error(`content/blog/${slug}.md: ${key} is missing`)
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(fields.date)) throw new Error(`content/blog/${slug}.md: write the date as YYYY-MM-DD, not ${fields.date}`)
  const marked = new Marked({ gfm: true }).use(markedFootnote({ prefixId: 'note-', description: 'Footnotes' }))
  const html = withThemes(marked.parse(match[2]) as string)
    .replaceAll('<table>', '<div class="post-table"><table>')
    .replaceAll('</table>', '</table></div>')
  const words = match[2].split(/\s+/).filter(Boolean).length
  return {
    slug,
    title: fields.title,
    description: fields.description,
    date: fields.date,
    minutes: Math.max(1, Math.round(words / 230)),
    draft: fields.draft === 'true',
    html,
  }
}

/** A diagram with a drawing for each theme, x.svg and x-light.svg, becomes two images; the page shows the one that fits. */
function withThemes(html: string): string {
  return html.replace(/<img src="(\/[^"]+)\.svg"([^>]*)>/g, (image, path, rest) =>
    existsSync(join(PUBLIC, `${path}-light.svg`))
      ? `<img class="shot-dark" src="${path}.svg"${rest}><img class="shot-light" src="${path}-light.svg"${rest}>`
      : image,
  )
}

/** A post may only link to posts that are out by the time it is. */
function checkLinks(post: Source, posts: Source[]) {
  for (const [, slug] of post.html.matchAll(/href="\/blog\/([^/"]+)\/?"/g)) {
    const target = posts.find((p) => p.slug === slug)
    if (!target) throw new Error(`content/blog/${post.slug}.md links to /blog/${slug}/, which doesn't exist`)
    if (!post.draft && (target.draft || target.date > post.date)) {
      throw new Error(`content/blog/${post.slug}.md links to /blog/${slug}/, which comes out later`)
    }
  }
}

/**
 * Posts that are out: not a draft, and dated today or earlier (UTC). The site is rebuilt every morning, so a post comes
 * out by itself on its date. BLOG_PREVIEW=1 shows them all.
 */
export function publishedPosts(): Post[] {
  const today = new Date().toISOString().slice(0, 10)
  return readPosts()
    .filter((post) => process.env.BLOG_PREVIEW === '1' || (!post.draft && post.date <= today))
    .map(({ draft: _, ...post }) => post)
}

const escape = (text: string) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')

function feed(posts: Post[]): string {
  const items = posts.map((post) => {
    const url = `${SITE}/blog/${post.slug}/`
    const html = post.html.replace(/<img class="shot-dark"[^>]*>/g, '').replaceAll('href="/', `href="${SITE}/`).replaceAll('src="/', `src="${SITE}/`).replaceAll('href="#', `href="${url}#`)
    return `<item><title>${escape(post.title)}</title><link>${url}</link><guid>${url}</guid><pubDate>${new Date(`${post.date}T00:00:00Z`).toUTCString()}</pubDate><description>${escape(html)}</description></item>`
  })
  return `<?xml version="1.0" encoding="utf-8"?>\n<rss version="2.0"><channel><title>phlo blog</title><link>${SITE}/blog/</link><description>Notes on building a lakehouse, and on how other people build theirs.</description><language>en-GB</language>${items.join('')}</channel></rss>\n`
}

/** Offers the posts to the site as virtual:blog-index (no text, for lists and menus) and virtual:blog-posts. */
export function blog(): Plugin {
  return {
    name: 'phlo-blog',
    resolveId: (id) => (id === 'virtual:blog-index' || id === 'virtual:blog-posts' ? `\0${id}` : undefined),
    load(id) {
      if (id === '\0virtual:blog-posts') return `export default ${JSON.stringify(publishedPosts())}`
      if (id === '\0virtual:blog-index') {
        const index: PostMeta[] = publishedPosts().map(({ html: _, ...meta }) => meta)
        return `export default ${JSON.stringify(index)}`
      }
    },
    configureServer(server) {
      server.watcher.add(DIR)
      server.watcher.on('all', (_, file) => {
        if (file.startsWith(DIR)) server.restart()
      })
    },
    generateBundle() {
      const posts = publishedPosts()
      if (this.environment.name === 'client' && posts.length) this.emitFile({ type: 'asset', fileName: 'blog/feed.xml', source: feed(posts) })
    },
  }
}
