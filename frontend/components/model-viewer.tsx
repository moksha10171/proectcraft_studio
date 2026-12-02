'use client'
import { useState } from 'react'
import { Box, ExternalLink } from 'lucide-react'
import { Button } from '@/components/ui/button'

/**
 * A third-party Sketchfab model, loaded only when asked: until then the page contacts no outside service.
 * Renders nothing when there is no model for this exact part.
 */
export function ModelViewer({ name, modelId, compact = false }: { name: string; modelId: string | undefined; compact?: boolean }) {
  const [loaded, setLoaded] = useState(false)
  if (!modelId) return null
  return <section aria-label={`3D model of ${name}`} className={compact ? '' : 'container mx-auto px-6 py-8 sm:px-8 lg:px-12 xl:px-16'}>
    <div className="overflow-hidden rounded-xl border border-border bg-card">
      <div className="aspect-video w-full">
        {loaded
          ? <iframe title={`3D model of ${name}`} className="h-full w-full" src={`https://sketchfab.com/models/${modelId}/embed?autostart=1&ui_theme=dark&dnt=1`} allow="autoplay; fullscreen; xr-spatial-tracking" allowFullScreen />
          : <div className="flex h-full w-full flex-col items-center justify-center gap-3 p-6 text-center">
              <Box className="h-8 w-8 text-primary" aria-hidden="true" />
              <Button type="button" onClick={() => setLoaded(true)}>Load 3D Model</Button>
              <p className="max-w-sm text-sm text-muted-foreground">The model is hosted by Sketchfab. Loading it connects your browser to sketchfab.com, which may set its own cookies.</p>
            </div>}
      </div>
      <p className="border-t border-border px-4 py-3 text-sm text-muted-foreground">
        {loaded ? 'Drag to rotate, scroll to zoom. ' : ''}
        <a href={`https://sketchfab.com/3d-models/${modelId}`} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-6 items-center gap-1 text-primary underline underline-offset-2">View on Sketchfab<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" /><span className="sr-only"> (opens in new tab)</span></a>
      </p>
    </div>
  </section>
}
