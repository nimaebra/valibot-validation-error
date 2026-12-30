import { Input as InputPrimitive } from "@base-ui/react/input"
import type * as React from "react"
import { cn } from "@/lib/utils"

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-lg border border-input bg-card px-3 text-base placeholder:text-muted-foreground max-md:h-11 pointer-coarse:h-11 aria-invalid:border-destructive aria-invalid:bg-error-surface",
        className
      )}
      {...props}
    />
  )
}

export { Input }
