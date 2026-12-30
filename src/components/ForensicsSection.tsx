import { useState } from "react"
import { HEADLINE_SUMMARY_ROWS } from "@/data/solverData"

interface ForensicsSectionProps {
  onOpenArchive: () => void
}

type CompareGroupKey = "full10" | "core38" | "smolvla" | "ood"

interface CompareScenario {
  id: CompareGroupKey
  label: string
  headline: string
  captionBold: string
  captionRest: string
  metricLabel: string
  higherIsBetter: boolean
  leftTitle: string
  leftSub: string
  leftValue: string
  leftPct: number
  leftDetail: string
  rightTitle: string
  rightSub: string
  rightValue: string
  rightPct: number
  rightDetail: string
}

const COMPARE_SCENARIOS: Record<CompareGroupKey, CompareScenario> = {
  full10: {
    id: "full10",
    label: "GR00T-3B 10T",
    headline: "One 10-task suite. Two forgetting outcomes.",
    captionBold: "Every prior baseline regresses below Base (82.5%) on the full 10-task audit.",
    captionRest:
      " SOLVER reaches 88.0% (+5.5 pp) while holding Mastered-6 forgetting to 5.2%.",
    metricLabel: "Full 10-Task Unseen SR",
    higherIsBetter: true,
    leftTitle: "ReST + PCGrad",
    leftSub: "4th generation (33.6% M6 forgetting)",
    leftValue: "57.5%",
    leftPct: 57.5,
    leftDetail: "Pairwise gradient surgery bends shared velocity fields across 4 generations.",
    rightTitle: "SOLVER",
    rightSub: "4th generation (5.2% M6 forgetting)",
    rightValue: "88.0%",
    rightPct: 88.0,
    rightDetail: "Polar-cone projection + velocity anchoring preserves mastered skills.",
  },
  core38: {
    id: "core38",
    label: "Core Task 38",
    headline: "Same 10-task pool. Core skill wiped vs. preserved.",
    captionBold: "SimpleVLA-RL crashes Core Task 38 by −40.0 pp (including a 0.0% Seed-2 wipe).",
    captionRest:
      " SOLVER climbs monotonically on 3/3 seeds and holds Core Task 38 at 69.2% ± 3.8% (+37.5 pp ahead).",
    metricLabel: "Core Task 38 Success Rate",
    higherIsBetter: true,
    leftTitle: "SimpleVLA-RL",
    leftSub: "3-seed Gen 2 (±27.4% SD, Seed-2 wipe)",
    leftValue: "31.7%",
    leftPct: 31.7,
    leftDetail: "Unsplit outcome broadcasting erodes shared prefixes via the reference-reset ratchet.",
    rightTitle: "SOLVER",
    rightSub: "3-seed Gen 2 (±3.8% SD, 3/3 monotonic)",
    rightValue: "69.2%",
    rightPct: 69.2,
    rightDetail: "Core/Frontier partition locks Core Task 38 inside the multi-anchor polar cone.",
  },
  smolvla: {
    id: "smolvla",
    label: "450M SmolVLA",
    headline: "Unseen 12-DoF kitchens under tight capacity.",
    captionBold: "All seven baselines collapse from 23.3% down to 6.7%–15.0% (57%–75% forgetting).",
    captionRest:
      " Automatic epistemic shrinkage holds 3-seed SOLVER #1 at 19.7% (27.4% forgetting), with every seed beating every baseline.",
    metricLabel: "Unseen Kitchen SR (Base 23.3%)",
    higherIsBetter: true,
    leftTitle: "ConSFT",
    leftSub: "12-DoF RoboCasa365 (71.4% forgetting)",
    leftValue: "6.7%",
    leftPct: 6.7,
    leftDetail: "0 wins / 20 losses paired against pretrained Base across six kitchens.",
    rightTitle: "SOLVER",
    rightSub: "3-seed RoboCasa365 (27.4% forgetting)",
    rightValue: "19.7%",
    rightPct: 19.7,
    rightDetail: "Every individual seed (17.5%–20.8%) beats every single baseline.",
  },
  ood: {
    id: "ood",
    label: "LIBERO-PRO OOD",
    headline: "Zero-shot counterfactual goal & layout swaps.",
    captionBold: "10-Task SOLVER achieves 45.8% unseen SR (+4.9 pp) with 98.3% retention.",
    captionRest:
      " Paired 5 wins / 0 losses against ReST across 24 unseen counterfactual tasks.",
    metricLabel: "24-Task Zero-Shot SR (Base 41.0%)",
    higherIsBetter: true,
    leftTitle: "ReST (10-Task Gen 2)",
    leftSub: "96.6% retention (4W / 2L vs. Base)",
    leftValue: "42.4%",
    leftPct: 42.4,
    leftDetail: "Positive self-training stalls on counterfactual spatial and goal swaps.",
    rightTitle: "SOLVER (10-Task Gen 2)",
    rightSub: "98.3% retention (8W / 1L vs. Base, 5W / 0L vs. ReST)",
    rightValue: "45.8%",
    rightPct: 45.8,
    rightDetail: "Multi-task diversity + velocity anchoring unlocks counterfactual OOD transfer.",
  },
}

const GROUP_KEYS: CompareGroupKey[] = ["full10", "core38", "smolvla", "ood"]

export function ForensicsSection({ onOpenArchive }: ForensicsSectionProps) {
  const [groupKey, setGroupKey] = useState<CompareGroupKey>("full10")
  const item = COMPARE_SCENARIOS[groupKey]

  return (
    <section id="forensics" className="sec band">
      <div className="wrap-copy text-center">
        <p className="eyebrow rv">Skill forgetting &amp; collapse</p>
        <h2 className="hx rv">
          68.6%. 71.4%.{" "}
          <br />
          Curbed.
        </h2>
        <p className="lede rv mt-8 sm:mt-10">
          Unsplit negative updates wipe out 68.6% of base skills in SimpleVLA-RL, while compact 450M
          baselines forget up to 75.0% across unseen kitchens.
          <sup className="ml-0.5 text-[12px]">
            <a href="#fn3" className="text-inherit underline underline-offset-2">
              3
            </a>
          </sup>{" "}
          <b>SOLVER holds full-suite GR00T-3B forgetting to 5.2% and ranks #1 everywhere.</b>
        </p>
      </div>

      {/* SuperMimic "One motion. Two policies." Interactive Comparison Block */}
      <div className="wrap-mid rv mt-16 text-center sm:mt-24">
        <h3 className="m-0 font-[family-name:var(--display)] text-[24px] leading-[1.16] font-semibold tracking-[-0.012em] text-[var(--ink)] text-balance sm:text-[32px]">
          {item.headline}
        </h3>

        <div
          className="sm-seg mt-6 flex-wrap justify-center rounded-[20px] sm:mt-8 sm:flex-nowrap sm:rounded-full"
          role="group"
          aria-label="Choose comparison scenario"
        >
          {GROUP_KEYS.map((key) => (
            <button
              key={key}
              type="button"
              className="sm-seg-btn"
              aria-pressed={groupKey === key}
              onClick={() => setGroupKey(key)}
            >
              {COMPARE_SCENARIOS[key].label}
            </button>
          ))}
        </div>

        <div className="mt-8 grid grid-cols-1 gap-5 text-left md:grid-cols-2">
          {/* Baseline panel */}
          <div className="flex flex-col justify-between gap-6 rounded-[24px] bg-[var(--page)] p-6 sm:p-8">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-medium text-[var(--ink2)]">{item.metricLabel}</span>
              <span className="tabular-nums font-[family-name:var(--display)] text-[48px] leading-none font-semibold tracking-[-0.02em] text-[var(--ink2)] sm:text-[58px]">
                {item.leftValue}
              </span>
            </div>

            <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--fill)]">
              <div
                className="h-full rounded-full bg-[var(--grey4)] transition-[width] duration-400 ease-[var(--ease)]"
                style={{ width: `${Math.min(100, item.leftPct)}%` }}
              />
            </div>

            <div className="flex flex-col gap-1">
              <p className="m-0 text-[17px] font-semibold text-[var(--ink)]">
                {item.leftTitle}{" "}
                <span className="font-normal text-[var(--ink2)]">{item.leftSub}</span>
              </p>
              <p className="m-0 text-[14px] leading-[1.47] text-[var(--ink2)]">{item.leftDetail}</p>
            </div>
          </div>

          {/* SOLVER panel */}
          <div className="flex flex-col justify-between gap-6 rounded-[24px] bg-[var(--page)] p-6 shadow-[0_0_0_1.5px_rgba(0,113,227,0.22)] sm:p-8">
            <div className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-[var(--blue)]">{item.metricLabel}</span>
              <span className="tabular-nums font-[family-name:var(--display)] text-[48px] leading-none font-semibold tracking-[-0.02em] text-[var(--blue)] sm:text-[58px]">
                {item.rightValue}
              </span>
            </div>

            <div className="h-3 w-full overflow-hidden rounded-full bg-[var(--fill)]">
              <div
                className="h-full rounded-full bg-[var(--blue)] transition-[width] duration-400 ease-[var(--ease)]"
                style={{ width: `${Math.min(100, item.rightPct)}%` }}
              />
            </div>

            <div className="flex flex-col gap-1">
              <p className="m-0 text-[17px] font-semibold text-[var(--ink)]">
                {item.rightTitle}{" "}
                <span className="font-normal text-[var(--ink2)]">{item.rightSub}</span>
              </p>
              <p className="m-0 text-[14px] leading-[1.47] text-[var(--ink2)]">
                {item.rightDetail}
              </p>
            </div>
          </div>
        </div>

        <p
          aria-live="polite"
          className="mt-6 text-left text-[15px] leading-[1.5] text-[var(--ink2)] sm:text-[17px]"
        >
          <strong className="font-semibold text-[var(--ink)]">{item.captionBold}</strong>
          {item.captionRest}
        </p>

        {/* Clean White Cupertino Benchmark Summary Tile (.ftile / .ftable) */}
        <div className="rv mt-14 rounded-[28px] bg-[var(--page)] px-5 pt-9 pb-7 text-left sm:mt-18 sm:px-14 sm:pt-14 sm:pb-11">
          <div className="flex flex-wrap items-baseline justify-between gap-4 pb-5">
            <h3 className="m-0 font-[family-name:var(--display)] text-[20px] font-semibold tracking-[-0.01em] text-[var(--ink)] sm:text-[22px]">
              Unseen success rate across every evaluation suite
            </h3>
            <button
              type="button"
              onClick={onOpenArchive}
              className="border-0 bg-transparent p-0 text-[14px] font-medium text-[var(--blue)] hover:underline"
            >
              Open full Tables 1–3 &amp; ablations ›
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse tabular-nums">
              <thead>
                <tr className="text-[12px] font-medium text-[var(--ink2)] sm:text-[14px]">
                  <th scope="col" className="pb-3 pr-4 text-left font-medium">
                    Evaluation Suite
                  </th>
                  <th scope="col" className="pb-3 px-2 text-right font-medium">
                    Base
                  </th>
                  <th scope="col" className="pb-3 px-2 text-right font-medium">
                    Best Baseline
                  </th>
                  <th scope="col" className="pb-3 px-2 text-right font-semibold text-[var(--blue)]">
                    SOLVER
                  </th>
                  <th scope="col" className="hidden pb-3 pl-4 text-right font-medium md:table-cell">
                    Stability / Retention
                  </th>
                </tr>
              </thead>
              <tbody>
                {HEADLINE_SUMMARY_ROWS.map((row) => (
                  <tr
                    key={row.suite}
                    className="border-t border-[var(--hair)] text-[14px] sm:text-[16px]"
                  >
                    <th scope="row" className="py-3.5 pr-4 text-left font-normal text-[var(--ink)]">
                      <span className="font-medium">{row.suite}</span>
                      <span className="block text-[12px] text-[var(--ink2)] sm:mt-0.5">
                        {row.detail}
                      </span>
                    </th>
                    <td className="px-2 py-3.5 text-right text-[var(--ink2)]">{row.base}</td>
                    <td className="px-2 py-3.5 text-right text-[var(--ink2)]">
                      <span>{row.baseline}</span>
                      <span className="hidden text-[11px] text-[var(--ink2)] lg:block">
                        {row.baselineName}
                      </span>
                    </td>
                    <td className="px-2 py-3.5 text-right font-semibold text-[var(--blue)]">
                      {row.solver}
                    </td>
                    <td className="hidden py-3.5 pl-4 text-right text-[14px] text-[var(--ink)] md:table-cell">
                      {row.forgetting}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <p className="m-0 mt-6 text-[12px] leading-[1.55] text-[var(--ink2)]">
            All methods share identical FP32 Action-Expert LoRA placement, equal 1-shot practice
            budgets, SHA-256 paired CRN unseen seeds, and 1.0× standalone inference. * denotes 1-seed
            paired CRN baseline audit; SOLVER uses 3-seed means where noted.
          </p>
        </div>
      </div>
    </section>
  )
}
