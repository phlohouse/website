import posts from 'virtual:blog-index'

const LINKS: Array<[string, string]> = [
  ['Home', '/'],
  ['Get started', '/get-started'],
  ['Plugins', '/plugins'],
  ['Observatory', '/observatory'],
  ['Examples', '/examples'],
  ['Stacks', '/stacks'],
  ...(posts.length ? [['Blog', '/blog/'] as [string, string]] : []),
  ['Docs', '/docs'],
  ['GitHub', 'https://github.com/phlohouse/phlo'],
  ['phlo-transform', 'https://github.com/phlohouse/phlo-transform'],
  ['phlo-observe', 'https://github.com/phlohouse/phlo-observe'],
  ['stencil', 'https://github.com/phlohouse/stencil'],
]

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <span className="site-footer-name">phlo</span>
      <span className="site-footer-rule" />
      {LINKS.map(([label, href]) => (
        <a key={label} href={href}>
          {label}
        </a>
      ))}
      <span>AGPL-3.0-or-later</span>
    </footer>
  )
}
