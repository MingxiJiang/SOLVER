import { useState } from "react"
import { TooltipProvider } from "@/components/ui/tooltip"
import { useReveal } from "@/hooks/useReveal"
import { Navbar } from "@/components/Navbar"
import { HeroSection } from "@/components/HeroSection"
import { HighlightsCarousel } from "@/components/HighlightsCarousel"
import { ScalingScrubberSection } from "@/components/ScalingScrubberSection"
import { StickyLoopSection } from "@/components/StickyLoopSection"
import { CloserLookSection } from "@/components/CloserLookSection"
import { PolarConeSandboxSection } from "@/components/PolarConeSandboxSection"
import { EmbodimentsFrameSection } from "@/components/EmbodimentsFrameSection"
import { ForensicsSection } from "@/components/ForensicsSection"
import { WhyItWorksCarousel } from "@/components/WhyItWorksCarousel"
import { SideBySideSection } from "@/components/SideBySideSection"
import { FaqAndCitationSection } from "@/components/FaqAndCitationSection"
import { PaperArchiveSheet } from "@/components/PaperArchiveSheet"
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
        <HighlightsCarousel onOpenArchive={() => setArchiveOpen(true)} />
        <ScalingScrubberSection />
        <StickyLoopSection />
        <CloserLookSection />
        <PolarConeSandboxSection />
        <EmbodimentsFrameSection />
        <ForensicsSection onOpenArchive={() => setArchiveOpen(true)} />
        <WhyItWorksCarousel />
        <SideBySideSection onOpenArchive={() => setArchiveOpen(true)} />
        <FaqAndCitationSection onOpenArchive={() => setArchiveOpen(true)} />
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
