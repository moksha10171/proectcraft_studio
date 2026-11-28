"use client"

import { Button } from "@/components/ui/button"
import { Download, ExternalLink } from "lucide-react"

interface DownloadButtonProps {
  downloadUrl: string
  variant?: "default" | "outline"
  size?: "default" | "lg"
  className?: string
  showIcon?: boolean
  children?: React.ReactNode
}

export function DownloadButton({
  downloadUrl,
  variant = "default",
  size = "lg",
  className = "",
  showIcon = true,
  children,
}: DownloadButtonProps) {
  return (
    <Button size={size} variant={variant} className={className} asChild>
      {/* A plain anchor: Next would prefetch a Link as if the file were a page. */}
      <a href={downloadUrl} target="_blank" rel="noopener noreferrer">
        {showIcon && <Download className="mr-2 h-4 w-4" aria-hidden="true" />}
        {children || "Download Project"}
        <span className="sr-only"> (opens in new tab)</span>
        {showIcon && <ExternalLink className="ml-2 h-3.5 w-3.5" aria-hidden="true" />}
      </a>
    </Button>
  )
}
