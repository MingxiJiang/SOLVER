import { useState } from "react"
import { Maximize2 } from "lucide-react"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
import type { LightboxFigure } from "@/components/FigureLightbox"
import { BENCHMARK_TABLES, PUBLICATION_FIGURES } from "@/data/solverData"

interface PaperArchiveSheetProps {
  open: boolean
  onClose: () => void
  onOpenLightbox: (fig: LightboxFigure) => void
}

export const FIGURE_2_LIGHTBOX: LightboxFigure = {
  title: "Figure 2 — The SOLVER Closed-Loop RSI Architecture",
  caption:
    "Operator 1 Gripper Guard & Divergence Splitting, Operator 2 Competence-Gated Velocity Anchoring, and Operator 3 Multi-Anchor Polar-Cone Dual-QP Consolidation.",
  src: "./figures/fig2_architecture.png",
  width: 1464,
  height: 823,
}

const MAIN_PUB_FIGURES = PUBLICATION_FIGURES.filter((f) => f.category === "main").map((f) => ({
  title: `${f.number} — ${f.title}`,
  caption: f.caption,
  src: f.src,
  width: f.width,
  height: f.height,
}))

const APPENDIX_PUB_FIGURES = PUBLICATION_FIGURES.filter((f) => f.category === "appendix").map(
  (f) => ({
    title: `${f.number} — ${f.title}`,
    caption: f.caption,
    src: f.src,
    width: f.width,
    height: f.height,
  })
)

/** Strictly ordered Figure 1 through Figure 8 matching SOLVER_preprint.pdf */
const ALL_ARCHIVE_FIGURES: LightboxFigure[] = [
  {
    title: "Figure 1 — Overview of SOLVER for 1-Shot VLA Recursive Self-Improvement",
    caption:
      "Binary-outcome rollouts, six-evaluation summary, three-stage closed-loop framework across 7/12/14-DoF embodiments, and cross-scale gains at 1.0× inference.",
    src: "./figures/fig1_overview_progression.png",
    width: 1464,
    height: 841,
  },
  FIGURE_2_LIGHTBOX,
  ...MAIN_PUB_FIGURES,
  {
    title: "Figure 5 — Multi-Camera Observation Atlas (7 / 12 / 14-DoF)",
    caption:
      "Representative synchronized multi-camera observations across Franka LIBERO-10, PandaOmron RoboCasa365 stereo views, and 14-DoF Aloha RoboTwin 2.0.",
    src: "./figures/figA1_camera_atlas.png",
    width: 1464,
    height: 697,
  },
  ...APPENDIX_PUB_FIGURES,
]

export function PaperArchiveSheet({
  open,
  onClose,
  onOpenLightbox,
}: PaperArchiveSheetProps) {
  const [section, setSection] = useState<"tables" | "figures">("tables")
  const [tableId, setTableId] = useState<string>(BENCHMARK_TABLES[0].id)

  const currentTable =
    BENCHMARK_TABLES.find((t) => t.id === tableId) ?? BENCHMARK_TABLES[0]

  return (
    <Dialog open={open} onOpenChange={(next) => !next && onClose()}>
      <DialogContent className="max-h-[90dvh] max-w-[min(95vw,1160px)] overflow-y-auto overscroll-contain rounded-[24px] bg-[var(--page)] p-5 sm:max-w-[min(95vw,1160px)] sm:p-7">
        <div className="flex flex-col gap-5">
          <DialogHeader className="pr-8">
            <DialogTitle className="font-[family-name:var(--display)] text-[22px] font-semibold tracking-[-0.012em] text-[var(--ink)] sm:text-[26px]">
              Complete Paper Tables &amp; Figures
            </DialogTitle>
            <DialogDescription className="text-[14px] text-[var(--ink2)]">
              Main benchmark tables (Tables 1–3 with causal ablations) and all 8 publication figures
              from the SOLVER preprint.
            </DialogDescription>
          </DialogHeader>

          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--hair)] pb-4">
            <div className="sm-seg" role="group" aria-label="Archive view">
              <button
                type="button"
                className="sm-seg-btn"
                aria-pressed={section === "tables"}
                onClick={() => setSection("tables")}
              >
                Benchmark Tables (Tables 1–3)
              </button>
              <button
                type="button"
                className="sm-seg-btn"
                aria-pressed={section === "figures"}
                onClick={() => setSection("figures")}
              >
                Paper Figures (1–8)
              </button>
            </div>

            {section === "tables" ? (
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Choose table">
                {BENCHMARK_TABLES.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    aria-pressed={tableId === t.id}
                    onClick={() => setTableId(t.id)}
                    className="min-h-[36px] rounded-full border-0 px-3.5 text-xs font-medium transition-[background-color,color] duration-150"
                    style={{
                      backgroundColor:
                        tableId === t.id ? "var(--ink)" : "var(--band)",
                      color: tableId === t.id ? "#ffffff" : "var(--ink2)",
                    }}
                  >
                    {t.tabLabel}
                  </button>
                ))}
              </div>
            ) : null}
          </div>

          {section === "tables" ? (
            <div className="flex flex-col gap-3">
              <div>
                <h3 className="m-0 text-[15px] font-semibold text-[var(--ink)]">
                  {currentTable.title}
                </h3>
                <p className="m-0 mt-0.5 text-[12.5px] text-[var(--ink2)]">
                  {currentTable.subtitle}
                </p>
              </div>

              <div className="overflow-x-auto rounded-[16px] border border-[var(--hair)]">
                <Table>
                  <TableHeader>
                    <TableRow className="bg-[var(--band)] hover:bg-[var(--band)]">
                      {currentTable.columns.map((col, idx) => (
                        <TableHead
                          key={col}
                          className={`text-xs font-semibold text-[var(--ink)] ${
                            idx === 0 ? "min-w-[190px] pl-4 text-left" : "text-center"
                          }`}
                        >
                          {col}
                        </TableHead>
                      ))}
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {currentTable.rows.map((row) => (
                      <TableRow
                        key={row.method}
                        className={
                          row.isSolver
                            ? "bg-[#eef6ff] font-medium hover:bg-[#e5f1ff]"
                            : row.isBase
                              ? "bg-[var(--band)]/70 text-[var(--ink2)]"
                              : row.isAblation
                                ? "text-[var(--ink2)] italic"
                                : ""
                        }
                      >
                        <TableCell
                          className={`pl-4 text-xs sm:text-[13px] ${
                            row.isSolver
                              ? "font-semibold text-[var(--blue)]"
                              : row.isAblation
                                ? "pl-6 text-[var(--ink2)]"
                                : "font-medium text-[var(--ink)]"
                          }`}
                        >
                          <span translate="no">{row.method}</span>
                        </TableCell>
                        {row.cells.map((cell, cIdx) => (
                          <TableCell
                            key={cIdx}
                            className={`tabular-nums px-2.5 py-2 text-center text-xs sm:text-[13px] ${
                              cell.tier === "best"
                                ? "bg-[#e3f1ff] font-bold text-[var(--ink)]"
                                : cell.tier === "second"
                                  ? "bg-[var(--band)] font-medium text-[var(--ink)]"
                                  : ""
                            }`}
                          >
                            {cell.text}
                            {cell.sub ? (
                              <span className="ml-1 text-[11px] font-normal text-[var(--ink2)]">
                                {cell.sub}
                              </span>
                            ) : null}
                          </TableCell>
                        ))}
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>

              <p className="m-0 text-xs leading-relaxed text-[var(--ink2)]">
                {currentTable.footnote}
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
              {ALL_ARCHIVE_FIGURES.map((fig) => (
                <button
                  key={fig.title}
                  type="button"
                  onClick={() => onOpenLightbox(fig)}
                  className="group flex flex-col justify-between gap-3 rounded-[18px] border border-[var(--hair)] bg-[var(--page)] p-4 text-left transition-[border-color,background-color] duration-150 hover:border-[var(--ink2)] hover:bg-[var(--band)]/30"
                >
                  <div className="flex w-full items-start justify-between gap-2">
                    <span className="text-[13.5px] font-semibold text-[var(--ink)]">
                      {fig.title}
                    </span>
                    <span
                      aria-hidden="true"
                      className="grid size-7 shrink-0 place-items-center rounded-full bg-[var(--band)] text-[var(--ink)] transition-colors group-hover:bg-[var(--fill)]"
                    >
                      <Maximize2 className="size-3.5" />
                    </span>
                  </div>
                  <div className="w-full overflow-hidden rounded-[12px] border border-[var(--fill)] bg-white p-1">
                    <img
                      src={fig.src}
                      alt={fig.title}
                      width={fig.width}
                      height={fig.height}
                      loading="lazy"
                      className="h-auto w-full rounded-[8px]"
                    />
                  </div>
                  <span className="text-xs leading-relaxed text-[var(--ink2)]">
                    {fig.caption}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
