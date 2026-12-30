import { Input as InputPrimitive } from "@base-ui/react/input"
import type * as React from "react"
import { cn } from "@/lib/utils"

function Input({ className, ...props }: React.ComponentProps<"input">) {
  return (
    <InputPrimitive
      data-slot="input"
      className={cn(
        "h-9 w-full min-w-0 rounded-lg border border-input bg-background px-3 text-base md:text-sm dark:bg-secondary/50 placeholder:text-muted-foreground max-md:h-11 pointer-coarse:h-11 aria-invalid:border-destructive dark:aria-invalid:bg-error-surface aria-invalid:bg-error-surface",
        className
      )}
      {...props}
    />
  )
}

export { Input }
