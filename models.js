import { offset, rampLength, rampSlope } from "./ramp-path"
import * as T from "three"
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js"

const lit = new T.MeshStandardMaterial({
  vertexColors: true,
  flatShading: true,
  roughness: 1,
})
const shade = new T.MeshBasicMaterial({ color: 0xb1ccec, side: T.DoubleSide })
const snow = 0xfaffff,
  navy = 0x192f4a,
  red = 0xff3322,
  gold = 0xffb509,
  wood = 0x87432a
let pieces = []
function part(g, color, x, y, z, rx = 0, ry = 0, rz = 0) {
  if (g.index) g = g.toNonIndexed()
  g.deleteAttribute("uv")
  const c = new T.Color(color),
    colors = new Float32Array(g.attributes.position.count * 3)
  for (let i = 0; i < colors.length; i += 3) c.toArray(colors, i)
  g.setAttribute("color", new T.BufferAttribute(colors, 3))
  g.rotateX(rx).rotateY(ry).rotateZ(rz).translate(x, y, z)
  pieces.push(g)
}
function box(c, x, y, z, w, h, d, ...rot) {
  part(new T.BoxGeometry(w, h, d), c, x, y, z, ...rot)
}
function ball(c, x, y, z, w, h, d, n = 0) {
  part(new T.DodecahedronGeometry(1, n).scale(w, h, d), c, x, y, z)
}
function tube(c, x, y, z, r, R, h, ...rot) {
  part(new T.CylinderGeometry(r, R, h, 10), c, x, y, z, ...rot)
}
function finish() {
  const m = new T.Mesh(mergeGeometries(pieces), lit)
  pieces = []
  return m
}
export function shadow(mesh) {
  const s = new T.Mesh(mesh.geometry, shade)
  s.matrixAutoUpdate = false
  s.matrix.set(1, -0.83, 0, 0, 0, 0.0001, 0, 0.012, 0, 0.54, 1, 0, 0, 0, 0, 1)
  return s
}
export function tree() {
  tube(wood, 0, 0.66, 0, 0.14, 0.21, 1.4)
  for (let i = 0; i < 4; i++) {
    const r = 1.16 - i * 0.19,
      y = 0.7 + i * 0.82
    tube(i % 2 ? 0x145467 : 0x0b4352, 0, y + 0.87, 0, 0, r, 1.74, 0, i)
    tube(snow, 0, y + 1.13, 0, 0, r * 0.89, 1.52, 0, i)
  }
  return finish()
}
export function rock() {
  ball(0x54637b, 0, 0.24, 0, 0.94, 0.78, 0.76)
  ball(snow, -0.05, 0.68, 0, 0.83, 0.43, 0.69)
  ball(0x718094, 0.74, 0.15, 0.25, 0.42, 0.34, 0.43)
  return finish()
}
export function log(stump = false) {
  const z = stump ? 0 : 1.47,
    h = stump ? 1 : 3.1,
    r = stump ? 0.47 : 0.36
  tube(wood, 0, 0.47, 0, r, r, h, 0, 0, z)
  for (const a of [-1, 1]) {
    tube(
      0xf6b763,
      (-a * Math.sin(z) * h) / 2,
      0.47 + (a * Math.cos(z) * h) / 2,
      0,
      r * 0.87,
      r * 0.87,
      0.04,
      0,
      0,
      z,
    )
  }
  if (stump) ball(snow, 0, 0.99, 0, 0.53, 0.17, 0.53)
  else {
    tube(wood, 0.63, 0.88, 0, 0.09, 0.16, 0.68, 0, 0, -0.52)
    ball(snow, 0, 0.8, 0, 1.48, 0.16, 0.34)
  }
  return finish()
}
export function marker() {
  tube(red, 0, 0.76, 0, 0.044, 0.044, 1.52)
  box(red, 0, 1.23, 0, 0.33, 0.51, 0.07)
  box(snow, 0, 1.24, 0.04, 0.33, 0.13, 0.02)
  return finish()
}
export const skins = [
  { name: "Classique", jacket: red, helmet: gold, pants: navy },
  {
    name: "Glacier",
    jacket: 0x168afa,
    helmet: snow,
    pants: 0x112658,
    trim: 0x76ffff,
  },
  {
    name: "Renard",
    jacket: 0xff7816,
    helmet: 0xff7816,
    pants: 0x442335,
    ears: true,
  },
  {
    name: "Aurore",
    jacket: 0x813af7,
    helmet: 0xff4b99,
    pants: 0x341e68,
    trim: 0xff86d2,
  },
  { name: "Panda", jacket: snow, helmet: snow, pants: 0x162333, ears: true },
]
export function skier(parts, skin) {
  const { jacket: red, helmet: gold, pants: navy, ears, trim } = skin
  const dark = new T.Color(red).multiplyScalar(0.57)
  // Keep the original geometry in the skier’s rest pose for each rigid body.
  let start = 0
  function segment(name) {
    parts[name] = new T.Mesh(mergeGeometries(pieces.slice(start)), lit)
    start = pieces.length
  }
  for (const a of [-1, 1]) {
    const x = a * 0.265
    box(navy, x, 0.064, 0, 0.145, 0.065, 2.1)
    box(red, x, 0.105, 0.65, 0.15, 0.035, 0.57)
    box(gold === snow ? navy : gold, x, 0.125, 0.81, 0.15, 0.014, 0.065)
    box(red, x, 0.18, -1.13, 0.15, 0.06, 0.33, 0.63)
    segment("ski" + a)
    box(navy, x, 0.21, 0, 0.205, 0.24, 0.42)
    box(gold, x, 0.27, 0.12, 0.21, 0.066, 0.19)
    tube(navy, x, 0.48, -0.076, 0.15, 0.12, 0.46, -0.39)
    segment("shin" + a)
    tube(navy, x * 0.8, 0.79, 0.02, 0.17, 0.155, 0.57, 0.72, 0, a * 0.26)
    ball(navy, x, 0.64, -0.15, 0.16, 0.16, 0.17)
    segment("thigh" + a)
    tube(
      ears ? navy : red,
      a * 0.387,
      1.28,
      -0.015,
      0.145,
      0.12,
      0.48,
      -0.49,
      0,
      a * 0.6,
    )
    segment("arm" + a)
    tube(red, a * 0.55, 1.12, -0.12, 0.11, 0.12, 0.41, 1.32, 0, a * 0.4)
    ball(red, a * 0.5, 1.09, 0.075, 0.123, 0.123, 0.12)
    ball(navy, a * 0.61, 1.15, -0.34, 0.116, 0.13, 0.137)
    segment("forearm" + a)
    tube(navy, a * 0.83, 0.676, 0.25, 0.016, 0.016, 1.87, -0.91, 0, a * 0.45)
    tube(navy, a * 1.04, 0.245, 0.796, 0.077, 0.077, 0.035, -0.91, 0, a * 0.45)
    segment("pole" + a)
  }
  tube(red, 0, 1.23, 0, 0.376, 0.326, 0.64, -0.26)
  tube(dark, 0, 0.96, 0.075, 0.333, 0.33, 0.1, -0.26)
  ball(red, 0, 1.47, -0.07, 0.407, 0.22, 0.33, 1)
  ball(dark, 0, 1.51, 0.089, 0.334, 0.16, 0.27)
  tube(navy, 0, 1.64, -0.128, 0.237, 0.214, 0.22)
  if (trim) {
    for (const a of [-1, 1])
      box(trim, a * 0.135, 1.255, 0.334, 0.31, 0.095, 0.044, -0.26, 0, a * 0.43)
  }
  segment("torso")
  ball(gold, 0, 1.88, -0.14, 0.33, 0.34, 0.35, 1)
  tube(navy, 0, 1.844, -0.14, 0.34, 0.332, 0.119)
  box(red, 0, 1.84, 0.186, 0.155, 0.082, 0.026)
  if (ears)
    for (const a of [-1, 1]) {
      if (gold === snow)
        ball(navy, a * 0.247, 2.117, -0.128, 0.128, 0.13, 0.102, 1)
      else tube(gold, a * 0.218, 2.17, -0.134, 0, 0.129, 0.288, 0, 0, -a * 0.26)
    }
  segment("head")
  pieces = []
  const group = new T.Group()
  group.add(...Object.values(parts))
  return group
}
export function lift() {
  tube(0x405777, 0, 4.6, 0, 0.14, 0.29, 9.2)
  box(navy, 0, 9, 0, 5, 0.3, 0.43)
  for (const a of [-1, 1]) box(navy, a * 2, 9.21, 0, 0.5, 0.18, 2)
  return finish()
}
export function cabin() {
  tube(navy, 0, -0.72, 0, 0.064, 0.064, 1.44)
  box(red, 0, -2.36, 0, 1.94, 0.76, 1.69)
  box(0x183a59, 0, -1.6, 0, 1.88, 0.89, 1.63)
  box(red, 0, -1.13, 0, 1.98, 0.17, 1.72)
  box(navy, 0, -1.005, 0, 1.9, 0.12, 1.7)
  box(red, 0, -1.57, 0, 0.066, 0.88, 1.66)
  return finish()
}

export function ramp(direction) {
  const length = rampLength(direction)
  const pitch = Math.atan(1.15 / length)
  const segments = direction ? 24 : 1
  // Build each strip in the same coordinates used by the skier.
  function strip(color, x, width, base, top) {
    const geometry = new T.BoxGeometry(width, 1, length, 1, 1, segments)
    const p = geometry.attributes.position
    for (let i = 0; i < p.count; i++) {
      const z = length / 2 + p.getZ(i)
      const rise = 1.15 * (1 - z / length)
      p.setXYZ(
        i,
        p.getX(i) + offset(direction, z),
        p.getY(i) > 0 ? rise + top : base === null ? 0 : rise + base,
        z,
      )
    }
    geometry.computeVertexNormals()
    part(geometry, color, x, 0, 0)
  }
  strip(0x79ceff, 0, 3.5, null, 0.02)
  strip(0x1699e9, 0, 3.54, 0.02, 0.065)
  for (const a of [-1, 1]) {
    strip(snow, a * 1.63, 0.14, 0.065, 0.115)
    for (const fraction of [0.24, 0.52, 0.8]) {
      const z = fraction * length
      const yaw = -Math.atan(rampSlope(direction, z))
      const arrow = new T.BoxGeometry(1.26, 0.045, 0.36)
      arrow.rotateY(yaw - a * 0.57)
      const centerZ = z - Math.sin(yaw) * a * 0.49
      part(
        arrow,
        gold,
        offset(direction, z) + Math.cos(yaw) * a * 0.49,
        1.25 - (centerZ * 1.15) / length,
        centerZ,
        pitch,
      )
    }
  }
  return finish()
}

// Group each moving limb separately, keeping all joint pivots in model space.
function walker() {
  const limbs = []
  function limb(count, x, y, z, phase) {
    const geometry = mergeGeometries(pieces.splice(-count))
    geometry.translate(-x, -y, -z)
    const mesh = new T.Mesh(geometry, lit)
    mesh.position.set(x, y, z)
    mesh.userData.phase = phase
    limbs.push(mesh)
  }
  function assemble() {
    const body = finish()
    body.add(...limbs)
    return body
  }
  return { limb, assemble }
}
export function bear() {
  const { limb, assemble } = walker()
  const fur = 0xfff8e6,
    ice = 0xb6d5f3
  ball(fur, 0, 0.92, -0.13, 0.77, 0.71, 1.05, 1)
  for (const a of [-1, 1]) {
    for (const z of [-0.62, 0.45]) {
      tube(fur, 0.42 * a, 0.51, z, 0.25, 0.21, 0.9, 0.09)
      ball(ice, 0.42 * a, 0.14, z + 0.09, 0.26, 0.16, 0.34)
      limb(2, 0.42 * a, 0.79, z, a * Math.sign(z))
    }
    ball(fur, 0.35 * a, 1.72, 0.57, 0.17, 0.19, 0.16, 1)
    ball(navy, 0.35 * a, 1.72, 0.68, 0.095, 0.102, 0.069)
  }
  ball(fur, 0, 1.37, 0.64, 0.57, 0.5, 0.5, 1)
  ball(ice, 0, 1.24, 1.05, 0.34, 0.25, 0.25, 1)
  ball(navy, 0, 1.33, 1.26, 0.165, 0.118, 0.092)
  for (const a of [-1, 1]) ball(navy, 0.225 * a, 1.5, 1.08, 0.063, 0.071, 0.052)
  return assemble()
}
export function yeti() {
  const { limb, assemble } = walker()
  const skin = 0x3278ad,
    fur = 0xd4f4ff
  for (const a of [-1, 1]) {
    tube(fur, a * 0.34, 0.57, 0, 0.28, 0.22, 0.79)
    ball(skin, a * 0.36, 0.18, 0.1, 0.33, 0.2, 0.44)
    limb(2, a * 0.34, 0.93, 0, a)
    ball(fur, a * 0.72, 1.45, 0.02, 0.4, 0.46, 0.4)
    tube(fur, a * 0.97, 1.15, 0.12, 0.32, 0.25, 0.82, -0.26, 0, a * 0.41)
    ball(skin, a * 1.12, 0.8, 0.24, 0.29, 0.34, 0.3)
    limb(3, a * 0.72, 1.45, 0.02, -a)
    tube(navy, a * 0.43, 2.38, 0, 0, 0.19, 0.62, 0, 0, -a * 0.52)
  }
  ball(fur, 0, 1.35, 0, 0.86, 0.95, 0.56, 1)
  ball(snow, 0, 2.02, 0.04, 0.68, 0.62, 0.56, 1)
  ball(skin, 0, 2.04, 0.42, 0.49, 0.43, 0.25, 1)
  ball(navy, 0, 1.89, 0.645, 0.24, 0.11, 0.06)
  for (const a of [-1, 1]) {
    ball(snow, 0.175 * a, 2.14, 0.65, 0.107, 0.116, 0.048)
    ball(navy, 0.175 * a, 2.13, 0.69, 0.059, 0.073, 0.023)
    tube(snow, 0.14 * a, 1.92, 0.71, 0.043, 0.005, 0.14)
    box(navy, 0.19 * a, 2.245, 0.68, 0.29, 0.064, 0.045, 0, 0, a * 0.28)
  }
  return assemble()
}
export function mystery() {
  const purple = 0x6330db
  box(purple, 0, 0, 0, 1.13, 1.13, 1.13)
  for (const a of [-1, 1])
    for (const b of [-1, 1]) {
      box(gold, 0.55 * a, 0.55 * b, 0, 0.105, 0.105, 1.19)
      box(gold, 0.55 * a, 0, 0.55 * b, 0.105, 1.19, 0.105)
      box(gold, 0, 0.55 * a, 0.55 * b, 1.19, 0.105, 0.105)
    }
  const glyph = ["01110", "11011", "00011", "00110", "00100", "00000", "00100"]
  for (const [j, line] of glyph.entries())
    for (let i = 0; i < 5; i++) {
      if (line[i] === "1") {
        box(snow, (i - 2) * 0.116, (3 - j) * 0.12, 0.58, 0.119, 0.124, 0.045)
      }
    }
  return finish()
}
export function net() {
  for (const y of [0.23, 0.93]) box(red, 0, y, -3, 0.05, 0.073, 6)
  for (let i = 0; i < 12; i++) {
    for (const a of [-1, 1])
      box(0xff7642, 0, 0.58, -0.25 - 0.5 * i, 0.025, 0.85, 0.027, a * 0.61)
  }
  return finish()
}

export function directionSign(side, jump) {
  box(wood, 0, 1.1, 0, 0.12, 2.2, 0.12)
  box(navy, 0, 2, 0, 1.74, 1.12, 0.16)
  box(jump ? 0x008bea : 0x7432d8, 0, 2, 0.09, 1.61, 0.99, 0.05)
  box(snow, 0, 2, 0.13, 1.04, 0.17, 0.05)
  for (const a of [-1, 1])
    box(
      snow,
      side * 0.37,
      2 + a * 0.155,
      0.13,
      0.54,
      0.17,
      0.05,
      0,
      0,
      -a * side * 0.73,
    )
  return finish()
}

export function chalet() {
  box(0x83462f, 0, 1.4, 0, 5, 2.8, 4)
  box(0x53303a, 0, 0.24, 0, 5.15, 0.48, 4.15)
  box(0x513038, 0, 1, 0.04, 0.94, 2, 4.2)
  for (const a of [-1, 1]) {
    for (const z of [-2.05, 2.05]) {
      box(0xffc442, a * 1.52, 1.58, z, 1.13, 1.12, 0.09)
      box(wood, a * 1.52, 1.58, z, 0.08, 1.13, 0.14)
      box(wood, a * 1.52, 1.58, z, 1.14, 0.08, 0.14)
      box(snow, a * 1.52, 0.98, z, 1.36, 0.14, 0.23)
    }
    box(0x46273a, a * 1.44, 3.54, 0, 3.57, 0.29, 5.17, 0, 0, -a * 0.59)
    box(snow, a * 1.44, 3.76, 0, 3.62, 0.35, 5.25, 0, 0, -a * 0.59)
    box(0xffce56, a * 2.52, 1.55, 0, 0.08, 1.02, 1.4)
  }
  for (let i = 0; i < 8; i++)
    box(wood, 0, 2.89 + 0.19 * i, 0, 4.7 - i * 0.59, 0.2, 4)
  box(0x99544a, 1.42, 4, -0.92, 0.56, 1.87, 0.64)
  box(snow, 1.42, 4.96, -0.92, 0.72, 0.21, 0.76)
  return finish()
}
export function glacier() {
  for (const [x, h, r, tilt] of [
    [0, 7, 1.5, 0.04],
    [-1.28, 4.5, 0.96, 0.29],
    [1.04, 5.1, 1.02, -0.31],
  ]) {
    const c = x === 0 ? 0x57c3ff : 0x9feafa
    part(
      new T.CylinderGeometry(r * 0.63, r, h, 6),
      c,
      x,
      h * 0.43,
      0,
      0,
      0.35,
      tilt,
    )
    part(
      new T.ConeGeometry(r * 0.64, 1.68, 6),
      0xdbffff,
      x - Math.sin(tilt) * (h / 2 + 0.83),
      h * 0.43 + Math.cos(tilt) * (h / 2 + 0.83),
      0,
      0,
      0.35,
      tilt,
    )
  }
  return finish()
}
export function cliff() {
  part(
    new T.CylinderGeometry(1.95, 3.15, 7, 7),
    0x6a5878,
    0,
    2.94,
    0,
    0.12,
    0.7,
    -0.1,
  )
  ball(snow, 0.3, 6.41, 0.4, 2.41, 0.92, 2.36)
  ball(0x947690, -1, 1.6, -1.23, 2.44, 2.96, 2.07)
  ball(snow, -1, 4.04, -1.23, 1.96, 0.68, 1.64)
  return finish()
}
export function pool() {
  const ring = (color, x, z, w, d, y) => {
    const g = new T.CircleGeometry(1, 21).scale(w, d, 1)
    part(g, color, x, y, z, -Math.PI / 2)
  }
  ring(0x157ab5, 0, 0, 1.45, 1.29, 0.033)
  ring(0x24c4ff, 0, 0, 1.37, 1.22, 0.043)
  ring(0x84edff, 0.13, 0.06, 1.1, 0.95, 0.053)
  ring(0x36c8ff, -0.12, 0.02, 1.05, 0.82, 0.063)
  for (const [x, z, r] of [
    [-0.62, 0.38, 0.41],
    [0.38, -0.31, 0.53],
    [0.56, -0.1, 0.26],
    [-0.2, 0.65, 0.16],
  ])
    ring(snow, x, z, r, 0.067, 0.078)
  return finish()
}
export function pit() {
  const wall = new T.CylinderGeometry(1.48, 1.16, 3, 28, 1, true)
  wall.scale(-1, 1, 1)
  part(wall, 0x184676, 0, -1.48, 0)
  tube(0x091731, 0, -2.16, 0, 1.4, 1.4, 0.15)
  part(new T.RingGeometry(1.41, 1.72, 28), 0x559ac9, 0, 0.04, 0, -Math.PI / 2)
  for (let i = 0; i < 15; i++) {
    const a = (2 * Math.PI * i) / 15
    ball(
      0xb9edff,
      Math.sin(a) * 1.58,
      0.04,
      Math.cos(a) * 1.58,
      0.21,
      0.11,
      0.21,
    )
  }
  return finish()
}
