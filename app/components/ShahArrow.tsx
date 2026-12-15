import { FiArrowDown, FiArrowLeft, FiArrowRight, FiArrowUp, FiArrowUpRight } from "react-icons/fi";

const arrows = { diagonal: FiArrowUpRight, right: FiArrowRight, left: FiArrowLeft, down: FiArrowDown, up: FiArrowUp } as const;

/** A decorative navigation arrow; the surrounding control supplies its label and color. */
export function ShahArrow({ direction = "diagonal" }: { direction?: keyof typeof arrows }) {
  const Arrow = arrows[direction];
  return <Arrow aria-hidden="true" focusable="false" style={{ display: "inline-block", verticalAlign: "-0.14em", flexShrink: 0 }} />;
}
