export type DisplayDimensions = { width: number; height: number; area: number };
/** Active rectangular display dimensions in the same linear unit as diagonal. */
export function displayDimensions(diagonal: number, horizontal: number, vertical: number): DisplayDimensions {
  if (![diagonal, horizontal, vertical].every(v => Number.isFinite(v) && v > 0)) {
    throw new RangeError('Diagonal and ratio terms must be positive finite numbers');
  }
  const norm = Math.hypot(horizontal, vertical);
  const width = diagonal * horizontal / norm;
  const height = diagonal * vertical / norm;
  return { width, height, area: width * height };
}
/** Horizontal viewing angle in degrees; distance and width share units. */
export function viewingAngle(width: number, distance: number): number {
  if (![width, distance].every(v => Number.isFinite(v) && v > 0)) {
    throw new RangeError('Width and distance must be positive finite numbers');
  }
  return 2 * Math.atan(width / (2 * distance)) * 180 / Math.PI;
}
/** Minimum rectangular space; margin is additional space on each side. */
export function fitDisplay(width: number, height: number, openingWidth: number, openingHeight: number, margin: number) {
  if (![width, height, openingWidth, openingHeight].every(v => Number.isFinite(v) && v > 0) ||
      !Number.isFinite(margin) || margin < 0) throw new RangeError('Invalid opening or clearance');
  const requiredWidth = width + 2 * margin;
  const requiredHeight = height + 2 * margin;
  return { requiredWidth, requiredHeight, widthRemaining: openingWidth - requiredWidth, heightRemaining: openingHeight - requiredHeight, fits: openingWidth >= requiredWidth && openingHeight >= requiredHeight };
}
