/**
 * A made-up post so the block has something to show. Replace this file with your own, or pass your
 * own through the props of BlogPost.vue. The sample text itself is in BlogPost.vue's default slot.
 */

export interface BlogAuthor {
  name: string
  role?: string
  avatar?: string
  /** A line or two about them, for the box after the post. */
  bio?: string
  href?: string
}

export interface BlogLink {
  title: string
  href: string
  /** A line about it, for posts to read next. */
  description?: string
}

export interface BlogImage {
  src: string
  /** Say what the picture shows. Leave it empty only when it is pure decoration. */
  alt: string
  caption?: string
}

export const sampleBlogPost = {
  category: { title: 'Engineering', href: '#engineering' },
  title: 'How we made rollbacks take one second',
  description: 'Every deploy is kept, so going back should be instant. For a long time it was not. Here is what changed.',
  published: '2026-11-03T09:00:00Z',
  author: {
    name: 'Hana Sato',
    role: 'Engineering manager',
    bio: 'Hana runs the deploys team at Northwind, and has rolled back more releases than she would like to admit.',
    href: '#hana-sato',
  } satisfies BlogAuthor,
  tags: [
    { title: 'Deploys', href: '#deploys' },
    { title: 'Infrastructure', href: '#infrastructure' },
  ] satisfies BlogLink[],
  related: [
    { title: 'Preview links for every branch', href: '#preview-links', description: 'How a preview is built, and why it costs nothing while nobody looks.' },
    { title: 'What we learned from 10,000 deploys a day', href: '#ten-thousand', description: 'The slow parts were never where we expected.' },
  ] satisfies BlogLink[],
}

// A stand-in picture drawn as SVG, so the block needs no image files and no network.
export const sampleBlogCover: BlogImage = {
  src: `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 135"><rect width="320" height="135" fill="#1f2a37"/><g fill="none" stroke-width="6" stroke-linecap="round"><path d="M30 95h80l30-50h60l30 50h60" stroke="#6ea8fe"/><path d="M200 45l-30 50" stroke="#f0b35a" stroke-dasharray="2 12"/></g><circle cx="140" cy="45" r="8" fill="#f0b35a"/></svg>`,
  )}`,
  alt: 'A line climbing to a new release, with a dotted path straight back to the one before',
  caption: 'A rollback is now a pointer move, not a rebuild.',
}
