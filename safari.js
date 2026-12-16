import { bellyRun } from "./belly"
import * as T from "three"
import { dinosaur, species } from "./dinosaurs"
import { valley, land } from "./valley"
import "./safari.css"
const $ = (s) => document.querySelector(s),
  { sin, cos, hypot, atan2 } = Math
export function safari(renderer, leave, sound) {
  const world = valley(),
    camera = new T.PerspectiveCamera(63, 1, 0.05, 250)
  const animals = species.map((_, i) => {
    const a = dinosaur(i)
    world.scene.add(a.root)
    return a
  })
  const pos = camera.position,
    keys = new Set(),
    album = new Set(),
    canvas = renderer.domElement
  let inside,
    phase = "valley",
    swallow = 0,
    touch = 0
  function startSki() {
    inside ??= bellyRun(renderer)
    inside.reset()
    phase = "ski"
    menu("play")
    $("#safari").animate(
      [{ background: "#36041c" }, { background: "transparent" }],
      { duration: 480 },
    )
  }
  $("#gutPause").onclick = () => menu("pause")
  for (const [id, dir] of [
    ["#gutLeft", -1],
    ["#gutRight", 1],
  ]) {
    const button = $(id)
    button.onpointerdown = (e) => {
      button.setPointerCapture(e.pointerId)
      touch = dir
    }
    button.onlostpointercapture = () => {
      if (touch === dir) touch = 0
    }
  }
  function bite(dt) {
    swallow += dt
    const rex = animals[2],
      q = T.MathUtils.smoothstep(swallow, 0.12, 1.42)
    rex.animate(time + swallow, rex.pace, true, q)
    const head = rex.head
    pos.copy(
      head.localToWorld(
        new T.Vector3(6.6 - 5.67 * q, -1.45 + 0.84 * q, 0.28 * (1 - q)),
      ),
    )
    const throat = head.localToWorld(new T.Vector3(0.58, -0.54, 0))
    yaw = atan2(pos.x - throat.x, pos.z - throat.z)
    pitch = atan2(throat.y - pos.y, hypot(pos.x - throat.x, pos.z - throat.z))
    draw(innerWidth / innerHeight)
    $("#safari").style.backgroundColor =
      "rgba(36,2,14," + T.MathUtils.smoothstep(swallow, 0.97, 1.3) + ")"
    if (swallow >= 1.43) startSki()
  }
  let audio, rumble, volume
  function ambience() {
    if (!sound() || !window.AudioContext) return
    if (!audio) {
      audio = new AudioContext()
      const noise = audio.createBuffer(
        1,
        audio.sampleRate * 3,
        audio.sampleRate,
      )
      const samples = noise.getChannelData(0)
      for (let i = 0; i < samples.length; i++)
        samples[i] = Math.random() * 2 - 1
      const breeze = audio.createBufferSource(),
        low = audio.createBiquadFilter()
      breeze.buffer = noise
      breeze.loop = true
      low.frequency.value = 570
      volume = audio.createGain()
      volume.gain.value = 0
      breeze.connect(low).connect(volume).connect(audio.destination)
      breeze.start()
    }
    audio.resume()
    volume.gain.setTargetAtTime(0.043, audio.currentTime, 0.25)
  }
  function roar() {
    if (!audio || !sound()) return
    const t = audio.currentTime
    const voice = audio.createOscillator(),
      gain = audio.createGain(),
      filter = audio.createBiquadFilter()
    voice.type = "sawtooth"
    voice.frequency.setValueAtTime(58, t)
    voice.frequency.linearRampToValueAtTime(96, t + 0.24)
    voice.frequency.exponentialRampToValueAtTime(32, t + 1.6)
    filter.frequency.value = 340
    gain.gain.setValueAtTime(0, t)
    gain.gain.linearRampToValueAtTime(0.09, t + 0.19)
    gain.gain.exponentialRampToValueAtTime(0.001, t + 1.65)
    voice.connect(filter).connect(gain).connect(audio.destination)
    voice.start()
    voice.stop(t + 1.7)
    rumble = voice
  }
  let mode = "off",
    yaw,
    pitch,
    time,
    prev,
    drag,
    stick,
    sx,
    sy,
    active,
    hunting,
    tipUntil,
    progress
  function reset() {
    phase = "valley"
    pos.set(0, 2.4, 18)
    yaw = innerWidth < innerHeight ? 0.21 : 0.31
    pitch = 0.14
    active = undefined
    time = progress = tipUntil = 0
    hunting = false
    album.clear()
    animals.forEach((a, i) => {
      a.phase = [0, Math.PI, 0][i]
      a.pace = 0
      a.root.position.set(
        ...[
          [-5, 0, 6],
          [12, 0, 9],
          [22, 0, -18],
        ][i],
      )
      a.root.rotation.y = i === 1 ? Math.PI : 0
      $("#film").children[i].classList.remove("taken")
    })
    $("#count").textContent = "0 / 3"
    $("#hint").textContent = ""
  }
  function menu(next) {
    mode = next
    keys.clear()
    sx = sy = 0
    drag = stick = null
    $("#pad div").style.transform = ""
    touch = 0
    $("#safari").style.backgroundColor = ""
    $("#finder").hidden = next !== "play" || phase !== "valley"
    $("#gut").hidden = next !== "play" || phase !== "ski"
    $("#film").hidden = phase !== "valley"
    $("#expedition small").textContent =
      phase === "valley" ? "03　/　SAFARI PHOTO" : "03　/　SKI DANS LE T. REX"
    $("#expedition").hidden = next === "play"
    $("#safari").classList.toggle("danger", false)
    if (next === "play") {
      ambience()
      prev = performance.now()
      return
    }
    if (audio) {
      volume.gain.setTargetAtTime(0, audio.currentTime, 0.035)
      rumble?.stop()
      rumble = null
    }
    if (document.pointerLockElement === canvas) document.exitPointerLock()
    $("#expedition h2").innerHTML = {
      intro: "Terre<br><i>sauvage</i>",
      pause: "Pause",
      lost: "Fin de la<br><i>descente</i>",
      won: "Album<br><i>complet</i>",
    }[next]
    $("#expedition p").textContent = {
      intro:
        "Photographie trois espèces et regagne le camp. Si le T. rex t’avale, chausse tes skis !",
      pause:
        phase !== "valley"
          ? "Utilise les flèches ou les côtés de l’écran pour skier jusqu’à la sortie."
          : "Cherche les trois espèces et cadre leur corps au centre du viseur.",
      lost: "Tu as perdu tes trois vies. Évite les os et l’acide, et vise les tremplins bleus.",
      won:
        "De retour au camp avec les trois photos en " +
        Math.floor(time) +
        " secondes. Ton expédition est réussie !",
    }[next]
    $("#goWild").textContent =
      next === "pause"
        ? "Reprendre"
        : next === "intro"
          ? "Explorer"
          : next === "lost"
            ? "Réessayer"
            : "Rejouer"
    $("#controls").hidden =
      phase !== "valley" || next === "won" || next === "lost"
  }
  $("#goWild").onclick = () => {
    if (mode === "lost") return startSki()
    if (mode !== "pause") reset()
    menu("play")
  }
  $("#backWild").onclick = () => {
    menu("pause")
    mode = "off"
    $("#safari").hidden = true
    renderer.shadowMap.enabled = false
    leave()
  }
  $("#wildPause").onclick = () => menu("pause")
  function message(s) {
    $("#hint").textContent = s
    tipUntil = time + 1.7
  }
  function snap() {
    if (phase !== "valley") return
    if (mode !== "play") return
    if (album.size === 3) return message("Rejoins la tente")
    if (active === undefined)
      return message("Centre un dinosaure dans le viseur")
    if (album.has(active)) return message("Déjà dans l’album")
    album.add(active)
    renderer.render(world.scene, camera)
    const picture = $("#film").children[active]
    picture.width = 320
    picture.height = 200
    picture.getContext("2d").drawImage(canvas, 0, 0, 320, 200)
    picture.classList.add("taken")
    $("#safari").animate(
      [{ background: "#fff9" }, { background: "transparent" }],
      { duration: 280 },
    )
    $("#count").textContent = album.size + " / 3"
    message(species[active] + " photographié !")
    if (album.size === 3) message("Album complet ! Retour au camp")
  }
  $("#snap").onclick = snap
  window.addEventListener("keydown", (e) => {
    if (mode === "off" || e.repeat) return
    if (mode !== "play") return
    keys.add(e.code)
    if (e.code === "Escape") menu("pause")
    if (["Space", "KeyE"].includes(e.code)) {
      e.preventDefault()
      snap()
    }
  })
  window.addEventListener("keyup", (e) => keys.delete(e.code))
  window.addEventListener("blur", () => {
    if (mode === "play") menu("pause")
  })
  function look(x, y) {
    yaw -= x
    pitch = T.MathUtils.clamp(pitch - y, -1.15, 1.15)
  }
  canvas.addEventListener("pointerdown", (e) => {
    if (mode !== "play" || phase !== "valley") return
    if (document.pointerLockElement === canvas) return snap()
    if (e.pointerType === "mouse" && canvas.requestPointerLock)
      canvas.requestPointerLock()?.catch(() => {})
    canvas.setPointerCapture(e.pointerId)
    drag = e
  })
  document.addEventListener("mousemove", (e) => {
    if (mode === "play" && document.pointerLockElement === canvas)
      look(e.movementX * 0.003, e.movementY * 0.003)
  })
  document.addEventListener("pointerlockchange", () => {
    if (mode === "play" && phase === "valley" && !document.pointerLockElement)
      menu("pause")
  })
  canvas.addEventListener("pointermove", (e) => {
    if (
      mode !== "play" ||
      drag?.pointerId !== e.pointerId ||
      document.pointerLockElement
    )
      return
    look((e.clientX - drag.clientX) * 0.006, (e.clientY - drag.clientY) * 0.005)
    drag = e
  })
  canvas.addEventListener("lostpointercapture", () => (drag = null))
  const pad = $("#pad")
  pad.onpointerdown = (e) => {
    stick = e.pointerId
    pad.setPointerCapture(stick)
    pad.onpointermove(e)
  }
  pad.onpointermove = (e) => {
    if (stick !== e.pointerId) return
    const b = pad.getBoundingClientRect(),
      x = e.clientX - b.left - 52,
      y = e.clientY - b.top - 52,
      r = Math.max(34, hypot(x, y))
    sx = x / r
    sy = -y / r
    pad.firstChild.style.transform =
      "translate(" + sx * 34 + "px," + -sy * 34 + "px)"
  }
  pad.onlostpointercapture = () => {
    sx = sy = 0
    stick = null
    pad.firstChild.style.transform = ""
  }
  const held = (...codes) => Number(codes.some((k) => keys.has(k)))
  function step(dt) {
    time += dt
    yaw += (held("ArrowLeft") - held("ArrowRight")) * dt * 2
    pitch = T.MathUtils.clamp(
      pitch + (held("PageUp") - held("PageDown")) * dt,
      -1.1,
      1.1,
    )
    const f = held("KeyW", "KeyZ", "ArrowUp") - held("KeyS", "ArrowDown") + sy,
      r = held("KeyD") - held("KeyA", "KeyQ") + sx
    const speed =
      (dt * (held("ShiftLeft", "ShiftRight") || stick !== null ? 8.8 : 5.1)) /
      Math.max(1, hypot(r, f))
    pos.x += (r * cos(yaw) - f * sin(yaw)) * speed
    pos.z += (-r * sin(yaw) - f * cos(yaw)) * speed
    progress += speed * hypot(f, r)
    const edge = Math.max(1, hypot(pos.x, pos.z) / 39)
    pos.x /= edge
    pos.z /= edge
    if (
      Math.abs(pos.x) < 2.2 &&
      pos.z > 22.7 &&
      pos.z < 27.3 &&
      album.size < 3
    ) {
      const gap = pos.z - 25
      if (Math.abs(pos.x) > Math.abs(gap)) pos.x = Math.sign(pos.x) * 2.2
      else pos.z = 25 + (Math.sign(gap) || 1) * 2.3
    }
    animals.forEach((a, i) => {
      const p = a.root.position,
        dx = pos.x - p.x,
        dz = pos.z - p.z,
        dist = hypot(dx, dz)
      if (i === 2) {
        if (!hunting && dist < 18) roar()
        hunting = dist < (hunting ? 25 : 18)
        if (dist < 4.7) {
          phase = "bite"
          swallow = 0
          menu("play")
          if (document.pointerLockElement === canvas) document.exitPointerLock()
          roar()
          return
        }
      } else if (dist < 2.5) {
        pos.x = p.x + (dx * 2.5) / dist
        pos.z = p.z + (dz * 2.5) / dist
      }
      const run = i === 2 && hunting
      a.phase += dt * [0.095, 0.17, 0.22][i]
      const tx = run
        ? pos.x
        : [-5 + 8 * sin(a.phase), 12 + 6 * sin(a.phase), 22 + 7 * sin(a.phase)][
            i
          ]
      const tz = run
        ? pos.z
        : [10 - 4 * cos(a.phase), 4 - 5 * cos(a.phase), -12 - 6 * cos(a.phase)][
            i
          ]
      const angle = atan2(p.z - tz, tx - p.x),
        delta = angle - a.root.rotation.y
      a.root.rotation.y += atan2(sin(delta), cos(delta)) * Math.min(1, dt * 4)
      const stride = Math.min(
        hypot(tx - p.x, tz - p.z),
        dt * (run ? 5.8 : 1.75),
      )
      p.x += cos(angle) * stride
      p.z -= sin(angle) * stride
      a.pace += stride * (i === 0 ? 1.52 : 2.55)
    })
    if (mode === "play")
      pos.y =
        Math.max(0.04, land(pos.x, pos.z)) + 1.72 + sin(progress * 2.2) * 0.039
  }
  function draw(aspect, cover = false) {
    camera.aspect = aspect
    camera.fov = cover ? 56 : aspect < 0.8 ? 77 : hunting ? 74 : 62
    camera.updateProjectionMatrix()
    camera.rotation.set(pitch, yaw, 0, "YXZ")
    camera.updateMatrixWorld()
    animals.forEach((a, i) => {
      const p = a.root.position
      p.y = Math.max(-0.55, land(p.x, p.z)) - 0.045
      if (phase !== "bite" || i !== 2) {
        a.animate(time, a.pace, i === 2 && hunting)
        a.plantFeet(land)
      }
    })
    world.update(time, camera)
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.render(world.scene, camera)
  }
  function frame(t) {
    const dt = Math.max(0, Math.min(0.1, (t - prev) / 1000))
    prev = t
    if (phase === "ski") {
      if (mode === "play") time += dt
      const dir =
        touch || held("ArrowRight", "KeyD") - held("ArrowLeft", "KeyA", "KeyQ")
      const result = inside.frame(mode === "play" ? dt : 0, dir)
      if (mode !== "play") return
      if (result === "lost") menu("lost")
      if (result === "out") {
        phase = "valley"
        hunting = false
        animals[2].root.position.set(22, 0, -18)
        animals[2].phase = 0
        pos.set(0, 2.4, 18)
        yaw = 0.31
        pitch = 0.14
        menu("play")
        message(
          album.size === 3
            ? "Échappé ! Rejoins le camp"
            : "Échappé ! Continue le safari",
        )
        $("#safari").animate(
          [{ background: "#fffbdf" }, { background: "transparent" }],
          { duration: 600 },
        )
      }
      return
    }
    if (mode === "play" && phase === "valley") step(dt)
    if (phase === "bite" && mode === "play") return bite(dt)
    draw(innerWidth / innerHeight)
    if (mode !== "play") return
    active = undefined
    let nearest = Infinity,
      guide
    animals.forEach((a, i) => {
      const p = a.root.position,
        point = p.clone()
      point.y += [3.25, 1.77, 3.01][i]
      point.project(camera)
      const dist = hypot(pos.x - p.x, pos.z - p.z)
      if (!album.has(i) && dist < nearest) {
        nearest = dist
        guide = i
      }
      if (
        album.size < 3 &&
        point.z < 1 &&
        point.z > 0 &&
        hypot(point.x * camera.aspect, point.y) < 0.45 &&
        dist <= (i === 2 ? 15 : 19)
      )
        active = i
    })
    $("#radar small").textContent =
      guide === undefined ? "RETOUR AU CAMP" : "À PHOTOGRAPHIER"
    if (guide === undefined) {
      const distance = hypot(pos.x, pos.z - 25)
      $("#track").textContent = "Camp · " + Math.round(distance) + " m"
      $("#bearing").style.transform =
        "rotate(" + (atan2(-pos.x, pos.z - 25) + yaw) + "rad)"
      if (distance < 4.2) return menu("won")
    } else {
      const p = animals[guide].root.position
      $("#track").textContent =
        species[guide] + " · " + Math.round(nearest) + " m"
      $("#bearing").style.transform =
        "rotate(" + (atan2(p.x - pos.x, pos.z - p.z) + yaw) + "rad)"
    }
    $("#safari").classList.toggle("danger", hunting)
    $("#reticle").classList.toggle(
      "ready",
      active !== undefined && !album.has(active),
    )
    if (time > tipUntil)
      $("#hint").textContent = hunting
        ? "Il te poursuit ! Cours !"
        : active === undefined
          ? guide === undefined
            ? "Rejoins la tente"
            : nearest > (guide === 2 ? 15 : 19)
              ? "Rapproche-toi"
              : ""
          : species[active] + (album.has(active) ? " ✓" : " · Photo")
  }
  return {
    enter() {
      reset()
      yaw = innerWidth < innerHeight ? 0.12 : 0.54
      pitch = 0.24
      $("#safari").hidden = false
      menu("intro")
    },
    frame,
    cover(aspect) {
      reset()
      pos.set(0, 2, 16)
      yaw = 0.08
      pitch = 0.27
      draw(aspect, true)
      renderer.shadowMap.enabled = false
    },
  }
}
