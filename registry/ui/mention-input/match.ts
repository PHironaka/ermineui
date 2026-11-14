import type { MentionItem } from './types'

/**
 * The items whose label contains `query`, ignoring case. Those where it starts a word come
 * first, so "al" finds Alan before Margaret. An item whose id starts with it counts too.
 */
export function matchMentions(items: MentionItem[], query: string): MentionItem[] {
  const q = query.toLocaleLowerCase()
  if (!q) return items
  const starts: MentionItem[] = []
  const inside: MentionItem[] = []
  for (const item of items) {
    const label = item.label.toLocaleLowerCase()
    const index = label.indexOf(q)
    if (index === 0 || (index > 0 && /\s/.test(label[index - 1]!))) starts.push(item)
    else if (index > 0 || item.id.toLocaleLowerCase().startsWith(q)) inside.push(item)
  }
  return [...starts, ...inside]
}
