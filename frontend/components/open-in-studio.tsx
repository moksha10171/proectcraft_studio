'use client'
import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowRight, Loader2 } from 'lucide-react'
import { Button } from '@/components/ui/button'

/** Turn a catalog example into a Studio project, then open it where it can be built, run and explained. */
export function OpenInStudio({ slug, className, variant = 'default', size = 'default' }: { slug: string; className?: string; variant?: 'default' | 'outline'; size?: 'default' | 'lg' }) {
  const router = useRouter()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const open = async () => {
    setBusy(true); setError('')
    try {
      const response = await fetch(`/api/workbench/examples/${encodeURIComponent(slug)}`, { method: 'POST' })
      if (!response.ok) throw new Error(response.status === 404 ? 'This example has no source file to open.' : 'The backend could not create the project.')
      const project = await response.json()
      try { localStorage.setItem('projectcraft:last-project', project.id) } catch { /* Studio then opens its most recent project. */ }
      router.push('/studio')
    } catch (e) { setError(e instanceof Error ? e.message : 'Could not open the example'); setBusy(false) }
  }
  return <span className="inline-flex flex-col items-center gap-1">
    <Button type="button" variant={variant} size={size} className={className} onClick={() => void open()} disabled={busy}>
      {busy && <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />}Open in Studio{!busy && <ArrowRight className="ml-2 h-4 w-4" aria-hidden="true" />}
    </Button>
    {error && <span role="alert" className="text-xs text-destructive">{error}</span>}
  </span>
}
