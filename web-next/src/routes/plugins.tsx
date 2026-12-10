import { createFileRoute } from '@tanstack/react-router'
import { PluginsPage } from '../components/site/pages/Plugins'

export const Route = createFileRoute('/plugins')({
  head: () => ({
    meta: [
      { title: 'phlo plugins' },
      { name: 'description', content: 'Every piece of a phlo lakehouse is a capability that an installed package provides.' },
    ],
  }),
  component: () => (
    <div className="site-page">
      <PluginsPage />
    </div>
  ),
})
