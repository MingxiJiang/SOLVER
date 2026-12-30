import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export interface LightboxFigure {
  title: string
  caption: string
  src: string
  width: number
  height: number
}

interface FigureLightboxProps {
  figure: LightboxFigure | null
  onClose: () => void
}

export function FigureLightbox({ figure, onClose }: FigureLightboxProps) {
  return (
    <Dialog open={figure !== null} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="max-h-[92dvh] max-w-[min(94vw,1220px)] overflow-y-auto overscroll-contain bg-background p-5 sm:max-w-[min(94vw,1220px)]">
        {figure ? (
          <div className="flex flex-col gap-4">
            <DialogHeader className="pr-8">
              <DialogTitle className="font-[family-name:var(--display)] text-lg font-semibold tracking-[-0.012em] text-foreground sm:text-xl">
                {figure.title}
              </DialogTitle>
              <DialogDescription className="text-sm leading-relaxed text-muted-foreground">
                {figure.caption}
              </DialogDescription>
            </DialogHeader>
            <div className="overflow-hidden rounded-lg border border-border bg-white p-2 sm:p-4">
              <img
                src={figure.src}
                alt={figure.title}
                width={figure.width}
                height={figure.height}
                className="mx-auto h-auto max-h-[72dvh] w-auto max-w-full object-contain"
              />
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
