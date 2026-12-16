import { blocked } from "./manor-map"

export function chase() {
  let side = 1,
    changeAt = 0,
    bias = 0,
    heading = 0,
    burst = 0
  return (enemy, player, velocity, nav, field, solids, time, keys, dt) => {
    const seen = nav.clear(enemy, player)
    const aim = seen ? player : field(enemy)
    if (!aim) return
    if (time >= changeAt) {
      side = -side
      changeAt = time + 0.8 + Math.random() * 1.25
      burst = Math.random() < 0.54 ? 0.54 : 0
    }
    const gap = Math.hypot(enemy.x - player.x, enemy.z - player.z)
    // Cut across a moving player's path when there is space to do so.
    const lead = seen ? Math.min(0.46, Math.max(0, gap - 1.6) * 0.11) : 0
    const predicted = {
      x: aim.x + velocity.x * lead,
      z: aim.z + velocity.z * lead,
    }
    const target = lead && nav.clear(enemy, predicted) ? predicted : aim
    const dx = target.x - enemy.x,
      dz = target.z - enemy.z
    const dist = Math.hypot(dx, dz)
    if (dist < 0.0001) return
    const swing = Math.min(1, Math.max(0, gap - 1.05) * 0.64, dist * 0.62)
    bias += (side * swing - bias) * (1 - Math.exp(-dt * 4))
    const angle = Math.atan2(dx, dz)
    const speed = 1.78 + keys * 0.2 + Math.min(0.48, time * 0.017) + burst
    burst = Math.max(0, burst - dt * 0.72)
    const step = Math.min(dist, dt * speed)
    // Test the curve ahead. In narrow doorways, fall back to the routed heading.
    for (const offset of [bias * 0.85, bias * 0.37, -bias * 0.42, 0]) {
      const move = angle + offset
      const x = Math.sin(move),
        z = Math.cos(move)
      const reach = offset === 0 ? step : Math.min(dist, 0.86)
      const probe = { x: enemy.x + x * reach, z: enemy.z + z * reach }
      if (blocked(solids, probe.x, probe.z, 0.274) || !nav.clear(enemy, probe))
        continue
      if (offset !== 0 && !nav.clear(probe, aim)) continue
      enemy.x += x * step
      enemy.z += z * step
      const delta = move - heading
      heading +=
        Math.atan2(Math.sin(delta), Math.cos(delta)) * (1 - Math.exp(-dt * 12))
      break
    }
    return heading
  }
}
