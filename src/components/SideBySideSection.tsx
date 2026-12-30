interface SideBySideSectionProps {
  onOpenArchive: () => void
}

const COMPARE_ROWS = [
  {
    label: "Credit assignment",
    leftBig: "",
    leftSub: "Uniform whole-trajectory reward or penalty across every step",
    rightBig: "",
    rightSub: "Proprioceptive Gripper Guard on wins + dimensionless cliff split on failures",
  },
  {
    label: "External verifiers & search",
    leftBig: "None",
    leftSub: "binary task outcome",
    rightBig: "None",
    rightSub: "binary outcome · zero VLM judges",
  },
  {
    label: "Test-time inference",
    leftBig: "1.0×",
    leftSub: "single LoRA adapter",
    rightBig: "1.0×",
    rightSub: "standalone LoRA (<0.1 ms cone projection)",
  },
  {
    label: "4-Gen GR00T-3B (Target-4 / Full 10T)",
    leftBig: "63.8% / 77.0%",
    leftSub: "oscillates; below Base 82.5%",
    rightBig: "73.3% / 88.0%",
    rightSub: "sole monotonic method across 4 rounds",
  },
  {
    label: "Mastered-6 forgetting (GR00T-3B)",
    leftBig: "12.9%–33.6%",
    leftSub: "SimpleVLA-RL to ReST+PCGrad",
    rightBig: "5.2%",
    rightSub: "3.5% at Gen 2",
  },
  {
    label: "10-Task π0.5 Core Task 38",
    leftBig: "31.7%",
    leftSub: "−40.0 pp crash (0% Seed-2 wipe)",
    rightBig: "69.2%",
    rightSub: "+37.5 pp advantage · monotonic on 3/3 seeds",
  },
  {
    label: "Zero-shot 24-Task LIBERO-PRO",
    leftBig: "42.4%",
    leftSub: "96.6% retention (10-Task ReST)",
    rightBig: "45.8%",
    rightSub: "98.3% retention · 5W / 0L vs. ReST",
  },
] as const

export function SideBySideSection({ onOpenArchive }: SideBySideSectionProps) {
  return (
    <section id="side" className="sec band">
      <div className="wrap-mid">
        <h2 className="hl-head rv">Side by side.</h2>

        <div className="rv mt-12 rounded-[28px] bg-[var(--page)] px-4 pt-10 pb-3 sm:mt-14 sm:px-16 sm:pt-16 sm:pb-6">
          {/* Column Heads */}
          <div className="grid grid-cols-2 gap-4 text-center sm:gap-12">
            <div>
              <h3 className="m-0 font-[family-name:var(--display)] text-[22px] leading-[1.12] font-semibold tracking-[-0.015em] text-[var(--ink)] sm:text-[32px]">
                Prior VLA RSI
              </h3>
              <p className="m-0 mt-2 text-[12px] text-[var(--ink2)] sm:text-[14px]">
                SimpleVLA-RL · FPO · ReST+PCGrad
              </p>
            </div>
            <div>
              <h3
                translate="no"
                className="m-0 font-[family-name:var(--display)] text-[22px] leading-[1.12] font-semibold tracking-[-0.015em] text-[var(--blue)] sm:text-[32px]"
              >
                SOLVER
              </h3>
              <p className="m-0 mt-2 text-[12px] text-[var(--ink2)] sm:text-[14px]">
                Single Action-Expert LoRA
              </p>
            </div>
          </div>

          {/* Spec Rows */}
          {COMPARE_ROWS.map((row) => (
            <div
              key={row.label}
              className="mt-5 border-t border-[var(--hair)] pt-5 pb-4 text-center sm:mt-6 sm:pt-6 sm:pb-6"
            >
              <h4 className="m-0 mb-3 text-[12px] font-medium text-[var(--ink2)] sm:text-[14px]">
                {row.label}
              </h4>
              <div className="grid grid-cols-2 gap-4 sm:gap-12">
                <div className="text-[14px] leading-[1.43] text-[var(--ink)] sm:text-[17px]">
                  {row.leftBig ? (
                    <strong className="tabular-nums mb-1 block font-[family-name:var(--display)] text-[22px] leading-[1.15] font-semibold tracking-[-0.015em] text-[var(--ink2)] sm:text-[32px]">
                      {row.leftBig}
                    </strong>
                  ) : null}
                  <span className="text-[var(--ink2)]">{row.leftSub}</span>
                </div>

                <div className="text-[14px] leading-[1.43] text-[var(--ink)] sm:text-[17px]">
                  {row.rightBig ? (
                    <strong className="tabular-nums mb-1 block font-[family-name:var(--display)] text-[22px] leading-[1.15] font-semibold tracking-[-0.015em] text-[var(--ink)] sm:text-[32px]">
                      {row.rightBig}
                    </strong>
                  ) : null}
                  <span>{row.rightSub}</span>
                </div>
              </div>
            </div>
          ))}
        </div>

        {/* Sticky Frosted Glass CTA Pill (SuperMimic .sticky-cta) */}
        <div className="sticky bottom-5 z-10 mt-10 flex justify-center pointer-events-none">
          <button
            type="button"
            onClick={onOpenArchive}
            className="pointer-events-auto inline-flex h-[48px] items-center gap-1.5 rounded-full border-0 bg-[rgba(232,232,237,0.92)] px-6 text-[15px] font-medium text-[var(--ink)] shadow-[0_0_0_1px_rgba(0,0,0,0.05),0_8px_24px_rgba(0,0,0,0.06)] backdrop-blur-xl transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--fill)] active:scale-[0.97]"
          >
            <span>Inspect all 4 full tables &amp; 8 paper figures</span>
            <span className="text-[var(--blue)]" aria-hidden="true">
              ›
            </span>
          </button>
        </div>
      </div>
    </section>
  )
}
