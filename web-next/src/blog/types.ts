export type PostMeta = {
  slug: string
  title: string
  description: string
  /** YYYY-MM-DD */
  date: string
  minutes: number
}

export type Post = PostMeta & { html: string }
