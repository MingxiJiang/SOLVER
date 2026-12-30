import { useEffect, useState } from "react"
import { FAILURE_CLIFFS, ROLLOUT_STEPS } from "@/data/solverData"

type CloserMode = "guard" | "naive" | "cliff"

const CHIPS: Array<{
  id: CloserMode
  label: string
  shortLabel: string
  lead: string
  detail: string
}> = [
  {
    id: "guard",
    label: "Gripper Guard on",
    shortLabel: "Gripper Guard",
    lead: "Closed-gripper subgoals stay intact.",
    detail:
      "Across Steps 110–200, sustained finger closure keeps full training weight, protecting the careful Step 175 burner seating pause.",
  },
  {
    id: "naive",
    label: "Naive stall cut",
    shortLabel: "Naive Cut",
    lead: "Low velocity is misread as hesitation.",
    detail:
      "Without proprioceptive guarding, velocity thresholding cuts at Step 175—eroding Subgoal 1 and dropping Target-4 by 5.0 pp.",
  },
  {
    id: "cliff",
    label: "Failure cliff split",
    shortLabel: "Failure Cliff",
    lead: "Valid prefix anchored. Cliff repelled.",
    detail:
      "Joint-trajectory divergence locates the missed grasp at Step 95—anchoring Steps 0–95 while pushing away only the failed grasp.",
  },
]

export function CloserLookSection() {
  const [mode, setMode] = useState<CloserMode>("guard")
  const [stepIdx, setStepIdx] = useState<number>(6) // t=175 Seat Pause
  const [cliffIdx, setCliffIdx] = useState<number>(0)
  const [playing, setPlaying] = useState<boolean>(false)

  // Preload all dual-camera rollout & cliff images
  useEffect(() => {
    ;[
      ...ROLLOUT_STEPS.flatMap((s) => [s.agentviewSrc, s.wristSrc]),
      ...FAILURE_CLIFFS.flatMap((c) => [c.agentviewSrc, c.wristSrc]),
    ].forEach((src) => {
      const img = new Image()
      img.src = src
    })
  }, [])

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      if (mode === "cliff") {
        setCliffIdx((prev) => (prev + 1) % FAILURE_CLIFFS.length)
      } else {
        setStepIdx((prev) => (prev + 1) % ROLLOUT_STEPS.length)
      }
    }, 950)
    return () => window.clearInterval(id)
  }, [playing, mode])

  const step = ROLLOUT_STEPS[stepIdx]
  const cliff = FAILURE_CLIFFS[cliffIdx]
  const activeChip = CHIPS.find((c) => c.id === mode) ?? CHIPS[0]

  const isNaiveAttenuated = mode === "naive" && step.step < 180
  const weightVal = mode === "naive" ? step.naiveWeight : step.solverWeight

  const progressFrac =
    mode === "cliff"
      ? cliffIdx / Math.max(1, FAILURE_CLIFFS.length - 1)
      : stepIdx / Math.max(1, ROLLOUT_STEPS.length - 1)

  return (
    <section id="closer" className="sm-look">
      <div className="sm-look-band">
        <div className="wrap">
          <h2 className="hl-head rv">Take a closer look.</h2>
        </div>
      </div>

      <div className="sm-look-panel">
        <div className="grid grid-cols-1 gap-8 px-[var(--gut)] pt-8 pb-[var(--sec)] lg:grid-cols-[310px_1fr] lg:gap-x-14 lg:pt-[72px] lg:pr-[max(var(--gut),calc(100%-var(--wide)))] lg:pl-12">
          {/* Left column: 3 Expandable Cupertino + / × Chips (segmented pill on < lg) */}
          <div className="flex flex-col gap-4 lg:self-center">
            <div
              className="mx-auto grid w-full max-w-[440px] grid-cols-3 rounded-full bg-[var(--fill)] p-1 lg:mx-0 lg:flex lg:max-w-none lg:flex-col lg:items-start lg:gap-2.5 lg:rounded-none lg:bg-transparent lg:p-0"
              role="group"
              aria-label="Trajectory inspection mode"
            >
              {CHIPS.map((chip) => {
                const isOpen = mode === chip.id
                return (
                  <div
                    key={chip.id}
                    className={`rounded-full transition-[background-color,box-shadow] duration-250 ease-[var(--ease)] lg:rounded-[28px] ${
                      isOpen
                        ? "bg-[var(--page)] shadow-[0_1px_4px_rgba(0,0,0,0.12)] lg:w-[310px] lg:bg-[var(--fill)] lg:shadow-none"
                        : "bg-transparent lg:w-fit lg:bg-[var(--fill)]"
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={isOpen}
                      onClick={() => {
                        setMode(chip.id)
                        setPlaying(false)
                      }}
                      className="flex min-h-[42px] w-full items-center justify-center gap-3 rounded-full border-0 bg-transparent px-2 text-center text-[13px] font-semibold tracking-[-0.01em] text-[var(--ink)] lg:min-h-[56px] lg:justify-start lg:px-4 lg:pr-6 lg:text-left lg:text-[17px]"
                    >
                      <span
                        aria-hidden="true"
                        className="hidden size-6 shrink-0 place-items-center rounded-full border-[1.5px] border-[var(--ink)] transition-transform duration-350 ease-[var(--ease)] lg:grid"
                        style={{ transform: isOpen ? "rotate(45deg)" : "none" }}
                      >
                        <svg viewBox="0 0 10 10" width="10" height="10">
                          <path
                            d="M5 1v8M1 5h8"
                            stroke="currentColor"
                            strokeWidth="1.5"
                            strokeLinecap="round"
                          />
                        </svg>
                      </span>
                      <span className="lg:hidden">{chip.shortLabel}</span>
                      <span className="hidden lg:inline">{chip.label}</span>
                    </button>

                    {isOpen ? (
                      <p className="m-0 hidden px-6 pt-0 pb-5 pl-[52px] text-[15px] leading-[1.47] text-[var(--ink2)] lg:block">
                        <strong className="font-semibold text-[var(--ink)]">
                          {chip.lead}
                        </strong>{" "}
                        {chip.detail}
                      </p>
                    ) : null}
                  </div>
                )
              })}
            </div>

            {/* Mobile description under segmented pill */}
            <p
              aria-live="polite"
              className="mx-auto m-0 min-h-[4.4em] max-w-[44ch] text-center text-[15px] leading-[1.47] text-[var(--ink2)] lg:hidden"
            >
              <strong className="font-semibold text-[var(--ink)]">{activeChip.lead}</strong>{" "}
              {activeChip.detail}
            </p>
          </div>

          {/* Right Stage: Real Synchronized Dual-Camera Cinema Stage + Timeline Rail */}
          <div className="flex flex-col gap-6">
            {/* Key legend */}
            <div className="flex flex-wrap items-center justify-between gap-2 text-[12px] font-medium text-[var(--ink2)]">
              <div className="flex flex-wrap items-center gap-4">
                <span className="inline-flex items-center gap-1.5">
                  <i className="inline-block size-3 rounded-full bg-[var(--blue)]" />
                  Guarded / Anchored
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="inline-block size-3 rounded-full bg-[var(--coral)]" />
                  Repelled / Mis-Cut
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <i className="inline-block size-3 rounded-full bg-[var(--hair)]" />
                  Excised Tail
                </span>
              </div>
              <span className="tabular-nums font-mono text-[11px] tracking-[0.04em] text-[var(--ink)]">
                {mode === "cliff"
                  ? `${cliff.label} · ${cliff.stepLabel}`
                  : `Step ${step.step} / 260 · ${step.phase} · ${Math.round(weightVal * 100)}% weight`}
              </span>
            </div>

            {/* Dual-Camera Frame Pair */}
            <div className="grid grid-cols-2 gap-3 sm:gap-5">
              <div className="relative overflow-hidden rounded-[22px] bg-[var(--band)]">
                <img
                  src={mode === "cliff" ? cliff.agentviewSrc : step.agentviewSrc}
                  alt={
                    mode === "cliff"
                      ? `${cliff.label} agentview observation`
                      : `Agentview at step ${step.step}: ${step.caption}`
                  }
                  width={224}
                  height={224}
                  className="aspect-square h-auto w-full object-cover"
                />
                <span className="tabular-nums absolute bottom-3 left-3 rounded-full bg-[rgba(29,29,31,0.78)] px-3 py-1 font-mono text-[11px] font-medium text-white backdrop-blur-md">
                  Agentview
                </span>
              </div>

              <div className="relative overflow-hidden rounded-[22px] bg-[var(--band)]">
                <img
                  src={mode === "cliff" ? cliff.wristSrc : step.wristSrc}
                  alt={
                    mode === "cliff"
                      ? `${cliff.label} wrist camera observation`
                      : `Wrist camera at step ${step.step}: ${step.caption}`
                  }
                  width={224}
                  height={224}
                  className="aspect-square h-auto w-full object-cover"
                />
                <span
                  className="tabular-nums absolute bottom-3 left-3 rounded-full px-3 py-1 font-mono text-[11px] font-medium text-white backdrop-blur-md"
                  style={{
                    backgroundColor:
                      mode === "cliff" || isNaiveAttenuated
                        ? "rgba(217, 56, 41, 0.9)"
                        : "rgba(0, 113, 227, 0.9)",
                  }}
                >
                  {mode === "cliff"
                    ? `Push away (${cliff.tDiv}–${cliff.tEnd})`
                    : isNaiveAttenuated
                      ? "Mis-cut · 45% weight"
                      : "Wrist · 100% weight"}
                </span>
              </div>
            </div>

            {/* Synchronized Kinematic Signal Mini-Strip */}
            <div className="rounded-[18px] bg-[var(--band)] px-4 py-3">
              {mode === "cliff" ? (
                <div className="flex flex-col gap-2">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-[var(--ink)]">{cliff.failureMode}</span>
                    <span className="tabular-nums font-mono text-[11px] text-[var(--coral)]">
                      Keep prefix (0–{cliff.cPre}) · Fix cliff ({cliff.tDiv}–{cliff.tEnd}) · Trim
                      tail ({cliff.tEnd}+)
                    </span>
                  </div>
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--fill)]">
                    <div
                      className="h-full bg-[var(--blue)]"
                      style={{ width: `${(cliff.cPre / cliff.length) * 100}%` }}
                    />
                    <div
                      className="h-full bg-[var(--coral)]"
                      style={{
                        width: `${((cliff.tEnd - cliff.tDiv) / cliff.length) * 100}%`,
                      }}
                    />
                    <div className="h-full flex-1 bg-[var(--hair)]" />
                  </div>
                </div>
              ) : (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-medium text-[var(--ink)]">{step.caption}</span>
                  <span
                    className="tabular-nums font-mono font-semibold"
                    style={{
                      color: isNaiveAttenuated ? "var(--coral)" : "var(--blue)",
                    }}
                  >
                    {mode === "naive"
                      ? isNaiveAttenuated
                        ? "Naive cut strips Subgoal 1 (−5.0 pp T4)"
                        : "Post-cut segment kept"
                      : step.gripper === 1
                        ? "Closed gripper ≥6 frames → Subgoal 1 protected"
                        : "Open-hand transition"}
                  </span>
                </div>
              )}
            </div>

            {/* Apple Circular-Thumb Timeline Scrubber Rail (.rail) */}
            <div className="pt-1">
              <div className="mb-2 text-center font-[family-name:var(--display)] text-[17px] font-semibold tracking-[-0.01em] text-[var(--ink)] tabular-nums">
                <span className="mr-2 text-[var(--ink2)]">
                  {mode === "cliff" ? cliff.label : step.phase}
                </span>
                {mode === "cliff" ? `cliff at t = ${cliff.tDiv}` : `t = ${step.step}`}
              </div>

              <div className="grid grid-cols-[44px_1fr] items-center gap-4">
                <button
                  type="button"
                  onClick={() => setPlaying((p) => !p)}
                  aria-label={playing ? "Pause sequence" : "Play sequence"}
                  className="grid size-[44px] place-items-center rounded-full border-0 bg-[var(--fill)] text-[var(--ink)] transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--hair)] active:scale-[0.95]"
                >
                  {playing ? (
                    <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
                      <path d="M3 2h2.8v10H3zM8.2 2H11v10H8.2z" fill="currentColor" />
                    </svg>
                  ) : (
                    <svg viewBox="0 0 14 14" width="14" height="14" aria-hidden="true">
                      <path d="M3 1.5v11l9.5-5.5z" fill="currentColor" />
                    </svg>
                  )}
                </button>

                <div className="relative pt-4 pb-5">
                  {/* Event marker labels above track */}
                  <div className="pointer-events-none absolute top-0 right-3 left-3 flex justify-between text-[11px] font-semibold">
                    {mode === "cliff" ? (
                      <>
                        <span className="text-[var(--blue)]">Ep. 5 (t=95)</span>
                        <span className="text-[var(--coral)]">Ep. 0 (t=105)</span>
                        <span className="text-[var(--coral)]">Ep. 12 (t=105)</span>
                      </>
                    ) : (
                      <>
                        <span className="text-[var(--ink2)]">Approach</span>
                        <span className="text-[var(--blue)]">Grasp 110</span>
                        <span
                          style={{
                            color: mode === "naive" ? "var(--coral)" : "var(--blue)",
                          }}
                        >
                          Seat Pause 175
                        </span>
                        <span className="text-[var(--ink2)]">Pot 2</span>
                      </>
                    )}
                  </div>

                  {/* Custom segmented progress track */}
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute top-[36px] right-3 left-3 h-[4px] overflow-hidden rounded-full bg-[var(--hair)]"
                  >
                    <div
                      className="h-full origin-left bg-[var(--ink)]"
                      style={{ transform: `scaleX(${progressFrac})` }}
                    />
                  </div>

                  <input
                    type="range"
                    className="sm-rail-input"
                    min={0}
                    max={
                      mode === "cliff"
                        ? FAILURE_CLIFFS.length - 1
                        : ROLLOUT_STEPS.length - 1
                    }
                    step={1}
                    value={mode === "cliff" ? cliffIdx : stepIdx}
                    aria-label={
                      mode === "cliff"
                        ? "Select failed cliff episode"
                        : "Scrub rollout timestep"
                    }
                    onChange={(e) => {
                      const v = Number(e.target.value)
                      setPlaying(false)
                      if (mode === "cliff") setCliffIdx(v)
                      else setStepIdx(v)
                    }}
                  />

                  {/* Monospace tick bar */}
                  <div className="pointer-events-none absolute right-3 bottom-0 left-3 flex justify-between font-mono text-[10.5px] text-[var(--ink2)] tabular-nums">
                    {mode === "cliff" ? (
                      <>
                        <span>Ep. 5</span>
                        <span>Ep. 0</span>
                        <span>Ep. 12</span>
                      </>
                    ) : (
                      <>
                        <span>20</span>
                        <span>85</span>
                        <span>130</span>
                        <span>175</span>
                        <span>230</span>
                        <span>260</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
