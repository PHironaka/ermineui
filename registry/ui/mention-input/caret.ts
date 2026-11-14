// Everything that changes where text wraps or how big it is.
const COPIED = [
  'boxSizing',
  'width',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'borderTopWidth',
  'borderRightWidth',
  'borderBottomWidth',
  'borderLeftWidth',
  'borderStyle',
  'fontFamily',
  'fontSize',
  'fontStyle',
  'fontVariant',
  'fontWeight',
  'fontStretch',
  'letterSpacing',
  'lineHeight',
  'tabSize',
  'textIndent',
  'textTransform',
  'wordSpacing',
  'direction',
] as const

/**
 * Where the character at `index` sits inside a textarea, in pixels from its top-left corner,
 * allowing for how far it has scrolled. A textarea does not say, so the text up to that point is
 * laid out in an invisible copy styled the same way and measured there.
 */
export function caretPosition(textarea: HTMLTextAreaElement, index: number): { top: number; left: number; height: number } {
  const style = getComputedStyle(textarea)
  const mirror = document.createElement('div')
  for (const property of COPIED) mirror.style[property] = style[property]
  Object.assign(mirror.style, {
    position: 'absolute',
    top: '0',
    left: '-9999px',
    visibility: 'hidden',
    overflow: 'hidden',
    whiteSpace: 'pre-wrap',
    overflowWrap: 'break-word',
  })
  mirror.textContent = textarea.value.slice(0, index)
  const mark = document.createElement('span')
  // Measures the line the character is on even when it is the last one, or a line break.
  mark.textContent = textarea.value.slice(index, index + 1).replace(/\n/, '') || '.'
  mirror.append(mark)
  document.body.append(mirror)
  const lineHeight = parseFloat(style.lineHeight) || parseFloat(style.fontSize) * 1.2
  const position = {
    top: mark.offsetTop - textarea.scrollTop,
    left: mark.offsetLeft - textarea.scrollLeft,
    height: lineHeight,
  }
  mirror.remove()
  return position
}
