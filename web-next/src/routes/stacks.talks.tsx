import { createFileRoute } from '@tanstack/react-router'
import { StacksBoard } from '../components/site/pages/Stacks'

export const Route = createFileRoute('/stacks/talks')({
  head: () => ({
    meta: [
      { title: 'Data stacks in conference talks | phlo' },
      {
        name: 'description',
        content:
          'What 3,055 data conference talk transcripts show: who hosts the events, the platform moves speakers describe and the problems they raise.',
      },
    ],
  }),
  component: () => (
    <div className="site-page">
      <StacksBoard dark view="talks" />
    </div>
  ),
})
