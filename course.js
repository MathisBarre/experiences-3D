// The same sampled centreline drives collision coordinates and the vertex shader.
export function centre(distance) {
  const phase = Math.max(0, distance - 55) / 120
  const i = Math.floor(phase)
  const t = Math.min(1, (phase - i) * (i === 0 ? 2.45 : 1.28))
  const end = i % 2 === 0 ? 8.6 : -8.6
  const start = i === 0 ? 0 : -end
  return start + (end - start) * t * t * (3 - 2 * t)
}

export function steer(velocity, input, speed, dt) {
  const limit = 7.35 + (speed - 10) * 0.13
  const response = input === 0 ? 8 : 5.7
  return velocity + (input * limit - velocity) * (1 - Math.exp(-response * dt))
}

export const forkLength = 84
export const forkWidth = 5.5
export function spread(progress) {
  const t = Math.max(
    0,
    Math.min(1, progress / 24, (forkLength - progress) / 24),
  )
  return forkWidth * t * t * (3 - 2 * t)
}
