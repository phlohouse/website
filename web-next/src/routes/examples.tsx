import { createFileRoute } from '@tanstack/react-router'
import { ExamplesPage } from '../components/site/pages/Examples'

export const Route = createFileRoute('/examples')({
  head: () => ({
    meta: [
      { title: 'phlo example lakehouses' },
      { name: 'description', content: 'Complete example lakehouses you can run locally.' },
    ],
  }),
  component: () => (
    <div className="site-page">
      <ExamplesPage />
    </div>
  ),
})
