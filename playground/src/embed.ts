/**
 * Set when the playground is shown inside a page of the website (`/playground/?embed=<demo name>`): only that
 * demo is drawn, without the page around it, and the page it sits in is told how tall it is.
 */
export const embedded = typeof location === 'undefined' ? null : new URLSearchParams(location.search).get('embed')
