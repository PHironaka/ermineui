/**
 * Made-up mail so the block has something to show. Replace this file with your own, or pass your
 * own through the props of Inbox.vue.
 */

export interface MailMessage {
  id: string
  /** Who sent it. */
  from: string
  /** Their address, shown when the message is open. */
  email?: string
  subject: string
  /** The whole message as plain text. A blank line starts a new paragraph. */
  body: string
  /** When it arrived, already written out the way it should read: "09:41", "Yesterday", "3 Nov". */
  date: string
  /** The same moment as an ISO date, for machines. */
  datetime?: string
  unread?: boolean
}

export const sampleMail: MailMessage[] = [
  {
    id: 'm1',
    from: 'Imani Okafor',
    email: 'imani@ferngrove.example',
    subject: 'Preview for the spring launch',
    body: 'Hi both,\n\nThe preview for the spring pages is up. The hero video is still the placeholder, so please ignore that for now.\n\nCould you look at the pricing section before Thursday? Anything you spot, leave a comment on the preview itself.\n\nThanks,\nImani',
    date: '09:41',
    datetime: '2026-11-14T09:41',
    unread: true,
  },
  {
    id: 'm2',
    from: 'Northwind Billing',
    email: 'billing@northwind.example',
    subject: 'Your receipt for November',
    body: 'Thanks for your payment of $48.00 for the Team plan, November 2026.\n\nThe invoice is attached to your billing page, where you can also change the card on file.',
    date: '08:02',
    datetime: '2026-11-14T08:02',
    unread: true,
  },
  {
    id: 'm3',
    from: 'Tomás Reyes',
    email: 'tomas@littlekiln.example',
    subject: 'Re: moving the shop over',
    body: 'All four sites are across, and the old server is switched off.\n\nThe only thing left is the redirect from the old blog addresses. I have put the list in the repository under redirects.txt.',
    date: 'Yesterday',
    datetime: '2026-11-13T16:20',
  },
  {
    id: 'm4',
    from: 'Hana Sato',
    email: 'hana@tidewater.example',
    subject: 'Rollback this morning',
    body: 'We rolled back release 412 at 7:10 after the checkout errors started. Everything has been fine since.\n\nWrite-up to follow; the short version is a missing environment variable in the new region.',
    date: '12 Nov',
    datetime: '2026-11-12T07:30',
  },
  {
    id: 'm5',
    from: 'Ruth Abara',
    email: 'ruth@oakline.example',
    subject: 'Numbers for the autumn campaign',
    body: 'Visits are up 38% on last autumn, and most of the new readers came from the newsletter.\n\nI will bring the full breakdown on Monday.',
    date: '10 Nov',
    datetime: '2026-11-10T11:05',
  },
]
