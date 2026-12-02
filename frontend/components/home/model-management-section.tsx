import { Bot, Key, ShieldCheck, Server } from "lucide-react"

const PROVIDERS = ["Gemini", "Groq", "OpenAI", "Anthropic", "Ollama, LM Studio and compatible servers"] as const

const POINTS = [
  { icon: ShieldCheck, title: "Review Before Apply", desc: "The assistant drafts a change, builds it and shows the diff. Nothing is saved until you apply it, and Undo restores the previous revision." },
  { icon: Bot, title: "Grounded in Real Results", desc: "It reads compiler output, checks your wiring and measures simulation runs instead of guessing." },
  { icon: Key, title: "Your Keys, Your Backend", desc: "Keys entered in the browser are stored there and sent to your own backend when you use the assistant." },
  { icon: Server, title: "Local Models Welcome", desc: "Point a custom provider at a local OpenAI-compatible server. You supply the model files and compute." },
] as const

export function ModelManagementSection() {
  return (
    <section className="border-b border-border" aria-labelledby="models-heading">
      <div className="container mx-auto px-4 py-16 sm:px-8 md:py-20 lg:px-12 xl:px-16">
        <div className="mx-auto max-w-5xl space-y-8">
          <header className="mx-auto max-w-2xl space-y-3 text-center">
            <h2 id="models-heading" className="text-2xl font-bold md:text-3xl">An Assistant You Control</h2>
            <p className="text-muted-foreground">
              Optional AI for explaining code, debugging build and wiring problems, and proposing changes. Hosted
              providers can charge for usage, and model output can be wrong.
            </p>
          </header>
          <div className="grid gap-4 sm:grid-cols-2">
            {POINTS.map(({ icon: Icon, title, desc }) => (
              <div key={title} className="space-y-2 rounded-xl border border-border bg-card p-6">
                <Icon className="h-5 w-5 text-primary" aria-hidden="true" />
                <h3 className="pt-2 font-semibold">{title}</h3>
                <p className="text-sm text-muted-foreground">{desc}</p>
              </div>
            ))}
          </div>
          <p className="text-center text-sm text-muted-foreground">Supported: {PROVIDERS.join(" · ")}</p>
        </div>
      </div>
    </section>
  )
}
