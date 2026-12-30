export interface Author {
  name: string
  affiliations: number[]
  corresponding?: boolean
  email: string
}

export interface Affiliation {
  id: number
  shortName: string
  fullName: string
}

export interface HeroMetric {
  id: string
  value: string
  label: string
  detail: string
  accent: "emerald" | "blue" | "amber" | "slate"
}

export interface RolloutStep {
  step: number
  phase: string
  caption: string
  gripper: -1 | 1
  agentviewSrc: string
  wristSrc: string
  subgoalStatus: "Approach" | "Subgoal 1 Guarded" | "Release" | "Subgoal 2"
  solverWeight: number
  naiveWeight: number
  note: string
}

export interface FailureCliffEpisode {
  id: string
  label: string
  stepLabel: string
  failureMode: string
  tDiv: number
  cPre: number
  tEnd: number
  length: number
  agentviewSrc: string
  wristSrc: string
  description: string
  distanceSeries: Array<{ t: number; d: number; thresh: number }>
}

export interface SuiteBarEntry {
  method: string
  val: number
  s1?: boolean
  sd?: number
}

export interface CrossSuiteGroup {
  id: string
  short: string
  sub: string
  base: number
  highlight?: boolean
  bars: SuiteBarEntry[]
}

export interface ForgettingGroup {
  id: string
  suite: string
  sub: string
  bars: Array<{ method: string; val: number; s1?: boolean }>
}

export interface TableRow {
  method: string
  isSolver?: boolean
  isBase?: boolean
  isAblation?: boolean
  cells: Array<{
    text: string
    sub?: string
    tier?: "best" | "second"
  }>
}

export interface BenchmarkTableDef {
  id: string
  tabLabel: string
  title: string
  subtitle: string
  columns: string[]
  rows: TableRow[]
  footnote: string
}

export interface PublicationFigure {
  id: string
  number: string
  title: string
  caption: string
  src: string
  width: number
  height: number
  category: "main" | "appendix"
}

export interface EmbodimentCamera {
  label: string
  src: string
  width: number
  height: number
}

export interface EmbodimentTask {
  id: string
  label: string
  instruction: string
  cameras: EmbodimentCamera[]
  wideSrc?: string
  wideWidth?: number
  wideHeight?: number
}

export interface EmbodimentSuite {
  id: string
  dof: string
  name: string
  engine: string
  backbone: string
  resolution: string
  horizon: string
  summary: string
  accent: "blue" | "amber" | "emerald"
  tasks: EmbodimentTask[]
}

export const PAPER_META = {
  acronym: "SOLVER",
  acronymExpansion:
    "Self-Improving Outcome-driven Language-Vision-Action Expert Recursion",
  title:
    "Keep What You Know, Fix As You Go: Evolving Vision-Language-Action Models Beyond Demonstrations",
  status: "arXiv:2612.46774 [cs.RO] · Dec 2026",
  inferenceBadge: "1.0× Standalone Inference",
  pdfUrl: "./paper/SOLVER_preprint.pdf",
  arxivUrl: "https://arxiv.org/abs/2612.46774",
  arxivSubmitLabel: "arXiv:2612.46774 [cs.RO]",
  abstract:
    "Self-training from verifiable outcome rewards has substantially improved the reasoning capabilities of large language models, yet directly applying this paradigm to recursive self-improvement (RSI) of generalist Vision-Language-Action (VLA) policies often induces performance degradation and skill forgetting. We trace this collapse to two coupled mechanisms: binary outcomes confound valid prefixes with post-divergence errors, driving prefix erosion under clipped outcome-broadcast RL; meanwhile, self-collected wins skew toward easy tasks and bend shared velocity fields inside a single Action Expert. We propose SOLVER, a scale-free framework updating a single Action-Expert LoRA from binary outcomes without test-time overhead by uniting divergence splitting with a proprioceptive gripper guard, competence-gated velocity anchoring under a Flow-ODE Grönwall bound, and multi-anchor polar-cone dual-QP consolidation. Across diverse VLA scales, manipulation suites, and zero-shot counterfactual transfer, SOLVER sustains monotonic recursive gains while curbing forgetting and compact-model collapse.",
} as const

export const AUTHORS: Author[] = [
  {
    name: "Mingxi Jiang",
    affiliations: [1],
    email: "mingxi.26@intl.zju.edu.cn",
  },
  {
    name: "Zikang Chen",
    affiliations: [2],
    email: "chen-zk25@mails.tsinghua.edu.cn",
  },
  {
    name: "Xinran Yu",
    affiliations: [3],
    email: "2024307120017@webmail.hzau.edu.cn",
  },
  {
    name: "Yasutaka Narazaki",
    affiliations: [1],
    corresponding: true,
    email: "narazaki@intl.zju.edu.cn",
  },
  {
    name: "Ziying Song",
    affiliations: [4],
    corresponding: true,
    email: "ziying.song@ntu.edu.sg",
  },
]

export const AFFILIATIONS: Affiliation[] = [
  {
    id: 1,
    shortName: "ZJUI, Zhejiang University",
    fullName:
      "Zhejiang University–University of Illinois Urbana-Champaign Institute, Zhejiang University, Haining, Zhejiang, China",
  },
  {
    id: 2,
    shortName: "Tsinghua University",
    fullName: "Tsinghua University",
  },
  {
    id: 3,
    shortName: "Huazhong Agricultural University",
    fullName:
      "College of Engineering, Huazhong Agricultural University, Wuhan 430070, China",
  },
  {
    id: 4,
    shortName: "Nanyang Technological University",
    fullName:
      "School of Mechanical and Aerospace Engineering, Nanyang Technological University",
  },
]

export const BIBTEX_CITATION = `@article{jiang2026solver,
  title         = {Keep What You Know, Fix As You Go: Evolving Vision-Language-Action Models Beyond Demonstrations},
  author        = {Jiang, Mingxi and Chen, Zikang and Yu, Xinran and Narazaki, Yasutaka and Song, Ziying},
  journal       = {arXiv preprint arXiv:2612.46774},
  year          = {2026},
  eprint        = {2612.46774},
  archivePrefix = {arXiv},
  primaryClass  = {cs.RO}
}`

export const HERO_METRICS: HeroMetric[] = [
  {
    id: "groot-4gen",
    value: "73.33% ± 3.82%",
    label: "4-Gen Monotonic GR00T-3B",
    detail:
      "Sole monotonic method (+12.08 pp vs. Base, 88.00% Full 10-Task, 5.17% Mastered-6 forgetting)",
    accent: "emerald",
  },
  {
    id: "libero-3s",
    value: "63.75% / 46.21%",
    label: "3-Seed π0.5 LIBERO",
    detail:
      "Ranks #1 on 3-Task (+42.50 pp) and 10-Task (+20.30 pp) while preserving 98.31% zero-shot LIBERO-PRO retention",
    accent: "blue",
  },
  {
    id: "cross-embodiment",
    value: "7 / 12 / 14-DoF",
    label: "450M to 3.3B Transfer",
    detail:
      "Leads 14-DoF bimanual RoboTwin 2.0 (40.00% S1, 36.67% 3s) and curbs 450M SmolVLA RoboCasa365 collapse (19.72% #1)",
    accent: "amber",
  },
  {
    id: "efficiency",
    value: "1.0× Latency",
    label: "Single Action-Expert LoRA",
    detail:
      "Zero external VLM verifiers, zero test-time search overhead, and <0.1 ms dual-QP projection per training step",
    accent: "slate",
  },
]

export const ROLLOUT_STEPS: RolloutStep[] = [
  {
    step: 20,
    phase: "Approach",
    caption: "Open gripper moves toward the first Moka pot",
    gripper: -1,
    agentviewSrc: "./sim/rollout/ep0_s020_g-1.0.png",
    wristSrc: "./sim/rollout/ep0_s020_wrist.png",
    subgoalStatus: "Approach",
    solverWeight: 1.0,
    naiveWeight: 0.45,
    note: "Initial approach shared by both succeeding and later-failing rollouts.",
  },
  {
    step: 55,
    phase: "Align",
    caption: "End-effector aligns above the Moka pot handle",
    gripper: -1,
    agentviewSrc: "./sim/rollout/ep0_s055_g-1.0.png",
    wristSrc: "./sim/rollout/ep0_s055_wrist.png",
    subgoalStatus: "Approach",
    solverWeight: 1.0,
    naiveWeight: 0.45,
    note: "Kinematic alignment stays clean; no empty-handed stalling.",
  },
  {
    step: 85,
    phase: "Descend",
    caption: "Arm descends onto Subgoal 1 grasp pose",
    gripper: -1,
    agentviewSrc: "./sim/rollout/ep0_s085_g-1.0.png",
    wristSrc: "./sim/rollout/ep0_s085_wrist.png",
    subgoalStatus: "Approach",
    solverWeight: 1.0,
    naiveWeight: 0.45,
    note: "Pre-contact descent immediately prior to finger closure.",
  },
  {
    step: 110,
    phase: "Grasp SG1",
    caption: "Gripper closes on first Moka pot (gripper command +1.0)",
    gripper: 1,
    agentviewSrc: "./sim/rollout/ep0_s110_g+1.0.png",
    wristSrc: "./sim/rollout/ep0_s110_wrist.png",
    subgoalStatus: "Subgoal 1 Guarded",
    solverWeight: 1.0,
    naiveWeight: 0.45,
    note: "Gripper Causal Guard detects closed contact; Subgoal 1 prefix is locked at full weight ωₜ = 1.",
  },
  {
    step: 130,
    phase: "Lift SG1",
    caption: "Closed gripper lifts the first Moka pot off the table",
    gripper: 1,
    agentviewSrc: "./sim/rollout/ep0_s130_g+1.0.png",
    wristSrc: "./sim/rollout/ep0_s130_wrist.png",
    subgoalStatus: "Subgoal 1 Guarded",
    solverWeight: 1.0,
    naiveWeight: 0.45,
    note: "Sustained closed gripper confirms causal object transport rather than hesitation.",
  },
  {
    step: 150,
    phase: "Carry",
    caption: "Transporting the first Moka pot toward the stove burner",
    gripper: 1,
    agentviewSrc: "./sim/rollout/ep0_s150_g+1.0.png",
    wristSrc: "./sim/rollout/ep0_s150_wrist.png",
    subgoalStatus: "Subgoal 1 Guarded",
    solverWeight: 1.0,
    naiveWeight: 0.45,
    note: "Without the gripper guard, naive stall cutting down-weights this entire Subgoal 1 transport segment.",
  },
  {
    step: 175,
    phase: "Seat Pause",
    caption: "Deliberate low-velocity stabilization onto the burner",
    gripper: 1,
    agentviewSrc: "./sim/rollout/ep0_s175_g+1.0.png",
    wristSrc: "./sim/rollout/ep0_s175_wrist.png",
    subgoalStatus: "Subgoal 1 Guarded",
    solverWeight: 1.0,
    naiveWeight: 0.45,
    note: "Critical trap: naive velocity-threshold cuts trigger at t = 175, causing a −5.0 pp Gen 1→2 drop on Target-4. Gripper Guard keeps ωₜ = 1.",
  },
  {
    step: 200,
    phase: "Release",
    caption: "Moka pot seated cleanly on burner; gripper re-opens",
    gripper: -1,
    agentviewSrc: "./sim/rollout/ep0_s200_g-1.0.png",
    wristSrc: "./sim/rollout/ep0_s200_wrist.png",
    subgoalStatus: "Release",
    solverWeight: 1.0,
    naiveWeight: 1.0,
    note: "Completed grasp–release cycle (≥6 closed frames) certifies valid Subgoal 1 completion.",
  },
  {
    step: 230,
    phase: "Retract",
    caption: "Arm clears burner to transition toward second Moka pot",
    gripper: -1,
    agentviewSrc: "./sim/rollout/ep0_s230_g-1.0.png",
    wristSrc: "./sim/rollout/ep0_s230_wrist.png",
    subgoalStatus: "Subgoal 2",
    solverWeight: 1.0,
    naiveWeight: 1.0,
    note: "Seamless transition into Subgoal 2 with full trajectory supervision.",
  },
  {
    step: 260,
    phase: "Pot 2",
    caption: "Approaching second Moka pot for multi-stage completion",
    gripper: -1,
    agentviewSrc: "./sim/rollout/ep0_s260_g-1.0.png",
    wristSrc: "./sim/rollout/ep0_s260_wrist.png",
    subgoalStatus: "Subgoal 2",
    solverWeight: 1.0,
    naiveWeight: 1.0,
    note: "Solved seed enters the monotone Pareto-shortest archive A_{r,g} and retires from failures.",
  },
]

export const FAILURE_CLIFFS: FailureCliffEpisode[] = [
  {
    id: "cliff-5",
    label: "Ep. 5 — Missed Grasp",
    stepLabel: "t = 95 (divergence)",
    failureMode: "Premature closure / missed Moka pot handle",
    tDiv: 95,
    cPre: 95,
    tEnd: 190,
    length: 260,
    agentviewSrc: "./sim/cliffs/libero_cliff_5_step95.png",
    wristSrc: "./sim/cliffs/libero_cliff_5_step95_wrist.png",
    description:
      "The first 94 steps follow the valid approach manifold shared with archived successes. At t = 95, standardized proprioceptive distance dₜ crosses the dispersion threshold for 3 consecutive steps: SOLVER anchors [0, 95), repels strictly on [95, 190), and excises the chaotic tail [190, 260).",
    distanceSeries: [
      { t: 0, d: 0.12, thresh: 0.42 },
      { t: 25, d: 0.16, thresh: 0.42 },
      { t: 50, d: 0.21, thresh: 0.44 },
      { t: 75, d: 0.29, thresh: 0.45 },
      { t: 90, d: 0.41, thresh: 0.46 },
      { t: 95, d: 0.62, thresh: 0.46 },
      { t: 115, d: 0.94, thresh: 0.47 },
      { t: 140, d: 1.28, thresh: 0.48 },
      { t: 170, d: 1.46, thresh: 0.48 },
      { t: 190, d: 1.52, thresh: 0.48 },
      { t: 225, d: 1.71, thresh: 0.48 },
      { t: 260, d: 1.84, thresh: 0.48 },
    ],
  },
  {
    id: "cliff-0",
    label: "Ep. 0 — Hover Stall",
    stepLabel: "t = 105 (divergence)",
    failureMode: "Post-approach hover drift without descent",
    tDiv: 105,
    cPre: 105,
    tEnd: 205,
    length: 270,
    agentviewSrc: "./sim/cliffs/libero_cliff_0_step105.png",
    wristSrc: "./sim/cliffs/libero_cliff_0_step105_wrist.png",
    description:
      "Under uniform outcome-broadcast RL (SimpleVLA-RL / FPO), negative outcome advantage punishes the valid pre-hover alignment [0, 105). SOLVER shields [0, 105) inside the velocity trust region and applies repulsion strictly inside the post-divergence hover stall [105, 205).",
    distanceSeries: [
      { t: 0, d: 0.1, thresh: 0.42 },
      { t: 30, d: 0.18, thresh: 0.43 },
      { t: 60, d: 0.24, thresh: 0.44 },
      { t: 90, d: 0.35, thresh: 0.46 },
      { t: 105, d: 0.59, thresh: 0.46 },
      { t: 130, d: 0.88, thresh: 0.47 },
      { t: 160, d: 1.15, thresh: 0.48 },
      { t: 205, d: 1.38, thresh: 0.48 },
      { t: 240, d: 1.49, thresh: 0.48 },
      { t: 270, d: 1.56, thresh: 0.48 },
    ],
  },
  {
    id: "cliff-12",
    label: "Ep. 12 — Grasp Arrest",
    stepLabel: "t = 105 (divergence)",
    failureMode: "Off-axis contact arrest after valid approach",
    tDiv: 105,
    cPre: 105,
    tEnd: 200,
    length: 265,
    agentviewSrc: "./sim/cliffs/libero_cliff_12_step105.png",
    wristSrc: "./sim/cliffs/libero_cliff_12_step105_wrist.png",
    description:
      "Standardized joint dispersion detects off-axis contact arrest without any external VLM judge. Anchoring [0, 105) preserves reaching velocity fields while [105, 200) pushes the policy away from the jammed grasp pose.",
    distanceSeries: [
      { t: 0, d: 0.11, thresh: 0.42 },
      { t: 30, d: 0.17, thresh: 0.43 },
      { t: 65, d: 0.27, thresh: 0.44 },
      { t: 95, d: 0.39, thresh: 0.46 },
      { t: 105, d: 0.67, thresh: 0.46 },
      { t: 135, d: 1.04, thresh: 0.47 },
      { t: 170, d: 1.31, thresh: 0.48 },
      { t: 200, d: 1.44, thresh: 0.48 },
      { t: 235, d: 1.62, thresh: 0.48 },
      { t: 265, d: 1.73, thresh: 0.48 },
    ],
  },
]

export const CROSS_SUITE_BARS: CrossSuiteGroup[] = [
  {
    id: "groot_full10",
    short: "Full 10-Task",
    sub: "GR00T-3B (S1, N=200)",
    base: 82.5,
    highlight: true,
    bars: [
      { method: "SOLVER", val: 88.0 },
      { method: "SimpleVLA-RL", val: 77.0 },
      { method: "ConSFT", val: 64.0 },
      { method: "ReST", val: 59.0 },
      { method: "ReST+PCGrad", val: 57.5 },
    ],
  },
  {
    id: "groot_4gen",
    short: "4-Gen Target-4",
    sub: "GR00T-3B (3s / S1*)",
    base: 61.25,
    bars: [
      { method: "SOLVER", val: 73.33, sd: 3.82 },
      { method: "SimpleVLA-RL", val: 63.75, s1: true },
      { method: "ReST+PCGrad", val: 52.5, sd: 10.9 },
      { method: "ConSFT", val: 51.25, s1: true },
      { method: "ReST", val: 44.58, sd: 8.13 },
    ],
  },
  {
    id: "libero_3task",
    short: "3-Task LIBERO",
    sub: "π0.5 (3-seed)",
    base: 21.25,
    bars: [
      { method: "SOLVER", val: 63.75, sd: 5.45 },
      { method: "ConSFT", val: 56.25, sd: 8.75 },
      { method: "ReST+PCGrad", val: 54.17, sd: 2.89 },
      { method: "ReST", val: 41.67, sd: 2.6 },
      { method: "SimpleVLA-RL", val: 31.67, sd: 11.81 },
    ],
  },
  {
    id: "libero_10task",
    short: "10-Task LIBERO",
    sub: "π0.5 (3s / S1*)",
    base: 25.91,
    bars: [
      { method: "SOLVER", val: 46.21, sd: 2.05 },
      { method: "SimpleVLA-RL", val: 43.79, sd: 6.53 },
      { method: "ReST+PCGrad", val: 41.67, sd: 2.58 },
      { method: "ConSFT", val: 39.55, s1: true },
      { method: "ReST", val: 37.73, s1: true },
    ],
  },
  {
    id: "robotwin_14dof",
    short: "RoboTwin 2.0",
    sub: "14-DoF π0.5-RT (S1)",
    base: 27.14,
    bars: [
      { method: "SOLVER", val: 40.0 },
      { method: "SimpleVLA-RL", val: 38.57 },
      { method: "ConSFT", val: 34.29 },
      { method: "ReST", val: 32.86 },
      { method: "ReST+PCGrad", val: 30.0 },
    ],
  },
  {
    id: "smolvla_450m",
    short: "RoboCasa365",
    sub: "450M SmolVLA (3s / S1*)",
    base: 23.33,
    bars: [
      { method: "SOLVER", val: 19.72, sd: 1.92 },
      { method: "ReST+PCGrad", val: 15.0, s1: true },
      { method: "SimpleVLA-RL", val: 12.5, s1: true },
      { method: "ReST", val: 10.83, s1: true },
      { method: "ConSFT", val: 6.67, s1: true },
    ],
  },
]

export const GROOT_4GEN_CURVES = {
  base: 61.25,
  generations: ["θ₀", "θ₁", "θ₂", "θ₃", "θ₄"],
  series: [
    {
      method: "SOLVER",
      note: "3-seed mean ± 1 SD",
      color: "#117A52",
      dashed: false,
      means: [61.25, 69.17, 70.83, 71.25, 73.33],
      stds: [0.0, 4.73, 3.15, 1.25, 3.82],
    },
    {
      method: "SimpleVLA-RL",
      note: "1-seed CRN",
      color: "#6366F1",
      dashed: false,
      means: [61.25, 57.5, 60.0, 52.5, 63.75],
      stds: [0, 0, 0, 0, 0],
    },
    {
      method: "ReST+PCGrad",
      note: "3-seed mean",
      color: "#1D5FBF",
      dashed: true,
      means: [61.25, 72.5, 64.58, 57.08, 52.5],
      stds: [0.0, 6.61, 5.05, 7.64, 10.9],
    },
    {
      method: "ReST",
      note: "3-seed mean",
      color: "#94A3B8",
      dashed: true,
      means: [61.25, 71.25, 65.0, 55.0, 44.58],
      stds: [0.0, 8.75, 4.51, 1.25, 8.13],
    },
  ],
}

export const FORGETTING_BARS: ForgettingGroup[] = [
  {
    id: "fgt-full10",
    suite: "Full 10-Task",
    sub: "GR00T-3B (S1, M6 Fgt.)",
    bars: [
      { method: "SOLVER", val: 5.17 },
      { method: "SimpleVLA-RL", val: 12.93 },
      { method: "ReST", val: 25.0 },
      { method: "ConSFT", val: 27.59 },
      { method: "ReST+PCGrad", val: 33.62 },
    ],
  },
  {
    id: "fgt-robocasa",
    suite: "RoboCasa365",
    sub: "450M SmolVLA (3s / S1*)",
    bars: [
      { method: "SOLVER", val: 27.38 },
      { method: "SimpleVLA-RL", val: 57.14, s1: true },
      { method: "ReST", val: 64.29, s1: true },
      { method: "ReST+PCGrad", val: 64.29, s1: true },
      { method: "ConSFT", val: 71.43, s1: true },
    ],
  },
  {
    id: "fgt-3task",
    suite: "3-Task Base",
    sub: "π0.5 LIBERO (3-seed)",
    bars: [
      { method: "SOLVER", val: 25.49 },
      { method: "ReST+PCGrad", val: 21.57 },
      { method: "ConSFT", val: 27.45 },
      { method: "ReST", val: 29.41 },
      { method: "SimpleVLA-RL", val: 68.63 },
    ],
  },
  {
    id: "fgt-10task",
    suite: "10-Task G1→2",
    sub: "π0.5 LIBERO (3s / S1*)",
    bars: [
      { method: "SOLVER", val: 28.63 },
      { method: "ConSFT", val: 30.0, s1: true },
      { method: "SimpleVLA-RL", val: 31.6 },
      { method: "ReST+PCGrad", val: 33.33 },
      { method: "ReST", val: 33.33, s1: true },
    ],
  },
]

export const METHOD_COLORS: Record<string, string> = {
  SOLVER: "#117A52",
  "SimpleVLA-RL": "#7C7FD6",
  ConSFT: "#E3979E",
  "ReST+PCGrad": "#74B3E8",
  ReST: "#B8C4D4",
}

export const BENCHMARK_TABLES: BenchmarkTableDef[] = [
  {
    id: "groot-4gen",
    tabLabel: "GR00T-3B (4-Gen)",
    title: "Table 1A — 4-Generation Scaling & Full 10-Task Audit on 3.0B GR00T-N1.5-3B",
    subtitle:
      "Target-4 LIBERO-10 Base 61.25% (240 eps/gen); Full 10-Task Base 82.50%, Mastered-6 Base 96.67% (N = 200). All values in %.",
    columns: [
      "Method",
      "Gen 1 (θ₁)",
      "Gen 2 (θ₂)",
      "Gen 3 (θ₃)",
      "Gen 4 (θ₄)",
      "Full 10-Task",
      "M6 Fgt. ↓",
    ],
    rows: [
      {
        method: "ReST",
        cells: [
          { text: "71.25 ± 8.75" },
          { text: "65.00 ± 4.51" },
          { text: "55.00 ± 1.25" },
          { text: "44.58 ± 8.13" },
          { text: "59.00" },
          { text: "25.00" },
        ],
      },
      {
        method: "ReST + PCGrad",
        cells: [
          { text: "72.50 ± 6.61", tier: "second" },
          { text: "64.58 ± 5.05" },
          { text: "57.08 ± 7.64" },
          { text: "52.50 ± 10.90" },
          { text: "57.50" },
          { text: "33.62" },
        ],
      },
      {
        method: "ConSFT",
        cells: [
          { text: "76.25", tier: "best" },
          { text: "60.00" },
          { text: "62.50", tier: "second" },
          { text: "51.25" },
          { text: "64.00" },
          { text: "27.59" },
        ],
      },
      {
        method: "SimpleVLA-RL",
        cells: [
          { text: "57.50" },
          { text: "60.00" },
          { text: "52.50" },
          { text: "63.75", tier: "second" },
          { text: "77.00", tier: "second" },
          { text: "12.93", tier: "second" },
        ],
      },
      {
        method: "FPO",
        cells: [
          { text: "43.75" },
          { text: "67.50", tier: "second" },
          { text: "48.75" },
          { text: "41.25" },
          { text: "—" },
          { text: "—" },
        ],
      },
      {
        method: "Diffusion-DPO",
        cells: [
          { text: "26.25" },
          { text: "21.25" },
          { text: "—" },
          { text: "—" },
          { text: "—" },
          { text: "—" },
        ],
      },
      {
        method: "SOLVER (Ours)",
        isSolver: true,
        cells: [
          { text: "69.17 ± 4.73" },
          { text: "70.83 ± 3.15", tier: "best" },
          { text: "71.25 ± 1.25", tier: "best" },
          { text: "73.33 ± 3.82", tier: "best" },
          { text: "88.00*", tier: "best" },
          { text: "5.17*", tier: "best" },
        ],
      },
      {
        method: "w/o Gripper Guard (ablation)",
        isAblation: true,
        cells: [
          { text: "66.25" },
          { text: "61.25" },
          { text: "—" },
          { text: "—" },
          { text: "—" },
          { text: "—" },
        ],
      },
      {
        method: "w/ Forced Repulsion (ablation)",
        isAblation: true,
        cells: [
          { text: "58.75" },
          { text: "—" },
          { text: "—" },
          { text: "—" },
          { text: "—" },
          { text: "—" },
        ],
      },
    ],
    footnote:
      "Entries with ± report 3-seed mean ± SD; single values denote 1-seed paired CRN audits. *S1 G4 Full 10-Task audit (N = 200, +5.50 pp vs. Base, one-sided McNemar p₁ = 0.035; 3.45% M6 forgetting at G2).",
  },
  {
    id: "pi05-libero",
    tabLabel: "π0.5 LIBERO (3T & 10T)",
    title: "Table 2 — Multi-Gen 3-Seed Progression, Baselines & Causal Ablations on π0.5 (3.3B)",
    subtitle:
      "Panel A: 3-Task LIBERO (N = 80/seed). Panel B: 10-Task Generalist LIBERO (5 LIBERO-90 + 4 Goal-OOD + 1 Spatial-OOD, N = 220/seed). Values in %.",
    columns: [
      "Method",
      "Gen 1 Micro",
      "Gen 2 Micro",
      "Gen 2 Macro",
      "Base Fgt. ↓",
      "G1→2 Fgt. ↓",
      "Task 38 (Core)",
    ],
    rows: [
      {
        method: "Panel A — Pretrained Base π0.5 (θ₀)",
        isBase: true,
        cells: [
          { text: "21.25 (17/80)" },
          { text: "21.25" },
          { text: "17.50" },
          { text: "0.0" },
          { text: "—" },
          { text: "32.5" },
        ],
      },
      {
        method: "ReST",
        cells: [
          { text: "37.92 ± 3.15" },
          { text: "41.67 ± 2.60" },
          { text: "40.00 ± 3.33" },
          { text: "29.4" },
          { text: "—" },
          { text: "46.7 ± 7.6" },
        ],
      },
      {
        method: "Diffusion-DPO",
        cells: [
          { text: "3.75" },
          { text: "0.00" },
          { text: "0.00" },
          { text: "100.0" },
          { text: "100.0" },
          { text: "0.0" },
        ],
      },
      {
        method: "FPO",
        cells: [
          { text: "46.25" },
          { text: "25.00" },
          { text: "31.67" },
          { text: "82.4" },
          { text: "73.0" },
          { text: "5.0" },
        ],
      },
      {
        method: "SimpleVLA-RL",
        cells: [
          { text: "52.92 ± 1.91", tier: "second" },
          { text: "31.67 ± 11.81" },
          { text: "35.28 ± 10.42" },
          { text: "68.6" },
          { text: "66.8" },
          { text: "20.8 ± 19.4" },
        ],
      },
      {
        method: "ReST + L2-SP",
        cells: [
          { text: "41.25" },
          { text: "42.50" },
          { text: "31.67" },
          { text: "35.3" },
          { text: "18.2", tier: "best" },
          { text: "75.0", tier: "best" },
        ],
      },
      {
        method: "ReST + PCGrad",
        cells: [
          { text: "46.25 ± 4.33" },
          { text: "54.17 ± 2.89" },
          { text: "54.72 ± 2.10" },
          { text: "21.6", tier: "best" },
          { text: "25.6*", tier: "second" },
          { text: "52.5 ± 7.5" },
        ],
      },
      {
        method: "ConSFT",
        cells: [
          { text: "42.08 ± 2.89" },
          { text: "56.25 ± 8.75", tier: "second" },
          { text: "57.78 ± 7.74", tier: "second" },
          { text: "27.5" },
          { text: "35.5*" },
          { text: "51.7 ± 11.8" },
        ],
      },
      {
        method: "Archive-Only Control",
        cells: [
          { text: "40.00" },
          { text: "43.75" },
          { text: "38.33" },
          { text: "29.4" },
          { text: "—" },
          { text: "60.0" },
        ],
      },
      {
        method: "SOLVER (3-Task Ours)",
        isSolver: true,
        cells: [
          { text: "53.75 ± 6.96", tier: "best" },
          { text: "63.75 ± 5.45", tier: "best" },
          { text: "60.00 ± 5.07", tier: "best" },
          { text: "25.5", sub: "(17.6*)", tier: "second" },
          { text: "27.3" },
          { text: "75.0 ± 6.6", tier: "best" },
        ],
      },
      {
        method: "w/o Failure Repulsion (ablation)",
        isAblation: true,
        cells: [
          { text: "49.58 ± 2.89" },
          { text: "52.08 ± 5.05" },
          { text: "51.94 ± 6.03" },
          { text: "29.4*" },
          { text: "—" },
          { text: "52.5 ± 2.5" },
        ],
      },
      {
        method: "w/o Polar-Cone Projection (ablation)",
        isAblation: true,
        cells: [
          { text: "48.75" },
          { text: "50.00" },
          { text: "50.83" },
          { text: "41.2" },
          { text: "18.0" },
          { text: "47.5" },
        ],
      },
      {
        method: "w/o Causal Prefix Guard (ablation)",
        isAblation: true,
        cells: [
          { text: "48.75" },
          { text: "53.75" },
          { text: "51.67" },
          { text: "17.6" },
          { text: "25.6" },
          { text: "60.0" },
        ],
      },
      {
        method: "w/o Competence Gating (ablation)",
        isAblation: true,
        cells: [
          { text: "48.75" },
          { text: "53.75" },
          { text: "53.33" },
          { text: "29.4" },
          { text: "20.5" },
          { text: "55.0" },
        ],
      },
      {
        method: "Panel B — 10-Task Base π0.5 (θ₀)",
        isBase: true,
        cells: [
          { text: "25.91 (57/220)" },
          { text: "25.91" },
          { text: "25.25" },
          { text: "0.0" },
          { text: "—" },
          { text: "32.5" },
        ],
      },
      {
        method: "ReST (10-Task)",
        cells: [
          { text: "35.45" },
          { text: "37.73" },
          { text: "35.75" },
          { text: "47.4" },
          { text: "33.3" },
          { text: "57.5" },
        ],
      },
      {
        method: "ConSFT (10-Task)",
        cells: [
          { text: "36.36" },
          { text: "39.55" },
          { text: "37.25" },
          { text: "43.9" },
          { text: "30.0", tier: "second" },
          { text: "62.5" },
        ],
      },
      {
        method: "ReST + PCGrad (10-Task)",
        cells: [
          { text: "39.09 ± 0.79" },
          { text: "41.67 ± 2.58" },
          { text: "39.50 ± 1.52" },
          { text: "33.3", tier: "best" },
          { text: "33.3" },
          { text: "63.3 ± 13.8", tier: "second" },
        ],
      },
      {
        method: "SimpleVLA-RL (10-Task)",
        cells: [
          { text: "46.06 ± 2.33", tier: "best" },
          { text: "43.79 ± 6.53", tier: "second" },
          { text: "45.00 ± 4.51", tier: "best" },
          { text: "34.5", tier: "second" },
          { text: "31.6" },
          { text: "31.7 ± 27.4" },
        ],
      },
      {
        method: "SOLVER (10-Task Ours)",
        isSolver: true,
        cells: [
          { text: "40.76 ± 0.26", tier: "second" },
          { text: "46.21 ± 2.05", tier: "best" },
          { text: "43.92 ± 2.50", tier: "second" },
          { text: "34.5", tier: "second" },
          { text: "28.6", sub: "(23.3*)", tier: "best" },
          { text: "69.2 ± 3.8", tier: "best" },
        ],
      },
    ],
    footnote:
      "*Matched Seed-1 for 3-seed rows. On 10-Task LIBERO, SimpleVLA-RL crashes Core Task 38 by −40.0 pp (including a 0.0% Seed-2 wipe), whereas SOLVER climbs monotonically on 3/3 seeds and holds Task 38 at 69.2% ± 3.8% (p = 6.3×10⁻⁸ vs. SimpleVLA-RL).",
  },
  {
    id: "cross-embodiment",
    tabLabel: "12-DoF & 14-DoF Transfer",
    title: "Table 1B & 1C — 450M SmolVLA (RoboCasa365) & 14-DoF Bimanual RoboTwin 2.0",
    subtitle:
      "Top: 12-DoF Unseen-Kitchen RoboCasa365 (6 Tasks, N = 120/seed, Base 23.33%). Bottom: 14-DoF Bimanual RoboTwin 2.0 (SAPIEN 3.0, 5 Tasks, N = 70/seed, Base 27.14%).",
    columns: [
      "Method",
      "Gen 1 (θ₁)",
      "Gen 2 (θ₂)",
      "G1→2 Δ",
      "Δ Base",
      "Paired W/L",
      "Base Fgt. ↓",
    ],
    rows: [
      {
        method: "Panel B — 450M SmolVLA (12-DoF RoboCasa365)",
        isBase: true,
        cells: [
          { text: "Base 23.33" },
          { text: "23.33" },
          { text: "0.00" },
          { text: "0.00" },
          { text: "—" },
          { text: "0.00" },
        ],
      },
      {
        method: "ConSFT",
        cells: [
          { text: "10.00" },
          { text: "6.67" },
          { text: "−3.33" },
          { text: "−16.67" },
          { text: "0 / 20" },
          { text: "71.43" },
        ],
      },
      {
        method: "Diffusion-DPO",
        cells: [
          { text: "21.67", tier: "best" },
          { text: "9.17" },
          { text: "−12.50" },
          { text: "−14.17" },
          { text: "4 / 21" },
          { text: "75.00" },
        ],
      },
      {
        method: "ReST",
        cells: [
          { text: "20.83", tier: "second" },
          { text: "10.83" },
          { text: "−10.00" },
          { text: "−12.50" },
          { text: "3 / 18" },
          { text: "64.29" },
        ],
      },
      {
        method: "SimpleVLA-RL",
        cells: [
          { text: "17.50" },
          { text: "12.50" },
          { text: "−5.00" },
          { text: "−10.83" },
          { text: "3 / 16" },
          { text: "57.14", tier: "second" },
        ],
      },
      {
        method: "ReST + L2-SP",
        cells: [
          { text: "15.83" },
          { text: "12.50" },
          { text: "−3.33" },
          { text: "−10.83" },
          { text: "3 / 16" },
          { text: "57.14", tier: "second" },
        ],
      },
      {
        method: "FPO",
        cells: [
          { text: "17.50" },
          { text: "13.33" },
          { text: "−4.17" },
          { text: "−10.00" },
          { text: "4 / 16" },
          { text: "57.14", tier: "second" },
        ],
      },
      {
        method: "ReST + PCGrad",
        cells: [
          { text: "16.67" },
          { text: "15.00", tier: "second" },
          { text: "−1.67", tier: "second" },
          { text: "−8.33", tier: "second" },
          { text: "8 / 18", tier: "second" },
          { text: "64.29" },
        ],
      },
      {
        method: "SOLVER (SmolVLA 3-seed)",
        isSolver: true,
        cells: [
          { text: "20.00 ± 1.44" },
          { text: "19.72 ± 1.92", tier: "best" },
          { text: "−0.28†", tier: "best" },
          { text: "−3.61†", tier: "best" },
          { text: "10 / 23†", tier: "best" },
          { text: "27.38 ± 7.43†", tier: "best" },
        ],
      },
      {
        method: "w/o Failure Repulsion (SmolVLA S1)",
        isAblation: true,
        cells: [
          { text: "20.00" },
          { text: "23.33" },
          { text: "+3.33" },
          { text: "0.00" },
          { text: "5 / 5" },
          { text: "17.86" },
        ],
      },
      {
        method: "Panel C — 3.3B π0.5-RT (14-DoF RoboTwin 2.0)",
        isBase: true,
        cells: [
          { text: "Base 27.14" },
          { text: "27.14" },
          { text: "0.00" },
          { text: "0.00" },
          { text: "—" },
          { text: "0.00" },
        ],
      },
      {
        method: "Pos.-Only Vel. TR",
        cells: [
          { text: "31.43", tier: "second" },
          { text: "28.57" },
          { text: "−2.86" },
          { text: "+1.43" },
          { text: "4 / 3" },
          { text: "15.79", tier: "second" },
        ],
      },
      {
        method: "ReST + PCGrad",
        cells: [
          { text: "31.43", tier: "second" },
          { text: "30.00" },
          { text: "−1.43" },
          { text: "+2.86" },
          { text: "6 / 4" },
          { text: "21.05" },
        ],
      },
      {
        method: "ReST",
        cells: [
          { text: "28.57" },
          { text: "32.86" },
          { text: "+4.29", tier: "second" },
          { text: "+5.71" },
          { text: "6 / 2" },
          { text: "10.53", tier: "best" },
        ],
      },
      {
        method: "ConSFT",
        cells: [
          { text: "30.00" },
          { text: "34.29" },
          { text: "+4.29", tier: "second" },
          { text: "+7.14" },
          { text: "8 / 3" },
          { text: "15.79", tier: "second" },
        ],
      },
      {
        method: "SimpleVLA-RL",
        cells: [
          { text: "34.29", tier: "best" },
          { text: "38.57", tier: "second" },
          { text: "+4.29", tier: "second" },
          { text: "+11.43", tier: "second" },
          { text: "11 / 3", tier: "second" },
          { text: "15.79", tier: "second" },
        ],
      },
      {
        method: "SOLVER (RoboTwin 2.0)",
        isSolver: true,
        cells: [
          { text: "28.57", sub: "(29.52 ± 0.82)" },
          { text: "40.00", sub: "(36.67 ± 2.97)‡", tier: "best" },
          { text: "+11.43", tier: "best" },
          { text: "+12.86", tier: "best" },
          { text: "12 / 3", tier: "best" },
          { text: "15.79", tier: "second" },
        ],
      },
    ],
    footnote:
      "†SmolVLA pooled 3-seed Δ & W/L across 360 eps (every seed 17.50%–20.83% beats every baseline). ‡RoboTwin 2.0 S1 CRN (N = 70); 3-seed SOLVER (210 eps) climbs monotonically on 3/3 seeds to 36.67% ± 2.97% (+9.52 pp, p = 0.0029).",
  },
  {
    id: "libero-pro",
    tabLabel: "Zero-Shot LIBERO-PRO",
    title: "Table 3 — 24-Task Zero-Shot Counterfactual Transfer on LIBERO-PRO (N = 144)",
    subtitle:
      "Evaluates consolidated θ₂ checkpoints directly on unseen counterfactual goal/layout perturbations without additional training.",
    columns: [
      "Method",
      "Success Rate (%)",
      "Δ Base (pp, 95% CI)",
      "Paired W/L",
      "Retention (%)",
    ],
    rows: [
      {
        method: "Pretrained Base π0.5 (θ₀)",
        isBase: true,
        cells: [
          { text: "40.97" },
          { text: "0.00" },
          { text: "—" },
          { text: "100.00" },
        ],
      },
      {
        method: "10-Task ReST (θ₂)",
        cells: [
          { text: "42.36" },
          { text: "+1.39 [−2.08, +4.86]" },
          { text: "4 / 2" },
          { text: "96.61" },
        ],
      },
      {
        method: "10-Task SOLVER w/o Failure Repulsion (θ₂)",
        isAblation: true,
        cells: [
          { text: "43.06", tier: "second" },
          { text: "+2.08 [−0.69, +5.56]", tier: "second" },
          { text: "4 / 1", tier: "second" },
          { text: "98.31", tier: "best" },
        ],
      },
      {
        method: "10-Task SOLVER (θ₂, Ours)",
        isSolver: true,
        cells: [
          { text: "45.83", tier: "best" },
          { text: "+4.86 [+1.39, +9.03]", tier: "best" },
          { text: "8 / 1*", tier: "best" },
          { text: "98.31", tier: "best" },
        ],
      },
      {
        method: "3-Task ReST (θ₂)",
        cells: [
          { text: "43.75" },
          { text: "+2.78 [−1.39, +6.94]" },
          { text: "7 / 3" },
          { text: "94.92" },
        ],
      },
      {
        method: "3-Task Pos.-Only Vel. TR (θ₂)",
        cells: [
          { text: "46.53", tier: "best" },
          { text: "+5.56 [+1.39, +10.42]", tier: "best" },
          { text: "10 / 2", tier: "best" },
          { text: "96.61", tier: "best" },
        ],
      },
      {
        method: "3-Task SOLVER w/o Failure Repulsion (θ₂)",
        isAblation: true,
        cells: [
          { text: "45.83", tier: "second" },
          { text: "+4.86 [+0.69, +9.72]", tier: "second" },
          { text: "9 / 2*", tier: "second" },
          { text: "96.61", tier: "best" },
        ],
      },
      {
        method: "3-Task SOLVER (θ₂)",
        cells: [
          { text: "42.36" },
          { text: "+1.39 [−2.78, +5.56]" },
          { text: "6 / 4" },
          { text: "93.22" },
        ],
      },
    ],
    footnote:
      "*10-Task SOLVER achieves 5W/0L paired dominance over ReST (p = 0.039 vs. Base) with 98.31% retention, demonstrating that multi-task diversity unlocks repulsion for OOD transfer.",
  },
]

export const PUBLICATION_FIGURES: PublicationFigure[] = [
  {
    id: "fig3",
    number: "Figure 3",
    title: "Cross-Backbone Success Rates, 4-Gen Monotonicity & Skill Forgetting",
    caption:
      "SOLVER ranks #1 among all RSI baselines across all six evaluations (3.0B GR00T-3B, 3.3B π0.5, 450M SmolVLA, 14-DoF RoboTwin 2.0), sustains monotonic 4-gen GR00T-3B gains (61.3% to 73.3%), and prevents catastrophic skill forgetting.",
    src: "./figures/fig3_main_results.png",
    width: 1464,
    height: 738,
    category: "main",
  },
  {
    id: "fig4",
    number: "Figure 4",
    title: "Gripper Causal-Chain Guard & Multi-Embodiment Suites",
    caption:
      "Dual-camera manipulation anatomy on two-stage LIBERO-10 Task 08 showing closed-gripper Subgoal 1 protection (t ∈ [110, 200)) and cliff divergence repulsion (t = 95), alongside 7/12/14-DoF rigs and LIBERO-PRO.",
    src: "./figures/fig4_qualitative_setup.png",
    width: 2033,
    height: 1058,
    category: "main",
  },
  {
    id: "figA2",
    number: "Figure A2",
    title: "Paired McNemar / Bootstrap Forest Plot & Per-Task Generalist Progression",
    caption:
      "Effect sizes with 95% bootstrap CIs across all paired comparisons (left) and per-task progression on 10-task π0.5 LIBERO where 9/10 tasks improve (+22.3 pp S1, +20.3 pp 3-seed) while highlighting mirror-symmetric task interference (right).",
    src: "./figures/figA2_stats_and_pertask.png",
    width: 3120,
    height: 1545,
    category: "appendix",
  },
  {
    id: "figA3",
    number: "Figure A3",
    title: "Individual Seed Trajectories & Cross-Embodiment Task Heatmaps",
    caption:
      "All 3 GR00T-3B seeds climb cleanly above Base θ₀ under SOLVER (left), alongside per-task success-rate heatmaps on 450M SmolVLA RoboCasa365 (center) and 14-DoF bimanual RoboTwin 2.0 (right).",
    src: "./figures/figA3_cross_suite_seeds.png",
    width: 2880,
    height: 1005,
    category: "appendix",
  },
  {
    id: "figA4",
    number: "Figure A4",
    title: "Intermediate Dual-Camera Transitions & Baseline Collapse Forensics",
    caption:
      "Step-by-step dual-camera visual verification of Subgoal 1 guarding at t = 130 and t = 175 (top), paired with real failed episodes diagnosing prefix erosion, confounder overwriting, and compact-backbone collapse (bottom).",
    src: "./figures/figA4_failure_forensics.png",
    width: 1458,
    height: 978,
    category: "appendix",
  },
]

export const EMBODIMENT_SUITES: EmbodimentSuite[] = [
  {
    id: "franka-7dof",
    dof: "7-DoF",
    name: "Franka Emika Panda (LIBERO & LIBERO-PRO)",
    engine: "MuJoCo",
    backbone: "GR00T-N1.5-3B (16-layer DiT) & π0.5 (PaliGemma-2B + SigLIP)",
    resolution: "512×512 Dual-Camera (Agentview + Wrist)",
    horizon: "H = 10 (π0.5) / H = 16 (GR00T-3B)",
    summary:
      "Long-horizon multi-stage tabletop manipulation spanning LIBERO-10, 10-task Generalist LIBERO-90 + Goal/Spatial-OOD, and 24-task zero-shot counterfactual LIBERO-PRO.",
    accent: "blue",
    tasks: [
      {
        id: "l10-00",
        label: "L10:00 Basket",
        instruction: "Put both the alphabet soup and the tomato sauce in the basket.",
        cameras: [
          {
            label: "Agentview (512×512)",
            src: "./sim/atlas/libero10_hd_task0.png",
            width: 512,
            height: 512,
          },
          {
            label: "Wrist Camera (512×512)",
            src: "./sim/atlas/libero10_hd_task0_wrist.png",
            width: 512,
            height: 512,
          },
        ],
      },
      {
        id: "l10-02",
        label: "L10:02 Stove & Moka",
        instruction: "Turn on the stove and put the moka pot on it.",
        cameras: [
          {
            label: "Agentview (512×512)",
            src: "./sim/atlas/libero10_hd_task2.png",
            width: 512,
            height: 512,
          },
          {
            label: "Wrist Camera (512×512)",
            src: "./sim/atlas/libero10_hd_task2_wrist.png",
            width: 512,
            height: 512,
          },
        ],
      },
      {
        id: "l10-07",
        label: "L10:07 Groceries",
        instruction: "Put both the cream cheese box and the butter in the basket.",
        cameras: [
          {
            label: "Agentview (512×512)",
            src: "./sim/atlas/libero10_hd_task7.png",
            width: 512,
            height: 512,
          },
          {
            label: "Wrist Camera (512×512)",
            src: "./sim/atlas/libero10_hd_task7_wrist.png",
            width: 512,
            height: 512,
          },
        ],
      },
      {
        id: "libero-pro",
        label: "LIBERO-PRO OOD",
        instruction: "Zero-shot counterfactual goal & layout swap evaluation (24 tasks, N = 144).",
        cameras: [
          {
            label: "Dual Moka Setup (ID Reference)",
            src: "./sim/atlas/libero10_hd_task8_mokapots.png",
            width: 512,
            height: 512,
          },
          {
            label: "LIBERO-PRO Counterfactual Goal Swap",
            src: "./sim/atlas/sim_liberopro_libero_goal_swap.png",
            width: 512,
            height: 512,
          },
        ],
      },
    ],
  },
  {
    id: "robocasa-12dof",
    dof: "12-DoF",
    name: "PandaOmron Mobile Kitchen (RoboCasa365)",
    engine: "MuJoCo",
    backbone: "450M SmolVLA (SmolVLM2 + Compact Flow Action Expert)",
    resolution: "512×512 Stereo Kitchen Cameras",
    horizon: "H = 50 Action Chunk (3-tap seam blending)",
    summary:
      "Unseen kitchen layouts testing compact-capacity robustness. Automatic epistemic shrinkage prevents the 57%–75% catastrophic forgetting exhibited by all seven baselines.",
    accent: "amber",
    tasks: [
      {
        id: "rc-pnp",
        label: "PnP Counter to Cab",
        instruction: "Pick an object from the kitchen counter and place it inside the cabinet.",
        cameras: [
          {
            label: "Left Stereo Agentview (512×512)",
            src: "./sim/atlas/robocasa_PnPCounterToCab_robot0_agentview_left.png",
            width: 512,
            height: 512,
          },
          {
            label: "Right Stereo Agentview (512×512)",
            src: "./sim/atlas/robocasa_PnPCounterToCab_robot0_agentview_right.png",
            width: 512,
            height: 512,
          },
        ],
      },
      {
        id: "rc-microwave",
        label: "Turn On Microwave",
        instruction: "Approach the kitchen appliance and actuate the microwave control panel.",
        cameras: [
          {
            label: "Left Stereo Agentview (512×512)",
            src: "./sim/atlas/robocasa_TurnOnMicrowave_robot0_agentview_left.png",
            width: 512,
            height: 512,
          },
          {
            label: "Right Stereo Agentview (512×512)",
            src: "./sim/atlas/robocasa_TurnOnMicrowave_robot0_agentview_right.png",
            width: 512,
            height: 512,
          },
        ],
      },
    ],
  },
  {
    id: "robotwin-14dof",
    dof: "14-DoF",
    name: "Bimanual Aloha Dual-Arm (RoboTwin 2.0)",
    engine: "SAPIEN 3.0",
    backbone: "3.3B π0.5-RT (PaliGemma-2B + Dual-Arm Action Expert)",
    resolution: "Synchronized 4-Camera Rig (320×240) + Wide 640×480",
    horizon: "H = 50 Bimanual Action Chunk",
    summary:
      "Coordinated dual-arm manipulation across five SAPIEN 3.0 tasks. Standardized proprioceptive splitting scales seamlessly to 14 active DoF, climbing monotonically across 3/3 seeds to 36.67% ± 2.97% (40.00% S1).",
    accent: "emerald",
    tasks: [
      {
        id: "rt-handover",
        label: "Handover Block",
        instruction: "Grasp the target block with one arm and transfer it cleanly to the opposite arm.",
        wideSrc: "./sim/atlas/robotwin_handover_block_wide_diag_high.png",
        wideWidth: 640,
        wideHeight: 480,
        cameras: [
          {
            label: "Head Camera",
            src: "./sim/atlas/robotwin_handover_block_head_camera.png",
            width: 320,
            height: 240,
          },
          {
            label: "Front Camera",
            src: "./sim/atlas/robotwin_handover_block_front_camera.png",
            width: 320,
            height: 240,
          },
          {
            label: "Left Wrist",
            src: "./sim/atlas/robotwin_handover_block_left_camera.png",
            width: 320,
            height: 240,
          },
          {
            label: "Right Wrist",
            src: "./sim/atlas/robotwin_handover_block_right_camera.png",
            width: 320,
            height: 240,
          },
        ],
      },
      {
        id: "rt-stack",
        label: "Stack Two Blocks",
        instruction: "Coordinate left and right manipulators to align and stack two tabletop blocks.",
        wideSrc: "./sim/atlas/robotwin_stack_blocks_two_wide_diag_high.png",
        wideWidth: 640,
        wideHeight: 480,
        cameras: [
          {
            label: "Head Camera",
            src: "./sim/atlas/robotwin_stack_blocks_two_head_camera.png",
            width: 320,
            height: 240,
          },
          {
            label: "Front Camera",
            src: "./sim/atlas/robotwin_stack_blocks_two_front_camera.png",
            width: 320,
            height: 240,
          },
          {
            label: "Left Wrist",
            src: "./sim/atlas/robotwin_stack_blocks_two_left_camera.png",
            width: 320,
            height: 240,
          },
          {
            label: "Right Wrist",
            src: "./sim/atlas/robotwin_stack_blocks_two_right_camera.png",
            width: 320,
            height: 240,
          },
        ],
      },
    ],
  },
]

export const BACKBONE_SPECS = [
  {
    backbone: "GR00T-N1.5-3B",
    scale: "3.0B",
    vlmFrozen: "Eagle-2.5 VLM (BF16 Frozen)",
    expertLora: "16-layer DiT Action Expert (FP32 LoRA)",
    embodiment: "7-DoF Franka (LIBERO-10)",
    horizon: "16-step chunk",
    inference: "1.0× Base Latency",
  },
  {
    backbone: "π0.5 & π0.5-RT",
    scale: "3.3B",
    vlmFrozen: "PaliGemma-2B + SigLIP (BF16 Frozen)",
    expertLora: "Flow-Matching Action Expert (FP32 LoRA)",
    embodiment: "7-DoF LIBERO / 14-DoF RoboTwin 2.0",
    horizon: "10 / 50-step chunk",
    inference: "1.0× Base Latency",
  },
  {
    backbone: "SmolVLA",
    scale: "450M",
    vlmFrozen: "SmolVLM2 (BF16 Frozen)",
    expertLora: "Compact Action Expert (FP32 LoRA)",
    embodiment: "12-DoF PandaOmron (RoboCasa365)",
    horizon: "50-step chunk",
    inference: "1.0× Base Latency",
  },
] as const

export interface FaqItem {
  question: string
  paragraphs: Array<{ lead: string; rest: string }>
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Why do physically verified VLA rollouts still collapse during self-training?",
    paragraphs: [
      {
        lead: "Verification alone does not fix trajectory credit ambiguity or shared-parameter drift.",
        rest: " In outcome-broadcast RL (SimpleVLA-RL, FPO), binary success or failure is broadcast uniformly across every step. Once shared-prefix fit hits the PPO upper clip, positive reinforcement halts while later-failing rollouts keep pushing that valid prefix down. Resetting the reference policy each round locks that erosion in as a one-way ratchet.",
      },
      {
        lead: "Meanwhile, self-collected wins skew toward easy tasks",
        rest: " and bend mastered velocity fields inside a single Action Expert as recursion depth (up to 4 generations), task count (10 tasks), or model capacity (450M) tightens.",
      },
    ],
  },
  {
    question: "Does SOLVER use an external VLM judge, dense rewards, or test-time search?",
    paragraphs: [
      {
        lead: "No. SOLVER uses only binary task success/failure outcomes and proprioception already emitted by the robot.",
        rest: " Divergence localization compares joint trajectories against the model's own archived successes, and deployment loads one standalone FP32 Action-Expert LoRA at exact 1.0× base inference latency.",
      },
    ],
  },
  {
    question: "Why is a proprioceptive Gripper Guard needed on successful rollouts?",
    paragraphs: [
      {
        lead: "Naive stall-cutting mistakes careful multi-stage grasps for empty-handed hesitation.",
        rest: " On two-stage LIBERO-10 Task 08, seating the first Moka pot onto the burner pauses end-effector velocity around Step 175. Checking for sustained closed-gripper contact (6+ frames) or a grasp–release cycle keeps full training weight across Subgoal 1, avoiding a −5.0 pp Target-4 Gen 1→2 regression.",
      },
    ],
  },
  {
    question: "How does the same recipe transfer from 450M SmolVLA to 3.3B bimanual π0.5-RT?",
    paragraphs: [
      {
        lead: "Every weight is dimensionless and derived automatically from observed task success rates and archive counts.",
        rest: " Standardized proprioception transfers across 7, 12, and 14 active DoF without manual retuning. An automatic competence gate turns off unnecessary repulsion on majority-solved suites like GR00T-3B (60.7% base success), while epistemic shrinkage prevents the 57%–75% forgetting seen in all seven baselines on 450M SmolVLA. See §3 of the paper for full formulas.",
      },
    ],
  },
  {
    question: "Why aren't PCGrad, L2-SP, or GEM enough to stop catastrophic forgetting?",
    paragraphs: [
      {
        lead: "Weight-space penalties (L2-SP) do not directly control multi-step action-chunk drift,",
        rest: " while pairwise surgery (PCGrad) can break one skill wall while fixing another, and boundary-only projection (GEM) leaves second-order curvature drift unchecked across steps.",
      },
      {
        lead: "SOLVER pairs velocity anchoring with joint polar-cone projection (<0.1 ms)",
        rest: " plus an inward restoring cushion so every mastered skill remains protected simultaneously across optimization steps (see §3.3 and Appendix A of the paper for formal proofs).",
      },
    ],
  },
  {
    question: "What is the training and deployment overhead?",
    paragraphs: [
      {
        lead: "Deployment overhead is strictly 1.0× base latency.",
        rest: " The Vision-Language backbone stays frozen in BF16 and only one low-rank FP32 Action-Expert LoRA is updated. Solving the compact polar-cone projection adds under 0.1 ms per step (1.4–2.3× offline training wall-clock relative to plain ReST, with zero inference cost).",
      },
    ],
  },
  {
    question: "What are the current limitations and hardware safety requirements?",
    paragraphs: [
      {
        lead: "Divergence localization requires non-zero initial base success",
        rest: " and does not yet separate mirror-symmetric task interference (such as mirrored left-to-right vs. right-to-left swaps). On 450M SmolVLA, automatic epistemic shrinkage stops collapse without exceeding the pretrained base policy in two 1-shot rounds.",
      },
      {
        lead: "All experiments run in MuJoCo and SAPIEN 3.0.",
        rest: " Deploying autonomous recursive practice on physical hardware requires workspace barriers, joint velocity and force-torque limits, and emergency-stop supervision.",
      },
    ],
  },
]

export const FOOTNOTES = [
  {
    id: "fn1",
    text: "GR00T-N1.5-3B Target-4 LIBERO-10 uses 240 practice episodes per generation across 4 recursive generations (3-seed mean ± SD for SOLVER, ReST+PCGrad, and ReST; 1-seed paired CRN for SimpleVLA-RL, ConSFT, FPO, and Diffusion-DPO). Full 10-Task G4 audit evaluates N = 200 paired CRN episodes (+5.50 pp over Base 82.50%, one-sided McNemar p₁ = 0.035; Mastered-6 forgetting 5.17% at G4, 3.45% at G2).",
  },
  {
    id: "fn2",
    text: "π0.5 (3.3B) LIBERO suites use 3-seed paired SHA-256 Common-Random-Numbers (CRN) noise: 3-Task (N = 80/seed, 240 total episodes, p < 10⁻²⁰ vs. Base, p = 0.019 vs. PCGrad, p < 10⁻¹¹ vs. SimpleVLA-RL) and 10-Task generalist (5 LIBERO-90 + 4 Goal-OOD + 1 Spatial-OOD, N = 220/seed, 660 total episodes, p < 10⁻¹⁷ vs. Base).",
  },
  {
    id: "fn3",
    text: "Paired skill forgetting measures Pr[fail at θ_r | succeed at θ₀] (Base Fgt.) or Pr[fail at θ₂ | succeed at θ₁] (G1→2 Fgt.) on identical SHA-256 CRN seeds. On 12-DoF unseen-kitchen RoboCasa365 (450M SmolVLA, N = 120/seed), all seven baselines forget 57.14%–75.00% of base successes while 3-seed SOLVER holds forgetting to 27.38% ± 7.43%.",
  },
  {
    id: "fn4",
    text: "Code-to-theory mechanistic audit confirms 100% identical Core/Frontier partitions, scalar Empirical-Bayes weight agreement within 5×10⁻⁵ against logged training JSON traces, and 0.0 pre-AdamW Euclidean KKT inner-product violations across audited Phase-II iterations.",
  },
] as const

export const HEADLINE_SUMMARY_ROWS = [
  {
    suite: "Full 10-Task LIBERO-10",
    detail: "GR00T-N1.5-3B · G4 (N = 200)",
    base: "82.5%",
    baseline: "77.0%",
    baselineName: "SimpleVLA-RL",
    solver: "88.0%",
    forgetting: "5.2% M6 Fgt.",
  },
  {
    suite: "4-Gen Target-4 LIBERO-10",
    detail: "GR00T-N1.5-3B · 3-seed",
    base: "61.3%",
    baseline: "63.8%*",
    baselineName: "SimpleVLA-RL",
    solver: "73.3%",
    forgetting: "Monotonic 4/4",
  },
  {
    suite: "3-Task LIBERO",
    detail: "π0.5 (3.3B) · 3-seed",
    base: "21.3%",
    baseline: "56.3%",
    baselineName: "ConSFT",
    solver: "63.8%",
    forgetting: "+42.5 pp vs. Base",
  },
  {
    suite: "10-Task Generalist LIBERO",
    detail: "π0.5 (3.3B) · 3-seed",
    base: "25.9%",
    baseline: "43.8%",
    baselineName: "SimpleVLA-RL",
    solver: "46.2%",
    forgetting: "69.2% Core T38",
  },
  {
    suite: "14-DoF Bimanual RoboTwin 2.0",
    detail: "π0.5-RT · SAPIEN 3.0",
    base: "27.1%",
    baseline: "38.6%",
    baselineName: "SimpleVLA-RL",
    solver: "40.0%",
    forgetting: "36.7% 3-seed",
  },
  {
    suite: "12-DoF Unseen RoboCasa365",
    detail: "SmolVLA (450M) · 3-seed",
    base: "23.3%",
    baseline: "15.0%*",
    baselineName: "ReST+PCGrad",
    solver: "19.7%",
    forgetting: "27.4% vs. 57–75%",
  },
  {
    suite: "24-Task Zero-Shot LIBERO-PRO",
    detail: "π0.5 10T Gen 2 · Counterfactual",
    base: "41.0%",
    baseline: "42.4%",
    baselineName: "ReST",
    solver: "45.8%",
    forgetting: "98.3% retention",
  },
] as const
