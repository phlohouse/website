import { createFileRoute, notFound } from '@tanstack/react-router'
import index from 'virtual:blog-index'
import { BlogPostPage } from '../components/site/pages/Blog'

export const Route = createFileRoute('/blog/$slug')({
  loader: ({ params }) => {
    const post = index.find((p) => p.slug === params.slug)
    if (!post) throw notFound()
    return post
  },
  head: ({ loaderData: post }) => {
    if (!post) return {}
    const url = `https://phlohouse.com/blog/${post.slug}/`
    const image = `https://phlohouse.com/blog/images/${post.slug}.png`
    return {
      meta: [
        { title: `${post.title} | phlo` },
        { name: 'description', content: post.description },
        { property: 'og:title', content: post.title },
        { property: 'og:description', content: post.description },
        { property: 'og:type', content: 'article' },
        { property: 'og:url', content: url },
        { property: 'og:site_name', content: 'phlo' },
        { property: 'og:image', content: image },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: post.title },
        { property: 'article:published_time', content: post.date },
        { name: 'twitter:card', content: 'summary_large_image' },
        { name: 'twitter:title', content: post.title },
        { name: 'twitter:description', content: post.description },
        { name: 'twitter:image', content: image },
      ],
      links: [
        { rel: 'canonical', href: url },
        { rel: 'alternate', type: 'application/rss+xml', title: 'phlo blog', href: '/blog/feed.xml' },
      ],
    }
  },
  component: Page,
  notFoundComponent: () => (
    <div className="site-page">
      <BlogPostPage slug="" />
    </div>
  ),
})

function Page() {
  const { slug } = Route.useParams()
  return (
    <div className="site-page">
      <BlogPostPage slug={slug} />
    </div>
  )
}
