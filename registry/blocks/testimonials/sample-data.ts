/**
 * Made-up quotes so the block has something to show. Use real ones, with permission, from real
 * people: replace this file, or pass your own through the props of Testimonials.vue.
 */

export interface Testimonial {
  quote: string
  name: string
  /** Their job and company, or where they are from. */
  role?: string
  /** A picture of them. Their initials are shown without one. */
  avatar?: string
}

export const sampleTestimonialIntro = {
  eyebrow: 'Customers',
  title: 'Teams that stopped worrying about servers',
}

export const sampleTestimonials: Testimonial[] = [
  {
    quote: 'We moved four sites over in an afternoon. The preview links alone changed how we review work: the client sees it before we merge, not after.',
    name: 'Imani Okafor',
    role: 'Lead developer, Ferngrove Studio',
  },
  { quote: 'Our bill went down and our pages got faster. I did not think I would get both.', name: 'Tomás Reyes', role: 'Founder, Little Kiln' },
  { quote: 'Rolling back a bad release used to be an evening. Now it is a button, and nobody panics.', name: 'Hana Sato', role: 'Engineering manager, Tidewater' },
  { quote: 'The analytics answer the questions we actually have, and we deleted our cookie banner.', name: 'Ruth Abara', role: 'Marketing, Oakline Books' },
]
