import Link from "next/link"
import { ArrowRight, Check } from "lucide-react"
import { Button } from "@/components/ui/button"

/** What Studio can (or cannot yet) do for a platform, stated on its hardware reference page. */
export function StudioCta({ title, text, points, action = "Open Studio" }: { title: string; text: string; points: readonly string[]; action?: string }) {
  return (
    <section className="border-b border-border bg-muted/30" aria-labelledby="studio-cta-title">
      <div className="container mx-auto px-4 py-12 sm:px-8 md:py-16 lg:px-12 xl:px-16">
        <div className="mx-auto grid max-w-4xl items-center gap-8 md:grid-cols-2">
          <div className="space-y-4">
            <h2 id="studio-cta-title" className="text-2xl font-bold md:text-3xl">{title}</h2>
            <p className="text-muted-foreground">{text}</p>
            <Button asChild><Link href="/studio">{action}<ArrowRight className="h-4 w-4" aria-hidden="true" /></Link></Button>
          </div>
          <ul className="space-y-3 rounded-xl border border-border bg-card p-6 text-sm">
            {points.map(point => <li key={point} className="flex items-start gap-3"><Check className="mt-0.5 h-4 w-4 shrink-0 text-primary" aria-hidden="true" /><span>{point}</span></li>)}
          </ul>
        </div>
      </div>
    </section>
  )
}
