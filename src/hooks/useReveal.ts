import { useEffect } from "react"

export function useReveal() {
  useEffect(() => {
    const nodes = Array.from(document.querySelectorAll<HTMLElement>(".rv"))
    if (nodes.length === 0) return

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches
    if (reduceMotion || typeof IntersectionObserver === "undefined") {
      nodes.forEach((el) => el.classList.add("in"))
      return
    }

    const revealVisibleOrPassed = () => {
      const cutoff = window.innerHeight * 0.98
      for (const el of nodes) {
        if (el.classList.contains("in")) continue
        if (el.getBoundingClientRect().top < cutoff) {
          el.classList.add("in")
          observer.unobserve(el)
        }
      }
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting || entry.boundingClientRect.top < window.innerHeight) {
            entry.target.classList.add("in")
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.01, rootMargin: "0px 0px -12px 0px" }
    )

    nodes.forEach((el) => {
      if (el.getBoundingClientRect().top < window.innerHeight * 0.98) {
        el.classList.add("in")
      } else {
        observer.observe(el)
      }
    })

    window.addEventListener("scroll", revealVisibleOrPassed, { passive: true })
    window.addEventListener("hashchange", revealVisibleOrPassed)

    return () => {
      observer.disconnect()
      window.removeEventListener("scroll", revealVisibleOrPassed)
      window.removeEventListener("hashchange", revealVisibleOrPassed)
    }
  }, [])
}
