import { useRef, useState } from "react"
import { HEADLINE_SUMMARY_ROWS, PAPER_META } from "@/data/solverData"

type SeriesKey = "groot4" | "libero3" | "libero10" | "robotwin"

interface ScrubPoint {
  gen: string
  solver: number
  sd?: number
  baseline: number
  baseline2?: number
}

interface ScrubSuite {
  id: SeriesKey
  label: string
  shortLabel: string
  subtitle: string
  base: number
  baseLabel: string
  baselineName: string
  baseline2Name?: string
  yMin: number
  yMax: number
  yTicks: number[]
  fnNum: string
  fnHref: string
  points: ScrubPoint[]
  caption: string
}

interface ScalingScrubberSectionProps {
  onOpenArchive: () => void
}

const SCRUB_SUITES: Record<SeriesKey, ScrubSuite> = {
  groot4: {
    id: "groot4",
    label: "GR00T-3B (4-Gen)",
    shortLabel: "GR00T-3B",
    subtitle:
      "Target-4 LIBERO-10 unseen success rate across 4 generations (3-seed mean ± SD, 240 eps/gen)",
    base: 61.25,
    baseLabel: "Base GR00T-3B (61.3%)",
    baselineName: "ReST+PCGrad (3-seed)",
    baseline2Name: "ReST (3-seed)",
    yMin: 40,
    yMax: 82,
    yTicks: [45, 55, 65, 75],
    fnNum: "1",
    fnHref: "#fn1",
    points: [
      { gen: "Base", solver: 61.25, sd: 0, baseline: 61.25, baseline2: 61.25 },
      { gen: "Gen 1", solver: 69.17, sd: 4.73, baseline: 72.5, baseline2: 71.25 },
      { gen: "Gen 2", solver: 70.83, sd: 3.15, baseline: 64.58, baseline2: 65.0 },
      { gen: "Gen 3", solver: 71.25, sd: 1.25, baseline: 57.08, baseline2: 55.0 },
      { gen: "Gen 4", solver: 73.33, sd: 3.82, baseline: 52.5, baseline2: 44.58 },
    ],
    caption:
      "Evaluated across 240 paired unseen episodes per generation (3 seeds). SOLVER climbs monotonically across all four rounds (+12.1 pp), whereas ReST and ReST+PCGrad regress after Gen 1.",
  },
  libero3: {
    id: "libero3",
    label: "π0.5 (3-Task LIBERO)",
    shortLabel: "π0.5 3-Task",
    subtitle: "3-seed micro success rate on 3-Task LIBERO (N = 80/seed, 240 total episodes)",
    base: 21.25,
    baseLabel: "Base π0.5 (21.3%)",
    baselineName: "SimpleVLA-RL (3-seed)",
    baseline2Name: "ReST (3-seed)",
    yMin: 15,
    yMax: 74,
    yTicks: [20, 35, 50, 65],
    fnNum: "2",
    fnHref: "#fn2",
    points: [
      { gen: "Base", solver: 21.25, sd: 0, baseline: 21.25, baseline2: 21.25 },
      { gen: "Gen 1", solver: 53.75, sd: 6.96, baseline: 52.92, baseline2: 37.92 },
      { gen: "Gen 2", solver: 63.75, sd: 5.45, baseline: 31.67, baseline2: 41.67 },
    ],
    caption:
      "Three-seed SOLVER reaches 63.8% ± 5.5% (+42.5 pp over Base), whereas outcome-broadcast SimpleVLA-RL collapses in Gen 2 with 68.6% paired base forgetting.",
  },
  libero10: {
    id: "libero10",
    label: "π0.5 (10-Task LIBERO)",
    shortLabel: "π0.5 10-Task",
    subtitle:
      "3-seed generalist micro SR across 5 LIBERO-90, 4 Goal-OOD, and 1 Spatial-OOD tasks (660 eps)",
    base: 25.91,
    baseLabel: "Base π0.5 (25.9%)",
    baselineName: "SimpleVLA-RL (3-seed)",
    baseline2Name: "ReST+PCGrad (3-seed)",
    yMin: 20,
    yMax: 54,
    yTicks: [25, 35, 45],
    fnNum: "2",
    fnHref: "#fn2",
    points: [
      { gen: "Base", solver: 25.91, sd: 0, baseline: 25.91, baseline2: 25.91 },
      { gen: "Gen 1", solver: 40.76, sd: 0.26, baseline: 46.06, baseline2: 39.09 },
      { gen: "Gen 2", solver: 46.21, sd: 2.05, baseline: 43.79, baseline2: 41.67 },
    ],
    caption:
      "Across 660 paired unseen episodes, SOLVER climbs monotonically on 3/3 seeds and holds Core Task 38 at 69.2% ± 3.8%, compared to 31.7% ± 27.4% under SimpleVLA-RL.",
  },
  robotwin: {
    id: "robotwin",
    label: "14-DoF RoboTwin 2.0",
    shortLabel: "RoboTwin 2.0",
    subtitle:
      "3.3B π0.5-RT bimanual SAPIEN 3.0 progression across 5 tasks (Seed-1 paired CRN, N = 70)",
    base: 27.14,
    baseLabel: "Base π0.5-RT (27.1%)",
    baselineName: "SimpleVLA-RL (S1)",
    baseline2Name: "ReST+PCGrad (S1)",
    yMin: 22,
    yMax: 46,
    yTicks: [25, 30, 35, 40],
    fnNum: "3",
    fnHref: "#fn3",
    points: [
      { gen: "Base", solver: 27.14, baseline: 27.14, baseline2: 27.14 },
      { gen: "Gen 1", solver: 28.57, baseline: 34.29, baseline2: 31.43 },
      { gen: "Gen 2", solver: 40.0, baseline: 38.57, baseline2: 30.0 },
    ],
    caption:
      "SOLVER leads Seed-1 at 40.0% (+12.9 pp over Base, vs. 38.6% SimpleVLA-RL) and climbs monotonically on 3/3 seeds (210 episodes) to 36.7% ± 3.0% (+9.5 pp, p = 0.0029).",
  },
}

const SUITE_ORDER: SeriesKey[] = ["groot4", "libero3", "libero10", "robotwin"]

const ABLATION_3SEED = [
  { label: "Full SOLVER", value: 63.75, text: "63.8% ± 5.5%", tone: "solver" as const },
  {
    label: "w/o Failure Repulsion (w_neg = 0)",
    value: 52.08,
    text: "52.1% ± 5.1%",
    tone: "ref" as const,
  },
]

const ABLATION_SEED1 = [
  { label: "Full SOLVER (S1)", value: 66.25, text: "66.3%", tone: "solver" as const },
  {
    label: "w/o Failure Repulsion (S1 ref.)",
    value: 55.0,
    text: "55.0%",
    tone: "ref" as const,
  },
  { label: "w/o Competence Gate (S1)", value: 53.75, text: "53.8%", tone: "muted" as const },
  { label: "w/o Causal Prefix Guard (S1)", value: 53.75, text: "53.8%", tone: "muted" as const },
  { label: "w/o Polar-Cone QP (S1)", value: 50.0, text: "50.0%", tone: "drop" as const },
  { label: "Archive-Only Control (S1)", value: 43.75, text: "43.8%", tone: "muted" as const },
]

export function ScalingScrubberSection({ onOpenArchive }: ScalingScrubberSectionProps) {
  const [seriesKey, setSeriesKey] = useState<SeriesKey>("groot4")
  const [activeIdx, setActiveIdx] = useState<number>(4)
  const containerRef = useRef<HTMLDivElement>(null)
  const isDraggingRef = useRef(false)

  const suite = SCRUB_SUITES[seriesKey]
  const clampedIdx = Math.min(activeIdx, suite.points.length - 1)
  const point = suite.points[clampedIdx]

  const W = 980
  const H = 330
  const padL = 52
  const padR = 24
  const padT = 26
  const padB = 36
  const plotW = W - padL - padR
  const plotH = H - padT - padB

  const xFor = (i: number) =>
    padL + (i / Math.max(1, suite.points.length - 1)) * plotW
  const yFor = (val: number) =>
    padT + (1 - (val - suite.yMin) / (suite.yMax - suite.yMin)) * plotH

  function scrubToClientX(clientX: number) {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const relX = ((clientX - rect.left) / rect.width) * W
    const frac = Math.max(0, Math.min(1, (relX - padL) / plotW))
    const nearest = Math.round(frac * (suite.points.length - 1))
    setActiveIdx(nearest)
  }

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    isDraggingRef.current = true
    e.currentTarget.setPointerCapture(e.pointerId)
    scrubToClientX(e.clientX)
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDraggingRef.current) return
    scrubToClientX(e.clientX)
  }

  function handlePointerUp(e: React.PointerEvent<HTMLDivElement>) {
    if (!isDraggingRef.current) return
    isDraggingRef.current = false
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId)
    }
  }

  const solverPath = suite.points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(p.solver).toFixed(1)}`)
    .join(" ")

  const base1Path = suite.points
    .map((p, i) => `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(p.baseline).toFixed(1)}`)
    .join(" ")

  const base2Path = suite.points
    .map((p, i) =>
      p.baseline2 !== undefined
        ? `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(p.baseline2).toFixed(1)}`
        : ""
    )
    .join(" ")

  const hasSd = suite.points.some((p) => (p.sd ?? 0) > 0)
  const ribbonPath = hasSd
    ? [
        ...suite.points.map(
          (p, i) =>
            `${i === 0 ? "M" : "L"} ${xFor(i).toFixed(1)} ${yFor(p.solver + (p.sd ?? 0)).toFixed(1)}`
        ),
        ...suite.points
          .map(
            (p, i) =>
              `L ${xFor(i).toFixed(1)} ${yFor(p.solver - (p.sd ?? 0)).toFixed(1)}`
          )
          .reverse(),
        "Z",
      ].join(" ")
    : ""

  const dotX = xFor(clampedIdx)
  const dotY = yFor(point.solver)
  const deltaBase = point.solver - suite.base

  return (
    <section id="results" className="sec bg-[var(--page)]">
      {/* Section Header */}
      <div className="wrap-copy text-center">
        <p className="eyebrow rv">Empirical results</p>
        <h2 className="hx rv">
          Monotonic scaling{" "}
          <br />
          across backbones
        </h2>
        <p className="lede rv mt-7 sm:mt-9">
          Across 450M to 3.3B policies and 7-, 12-, and 14-DoF embodiments,{" "}
          <b>SOLVER sustains monotonic multi-generation gains while curbing paired skill forgetting.</b>
        </p>
      </div>

      {/* 4A: Interactive Multi-Generation Progression Chart */}
      <div className="wrap-mid mt-14 sm:mt-20">
        <figure className="rv m-0 rounded-[24px] border border-[var(--hair)] bg-[var(--page)] p-5 sm:p-8">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-end">
            <div className="flex flex-col gap-1">
              <h3 className="m-0 font-[family-name:var(--display)] text-[22px] leading-[1.16] font-semibold tracking-[-0.012em] text-[var(--ink)] sm:text-[28px]">
                Unseen success rate across generations
              </h3>
              <p className="m-0 text-[14.5px] text-[var(--ink2)] sm:text-[15.5px]">
                {suite.subtitle}
              </p>
            </div>

            <div
              className="sm-seg flex-wrap justify-center self-start rounded-[20px] sm:flex-nowrap sm:rounded-full lg:self-auto"
              role="group"
              aria-label="Choose evaluation suite"
            >
              {SUITE_ORDER.map((key) => {
                const s = SCRUB_SUITES[key]
                const pressed = seriesKey === key
                return (
                  <button
                    key={key}
                    type="button"
                    className="sm-seg-btn"
                    aria-pressed={pressed}
                    onClick={() => {
                      setSeriesKey(key)
                      setActiveIdx(SCRUB_SUITES[key].points.length - 1)
                    }}
                  >
                    <i
                      aria-hidden="true"
                      className="inline-block h-[4px] w-[10px] rounded-full"
                      style={{
                        backgroundColor: pressed ? "var(--blue)" : "var(--blue-50)",
                      }}
                    />
                    <span>{s.shortLabel}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Stable Tabular Readout + Explicit 3-Series Legend */}
          <div className="mt-6 flex flex-col gap-3.5 border-y border-[var(--fill)] py-4">
            <div
              aria-live="polite"
              className="flex flex-wrap items-baseline gap-x-8 gap-y-2.5"
            >
              <div>
                <span className="block text-[11.5px] font-medium text-[var(--ink2)]">
                  SOLVER ({point.gen})
                </span>
                <strong className="tabular-nums font-[family-name:var(--display)] text-[22px] leading-[1.15] font-semibold text-[var(--blue)] sm:text-[26px]">
                  {point.solver.toFixed(2)}%
                </strong>
                {point.sd ? (
                  <span className="tabular-nums ml-1.5 text-[13px] text-[var(--ink2)]">
                    ± {point.sd.toFixed(2)}%
                  </span>
                ) : null}
                <span className="tabular-nums ml-2 text-[12.5px] font-medium text-[var(--ink)]">
                  ({deltaBase >= 0 ? "+" : "−"}
                  {Math.abs(deltaBase).toFixed(1)} pp vs. Base)
                </span>
              </div>

              <div>
                <span className="block text-[11.5px] font-medium text-[var(--ink2)]">
                  {suite.baselineName}
                </span>
                <span className="tabular-nums font-[family-name:var(--display)] text-[18px] font-semibold text-[var(--ink)]">
                  {point.baseline.toFixed(2)}%
                </span>
              </div>

              {suite.baseline2Name && point.baseline2 !== undefined ? (
                <div>
                  <span className="block text-[11.5px] font-medium text-[var(--ink2)]">
                    {suite.baseline2Name}
                  </span>
                  <span className="tabular-nums font-[family-name:var(--display)] text-[18px] font-semibold text-[var(--ink2)]">
                    {point.baseline2.toFixed(2)}%
                  </span>
                </div>
              ) : null}
            </div>

            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[12px] text-[var(--ink2)]">
              <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)]">
                <span
                  aria-hidden="true"
                  className="inline-block h-[3px] w-4 rounded-full bg-[#0071e3]"
                />
                SOLVER{hasSd ? " (±1 SD)" : ""}
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block h-[2.5px] w-4 rounded-full bg-[#80b8f1]"
                />
                {suite.baselineName}
              </span>
              {suite.baseline2Name ? (
                <span className="inline-flex items-center gap-1.5">
                  <span
                    aria-hidden="true"
                    className="inline-block w-4 border-t-2 border-dashed border-[#aeaeb2]"
                  />
                  {suite.baseline2Name}
                </span>
              ) : null}
              <span className="inline-flex items-center gap-1.5">
                <span
                  aria-hidden="true"
                  className="inline-block w-4 border-t-[1.5px] border-dashed border-[#6e6e73]"
                />
                Base
              </span>
            </div>
          </div>

          {/* Click / Drag / Keyboard Interactive SVG */}
          <div
            ref={containerRef}
            role="slider"
            tabIndex={0}
            aria-label={`Inspect generation checkpoint on ${suite.label}`}
            aria-valuemin={0}
            aria-valuemax={suite.points.length - 1}
            aria-valuenow={clampedIdx}
            aria-valuetext={`${point.gen}: SOLVER ${point.solver.toFixed(2)}%, ${suite.baselineName} ${point.baseline.toFixed(2)}%`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault()
                setActiveIdx((i) => Math.min(suite.points.length - 1, i + 1))
              } else if (e.key === "ArrowLeft") {
                e.preventDefault()
                setActiveIdx((i) => Math.max(0, i - 1))
              } else if (e.key === "Home") {
                e.preventDefault()
                setActiveIdx(0)
              } else if (e.key === "End") {
                e.preventDefault()
                setActiveIdx(suite.points.length - 1)
              }
            }}
            className="relative mt-4 cursor-pointer touch-pan-y select-none rounded-[12px]"
          >
            <svg
              viewBox={`0 0 ${W} ${H}`}
              width={W}
              height={H}
              role="img"
              aria-label={`${suite.label} unseen success rate progression chart`}
              className="block h-auto w-full overflow-visible"
            >
              {suite.yTicks.map((tick) => {
                const y = yFor(tick)
                return (
                  <g key={tick}>
                    <line
                      x1={padL}
                      y1={y}
                      x2={W - padR}
                      y2={y}
                      stroke="#d2d2d7"
                      strokeWidth="1"
                      strokeDasharray="1 3"
                    />
                    <text
                      x={padL - 12}
                      y={y + 4}
                      textAnchor="end"
                      fontSize="12"
                      fill="#6e6e73"
                      className="tabular-nums"
                    >
                      {tick}%
                    </text>
                  </g>
                )
              })}

              <line
                x1={padL}
                y1={padT + plotH}
                x2={W - padR}
                y2={padT + plotH}
                stroke="#d2d2d7"
                strokeWidth="1"
              />

              {/* Base policy dashed line */}
              <line
                x1={padL}
                y1={yFor(suite.base)}
                x2={W - padR}
                y2={yFor(suite.base)}
                stroke="#6e6e73"
                strokeWidth="1.5"
                strokeDasharray="4 4"
              />
              <text
                x={padL + 6}
                y={yFor(suite.base) - 8}
                fontSize="12.5"
                fontWeight="600"
                fill="#6e6e73"
                stroke="#ffffff"
                strokeWidth="5"
                paintOrder="stroke"
              >
                {suite.baseLabel}
              </text>

              {/* SOLVER ±1 SD ribbon */}
              {ribbonPath ? <path d={ribbonPath} fill="#0071e3" opacity="0.11" /> : null}

              {/* Secondary baseline curve */}
              {base2Path ? (
                <path
                  d={base2Path}
                  fill="none"
                  stroke="#aeaeb2"
                  strokeWidth="2"
                  strokeDasharray="5 4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ) : null}

              {/* Primary baseline curve */}
              <path
                d={base1Path}
                fill="none"
                stroke="#80b8f1"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* SOLVER primary curve */}
              <path
                d={solverPath}
                fill="none"
                stroke="#0071e3"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Active checkpoint vertical guide and dots */}
              <line
                x1={dotX}
                y1={padT}
                x2={dotX}
                y2={padT + plotH}
                stroke="#aeaeb2"
                strokeWidth="1"
              />
              <circle cx={dotX} cy={padT + plotH} r="3.5" fill="#1d1d1f" />
              {point.baseline2 !== undefined ? (
                <circle
                  cx={dotX}
                  cy={yFor(point.baseline2)}
                  r="4"
                  fill="#aeaeb2"
                  stroke="#ffffff"
                  strokeWidth="2"
                />
              ) : null}
              <circle
                cx={dotX}
                cy={yFor(point.baseline)}
                r="4.5"
                fill="#80b8f1"
                stroke="#ffffff"
                strokeWidth="2"
              />
              <circle
                cx={dotX}
                cy={dotY}
                r="7.5"
                fill="#0071e3"
                stroke="#ffffff"
                strokeWidth="3"
              />

              {/* X-axis labels */}
              {suite.points.map((p, i) => (
                <text
                  key={p.gen}
                  x={xFor(i)}
                  y={H - 8}
                  textAnchor="middle"
                  fontSize="13"
                  fontWeight={i === clampedIdx ? "600" : "400"}
                  fill={i === clampedIdx ? "#1d1d1f" : "#6e6e73"}
                >
                  {p.gen}
                </text>
              ))}
            </svg>
          </div>

          {/* Explicit Clickable Checkpoint Pills */}
          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <div
              className="flex flex-wrap gap-1.5"
              role="group"
              aria-label="Select generation checkpoint"
            >
              {suite.points.map((p, idx) => (
                <button
                  key={p.gen}
                  type="button"
                  aria-pressed={idx === clampedIdx}
                  onClick={() => setActiveIdx(idx)}
                  className="min-h-[34px] rounded-full border-0 px-3 text-[12.5px] font-medium transition-[background-color,color] duration-150 ease-[var(--ease-out)] sm:px-3.5"
                  style={{
                    backgroundColor: idx === clampedIdx ? "var(--ink)" : "var(--band)",
                    color: idx === clampedIdx ? "#ffffff" : "var(--ink2)",
                  }}
                >
                  {p.gen}
                </button>
              ))}
            </div>
            <span className="text-[12px] text-[var(--ink2)]">
              Click or drag chart, or select a generation above.
            </span>
          </div>

          <figcaption className="mt-4 text-[13.5px] leading-[1.55] text-[var(--ink2)]">
            {suite.caption}{" "}
            <sup className="ml-0.5 text-[10px]">
              <a href={suite.fnHref} className="text-inherit underline underline-offset-2">
                {suite.fnNum}
              </a>
            </sup>
          </figcaption>
        </figure>
      </div>

      {/* 4B: Unified 7-Evaluation Benchmark & Skill-Retention Semantic Table */}
      <div className="wrap-mid rv mt-14 sm:mt-20">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
          <div>
            <h3 className="m-0 font-[family-name:var(--display)] text-[22px] leading-[1.16] font-semibold tracking-[-0.012em] text-[var(--ink)] sm:text-[28px]">
              Seven-evaluation summary
            </h3>
            <p className="m-0 mt-1 text-[14.5px] text-[var(--ink2)]">
              Headline unseen success rates and paired skill retention across all three backbones.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenArchive}
            className="inline-flex min-h-[44px] items-center gap-1 self-start border-0 bg-transparent p-0 text-[15px] font-medium text-[var(--blue)] hover:underline sm:self-auto"
          >
            <span>Open full Tables 1–3 &amp; all 8 paper figures</span>
            <span aria-hidden="true">›</span>
          </button>
        </div>

        <div className="mt-5 overflow-x-auto rounded-[20px] border border-[var(--hair)] bg-[var(--page)]">
          <table className="w-full min-w-[640px] border-collapse text-left">
            <thead>
              <tr className="border-b border-[var(--hair)] bg-[var(--band)] text-[12px] font-semibold text-[var(--ink)]">
                <th scope="col" className="py-3.5 pr-4 pl-5">
                  Benchmark &amp; Protocol
                </th>
                <th scope="col" className="px-3 py-3.5 text-right">
                  Base
                </th>
                <th scope="col" className="px-3 py-3.5 text-right">
                  Strongest RSI Baseline
                </th>
                <th scope="col" className="px-3 py-3.5 text-right text-[var(--blue)]">
                  SOLVER (Ours)
                </th>
                <th scope="col" className="py-3.5 pr-5 pl-3 text-right">
                  Retention / Key Result
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[var(--fill)] text-[13.5px]">
              {HEADLINE_SUMMARY_ROWS.map((row) => (
                <tr key={row.suite} className="hover:bg-[var(--band)]/45">
                  <th scope="row" className="py-3.5 pr-4 pl-5 font-medium text-[var(--ink)]">
                    <span className="block text-[14px] font-semibold">{row.suite}</span>
                    <span className="block text-[12px] font-normal text-[var(--ink2)]">
                      {row.detail}
                    </span>
                  </th>
                  <td className="tabular-nums px-3 py-3.5 text-right text-[var(--ink2)]">
                    {row.base}
                  </td>
                  <td className="tabular-nums px-3 py-3.5 text-right text-[var(--ink)]">
                    <span className="block font-medium">{row.baseline}</span>
                    <span className="block text-[11.5px] text-[var(--ink2)]">
                      {row.baselineName}
                    </span>
                  </td>
                  <td className="tabular-nums bg-[#eef6ff]/65 px-3 py-3.5 text-right font-semibold text-[var(--blue)]">
                    {row.solver}
                  </td>
                  <td className="tabular-nums py-3.5 pr-5 pl-3 text-right text-[13px] font-medium text-[var(--ink)]">
                    {row.forgetting}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="m-0 mt-3 text-[12.5px] leading-[1.55] text-[var(--ink2)]">
          * denotes 1-seed paired Common-Random-Numbers (CRN) audit; entries with ± report 3-seed
          mean ± SD. Complete per-generation scores, paired win/loss counts, and p-values appear in
          Tables 1–3 of the{" "}
          <a
            href={PAPER_META.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[var(--blue)] no-underline hover:underline"
          >
            preprint PDF
          </a>
          .
        </p>
      </div>

      {/* 4C: Two-Column Real Quantitative Ablation Charts */}
      <div className="wrap-mid rv mt-14 grid grid-cols-1 gap-6 sm:mt-20 lg:grid-cols-2">
        {/* Left: Causal Component Ablations (3-Task π0.5) */}
        <div className="flex flex-col justify-between rounded-[24px] bg-[var(--band)] p-6 sm:p-7">
          <div>
            <h3 className="m-0 font-[family-name:var(--display)] text-[20px] leading-[1.2] font-semibold tracking-[-0.012em] text-[var(--ink)] sm:text-[22px]">
              Causal component ablations (3-Task π0.5)
            </h3>
            <p className="m-0 mt-1.5 text-[13.5px] leading-[1.5] text-[var(--ink2)]">
              Gen 2 unseen micro success rate (N = 80/seed, Table 2A). Each 1-seed ablation is
              compared against the matched Seed-1 w_neg = 0 reference (55.0%).
            </p>

            {/* Group 1: 3-Seed */}
            <div className="mt-5">
              <p className="m-0 mb-2.5 text-[12px] font-semibold text-[var(--ink2)]">
                3-seed mean ± SD (240 episodes)
              </p>
              <div className="flex flex-col gap-3">
                {ABLATION_3SEED.map((item) => (
                  <div key={item.label}>
                    <div className="mb-1 flex items-baseline justify-between gap-2 text-[13px]">
                      <span
                        className={
                          item.tone === "solver"
                            ? "font-semibold text-[var(--ink)]"
                            : "font-medium text-[var(--ink2)]"
                        }
                      >
                        {item.label}
                      </span>
                      <span
                        className={`tabular-nums font-semibold ${
                          item.tone === "solver" ? "text-[var(--blue)]" : "text-[var(--ink)]"
                        }`}
                      >
                        {item.text}
                      </span>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--fill)]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(item.value / 72) * 100}%`,
                          backgroundColor:
                            item.tone === "solver" ? "var(--blue)" : "#8e8e93",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Group 2: Seed-1 matched ablations */}
            <div className="mt-5 border-t border-[var(--hair)] pt-4">
              <p className="m-0 mb-2.5 text-[12px] font-semibold text-[var(--ink2)]">
                Seed-1 paired CRN ablations (80 episodes)
              </p>
              <div className="flex flex-col gap-2.5">
                {ABLATION_SEED1.map((item) => (
                  <div key={item.label}>
                    <div className="mb-1 flex items-baseline justify-between gap-2 text-[12.5px]">
                      <span
                        className={
                          item.tone === "solver"
                            ? "font-semibold text-[var(--ink)]"
                            : "text-[var(--ink2)]"
                        }
                      >
                        {item.label}
                      </span>
                      <span
                        className={`tabular-nums font-semibold ${
                          item.tone === "solver"
                            ? "text-[var(--blue)]"
                            : item.tone === "drop"
                              ? "text-[var(--coral)]"
                              : "text-[var(--ink)]"
                        }`}
                      >
                        {item.text}
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--fill)]">
                      <div
                        className="h-full rounded-full"
                        style={{
                          width: `${(item.value / 72) * 100}%`,
                          backgroundColor:
                            item.tone === "solver"
                              ? "var(--blue)"
                              : item.tone === "ref"
                                ? "#6e6e73"
                                : item.tone === "drop"
                                  ? "var(--coral)"
                                  : "#aeaeb2",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right: Empirical-Bayes Base-Competence Gate Impact */}
        <div className="flex flex-col justify-between rounded-[24px] bg-[var(--band)] p-6 sm:p-7">
          <div>
            <h3 className="m-0 font-[family-name:var(--display)] text-[20px] leading-[1.2] font-semibold tracking-[-0.012em] text-[var(--ink)] sm:text-[22px]">
              Empirical-Bayes base-competence gate
            </h3>
            <p className="m-0 mt-1.5 text-[13.5px] leading-[1.5] text-[var(--ink2)]">
              A single dimensionless threshold (p̄₀ ≤ 50% smoothed practice competence) enables
              post-divergence repulsion on under-solved suites and disables it on majority-solved
              suites.
            </p>

            {/* Regime 1: Under-solved 3-Task pi0.5 */}
            <div className="mt-6 rounded-[16px] bg-[var(--page)] p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[13.5px] font-semibold text-[var(--ink)]">
                  3-Task π0.5 (p̄₀ &lt; 50%, gate ON)
                </span>
                <span className="tabular-nums text-[12.5px] font-semibold text-[var(--emerald)]">
                  +11.7 pp gain (3-seed Gen 2)
                </span>
              </div>

              <div className="mt-3 flex flex-col gap-2.5">
                <div>
                  <div className="mb-1 flex justify-between text-[12.5px]">
                    <span className="font-medium text-[var(--ink)]">
                      SOLVER with gated repulsion
                    </span>
                    <span className="tabular-nums font-semibold text-[var(--blue)]">
                      63.8% ± 5.5%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--fill)]">
                    <div
                      className="h-full rounded-full bg-[var(--blue)]"
                      style={{ width: `${(63.75 / 76) * 100}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[12.5px]">
                    <span className="text-[var(--ink2)]">Pure-CFM only (w_neg = 0)</span>
                    <span className="tabular-nums font-semibold text-[var(--ink2)]">
                      52.1% ± 5.1%
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--fill)]">
                    <div
                      className="h-full rounded-full bg-[#8e8e93]"
                      style={{ width: `${(52.08 / 76) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Regime 2: Majority-solved GR00T-3B Target-4 */}
            <div className="mt-4 rounded-[16px] bg-[var(--page)] p-4">
              <div className="flex flex-wrap items-baseline justify-between gap-2">
                <span className="text-[13.5px] font-semibold text-[var(--ink)]">
                  GR00T-3B Target-4 (p̄₀ = 60.7% &gt; 50%, gate OFF)
                </span>
                <span className="tabular-nums text-[12.5px] font-semibold text-[var(--coral)]">
                  Prevents −10.4 pp drop (−12.5 pp vs. S1)
                </span>
              </div>

              <div className="mt-3 flex flex-col gap-2.5">
                <div>
                  <div className="mb-1 flex justify-between text-[12.5px]">
                    <span className="font-medium text-[var(--ink)]">
                      SOLVER pure-CFM + velocity anchor
                    </span>
                    <span className="tabular-nums font-semibold text-[var(--blue)]">
                      69.2% ± 4.7% (71.3% S1)
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--fill)]">
                    <div
                      className="h-full rounded-full bg-[var(--blue)]"
                      style={{ width: `${(69.17 / 76) * 100}%` }}
                    />
                  </div>
                </div>

                <div>
                  <div className="mb-1 flex justify-between text-[12.5px]">
                    <span className="text-[var(--ink2)]">
                      Forced repulsion ablation (w_neg = 0.48, S1)
                    </span>
                    <span className="tabular-nums font-semibold text-[var(--coral)]">58.8%</span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--fill)]">
                    <div
                      className="h-full rounded-full bg-[var(--coral)]"
                      style={{ width: `${(58.75 / 76) * 100}%` }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>

          <p className="m-0 mt-5 text-[12.5px] leading-[1.55] text-[var(--ink2)]">
            When base competence is already high, residual failures carry high variance and forced
            repulsion perturbs mastered velocity fields; the gate automatically switches to
            pure-CFM consolidation with velocity anchoring (Section 4.2).
          </p>
        </div>
      </div>
    </section>
  )
}
