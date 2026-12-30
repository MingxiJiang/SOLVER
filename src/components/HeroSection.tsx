import { useState } from "react"
import { AFFILIATIONS, AUTHORS, PAPER_META } from "@/data/solverData"

const HERO_TRIPTYCH = [
  {
    src: "./sim/atlas/libero10_hd_task8_mokapots.png",
    width: 512,
    height: 512,
    alt: "7-DoF Franka tabletop manipulation on LIBERO-10 Task 08 with two Moka pots",
    title: "7-DoF Franka (LIBERO-10 & LIBERO-PRO)",
    metric: "73.3% 4-gen Target-4 (3-seed), 88.0% full 10-task (S1*)",
  },
  {
    src: "./sim/atlas/robocasa_TurnOnMicrowave_robot0_agentview_left.png",
    width: 512,
    height: 512,
    alt: "12-DoF PandaOmron mobile kitchen observation from RoboCasa365",
    title: "12-DoF PandaOmron (RoboCasa365)",
    metric: "19.7% across 6 unseen kitchens (#1 among 7 RSI baselines at 450M)",
  },
  {
    src: "./sim/atlas/robotwin_handover_block_wide_diag_high.png",
    width: 640,
    height: 480,
    alt: "14-DoF bimanual Aloha dual-arm manipulation arena in SAPIEN 3.0 RoboTwin 2.0",
    title: "14-DoF Bimanual Aloha (RoboTwin 2.0)",
    metric: "40.0% Seed-1 (36.7% 3-seed) across 5 SAPIEN 3.0 tasks",
  },
] as const

export function HeroSection() {
  const [abstractOpen, setAbstractOpen] = useState(false)

  return (
    <section
      id="top"
      className="bg-[var(--page)] pt-[104px] pb-14 text-center sm:pt-[118px] sm:pb-20"
    >
      <div className="wrap">
        <p className="eyebrow rv">{PAPER_META.status}</p>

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

        {/* Authors & Affiliations upfront */}
        <div className="rv mx-auto mt-6 max-w-[760px]">
          <p className="m-0 flex flex-wrap justify-center gap-x-5 gap-y-1 text-[16px] leading-[1.6] font-medium text-[var(--ink)] sm:text-[17px]">
            {AUTHORS.map((author) => (
              <span key={author.email} className="whitespace-nowrap">
                {author.name}
                <sup className="ml-0.5 text-[11px] font-normal text-[var(--ink2)]">
                  {author.affiliations.join(",")}
                  {author.corresponding ? "†" : ""}
                </sup>
              </span>
            ))}
          </p>
          <p className="m-0 mt-1.5 flex flex-wrap justify-center gap-x-4 gap-y-0.5 text-[13.5px] leading-[1.55] text-[var(--ink2)] sm:text-[14.5px]">
            {AFFILIATIONS.map((aff) => (
              <span key={aff.id}>
                <sup>{aff.id}</sup> {aff.shortName}
              </span>
            ))}
            <span>† Corresponding authors</span>
          </p>
        </div>

        {/* Clean Academic Action Row */}
        <div className="rv mt-7 flex flex-wrap justify-center gap-2.5 sm:gap-3">
          <a
            href={PAPER_META.pdfUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-[42px] items-center justify-center rounded-full border border-[var(--blue)] bg-[var(--blue)] px-5 text-[15px] font-medium text-white no-underline transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--blue-hover)] active:scale-[0.97]"
          >
            Paper PDF
          </a>
          <a
            href={PAPER_META.arxivUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-[42px] items-center justify-center rounded-full border border-[var(--hair)] bg-[var(--page)] px-5 text-[15px] font-medium text-[var(--ink)] no-underline transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--band)] active:scale-[0.97]"
          >
            arXiv:2612.46774
          </a>
          <a
            href={PAPER_META.codeUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-[42px] items-center justify-center rounded-full border border-[var(--hair)] bg-[var(--page)] px-5 text-[15px] font-medium text-[var(--ink)] no-underline transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--band)] active:scale-[0.97]"
          >
            GitHub
          </a>
          <a
            href="#cite"
            className="inline-flex h-[42px] items-center justify-center rounded-full border border-[var(--hair)] bg-[var(--page)] px-5 text-[15px] font-medium text-[var(--ink)] no-underline transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--band)] active:scale-[0.97]"
          >
            BibTeX
          </a>
        </div>
      </div>

      {/* Clean High-Resolution Three-Embodiment Observation Triptych */}
      <div className="wrap-mid rv mt-10 sm:mt-12">
        <div className="rounded-[28px] bg-[var(--band)] p-3.5 sm:p-6">
          <div className="grid grid-cols-1 gap-4 text-left md:grid-cols-3 md:gap-5">
            {HERO_TRIPTYCH.map((item, idx) => (
              <figure key={item.title} className="m-0 flex flex-col gap-2.5">
                <div className="overflow-hidden rounded-[18px] bg-[var(--fill)]">
                  <img
                    src={item.src}
                    alt={item.alt}
                    width={item.width}
                    height={item.height}
                    fetchPriority={idx === 0 ? "high" : "auto"}
                    className="aspect-[4/3] h-auto w-full object-cover"
                  />
                </div>
                <figcaption className="px-0.5">
                  <span className="block text-[14px] font-semibold text-[var(--ink)]">
                    {item.title}
                  </span>
                  <span className="tabular-nums mt-0.5 block text-[13px] leading-[1.45] text-[var(--ink2)]">
                    {item.metric}
                  </span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>

      {/* Concise Academic TL;DR + Expandable Abstract */}
      <div className="wrap-copy rv mt-9 text-left sm:mt-11">
        <p className="m-0 text-[16px] leading-[1.6] text-[var(--ink2)] sm:text-[17px]">
          <strong className="font-semibold text-[var(--ink)]">Summary.</strong>{" "}
          Self-training generalist Vision-Language-Action (VLA) policies from binary task outcomes
          often degrades performance across generations because outcome-broadcast RL erodes valid
          shared prefixes and bends velocity fields inside a single Action Expert.{" "}
          <strong className="font-semibold text-[var(--ink)]" translate="no">
            SOLVER
          </strong>{" "}
          updates one FP32 Action-Expert LoRA at{" "}
          <span className="tabular-nums font-medium text-[var(--ink)]">1.0×</span> base inference
          latency by uniting proprioceptive divergence splitting, Flow-ODE velocity anchoring, and
          multi-anchor polar-cone dual-QP consolidation.
        </p>

        <div className="mt-3.5">
          <button
            type="button"
            aria-expanded={abstractOpen}
            aria-controls="hero-abstract-panel"
            onClick={() => setAbstractOpen((v) => !v)}
            className="inline-flex min-h-[40px] items-center gap-1.5 border-0 bg-transparent p-0 text-[14px] font-medium text-[var(--blue)] hover:underline"
          >
            <span>{abstractOpen ? "Hide abstract" : "Read full abstract"}</span>
            <span aria-hidden="true">{abstractOpen ? "▴" : "▾"}</span>
          </button>

          {abstractOpen ? (
            <div
              id="hero-abstract-panel"
              className="mt-2 rounded-[18px] bg-[var(--band)] px-5 py-4 text-[14.5px] leading-[1.65] text-[var(--ink2)]"
            >
              {PAPER_META.abstract}
            </div>
          ) : null}
        </div>
      </div>
    </section>
  )
}
