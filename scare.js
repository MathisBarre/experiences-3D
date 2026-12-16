import * as T from "three"

let audio
export function prepareScare() {
  if (!window.AudioContext) return
  audio ??= new AudioContext()
  audio.resume().catch(() => {})
}
function growl() {
  if (!audio || audio.state !== "running") return
  const t = audio.currentTime
  const output = audio.createGain()
  output.gain.setValueAtTime(0, t)
  output.gain.linearRampToValueAtTime(0.034, t + 0.04)
  output.gain.exponentialRampToValueAtTime(0.0001, t + 0.82)
  output.connect(audio.destination)
  const filter = audio.createBiquadFilter()
  filter.type = "lowpass"
  filter.frequency.setValueAtTime(1350, t)
  filter.frequency.exponentialRampToValueAtTime(175, t + 0.62)
  filter.connect(output)
  for (const pitch of [119, 144, 63]) {
    const voice = audio.createOscillator()
    voice.type = "sawtooth"
    voice.frequency.setValueAtTime(pitch, t)
    voice.frequency.exponentialRampToValueAtTime(pitch * 0.31, t + 0.69)
    voice.connect(filter)
    voice.start(t)
    voice.stop(t + 0.8)
  }
}

// A separate close-up keeps door frames and walls out of the attack.
export function createScare(hunter) {
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(62, 1, 0.02, 10)
  scene.background = new T.Color(0x0b0004)
  const face = hunter.clone()
  scene.add(face)
  const jaw = new T.Group()
  face.add(jaw)
  const mouth = new T.Mesh(
    new T.SphereGeometry(1, 20, 12),
    new T.MeshBasicMaterial({ color: 0x100008 }),
  )
  mouth.scale.set(0.143, 0.132, 0.047)
  jaw.add(mouth)
  jaw.position.set(0, 2.025, 0.419)
  const ivory = new T.MeshLambertMaterial({ color: 0xd9bf99 })
  for (const side of [-1, 1])
    for (let i = -3; i <= 3; i++) {
      const tooth = new T.Mesh(
        new T.ConeGeometry(0.019, 0.065 + 0.018 * Math.cos(i * 3), 5),
        ivory,
      )
      tooth.position.set(
        i * 0.034,
        side * (0.093 - i * i * 0.004),
        0.466 - 0.419,
      )
      tooth.rotation.z = side > 0 ? Math.PI : 0
      jaw.add(tooth)
    }
  const lamp = new T.PointLight(0xff4021, 1.08, 4)
  lamp.position.set(-0.42, 0.34, 0.92)
  scene.add(lamp, new T.AmbientLight(0x7d89bc, 0.9))
  const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches
  let age = 0
  return {
    start(sound) {
      age = 0
      if (sound) growl()
    },
    render(renderer, dt) {
      age += dt
      camera.aspect = innerWidth / innerHeight
      camera.updateProjectionMatrix()
      const rush = reduced ? 1 : 1 - (1 - Math.min(1, age / 0.22)) ** 3
      const shake = reduced ? 0 : Math.exp(-age * 3)
      const close = 0.47 + Math.max(0.44, 0.385 / camera.aspect)
      face.rotation.set(
        0,
        Math.sin(age * 31) * 0.12 * shake,
        -0.105 + Math.sin(age * 57) * 0.14 * shake,
      )
      face.position.set(0, -2.14, 0).applyQuaternion(face.quaternion)
      jaw.scale.y = 0.1 + 0.9 * rush
      camera.position.set(
        0.033 * shake * Math.sin(age * 83),
        0.025 * shake * Math.cos(age * 67),
        close + (1 - rush) * 1.95,
      )
      lamp.intensity = 1.1 * (1 - T.MathUtils.smoothstep(age, 0.46, 0.88))
      renderer.render(scene, camera)
      return age > 0.94
    },
  }
}
