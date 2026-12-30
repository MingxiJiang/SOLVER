import { useEffect, useRef, useState } from "react"
import { PAPER_META } from "@/data/solverData"

const EXPLORE_LINKS = [
  { href: "#highlights", label: "Highlights" },
  { href: "#scaling", label: "4-Gen Scaling" },
  { href: "#loop", label: "How it works" },
  { href: "#closer", label: "Closer look" },
  { href: "#cone", label: "Polar-Cone sandbox" },
  { href: "#embodiments", label: "Three embodiments" },
  { href: "#forensics", label: "Forgetting & tables" },
  { href: "#why", label: "Why it works" },
  { href: "#side", label: "Side by side" },
  { href: "#faq", label: "Questions" },
  { href: "#cite", label: "Paper and citation" },
] as const

export function Navbar() {
  const [open, setOpen] = useState(false)
  const menuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!open) return
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") setOpen(false)
    }
    function handleClickOutside(e: MouseEvent) {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setOpen(false)
      }
    }
    document.addEventListener("keydown", handleKey)
    document.addEventListener("mousedown", handleClickOutside)
    return () => {
      document.removeEventListener("keydown", handleKey)
      document.removeEventListener("mousedown", handleClickOutside)
    }
  }, [open])

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[100] focus:rounded-xl focus:bg-[var(--ink)] focus:px-4 focus:py-2.5 focus:text-sm focus:font-medium focus:text-white"
      >
        Skip to content
      </a>

      <nav className="sm-nav" aria-label="SOLVER navigation">
        <a className="sm-nav-title" href="#top" translate="no">
          SOLVER
        </a>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            className="sm-pill sm-pill-out"
            aria-expanded={open}
            aria-controls="exploreMenu"
            onClick={() => setOpen((v) => !v)}
          >
            Explore
          </button>

          {open ? (
            <div className="sm-explore-menu" id="exploreMenu" role="menu">
              {EXPLORE_LINKS.map((item) => (
                <a
                  key={item.href}
                  href={item.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                >
                  {item.label}
                </a>
              ))}
            </div>
          ) : null}
        </div>

        <a
          className="sm-pill sm-pill-out hidden md:inline-flex"
          href={PAPER_META.arxivUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          arXiv
        </a>

        <a
          className="sm-pill sm-pill-out hidden sm:inline-flex"
          href={PAPER_META.pdfUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Paper
        </a>

        <a className="sm-pill sm-pill-solid" href="#closer">
          Try it
        </a>
      </nav>
    </>
  )
}
