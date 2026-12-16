import { createScare, prepareScare } from "./scare"
import { chase } from "./pursuit"
import * as T from "three"
import { mansion } from "./manor-scene"
import { blocked, navigation, keys, roomAt, floorY } from "./manor-map"
import "./manor.css"

const $ = (s) => document.querySelector(s)
const distance = (a, b) => Math.hypot(a.x - b.x, a.z - b.z)
const coarse = matchMedia("(pointer:coarse)").matches
const clamp = T.MathUtils.clamp
const destinations = [
  { x: -6.9, z: 4 },
  { x: 0, z: -4.8 },
  { x: 43, z: -3.95 },
  { x: 8, z: -10.35 },
]
const objectives = [
  "Clé bleue · Salon",
  "Clé rouge · Bibliothèque",
  "Clé dorée · Suite à l’étage",
  "Sortie · Après la galerie",
]

export function createManor(renderer, leave, sound) {
  const { scene, camera, map, items, hunter, legs, red, lantern, beam } =
    mansion()
  const scare = createScare(hunter)
  let pursue = chase()
  const canvas = renderer.domElement,
    stick = $("#stick"),
    button = $("#use")
  const held = new Set(),
    player = camera.position,
    enemy = hunter.position
  let mode = "off",
    count = 0,
    time = 0,
    previous = 0,
    wake = Infinity,
    yaw = 0,
    pitch = 0,
    pace = 0
  let hidden = null,
    trail = null,
    patrol = 0,
    listenAt = 0
  const stops = [
    { x: 13.5, z: 4 },
    { x: 0, z: 4 },
    { x: -8, z: 2 },
    { x: 8, z: -4 },
    { x: 27, z: 0 },
    { x: 43, z: 0 },
    { x: 35, z: 6 },
  ]
  let nav,
    guide,
    pursuit,
    rethink = 0,
    target = null,
    drag = null,
    thumb = null,
    sx = 0,
    sy = 0
  function clearInput() {
    held.clear()
    drag = thumb = null
    sx = sy = 0
    stick.firstElementChild.style.transform = ""
    if (document.pointerLockElement === canvas) document.exitPointerLock()
  }
  function routes() {
    nav = navigation(map.solids)
    // Plan through locks whose keys have already been collected.
    guide = navigation(
      map.solids.filter((b) => b.lock === undefined || b.lock >= count),
    ).field(destinations[count])
    rethink = 0
    $("#task").textContent = objectives[count]
  }
  function reset() {
    time = count = pace = yaw = pitch = 0
    hidden = trail = null
    listenAt = patrol = 0
    lantern.intensity = 3.3
    beam.intensity = 19
    wake = Infinity
    pursue = chase()
    player.set(0, 1.63, 6.45)
    enemy.set(10.3, 0, 2.1)
    for (const door of map.doors) {
      door.open = false
      door.panel.rotation.y = 0
    }
    for (const item of items) item.object.visible = item.light.visible = true
    target = null
    routes()
  }
  function screen(next) {
    mode = next
    clearInput()
    const playing = mode === "run"
    $("#explore").hidden = !playing
    $("#manorMenu").hidden = playing
    $("#shade").style.removeProperty("--danger")
    if (playing) {
      previous = performance.now()
      return
    }
    $("#manorMenu").classList.toggle("intro", next === "intro")
    const intro = next === "intro",
      pause = next === "pause",
      won = next === "won"
    $("#chapter").textContent = intro
      ? "Jeu 02  ·  Évasion"
      : Math.floor(time) + " s  ·  " + count + " / 3 clés"
    $("#manorTitle").innerHTML = intro
      ? "Le Manoir<br><em>des Brumes</em>"
      : pause
        ? "Pause"
        : won
          ? "À l’air libre"
          : "Rattrapé !"
    $("#story").textContent = intro
      ? "Explore les deux niveaux et trouve les trois clés. La première réveille le Veilleur. Cache-toi dans les armoires ou sous les lits."
      : pause
        ? objectives[count]
        : won
          ? "Tu as quitté le manoir avant que le Veilleur ne te rattrape."
          : "Le Veilleur t’a trouvé. Essaie de faire le tour des pièces pour le semer."
    $("#bindings").innerHTML =
      intro || pause
        ? coarse
          ? "Joystick pour marcher · Glisse pour regarder<br>Touche le bouton pour interagir ou te cacher."
          : "ZQSD ou WASD pour marcher · E pour interagir<br>Souris ou flèches pour regarder · Échap pour la pause"
        : ""
    $("#begin").textContent = intro ? "Entrer" : pause ? "Reprendre" : "Rejouer"
  }
  function enter() {
    $("#manor").hidden = false
    reset()
    screen("intro")
  }
  $("#leave").onclick = () => {
    clearInput()
    mode = "off"
    $("#manor").hidden = true
    leave()
  }
  function begin() {
    if (mode === "off" || mode === "run") return
    if (mode !== "pause") reset()
    if (sound()) prepareScare()
    screen("run")
  }
  $("#begin").onclick = begin
  $("#stop").onclick = () => screen("pause")
  function interact() {
    if (mode !== "run" || !target) return
    if (hidden) {
      player.copy(hidden.entry)
      yaw = hidden.yaw
      pitch = hidden.pitch
      hidden = null
      listenAt = time + 6
      lantern.intensity = 3.3
      beam.intensity = 19
    } else if (target.kind) {
      const bed = target.kind === "bed"
      hidden = { entry: player.clone(), yaw, pitch, spot: target }
      const towardSouth = !bed || player.z >= target.z
      yaw = hidden.angle = towardSouth ? Math.PI : 0
      pitch = 0
      player.set(
        target.x + (bed ? 0 : 0.43),
        floorY(target.x) + (bed ? 0.28 : 1.56),
        target.z + (bed ? (towardSouth ? 0.54 : -0.54) : 0),
      )
      lantern.intensity = 0.18
      beam.intensity = 0
      // Visit the last known location, then patrol instead of tracking the hiding spot.
      trail = trail || hidden.entry
    } else if (target === keys[count]) {
      items[count].object.visible = items[count].light.visible = false
      if (!count) wake = time + 4
      count++
    } else {
      if (target.lock >= count) return
      if (target.exit) {
        target.open = true
        target.panel.rotation.y = Math.PI / 2
        player.set(7.36, 1.52, -8.22)
        yaw = 0.17
        pitch = -0.07
        screen("won")
        return
      }
      target.open = true
      target.swing = target.vertical
        ? player.x > target.x
          ? 1
          : -1
        : player.z > target.z
          ? 1
          : -1
    }
    target = null
    button.hidden = true
    routes()
  }
  button.onclick = interact
  function prompt() {
    const key = keys[count]
    const spot =
      hidden?.spot ||
      map.hides.find((h) => {
        if (roomAt(player.x, player.z) !== roomAt(h.x, h.z)) return false
        const dx = Math.abs(player.x - h.x),
          dz = player.z - h.z
        return h.kind === "bed"
          ? Math.hypot(
              Math.max(0, dx - 1.85),
              Math.max(0, Math.abs(dz) - 1.025),
            ) < 1.6
          : dx < 1.34 && dz > 0.55 && dz < 2.06
      })
    if (hidden || (spot && !(key && distance(player, key) < 1.9))) {
      target = spot
      button.hidden = button.disabled = false
      button.textContent =
        (coarse ? "" : "E  ·  ") +
        (hidden
          ? "Sortir de la cachette"
          : spot.kind === "bed"
            ? "Se glisser sous le lit"
            : "Se cacher dans l’armoire")
      return
    }
    target =
      key && distance(player, key) < 1.9
        ? key
        : map.doors.find((d) => {
            // Avoid prompting through the side wall of an adjacent corridor.
            const offset = d.vertical ? player.z - d.z : player.x - d.x
            return (
              !d.open && Math.abs(offset) < 1.25 && distance(player, d) < 1.85
            )
          })
    button.hidden = !target
    if (!target) return
    const locked = target !== key && target.lock >= count
    button.disabled = locked
    const action =
      target === key
        ? "Prendre la clé " + key.name
        : locked
          ? "Clé " + keys[target.lock].name + " requise"
          : target.exit
            ? "Sortir du manoir"
            : "Ouvrir la porte"
    button.textContent = (!locked && !coarse ? "E  ·  " : "") + action
  }
  window.addEventListener("keydown", (e) => {
    if (mode === "off" || mode === "scare" || e.repeat) return
    if (e.code === "Escape" && mode === "run") {
      screen("pause")
      return
    }
    if (mode !== "run") {
      if (e.code === "Enter" && !(e.target instanceof HTMLButtonElement))
        begin()
      return
    }
    if (e.code === "KeyE" || e.code === "Space") {
      e.preventDefault()
      interact()
    }
    held.add(e.code)
  })
  window.addEventListener("keyup", (e) => held.delete(e.code))
  window.addEventListener("blur", () => {
    if (mode === "run") screen("pause")
  })
  function look(dx, dy) {
    yaw -= dx
    pitch = clamp(pitch - dy, -1.12, 1.1)
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (mode !== "run") return
    if (
      e.pointerType === "mouse" &&
      canvas.requestPointerLock &&
      !document.pointerLockElement
    ) {
      canvas.requestPointerLock()?.catch(() => {})
    }
    canvas.setPointerCapture(e.pointerId)
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY }
  })
  document.addEventListener("mousemove", (e) => {
    if (mode === "run" && document.pointerLockElement === canvas)
      look(e.movementX * 0.0032, e.movementY * 0.0032)
  })
  document.addEventListener("pointerlockchange", () => {
    if (!document.pointerLockElement && mode === "run") screen("pause")
  })
  canvas.addEventListener("pointermove", (e) => {
    if (
      mode !== "run" ||
      drag?.id !== e.pointerId ||
      document.pointerLockElement
    )
      return
    look((e.clientX - drag.x) * 0.0075, (e.clientY - drag.y) * 0.006)
    drag.x = e.clientX
    drag.y = e.clientY
  })
  canvas.addEventListener("lostpointercapture", () => (drag = null))
  function joystick(e) {
    if (e.pointerId !== thumb) return
    const b = stick.getBoundingClientRect()
    const dx = e.clientX - b.left - 54,
      dy = e.clientY - b.top - 54
    const scale = Math.max(36, Math.hypot(dx, dy))
    sx = dx / scale
    sy = -dy / scale
    stick.firstElementChild.style.transform =
      "translate(" + sx * 34 + "px," + -sy * 34 + "px)"
  }
  stick.onpointerdown = (e) => {
    stick.setPointerCapture(e.pointerId)
    thumb = e.pointerId
    joystick(e)
  }
  stick.onpointermove = joystick
  stick.onlostpointercapture = () => {
    sx = sy = 0
    thumb = null
    stick.firstElementChild.style.transform = ""
  }
  const down = (...codes) => Number(codes.some((c) => held.has(c)))
  function step(dt) {
    time += dt
    yaw += 3.14 * dt * (down("ArrowLeft") - down("ArrowRight"))
    if (hidden) {
      const limit = hidden.spot.kind === "bed" ? 1.22 : 0.58
      yaw = clamp(yaw, hidden.angle - limit, hidden.angle + limit)
      pitch = clamp(pitch, -0.21, 0.21)
    }
    const forward =
      sy + down("KeyW", "KeyZ", "ArrowUp") - down("KeyS", "ArrowDown")
    const side = sx + down("KeyD") - down("KeyA", "KeyQ")
    const speed = hidden
      ? 0
      : (dt * 5.2) / Math.max(1, Math.hypot(forward, side))
    const dx = (Math.cos(yaw) * side - Math.sin(yaw) * forward) * speed
    const dz = (-Math.sin(yaw) * side - Math.cos(yaw) * forward) * speed
    const oldX = player.x,
      oldZ = player.z
    if (!blocked(map.solids, player.x + dx, player.z)) player.x += dx
    if (!blocked(map.solids, player.x, player.z + dz)) player.z += dz
    pace += Math.hypot(dx, dz) * 2.65
    if (!hidden) player.y = floorY(player.x) + 1.63 + 0.032 * Math.sin(pace)
    for (const door of map.doors)
      if (door.open)
        door.panel.rotation.y =
          door.swing *
          Math.min(Math.PI * 0.5, Math.abs(door.panel.rotation.y) + dt * 5.7)
    if (time < wake) return
    const sees =
      !hidden && distance(enemy, player) < 18 && nav.clear(enemy, player)
    if (sees || (!hidden && time >= listenAt && (!trail || dx || dz))) {
      trail = player.clone()
      listenAt = time + 4
    }
    if (!trail || (!sees && distance(enemy, trail) < 0.62)) {
      const reachable = nav.field(enemy)
      for (let i = 0; i < stops.length; i++) {
        const point = stops[patrol++ % stops.length]
        if (distance(enemy, point) > 4 && reachable(point)) {
          trail = point
          break
        }
      }
      rethink = 0
    }
    if (time >= rethink) {
      pursuit = nav.field(trail)
      rethink = time + 0.17
    }
    const velocity = sees
      ? { x: (player.x - oldX) / dt, z: (player.z - oldZ) / dt }
      : { x: 0, z: 0 }
    enemy.y = floorY(enemy.x)
    const heading = pursue(
      enemy,
      trail,
      velocity,
      nav,
      pursuit,
      map.solids,
      time - wake,
      count,
      dt,
    )
    if (heading !== undefined) hunter.rotation.y = heading
    if (!hidden && distance(enemy, player) < 0.91 && nav.clear(enemy, player)) {
      mode = "scare"
      clearInput()
      $("#explore").hidden = true
      $("#shade").style.setProperty("--danger", "#890409bb")
      scare.start(sound())
    }
  }
  function cover(aspect) {
    reset()
    hunter.visible = red.visible = true
    const wide = aspect > 1.3
    enemy.set(0, 0, 2.5)
    hunter.rotation.y = 0
    player.set(wide ? -0.67 : 0, 1.78, wide ? 4.95 : 5.25)
    camera.aspect = aspect
    camera.fov = wide ? 63 : 62
    camera.rotation.set(-0.08, wide ? 0.015 : 0, 0, "YXZ")
    camera.updateProjectionMatrix()
    red.position.set(0.6, 2.25, 3.8)
    lantern.position.set(-1.6, 2, 4.2)
    beam.position.copy(player)
    beam.target.position.set(0, 2.2, 2.5)
    renderer.render(scene, camera)
  }
  function frame(t) {
    let dt = clamp((t - previous) / 1000, 0, 0.12)
    previous = t
    const frameDelta = dt
    while (mode === "run" && dt > 0) {
      const sub = Math.min(dt, 0.016)
      step(sub)
      dt -= sub
    }
    if (mode === "scare") {
      if (scare.render(renderer, frameDelta)) screen("lost")
      return
    }
    const intro = mode === "intro"
    const aspect = innerWidth / innerHeight
    camera.aspect = aspect
    camera.fov = aspect < 0.8 ? 84 : 72
    camera.updateProjectionMatrix()
    camera.rotation.set(
      intro ? -0.05 : pitch,
      intro ? (aspect < 0.8 ? 0.21 : 0.55) + 0.065 * Math.sin(t * 0.0004) : yaw,
      0,
      "YXZ",
    )
    camera.getWorldDirection(beam.target.position).add(player)
    lantern.position.copy(player)
    beam.position.copy(player)
    for (const item of items) {
      item.object.rotation.y = (intro ? t * 0.001 : time) * 1.8
      item.object.position.y =
        floorY(item.object.position.x) + 1.43 + 0.06 * Math.sin(time * 3)
    }
    hunter.visible = red.visible = time >= wake && mode !== "won"
    if (intro) {
      hunter.visible = red.visible = true
      enemy.set(-0.3, 0, 1.85)
      hunter.rotation.y = 0
    } else if (time < wake) enemy.set(10.3, 0, 2.1)
    legs.forEach(
      (leg, i) => (leg.rotation.x = (i ? 1 : -1) * 0.52 * Math.sin(time * 8)),
    )
    red.position.copy(enemy)
    red.position.y += 1.6
    if (mode === "run") {
      prompt()
      const goal = guide(hidden?.entry || player) || destinations[count]
      const angle = Math.atan2(goal.x - player.x, player.z - goal.z) + yaw
      $("#direction").style.transform = "rotate(" + angle + "rad)"
      $("#room").textContent =
        (player.x >= 23 ? "Étage · " : "") +
        roomAt(player.x, player.z) +
        " · " +
        count +
        "/3"
      const proximity = hunter.visible
        ? clamp(1 - distance(enemy, player) / 8, 0, 1)
        : 0
      $("#shade").style.setProperty(
        "--danger",
        "rgba(204,24,12," + proximity * 0.85 + ")",
      )
      $("#danger").textContent = hidden
        ? proximity > 0.45
          ? "Caché · Il est tout près…"
          : "Caché · Hors de vue"
        : time < wake && count
          ? "Le Veilleur se réveille…"
          : proximity > 0.45
            ? "Il approche !"
            : ""
      $("#lookTip").hidden = time > 5
    }
    renderer.render(scene, camera)
  }
  return { enter, frame, cover }
}
