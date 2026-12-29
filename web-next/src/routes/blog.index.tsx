import { createFileRoute } from '@tanstack/react-router'
import { BlogPage } from '../components/site/pages/Blog'

const title = 'phlo blog'
const description = 'Notes on building a lakehouse, and on how other people build theirs.'

export const Route = createFileRoute('/blog/')({
  head: () => ({
    meta: [
      { title },
      { name: 'description', content: description },
      { property: 'og:title', content: title },
      { property: 'og:description', content: description },
      { property: 'og:type', content: 'website' },
      { property: 'og:url', content: 'https://phlohouse.com/blog/' },
    ],
    links: [
      { rel: 'canonical', href: 'https://phlohouse.com/blog/' },
      { rel: 'alternate', type: 'application/rss+xml', title, href: '/blog/feed.xml' },
    ],
  }),
  component: () => (
    <div className="site-page">
      <BlogPage />
    </div>
  ),
})
