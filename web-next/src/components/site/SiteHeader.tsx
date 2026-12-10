import { Badge } from './ui'

const ITEMS = [
  ['start', 'Get started', '/get-started'],
  ['plugins', 'Plugins', '/plugins'],
  ['observatory', 'Observatory', '/observatory'],
  ['examples', 'Examples', '/examples'],
  ['stacks', 'Stacks', '/stacks'],
  ['docs', 'Docs', '/docs'],
] as const

export function SiteHeader({ current = 'home' }: { current?: string }) {
  return (
    <header className="site-header">
      <a href="/" className="site-brand" aria-label="phlo home">
        <img src="/site/phlo-mark.svg" alt="" width={24} height={24} />
        <span>phlo</span>
      </a>
      <nav className="navlinks site-nav" aria-label="Main">
        {ITEMS.map(([id, label, href]) => (
          <a key={id} href={href} aria-current={id === current ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
      <div className="site-header-end">
        <Badge variant="warn">Alpha</Badge>
        <a href="https://github.com/phlohouse/phlo" className="site-gh">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.4 5.4 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4" />
            <path d="M9 18c-4.51 2-5-2-7-2" />
          </svg>
          GitHub
        </a>
      </div>
      <nav className="site-nav-mobile" aria-label="Main (small screens)">
        {ITEMS.map(([id, label, href]) => (
          <a key={id} href={href} aria-current={id === current ? 'page' : undefined}>
            {label}
          </a>
        ))}
      </nav>
    </header>
  )
}
