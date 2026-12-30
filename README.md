<div align="center">

# Keep What You Know, Fix As You Go: Evolving Vision-Language-Action Models Beyond Demonstrations

**SOLVER** (**S**elf-Improving **O**utcome-driven **L**anguage-**V**ision-Action **E**xpert **R**ecursion)

**Mingxi Jiang**<sup>1</sup>, **Zikang Chen**<sup>2</sup>, **Xinran Yu**<sup>3</sup>, **Yasutaka Narazaki**<sup>1,†</sup>, **Ziying Song**<sup>4,†</sup>

<sup>1</sup> ZJUI, Zhejiang University &nbsp;|&nbsp; <sup>2</sup> Tsinghua University &nbsp;|&nbsp; <sup>3</sup> Huazhong Agricultural University &nbsp;|&nbsp; <sup>4</sup> Nanyang Technological University &nbsp;|&nbsp; <sup>†</sup> Corresponding authors

[![arXiv:2612.46774](https://img.shields.io/badge/arXiv-2612.46774-B31B1B.svg)](https://arxiv.org/abs/2612.46774)
[![Project Page](https://img.shields.io/badge/Project%20Page-SOLVER-0071E3.svg)](https://mingxijiang.github.io/SOLVER/)
[![Inference Latency](https://img.shields.io/badge/Inference-1.0x%20Standalone-1D1D1F.svg)](#highlights)

</div>

<p align="center">
  <img src="./public/figures/fig1_overview_progression.png" alt="SOLVER Overview across 7, 12, and 14-DoF embodiments" width="100%" />
</p>

## Highlights

- **Collapse Diagnosis (Propositions 3.1–3.2):** Proves how *shared-prefix clipping asymmetry* and a *cross-generation reference-reset ratchet* compound shared-prefix erosion in outcome-broadcast VLA RL (`SimpleVLA-RL`, `FPO`, `Diffusion-DPO`).
- **Three Scale-Free Operators in One Action-Expert LoRA:**
  1. **Trajectory-Divergence Splitting & Gripper Causal Guard:** Localizes post-divergence failure cliffs (`t_div`) in standardized proprioceptive coordinates across `7 / 12 / 14-DoF` arms while protecting closed-gripper multi-stage subgoals (`ω_t = 1`).
  2. **Empirical-Bayes Partition & Flow-ODE Grönwall Velocity Anchoring:** Separates Core Anchors from Frontiers, applies the automatic competence gate (`I_exp`), and bounds integrated `H`-step action-chunk drift via finite-`C_p` velocity anchoring.
  3. **Multi-Anchor Polar-Cone Dual QP (`< 0.1 ms`):** Jointly guards all `M` anchor velocity fields while a Lyapunov restoring barrier (`η_null > 0`) cancels second-order drift at `1.0×` standalone inference.

## Benchmark Summary (`1.0×` Inference, SHA-256 Paired CRN)

| Evaluation Suite | Backbone (Scale) | Base $\theta_0$ | Best Baseline | **SOLVER (Ours)** | Key Advantage |
| :--- | :--- | :---: | :---: | :---: | :--- |
| **4-Gen Target-4 LIBERO-10** | `GR00T-N1.5-3B` (3.0B) | 61.25% | 63.75% (`SimpleVLA-RL`, S1) | **73.33% ± 3.82%** | Sole monotonic method (`+12.08 pp`, `p = 0.00034`) |
| **Full 10-Task Audit (G4)** | `GR00T-N1.5-3B` (3.0B) | 82.50% | 77.00% (`SimpleVLA-RL`) | **88.00%** | Only method above Base (`5.17%` M6 forgetting) |
| **3-Task LIBERO (3-Seed)** | `π0.5` (3.3B) | 21.25% | 56.25% (`ConSFT`) | **63.75% ± 5.45%** | `+42.50 pp` vs. Base (`75.0%` Core Task 38) |
| **10-Task LIBERO (3-Seed)** | `π0.5` (3.3B) | 25.91% | 43.79% (`SimpleVLA-RL`) | **46.21% ± 2.05%** | `69.2%` Core Task 38 vs. `31.7%` `SimpleVLA-RL` |
| **14-DoF RoboTwin 2.0** | `π0.5-RT` (3.3B) | 27.14% | 38.57% (`SimpleVLA-RL`, S1) | **40.00%** (`36.67%` 3s) | Monotonic across 3/3 seeds (`+9.52 pp`, `p = 0.0029`) |
| **12-DoF RoboCasa365** | `SmolVLA` (450M) | 23.33% | 15.00% (`ReST+PCGrad`, S1) | **19.72% ± 1.92%** | Curbs `57%–75%` baseline collapse (`27.4%` Fgt.) |
| **Zero-Shot LIBERO-PRO (24T)** | `π0.5` (10T `θ₂`) | 40.97% | 42.36% (`ReST`) | **45.83%** | `98.31%` retention, `5W/0L` vs. `ReST` |

## Interactive Project Website

This repository hosts the interactive academic project website ([https://mingxijiang.github.io/SOLVER/](https://mingxijiang.github.io/SOLVER/)) built with Vite, React 19, TypeScript, Tailwind CSS v4, and shadcn/ui—featuring:

- **Interactive Polar-Cone Visualizer:** Drag a 360° new-skill gradient pull and compare **SOLVER (Cone + Cushion)**, **Edge Only**, and **Pairwise PCGrad** across 2-skill and 3-skill cones with live skill-health meters.
- **Synchronized Dual-Camera Trajectory Filmstrip:** Inspect real `MuJoCo` Agentview and Wrist frames from `libero_10:08` (`t = 20` to `260`) for Gripper Causal Guarding alongside post-divergence failure cliffs (`t_div = 95 / 105`).
- **Scrubbable 4-Generation Charts, Verified Tables & 7/12/14-DoF Multi-Camera Atlas:** Zero-CLS responsive layout verified across desktop and mobile viewports.

### Local Development

```bash
npm install
npm run dev
```

### Production Build

```bash
npm run build
npm run preview
```

### Deploy to GitHub Pages

1. Push this directory to a GitHub repository (`main` branch).
2. Open **Settings > Pages** in your repository and set **Source** to **GitHub Actions**.
3. The included [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) workflow automatically builds `./dist` (configured with relative `base: './'` paths) and publishes it to `https://<username>.github.io/<repo>/`.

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
