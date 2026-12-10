import { createFileRoute } from '@tanstack/react-router'
import { HomePage } from '../components/site/pages/Main'

export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: "phlo: the plug-and-play lakehouse for Python" },
      { name: 'description', content: 'Install a package and it plugs in: its services, commands and Observatory panels appear. Swap any piece without touching your pipelines.' },
    ],
  }),
  component: () => (
    <div className="site-page">
      <HomePage />
    </div>
  ),
})
