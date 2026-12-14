import { createFileRoute } from '@tanstack/react-router'
import { StacksBoard } from '../components/site/pages/Stacks'

export const Route = createFileRoute('/stacks/')({
  head: () => ({
    meta: [
      { title: 'Data stacks around the world | phlo' },
      {
        name: 'description',
        content:
          'How hundreds of companies and research organisations build their data stacks: platforms, storage, ingestion and transformation, with the evidence for each.',
      },
    ],
  }),
  component: () => (
    <div className="site-page">
      <StacksBoard dark view="overview" />
    </div>
  ),
})
