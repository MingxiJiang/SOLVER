<div align="center">

# Keep What You Know, Fix As You Go: Evolving Vision-Language-Action Models Beyond Demonstrations

**SOLVER** (**S**elf-Improving **O**utcome-driven **L**anguage-**V**ision-Action **E**xpert **R**ecursion)

**Mingxi Jiang**<sup>1</sup>, **Zikang Chen**<sup>2</sup>, **Xinran Yu**<sup>3</sup>, **Yasutaka Narazaki**<sup>1,†</sup>, **Ziying Song**<sup>4,†</sup>

<sup>1</sup> ZJUI, Zhejiang University &nbsp;|&nbsp; <sup>2</sup> Tsinghua University &nbsp;|&nbsp; <sup>3</sup> Huazhong Agricultural University &nbsp;|&nbsp; <sup>4</sup> Nanyang Technological University
<br />
<sup>†</sup> Corresponding authors: <a href="mailto:narazaki@intl.zju.edu.cn">narazaki@intl.zju.edu.cn</a>, <a href="mailto:ziying.song@ntu.edu.sg">ziying.song@ntu.edu.sg</a>

[![arXiv:2612.46774](https://img.shields.io/badge/arXiv-2612.46774-B31B1B.svg)](https://arxiv.org/abs/2612.46774)
[![Project Page](https://img.shields.io/badge/Project%20Page-SOLVER-0071E3.svg)](https://mingxijiang.github.io/SOLVER/)
[![Paper PDF](https://img.shields.io/badge/Paper-PDF-1D1D1F.svg)](https://mingxijiang.github.io/SOLVER/paper/SOLVER_preprint.pdf)

</div>

<p align="center">
  <img src="./assets/fig1_overview_progression.png" alt="SOLVER overview across 7-DoF, 12-DoF, and 14-DoF embodiments" width="100%" />
</p>

## Abstract

Self-training from verifiable outcome rewards has substantially improved the reasoning capabilities of large language models, yet directly applying this paradigm to recursive self-improvement (RSI) of generalist Vision-Language-Action (VLA) policies often induces performance degradation and skill forgetting. We trace this collapse to two coupled mechanisms: binary outcomes confound valid prefixes with post-divergence errors, driving prefix erosion under clipped outcome-broadcast RL; meanwhile, self-collected wins skew toward easy tasks and bend shared velocity fields inside a single Action Expert. We propose **SOLVER**, a scale-free framework updating a single Action-Expert LoRA from binary outcomes without test-time overhead by uniting divergence splitting with a proprioceptive gripper guard, competence-gated velocity anchoring under a Flow-ODE Grönwall bound, and multi-anchor polar-cone dual-QP consolidation. Across diverse VLA scales, manipulation suites, and zero-shot counterfactual transfer, SOLVER sustains monotonic recursive gains while curbing forgetting and compact-model collapse.

## Method Overview

<p align="center">
  <img src="./assets/fig2_architecture.png" alt="SOLVER closed-loop recursive self-improvement architecture" width="100%" />
</p>

In Section 3 (Propositions 3.1–3.2), we show how *shared-prefix clipping asymmetry* and a *cross-generation reference-reset ratchet* drive shared-prefix erosion in outcome-broadcast VLA RL (SimpleVLA-RL, FPO, Diffusion-DPO), while skewed self-collected wins bend mastered velocity fields inside a shared Action Expert. SOLVER resolves both mechanisms with three scale-free operators inside a single FP32 Action-Expert LoRA (Section 4):

1. **Stage 1 — Trajectory-Divergence Splitting & Gripper Causal Guard (Section 4.1):** Preserves completed closed-gripper subgoals on multi-stage successes and localizes post-divergence failure cliffs (*t*<sub>div</sub>) in standardized proprioceptive coordinates across 7-, 12-, and 14-DoF embodiments without external VLM judges.
2. **Stage 2 — Empirical-Bayes Partition & Flow-ODE Velocity Anchoring (Section 4.2, Proposition 4.1):** Separates Core Anchors from Frontiers directly from observed success counts, applies an automatic base-competence gate (*p̄*<sub>0</sub> ≤ 50%), and bounds integrated *H*-step action-chunk drift via finite-*C*<sub>*p*</sub> velocity anchoring.
3. **Stage 3 — Multi-Anchor Polar-Cone Dual QP (Section 4.3, Proposition 4.2):** Projects frontier updates jointly onto the polar cone of all *M* Core-Anchor velocity-drift gradients (< 0.1 ms per training step) with an inward Lyapunov restoring barrier (*η*<sub>null</sub> > 0), deploying directly as one standalone Action-Expert LoRA at 1.0× base inference latency.

## Main Results

All evaluations use paired SHA-256 Common-Random-Numbers (CRN) seeds at 1.0× base inference latency. Entries with ± report 3-seed mean ± SD; (S1) denotes 1-seed paired CRN audits.

| Evaluation Suite | Backbone | Base | Best RSI Baseline | **SOLVER (Ours)** | Key Result |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **4-Gen Target-4 LIBERO&#8209;10** | GR00T&#8209;N1.5&#8209;3B (3.0B) | 61.25% | 63.75% (SimpleVLA&#8209;RL, S1) | **73.33%&nbsp;±&nbsp;3.82%** | Monotonic 4/4 gens (+12.08&nbsp;pp, *p* = 0.00034) |
| **Full 10-Task Audit (Gen 4)** | GR00T&#8209;N1.5&#8209;3B (3.0B) | 82.50% | 77.00% (SimpleVLA&#8209;RL, S1) | **88.00%&nbsp;(S1)** | +5.50&nbsp;pp vs. Base (*p*<sub>1</sub> = 0.035), 5.17% M6 Fgt. |
| **3-Task LIBERO (3-Seed)** | π0.5 (3.3B) | 21.25% | 56.25%&nbsp;±&nbsp;8.75% (ConSFT) | **63.75%&nbsp;±&nbsp;5.45%** | +42.50&nbsp;pp vs. Base (75.0% Core Task 38) |
| **10-Task LIBERO (3-Seed)** | π0.5 (3.3B) | 25.91% | 43.79%&nbsp;±&nbsp;6.53% (SimpleVLA&#8209;RL) | **46.21%&nbsp;±&nbsp;2.05%** | 69.2% Core Task 38 vs. 31.7% SimpleVLA&#8209;RL |
| **14-DoF RoboTwin 2.0** | π0.5&#8209;RT (3.3B) | 27.14% | 38.57% (SimpleVLA&#8209;RL, S1) | **40.00%&nbsp;(S1)**<br />36.67%&nbsp;±&nbsp;2.97% (3s) | Monotonic 3/3 seeds (+9.52&nbsp;pp, *p* = 0.0029) |
| **12-DoF RoboCasa365 (3-Seed)** | SmolVLA (450M) | 23.33% | 15.00% (ReST+PCGrad, S1) | **19.72%&nbsp;±&nbsp;1.92%** | Curbs 57.1%–75.0% baseline collapse (27.4% Fgt.) |
| **Zero-Shot LIBERO&#8209;PRO (24T)** | π0.5 (10T Gen 2) | 40.97% | 42.36% (ReST, S1) | **45.83%&nbsp;(S1)** | 98.31% retention, 5W/0L vs. ReST (*p* = 0.039) |

## Code & Checkpoints

- [x] Preprint ([arXiv:2612.46774](https://arxiv.org/abs/2612.46774)) and interactive project page ([mingxijiang.github.io/SOLVER](https://mingxijiang.github.io/SOLVER/), source on the [`website`](https://github.com/MingxiJiang/SOLVER/tree/website) branch)
- [ ] Action-Expert LoRA training, divergence splitting, and polar-cone dual-QP consolidation code (GR00T-N1.5-3B, π0.5, SmolVLA)
- [ ] Paired SHA-256 Common-Random-Numbers (CRN) evaluation scripts across LIBERO, LIBERO-PRO, RoboCasa365, and RoboTwin 2.0

## Citation

```bibtex
@article{jiang2026solver,
  title         = {Keep What You Know, Fix As You Go: Evolving Vision-Language-Action Models Beyond Demonstrations},
  author        = {Jiang, Mingxi and Chen, Zikang and Yu, Xinran and Narazaki, Yasutaka and Song, Ziying},
  journal       = {arXiv preprint arXiv:2612.46774},
  year          = {2026},
  eprint        = {2612.46774},
  archivePrefix = {arXiv},
  primaryClass  = {cs.RO}
}
```

## License

This repository is released under the [MIT License](./LICENSE).
