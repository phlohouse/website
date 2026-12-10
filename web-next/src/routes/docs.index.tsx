import { createFileRoute } from '@tanstack/react-router'
import { DocsPage } from '../components/site/pages/Docs'

export const Route = createFileRoute('/docs/')({
  head: () => ({
    meta: [
      { title: 'phlo docs' },
      { name: 'description', content: 'Guides, concepts and reference for phlo.' },
    ],
  }),
  component: () => (
    <div className="site-page">
      <DocsPage />
    </div>
  ),
})
