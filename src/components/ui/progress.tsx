"use client";

import * as React from "react";
import { cn } from "@/lib/utils";

/** Simple progress bar (0–100) for goals and budget meter. */
function Progress({
  className,
  value = 0,
  ...props
}: React.HTMLAttributes<HTMLDivElement> & { value?: number }) {
  const v = Math.min(100, Math.max(0, value));
  return (
    <div
      className={cn(
        "relative h-4 w-full overflow-hidden rounded-full bg-secondary",
        className,
      )}
      {...props}
    >
      <div
        className="h-full bg-primary transition-all duration-300"
        style={{ width: `${v}%` }}
      />
    </div>
  );
}

export { Progress };
