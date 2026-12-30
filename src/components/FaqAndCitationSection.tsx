import { useState } from "react"
import {
  AFFILIATIONS,
  AUTHORS,
  BIBTEX_CITATION,
  FAQ_ITEMS,
  FOOTNOTES,
  PAPER_META,
} from "@/data/solverData"

export function FaqAndCitationSection() {
  const [openIndices, setOpenIndices] = useState<Set<number>>(() => new Set())
  const [copied, setCopied] = useState(false)

  const allExpanded = openIndices.size === FAQ_ITEMS.length
  const correspondingAuthors = AUTHORS.filter((a) => a.corresponding)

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

  return (
    <>
      {/* Technical FAQ & Limitations */}
      <section id="faq" className="sec bg-[var(--page)]">
        <div className="wrap">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
            <h2 className="hl-head rv">Technical FAQ &amp; limitations</h2>

            <button
              type="button"
              aria-expanded={allExpanded}
              onClick={toggleAll}
              className="inline-flex min-h-[44px] items-center gap-1.5 self-start border-0 bg-transparent p-0 text-[15px] font-normal text-[var(--blue)] hover:underline sm:self-auto"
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

          <div className="mt-6 border-t border-[var(--hair)]">
            {FAQ_ITEMS.map((item, idx) => {
              const isOpen = openIndices.has(idx)
              const triggerId = `faq-trigger-${idx}`
              const panelId = `faq-panel-${idx}`
              return (
                <div key={item.question} className="border-b border-[var(--hair)]">
                  <button
                    id={triggerId}
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={panelId}
                    onClick={() => toggleOne(idx)}
                    className="flex min-h-[44px] w-full items-center justify-between gap-6 border-0 bg-transparent py-5 text-left font-[family-name:var(--display)] text-[18px] leading-[1.28] font-semibold tracking-[-0.012em] text-[var(--ink)] sm:py-6 sm:text-[22px] sm:leading-[1.22]"
                  >
                    <span>{item.question}</span>
                    <svg
                      viewBox="0 0 20 20"
                      width="20"
                      height="20"
                      aria-hidden="true"
                      className="shrink-0 text-[var(--ink2)] transition-transform duration-300 ease-[var(--ease)]"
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
                    <div
                      id={panelId}
                      role="region"
                      aria-labelledby={triggerId}
                      className="max-w-[72ch] pb-6 text-[15.5px] leading-[1.6] text-[var(--ink2)] sm:pr-12 sm:text-[16.5px]"
                    >
                      {item.paragraphs.map((paragraph, pIdx) => (
                        <p key={pIdx} className="m-0 mb-3 last:mb-0">
                          {paragraph}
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
      <section
        className="band py-12 text-[12.5px] leading-[1.6] text-[var(--ink2)]"
        aria-label="Footnotes"
      >
        <div className="wrap">
          <ol className="m-0 grid gap-2.5 pl-5">
            {FOOTNOTES.map((fn) => (
              <li key={fn.id} id={fn.id} className="scroll-mt-24">
                {fn.text}
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Paper & Citation Footer */}
      <footer id="cite" className="sec bg-[var(--page)] text-center">
        <div className="wrap">
          <p className="eyebrow rv">{PAPER_META.status}</p>
          <h2 className="rv mx-auto max-w-[26ch] font-[family-name:var(--display)] text-[28px] leading-[1.16] font-semibold tracking-[-0.012em] text-[var(--ink)] text-balance sm:text-[38px]">
            {PAPER_META.title}
          </h2>

          <p className="rv mx-auto mt-6 flex max-w-[680px] flex-wrap justify-center gap-x-5 gap-y-1.5 text-[16.5px] leading-[1.6] font-medium text-[var(--ink)]">
            {AUTHORS.map((author) => (
              <span key={author.name} className="whitespace-nowrap">
                {author.name}
                <sup className="ml-0.5 text-[11px] font-normal text-[var(--ink2)]">
                  {author.affiliations.join(",")}
                  {author.corresponding ? "†" : ""}
                </sup>
              </span>
            ))}
          </p>

          <p className="rv mx-auto mt-2 max-w-[760px] text-[14px] leading-[1.65] text-[var(--ink2)] sm:text-[15px]">
            {AFFILIATIONS.map((a) => `${a.id} ${a.shortName}`).join("  |  ")}
            <br />
            <span>† Corresponding authors: </span>
            {correspondingAuthors.map((author, idx) => (
              <span key={author.email}>
                <a
                  href={`mailto:${author.email}`}
                  className="text-[var(--ink2)] underline decoration-[var(--hair)] underline-offset-2 hover:text-[var(--blue)]"
                >
                  {author.email}
                </a>
                {idx < correspondingAuthors.length - 1 ? ", " : ""}
              </span>
            ))}
          </p>

          <div className="rv mt-8 flex flex-wrap justify-center gap-3">
            <a
              href={PAPER_META.arxivUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[44px] min-w-[116px] items-center justify-center rounded-full border border-[var(--blue)] bg-[var(--blue)] px-6 text-[15.5px] font-medium text-white no-underline transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--blue-hover)] active:scale-[0.97]"
            >
              arXiv
            </a>
            <a
              href={PAPER_META.pdfUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[44px] min-w-[116px] items-center justify-center rounded-full border border-[var(--blue)] bg-transparent px-6 text-[15.5px] font-medium text-[var(--blue)] no-underline transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--blue)] hover:text-white active:scale-[0.97]"
            >
              Paper PDF
            </a>
            <a
              href={PAPER_META.codeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex h-[44px] min-w-[116px] items-center justify-center rounded-full border border-[var(--hair)] bg-transparent px-6 text-[15.5px] font-medium text-[var(--ink)] no-underline transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-[var(--band)] active:scale-[0.97]"
            >
              Code
            </a>
          </div>

          <div className="rv mx-auto mt-12 max-w-[760px] rounded-[18px] bg-[var(--band)] p-5 text-left sm:p-7">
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
            <pre className="m-0 overflow-x-auto font-mono text-[12px] leading-[1.65] whitespace-pre-wrap break-words text-[var(--ink)] sm:text-[13px]">
              <code>{BIBTEX_CITATION}</code>
            </pre>
          </div>
        </div>
      </footer>
    </>
  )
}
