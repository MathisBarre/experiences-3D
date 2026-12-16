// Local z is the remaining distance to the lip. The curved approach and
// the airborne arc share a tangent and end one lane over.
export function rampLength(direction) {
  return direction ? 7.5 : 5
}
export function offset(direction, z) {
  if (!direction) return 0
  if (z >= 0)
    return direction * 1.65 * Math.max(0, 1 - z / rampLength(direction)) ** 2
  return direction * (2.5 - 0.85 * Math.exp((z * 0.44) / 0.85))
}
export function rampSlope(direction, z) {
  return (
    direction *
    0.44 *
    (z >= 0
      ? Math.max(0, 1 - z / rampLength(direction))
      : Math.exp((z * 0.44) / 0.85))
  )
}
