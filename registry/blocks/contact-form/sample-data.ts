/**
 * Made-up details so the block has something to show. Replace this file with your own, or pass
 * your own through the props of ContactForm.vue.
 */

export interface ContactDetail {
  /** What this is: "Email", "Phone", "Office". */
  label: string
  value: string
  /** A mailto:, tel: or map link. */
  href?: string
}

// A type, not an interface, so it can be checked as a plain record of fields.
export type ContactMessage = {
  name: string
  email: string
  /** Empty when no topics are offered. */
  topic: string
  message: string
}

export const sampleContactTopics = ['Sales', 'Support', 'Billing', 'Press', 'Something else']

export const sampleContactDetails: ContactDetail[] = [
  { label: 'Email', value: 'hello@northwind.example', href: 'mailto:hello@northwind.example' },
  { label: 'Phone', value: '+1 (555) 010-0199', href: 'tel:+15550100199' },
  { label: 'Office', value: '210 Harbor Street, Portland, OR 97204' },
]
