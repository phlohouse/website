import { defineConfig } from 'vite'
import { tanstackStart } from '@tanstack/react-start/plugin/vite'
import viteReact from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { blog, publishedPosts } from './blog-plugin'

export default defineConfig({
  server: {
    port: 3000,
  },
  plugins: [
    blog(),
    // Prerender the marketing landing page at build time.
    tanstackStart({
      prerender: {
        enabled: true,
        crawlLinks: false,
      },
      // Pages whose address holds a name have to be listed.
      pages: publishedPosts().map((post) => ({ path: `/blog/${post.slug}` })),
    }),
    // React's Vite plugin must come AFTER Start's plugin.
    viteReact(),
    tailwindcss(),
  ],
})
