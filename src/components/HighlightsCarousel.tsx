import { useEffect, useRef, useState } from "react"
import { CROSS_SUITE_BARS } from "@/data/solverData"

interface HighlightsCarouselProps {
  onOpenArchive: () => void
}

const SLIDE_DWELL_MS = 5600

export function HighlightsCarousel({ onOpenArchive }: HighlightsCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null)
  const [activeIdx, setActiveIdx] = useState(0)
  const [progress, setProgress] = useState(0)
  const [playing, setPlaying] = useState<boolean>(() => {
    if (typeof window === "undefined") return true
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  })

  function goToSlide(idx: number) {
    setActiveIdx(idx)
    setProgress(0)
    const track = trackRef.current
    if (!track) return
    const card = track.children[idx] as HTMLElement | undefined
    if (card) {
      track.scrollTo({
        left: card.offsetLeft - parseFloat(getComputedStyle(track).paddingLeft || "0"),
        behavior: "smooth",
      })
    }
  }

  // Sync active index on manual swipe/scroll
  useEffect(() => {
    const track = trackRef.current
    if (!track) return
    let raf = 0
    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(() => {
        const pad = parseFloat(getComputedStyle(track).paddingLeft || "0")
        const center = track.scrollLeft + pad + 40
        let best = 0
        let bestDist = Infinity
        Array.from(track.children).forEach((child, idx) => {
          const el = child as HTMLElement
          const dist = Math.abs(el.offsetLeft - center)
          if (dist < bestDist) {
            bestDist = dist
            best = idx
          }
        })
        setActiveIdx((prev) => (prev === best ? prev : best))
      })
    }
    track.addEventListener("scroll", onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      track.removeEventListener("scroll", onScroll)
    }
  }, [])

  // Expanding pill auto-advance timer
  useEffect(() => {
    if (!playing) return
    let start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const elapsed = now - start
      const p = Math.min(1, elapsed / SLIDE_DWELL_MS)
      setProgress(p)
      if (p >= 1) {
        const next = (activeIdx + 1) % 3
        goToSlide(next)
        start = now
        return
      }
      raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [playing, activeIdx])

  return (
    <section
      id="highlights"
      className="sec band clip"
      aria-roledescription="carousel"
      aria-label="Highlights"
    >
      <div className="wrap flex flex-wrap items-end justify-between gap-6">
        <h2 className="hl-head rv">Get the highlights.</h2>
        <button
          type="button"
          onClick={onOpenArchive}
          className="rv inline-flex min-h-[44px] items-center gap-1.5 bg-transparent p-0 text-[17px] font-normal text-[var(--blue)] transition-opacity duration-150 hover:underline"
        >
          <span>Explore all paper figures &amp; tables</span>
          <span aria-hidden="true">›</span>
        </button>
      </div>

      <div className="track mt-10" ref={trackRef}>
        {/* Slide 1: #1 Across All 6 Evaluations */}
        <article
          className="flex h-[min(560px,138vw)] w-full max-w-[var(--wide)] flex-col items-center rounded-[28px] bg-[var(--page)] px-5 pt-9 pb-6 text-center sm:h-[min(640px,54vw)] sm:px-10 sm:pt-14 sm:pb-10"
          aria-roledescription="slide"
          aria-label="1 of 3"
        >
          <h3 className="m-0 mb-6 font-[family-name:var(--display)] text-[21px] leading-[1.2] font-semibold tracking-[-0.012em] text-[var(--ink)] text-balance sm:mb-9 sm:text-[28px] sm:leading-[1.14]">
            Ranks #1 across all six VLA evaluations.
            <br />
            Monotonic up to 73.3% on Target-4—and 88.0% on all ten tasks.
          </h3>

          <div className="flex w-full max-w-[920px] flex-1 flex-col justify-center">
            <svg
              viewBox="0 0 900 300"
              width={900}
              height={300}
              role="img"
              aria-label="Minimal six-suite success rate comparison showing SOLVER in Cupertino blue ahead of all baselines and base policy"
              className="mx-auto h-auto max-h-full w-full"
            >
              {[0, 25, 50, 75, 100].map((v) => {
                const y = 240 - (v / 100) * 204
                return (
                  <g key={v}>
                    <line
                      x1="44"
                      y1={y}
                      x2="880"
                      y2={y}
                      stroke={v === 0 ? "#d2d2d7" : "#ececf0"}
                      strokeWidth="1"
                    />
                    <text
                      x="36"
                      y={y + 4}
                      textAnchor="end"
                      fontSize="11"
                      fill="#6e6e73"
                      className="tabular-nums"
                    >
                      {v}%
                    </text>
                  </g>
                )
              })}

              {CROSS_SUITE_BARS.map((group, idx) => {
                const colW = (880 - 44) / CROSS_SUITE_BARS.length
                const x0 = 44 + idx * colW
                const solverVal = group.bars[0].val
                const bestBase = group.bars[1].val
                const baseY = 240 - (group.base / 100) * 204
                const solverY = 240 - (solverVal / 100) * 204
                const secondY = 240 - (bestBase / 100) * 204

                return (
                  <g key={group.id}>
                    {/* Best baseline bar (soft cool grey) */}
                    <rect
                      x={x0 + colW * 0.52}
                      y={secondY}
                      width={colW * 0.28}
                      height={240 - secondY}
                      rx="6"
                      fill="#d2d2d7"
                    />
                    <text
                      x={x0 + colW * 0.66}
                      y={secondY - 7}
                      textAnchor="middle"
                      fontSize="11"
                      fill="#6e6e73"
                      stroke="#ffffff"
                      strokeWidth="3.5"
                      paintOrder="stroke"
                      className="tabular-nums"
                    >
                      {bestBase.toFixed(1)}
                    </text>

                    {/* SOLVER bar (Cupertino blue) */}
                    <rect
                      x={x0 + colW * 0.18}
                      y={solverY}
                      width={colW * 0.3}
                      height={240 - solverY}
                      rx="6"
                      fill="#0071e3"
                    />
                    <text
                      x={x0 + colW * 0.33}
                      y={solverY - 8}
                      textAnchor="middle"
                      fontSize="12.5"
                      fontWeight="600"
                      fill="#0071e3"
                      stroke="#ffffff"
                      strokeWidth="3"
                      paintOrder="stroke"
                      className="tabular-nums"
                    >
                      {solverVal.toFixed(1)}%
                    </text>

                    {/* Base policy dashed reference */}
                    <line
                      x1={x0 + colW * 0.14}
                      y1={baseY}
                      x2={x0 + colW * 0.84}
                      y2={baseY}
                      stroke="#1d1d1f"
                      strokeWidth="1.4"
                      strokeDasharray="4 3"
                      opacity="0.65"
                    />

                    <text
                      x={x0 + colW / 2}
                      y="264"
                      textAnchor="middle"
                      fontSize="12.5"
                      fontWeight="600"
                      fill="#1d1d1f"
                    >
                      {group.short}
                    </text>
                    <text
                      x={x0 + colW / 2}
                      y="281"
                      textAnchor="middle"
                      fontSize="10.5"
                      fill="#6e6e73"
                    >
                      {group.sub}
                    </text>
                  </g>
                )
              })}
            </svg>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-6 text-xs text-[var(--ink2)]">
              <span className="inline-flex items-center gap-2 font-medium text-[var(--ink)]">
                <i className="inline-block h-2.5 w-3.5 rounded-xs bg-[var(--blue)]" />
                SOLVER (Ours)
              </span>
              <span className="inline-flex items-center gap-2">
                <i className="inline-block h-2.5 w-3.5 rounded-xs bg-[var(--hair)]" />
                Best prior RSI baseline
              </span>
              <span className="inline-flex items-center gap-2">
                <i className="inline-block w-4 border-t-[1.5px] border-dashed border-[var(--ink)]" />
                Pretrained Base
              </span>
            </div>
          </div>
        </article>

        {/* Slide 2: Proprioceptive Gripper Guard & Cliff Splitting */}
        <article
          className="flex h-[min(560px,138vw)] w-full max-w-[var(--wide)] flex-col items-center rounded-[28px] bg-[var(--page)] px-5 pt-9 pb-6 text-center sm:h-[min(640px,54vw)] sm:px-10 sm:pt-14 sm:pb-10"
          aria-roledescription="slide"
          aria-label="2 of 3"
        >
          <h3 className="m-0 mb-6 font-[family-name:var(--display)] text-[21px] leading-[1.2] font-semibold tracking-[-0.012em] text-[var(--ink)] text-balance sm:mb-9 sm:text-[28px] sm:leading-[1.14]">
            Protects valid multi-stage grasps.
            <br />
            Isolates failure cliffs without a single VLM verifier.
          </h3>

          <div className="grid w-full max-w-[960px] flex-1 grid-cols-1 items-center gap-4 sm:grid-cols-3 sm:gap-6">
            <div className="flex flex-col gap-2.5 rounded-[22px] bg-[var(--band)] p-3.5 text-left">
              <div className="grid grid-cols-2 gap-2">
                <img
                  src="./sim/rollout/ep0_s110_g+1.0.png"
                  alt="Grasp Subgoal 1 at step 110"
                  width={224}
                  height={224}
                  className="aspect-square h-auto w-full rounded-[14px] object-cover"
                />
                <img
                  src="./sim/rollout/ep0_s175_g+1.0.png"
                  alt="Burner seat pause at step 175 guarded by closed gripper"
                  width={224}
                  height={224}
                  className="aspect-square h-auto w-full rounded-[14px] object-cover"
                />
              </div>
              <p className="m-0 text-sm font-semibold text-[var(--ink)]">
                Gripper Guard protects Subgoal 1
              </p>
              <p className="m-0 text-xs leading-relaxed text-[var(--ink2)]">
                Closed contact across t = 110–200 protects Subgoal 1, avoiding a −5.0 pp naive
                stall-cut drop.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 rounded-[22px] bg-[var(--band)] p-3.5 text-left">
              <div className="grid grid-cols-2 gap-2">
                <img
                  src="./sim/cliffs/libero_cliff_5_step95.png"
                  alt="Missed grasp failure cliff at step 95"
                  width={224}
                  height={224}
                  className="aspect-square h-auto w-full rounded-[14px] object-cover"
                />
                <img
                  src="./sim/cliffs/libero_cliff_5_step95_wrist.png"
                  alt="Wrist camera at missed grasp failure cliff"
                  width={224}
                  height={224}
                  className="aspect-square h-auto w-full rounded-[14px] object-cover"
                />
              </div>
              <p className="m-0 text-sm font-semibold text-[var(--coral)]">
                Cliff split at divergence t = 95
              </p>
              <p className="m-0 text-xs leading-relaxed text-[var(--ink2)]">
                Valid approach (Steps 0–95) stays anchored; repulsion acts strictly on the failed
                grasp (Steps 95–190).
              </p>
            </div>

            <div className="flex flex-col justify-between gap-3 rounded-[22px] bg-[var(--band)] p-5 text-left">
              <div className="tabular-nums font-[family-name:var(--display)] text-[44px] leading-none font-semibold tracking-[-0.02em] text-[var(--blue)] sm:text-[54px]">
                +42.5 pp
              </div>
              <p className="m-0 text-sm font-semibold text-[var(--ink)]">
                3-seed π0.5 LIBERO gain over Base
              </p>
              <p className="m-0 text-xs leading-relaxed text-[var(--ink2)]">
                Reaches 63.8% ± 5.5% while unsplit SimpleVLA-RL collapses to 31.7% with 68.6%
                forgetting.
              </p>
            </div>
          </div>
        </article>

        {/* Slide 3: Cross-Embodiment 7/12/14-DoF Transfer */}
        <article
          className="flex h-[min(560px,138vw)] w-full max-w-[var(--wide)] flex-col items-center rounded-[28px] bg-[var(--page)] px-5 pt-9 pb-6 text-center sm:h-[min(640px,54vw)] sm:px-10 sm:pt-14 sm:pb-10"
          aria-roledescription="slide"
          aria-label="3 of 3"
        >
          <h3 className="m-0 mb-6 font-[family-name:var(--display)] text-[21px] leading-[1.2] font-semibold tracking-[-0.012em] text-[var(--ink)] text-balance sm:mb-9 sm:text-[28px] sm:leading-[1.14]">
            From 450M mobile kitchens to 14-DoF bimanual arms.
            <br />
            One scale-free Action-Expert LoRA at 1.0× latency.
          </h3>

          <div className="grid w-full max-w-[980px] flex-1 grid-cols-1 items-center gap-4 sm:grid-cols-3 sm:gap-5">
            <div className="flex flex-col gap-2.5 rounded-[22px] bg-[var(--band)] p-3.5 text-left">
              <img
                src="./sim/atlas/libero10_hd_task2.png"
                alt="7-DoF Franka manipulation in MuJoCo LIBERO-10"
                width={512}
                height={512}
                className="aspect-[4/3] h-auto w-full rounded-[14px] object-cover"
              />
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-[var(--ink)]">7-DoF Franka</span>
                <span className="tabular-nums text-xs font-semibold text-[var(--blue)]">
                  88.0% / 98.3% OOD
                </span>
              </div>
              <p className="m-0 text-xs text-[var(--ink2)]">
                GR00T-3B &amp; π0.5 across LIBERO-10, 10-Task OOD, and zero-shot LIBERO-PRO.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 rounded-[22px] bg-[var(--band)] p-3.5 text-left">
              <img
                src="./sim/atlas/robocasa_TurnOnMicrowave_robot0_agentview_left.png"
                alt="12-DoF PandaOmron mobile manipulation in unseen RoboCasa365 kitchen"
                width={512}
                height={512}
                className="aspect-[4/3] h-auto w-full rounded-[14px] object-cover"
              />
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-[var(--ink)]">12-DoF RoboCasa</span>
                <span className="tabular-nums text-xs font-semibold text-[var(--blue)]">
                  19.7% (#1 at 450M)
                </span>
              </div>
              <p className="m-0 text-xs text-[var(--ink2)]">
                SmolVLA epistemic shrinkage cuts forgetting from 57%–75% down to 27.4%.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 rounded-[22px] bg-[var(--band)] p-3.5 text-left">
              <img
                src="./sim/atlas/robotwin_handover_block_wide_diag_high.png"
                alt="14-DoF bimanual Aloha handover in SAPIEN 3.0 RoboTwin 2.0"
                width={640}
                height={480}
                className="aspect-[4/3] h-auto w-full rounded-[14px] object-cover"
              />
              <div className="flex items-baseline justify-between">
                <span className="text-sm font-semibold text-[var(--ink)]">14-DoF RoboTwin</span>
                <span className="tabular-nums text-xs font-semibold text-[var(--blue)]">
                  40.0% S1 / 36.7% 3s
                </span>
              </div>
              <p className="m-0 text-xs text-[var(--ink2)]">
                Bimanual Aloha 4-camera rig climbing monotonically across 3/3 seeds in SAPIEN 3.0.
              </p>
            </div>
          </div>
        </article>
      </div>

      {/* Apple Expanding Pill Pager + Circular Play/Pause */}
      <div className="mt-9 flex items-center justify-center gap-4">
        <div className="sm-pager" role="group" aria-label="Choose a highlight">
          {[0, 1, 2].map((idx) => (
            <button
              key={idx}
              type="button"
              className={`sm-dot ${activeIdx === idx ? "on" : ""}`}
              aria-label={`Highlight ${idx + 1} of 3`}
              aria-current={activeIdx === idx ? "true" : undefined}
              onClick={() => goToSlide(idx)}
            >
              <i
                style={
                  activeIdx === idx
                    ? ({ "--p": playing ? progress : 1 } as React.CSSProperties)
                    : undefined
                }
              />
            </button>
          ))}
        </div>

        <button
          type="button"
          className="grid size-[56px] place-items-center rounded-full border-0 bg-[var(--fill)] text-[var(--ink)] transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--hair)] active:scale-[0.95]"
          aria-label={playing ? "Pause highlights" : "Play highlights"}
          onClick={() => setPlaying((p) => !p)}
        >
          {playing ? (
            <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true">
              <path d="M4 2.5h3.4v13H4zM10.6 2.5H14v13h-3.4z" fill="currentColor" />
            </svg>
          ) : (
            <svg viewBox="0 0 18 18" width="18" height="18" aria-hidden="true">
              <path d="M5 2.5v13l11-6.5z" fill="currentColor" />
            </svg>
          )}
        </button>
      </div>
    </section>
  )
}
