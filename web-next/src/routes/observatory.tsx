import { createFileRoute } from '@tanstack/react-router'
import { ObservatoryPage } from '../components/site/pages/Observatory'

export const Route = createFileRoute('/observatory')({
  head: () => ({
    meta: [
      { title: 'phlo Observatory' },
      { name: 'description', content: 'The web UI for a phlo lakehouse, built from the packages you install.' },
    ],
  }),
  component: () => (
    <div className="site-page">
      <ObservatoryPage />
    </div>
  ),
})
