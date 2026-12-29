declare module 'virtual:blog-index' {
  const index: import('./types').PostMeta[]
  export default index
}

declare module 'virtual:blog-posts' {
  const posts: import('./types').Post[]
  export default posts
}
