import * as React from "react"

import { cn } from "~/lib/utils"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-24 w-full rounded-[10px] border border-input bg-surface px-3 py-2.5 text-[15px] text-ink placeholder:text-ink-3 transition-[border-color,box-shadow] outline-none focus-visible:border-route focus-visible:ring-[3px] focus-visible:ring-route/15 aria-invalid:border-danger disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
