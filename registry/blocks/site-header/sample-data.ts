/**
 * Made-up links so the block has something to show. Replace this file with your own, or pass your
 * own through the props of SiteHeader.vue.
 */

export interface SiteLink {
  label: string
  href: string
  /** A second line under the link, inside a panel. */
  description?: string
}

export interface SiteNavItem extends Partial<SiteLink> {
  label: string
  /** Links shown in a panel under this item. An item with children has no link of its own. */
  children?: SiteLink[]
}

export interface SiteBrand {
  name: string
  href: string
}

export const sampleBrand: SiteBrand = { name: 'Northwind', href: '#' }

export const sampleNav: SiteNavItem[] = [
  {
    label: 'Product',
    children: [
      { label: 'Deployments', href: '#deployments', description: 'Push to ship, with a preview for every branch.' },
      { label: 'Analytics', href: '#analytics', description: 'Real visits, without cookies or banners.' },
      { label: 'Edge storage', href: '#edge-storage', description: 'Files and data close to every reader.' },
    ],
  },
  {
    label: 'Resources',
    children: [
      { label: 'Documentation', href: '#documentation', description: 'Guides and the full reference.' },
      { label: 'Changelog', href: '#changelog', description: 'What shipped, week by week.' },
    ],
  },
  { label: 'Pricing', href: '#pricing' },
  { label: 'Customers', href: '#customers' },
]
