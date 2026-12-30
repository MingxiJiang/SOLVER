import { useState } from "react"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useReveal } from "@/hooks/useReveal"
import { Navbar } from "@/components/Navbar"
import { HeroSection } from "@/components/HeroSection"
import { StickyLoopSection } from "@/components/StickyLoopSection"
import { CloserLookSection } from "@/components/CloserLookSection"
import { PolarConeSandboxSection } from "@/components/PolarConeSandboxSection"
import { ScalingScrubberSection } from "@/components/ScalingScrubberSection"
import { EmbodimentsFrameSection } from "@/components/EmbodimentsFrameSection"
import { FaqAndCitationSection } from "@/components/FaqAndCitationSection"
import {
  FIGURE_2_LIGHTBOX,
  PaperArchiveSheet,
} from "@/components/PaperArchiveSheet"
import {
  FigureLightbox,
  type LightboxFigure,
} from "@/components/FigureLightbox"

export default function App() {
  useReveal()

  const [archiveOpen, setArchiveOpen] = useState(false)
  const [lightboxFigure, setLightboxFigure] = useState<LightboxFigure | null>(
    null
  )

  return (
    <TooltipProvider>
      <Navbar />
      <main id="main">
        <HeroSection />
        <StickyLoopSection
          onOpenFigure2={() => setLightboxFigure(FIGURE_2_LIGHTBOX)}
        />
        <CloserLookSection />
        <PolarConeSandboxSection />
        <ScalingScrubberSection onOpenArchive={() => setArchiveOpen(true)} />
        <EmbodimentsFrameSection />
        <FaqAndCitationSection />
      </main>

      <PaperArchiveSheet
        open={archiveOpen}
        onClose={() => setArchiveOpen(false)}
        onOpenLightbox={setLightboxFigure}
      />
      <FigureLightbox
        figure={lightboxFigure}
        onClose={() => setLightboxFigure(null)}
      />
    </TooltipProvider>
  )
}
