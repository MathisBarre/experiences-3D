import * as T from "three"
const { sin, cos, hypot, PI } = Math
const smooth = T.MathUtils.smoothstep
export function land(x, z) {
  const r = hypot((x + 9) * 0.78, z + 6)
  return (
    0.74 +
    0.41 * sin(x * 0.21) * cos(z * 0.24) +
    0.19 * sin(x * 0.43 + z * 0.32) +
    0.08 * cos(z * 1.2 + x * 0.78) -
    2.15 * (1 - smooth(r, 7, 12)) +
    smooth(hypot(x, z), 39, 64) * (8 + 4 * sin(x * 0.2) + 4 * sin(z * 0.23))
  )
}
export function valley() {
  const scene = new T.Scene()
  let seed = 5018
  const rand = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296
  const sun = new T.DirectionalLight(0xffdfad, 3.2)
  sun.position.set(-32, 40, 16)
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, {
    left: -46,
    right: 46,
    top: 46,
    bottom: -46,
    far: 130,
  })
  sun.shadow.normalBias = 0.035
  sun.shadow.bias = -0.00015
  scene.add(sun, new T.HemisphereLight(0xfff8e6, 0xb4a282, 1.58))
  scene.fog = new T.FogExp2(0xffdaa4, 0.018)
  const sky = new T.Mesh(
    new T.SphereGeometry(195, 40, 26),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      vertexShader:
        "varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}",
      fragmentShader: `varying vec3 v;
 float hash(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.54);}
 float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
 void main(){vec3 d=normalize(v);float a=distance(d,normalize(vec3(-.43,.31,-1.)));
 vec3 c=mix(vec3(1.,.68,.37),vec3(.075,.36,.56),smoothstep(.0,.68,d.y));
 vec2 p=d.xz/max(.04,d.y)*2.1;
 float f=noise(p)*.56+noise(p*2.7)*.28+noise(p*6.)*.11+noise(p*12.)*.05;
 c=mix(c,vec3(1.,.87,.68),smoothstep(.49,.74,f)*smoothstep(.03,.24,d.y)*.86);
 c+=vec3(1.,.67,.27)*(.36*exp(-a*3.)+1.1*exp(-a*15.)+2.*(1.-smoothstep(.039,.042,a)));
 gl_FragColor=vec4(c,1.);
 #include <colorspace_fragment>
 }`,
    }),
  )
  scene.add(sky)
  const soil = new T.PlaneGeometry(152, 152, 240, 240).rotateX(-PI / 2)
  const attr = soil.attributes.position,
    col = []
  for (let i = 0; i < attr.count; i++) {
    const x = attr.getX(i),
      z = attr.getZ(i),
      y = land(x, z)
    attr.setY(i, y)
    const grass =
      smooth(y, 0.1, 0.79) *
      (0.73 + 0.24 * sin(x * 0.82 + sin(z)) + 0.1 * sin(z * 2))
    const color = new T.Color(0xbf9460)
      .lerp(new T.Color(0x687630), grass)
      .multiplyScalar(0.69 + rand() * 0.41)
    col.push(color.r, color.g, color.b)
  }
  soil.setAttribute("color", new T.Float32BufferAttribute(col, 3))
  soil.computeVertexNormals()
  const earth = document.createElement("canvas")
  earth.width = earth.height = 512
  const ctx = earth.getContext("2d")
  ctx.fillStyle = "#e8e4dc"
  ctx.fillRect(0, 0, 512, 512)
  for (let i = 0; i < 47000; i++) {
    ctx.fillStyle = i % 2 ? "#54483250" : "#fff6"
    ctx.fillRect(rand() * 512, rand() * 512, rand() * 4, rand() * 3)
  }
  const grit = new T.CanvasTexture(earth)
  grit.wrapS = grit.wrapT = T.RepeatWrapping
  grit.repeat.set(28, 28)
  const ground = new T.Mesh(
    soil,
    new T.MeshStandardMaterial({
      vertexColors: true,
      map: grit,
      bumpMap: grit,
      bumpScale: 0.06,
    }),
  )
  ground.receiveShadow = true
  scene.add(ground)
  const lake = new T.Mesh(
    new T.PlaneGeometry(36, 28, 138, 88).rotateX(-PI / 2),
    new T.MeshPhongMaterial({
      color: 0x398d8a,
      specular: 0xffe1ad,
      shininess: 45,
    }),
  )
  // Grazing angles reflect the warm sky, with the moving wave normals
  // breaking up both the horizon and the highlight from the low sun.
  lake.material.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      "#include <opaque_fragment>",
      `
      vec3 eye=normalize(vViewPosition);
      vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      float fresnel=.14+.76*pow(1.-clamp(dot(normal,eye),0.,1.),3.);
      vec3 horizon=mix(vec3(.11,.18,.09),vec3(1.,.72,.44),smoothstep(.06,.32,ray.y));
      vec3 sky=mix(horizon,vec3(.09,.36,.53),smoothstep(.32,.85,ray.y));
      float glint=pow(max(0.,dot(ray,normalize(vec3(-.43,.31,-1.)))),170.);
      outgoingLight=mix(outgoingLight*.61,sky,fresnel)+vec3(1.,.81,.51)*glint*2.;
      #include <opaque_fragment>
    `,
    )
  }
  lake.position.set(-9, 0.02, -6)
  lake.receiveShadow = true
  scene.add(lake)
  const batch = (geo, n, build) => {
    const inst = new T.InstancedMesh(
      geo,
      new T.MeshStandardMaterial({ side: T.DoubleSide }),
      n,
    )
    const o = new T.Object3D()
    let i = 0
    build((x, y, z, w, h, d, c, ry = 0, rz = 0, rx = 0) => {
      o.position.set(x, y, z)
      o.scale.set(w, h, d)
      o.rotation.set(rx, ry, rz, "YXZ")
      o.updateMatrix()
      inst.setMatrixAt(i, o.matrix)
      inst.setColorAt(i++, new T.Color(c))
    })
    inst.count = i
    inst.castShadow = inst.receiveShadow = true
    scene.add(inst)
  }
  batch(new T.DodecahedronGeometry(1, 1), 700, (add) => {
    for (let i = 0; i < 165; i++) {
      let a = rand() * 6.28,
        r = 49 + rand() * 39,
        h = (9 + rand() * 28) * (0.6 + 0.4 * sin(a * 7) ** 2)
      add(
        sin(a) * r,
        0,
        cos(a) * r,
        7 + rand() * 9,
        h,
        9,
        rand() < 0.5 ? 0x4c5c53 : 0x514b44,
        rand() * 3,
        rand() * 0.45,
      )
    }
    for (let i = 0; i < 510; i++) {
      const x = rand() * 98 - 49,
        z = rand() * 98 - 49,
        r = 0.08 + rand() ** 3 * (hypot(x, z) > 38 ? 3 : 0.45)
      add(
        x,
        land(x, z) - r * 0.21,
        z,
        r * 1.44,
        r,
        r * 0.94,
        rand() < 0.53 ? 0x71624d : 0x4a503d,
        rand() * 3,
      )
    }
  })
  const leaves = new T.BufferGeometry(),
    verts = [],
    idx = [],
    tints = [],
    uv = []
  function strip(x, y, z, w, a, b, c) {
    uv.push(x, 0, x, 0.5, x, 1)
    const n = verts.length / 3
    verts.push(x, y, z - w, x, y + w * 0.42, z, x, y, z + w)
    for (const shade of [0.68, 1.18, 0.88])
      tints.push(a * shade, b * shade, c * shade)
    if (x > 0)
      idx.push(
        n - 3,
        n - 2,
        n,
        n,
        n - 2,
        n + 1,
        n - 2,
        n - 1,
        n + 1,
        n + 1,
        n - 1,
        n + 2,
      )
  }
  for (let i = 0; i <= 14; i++) {
    const t = i / 14
    strip(
      t,
      0.37 * sin(t * 2.98) - t * t * 0.26,
      0,
      0.009 + sin(t * PI) * 0.19,
      0.6 + t * 0.47,
      0.65 + t * 0.38,
      0.44 + t * 0.56,
    )
  }
  leaves.setAttribute("position", new T.Float32BufferAttribute(verts, 3))
  leaves.setAttribute("color", new T.Float32BufferAttribute(tints, 3))
  leaves.setIndex(idx)
  leaves.computeVertexNormals()
  const trees = []
  for (let i = 0; i < 245; i++) {
    const a = rand() * PI * 2,
      r = 35 + rand() * 29
    trees.push([sin(a) * r, cos(a) * r, 3 + rand() * 12])
  }
  trees.push(
    [-14, 14, 9],
    [17, 10, 8],
    [-23, -13, 10],
    [13, -16, 11],
    [24, 3, 7],
    [-8, 22, 10],
    [11, 22, 6],
  )
  batch(new T.CylinderGeometry(0.56, 1, 1, 9), trees.length, (add) => {
    for (const [x, z, h] of trees)
      add(x, land(x, z) + h * 0.49, z, h * 0.045, h, h * 0.045, 0x513920)
  })
  const bark = document.createElement("canvas")
  bark.width = 128
  bark.height = 512
  const barkPen = bark.getContext("2d")
  barkPen.fillStyle = "#dfc5aa"
  barkPen.fillRect(0, 0, 128, 512)
  for (let i = 0; i < 32; i++) {
    barkPen.fillStyle = "#453026"
    barkPen.fillRect(0, i * 16, 128, 3)
    barkPen.fillStyle = "#fff6"
    barkPen.fillRect(0, i * 16 + 3, 128, 2)
    for (let j = 0; j < 90; j++) {
      barkPen.fillStyle = j % 2 ? "#0002" : "#fff3"
      barkPen.fillRect(Math.random() * 128, i * 16 + Math.random() * 13, 1, 6)
    }
  }
  const rings = new T.CanvasTexture(bark)
  Object.assign(scene.children.at(-1).material, {
    map: rings,
    bumpMap: rings,
    bumpScale: 0.08,
  })
  batch(leaves, 17000, (add) => {
    function plant(x, y, z, r, n) {
      for (let j = 0; j < n; j++) {
        const a = j * 2.4,
          s = r * (0.61 + rand() * 0.51)
        add(
          x,
          y,
          z,
          s,
          s,
          s * 0.8,
          [0x397646, 0x67963b, 0x92b344, 0x447842][j % 4],
          a,
          (j / n - 0.45) * 1.1,
        )
      }
    }
    for (const [x, z, h] of trees) plant(x, land(x, z) + h, z, h * 0.46, 14)
    for (let i = 0; i < 530; i++) {
      const x = rand() * 94 - 47,
        z = rand() * 94 - 47,
        y = land(x, z)
      if (y > 0.28 && hypot(x, z - 18) > 4)
        plant(x, y, z, 0.42 + rand() ** 3 * 1.57, 10)
    }
  })
  leaves.setAttribute("uv", new T.Float32BufferAttribute(uv, 2))
  const frond = document.createElement("canvas")
  frond.width = 512
  frond.height = 256
  const pen = frond.getContext("2d")
  pen.fillStyle = "#edeeb5"
  pen.fillRect(0, 125, 512, 6)
  for (let i = 0; i < 42; i++)
    for (const s of [-1, 1]) {
      const x = i * 12.3,
        y = 128 + s * (83 + rand() * 45),
        tip = x + 32 + rand() * 26
      pen.beginPath()
      pen.moveTo(x, 128)
      pen.quadraticCurveTo(x + 12, y, tip, y)
      pen.quadraticCurveTo(x + 27, y, x + 12, 128)
      const c = 165 + rand() * 90
      pen.fillStyle = "rgb(" + c + "," + c + "," + c + ")"
      pen.fill()
    }
  Object.assign(scene.children.at(-1).material, {
    vertexColors: true,
    map: new T.CanvasTexture(frond),
    alphaTest: 0.39,
  })

  batch(new T.ConeGeometry(0.045, 1, 3), 65000, (add) => {
    for (let i = 0; i < 8000; i++) {
      const x = rand() * 86 - 43,
        z = rand() * 86 - 43,
        y = land(x, z)
      if (y < 0.37) continue
      const h = 0.085 + rand() ** 2 * 0.43
      for (let j = 0; j < 5; j++)
        add(
          x + rand() * 0.28,
          y + h * 0.34 - 0.04,
          z + rand() * 0.28,
          1,
          h,
          1,
          [0x97a239, 0x526721, 0x889633, 0xbdb450, 0x717e22][j],
          j * 1.2,
          rand() * 0.9,
        )
    }
  })
  scene.children.at(-1).castShadow = false
  // A canvas field camp marks the end of the expedition.
  const camp = new T.Group()
  camp.position.set(0, land(0, 25), 25)
  scene.add(camp)
  function prop(g, color, x, y, z) {
    const m = new T.Mesh(
      g,
      new T.MeshStandardMaterial({ color, side: T.DoubleSide }),
    )
    m.position.set(x, y, z)
    m.castShadow = true
    camp.add(m)
    return m
  }
  for (const s of [-1, 1]) {
    const canvas = prop(
      new T.BoxGeometry(3.54, 0.08, 4.5),
      0xbd732f,
      s * 1.07,
      1.34,
      0,
    )
    canvas.rotation.z = -s * 0.91
    prop(new T.CylinderGeometry(0.07, 0.07, 3.35), 0x523d2d, 0, 1.45, s * 2.15)
  }
  prop(new T.BoxGeometry(4, 0.12, 4), 0x473222, 0, 0.03, 0)
  prop(new T.CylinderGeometry(0.07, 0.07, 6), 0x5c4128, -2.8, 2.8, -1)
  prop(new T.BoxGeometry(1.86, 0.94, 0.045), 0xe8591e, -1.88, 5.25, -1)
  for (const x of [2.4, 3.5]) {
    prop(new T.BoxGeometry(0.98, 0.85, 1), 0x855628, x, 0.43, -1.9)
    for (const y of [0.12, 0.78])
      prop(new T.BoxGeometry(1.01, 0.1, 1.01), 0x422f23, x, y, -1.9)
  }
  return {
    scene,
    update(t, camera) {
      sky.position.copy(camera.position)
      const p = lake.geometry.attributes.position
      for (let i = 0; i < p.count; i++)
        p.setY(
          i,
          0.026 * sin(p.getX(i) * 3 + t * 1.6 + p.getZ(i) * 9) +
            0.014 * cos(p.getX(i) * 7 + p.getZ(i) * 5 - t),
        )
      p.needsUpdate = true
      lake.geometry.computeVertexNormals()
    },
  }
}
