export interface Point {
  x: Date
  y: number
}

/** Map a value of `domain` to `range` (a reversed range flips the axis). */
export function linearScale(
  domain: [number, number],
  range: [number, number]
): (value: number) => number {
  const [d0, d1] = domain
  const [r0, r1] = range
  if (d0 === d1) return () => (r0 + r1) / 2
  return (value) => r0 + ((value - d0) / (d1 - d0)) * (r1 - r0)
}

/** Y domain that hugs the values and always contains the target band. */
export function yDomain(
  values: number[],
  band?: { min: number; max: number },
  pad = 0.1
): [number, number] {
  const all = band ? [...values, band.min, band.max] : values
  const min = Math.min(...all)
  const max = Math.max(...all)
  const margin = (max - min) * pad || Math.abs(max) * pad || 1
  return [min - margin, max + margin]
}

/** SVG path through the points, in time order. */
export function linePath(
  points: Point[],
  sx: (time: number) => number,
  sy: (value: number) => number
): string {
  return points.map((p, i) => `${i === 0 ? 'M' : 'L'}${sx(p.x.getTime())} ${sy(p.y)}`).join(' ')
}
