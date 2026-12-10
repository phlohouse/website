import { createFileRoute } from '@tanstack/react-router'
import { GetStartedPage } from '../components/site/pages/GetStarted'

export const Route = createFileRoute('/get-started')({
  head: () => ({
    meta: [
      { title: 'Get started with phlo' },
      { name: 'description', content: 'Install the CLI, pick a template, and let phlo generate and start the stack.' },
    ],
  }),
  component: () => (
    <div className="site-page">
      <GetStartedPage />
    </div>
  ),
})
