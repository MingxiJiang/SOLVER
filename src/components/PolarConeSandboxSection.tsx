import { useMemo, useRef, useState } from "react"
import { PAPER_META } from "@/data/solverData"

type ConeMode = "wide" | "narrow"
type UpdateMethod = "solver" | "edge" | "pcgrad"
type SkillStatus = "safe" | "drift" | "forgetting"
type Vec2 = [number, number]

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
const unit = (deg: number): Vec2 => [Math.cos(rad(deg)), Math.sin(rad(deg))]
const dot = (a: Vec2, b: Vec2) => a[0] * b[0] + a[1] * b[1]
const norm = (a: Vec2) => Math.hypot(a[0], a[1])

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

export function PolarConeSandboxSection() {
  const [coneMode, setConeMode] = useState<ConeMode>("wide")
  const [method, setMethod] = useState<UpdateMethod>("solver")
  const [angleDeg, setAngleDeg] = useState<number>(-28)
  const [dragging, setDragging] = useState<boolean>(false)
  const svgRef = useRef<SVGSVGElement>(null)

  const W = 600
  const H = 430
  const ox = 224
  const oy = 250
  const scale = 140
  const rCone = 182

  const px = (x: number) => ox + x * scale
  const py = (y: number) => oy - y * scale

  const config = CONE_CONFIGS[coneMode]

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

    // Anchor 3 half-plane tangent line (normal 46 deg => tangent 136 deg / -44 deg)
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

  function updateAngleFromPointer(clientX: number, clientY: number) {
    const svg = svgRef.current
    if (!svg) return
    const rect = svg.getBoundingClientRect()
    const sx = ((clientX - rect.left) / rect.width) * W
    const sy = ((clientY - rect.top) / rect.height) * H
    const dx = sx - ox
    const dy = oy - sy
    if (Math.hypot(dx, dy) < 12) return
    setAngleDeg(Math.round((Math.atan2(dy, dx) * 180) / Math.PI))
  }

  const rightAnglePath = useMemo(() => {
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

  const dragLabelPos = useMemo(() => {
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
      return "The dual QP projects the frontier gradient orthogonally onto the joint polar cone, and the green Lyapunov restoring barrier shifts it inward so multi-step curvature stays inside the curved zero-forgetting boundary."
    }

    if (method === "edge") {
      if (norm(sim.gPerp) < 0.08) {
        return "Without a restoring barrier (η_null = 0), directly opposing anchor half-planes collapse the step at the origin with zero margin against curvature drift."
      }
      return "Boundary-only projection (positive-loss GEM, η_null = 0) follows the straight dashed tangent ray. Because true anchor sublevel sets curve inward under smooth loss curvature, repeated steps slip into the amber drift region."
    }

    if (sim.hasForgetting) {
      return "Sequential pairwise surgery (PCGrad) corrects one anchor half-plane at a time. Fixing a later anchor can push the gradient back across an earlier anchor boundary into the coral forgetting region."
    }
    return "On a single-anchor conflict, sequential PCGrad matches the straight tangent boundary, but without a restoring barrier repeated steps still accumulate second-order curvature drift."
  }, [method, sim.gPerp, sim.hasForgetting, sim.rawViolatesCount])

  const activeColor =
    method === "solver"
      ? "#0071e3"
      : method === "edge"
        ? "#d97706"
        : sim.hasForgetting
          ? "#d93829"
          : "#d97706"

  const activeMarkerId =
    method === "solver"
      ? "url(#cone-blue)"
      : method === "edge"
        ? "url(#cone-amber)"
        : sim.hasForgetting
          ? "url(#cone-coral)"
          : "url(#cone-amber)"

  const activeVecLen = norm(sim.activeVec)
  const rawOutsideCone = Math.hypot(sim.gPos[0] - sim.gPerp[0], sim.gPos[1] - sim.gPerp[1]) > 0.04
  const showPcGhost =
    method === "solver" &&
    Math.hypot(sim.gPc[0] - sim.gSolver[0], sim.gPc[1] - sim.gSolver[1]) > 0.14 &&
    norm(sim.gPc) > 0.08 &&
    sim.skillTelemetry.some((s) => dot(s.normal, sim.gPc) < -0.01)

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
        {/* Clean Top Control Bar */}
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
          {/* Left: Interactive 2D Polar-Cone Canvas (clean external legend + touch-safe drag) */}
          <div className="flex flex-col justify-between gap-3 rounded-[24px] bg-[var(--page)] p-4 sm:p-5 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-4 px-1 text-[12px] font-medium text-[var(--ink2)]">
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block size-2.5 rounded-full bg-[var(--blue)] opacity-75" />
                Safe polar cone
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block size-2.5 rounded-full bg-[#f59e0b] opacity-80" />
                Curvature drift sliver
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block size-2.5 rounded-full bg-[var(--coral)] opacity-65" />
                Anchor violation
              </span>
              <span className="inline-flex items-center gap-1.5">
                <i className="inline-block h-[2.5px] w-3.5 rounded-full bg-[#00825a]" />
                Lyapunov barrier
              </span>
            </div>

            <svg
              ref={svgRef}
              viewBox={`0 0 ${W} ${H}`}
              width={W}
              height={H}
              role="img"
              aria-label="2D polar-cone dual-QP projection geometry comparing SOLVER, boundary-only projection, and sequential PCGrad"
              className="block h-auto w-full select-none"
              style={{ cursor: dragging ? "grabbing" : "default" }}
              onPointerMove={(e) => {
                if (!dragging) return
                updateAngleFromPointer(e.clientX, e.clientY)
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

              {/* Layer 1: Straight tangent cone (amber curvature-drift sliver) */}
              <path d={geometry.tangentConePath} fill="#f59e0b" fillOpacity="0.14" />

              {/* Layer 2: True curved zero-forgetting safe polar cone */}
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
                  {rightAnglePath ? (
                    <path
                      d={rightAnglePath}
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
                    stroke={activeColor}
                    strokeWidth="3.4"
                    strokeLinecap="round"
                    markerEnd={activeMarkerId}
                  />
                  {sim.stepDots.map(([dx, dy], idx) => (
                    <circle
                      key={idx}
                      cx={dx}
                      cy={dy}
                      r="3"
                      fill="#ffffff"
                      stroke={activeColor}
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
                    stroke={activeColor}
                    strokeWidth="2"
                    strokeDasharray="3 2"
                  />
                  <text
                    x={ox + 16}
                    y={oy + 22}
                    fontSize="10.5"
                    fontWeight="600"
                    fill={activeColor}
                    stroke="#ffffff"
                    strokeWidth="3"
                    paintOrder="stroke"
                  >
                    Clamped at apex (0 margin)
                  </text>
                </g>
              )}

              {/* Draggable frontier gradient handle (touch-none scoped to handle only so page scrolls freely) */}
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
                  svgRef.current?.setPointerCapture(e.pointerId)
                  setDragging(true)
                  updateAngleFromPointer(e.clientX, e.clientY)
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
                x={dragLabelPos.x}
                y={dragLabelPos.y}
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

            {/* Accessible Angle Slider for effortless mobile touch & keyboard scrubbing */}
            <div className="flex items-center gap-3 border-t border-[var(--fill)] pt-3">
              <label
                htmlFor="cone-angle-slider"
                className="shrink-0 text-[12.5px] font-medium text-[var(--ink2)]"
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
          </div>

          {/* Right: Unified Clean Inspector Panel (No nested 4-box Bento clutter) */}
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
