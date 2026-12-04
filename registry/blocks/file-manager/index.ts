/** File manager — folders in a tree beside the open folder's contents, with a breadcrumb, a search, sorting and selection; make folders, upload, rename, move (from a picker, or by dragging onto a folder) and delete after a confirmation. The data is a flat list you own. */
export { default as FileManager } from './FileManager.vue'
export { childrenOf, fileKind, folderTree, formatSize, freeName, nameProblem, pathTo, sizeOf, withDescendants } from './files'
export type { FileItem } from './files'
export { sampleFiles } from './sample-data'
