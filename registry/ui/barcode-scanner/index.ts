/** Barcode scanner — reads QR codes and product barcodes with the device's camera, or from a photo, using the browser's own BarcodeDetector. The camera opens only when asked; a field to type the code is always there, and stands alone where there is no camera or detector. */
export { default as BarcodeScanner } from './BarcodeScanner.vue'
export { defaultFormats, isValidGtin } from './codes'
export type { ScanResult } from './codes'
