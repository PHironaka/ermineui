/** Confetti — a burst of coloured pieces from a button or the bottom of the window, for a moment worth marking. Drawn on a canvas that removes itself, in the theme's chart colours, and skipped entirely for readers who ask for less motion. */
export { default as Confetti } from './Confetti.vue'
export { confetti } from './confetti'
export type { ConfettiOptions } from './confetti'
export { burst, seeded, step } from './particles'
export type { BurstOptions, Particle } from './particles'
