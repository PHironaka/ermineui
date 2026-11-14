/**
 * Made-up questions so the block has something to show. Replace this file with your own, or pass
 * your own through the props of Faq.vue.
 */

export interface FaqItem {
  question: string
  /** Plain text. Use the `answer` slot for links or more than one paragraph. */
  answer: string
}

export interface FaqContact {
  /** The sentence before the link, e.g. "Still stuck?" */
  text: string
  label: string
  href: string
}

export const sampleFaqIntro = {
  title: 'Questions, answered',
  description: 'The things people ask before they sign up. Anything else, write to us and a person will reply.',
}

export const sampleFaqItems: FaqItem[] = [
  { question: 'Is there a free plan?', answer: 'Yes. One project, a custom domain and 100 GB of traffic a month, free for as long as you like. No card is needed to start.' },
  { question: 'Can I move an existing site over?', answer: 'Connect the repository and we build it as it is. Most sites need no changes; the guide covers the few settings that sometimes do.' },
  { question: 'What happens if I go over my plan?', answer: 'Nothing goes down. We email you at 80% and again at 100%, and you can upgrade or wait for the next month.' },
  { question: 'Where is my data stored?', answer: 'Builds and files are kept in the EU or the US, whichever you choose when you create the project. Pages are cached close to readers everywhere.' },
  { question: 'Can I cancel at any time?', answer: 'Yes, from the billing page. You keep the paid features until the end of the month you have paid for.' },
]

export const sampleFaqContact: FaqContact = { text: 'Still have a question?', label: 'Write to us', href: '#contact' }
