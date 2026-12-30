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

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("in")
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.08, rootMargin: "0px 0px -36px 0px" }
    )

    nodes.forEach((el) => {
      const rect = el.getBoundingClientRect()
      if (rect.top < window.innerHeight * 0.96) {
        el.classList.add("in")
      } else {
        observer.observe(el)
      }
    })

    return () => observer.disconnect()
  }, [])
}
