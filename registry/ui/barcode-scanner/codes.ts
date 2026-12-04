/** What a scan found: the text in the code and what kind of code it was, such as 'qr_code' or 'ean_13'. */
export interface ScanResult {
  value: string
  format: string
}

/** The kinds of code the scanner looks for by default: QR codes and the barcodes on products and parcels. */
export const defaultFormats = ['qr_code', 'ean_13', 'ean_8', 'upc_a', 'upc_e', 'code_128', 'code_39', 'data_matrix']

/**
 * Whether a product number (EAN-8, UPC-A, EAN-13 or GTIN-14) has the right check digit, so a typed
 * number with one digit wrong or two swapped is caught before it is looked up. Spaces and dashes are ignored.
 */
export function isValidGtin(code: string): boolean {
  const digits = code.replace(/[\s-]/g, '')
  if (!/^(\d{8}|\d{12}|\d{13}|\d{14})$/.test(digits)) return false
  const body = digits.slice(0, -1)
  let sum = 0
  for (let index = 0; index < body.length; index++) {
    // From the right, digits are weighted 3, 1, 3, 1…
    sum += Number(body[body.length - 1 - index]) * (index % 2 === 0 ? 3 : 1)
  }
  return (10 - (sum % 10)) % 10 === Number(digits[digits.length - 1])
}
