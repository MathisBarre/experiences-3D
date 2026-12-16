// North is negative Z. Every wall, lock and solid piece of furniture is
// shared by player collision, the pursuer and the route indicator.
export const rooms = [
  ["Chambre", "Bibliothèque", "Galerie"],
  ["Salon", "Vestibule", "Salle à manger"],
]
export const bounds = { x: 15, z: 11 }
const upstairs = [
  ["Bureau", "Dortoir", "Suite"],
  ["Petit salon", "Chambre bleue", "Atelier"],
]
// The elevated east wing and the stairs share one continuous walkable grid.
export const floorY = (x) => Math.min(4, Math.max(0, ((x - 16) * 4) / 6))
export function roomAt(x, z) {
  if (x >= 23)
    return Math.abs(z) < 1.5
      ? "Palier"
      : upstairs[z < 0 ? 0 : 1][Math.min(2, Math.floor((x - 23) / 8))]
  if (x > 15) return "Escalier"
  if (Math.abs(x) > 12 || Math.abs(z) > 8) return "Couloir"
  return rooms[z < 0 ? 0 : 1][x < -4 ? 0 : x > 4 ? 2 : 1]
}
export const keys = [
  { x: -8, z: 4, name: "bleue", color: 0x42caff, room: "Salon" },
  { x: 0, z: -5.8, name: "rouge", color: 0xff4942, room: "Bibliothèque" },
  { x: 43, z: -5, name: "dorée", color: 0xffc536, room: "Suite" },
]
export function layout() {
  const walls = [],
    doors = [],
    passages = [],
    solids = []
  const block = (x, z, w, d) => solids.push({ x, z, w, d })
  function wall(x, z, vertical = false, width = 8) {
    const w = vertical ? 0.22 : width,
      d = vertical ? width : 0.22
    walls.push({ x, z, w, d, vertical })
    block(x, z, w, d)
  }
  // Split a wall around a doorway. Both faces name the place beyond it.
  function passage(x, z, vertical, lock = -1, length = 8, shift = 0) {
    for (const a of [-1, 1]) {
      const width = length / 2 - 1.04 - a * shift
      const centre = shift + a * (1.04 + width / 2)
      wall(
        x + (vertical ? 0 : centre),
        z + (vertical ? centre : 0),
        vertical,
        width,
      )
    }
    const opening = {
      x: x + (vertical ? 0 : shift),
      z: z + (vertical ? shift : 0),
      vertical,
      lock,
      exit: lock === 2,
      labels: [-1, 1].map((a) =>
        roomAt(x - (vertical ? a : 0), z - (vertical ? 0 : a)),
      ),
    }
    passages.push(opening)
    if (lock < 0) return
    Object.assign(opening, {
      open: false,
      w: vertical ? 0.23 : 2.08,
      d: vertical ? 2.08 : 0.23,
    })
    doors.push(opening)
    solids.push(opening)
  }
  for (const a of [-1, 1]) {
    if (a < 0) wall(bounds.x * a, 0, true, bounds.z * 2)
    for (const z of [-4, 4]) passage(12 * a, z, true)
    passage(a * 4, 4, true)
    passage(a * 4, -4, true, a === -1 ? 1 : 0)
    // The north corridor follows the same key boundaries as the rooms.
    passage(a * 4, -9.5, true, a === -1 ? 1 : 0, 3)
  }
  passage(-13.5, 0, false, 1, 3)
  for (const x of [-8, 0, 8]) {
    passage(x, 8, false)
    passage(x, -8, false, -1, 8, x === -8 ? 2.25 : 0)
    passage(x, 0, false, x === -8 ? 1 : x === 0 ? 0 : -1)
  }
  wall(0, bounds.z, false, 2 * bounds.x)
  wall(-5.5, -bounds.z, false, 19)
  passage(8, -bounds.z, false, 2)
  wall(13.5, -bounds.z, false, 3)
  for (const a of [-1, 1]) {
    wall(15, a * 6.25, true, 9.5)
    wall(23, a * 6.25, true, 9.5)
    block(19, 1.5 * a, 8, 0.22)
    wall(35, 11 * a, false, 24)
    for (const x of [27, 35, 43]) passage(x, 1.5 * a, false)
    for (const x of [31, 39]) passage(x, 6.25 * a, true, -1, 9.5)
  }
  wall(47, 0, true, 22)
  passage(15, 0, true, 1, 3)
  passage(23, 0, true, -1, 3)
  return { walls, passages, doors, solids, block, hides: [] }
}

export function blocked(solids, x, z, r = 0.29) {
  return solids.some(
    (b) =>
      !b.open &&
      Math.abs(x - b.x) < b.w / 2 + r &&
      Math.abs(z - b.z) < b.d / 2 + r,
  )
}

// Flood the walkable half-metre cells from a destination. Both the compass
// and the monster use the same field, with no diagonal corner cutting.
const cols = (bounds.x + 47) * 2 + 1,
  rows = bounds.z * 4 + 1
const cell = (x, z) =>
  Math.round((x + bounds.x) * 2) + cols * Math.round((z + bounds.z) * 2)
const point = (i) => ({
  x: (i % cols) * 0.5 - bounds.x,
  z: Math.floor(i / cols) * 0.5 - bounds.z,
})
export function navigation(solids) {
  const grid = new Uint8Array(cols * rows)
  for (let i = 0; i < grid.length; i++) {
    const { x, z } = point(i)
    grid[i] =
      (x > 15 && x < 23 && Math.abs(z) > 1.5) || blocked(solids, x, z) ? 0 : 1
  }
  function nearest(x, z) {
    const i = cell(x, z)
    if (grid[i]) return i
    let best,
      dist = Infinity
    for (let n = 0; n < grid.length; n++) {
      if (!grid[n]) continue
      const p = point(n),
        d = (p.x - x) ** 2 + (p.z - z) ** 2
      if (d < dist) {
        best = n
        dist = d
      }
    }
    return best
  }
  function clear(a, b) {
    const steps = Math.ceil(Math.hypot(a.x - b.x, a.z - b.z) * 8)
    for (let i = 1; i <= steps; i++) {
      if (
        blocked(
          solids,
          a.x + ((b.x - a.x) * i) / steps,
          a.z + ((b.z - a.z) * i) / steps,
          0.275,
        )
      )
        return false
    }
    return true
  }
  function field(target) {
    const start = nearest(target.x, target.z),
      queue = [start],
      next = new Int32Array(grid.length).fill(-1)
    next[start] = start
    for (let i = 0; i < queue.length; i++) {
      const n = queue[i]
      for (const k of [n - 1, n + 1, n - cols, n + cols])
        if (grid[k] && next[k] < 0) {
          next[k] = n
          queue.push(k)
        }
    }
    return (from) => {
      let n = nearest(from.x, from.z)
      if (next[n] < 0) return null
      for (let j = 0; j < 16 && n !== start && clear(from, point(next[n])); j++)
        n = next[n]
      return n === start && clear(from, target) ? target : point(n)
    }
  }
  return { field, clear }
}
