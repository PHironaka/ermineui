/**
 * Made-up conversations so the block has something to show. Replace this file with your own, or
 * pass your own through the props of ChatApp.vue.
 */

export interface ChatAppMessage {
  id: string
  text: string
  /** The reader's own message. */
  mine?: boolean
  /** Who wrote it, in a group conversation. Leave out in a one-to-one. */
  author?: string
  /** When it was sent, written out the way it should read: "14:20". */
  time?: string
  status?: 'sending' | 'sent' | 'read' | 'failed'
}

export interface ChatConversation {
  id: string
  name: string
  /** A picture for the conversation. Initials are shown without one. */
  avatar?: string
  messages: ChatAppMessage[]
  /** How many messages the reader has not seen. */
  unread?: number
}

export const sampleConversations: ChatConversation[] = [
  {
    id: 'c1',
    name: 'Imani Okafor',
    unread: 2,
    messages: [
      { id: 'c1-1', text: 'Morning! Did the preview link work for you?', time: '09:12' },
      { id: 'c1-2', text: 'Yes, looks great. One thing: the pricing cards jump on a phone.', mine: true, time: '09:20', status: 'read' },
      { id: 'c1-3', text: 'Good catch, fixing it now.', time: '09:31' },
      { id: 'c1-4', text: 'Pushed. Should be on the same link in a minute.', time: '09:40' },
    ],
  },
  {
    id: 'c2',
    name: 'Launch team',
    unread: 0,
    messages: [
      { id: 'c2-1', author: 'Hana Sato', text: 'Release is tagged. Going out at 14:00 unless anyone shouts.', time: 'Yesterday' },
      { id: 'c2-2', author: 'Tomás Reyes', text: 'Redirects are in, all green on my side.', time: 'Yesterday' },
      { id: 'c2-3', text: 'Ship it 🚀', mine: true, time: 'Yesterday', status: 'read' },
    ],
  },
  {
    id: 'c3',
    name: 'Ruth Abara',
    unread: 0,
    messages: [{ id: 'c3-1', text: 'Can we move Monday’s call to 11?', time: 'Tue' }],
  },
]
