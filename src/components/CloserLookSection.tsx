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
    label: "Gripper Causal Guard",
    shortLabel: "Gripper Guard",
    lead: "Completed closed-gripper subgoals retain full weight.",
    detail:
      "Sustained finger closure across Steps 110 to 200 (6 or more frames) keeps 100% weight during the low-velocity burner seating pause at Step 175 on libero_10:08.",
  },
  {
    id: "naive",
    label: "Naive Velocity Stall-Cut",
    shortLabel: "Naive Cut",
    lead: "Velocity thresholding misreads precision seating as hesitation.",
    detail:
      "Without proprioceptive guarding, stall cutting down-weights the pre-pause segment to 25% on GR00T-3B, eroding Subgoal 1 and dropping Target-4 Gen 2 success by 5.0 pp.",
  },
  {
    id: "cliff",
    label: "Post-Divergence Cliff Split",
    shortLabel: "Failure Cliff",
    lead: "Shared prefixes stay anchored while failure cliffs are isolated.",
    detail:
      "Standardized joint dispersion against archived successes detects failure divergence at t_div = 95 (Ep. 5) or t_div = 105 (Ep. 0, Ep. 12), anchoring [0, c_pre) and isolating [t_div, t_end).",
  },
]

export function CloserLookSection() {
  const [mode, setMode] = useState<CloserMode>("guard")
  const [stepIdx, setStepIdx] = useState<number>(6) // Step 175 Seat Pause
  const [cliffIdx, setCliffIdx] = useState<number>(0)

  // Preload dual-camera frames once so clicking filmstrip frames is instant
  useEffect(() => {
    ;[
      ...ROLLOUT_STEPS.flatMap((s) => [s.agentviewSrc, s.wristSrc]),
      ...FAILURE_CLIFFS.flatMap((c) => [c.agentviewSrc, c.wristSrc]),
    ].forEach((src) => {
      const img = new Image()
      img.src = src
    })
  }, [])

  const step = ROLLOUT_STEPS[stepIdx]
  const cliff = FAILURE_CLIFFS[cliffIdx]
  const activeChip = CHIPS.find((c) => c.id === mode) ?? CHIPS[0]

  const isNaiveAttenuated = mode === "naive" && step.step < 180
  const weightPct = Math.round((mode === "naive" ? step.naiveWeight : step.solverWeight) * 100)

  return (
    <section id="closer" className="sec bg-[var(--page)]">
      <div className="wrap-mid">
        <div className="max-w-[680px]">
          <p className="eyebrow rv">Trajectory anatomy</p>
          <h2 className="hl-head rv mt-2">Trajectory-level credit assignment</h2>
          <p className="rv m-0 mt-4 text-[17px] leading-[1.55] text-[var(--ink2)]">
            Inspect synchronized Agentview and Wrist frames from two-stage manipulation on{" "}
            <span className="font-medium text-[var(--ink)]">libero_10:08</span>. Select any frame
            below to compare proprioceptive guarding, naive stall cutting, and divergence splitting.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 items-start gap-8 lg:grid-cols-[310px_1fr] lg:gap-12">
          {/* Left column: 3 Expandable Cupertino + / × Chips (segmented pill on < lg) */}
          <div className="flex flex-col gap-4">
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
                    className={`rounded-full transition-[background-color,box-shadow] duration-200 ease-[var(--ease-out)] lg:rounded-[24px] ${
                      isOpen
                        ? "bg-[var(--page)] shadow-[0_1px_4px_rgba(0,0,0,0.12)] lg:w-[310px] lg:bg-[var(--band)] lg:shadow-none"
                        : "bg-transparent lg:w-fit lg:bg-[var(--band)]"
                    }`}
                  >
                    <button
                      type="button"
                      aria-pressed={isOpen}
                      onClick={() => setMode(chip.id)}
                      className="flex min-h-[42px] w-full items-center justify-center gap-3 rounded-full border-0 bg-transparent px-2 text-center text-[13px] font-semibold tracking-[-0.01em] text-[var(--ink)] lg:min-h-[54px] lg:justify-start lg:px-4 lg:pr-6 lg:text-left lg:text-[16px]"
                    >
                      <span
                        aria-hidden="true"
                        className="hidden size-6 shrink-0 place-items-center rounded-full border-[1.5px] border-[var(--ink)] transition-transform duration-300 ease-[var(--ease)] lg:grid"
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
                      <p className="m-0 hidden px-5 pt-0 pb-5 pl-[52px] text-[14.5px] leading-[1.5] text-[var(--ink2)] lg:block">
                        <strong className="font-semibold text-[var(--ink)]">{chip.lead}</strong>{" "}
                        {chip.detail}
                      </p>
                    ) : null}
                  </div>
                )
              })}
            </div>

            <p
              aria-live="polite"
              className="mx-auto m-0 min-h-[4.4em] max-w-[44ch] text-center text-[14.5px] leading-[1.5] text-[var(--ink2)] lg:hidden"
            >
              <strong className="font-semibold text-[var(--ink)]">{activeChip.lead}</strong>{" "}
              {activeChip.detail}
            </p>
          </div>

          {/* Right Stage: Native-Resolution Dual-Camera Pair + 1:1 Aligned Filmstrip */}
          <div className="flex flex-col gap-5 rounded-[24px] bg-[var(--band)] p-5 sm:p-7">
            {/* Status header */}
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h3 className="m-0 font-[family-name:var(--display)] text-[19px] font-semibold tracking-[-0.01em] text-[var(--ink)]">
                  {mode === "cliff"
                    ? `${cliff.label} (${cliff.stepLabel})`
                    : `Step ${step.step} of 260: ${step.phase}`}
                </h3>
                <p className="m-0 mt-0.5 text-[13.5px] text-[var(--ink2)]">
                  {mode === "cliff" ? cliff.failureMode : step.caption}
                </p>
              </div>
              <span
                className="tabular-nums rounded-full px-3 py-1 text-xs font-semibold"
                style={{
                  backgroundColor:
                    mode === "cliff" || isNaiveAttenuated
                      ? "rgba(217, 56, 41, 0.12)"
                      : "rgba(0, 113, 227, 0.1)",
                  color:
                    mode === "cliff" || isNaiveAttenuated ? "var(--coral)" : "var(--blue)",
                }}
              >
                {mode === "cliff"
                  ? `Divergence t_div = ${cliff.tDiv}`
                  : isNaiveAttenuated
                    ? `Attenuated (${weightPct}% weight)`
                    : `Full weight (${weightPct}%)`}
              </span>
            </div>

            {/* Native 1:1 224x224 Dual-Camera Pair (Zero upscaling blur, zero HUD pills on image) */}
            <div className="grid grid-cols-2 justify-items-center gap-4 rounded-[20px] bg-[var(--page)] p-4 sm:gap-6 sm:p-6">
              <figure className="m-0 flex w-full max-w-[224px] flex-col items-center gap-2">
                <img
                  src={mode === "cliff" ? cliff.agentviewSrc : step.agentviewSrc}
                  alt={
                    mode === "cliff"
                      ? `${cliff.label} agentview observation`
                      : `Agentview at step ${step.step}: ${step.caption}`
                  }
                  width={224}
                  height={224}
                  className="aspect-square h-auto w-full rounded-[14px] object-cover"
                />
                <figcaption className="text-[12.5px] font-medium text-[var(--ink2)]">
                  Third-person agentview (224×224)
                </figcaption>
              </figure>

              <figure className="m-0 flex w-full max-w-[224px] flex-col items-center gap-2">
                <img
                  src={mode === "cliff" ? cliff.wristSrc : step.wristSrc}
                  alt={
                    mode === "cliff"
                      ? `${cliff.label} wrist camera observation`
                      : `Wrist camera at step ${step.step}: ${step.caption}`
                  }
                  width={224}
                  height={224}
                  className="aspect-square h-auto w-full rounded-[14px] object-cover"
                />
                <figcaption className="text-[12.5px] font-medium text-[var(--ink2)]">
                  Ego-centric wrist view (
                  {mode === "cliff"
                    ? `t_div = ${cliff.tDiv}`
                    : step.gripper === 1
                      ? "gripper closed"
                      : "gripper open"}
                  )
                </figcaption>
              </figure>
            </div>

            {/* Interactive 1:1 Aligned Filmstrip (or 3-Episode Cliff Selector) */}
            {mode === "cliff" ? (
              <div className="flex flex-col gap-3">
                <div
                  className="grid grid-cols-1 gap-2 sm:grid-cols-3"
                  role="group"
                  aria-label="Choose failed episode"
                >
                  {FAILURE_CLIFFS.map((item, idx) => {
                    const active = idx === cliffIdx
                    return (
                      <button
                        key={item.id}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCliffIdx(idx)}
                        className="flex items-center gap-3 rounded-[16px] border-0 bg-[var(--page)] p-2.5 text-left transition-[box-shadow,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.98]"
                        style={{
                          boxShadow: active
                            ? "0 0 0 2px var(--coral)"
                            : "0 0 0 1px rgba(0, 0, 0, 0.05)",
                        }}
                      >
                        <img
                          src={item.agentviewSrc}
                          alt=""
                          width={56}
                          height={56}
                          className="size-12 shrink-0 rounded-[10px] object-cover"
                        />
                        <div className="min-w-0">
                          <span className="block truncate text-[13px] font-semibold text-[var(--ink)]">
                            {item.label}
                          </span>
                          <span className="tabular-nums block text-[12px] text-[var(--ink2)]">
                            t_div = {item.tDiv}
                          </span>
                        </div>
                      </button>
                    )
                  })}
                </div>

                {/* Symbolic 3-segment cliff partition bar */}
                <div className="rounded-[16px] bg-[var(--page)] px-4 py-3">
                  <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-[var(--fill)]">
                    <div className="h-full w-[38%] bg-[var(--blue)]" />
                    <div className="h-full w-[36%] bg-[var(--coral)]" />
                    <div className="h-full flex-1 bg-[var(--hair)]" />
                  </div>
                  <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[var(--ink2)]">
                    <span>
                      <strong className="font-medium text-[var(--blue)]">Anchor [0, c_pre)</strong>{" "}
                      valid approach
                    </span>
                    <span>
                      <strong className="font-medium text-[var(--coral)]">
                        Repel [t_div, t_end)
                      </strong>{" "}
                      starting at t = {cliff.tDiv}
                    </span>
                    <span>
                      <strong className="font-medium text-[var(--ink)]">Excise [t_end, L)</strong>{" "}
                      noisy tail
                    </span>
                  </div>
                  <p className="m-0 mt-2 text-[13px] leading-[1.52] text-[var(--ink2)]">
                    {cliff.description}
                  </p>
                </div>
              </div>
            ) : (
              <div className="flex flex-col gap-3">
                <div
                  className="grid grid-cols-5 gap-2 sm:grid-cols-10"
                  role="group"
                  aria-label="Select rollout timestep"
                >
                  {ROLLOUT_STEPS.map((s, idx) => {
                    const active = idx === stepIdx
                    const attenuated = mode === "naive" && s.step < 180
                    const guarded = s.gripper === 1
                    return (
                      <button
                        key={s.step}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setStepIdx(idx)}
                        className="flex flex-col items-center gap-1 rounded-[12px] border-0 bg-[var(--page)] p-1.5 text-center transition-[box-shadow,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97]"
                        style={{
                          boxShadow: active
                            ? `0 0 0 2px ${attenuated ? "var(--coral)" : "var(--blue)"}`
                            : "0 0 0 1px rgba(0, 0, 0, 0.05)",
                        }}
                      >
                        <img
                          src={s.agentviewSrc}
                          alt=""
                          width={72}
                          height={72}
                          className="aspect-square h-auto w-full rounded-[8px] object-cover"
                        />
                        <span
                          aria-hidden="true"
                          className="block h-1.5 w-full rounded-full"
                          style={{
                            backgroundColor: attenuated
                              ? "var(--coral)"
                              : guarded
                                ? "var(--blue)"
                                : "var(--hair)",
                          }}
                        />
                        <span className="tabular-nums text-[11px] font-medium text-[var(--ink)]">
                          t={s.step}
                        </span>
                      </button>
                    )
                  })}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 rounded-[14px] bg-[var(--page)] px-4 py-2.5 text-[13px] text-[var(--ink2)]">
                  <span>{step.note}</span>
                  <div className="flex items-center gap-3 text-[12px]">
                    <span className="inline-flex items-center gap-1.5">
                      <i className="inline-block size-2.5 rounded-full bg-[var(--blue)]" />
                      Closed gripper guarded
                    </span>
                    {mode === "naive" ? (
                      <span className="inline-flex items-center gap-1.5">
                        <i className="inline-block size-2.5 rounded-full bg-[var(--coral)]" />
                        25% mis-cut
                      </span>
                    ) : null}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  )
}
