import type { CSSProperties } from "react";

/** Fixed pseudo-random flakes, so server and browser render the same markup. */
const FLAKES = (() => {
  let seed = 20261224;
  const random = () => (seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296;
  return Array.from({ length: 28 }, (_, index) => {
    const depth = random();
    const duration = 26 - depth * 13 + random() * 4;
    return {
      "--x": `${(((index + random() * .8) / 28) * 100).toFixed(2)}%`,
      "--size": `${(2 + depth * 3.5).toFixed(1)}px`,
      "--alpha": (.3 + depth * .5).toFixed(2),
      "--fall": `${duration.toFixed(1)}s`,
      "--delay": `${(-random() * duration).toFixed(1)}s`,
      "--sway": `${(4 + random() * 4).toFixed(1)}s`,
      "--drift": `${(10 + random() * 26).toFixed(0)}px`,
    } as CSSProperties;
  }).sort(() => random() - .5);
})();

/**
 * Seasonal snow: a decorative layer of small flakes drawn with CSS only (no script).
 * It never takes clicks, is hidden from assistive technology, and is switched off
 * for guests who prefer reduced motion. Styles live in app/festive.css.
 */
export function Snowfall() {
  return <div className="shah-snow" aria-hidden="true" data-festive-snow>{FLAKES.map((style, index) => <i key={index} style={style} />)}</div>;
}
