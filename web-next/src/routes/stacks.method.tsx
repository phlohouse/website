import { createFileRoute } from '@tanstack/react-router'
import { StacksBoard } from '../components/site/pages/Stacks'

export const Route = createFileRoute('/stacks/method')({
  head: () => ({
    meta: [
      { title: 'Data stacks research: sources and method | phlo' },
      {
        name: 'description',
        content:
          'How the data stacks research was gathered, what counts as evidence and the limits of the data.',
      },
    ],
  }),
  component: () => (
    <div className="site-page">
      <StacksBoard dark view="method" />
    </div>
  ),
})
