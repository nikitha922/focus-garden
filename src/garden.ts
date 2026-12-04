import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export type PlantType = 'tulip' | 'sunflower' | 'bush' | 'pine' | 'cactus' | 'mushroom' | 'lotus' | 'bamboo'
export const TYPES: PlantType[] = ['tulip', 'bush', 'sunflower', 'pine', 'mushroom', 'cactus']

export interface Plot {
  id: string
  type: PlantType
  hue: number // 0..1, used for flowers, berries and caps
  state: 'grown' | 'wilted'
  minutes: number
  at: number
  label?: string
  activity?: string
}

export const COLS = 8
export const ROWS = 5
export const MAX_PLOTS = COLS * ROWS
const TILE = 1.5

export function plotPosition(i: number) {
  const c = i % COLS
  const r = Math.floor(i / COLS)
  return new THREE.Vector3((c - (COLS - 1) / 2) * TILE, 0.08, (r - (ROWS - 1) / 2) * TILE)
}

const mat = (color: THREE.ColorRepresentation, rough = 0.8) => new THREE.MeshStandardMaterial({ color, roughness: rough, flatShading: true })

function mesh(geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) {
  const o = new THREE.Mesh(geo, m)
  o.position.set(x, y, z)
  o.castShadow = true
  o.receiveShadow = true
  return o
}

/** Build one low-poly plant. The group origin is at the base; it is ~1 unit tall at full size. */
export function makePlant(type: PlantType, hue: number): THREE.Group {
  const g = new THREE.Group()
  const green = mat('#4caf50')
  const dark = mat('#2e7d32')
  const flower = mat(new THREE.Color().setHSL(hue, 0.75, 0.62))
  const centre = mat('#ffd54a')

  if (type === 'tulip') {
    g.add(mesh(new THREE.CylinderGeometry(0.035, 0.05, 0.62, 7), green, 0, 0.31, 0))
    for (const s of [-1, 1]) {
      const leaf = mesh(new THREE.SphereGeometry(0.14, 8, 6), dark, s * 0.13, 0.2, 0)
      leaf.scale.set(1.5, 0.2, 0.5)
      leaf.rotation.z = s * -0.7
      g.add(leaf)
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      const p = mesh(new THREE.SphereGeometry(0.12, 8, 6), flower, Math.cos(a) * 0.09, 0.74, Math.sin(a) * 0.09)
      p.scale.set(0.8, 1.5, 0.8)
      p.rotation.set(Math.sin(a) * 0.35, 0, -Math.cos(a) * 0.35)
      g.add(p)
    }
    g.add(mesh(new THREE.SphereGeometry(0.06, 8, 6), centre, 0, 0.72, 0))
  } else if (type === 'sunflower') {
    g.add(mesh(new THREE.CylinderGeometry(0.04, 0.06, 0.85, 7), green, 0, 0.42, 0))
    const leaf = mesh(new THREE.SphereGeometry(0.15, 8, 6), dark, 0.16, 0.3, 0)
    leaf.scale.set(1.5, 0.2, 0.7)
    leaf.rotation.z = -0.5
    g.add(leaf)
    const head = new THREE.Group()
    head.position.set(0, 0.9, 0.04)
    head.rotation.x = 0.35
    head.add(mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.06, 14), mat('#6d4c2f'), 0, 0, 0).rotateX(Math.PI / 2))
    const petal = mat(new THREE.Color().setHSL(0.13 + (hue - 0.5) * 0.04, 0.95, 0.58))
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2
      const p = mesh(new THREE.ConeGeometry(0.06, 0.2, 5), petal, Math.cos(a) * 0.24, Math.sin(a) * 0.24, 0)
      p.rotation.z = a - Math.PI / 2
      head.add(p)
    }
    g.add(head)
  } else if (type === 'bush') {
    const spots: [number, number, number, number][] = [[0, 0.24, 0, 0.3], [0.22, 0.2, 0.06, 0.23], [-0.2, 0.2, -0.04, 0.24], [0.02, 0.4, -0.08, 0.2]]
    for (const [x, y, z, r] of spots) g.add(mesh(new THREE.IcosahedronGeometry(r, 1), x > 0 ? green : dark, x, y, z))
    const berry = mat(new THREE.Color().setHSL(hue, 0.8, 0.55))
    for (let i = 0; i < 6; i++) {
      const a = i * 1.1
      g.add(mesh(new THREE.SphereGeometry(0.04, 6, 5), berry, Math.cos(a) * 0.3, 0.2 + (i % 3) * 0.12, Math.sin(a) * 0.3))
    }
  } else if (type === 'pine') {
    g.add(mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.3, 7), mat('#6d4c2f'), 0, 0.15, 0))
    ;[[0.44, 0.32, 0.4], [0.28, 0.54, 0.34], [0.2, 0.74, 0.3], [0.12, 0.92, 0.25]].forEach(([r, y, h], i) => g.add(mesh(new THREE.ConeGeometry(r, h, 8), i % 2 ? green : dark, 0, y, 0)))
  } else if (type === 'cactus') {
    const body = mat('#5aa86b')
    g.add(mesh(new THREE.CapsuleGeometry(0.14, 0.5, 4, 10), body, 0, 0.42, 0))
    for (const s of [-1, 1]) {
      g.add(mesh(new THREE.CapsuleGeometry(0.07, 0.16, 4, 8), body, s * 0.24, 0.42 + (s > 0 ? 0.1 : 0), 0))
      g.add(mesh(new THREE.CapsuleGeometry(0.07, 0.2, 4, 8), body, s * 0.3, 0.58 + (s > 0 ? 0.1 : 0), 0))
    }
    g.add(mesh(new THREE.SphereGeometry(0.07, 8, 6), flower, 0, 0.84, 0))
  } else if (type === 'lotus') {
    const pad = mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.04, 16), dark, 0, 0.05, 0)
    g.add(pad)
    const petal = mat(new THREE.Color().setHSL(hue, 0.7, 0.72))
    const inner = mat(new THREE.Color().setHSL(hue, 0.8, 0.82))
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2
      const p = mesh(new THREE.SphereGeometry(0.12, 8, 6), petal, Math.cos(a) * 0.17, 0.2, Math.sin(a) * 0.17)
      p.scale.set(0.6, 1.5, 0.9)
      p.rotation.set(Math.sin(a) * 0.9, -a, -Math.cos(a) * 0.9)
      g.add(p)
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + 0.3
      const p = mesh(new THREE.SphereGeometry(0.1, 8, 6), inner, Math.cos(a) * 0.08, 0.27, Math.sin(a) * 0.08)
      p.scale.set(0.6, 1.4, 0.8)
      p.rotation.set(Math.sin(a) * 0.4, -a, -Math.cos(a) * 0.4)
      g.add(p)
    }
    g.add(mesh(new THREE.SphereGeometry(0.05, 8, 6), centre, 0, 0.26, 0))
  } else if (type === 'bamboo') {
    const stalk = mat('#7fbf5a')
    const node = mat('#4f8f3a')
    ;[[0, 0, 1.0], [0.17, 0.08, 0.78], [-0.15, 0.1, 0.88], [0.04, -0.17, 0.66]].forEach(([x, z, h]) => {
      g.add(mesh(new THREE.CylinderGeometry(0.045, 0.055, h, 7), stalk, x, h / 2, z))
      for (let y = 0.22; y < h - 0.05; y += 0.24) g.add(mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.03, 7), node, x, y, z))
      const leaf = mesh(new THREE.SphereGeometry(0.14, 8, 6), green, x + 0.08, h - 0.02, z)
      leaf.scale.set(1.6, 0.25, 0.5)
      leaf.rotation.z = -0.4
      g.add(leaf)
    })
  } else {
    g.add(mesh(new THREE.CylinderGeometry(0.1, 0.13, 0.34, 9), mat('#f2e8d5'), 0, 0.17, 0))
    const cap = mesh(new THREE.SphereGeometry(0.34, 12, 8, 0, Math.PI * 2, 0, Math.PI / 2), mat(new THREE.Color().setHSL(hue, 0.7, 0.5)), 0, 0.32, 0)
    cap.scale.y = 0.85
    g.add(cap)
    const dot = mat('#ffffff')
    for (let i = 0; i < 6; i++) {
      const a = i * 1.05
      const r = 0.18 + (i % 2) * 0.1
      g.add(mesh(new THREE.SphereGeometry(0.045, 6, 5), dot, Math.cos(a) * r, 0.5 - (r - 0.18) * 0.7, Math.sin(a) * r))
    }
  }
  return g
}

/** Turn a plant brown and droop it. Materials are cloned so shared ones stay untouched. */
function wilt(plant: THREE.Group) {
  plant.traverse((o) => {
    const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined
    if (m && m.color) {
      const c = m.clone()
      c.color.lerp(new THREE.Color('#7a5a38'), 0.8)
      ;(o as THREE.Mesh).material = c
    }
  })
  plant.rotation.z = 0.55
  plant.rotation.x = 0.15
}

interface PlantObj {
  group: THREE.Group
  s: number
  v: number
  target: number
  index: number
}

/** The 3D garden: lawn, soil plots and the plants that grow on them. */
export class Garden {
  readonly group = new THREE.Group()
  private plants = new Map<string, PlantObj>()
  private meta = new Map<string, string>()

  constructor(scene: THREE.Scene) {
    const lawn = mesh(new THREE.CylinderGeometry(9.6, 9.9, 0.5, 48), mat('#7cc36b', 0.95), 0, -0.25, 0)
    lawn.castShadow = false
    this.group.add(lawn)
    const soilMat = mat('#8b5e3c', 0.95)
    const edge = mat('#a98258', 0.9)
    for (let i = 0; i < MAX_PLOTS; i++) {
      const p = plotPosition(i)
      const tile = mesh(new RoundedBoxGeometry(1.34, 0.16, 1.34, 3, 0.05), soilMat, p.x, 0.0, p.z)
      tile.castShadow = false
      this.group.add(tile)
      const rim = mesh(new RoundedBoxGeometry(1.4, 0.1, 1.4, 3, 0.04), edge, p.x, -0.03, p.z)
      rim.castShadow = false
      this.group.add(rim)
    }
    // Scenery around the edge.
    let seed = 7
    const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
    for (let i = 0; i < 16; i++) {
      const a = (i / 16) * Math.PI * 2 + rnd() * 0.3
      const r = 7.4 + rnd() * 1.6
      const tree = makePlant(i % 3 === 0 ? 'bush' : 'pine', 0.9)
      tree.position.set(Math.cos(a) * r, 0, Math.sin(a) * r)
      tree.scale.setScalar(1.3 + rnd() * 0.9)
      tree.rotation.y = rnd() * 6
      this.group.add(tree)
    }
    for (let i = 0; i < 14; i++) {
      const a = rnd() * Math.PI * 2
      const r = 7.2 + rnd() * 2
      const rock = mesh(new THREE.DodecahedronGeometry(0.15 + rnd() * 0.15, 0), mat('#a8aab0'), Math.cos(a) * r, 0.08, Math.sin(a) * r)
      rock.scale.y = 0.6
      this.group.add(rock)
    }
    scene.add(this.group)
  }

  /** Make the scene match the saved plots plus the plant that is growing right now. */
  sync(plots: Plot[], live: { id: string; type: PlantType; hue: number } | null, instant = false) {
    const wanted = new Map<string, { type: PlantType; hue: number; wilted: boolean; index: number }>()
    plots.forEach((p, i) => wanted.set(p.id, { type: p.type, hue: p.hue, wilted: p.state === 'wilted', index: i }))
    if (live) wanted.set(live.id, { type: live.type, hue: live.hue, wilted: false, index: plots.length })

    for (const [id, obj] of this.plants) {
      if (!wanted.has(id)) {
        this.group.remove(obj.group)
        this.plants.delete(id)
        this.meta.delete(id)
      }
    }
    for (const [id, w] of wanted) {
      const key = `${w.type}:${w.hue}:${w.wilted}`
      let obj = this.plants.get(id)
      if (obj && this.meta.get(id) !== key) {
        this.group.remove(obj.group)
        this.plants.delete(id)
        obj = undefined
      }
      if (!obj) {
        const grp = makePlant(w.type, w.hue)
        if (w.wilted) wilt(grp)
        grp.scale.setScalar(0.001)
        this.group.add(grp)
        const start = instant ? (w.wilted ? 0.7 : 1) : 0.001
        grp.scale.setScalar(start)
        obj = { group: grp, s: start, v: 0, target: 1, index: w.index }
        this.plants.set(id, obj)
        this.meta.set(id, key)
      }
      obj.index = w.index
      obj.group.position.copy(plotPosition(w.index))
      obj.target = w.wilted ? 0.7 : 1
    }
  }

  /** Grow the live plant with the timer (progress 0..1). */
  setProgress(id: string, progress: number) {
    const obj = this.plants.get(id)
    if (obj) obj.target = 0.08 + progress * 0.92
  }

  update(dt: number, time: number) {
    for (const obj of this.plants.values()) {
      // Springy growth: overshoots a little when a plant finishes, which reads as a "pop".
      obj.v += (obj.target - obj.s) * 90 * dt
      obj.v *= Math.exp(-9 * dt)
      obj.s = Math.max(0.001, obj.s + obj.v * dt)
      obj.group.scale.setScalar(obj.s)
      if (Math.abs(obj.group.rotation.z) < 0.01) obj.group.rotation.z = Math.sin(time * 1.4 + obj.index) * 0.03
    }
  }
}
