export interface MentionItem {
  /** Unique among the suggestions. */
  id: string
  /** The name shown and, by default, put into the text after the trigger. */
  label: string
  /** A second line under the name, e.g. a role or an email address. */
  description?: string
}
