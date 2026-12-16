// Two soft bands of noise: bright ski edges and a lower, broader gust in flight.
let context, snow, wind
function band(source, low, high) {
  const cut = context.createBiquadFilter()
  cut.type = "highpass"
  cut.frequency.value = low
  const filter = context.createBiquadFilter()
  filter.frequency.value = high
  filter.Q.value = -4
  const gain = context.createGain()
  gain.gain.value = 0
  source.connect(cut).connect(filter).connect(gain).connect(context.destination)
  let previous = 0
  return (level, frequency) => {
    if (Math.abs(level - previous) < 0.00015) return
    previous = level
    const now = context.currentTime
    gain.gain.setTargetAtTime(level, now, level ? 0.07 : 0.025)
    filter.frequency.setTargetAtTime(frequency, now, 0.095)
  }
}
export function startSnow() {
  if (!window.AudioContext) return
  if (!context) {
    context = new AudioContext()
    const noise = context.createBuffer(
      1,
      context.sampleRate * 4,
      context.sampleRate,
    )
    const data = noise.getChannelData(0)
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
    const source = context.createBufferSource()
    source.buffer = noise
    source.loop = true
    snow = band(source, 260, 1100)
    wind = band(source, 90, 560)
    source.start()
  }
  context.resume().catch(() => {})
}

export function glide(
  active,
  speed = 0,
  turn = 0,
  airborne = false,
  height = 0,
) {
  if (!context) return
  const edge = Math.min(1, Math.abs(turn) / 10)
  const gust = Math.min(1, height / 2.5)
  snow(
    active && !airborne ? 0.013 + (0.004 * speed) / 32 + 0.007 * edge : 0,
    1100 + edge * 550,
  )
  wind(
    active && airborne ? 0.012 + 0.006 * gust + (0.002 * speed) / 32 : 0,
    460 + 240 * gust,
  )
}
