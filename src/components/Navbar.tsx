import { useEffect, useRef, useState } from "react"
import { PAPER_META } from "@/data/solverData"

const EXPLORE_LINKS = [
  { href: "#top", label: "Overview" },
  { href: "#method", label: "Method: Three Operators" },
  { href: "#closer", label: "Trajectory Credit Split" },
  { href: "#cone", label: "Polar-Cone Geometry" },
  { href: "#results", label: "Scaling & Ablations" },
  { href: "#embodiments", label: "Embodiments & Backbones" },
  { href: "#cite", label: "FAQ & Citation" },
] as const

export function Navbar() {
  const [open, setOpen] = useState(false)
  const navRef = useRef<HTMLElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  useEffect(() => {
    if (!open) return
    function handleKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        setOpen(false)
        triggerRef.current?.focus()
      }
    }
    function handleClickOutside(e: MouseEvent) {
      if (navRef.current && !navRef.current.contains(e.target as Node)) {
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

      <nav ref={navRef} className="sm-nav" aria-label="SOLVER navigation">
        <a className="sm-nav-title" href="#top" translate="no">
          SOLVER
        </a>

        <button
          ref={triggerRef}
          type="button"
          className="sm-pill sm-pill-out"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls="exploreMenu"
          onClick={() => setOpen((v) => !v)}
        >
          Explore
        </button>

        <a
          className="sm-pill sm-pill-out"
          href={PAPER_META.arxivUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          arXiv
        </a>

        <a
          className="sm-pill sm-pill-out"
          href={PAPER_META.codeUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Code
        </a>

        <a
          className="sm-pill sm-pill-solid"
          href={PAPER_META.pdfUrl}
          target="_blank"
          rel="noopener noreferrer"
        >
          Paper
        </a>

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
      </nav>
    </>
  )
}
