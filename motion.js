import { Vector3, Quaternion, Euler, MathUtils } from "three"

const vec = (...a) => new Vector3(...a)
const rot = (...a) => new Quaternion().setFromEuler(new Euler(...a))
const pivot = vec(0, 1, 0.15)

// Parts share a rest coordinate system. Rotate each around its anatomical joint.
function place(mesh, origin, target, q) {
  mesh.quaternion.copy(q)
  mesh.position.copy(origin).applyQuaternion(q).negate().add(target)
}
function transform(mesh, point) {
  return point.applyQuaternion(mesh.quaternion).add(mesh.position)
}
function bone(mesh, base, end, from, to) {
  const q = new Quaternion().setFromUnitVectors(
    end.clone().sub(base).normalize(),
    to.clone().sub(from).normalize(),
  )
  place(mesh, base, from, q)
}

// Intersect the two fixed-length leg segments, bending the knee towards the ski tip.
function leg(parts, a, foot, hip, turn) {
  const ankle = vec(a * 0.265, 0.24, 0),
    knee = vec(a * 0.265, 0.64, -0.15),
    socket = vec(a * 0.17225, 1, 0.15)
  const shin = ankle.distanceTo(knee),
    thigh = knee.distanceTo(socket)
  const axis = hip.clone().sub(foot)
  const length = axis.length()
  axis.normalize()
  const along = (shin * shin - thigh * thigh + length * length) / (2 * length)
  const bend = vec(0.34 * turn + a * 0.1, 0, -1)
    .projectOnPlane(axis)
    .normalize()
  const joint = foot
    .clone()
    .addScaledVector(axis, along)
    .addScaledVector(bend, Math.sqrt(Math.max(0, shin * shin - along * along)))
  bone(parts["shin" + a], ankle, knee, foot, joint)
  bone(parts["thigh" + a], socket, knee, hip, joint)
}

export function animateSkier(
  parts,
  turn,
  elapsed,
  distance,
  air,
  landing,
  ramp,
) {
  const edge = Math.abs(turn)
  const stride = elapsed * 5.2 + distance * 0.093
  const ripple = Math.sin(stride) * 0.043 + Math.sin(stride * 1.83) * 0.017
  const pressure = Math.sin(stride * 0.65) * 0.038 * (1 - air)
  const flex =
    0.05 +
    ripple * (1 - air) +
    0.135 * edge +
    0.225 * air +
    0.23 * landing +
    0.105 * ramp
  const hip = vec(0.272 * turn + pressure, 1 - flex, 0.15 + flex * 0.37)
  const tilt = rot(-flex * 0.81, turn * 0.12, -turn * 0.235 - pressure)
  place(parts.torso, pivot, hip, tilt)
  const neck = vec(0, 1.59, -0.11)
  place(
    parts.head,
    neck,
    transform(parts.torso, neck.clone()),
    rot(-0.22 * flex, 0.12 * turn, -0.09 * turn),
  )
  for (const a of [-1, 1]) {
    const inside = a * turn
    const ankle = vec(a * 0.265, 0.24, 0)
    const foot = vec(
      a * (0.265 + 0.084 * edge + 0.07 * landing + 0.052 * air),
      0.24 + air * (0.068 + a * 0.055),
      -0.155 * inside - a * pressure * 1.5 + a * 0.14 * air,
    )
    const ski = parts["ski" + a]
    const edgeAngle = -turn * 0.34
    const skiRotation = rot(air * (0.1 + 0.095 * a), -a * 0.13 * air, edgeAngle)
    place(ski, ankle, foot, skiRotation)
    const socket = transform(parts.torso, vec(a * 0.17225, 1, 0.15))
    leg(parts, a, foot, socket, turn)
    const shoulder = vec(a * 0.28, 1.46, -0.08)
    const arm = parts["arm" + a],
      forearm = parts["forearm" + a]
    const swing = inside * 0.37 + a * pressure * 3
    place(
      arm,
      shoulder,
      transform(parts.torso, shoulder.clone()),
      rot(swing, 0, a * (air * 0.8 + flex * 0.48) - turn * 0.17),
    )
    const elbow = vec(a * 0.5, 1.09, 0.075)
    place(
      forearm,
      elbow,
      transform(arm, elbow.clone()),
      rot(0.19 * air + swing * 0.55, -a * 0.23 * air, 0),
    )
    const hand = vec(a * 0.61, 1.15, -0.34)
    place(
      parts["pole" + a],
      hand,
      transform(forearm, hand.clone()),
      rot(-0.48 * flex - 0.28 * air, -a * 0.18 * air, -0.25 * turn),
    )
  }
}

export function tuck(height, vertical, riding) {
  return riding
    ? 0
    : MathUtils.smoothstep(height, 0, 1.5) *
        MathUtils.smoothstep(vertical, -8, -2) *
        (1 - MathUtils.smoothstep(vertical, 3, 7.3))
}
