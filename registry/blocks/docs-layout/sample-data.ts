/**
 * Made-up navigation so the block has something to show. Replace this file with your own, or pass
 * your own through the props of DocsLayout.vue. The sample article itself is in DocsLayout.vue's
 * default slot content.
 */

export interface DocsLink {
  label: string
  href: string
}

export interface DocsSection {
  title: string
  links: DocsLink[]
}

export const sampleDocsNav: DocsSection[] = [
  {
    title: 'Getting started',
    links: [
      { label: 'Introduction', href: '#introduction' },
      { label: 'Install the CLI', href: '#install-the-cli' },
      { label: 'Deploy a site', href: '#deploy-a-site' },
    ],
  },
  {
    title: 'Guides',
    links: [
      { label: 'Custom domains', href: '#custom-domains' },
      { label: 'Environment variables', href: '#environment-variables' },
      { label: 'Preview deployments', href: '#preview-deployments' },
    ],
  },
  {
    title: 'Reference',
    links: [
      { label: 'Configuration file', href: '#configuration-file' },
      { label: 'Command line', href: '#command-line' },
    ],
  },
]
