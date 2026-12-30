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
  agentviewSrc: string
  wristSrc: string
  description: string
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
  captionLabel: "Task instruction" | "Evaluated suite tasks" | "Evaluation protocol"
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
  status: "arXiv:2612.46774 [cs.RO]",
  inferenceBadge: "1.0× Standalone Inference",
  pdfUrl: "./paper/SOLVER_preprint.pdf",
  arxivUrl: "https://arxiv.org/abs/2612.46774",
  codeUrl: "https://github.com/MingxiJiang/SOLVER",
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
    naiveWeight: 0.25,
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
    naiveWeight: 0.25,
    note: "Kinematic alignment progresses without empty-handed hesitation.",
  },
  {
    step: 85,
    phase: "Descend",
    caption: "Arm descends onto the Subgoal 1 grasp pose",
    gripper: -1,
    agentviewSrc: "./sim/rollout/ep0_s085_g-1.0.png",
    wristSrc: "./sim/rollout/ep0_s085_wrist.png",
    subgoalStatus: "Approach",
    solverWeight: 1.0,
    naiveWeight: 0.25,
    note: "Pre-contact descent immediately prior to finger closure.",
  },
  {
    step: 110,
    phase: "Grasp SG1",
    caption: "Gripper closes on the first Moka pot",
    gripper: 1,
    agentviewSrc: "./sim/rollout/ep0_s110_g+1.0.png",
    wristSrc: "./sim/rollout/ep0_s110_wrist.png",
    subgoalStatus: "Subgoal 1 Guarded",
    solverWeight: 1.0,
    naiveWeight: 0.25,
    note: "Gripper Causal Guard detects closed contact and keeps Subgoal 1 at full weight.",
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
    naiveWeight: 0.25,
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
    naiveWeight: 0.25,
    note: "Without the gripper guard, naive stall cutting down-weights this Subgoal 1 transport segment to 25% on GR00T-3B.",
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
    naiveWeight: 0.25,
    note: "Velocity thresholding misreads this seating pause as stalling, causing a 5.0 pp Gen 1 to Gen 2 drop on Target-4.",
  },
  {
    step: 200,
    phase: "Release",
    caption: "Moka pot seated on burner and gripper re-opens",
    gripper: -1,
    agentviewSrc: "./sim/rollout/ep0_s200_g-1.0.png",
    wristSrc: "./sim/rollout/ep0_s200_wrist.png",
    subgoalStatus: "Release",
    solverWeight: 1.0,
    naiveWeight: 1.0,
    note: "Completed grasp-release cycle (6 or more closed frames) certifies Subgoal 1 completion.",
  },
  {
    step: 230,
    phase: "Retract",
    caption: "Arm clears the burner to transition toward the second Moka pot",
    gripper: -1,
    agentviewSrc: "./sim/rollout/ep0_s230_g-1.0.png",
    wristSrc: "./sim/rollout/ep0_s230_wrist.png",
    subgoalStatus: "Subgoal 2",
    solverWeight: 1.0,
    naiveWeight: 1.0,
    note: "Transition into Subgoal 2 retains full trajectory supervision.",
  },
  {
    step: 260,
    phase: "Pot 2",
    caption: "Approaching the second Moka pot for multi-stage completion",
    gripper: -1,
    agentviewSrc: "./sim/rollout/ep0_s260_g-1.0.png",
    wristSrc: "./sim/rollout/ep0_s260_wrist.png",
    subgoalStatus: "Subgoal 2",
    solverWeight: 1.0,
    naiveWeight: 1.0,
    note: "Solved rollouts enter the monotone Pareto-shortest success archive and retire from failures.",
  },
]

export const FAILURE_CLIFFS: FailureCliffEpisode[] = [
  {
    id: "cliff-5",
    label: "Ep. 5 (Missed Grasp)",
    stepLabel: "Divergence at t = 95",
    failureMode: "Premature finger closure on the Moka pot handle",
    tDiv: 95,
    agentviewSrc: "./sim/cliffs/libero_cliff_5_step95.png",
    wristSrc: "./sim/cliffs/libero_cliff_5_step95_wrist.png",
    description:
      "Steps before t = 95 follow the valid approach manifold shared with archived successes. Once standardized proprioceptive distance crosses the dispersion threshold for three consecutive steps at t_div = 95, SOLVER anchors the prefix [0, c_pre) and restricts repulsion to [t_div, t_end) while excising the tail [t_end, L).",
  },
  {
    id: "cliff-0",
    label: "Ep. 0 (Hover Stall)",
    stepLabel: "Divergence at t = 105",
    failureMode: "Post-approach hover drift without descent",
    tDiv: 105,
    agentviewSrc: "./sim/cliffs/libero_cliff_0_step105.png",
    wristSrc: "./sim/cliffs/libero_cliff_0_step105_wrist.png",
    description:
      "Under uniform outcome-broadcast RL (SimpleVLA-RL and FPO), negative episode advantage penalizes the valid pre-hover alignment. SOLVER anchors [0, c_pre) inside the velocity trust region and isolates the post-divergence hover error starting at t_div = 105.",
  },
  {
    id: "cliff-12",
    label: "Ep. 12 (Grasp Arrest)",
    stepLabel: "Divergence at t = 105",
    failureMode: "Off-axis contact arrest after valid approach",
    tDiv: 105,
    agentviewSrc: "./sim/cliffs/libero_cliff_12_step105.png",
    wristSrc: "./sim/cliffs/libero_cliff_12_step105_wrist.png",
    description:
      "Standardized joint dispersion detects off-axis contact arrest at t_div = 105 without any external VLM judge, preserving reaching velocities on [0, c_pre) while isolating the jammed grasp window [t_div, t_end).",
  },
]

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
        method: "w/o Failure Repulsion (w_neg = 0, 3-seed)",
        isAblation: true,
        cells: [
          { text: "49.58 ± 2.89" },
          { text: "52.08 ± 5.05" },
          { text: "51.94 ± 6.03" },
          { text: "29.4*" },
          { text: "—" },
          { text: "52.5 ± 2.5", sub: "(55.0*)" },
        ],
      },
      {
        method: "w/o Polar-Cone Projection (S1 vs. 55.0% w_neg = 0 ref.)",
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
        method: "w/o Causal Prefix Guard (S1 vs. 55.0% w_neg = 0 ref.)",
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
        method: "w/o Competence Gating (S1 vs. 55.0% w_neg = 0 ref.)",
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
      {
        method: "w/o Failure Repulsion (10-Task, w_neg = 0)",
        isAblation: true,
        cells: [
          { text: "37.27 ± 2.08" },
          { text: "39.09 ± 2.08" },
          { text: "36.75 ± 1.75" },
          { text: "36.8*" },
          { text: "—" },
          { text: "62.5 ± 6.6", sub: "(70.0*)" },
        ],
      },
    ],
    footnote:
      "*Matched Seed-1 for 3-seed rows. In Panel A, 1-seed component ablations compare against the matched S1 w_neg = 0 reference (55.00% Micro/Macro). On 10-Task LIBERO, SimpleVLA-RL drops Core Task 38 by −40.0 pp (0.0% Seed-2 wipe), whereas SOLVER climbs monotonically on 3/3 seeds and holds Task 38 at 69.2% ± 3.8% (p = 6.3×10⁻⁸ vs. SimpleVLA-RL).",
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
      {
        method: "w/o Failure Repulsion (RoboTwin S1, w_neg = 0)",
        isAblation: true,
        cells: [
          { text: "32.86" },
          { text: "31.43" },
          { text: "−1.43" },
          { text: "+4.29" },
          { text: "4 / 1" },
          { text: "5.26" },
        ],
      },
    ],
    footnote:
      "†SmolVLA pooled 3-seed Δ & W/L across 360 eps (S1 N = 120: 20.83%, 3/6 W/L, 21.43% Fgt.; all 3/3 seeds beat all 7 baselines). ‡RoboTwin 2.0 S1 CRN (N = 70); 3-seed SOLVER (210 eps) climbs monotonically on 3/3 seeds to 36.67% ± 2.97% (+9.52 pp, p = 0.0029).",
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
      "*vs. ReST: 5/0 for 10-Task SOLVER (p = 0.039 vs. Base) with 98.31% retention; 5/2 for 3-Task w/o Failure Repulsion.",
  },
]

export const PUBLICATION_FIGURES: PublicationFigure[] = [
  {
    id: "fig3",
    number: "Figure 3",
    title: "Cross-Backbone Success Rates, 4-Gen Monotonicity & Skill Forgetting",
    caption:
      "SOLVER ranks #1 among all RSI baselines across all six evaluations (3.0B GR00T-3B, 3.3B π0.5, 450M SmolVLA, 14-DoF RoboTwin 2.0), sustains monotonic 4-gen GR00T-3B gains (61.3% to 73.3%), and curbs skill forgetting.",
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
      "Dual-camera manipulation anatomy on two-stage LIBERO-10 Task 08 showing closed-gripper Subgoal 1 protection (t ∈ [110, 200)) and cliff divergence repulsion (t_div = 95), alongside 7/12/14-DoF rigs and LIBERO-PRO.",
    src: "./figures/fig4_qualitative_setup.png",
    width: 2033,
    height: 1058,
    category: "main",
  },
  {
    id: "fig6",
    number: "Figure 6",
    title: "Paired McNemar / Bootstrap Forest Plot & Per-Task Generalist Progression",
    caption:
      "Effect sizes with 95% bootstrap CIs across all paired comparisons (left) and per-task progression on 10-task π0.5 LIBERO where 9/10 tasks improve (+22.3 pp S1, +20.3 pp 3-seed) while highlighting mirror-symmetric task interference (right).",
    src: "./figures/figA2_stats_and_pertask.png",
    width: 3120,
    height: 1545,
    category: "appendix",
  },
  {
    id: "fig7",
    number: "Figure 7",
    title: "Individual Seed Trajectories & Cross-Embodiment Task Heatmaps",
    caption:
      "All 3 GR00T-3B seeds climb above Base under SOLVER (left), alongside per-task success-rate heatmaps on 450M SmolVLA RoboCasa365 (center) and 14-DoF bimanual RoboTwin 2.0 (right).",
    src: "./figures/figA3_cross_suite_seeds.png",
    width: 2880,
    height: 1005,
    category: "appendix",
  },
  {
    id: "fig8",
    number: "Figure 8",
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
    resolution: "512×512 Dual-Camera (Agentview and Wrist)",
    horizon: "H = 10 (π0.5) / H = 16 (GR00T-3B)",
    summary:
      "Long-horizon multi-stage tabletop manipulation spanning LIBERO-10, 10-task Generalist LIBERO-90 with Goal and Spatial OOD tasks, and 24-task zero-shot counterfactual LIBERO-PRO.",
    accent: "blue",
    tasks: [
      {
        id: "l10-00",
        label: "LIBERO-10 Task 00",
        captionLabel: "Task instruction",
        instruction: "Put both the alphabet soup and the tomato sauce in the basket.",
        cameras: [
          {
            label: "Agentview (512×512)",
            src: "./sim/atlas/libero10_hd_task0.png",
            width: 512,
            height: 512,
          },
          {
            label: "Wrist camera (512×512)",
            src: "./sim/atlas/libero10_hd_task0_wrist.png",
            width: 512,
            height: 512,
          },
        ],
      },
      {
        id: "l10-02",
        label: "LIBERO-10 Task 02",
        captionLabel: "Task instruction",
        instruction: "Turn on the stove and put the moka pot on it.",
        cameras: [
          {
            label: "Agentview (512×512)",
            src: "./sim/atlas/libero10_hd_task2.png",
            width: 512,
            height: 512,
          },
          {
            label: "Wrist camera (512×512)",
            src: "./sim/atlas/libero10_hd_task2_wrist.png",
            width: 512,
            height: 512,
          },
        ],
      },
      {
        id: "l90-suite",
        label: "LIBERO-90 (T0 / T15 / T38)",
        captionLabel: "Evaluated suite tasks",
        instruction:
          "Representative LIBERO-90 scenes from the 10-task generalist π0.5 suite: Task 0 (drawer and boxes), Task 15 (bowls and plate), and Core Task 38 (put the right moka pot on the stove).",
        cameras: [
          {
            label: "LIBERO-90 Task 0 (512×512)",
            src: "./sim/atlas/sim_libero90_t0.png",
            width: 512,
            height: 512,
          },
          {
            label: "LIBERO-90 Task 15 (512×512)",
            src: "./sim/atlas/sim_libero90_t15.png",
            width: 512,
            height: 512,
          },
          {
            label: "LIBERO-90 Core Task 38 (512×512)",
            src: "./sim/atlas/sim_libero90_t38.png",
            width: 512,
            height: 512,
          },
        ],
      },
      {
        id: "libero-pro",
        label: "LIBERO-PRO OOD",
        captionLabel: "Evaluation protocol",
        instruction:
          "24 zero-shot counterfactual tasks (8 spatial swaps, 8 goal swaps, 8 environment shifts; N = 144 paired episodes).",
        cameras: [
          {
            label: "Dual Moka setup (in-domain reference)",
            src: "./sim/atlas/libero10_hd_task8_mokapots.png",
            width: 512,
            height: 512,
          },
          {
            label: "LIBERO-PRO counterfactual goal swap",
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
    name: "PandaOmron Mobile Manipulation (RoboCasa365)",
    engine: "MuJoCo",
    backbone: "450M SmolVLA (SmolVLM2 + Compact Flow Action Expert)",
    resolution: "512×512 Stereo Kitchen Cameras",
    horizon: "50-step action chunk",
    summary:
      "Six unseen kitchen manipulation tasks testing compact-capacity robustness. Automatic epistemic shrinkage prevents the 57.1% to 75.0% forgetting seen across all seven prior baselines.",
    accent: "amber",
    tasks: [
      {
        id: "rc-counter",
        label: "Counter Stereo Rig",
        captionLabel: "Evaluated suite tasks",
        instruction:
          "CloseFridge, TurnOnElectricKettle, OpenStandMixerHead, SlideDishwasherRack, OpenDrawer, CloseToasterOvenDoor (6 unseen kitchens, N = 120/seed; representative stereo sensor rig shown).",
        cameras: [
          {
            label: "Stereo left agentview (512×512)",
            src: "./sim/atlas/robocasa_PnPCounterToCab_robot0_agentview_left.png",
            width: 512,
            height: 512,
          },
          {
            label: "Stereo right agentview (512×512)",
            src: "./sim/atlas/robocasa_PnPCounterToCab_robot0_agentview_right.png",
            width: 512,
            height: 512,
          },
        ],
      },
      {
        id: "rc-appliance",
        label: "Appliance Stereo Rig",
        captionLabel: "Evaluated suite tasks",
        instruction:
          "CloseFridge, TurnOnElectricKettle, OpenStandMixerHead, SlideDishwasherRack, OpenDrawer, CloseToasterOvenDoor (6 unseen kitchens, N = 120/seed; representative stereo sensor rig shown).",
        cameras: [
          {
            label: "Stereo left agentview (512×512)",
            src: "./sim/atlas/robocasa_TurnOnMicrowave_robot0_agentview_left.png",
            width: 512,
            height: 512,
          },
          {
            label: "Stereo right agentview (512×512)",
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
    horizon: "50-step bimanual chunk",
    summary:
      "Coordinated dual-arm manipulation across five SAPIEN 3.0 tasks. Standardized proprioceptive splitting applies without threshold retuning to 14 active DoF, climbing monotonically across 3/3 seeds to 36.67% ± 2.97% (40.00% S1).",
    accent: "emerald",
    tasks: [
      {
        id: "rt-rig-a",
        label: "Aloha 4-Cam Rig A",
        captionLabel: "Evaluated suite tasks",
        instruction:
          "adjust_bottle, click_alarmclock, click_bell, place_container_plate, turn_switch (5 bimanual tasks, N = 70/seed; representative synchronized 4-camera sensor rig shown).",
        wideSrc: "./sim/atlas/robotwin_handover_block_wide_front_high.png",
        wideWidth: 640,
        wideHeight: 480,
        cameras: [
          {
            label: "Head camera",
            src: "./sim/atlas/robotwin_handover_block_head_camera.png",
            width: 320,
            height: 240,
          },
          {
            label: "Front camera",
            src: "./sim/atlas/robotwin_handover_block_front_camera.png",
            width: 320,
            height: 240,
          },
          {
            label: "Left wrist",
            src: "./sim/atlas/robotwin_handover_block_left_camera.png",
            width: 320,
            height: 240,
          },
          {
            label: "Right wrist",
            src: "./sim/atlas/robotwin_handover_block_right_camera.png",
            width: 320,
            height: 240,
          },
        ],
      },
      {
        id: "rt-rig-b",
        label: "Aloha 4-Cam Rig B",
        captionLabel: "Evaluated suite tasks",
        instruction:
          "adjust_bottle, click_alarmclock, click_bell, place_container_plate, turn_switch (5 bimanual tasks, N = 70/seed; representative synchronized 4-camera sensor rig shown).",
        wideSrc: "./sim/atlas/robotwin_stack_blocks_two_wide_front_high.png",
        wideWidth: 640,
        wideHeight: 480,
        cameras: [
          {
            label: "Head camera",
            src: "./sim/atlas/robotwin_stack_blocks_two_head_camera.png",
            width: 320,
            height: 240,
          },
          {
            label: "Front camera",
            src: "./sim/atlas/robotwin_stack_blocks_two_front_camera.png",
            width: 320,
            height: 240,
          },
          {
            label: "Left wrist",
            src: "./sim/atlas/robotwin_stack_blocks_two_left_camera.png",
            width: 320,
            height: 240,
          },
          {
            label: "Right wrist",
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
  paragraphs: string[]
}

export const FAQ_ITEMS: FaqItem[] = [
  {
    question: "Why do physically verified VLA rollouts still degrade during recursive self-training?",
    paragraphs: [
      "Outcome verification alone does not resolve trajectory credit ambiguity or shared-parameter drift. In outcome-broadcast RL (SimpleVLA-RL, FPO), binary success or failure is applied uniformly across every timestep. Once shared-prefix fit reaches the PPO upper clip, positive reinforcement stops while later-failing rollouts keep pushing that valid prefix downward, and resetting the reference policy each generation locks in that erosion as a one-way ratchet (Propositions 3.1 and 3.2 in Section 3).",
      "In parallel, self-collected successes skew toward easier tasks while sparse frontier wins add gradient variance, bending mastered velocity fields inside a single Action Expert as recursion depth (4 generations), task count (10 tasks), or backbone capacity (450M) tightens.",
    ],
  },
  {
    question: "How does the same framework transfer from 450M SmolVLA to 3.3B bimanual π0.5-RT without manual retuning?",
    paragraphs: [
      "Every schedule in SOLVER is dimensionless and computed directly from Empirical-Bayes task success rates and archive counts (Section 4). Standardized proprioception and active-DoF velocity masking apply across 7, 12, and 14 active DoF without external VLM judges or test-time search.",
      "An automatic base-competence gate disables negative repulsion on majority-solved suites such as GR00T-3B (60.7% smoothed practice competence, running pure-CFM consolidation with velocity anchoring), while epistemic shrinkage prevents the 57.1% to 75.0% forgetting seen across all seven baselines on 450M SmolVLA.",
    ],
  },
  {
    question: "Why are L2-SP, PCGrad, or boundary-only GEM insufficient to prevent skill forgetting?",
    paragraphs: [
      "Weight-space anchoring (L2-SP) does not directly bound integrated Flow-ODE action-chunk drift. Pairwise gradient surgery (PCGrad) projects onto one anchor at a time and can violate an earlier anchor while fixing a second, whereas boundary-only projection (GEM, η_null = 0) leaves second-order curvature drift unchecked across steps.",
      "SOLVER combines Flow-ODE velocity trust-region anchoring (Proposition 4.1) with an M×M multi-anchor polar-cone dual QP (<0.1 ms per training step) and an explicit Lyapunov restoring barrier (Proposition 4.2, Section 4.3), deploying as a single standalone Action-Expert LoRA at 1.0× base inference latency.",
    ],
  },
  {
    question: "What are the current limitations and hardware safety requirements?",
    paragraphs: [
      "Divergence localization requires non-zero initial base success and does not yet isolate mirror-symmetric task interference (such as mirrored left-to-right versus right-to-left bowl stacking). On 450M SmolVLA, epistemic shrinkage stops collapse and ranks first among all seven post-training baselines (19.7% vs. 6.7% to 15.0%), but does not surpass the pretrained base policy (23.3%) within two 1-shot rounds (Section 6).",
      "All experiments are conducted in MuJoCo and SAPIEN 3.0. Deploying autonomous recursive practice on physical hardware requires workspace safety barriers, joint velocity and force-torque limits, and emergency-stop supervision.",
    ],
  },
]

export const FOOTNOTES = [
  {
    id: "fn1",
    text: "GR00T-N1.5-3B Target-4 LIBERO-10 uses a 1-shot practice budget of B_r = 48 episodes per seed per generation across 4 recursive generations and evaluates 240 paired unseen test episodes per generation (N = 80/seed × 3 seeds for SOLVER, ReST+PCGrad, and ReST; 1-seed paired CRN for SimpleVLA-RL, ConSFT, FPO, and Diffusion-DPO). Full 10-Task Gen 4 Seed-1 audit evaluates N = 200 paired CRN episodes (+5.50 pp over Base 82.50%, one-sided McNemar p₁ = 0.035; Mastered-6 forgetting 5.17% at Gen 4, 3.45% at Gen 2).",
  },
  {
    id: "fn2",
    text: "π0.5 (3.3B) LIBERO suites use 3-seed paired SHA-256 Common-Random-Numbers (CRN) evaluation: 3-Task (N = 80/seed, 240 total test episodes, p < 10⁻²⁰ vs. Base, p = 0.019 vs. PCGrad, p < 10⁻¹¹ vs. SimpleVLA-RL) and 10-Task generalist (5 LIBERO-90 + 4 Goal-OOD + 1 Spatial-OOD, N = 220/seed, 660 total test episodes, p < 10⁻¹⁷ vs. Base).",
  },
  {
    id: "fn3",
    text: "Paired skill forgetting measures Pr[fail at θ_r | succeed at θ₀] (Base Fgt.) or Pr[fail at θ₂ | succeed at θ₁] (G1→2 Fgt.) on identical SHA-256 CRN seeds. On 12-DoF unseen-kitchen RoboCasa365 (450M SmolVLA, N = 120/seed), all seven baselines forget 57.14% to 75.00% of base successes while 3-seed SOLVER holds forgetting to 27.38% ± 7.43%. On 14-DoF RoboTwin 2.0 (N = 70/seed), SOLVER leads Seed-1 at 40.00% (+12.86 pp) and reaches 36.67% ± 2.97% across 3 seeds (+9.52 pp, p = 0.0029).",
  },
  {
    id: "fn4",
    text: "Code-to-theory audit confirms identical Core/Frontier partitions, scalar Empirical-Bayes weight agreement within 5×10⁻⁵ against logged training traces, and 0.0 pre-AdamW Euclidean KKT inner-product violations across audited Phase-II iterations.",
  },
] as const

export const HEADLINE_SUMMARY_ROWS = [
  {
    suite: "Full 10-Task LIBERO-10",
    detail: "GR00T-N1.5-3B (Gen 4, N = 200, S1*)",
    base: "82.5%",
    baseline: "77.0%*",
    baselineName: "SimpleVLA-RL",
    solver: "88.0%*",
    forgetting: "5.2% M6 Fgt.*",
  },
  {
    suite: "4-Gen Target-4 LIBERO-10",
    detail: "GR00T-N1.5-3B (3-seed, 240 eps/gen)",
    base: "61.3%",
    baseline: "63.8%*",
    baselineName: "SimpleVLA-RL",
    solver: "73.3% ± 3.8%",
    forgetting: "Monotonic 4/4 gens",
  },
  {
    suite: "3-Task LIBERO",
    detail: "π0.5 3.3B (3-seed, 240 eps)",
    base: "21.3%",
    baseline: "56.3% ± 8.8%",
    baselineName: "ConSFT",
    solver: "63.8% ± 5.5%",
    forgetting: "+42.5 pp over Base",
  },
  {
    suite: "10-Task Generalist LIBERO",
    detail: "π0.5 3.3B (3-seed, 660 eps)",
    base: "25.9%",
    baseline: "43.8% ± 6.5%",
    baselineName: "SimpleVLA-RL",
    solver: "46.2% ± 2.1%",
    forgetting: "69.2% Core Task 38",
  },
  {
    suite: "14-DoF Bimanual RoboTwin 2.0",
    detail: "π0.5-RT 3.3B (SAPIEN 3.0, 5 tasks)",
    base: "27.1%",
    baseline: "38.6%*",
    baselineName: "SimpleVLA-RL",
    solver: "40.0%* (36.7% 3s)",
    forgetting: "Monotonic 3/3 seeds",
  },
  {
    suite: "12-DoF Unseen RoboCasa365",
    detail: "SmolVLA 450M (3-seed, 6 tasks)",
    base: "23.3%",
    baseline: "15.0%*",
    baselineName: "ReST+PCGrad",
    solver: "19.7% ± 1.9%",
    forgetting: "27.4% vs. 57–75% Fgt.",
  },
  {
    suite: "24-Task Zero-Shot LIBERO-PRO",
    detail: "π0.5 10-Task Gen 2 (N = 144, S1*)",
    base: "41.0%",
    baseline: "42.4%*",
    baselineName: "ReST",
    solver: "45.8%*",
    forgetting: "98.3% retention",
  },
] as const
