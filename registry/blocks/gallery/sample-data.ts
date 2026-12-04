/** Made-up sites so the block has something to show. Pass your own through the `items` prop. */

export interface GalleryItem {
  id: string
  title: string
  /** The site itself, for "Visit site". */
  href: string
  /** Who made it. */
  by?: string
  tags?: string[]
  /** A screenshot, cropped like a browser window (1440×900 by default). Preferred: it loads fast and always works. */
  image?: string
  /** The page to draw live instead of a screenshot. Sites that refuse to be framed stay blank. */
  src?: string
  /** What the screenshot shows, read in place of the picture. Defaults to "<title>, home page". */
  alt?: string
}

// Stand-in screenshots drawn as SVG at 1440×900, so the block needs no image files and no network.
const shot = (background: string, ink: string, accent: string, layout: number, words: string) =>
  `data:image/svg+xml,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1440 900"><rect width="1440" height="900" fill="${background}"/><rect x="80" y="48" width="120" height="18" rx="4" fill="${ink}"/><rect x="1060" y="48" width="300" height="18" rx="4" fill="${ink}" opacity=".35"/>${
      [
        `<text x="80" y="330" font-family="Georgia, serif" font-size="128" fill="${ink}">${words}</text><rect x="80" y="420" width="1280" height="420" fill="${accent}"/>`,
        `<rect x="80" y="140" width="620" height="700" fill="${accent}"/><text x="760" y="300" font-family="Helvetica, Arial, sans-serif" font-weight="700" font-size="88" fill="${ink}">${words}</text><rect x="760" y="360" width="480" height="16" rx="4" fill="${ink}" opacity=".4"/><rect x="760" y="392" width="400" height="16" rx="4" fill="${ink}" opacity=".4"/>`,
        `<text x="720" y="380" text-anchor="middle" font-family="Helvetica, Arial, sans-serif" font-weight="800" font-size="160" fill="${ink}">${words}</text><circle cx="720" cy="640" r="150" fill="${accent}"/>`,
      ][layout % 3]
    }</svg>`,
  )}`

export const sampleGallery: GalleryItem[] = [
  { id: 'quiet-rooms', title: 'Quiet Rooms', by: 'Studio Hale', href: 'https://example.com/quiet-rooms', tags: ['Architecture', 'Serif'], image: shot('#f3efe7', '#1c1917', '#b45309', 0, 'Quiet rooms') },
  { id: 'fernhill', title: 'Fernhill Coffee', by: 'Northwind', href: 'https://example.com/fernhill', tags: ['Food & drink', 'Shop'], image: shot('#102a1e', '#f5f5f4', '#1baf7a', 1, 'Slow roast') },
  { id: 'orbit', title: 'Orbit Analytics', by: 'Lumen & Co', href: 'https://example.com/orbit', tags: ['Software', 'Dark'], image: shot('#0b1020', '#e0e7ff', '#4a3aa7', 2, 'ORBIT') },
  { id: 'harbour', title: 'The Daily Harbour', by: 'Northwind', href: 'https://example.com/harbour', tags: ['Editorial', 'Serif'], image: shot('#ffffff', '#111827', '#e34948', 0, 'The Harbour') },
  { id: 'pine', title: 'Pine & Field', by: 'Studio Hale', href: 'https://example.com/pine', tags: ['Shop', 'Outdoors'], image: shot('#ecfccb', '#1a2e05', '#4d7c0f', 1, 'Made to last') },
  { id: 'signal', title: 'Signal Festival', by: 'Kite', href: 'https://example.com/signal', tags: ['Events', 'Dark'], image: shot('#18181b', '#fde68a', '#eb6834', 2, 'SIGNAL') },
  { id: 'atelier', title: 'Atelier Moss', by: 'Kite', href: 'https://example.com/atelier', tags: ['Fashion', 'Serif'], image: shot('#fdf2f8', '#3f0d24', '#e87ba4', 0, 'Atelier') },
  { id: 'brightline', title: 'Brightline Rail', by: 'Lumen & Co', href: 'https://example.com/brightline', tags: ['Travel', 'Software'], image: shot('#eff6ff', '#0c1a3a', '#2a78d6', 1, 'Go further') },
]
