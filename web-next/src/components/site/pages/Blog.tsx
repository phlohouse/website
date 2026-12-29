import type { ReactNode } from 'react'
import index from 'virtual:blog-index'
import posts from 'virtual:blog-posts'
import type { PostMeta } from '../../../blog/types'
import { SiteFooter } from '../SiteFooter'
import { SiteHeader } from '../SiteHeader'

const day = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })

function Shell({ children }: { children: ReactNode }) {
  return (
    <div className="blog">
      <SiteHeader current="blog" />
      {children}
      <SiteFooter />
    </div>
  )
}

function When({ post }: { post: PostMeta }) {
  return (
    <p className="blog-when">
      <time dateTime={post.date}>{day.format(new Date(`${post.date}T00:00:00Z`))}</time> · {post.minutes} minute read
    </p>
  )
}

function PostList({ items }: { items: PostMeta[] }) {
  return (
    <ul className="blog-list">
      {items.map((post) => (
        <li key={post.slug}>
          <When post={post} />
          <h2>
            <a href={`/blog/${post.slug}/`}>{post.title}</a>
          </h2>
          <p>{post.description}</p>
        </li>
      ))}
    </ul>
  )
}

export function BlogPage() {
  return (
    <Shell>
      <main className="tile-v blog-sheet">
        <div className="blog-column">
          <h1>Blog</h1>
          <p className="blog-lead">Notes on building a lakehouse, and on how other people build theirs. By Gareth, who makes phlo.</p>
          {index.length ? <PostList items={index} /> : <p>There's nothing here yet.</p>}
          {index.length > 0 && (
            <p className="blog-feed">
              <a href="/blog/feed.xml">RSS feed</a>
            </p>
          )}
        </div>
      </main>
    </Shell>
  )
}

export function BlogPostPage({ slug }: { slug: string }) {
  const post = posts.find((p) => p.slug === slug)
  const others = index.filter((p) => p.slug !== slug).slice(0, 3)
  return (
    <Shell>
      <main className="tile-v blog-sheet">
        <div className="blog-column">
          {post ? (
            <article>
              <When post={post} />
              <h1>{post.title}</h1>
              <p className="blog-lead">{post.description}</p>
              <div className="post" dangerouslySetInnerHTML={{ __html: post.html }} />
            </article>
          ) : (
            <h1>There's no post at this address</h1>
          )}
          {others.length > 0 && (
            <section className="blog-more" aria-label="More posts">
              <p className="eyebrow">More posts</p>
              <PostList items={others} />
            </section>
          )}
          <p className="blog-feed">
            <a href="/blog/">All posts</a>
          </p>
        </div>
      </main>
    </Shell>
  )
}
