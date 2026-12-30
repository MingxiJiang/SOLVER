import { useEffect, useState } from "react"
import { PAPER_META, ROLLOUT_STEPS } from "@/data/solverData"

const HERO_GENS = [
  { label: "Base", sr: 61.3, solverSr: "61.3%", restSr: "61.3%" },
  { label: "Gen 1", sr: 69.2, solverSr: "69.2%", restSr: "71.3%" },
  { label: "Gen 2", sr: 70.8, solverSr: "70.8%", restSr: "65.0%" },
  { label: "Gen 3", sr: 71.3, solverSr: "71.3%", restSr: "55.0%" },
  { label: "Gen 4", sr: 73.3, solverSr: "73.3%", restSr: "44.6%" },
] as const

export function HeroSection() {
  const [playing, setPlaying] = useState<boolean>(() => {
    if (typeof window === "undefined") return true
    return !window.matchMedia("(prefers-reduced-motion: reduce)").matches
  })
  const [frameIdx, setFrameIdx] = useState<number>(5)

  // Preload all 10 dual-camera frames once so hero playback is seamless
  useEffect(() => {
    ROLLOUT_STEPS.forEach((s) => {
      const a = new Image()
      a.src = s.agentviewSrc
      const w = new Image()
      w.src = s.wristSrc
    })
  }, [])

  useEffect(() => {
    if (!playing) return
    const id = window.setInterval(() => {
      setFrameIdx((prev) => (prev + 1) % ROLLOUT_STEPS.length)
    }, 1050)
    return () => window.clearInterval(id)
  }, [playing])

  const step = ROLLOUT_STEPS[frameIdx]
  const genIdx = Math.min(4, Math.floor((frameIdx / (ROLLOUT_STEPS.length - 1)) * 4))
  const gen = HERO_GENS[genIdx]

  return (
    <section
      id="top"
      className="bg-[var(--page)] pt-[104px] pb-4 text-center sm:pt-[116px]"
    >
      <div className="wrap">
        <p className="eyebrow rv" translate="no">
          SOLVER
        </p>
        <h1 className="rv m-0">
          <span className="hx block">
            Keep What You Know,{" "}
            <br />
            Fix As You Go
          </span>
          <span className="sr-only">: </span>
          <span className="mx-auto mt-5 block max-w-[44ch] font-[family-name:var(--display)] text-[20px] leading-[1.32] font-semibold tracking-[-0.012em] text-[var(--ink2)] text-balance sm:mt-6 sm:text-[28px] sm:leading-[1.24]">
            Evolving Vision-Language-Action Models Beyond Demonstrations
          </span>
        </h1>
      </div>

      {/* Cupertino 2:1 Hero Stage */}
      <div className="wrap-mid relative mt-8 pb-12 sm:mt-10 sm:pb-14">
        <div
          className="rv relative mx-auto overflow-hidden rounded-[28px] bg-[var(--band)] p-4 pb-16 sm:p-8 sm:pb-14 lg:px-10 lg:py-9 lg:pb-14"
          style={{
            boxShadow: "inset 0 0 0 1px rgba(0, 0, 0, 0.04)",
          }}
        >
          <div className="grid grid-cols-1 items-center gap-6 md:grid-cols-12 md:gap-8">
            {/* Left: Synchronized real dual-camera MuJoCo observations */}
            <div className="flex flex-col gap-3 md:col-span-6">
              <div className="grid grid-cols-2 gap-3">
                <div className="relative overflow-hidden rounded-[20px] bg-white shadow-[0_6px_24px_rgba(0,0,0,0.06)]">
                  <img
                    src={step.agentviewSrc}
                    alt={`Robot agentview observation at step ${step.step}: ${step.phase}`}
                    width={224}
                    height={224}
                    fetchPriority="high"
                    className="aspect-square h-auto w-full object-cover"
                  />
                  <span className="tabular-nums absolute top-2.5 left-2.5 rounded-full bg-[rgba(29,29,31,0.78)] px-2.5 py-1 font-mono text-[11px] font-medium text-white backdrop-blur-md">
                    t = {step.step}
                  </span>
                </div>

                <div className="relative overflow-hidden rounded-[20px] bg-white shadow-[0_6px_24px_rgba(0,0,0,0.06)]">
                  <img
                    src={step.wristSrc}
                    alt={`Robot wrist camera observation at step ${step.step}: ${step.phase}`}
                    width={224}
                    height={224}
                    fetchPriority="high"
                    className="aspect-square h-auto w-full object-cover"
                  />
                  <span
                    className="tabular-nums absolute top-2.5 left-2.5 rounded-full px-2.5 py-1 font-mono text-[11px] font-medium text-white backdrop-blur-md"
                    style={{
                      backgroundColor:
                        step.gripper === 1
                          ? "rgba(0, 113, 227, 0.9)"
                          : "rgba(29, 29, 31, 0.72)",
                    }}
                  >
                    {step.gripper === 1 ? "Gripper Guarded" : step.phase}
                  </span>
                </div>
              </div>

              {/* Minimal live trajectory phase strip */}
              <div className="flex items-center justify-between gap-2 rounded-full bg-white/90 px-4 py-2 text-left text-xs text-[var(--ink2)]">
                <span className="font-medium text-[var(--ink)]">{step.phase}</span>
                <div className="flex items-center gap-1" aria-hidden="true">
                  {ROLLOUT_STEPS.map((s, idx) => (
                    <span
                      key={s.step}
                      className="block h-1.5 rounded-full transition-[width,background-color] duration-300 ease-[var(--ease)]"
                      style={{
                        width: idx === frameIdx ? 18 : 6,
                        backgroundColor:
                          idx === frameIdx
                            ? "var(--blue)"
                            : s.gripper === 1
                              ? "var(--blue-50)"
                              : "var(--hair)",
                      }}
                    />
                  ))}
                </div>
                <span className="tabular-nums font-mono text-[11px]">
                  {step.gripper === 1 ? "Gripper closed" : "Gripper open"}
                </span>
              </div>
            </div>

            {/* Right: Crisp animated Cupertino Polar-Cone & Monotonic Progression Schematic */}
            <div className="flex flex-col gap-4 text-left md:col-span-6">
              <div className="rounded-[22px] bg-white p-4 shadow-[0_6px_24px_rgba(0,0,0,0.04)] sm:p-5">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="min-w-0 text-xs font-medium text-[var(--ink2)]">
                    4-Generation Monotonic Scaling (GR00T-3B)
                  </span>
                  <span className="tabular-nums shrink-0 whitespace-nowrap font-mono text-xs font-semibold text-[var(--blue)]">
                    {gen.label}: {gen.solverSr}
                  </span>
                </div>

                <svg
                  viewBox="0 0 420 148"
                  width={420}
                  height={148}
                  role="img"
                  aria-label="Animated monotonic progression of SOLVER climbing from 61.3% to 73.3% across four generations while ReST regresses to 44.6%"
                  className="mt-2 h-auto w-full"
                >
                  {/* Baseline reference */}
                  <line
                    x1="28"
                    y1="78"
                    x2="394"
                    y2="78"
                    stroke="#d2d2d7"
                    strokeWidth="1.2"
                    strokeDasharray="4 4"
                  />
                  <text x="394" y="72" textAnchor="end" fontSize="10" fill="#6e6e73">
                    Base 61.3%
                  </text>

                  {/* ReST collapsing curve */}
                  <path
                    d="M 36 78 L 124 48 L 212 67 L 300 98 L 388 124"
                    fill="none"
                    stroke="#aeaeb2"
                    strokeWidth="2"
                    strokeDasharray="5 4"
                  />
                  <text
                    x="376"
                    y="113"
                    textAnchor="end"
                    fontSize="10"
                    fill="#6e6e73"
                    stroke="#ffffff"
                    strokeWidth="3"
                    paintOrder="stroke"
                  >
                    ReST 44.6%
                  </text>

                  {/* SOLVER monotonic curve */}
                  <path
                    d="M 36 78 L 124 54 L 212 49 L 300 47 L 388 40"
                    fill="none"
                    stroke="#0071e3"
                    strokeWidth="3"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                  <text
                    x="388"
                    y="28"
                    textAnchor="end"
                    fontSize="11.5"
                    fontWeight="600"
                    fill="#0071e3"
                  >
                    SOLVER 73.3%
                  </text>

                  {/* Active glowing generation dot */}
                  {(() => {
                    const pts = [
                      [36, 78],
                      [124, 54],
                      [212, 49],
                      [300, 47],
                      [388, 40],
                    ]
                    const [cx, cy] = pts[genIdx]
                    return (
                      <g>
                        <line
                          x1={cx}
                          y1="14"
                          x2={cx}
                          y2="132"
                          stroke="#0071e3"
                          strokeWidth="1"
                          strokeDasharray="2 3"
                          opacity="0.4"
                        />
                        <circle cx={cx} cy={cy} r="6.5" fill="#0071e3" stroke="#ffffff" strokeWidth="2.5" />
                      </g>
                    )
                  })()}

                  {/* X ticks */}
                  {HERO_GENS.map((g, i) => (
                    <text
                      key={g.label}
                      x={36 + i * 88}
                      y="142"
                      textAnchor="middle"
                      fontSize="10.5"
                      fontWeight={i === genIdx ? "600" : "400"}
                      fill={i === genIdx ? "#1d1d1f" : "#6e6e73"}
                    >
                      {g.label}
                    </text>
                  ))}
                </svg>
              </div>

              <div className="grid grid-cols-3 gap-2.5 text-center">
                <div className="rounded-[18px] bg-white px-3 py-3">
                  <div className="tabular-nums text-lg font-semibold tracking-tight text-[var(--ink)] sm:text-xl">
                    88.0%
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ink2)]">Full 10-Task</div>
                </div>
                <div className="rounded-[18px] bg-white px-3 py-3">
                  <div className="tabular-nums text-lg font-semibold tracking-tight text-[var(--blue)] sm:text-xl">
                    5.2%
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ink2)]">M6 Forgetting</div>
                </div>
                <div className="rounded-[18px] bg-white px-3 py-3">
                  <div className="tabular-nums text-lg font-semibold tracking-tight text-[var(--ink)] sm:text-xl">
                    1.0×
                  </div>
                  <div className="mt-0.5 text-[11px] text-[var(--ink2)]">Inference Cost</div>
                </div>
              </div>
            </div>
          </div>

          {/* Cupertino circular Play/Pause media toggle */}
          <button
            type="button"
            className="sm-vbtn absolute right-4 bottom-4"
            aria-label={playing ? "Pause hero animation" : "Play hero animation"}
            onClick={() => setPlaying((p) => !p)}
          >
            {playing ? (
              <svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true">
                <path d="M4 2.5h3.4v13H4zM10.6 2.5H14v13h-3.4z" fill="currentColor" />
              </svg>
            ) : (
              <svg viewBox="0 0 18 18" width="16" height="16" aria-hidden="true">
                <path d="M5 2.5v13l11-6.5z" fill="currentColor" />
              </svg>
            )}
          </button>
        </div>

        {/* Overlapping frosted-glass Cupertino summary capsule (.sm-buy) */}
        <div className="sm-buy">
          <p className="m-0 text-[14px] leading-[1.42] font-semibold tracking-[-0.01em] text-[var(--ink)] sm:text-[15px]">
            88.0% full 10-task success &nbsp;|&nbsp; 1.0× inference.
            <span className="block font-normal text-[var(--ink2)]">
              One Action-Expert LoRA across 450M to 3.3B VLAs.
            </span>
          </p>
          <a
            className="ml-auto inline-flex h-[44px] flex-none items-center justify-center rounded-full bg-[var(--blue)] px-[22px] text-[16px] font-normal text-white no-underline transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--blue-hover)] active:scale-[0.97]"
            href={PAPER_META.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            Paper
          </a>
        </div>
      </div>
    </section>
  )
}
