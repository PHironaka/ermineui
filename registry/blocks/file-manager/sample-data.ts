import type { FileItem } from './files'

/** Made-up files so the block has something to show. Pass your own through `v-model:items`. */
const at = (day: number, hour = 10) => new Date(Date.UTC(2026, 10, day, hour, 15)).toISOString()

export const sampleFiles: FileItem[] = [
  { id: 'f-brand', name: 'Brand', parent: null, kind: 'folder', modified: at(28) },
  { id: 'f-logos', name: 'Logos', parent: 'f-brand', kind: 'folder', modified: at(20) },
  { id: 'logo-svg', name: 'northwind-logo.svg', parent: 'f-logos', kind: 'file', size: 4_812, modified: at(20) },
  { id: 'logo-png', name: 'northwind-logo@2x.png', parent: 'f-logos', kind: 'file', size: 88_320, modified: at(20, 11) },
  { id: 'guide', name: 'Brand guidelines.pdf', parent: 'f-brand', kind: 'file', size: 6_204_118, modified: at(28) },
  { id: 'palette', name: 'Palette.ase', parent: 'f-brand', kind: 'file', size: 2_310, modified: at(12) },
  { id: 'f-clients', name: 'Clients', parent: null, kind: 'folder', modified: at(30) },
  { id: 'f-fernhill', name: 'Fernhill Coffee', parent: 'f-clients', kind: 'folder', modified: at(30) },
  { id: 'brief', name: 'Project brief v3.docx', parent: 'f-fernhill', kind: 'file', size: 184_002, modified: at(30, 9) },
  { id: 'brief2', name: 'Project brief v10.docx', parent: 'f-fernhill', kind: 'file', size: 191_204, modified: at(30, 16) },
  { id: 'estimate', name: 'Estimate.xlsx', parent: 'f-fernhill', kind: 'file', size: 38_406, modified: at(25) },
  { id: 'moodboard', name: 'Moodboard.png', parent: 'f-fernhill', kind: 'file', size: 3_840_221, modified: at(22) },
  { id: 'f-harbour', name: 'The Daily Harbour', parent: 'f-clients', kind: 'folder', modified: at(14) },
  { id: 'contract', name: 'Contract signed.pdf', parent: 'f-harbour', kind: 'file', size: 412_880, modified: at(14) },
  { id: 'f-finance', name: 'Finance', parent: null, kind: 'folder', modified: at(29) },
  { id: 'q3', name: 'Q3 report.xlsx', parent: 'f-finance', kind: 'file', size: 92_160, modified: at(3) },
  { id: 'invoices', name: 'Invoices 2026.zip', parent: 'f-finance', kind: 'file', size: 12_582_912, modified: at(29) },
  { id: 'readme', name: 'Read me first.md', parent: null, kind: 'file', size: 1_204, modified: at(2) },
  { id: 'demo', name: 'Showreel.mp4', parent: null, kind: 'file', size: 148_897_792, modified: at(18) },
]
