import { createFileRoute } from '@tanstack/react-router'
import { StacksBoard } from '../components/site/pages/Stacks'

export const Route = createFileRoute('/stacks/tools')({
  head: () => ({
    meta: [
      { title: 'Data stack tools and trends | phlo' },
      {
        name: 'description',
        content:
          'The tools named in each layer of the data stack, the typical stack at each company size, and how hiring and developer use have moved since 2018.',
      },
    ],
  }),
  component: () => (
    <div className="site-page">
      <StacksBoard dark view="tools" />
    </div>
  ),
})
