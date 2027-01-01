import { useCallback, useEffect, useMemo, useRef, useState } from "react"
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

interface TelemetrySummary {
  skillTelemetry: Array<
    SkillAnchor & {
      firstOrder: number
      curvedMargin: number
      rawDot: number
      status: SkillStatus
    }
  >
  hasForgetting: boolean
  hasDrift: boolean
  rawViolatesCount: number
  progressPct: number
  apexClamped: boolean
}

const rad = (deg: number) => (deg * Math.PI) / 180
const degOf = (r: number) => (r * 180) / Math.PI
const wrap180 = (deg: number) => {
  let d = (((deg + 180) % 360) + 360) % 360 - 180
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

// 3D virtual stage constants
const W = 600
const H = 430
const OX3D = 236
const OY3D = 296
const SCALE3D = 182
const PERSP_K = 0.13
const G_POS_LEN = 0.88
const CONE_LEN = 1.18
const DEFAULT_YAW = -20
const DEFAULT_ELEV = 22

// Tilted orthonormal 3D cone frame
const C_HAT: Vec3 = unit3([-0.17, 0.06, 0.984])
const E1_HAT: Vec3 = unit3(sub3([1, 0, 0], scale3(C_HAT, dot3([1, 0, 0], C_HAT))))
const E2_HAT: Vec3 = cross3(C_HAT, E1_HAT)
const LIGHT_DIR: Vec3 = unit3([-0.58, -0.62, 0.53])

function radialDir3(phiRad: number): Vec3 {
  return add3(scale3(E1_HAT, Math.cos(phiRad)), scale3(E2_HAT, Math.sin(phiRad)))
}

function dir3FromAngleDeg(angleDeg: number): Vec3 {
  const delta = wrap180(angleDeg - 47)
  const theta = rad(8 + 96 * (1 - Math.pow(Math.cos(rad(delta) / 2), 4)))
  const phi = rad(angleDeg + 55)
  return unit3(add3(scale3(C_HAT, Math.cos(theta)), scale3(radialDir3(phi), Math.sin(theta))))
}

function angleDegFromDir3(dir3: Vec3): number {
  const cosT = Math.max(-1, Math.min(1, dot3(dir3, C_HAT)))
  const theta = Math.acos(cosT)
  if (theta < rad(12)) return 48
  const phi = Math.atan2(dot3(dir3, E2_HAT), dot3(dir3, E1_HAT))
  return Math.round(wrap180(degOf(phi) - 55))
}

interface Camera3D {
  rCam: Vec3
  uCam: Vec3
  fCam: Vec3
  proj: (p: Vec3) => { x: number; y: number; depth: number; scale: number }
}

function makeCamera3D(yawDeg: number, elevDeg: number): Camera3D {
  const psi = rad(yawDeg)
  const beta = rad(elevDeg)
  const cosPsi = Math.cos(psi)
  const sinPsi = Math.sin(psi)
  const cosBeta = Math.cos(beta)
  const sinBeta = Math.sin(beta)

  const rCam: Vec3 = [cosPsi, -sinPsi, 0]
  const uCam: Vec3 = [sinPsi * sinBeta, cosPsi * sinBeta, cosBeta]
  const fCam: Vec3 = [-sinPsi * cosBeta, -cosPsi * cosBeta, sinBeta]

  const proj = (p: Vec3) => {
    const xs = dot3(p, rCam)
    const ys = dot3(p, uCam)
    const zs = dot3(p, fCam)
    const persp = 1 / (1 - PERSP_K * zs)
    return {
      x: OX3D + xs * persp * SCALE3D,
      y: OY3D - ys * persp * SCALE3D,
      depth: zs,
      scale: persp * SCALE3D,
    }
  }

  return { rCam, uCam, fCam, proj }
}

/** Exact perspective ray-sphere inverse projection so 3D arrow tip locks 1:1 under cursor. */
function unprojectToSphere3D(
  sx: number,
  sy: number,
  radius: number,
  cam: Camera3D,
  hemiSign: number
): Vec3 {
  const u = (sx - OX3D) / SCALE3D
  const v = (OY3D - sy) / SCALE3D
  const q = u * u + v * v
  const disc = radius * radius * (q * PERSP_K * PERSP_K + 1) - q

  let xc: number
  let yc: number
  let zc: number

  if (disc >= 0) {
    const denom = q * PERSP_K * PERSP_K + 1
    const root = Math.sqrt(disc)
    zc = (q * PERSP_K + (hemiSign >= 0 ? root : -root)) / denom
    const factor = 1 - PERSP_K * zc
    xc = u * factor
    yc = v * factor
  } else {
    // Smoothly track exact silhouette limb when cursor moves outside sphere radius
    zc = radius * radius * PERSP_K
    const xyRad = Math.sqrt(Math.max(1e-8, radius * radius - zc * zc))
    const uvLen = Math.sqrt(Math.max(1e-8, q))
    xc = (u / uvLen) * xyRad
    yc = (v / uvLen) * xyRad
  }

  const worldPt = add3(
    add3(scale3(cam.rCam, xc), scale3(cam.uCam, yc)),
    scale3(cam.fCam, zc)
  )
  return unit3(worldPt)
}

interface Sim3DResult extends TelemetrySummary {
  alpha: number
  gPos3: Vec3
  gPerp3: Vec3
  gSolver3: Vec3
  gPc3: Vec3
  activeVec3: Vec3
  rWall: Vec3
  rawOutside3: boolean
  perpLen3: number
  activeLen3: number
  anchorPhis: number[]
  anchors3: Vec3[]
  violatedAnchors: boolean[]
}

function computeSim3D(
  gDir3: Vec3,
  coneMode: ConeMode,
  method: UpdateMethod
): Sim3DResult {
  const config = CONE_CONFIGS[coneMode]
  const alphaDeg = coneMode === "wide" ? 27 : 20
  const alpha = rad(alphaDeg)
  const cosA = Math.cos(alpha)
  const sinA = Math.sin(alpha)

  const gUnit = unit3(gDir3)
  const gPos3 = scale3(gUnit, G_POS_LEN)

  const cosTheta = Math.max(-1, Math.min(1, dot3(gUnit, C_HAT)))
  const theta = Math.acos(cosTheta)
  const phi = Math.atan2(dot3(gUnit, E2_HAT), dot3(gUnit, E1_HAT))
  const rWall = add3(scale3(C_HAT, cosA), scale3(radialDir3(phi), sinA))

  const anchorPhis = coneMode === "wide" ? [-145, -15] : [-145, -15, 95]
  const anchors3 = anchorPhis.map((pDeg) =>
    sub3(scale3(C_HAT, sinA), scale3(radialDir3(rad(pDeg)), cosA))
  )

  const violatedAnchors = anchors3.map((a) => dot3(a, gPos3) < -0.01)
  const rawViolatesAnchors = violatedAnchors.filter(Boolean).length

  const rawOutside3 = theta > alpha + 0.025
  let gPerp3: Vec3
  if (!rawOutside3) {
    gPerp3 = gPos3
  } else if (theta >= alpha + Math.PI / 2 - 0.02) {
    gPerp3 = [0, 0, 0]
  } else {
    gPerp3 = scale3(rWall, G_POS_LEN * Math.cos(theta - alpha))
  }

  // SOLVER Safe Update: orthogonal projection + inward Lyapunov restoring barrier
  const barrierAmp = rawOutside3
    ? coneMode === "wide"
      ? 0.19
      : 0.21
    : 0.07
  const rawSolver3 = add3(gPerp3, scale3(C_HAT, barrierAmp))
  const rawSolverLen = norm3(rawSolver3)
  const maxSolverLen = rawOutside3 ? 0.88 : G_POS_LEN
  const gSolver3 =
    rawSolverLen > maxSolverLen
      ? scale3(rawSolver3, maxSolverLen / rawSolverLen)
      : rawSolver3

  // Sequential 3D PCGrad
  const rawPc3 =
    rawViolatesAnchors >= 2 ? solveSequentialPcgrad3D(gPos3, anchors3) : gPerp3
  const rawPcLen = norm3(rawPc3)
  const gPc3 = rawPcLen > 0.92 ? scale3(rawPc3, 0.92 / rawPcLen) : rawPc3

  const activeVec3 =
    method === "solver" ? gSolver3 : method === "edge" ? gPerp3 : gPc3
  const activeLen3 = norm3(activeVec3)
  const perpLen3 = norm3(gPerp3)

  // Live 3D telemetry for right-hand Core Anchor Protection panel
  const normActive = scale3(activeVec3, 1 / G_POS_LEN)
  const sqLen = dot3(normActive, normActive)
  const skillTelemetry = config.skills.map((skill, idx) => {
    const a = anchors3[idx]
    const firstOrder = dot3(a, normActive)
    const curvedMargin = firstOrder - config.kappa * sqLen
    const rawDot = dot3(a, gUnit)
    let status: SkillStatus = "safe"
    if (firstOrder < -0.008) status = "forgetting"
    else if (curvedMargin < 0.004 && method !== "solver" && rawOutside3) status = "drift"
    return {
      ...skill,
      firstOrder,
      curvedMargin,
      rawDot,
      status,
    }
  })

  // Ensure boundary-riding mode visibly flags drift on the closest wall when outside cone
  if (
    method !== "solver" &&
    rawOutside3 &&
    !skillTelemetry.some((s) => s.status !== "safe")
  ) {
    let minIdx = 0
    for (let i = 1; i < skillTelemetry.length; i += 1) {
      if (skillTelemetry[i].curvedMargin < skillTelemetry[minIdx].curvedMargin) minIdx = i
    }
    skillTelemetry[minIdx].status = "drift"
  }

  const hasForgetting = skillTelemetry.some((s) => s.status === "forgetting")
  const hasDrift = skillTelemetry.some((s) => s.status === "drift")
  const rawViolatesCount = rawOutside3 ? Math.max(1, rawViolatesAnchors) : 0
  const progressPct = Math.max(
    0,
    Math.min(100, Math.round(dot3(gUnit, normActive) * 100))
  )

  return {
    alpha,
    gPos3,
    gPerp3,
    gSolver3,
    gPc3,
    activeVec3,
    rWall,
    rawOutside3,
    perpLen3,
    activeLen3,
    anchorPhis,
    anchors3,
    violatedAnchors,
    skillTelemetry,
    hasForgetting,
    hasDrift,
    rawViolatesCount,
    progressPct,
    apexClamped: perpLen3 < 0.08 && rawOutside3,
  }
}

/** Parse hex color into [r, g, b]. */
function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace("#", "")
  const num = parseInt(clean, 16)
  return [(num >> 16) & 255, (num >> 8) & 255, num & 255]
}

function shadeRgb(rgb: [number, number, number], factor: number, alpha = 1): string {
  const r = Math.max(0, Math.min(255, Math.round(rgb[0] * factor)))
  const g = Math.max(0, Math.min(255, Math.round(rgb[1] * factor)))
  const b = Math.max(0, Math.min(255, Math.round(rgb[2] * factor)))
  return alpha < 1 ? `rgba(${r},${g},${b},${alpha})` : `rgb(${r},${g},${b})`
}

/** Render a true 3D volumetric cylinder shaft + 18-facet revolved cone arrowhead on canvas. */
function draw3DArrow(
  ctx: CanvasRenderingContext2D,
  cam: Camera3D,
  from: Vec3,
  to: Vec3,
  baseHex: string,
  shaftWidth: number,
  headLen = 0.135,
  headRad = 0.048
) {
  const diff = sub3(to, from)
  const len = norm3(diff)
  if (len < 0.03) return

  const dir = scale3(diff, 1 / len)
  const actualHeadLen = Math.min(headLen, len * 0.45)
  const actualHeadRad = headRad * (actualHeadLen / headLen)
  const baseCenter = add3(from, scale3(dir, len - actualHeadLen))

  const pStart = cam.proj(from)
  const pBase = cam.proj(baseCenter)
  const pTip = cam.proj(to)
  const rgb = hexToRgb(baseHex)

  // Shaft with subtle specular highlight
  ctx.save()
  ctx.lineCap = "round"
  ctx.strokeStyle = shadeRgb(rgb, 0.88)
  ctx.lineWidth = shaftWidth
  ctx.beginPath()
  ctx.moveTo(pStart.x, pStart.y)
  ctx.lineTo(pBase.x, pBase.y)
  ctx.stroke()

  // Thin bright specular highlight along shaft
  ctx.strokeStyle = "rgba(255,255,255,0.28)"
  ctx.lineWidth = Math.max(1, shaftWidth * 0.28)
  ctx.beginPath()
  ctx.moveTo(pStart.x - 0.7, pStart.y - 0.7)
  ctx.lineTo(pBase.x - 0.7, pBase.y - 0.7)
  ctx.stroke()

  // Orthonormal basis perpendicular to arrow axis for true 3D cone arrowhead
  const ref: Vec3 = Math.abs(dir[2]) < 0.9 ? [0, 0, 1] : [1, 0, 0]
  const uAxis = unit3(cross3(dir, ref))
  const vAxis = cross3(dir, uAxis)

  const segs = 18
  const baseRing = Array.from({ length: segs }, (_, i) => {
    const a = (i / segs) * Math.PI * 2
    const radial = add3(scale3(uAxis, Math.cos(a)), scale3(vAxis, Math.sin(a)))
    const worldPt = add3(baseCenter, scale3(radial, actualHeadRad))
    return { worldPt, radial, screen: cam.proj(worldPt) }
  })

  // Draw shaded underside base cap if looking toward the rear of the arrowhead
  const baseFacing = dot3(scale3(dir, -1), cam.fCam)
  if (baseFacing > 0.02) {
    ctx.fillStyle = shadeRgb(rgb, 0.62)
    ctx.beginPath()
    baseRing.forEach((pt, idx) => {
      if (idx === 0) ctx.moveTo(pt.screen.x, pt.screen.y)
      else ctx.lineTo(pt.screen.x, pt.screen.y)
    })
    ctx.closePath()
    ctx.fill()
  }

  // Draw 18 depth-sorted 3D cone arrowhead triangles with Phong lighting
  const headFacets: Array<{
    p0: { x: number; y: number }
    p1: { x: number; y: number }
    depth: number
    shade: number
    spec: number
  }> = []

  for (let i = 0; i < segs; i += 1) {
    const a = baseRing[i]
    const b = baseRing[(i + 1) % segs]
    const midRad = unit3(add3(a.radial, b.radial))
    const slopeN = unit3(add3(scale3(midRad, actualHeadLen), scale3(dir, actualHeadRad)))
    const lit = Math.max(0, dot3(slopeN, LIGHT_DIR))
    const halfV = unit3(add3(LIGHT_DIR, cam.fCam))
    const spec = Math.pow(Math.max(0, dot3(slopeN, halfV)), 16)
    headFacets.push({
      p0: a.screen,
      p1: b.screen,
      depth: (a.screen.depth + b.screen.depth + pTip.depth) / 3,
      shade: 0.72 + 0.44 * lit,
      spec,
    })
  }

  headFacets.sort((a, b) => a.depth - b.depth)
  for (const f of headFacets) {
    ctx.fillStyle = shadeRgb(rgb, f.shade)
    ctx.beginPath()
    ctx.moveTo(pTip.x, pTip.y)
    ctx.lineTo(f.p0.x, f.p0.y)
    ctx.lineTo(f.p1.x, f.p1.y)
    ctx.closePath()
    ctx.fill()
    if (f.spec > 0.12) {
      ctx.fillStyle = `rgba(255,255,255,${(f.spec * 0.42).toFixed(3)})`
      ctx.fill()
    }
  }
  ctx.restore()
}

function drawHaloText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  color: string,
  font: string,
  align: CanvasTextAlign = "left"
) {
  ctx.save()
  ctx.font = font
  ctx.textAlign = align
  ctx.textBaseline = "middle"
  ctx.lineJoin = "round"
  ctx.strokeStyle = "rgba(255,255,255,0.92)"
  ctx.lineWidth = 4.5
  ctx.strokeText(text, x, y)
  ctx.fillStyle = color
  ctx.fillText(text, x, y)
  ctx.restore()
}

function render3DCanvas(
  ctx: CanvasRenderingContext2D,
  gDir3: Vec3,
  coneMode: ConeMode,
  method: UpdateMethod,
  camYawDeg: number,
  camElevDeg: number,
  hoveredHandle: boolean,
  draggingVector: boolean
): { tipX: number; tipY: number } {
  const cam = makeCamera3D(camYawDeg, camElevDeg)
  const sim3 = computeSim3D(gDir3, coneMode, method)
  const origin = cam.proj([0, 0, 0])

  ctx.clearRect(0, 0, W, H)

  // Subtle studio radial backdrop glow
  const bgGrad = ctx.createRadialGradient(OX3D - 10, OY3D - 86, 18, OX3D, OY3D - 60, 260)
  bgGrad.addColorStop(0, "rgba(240, 250, 246, 0.52)")
  bgGrad.addColorStop(0.6, "rgba(248, 250, 252, 0.25)")
  bgGrad.addColorStop(1, "rgba(255, 255, 255, 0)")
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, W, H)

  // 1. Perspective Studio Floor Disc (z = 0)
  const groundR = 1.12
  const gSamples = 72
  ctx.save()
  ctx.beginPath()
  for (let i = 0; i <= gSamples; i += 1) {
    const a = (i / gSamples) * Math.PI * 2
    const pt = cam.proj([Math.cos(a) * groundR, Math.sin(a) * groundR, 0])
    if (i === 0) ctx.moveTo(pt.x, pt.y)
    else ctx.lineTo(pt.x, pt.y)
  }
  ctx.closePath()
  const floorGrad = ctx.createRadialGradient(origin.x, origin.y, 12, origin.x, origin.y, 230)
  floorGrad.addColorStop(0, "rgba(241, 245, 249, 0.72)")
  floorGrad.addColorStop(1, "rgba(248, 250, 252, 0.30)")
  ctx.fillStyle = floorGrad
  ctx.fill()
  ctx.strokeStyle = "rgba(148, 163, 184, 0.62)"
  ctx.lineWidth = 1.35
  ctx.setLineDash([5, 4])
  ctx.stroke()
  ctx.setLineDash([])

  // Inner reference ring (r = 0.56)
  ctx.beginPath()
  for (let i = 0; i <= 48; i += 1) {
    const a = (i / 48) * Math.PI * 2
    const pt = cam.proj([Math.cos(a) * (groundR * 0.52), Math.sin(a) * (groundR * 0.52), 0])
    if (i === 0) ctx.moveTo(pt.x, pt.y)
    else ctx.lineTo(pt.x, pt.y)
  }
  ctx.closePath()
  ctx.strokeStyle = "rgba(203, 213, 225, 0.48)"
  ctx.lineWidth = 1
  ctx.stroke()

  // Subtle 30-degree degree ticks around ground disc + cross-axes
  ctx.strokeStyle = "rgba(203, 213, 225, 0.65)"
  ctx.lineWidth = 1.1
  for (let d = 0; d < 360; d += 30) {
    const a = rad(d)
    const pIn = cam.proj([Math.cos(a) * (groundR - 0.045), Math.sin(a) * (groundR - 0.045), 0])
    const pOut = cam.proj([Math.cos(a) * groundR, Math.sin(a) * groundR, 0])
    ctx.beginPath()
    ctx.moveTo(pIn.x, pIn.y)
    ctx.lineTo(pOut.x, pOut.y)
    ctx.stroke()
  }
  const gx1 = cam.proj([-groundR, 0, 0])
  const gx2 = cam.proj([groundR, 0, 0])
  const gy1 = cam.proj([0, -groundR, 0])
  const gy2 = cam.proj([0, groundR, 0])
  ctx.strokeStyle = "rgba(203, 213, 225, 0.65)"
  ctx.lineWidth = 1.15
  ctx.beginPath()
  ctx.moveTo(gx1.x, gx1.y)
  ctx.lineTo(gx2.x, gx2.y)
  ctx.moveTo(gy1.x, gy1.y)
  ctx.lineTo(gy2.x, gy2.y)
  ctx.stroke()

  // Soft ambient occlusion ground shadow cast by the tilted 3D cone
  const shCenter = cam.proj([0.16, 0.14, 0])
  const shGrad = ctx.createRadialGradient(shCenter.x, shCenter.y, 4, shCenter.x, shCenter.y, 118)
  shGrad.addColorStop(0, "rgba(15, 68, 48, 0.10)")
  shGrad.addColorStop(0.55, "rgba(15, 68, 48, 0.045)")
  shGrad.addColorStop(1, "rgba(15, 68, 48, 0)")
  ctx.fillStyle = shGrad
  ctx.beginPath()
  ctx.ellipse(shCenter.x, shCenter.y, 115, 42, -0.06, 0, Math.PI * 2)
  ctx.fill()

  // Physical 3D floor shadow & vertical altitude stem for Conflicting Frontier vector
  const gPosFloor3: Vec3 = [sim3.gPos3[0], sim3.gPos3[1], 0]
  const gPosFloor2 = cam.proj(gPosFloor3)
  const gPosTip = cam.proj(sim3.gPos3)

  ctx.strokeStyle = "rgba(220, 38, 38, 0.22)"
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(origin.x, origin.y)
  ctx.lineTo(gPosFloor2.x, gPosFloor2.y)
  ctx.stroke()

  if (Math.abs(sim3.gPos3[2]) > 0.04) {
    ctx.strokeStyle = "rgba(148, 163, 184, 0.55)"
    ctx.lineWidth = 1.15
    ctx.setLineDash([2.5, 3])
    ctx.beginPath()
    ctx.moveTo(gPosTip.x, gPosTip.y)
    ctx.lineTo(gPosFloor2.x, gPosFloor2.y)
    ctx.stroke()
    ctx.setLineDash([])
  }

  ctx.fillStyle = "rgba(220, 38, 38, 0.28)"
  ctx.beginPath()
  ctx.ellipse(gPosFloor2.x, gPosFloor2.y, 5.2, 2.3, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // 2. Build 120 smooth longitudinal strips for Fresnel volumetric glass 3D cone
  const cosA = Math.cos(sim3.alpha)
  const sinA = Math.sin(sim3.alpha)
  const rayOnCone = (phiRad: number): Vec3 =>
    add3(scale3(C_HAT, cosA), scale3(radialDir3(phiRad), sinA))
  const outwardNormal = (phiRad: number): Vec3 =>
    sub3(scale3(radialDir3(phiRad), cosA), scale3(C_HAT, sinA))

  const N = 120
  const lat1 = CONE_LEN * 0.42
  const lat2 = CONE_LEN * 0.72
  const halfVec = unit3(add3(LIGHT_DIR, cam.fCam))

  interface ConeStrip {
    p0: { x: number; y: number; depth: number }
    p1: { x: number; y: number; depth: number }
    l1a: { x: number; y: number }
    l1b: { x: number; y: number }
    l2a: { x: number; y: number }
    l2b: { x: number; y: number }
    facing: number
    lit: number
    spec: number
    idx: number
  }

  const backStrips: ConeStrip[] = []
  const frontStrips: ConeStrip[] = []

  for (let i = 0; i < N; i += 1) {
    const phi0 = (i / N) * Math.PI * 2
    const phi1 = ((i + 1) / N) * Math.PI * 2
    const phiMid = ((i + 0.5) / N) * Math.PI * 2

    const r0 = rayOnCone(phi0)
    const r1 = rayOnCone(phi1)
    const nMid = outwardNormal(phiMid)
    const facing = dot3(nMid, cam.fCam)
    const lit = 0.5 + 0.5 * dot3(nMid, LIGHT_DIR)
    const spec = Math.pow(Math.max(0, dot3(nMid, halfVec)), 22)

    const strip: ConeStrip = {
      p0: cam.proj(scale3(r0, CONE_LEN)),
      p1: cam.proj(scale3(r1, CONE_LEN)),
      l1a: cam.proj(scale3(r0, lat1)),
      l1b: cam.proj(scale3(r1, lat1)),
      l2a: cam.proj(scale3(r0, lat2)),
      l2b: cam.proj(scale3(r1, lat2)),
      facing,
      lit,
      spec,
      idx: i,
    }
    if (facing < 0) backStrips.push(strip)
    else frontStrips.push(strip)
  }

  // Layer 2A: Back interior glass wall of the 3D cone
  ctx.save()
  for (const s of backStrips) {
    const fresnel = Math.pow(1 - Math.abs(s.facing), 1.9)
    const alpha = 0.055 + 0.07 * (1 - s.lit) + 0.08 * fresnel
    ctx.fillStyle = `rgba(11, 118, 82, ${alpha.toFixed(3)})`
    ctx.beginPath()
    ctx.moveTo(origin.x, origin.y)
    ctx.lineTo(s.p0.x, s.p0.y)
    ctx.lineTo(s.p1.x, s.p1.y)
    ctx.closePath()
    ctx.fill()
  }

  // Back interior latitude rings & subtle meridian ribs
  ctx.strokeStyle = "rgba(15, 118, 82, 0.22)"
  ctx.lineWidth = 1.05
  ctx.setLineDash([3.5, 3.5])
  for (const s of backStrips) {
    ctx.beginPath()
    ctx.moveTo(s.l1a.x, s.l1a.y)
    ctx.lineTo(s.l1b.x, s.l1b.y)
    ctx.moveTo(s.l2a.x, s.l2a.y)
    ctx.lineTo(s.l2b.x, s.l2b.y)
    ctx.stroke()
  }
  ctx.setLineDash([])

  // Back rim arc
  ctx.strokeStyle = "rgba(12, 116, 80, 0.52)"
  ctx.lineWidth = 1.6
  ctx.lineCap = "round"
  for (const s of backStrips) {
    ctx.beginPath()
    ctx.moveTo(s.p0.x, s.p0.y)
    ctx.lineTo(s.p1.x, s.p1.y)
    ctx.stroke()
  }

  // Subtle Inner Lyapunov Safe Ring (when SOLVER is active)
  if (method === "solver") {
    const innerA = Math.max(rad(10), sim3.alpha - rad(5.5))
    ctx.strokeStyle = "rgba(5, 150, 105, 0.34)"
    ctx.lineWidth = 1.1
    ctx.setLineDash([3, 3])
    ctx.beginPath()
    for (let i = 0; i <= 56; i += 1) {
      const a = (i / 56) * Math.PI * 2
      const rIn = add3(
        scale3(C_HAT, Math.cos(innerA)),
        scale3(radialDir3(a), Math.sin(innerA))
      )
      const pt = cam.proj(scale3(rIn, CONE_LEN * 0.94))
      if (i === 0) ctx.moveTo(pt.x, pt.y)
      else ctx.lineTo(pt.x, pt.y)
    }
    ctx.closePath()
    ctx.stroke()
    ctx.setLineDash([])
  }
  ctx.restore()

  // Layer 2B: Interior 3D Vectors (enclosed inside the translucent glass cone!)
  const activeColor3D =
    method === "solver"
      ? "#057a55"
      : method === "edge"
        ? "#d97706"
        : sim3.hasForgetting
          ? "#dc2626"
          : "#d97706"

  const coreAxisTip3 = scale3(C_HAT, CONE_LEN * 0.97)
  const coreTip2 = cam.proj(coreAxisTip3)

  // Always draw Preserved Old Skills axis arrow inside the cone
  draw3DArrow(ctx, cam, [0, 0, 0], coreAxisTip3, "#185abc", 4.0, 0.145, 0.052)

  // If Conflicting Update is behind the cone (or inside it), draw it before front glass wall
  const gPosInFront = gPosTip.depth > origin.depth + 0.04 && sim3.rawOutside3
  if (!gPosInFront) {
    draw3DArrow(ctx, cam, [0, 0, 0], sim3.gPos3, "#dc2626", 3.8, 0.138, 0.048)
  }

  // Draw interior active update arrow (SOLVER Safe Update sits inside the glass cone!)
  const activeInsideCone = method === "solver" || (method === "edge" && !sim3.rawOutside3)
  if (activeInsideCone && sim3.activeLen3 > 0.06) {
    draw3DArrow(ctx, cam, [0, 0, 0], sim3.activeVec3, activeColor3D, 4.4, 0.145, 0.052)
  }

  // Layer 3: Front Glass Wall with Fresnel Edge Lighting + Studio Specular Highlight Ribbon
  ctx.save()
  for (const s of frontStrips) {
    const fresnel = Math.pow(1 - Math.abs(s.facing), 2.15)
    const glassAlpha = 0.042 + 0.075 * (1 - s.lit) + 0.23 * fresnel
    ctx.fillStyle = `rgba(14, 134, 92, ${glassAlpha.toFixed(3)})`
    ctx.beginPath()
    ctx.moveTo(origin.x, origin.y)
    ctx.lineTo(s.p0.x, s.p0.y)
    ctx.lineTo(s.p1.x, s.p1.y)
    ctx.closePath()
    ctx.fill()

    if (s.spec > 0.06) {
      ctx.fillStyle = `rgba(255, 255, 255, ${(s.spec * 0.44).toFixed(3)})`
      ctx.fill()
    }
  }

  // Subtle meridian ribs on front glass
  ctx.strokeStyle = "rgba(15, 118, 82, 0.14)"
  ctx.lineWidth = 1
  for (const s of frontStrips) {
    if (s.idx % 15 === 0) {
      ctx.beginPath()
      ctx.moveTo(origin.x, origin.y)
      ctx.lineTo(s.p0.x, s.p0.y)
      ctx.stroke()
    }
  }

  // Core Anchor wall ribs (highlighted gently when that anchor is actively violated)
  sim3.anchorPhis.forEach((pDeg, idx) => {
    const pRad = rad(pDeg)
    const nAnchor = outwardNormal(pRad)
    const isFront = dot3(nAnchor, cam.fCam) >= -0.15
    const violated = sim3.violatedAnchors[idx]
    const pRim = cam.proj(scale3(rayOnCone(pRad), CONE_LEN))
    ctx.strokeStyle = violated
      ? "rgba(220, 38, 38, 0.46)"
      : isFront
        ? "rgba(15, 118, 82, 0.28)"
        : "rgba(15, 118, 82, 0.12)"
    ctx.lineWidth = violated ? 1.8 : 1.15
    ctx.beginPath()
    ctx.moveTo(origin.x, origin.y)
    ctx.lineTo(pRim.x, pRim.y)
    ctx.stroke()
  })

  // Front dashed latitude rings
  ctx.strokeStyle = "rgba(11, 118, 82, 0.38)"
  ctx.lineWidth = 1.2
  ctx.setLineDash([4, 3.5])
  for (const s of frontStrips) {
    ctx.beginPath()
    ctx.moveTo(s.l1a.x, s.l1a.y)
    ctx.lineTo(s.l1b.x, s.l1b.y)
    ctx.moveTo(s.l2a.x, s.l2a.y)
    ctx.lineTo(s.l2b.x, s.l2b.y)
    ctx.stroke()
  }
  ctx.setLineDash([])

  // Crisp front elliptical mouth rim + subtle inner highlight bevel
  ctx.lineCap = "round"
  for (const s of frontStrips) {
    ctx.strokeStyle = "rgba(8, 114, 77, 0.88)"
    ctx.lineWidth = 2.15
    ctx.beginPath()
    ctx.moveTo(s.p0.x, s.p0.y)
    ctx.lineTo(s.p1.x, s.p1.y)
    ctx.stroke()
  }
  ctx.restore()

  // Layer 4: Exterior Vectors & 3D Orthogonal Projection Geometry
  const gPerpTip = cam.proj(sim3.gPerp3)
  const activeTip = cam.proj(sim3.activeVec3)

  // Dashed 3D orthogonal projection drop line + foreshortened 3D right-angle square
  if (sim3.rawOutside3 && method !== "pcgrad" && sim3.perpLen3 > 0.08) {
    ctx.save()
    ctx.strokeStyle = "#64748b"
    ctx.lineWidth = 1.9
    ctx.setLineDash([5, 4])
    ctx.lineCap = "round"
    ctx.beginPath()
    ctx.moveTo(gPosTip.x, gPosTip.y)
    ctx.lineTo(gPerpTip.x, gPerpTip.y)
    ctx.stroke()
    ctx.setLineDash([])

    // True 3D right-angle corner marker flush in span(rWall, gPos3 - gPerp3)
    const projDist3 = norm3(sub3(sim3.gPos3, sim3.gPerp3))
    if (projDist3 > 0.08 && sim3.perpLen3 > 0.14) {
      const uWall = scale3(sim3.rWall, -1)
      const uDrop = unit3(sub3(sim3.gPos3, sim3.gPerp3))
      const sq = 0.085
      const q1 = cam.proj(add3(sim3.gPerp3, scale3(uWall, sq)))
      const q2 = cam.proj(add3(add3(sim3.gPerp3, scale3(uWall, sq)), scale3(uDrop, sq)))
      const q3 = cam.proj(add3(sim3.gPerp3, scale3(uDrop, sq)))
      ctx.strokeStyle = "#64748b"
      ctx.lineWidth = 1.5
      ctx.beginPath()
      ctx.moveTo(q1.x, q1.y)
      ctx.lineTo(q2.x, q2.y)
      ctx.lineTo(q3.x, q3.y)
      ctx.stroke()
    }

    // Wall contact node + Lyapunov barrier inward pull connector for SOLVER
    if (method === "solver") {
      ctx.strokeStyle = "#057a55"
      ctx.lineWidth = 2
      ctx.setLineDash([2.5, 2.5])
      ctx.beginPath()
      ctx.moveTo(gPerpTip.x, gPerpTip.y)
      ctx.lineTo(activeTip.x, activeTip.y)
      ctx.stroke()
      ctx.setLineDash([])
    }
    ctx.fillStyle = "#ffffff"
    ctx.strokeStyle = activeColor3D
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(gPerpTip.x, gPerpTip.y, 4, 0, Math.PI * 2)
    ctx.fill()
    ctx.stroke()
    ctx.restore()
  }

  // Exterior active vector (Boundary-riding or PCGrad shooting outside cone)
  if (!activeInsideCone && sim3.activeLen3 > 0.06) {
    draw3DArrow(ctx, cam, [0, 0, 0], sim3.activeVec3, activeColor3D, 4.2, 0.145, 0.052)
  }

  // Exterior Conflicting Frontier Update arrow (drawn on top when in front of cone)
  if (gPosInFront) {
    draw3DArrow(ctx, cam, [0, 0, 0], sim3.gPos3, "#dc2626", 3.8, 0.138, 0.048)
  }

  // Tactile interactive drag ring on the red frontier arrowhead
  ctx.save()
  const ringR = draggingVector ? 17 : hoveredHandle ? 15 : 12.5
  ctx.fillStyle = draggingVector
    ? "rgba(220, 38, 38, 0.22)"
    : hoveredHandle
      ? "rgba(220, 38, 38, 0.16)"
      : "rgba(220, 38, 38, 0.11)"
  ctx.beginPath()
  ctx.arc(gPosTip.x, gPosTip.y, ringR, 0, Math.PI * 2)
  ctx.fill()

  ctx.fillStyle = "#ffffff"
  ctx.strokeStyle = "#dc2626"
  ctx.lineWidth = draggingVector ? 2.8 : 2.3
  ctx.beginPath()
  ctx.arc(gPosTip.x, gPosTip.y, draggingVector ? 6 : 5, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()

  // Dark sculpted 3D origin sphere at apex (0,0,0)
  ctx.fillStyle = "#1d1d1f"
  ctx.strokeStyle = "#ffffff"
  ctx.lineWidth = 1.6
  ctx.beginPath()
  ctx.arc(origin.x, origin.y, 5.6, 0, Math.PI * 2)
  ctx.fill()
  ctx.stroke()
  ctx.fillStyle = "rgba(255,255,255,0.45)"
  ctx.beginPath()
  ctx.arc(origin.x - 1.6, origin.y - 1.6, 1.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()

  // Layer 5: Crisp Non-Clipping HiDPI Typography Labels
  const sans = 'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif'
  drawHaloText(ctx, "Preserved Old Skills", 16, 24, "#185abc", `700 14px ${sans}`, "left")
  drawHaloText(
    ctx,
    coneMode === "narrow" ? "3-Anchor Narrow 3D Cone" : "2-Anchor 3D Safe Update Cone",
    16,
    42,
    "#6e6e73",
    `500 11.5px ${sans}`,
    "left"
  )

  const clampAnchorX = (x: number, align: CanvasTextAlign, textW: number) =>
    align === "left"
      ? Math.max(14, Math.min(W - textW - 14, x))
      : Math.max(textW + 14, Math.min(W - 14, x))
  const clampY = (y: number, padTop = 58, padBot = 18) =>
    Math.max(padTop, Math.min(H - padBot, y))

  const frontierRight = gPosTip.x >= origin.x - 6
  const frontierNearLeft = !frontierRight && gPosTip.x < 158
  const frontierAlign: CanvasTextAlign = frontierRight || frontierNearLeft ? "left" : "right"
  const frontierRawX = frontierNearLeft
    ? Math.max(14, gPosTip.x - 20)
    : gPosTip.x + (frontierRight ? 18 : -18)
  const frontierLbl = {
    x: clampAnchorX(frontierRawX, frontierAlign, 134),
    y: clampY(sim3.rawOutside3 ? gPosTip.y + 24 : gPosTip.y - 20),
    align: frontierAlign,
  }

  const activeRight = activeTip.x >= origin.x - 10
  const activeNearLeft = !activeRight && activeTip.x < 192
  const activeAlign: CanvasTextAlign = activeRight || activeNearLeft ? "left" : "right"
  const activeRawX = activeNearLeft
    ? Math.max(14, activeTip.x - 36)
    : activeTip.x + (activeRight ? 18 : -18)
  const activeLbl = {
    x: clampAnchorX(activeRawX, activeAlign, 174),
    y: clampY(activeTip.y - 16),
    align: activeAlign,
  }

  const dropMidX = (gPosTip.x + gPerpTip.x) / 2
  const dropMidY = (gPosTip.y + gPerpTip.y) / 2
  const dropRight = dropMidX >= origin.x
  const dropNearLeft = !dropRight && dropMidX < 146
  const dropAlign: CanvasTextAlign = dropRight || dropNearLeft ? "left" : "right"
  const dropRawX = dropNearLeft
    ? Math.max(14, dropMidX - 24)
    : dropMidX + (dropRight ? 14 : -14)
  const dropLbl = {
    x: clampAnchorX(dropRawX, dropAlign, 126),
    y: clampY(dropMidY - 12),
    align: dropAlign,
  }

  // Enforce clean vertical separation
  if (Math.abs(activeLbl.y - frontierLbl.y) < 24 && Math.abs(activeLbl.x - frontierLbl.x) < 140) {
    activeLbl.y = clampY(activeLbl.y - 16)
    frontierLbl.y = clampY(frontierLbl.y + 18)
  }
  if (Math.abs(dropLbl.y - frontierLbl.y) < 22 && Math.abs(dropLbl.x - frontierLbl.x) < 140) {
    dropLbl.y = clampY(dropLbl.y - 12)
    frontierLbl.y = clampY(frontierLbl.y + 14)
  }
  if (Math.abs(dropLbl.y - activeLbl.y) < 22 && Math.abs(dropLbl.x - activeLbl.x) < 140) {
    activeLbl.y = clampY(activeLbl.y - 14)
    dropLbl.y = clampY(dropLbl.y + 10)
  }

  // Subtle leader dot near top of blue arrow when helpful
  if (coreTip2.y > 54) {
    ctx.save()
    ctx.fillStyle = "rgba(24, 90, 188, 0.14)"
    ctx.beginPath()
    ctx.arc(coreTip2.x, coreTip2.y, 7, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
  }

  if (sim3.rawOutside3 && method !== "pcgrad" && sim3.perpLen3 > 0.08) {
    drawHaloText(
      ctx,
      "Projected onto cone",
      dropLbl.x,
      dropLbl.y,
      "#475569",
      `500 12px ${sans}`,
      dropLbl.align
    )
  }

  const activeTitle =
    method === "solver"
      ? "SOLVER Safe Update"
      : method === "edge"
        ? "Boundary Only (η = 0)"
        : sim3.hasForgetting
          ? "PCGrad (Violates Anchor)"
          : "PCGrad (On Wall)"

  if (sim3.activeLen3 > 0.06) {
    drawHaloText(
      ctx,
      activeTitle,
      activeLbl.x,
      activeLbl.y,
      activeColor3D,
      `700 13.5px ${sans}`,
      activeLbl.align
    )
  } else {
    drawHaloText(
      ctx,
      "Clamped at apex (0 margin)",
      origin.x + 16,
      origin.y - 18,
      activeColor3D,
      `600 12px ${sans}`,
      "left"
    )
  }

  drawHaloText(
    ctx,
    sim3.rawOutside3 ? "Conflicting Update" : "Aligned Update",
    frontierLbl.x,
    frontierLbl.y,
    "#dc2626",
    `700 13.5px ${sans}`,
    frontierLbl.align
  )

  return { tipX: gPosTip.x, tipY: gPosTip.y }
}

export function PolarConeSandboxSection() {
  const [viewDim, setViewDim] = useState<ViewDim>("3d")
  const [coneMode, setConeMode] = useState<ConeMode>("wide")
  const [method, setMethod] = useState<UpdateMethod>("solver")
  const [angleDeg, setAngleDeg] = useState<number>(-28)
  const [gDir3, setGDir3] = useState<Vec3>(() => dir3FromAngleDeg(-28))
  const [camYawDeg, setCamYawDeg] = useState<number>(DEFAULT_YAW)
  const [camElevDeg, setCamElevDeg] = useState<number>(DEFAULT_ELEV)
  const [dragging, setDragging] = useState<boolean>(false)
  const [orbiting, setOrbiting] = useState<boolean>(false)
  const [hoveredHandle, setHoveredHandle] = useState<boolean>(false)

  const svg2dRef = useRef<SVGSVGElement>(null)
  const canvasWrapRef = useRef<HTMLDivElement>(null)
  const canvas3dRef = useRef<HTMLCanvasElement>(null)

  // Live mutable refs for zero-latency 120fps canvas rendering during drag
  const liveRef = useRef({
    gDir3: dir3FromAngleDeg(-28),
    camYawDeg: DEFAULT_YAW,
    camElevDeg: DEFAULT_ELEV,
    coneMode: "wide" as ConeMode,
    method: "solver" as UpdateMethod,
    hoveredHandle: false,
    draggingVector: false,
    tipX: 380,
    tipY: 220,
  })
  const dragModeRef = useRef<"none" | "vector" | "orbit">("none")
  const dragHemiRef = useRef<number>(1)
  const orbitStartRef = useRef<{
    x: number
    y: number
    yaw: number
    elev: number
  } | null>(null)
  const rafSyncRef = useRef<number | null>(null)

  // Keep refs aligned with external React state changes (presets, buttons, sliders)
  liveRef.current.coneMode = coneMode
  liveRef.current.method = method

  const drawNow = useCallback(() => {
    const canvas = canvas3dRef.current
    const wrap = canvasWrapRef.current
    if (!canvas || !wrap) return
    const rect = wrap.getBoundingClientRect()
    if (rect.width < 10 || rect.height < 10) return

    const dpr = Math.min(window.devicePixelRatio || 1, 3)
    const targetW = Math.round(rect.width * dpr)
    const targetH = Math.round(rect.height * dpr)
    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW
      canvas.height = targetH
    }

    const ctx = canvas.getContext("2d")
    if (!ctx) return
    ctx.setTransform(dpr * (rect.width / W), 0, 0, dpr * (rect.height / H), 0, 0)

    const st = liveRef.current
    const tip = render3DCanvas(
      ctx,
      st.gDir3,
      st.coneMode,
      st.method,
      st.camYawDeg,
      st.camElevDeg,
      st.hoveredHandle,
      st.draggingVector
    )
    st.tipX = tip.tipX
    st.tipY = tip.tipY
    canvas.dataset.tipX = tip.tipX.toFixed(2)
    canvas.dataset.tipY = tip.tipY.toFixed(2)
  }, [])

  // Redraw canvas whenever view, state, or container size changes
  useEffect(() => {
    if (viewDim !== "3d") return
    liveRef.current.gDir3 = gDir3
    liveRef.current.camYawDeg = camYawDeg
    liveRef.current.camElevDeg = camElevDeg
    liveRef.current.hoveredHandle = hoveredHandle
    liveRef.current.draggingVector = dragging
    drawNow()
  }, [viewDim, gDir3, camYawDeg, camElevDeg, coneMode, method, hoveredHandle, dragging, drawNow])

  useEffect(() => {
    if (viewDim !== "3d") return
    const wrap = canvasWrapRef.current
    if (!wrap || typeof ResizeObserver === "undefined") return
    const ro = new ResizeObserver(() => drawNow())
    ro.observe(wrap)
    return () => ro.disconnect()
  }, [viewDim, drawNow])

  useEffect(() => {
    return () => {
      if (rafSyncRef.current !== null) cancelAnimationFrame(rafSyncRef.current)
    }
  }, [])

  const scheduleReactSync = useCallback(() => {
    if (rafSyncRef.current !== null) return
    rafSyncRef.current = requestAnimationFrame(() => {
      rafSyncRef.current = null
      const st = liveRef.current
      setGDir3([...st.gDir3] as Vec3)
      setAngleDeg(angleDegFromDir3(st.gDir3))
      setCamYawDeg(st.camYawDeg)
      setCamElevDeg(st.camElevDeg)
    })
  }, [])

  function clientToVirtual3D(clientX: number, clientY: number) {
    const canvas = canvas3dRef.current
    if (!canvas) return null
    const rect = canvas.getBoundingClientRect()
    return {
      sx: ((clientX - rect.left) / rect.width) * W,
      sy: ((clientY - rect.top) / rect.height) * H,
    }
  }

  function handleCanvasPointerDown(e: React.PointerEvent<HTMLCanvasElement>) {
    const pt = clientToVirtual3D(e.clientX, e.clientY)
    if (!pt) return
    const st = liveRef.current
    const distToTip = Math.hypot(pt.sx - st.tipX, pt.sy - st.tipY)

    if (distToTip <= 32) {
      e.preventDefault()
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // Synthetic or released pointerId
      }
      dragModeRef.current = "vector"
      st.draggingVector = true
      setDragging(true)

      // Preserve current camera-space hemisphere sign so dragging starts with 0.00px jump
      const cam = makeCamera3D(st.camYawDeg, st.camElevDeg)
      const zStart = dot3(scale3(st.gDir3, G_POS_LEN), cam.fCam)
      dragHemiRef.current = zStart >= -0.05 ? 1 : -1

      const nextDir = unprojectToSphere3D(pt.sx, pt.sy, G_POS_LEN, cam, dragHemiRef.current)
      st.gDir3 = nextDir
      drawNow()
      scheduleReactSync()
      return
    }

    // Orbit 3D camera on mouse drag anywhere outside the red handle (touch keeps page scroll)
    if (e.pointerType === "mouse") {
      try {
        e.currentTarget.setPointerCapture(e.pointerId)
      } catch {
        // Synthetic or released pointerId
      }
      dragModeRef.current = "orbit"
      setOrbiting(true)
      orbitStartRef.current = {
        x: e.clientX,
        y: e.clientY,
        yaw: st.camYawDeg,
        elev: st.camElevDeg,
      }
    }
  }

  function handleCanvasPointerMove(e: React.PointerEvent<HTMLCanvasElement>) {
    const pt = clientToVirtual3D(e.clientX, e.clientY)
    if (!pt) return
    const st = liveRef.current

    if (dragModeRef.current === "vector") {
      const cam = makeCamera3D(st.camYawDeg, st.camElevDeg)
      st.gDir3 = unprojectToSphere3D(pt.sx, pt.sy, G_POS_LEN, cam, dragHemiRef.current)
      drawNow()
      scheduleReactSync()
      return
    }

    if (dragModeRef.current === "orbit" && orbitStartRef.current) {
      const dx = e.clientX - orbitStartRef.current.x
      const dy = e.clientY - orbitStartRef.current.y
      st.camYawDeg = wrap180(orbitStartRef.current.yaw + dx * 0.52)
      st.camElevDeg = Math.max(8, Math.min(58, orbitStartRef.current.elev + dy * 0.38))
      drawNow()
      scheduleReactSync()
      return
    }

    // Hover feedback when near red arrowhead
    const near = Math.hypot(pt.sx - st.tipX, pt.sy - st.tipY) <= 30
    if (near !== st.hoveredHandle) {
      st.hoveredHandle = near
      setHoveredHandle(near)
      drawNow()
    }
  }

  function handleCanvasPointerEnd() {
    if (dragModeRef.current === "none") return
    dragModeRef.current = "none"
    orbitStartRef.current = null
    liveRef.current.draggingVector = false
    setDragging(false)
    setOrbiting(false)
    drawNow()
    scheduleReactSync()
  }

  // 2D coordinate transform
  const ox = 224
  const oy = 250
  const scale = 140
  const rCone = 182
  const px = (x: number) => ox + x * scale
  const py = (y: number) => oy - y * scale

  const config = CONE_CONFIGS[coneMode]

  // Exact 2D Cross-Section simulation
  const sim2d = useMemo(() => {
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
      apexClamped: norm(gPerp) < 0.08,
      stepDots,
    }
  }, [angleDeg, config, method])

  // Live 3D telemetry (drives right-hand panel when 3D Safe Cone is active)
  const sim3dTelemetry = useMemo(
    () => computeSim3D(gDir3, coneMode, method),
    [gDir3, coneMode, method]
  )

  const telemetry: TelemetrySummary = viewDim === "3d" ? sim3dTelemetry : sim2d

  // 2D Cross-Section SVG geometry
  const geometry2d = useMemo(() => {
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

  function updateAngleFromPointer2D(clientX: number, clientY: number) {
    const svg = svg2dRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const sx = ((clientX - rect.left) / rect.width) * W
    const sy = ((clientY - rect.top) / rect.height) * H
    const dx = sx - ox
    const dy = oy - sy
    if (Math.hypot(dx, dy) < 12) return
    const nextDeg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI)
    setAngleDeg(nextDeg)
    const next3 = dir3FromAngleDeg(nextDeg)
    liveRef.current.gDir3 = next3
    setGDir3(next3)
  }

  const rightAnglePath2D = useMemo(() => {
    const projDist = Math.hypot(sim2d.gPos[0] - sim2d.gPerp[0], sim2d.gPos[1] - sim2d.gPerp[1])
    const perpLen = norm(sim2d.gPerp)
    if (projDist < 0.06 || perpLen < 0.16) return null
    const uWall: Vec2 = [-sim2d.gPerp[0] / perpLen, -sim2d.gPerp[1] / perpLen]
    const uProj: Vec2 = [
      (sim2d.gPos[0] - sim2d.gPerp[0]) / projDist,
      (sim2d.gPos[1] - sim2d.gPerp[1]) / projDist,
    ]
    const sq = 9
    const gx = px(sim2d.gPerp[0])
    const gy = py(sim2d.gPerp[1])
    const p1x = gx + sq * uWall[0]
    const p1y = gy - sq * uWall[1]
    const p2x = p1x + sq * uProj[0]
    const p2y = p1y - sq * uProj[1]
    const p3x = gx + sq * uProj[0]
    const p3y = gy - sq * uProj[1]
    return `M ${p1x.toFixed(1)} ${p1y.toFixed(1)} L ${p2x.toFixed(1)} ${p2y.toFixed(1)} L ${p3x.toFixed(1)} ${p3y.toFixed(1)}`
  }, [sim2d.gPos, sim2d.gPerp])

  const dragLabelPos2D = useMemo(() => {
    const r = scale + 28
    const lx = ox + sim2d.gPos[0] * r
    const ly = oy - sim2d.gPos[1] * r
    return {
      x: Math.max(78, Math.min(W - 78, lx)),
      y: Math.max(24, Math.min(H - 16, ly)),
    }
  }, [sim2d.gPos])

  const insight = useMemo(() => {
    if (telemetry.rawViolatesCount === 0) {
      return method === "solver"
        ? "This frontier gradient already lies inside the joint polar cone. SOLVER preserves its direction while adding a light Lyapunov restoring step to maintain safety margin across iterations."
        : "Because this update already aligns with every Core Anchor, no half-plane projection is active and all methods preserve the direction."
    }

    if (method === "solver") {
      if (telemetry.apexClamped) {
        return "The frontier gradient opposes all active Core Anchors directly. The dual QP clamps interference at the cone apex and the Lyapunov restoring term (η_null > 0) keeps multi-step drift bounded inside the invariant tube."
      }
      return "The dual QP projects the frontier gradient orthogonally onto the joint polar cone, and the Lyapunov restoring barrier pulls it inward so multi-step curvature stays inside the zero-forgetting safe cone."
    }

    if (method === "edge") {
      if (telemetry.apexClamped) {
        return "Without a restoring barrier (η_null = 0), directly opposing anchor half-planes collapse the step at the origin with zero margin against curvature drift."
      }
      return "Boundary-only projection (positive-loss GEM, η_null = 0) rides the outer tangent wall of the cone. Because true anchor sublevel sets curve inward under smooth loss curvature, repeated steps slip into the drift region."
    }

    if (telemetry.hasForgetting) {
      return "Sequential pairwise surgery (PCGrad) corrects one anchor half-plane at a time. Fixing a later anchor pushes the gradient back outside the cone across an earlier anchor boundary into forgetting."
    }
    return "On a single-anchor conflict, sequential PCGrad matches the outer cone boundary, but without a restoring barrier repeated steps still accumulate second-order curvature drift."
  }, [method, telemetry.apexClamped, telemetry.hasForgetting, telemetry.rawViolatesCount])

  const activeColor2D =
    method === "solver"
      ? "#0071e3"
      : method === "edge"
        ? "#d97706"
        : sim2d.hasForgetting
          ? "#d93829"
          : "#d97706"

  const activeMarker2D =
    method === "solver"
      ? "url(#cone-blue)"
      : method === "edge"
        ? "url(#cone-amber)"
        : sim2d.hasForgetting
          ? "url(#cone-coral)"
          : "url(#cone-amber)"

  const activeVecLen2D = norm(sim2d.activeVec)
  const rawOutside2D =
    Math.hypot(sim2d.gPos[0] - sim2d.gPerp[0], sim2d.gPos[1] - sim2d.gPerp[1]) > 0.04
  const showPcGhost2D =
    method === "solver" &&
    Math.hypot(sim2d.gPc[0] - sim2d.gSolver[0], sim2d.gPc[1] - sim2d.gSolver[1]) > 0.14 &&
    norm(sim2d.gPc) > 0.08 &&
    sim2d.skillTelemetry.some((s) => dot(s.normal, sim2d.gPc) < -0.01)

  const isOrbited =
    Math.abs(camYawDeg - DEFAULT_YAW) > 0.5 || Math.abs(camElevDeg - DEFAULT_ELEV) > 0.5

  function selectPreset(preset: (typeof PRESETS)[number]) {
    setConeMode(preset.coneMode)
    setAngleDeg(preset.angleDeg)
    const next3 = dir3FromAngleDeg(preset.angleDeg)
    liveRef.current.gDir3 = next3
    setGDir3(next3)
  }

  function handleAngleSliderChange(nextDeg: number) {
    setAngleDeg(nextDeg)
    const next3 = dir3FromAngleDeg(nextDeg)
    liveRef.current.gDir3 = next3
    setGDir3(next3)
  }

  return (
    <section id="cone" className="sec band">
      <div className="wrap-copy text-center">
        <p className="eyebrow rv">Phase-II parameter consolidation</p>
        <h2 className="hx rv">Learning new skills without erasing old ones</h2>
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
                coneMode === preset.coneMode &&
                Math.abs(angleDeg - preset.angleDeg) <= 2 &&
                (preset.id !== "aligned" || !sim3dTelemetry.rawOutside3)
              return (
                <button
                  key={preset.id}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => selectPreset(preset)}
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
          {/* Left: Interactive 3D Retina Volumetric Canvas / 2D Cross-Section */}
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
                    <i className="inline-block size-2.5 rounded-full bg-[#057a55] opacity-85" />
                    Safe cone
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="inline-block h-[2.5px] w-3 rounded-full bg-[#185abc]" />
                    Preserved skill
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <i className="inline-block h-[2.5px] w-3 rounded-full bg-[#dc2626]" />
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
              <div ref={canvasWrapRef} className="relative aspect-[600/430] w-full">
                <canvas
                  ref={canvas3dRef}
                  id="polar-cone-3d-canvas"
                  role="img"
                  aria-label="Interactive 3D safe update cone showing preserved core skills axis, draggable conflicting update arrow, orthogonal projection onto the cone, and SOLVER safe update"
                  className="block h-full w-full touch-pan-y select-none rounded-[16px]"
                  style={{
                    cursor:
                      dragging || orbiting
                        ? "grabbing"
                        : hoveredHandle
                          ? "grab"
                          : "move",
                  }}
                  onPointerDown={handleCanvasPointerDown}
                  onPointerMove={handleCanvasPointerMove}
                  onPointerUp={handleCanvasPointerEnd}
                  onPointerCancel={handleCanvasPointerEnd}
                  onPointerLeave={() => {
                    if (dragModeRef.current === "none" && liveRef.current.hoveredHandle) {
                      liveRef.current.hoveredHandle = false
                      setHoveredHandle(false)
                      drawNow()
                    }
                  }}
                />
                <span className="pointer-events-none absolute right-2.5 bottom-1.5 hidden text-[11px] text-[var(--ink2)]/80 sm:inline">
                  Drag red tip to steer · Drag space to orbit 360°
                </span>
              </div>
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
                <path d={geometry2d.forgetsAPath} fill="#d93829" fillOpacity="0.055" />
                <path d={geometry2d.forgetsBPath} fill="#d93829" fillOpacity="0.055" />
                <text
                  x={geometry2d.forgetsALabel[0]}
                  y={geometry2d.forgetsALabel[1]}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="500"
                  fill="#b3261e"
                  fillOpacity="0.78"
                >
                  Violates Anchor 1
                </text>
                <text
                  x={geometry2d.forgetsBLabel[0]}
                  y={geometry2d.forgetsBLabel[1]}
                  textAnchor="middle"
                  fontSize="11"
                  fontWeight="500"
                  fill="#b3261e"
                  fillOpacity="0.78"
                >
                  Violates Anchor 2
                </text>

                {coneMode === "narrow" ? (
                  <g>
                    <line
                      x1={geometry2d.a3PosEnd[0]}
                      y1={geometry2d.a3PosEnd[1]}
                      x2={geometry2d.a3NegEnd[0]}
                      y2={geometry2d.a3NegEnd[1]}
                      stroke="#aeaeb2"
                      strokeWidth="1.2"
                      strokeDasharray="2 4"
                    />
                    <text
                      x={geometry2d.a3PosEnd[0] - 4}
                      y={geometry2d.a3PosEnd[1] - 6}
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
                <path d={geometry2d.tangentConePath} fill="#f59e0b" fillOpacity="0.14" />

                {/* True curved zero-forgetting safe polar cone */}
                <path d={geometry2d.curvedFillPath} fill="url(#safeConeGrad)" />
                <path
                  d={geometry2d.lowerCurveStroke}
                  fill="none"
                  stroke="#0071e3"
                  strokeOpacity="0.58"
                  strokeWidth="1.6"
                />
                <path
                  d={geometry2d.upperCurveStroke}
                  fill="none"
                  stroke="#0071e3"
                  strokeOpacity="0.58"
                  strokeWidth="1.6"
                />

                <line
                  x1={ox}
                  y1={oy}
                  x2={geometry2d.upperRayEnd[0]}
                  y2={geometry2d.upperRayEnd[1]}
                  stroke="#86868b"
                  strokeWidth="1.4"
                  strokeDasharray="4 4"
                />
                <line
                  x1={ox}
                  y1={oy}
                  x2={geometry2d.lowerRayEnd[0]}
                  y2={geometry2d.lowerRayEnd[1]}
                  stroke="#86868b"
                  strokeWidth="1.4"
                  strokeDasharray="4 4"
                />

                <text
                  x={geometry2d.upperRayEnd[0] + 6}
                  y={geometry2d.upperRayEnd[1] - 6}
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
                  x={geometry2d.lowerRayEnd[0] + 8}
                  y={geometry2d.lowerRayEnd[1] + 5}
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
                  x={geometry2d.coneLabel[0] + (coneMode === "narrow" ? 10 : 6)}
                  y={geometry2d.coneLabel[1]}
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

                {rawOutside2D ? (
                  <>
                    <line
                      x1={px(sim2d.gPos[0])}
                      y1={py(sim2d.gPos[1])}
                      x2={px(sim2d.gPerp[0])}
                      y2={py(sim2d.gPerp[1])}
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

                {method !== "solver" ? (
                  <g opacity="0.45">
                    <line
                      x1={ox}
                      y1={oy}
                      x2={px(sim2d.gSolver[0])}
                      y2={py(sim2d.gSolver[1])}
                      stroke="#0071e3"
                      strokeWidth="2.2"
                      strokeDasharray="4 3"
                      markerEnd="url(#cone-blue)"
                    />
                    <text
                      x={px(sim2d.gSolver[0]) + 8}
                      y={py(sim2d.gSolver[1]) - 6}
                      fontSize="10.5"
                      fontWeight="600"
                      fill="#0071e3"
                    >
                      SOLVER
                    </text>
                  </g>
                ) : showPcGhost2D ? (
                  <g opacity="0.52">
                    <line
                      x1={ox}
                      y1={oy}
                      x2={px(sim2d.gPc[0])}
                      y2={py(sim2d.gPc[1])}
                      stroke="#8e8e93"
                      strokeWidth="2"
                      strokeDasharray="3 3"
                      markerEnd="url(#cone-ghost)"
                    />
                    <text
                      x={px(sim2d.gPc[0]) + (sim2d.gPc[0] >= 0 ? 10 : -10)}
                      y={py(sim2d.gPc[1]) + (sim2d.gPc[1] >= 0 ? -8 : 14)}
                      textAnchor={sim2d.gPc[0] >= 0 ? "start" : "end"}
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

                {method === "solver" ? (
                  <g>
                    {norm(sim2d.gPerp) > 0.05 ? (
                      <circle
                        cx={px(sim2d.gPerp[0])}
                        cy={py(sim2d.gPerp[1])}
                        r="4"
                        fill="#ffffff"
                        stroke="#0071e3"
                        strokeWidth="1.8"
                      />
                    ) : null}
                    <line
                      x1={px(sim2d.gPerp[0])}
                      y1={py(sim2d.gPerp[1])}
                      x2={px(sim2d.gSolver[0])}
                      y2={py(sim2d.gSolver[1])}
                      stroke="#00825a"
                      strokeWidth="2.6"
                      strokeLinecap="round"
                    />
                  </g>
                ) : null}

                {activeVecLen2D > 0.04 ? (
                  <g>
                    <line
                      x1={ox}
                      y1={oy}
                      x2={px(sim2d.activeVec[0])}
                      y2={py(sim2d.activeVec[1])}
                      stroke={activeColor2D}
                      strokeWidth="3.4"
                      strokeLinecap="round"
                      markerEnd={activeMarker2D}
                    />
                    {sim2d.stepDots.map(([dx, dy], idx) => (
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

                <line
                  x1={ox}
                  y1={oy}
                  x2={px(sim2d.gPos[0])}
                  y2={py(sim2d.gPos[1])}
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
                  <circle cx={px(sim2d.gPos[0])} cy={py(sim2d.gPos[1])} r="24" fill="transparent" />
                  <circle
                    cx={px(sim2d.gPos[0])}
                    cy={py(sim2d.gPos[1])}
                    r="15"
                    fill="#d93829"
                    fillOpacity="0.14"
                  />
                  <circle
                    cx={px(sim2d.gPos[0])}
                    cy={py(sim2d.gPos[1])}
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

            {/* Accessible Sliders (Frontier Angle + Unclamped 360° 3D Orbit Camera) */}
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
                  onChange={(e) => handleAngleSliderChange(Number(e.target.value))}
                  className="h-1.5 flex-1 cursor-pointer accent-[var(--blue)]"
                />
                <span className="tabular-nums w-[44px] text-right text-[12.5px] font-medium text-[var(--ink)]">
                  {Math.round(angleDeg)}°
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
                    min={-180}
                    max={180}
                    step={0.5}
                    value={camYawDeg}
                    onChange={(e) => {
                      const nextYaw = Number(e.target.value)
                      liveRef.current.camYawDeg = nextYaw
                      setCamYawDeg(nextYaw)
                    }}
                    className="h-1.5 flex-1 cursor-pointer accent-[#057a55]"
                  />
                  {isOrbited ? (
                    <button
                      type="button"
                      onClick={() => {
                        liveRef.current.camYawDeg = DEFAULT_YAW
                        liveRef.current.camElevDeg = DEFAULT_ELEV
                        setCamYawDeg(DEFAULT_YAW)
                        setCamElevDeg(DEFAULT_ELEV)
                      }}
                      className="w-[44px] border-0 bg-transparent p-0 text-right text-[12px] font-medium text-[var(--blue)] hover:underline"
                    >
                      Reset
                    </button>
                  ) : (
                    <span className="tabular-nums w-[44px] text-right text-[12.5px] font-medium text-[var(--ink2)]">
                      {Math.round(camYawDeg)}°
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
                    backgroundColor: telemetry.hasForgetting
                      ? "rgba(217, 56, 41, 0.12)"
                      : telemetry.hasDrift
                        ? "rgba(217, 119, 6, 0.14)"
                        : "rgba(0, 113, 227, 0.1)",
                    color: telemetry.hasForgetting
                      ? "var(--coral)"
                      : telemetry.hasDrift
                        ? "#b45309"
                        : "var(--blue)",
                  }}
                >
                  {telemetry.hasForgetting
                    ? "Anchor conflict"
                    : telemetry.hasDrift
                      ? "Curvature drift risk"
                      : "All anchors protected"}
                </span>
              </div>

              <div className="flex flex-col gap-4">
                {telemetry.skillTelemetry.map((skill) => {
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
                  {telemetry.progressPct > 0 ? `${telemetry.progressPct}% preserved` : "Apex hold"}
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
