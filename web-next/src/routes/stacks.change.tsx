import { createFileRoute } from '@tanstack/react-router'
import { StacksBoard } from '../components/site/pages/Stacks'

export const Route = createFileRoute('/stacks/change')({
  head: () => ({
    meta: [
      { title: 'Why data teams change their stack | phlo' },
      {
        name: 'description',
        content:
          'Recorded data platform migrations, the moves conference speakers describe, and the problems they raise.',
      },
    ],
  }),
  component: () => (
    <div className="site-page">
      <StacksBoard dark view="change" />
    </div>
  ),
})
