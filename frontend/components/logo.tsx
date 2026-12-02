import Image from "next/image"
import { cn } from "@/lib/utils"

interface LogoProps {
  className?: string
  width?: number
  height?: number
  showText?: boolean
  variant?: "default" | "minimal"
}

/** Local logo from /public — no external hostname required */
const LOGO_SRC = "/icon.svg"

export function Logo({
  className,
  width = 36,
  height = 36,
  showText = true,
  variant = "default",
}: LogoProps) {
  return (
    <div className={cn("flex items-center gap-2 transition-opacity hover:opacity-80 select-none sm:gap-2.5", className)}>
      <div
        className={cn(
          "relative shrink-0 overflow-hidden rounded-lg flex items-center justify-center",
          variant === "minimal" && "bg-transparent p-0 rounded-none"
        )}
        style={{ width, height }}
      >
        <Image
          src={LOGO_SRC}
          alt=""
          width={width}
          height={height}
          unoptimized
          className="object-contain"
        />
      </div>
      {showText && (
        <span className="text-lg font-bold tracking-tight sm:text-xl">
          Project<span className="text-primary">Craft</span>
        </span>
      )}
    </div>
  )
}
