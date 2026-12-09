/**
 * CSS references to the arcade palette for places Tailwind classes cannot
 * reach: SVG fill attributes, inline styles and sprite data. The values are
 * defined in the `@theme` block of app/globals.css.
 */
export const COLOR = {
  pac: "var(--color-pac)",
  blinky: "var(--color-blinky)",
  pinky: "var(--color-pinky)",
  inky: "var(--color-inky)",
  clyde: "var(--color-clyde)",
  peach: "var(--color-peach)",
  wall: "var(--color-wall)",
  go: "var(--color-go)",
  stem: "var(--color-stem)",
  mute: "var(--color-mute)",
  white: "var(--color-white)",
} as const
