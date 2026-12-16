import * as T from "three"
import { skier, skins } from "./models"
import { animateSkier } from "./motion"

const { sin, cos, PI } = Math
const finish = 400
const bend = (d) => 3 * sin(d * 0.057) + 1.2 * sin(d * 0.11)
const rise = (d) => 0.8 * cos(0.085 * d) - 0.055 * d
const bank = (x) => 0.016 * x * x

export function bellyRun(renderer) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(64, 1, 0.08, 96)
  scene.background = new T.Color(0x430b2b)
  scene.fog = new T.FogExp2(0x611228, 0.038)
  scene.add(new T.HemisphereLight(0xffe6dc, 0xea8596, 1.6))
  const sun = new T.DirectionalLight(0xffead9, 1.9)
  sun.position.set(-5, 9, 3)
  scene.add(sun)
  const lights = [0xff8664, 0xff4848, 0xffb161].map((c) => {
    const light = new T.PointLight(c, 84, 21, 1.6)
    scene.add(light)
    return light
  })
  const canvas = document.createElement("canvas")
  canvas.width = canvas.height = 256
  const pen = canvas.getContext("2d")
  pen.fillStyle = "#f1d8dd"
  pen.fillRect(0, 0, 256, 256)
  for (let i = 0; i < 2700; i++) {
    pen.fillStyle = i % 3 ? "#ffd9c425" : "#7f194023"
    pen.beginPath()
    pen.ellipse(
      Math.random() * 256,
      Math.random() * 256,
      Math.random() * 3,
      Math.random() * 9,
      Math.random(),
      0,
      2 * PI,
    )
    pen.fill()
  }
  const film = new T.CanvasTexture(canvas)
  film.wrapS = film.wrapT = T.RepeatWrapping
  // Use a continuous cross section for the folds of the stomach and the skiable floor.
  function surface(wall) {
    const width = wall ? 80 : 36,
      rows = 1550
    const p = [],
      tint = [],
      index = [],
      uv = []
    for (let j = 0; j <= rows; j++) {
      const d = j * 0.3 - 12
      for (let i = 0; i <= width; i++) {
        const u = i / width,
          a = 2 * PI * u
        const fold =
          sin(d * 1.16 + sin(a * 4 + d * 0.31) * 1.3) +
          0.48 * cos(11 * a + d * 0.85) +
          0.22 * sin(d * 3 + 17 * a)
        const r = 8.85 + 0.52 * fold + 0.32 * sin(a * 7 + d * 0.24)
        const x = wall ? r * sin(a) : 20 * u - 10
        const y = wall
          ? 5.55 - r * cos(a)
          : bank(x) + 0.018 * sin(7 * x + d * 0.83) * sin(d * 3.2)
        uv.push(u * (wall ? 8 : 4), d * 0.17)
        p.push(bend(d) + x, rise(d) + y, -d)
        const c = wall
          ? new T.Color(0x8c1f3a).lerp(
              new T.Color(0xfa7660),
              0.48 + 0.25 * fold,
            )
          : new T.Color(0xfaa98b).lerp(
              new T.Color(0x992440),
              0.18 +
                0.48 * Math.abs(x / 7) +
                0.095 * sin(4 * x + sin(d * 0.5)) +
                0.08 * sin(d * 2 + x),
            )
        if (!wall && Math.abs(Math.abs(x) - 5.56) < 0.12) c.set(0xffdf8d)
        tint.push(c.r, c.g, c.b)
        if (i < width && j < rows) {
          const k = j * (width + 1) + i
          index.push(
            k,
            k + 1,
            k + width + 1,
            k + 1,
            k + width + 2,
            k + width + 1,
          )
        }
      }
    }
    const geo = new T.BufferGeometry()
    geo.setAttribute("position", new T.Float32BufferAttribute(p, 3))
    geo.setAttribute("color", new T.Float32BufferAttribute(tint, 3))
    geo.setAttribute("uv", new T.Float32BufferAttribute(uv, 2))
    geo.setIndex(index)
    geo.computeVertexNormals()
    const obj = new T.Mesh(
      geo,
      new T.MeshPhongMaterial({
        map: film,
        bumpMap: film,
        bumpScale: wall ? 0.091 : 0.036,
        vertexColors: true,
        side: T.DoubleSide,
        shininess: wall ? 37 : 80,
        specular: 0x9c6264,
      }),
    )
    scene.add(obj)
  }
  surface(true)
  surface(false)
  const sphere = new T.SphereGeometry(1, 18, 12)
  const acid = new T.MeshPhongMaterial({
    color: 0x64ff25,
    emissive: 0x40880a,
    specular: 0xffffff,
    shininess: 70,
  })
  const bone = new T.MeshStandardMaterial({ color: 0xffedc4 })
  const jump = new T.MeshPhongMaterial({ color: 0x22dbde, emissive: 0x047788 })
  const foam = new T.MeshBasicMaterial({ color: 0xfffee4 })
  function oval(parent, mat, x, y, z, w, h, b) {
    const o = new T.Mesh(sphere, mat)
    o.scale.set(w, h, b)
    o.position.set(x, y, z)
    parent.add(o)
    return o
  }
  const gates = []
  for (let i = 0; i < 17; i++) {
    const d = 43 + i * 21
    const free = [1, 0, -1, 1, 1, 0, -1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 0][i]
    for (const lane of [-1, 0, 1]) {
      const pad = lane === free && i % 4 === 2
      if (!pad && (lane === free || (i < 4 && lane !== [0, 1, 0, -1][i])))
        continue
      const x = lane * 3.52,
        g = new T.Group()
      g.position.set(bend(d) + x, rise(d) + bank(x), -d)
      scene.add(g)
      const bubble = !pad && (i + lane) % 2 === 0
      if (pad) {
        oval(g, jump, 0, 0, 0, 1.53, 0.29, 1.85)
        for (let j = 0; j < 2; j++)
          for (const a of [-1, 1]) {
            const arrow = new T.Mesh(new T.BoxGeometry(0.92, 0.064, 0.21), foam)
            arrow.position.set(a * 0.38, 0.31, j * 0.62 - 0.15)
            arrow.rotation.y = -a * 0.51
            g.add(arrow)
          }
      } else if (bubble) {
        oval(g, acid, 0, 0.03, 0, 1.55, 0.18, 1.24)
        oval(g, acid, 0.08, 0.56, 0, 0.96, 1.13, 0.91)
        oval(g, acid, -0.87, 0.26, 0.23, 0.47, 0.54, 0.51)
        oval(g, foam, -0.32, 1.23, 0.57, 0.13, 0.21, 0.08)
      } else {
        const shaft = new T.Mesh(
          new T.CylinderGeometry(0.28, 0.29, 2.4, 14),
          bone,
        )
        shaft.position.y = 0.69
        shaft.rotation.z = 1.36
        g.add(shaft)
        for (const a of [-1, 1])
          for (const b of [-1, 1])
            oval(
              g,
              bone,
              a * 1.04,
              0.69 - a * 0.21 + b * 0.255,
              0,
              0.43,
              0.42,
              0.45,
            )
      }
      gates.push({ g, x, d, pad, bubble })
    }
  }
  const lightAtEnd = new T.Mesh(new T.CircleGeometry(10, 48), foam)
  lightAtEnd.visible = false
  lightAtEnd.position.set(bend(finish), rise(finish) + 4, -finish - 3)
  scene.add(lightAtEnd)
  const parts = {},
    rider = skier(parts, skins[1])
  // The snow course modifies its shared material to bend the piste.
  // This tunnel already curves in world space, so use an unmodified copy.
  const suit = rider.children[0].material.clone()
  for (const part of rider.children) part.material = suit
  scene.add(rider)
  const shade = oval(
    scene,
    new T.MeshBasicMaterial({
      color: 0x510c26,
      transparent: true,
      opacity: 0.38,
    }),
    0,
    0,
    0,
    0.64,
    0.035,
    1.2,
  )
  const specks = new T.InstancedMesh(
    sphere,
    new T.MeshBasicMaterial({ color: 0xffe4c4 }),
    36,
  )
  const dummy = new T.Object3D()
  specks.frustumCulled = false
  scene.add(specks)
  let t, d, x, v, hp, hit, launch
  const meter = document.querySelector("#gutMeter"),
    life = document.querySelector("#gutLife"),
    tip = document.querySelector("#gutTip")
  function reset() {
    t = d = x = v = 0
    hp = 3
    hit = launch = -5
    for (const gate of gates) gate.used = false
  }
  function frame(dt, dir) {
    t += dt
    const last = d
    d += dt * (14 + (11 * d) / finish)
    v += (dir * 12 - v) * (1 - Math.exp(-dt * 9))
    x = T.MathUtils.clamp(x + v * dt, -5.12, 5.12)
    const jumpTime = t - launch
    const height = Math.max(0, 5.4 * jumpTime * (1.55 - jumpTime))
    for (const o of gates) {
      const gap = o.d - d
      o.g.visible = gap > -6 && gap < 65
      if (!o.g.visible) continue
      if (o.bubble) o.g.scale.y = 1 + 0.1 * sin(t * 5 + o.d)
      if (
        dt > 0 &&
        !o.used &&
        gap < 1.1 &&
        o.d >= last - 1 &&
        Math.abs(x - o.x) < 1.76 &&
        height < 0.92
      ) {
        o.used = true
        if (o.pad) launch = t
        else if (t - hit > 1.3) {
          hit = t
          hp--
        }
      }
    }
    const y = rise(d) + bank(x)
    rider.position.set(bend(d) + x, y + height + 0.04, -d)
    rider.rotation.set(
      0.13 * cos(jumpTime * 2) * Math.min(1, height) - 0.055,
      -v * 0.033,
      0.028 * x,
    )
    rider.visible = t - hit > 0.82 || Math.floor(t * 13) % 2 === 0
    animateSkier(parts, v / 12, t, d, Math.min(1, height), 0, 0)
    shade.position.set(rider.position.x, y + 0.048, -d)
    shade.material.opacity = 0.39 / (height + 1)
    for (let i = 0; i < 36; i++) {
      const u = (t * 2.3 + i * 0.193) % 1,
        side = i % 2 ? 1 : -1
      dummy.position.set(
        rider.position.x + side * (0.21 + u * 0.58),
        y + 0.08 + sin(u * PI) * 0.32,
        -d + 0.37 + u * 2,
      )
      dummy.scale.setScalar(height > 0.1 ? 0 : 0.048 * (1 - u))
      dummy.updateMatrix()
      specks.setMatrixAt(i, dummy.matrix)
    }
    specks.instanceMatrix.needsUpdate = true
    lights.forEach((l, i) => {
      const ahead = d + i * 14
      l.position.set(bend(ahead) + sin(t + i) * 2, rise(ahead) + 4, -ahead)
      l.intensity = 76 + 17 * sin(t * 3 + i)
    })
    camera.aspect = innerWidth / innerHeight
    camera.fov = camera.aspect < 0.82 ? 87 : 65
    camera.updateProjectionMatrix()
    camera.position.set(
      bend(d - 4) + x * (camera.aspect < 0.82 ? 0.83 : 0.6),
      rise(d - 5) + 3.42 + height * 0.36,
      -d + 5.25,
    )
    camera.lookAt(
      bend(d + 8) + x * (camera.aspect < 0.82 ? 0.62 : 0.43),
      rise(d + 8) + 0.94,
      -d - 8,
    )
    camera.rotateZ(
      -v * 0.004 + Math.max(0, 0.35 - t + hit) * 0.12 * sin(t * 53),
    )
    lightAtEnd.visible = d > 343
    scene.fog.density = 0.038 * Math.min(1, Math.max(0, finish - d) / 24)
    renderer.shadowMap.enabled = false
    renderer.render(scene, camera)
    meter.textContent = Math.max(0, Math.ceil(finish - d)) + " m"
    life.textContent = "♥".repeat(hp) + "♡".repeat(3 - hp)
    tip.textContent =
      t - hit < 0.7
        ? "Aïe !"
        : height > 0.25
          ? "Saut !"
          : t < 4.2
            ? "←  Évite les os et l’acide  →"
            : t < 6.2
              ? "Bleu = tremplin"
              : d > 365
                ? "Vers la lumière !"
                : ""
    return !hp ? "lost" : d >= finish ? "out" : null
  }
  return { reset, frame }
}
