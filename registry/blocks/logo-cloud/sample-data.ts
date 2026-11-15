export interface Logo {
  /** The company's name: the alt text of the image, or the text shown without one. */
  name: string
  /** An image, ideally an SVG that uses `currentColor`. */
  src?: string
  href?: string
}

export const sampleLogos: Logo[] = [{ name: 'Contoso' }, { name: 'Fabrikam' }, { name: 'Tailspin' }, { name: 'Litware' }, { name: 'Adatum' }, { name: 'Wingtip' }]
