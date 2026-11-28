// Converts a numeric CSS size to a pixel string; other values are returned as is.
// Preact 10 appends "px" to unitless style numbers automatically, Preact 11 core does not.
export default function cssSize(value) {
  return typeof value === 'number' ? `${value}px` : value;
}
