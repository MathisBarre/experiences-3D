import * as T from "three"
import { chalet, glacier, cliff } from "./models"

const palettes = [
  [0x359cf1, 0xc7efff, 0xd9eeff, 0xf2f9ff],
  [0x7169dc, 0xffc78d, 0xffdfce, 0xfff5ef],
  [0x1664be, 0x97fffa, 0xbbefff, 0xe3f6ff],
  [0x352169, 0xfc8ea2, 0xedc4ed, 0xe5e4ff],
].map((row) => row.map((c) => new T.Color(c)))

const models = [null, chalet(), glacier(), cliff()]
const zoneLength = 108
export function decorate(group, travel) {
  const tile = Math.round((travel - group.position.z) / 18)
  if (group.userData.tile === tile) return
  group.userData.tile = tile
  const zone = Math.floor(Math.max(0, tile * 18 + 9) / zoneLength) % 4
  for (const item of group.children) {
    const base = item.userData.tree
    if (!base) continue
    const { index, geometry, angle, size } = base
    const feature =
      zone > 0 &&
      index % 6 === 1 &&
      (zone !== 1 || index === 1 || tile % 2 === 0)
    item.visible =
      !zone || feature || index % 6 === 3 || (zone === 1 && index % 6 === 5)
    if (!item.visible) continue
    const model = feature ? models[zone].geometry : geometry
    item.children[0].geometry = item.children[1].geometry = model
    item.children[0].rotation.y = feature
      ? Math.sign(item.position.x) *
        (-0.46 + Math.sin(tile * 3.1 + index) * 0.39)
      : angle
    item.scale.setScalar(
      feature
        ? zone === 1
          ? 0.9 + Math.random() * 0.32
          : 0.79 + Math.random() * 0.6
        : size,
    )
  }
}

const tint = new T.Color()
let last = -1
export function atmosphere(distance, sky, scene, ground) {
  const frame = Math.floor(distance * 2)
  if (last === frame) return
  last = frame
  const zone = Math.floor(distance / zoneLength)
  const blend = T.MathUtils.smoothstep(
    distance % zoneLength,
    zoneLength - 48,
    zoneLength,
  )
  const mix = (i) =>
    tint.lerpColors(palettes[zone % 4][i], palettes[(zone + 1) % 4][i], blend)
  sky.style.background =
    "linear-gradient(" + mix(0).getStyle() + "," + mix(1).getStyle() + " 29%)"
  scene.fog.color.copy(mix(2))
  ground.material.color.copy(mix(3))
}
