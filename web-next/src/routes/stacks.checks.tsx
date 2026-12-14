import { createFileRoute } from '@tanstack/react-router'
import { StacksBoard } from '../components/site/pages/Stacks'

export const Route = createFileRoute('/stacks/checks')({
  head: () => ({
    meta: [
      { title: 'Data stacks checked against other sources | phlo' },
      {
        name: 'description',
        content:
          'Stack claims checked against companies\' own job ads, Hacker News hiring posts, Stack Overflow surveys and recorded migrations.',
      },
    ],
  }),
  component: () => (
    <div className="site-page">
      <StacksBoard dark view="checks" />
    </div>
  ),
})
