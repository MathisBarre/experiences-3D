import * as T from "three"
const V = T.Vector3,
  { sin, cos, PI } = Math
export const species = ["Diplodocus", "Stégosaure", "Tyrannosaure"]
function scales() {
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 512
  const g = canvas.getContext("2d")
  g.fillStyle = "#777"
  g.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 64; i++)
    for (let j = 0; j < 64; j++) {
      const c =
        151 +
        Math.random() * 79 +
        19 * sin(i * 0.36 + sin(j * 0.32) * 3) * cos(j * 0.24)
      g.fillStyle = "rgb(" + c + "," + c + "," + c + ")"
      g.beginPath()
      g.ellipse(
        i * 8 + 4 + Math.random() * 2 - 1,
        j * 8 + 4 + Math.random() * 2 - 1,
        3.1 + Math.random() * 1.25,
        2.84 + Math.random() * 1.44,
        0,
        0,
        PI * 2,
      )
      g.fill()
    }
  const tex = new T.CanvasTexture(canvas)
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  return tex
}
let skin
export function dinosaur(id) {
  skin ??= scales()
  const root = new T.Group(),
    body = new T.Group()
  root.add(body)
  const long = id === 0,
    stego = id === 1,
    rex = id === 2
  const base = [0x658583, 0x899048, 0xa65c31][id],
    belly = 0xd6b882
  const material = new T.MeshStandardMaterial({
    map: skin,
    bumpMap: skin,
    bumpScale: 0.066,
    vertexColors: true,
    roughness: 0.8,
    side: T.DoubleSide,
  })
  const pigment = new Map()
  function mesh(parent, g, m) {
    if (typeof m === "number") {
      if (!pigment.has(m))
        pigment.set(m, new T.MeshStandardMaterial({ color: m }))
      m = pigment.get(m)
    }
    const obj = new T.Mesh(g, m)
    parent.add(obj)
    obj.castShadow = obj.receiveShadow = true
    return obj
  }
  function oval(parent, c, x, y, z, w, h, d) {
    const o = mesh(parent, new T.SphereGeometry(1, 16, 12), c)
    o.position.set(x, y, z)
    o.scale.set(w, h, d)
    return o
  }
  // Cross sections follow a curved spine. Each station gives side and dorsal radii.
  function loft(parent, points, color = base, striped = true) {
    const curve = new T.CatmullRomCurve3(points.map(([x, y]) => new V(x, y, 0)))
    const radii = new T.CatmullRomCurve3(
      points.map(([, , h, w]) => new V(h, w, 0)),
    )
    const rows = points.length * 5,
      n = 28,
      geo = new T.BufferGeometry(),
      pos = [],
      uv = [],
      colors = [],
      faces = []
    const length = curve.getLength()
    for (let j = 0; j <= rows; j++) {
      const t = j / rows,
        p = curve.getPoint(t),
        d = curve.getTangent(t),
        r = radii.getPoint(t)
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * 2 * PI,
          b = -cos(a),
          z = sin(a)
        const ridge = 1 + 0.016 * sin(t * 94 + a * 3)
        pos.push(
          p.x - d.y * b * r.x * ridge,
          p.y + d.x * b * r.x * ridge,
          z * r.y * ridge,
        )
        const c = new T.Color(color)
        if (striped) {
          c.lerp(
            new T.Color(belly),
            T.MathUtils.smoothstep(-b, 0.16, 0.99) * 0.86,
          )
          const band = sin(
            t * length * 3.4 + sin(b * 5) * 0.8 + sin(t * length * 7) * 0.4,
          )
          c.multiplyScalar(
            (1 - 0.49 * T.MathUtils.smoothstep(band + b * 1.25, 0.51, 0.95)) *
              (0.96 + 0.06 * sin(j * 3 + i * 8)),
          )
        }
        colors.push(c.r, c.g, c.b)
        uv.push(t * length * 0.62, (i / n) * 3)
        if (i < n && j < rows) {
          let k = j * (n + 1) + i
          faces.push(k, k + n + 1, k + 1, k + 1, k + n + 1, k + n + 2)
        }
      }
    }
    for (const [name, v, num] of [
      ["position", pos, 3],
      ["color", colors, 3],
      ["uv", uv, 2],
    ])
      geo.setAttribute(name, new T.Float32BufferAttribute(v, num))
    geo.setIndex(faces)
    geo.computeVertexNormals()
    return mesh(parent, geo, material)
  }
  const shape = long
    ? [
        [-10, 1.3, 0, 0],
        [-7, 1.7, 0.23, 0.22],
        [-4, 2.4, 0.59, 0.56],
        [-2, 3.1, 1.21, 1],
        [-0.65, 3.22, 1.64, 1.37],
        [1.3, 3.18, 1.36, 1.14],
        [2.5, 3.55, 0.91, 0.76],
        [3.6, 4.92, 0.62, 0.56],
        [4.35, 6.88, 0.47, 0.42],
        [5.2, 8.52, 0.34, 0.32],
        [5.85, 8.85, 0.29, 0.26],
        [6, 8.84, 0, 0],
      ]
    : stego
      ? [
          [-5.7, 1.75, 0, 0],
          [-4, 1.45, 0.31, 0.29],
          [-2.8, 1.64, 0.6, 0.51],
          [-1.42, 1.93, 1.15, 0.85],
          [0, 1.81, 1.24, 1],
          [1.4, 1.42, 0.84, 0.72],
          [2.34, 1, 0.43, 0.42],
          [3, 0.87, 0.27, 0.25],
          [3.3, 0.84, 0, 0],
        ]
      : [
          [-6, 2.23, 0, 0],
          [-4, 2.46, 0.36, 0.33],
          [-2.2, 2.86, 0.68, 0.57],
          [-0.75, 3.03, 1.07, 0.92],
          [0.72, 3.04, 1.13, 0.91],
          [1.81, 3.3, 0.83, 0.68],
          [2.51, 3.99, 0.64, 0.59],
          [3, 4.1, 0.59, 0.5],
          [3.45, 3.98, 0, 0],
        ]
  const torso = loft(body, shape)
  // Two travelling waves bend only the tail, leaving the hips fixed.
  const vertices = torso.geometry.attributes.position
  torso.geometry.morphTargetsRelative = true
  torso.geometry.morphAttributes.position = [0, PI / 2].map((phase) => {
    const delta = new Float32Array(vertices.count * 3)
    for (let i = 0; i < vertices.count; i++) {
      const u = Math.max(0, (-vertices.getX(i) - 1.4) / (-shape[0][0] - 1.4))
      delta[i * 3 + 2] = u * u * (long ? 1.84 : 0.93) * sin(u * 3.1 + phase)
      delta[i * 3 + 1] = u * u * 0.16 * cos(u * 3.1 + phase)
    }
    return new T.BufferAttribute(delta, 3)
  })
  torso.updateMorphTargets()
  // Scutes following the spine, with a lower profile on the neck.
  if (!stego) {
    const spine = new T.CatmullRomCurve3(
      shape.map(([x, y, h]) => new V(x, y + h, 0)),
    )
    for (let i = 0; i < 23; i++) {
      const point = spine.getPoint(0.27 + (0.5 * i) / 23)
      const w = 0.08 + 0.054 * sin(i * 0.157)
      oval(
        body,
        long ? 0x365450 : 0x613720,
        point.x,
        point.y - 0.034,
        0,
        w,
        w * (0.73 + 0.26 * cos(i * 4)),
        w * 0.68,
      )
    }
  }
  const head = new T.Group()
  body.add(head)
  head.position.set(
    ...(long ? [5.78, 8.86, 0] : stego ? [2.98, 0.88, 0] : [2.84, 4.1, 0]),
  )
  head.scale.setScalar(rex ? 1 : long ? 0.54 : 0.45)
  loft(head, [
    [-0.38, 0.05, 0, 0],
    [0.05, 0.08, 0.68, 0.59],
    [0.64, 0.19, 0.61, 0.54],
    [1.23, 0.1, 0.4, 0.42],
    [1.91, 0.05, 0.38, 0.41],
    [2.07, -0.04, 0.23, 0.34],
    [2.11, -0.11, 0, 0],
  ])
  const jaw = new T.Group()
  head.add(jaw)
  jaw.position.set(0.13, -0.25, 0)
  loft(
    jaw,
    [
      [-0.16, -0.02, 0, 0],
      [0.22, -0.13, 0.31, 0.49],
      [1.2, -0.12, 0.19, 0.36],
      [1.8, -0.09, 0.16, 0.32],
      [1.92, -0.07, 0, 0],
    ],
    belly,
    false,
  )
  if (rex) {
    oval(jaw, 0x993849, 1, 0.083, 0, 0.7, 0.095, 0.284)
    oval(head, 0x2e0d1b, 0.51, -0.42, 0, 0.24, 0.55, 0.44)
    oval(head, 0x431d22, 1.18, -0.286, 0, 0.79, 0.07, 0.37)
    for (let i = -2; i <= 2; i++) {
      const fang = mesh(head, new T.ConeGeometry(0.065, 0.19, 8), 0xffedc4)
      fang.position.set(1.95 - Math.abs(i) * 0.047, -0.32, i * 0.122)
      fang.rotation.z = 3.12
      const lower = mesh(jaw, new T.ConeGeometry(0.056, 0.17, 8), 0xf6dfbd)
      lower.position.set(1.79 - Math.abs(i) * 0.05, 0.08, i * 0.11)
    }
  }
  oval(jaw, 0x541e23, 1, 0.04, 0, 0.91, 0.067, 0.35)
  for (const s of [-1, 1]) {
    oval(head, 0x261904, 0.58, 0.32, s * 0.52, 0.184, 0.146, 0.069)
    oval(head, 0xffae26, 0.595, 0.32, s * 0.58, 0.094, 0.088, 0.034)
    oval(head, 0x100d09, 0.61, 0.32, s * 0.61, 0.032, 0.076, 0.013)
    oval(head, base, 0.57, 0.49, s * 0.49, 0.38, 0.14, 0.135).rotation.z = -0.2
    oval(head, 0xfff8cf, 0.635, 0.356, s * 0.622, 0.018, 0.018, 0.009)
    oval(head, 0x231813, 1.79, 0.16, s * 0.38, 0.092, 0.057, 0.032)
    if (rex)
      for (let k = 0; k < 11; k++) {
        const tooth = mesh(
          head,
          new T.ConeGeometry(0.069, 0.17 + 0.075 * sin(k * 2), 7),
          0xffedc4,
        )
        tooth.rotation.z = 3
        tooth.position.set(0.54 + k * 0.132, -0.32, s * (0.42 - 0.009 * k))
      }
    if (stego)
      for (let i = 0; i < 2; i++) {
        let spike = mesh(body, new T.ConeGeometry(0.12, 1.16, 9), 0xc4a36a)
        spike.position.set(-4.4 - i * 0.64, 1.82, s * 0.45)
        spike.rotation.x = s * 1.14
        spike.rotation.z = 0.42
      }
  }
  if (stego)
    for (let i = 0; i < 17; i++) {
      const x = -4 + i * 0.4,
        y = 1.72 + 1.42 * Math.exp(-((x + 0.48) ** 2) / 4.3)
      const h = 0.29 + 1.11 * Math.exp(-((x + 0.5) ** 2) / 5.3)
      const plate = mesh(
        body,
        new T.DodecahedronGeometry(1, 0),
        i % 2 ? 0xa73c1d : 0xdd6b2b,
      )
      plate.position.set(x, y + h * 0.32, (i % 2 ? 1 : -1) * 0.19)
      plate.scale.set(0.39 * h, h * 0.83, 0.096)
      plate.rotation.z = -x * 0.17
    }
  const legs = []
  for (const s of [-1, 1])
    for (const front of [false, true]) {
      const arm = front && rex
      const x = long
        ? front
          ? 1.63
          : -1.25
        : stego
          ? front
            ? 1.34
            : -1.21
          : arm
            ? 1.7
            : -0.27
      const y = long ? 3.12 : stego ? (front ? 1.38 : 1.88) : arm ? 2.89 : 3
      const w = arm
        ? 0.145
        : long
          ? front
            ? 0.55
            : 0.72
          : stego
            ? front
              ? 0.33
              : 0.46
            : 0.63
      const limb = new T.Group()
      root.add(limb)
      limb.position.set(
        x,
        y,
        s * (long ? 0.89 : arm ? 0.5 : stego ? 0.61 : 0.69),
      )
      const h = arm ? 0.93 : y
      loft(limb, [
        [0, 0.54 * w, 0, 0],
        [0, 0, w * 1.12, w],
        [0.32 * w, -0.24 * h, w * 1.1, w],
        [(rex ? 0.69 : 0.29) * w, -0.41 * h, w * 0.72, w * 0.67],
        [-(rex ? 0.42 : 0.11) * w, -0.66 * h, w * 0.62, w * 0.61],
        [-(rex ? 0.52 : 0.16) * w, -0.75 * h, w * 0.44, w * 0.45],
        [0, -0.92 * h, w * 0.41, w * 0.43],
        [0.06, -0.98 * h, 0, 0],
      ])
      oval(limb, base, w * 0.26, -h + w * 0.25, 0, w * 0.84, w * 0.34, w * 0.65)
      for (let i = -1; i <= 1; i++)
        oval(
          limb,
          0x4c4231,
          w * 0.89,
          -h + w * 0.16,
          i * w * 0.36,
          w * (rex ? 0.63 : 0.26),
          w * 0.16,
          w * 0.17,
        )
      legs.push({ limb, phase: (s > 0 ? PI : 0) + (front ? PI : 0), arm })
    }
  return {
    root,
    head,
    plantFeet(ground) {
      const theta = root.rotation.y
      for (const { limb, arm } of legs) {
        if (arm) continue
        const reach = limb.position.y
        const dx = limb.position.x + reach * Math.tan(limb.rotation.z)
        const dz = limb.position.z
        const level = ground(
          root.position.x + dx * cos(theta) + dz * sin(theta),
          root.position.z - dx * sin(theta) + dz * cos(theta),
        )
        const correction = T.MathUtils.clamp(
          (root.position.y - level) / reach,
          -0.2,
          0.22,
        )
        limb.scale.y += correction
      }
    },
    animate(time, pace, running, bite) {
      const sway = pace * 0.76 + time * 0.47
      torso.morphTargetInfluences[0] = cos(sway)
      torso.morphTargetInfluences[1] = sin(sway)
      body.position.y = 0.045 * sin(pace * 2) + 0.026 * sin(time * 1.6)
      body.rotation.y = 0.028 * sin(pace)
      head.rotation.z = -0.1 + 0.095 * sin(time * 1.4)
      head.rotation.y = 0.21 * sin(time * 0.8)
      jaw.rotation.z = rex
        ? -0.17 - 0.09 * sin(time * 3) - (running ? 0.26 : 0)
        : -0.035
      if (bite !== undefined) {
        head.rotation.y = 0
        head.rotation.z = -0.12 - 0.13 * bite
        jaw.rotation.z = -0.36 - 0.49 * sin(bite * PI) - 0.12 * bite
      }
      for (const { limb, phase, arm } of legs) {
        const a = pace + phase
        limb.rotation.z = arm
          ? 0.47 + sin(a) * 0.12
          : sin(a) * (running ? 0.49 : long ? 0.19 : 0.33)

        limb.scale.y = arm
          ? 1
          : (1 - 0.1 * Math.max(0, cos(a))) / cos(limb.rotation.z)
      }
    },
  }
}
