/** Made-up posts so the block has something to show. Pass your own through the `posts` prop. */

export interface BlogIndexPost {
  title: string
  href: string
  /** A sentence or two under the title. */
  excerpt?: string
  /** When it was published, as an ISO date. Newest posts come first whatever order they are given in. */
  published: string
  category?: string
  author?: { name: string; avatar?: string }
  cover?: { src: string; alt: string }
  /** Minutes to read. */
  minutes?: number
  /** Shown large at the top of the first page. Only the newest featured post is. */
  featured?: boolean
}

// Stand-in pictures drawn as SVG, so the block needs no image files and no network.
const cover = (background: string, a: string, b: string, shape: number) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180"><rect width="320" height="180" fill="${background}"/>${
      [
        `<circle cx="110" cy="100" r="54" fill="${a}"/><rect x="170" y="40" width="90" height="90" rx="12" fill="${b}"/>`,
        `<path d="M0 140 L80 70 L150 120 L230 40 L320 110 V180 H0Z" fill="${a}"/><circle cx="250" cy="45" r="18" fill="${b}"/>`,
        `<g fill="${a}"><rect x="40" y="50" width="40" height="90" rx="6"/><rect x="100" y="30" width="40" height="110" rx="6"/><rect x="160" y="80" width="40" height="60" rx="6"/></g><rect x="220" y="20" width="40" height="120" rx="6" fill="${b}"/>`,
      ][shape % 3]
    }</svg>`,
  )}`

export const sampleBlogIndexPosts: BlogIndexPost[] = [
  { title: 'How we made rollbacks take one second', href: '#rollbacks', excerpt: 'Every deploy is kept, so going back should be instant. For a long time it was not. Here is what changed.', published: '2026-11-03T09:00:00Z', category: 'Engineering', author: { name: 'Hana Sato' }, minutes: 7, featured: true, cover: { src: cover('#1f2a37', '#6ea8fe', '#f0b35a', 1), alt: 'A line climbing to a release, with a dotted path back' } },
  { title: 'Preview links for every branch', href: '#preview-links', excerpt: 'How a preview is built, and why it costs nothing while nobody looks.', published: '2026-10-21T09:00:00Z', category: 'Engineering', author: { name: 'Malik Osei' }, minutes: 5, cover: { src: cover('#e8f0fe', '#2a78d6', '#1baf7a', 0), alt: 'A circle and a square side by side' } },
  { title: 'Pricing that scales down, too', href: '#pricing', excerpt: 'Our new plans cost less when a project goes quiet. Here is the thinking behind them.', published: '2026-10-14T09:00:00Z', category: 'Company', author: { name: 'Ada Brennan' }, minutes: 4, cover: { src: cover('#fdf1e7', '#eb6834', '#1c1917', 2), alt: 'Bars of different heights' } },
  { title: 'What we learned from 10,000 deploys a day', href: '#ten-thousand', excerpt: 'The slow parts were never where we expected.', published: '2026-09-30T09:00:00Z', category: 'Engineering', author: { name: 'Hana Sato' }, minutes: 9, cover: { src: cover('#102a1e', '#1baf7a', '#eda100', 2), alt: 'Bars rising to the right' } },
  { title: 'Fernhill Coffee moved 40 sites in a weekend', href: '#fernhill', excerpt: 'A small team, a big migration and a lot of cold brew.', published: '2026-09-16T09:00:00Z', category: 'Customers', author: { name: 'Priya Raman' }, minutes: 6, cover: { src: cover('#f3efe7', '#b45309', '#1c1917', 1), alt: 'Hills under a dark sun' } },
  { title: 'Image resizing, now at the edge', href: '#images', excerpt: 'Pictures are cut to size close to whoever asks for them, and cached there.', published: '2026-09-02T09:00:00Z', category: 'Product', author: { name: 'Malik Osei' }, minutes: 3, cover: { src: cover('#ede9fe', '#4a3aa7', '#e87ba4', 0), alt: 'A circle and a square' } },
  { title: 'Our first design partner programme', href: '#partners', excerpt: 'Twelve agencies, six months, and a long list of things we changed because of them.', published: '2026-08-19T09:00:00Z', category: 'Company', author: { name: 'Ada Brennan' }, minutes: 5, cover: { src: cover('#fef3c7', '#eda100', '#2a78d6', 1), alt: 'Hills and a blue sun' } },
  { title: 'Logs you can search while they stream', href: '#logs', excerpt: 'The new log viewer keeps up with a busy build and still finds the one line you need.', published: '2026-08-05T09:00:00Z', category: 'Product', author: { name: 'Hana Sato' }, minutes: 4, cover: { src: cover('#111827', '#9085e9', '#3987e5', 2), alt: 'Bars in purple and blue' } },
  { title: 'Moving a newsroom without stopping the news', href: '#newsroom', excerpt: 'How The Daily Harbour switched hosts during an election week.', published: '2026-07-22T09:00:00Z', category: 'Customers', author: { name: 'Priya Raman' }, minutes: 8, cover: { src: cover('#fee2e2', '#e34948', '#1c1917', 0), alt: 'A red circle and a dark square' } },
]
