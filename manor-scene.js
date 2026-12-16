import * as T from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"
import { bounds, keys, layout, floorY } from "./manor-map"

const dark = 0x291e23,
  wood = 0x633930,
  brass = 0xc48a43,
  linen = 0xe5d7b8
function texture(kind, text) {
  const c = document.createElement("canvas")
  c.width = 512
  c.height = kind === "sign" ? 100 : 512
  const g = c.getContext("2d")
  if (kind === "sign") {
    g.fillStyle = "#221d20"
    g.fillRect(0, 0, 512, 100)
    g.strokeStyle = "#c5945c"
    g.lineWidth = 4
    g.strokeRect(5, 5, 502, 90)
    g.font = "bold 44px Georgia"
    g.textAlign = "center"
    g.fillStyle = "#ffdda5"
    g.fillText(text, 256, 65, 476)
  } else if (kind === "wall") {
    g.fillStyle = "#546462"
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 16; i++) {
      g.fillStyle = "#495958"
      g.fillRect(32 * i, 0, 5, 512)
      for (let j = 0; j < 8; j++) {
        const y = j * 64 + (i % 2) * 32
        g.fillStyle = "#778073"
        g.beginPath()
        g.ellipse(i * 32 + 18, y, 4, 10, 0, 0, Math.PI * 2)
        g.fill()
      }
    }
  } else {
    g.fillStyle = "#21191b"
    g.fillRect(0, 0, 512, 512)
    for (let i = 0; i < 16; i++)
      for (let j = -1; j < 3; j++) {
        const x = i * 32,
          y = j * 256 + ((i * 91) % 256)
        g.fillStyle = ["#864f3b", "#764435", "#925d42", "#794638"][
          (i + j + 4) % 4
        ]
        g.fillRect(x, y, 31, 255)
        for (let k = 0; k < 16; k++) {
          g.fillStyle = "rgba(35,12,10,.12)"
          g.fillRect(x + Math.random() * 30, y + Math.random() * 190, 1, 65)
        }
      }
  }
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  if (kind === "floor") map.repeat.set(4, 3)
  return map
}
export function mansion() {
  const map = layout(),
    scene = new T.Scene()
  scene.background = new T.Color(0x0b111c)
  scene.fog = new T.FogExp2(0x101324, 0.061)
  const camera = new T.PerspectiveCamera(73, 1, 0.04, 45)
  camera.rotation.order = "YXZ"
  const mats = new Map(),
    unit = new T.BoxGeometry(),
    batches = new Map()
  function mat(c, glow = false) {
    const code = c + ":" + glow
    if (!mats.has(code))
      mats.set(
        code,
        glow
          ? new T.MeshBasicMaterial({ color: c })
          : new T.MeshLambertMaterial({ color: c, flatShading: true }),
      )
    return mats.get(code)
  }
  function box(c, x, y, z, w, h, d, parent = scene, glow = false, rot = 0) {
    const m = typeof c === "object" ? c : mat(c, glow)
    const obj = new T.Mesh(unit, m)
    obj.position.set(x, y, z)
    obj.scale.set(w, h, d)
    obj.rotation.y = rot
    if (parent === scene) {
      obj.updateMatrix()
      if (!batches.has(m)) batches.set(m, [])
      batches.get(m).push(unit.clone().applyMatrix4(obj.matrix))
    } else parent.add(obj)
    return obj
  }
  function ball(c, x, y, z, w, h, d, parent, glow = false) {
    const m = new T.Mesh(new T.DodecahedronGeometry(1, 1), mat(c, glow))
    m.position.set(x, y, z)
    m.scale.set(w, h, d)
    parent.add(m)
    return m
  }
  function light(x, y, z, color, intensity, reach) {
    const l = new T.PointLight(color, intensity, reach, 1.65)
    l.position.set(x, y, z)
    scene.add(l)
    return l
  }
  function sign(text, x, y, z, rot = 0) {
    const m = new T.Mesh(
      new T.PlaneGeometry(1.95, 0.38),
      new T.MeshBasicMaterial({ map: texture("sign", text) }),
    )
    m.position.set(x, y, z)
    m.rotation.y = rot
    scene.add(m)
  }
  const wallpaper = new T.MeshLambertMaterial({ map: texture("wall") })
  box(
    new T.MeshLambertMaterial({ map: texture("floor") }),
    0,
    -0.07,
    0,
    bounds.x * 2,
    0.14,
    bounds.z * 2,
  )
  box(0x3e3639, 0, 3.8, 0, bounds.x * 2, 0.16, bounds.z * 2)
  const upperWall = new T.MeshLambertMaterial({
    map: texture("wall"),
    color: 0xf5aac7,
  })
  box(
    new T.MeshLambertMaterial({ map: texture("floor") }),
    35,
    3.93,
    0,
    24,
    0.14,
    22,
  )
  box(0x342539, 35, 7.8, 0, 24, 0.16, 22)
  for (let i = 0; i < 20; i++) {
    const x = 16.15 + i * 0.3,
      y = (i + 1) * 0.2
    box(wood, x, y - 0.12, 0, 0.305, 0.24, 3)
    box(0x85283a, x, y + 0.012, 0, 0.31, 0.024, 1.65)
    box(brass, x - 0.14, y + 0.025, 0, 0.034, 0.03, 2.88)
  }
  for (const a of [-1, 1]) {
    box(wood, 19 + a * 3.5, 1.92 + a * 2, 0, 1, 0.16, 3)
    box(wood, 19, 4, a * 1.5, 8, 8, 0.22)
    box(dark, 19, 4, a * 1.35, 8, 8, 0.08)
    for (let i = 0; i <= 10; i++) {
      const x = 16 + i * 0.6
      box(wood, x, floorY(x) + 0.48, a * 1.16, 0.09, 1, 0.09)
      box(brass, x, floorY(x) + 1, a * 1.16, 0.16, 0.13, 0.16)
    }
    const rail = box(brass, 19, 3, a * 1.16, 7.3, 0.09, 0.11, new T.Group())
    rail.rotation.z = Math.atan2(4, 6)
    scene.add(rail)
    for (const x of [27, 35, 43]) {
      box(a < 0 ? 0x185565 : 0x753041, x, 4.015, a * 6.25, 4.6, 0.025, 5.5)
      for (const b of [-1, 1]) {
        box(brass, x + b * 2.15, 4.034, a * 6.25, 0.04, 0.01, 5.22)
        box(brass, x, 4.034, a * 6.25 + b * 2.61, 4.34, 0.01, 0.04)
      }
      box(0x839ec8, x, 6.1, a * 10.83, 2.3, 2, 0.08, scene, true)
      for (const b of [-1, 0, 1]) {
        box(dark, x + b * 1.14, 6.1, a * 10.75, 0.09, 2.1, 0.13)
        box(dark, x, 6.1 + b, a * 10.75, 2.36, 0.1, 0.13)
      }
      for (const b of [-1, 1])
        box(0x74273e, x + b * 1.47, 5.96, a * 10.65, 0.58, 2.84, 0.22)
      box(brass, x, 7.41, a * 10.65, 3.74, 0.085, 0.12)
      box(0xffbb69, x, 7.2, a * 6.25, 0.58, 0.32, 0.58, scene, true)
      box(brass, x, 7.52, a * 6.25, 0.1, 0.42, 0.1)
      light(x, 6.99, a * 6.25, 0xffbb72, 6, 7)
    }
  }
  box(dark, 19, 7.8, 0, 8, 0.16, 3)
  light(19, 4.9, 0, 0xffad59, 8, 6)
  box(0x812d33, 35, 4.015, 0, 23.8, 0.02, 1.8)
  for (const a of [-1, 1]) box(brass, 35, 4.03, a * 0.83, 23.8, 0.01, 0.045)
  for (const x of [26, 34, 42]) {
    box(brass, x, 7.35, 0, 0.1, 0.76, 0.1)
    box(0xffc878, x, 6.95, 0, 0.39, 0.45, 0.39, scene, true)
    light(x, 6.75, 0, 0xffaf63, 5, 6)
  }
  for (const { x, z, w, d, vertical } of map.walls) {
    const base = floorY(x)
    box(base ? upperWall : wallpaper, x, base + 1.86, z, w, 3.72, d)
    for (const [y, h, c, pad] of [
      [0.5, 1, wood, 0.05],
      [1.04, 0.1, brass, 0.1],
      [0.09, 0.18, dark, 0.14],
      [3.58, 0.24, dark, 0.18],
      [3.4, 0.05, brass, 0.12],
    ])
      box(
        c,
        x,
        base + y,
        z,
        w + (vertical ? pad : 0),
        h,
        d + (vertical ? 0 : pad),
      )
    const length = vertical ? d : w
    for (let t = -length / 2 + 0.24; t < length / 2; t += 0.53)
      box(
        dark,
        x + (vertical ? 0 : t),
        base + 0.55,
        z + (vertical ? t : 0),
        vertical ? 0.32 : 0.044,
        0.86,
        vertical ? 0.044 : 0.32,
      )
  }
  for (const door of map.passages) {
    const { x, z, vertical, lock } = door
    const frame = new T.Group()
    scene.add(frame)
    frame.position.set(x, floorY(x), z)
    frame.rotation.y = vertical ? Math.PI / 2 : 0
    for (const a of [-1, 1]) {
      box(dark, 1.04 * a, 1.38, 0, 0.16, 2.76, 0.39, frame)
      box(brass, 0.956 * a, 1.36, 0, 0.035, 2.7, 0.34, frame)
      const label = door.exit ? "Sortie" : door.labels[a === 1 ? 1 : 0]
      sign(
        label === "Couloir" && lock >= 0
          ? ["Accès bleu", "Accès rouge"][lock]
          : label,
        x + (vertical ? a * 0.2 : 0),
        floorY(x) + 3.05,
        z + (vertical ? 0 : a * 0.2),
        frame.rotation.y + (a < 0 ? Math.PI : 0),
      )
    }
    box(wood, 0, 3.21, 0, 2.18, 1.03, 0.32, frame)
    box(dark, 0, 2.7, 0, 2.28, 0.19, 0.43, frame)
    if (lock < 0) continue
    const panel = (door.panel = new T.Group())
    panel.position.x = -0.96
    frame.add(panel)
    const color = keys[lock].color
    box(0x482927, 0.96, 1.34, 0, 1.92, 2.68, 0.17, panel)
    for (const a of [-1, 1]) {
      for (const xx of [0.52, 1.4])
        for (const yy of [0.72, 1.99]) {
          box(wood, xx, yy, 0.097 * a, 0.72, 1.06, 0.04, panel)
          box(0x58312a, xx, yy, 0.12 * a, 0.61, 0.94, 0.02, panel)
        }
      box(color, 0.96, 1.35, 0.14 * a, 1.83, 0.046, 0.032, panel, true)
      box(dark, 0.96, 1.35, 0.155 * a, 0.43, 0.55, 0.04, panel)
      ball(color, 0.96, 1.42, 0.19 * a, 0.098, 0.098, 0.04, panel, true)
      box(color, 0.96, 1.29, 0.19 * a, 0.077, 0.16, 0.04, panel, true)
      ball(brass, 1.72, 1.29, 0.21 * a, 0.09, 0.09, 0.085, panel)
    }
    if (door.exit)
      box(0xffe6a3, x, 1.36, z - 0.32, 2.04, 2.78, 0.08, scene, true)
  }
  // Green runners mark the perimeter route. Keep the corner turnarounds clear.
  for (const side of [-1, 1]) {
    box(0x23504b, 0, 0.013, 9.5 * side, 28.8, 0.02, 1.8)
    box(0x23504b, 13.5 * side, 0.013, 0, 1.8, 0.02, 17.2)
    for (const edge of [-1, 1]) {
      box(brass, 0, 0.03, 9.5 * side + edge * 0.79, 28.6, 0.01, 0.049)
      box(brass, 13.5 * side + edge * 0.79, 0.03, 0, 0.049, 0.01, 17.2)
    }
    for (const z of [-8, 0, 8]) {
      if (side === 1 && z === 0) continue
      box(brass, 14.8 * side, 2.25, z, 0.2, 0.6, 0.34)
      box(0xffc475, 14.64 * side, 2.27, z, 0.2, 0.44, 0.28, scene, true)
      light(14.25 * side, 2.25, z, 0xffac5e, 4.2, 5.8)
    }
  }
  for (let x of [-8, 0, 8])
    for (let z of [-4, 4]) {
      // Woven rugs, beams, sconces and moonlit windows.
      const rug = x === 0 ? 0x812d33 : x === 8 ? 0x25535b : 0x603655
      box(rug, x, 0.012, z, 4.35, 0.022, 5.45)
      for (const a of [-1, 1]) {
        box(brass, x + a * 2.02, 0.025, z, 0.065, 0.01, 5.18)
        box(brass, x, 0.025, z + a * 2.55, 4.1, 0.01, 0.065)
        box(dark, x + a * 2.46, 3.56, z, 0.25, 0.32, 7.88)
      }
      const side = Math.sign(z)
      const wx = x + (x === 8 && side < 0 ? -2.4 : 0),
        wz = side * (bounds.z - 0.16)
      box(0x729fc7, wx, 2, wz, 2, 1.83, 0.08, scene, true)
      for (const a of [-1, 0, 1]) {
        box(dark, wx + a, 2, wz - side * 0.06, 0.102, 2, 0.16)
        box(dark, wx, 2 + a * 0.95, wz - side * 0.06, 2.12, 0.1, 0.16)
        if (a) box(rug, wx + a * 1.24, 1.87, wz - side * 0.14, 0.38, 2.61, 0.24)
      }
      box(wood, wx, 1, wz - side * 0.12, 2.6, 0.12, 0.33)
      light(wx, 2, wz - side * 0.7, 0x82bdff, 4.4, 6)
      const sx = x === 8 ? x + 2.55 : x - 2.55
      box(brass, sx, 2.15, z - side * 3.65, 0.14, 0.53, 0.26)
      box(0xffcd72, sx, 2.26, z - side * 3.52, 0.23, 0.38, 0.21, scene, true)
      light(sx, 2.3, z - side * 3.15, 0xffa252, 6, 6)
    }
  function table(x, z, w, d) {
    map.block(x, z, w, d)
    box(wood, x, floorY(x) + 0.89, z, w, 0.16, d)
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        box(
          dark,
          x + a * (w / 2 - 0.1),
          floorY(x) + 0.43,
          z + b * (d / 2 - 0.1),
          0.14,
          0.86,
          0.14,
        )
  }
  table(8, 4, 2.45, 3.55)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      box(linen, 8 + a * 0.81, 1, 4 + b * 0.88, 0.45, 0.04, 0.45)
      box(0xefd498, 8 + a * 0.32, 1.2, 4 + b * 0.48, 0.09, 0.51, 0.09)
      box(
        0xffb044,
        8 + a * 0.32,
        1.49,
        4 + b * 0.48,
        0.062,
        0.14,
        0.062,
        scene,
        true,
      )
    }
  for (const x of [-2.64, 2.64]) {
    map.block(x, -5.8, 1.36, 2.92)
    box(wood, x, 1.53, -5.8, 1.32, 3.06, 2.9)
    for (let r = 0; r < 5; r++)
      for (let b = 0; b < 14; b++) {
        const h = 0.24 + Math.random() * 0.23
        box(
          [0x6a222b, 0x5b6441, 0x37536b, 0xab713c][b % 4],
          x - Math.sign(x) * 0.68,
          0.28 + r * 0.55 + h / 2,
          -7.07 + b * 0.19,
          0.12,
          h,
          0.16,
        )
      }
  }
  function bed(x, z, color) {
    const y = floorY(x)
    map.block(x, z, 3.7, 2.05)
    map.hides.push({ kind: "bed", x, z })
    for (const a of [-1, 1])
      for (const b of [-1, 1])
        box(wood, x + a * 1.73, y + 0.35, z + b * 0.9, 0.18, 0.7, 0.18)
    box(wood, x, y + 0.64, z, 3.7, 0.18, 2.05)
    box(wood, x - 1.8, y + 1, z, 0.16, 1.25, 2.09)
    box(linen, x, y + 0.86, z, 3.62, 0.26, 2)
    box(color, x + 0.44, y + 1, z, 2.66, 0.14, 2)
    box(brass, x - 0.65, y + 1.08, z, 0.066, 0.025, 2)
    box(linen, x - 1.32, y + 1.08, z, 0.63, 0.23, 1.58)
  }
  function wardrobe(x, z) {
    const y = floorY(x)
    map.block(x, z, 1.86, 1.12)
    map.hides.push({ kind: "wardrobe", x, z })
    box(dark, x, y + 1.45, z - 0.5, 1.85, 2.9, 0.12)
    for (const a of [-1, 1]) {
      box(wood, x + a * 0.87, y + 1.45, z, 0.13, 2.9, 1.08)
      box(wood, x, y + 1.45 + a * 1.39, z, 2, 0.15, 1.24)
      const u = x + a * 0.43
      box(wood, u, y + 0.69, z + 0.51, 0.846, 1.34, 0.1)
      box(wood, u, y + 2.35, z + 0.51, 0.846, 0.96, 0.1)
      box(dark, u, y + 0.7, z + 0.57, 0.66, 1.09, 0.05)
      box(wood, u, y + 0.7, z + 0.6, 0.56, 0.99, 0.05)
      for (const b of [-1, 1])
        box(wood, u + b * 0.38, y + 1.61, z + 0.51, 0.09, 0.56, 0.1)
      for (let i = 0; i < 5; i++)
        box(wood, u, y + 1.38 + i * 0.12, z + 0.51, 0.8, 0.059, 0.095)
      box(brass, x + a * 0.11, y + 1.17, z + 0.65, 0.054, 0.33, 0.1)
    }
    sign("Armoire", x, y + 2.43, z + 0.57)
  }
  bed(-9, -6.18, 0x753041)
  bed(34, -9, 0x753041)
  bed(34, -3.6, 0x753041)
  bed(44, -8.92, 0x412c63)
  bed(34, 8.52, 0x244775)
  for (const [x, z] of [
    [-10.55, 0.84],
    [2.55, 0.84],
    [10.45, -7.15],
    [5.55, 0.84],
    [-5.48, -2.14],
    [25, -10.1],
    [37.55, -10.1],
    [40.6, -10.1],
    [32.6, 2.4],
    [45.55, 2.4],
  ])
    wardrobe(x, z)
  for (const [x, z] of [
    [27, -6],
    [27, 6],
    [43, 6],
  ]) {
    table(x, z, 2.75, 1.45)
    for (let i = 0; i < 4; i++)
      box(
        i % 2 ? 0x324750 : 0x732f34,
        x - 0.75,
        5 + i * 0.1,
        z,
        0.6,
        0.095,
        0.8,
      )
    box(brass, x + 0.8, 5.3, z, 0.085, 0.75, 0.085)
    box(0xffbb67, x + 0.8, 5.7, z, 0.51, 0.42, 0.51, scene, true)
  }
  for (const x of [-10.7, -5.35]) {
    map.block(x, 6.45, 1.62, 1.42)
    box(0x723343, x, 0.41, 6.45, 1.62, 0.82, 1.42)
    box(0x532132, x, 0.99, 7, 1.62, 1.13, 0.33)
    for (const a of [-1, 1])
      box(0x532132, x + a * 0.71, 0.72, 6.45, 0.24, 0.63, 1.37)
  }
  for (const i of [0, 2]) {
    box(brass, 11.82, 2, -1.7 - i * 2.32, 0.12, 1.66, 1.3)
    box(0x263346, 11.73, 2, -1.7 - i * 2.32, 0.08, 1.48, 1.12)
    box(0x9a735e, 11.67, 2.13, -1.7 - i * 2.32, 0.07, 0.63, 0.46)
  }
  // Lit pedestals and freestanding keys.
  const items = keys.map(({ x, z, color }) => {
    table(x, z, 1.18, 0.88)
    const object = new T.Group()
    object.position.set(x, floorY(x) + 1.43, z)
    scene.add(object)
    const ring = new T.Mesh(
      new T.TorusGeometry(0.165, 0.042, 8, 24),
      mat(color, true),
    )
    ring.position.x = -0.26
    object.add(ring)
    box(color, 0.12, 0, 0, 0.52, 0.085, 0.085, object, true)
    for (const a of [0.18, 0.33])
      box(color, a, -0.1, 0, 0.067, 0.16, 0.084, object, true)
    return { object, light: light(x, floorY(x) + 1.62, z, color, 2.5, 3.4) }
  })
  for (const [material, list] of batches) {
    scene.add(new T.Mesh(mergeGeometries(list), material))
    for (const g of list) g.dispose()
  }
  scene.add(new T.HemisphereLight(0xffeee0, 0x829ada, 0.76))
  const lantern = light(0, 1, 1, 0xffd69a, 3.3, 6)
  const beam = new T.SpotLight(0xffe6bd, 19, 12, 0.64, 0.84, 1.45)
  scene.add(beam, beam.target)
  const hunter = new T.Group()
  scene.add(hunter)
  const legs = []
  const coat = 0x1b1824
  const cloak = new T.Mesh(
    new T.CylinderGeometry(0.36, 0.64, 1.59, 9),
    mat(coat),
  )
  cloak.position.y = 1.28
  hunter.add(cloak)
  ball(coat, 0, 2.21, 0, 0.42, 0.53, 0.37, hunter)
  ball(0xd0bf9c, 0, 2.2, 0.24, 0.285, 0.36, 0.19, hunter)
  for (const a of [-1, 1]) {
    ball(0x080810, a * 0.114, 2.23, 0.412, 0.092, 0.102, 0.049, hunter)
    ball(0xff4915, a * 0.114, 2.23, 0.456, 0.044, 0.052, 0.025, hunter, true)
    const arm = box(coat, a * 0.49, 1.45, 0, 0.19, 1.18, 0.21, hunter)
    arm.rotation.z = a * 0.18
    box(0x8e816b, a * 0.6, 0.85, 0, 0.13, 0.32, 0.14, hunter)
    const leg = box(coat, a * 0.19, 0.39, 0, 0.22, 0.79, 0.24, hunter)
    legs.push(leg)
    box(0xb7a585, a * 0.38, 2.72, 0, 0.087, 0.8, 0.09, hunter).rotation.z =
      -a * 0.46
    box(0xb7a585, a * 0.59, 2.86, 0, 0.075, 0.39, 0.07, hunter).rotation.z =
      -a * 0.96
  }
  const red = light(0, 2, 0, 0xe93123, 2, 4)
  return { scene, camera, map, items, hunter, legs, red, lantern, beam }
}
