import { useState } from "react"
import {
  AFFILIATIONS,
  AUTHORS,
  BIBTEX_CITATION,
  FAQ_ITEMS,
  FOOTNOTES,
  PAPER_META,
} from "@/data/solverData"

interface FaqAndCitationSectionProps {
  onOpenArchive: () => void
}

export function FaqAndCitationSection({
  onOpenArchive,
}: FaqAndCitationSectionProps) {
  const [openIndices, setOpenIndices] = useState<Set<number>>(() => new Set())
  const [copied, setCopied] = useState(false)

  const allExpanded = openIndices.size === FAQ_ITEMS.length

  function toggleAll() {
    if (allExpanded) {
      setOpenIndices(new Set())
    } else {
      setOpenIndices(new Set(FAQ_ITEMS.map((_, i) => i)))
    }
  }

  function toggleOne(idx: number) {
    setOpenIndices((prev) => {
      const next = new Set(prev)
      if (next.has(idx)) next.delete(idx)
      else next.add(idx)
      return next
    })
  }

  async function handleCopyBib() {
    try {
      await navigator.clipboard.writeText(BIBTEX_CITATION)
    } catch {
      const ta = document.createElement("textarea")
      ta.value = BIBTEX_CITATION
      ta.setAttribute("readonly", "")
      ta.style.position = "absolute"
      ta.style.left = "-9999px"
      document.body.appendChild(ta)
      ta.select()
      document.execCommand("copy")
      document.body.removeChild(ta)
    }
    setCopied(true)
    window.setTimeout(() => setCopied(false), 2000)
  }

  function handleDownloadBib() {
    const blob = new Blob([BIBTEX_CITATION + "\n"], {
      type: "application/x-bibtex;charset=utf-8",
    })
    const url = URL.createObjectURL(blob)
    const link = document.createElement("a")
    link.href = url
    link.download = "solver2026.bib"
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    URL.revokeObjectURL(url)
  }

  return (
    <>
      {/* FAQ Section */}
      <section id="faq" className="sec bg-[var(--page)]">
        <div className="wrap">
          <h2 className="hl-head rv">Questions? Answers.</h2>

          <div className="mt-7 flex justify-end">
            <button
              type="button"
              aria-expanded={allExpanded}
              onClick={toggleAll}
              className="inline-flex min-h-[44px] items-center gap-1.5 border-0 bg-transparent p-0 text-[15px] font-normal text-[var(--blue)] hover:underline"
            >
              <span>{allExpanded ? "Collapse all" : "Expand all"}</span>
              <svg
                viewBox="0 0 10 10"
                width="10"
                height="10"
                aria-hidden="true"
                className="transition-transform duration-300 ease-[var(--ease)]"
                style={{ transform: allExpanded ? "rotate(180deg)" : "none" }}
              >
                <path
                  d="M1.5 3.5L5 7l3.5-3.5"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.4"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
            </button>
          </div>

          <div className="sm-faq border-t border-[var(--hair)]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndices.has(idx)
              return (
                <div key={item.question} className="border-b border-[var(--hair)]">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleOne(idx)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-6 border-0 bg-transparent py-5 text-left font-[family-name:var(--display)] text-[19px] leading-[1.24] font-semibold tracking-[-0.012em] text-[var(--ink)] sm:py-7 sm:text-[26px] sm:leading-[1.16]"
                  >
                    <span>{item.question}</span>
                    <svg
                      viewBox="0 0 20 20"
                      width="20"
                      height="20"
                      aria-hidden="true"
                      className="shrink-0 text-[var(--ink2)] transition-transform duration-350 ease-[var(--ease)]"
                      style={{ transform: isOpen ? "rotate(180deg)" : "none" }}
                    >
                      <path
                        d="M3 7l7 7 7-7"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="2"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </button>

                  {isOpen ? (
                    <div className="max-w-[70ch] pb-7 text-[16px] leading-[1.52] text-[var(--ink2)] sm:pr-12 sm:text-[18px]">
                      {item.paragraphs.map((p, pIdx) => (
                        <p key={pIdx} className="m-0 mb-3 last:mb-0">
                          <strong className="font-medium text-[var(--ink)]">{p.lead}</strong>
                          {p.rest}
                        </p>
                      ))}
                    </div>
                  ) : null}
                </div>
              )
            })}
          </div>
        </div>
      </section>

      {/* Footnotes Band */}
      <section className="band py-12 text-[12px] leading-[1.55] text-[var(--ink2)]" aria-label="Footnotes">
        <div className="wrap">
          <ol className="m-0 grid gap-2.5 pl-5">
            {FOOTNOTES.map((fn) => (
              <li key={fn.id} id={fn.id}>
                {fn.text}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Centered Paper & Citation Finale (SuperMimic #cite) */}
      <footer id="cite" className="sec bg-[var(--page)] text-center">
        <div className="wrap">
          <p className="eyebrow rv">{PAPER_META.status}</p>
          <h2 className="rv mx-auto max-w-[24ch] font-[family-name:var(--display)] text-[30px] leading-[1.14] font-semibold tracking-[-0.012em] text-[var(--ink)] text-balance sm:text-[40px]">
            {PAPER_META.title}
          </h2>

          <p className="rv mx-auto mt-7 flex max-w-[680px] flex-wrap justify-center gap-x-5 gap-y-1.5 text-[17px] leading-[1.6] text-[var(--ink)]">
            {AUTHORS.map((author) => (
              <a
                key={author.email}
                href={`mailto:${author.email}`}
                className="whitespace-nowrap text-[var(--ink)] no-underline hover:text-[var(--blue)] hover:underline"
              >
                {author.name}
                <sup className="ml-0.5 text-[11px] text-[var(--ink2)]">
                  {author.affiliations.join(",")}
                  {author.corresponding ? "†" : ""}
                </sup>
              </a>
            ))}
          </p>

          <p className="rv mx-auto mt-2.5 max-w-[740px] text-[14px] leading-[1.6] text-[var(--ink2)] sm:text-[15px]">
            {AFFILIATIONS.map((a) => `${a.id} ${a.shortName}`).join("  |  ")}
            <br />
            † Corresponding authors
          </p>

          <div className="rv mt-9 flex flex-wrap justify-center gap-3">
            <a
              href={PAPER_META.arxivUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[44px] min-w-[116px] items-center justify-center rounded-full border border-[var(--blue)] bg-[var(--blue)] px-6 text-[16px] text-white no-underline transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--blue-hover)] active:scale-[0.97]"
            >
              arXiv
            </a>
            <a
              href={PAPER_META.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[44px] min-w-[116px] items-center justify-center rounded-full border border-[var(--blue)] bg-transparent px-6 text-[16px] text-[var(--blue)] no-underline transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--blue)] hover:text-white active:scale-[0.97]"
            >
              Paper PDF
            </a>
            <button
              type="button"
              onClick={onOpenArchive}
              className="inline-flex h-[44px] min-w-[116px] items-center justify-center rounded-full border border-[var(--hair)] bg-transparent px-6 text-[16px] text-[var(--ink)] transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--band)] active:scale-[0.97]"
            >
              Tables &amp; Figures
            </button>
            <button
              type="button"
              onClick={handleDownloadBib}
              className="inline-flex h-[44px] min-w-[116px] items-center justify-center rounded-full border border-[var(--hair)] bg-transparent px-6 text-[16px] text-[var(--ink)] transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--band)] active:scale-[0.97]"
            >
              Download .bib
            </button>
          </div>

          <div className="rv mx-auto mt-14 max-w-[760px] rounded-[18px] bg-[var(--band)] p-5 text-left sm:p-7">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-[family-name:var(--display)] text-[15px] font-semibold text-[var(--ink)]">
                BibTeX
              </span>
              <button
                type="button"
                aria-label="Copy BibTeX citation"
                onClick={handleCopyBib}
                className="relative h-[36px] rounded-full border border-[var(--hair)] bg-[var(--page)] px-4 text-[14px] text-[var(--ink)] transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--fill)] active:scale-[0.97]"
              >
                <span className="button-labels">
                  <span data-hidden={copied ? "true" : "false"}>Copy</span>
                  <span
                    data-hidden={copied ? "false" : "true"}
                    className="font-medium text-[var(--blue)]"
                  >
                    Copied
                  </span>
                </span>
              </button>
              <span className="sr-only" aria-live="polite">
                {copied ? "BibTeX citation copied to clipboard." : ""}
              </span>
            </div>
            <pre className="m-0 overflow-x-auto font-mono text-[12px] leading-[1.65] whitespace-pre-wrap text-[var(--ink)] sm:text-[13px] sm:whitespace-pre">
              <code>{BIBTEX_CITATION}</code>
            </pre>
          </div>
        </div>
      </footer>
    </>
  )
}
