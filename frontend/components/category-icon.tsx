import { Brain, Cog, Cpu, Folder, Gamepad2, Globe, Smartphone, type LucideIcon } from "lucide-react"

// The catalog stores Font Awesome class names; show the matching icon from the app's own icon set.
const ICONS: Record<string, LucideIcon> = {
  "fas fa-globe": Globe, "fas fa-mobile-alt": Smartphone, "fas fa-gamepad": Gamepad2,
  "fas fa-brain": Brain, "fas fa-microchip": Cpu, "fas fa-cogs": Cog,
}

export function CategoryIcon({ icon, className = "h-5 w-5" }: { icon: string; className?: string }) {
  const Icon = ICONS[icon] || Folder
  return <Icon className={`shrink-0 text-primary ${className}`} aria-hidden="true" />
}
