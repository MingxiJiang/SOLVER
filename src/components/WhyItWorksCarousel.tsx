import { useRef } from "react"

export function WhyItWorksCarousel() {
  const trackRef = useRef<HTMLDivElement>(null)

  function scrollByCard(dir: -1 | 1) {
    const track = trackRef.current
    if (!track) return
    const delta = Math.min(460, track.clientWidth * 0.78) * dir
    track.scrollBy({ left: delta, behavior: "smooth" })
  }

  return (
    <section id="why" className="sec clip bg-[var(--page)]">
      <div className="wrap">
        <h2 className="hl-head rv">Why it works.</h2>
      </div>

      <div className="track mt-10" ref={trackRef}>
        {/* Wide Tile 1: Causal Splitting & Ablation Proof */}
        <article className="flex min-h-[520px] w-[min(86vw,350px)] flex-col rounded-[28px] bg-[var(--band)] px-7 pt-8 pb-7 sm:min-h-[590px] sm:w-[min(830px,72vw)] sm:px-9 sm:pt-10 sm:pb-9">
          <h3 className="m-0 font-[family-name:var(--display)] text-[17px] leading-[1.24] font-semibold tracking-[-0.01em] text-[var(--ink)]">
            Causal splitting breaks the prefix ratchet
          </h3>
          <span className="tabular-nums my-4 block font-[family-name:var(--display)] text-[44px] leading-none font-semibold tracking-[-0.02em] text-[var(--ink)] sm:my-5 sm:text-[68px]">
            +20.0 pp
          </span>
          <p className="m-0 text-[15px] leading-[1.47] text-[var(--ink2)] sm:text-[17px]">
            <strong className="font-medium text-[var(--ink)]">above Archive-Only control</strong> on
            3-seed π0.5 LIBERO. Removing any single operator lowers unseen success rate.
          </p>

          {/* Dual minimalist inline SVG plots */}
          <div className="mt-7 grid flex-1 grid-cols-1 gap-6 sm:grid-cols-2">
            <div className="flex flex-col justify-end">
              <svg
                viewBox="0 0 340 210"
                width={340}
                height={210}
                role="img"
                aria-label="Shared-prefix conditional flow matching loss escalating under unsplit RL ratchet while staying bounded under SOLVER"
                className="h-auto w-full"
              >
                <text x="2" y="14" fontSize="10.5" fontFamily="var(--mono)" fill="#6e6e73">
                  SHARED-PREFIX LOSS (↓)
                </text>
                <line x1="32" y1="176" x2="324" y2="176" stroke="#d2d2d7" strokeWidth="1" />
                {[0.2, 0.5, 0.8].map((v) => {
                  const y = 176 - ((v - 0.1) / 0.8) * 140
                  return (
                    <g key={v}>
                      <line x1="27" y1={y} x2="32" y2={y} stroke="#6e6e73" strokeWidth="1" />
                      <text x="22" y={y + 3.5} textAnchor="end" fontSize="10" fill="#6e6e73">
                        {v.toFixed(1)}
                      </text>
                    </g>
                  )
                })}
                {/* Grönwall tube band */}
                <rect x="32" y="143" width="292" height="24" fill="#e8e8ed" />
                {/* Unsplit Ratchet */}
                <path
                  d="M 40 151 L 110 138 L 180 116 L 250 88 L 316 54"
                  fill="none"
                  stroke="#d93829"
                  strokeWidth="2.4"
                  strokeDasharray="5 4"
                />
                <text x="316" y="44" textAnchor="end" fontSize="12" fontWeight="600" fill="#d93829">
                  Unsplit RL ratchet
                </text>
                {/* SOLVER bounded */}
                <path
                  d="M 40 151 L 110 154 L 180 156 L 250 157 L 316 159"
                  fill="none"
                  stroke="#0071e3"
                  strokeWidth="3"
                  strokeLinecap="round"
                />
                <text x="316" y="146" textAnchor="end" fontSize="12" fontWeight="600" fill="#0071e3">
                  SOLVER anchored tube
                </text>
                {["Base", "G1", "G2", "G3", "G4"].map((g, i) => (
                  <text
                    key={g}
                    x={40 + i * 69}
                    y="194"
                    textAnchor="middle"
                    fontSize="10.5"
                    fill="#6e6e73"
                  >
                    {g}
                  </text>
                ))}
              </svg>
            </div>

            <div className="flex flex-col justify-end">
              <svg
                viewBox="0 0 340 210"
                width={340}
                height={210}
                role="img"
                aria-label="Causal ablation comparison on π0.5 3-Task LIBERO showing full SOLVER at 63.8% ahead of every ablated variant"
                className="h-auto w-full"
              >
                <text x="2" y="14" fontSize="10.5" fontFamily="var(--mono)" fill="#6e6e73">
                  OPERATOR ABLATIONS (3-TASK SR)
                </text>
                {[
                  { label: "Full SOLVER", val: 63.75, blue: true },
                  { label: "w/o Competence Gate", val: 53.75, blue: false },
                  { label: "w/o Prefix Guard", val: 53.75, blue: false },
                  { label: "w/o Failure Repulsion", val: 52.08, blue: false },
                  { label: "w/o Polar-Cone", val: 50.0, blue: false },
                  { label: "Archive-Only", val: 43.75, blue: false },
                ].map((bar, idx) => {
                  const y = 34 + idx * 28
                  const barW = (bar.val / 70) * 165
                  return (
                    <g key={bar.label}>
                      <text
                        x="130"
                        y={y + 12}
                        textAnchor="end"
                        fontSize="11"
                        fontWeight={bar.blue ? "600" : "400"}
                        fill={bar.blue ? "#1d1d1f" : "#6e6e73"}
                      >
                        {bar.label}
                      </text>
                      <rect
                        x="138"
                        y={y}
                        width={barW}
                        height="16"
                        rx="4"
                        fill={bar.blue ? "#0071e3" : "#d2d2d7"}
                      />
                      <text
                        x={144 + barW}
                        y={y + 12}
                        fontSize="11"
                        fontWeight={bar.blue ? "600" : "500"}
                        fill={bar.blue ? "#0071e3" : "#6e6e73"}
                        className="tabular-nums"
                      >
                        {bar.val.toFixed(1)}%
                      </text>
                    </g>
                  )
                })}
              </svg>
            </div>
          </div>
        </article>

        {/* Tile 2: Competence Gating Across 7x Scale */}
        <article className="flex min-h-[520px] w-[min(86vw,350px)] flex-col rounded-[28px] bg-[var(--band)] px-7 pt-8 pb-7 sm:min-h-[590px] sm:w-[410px] sm:px-9 sm:pt-10 sm:pb-9">
          <h3 className="m-0 font-[family-name:var(--display)] text-[17px] leading-[1.24] font-semibold tracking-[-0.01em] text-[var(--ink)]">
            Competence gating adapts across 7× model scale
          </h3>
          <span className="tabular-nums my-4 block font-[family-name:var(--display)] text-[44px] leading-none font-semibold tracking-[-0.02em] text-[var(--ink)] sm:my-5 sm:text-[68px]">
            −12.5 pp
          </span>
          <p className="m-0 text-[15px] leading-[1.47] text-[var(--ink2)] sm:text-[17px]">
            <strong className="font-medium text-[var(--ink)]">collapse prevented on GR00T-3B</strong>{" "}
            by disabling repulsion when base competence exceeds 50%, while gaining{" "}
            <strong className="font-medium text-[var(--ink)]">+11.7 pp</strong> on under-solved π0.5.
          </p>

          <div className="mt-7 flex flex-1 items-end">
            <svg
              viewBox="0 0 330 215"
              width={330}
              height={215}
              role="img"
              aria-label="Automatic base competence gate separating exploration suites below 50% from consolidation suites above 50%"
              className="h-auto w-full"
            >
              <text x="2" y="14" fontSize="10.5" fontFamily="var(--mono)" fill="#6e6e73">
                BASE COMPETENCE GATE
              </text>
              {/* Exploration zone <= 50% */}
              <rect x="24" y="28" width="150" height="148" rx="8" fill="#0071e3" fillOpacity="0.08" />
              <text x="99" y="46" textAnchor="middle" fontSize="11" fontWeight="600" fill="#0071e3">
                Explore (≤ 50%)
              </text>
              <text x="99" y="61" textAnchor="middle" fontSize="10" fill="#6e6e73">
                Gated repulsion active
              </text>

              {/* Consolidation zone > 50% */}
              <rect x="180" y="28" width="136" height="148" rx="8" fill="#e8e8ed" />
              <text x="248" y="46" textAnchor="middle" fontSize="11" fontWeight="600" fill="#1d1d1f">
                Consolidate (&gt; 50%)
              </text>
              <text x="248" y="61" textAnchor="middle" fontSize="10" fill="#6e6e73">
                Pure velocity anchoring
              </text>

              {/* 50% gate divider */}
              <line
                x1="177"
                y1="26"
                x2="177"
                y2="180"
                stroke="#1d1d1f"
                strokeWidth="1.4"
                strokeDasharray="4 3"
              />
              <text x="177" y="196" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1d1d1f">
                50% base SR
              </text>

              {/* Plotted suites */}
              <circle cx="72" cy="112" r="6" fill="#0071e3" />
              <text x="72" y="100" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1d1d1f">
                π0.5 (+42.5)
              </text>

              <circle cx="114" cy="144" r="6" fill="#0071e3" />
              <text x="114" y="162" textAnchor="middle" fontSize="10.5" fill="#6e6e73">
                RoboTwin / 450M
              </text>

              <circle cx="248" cy="112" r="6" fill="#1d1d1f" />
              <text x="248" y="100" textAnchor="middle" fontSize="10.5" fontWeight="600" fill="#1d1d1f">
                GR00T-3B (60.7%)
              </text>
              <text x="248" y="132" textAnchor="middle" fontSize="10" fill="#d93829">
                Forced repel: −12.5 pp
              </text>
            </svg>
          </div>
        </article>

        {/* Tile 3: Zero Inference Overhead & Counterfactual Retention */}
        <article className="flex min-h-[520px] w-[min(86vw,350px)] flex-col rounded-[28px] bg-[var(--band)] px-7 pt-8 pb-7 sm:min-h-[590px] sm:w-[410px] sm:px-9 sm:pt-10 sm:pb-9">
          <h3 className="m-0 font-[family-name:var(--display)] text-[17px] leading-[1.24] font-semibold tracking-[-0.01em] text-[var(--ink)]">
            Zero test-time overhead, 98.3% OOD retention
          </h3>
          <span className="tabular-nums my-4 block font-[family-name:var(--display)] text-[44px] leading-none font-semibold tracking-[-0.02em] text-[var(--ink)] sm:my-5 sm:text-[68px]">
            &lt;0.1 ms
          </span>
          <p className="m-0 text-[15px] leading-[1.47] text-[var(--ink2)] sm:text-[17px]">
            <strong className="font-medium text-[var(--ink)]">
              cone projection per training step
            </strong>{" "}
            and <strong className="font-medium text-[var(--ink)]">1.0×</strong> standalone inference
            latency—lifting zero-shot LIBERO-PRO to 45.8%.
            <sup className="ml-0.5 text-[11px]">
              <a href="#fn4" className="text-inherit underline underline-offset-2">
                4
              </a>
            </sup>
          </p>

          <div className="mt-7 flex flex-1 items-end">
            <svg
              viewBox="0 0 330 215"
              width={330}
              height={215}
              role="img"
              aria-label="Zero-shot LIBERO-PRO counterfactual transfer showing SOLVER at 45.8% unseen success and 98.3% skill retention"
              className="h-auto w-full"
            >
              <text x="2" y="14" fontSize="10.5" fontFamily="var(--mono)" fill="#6e6e73">
                ZERO-SHOT LIBERO-PRO (24 TASKS)
              </text>
              <line x1="24" y1="176" x2="314" y2="176" stroke="#d2d2d7" strokeWidth="1" />

              {[
                { label: "Base", sr: 40.97, ret: "100%", x: 64, col: "#aeaeb2" },
                { label: "10T ReST", sr: 42.36, ret: "96.6%", x: 164, col: "#d2d2d7" },
                { label: "10T SOLVER", sr: 45.83, ret: "98.3%", x: 264, col: "#0071e3" },
              ].map((col) => {
                const h = ((col.sr - 34) / 14) * 124
                const y = 176 - h
                return (
                  <g key={col.label}>
                    <rect x={col.x - 28} y={y} width="56" height={h} rx="8" fill={col.col} />
                    <text
                      x={col.x}
                      y={y - 8}
                      textAnchor="middle"
                      fontSize="12.5"
                      fontWeight="600"
                      fill={col.col === "#0071e3" ? "#0071e3" : "#1d1d1f"}
                      className="tabular-nums"
                    >
                      {col.sr.toFixed(1)}%
                    </text>
                    <text
                      x={col.x}
                      y="194"
                      textAnchor="middle"
                      fontSize="11.5"
                      fontWeight={col.col === "#0071e3" ? "600" : "400"}
                      fill="#1d1d1f"
                    >
                      {col.label}
                    </text>
                    <text
                      x={col.x}
                      y="209"
                      textAnchor="middle"
                      fontSize="10"
                      fill="#6e6e73"
                      className="tabular-nums"
                    >
                      Ret. {col.ret}
                    </text>
                  </g>
                )
              })}
            </svg>
          </div>
        </article>
      </div>

      {/* Circular Carousel Arrows */}
      <div className="wrap mt-7 flex justify-end gap-4">
        <button
          type="button"
          onClick={() => scrollByCard(-1)}
          aria-label="Previous insight"
          className="grid size-9 place-items-center rounded-full border-0 bg-[var(--fill)] text-[var(--ink)] transition-[background-color,transform] duration-150 hover:bg-[var(--hair)] active:scale-[0.95]"
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path
              d="M10 3L5 8l5 5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
        <button
          type="button"
          onClick={() => scrollByCard(1)}
          aria-label="Next insight"
          className="grid size-9 place-items-center rounded-full border-0 bg-[var(--fill)] text-[var(--ink)] transition-[background-color,transform] duration-150 hover:bg-[var(--hair)] active:scale-[0.95]"
        >
          <svg viewBox="0 0 16 16" width="16" height="16" aria-hidden="true">
            <path
              d="M6 3l5 5-5 5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      </div>
    </section>
  )
}
