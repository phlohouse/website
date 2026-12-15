import { createFileRoute } from '@tanstack/react-router'
import { StacksBoard } from '../components/site/pages/Stacks'

export const Route = createFileRoute('/stacks/ideas')({
  head: () => ({
    meta: [
      { title: 'What data conferences talk about | phlo' },
      {
        name: 'description',
        content:
          'Ideas rising and fading in 3,055 data conference talk transcripts, which tools each host talks about, and how often a tool is talked about against how often stacks name it.',
      },
    ],
  }),
  component: () => (
    <div className="site-page">
      <StacksBoard dark view="ideas" />
    </div>
  ),
})
