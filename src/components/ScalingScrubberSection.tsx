import { useRef, useState } from "react"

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
  points: ScrubPoint[]
  caption: string
}

const SCRUB_SUITES: Record<SeriesKey, ScrubSuite> = {
  groot4: {
    id: "groot4",
    label: "GR00T-3B · 4-Gen",
    shortLabel: "GR00T-3B",
    subtitle: "Target-4 LIBERO-10 unseen success rate across 4 generations (3-seed mean ± SD)",
    base: 61.25,
    baseLabel: "Base GR00T-3B, 61.3%",
    baselineName: "ReST+PCGrad (3s)",
    baseline2Name: "ReST (3s)",
    yMin: 40,
    yMax: 82,
    yTicks: [45, 55, 65, 75],
    points: [
      { gen: "Base", solver: 61.25, sd: 0, baseline: 61.25, baseline2: 61.25 },
      { gen: "Gen 1", solver: 69.17, sd: 4.73, baseline: 72.5, baseline2: 71.25 },
      { gen: "Gen 2", solver: 70.83, sd: 3.15, baseline: 64.58, baseline2: 65.0 },
      { gen: "Gen 3", solver: 71.25, sd: 1.25, baseline: 57.08, baseline2: 55.0 },
      { gen: "Gen 4", solver: 73.33, sd: 3.82, baseline: 52.5, baseline2: 44.58 },
    ],
    caption:
      "Evaluated across 240 unseen episodes per generation (3 seeds). SOLVER is the only method that climbs monotonically across all four rounds (+12.1 pp). Move across the chart to inspect every generation.",
  },
  libero3: {
    id: "libero3",
    label: "π0.5 · 3-Task LIBERO",
    shortLabel: "π0.5 3-Task",
    subtitle: "3-seed micro success rate vs. outcome-broadcast SimpleVLA-RL (80 episodes/seed)",
    base: 21.25,
    baseLabel: "Base π0.5, 21.3%",
    baselineName: "SimpleVLA-RL (3s)",
    baseline2Name: "ReST (3s)",
    yMin: 15,
    yMax: 74,
    yTicks: [20, 35, 50, 65],
    points: [
      { gen: "Base", solver: 21.25, sd: 0, baseline: 21.25, baseline2: 21.25 },
      { gen: "Gen 1", solver: 53.75, sd: 6.96, baseline: 52.92, baseline2: 37.92 },
      { gen: "Gen 2", solver: 63.75, sd: 5.45, baseline: 31.67, baseline2: 41.67 },
    ],
    caption:
      "Three-seed SOLVER (240 total unseen episodes) leads both rounds at 63.8% ± 5.5% (+42.5 pp over Base), while unsplit SimpleVLA-RL collapses in Gen 2 with 68.6% forgetting.",
  },
  libero10: {
    id: "libero10",
    label: "π0.5 · 10-Task LIBERO",
    shortLabel: "π0.5 10-Task",
    subtitle: "3-seed generalist micro SR across 5 LIBERO-90 + 4 Goal-OOD + 1 Spatial-OOD tasks",
    base: 25.91,
    baseLabel: "Base π0.5, 25.9%",
    baselineName: "SimpleVLA-RL (3s)",
    baseline2Name: "ReST+PCGrad (3s)",
    yMin: 20,
    yMax: 54,
    yTicks: [25, 35, 45],
    points: [
      { gen: "Base", solver: 25.91, sd: 0, baseline: 25.91, baseline2: 25.91 },
      { gen: "Gen 1", solver: 40.76, sd: 0.26, baseline: 46.06, baseline2: 39.09 },
      { gen: "Gen 2", solver: 46.21, sd: 2.05, baseline: 43.79, baseline2: 41.67 },
    ],
    caption:
      "Across 660 paired unseen episodes, SOLVER climbs monotonically on all three seeds while holding Core Task 38 at 69.2% ± 3.8% (+37.5 pp ahead of SimpleVLA-RL).",
  },
  robotwin: {
    id: "robotwin",
    label: "14-DoF RoboTwin 2.0",
    shortLabel: "RoboTwin 2.0",
    subtitle: "3.3B π0.5-RT bimanual SAPIEN 3.0 progression across 5 tasks (Seed-1 paired audit)",
    base: 27.14,
    baseLabel: "Base π0.5-RT, 27.1%",
    baselineName: "ReST+PCGrad",
    baseline2Name: "Pos.-Only Vel. TR",
    yMin: 22,
    yMax: 46,
    yTicks: [25, 30, 35, 40],
    points: [
      { gen: "Base", solver: 27.14, baseline: 27.14, baseline2: 27.14 },
      { gen: "Gen 1", solver: 28.57, baseline: 31.43, baseline2: 31.43 },
      { gen: "Gen 2", solver: 40.0, baseline: 30.0, baseline2: 28.57 },
    ],
    caption:
      "SOLVER leads Seed-1 at 40.0% (+12.9 pp) and climbs monotonically across all three seeds (210 episodes) to 36.7% ± 3.0%, while positive-only and PCGrad baselines regress in Gen 2.",
  },
}

const SUITE_ORDER: SeriesKey[] = ["groot4", "libero3", "libero10", "robotwin"]

export function ScalingScrubberSection() {
  const [seriesKey, setSeriesKey] = useState<SeriesKey>("groot4")
  const [activeIdx, setActiveIdx] = useState<number>(4)
  const containerRef = useRef<HTMLDivElement>(null)

  const suite = SCRUB_SUITES[seriesKey]
  const clampedIdx = Math.min(activeIdx, suite.points.length - 1)
  const point = suite.points[clampedIdx]

  const W = 980
  const H = 370
  const padL = 52
  const padR = 24
  const padT = 84
  const padB = 36
  const plotW = W - padL - padR
  const plotH = H - padT - padB

  const xFor = (i: number) =>
    padL + (i / Math.max(1, suite.points.length - 1)) * plotW
  const yFor = (val: number) =>
    padT + (1 - (val - suite.yMin) / (suite.yMax - suite.yMin)) * plotH

  function handlePointerScrub(clientX: number) {
    const el = containerRef.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const relX = ((clientX - rect.left) / rect.width) * W
    const frac = Math.max(0, Math.min(1, (relX - padL) / plotW))
    const nearest = Math.round(frac * (suite.points.length - 1))
    setActiveIdx(nearest)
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
  const tipPct = Math.max(12, Math.min(88, (dotX / W) * 100))
  const deltaBase = point.solver - suite.base

  return (
    <section id="scaling" className="sec bg-[var(--page)]">
      {/* Centered Keynote Story Head */}
      <div className="wrap-copy text-center">
        <p className="eyebrow rv">Recursive self-improvement</p>
        <h2 className="hx rv">
          Four generations.{" "}
          <br />
          Zero collapse.
        </h2>
        <p className="lede rv mt-8 sm:mt-10">
          Every prior self-training and outcome-RL baseline erodes shared prefixes or forgets
          mastered skills by generation two.{" "}
          <b>SOLVER climbs monotonically to 73.3% on Target-4—and 88.0% across all ten tasks.</b>
        </p>
      </div>

      {/* Scrubbable Chart directly on white page (SuperMimic #compute style) */}
      <div className="wrap-mid mt-20 sm:mt-28">
        <figure className="rv m-0">
          <div className="flex flex-col justify-between gap-5 lg:flex-row lg:items-end">
            <div className="flex flex-col gap-1.5">
              <p className="m-0 font-[family-name:var(--display)] text-[24px] leading-[1.16] font-semibold tracking-[-0.012em] text-[var(--ink)] sm:text-[32px] sm:leading-[1.12]">
                Unseen success rate across generations
              </p>
              <p className="m-0 text-[15px] text-[var(--ink2)] sm:text-[17px]">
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
                      className="inline-block h-[4px] w-[12px] rounded-full"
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

          {/* Interactive Pointer / Touch / Keyboard Scrubber Canvas */}
          <div
            ref={containerRef}
            role="slider"
            tabIndex={0}
            aria-label={`Inspect generation checkpoint on ${suite.label}`}
            aria-valuemin={0}
            aria-valuemax={suite.points.length - 1}
            aria-valuenow={clampedIdx}
            aria-valuetext={`${point.gen}: SOLVER ${point.solver.toFixed(2)}%`}
            onMouseMove={(e) => handlePointerScrub(e.clientX)}
            onTouchMove={(e) => {
              if (e.touches[0]) handlePointerScrub(e.touches[0].clientX)
            }}
            onClick={(e) => handlePointerScrub(e.clientX)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault()
                setActiveIdx((i) => Math.min(suite.points.length - 1, i + 1))
              } else if (e.key === "ArrowLeft") {
                e.preventDefault()
                setActiveIdx((i) => Math.max(0, i - 1))
              }
            }}
            className="relative mt-7 cursor-ew-resize touch-pan-y select-none rounded-[16px]"
          >
            {/* Floating Cupertino Glass Tooltip Card (.tip) — clamped cleanly inside container edges */}
            <div
              aria-live="polite"
              className="pointer-events-none absolute top-0 z-10 flex flex-col rounded-[14px] bg-[var(--page)] px-4 py-2.5 whitespace-nowrap shadow-[0_0_0_1px_var(--fill),0_8px_24px_rgba(0,0,0,0.06)] transition-[left,right,transform] duration-150 ease-[var(--ease-out)]"
              style={
                clampedIdx === 0
                  ? { left: "0px", transform: "none" }
                  : clampedIdx === suite.points.length - 1
                    ? { right: "0px", left: "auto", transform: "none" }
                    : { left: `${tipPct}%`, transform: "translateX(-50%)" }
              }
            >
              <span className="text-[11px] font-medium text-[var(--ink2)]">
                SOLVER {point.gen} · {deltaBase >= 0 ? "+" : "−"}
                {Math.abs(deltaBase).toFixed(1)} pp vs. Base
              </span>
              <strong className="tabular-nums font-[family-name:var(--display)] text-[22px] leading-[1.1] font-semibold tracking-[-0.012em] text-[var(--ink)] sm:text-[24px]">
                {point.solver.toFixed(2)}%
                {point.sd ? (
                  <span className="ml-1.5 text-[13px] font-normal text-[var(--ink2)]">
                    ± {point.sd.toFixed(2)}%
                  </span>
                ) : null}
              </strong>
              <span className="tabular-nums mt-0.5 text-[12px] text-[var(--ink2)]">
                {suite.baselineName}: {point.baseline.toFixed(2)}%
              </span>
            </div>

            <svg
              viewBox={`0 0 ${W} ${H}`}
              width={W}
              height={H}
              role="img"
              aria-label={`${suite.label} success rate progression chart`}
              className="block h-auto w-full overflow-visible"
            >
              {/* Quiet dotted horizontal guides */}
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

              {/* X baseline */}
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
                y={yFor(suite.base) - 9}
                fontSize="13.5"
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

              {/* SOLVER hero blue curve */}
              <path
                d={solverPath}
                fill="none"
                stroke="#0071e3"
                strokeWidth="3.5"
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Vertical scrubber stem + white-ringed blue dot */}
              <line
                x1={dotX}
                y1={66}
                x2={dotX}
                y2={padT + plotH}
                stroke="#aeaeb2"
                strokeWidth="1"
              />
              <circle cx={dotX} cy={padT + plotH} r="3.5" fill="#1d1d1f" />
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

              {/* X generation labels */}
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

          <figcaption className="mt-6 text-[13px] leading-[1.55] text-[var(--ink2)] sm:text-[14px]">
            {suite.caption}{" "}
            <sup className="ml-0.5 text-[10px]">
              <a href="#fn1" className="text-inherit underline underline-offset-2">
                1
              </a>
            </sup>
          </figcaption>
        </figure>
      </div>

      {/* SuperMimic Giant 3-Column Numeral Summary Rows (.bsum) */}
      <div
        className="wrap-mid rv mt-20 sm:mt-28"
        role="table"
        aria-label="Key performance milestones"
      >
        <div
          className="hidden grid-cols-[1.55fr_1fr_1fr] gap-8 pb-4 text-[15px] text-[var(--ink2)] sm:grid"
          role="row"
        >
          <span role="columnheader" className="sr-only">
            Milestone
          </span>
          <span className="flex items-center gap-2.5" role="columnheader">
            <i className="inline-block h-[4px] w-[14px] rounded-full bg-[var(--blue)]" />
            SOLVER (Ours)
          </span>
          <span className="flex items-center gap-2.5" role="columnheader">
            <i className="inline-block w-[14px] border-t-2 border-dashed border-[var(--ink2)]" />
            Prior RSI Baseline
          </span>
        </div>

        {[
          {
            big: "+12.1 pp",
            sub: "monotonic 4-gen gain",
            fn: "1",
            solverVal: "73.3%",
            solverSub: "SOLVER Gen 4 (3-seed)",
            baseVal: "44.6%",
            baseSub: "ReST Gen 4 (3-seed)",
          },
          {
            big: "5.2%",
            sub: "Mastered-6 forgetting",
            fn: "1",
            solverVal: "88.0%",
            solverSub: "SOLVER Full 10-Task",
            baseVal: "57.5%",
            baseSub: "ReST+PCGrad Full 10T",
          },
          {
            big: "+42.5 pp",
            sub: "3-seed π0.5 LIBERO gain",
            fn: "2",
            solverVal: "63.8%",
            solverSub: "SOLVER Gen 2 (3-seed)",
            baseVal: "31.7%",
            baseSub: "SimpleVLA-RL Gen 2 (68.6% fgt.)",
          },
        ].map((row) => (
          <div
            key={row.sub}
            role="row"
            className="grid grid-cols-2 items-baseline gap-x-4 gap-y-4 border-t border-[var(--hair)] py-7 sm:grid-cols-[1.55fr_1fr_1fr] sm:gap-x-8 sm:py-10"
          >
            <div className="col-span-2 sm:col-span-1" role="rowheader">
              <strong className="tabular-nums block font-[family-name:var(--display)] text-[46px] leading-[1.04] font-semibold tracking-[-0.02em] text-[var(--ink)] sm:text-[64px]">
                {row.big}
              </strong>
              <span className="mt-1.5 block text-[17px] text-[var(--ink2)] sm:text-[21px]">
                {row.sub}
                <sup className="ml-0.5 text-[12px]">
                  <a href={`#fn${row.fn}`} className="text-inherit underline underline-offset-2">
                    {row.fn}
                  </a>
                </sup>
              </span>
            </div>

            <div role="cell">
              <span className="mb-1 block text-[13px] text-[var(--ink2)] sm:hidden">
                {row.solverSub}
              </span>
              <span className="tabular-nums block font-[family-name:var(--display)] text-[32px] leading-[1.1] font-semibold tracking-[-0.015em] text-[var(--blue)] sm:text-[48px]">
                {row.solverVal}
              </span>
              <span className="mt-1 hidden text-[14px] text-[var(--ink2)] sm:block">
                {row.solverSub}
              </span>
            </div>

            <div role="cell">
              <span className="mb-1 block text-[13px] text-[var(--ink2)] sm:hidden">
                {row.baseSub}
              </span>
              <span className="tabular-nums block font-[family-name:var(--display)] text-[32px] leading-[1.1] font-semibold tracking-[-0.015em] text-[var(--ink2)] sm:text-[48px]">
                {row.baseVal}
              </span>
              <span className="mt-1 hidden text-[14px] text-[var(--ink2)] sm:block">
                {row.baseSub}
              </span>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
