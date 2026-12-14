import { createFileRoute } from '@tanstack/react-router'
import { StacksBoard } from '../components/site/pages/Stacks'

export const Route = createFileRoute('/stacks/charts')({
  head: () => ({
    meta: [
      { title: 'Data stacks research | phlo' },
      {
        name: 'description',
        content:
          'Data stacks research.',
      },
    ],
  }),
  component: () => (
    <div className="site-page">
      <StacksBoard dark view="charts" />
    </div>
  ),
})
