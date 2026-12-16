import * as C from "cannon-es"
import * as T from "three"
import { shadow } from "./models"

const vec = (...a) => new C.Vec3(...a)
const box = (x, y, z) => new C.Box(vec(x, y, z))

export function crash(scene, parts, player, hit, speed, steer) {
  const world = new C.World({ gravity: vec(0, -14, 0) })
  world.solver.iterations = 18
  world.defaultContactMaterial.friction = 0.35
  world.defaultContactMaterial.restitution = 0.12
  const floor = new C.Body({ shape: new C.Plane() })
  floor.quaternion.setFromEuler(-Math.PI / 2, 0, 0)
  if (!hit.pit) world.addBody(floor)
  const offset = player.position.x - hit.group.position.x
  const side = Math.sign(offset) || Math.sign(steer) || 1
  const height = hit.height / 2
  const obstacle = new C.Body({
    shape: box(hit.width - 0.26, height, 0.32),
    position: vec(hit.group.position.x, height, hit.group.position.z),
  })
  obstacle.quaternion.setFromEuler(0, hit.angle, 0)
  if (!hit.pit) world.addBody(obstacle)
  player.updateMatrixWorld()
  const scale = player.scale.x
  const links = []
  const group = new T.Group()
  scene.add(group)
  function body(name, mass, center, shape, loose = false) {
    const mesh = parts[name].clone(),
      shade = shadow(mesh)
    mesh.scale.setScalar(scale)
    if (shape instanceof C.Box) {
      shape.halfExtents.scale(scale, shape.halfExtents)
      shape.updateConvexPolyhedronRepresentation()
    } else shape.radius *= scale
    shape.updateBoundingSphereRadius()
    const projection = shade.matrix.clone()
    const pos = new T.Vector3(...center).applyMatrix4(parts[name].matrixWorld)
    const b = new C.Body({
      mass,
      shape,
      position: vec(pos.x, pos.y + 0.09, pos.z + (loose ? 0.59 : 0.08)),
      collisionFilterGroup: 2,
      collisionFilterMask: 1,
      linearDamping: 0.57,
      angularDamping: 0.5,
    })
    b.quaternion.copy(parts[name].getWorldQuaternion(new T.Quaternion()))
    const forward = Math.min(9, 3.6 + speed * 0.19)
    b.velocity.set(
      steer * 0.22 + side * (loose ? 3.4 : 3.25),
      loose ? 3 : 2.6,
      -forward * (0.3 + center[1] * 0.56),
    )
    if (hit.pit) {
      b.velocity.set(-offset * 1.65, -1.2, -2.05)
      shade.visible = false
    }
    b.angularVelocity.set(
      -3 - Math.random() * 3,
      side * (Math.random() * 5 - 1),
      -side * (1 + Math.random() * 3),
    )
    world.addBody(b)
    group.add(mesh, shade)
    const link = {
      mesh,
      shade,
      projection,
      b,
      center: vec(...center).scale(scale),
    }
    links.push(link)
    return link
  }
  function joint(parent, child, point, angle, twist) {
    const pivot = vec(...point).scale(scale)
    const axis = child.center.vsub(parent.center).unit()
    world.addConstraint(
      new C.ConeTwistConstraint(parent.b, child.b, {
        pivotA: pivot.vsub(parent.center),
        pivotB: pivot.vsub(child.center),
        axisA: axis,
        axisB: axis,
        angle,
        twistAngle: twist,
        collideConnected: false,
      }),
    )
  }
  const torso = body("torso", 12, [0, 1.24, 0], box(0.3, 0.34, 0.26))
  joint(
    torso,
    body("head", 4, [0, 1.87, -0.14], new C.Sphere(0.33)),
    [0, 1.59, -0.11],
    0.55,
    0.55,
  )
  for (const a of [-1, 1]) {
    const x = 0.265 * a
    const thigh = body(
      "thigh" + a,
      5,
      [x * 0.8, 0.79, 0.02],
      box(0.14, 0.22, 0.16),
    )
    const shin = body("shin" + a, 3, [x, 0.42, -0.06], box(0.13, 0.25, 0.13))
    joint(torso, thigh, [x * 0.65, 1, 0.15], 1.29, 0.52)
    joint(thigh, shin, [x, 0.64, -0.15], 1.4, 0.32)
    const arm = body("arm" + a, 2, [a * 0.39, 1.28, -0.015], new C.Sphere(0.16))
    const forearm = body(
      "forearm" + a,
      1.6,
      [a * 0.55, 1.12, -0.12],
      box(0.1, 0.11, 0.21),
    )
    joint(torso, arm, [a * 0.28, 1.46, -0.08], 1.85, 0.86)
    joint(arm, forearm, [a * 0.5, 1.09, 0.075], 1.55, 0.43)
    const ski = body("ski" + a, 1, [x, 0.08, 0], box(0.08, 0.05, 1.09), true)
    ski.b.velocity.x = a * 3.4 + steer * 0.2
    ski.b.velocity.z = 1.1
    const pole = body(
      "pole" + a,
      0.4,
      [a * 0.83, 0.676, 0.25],
      new C.Sphere(0.06),
      true,
    )
    for (const k of [-1, 1])
      pole.b.addShape(
        new C.Sphere(0.045 * scale),
        vec(a * k * 0.21, -k * 0.43, k * 0.55).scale(scale),
      )
    pole.b.velocity.x += a * 4
  }
  let time = 0
  const q = new T.Quaternion()
  return {
    advance(dt) {
      time += dt
      world.step(1 / 120, dt, 30)
      for (const { mesh, shade, projection, b, center } of links) {
        q.copy(b.quaternion)
        mesh.quaternion.copy(q)
        mesh.position.copy(center).applyQuaternion(q).negate().add(b.position)
        mesh.updateMatrix()
        shade.matrix.multiplyMatrices(projection, mesh.matrix)
        shade.matrixWorldNeedsUpdate = true
      }
      return time > (hit.pit ? 1.35 : 2.25)
    },
    remove() {
      scene.remove(group)
    },
  }
}
