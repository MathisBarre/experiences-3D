export function backdrop(canvas, horizon) {
  const w = (canvas.width = innerWidth * 2),
    h = (canvas.height = innerHeight * 2)
  const ctx = canvas.getContext("2d")
  ctx.scale(w, h)
  function poly(color, ...pts) {
    ctx.fillStyle = color
    ctx.beginPath()
    for (let i = 0; i < pts.length; i += 2) ctx.lineTo(pts[i], pts[i + 1])
    ctx.fill()
  }
  for (const [x, y, s] of [
    [0.13, 0.14, 0.12],
    [0.29, 0.108, 0.045],
    [0.69, 0.161, 0.07],
    [0.925, 0.087, 0.09],
    [0.04, 0.19, 0.04],
  ]) {
    ctx.save()
    ctx.translate(x, y)
    ctx.scale(s, s * 0.24)
    poly(
      "#ffffffdb",
      -1,
      0,
      -0.8,
      -0.25,
      -0.53,
      -0.34,
      -0.32,
      -1,
      0,
      -1,
      0.19,
      -0.48,
      0.46,
      -0.53,
      0.61,
      -0.19,
      1,
      0,
    )
    ctx.restore()
  }
  function peak(x, y, r, light, dark) {
    ctx.save()
    if (w < h) y = horizon - (horizon - y) * 0.62
    ctx.translate(x, y)
    ctx.scale(r, horizon - y + 0.04)
    poly(
      light,
      -1,
      1,
      -0.7,
      0.52,
      -0.52,
      0.47,
      -0.28,
      0.14,
      -0.2,
      0.19,
      0,
      0,
      0.24,
      0.28,
      0.31,
      0.23,
      1,
      1,
    )
    poly(
      dark,
      -1,
      1,
      -0.62,
      0.65,
      -0.28,
      0.14,
      -0.33,
      0.42,
      0,
      0,
      -0.12,
      0.31,
      0.06,
      0.24,
      -0.05,
      0.48,
      0.24,
      0.28,
      0.1,
      0.54,
      0.31,
      0.23,
      0.22,
      0.54,
      0.47,
      0.65,
      0.3,
      0.62,
      0.56,
      1,
    )
    poly(
      "#ffffffaa",
      0,
      0,
      0.43,
      0.65,
      0.08,
      0.28,
      0.21,
      0.6,
      -0.05,
      0.48,
      0.06,
      0.24,
      -0.12,
      0.31,
    )
    ctx.restore()
  }
  for (let i = 0; i < 13; i++)
    peak(
      i / 12,
      horizon - 0.05 - 0.05 * Math.cos(i * 7.7) ** 2,
      0.134,
      "#ebfaff",
      "#a3cdee",
    )
  for (const [x, y, r] of [
    [0.24, 0.09, 0.18],
    [0.779, 0.078, 0.17],
    [0.065, 0.104, 0.21],
    [0.98, 0.12, 0.19],
  ])
    peak(x, y, r, "#fafcff", "#76aade")
}
