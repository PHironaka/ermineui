export interface TocItem {
  /** The id of the heading the link goes to. */
  id: string
  text: string
  /** Heading level: 2 for an h2, 3 for an h3. Deeper levels are indented further. */
  level: number
}
