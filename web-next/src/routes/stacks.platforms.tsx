import { createFileRoute } from '@tanstack/react-router'
import { StacksBoard } from '../components/site/pages/Stacks'

export const Route = createFileRoute('/stacks/platforms')({
  head: () => ({
    meta: [
      { title: 'Data platforms by company size, region and sector | phlo' },
      {
        name: 'description',
        content:
          'Which central data platform organisations build on, by company size, region and sector, checked against the Stack Overflow developer survey.',
      },
    ],
  }),
  component: () => (
    <div className="site-page">
      <StacksBoard dark view="platforms" />
    </div>
  ),
})
