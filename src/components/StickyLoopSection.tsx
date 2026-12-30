import { useState } from "react"
import { PAPER_META } from "@/data/solverData"

interface StickyLoopSectionProps {
  onOpenFigure2: () => void
}

const OPERATORS = [
  {
    id: 0,
    title: "Divergence Split & Gripper Guard",
    line1: "Proprioceptive guard preserves completed closed-gripper subgoals.",
    line2: "Standardized joint dispersion locates post-divergence failure cliffs.",
    summary:
      "On successful rollouts, sustained closed-gripper contact prevents stall heuristics from down-weighting completed multi-stage subgoals. On failed rollouts, standardized proprioceptive distance against archived successes anchors the valid prefix [0, c_pre) and restricts negative repulsion to the active error window [t_div, t_end) without external VLM judges.",
    sectionRef: "Paper §4.1",
  },
  {
    id: 1,
    title: "Flow-ODE Velocity Trust Region",
    line1: "Empirical-Bayes partition separates Core Anchors from Frontiers.",
    line2: "Grönwall velocity anchoring bounds multi-step action-chunk drift.",
    summary:
      "Observed success counts partition tasks into Core Anchors and Frontiers without manual retuning. Finite-Cp velocity anchoring bounds integrated H-step Flow-ODE action-chunk drift (Proposition 4.1), while the automatic base-competence gate disables negative repulsion on majority-solved suites such as GR00T-3B (60.7% smoothed practice competence), running pure-CFM consolidation with velocity anchoring.",
    sectionRef: "Paper §4.2",
  },
  {
    id: 2,
    title: "Multi-Anchor Polar-Cone QP",
    line1: "M×M dual QP guards all Core Anchors jointly in under 0.1 ms.",
    line2: "Lyapunov restoring barrier bounds second-order curvature drift.",
    summary:
      "Phase II projects frontier gradients onto the joint polar cone of all M Core-Anchor velocity-drift gradients in under 0.1 ms per training step, adding an inward Lyapunov restoring barrier (Proposition 4.2) so multi-step updates stay inside a dissipative invariant tube within one standalone 1.0× LoRA.",
    sectionRef: "Paper §4.3",
  },
] as const

export function StickyLoopSection({ onOpenFigure2 }: StickyLoopSectionProps) {
  const [selectedOp, setSelectedOp] = useState<number>(0)
  const inspected = OPERATORS[selectedOp]

  return (
    <section id="method" className="sec band" aria-label="SOLVER methodology">
      <div className="wrap-copy text-center">
        <p className="eyebrow rv">Methodology</p>
        <h2 className="hx rv">
          One Action-Expert LoRA.{" "}
          <br />
          Three operators.
        </h2>
        <p className="lede rv mt-7 sm:mt-9">
          SOLVER freezes the BF16 vision-language backbone and updates a single FP32 Action-Expert
          LoRA from binary task outcomes, deploying directly at 1.0× base policy latency.
        </p>
      </div>

      <div className="wrap-mid rv mt-12 sm:mt-16">
        {/* Unified Desktop Architectural Closed-Loop Flow Diagram */}
        <div className="mb-5 hidden md:block">
          <svg
            viewBox="0 0 1000 176"
            width={1000}
            height={176}
            role="img"
            aria-label="Closed-loop three-operator SOLVER architecture diagram with feedback arrow returning the updated 1.0x LoRA to collect the next generation"
            className="block h-auto w-full"
          >
            <defs>
              <marker
                id="loop-arrow-blue"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#0071e3" />
              </marker>
              <marker
                id="loop-arrow-ink"
                viewBox="0 0 10 10"
                refX="8"
                refY="5"
                markerWidth="6.5"
                markerHeight="6.5"
                orient="auto"
              >
                <path d="M 0 1 L 10 5 L 0 9 z" fill="#6e6e73" />
              </marker>
            </defs>

            {/* Top closed-loop feedback path from Stage 3 back to Stage 1 */}
            <path
              d="M 835 66 L 835 30 Q 835 18 823 18 L 177 18 Q 165 18 165 30 L 165 58"
              fill="none"
              stroke="#0071e3"
              strokeWidth="1.8"
              strokeDasharray="5 4"
              markerEnd="url(#loop-arrow-blue)"
            />
            <rect x="330" y="6" width="340" height="24" rx="12" fill="#f5f5f7" />
            <text
              x="500"
              y="22"
              textAnchor="middle"
              fontSize="12"
              fontWeight="600"
              fill="#0071e3"
            >
              Standalone 1.0× LoRA collects Generation r + 1 rollouts
            </text>

            {/* Stage 1 -> Stage 2 forward arrow */}
            <line
              x1="316"
              y1="118"
              x2="348"
              y2="118"
              stroke="#6e6e73"
              strokeWidth="1.8"
              markerEnd="url(#loop-arrow-ink)"
            />
            {/* Stage 2 -> Stage 3 forward arrow */}
            <line
              x1="652"
              y1="118"
              x2="684"
              y2="118"
              stroke="#6e6e73"
              strokeWidth="1.8"
              markerEnd="url(#loop-arrow-ink)"
            />

            {/* Three Stage Nodes */}
            {[
              {
                x: 16,
                idx: 0,
                step: "Stage 1",
                title: "Split & Guard",
                sub: "Proprioceptive prefix & cliff split",
              },
              {
                x: 352,
                idx: 1,
                step: "Stage 2",
                title: "Velocity Trust Region",
                sub: "Core/Frontier gate & Flow-ODE anchor",
              },
              {
                x: 688,
                idx: 2,
                step: "Stage 3",
                title: "Polar-Cone Dual QP",
                sub: "Joint projection & Lyapunov barrier",
              },
            ].map((node) => {
              const active = selectedOp === node.idx
              return (
                <g
                  key={node.step}
                  role="button"
                  tabIndex={0}
                  aria-label={`Inspect ${node.title}`}
                  style={{ cursor: "pointer" }}
                  onClick={() => setSelectedOp(node.idx)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault()
                      setSelectedOp(node.idx)
                    }
                  }}
                >
                  <rect
                    x={node.x}
                    y="66"
                    width="296"
                    height="104"
                    rx="18"
                    fill="#ffffff"
                    stroke={active ? "#0071e3" : "#e5e5ea"}
                    strokeWidth={active ? "2" : "1"}
                  />
                  <text
                    x={node.x + 20}
                    y="92"
                    fontSize="11.5"
                    fontWeight="600"
                    fill={active ? "#0071e3" : "#6e6e73"}
                  >
                    {node.step}
                  </text>
                  <text
                    x={node.x + 20}
                    y="120"
                    fontSize="18"
                    fontWeight="600"
                    fill="#1d1d1f"
                  >
                    {node.title}
                  </text>
                  <text x={node.x + 20} y="146" fontSize="12.5" fill="#6e6e73">
                    {node.sub}
                  </text>
                </g>
              )
            })}
          </svg>
        </div>

        {/* Mobile / Compact Interactive Stage Selector */}
        <div className="grid grid-cols-1 gap-3 md:hidden">
          {OPERATORS.map((op, idx) => {
            const active = selectedOp === idx
            return (
              <button
                key={op.id}
                type="button"
                aria-pressed={active}
                onClick={() => setSelectedOp(idx)}
                className="flex flex-col gap-1.5 rounded-[20px] bg-[var(--page)] p-5 text-left transition-[box-shadow,transform] duration-200 ease-[var(--ease-out)] active:scale-[0.99]"
                style={{
                  boxShadow: active
                    ? "0 0 0 2px var(--blue)"
                    : "0 0 0 1px rgba(0, 0, 0, 0.05)",
                }}
              >
                <span className="text-xs font-semibold text-[var(--blue)]">Stage {idx + 1}</span>
                <span className="font-[family-name:var(--display)] text-[19px] font-semibold text-[var(--ink)]">
                  {op.title}
                </span>
                <span className="text-[13.5px] leading-[1.48] text-[var(--ink2)]">
                  {op.line1} {op.line2}
                </span>
              </button>
            )
          })}
        </div>

        {/* Selected Operator Technical Explanation Bar */}
        <div className="mt-4 flex flex-col justify-between gap-5 rounded-[22px] bg-[var(--page)] px-6 py-5 text-left lg:flex-row lg:items-center">
          <div className="max-w-[66ch]">
            <span className="text-xs font-semibold text-[var(--blue)]">
              Stage {inspected.id + 1}: {inspected.title}
            </span>
            <p className="m-0 mt-1.5 text-[14.5px] leading-[1.58] text-[var(--ink2)]">
              {inspected.summary}
            </p>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-4 text-[13.5px] font-medium">
            <button
              type="button"
              onClick={onOpenFigure2}
              className="inline-flex min-h-[40px] items-center border-0 bg-transparent p-0 text-[var(--blue)] hover:underline"
            >
              View Figure 2 schematic ›
            </button>
            <a
              href={PAPER_META.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-[40px] items-center text-[var(--ink2)] no-underline hover:text-[var(--blue)] hover:underline"
            >
              {inspected.sectionRef} ›
            </a>
          </div>
        </div>
      </div>
    </section>
  )
}
