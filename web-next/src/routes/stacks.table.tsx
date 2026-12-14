import { createFileRoute } from '@tanstack/react-router'
import { StacksBoard } from '../components/site/pages/Stacks'

export const Route = createFileRoute('/stacks/table')({
  head: () => ({
    meta: [
      { title: 'The table: data stacks of 3,251 organisations | phlo' },
      {
        name: 'description',
        content:
          'Every organisation\'s data stack, with its central platform, storage, ingestion, transformation and the sources for each.',
      },
    ],
  }),
  component: () => (
    <div className="site-page">
      <StacksBoard dark view="table" />
    </div>
  ),
})
