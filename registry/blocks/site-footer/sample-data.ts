/**
 * Made-up links so the block has something to show. Replace this file with your own, or pass your
 * own through the props of SiteFooter.vue.
 */

export interface FooterLink {
  label: string
  href: string
}

export interface FooterColumn {
  /** The column's heading, which also names its list of links. */
  title: string
  links: FooterLink[]
}

export interface FooterBrand {
  name: string
  href: string
  /** A line under the name: what the company does. */
  tagline?: string
}

export const sampleFooterBrand: FooterBrand = {
  name: 'Northwind',
  href: '#',
  tagline: 'Hosting for small teams who would rather be building.',
}

export const sampleFooterColumns: FooterColumn[] = [
  {
    title: 'Product',
    links: [
      { label: 'Deployments', href: '#deployments' },
      { label: 'Analytics', href: '#analytics' },
      { label: 'Edge storage', href: '#edge-storage' },
      { label: 'Pricing', href: '#pricing' },
    ],
  },
  {
    title: 'Resources',
    links: [
      { label: 'Documentation', href: '#documentation' },
      { label: 'Changelog', href: '#changelog' },
      { label: 'Status', href: '#status' },
    ],
  },
  {
    title: 'Company',
    links: [
      { label: 'About', href: '#about' },
      { label: 'Careers', href: '#careers' },
      { label: 'Contact', href: '#contact' },
    ],
  },
]

export const sampleFooterSocial: FooterLink[] = [
  { label: 'GitHub', href: '#github' },
  { label: 'Mastodon', href: '#mastodon' },
  { label: 'RSS', href: '#rss' },
]

export const sampleFooterLegal: FooterLink[] = [
  { label: 'Privacy', href: '#privacy' },
  { label: 'Terms', href: '#terms' },
]
