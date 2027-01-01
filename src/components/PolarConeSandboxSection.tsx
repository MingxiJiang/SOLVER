import { useMemo, useRef, useState } from "react"
import { PAPER_META } from "@/data/solverData"

type ConeMode = "wide" | "narrow"
type UpdateMethod = "solver" | "edge" | "pcgrad"
type ViewDim = "3d" | "2d"
type SkillStatus = "safe" | "drift" | "forgetting"
type Vec2 = [number, number]
type Vec3 = [number, number, number]

interface SkillAnchor {
  id: string
  short: string
  name: string
  normalDeg: number
  normal: Vec2
}

interface ConeConfig {
  mode: ConeMode
  upperDeg: number
  lowerDeg: number
  eta: number
  kappa: number
  skills: SkillAnchor[]
}

const rad = (deg: number) => (deg * Math.PI) / 180
const wrap180 = (deg: number) => {
  let d = ((deg + 180) % 360 + 360) % 360 - 180
  if (d === -180) d = 180
  return d
}

const unit = (deg: number): Vec2 => [Math.cos(rad(deg)), Math.sin(rad(deg))]
const dot = (a: Vec2, b: Vec2) => a[0] * b[0] + a[1] * b[1]
const norm = (a: Vec2) => Math.hypot(a[0], a[1])

const dot3 = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2]
const cross3 = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
]
const norm3 = (a: Vec3) => Math.hypot(a[0], a[1], a[2])
const scale3 = (a: Vec3, s: number): Vec3 => [a[0] * s, a[1] * s, a[2] * s]
const add3 = (a: Vec3, b: Vec3): Vec3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]]
const sub3 = (a: Vec3, b: Vec3): Vec3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]]
const unit3 = (a: Vec3): Vec3 => {
  const n = norm3(a)
  return n > 1e-12 ? [a[0] / n, a[1] / n, a[2] / n] : [0, 0, 1]
}

/** All Core Anchor skills belong to the same 7-DoF LIBERO-10 Action-Expert LoRA. */
const CONE_CONFIGS: Record<ConeMode, ConeConfig> = {
  wide: {
    mode: "wide",
    upperDeg: 82,
    lowerDeg: 14,
    eta: 0.44,
    kappa: 0.085,
    skills: [
      { id: "a", short: "Anchor 1", name: "Put Moka Pot on Stove", normalDeg: -8, normal: unit(-8) },
      { id: "b", short: "Anchor 2", name: "Close Microwave Door", normalDeg: 104, normal: unit(104) },
    ],
  },
  narrow: {
    mode: "narrow",
    upperDeg: 62,
    lowerDeg: 30,
    eta: 0.62,
    kappa: 0.055,
    skills: [
      { id: "a", short: "Anchor 1", name: "Put Moka Pot on Stove", normalDeg: -28, normal: unit(-28) },
      { id: "b", short: "Anchor 2", name: "Close Microwave Door", normalDeg: 120, normal: unit(120) },
      { id: "c", short: "Anchor 3", name: "Put Soup in Basket", normalDeg: 46, normal: unit(46) },
    ],
  },
}

/** Exact M x M cyclic coordinate descent dual-QP projection onto the joint polar cone. */
function solvePolarCone(gPos: Vec2, anchors: Vec2[]): Vec2 {
  const m = anchors.length
  const eps = 1e-12
  const G: number[][] = Array.from({ length: m }, (_, i) =>
    Array.from(
      { length: m },
      (_, j) => dot(anchors[i], anchors[j]) + (i === j ? eps : 0)
    )
  )
  const b = anchors.map((a) => dot(a, gPos))
  const lam = new Array<number>(m).fill(0)

  for (let sweep = 0; sweep < 80; sweep += 1) {
    for (let i = 0; i < m; i += 1) {
      let s = b[i]
      for (let j = 0; j < m; j += 1) {
        if (j !== i) s += G[i][j] * lam[j]
      }
      lam[i] = Math.max(0, -s / G[i][i])
    }
  }

  let rx = gPos[0]
  let ry = gPos[1]
  for (let i = 0; i < m; i += 1) {
    rx += lam[i] * anchors[i][0]
    ry += lam[i] * anchors[i][1]
  }
  return [rx, ry]
}

/** Sequential pairwise projection (Yu et al., 2020 PCGrad). */
function solveSequentialPcgrad(gPos: Vec2, anchors: Vec2[]): Vec2 {
  let vx = gPos[0]
  let vy = gPos[1]
  for (const a of anchors) {
    const d = vx * a[0] + vy * a[1]
    if (d < 0) {
      vx -= d * a[0]
      vy -= d * a[1]
    }
  }
  return [vx, vy]
}

/** Sequential pairwise half-space projection in R^3. */
function solveSequentialPcgrad3D(gPos: Vec3, anchors: Vec3[]): Vec3 {
  let v: Vec3 = [gPos[0], gPos[1], gPos[2]]
  for (const a of anchors) {
    const d = dot3(v, a)
    if (d < 0) {
      v = sub3(v, scale3(a, d))
    }
  }
  return v
}

const PRESETS: Array<{
  id: string
  label: string
  coneMode: ConeMode
  angleDeg: number
}> = [
  { id: "single", label: "Single-anchor conflict", coneMode: "wide", angleDeg: -28 },
  { id: "dual", label: "Dual-anchor conflict", coneMode: "wide", angleDeg: -138 },
  { id: "narrow3", label: "3-anchor narrow cone", coneMode: "narrow", angleDeg: -135 },
  { id: "aligned", label: "Aligned update", coneMode: "wide", angleDeg: 48 },
]

const METHODS: Array<{ id: UpdateMethod; label: string; shortLabel: string }> = [
  { id: "solver", label: "SOLVER (QP + Barrier)", shortLabel: "SOLVER" },
  { id: "edge", label: "Boundary Only (η = 0)", shortLabel: "Boundary" },
  { id: "pcgrad", label: "Sequential PCGrad", shortLabel: "PCGrad" },
]

const DEFAULT_YAW = -20
const DEFAULT_ELEV = 22

// Orthonormal 3D cone frame tilted slightly up-left (matching classic 3D cone silhouette)
const C_HAT: Vec3 = unit3([-0.18, 0.06, 0.982])
const E1_HAT: Vec3 = unit3(sub3([1, 0, 0], scale3(C_HAT, dot3([1, 0, 0], C_HAT))))
const E2_HAT: Vec3 = cross3(C_HAT, E1_HAT)
const LIGHT_DIR: Vec3 = unit3([-0.62, -0.58, 0.52])

export function PolarConeSandboxSection() {
  const [viewDim, setViewDim] = useState<ViewDim>("3d")
  const [coneMode, setConeMode] = useState<ConeMode>("wide")
  const [method, setMethod] = useState<UpdateMethod>("solver")
  const [angleDeg, setAngleDeg] = useState<number>(-28)
  const [camYawDeg, setCamYawDeg] = useState<number>(DEFAULT_YAW)
  const [camElevDeg, setCamElevDeg] = useState<number>(DEFAULT_ELEV)
  const [dragging, setDragging] = useState<boolean>(false)
  const [orbiting, setOrbiting] = useState<boolean>(false)

  const svg2dRef = useRef<SVGSVGElement>(null)
  const svg3dRef = useRef<SVGSVGElement>(null)
  const drag3dRef = useRef<{ startX: number; startAngle: number } | null>(null)
  const orbitRef = useRef<{ startX: number; startY: number; startYaw: number; startElev: number } | null>(null)

  const W = 600
  const H = 430

  // 2D coordinate transform
  const ox = 224
  const oy = 250
  const scale = 140
  const rCone = 182
  const px = (x: number) => ox + x * scale
  const py = (y: number) => oy - y * scale

  const config = CONE_CONFIGS[coneMode]

  // Shared 2D exact simulation (drives 2D Cross-Section and right-hand telemetry)
  const sim = useMemo(() => {
    const anchors = config.skills.map((s) => s.normal)
    const gPos = unit(angleDeg)
    const gPerp = solvePolarCone(gPos, anchors)
    const gPc = solveSequentialPcgrad(gPos, anchors)

    const gBar: Vec2 = [
      anchors.reduce((acc, a) => acc + a[0], 0) / anchors.length,
      anchors.reduce((acc, a) => acc + a[1], 0) / anchors.length,
    ]
    const rawSolver: Vec2 = [
      gPerp[0] + config.eta * gBar[0],
      gPerp[1] + config.eta * gBar[1],
    ]
    const rawSolverLen = norm(rawSolver)
    const gSolver: Vec2 =
      rawSolverLen > 1.04
        ? [rawSolver[0] * (1.04 / rawSolverLen), rawSolver[1] * (1.04 / rawSolverLen)]
        : rawSolver

    const activeVec: Vec2 =
      method === "solver" ? gSolver : method === "edge" ? gPerp : gPc

    const sqLen = activeVec[0] * activeVec[0] + activeVec[1] * activeVec[1]
    const skillTelemetry = config.skills.map((skill) => {
      const firstOrder = dot(skill.normal, activeVec)
      const curvedMargin = firstOrder - config.kappa * sqLen
      const rawDot = dot(skill.normal, gPos)
      let status: SkillStatus = "safe"
      if (firstOrder < -0.005) status = "forgetting"
      else if (curvedMargin < -0.003) status = "drift"
      return {
        ...skill,
        firstOrder,
        curvedMargin,
        rawDot,
        status,
      }
    })

    const hasForgetting = skillTelemetry.some((s) => s.status === "forgetting")
    const hasDrift = skillTelemetry.some((s) => s.status === "drift")
    const rawViolatesCount = skillTelemetry.filter((s) => s.rawDot < -0.005).length
    const progressPct = Math.max(0, Math.round(dot(gPos, activeVec) * 100))

    // 5 multi-step dots reflecting second-order outward drift when boundary-riding without barrier
    const stepDots: Array<[number, number]> = []
    const activeLen = norm(activeVec)
    if (activeLen > 0.05) {
      const midDir = unit((config.lowerDeg + config.upperDeg) / 2)
      const bendDir: Vec2 =
        method === "edge"
          ? [activeVec[0] / activeLen - midDir[0], activeVec[1] / activeLen - midDir[1]]
          : [0, 0]
      const bendNorm = norm(bendDir)
      for (const t of [0.22, 0.42, 0.62, 0.82]) {
        const driftMag = method === "edge" && bendNorm > 0.05 ? 0.045 * t * t : 0
        const bx = activeVec[0] * t + (bendNorm > 0.05 ? (bendDir[0] / bendNorm) * driftMag : 0)
        const by = activeVec[1] * t + (bendNorm > 0.05 ? (bendDir[1] / bendNorm) * driftMag : 0)
        stepDots.push([px(bx), py(by)])
      }
    }

    return {
      gPos,
      gPerp,
      gSolver,
      gPc,
      activeVec,
      skillTelemetry,
      hasForgetting,
      hasDrift,
      rawViolatesCount,
      progressPct,
      stepDots,
    }
  }, [angleDeg, config, method])

  // 2D Cross-Section geometry
  const geometry = useMemo(() => {
    const sectorPath = (degStart: number, degEnd: number, radius: number) => {
      const p1x = ox + Math.cos(rad(degStart)) * radius
      const p1y = oy - Math.sin(rad(degStart)) * radius
      const p2x = ox + Math.cos(rad(degEnd)) * radius
      const p2y = oy - Math.sin(rad(degEnd)) * radius
      const largeArc = degEnd - degStart > 180 ? 1 : 0
      return `M ${ox} ${oy} L ${p1x.toFixed(1)} ${p1y.toFixed(1)} A ${radius} ${radius} 0 ${largeArc} 0 ${p2x.toFixed(1)} ${p2y.toFixed(1)} Z`
    }

    const uLower = unit(config.lowerDeg)
    const aLower = unit(config.lowerDeg + 90)
    const uUpper = unit(config.upperDeg)
    const aUpper = unit(config.upperDeg - 90)

    const sMax = rCone / scale
    const curveFactor = config.kappa * 1.45
    const samples = 18

    const lowerCurvePts: Array<[number, number]> = []
    for (let i = 0; i <= samples; i += 1) {
      const s = (i / samples) * sMax
      const shift = curveFactor * s * s
      lowerCurvePts.push([
        px(s * uLower[0] + shift * aLower[0]),
        py(s * uLower[1] + shift * aLower[1]),
      ])
    }

    const upperCurvePts: Array<[number, number]> = []
    for (let i = 0; i <= samples; i += 1) {
      const s = (i / samples) * sMax
      const shift = curveFactor * s * s
      upperCurvePts.push([
        px(s * uUpper[0] + shift * aUpper[0]),
        py(s * uUpper[1] + shift * aUpper[1]),
      ])
    }

    const lowerEnd = lowerCurvePts[lowerCurvePts.length - 1]
    const upperEnd = upperCurvePts[upperCurvePts.length - 1]
    const endDegLower = Math.atan2(oy - lowerEnd[1], lowerEnd[0] - ox)
    const endDegUpper = Math.atan2(oy - upperEnd[1], upperEnd[0] - ox)
    const outerRadius = Math.hypot(lowerEnd[0] - ox, oy - lowerEnd[1])

    const capPts: Array<[number, number]> = []
    for (let i = 1; i < 10; i += 1) {
      const a = endDegLower + (i / 10) * (endDegUpper - endDegLower)
      capPts.push([ox + Math.cos(a) * outerRadius, oy - Math.sin(a) * outerRadius])
    }

    const curvedFillPath = [
      `M ${ox} ${oy}`,
      ...lowerCurvePts.slice(1).map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`),
      ...capPts.map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`),
      ...[...upperCurvePts].reverse().map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`),
      "Z",
    ].join(" ")

    const lowerCurveStroke =
      `M ${ox} ${oy} ` +
      lowerCurvePts
        .slice(1)
        .map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(" ")

    const upperCurveStroke =
      `M ${ox} ${oy} ` +
      upperCurvePts
        .slice(1)
        .map(([x, y]) => `L ${x.toFixed(1)} ${y.toFixed(1)}`)
        .join(" ")

    const midDeg = (config.lowerDeg + config.upperDeg) / 2

    const a3PosEnd: [number, number] = [
      ox + Math.cos(rad(136)) * 160,
      oy - Math.sin(rad(136)) * 160,
    ]
    const a3NegEnd: [number, number] = [
      ox + Math.cos(rad(-44)) * 160,
      oy - Math.sin(rad(-44)) * 160,
    ]

    return {
      forgetsAPath: sectorPath(config.upperDeg, config.upperDeg + 85, rCone),
      forgetsBPath: sectorPath(config.lowerDeg - 85, config.lowerDeg, rCone),
      tangentConePath: sectorPath(config.lowerDeg, config.upperDeg, rCone),
      curvedFillPath,
      lowerCurveStroke,
      upperCurveStroke,
      upperRayEnd: [
        ox + Math.cos(rad(config.upperDeg)) * rCone,
        oy - Math.sin(rad(config.upperDeg)) * rCone,
      ] as [number, number],
      lowerRayEnd: [
        ox + Math.cos(rad(config.lowerDeg)) * rCone,
        oy - Math.sin(rad(config.lowerDeg)) * rCone,
      ] as [number, number],
      forgetsALabel: [
        ox + Math.cos(rad(config.upperDeg + 48)) * 124,
        oy - Math.sin(rad(config.upperDeg + 48)) * 124,
      ] as [number, number],
      forgetsBLabel: [
        ox + Math.cos(rad(config.lowerDeg - 68)) * 130,
        oy - Math.sin(rad(config.lowerDeg - 68)) * 130,
      ] as [number, number],
      coneLabel: [
        ox + Math.cos(rad(midDeg)) * (config.mode === "narrow" ? 196 : 130),
        oy - Math.sin(rad(midDeg)) * (config.mode === "narrow" ? 196 : 130),
      ] as [number, number],
      a3PosEnd,
      a3NegEnd,
    }
  }, [config])

  // 3D Safe Update Cone exact geometry & depth-sorted SVG scene
  const scene3d = useMemo(() => {
    const ox3d = 228
    const oy3d = 298
    const scale3d = 180
    const psi = rad(camYawDeg)
    const beta = rad(camElevDeg)
    const cosPsi = Math.cos(psi)
    const sinPsi = Math.sin(psi)
    const cosBeta = Math.cos(beta)
    const sinBeta = Math.sin(beta)

    const camDir: Vec3 = [-sinPsi * cosBeta, -cosPsi * cosBeta, sinBeta]

    const proj = (p: Vec3): { x: number; y: number; depth: number } => {
      const xs = p[0] * cosPsi - p[1] * sinPsi
      const ys = p[0] * sinPsi * sinBeta + p[1] * cosPsi * sinBeta + p[2] * cosBeta
      const zs = -p[0] * sinPsi * cosBeta - p[1] * cosPsi * cosBeta + p[2] * sinBeta
      const persp = 1 / (1 - 0.13 * zs)
      return {
        x: ox3d + xs * persp * scale3d,
        y: oy3d - ys * persp * scale3d,
        depth: zs,
      }
    }

    const alphaDeg = coneMode === "wide" ? 27 : 20
    const alpha = rad(alphaDeg)
    const cosA = Math.cos(alpha)
    const sinA = Math.sin(alpha)
    const coneLen = 1.18
    const midLen = coneLen * 0.56

    const radialDir = (phiRad: number): Vec3 =>
      add3(scale3(E1_HAT, Math.cos(phiRad)), scale3(E2_HAT, Math.sin(phiRad)))

    const rayOnCone = (phiRad: number): Vec3 =>
      add3(scale3(C_HAT, cosA), scale3(radialDir(phiRad), sinA))

    const outwardNormal = (phiRad: number): Vec3 =>
      sub3(scale3(radialDir(phiRad), cosA), scale3(C_HAT, sinA))

    const inwardAnchorNormal = (phiDeg: number): Vec3 =>
      sub3(scale3(C_HAT, sinA), scale3(radialDir(rad(phiDeg)), cosA))

    // Ground reference disc (z = 0)
    const groundR = 1.12
    const groundSamples = 56
    const groundPts: string[] = []
    for (let i = 0; i <= groundSamples; i += 1) {
      const a = (i / groundSamples) * Math.PI * 2
      const pt = proj([Math.cos(a) * groundR, Math.sin(a) * groundR, 0])
      groundPts.push(`${i === 0 ? "M" : "L"} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    }
    const groundEllipsePath = groundPts.join(" ") + " Z"
    const groundX1 = proj([-groundR, 0, 0])
    const groundX2 = proj([groundR, 0, 0])
    const groundY1 = proj([0, -groundR, 0])
    const groundY2 = proj([0, groundR, 0])

    // 36 cone longitudinal facets split into back & front for true 3D Painter's order
    const N = 36
    const origin2d = proj([0, 0, 0])
    const backFacets: Array<{ d: string; opacity: number; key: number }> = []
    const frontFacets: Array<{ d: string; opacity: number; key: number }> = []
    const backMidSegs: Array<{ d: string; key: number }> = []
    const frontMidSegs: Array<{ d: string; key: number }> = []
    const backRimSegs: Array<{ d: string; key: number }> = []
    const frontRimSegs: Array<{ d: string; key: number }> = []
    const meridianLines: Array<{ x2: number; y2: number; isFront: boolean; key: number }> = []

    for (let i = 0; i < N; i += 1) {
      const phi0 = (i / N) * Math.PI * 2
      const phi1 = ((i + 1) / N) * Math.PI * 2
      const phiMid = ((i + 0.5) / N) * Math.PI * 2

      const r0 = rayOnCone(phi0)
      const r1 = rayOnCone(phi1)
      const p0 = proj(scale3(r0, coneLen))
      const p1 = proj(scale3(r1, coneLen))
      const m0 = proj(scale3(r0, midLen))
      const m1 = proj(scale3(r1, midLen))

      const nMid = outwardNormal(phiMid)
      const facing = dot3(nMid, camDir)
      const lit = 0.5 + 0.5 * dot3(nMid, LIGHT_DIR)

      const triPath = `M ${origin2d.x.toFixed(1)} ${origin2d.y.toFixed(1)} L ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)} Z`
      const midPath = `M ${m0.x.toFixed(1)} ${m0.y.toFixed(1)} L ${m1.x.toFixed(1)} ${m1.y.toFixed(1)}`
      const rimPath = `M ${p0.x.toFixed(1)} ${p0.y.toFixed(1)} L ${p1.x.toFixed(1)} ${p1.y.toFixed(1)}`

      if (facing < 0) {
        backFacets.push({
          d: triPath,
          opacity: Number((0.065 + 0.055 * (1 - lit)).toFixed(3)),
          key: i,
        })
        backMidSegs.push({ d: midPath, key: i })
        backRimSegs.push({ d: rimPath, key: i })
      } else {
        frontFacets.push({
          d: triPath,
          opacity: Number((0.105 + 0.135 * (1 - lit)).toFixed(3)),
          key: i,
        })
        frontMidSegs.push({ d: midPath, key: i })
        frontRimSegs.push({ d: rimPath, key: i })
      }

      if (i % 4 === 0) {
        const nLine = outwardNormal(phi0)
        meridianLines.push({
          x2: p0.x,
          y2: p0.y,
          isFront: dot3(nLine, camDir) >= 0,
          key: i,
        })
      }
    }

    // Smooth 360-degree periodic mapping from angleDeg -> 3D frontier vector gPos3
    const delta = wrap180(angleDeg - 47)
    const theta = rad(8 + 96 * (1 - Math.pow(Math.cos(rad(delta) / 2), 4)))
    const phi = rad(angleDeg + 55)
    const gPosLen = 0.86
    const gPosDir: Vec3 = add3(
      scale3(C_HAT, Math.cos(theta)),
      scale3(radialDir(phi), Math.sin(theta))
    )
    const gPos3: Vec3 = scale3(gPosDir, gPosLen)

    // Supporting Core Anchor half-space normals on the 3D cone
    const anchorPhis = coneMode === "wide" ? [-145, -15] : [-145, -15, 95]
    const anchors3 = anchorPhis.map((pDeg) => inwardAnchorNormal(pDeg))
    const rawViolates3Count = anchors3.filter((a) => dot3(a, gPos3) < -0.01).length

    // Exact 3D Second-Order Cone orthogonal projection gPerp3 onto the rendered cone
    const rWall = rayOnCone(phi)
    let gPerp3: Vec3
    const rawOutside3 = theta > alpha + 0.025
    if (!rawOutside3) {
      gPerp3 = gPos3
    } else if (theta >= alpha + Math.PI / 2 - 0.02) {
      gPerp3 = [0, 0, 0]
    } else {
      gPerp3 = scale3(rWall, gPosLen * Math.cos(theta - alpha))
    }

    // SOLVER Safe Update: orthogonal cone projection + inward Lyapunov restoring barrier
    const barrierShift = scale3(C_HAT, coneMode === "wide" ? 0.16 : 0.19)
    const rawSolver3 = add3(gPerp3, barrierShift)
    const rawSolver3Len = norm3(rawSolver3)
    const gSolver3 =
      rawSolver3Len > 0.9
        ? scale3(rawSolver3, 0.9 / rawSolver3Len)
        : rawSolver3

    // Sequential 3D PCGrad (violates Anchor 1 on multi-anchor conflict)
    const rawPc3 =
      rawViolates3Count >= 2 ? solveSequentialPcgrad3D(gPos3, anchors3) : gPerp3
    const rawPc3Len = norm3(rawPc3)
    const gPc3 = rawPc3Len > 0.96 ? scale3(rawPc3, 0.96 / rawPc3Len) : rawPc3

    const activeVec3 =
      method === "solver" ? gSolver3 : method === "edge" ? gPerp3 : gPc3

    // Projected 3D vectors
    const coreAxisTip = proj(scale3(C_HAT, coneLen * 0.96))
    const gPosTip = proj(gPos3)
    const gPerpTip = proj(gPerp3)
    const activeTip = proj(activeVec3)
    const activeLen3 = norm3(activeVec3)

    // 3D right-angle corner marker flush in span(rWall, gPos3 - gPerp3)
    let rightAngle3Path: string | null = null
    const projDist3 = norm3(sub3(gPos3, gPerp3))
    const perpLen3 = norm3(gPerp3)
    if (rawOutside3 && projDist3 > 0.08 && perpLen3 > 0.14) {
      const uWall = scale3(rWall, -1)
      const uDrop = unit3(sub3(gPos3, gPerp3))
      const sq = 0.085
      const q1 = proj(add3(gPerp3, scale3(uWall, sq)))
      const q2 = proj(add3(add3(gPerp3, scale3(uWall, sq)), scale3(uDrop, sq)))
      const q3 = proj(add3(gPerp3, scale3(uDrop, sq)))
      rightAngle3Path = `M ${q1.x.toFixed(1)} ${q1.y.toFixed(1)} L ${q2.x.toFixed(1)} ${q2.y.toFixed(1)} L ${q3.x.toFixed(1)} ${q3.y.toFixed(1)}`
    }

    // Drop-line midpoint for "Projected onto cone" callout
    const dropMid = {
      x: (gPosTip.x + gPerpTip.x) / 2,
      y: (gPosTip.y + gPerpTip.y) / 2,
    }

    // Anchor-aware label clamping so text never clips at SVG left/right edges at any angle
    const clampAnchorX = (x: number, anchor: "start" | "end", textWidth: number) =>
      anchor === "start"
        ? Math.max(14, Math.min(W - textWidth - 14, x))
        : Math.max(textWidth + 14, Math.min(W - 14, x))
    const clampY = (y: number, padTop = 26, padBot = 16) =>
      Math.max(padTop, Math.min(H - padBot, y))

    const frontierOnRight = gPosTip.x >= origin2d.x - 6
    const frontierNearLeftEdge = !frontierOnRight && gPosTip.x < 156
    const frontierAnchor: "start" | "end" =
      frontierOnRight || frontierNearLeftEdge ? "start" : "end"
    const frontierRawX = frontierNearLeftEdge
      ? Math.max(14, gPosTip.x - 20)
      : gPosTip.x + (frontierOnRight ? 16 : -16)
    const frontierLabel = {
      x: clampAnchorX(frontierRawX, frontierAnchor, 134),
      y: clampY(rawOutside3 ? gPosTip.y + (frontierNearLeftEdge ? 26 : 24) : gPosTip.y - 18),
      anchor: frontierAnchor,
    }

    const activeOnRight = activeTip.x >= origin2d.x - 10
    const activeNearLeftEdge = !activeOnRight && activeTip.x < 192
    const activeAnchor: "start" | "end" =
      activeOnRight || activeNearLeftEdge ? "start" : "end"
    const activeRawX = activeNearLeftEdge
      ? Math.max(14, activeTip.x - 36)
      : activeTip.x + (activeOnRight ? 18 : -18)
    const activeLabel = {
      x: clampAnchorX(activeRawX, activeAnchor, 174),
      y: clampY(activeTip.y - 14),
      anchor: activeAnchor,
    }

    const dropOnRight = dropMid.x >= origin2d.x
    const dropNearLeftEdge = !dropOnRight && dropMid.x < 144
    const dropAnchor: "start" | "end" =
      dropOnRight || dropNearLeftEdge ? "start" : "end"
    const dropRawX = dropNearLeftEdge
      ? Math.max(14, dropMid.x - 28)
      : dropMid.x + (dropOnRight ? 12 : -12)
    const dropLabel = {
      x: clampAnchorX(dropRawX, dropAnchor, 124),
      y: clampY(dropMid.y - 10),
      anchor: dropAnchor,
    }

    // Enforce clear vertical spacing between labels on the same side
    if (
      Math.abs(activeLabel.y - frontierLabel.y) < 24 &&
      Math.abs(activeLabel.x - frontierLabel.x) < 130
    ) {
      activeLabel.y = clampY(activeLabel.y - 18)
      frontierLabel.y = clampY(frontierLabel.y + 20)
    }
    if (
      Math.abs(dropLabel.y - frontierLabel.y) < 22 &&
      Math.abs(dropLabel.x - frontierLabel.x) < 140
    ) {
      dropLabel.y = clampY(dropLabel.y - 12)
      frontierLabel.y = clampY(frontierLabel.y + 14)
    }
    if (
      Math.abs(dropLabel.y - activeLabel.y) < 22 &&
      Math.abs(dropLabel.x - activeLabel.x) < 140
    ) {
      activeLabel.y = clampY(activeLabel.y - 14)
      dropLabel.y = clampY(dropLabel.y + 10)
    }

    return {
      origin2d,
      groundEllipsePath,
      groundX1,
      groundX2,
      groundY1,
      groundY2,
      backFacets,
      frontFacets,
      backMidSegs,
      frontMidSegs,
      backRimSegs,
      frontRimSegs,
      meridianLines,
      coreAxisTip,
      gPosTip,
      gPerpTip,
      activeTip,
      activeLen3,
      rawOutside3,
      perpLen3,
      rightAngle3Path,
      frontierLabel,
      activeLabel,
      dropLabel,
    }
  }, [angleDeg, camElevDeg, camYawDeg, coneMode, method])

  function updateAngleFromPointer2D(clientX: number, clientY: number) {
    const svg = svg2dRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const sx = ((clientX - rect.left) / rect.width) * W
    const sy = ((clientY - rect.top) / rect.height) * H
    const dx = sx - ox
    const dy = oy - sy
    if (Math.hypot(dx, dy) < 12) return
    setAngleDeg(Math.round((Math.atan2(dy, dx) * 180) / Math.PI))
  }

  const rightAnglePath2D = useMemo(() => {
    const projDist = Math.hypot(sim.gPos[0] - sim.gPerp[0], sim.gPos[1] - sim.gPerp[1])
    const perpLen = norm(sim.gPerp)
    if (projDist < 0.06 || perpLen < 0.16) return null
    const uWall: Vec2 = [-sim.gPerp[0] / perpLen, -sim.gPerp[1] / perpLen]
    const uProj: Vec2 = [
      (sim.gPos[0] - sim.gPerp[0]) / projDist,
      (sim.gPos[1] - sim.gPerp[1]) / projDist,
    ]
    const sq = 9
    const gx = px(sim.gPerp[0])
    const gy = py(sim.gPerp[1])
    const p1x = gx + sq * uWall[0]
    const p1y = gy - sq * uWall[1]
    const p2x = p1x + sq * uProj[0]
    const p2y = p1y - sq * uProj[1]
    const p3x = gx + sq * uProj[0]
    const p3y = gy - sq * uProj[1]
    return `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} L ${p2x.toFixed(1)} ${p2y.toFixed(1)} L ${p3x.toFixed(1)} ${p3y.toFixed(1)}`
  }, [sim.gPos, sim.gPerp])

  const dragLabelPos2D = useMemo(() => {
    const r = scale + 28
    const lx = ox + sim.gPos[0] * r
    const ly = oy - sim.gPos[1] * r
    return {
      x: Math.max(78, Math.min(W - 78, lx)),
      y: Math.max(24, Math.min(H - 16, ly)),
    }
  }, [sim.gPos])

  const insight = useMemo(() => {
    if (sim.rawViolatesCount === 0) {
      return method === "solver"
        ? "This frontier gradient already lies inside the joint polar cone. SOLVER preserves its direction while adding a light Lyapunov restoring step to maintain safety margin across iterations."
        : "Because this update already aligns with every Core Anchor, no half-plane projection is active and all methods preserve the direction."
    }

    if (method === "solver") {
      if (norm(sim.gPerp) < 0.08) {
        return "The frontier gradient opposes all active Core Anchors directly. The dual QP clamps interference at the cone apex and the Lyapunov restoring term (η_null > 0) keeps multi-step drift bounded inside the invariant tube."
      }
      return "The dual QP projects the frontier gradient orthogonally onto the joint polar cone, and the Lyapunov restoring barrier pulls it inward so multi-step curvature stays inside the zero-forgetting safe cone."
    }

    if (method === "edge") {
      if (norm(sim.gPerp) < 0.08) {
        return "Without a restoring barrier (η_null = 0), directly opposing anchor half-planes collapse the step at the origin with zero margin against curvature drift."
      }
      return "Boundary-only projection (positive-loss GEM, η_null = 0) rides the outer tangent wall of the cone. Because true anchor sublevel sets curve inward under smooth loss curvature, repeated steps slip into the drift region."
    }

    if (sim.hasForgetting) {
      return "Sequential pairwise surgery (PCGrad) corrects one anchor half-plane at a time. Fixing a later anchor pushes the gradient back outside the cone across an earlier anchor boundary into forgetting."
    }
    return "On a single-anchor conflict, sequential PCGrad matches the outer cone boundary, but without a restoring barrier repeated steps still accumulate second-order curvature drift."
  }, [method, sim.gPerp, sim.hasForgetting, sim.rawViolatesCount])

  const activeColor2D =
    method === "solver"
      ? "#0071e3"
      : method === "edge"
        ? "#d97706"
        : sim.hasForgetting
          ? "#d93829"
          : "#d97706"

  const activeColor3D =
    method === "solver"
      ? "#00825a"
      : method === "edge"
        ? "#d97706"
        : sim.hasForgetting
          ? "#d93829"
          : "#d97706"

  const activeMarker2D =
    method === "solver"
      ? "url(#cone-blue)"
      : method === "edge"
        ? "url(#cone-amber)"
        : sim.hasForgetting
          ? "url(#cone-coral)"
          : "url(#cone-amber)"

  const activeMarker3D =
    method === "solver"
      ? "url(#cone3d-emerald)"
      : method === "edge"
        ? "url(#cone3d-amber)"
        : sim.hasForgetting
          ? "url(#cone3d-coral)"
          : "url(#cone3d-amber)"

  const active3DTitle =
    method === "solver"
      ? "SOLVER Safe Update"
      : method === "edge"
        ? "Boundary Only (η = 0)"
        : sim.hasForgetting
          ? "PCGrad (Violates Anchor)"
          : "PCGrad (On Wall)"

  const activeVecLen = norm(sim.activeVec)
  const rawOutsideCone = Math.hypot(sim.gPos[0] - sim.gPerp[0], sim.gPos[1] - sim.gPerp[1]) > 0.04
  const showPcGhost =
    method === "solver" &&
    Math.hypot(sim.gPc[0] - sim.gSolver[0], sim.gPc[1] - sim.gSolver[1]) > 0.14 &&
    norm(sim.gPc) > 0.08 &&
    sim.skillTelemetry.some((s) => dot(s.normal, sim.gPc) < -0.01)

  const isOrbited = camYawDeg !== DEFAULT_YAW || camElevDeg !== DEFAULT_ELEV

  return (
    <section id="cone" className="sec band">
      <div className="wrap-copy text-center">
        <p className="eyebrow rv">Phase-II parameter consolidation</p>
        <h2 className="hx rv">
          Learning new skills without erasing old ones
        </h2>
        <p className="lede rv mt-7 sm:mt-9">
          Updating a shared Action-Expert LoRA on frontier tasks can bend the velocity fields of
          already mastered skills. SOLVER projects each update onto the joint polar cone of all
          Core Anchors while adding a Lyapunov restoring barrier to keep multi-step curvature drift
          bounded.
        </p>
      </div>

      <div className="wrap-mid rv mt-12 sm:mt-16">
        {/* Top Control Bar: Update Rule + Conflict Scenario */}
        <div className="mb-5 flex flex-col items-center justify-between gap-3 xl:flex-row">
          <div
            className="sm-seg shrink-0 flex-wrap justify-center rounded-[20px] sm:flex-nowrap sm:rounded-full"
            role="group"
            aria-label="Choose gradient update rule"
          >
            {METHODS.map((m) => (
              <button
                key={m.id}
                type="button"
                className="sm-seg-btn"
                aria-pressed={method === m.id}
                onClick={() => setMethod(m.id)}
              >
                <span className="sm:hidden">{m.shortLabel}</span>
                <span className="hidden sm:inline">{m.label}</span>
              </button>
            ))}
          </div>

          <div
            className="flex flex-wrap justify-center gap-1.5 xl:flex-nowrap"
            role="group"
            aria-label="Choose anchor-conflict scenario"
          >
            {PRESETS.map((preset) => {
              const selected =
                coneMode === preset.coneMode && Math.abs(angleDeg - preset.angleDeg) <= 2
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => {
                    setConeMode(preset.coneMode)
                    setAngleDeg(preset.angleDeg)
                  }}
                  className="whitespace-nowrap rounded-full border-0 px-3.5 py-2 text-xs font-medium transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97]"
                  style={{
                    backgroundColor: selected ? "var(--ink)" : "var(--page)",
                    color: selected ? "#ffffff" : "var(--ink)",
                  }}
                >
                  {preset.label}
                </button>
              )
            })}
          </div>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-6 lg:grid-cols-12 lg:gap-7">
          {/* Left: Interactive 3D Safe Cone / 2D Cross-Section Canvas */}
          <div className="flex flex-col justify-between gap-3 rounded-[24px] bg-[var(--page)] p-4 sm:p-5 lg:col-span-7">
            {/* Canvas Header: 3D / 2D Toggle + Contextual Legend */}
            <div className="flex flex-wrap items-center justify-between gap-3 px-0.5">
              <div
                className="inline-flex rounded-full bg-[var(--band)] p-0.5"
                role="group"
                aria-label="Switch between 3D cone and 2D cross-section"
              >
                <button
                  type="button"
                  aria-pressed={viewDim === "3d"}
                  onClick={() => setViewDim("3d")}
                  className="min-h-[32px] rounded-full border-0 px-3 text-[12px] font-semibold transition-[background-color,color,box-shadow] duration-150 ease-[var(--ease-out)]"
                  style={{
                    backgroundColor: viewDim === "3d" ? "var(--page)" : "transparent",
                    color: viewDim === "3d" ? "var(--ink)" : "var(--ink2)",
                    boxShadow:
                      viewDim === "3d"
                        ? "0 1px 3px rgba(0,0,0,0.1), 0 0 0 0.5px rgba(0,0,0,0.04)"
                        : "none",
                  }}
                >
                  3D Safe Cone
                </button>
                <button
                  type="button"
                  aria-pressed={viewDim === "2d"}
                  onClick={() => setViewDim("2d")}
                  className="min-h-[32px] rounded-full border-0 px-3 text-[12px] font-semibold transition-[background-color,color,box-shadow] duration-150 ease-[var(--ease-out)]"
                  style={{
                    backgroundColor: viewDim === "2d" ? "var(--page)" : "transparent",
                    color: viewDim === "2d" ? "var(--ink)" : "var(--ink2)",
                    boxShadow:
                      viewDim === "2d"
                        ? "0 1px 3px rgba(0,0,0,0.1), 0 0 0 0.5px rgba(0,0,0,0.04)"
                        : "none",
                  }}
                >
                  2D Cross-Section
                </button>
              </div>

              {viewDim === "3d" ? (
                <div className="flex flex-wrap items-center gap-3.5 text-[11.5px] font-medium text-[var(--ink2)]">
                  <span className="inline-flex items-center gap-1.5">
                    <i className="inline-block size-2.5 rounded-full bg-[#00825a] opacity-80" />
                    Safe cone
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="inline-block h-[2.5px] w-3 rounded-full bg-[#1d5fa7]" />
                    Preserved skill
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="inline-block h-[2.5px] w-3 rounded-full bg-[var(--coral)]" />
                    Conflicting update
                  </span>
                </div>
              ) : (
                <div className="flex flex-wrap items-center gap-3 text-[11.5px] font-medium text-[var(--ink2)]">
                  <span className="inline-flex items-center gap-1.5">
                    <i className="inline-block size-2 rounded-full bg-[var(--blue)] opacity-75" />
                    Safe cone
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="inline-block size-2 rounded-full bg-[#f59e0b] opacity-80" />
                    Drift sliver
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="inline-block h-[2.5px] w-3 rounded-full bg-[#00825a]" />
                    Barrier
                  </span>
                </div>
              )}
            </div>

            {viewDim === "3d" ? (
              <svg
                ref={svg3dRef}
                viewBox={`0 0 ${W} ${H}`}
                width={W}
                height={H}
                role="img"
                aria-label="3D safe update cone showing preserved core skills axis, conflicting frontier gradient, orthogonal projection onto the cone, and SOLVER safe update"
                className="block h-auto w-full touch-pan-y select-none"
                style={{
                  cursor: dragging ? "grabbing" : orbiting ? "grabbing" : "grab",
                }}
                onPointerDown={(e) => {
                  if (e.pointerType !== "mouse") return
                  svg3dRef.current?.setPointerCapture(e.pointerId)
                  setOrbiting(true)
                  orbitRef.current = {
                    startX: e.clientX,
                    startY: e.clientY,
                    startYaw: camYawDeg,
                    startElev: camElevDeg,
                  }
                }}
                onPointerMove={(e) => {
                  if (dragging && drag3dRef.current) {
                    const dx = e.clientX - drag3dRef.current.startX
                    setAngleDeg(
                      wrap180(Math.round(drag3dRef.current.startAngle + dx * 0.85))
                    )
                    return
                  }
                  if (orbiting && orbitRef.current) {
                    const dx = e.clientX - orbitRef.current.startX
                    const dy = e.clientY - orbitRef.current.startY
                    setCamYawDeg(
                      Math.max(-80, Math.min(50, Math.round(orbitRef.current.startYaw + dx * 0.45)))
                    )
                    setCamElevDeg(
                      Math.max(10, Math.min(46, Math.round(orbitRef.current.startElev + dy * 0.25)))
                    )
                  }
                }}
                onPointerUp={() => {
                  setDragging(false)
                  setOrbiting(false)
                  drag3dRef.current = null
                  orbitRef.current = null
                }}
                onPointerCancel={() => {
                  setDragging(false)
                  setOrbiting(false)
                  drag3dRef.current = null
                  orbitRef.current = null
                }}
              >
                <defs>
                  <marker
                    id="cone3d-blue"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="#1d5fa7" />
                  </marker>
                  <marker
                    id="cone3d-emerald"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="#00825a" />
                  </marker>
                  <marker
                    id="cone3d-amber"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="#d97706" />
                  </marker>
                  <marker
                    id="cone3d-coral"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1.2 L 10 5 L 0 8.8 z" fill="#d93829" />
                  </marker>
                </defs>

                {/* Subtle 3D header cue inside figure matching reference aesthetic */}
                <text
                  x="16"
                  y="25"
                  fontSize="14.5"
                  fontWeight="700"
                  fill="#1d5fa7"
                >
                  Preserved Old Skills
                </text>
                <text
                  x="16"
                  y="43"
                  fontSize="12"
                  fontWeight="400"
                  fill="#6e6e73"
                >
                  {coneMode === "narrow" ? "3-Anchor Narrow 3D Cone" : "2-Anchor 3D Safe Update Cone"}
                </text>

                {/* Layer 1: Horizontal reference ground disc & cross-axes */}
                <path
                  d={scene3d.groundEllipsePath}
                  fill="#f8fafc"
                  fillOpacity="0.65"
                  stroke="#cbd5e1"
                  strokeWidth="1.35"
                  strokeDasharray="5 4"
                />
                <line
                  x1={scene3d.groundX1.x}
                  y1={scene3d.groundX1.y}
                  x2={scene3d.groundX2.x}
                  y2={scene3d.groundX2.y}
                  stroke="#e2e8f0"
                  strokeWidth="1.2"
                />
                <line
                  x1={scene3d.groundY1.x}
                  y1={scene3d.groundY1.y}
                  x2={scene3d.groundY2.x}
                  y2={scene3d.groundY2.y}
                  stroke="#e2e8f0"
                  strokeWidth="1.2"
                />

                {/* Layer 2: Back-facing interior facets of the 3D cone */}
                <g>
                  {scene3d.backFacets.map((f) => (
                    <path key={f.key} d={f.d} fill="#0f7a53" fillOpacity={f.opacity} />
                  ))}
                  {scene3d.meridianLines
                    .filter((m) => !m.isFront)
                    .map((m) => (
                      <line
                        key={m.key}
                        x1={scene3d.origin2d.x}
                        y1={scene3d.origin2d.y}
                        x2={m.x2}
                        y2={m.y2}
                        stroke="#1f7a55"
                        strokeOpacity="0.12"
                        strokeWidth="1"
                      />
                    ))}
                  {scene3d.backMidSegs.map((s) => (
                    <path
                      key={s.key}
                      d={s.d}
                      fill="none"
                      stroke="#1f7a55"
                      strokeOpacity="0.24"
                      strokeWidth="1.15"
                      strokeDasharray="3.5 3.5"
                    />
                  ))}
                  {scene3d.backRimSegs.map((s) => (
                    <path
                      key={s.key}
                      d={s.d}
                      fill="none"
                      stroke="#157a55"
                      strokeOpacity="0.58"
                      strokeWidth="1.6"
                      strokeLinecap="round"
                    />
                  ))}
                </g>

                {/* Layer 3: Front-facing sunlit translucent facets + mid ring + front rim */}
                <g>
                  {scene3d.frontFacets.map((f) => (
                    <path key={f.key} d={f.d} fill="#13845b" fillOpacity={f.opacity} />
                  ))}
                  {scene3d.meridianLines
                    .filter((m) => m.isFront)
                    .map((m) => (
                      <line
                        key={m.key}
                        x1={scene3d.origin2d.x}
                        y1={scene3d.origin2d.y}
                        x2={m.x2}
                        y2={m.y2}
                        stroke="#1f7a55"
                        strokeOpacity="0.18"
                        strokeWidth="1"
                      />
                    ))}
                  {scene3d.frontMidSegs.map((s) => (
                    <path
                      key={s.key}
                      d={s.d}
                      fill="none"
                      stroke="#1f7a55"
                      strokeOpacity="0.46"
                      strokeWidth="1.25"
                      strokeDasharray="4 3"
                    />
                  ))}
                  {scene3d.frontRimSegs.map((s) => (
                    <path
                      key={s.key}
                      d={s.d}
                      fill="none"
                      stroke="#0f7a53"
                      strokeOpacity="0.92"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  ))}
                </g>

                {/* Layer 4: Preserved Old Skills (Blue Axis Arrow) */}
                <line
                  x1={scene3d.origin2d.x}
                  y1={scene3d.origin2d.y}
                  x2={scene3d.coreAxisTip.x}
                  y2={scene3d.coreAxisTip.y}
                  stroke="#1d5fa7"
                  strokeWidth="3.4"
                  strokeLinecap="round"
                  markerEnd="url(#cone3d-blue)"
                />

                {/* Layer 5: Orthogonal Projection Dashed Drop Line + 3D Right-Angle Marker */}
                {scene3d.rawOutside3 && method !== "pcgrad" && scene3d.perpLen3 > 0.08 ? (
                  <g>
                    <line
                      x1={scene3d.gPosTip.x}
                      y1={scene3d.gPosTip.y}
                      x2={scene3d.gPerpTip.x}
                      y2={scene3d.gPerpTip.y}
                      stroke="#64748b"
                      strokeWidth="1.9"
                      strokeDasharray="5 4"
                      strokeLinecap="round"
                    />
                    {scene3d.rightAngle3Path ? (
                      <path
                        d={scene3d.rightAngle3Path}
                        fill="none"
                        stroke="#64748b"
                        strokeWidth="1.5"
                      />
                    ) : null}
                    <text
                      x={scene3d.dropLabel.x}
                      y={scene3d.dropLabel.y}
                      textAnchor={scene3d.dropLabel.anchor}
                      fontSize="12"
                      fontWeight="500"
                      fill="#64748b"
                      stroke="#ffffff"
                      strokeWidth="4.5"
                      paintOrder="stroke"
                    >
                      Projected onto cone
                    </text>
                  </g>
                ) : null}

                {/* Layer 6: SOLVER / Boundary / PCGrad Update Vector */}
                {method === "solver" && scene3d.rawOutside3 && scene3d.perpLen3 > 0.08 ? (
                  <g>
                    <line
                      x1={scene3d.gPerpTip.x}
                      y1={scene3d.gPerpTip.y}
                      x2={scene3d.activeTip.x}
                      y2={scene3d.activeTip.y}
                      stroke="#00825a"
                      strokeWidth="2"
                      strokeDasharray="2.5 2.5"
                    />
                    <circle
                      cx={scene3d.gPerpTip.x}
                      cy={scene3d.gPerpTip.y}
                      r="3.8"
                      fill="#ffffff"
                      stroke="#00825a"
                      strokeWidth="1.8"
                    />
                  </g>
                ) : null}

                {scene3d.activeLen3 > 0.06 ? (
                  <g>
                    <line
                      x1={scene3d.origin2d.x}
                      y1={scene3d.origin2d.y}
                      x2={scene3d.activeTip.x}
                      y2={scene3d.activeTip.y}
                      stroke={activeColor3D}
                      strokeWidth="3.8"
                      strokeLinecap="round"
                      markerEnd={activeMarker3D}
                    />
                    <text
                      x={scene3d.activeLabel.x}
                      y={scene3d.activeLabel.y}
                      textAnchor={scene3d.activeLabel.anchor}
                      fontSize="13.5"
                      fontWeight="700"
                      fill={activeColor3D}
                      stroke="#ffffff"
                      strokeWidth="4.5"
                      paintOrder="stroke"
                    >
                      {active3DTitle}
                    </text>
                  </g>
                ) : (
                  <text
                    x={scene3d.origin2d.x + 16}
                    y={scene3d.origin2d.y - 16}
                    fontSize="11.5"
                    fontWeight="600"
                    fill={activeColor3D}
                    stroke="#ffffff"
                    strokeWidth="4"
                    paintOrder="stroke"
                  >
                    Clamped at apex (0 margin)
                  </text>
                )}

                {/* Layer 7: Conflicting Frontier Update Vector + Draggable 3D Handle */}
                <line
                  x1={scene3d.origin2d.x}
                  y1={scene3d.origin2d.y}
                  x2={scene3d.gPosTip.x}
                  y2={scene3d.gPosTip.y}
                  stroke="#d93829"
                  strokeWidth="3.3"
                  strokeLinecap="round"
                  markerEnd="url(#cone3d-coral)"
                />
                <g
                  className="touch-none"
                  style={{ cursor: dragging ? "grabbing" : "grab" }}
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    svg3dRef.current?.setPointerCapture(e.pointerId)
                    setDragging(true)
                    drag3dRef.current = { startX: e.clientX, startAngle: angleDeg }
                  }}
                >
                  <circle
                    cx={scene3d.gPosTip.x}
                    cy={scene3d.gPosTip.y}
                    r="24"
                    fill="transparent"
                  />
                  <circle
                    cx={scene3d.gPosTip.x}
                    cy={scene3d.gPosTip.y}
                    r="13"
                    fill="#d93829"
                    fillOpacity="0.14"
                  />
                  <circle
                    cx={scene3d.gPosTip.x}
                    cy={scene3d.gPosTip.y}
                    r="5.5"
                    fill="#ffffff"
                    stroke="#d93829"
                    strokeWidth="2.4"
                  />
                </g>
                <text
                  x={scene3d.frontierLabel.x}
                  y={scene3d.frontierLabel.y}
                  textAnchor={scene3d.frontierLabel.anchor}
                  fontSize="13.5"
                  fontWeight="700"
                  fill="#d93829"
                  stroke="#ffffff"
                  strokeWidth="4.5"
                  paintOrder="stroke"
                >
                  {scene3d.rawOutside3 ? "Conflicting Update" : "Aligned Update"}
                </text>

                {/* Origin Apex Node */}
                <circle
                  cx={scene3d.origin2d.x}
                  cy={scene3d.origin2d.y}
                  r="5.5"
                  fill="#1d1d1f"
                  stroke="#ffffff"
                  strokeWidth="1.6"
                />
              </svg>
            ) : (
              <svg
                ref={svg2dRef}
                viewBox={`0 0 ${W} ${H}`}
                width={W}
                height={H}
                role="img"
                aria-label="2D polar-cone dual-QP projection geometry comparing SOLVER, boundary-only projection, and sequential PCGrad"
                className="block h-auto w-full select-none"
                style={{ cursor: dragging ? "grabbing" : "default" }}
                onPointerMove={(e) => {
                  if (!dragging) return
                  updateAngleFromPointer2D(e.clientX, e.clientY)
                }}
                onPointerUp={() => setDragging(false)}
                onPointerCancel={() => setDragging(false)}
              >
                <defs>
                  <radialGradient id="safeConeGrad" cx="0%" cy="100%" r="100%">
                    <stop offset="0%" stopColor="#0071e3" stopOpacity="0.2" />
                    <stop offset="100%" stopColor="#0071e3" stopOpacity="0.08" />
                  </radialGradient>
                  <marker
                    id="cone-coral"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#d93829" />
                  </marker>
                  <marker
                    id="cone-blue"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#0071e3" />
                  </marker>
                  <marker
                    id="cone-amber"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="6.5"
                    markerHeight="6.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#d97706" />
                  </marker>
                  <marker
                    id="cone-ghost"
                    viewBox="0 0 10 10"
                    refX="8"
                    refY="5"
                    markerWidth="5.5"
                    markerHeight="5.5"
                    orient="auto-start-reverse"
                  >
                    <path d="M 0 1 L 10 5 L 0 9 z" fill="#8e8e93" />
                  </marker>
                </defs>

                {/* Polar reference grid */}
                <line x1={ox - 170} y1={oy} x2={ox + 204} y2={oy} stroke="#f0f0f3" strokeWidth="1" />
                <line x1={ox} y1={oy - 200} x2={ox} y2={oy + 166} stroke="#f0f0f3" strokeWidth="1" />
                <circle cx={ox} cy={oy} r={scale * 0.5} fill="none" stroke="#ececf0" strokeWidth="1" />
                <circle
                  cx={ox}
                  cy={oy}
                  r={scale}
                  fill="none"
                  stroke="#e5e5ea"
                  strokeWidth="1.2"
                  strokeDasharray="3 4"
                />

                {/* Forbidden half-plane shadows */}
                <path d={geometry.forgetsAPath} fill="#d93829" fillOpacity="0.055" />
                <path d={geometry.forgetsBPath} fill="#d93829" fillOpacity="0.055" />
                <text
                  x={geometry.forgetsALabel[0]}
                  y={geometry.forgetsALabel[1]}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="500"
                  fill="#b3261e"
                  fillOpacity="0.78"
                >
                  Violates Anchor 1
                </text>
                <text
                  x={geometry.forgetsBLabel[0]}
                  y={geometry.forgetsBLabel[1]}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="500"
                  fill="#b3261e"
                  fillOpacity="0.78"
                >
                  Violates Anchor 2
                </text>

                {/* Anchor 3 half-plane tangent line in 3-anchor mode */}
                {coneMode === "narrow" ? (
                  <g>
                    <line
                      x1={geometry.a3PosEnd[0]}
                      y1={geometry.a3PosEnd[1]}
                      x2={geometry.a3NegEnd[0]}
                      y2={geometry.a3NegEnd[1]}
                      stroke="#aeaeb2"
                      strokeWidth="1.2"
                      strokeDasharray="2 4"
                    />
                    <text
                      x={geometry.a3PosEnd[0] - 4}
                      y={geometry.a3PosEnd[1] - 6}
                      textAnchor="end"
                      fontSize="10.5"
                      fontWeight="500"
                      fill="#6e6e73"
                      stroke="#ffffff"
                      strokeWidth="3.5"
                      paintOrder="stroke"
                    >
                      Anchor 3 plane (Put Soup in Basket)
                    </text>
                  </g>
                ) : null}

                {/* Straight tangent cone (amber curvature-drift sliver) */}
                <path d={geometry.tangentConePath} fill="#f59e0b" fillOpacity="0.14" />

                {/* True curved zero-forgetting safe polar cone */}
                <path d={geometry.curvedFillPath} fill="url(#safeConeGrad)" />
                <path
                  d={geometry.lowerCurveStroke}
                  fill="none"
                  stroke="#0071e3"
                  strokeOpacity="0.58"
                  strokeWidth="1.6"
                />
                <path
                  d={geometry.upperCurveStroke}
                  fill="none"
                  stroke="#0071e3"
                  strokeOpacity="0.58"
                  strokeWidth="1.6"
                />

                {/* Dashed first-order tangent walls */}
                <line
                  x1={ox}
                  y1={oy}
                  x2={geometry.upperRayEnd[0]}
                  y2={geometry.upperRayEnd[1]}
                  stroke="#86868b"
                  strokeWidth="1.4"
                  strokeDasharray="4 4"
                />
                <line
                  x1={ox}
                  y1={oy}
                  x2={geometry.lowerRayEnd[0]}
                  y2={geometry.lowerRayEnd[1]}
                  stroke="#86868b"
                  strokeWidth="1.4"
                  strokeDasharray="4 4"
                />

                {/* Boundary labels */}
                <text
                  x={geometry.upperRayEnd[0] + 6}
                  y={geometry.upperRayEnd[1] - 6}
                  fontSize="11"
                  fontWeight="600"
                  fill="#6e6e73"
                  stroke="#ffffff"
                  strokeWidth="4"
                  paintOrder="stroke"
                >
                  Anchor 1 (Put Moka Pot on Stove)
                </text>
                <text
                  x={geometry.lowerRayEnd[0] + 8}
                  y={geometry.lowerRayEnd[1] + 5}
                  textAnchor="start"
                  fontSize="11"
                  fontWeight="600"
                  fill="#6e6e73"
                  stroke="#ffffff"
                  strokeWidth="4"
                  paintOrder="stroke"
                >
                  Anchor 2 (Close Microwave)
                </text>

                <text
                  x={geometry.coneLabel[0] + (coneMode === "narrow" ? 10 : 6)}
                  y={geometry.coneLabel[1]}
                  textAnchor={coneMode === "narrow" ? "start" : "middle"}
                  fontSize="12"
                  fontWeight="600"
                  fill="#0071e3"
                  stroke="#ffffff"
                  strokeWidth="3.5"
                  paintOrder="stroke"
                >
                  {coneMode === "narrow" ? "3-Anchor Polar Cone" : "Safe Polar Cone"}
                </text>

                {/* 90-degree projection guide & right-angle corner */}
                {rawOutsideCone ? (
                  <>
                    <line
                      x1={px(sim.gPos[0])}
                      y1={py(sim.gPos[1])}
                      x2={px(sim.gPerp[0])}
                      y2={py(sim.gPerp[1])}
                      stroke="#86868b"
                      strokeWidth="1.4"
                      strokeDasharray="3 3"
                    />
                    {rightAnglePath2D ? (
                      <path
                        d={rightAnglePath2D}
                        fill="none"
                        stroke="#86868b"
                        strokeWidth="1.4"
                      />
                    ) : null}
                  </>
                ) : null}

                {/* Ghost comparison vector */}
                {method !== "solver" ? (
                  <g opacity="0.45">
                    <line
                      x1={ox}
                      y1={oy}
                      x2={px(sim.gSolver[0])}
                      y2={py(sim.gSolver[1])}
                      stroke="#0071e3"
                      strokeWidth="2.2"
                      strokeDasharray="4 3"
                      markerEnd="url(#cone-blue)"
                    />
                    <text
                      x={px(sim.gSolver[0]) + 8}
                      y={py(sim.gSolver[1]) - 6}
                      fontSize="10.5"
                      fontWeight="600"
                      fill="#0071e3"
                    >
                      SOLVER
                    </text>
                  </g>
                ) : showPcGhost ? (
                  <g opacity="0.52">
                    <line
                      x1={ox}
                      y1={oy}
                      x2={px(sim.gPc[0])}
                      y2={py(sim.gPc[1])}
                      stroke="#8e8e93"
                      strokeWidth="2"
                      strokeDasharray="3 3"
                      markerEnd="url(#cone-ghost)"
                    />
                    <text
                      x={px(sim.gPc[0]) + (sim.gPc[0] >= 0 ? 10 : -10)}
                      y={py(sim.gPc[1]) + (sim.gPc[1] >= 0 ? -8 : 14)}
                      textAnchor={sim.gPc[0] >= 0 ? "start" : "end"}
                      fontSize="10"
                      fontWeight="600"
                      fill="#6e6e73"
                      stroke="#ffffff"
                      strokeWidth="3"
                      paintOrder="stroke"
                    >
                      PCGrad
                    </text>
                  </g>
                ) : null}

                {/* SOLVER Lyapunov restoring barrier segment */}
                {method === "solver" ? (
                  <g>
                    {norm(sim.gPerp) > 0.05 ? (
                      <circle
                        cx={px(sim.gPerp[0])}
                        cy={py(sim.gPerp[1])}
                        r="4"
                        fill="#ffffff"
                        stroke="#0071e3"
                        strokeWidth="1.8"
                      />
                    ) : null}
                    <line
                      x1={px(sim.gPerp[0])}
                      y1={py(sim.gPerp[1])}
                      x2={px(sim.gSolver[0])}
                      y2={py(sim.gSolver[1])}
                      stroke="#00825a"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  </g>
                ) : null}

                {/* Active update vector + multi-step dots */}
                {activeVecLen > 0.04 ? (
                  <g>
                    <line
                      x1={ox}
                      y1={oy}
                      x2={px(sim.activeVec[0])}
                      y2={py(sim.activeVec[1])}
                      stroke={activeColor2D}
                      strokeWidth="3.4"
                      strokeLinecap="round"
                      markerEnd={activeMarker2D}
                    />
                    {sim.stepDots.map(([dx, dy], idx) => (
                      <circle
                        key={idx}
                        cx={dx}
                        cy={dy}
                        r="3"
                        fill="#ffffff"
                        stroke={activeColor2D}
                        strokeWidth="1.8"
                      />
                    ))}
                  </g>
                ) : (
                  <g>
                    <circle
                      cx={ox}
                      cy={oy}
                      r="11"
                      fill="none"
                      stroke={activeColor2D}
                      strokeWidth="2"
                      strokeDasharray="3 2"
                    />
                    <text
                      x={ox + 16}
                      y={oy + 22}
                      fontSize="10.5"
                      fontWeight="600"
                      fill={activeColor2D}
                      stroke="#ffffff"
                      strokeWidth="3"
                      paintOrder="stroke"
                    >
                      Clamped at apex (0 margin)
                    </text>
                  </g>
                )}

                {/* Draggable frontier gradient handle */}
                <line
                  x1={ox}
                  y1={oy}
                  x2={px(sim.gPos[0])}
                  y2={py(sim.gPos[1])}
                  stroke="#d93829"
                  strokeWidth="2.2"
                  strokeDasharray="5 4"
                  markerEnd="url(#cone-coral)"
                />
                <g
                  className="touch-none"
                  style={{ cursor: dragging ? "grabbing" : "grab" }}
                  onPointerDown={(e) => {
                    e.stopPropagation()
                    svg2dRef.current?.setPointerCapture(e.pointerId)
                    setDragging(true)
                    updateAngleFromPointer2D(e.clientX, e.clientY)
                  }}
                >
                  <circle cx={px(sim.gPos[0])} cy={py(sim.gPos[1])} r="24" fill="transparent" />
                  <circle
                    cx={px(sim.gPos[0])}
                    cy={py(sim.gPos[1])}
                    r="15"
                    fill="#d93829"
                    fillOpacity="0.14"
                  />
                  <circle
                    cx={px(sim.gPos[0])}
                    cy={py(sim.gPos[1])}
                    r="6.5"
                    fill="#ffffff"
                    stroke="#d93829"
                    strokeWidth="2.6"
                  />
                </g>
                <text
                  x={dragLabelPos2D.x}
                  y={dragLabelPos2D.y}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight="600"
                  fill="#d93829"
                  stroke="#ffffff"
                  strokeWidth="4.5"
                  paintOrder="stroke"
                >
                  Frontier gradient
                </text>

                <circle cx={ox} cy={oy} r="5" fill="#1d1d1f" stroke="#ffffff" strokeWidth="1.5" />
                <text
                  x={ox - 10}
                  y={oy + 18}
                  textAnchor="end"
                  fontSize="10"
                  fontWeight="600"
                  fill="#6e6e73"
                  stroke="#ffffff"
                  strokeWidth="3"
                  paintOrder="stroke"
                >
                  Current LoRA
                </text>
              </svg>
            )}

            {/* Accessible Sliders (Frontier Angle + 3D Orbit Camera) */}
            <div className="flex flex-col gap-2.5 border-t border-[var(--fill)] pt-3">
              <div className="flex items-center gap-3">
                <label
                  htmlFor="cone-angle-slider"
                  className="w-[92px] shrink-0 text-[12.5px] font-medium text-[var(--ink2)]"
                >
                  Frontier angle
                </label>
                <input
                  id="cone-angle-slider"
                  type="range"
                  min={-180}
                  max={180}
                  step={1}
                  value={angleDeg}
                  onChange={(e) => setAngleDeg(Number(e.target.value))}
                  className="h-1.5 flex-1 cursor-pointer accent-[var(--blue)]"
                />
                <span className="tabular-nums w-[44px] text-right text-[12.5px] font-medium text-[var(--ink)]">
                  {angleDeg}°
                </span>
              </div>

              {viewDim === "3d" ? (
                <div className="flex items-center gap-3">
                  <label
                    htmlFor="cone-orbit-slider"
                    className="w-[92px] shrink-0 text-[12.5px] font-medium text-[var(--ink2)]"
                  >
                    3D orbit view
                  </label>
                  <input
                    id="cone-orbit-slider"
                    type="range"
                    min={-80}
                    max={50}
                    step={1}
                    value={camYawDeg}
                    onChange={(e) => setCamYawDeg(Number(e.target.value))}
                    className="h-1.5 flex-1 cursor-pointer accent-[#00825a]"
                  />
                  {isOrbited ? (
                    <button
                      type="button"
                      onClick={() => {
                        setCamYawDeg(DEFAULT_YAW)
                        setCamElevDeg(DEFAULT_ELEV)
                      }}
                      className="w-[44px] border-0 bg-transparent p-0 text-right text-[12px] font-medium text-[var(--blue)] hover:underline"
                    >
                      Reset
                    </button>
                  ) : (
                    <span className="tabular-nums w-[44px] text-right text-[12.5px] font-medium text-[var(--ink2)]">
                      {camYawDeg}°
                    </span>
                  )}
                </div>
              ) : null}
            </div>
          </div>

          {/* Right: Unified Clean Inspector Panel */}
          <div className="flex flex-col justify-between gap-6 rounded-[24px] bg-[var(--page)] p-5 sm:p-6 lg:col-span-5">
            <div>
              <div className="mb-4 flex items-center justify-between gap-2">
                <span className="text-[14px] font-semibold text-[var(--ink)]">
                  Core Anchor Protection (LIBERO-10 LoRA)
                </span>
                <span
                  aria-live="polite"
                  className="shrink-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11.5px] font-semibold"
                  style={{
                    backgroundColor: sim.hasForgetting
                      ? "rgba(217, 56, 41, 0.12)"
                      : sim.hasDrift
                        ? "rgba(217, 119, 6, 0.14)"
                        : "rgba(0, 113, 227, 0.1)",
                    color: sim.hasForgetting
                      ? "var(--coral)"
                      : sim.hasDrift
                        ? "#b45309"
                        : "var(--blue)",
                  }}
                >
                  {sim.hasForgetting
                    ? "Anchor conflict"
                    : sim.hasDrift
                      ? "Curvature drift risk"
                      : "All anchors protected"}
                </span>
              </div>

              <div className="flex flex-col gap-4">
                {sim.skillTelemetry.map((skill) => {
                  const score = Math.max(-1, Math.min(1, skill.curvedMargin * 1.45))
                  const barColor =
                    skill.status === "forgetting"
                      ? "var(--coral)"
                      : skill.status === "drift"
                        ? "#d97706"
                        : "var(--blue)"
                  const statusLabel =
                    skill.status === "forgetting"
                      ? "Forgetting"
                      : skill.status === "drift"
                        ? "Boundary drift"
                        : "Protected"

                  return (
                    <div key={skill.id} className="flex flex-col gap-1.5">
                      <div className="flex items-baseline justify-between gap-2 text-[13px]">
                        <span className="font-medium text-[var(--ink)]">
                          {skill.short}: {skill.name}
                        </span>
                        <span className="shrink-0 font-semibold" style={{ color: barColor }}>
                          {statusLabel}
                        </span>
                      </div>

                      <div
                        className="relative grid h-2 w-full grid-cols-2 overflow-hidden rounded-full bg-[var(--band)]"
                        aria-hidden="true"
                      >
                        <div className="flex justify-end overflow-hidden border-r border-[var(--hair)]">
                          <div
                            className="h-full w-full origin-right rounded-l-full"
                            style={{
                              backgroundColor: barColor,
                              transform: `scaleX(${score < 0 ? Math.min(1, Math.abs(score)) : 0})`,
                              transition: dragging ? "none" : "transform 180ms var(--ease-out)",
                            }}
                          />
                        </div>
                        <div className="flex justify-start overflow-hidden">
                          <div
                            className="h-full w-full origin-left rounded-r-full"
                            style={{
                              backgroundColor: barColor,
                              transform: `scaleX(${score > 0 ? Math.max(0.08, Math.min(1, score)) : 0})`,
                              transition: dragging ? "none" : "transform 180ms var(--ease-out)",
                            }}
                          />
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>

              {/* Frontier Alignment Summary Row */}
              <div className="mt-6 flex items-baseline justify-between border-t border-[var(--fill)] pt-4">
                <span className="text-[13px] font-medium text-[var(--ink2)]">
                  Frontier descent alignment
                </span>
                <span className="tabular-nums font-[family-name:var(--display)] text-[20px] font-semibold text-[var(--ink)]">
                  {sim.progressPct > 0 ? `${sim.progressPct}% preserved` : "Apex hold"}
                </span>
              </div>
            </div>

            {/* Dynamic Scientific Takeaway */}
            <div className="border-t border-[var(--fill)] pt-4 text-[14px] leading-[1.58] text-[var(--ink2)]">
              <p aria-live="polite" className="m-0 text-[var(--ink)]">
                {insight}
              </p>
              <a
                href={PAPER_META.pdfUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex min-h-[36px] items-center gap-1 text-[13px] font-medium text-[var(--blue)] no-underline hover:underline"
              >
                <span>Formal analysis in Paper §4.3 (Proposition 4.2)</span>
                <span aria-hidden="true">›</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
