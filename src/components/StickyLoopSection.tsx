import { useEffect, useRef, useState } from "react"
import { PAPER_META } from "@/data/solverData"

const OPERATORS = [
  {
    id: 0,
    title: "Split & Guard",
    line1: "Gripper Guard protects multi-stage wins",
    line2: "Cliff detector isolates where a failure went wrong",
    tag: "Keep valid prefix · Fix failure cliff",
    summary:
      "Closed-gripper contact keeps full training weight across multi-stage grasps on winning rollouts. On failures, trajectory divergence anchors the valid approach prefix and pushes away only the mistake.",
  },
  {
    id: 1,
    title: "Anchor Velocity",
    line1: "Automatic competence gate across model scales",
    line2: "Velocity trust region bounds multi-step drift",
    tag: "Updates 1 Action-Expert LoRA",
    summary:
      "When base competence already exceeds 50%, SOLVER automatically turns off risky negative repulsion and consolidates via pure velocity anchoring—keeping multi-step action chunks from drifting.",
  },
  {
    id: 2,
    title: "Project Polar Cone",
    line1: "Joint safe-cone projection in under 0.1 ms",
    line2: "Inward cushion stops multi-step boundary drift",
    tag: "1.0× standalone LoRA at deployment",
    summary:
      "Each update is steered into the shared safe cone of all mastered core skills simultaneously with an inward safety cushion—deploying as one standard LoRA with zero extra latency.",
  },
] as const

function OperatorMiniDiagram({ opId }: { opId: number }) {
  if (opId === 0) {
    return (
      <svg
        viewBox="0 0 320 76"
        width={320}
        height={76}
        role="img"
        aria-label="Success trajectory stays 100% guarded while failed trajectory splits into kept prefix, repelled cliff, and trimmed tail"
        className="block h-auto w-full max-w-[320px]"
      >
        {/* Row 1: Success rollout */}
        <text x="2" y="16" fontSize="10" fontWeight="600" fill="#1d1d1f">
          Success rollout
        </text>
        <text x="318" y="16" textAnchor="end" fontSize="9.5" fontWeight="600" fill="#0071e3">
          100% guarded
        </text>
        <rect x="2" y="22" width="316" height="12" rx="6" fill="#0071e3" />

        {/* Row 2: Failed rollout split */}
        <text x="2" y="50" fontSize="10" fontWeight="600" fill="#1d1d1f">
          Failed rollout
        </text>
        <text x="142" y="50" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#d93829">
          Divergence split
        </text>
        <rect x="2" y="56" width="136" height="12" rx="6" fill="#0071e3" />
        <rect x="142" y="56" width="100" height="12" rx="4" fill="#d93829" />
        <rect x="246" y="56" width="72" height="12" rx="6" fill="#d2d2d7" />
        <line
          x1="140"
          y1="52"
          x2="140"
          y2="72"
          stroke="#1d1d1f"
          strokeWidth="1.6"
          strokeDasharray="2 2"
        />
        <text x="70" y="65" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#ffffff">
          Keep prefix
        </text>
        <text x="192" y="65" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#ffffff">
          Fix cliff
        </text>
        <text x="282" y="65" textAnchor="middle" fontSize="8.5" fontWeight="600" fill="#6e6e73">
          Trim tail
        </text>
      </svg>
    )
  }

  if (opId === 1) {
    return (
      <svg
        viewBox="0 0 320 76"
        width={320}
        height={76}
        role="img"
        aria-label="Anchored action chunk stays smoothly inside the safe velocity tube while unanchored updates drift away"
        className="block h-auto w-full max-w-[320px]"
      >
        {/* Safe velocity tube */}
        <path
          d="M 14 42 Q 160 32 304 42 L 304 60 Q 160 50 14 60 Z"
          fill="#0071e3"
          fillOpacity="0.14"
        />
        <path
          d="M 14 42 Q 160 32 304 42"
          fill="none"
          stroke="#0071e3"
          strokeOpacity="0.35"
          strokeWidth="1"
          strokeDasharray="3 3"
        />
        <path
          d="M 14 60 Q 160 50 304 60"
          fill="none"
          stroke="#0071e3"
          strokeOpacity="0.35"
          strokeWidth="1"
          strokeDasharray="3 3"
        />

        {/* Unanchored drift */}
        <path
          d="M 18 51 Q 130 44 212 24 T 302 10"
          fill="none"
          stroke="#d93829"
          strokeWidth="2"
          strokeDasharray="4 3"
          strokeLinecap="round"
        />
        <text x="298" y="24" textAnchor="end" fontSize="9.5" fontWeight="600" fill="#d93829">
          Unanchored drift
        </text>

        {/* Anchored SOLVER trajectory */}
        <path
          d="M 18 51 Q 160 41 302 51"
          fill="none"
          stroke="#0071e3"
          strokeWidth="2.8"
          strokeLinecap="round"
        />
        <circle cx="18" cy="51" r="3.5" fill="#1d1d1f" />
        <circle cx="302" cy="51" r="4" fill="#0071e3" stroke="#ffffff" strokeWidth="1.5" />

        <text x="14" y="72" fontSize="9" fill="#6e6e73">
          Step 1
        </text>
        <text x="160" y="72" textAnchor="middle" fontSize="9.5" fontWeight="600" fill="#0071e3">
          Safe velocity tube
        </text>
        <text x="304" y="72" textAnchor="end" fontSize="9" fill="#6e6e73">
          Step 16
        </text>
      </svg>
    )
  }

  return (
    <svg
      viewBox="0 0 320 76"
      width={320}
      height={76}
      role="img"
      aria-label="Raw update outside cone projects onto the boundary and steps inward with a safety cushion into the blue safe cone"
      className="block h-auto w-full max-w-[320px]"
    >
      {/* Safe cone wedge */}
      <path
        d="M 48 56 L 210 10 A 168 168 0 0 1 232 48 Z"
        fill="#0071e3"
        fillOpacity="0.14"
      />
      <line x1="48" y1="56" x2="210" y2="10" stroke="#0071e3" strokeWidth="1.3" strokeDasharray="3 3" />
      <line x1="48" y1="56" x2="232" y2="48" stroke="#0071e3" strokeWidth="1.3" strokeDasharray="3 3" />
      <text x="198" y="25" fontSize="9.5" fontWeight="600" fill="#0071e3">
        Safe cone
      </text>

      {/* Raw pull outside cone */}
      <line x1="48" y1="56" x2="184" y2="69" stroke="#d93829" strokeWidth="2" strokeDasharray="4 3" />
      <circle cx="184" cy="69" r="3.5" fill="#d93829" />
      <text x="192" y="72" fontSize="9.5" fontWeight="600" fill="#d93829">
        Raw pull
      </text>

      {/* Projection + green cushion */}
      <line x1="184" y1="69" x2="185" y2="50" stroke="#86868b" strokeWidth="1.3" strokeDasharray="2 2" />
      <line x1="185" y1="50" x2="182" y2="36" stroke="#00825a" strokeWidth="2.4" />
      <text x="236" y="42" fontSize="9.5" fontWeight="600" fill="#00825a">
        + Cushion
      </text>

      {/* Final SOLVER safe vector */}
      <line x1="48" y1="56" x2="182" y2="36" stroke="#0071e3" strokeWidth="2.8" strokeLinecap="round" />
      <circle cx="182" cy="36" r="4.2" fill="#0071e3" stroke="#ffffff" strokeWidth="1.5" />
      <circle cx="48" cy="56" r="3.5" fill="#1d1d1f" />
    </svg>
  )
}

export function StickyLoopSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const [litStage, setLitStage] = useState<number>(3)
  const [selectedOp, setSelectedOp] = useState<number>(2)

  useEffect(() => {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduceMotion) {
      setLitStage(3)
      return
    }

    let raf = 0
    const update = () => {
      const sec = sectionRef.current
      const card = cardRef.current
      if (!sec || !card) return

      const desktop = window.innerWidth >= 735
      if (!desktop) {
        setLitStage(3)
        return
      }

      const rect = sec.getBoundingClientRect()
      const total = Math.max(1, sec.offsetHeight - window.innerHeight)
      const p = Math.max(0, Math.min(1, -rect.top / total))

      const openFrac = Math.min(1, p / 0.38)
      const eased = 1 - Math.pow(1 - openFrac, 3)
      const iy = (1 - eased) * 7.5
      const ix = (1 - eased) * 8.5
      const ir = (1 - eased) * 28

      card.style.setProperty("--iy", `${iy.toFixed(2)}%`)
      card.style.setProperty("--ix", `${ix.toFixed(2)}%`)
      card.style.setProperty("--ir", `${ir.toFixed(1)}px`)

      if (p < 0.28) setLitStage(0)
      else if (p < 0.5) setLitStage(1)
      else if (p < 0.72) setLitStage(2)
      else setLitStage(3)
    }

    const onScroll = () => {
      cancelAnimationFrame(raf)
      raf = requestAnimationFrame(update)
    }

    update()
    window.addEventListener("scroll", onScroll, { passive: true })
    window.addEventListener("resize", onScroll, { passive: true })
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener("scroll", onScroll)
      window.removeEventListener("resize", onScroll)
    }
  }, [])

  const inspected = OPERATORS[selectedOp]

  return (
    <section
      id="loop"
      ref={sectionRef}
      className="sm-lp"
      aria-label="How SOLVER works"
    >
      <div className="sm-lp-stage">
        <div className="sm-lp-card" ref={cardRef}>
          <div className="mx-auto max-w-[780px] text-center">
            <p className="eyebrow">How it works</p>
            <h2 className="hx">
              One LoRA.{" "}
              <br />
              Three operators.
            </h2>
            <p className="lede mx-auto mt-5 max-w-[46ch]">
              The vision-language backbone stays frozen in BF16.{" "}
              <b>One FP32 Action-Expert LoRA evolves across generations at 1.0× inference.</b>
            </p>
          </div>

          {/* Cupertino 3-Node Closed-Loop Architecture Diagram */}
          <div className="mx-auto mt-10 w-full max-w-[1040px]">
            {/* Closed-loop return arrow bar (desktop) */}
            <div
              className="mb-3 hidden items-center justify-center gap-3 text-xs font-medium transition-opacity duration-500 ease-[var(--ease)] md:flex"
              style={{
                opacity: litStage >= 3 ? 1 : 0.25,
                color: litStage >= 3 ? "var(--blue)" : "var(--ink2)",
              }}
            >
              <span className="h-[1.5px] w-24 bg-current opacity-50" />
              <span>Updated 1.0× LoRA collects the next generation of rollouts</span>
              <span className="h-[1.5px] w-24 bg-current opacity-50" />
            </div>

            <div className="grid grid-cols-1 gap-4 md:grid-cols-3 md:gap-5">
              {OPERATORS.map((op, idx) => {
                const lit = idx <= litStage
                const active = selectedOp === idx
                return (
                  <button
                    key={op.id}
                    type="button"
                    onClick={() => {
                      setSelectedOp(idx)
                      setLitStage(3)
                    }}
                    aria-pressed={active}
                    className="flex flex-col justify-between gap-4 rounded-[22px] bg-[var(--page)] p-6 text-left transition-[opacity,box-shadow,transform] duration-400 ease-[var(--ease)] active:scale-[0.99]"
                    style={{
                      opacity: lit ? 1 : 0.34,
                      boxShadow: active
                        ? "0 0 0 2px var(--blue), 0 12px 32px rgba(0, 113, 227, 0.08)"
                        : "0 0 0 1px rgba(0, 0, 0, 0.04)",
                    }}
                  >
                    <div className="flex flex-col gap-2">
                      <div className="flex items-center justify-between">
                        <span className="font-[family-name:var(--display)] text-[22px] leading-tight font-semibold tracking-[-0.015em] text-[var(--ink)]">
                          {op.title}
                        </span>
                        <span
                          className="tabular-nums grid size-6 place-items-center rounded-full font-mono text-[11px] font-semibold"
                          style={{
                            backgroundColor: active ? "var(--blue)" : "var(--fill)",
                            color: active ? "#ffffff" : "var(--ink2)",
                          }}
                        >
                          {idx + 1}
                        </span>
                      </div>
                      <p className="m-0 text-[14px] leading-[1.45] text-[var(--ink2)]">
                        {op.line1}
                        <br />
                        {op.line2}
                      </p>
                    </div>

                    <div className="flex items-center justify-between border-t border-[var(--fill)] pt-3 text-[12px] font-medium text-[var(--blue)]">
                      <span>{op.tag}</span>
                    </div>
                  </button>
                )
              })}
            </div>

            {/* Selected Operator Visual Schematic Strip (Zero Equations) */}
            <div className="mt-5 flex min-w-0 max-w-full flex-col justify-between gap-5 rounded-[20px] bg-[var(--page)] px-5 py-4 sm:px-6 lg:flex-row lg:items-center">
              <div className="min-w-0 max-w-[54ch] text-left">
                <span className="text-xs font-semibold text-[var(--blue)]">
                  Operator {inspected.id + 1} · {inspected.title}
                </span>
                <p className="m-0 mt-1 text-[13.5px] leading-[1.52] text-[var(--ink2)]">
                  {inspected.summary}
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-4 text-xs font-medium">
                  {inspected.id === 2 ? (
                    <a
                      href="#cone"
                      className="text-[var(--blue)] no-underline hover:underline"
                    >
                      Interactive cone below ↓
                    </a>
                  ) : null}
                  <a
                    href={PAPER_META.pdfUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[var(--ink2)] no-underline hover:text-[var(--blue)] hover:underline"
                  >
                    Formal details in Paper §3 ›
                  </a>
                </div>
              </div>
              <div className="flex w-full shrink-0 items-center justify-center rounded-[14px] bg-[var(--band)] px-4 py-3 lg:w-[344px]">
                <OperatorMiniDiagram opId={inspected.id} />
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
