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

const CONE_CONFIGS: Record<ConeMode, ConeConfig> = {
  wide: {
    mode: "wide",
    upperDeg: 82,
    lowerDeg: 14,
    eta: 0.44,
    kappa: 0.085,
    skills: [
      { id: "a", short: "Skill A", name: "Seat Moka Pot", normalDeg: -8, normal: unit(-8) },
      { id: "b", short: "Skill B", name: "Close Microwave", normalDeg: 104, normal: unit(104) },
    ],
  },
  narrow: {
    mode: "narrow",
    upperDeg: 62,
    lowerDeg: 30,
    eta: 0.62,
    kappa: 0.055,
    skills: [
      { id: "a", short: "Skill A", name: "Seat Moka Pot", normalDeg: -28, normal: unit(-28) },
      { id: "b", short: "Skill B", name: "Close Microwave", normalDeg: 120, normal: unit(120) },
      { id: "c", short: "Skill C", name: "Handover Block", normalDeg: 46, normal: unit(46) },
    ],
  },
}

/**
 * Exact M x M cyclic coordinate descent dual-QP projection onto the joint polar cone:
 * finds the closest vector gPerp to gPos satisfying <a_m, gPerp> >= 0 for all mastered skills m.
 */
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

/**
 * Sequential pairwise projection (Yu et al., 2020 PCGrad):
 * fixing a conflict against one skill wall can push the vector across another skill's boundary.
 */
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
  { id: "single", label: "Single-skill clash", coneMode: "wide", angleDeg: -28 },
  { id: "dual", label: "Dual-skill clash", coneMode: "wide", angleDeg: -138 },
  { id: "narrow3", label: "3-skill narrow cone", coneMode: "narrow", angleDeg: -135 },
  { id: "aligned", label: "Already aligned", coneMode: "wide", angleDeg: 48 },
]

const METHODS: Array<{ id: UpdateMethod; label: string; shortLabel: string }> = [
  { id: "solver", label: "SOLVER (Cushion)", shortLabel: "SOLVER" },
  { id: "edge", label: "Edge Only", shortLabel: "Edge Only" },
  { id: "pcgrad", label: "Pairwise PCGrad", shortLabel: "PCGrad" },
]

export function PolarConeSandboxSection() {
  const [coneMode, setConeMode] = useState<ConeMode>("wide")
  const [method, setMethod] = useState<UpdateMethod>("solver")
  const [angleDeg, setAngleDeg] = useState<number>(-28)
  const [dragging, setDragging] = useState<boolean>(false)
  const svgRef = useRef<SVGSVGElement>(null)

  const W = 600
  const H = 450
  const ox = 224
  const oy = 262
  const scale = 142
  const rCone = 184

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
    }
  }, [angleDeg, config, method])

  // Build SVG geometry paths for sectors and true curved safe cone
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
      const x = s * uLower[0] + shift * aLower[0]
      const y = s * uLower[1] + shift * aLower[1]
      lowerCurvePts.push([px(x), py(y)])
    }

    const upperCurvePts: Array<[number, number]> = []
    for (let i = 0; i <= samples; i += 1) {
      const s = (i / samples) * sMax
      const shift = curveFactor * s * s
      const x = s * uUpper[0] + shift * aUpper[0]
      const y = s * uUpper[1] + shift * aUpper[1]
      upperCurvePts.push([px(x), py(y)])
    }

    const lowerEnd = lowerCurvePts[lowerCurvePts.length - 1]
    const upperEnd = upperCurvePts[upperCurvePts.length - 1]
    const endDegLower = Math.atan2(oy - lowerEnd[1], lowerEnd[0] - ox)
    const endDegUpper = Math.atan2(oy - upperEnd[1], upperEnd[0] - ox)
    const outerRadius = Math.hypot(lowerEnd[0] - ox, oy - lowerEnd[1])

    const capPts: Array<[number, number]> = []
    const capSteps = 10
    for (let i = 1; i < capSteps; i += 1) {
      const a = endDegLower + (i / capSteps) * (endDegUpper - endDegLower)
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
        ox + Math.cos(rad(config.upperDeg + 48)) * 126,
        oy - Math.sin(rad(config.upperDeg + 48)) * 126,
      ] as [number, number],
      forgetsBLabel: [
        ox + Math.cos(rad(config.lowerDeg - 68)) * 132,
        oy - Math.sin(rad(config.lowerDeg - 68)) * 132,
      ] as [number, number],
      coneLabel: [
        ox + Math.cos(rad(midDeg)) * (config.mode === "narrow" ? 198 : 132),
        oy - Math.sin(rad(midDeg)) * (config.mode === "narrow" ? 198 : 132),
      ] as [number, number],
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
    const deg = Math.round((Math.atan2(dy, dx) * 180) / Math.PI)
    setAngleDeg(deg)
  }

  // Orthogonal right-angle corner marker at gPerp when projecting onto a boundary wall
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

  // Radial non-overlapping label position for draggable coral handle
  const dragLabelPos = useMemo(() => {
    const r = scale + 28
    const lx = ox + sim.gPos[0] * r
    const ly = oy - sim.gPos[1] * r
    return {
      x: Math.max(76, Math.min(W - 76, lx)),
      y: Math.max(48, Math.min(H - 18, ly)),
    }
  }, [sim.gPos])

  // Plain-English dynamic insight
  const insight = useMemo(() => {
    if (sim.rawViolatesCount === 0) {
      return method === "solver"
        ? "This new-skill update already points inside the shared safe cone. SOLVER lets it pass through cleanly while adding a light inward cushion to preserve margin across steps."
        : "Because this update already aligns with every mastered skill, no wall correction is needed—all methods behave similarly here."
    }

    if (method === "solver") {
      if (norm(sim.gPerp) < 0.08) {
        return "The raw pull directly opposes all mastered skills. SOLVER clamps conflict at the cone apex and applies the green inward cushion, protecting every prior skill without zero-gradient stall."
      }
      return "SOLVER projects the raw pull at a clean 90° angle onto the joint safe cone, then lifts it inward with the green cushion—keeping all five optimization steps strictly inside the curved blue boundary."
    }

    if (method === "edge") {
      if (norm(sim.gPerp) < 0.08) {
        return "Without an inward cushion, opposing skill walls collapse the update to the origin—leaving zero safety margin to counter drift."
      }
      return "Edge-only projection (like positive-loss GEM) rides the straight dashed tangent ray. Because true skill boundaries curve inward under loss curvature, the multi-step trail slips into the amber drift sliver."
    }

    if (sim.hasForgetting) {
      return "Sequential pairwise surgery (PCGrad) projects onto one skill wall at a time. Fixing the second wall pushes the arrow back across an earlier wall—landing straight inside the coral forgetting zone."
    }
    return "On this single-wall clash, pairwise PCGrad matches the straight tangent boundary—but without an inward cushion, repeated steps still drift across the curved skill boundary."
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
    norm(sim.gPc) > 0.08

  return (
    <section id="cone" className="sec bg-[var(--page)]">
      <div className="wrap-copy text-center">
        <p className="eyebrow rv">Polar-cone consolidation</p>
        <h2 className="hx rv">
          Steer the update.{" "}
          <br />
          Protect every skill.
        </h2>
        <p className="lede rv mt-8 sm:mt-10">
          Learning a new skill inside one shared LoRA often pulls against skills the robot already
          mastered.{" "}
          <b>
            SOLVER steers every update into their shared safe cone—and cushions it inward so
            multi-step drift never erodes prior skills.
          </b>
        </p>
      </div>

      <div className="wrap-mid rv mt-14 sm:mt-18">
        <div className="overflow-hidden rounded-[28px] bg-[var(--band)] p-4 sm:p-7 lg:p-9">
          {/* Top Control Bar: Method Switcher + 4 Scenario Presets */}
          <div className="mb-6 flex flex-col items-center justify-between gap-3 border-b border-[var(--hair)]/70 pb-5 xl:flex-row">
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
              aria-label="Choose skill-conflict scenario"
            >
              {PRESETS.map((preset) => {
                const selected =
                  coneMode === preset.coneMode && Math.abs(angleDeg - preset.angleDeg) <= 2
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => {
                      setConeMode(preset.coneMode)
                      setAngleDeg(preset.angleDeg)
                    }}
                    className="rounded-full border-0 px-3.5 py-2 text-xs font-medium transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97]"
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

          <div className="grid grid-cols-1 items-center gap-6 lg:grid-cols-12 lg:gap-8">
            {/* Left: Full 360° Interactive Polar-Cone Stage */}
            <div className="rounded-[22px] bg-[var(--page)] p-3 shadow-[0_6px_24px_rgba(0,0,0,0.04)] sm:p-4 lg:col-span-7">
              <svg
                ref={svgRef}
                viewBox={`0 0 ${W} ${H}`}
                width={W}
                height={H}
                role="slider"
                tabIndex={0}
                aria-label="Drag new-skill pull direction around 360 degrees"
                aria-valuemin={-180}
                aria-valuemax={180}
                aria-valuenow={angleDeg}
                aria-valuetext={`${angleDeg} degrees; ${
                  sim.hasForgetting
                    ? "violates a mastered skill"
                    : sim.hasDrift
                      ? "boundary drift risk"
                      : "all mastered skills protected"
                }`}
                className="block h-auto w-full touch-none select-none rounded-[16px] focus-visible:outline-2 focus-visible:outline-[var(--blue)]"
                style={{ cursor: dragging ? "grabbing" : "grab" }}
                onPointerDown={(e) => {
                  e.currentTarget.setPointerCapture(e.pointerId)
                  setDragging(true)
                  updateAngleFromPointer(e.clientX, e.clientY)
                }}
                onPointerMove={(e) => {
                  if (!dragging) return
                  updateAngleFromPointer(e.clientX, e.clientY)
                }}
                onPointerUp={() => setDragging(false)}
                onPointerCancel={() => setDragging(false)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowRight" || e.key === "ArrowUp") {
                    e.preventDefault()
                    setAngleDeg((prev) => {
                      const next = prev + 5
                      return next > 180 ? next - 360 : next
                    })
                  } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
                    e.preventDefault()
                    setAngleDeg((prev) => {
                      const next = prev - 5
                      return next < -180 ? next + 360 : next
                    })
                  }
                }}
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

                {/* Top-left compact visual key */}
                <g transform="translate(14, 14)">
                  <rect
                    x="0"
                    y="0"
                    width="304"
                    height="26"
                    rx="13"
                    fill="#f5f5f7"
                    fillOpacity="0.95"
                  />
                  <circle cx="15" cy="13" r="4.5" fill="#0071e3" fillOpacity="0.7" />
                  <text x="25" y="16.5" fontSize="10.5" fontWeight="500" fill="#1d1d1f">
                    Safe cone
                  </text>
                  <circle cx="96" cy="13" r="4.5" fill="#f59e0b" fillOpacity="0.8" />
                  <text x="106" y="16.5" fontSize="10.5" fontWeight="500" fill="#1d1d1f">
                    Multi-step drift
                  </text>
                  <circle cx="206" cy="13" r="4.5" fill="#d93829" fillOpacity="0.6" />
                  <text x="216" y="16.5" fontSize="10.5" fontWeight="500" fill="#1d1d1f">
                    Skill forgetting
                  </text>
                </g>

                {/* Subtle polar instrument rings & crosshair */}
                <line x1={ox - 178} y1={oy} x2={ox + 210} y2={oy} stroke="#f0f0f3" strokeWidth="1" />
                <line x1={ox} y1={oy - 205} x2={ox} y2={oy + 172} stroke="#f0f0f3" strokeWidth="1" />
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

                {/* Forbidden skill half-plane shadows */}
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
                  Forgets Skill A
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
                  Forgets Skill B
                </text>

                {/* Layer 1: Straight tangent cone (amber curvature-drift crescent shows around curved safe cone) */}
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

                {/* Skill boundary labels */}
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
                  Skill A wall · Seat Moka Pot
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
                  Skill B wall · Close Microwave
                </text>

                {/* Safe Cone interior title */}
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
                  {coneMode === "narrow" ? "3-Skill Safe Cone" : "Safe Polar Cone"}
                </text>

                {/* 90-degree projection guide & right-angle square */}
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
                  <g opacity="0.42">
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

                {/* SOLVER green inward cushion step */}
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

                {/* Active update vector + 5-step multi-step progression dots */}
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
                    {[0.24, 0.44, 0.64, 0.82].map((t) => (
                      <circle
                        key={t}
                        cx={px(sim.activeVec[0] * t)}
                        cy={py(sim.activeVec[1] * t)}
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
                      Stalled at apex (0 margin)
                    </text>
                  </g>
                )}

                {/* Draggable raw new-skill pull */}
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
                <circle
                  cx={px(sim.gPos[0])}
                  cy={py(sim.gPos[1])}
                  r="16"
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
                  Drag: New-skill pull
                </text>

                {/* Policy origin node */}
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
            </div>

            {/* Right: Human-Centric Skill Health & Plain-English Inspector */}
            <div className="flex flex-col gap-4 lg:col-span-5">
              {/* Mastered Core Skills Health Card */}
              <div className="rounded-[20px] bg-[var(--page)] p-4 sm:p-5">
                <div className="mb-3.5 flex items-center justify-between gap-2">
                  <span className="text-[13px] font-semibold text-[var(--ink)]">
                    Mastered Core Skills
                  </span>
                  <span
                    className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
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
                      ? "Skill conflict!"
                      : sim.hasDrift
                        ? "Boundary drift risk"
                        : "All skills protected"}
                  </span>
                </div>

                <div className="flex flex-col gap-3.5">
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
                        <div className="flex items-baseline justify-between gap-2 text-xs">
                          <span className="font-medium text-[var(--ink)]">
                            {skill.short} · {skill.name}
                          </span>
                          <span
                            className="shrink-0 font-semibold"
                            style={{ color: barColor }}
                          >
                            {statusLabel}
                          </span>
                        </div>

                        {/* Centered bidirectional safety meter */}
                        <div
                          className="relative grid h-2 w-full grid-cols-2 overflow-hidden rounded-full bg-[var(--band)]"
                          aria-hidden="true"
                        >
                          {/* Negative half (right-aligned, grows left) */}
                          <div className="flex justify-end overflow-hidden border-r border-[var(--hair)]">
                            <div
                              className="h-full w-full origin-right rounded-l-full"
                              style={{
                                backgroundColor: barColor,
                                transform: `scaleX(${score < 0 ? Math.min(1, Math.abs(score)) : 0})`,
                                transition: dragging
                                  ? "none"
                                  : "transform 180ms var(--ease-out)",
                              }}
                            />
                          </div>
                          {/* Positive half (left-aligned, grows right) */}
                          <div className="flex justify-start overflow-hidden">
                            <div
                              className="h-full w-full origin-left rounded-r-full"
                              style={{
                                backgroundColor: barColor,
                                transform: `scaleX(${score > 0 ? Math.max(0.08, Math.min(1, score)) : 0})`,
                                transition: dragging
                                  ? "none"
                                  : "transform 180ms var(--ease-out)",
                              }}
                            />
                          </div>
                        </div>
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Two Compact Telemetry Cards */}
              <div className="grid grid-cols-2 gap-3">
                <div className="rounded-[18px] bg-[var(--page)] p-4">
                  <span className="text-[11px] font-medium text-[var(--ink2)]">
                    New-Skill Progress
                  </span>
                  <div className="tabular-nums mt-1 font-[family-name:var(--display)] text-[22px] leading-tight font-semibold text-[var(--ink)]">
                    {sim.progressPct > 0 ? `${sim.progressPct}%` : "Safe Hold"}
                  </div>
                  <span className="text-[11px] text-[var(--ink2)]">
                    {sim.progressPct > 0
                      ? "Forward pull preserved"
                      : "Holds cone under opposition"}
                  </span>
                </div>

                <div className="rounded-[18px] bg-[var(--page)] p-4">
                  <span className="text-[11px] font-medium text-[var(--ink2)]">
                    Solver Overhead
                  </span>
                  <div className="tabular-nums mt-1 font-[family-name:var(--display)] text-[22px] leading-tight font-semibold text-[var(--blue)]">
                    &lt; 0.1 ms
                  </div>
                  <span className="text-[11px] text-[var(--ink2)]">
                    1.0× standalone LoRA
                  </span>
                </div>
              </div>

              {/* Dynamic Plain-English Takeaway Card (Zero Equations) */}
              <div className="rounded-[20px] bg-[var(--page)] p-4 text-[13.5px] leading-[1.52] text-[var(--ink2)] sm:px-5">
                <p className="m-0 text-[var(--ink)]">{insight}</p>
                <a
                  href={PAPER_META.pdfUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="mt-2.5 inline-flex items-center gap-1 text-xs font-medium text-[var(--blue)] no-underline hover:underline"
                >
                  <span>See formal analysis in Paper §3.3</span>
                  <span aria-hidden="true">›</span>
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
