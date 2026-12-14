import { createFileRoute } from '@tanstack/react-router'
import { StacksBoard } from '../components/site/pages/Stacks'

export const Route = createFileRoute('/stacks/charts')({
  head: () => ({
    meta: [
      { title: 'What the data stacks show | phlo' },
      {
        name: 'description',
        content:
          'Central platforms by company size, typical stacks, the most-named tools in each layer, and patterns by region and sector.',
      },
    ],
  }),
  component: () => (
    <div className="site-page">
      <StacksBoard dark view="charts" />
    </div>
  ),
})
