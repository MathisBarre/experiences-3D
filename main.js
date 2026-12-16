import { safari } from "./safari"
import "@fontsource/archivo-black/latin-400.css"

import "./style.css"
import { centre, steer, forkLength, forkWidth, spread } from "./course"
import "./hub.css"
import { createManor } from "./manor"
import * as T from "three"
import { animateSkier, tuck } from "./motion"
import { glide, startSnow } from "./snow"
import { crash } from "./fall"
import { offset, rampLength, rampSlope } from "./ramp-path"
import { decorate, atmosphere } from "./landscape"
import * as M from "./models"
import { backdrop } from "./sky"

const $ = (s) => document.querySelector(s)
const renderer = new T.WebGLRenderer({
  canvas: $("#game"),
  alpha: true,
  antialias: true,
})
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(59, 1, 0.1, 160)
scene.fog = new T.Fog(0xd9eeff, 15, 83)
const sun = new T.DirectionalLight(0xfff4dd, 2.25)
sun.position.set(8, 10, -5)
scene.add(sun, new T.HemisphereLight(0xffffff, 0xc0d9ff, 2.18))
const slope = new T.Mesh(
  new T.PlaneGeometry(300, 220, 1, 220),
  new T.MeshBasicMaterial({ color: 0xf2f9ff }),
)
slope.rotation.x = -Math.PI / 2
slope.position.z = -98
scene.add(slope)
function resize() {
  renderer.setSize(innerWidth, innerHeight)
  renderer.setPixelRatio(Math.min(2, devicePixelRatio))
  camera.aspect = innerWidth / innerHeight
  camera.fov = camera.aspect < 0.8 ? 69 : 59
  camera.rotation.x = -0.255
  camera.updateProjectionMatrix()
  backdrop(
    $("#sky"),
    0.5 - Math.tan(0.255) / (2 * Math.tan((camera.fov * Math.PI) / 360)),
  )
}
resize()
window.addEventListener("resize", resize)
const trees = M.tree(),
  pole = M.marker(),
  tower = M.lift(),
  cabin = M.cabin()
const random = (a, b) => a + Math.random() * (b - a)
function place(parent, model, x, z, size = 1, angle = 0) {
  const g = new T.Group()
  g.position.set(x, 0, z)
  g.scale.setScalar(size)
  const obj = model.clone()
  obj.rotation.y = angle
  g.add(obj, M.shadow(model))
  parent.add(g)
  return g
}
const fence = M.net()
const scenery = []
for (let i = 0; i < 6; i++) {
  const group = new T.Group()
  scene.add(group)
  scenery.push(group)
  for (const a of [-1, 1]) {
    for (let j = 0; j < 12; j++) {
      const d = j % 3
      const item = place(
        group,
        trees,
        a * (8.9 + 3.6 * d + random(-0.6, 0.6)),
        -j * 1.5,
        random(0.68, 1.18) + d * 0.14,
        random(0, 6),
      )
      item.userData.tree = {
        index: j,
        geometry: trees.geometry,
        angle: item.children[0].rotation.y,
        size: item.scale.x,
      }
    }
    for (let j = 0; j < 3; j++) {
      place(group, pole, a * 6.95, -j * 6)
      const net = fence.clone()
      net.position.set(a * 6.95, 0, -j * 6)
      group.add(net)
    }
  }
  if (i % 3 === 0) place(group, tower, 13, 0)
}
const cabins = []
for (const side of [-1, 1]) {
  const wire = new T.Mesh(
    new T.BoxGeometry(0.046, 0.046, 137, 1, 1, 92),
    new T.MeshBasicMaterial({ color: 0x263e58 }),
  )
  wire.position.set(13 + 2 * side, 9.3, -53)
  scene.add(wire)
  for (let i = 0; i < 4; i++) {
    const c = cabin.clone()
    scene.add(c)
    c.position.set(wire.position.x, 9.3, 0)
    cabins.push({ c, side, offset: 30 * i + side * 6 })
  }
}
const flecks = new T.InstancedMesh(
  new T.CircleGeometry(1, 5),
  new T.MeshBasicMaterial({ color: 0xd9edff }),
  850,
)
const dummy = new T.Object3D()
for (let i = 0; i < 850; i++) {
  dummy.position.set(random(-8, 8), 0.005, random(-70, 0))
  dummy.scale.set(random(0.018, 0.09), random(0.04, 0.31), 1)
  dummy.rotation.x = -Math.PI / 2
  dummy.updateMatrix()
  flecks.setMatrixAt(i, dummy.matrix)
}
scene.add(flecks)
const outfits = M.skins.map((skin) => {
  const parts = {}
  const player = M.skier(parts, skin)
  const silhouette = new T.Group()
  for (const mesh of player.children) silhouette.add(M.shadow(mesh))
  return { parts, player, silhouette, name: skin.name }
})
let selected = 0,
  preview = 0,
  player,
  silhouette,
  parts
try {
  selected = Math.max(
    0,
    outfits.findIndex(
      (item) => item.name === localStorage.getItem("tout-schuss-skin"),
    ),
  )
} catch {}
function dress(index) {
  if (player) scene.remove(player, silhouette)
  preview = (index + outfits.length) % outfits.length
  const outfit = outfits[preview]
  player = outfit.player
  silhouette = outfit.silhouette
  parts = outfit.parts
  scene.add(player, silhouette)
  $("#skinName").textContent = outfit.name
}
dress(selected)
const projection = silhouette.children[0].matrix.clone()
let landedAt = -1,
  turn = 0
const tracks = []
for (const a of [-1, 1]) {
  const geometry = new T.PlaneGeometry(0.099, 10, 1, 100)
  geometry.rotateX(-Math.PI / 2)
  const track = new T.Mesh(
    geometry,
    new T.MeshBasicMaterial({ color: 0xc2dcf5 }),
  )
  track.position.set(a * 0.265, 0.008, 5)
  scene.add(track)
  tracks.push(geometry.attributes.position)
}
const flakes = new T.InstancedMesh(
  new T.IcosahedronGeometry(1),
  new T.MeshBasicMaterial({ color: 0xffffff }),
  90,
)
scene.add(flakes)
const spray = Array.from({ length: 90 }, () => ({ age: 1 }))
const PIT = 6,
  WATER = 7
const models = [
  trees,
  M.rock(),
  M.log(),
  M.log(true),
  M.bear(),
  M.yeti(),
  M.pit(),
  M.pool(),
]
const holes = Array.from({ length: 8 }, () => new T.Vector3())
const splash = $("#splash")
let wetAt = -10
for (let i = 0; i < 32; i++) {
  const drop = document.createElement("i")
  const size = random(1, 6)
  drop.style.cssText =
    "left:" +
    random(0, 98) +
    "%;top:" +
    random(0, 96) +
    "%;width:" +
    size +
    "vmin;height:" +
    size * random(1, 1.7) +
    "vmin"
  splash.append(drop)
}
function surfaceEffects() {
  let count = 0
  for (const h of hazards) {
    if (h.type !== PIT || !h.group.visible || count === holes.length) continue
    holes[count++].set(
      h.group.position.x,
      distance - h.depth,
      1.47 * h.group.scale.x,
    )
  }
  while (count < holes.length) holes[count++].z = 0
  const age = elapsed - wetAt
  splash.hidden = age >= 2.6 || state !== "run"
  if (!splash.hidden) {
    splash.style.opacity =
      Math.min(1, age / 0.1) * (1 - T.MathUtils.smoothstep(age, 0.55, 2.6))
    for (const [i, drop] of Array.from(splash.children).entries())
      drop.style.transform = "translateY(" + age * age * (1 + (i % 4)) + "vh)"
  }
}
const boxModel = M.mystery()
const boxes = []
const powers = [
  "Bouclier",
  "Ralenti",
  "Turbo",
  "Mini-skieur",
  "Super saut",
  "Vagues",
]
let power = null,
  expires = 0
const bubble = new T.Mesh(
  new T.IcosahedronGeometry(1.42, 2),
  new T.MeshBasicMaterial({
    color: 0x26bdff,
    transparent: true,
    opacity: 0.23,
    depthWrite: false,
  }),
)
scene.add(bubble)
const label = $("#power")
function crate(pos, depth) {
  const group = place(scene, boxModel, pos, -depth)
  boxes.push({ group, depth })
}
function surprise() {
  power = powers[Math.floor(Math.random() * powers.length)]
  expires =
    elapsed +
    ({ Bouclier: 7, Vagues: 6, Turbo: 3, "Super saut": 1.1 }[power] ?? 4)
  if (power === "Super saut") {
    vertical = 8.2
    altitude = 0.01
  }
}
function updateBoxes() {
  for (let i = boxes.length - 1; i >= 0; i--) {
    const { group, depth } = boxes[i]
    const caught =
      Math.abs(distance - depth) < 0.78 &&
      Math.abs(x - group.position.x) < 0.92 &&
      altitude < 1.6 &&
      !riding
    if (caught) surprise()
    if (caught || distance - depth > 8) {
      scene.remove(group)
      boxes.splice(i, 1)
    }
  }
}
// Only the perimeter, lift and forest move outwards to open a fork.
const edges = new Map()
scene.traverse((o) => {
  if (
    !o.material ||
    o === slope ||
    o === flecks ||
    o === flakes ||
    o === bubble
  )
    return
  let root = o
  while (root.parent !== scene) root = root.parent
  if (root === player || root === silhouette) return
  if (!edges.has(o.material)) {
    const material = o.material.clone()
    material.defines = { ...material.defines, COURSE_EDGE: 1 }
    edges.set(o.material, material)
  }
  o.material = edges.get(o.material)
})
const widening = { value: new Float32Array(65) }
const bend = { value: new Float32Array(65) }
// Warp snow, shadows and scenery together, keeping the landing zone flat.
const waveStrength = { value: 0 }
const travel = { value: 0 }
const materials = new Set()
scene.traverse((o) => {
  if (o.material) materials.add(o.material)
})
for (const m of materials) {
  m.onBeforeCompile = (shader) => {
    if (m === slope.material || m === flecks.material) {
      shader.uniforms.holes = { value: holes }
      shader.vertexShader =
        "varying vec2 snowPoint;\n" +
        shader.vertexShader.replace(
          "#include <begin_vertex>",
          `
        #include <begin_vertex>
        vec4 snowLocal=vec4(transformed,1.);
        #ifdef USE_INSTANCING
          snowLocal=instanceMatrix*snowLocal;
        #endif
        snowPoint=(modelMatrix*snowLocal).xz;
      `,
        )
      shader.fragmentShader =
        "varying vec2 snowPoint; uniform vec3 holes[8];\n" +
        shader.fragmentShader.replace(
          "#include <clipping_planes_fragment>",
          `
        #include <clipping_planes_fragment>
        for(int i=0;i<8;i++){
          if(holes[i].z==0.)break;
          if(distance(snowPoint,holes[i].xy)<holes[i].z)discard;
        }
      `,
        )
    }
    shader.uniforms.travel = travel
    shader.uniforms.waveStrength = waveStrength
    shader.uniforms.bend = bend
    shader.uniforms.widening = widening
    shader.vertexShader =
      "uniform float waveStrength; uniform float travel; uniform float bend[65]; uniform float widening[65];\n" +
      shader.vertexShader.replace(
        "#include <project_vertex>",
        `
  #include <project_vertex>
  vec4 point=vec4(transformed,1.);
  #ifdef USE_INSTANCING
    point=instanceMatrix*point;
  #endif
  float d=-(modelMatrix*point).z;
  float sampleIndex=clamp((d+12.)*.5,0.,63.99);
  int k=int(sampleIndex);
  float curve=mix(bend[k],bend[k+1],fract(sampleIndex));
  mvPosition.xyz+=viewMatrix[0].xyz*curve*smoothstep(1.,4.,abs(d));
  #ifdef COURSE_EDGE
    float edge=mix(widening[k],widening[k+1],fract(sampleIndex));
    mvPosition.xyz+=viewMatrix[0].xyz*sign(modelMatrix[3].x)*edge;
  #endif
  float hill=waveStrength*1.72*(sin((d+travel)*.16)-sin(travel*.16));
  mvPosition.xyz+=viewMatrix[1].xyz*hill*smoothstep(5.,21.,d);
  gl_Position=projectionMatrix*mvPosition;`,
      )
  }
}
const jumpModels = [-1, 0, 1].map(M.ramp)
let flight = null
let ramps = [],
  altitude = 0,
  vertical = 0,
  riding = null,
  fall = null,
  route = 0,
  row = 0
function ramp(pos, depth, direction = 0) {
  const mesh = jumpModels[direction + 1].clone()
  scene.add(mesh)
  mesh.position.x = pos
  ramps.push({ mesh, depth, direction, length: rampLength(direction) })
}
const widths = [0.49, 0.89, 1.49, 0.49, 0.78, 1.04, 1.25, 1.23]
let hazards = [],
  nextRow,
  x,
  v,
  distance,
  elapsed,
  state,
  record = 0,
  previous,
  camX,
  trail,
  trailAt
try {
  record = Number(localStorage.getItem("tout-schuss")) || 0
} catch {}
const format = (n) =>
  (Math.floor(n * 10) / 10).toFixed(1).replace(".", ",") + " s"
function obstacle(type, pos, depth) {
  const size = random(0.89, 1.11)
  const group = place(
    scene,
    models[type],
    pos,
    -depth,
    size,
    type === 2 ? random(-0.24, 0.24) : 0,
  )
  if (type === PIT || type === WATER) group.children[1].visible = false
  hazards.push({
    group,
    depth,
    type,
    angle: group.children[0].rotation.y,
    height: [4.6, 1.08, 0.97, 1.11, 1.86, 2.65, 0.12, 0.08][type] * size,
    width: widths[type] * size + 0.245,
  })
}
let fork = null,
  nextFork,
  nextAnimal,
  branch = 0
const arrows = [-1, 1].map((side) => [
  M.directionSign(side, false),
  M.directionSign(side, true),
])
function forkAt(start) {
  const median = new T.Group()
  scene.add(median)
  fork = { start, median }
  const jumpSide = Math.random() < 0.5 ? -1 : 1
  for (const side of [-1, 1]) {
    const jump = side === jumpSide
    place(median, arrows[side === 1 ? 1 : 0][Number(jump)], side * 0.93, -5)
    for (let d = 12; d <= forkLength - 12; d += 4) {
      place(
        median,
        trees,
        side * (spread(d) - 1.15),
        -d,
        random(0.77, 1.26),
        random(0, 6),
      )
    }
    const lane = side * (forkWidth + 3.45)
    if (jump) {
      ramp(lane, start + 37)
      obstacle(2, lane, start + 44)
    } else {
      crate(lane, start + 35)
      obstacle(1, lane + side * 2.15, start + 27)
      obstacle(3, lane - side * 2.15, start + 54)
    }
  }
  for (let d = 8; d < forkLength - 6; d += 5)
    place(median, trees, 0, -d, random(0.9, 1.5))
  nextRow = start + forkLength + 32
  nextFork = nextRow + random(215, 315)
  route = 0
}
function widthAt(depth) {
  return fork ? spread(depth - fork.start) : 0
}

function crossing(depth, side) {
  obstacle(Math.random() < 0.5 ? 4 : 5, side * 5.45, depth)
  const h = hazards.at(-1)
  h.side = side
  h.start = Math.max(random(30, 40), speedAt(elapsed + 3) * 1.95)
  h.end = random(2, 7)
  h.walk = -1
  h.width = (h.type === 4 ? 1.19 : 0.76) * h.group.scale.x + 0.24
  const body = h.group.children[0]
  body.rotation.y = (-side * Math.PI) / 2
  h.projection = h.group.children[1].matrix.clone()
  for (const limb of body.children) h.group.add(M.shadow(limb))
  nextAnimal = depth + random(165, 260)
  walk(h)
}
function walk(h) {
  // Travel from fence to fence. The feet follow the actual distance covered.
  const progress = T.MathUtils.clamp(
    (distance - h.depth + h.start) / (h.start + h.end),
    0,
    1,
  )
  const stride = 12.8 * progress
  if (h.walk === stride) return
  h.walk = stride
  h.group.position.x = h.side * (6.4 - stride)
  const phase = (stride * 4.05) / h.group.scale.x
  const body = h.group.children[0]
  body.position.y = 0.044 * (1 - Math.cos(phase * 2))
  body.rotation.z = 0.038 * Math.sin(phase)
  body.updateMatrix()
  const shadow = h.group.children[1]
  shadow.matrix.multiplyMatrices(h.projection, body.matrix)
  shadow.matrixWorldNeedsUpdate = true
  body.children.forEach((limb, i) => {
    const cycle = phase + (limb.userData.phase < 0 ? Math.PI : 0)
    const arm = limb.position.y > 1.2
    const lift = Math.max(0, Math.sin(cycle))
    const swing = (2 / Math.PI) * Math.asin(Math.sin(cycle - Math.PI / 2))
    limb.rotation.x = -swing * (arm ? 0.67 : 0.51)
    if (!arm)
      limb.position.y =
        (h.type === 4 ? 0.79 : 0.93) +
        0.19 * lift -
        0.085 * swing * swing -
        body.position.y
    limb.updateMatrix()
    const shade = h.group.children[i + 2]
    shade.matrix.multiplyMatrices(shadow.matrix, limb.matrix)
    shade.matrixWorldNeedsUpdate = true
  })
}
function generate() {
  while (nextRow < distance + 95) {
    if (nextRow >= nextFork - 40) {
      forkAt(nextFork)
      continue
    }
    if (nextRow >= nextAnimal) {
      crossing(nextRow, Math.random() < 0.5 ? -1 : 1)
      nextRow += 32
      continue
    }
    const difficulty = 1 - Math.exp(-nextRow / 440)
    // Avoid forcing an extra lane change against the outside of a fast bend.
    const curve = centre(nextRow) - centre(nextRow - 18)
    const laneStep = Math.floor(random(-1, 2))
    if (Math.abs(curve) < 2 || laneStep * curve <= 0)
      route = T.MathUtils.clamp(route + laneStep, -2, 2)
    const slots = [-2, -1, 0, 1, 2].filter((lane) => lane !== route)
    row++
    if (row % 5 === 0) {
      const lane =
        Math.abs(route) === 2
          ? route / 2
          : route + (Math.random() < 0.5 ? 1 : -1)
      const direction =
        Math.random() < 0.4
          ? 0
          : lane === 0
            ? Math.random() < 0.5
              ? -1
              : 1
            : -Math.sign(lane)
      ramp(lane * 2.5, nextRow, direction)
      obstacle(Math.random() < 0.5 ? 1 : 2, lane * 2.5, nextRow + 7)
      nextRow += Math.max(24, speedAt(elapsed + 5) * 1.12)
      continue
    }
    if (row % 4 === 2) crate(route * 2.5, nextRow)
    const count =
      1 +
      Number(Math.random() < 0.48 + difficulty) +
      Number(Math.random() < difficulty * 0.82)
    for (let i = 0; i < count; i++) {
      const middle = slots.indexOf(0)
      const index =
        i === 0 && middle >= 0 && Math.random() < 0.32
          ? middle
          : Math.floor(Math.random() * slots.length)
      const lane = slots.splice(index, 1)[0]
      const type =
        i === 0 && row % 3 === 0
          ? Math.random() < 0.5
            ? PIT
            : WATER
          : Math.floor(Math.random() * 4)
      obstacle(type, lane * 2.5 + random(-0.18, 0.18), nextRow)
      if (type === 2)
        for (let k = slots.length - 1; k >= 0; k--)
          if (Math.abs(slots[k] - lane) === 1) slots.splice(k, 1)
      if (!slots.length) break
    }
    nextRow += random(18, 22) - 2 * difficulty
  }
}
function speedAt(seconds) {
  return 10 + 22 * (1 - Math.exp(-seconds / 28))
}
function jump(dt, speed) {
  if (!riding && altitude === 0) {
    riding =
      ramps.find(
        (r) =>
          r.depth - distance <= r.length &&
          r.depth - distance > r.length - speed * dt - 0.001 &&
          Math.abs(x - r.mesh.position.x) < 1.72,
      ) || null
  }
  const path = riding || flight
  if (path) {
    const z = path.depth - distance
    const drift =
      offset(path.direction, z) - offset(path.direction, z + speed * dt)
    const limit = 5.45 + widthAt(distance)
    x = T.MathUtils.clamp(x + drift, -limit, limit)
  }
  if (riding) {
    const left = riding.depth - distance
    altitude = 1.15 * (1 - Math.max(0, left) / riding.length)
    if (
      left <= 0 ||
      Math.abs(x - riding.mesh.position.x - offset(riding.direction, left)) >
        1.78
    ) {
      flight = left <= 0 ? riding : null
      vertical = left <= 0 ? 7.3 : 1.5
      riding = null
    }
  } else if (altitude > 0) {
    vertical -= (power === "Super saut" && !flight ? 25 : 17) * dt
    altitude = Math.max(0, altitude + vertical * dt)
    if (!altitude) {
      flight = null
      landedAt = elapsed
      for (let i = 0; i < 32; i++) {
        const side = i % 2 ? 1 : -1
        Object.assign(spray[i], {
          age: 0,
          x: x + side * 0.27,
          z: distance,
          dx: side * random(1.1, 3.8) - v * 0.18,
          dy: random(1.25, 3.35),
        })
      }
      vertical = 0
    }
  }
}
function reset() {
  if (fork) scene.remove(fork.median)
  fork = null
  branch = 0
  nextFork = 112
  wetAt = -10
  power = null
  for (const b of boxes) scene.remove(b.group)
  boxes.length = 0
  flight = null
  landedAt = -1
  turn = 0
  fall?.remove()
  fall = null
  player.visible = silhouette.visible = true
  for (const r of ramps) scene.remove(r.mesh)
  ramps = []
  altitude = vertical = route = row = 0
  riding = null
  for (const h of hazards) scene.remove(h.group)
  hazards = []
  x = v = distance = elapsed = camX = trailAt = 0
  trail = Array(101).fill(0)
  for (const p of spray) p.age = 1
  crate(0, 6.6)
  obstacle(0, -4.65, 2.9)
  obstacle(1, 3.8, 3.7)
  obstacle(2, -2.8, 10)
  obstacle(0, 3.6, 15)
  obstacle(3, -4.25, 19)
  obstacle(1, 0, 27)
  ramp(0, 20)
  obstacle(PIT, -3.3, 34)
  obstacle(WATER, 2.65, 34)
  obstacle(2, 0, 42)
  crossing(50, -1)
  ramp(2.5, 63, -1)
  obstacle(1, 0, 70)
  obstacle(WATER, -2.8, 87)
  obstacle(PIT, 3.8, 91)
  nextRow = 88
  generate()
}
const keys = new Set()
let touch = null,
  sound = true
try {
  sound = localStorage.getItem("tout-schuss-audio") !== "off"
} catch {}
function menu(mode) {
  state = mode
  glide(false)
  const choosing = mode === "skins"
  for (const h of hazards) h.group.visible = !choosing
  for (const r of ramps) r.mesh.visible = !choosing
  for (const b of boxes) b.group.visible = !choosing
  const playing = mode === "run",
    home = mode === "home",
    lost = mode === "lost"
  keys.clear()
  touch = null
  $("main").hidden = playing
  $("#allGames").hidden = !home
  $("h1").hidden = !home
  $("section").hidden = home || choosing
  $("#wardrobe").hidden = $("#choose").hidden = !choosing
  $("#play").hidden = choosing
  $("#home").hidden = home
  $("#skins").hidden = !home
  $("#help").hidden = choosing || lost
  $("#pause").hidden = $("#timer").hidden = !playing
  $("#play span").textContent = home ? "Jouer" : lost ? "Rejouer" : "Reprendre"
  $("h2").textContent = lost ? "Chute !" : "Pause"
  $("#score").textContent = format(elapsed)
  $("p").textContent =
    lost && elapsed > record ? "Nouveau record !" : "Record · " + format(record)
  if (lost) {
    record = Math.max(record, elapsed)
    try {
      localStorage.setItem("tout-schuss", record)
    } catch {}
  }
  $("#best").textContent = format(record)
}
function play() {
  if (!["home", "lost", "paused"].includes(state)) return
  if (state === "lost") reset()
  if (sound) startSnow()
  previous = performance.now()
  menu("run")
}
$("#play").onclick = play
function backHome() {
  if (state === "skins") {
    dress(selected)
    menu("home")
  } else openHub()
}
$("#home").onclick = backHome
$("#skins").onclick = () => menu("skins")
$("#prev").onclick = () => dress(preview - 1)
$("#next").onclick = () => dress(preview + 1)
function choose() {
  selected = preview
  try {
    localStorage.setItem("tout-schuss-skin", outfits[selected].name)
  } catch {}
  menu("home")
}
$("#choose").onclick = choose
$("#pause").onclick = () => menu("paused")
function showAudio() {
  $("#audio").setAttribute("aria-pressed", String(sound))
  $("#waves").setAttribute(
    "d",
    sound ? "M16 9q3 3 0 6M19 5q6 7 0 14" : "M16 9l6 6m0-6-6 6",
  )
}
showAudio()
$("#audio").onclick = () => {
  sound = !sound
  if (sound && state === "run") startSnow()
  if (!sound) glide(false)
  showAudio()
  try {
    localStorage.setItem("tout-schuss-audio", sound ? "on" : "off")
  } catch {}
}
window.addEventListener("keydown", (e) => {
  if (state === "hub") {
    if (e.code === "ArrowLeft")
      (document.activeElement === $("#wildLink")
        ? $("#manorLink")
        : $("#skiLink")
      ).focus()
    if (e.code === "ArrowRight")
      (document.activeElement === $("#manorLink")
        ? $("#wildLink")
        : $("#manorLink")
      ).focus()
    return
  }
  if (state === "wild" || state === "manor" || e.repeat) return
  if (state === "home" && e.code === "Escape") openHub()
  if (
    (e.code === "Space" || e.code === "Enter") &&
    e.target instanceof HTMLButtonElement &&
    e.target.matches(":focus-visible")
  )
    return
  if (state === "skins") {
    if (e.code === "Escape") backHome()
    if (e.code === "ArrowLeft") dress(preview - 1)
    if (e.code === "ArrowRight") dress(preview + 1)
    if (e.code === "Enter" || e.code === "Space") choose()
    return
  }
  if (e.code === "Escape" && state === "lost") backHome()
  if (e.code === "Escape" && state === "run") menu("paused")
  if (e.code === "Space" || e.code === "Enter") {
    e.preventDefault()
    play()
  }
  keys.add(e.key.toLowerCase())
})
window.addEventListener("keyup", (e) => keys.delete(e.key.toLowerCase()))
window.addEventListener("blur", () => {
  if (state === "run") menu("paused")
})
if (matchMedia("(pointer:coarse)").matches)
  $("#help").textContent = "Maintiens à gauche ou à droite pour skier"
const surface = $("#game")
surface.onpointerdown = (e) => {
  if (state !== "run") return
  surface.setPointerCapture(e.pointerId)
  touch = e.clientX
}
surface.onpointermove = (e) => {
  if (touch !== null) touch = e.clientX
}
surface.onlostpointercapture = () => (touch = null)
function impact(h, speed) {
  state = "fall"
  $("#pause").hidden = true
  $("#timer").textContent = format(elapsed)
  pose()
  h.group.position.z = distance - h.depth
  player.visible = silhouette.visible = false
  fall = crash(scene, parts, player, h, speed, v)
  fall.advance(0)
  for (const p of spray)
    Object.assign(p, {
      age: 0,
      x,
      z: distance,
      dx: random(-5, 5),
      dy: random(1, 5),
    })
}
function step(dt) {
  if (elapsed >= expires) power = null
  const multiplier = power === "Ralenti" ? 0.67 : power === "Turbo" ? 1.26 : 1
  const speed = T.MathUtils.clamp(speedAt(elapsed) * multiplier, 9.5, 35)
  const dir =
    touch === null
      ? Number(keys.has("arrowright") || keys.has("d")) -
        Number(keys.has("arrowleft") || keys.has("q") || keys.has("a"))
      : Math.sign(touch - innerWidth / 2)
  v = steer(v, dir, speed, dt)
  elapsed += dt
  const prior = centre(distance)
  const previousWidth = widthAt(distance)
  distance += dt * speed
  // Follow part of the bend at high speed, leaving room to steer around hazards.
  const drift =
    riding || flight ? 0 : (prior - centre(distance)) * Math.min(1, 20 / speed)
  const width = widthAt(distance)
  if (fork && distance >= fork.start && distance < fork.start + forkLength) {
    if (!branch) {
      branch = Math.sign(x + 0.12 * v) || 1
    }
    x += branch * (width - previousWidth) + v * dt + drift * 0.15
    // Keep the skier on the chosen side of the wooded island.
    const progress = distance - fork.start
    const clearance =
      T.MathUtils.smoothstep(progress, 0, 5) *
      (2.1 - 1.37 * T.MathUtils.smoothstep(progress, 6, 13))
    if (branch * x < width + clearance) {
      x = branch * (width + clearance)
      if (v * branch < 0) v = 0
    }
  } else {
    branch = 0
    x += v * dt + drift
  }
  if (fork && distance > fork.start + forkLength + 12) {
    scene.remove(fork.median)
    fork = null
  }
  const forkTurn = (branch * (width - previousWidth)) / (speed * dt)
  const lean = T.MathUtils.clamp(
    v / (7.35 + (speed - 10) * 0.13) + forkTurn * 1.65,
    -1,
    1,
  )
  turn += (lean - turn) * (1 - Math.exp(-dt * 12))
  jump(dt, speed)
  updateBoxes()
  camX += (x - camX) * (1 - Math.exp(-dt * (branch ? 13 : 8)))
  while (distance - trailAt >= 0.1) {
    trail.unshift(altitude > 0 ? null : x)
    trail.pop()
    trailAt += 0.1
  }
  for (const p of spray) {
    p.age += dt
    if (
      !altitude &&
      p.age > 0.45 &&
      Math.random() < dt * (0.6 + Math.abs(v) * 0.52)
    ) {
      const side = Math.random() < 0.5 ? -1 : 1
      Object.assign(p, {
        age: 0,
        x: x + side * 0.26,
        z: distance,
        dx: side * random(0.2, 2) - v * 0.27,
        dy: random(0.6, 2.8),
      })
    }
  }
  if (Math.abs(x) > 6.48 + width && power === "Bouclier") {
    power = null
    x = Math.sign(x) * (6.26 + width)
    v = -Math.sign(x) * 4.5
  } else if (Math.abs(x) > 6.48 + width) {
    const side = Math.sign(x)
    const group = new T.Group()
    group.position.x = side * (6.95 + width)
    impact(
      { group, angle: Math.PI / 2, depth: distance, height: 1, width: 3 },
      speed,
    )
    return
  }
  for (const h of hazards) {
    if (h.side) walk(h)
    const dx = x - h.group.position.x,
      dz = h.depth - distance
    if (h.type === PIT || h.type === WATER) {
      if (h.touched || altitude > 0.1 || Math.hypot(dx, dz) > h.width - 0.18)
        continue
      h.touched = true
      if (power === "Bouclier") {
        power = null
        continue
      }
      if (h.type === WATER) {
        wetAt = elapsed
        continue
      }
      h.pit = true
      impact(h, speed)
      return
    }
    const c = Math.cos(h.angle),
      s = Math.sin(h.angle)
    if (
      altitude < h.height &&
      Math.abs(dz * c + dx * s) < 0.85 &&
      Math.abs(dx * c - dz * s) < h.width - (power === "Mini-skieur" ? 0.14 : 0)
    ) {
      if (power === "Bouclier") {
        power = null
        scene.remove(h.group)
        hazards.splice(hazards.indexOf(h), 1)
        return
      }
      impact(h, speed)
      return
    }
  }
  hazards = hazards.filter((h) => {
    if (distance - h.depth < 9) return true
    scene.remove(h.group)
    return false
  })
  ramps = ramps.filter((r) => {
    if (distance - r.depth < 10) return true
    scene.remove(r.mesh)
    return false
  })
  generate()
}
function pose() {
  const path = riding || flight
  const yaw = path
    ? Math.atan(rampSlope(path.direction, path.depth - distance))
    : 0
  const air = tuck(altitude, vertical, riding)
  const since = elapsed - landedAt
  const landing = since < 0.39 ? Math.sin((since * Math.PI) / 0.39) ** 2 : 0
  animateSkier(
    parts,
    T.MathUtils.clamp(turn + yaw * 1.55, -1, 1),
    elapsed,
    distance,
    air,
    landing,
    riding ? Math.sin((altitude / 1.15) * Math.PI) : 0,
  )
  player.scale.setScalar(power === "Mini-skieur" ? 0.55 : 1)
  player.position.set(x, altitude, 0)
  player.rotation.set(
    riding ? Math.atan(1.15 / riding.length) : vertical * 0.029,
    -turn * 0.41 - yaw,
    0,
  )
  silhouette.visible = !riding
}
function render(t) {
  if (!fall) pose()
  atmosphere(distance, $("#sky"), scene, slope)
  surfaceEffects()
  waveStrength.value =
    power === "Vagues"
      ? T.MathUtils.smoothstep(
          Math.min(expires - elapsed, 6 - expires + elapsed),
          0,
          0.55,
        )
      : 0
  travel.value = distance
  const here = centre(distance)
  if (fork) fork.median.position.z = distance - fork.start
  for (let i = 0; i < bend.value.length; i++) {
    const depth = distance + i * 2 - 12
    bend.value[i] = centre(depth) - here
    widening.value[i] = widthAt(depth)
  }
  bubble.visible = power === "Bouclier" && !fall
  bubble.position.set(x, altitude + 1.05, 0)
  label.hidden = state !== "run" || !power
  if (!label.hidden) {
    const text =
      power === "Super saut"
        ? power
        : power + " · " + Math.max(1, Math.ceil(expires - elapsed)) + " s"
    if (text !== label.textContent) label.textContent = text
  }
  for (const { group, depth } of boxes) {
    group.position.z = distance - depth
    group.children[0].position.y = 0.94 + 0.12 * Math.sin(elapsed * 4 + depth)
    group.children[0].rotation.y = 0.34 * Math.sin(elapsed * 2 + depth)
  }
  for (const r of ramps) r.mesh.position.z = distance - r.depth
  if (state === "skins") {
    camera.position.set(0, 2.52, 4.95)
    player.rotation.y = Math.sin(t * 0.001) * 0.32
  } else
    camera.position.set(
      camX * (branch ? 1 : 0.93),
      4.02 + altitude * 0.62,
      7.23,
    )
  if (!fall) {
    player.updateMatrixWorld()
    player.children.forEach((mesh, i) => {
      const shade = silhouette.children[i]
      shade.matrix.multiplyMatrices(projection, mesh.matrixWorld)
      shade.matrixWorldNeedsUpdate = true
    })
  }
  for (const h of hazards) {
    h.group.position.z = distance - h.depth
  }
  scenery.forEach((g, i) => {
    g.position.z = ((distance + 108 - 18 * i + 84) % 108) - 84
    decorate(g, distance)
  })
  cabins.forEach(
    ({ c, side, offset }) =>
      (c.position.z =
        ((distance + offset + 120 + ((t * 0.002 * side) % 120) + 120) % 120) -
        109),
  )
  flecks.position.z = (distance % 35) + 6
  for (const attr of tracks) {
    for (let i = 0; i <= 100; i++) {
      const y = trail[i] === null ? -0.1 : 0
      attr.setY(i * 2, y)
      attr.setY(i * 2 + 1, y)
      attr.setX(i * 2, (trail[i] ?? x) - 0.05)
      attr.setX(i * 2 + 1, (trail[i] ?? x) + 0.05)
    }
    attr.needsUpdate = true
  }
  spray.forEach((p, i) => {
    const a = p.age
    if (a > 0.45) dummy.scale.setScalar(0)
    else {
      dummy.position.set(
        p.x + p.dx * a,
        0.12 + p.dy * a - 5 * a * a,
        distance - p.z + 0.67,
      )
      dummy.scale.setScalar(0.05 * (1 - a / 0.45))
    }
    dummy.updateMatrix()
    flakes.setMatrixAt(i, dummy.matrix)
  })
  flakes.instanceMatrix.needsUpdate = true
  if (state === "run" && $("#timer").textContent !== format(elapsed))
    $("#timer").textContent = format(elapsed)
  renderer.render(scene, camera)
}
const manor = createManor(renderer, openHub, () => sound)
let coversDirty = true
window.addEventListener("resize", () => {
  coversDirty = true
})
function openHub() {
  glide(false)
  document.body.classList.remove("inManor")
  document.body.classList.add("hubOpen")
  document.title = "Choisis ton jeu"
  $("#hub").hidden = false
  $("#power").hidden = $("#splash").hidden = true
  keys.clear()
  state = "hub"
  coversDirty = true
}
$("#allGames").onclick = openHub
function closeHub(title) {
  document.body.classList.remove("hubOpen")
  $("#hub").hidden = true
  document.title = title
}
$("#skiLink").onclick = () => {
  closeHub("Tout Schuss !")
  menu("home")
}
$("#manorLink").onclick = () => {
  closeHub("Le Manoir des Brumes")
  state = "manor"
  document.body.classList.add("inManor")
  manor.enter()
}
const wild = safari(renderer, openHub, () => sound)
$("#wildLink").onclick = () => {
  closeHub("Terre sauvage")
  state = "wild"
  document.body.classList.add("inManor")
  wild.enter()
}
function covers() {
  reset()
  const ski = $("#skiLink canvas"),
    horror = $("#manorLink canvas"),
    jungle = $("#wildLink canvas")
  const ratio = Math.min(2, devicePixelRatio)
  const w = Math.round(ski.clientWidth * ratio),
    h = Math.round(ski.clientHeight * ratio)
  if (!w || !h) return
  for (const canvas of [ski, horror, jungle]) {
    canvas.width = w
    canvas.height = h
  }
  renderer.setPixelRatio(1)
  renderer.setSize(w, h, false)
  camera.aspect = w / h
  camera.fov = 58
  camera.updateProjectionMatrix()
  turn = 0.66
  render(4000)
  camera.position.set(-0.84, 2.85, 4.95)
  camera.rotation.x = -0.19
  renderer.render(scene, camera)
  const ctx = ski.getContext("2d")
  const gradient = ctx.createLinearGradient(0, 0, 0, h * 0.32)
  gradient.addColorStop(0, "#258bf3")
  gradient.addColorStop(1, "#d1efff")
  ctx.fillStyle = gradient
  ctx.fillRect(0, 0, w, h)
  ctx.drawImage($("#sky"), 0, 0, w, h * 1.14)
  ctx.drawImage(renderer.domElement, 0, 0)
  turn = 0
  manor.cover(w / h)
  horror.getContext("2d").drawImage(renderer.domElement, 0, 0)
  wild.cover(w / h)
  jungle.getContext("2d").drawImage(renderer.domElement, 0, 0)
  resize()
  coversDirty = false
}
function frame(t) {
  if (state === "hub") {
    if (coversDirty) covers()
    previous = t
    requestAnimationFrame(frame)
    return
  }
  if (state === "manor" || state === "wild") {
    ;(state === "wild" ? wild : manor).frame(t)
    previous = t
    requestAnimationFrame(frame)
    return
  }
  let dt = Math.max(0, (t - previous) / 1000)
  if (dt > 1 && state === "run") menu("paused")
  previous = t
  while (state === "run" && dt > 0) {
    const sub = Math.min(dt, 1 / 100)
    step(sub)
    dt -= sub
  }
  if (state === "fall") {
    for (const p of spray) p.age += dt
    if (fall.advance(Math.min(dt, 0.1))) menu("lost")
  }
  glide(
    state === "run" && sound && !riding,
    speedAt(elapsed),
    v,
    altitude > 0,
    altitude,
  )
  render(t)
  requestAnimationFrame(frame)
}
openHub()
requestAnimationFrame(frame)
